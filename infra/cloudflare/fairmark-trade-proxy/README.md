# fairmark.trade Edge Proxy (Cloudflare Worker)

Serves the public FairMark domain `https://fairmark.trade` from the existing FairMark API origin.

## Why It Exists

The FairMark API (`apps/api`, service `fairmark-api:8789`) is published through the locally managed Cloudflare Tunnel `fairmark-maikers` (`<REDACTED_TUNNEL_ID>`). Its ingress only matches `fairmark.chainsona.dev` and `fairmark.maikers.com`, and the Cloudflare plan does not include Origin Rule Host header override. This Worker forwards every `fairmark.trade` request to `https://fairmark.chainsona.dev`, so the tunnel ingress matches without changes on the origin host.

Remove the Worker route once the tunnel's local `config.yml` lists `fairmark.trade` as an ingress hostname. The apex DNS record already points at the tunnel, so traffic keeps flowing.

## Cloudflare Setup (zone `fairmark.trade`)

| Item | Value |
| --- | --- |
| Nameservers | `aspen.ns.cloudflare.com`, `ricardo.ns.cloudflare.com` (set at Namecheap) |
| `fairmark.trade` | proxied `CNAME` → `<REDACTED_TUNNEL_ID>.cfargotunnel.com` |
| `www.fairmark.trade` | proxied `CNAME` → `fairmark.trade`; dynamic redirect `301` to `https://fairmark.trade` (path and query kept) |
| Worker route | `fairmark.trade/*` → script `fairmark-trade-proxy` (binding `UPSTREAM=https://fairmark.chainsona.dev`) |
| Always Use HTTPS | on |
| MX / SPF | Namecheap email forwarding records kept as imported |

`fairmark.chainsona.dev` stays live: `v1.0.0` installs and saved widget settings still call it.

## Behaviour

- Forwards method, headers, query string, and body; adds `X-Forwarded-Host` and `X-Forwarded-Proto`.
- Rewrites upstream `Location` headers from `https://fairmark.chainsona.dev` back to `https://fairmark.trade`.
- Returns `502` with `Cache-Control: no-store` when the origin is unreachable.

## Test

```bash
node --test infra/cloudflare/fairmark-trade-proxy/
```

## Deploy

Credentials come from the MaikersHQ `.env.ops` (`CLOUDFLARE_EMAIL`, `CLOUDFLARE_API_KEY`). Run from the `fairmark` repository root:

```bash
curl -s -X PUT "https://api.cloudflare.com/client/v4/accounts/$CF_ACCOUNT_ID/workers/scripts/fairmark-trade-proxy" \
  -H "X-Auth-Email: $CLOUDFLARE_EMAIL" -H "X-Auth-Key: $CLOUDFLARE_API_KEY" \
  -F 'metadata={"main_module":"worker.mjs","compatibility_date":"2026-12-01","bindings":[{"type":"plain_text","name":"UPSTREAM","text":"https://fairmark.chainsona.dev"}]};type=application/json' \
  -F "worker.mjs=@infra/cloudflare/fairmark-trade-proxy/worker.mjs;filename=worker.mjs;type=application/javascript+module"
```

## Verify

```bash
for p in /health /api/widget/summary /privacy /terms; do
  curl -s -o /dev/null -w "$p %{http_code}\n" "https://fairmark.trade$p"
done
curl -s -o /dev/null -w "%{http_code} %{redirect_url}\n" https://www.fairmark.trade/
```

Expected: `200` for every path, and `301 https://fairmark.trade/` for `www`.
