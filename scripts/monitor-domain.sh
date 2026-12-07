#!/usr/bin/env bash
# monitor-domain.sh — verify fairmark.trade DNS + HTTPS are correctly wired.
#
# Resolves against the zone's AUTHORITATIVE Cloudflare nameservers and pins the
# edge IP with `curl --resolve`, so a stale local DNS cache (macOS mDNSResponder)
# reports as a warning instead of a false failure.
#
#   ./monitor-domain.sh              # human-readable; exits 0 only when READY
#   ./monitor-domain.sh --json       # machine-readable one-liner
#   ./monitor-domain.sh --notify     # macOS notification on state change
#   DOMAIN=example.com ./scripts/monitor-domain.sh
#
# Exit codes: 0 = READY, 1 = PENDING/BROKEN, 2 = usage/env error.
set -uo pipefail

DOMAIN="${DOMAIN:-fairmark.trade}"
PARKING_REGEX='^192\.64\.119\.'
STATE_FILE="${STATE_FILE:-/tmp/fairmark-domain-state}"
MODE="text"

for arg in "$@"; do
  case "$arg" in
    --json) MODE="json" ;;
    --notify) MODE="notify" ;;
    -h|--help) sed -n '2,14p' "$0"; exit 0 ;;
    *) echo "unknown arg: $arg" >&2; exit 2 ;;
  esac
done

command -v dig >/dev/null 2>&1 || { echo "dig not found" >&2; exit 2; }
command -v curl >/dev/null 2>&1 || { echo "curl not found" >&2; exit 2; }

q() { dig +short +time=3 +tries=1 "$1" "$DOMAIN" @"$2" 2>/dev/null | grep -v '^$'; }

# --- Nameservers (from the registry referral — immune to resolver cache) -----
TLD="${DOMAIN##*.}"
TLD_NS=$(dig +short +time=3 +tries=1 NS "$TLD" @1.1.1.1 2>/dev/null | head -1)
[ -z "$TLD_NS" ] && TLD_NS=$(dig +short +time=3 +tries=1 NS "$TLD" @8.8.8.8 2>/dev/null | head -1)
NS_LIST=$(dig +noall +authority +time=3 +tries=1 NS "$DOMAIN" @"$TLD_NS" 2>/dev/null \
  | awk '$4=="NS"{print $5}' | tr '\n' ' ')
[ -z "${NS_LIST// /}" ] && NS_LIST=$(q NS 1.1.1.1 | tr '\n' ' ')

ns_ok="no"; printf '%s' "$NS_LIST" | grep -qi 'ns\.cloudflare\.com' && ns_ok="yes"

AUTH_NS=$(printf '%s' "$NS_LIST" | tr ' ' '\n' | grep -i 'ns\.cloudflare\.com' | head -1)
[ -z "$AUTH_NS" ] && AUTH_NS=$(printf '%s' "$NS_LIST" | awk '{print $1}')
[ -z "$AUTH_NS" ] && AUTH_NS="1.1.1.1"

# --- A records: authoritative vs public resolver vs this machine -------------
AUTH_A=$(q A "$AUTH_NS" | tr '\n' ' ')
PUB_A=$(q A 1.1.1.1 | tr '\n' ' ')
OS_A=$(dscacheutil -q host -a name "$DOMAIN" 2>/dev/null | awk '/^ip_address:/{print $2}' | tr '\n' ' ')

EDGE_IP=$(printf '%s' "$AUTH_A" | awk '{print $1}')
AUTH_CNAME=$(q CNAME "$AUTH_NS" | tr '\n' ' ')

a_ok="no"; [ -n "$EDGE_IP" ] && a_ok="yes"
parking="no"; printf '%s' "$AUTH_A" | tr ' ' '\n' | grep -Eq "$PARKING_REGEX" && parking="yes"

