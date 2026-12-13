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

  // 1. Scroll reveals via IntersectionObserver (GPU-safe transform + opacity)
  const reveals = Array.from(document.querySelectorAll(".reveal"));
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("in");
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -24px 0px" });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("in"));
  }

  // 2. Seeker device screen switcher
  const img = document.getElementById("seeker-img");
  const screenBtns = Array.from(document.querySelectorAll("[data-screen]"));
  screenBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const src = btn.getAttribute("data-screen");
      if (!img || !src) return;
      screenBtns.forEach((b) => b.classList.toggle("active", b === btn));
      img.style.opacity = "0.22";
      img.src = src;
      img.onload = () => { img.style.opacity = "1"; };
    });
  });

  // 3. Live session countdown in Fluid Island nav
  const clockEl = document.getElementById("nav-clock");
  let nextMs = clockEl ? Date.parse(clockEl.getAttribute("data-iso") || "") : NaN;
  function tickClock() {
    if (!clockEl || !isFinite(nextMs)) return;
    const sec = Math.max(0, Math.floor((nextMs - Date.now()) / 1000));
    const h = String(Math.floor(sec / 3600)).padStart(2, "0");
    const m = String(Math.floor((sec % 3600) / 60)).padStart(2, "0");
    const s = String(sec % 60).padStart(2, "0");
    clockEl.textContent = h + ":" + m + ":" + s;
  }
  tickClock();
  setInterval(tickClock, 1000);

  // 4. Interactive Overpay Guardrail demo widget
  const guardCard = document.getElementById("guard-demo");
  const guardBtn = document.getElementById("guard-toggle");
  let guardSafe = false;
  let guardState = { badSym: "CRCLON", bestSym: "CRCLX", badBps: "+3,287 bps", bestBps: "+13.6 bps", save: "$32.74" };
  function renderGuard() {
    if (!guardCard || !guardBtn) return;
    guardCard.classList.toggle("safe", guardSafe);
    const st = document.getElementById("guard-status");
    const bp = document.getElementById("guard-bps");
    const am = document.getElementById("guard-amt");
    const ds = document.getElementById("guard-desc");
    if (guardSafe) {
      if (st) st.textContent = "COMPARISON · " + guardState.bestSym;
      if (bp) bp.textContent = guardState.bestBps;
      if (am) am.textContent = "Est. gap " + guardState.save + " / $100";
      if (ds) ds.textContent = "Simulated switch to the top-ranked mint. Verify units and rights.";
      guardBtn.textContent = "Simulate trap mint again ↺";
    } else {
      if (st) st.textContent = "⚠ OVERPAY DETECTED · " + guardState.badSym;
      if (bp) bp.textContent = guardState.badBps;
      if (am) am.textContent = "-" + guardState.save + " / $100";
      if (ds) ds.textContent = "Thin pool dislocation vs global consensus. Switch to #1 liquid mint?";
      guardBtn.textContent = "Switch to #1 Mint (" + guardState.bestSym + ") ↗";
    }
  }
  if (guardBtn) {
    guardBtn.addEventListener("click", () => { guardSafe = !guardSafe; renderGuard(); });
  }

  // 5. Live Spread Ruler + Ranked Mints Bento Tile
  const rwaTabs = Array.from(document.querySelectorAll("[data-rwa]"));
  async function loadRwa(id) {
    rwaTabs.forEach((b) => b.classList.toggle("active", b.getAttribute("data-rwa") === id));
    const subEl = document.getElementById("term-sub");
    if (subEl) subEl.textContent = "Syncing live /api/rwa/" + id + "…";
    try {
      const res = await fetch("/api/rwa/" + encodeURIComponent(id));
      if (!res.ok) throw new Error("HTTP " + res.status);
      const d = await res.json();
      const rec = d.reconciliation || {};
      const mints = (rec.solanaMints || []).slice(0, 3);
      const traps = rec.trapVenues || [];
      const best = rec.bestSolanaMint;
      const priced = (rec.solanaMints || []).filter((m) => typeof m.bpsVsConsensus === "number" && Math.abs(m.bpsVsConsensus) <= 3900);
      const worst = priced.reduce((acc, m) => (!acc || m.bpsVsConsensus > acc.bpsVsConsensus ? m : acc), null);
      const savePer100 = best && worst && worst.solanaMint !== best.solanaMint && worst.bpsVsConsensus > best.bpsVsConsensus
        ? ((worst.bpsVsConsensus - best.bpsVsConsensus) / 10000) * 100
        : null;

      const markEl = document.getElementById("term-mark");
      const savePill = document.getElementById("term-save-pill");
      const saveHead = document.getElementById("bento-save-headline");
      const rMin = document.getElementById("ruler-min");
      const rMax = document.getElementById("ruler-max");
      const pinBest = document.getElementById("pin-best");
      const pinWorst = document.getElementById("pin-worst");
      const bestLbl = document.getElementById("ruler-best-lbl");
      const worstLbl = document.getElementById("ruler-worst-lbl");
      const mintsEl = document.getElementById("term-mints");
      const trapListEl = document.getElementById("trap-list");

      if (markEl) markEl.textContent = fmtUsd(rec.consensusMarkUsd);
      if (subEl) subEl.textContent = esc(d.symbol) + " · " + esc(rec.healthyVenueCount || 0) + " healthy venues · " + esc(rec.solanaMintCount || 0) + " Solana mints · " + traps.length + " traps cut";
      if (savePill) savePill.textContent = savePer100 ? "GAP " + fmtUsd(savePer100) + " / $100" : "LIVE SPREAD";
      if (saveHead) saveHead.textContent = savePer100 ? fmtUsd(savePer100) + " per $100" : "—";
      if (rMin) rMin.textContent = "Min " + fmtUsd(rec.minHealthyVenueUsd);
      if (rMax) rMax.textContent = "Max " + fmtUsd(rec.maxHealthyVenueUsd);

      const mapPos = (bps) => {
        if (typeof bps !== "number" || !isFinite(bps)) return 50;
        const clamped = Math.max(-500, Math.min(500, bps));
        return Math.round(50 + (clamped / 500) * 42);
      };
      if (pinBest) pinBest.style.left = mapPos(best ? best.bpsVsConsensus : 0) + "%";
      if (pinWorst) {
        const worstBps = worst ? worst.bpsVsConsensus : 180;
        pinWorst.style.left = mapPos(worstBps) + "%";
        pinWorst.style.background = worstBps > 0 ? "var(--crimson)" : "var(--amber)";
        pinWorst.style.boxShadow = worstBps > 0 ? "0 0 12px var(--crimson)" : "0 0 12px var(--amber)";
      }
      if (bestLbl && best) bestLbl.textContent = "#1 " + best.symbol + " (" + fmtBps(best.bpsVsConsensus) + ")";
      if (worstLbl && worst) {
        worstLbl.textContent = worst.symbol + " (" + fmtBps(worst.bpsVsConsensus) + ")";
        worstLbl.style.color = worst.bpsVsConsensus > 0 ? "var(--crimson)" : "var(--amber)";
      }

      if (mintsEl) {
        mintsEl.innerHTML = mints.map((m, idx) => {
          const isBest = idx === 0 && m.verdict === "BEST_MINT";
          const bad = typeof m.bpsVsConsensus === "number" && m.bpsVsConsensus > 100;
          const gt = m.security && typeof m.security.gtScore === "number" ? " · GT " + Math.round(m.security.gtScore) : "";
          return '<div class="mint-row' + (isBest ? " best" : "") + '">' +
            '<div><div class="mint-name">' + esc(m.symbol) + (isBest ? ' <span style="color:var(--lime);font:700 10px/1 var(--font-mono)">#1 BEST</span>' : '') + '</div>' +
            '<div class="mint-meta">' + esc(m.issuerName) + ' · Liq ' + fmtCompact(m.liquidityUsd) + gt + '</div></div>' +
            '<div class="mint-right"><div>' + fmtUsd(m.priceUsd) + '</div><div class="' + (bad ? "bps-bad" : "bps-ok") + '">' + fmtBps(m.bpsVsConsensus) + '</div></div>' +
          '</div>';
        }).join("");
      }

      if (trapListEl) {
        trapListEl.innerHTML = traps.length ? traps.slice(0, 3).map((t) =>
          '<div class="trap-item"><span>' + esc(t.market) + '</span><span class="trap-tag">EXCLUDED</span></div>'
        ).join("") : "No exclusions reported.";
      }
    } catch (_e) {
      if (subEl) subEl.textContent = "Live feed temporarily unavailable.";
    }
  }

  rwaTabs.forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-rwa");
      if (id) void loadRwa(id);
    });
  });

  // 6. Hydrate Hero Mini-Tape + Floating Seeker Proof Pill + Live Guardrail numbers
  async function loadSummary() {
    const tapeEl = document.getElementById("hero-tape");
    const floatVal = document.getElementById("float-proof-val");
    try {
      const res = await fetch("/api/widget/summary");
      if (!res.ok) return;
      const data = await res.json();
      if (data.session && data.session.nextTransitionIso) nextMs = Date.parse(data.session.nextTransitionIso);
      const items = data.items || [];
      if (!items.length) return;

      const topSave = items.reduce((best, it) => (!best || (it.savingsPer100Usd || 0) > (best.savingsPer100Usd || 0) ? it : best), null);
      if (topSave && topSave.savingsPer100Usd > 0) {
        if (floatVal) floatVal.textContent = topSave.symbol + " · Est. gap " + fmtUsd(topSave.savingsPer100Usd) + " / $100";
        guardState = {
          badSym: topSave.worstMintSymbol || "TRAP",
          bestSym: topSave.bestMintSymbol || "BEST",
          badBps: fmtBps(topSave.worstMintBps),
          bestBps: fmtBps(topSave.bestMintBps),
          save: fmtUsd(topSave.savingsPer100Usd),
        };
        renderGuard();
      }

      if (tapeEl) {
        tapeEl.innerHTML = items.map((it) => {
          const bad = typeof it.bestMintBps === "number" && it.bestMintBps > 100;
          return '<button type="button" class="tape-chip" data-jump="' + esc(it.id) + '"><strong>' + esc(it.symbol) + '</strong> ' + fmtUsd(it.consensusMarkUsd) + ' <span class="bps' + (bad ? " bad" : "") + '">' + fmtBps(it.bestMintBps) + '</span></button>';
        }).join("");
        tapeEl.querySelectorAll("[data-jump]").forEach((el) => {
          el.addEventListener("click", () => {
            const id = el.getAttribute("data-jump");
            if (id) {
              void loadRwa(id);
              const target = document.getElementById("live-bento");
              if (target) target.scrollIntoView({ behavior: "smooth" });
            }
          });
        });
      }
    } catch (_e) {}
  }

  if (rwaTabs.length > 0) {
    void loadSummary();
    void loadRwa("nvidia");
  }
})();
`;
