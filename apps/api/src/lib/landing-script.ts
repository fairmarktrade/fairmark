export const LANDING_SCRIPT = `
(function () {
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmtUsd = (n) => (typeof n === "number" && isFinite(n) ? "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "—");
  const fmtCompact = (n) => {
    if (typeof n !== "number" || !isFinite(n)) return "—";
    if (n >= 1e9) return "$" + (n / 1e9).toFixed(2) + "B";
    if (n >= 1e6) return "$" + (n / 1e6).toFixed(2) + "M";
    if (n >= 1e3) return "$" + (n / 1e3).toFixed(1) + "K";
    return "$" + n.toFixed(0);
  };
  const fmtBps = (b) => (typeof b === "number" && isFinite(b) ? (b >= 0 ? "+" : "") + b.toFixed(1) + " bps" : "unpriced");

  // 1. Seeker device screen switcher
  const img = document.getElementById("seeker-img");
  const screenBtns = Array.from(document.querySelectorAll("[data-screen]"));
  screenBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const src = btn.getAttribute("data-screen");
      if (!img || !src) return;
      screenBtns.forEach((b) => b.classList.toggle("active", b === btn));
      img.style.opacity = "0.25";
      img.src = src;
      img.onload = () => { img.style.opacity = "1"; };
    });
  });

  // 2. Live session countdown
  const countdownEl = document.getElementById("session-countdown");
  let nextTransitionMs = countdownEl ? Date.parse(countdownEl.getAttribute("data-iso") || "") : NaN;
  function tickClock() {
    if (!countdownEl || !isFinite(nextTransitionMs)) return;
    const sec = Math.max(0, Math.floor((nextTransitionMs - Date.now()) / 1000));
    const h = String(Math.floor(sec / 3600)).padStart(2, "0");
    const m = String(Math.floor((sec % 3600) / 60)).padStart(2, "0");
    const s = String(sec % 60).padStart(2, "0");
    countdownEl.textContent = h + ":" + m + ":" + s;
  }
  tickClock();
  setInterval(tickClock, 1000);

  // 3. Interactive Spread Proof Terminal
  const termLeft = document.getElementById("term-left");
  const termRight = document.getElementById("term-right");
  const termMeta = document.getElementById("term-meta");
  const termTabs = Array.from(document.querySelectorAll("[data-rwa]"));

  async function loadRwa(id) {
    termTabs.forEach((b) => b.classList.toggle("active", b.getAttribute("data-rwa") === id));
    if (termMeta) termMeta.textContent = "Fetching live /api/rwa/" + id + "…";
    try {
      const res = await fetch("/api/rwa/" + encodeURIComponent(id));
      if (!res.ok) throw new Error("HTTP " + res.status);
      const d = await res.json();
      const rec = d.reconciliation || {};
      const mints = (rec.solanaMints || []).slice(0, 4);
      const traps = rec.trapVenues || [];
      const best = rec.bestSolanaMint;
      const priced = mints.filter((m) => typeof m.bpsVsConsensus === "number" && Math.abs(m.bpsVsConsensus) <= 3900);
      const worst = priced.reduce((acc, m) => (!acc || m.bpsVsConsensus > acc.bpsVsConsensus ? m : acc), null);
      const savePer100 = best && worst && worst.solanaMint !== best.solanaMint && worst.bpsVsConsensus > best.bpsVsConsensus
        ? ((worst.bpsVsConsensus - best.bpsVsConsensus) / 10000) * 100
        : null;

      if (termMeta) {
        termMeta.textContent = "LIVE · " + esc(rec.healthyVenueCount || 0) + " healthy venues · " + esc(d.coingeckoMode || "live");
      }
      if (termLeft) {
        termLeft.innerHTML =
          '<div class="kicker">' + esc(d.symbol) + ' · GLOBAL CONSENSUS MARK</div>' +
          '<div class="mark-price">' + fmtUsd(rec.consensusMarkUsd) + '</div>' +
          '<div class="mint-sub">Range ' + fmtUsd(rec.minHealthyVenueUsd) + ' – ' + fmtUsd(rec.maxHealthyVenueUsd) + ' · Dispersion ' + esc((rec.dispersionPct || 0).toFixed(2)) + '%</div>' +
          '<div class="pill-row">' +
            '<span class="badge lime">' + esc(rec.healthyVenueCount || 0) + ' Healthy Venues</span>' +
            '<span class="badge">' + esc(rec.solanaMintCount || 0) + ' Solana Mints</span>' +
            (savePer100 ? '<span class="badge lime">Save ' + fmtUsd(savePer100) + ' / $100</span>' : '') +
            (traps.length ? '<span class="badge crimson">' + traps.length + ' Fake-OI Traps Cut</span>' : '') +
          '</div>' +
          (traps.length
            ? '<div class="trap-bar">Excluded trap venues: ' + traps.slice(0, 3).map((t) => esc(t.market)).join(", ") + '</div>'
            : '');
      }
      if (termRight) {
        termRight.innerHTML = mints.length
          ? '<div class="mint-list">' + mints.map((m, idx) => {
              const isBest = idx === 0 && m.verdict === "BEST_MINT";
              const isBad = typeof m.bpsVsConsensus === "number" && m.bpsVsConsensus > 100;
              const sec = m.security && typeof m.security.gtScore === "number" ? " · GT " + Math.round(m.security.gtScore) : "";
              return '<div class="mint-row' + (isBest ? " best" : "") + '">' +
                '<div>' +
                  '<div class="mint-sym">' + esc(m.symbol) + (isBest ? ' <span class="badge lime">#1 BEST</span>' : '') + (m.symbolCollision ? ' <span class="badge crimson">COLLISION</span>' : '') + '</div>' +
                  '<div class="mint-sub">' + esc(m.issuerName) + ' · Liq ' + fmtCompact(m.liquidityUsd) + sec + '</div>' +
                '</div>' +
                '<div class="mint-right">' +
                  '<div class="mint-px">' + fmtUsd(m.priceUsd) + '</div>' +
                  '<div class="mint-bps ' + (isBad ? "bad" : "good") + '">' + fmtBps(m.bpsVsConsensus) + '</div>' +
                '</div>' +
              '</div>';
            }).join("") + '</div>'
          : '<div class="mint-sub">No priced Solana SPL mints returned for this RWA yet.</div>';
      }
    } catch (err) {
      if (termMeta) termMeta.textContent = "Live feed unavailable (" + esc(err.message) + ")";
    }
  }

  termTabs.forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-rwa");
      if (id) void loadRwa(id);
    });
  });

  // 4. Hydrate live ticker tape from /api/widget/summary
  async function loadTape() {
    const tapeEl = document.getElementById("tape-items");
    if (!tapeEl) return;
    try {
      const res = await fetch("/api/widget/summary");
      if (!res.ok) return;
      const data = await res.json();
      if (data.session && data.session.nextTransitionIso && countdownEl) {
        nextTransitionMs = Date.parse(data.session.nextTransitionIso);
      }
      const items = data.items || [];
      if (!items.length) return;
      tapeEl.innerHTML = items.map((it) => {
        const bps = typeof it.bestMintBps === "number" ? fmtBps(it.bestMintBps) : "live";
        const warn = typeof it.bestMintBps === "number" && it.bestMintBps > 100;
        return '<span class="tape-item" data-jump="' + esc(it.id) + '"><strong>' + esc(it.symbol) + '</strong> ' + fmtUsd(it.consensusMarkUsd) + ' <span class="tape-bps' + (warn ? " warn" : "") + '">' + esc(it.bestMintSymbol || "") + ' ' + bps + '</span></span>';
      }).join("");
      tapeEl.querySelectorAll("[data-jump]").forEach((el) => {
        el.addEventListener("click", () => {
          const id = el.getAttribute("data-jump");
          if (id) {
            void loadRwa(id);
            const term = document.getElementById("live-terminal");
            if (term) term.scrollIntoView({ behavior: "smooth" });
          }
        });
      });
    } catch (_e) {}
  }

  if (termTabs.length > 0) {
    void loadTape();
    void loadRwa("nvidia");
  }
})();
`;