# --- HTTPS (pinned to the authoritative edge IP) -----------------------------
HEALTH="skip"; PRIVACY="skip"; TERMS="skip"; TLS_VERIFY="skip"
if [ "$a_ok" = "yes" ] && [ "$parking" = "no" ]; then
  probe() {
    curl -s -o /dev/null --max-time 8 --resolve "${DOMAIN}:443:${EDGE_IP}" \
      -w '%{http_code}' "https://${DOMAIN}$1" 2>/dev/null || true
  }
  HEALTH=$(probe /health);    [ -z "$HEALTH" ] && HEALTH="000"
  PRIVACY=$(probe /privacy);  [ -z "$PRIVACY" ] && PRIVACY="000"
  TERMS=$(probe /terms);      [ -z "$TERMS" ] && TERMS="000"
  TLS_VERIFY=$(curl -s -o /dev/null --max-time 8 --resolve "${DOMAIN}:443:${EDGE_IP}" \
    -w '%{ssl_verify_result}' "https://${DOMAIN}/" 2>/dev/null) || TLS_VERIFY="999"
  [ -z "$TLS_VERIFY" ] && TLS_VERIFY="999"
fi

# --- Warnings (not failures) -------------------------------------------------
warns=()
if [ -n "${OS_A// /}" ] && [ "$(printf '%s' "$OS_A" | awk '{print $1}')" != "$EDGE_IP" ]; then
  warns+=("local-dns-stale=$(printf '%s' "$OS_A" | awk '{print $1}')")
fi
if [ -n "${PUB_A// /}" ] && ! printf '%s' "$PUB_A" | tr ' ' '\n' | grep -qx "$EDGE_IP"; then
  warns+=("public-resolver-lag")
fi

# --- Verdict -----------------------------------------------------------------
reasons=()
[ "$ns_ok" = "no" ] && reasons+=("nameservers-not-cloudflare")
[ "$a_ok" = "no" ] && reasons+=("no-A-record")
[ "$parking" = "yes" ] && reasons+=("parking-ip")
if [ "$HEALTH" != "skip" ]; then
  [ "$HEALTH" != "200" ] && reasons+=("health=$HEALTH")
  [ "$PRIVACY" != "200" ] && reasons+=("privacy=$PRIVACY")
  [ "$TERMS" != "200" ] && reasons+=("terms=$TERMS")
  [ "$TLS_VERIFY" != "0" ] && reasons+=("tls=$TLS_VERIFY")
fi

if [ ${#reasons[@]} -eq 0 ]; then verdict="READY"; else verdict="PENDING"; fi
REASON_STR=$(IFS=,; echo "${reasons[*]:-ok}")
WARN_STR=$(IFS=,; echo "${warns[*]:-none}")

line=$(printf '%s %s A=[%s] NS=[%s] health=%s privacy=%s terms=%s tls=%s reason=%s warn=%s' \
  "$verdict" "$DOMAIN" "${AUTH_A% }" "${NS_LIST% }" "$HEALTH" "$PRIVACY" "$TERMS" "$TLS_VERIFY" "$REASON_STR" "$WARN_STR")

notify() {
  local title="$1" body="${line:0:180}"
  osascript -e "display notification \"${body//\"/}\" with title \"$title\"" >/dev/null 2>&1 || true
}

case "$MODE" in
  notify)
    prev=""; [ -f "$STATE_FILE" ] && prev=$(cat "$STATE_FILE")
    if [ "$prev" != "$line" ]; then
      printf '%s\n' "$line" > "$STATE_FILE"
      if [ "$verdict" = "READY" ]; then notify "FairMark DNS READY ✅"; else notify "FairMark DNS pending ⏳"; fi
      echo "[changed] $line"
    else
      echo "[unchanged] $line"
    fi
    ;;
  json)
    printf '{"domain":"%s","verdict":"%s","a":"%s","ns":"%s","cname":"%s","health":"%s","privacy":"%s","terms":"%s","tls_verify":"%s","reasons":"%s","warnings":"%s","os_resolver":"%s"}\n' \
      "$DOMAIN" "$verdict" "${AUTH_A% }" "${NS_LIST% }" "${AUTH_CNAME% }" "$HEALTH" "$PRIVACY" "$TERMS" "$TLS_VERIFY" "$REASON_STR" "$WARN_STR" "${OS_A% }"
    ;;
  *)
    echo "$line"
    ;;
esac

[ "$verdict" = "READY" ] && exit 0 || exit 1
