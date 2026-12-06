export const LANDING_CSS = `
:root {
  --bg: #000000;
  --surface: #0e0e10;
  --elevated: #141417;
  --interactive: #1e1e22;
  --line: rgba(255, 255, 255, 0.08);
  --line-strong: rgba(255, 255, 255, 0.16);
  --ink: #ffffff;
  --secondary: #8e929b;
  --muted: #5a5e66;
  --lime: #d4ff00;
  --lime-bg: rgba(212, 255, 0, 0.11);
  --lime-border: rgba(212, 255, 0, 0.34);
  --cg-green: #4bcc00;
  --cg-pill: #a6ef5f;
  --amber: #ff9f0a;
  --amber-bg: rgba(255, 159, 10, 0.13);
  --crimson: #ff453a;
  --crimson-bg: rgba(255, 69, 58, 0.13);
  --cyan: #64d2ff;
  --font-display: "Space Grotesk", -apple-system, BlinkMacSystemFont, sans-serif;
  --font-sans: "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
}

* { box-sizing: border-box; }
html { scroll-behavior: smooth; background: var(--bg); color: var(--ink); }
body {
  margin: 0;
  background: var(--bg);
  color: var(--ink);
  font: 15px/1.6 var(--font-sans);
  -webkit-font-smoothing: antialiased;
  overflow-x: hidden;
}

.bg-grid {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 0;
  background-image:
    radial-gradient(ellipse 68% 44% at 78% 8%, rgba(212, 255, 0, 0.075), transparent 62%),
    radial-gradient(ellipse 52% 40% at 18% 22%, rgba(75, 204, 0, 0.065), transparent 60%),
    linear-gradient(to right, rgba(255, 255, 255, 0.035) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(255, 255, 255, 0.035) 1px, transparent 1px);
  background-size: 100% 100%, 100% 100%, 56px 56px, 56px 56px;
  mask-image: linear-gradient(to bottom, rgba(0, 0, 0, 0.95) 0%, rgba(0, 0, 0, 0.5) 62%, transparent 100%);
}

.page { position: relative; z-index: 1; }
.wrap { max-width: 1140px; margin: 0 auto; padding: 0 24px; }
.wrap-narrow { max-width: 800px; margin: 0 auto; padding: 0 24px; }
.mono { font-family: var(--font-mono); font-variant-numeric: tabular-nums; }

/* Live Ticker Tape */
.tape { border-bottom: 1px solid var(--line); background: rgba(14, 14, 16, 0.85); backdrop-filter: blur(12px); font: 500 10.5px/1 var(--font-mono); font-variant-numeric: tabular-nums; }
.tape-inner { max-width: 1140px; margin: 0 auto; padding: 9px 24px; display: flex; align-items: center; gap: 14px; overflow-x: auto; scrollbar-width: none; }
.tape-inner::-webkit-scrollbar { display: none; }
.tape-session { display: inline-flex; align-items: center; gap: 7px; white-space: nowrap; color: var(--ink); padding-right: 12px; border-right: 1px solid var(--line-strong); }
.pulse-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--cg-green); box-shadow: 0 0 10px var(--cg-green); animation: pulse 2s ease-in-out infinite; }
.pulse-dot.amber { background: var(--amber); box-shadow: 0 0 10px var(--amber); }
@keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }
.tape-items { display: flex; align-items: center; gap: 14px; white-space: nowrap; }
.tape-item { display: inline-flex; align-items: center; gap: 6px; color: var(--secondary); cursor: pointer; }
.tape-item strong { color: var(--ink); }
.tape-bps { color: var(--lime); }
.tape-bps.warn { color: var(--crimson); }

/* Header */
.nav {
  position: sticky;
  top: 0;
  z-index: 40;
  background: rgba(0, 0, 0, 0.78);
  backdrop-filter: blur(16px);
  border-bottom: 1px solid var(--line);
}
.nav-inner {
  max-width: 1140px;
  margin: 0 auto;
  padding: 15px 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}
.brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  text-decoration: none;
  color: var(--ink);
  font: 700 17px/1 var(--font-display);
  letter-spacing: 0.1em;
}
.nav-links { display: flex; align-items: center; gap: 22px; font-size: 13px; }
.nav-links a { color: var(--secondary); text-decoration: none; transition: color 0.15s ease; }
.nav-links a:hover, .nav-links a.active { color: var(--ink); }
.nav-cta {
  background: var(--ink);
  color: #000 !important;
  font-weight: 700;
  padding: 8px 15px;
  border-radius: 999px;
}

/* Hero */
.hero { padding: 34px 0 46px; }
.hero-grid { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr); gap: 40px; align-items: center; }
.partner-lockup {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 7px 14px;
  border-radius: 999px;
  background: var(--surface);
  border: 1px solid var(--line-strong);
  margin-bottom: 24px;
  font-size: 13px;
}
.cg-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font: 700 13px/1 var(--font-display);
  color: var(--ink);
}
.api-chip {
  background: var(--cg-pill);
  color: #0d1217;
  font: 700 10px/1 var(--font-mono);
  padding: 3px 6px;
  border-radius: 5px;
}
.partner-x { color: var(--muted); }
.partner-tag { color: var(--secondary); font: 500 11px/1 var(--font-mono); letter-spacing: 0.04em; }

.hero-h1 {
  margin: 0;
  font: 700 clamp(44px, 6.2vw, 72px)/0.98 var(--font-display);
  letter-spacing: -0.035em;
}
.hero-h1 .accent { color: var(--lime); }
.hero-sub {
  margin: 22px 0 0;
  color: var(--secondary);
  font-size: 17px;
  line-height: 1.6;
  max-width: 540px;
}
.cta-row { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 28px; }
.btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 13px 22px;
  border-radius: 999px;
  font: 700 14px/1 var(--font-sans);
  text-decoration: none;
  transition: transform 0.16s ease, opacity 0.16s ease, border-color 0.16s ease;
}
.btn:hover { transform: translateY(-1px); }
.btn-primary { background: var(--ink); color: #000; }
.btn-lime { background: var(--lime); color: #0a0d00; }
.btn-ghost { background: var(--surface); color: var(--ink); border: 1px solid var(--line-strong); }
.btn-ghost:hover { border-color: rgba(255, 255, 255, 0.36); }

.stat-strip {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
  margin-top: 34px;
  padding-top: 24px;
  border-top: 1px solid var(--line);
}
.stat-val { font: 700 22px/1.1 var(--font-mono); color: var(--ink); }
.stat-lbl { margin-top: 5px; font: 500 11px/1.3 var(--font-mono); color: var(--muted); text-transform: uppercase; letter-spacing: 0.08em; }

/* Seeker Device Showcase */
.device-stage { display: flex; flex-direction: column; align-items: center; gap: 14px; }
.seeker-bezel {
  position: relative;
  width: min(276px, 100%);
  aspect-ratio: 1200 / 2670;
  padding: 9px;
  border-radius: 38px;
  background: linear-gradient(145deg, #272930 0%, #101114 45%, #1c1e24 100%);
  box-shadow: 0 30px 80px rgba(0, 0, 0, 0.85), 0 0 0 1px rgba(255, 255, 255, 0.14), 0 0 56px rgba(212, 255, 0, 0.08);
}
.seeker-screen { width: 100%; height: 100%; border-radius: 30px; overflow: hidden; background: #000; border: 1px solid rgba(255, 255, 255, 0.06); }
.seeker-screen img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  transition: opacity 0.22s ease;
}
.screen-tabs {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 6px;
}
.screen-tab {
  appearance: none;
  border: 1px solid var(--line);
  background: var(--surface);
  color: var(--secondary);
  font: 500 11px/1 var(--font-mono);
  padding: 7px 11px;
  border-radius: 999px;
  cursor: pointer;
  transition: all 0.15s ease;
}
.screen-tab:hover { color: var(--ink); border-color: var(--line-strong); }
.screen-tab.active { background: var(--ink); color: #000; border-color: var(--ink); font-weight: 700; }

/* Live Interactive Terminal Section */
.section { padding: 56px 0; border-top: 1px solid var(--line); }
.kicker { font: 600 11px/1 var(--font-mono); letter-spacing: 0.14em; text-transform: uppercase; color: var(--lime); }
.sec-h2 { margin: 10px 0 8px; font: 700 clamp(26px, 3.6vw, 38px)/1.08 var(--font-display); letter-spacing: -0.025em; }
.sec-lead { margin: 0 0 26px; color: var(--secondary); max-width: 620px; }

.terminal {
  background: var(--surface);
  border: 1px solid var(--line-strong);
  border-radius: 22px;
  overflow: hidden;
}
.term-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  padding: 14px 20px;
  border-bottom: 1px solid var(--line);
  background: var(--elevated);
}
.term-tabs { display: flex; flex-wrap: wrap; gap: 8px; }
.term-tab {
  appearance: none;
  border: 1px solid var(--line-strong);
  background: transparent;
  color: var(--secondary);
  font: 700 12px/1 var(--font-mono);
  padding: 8px 14px;
  border-radius: 999px;
  cursor: pointer;
}
.term-tab.active { background: var(--lime); color: #0a0d00; border-color: var(--lime); }
.term-meta { font: 500 11px/1 var(--font-mono); color: var(--secondary); }
.term-body {
  display: grid;
  grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
  gap: 24px;
  padding: 24px 20px;
}
.mark-price { font: 700 clamp(34px, 4.5vw, 48px)/1.02 var(--font-mono); letter-spacing: -0.03em; margin: 8px 0 6px; }
.pill-row { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; }
.badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font: 600 11px/1 var(--font-mono);
  padding: 6px 10px;
  border-radius: 8px;
  border: 1px solid var(--line-strong);
  background: var(--elevated);
  color: var(--secondary);
}
.badge.lime { color: var(--lime); background: var(--lime-bg); border-color: var(--lime-border); }
.badge.crimson { color: var(--crimson); background: var(--crimson-bg); border-color: rgba(255, 69, 58, 0.34); }

.mint-list { display: flex; flex-direction: column; gap: 10px; }
.mint-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 12px;
  align-items: center;
  padding: 13px 15px;
  border-radius: 14px;
  background: var(--elevated);
  border: 1px solid var(--line);
}
.mint-row.best { border-color: var(--lime-border); background: linear-gradient(90deg, rgba(212, 255, 0, 0.08), var(--elevated) 48%); }
.mint-sym { font: 700 15px/1.2 var(--font-display); display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.mint-sub { font: 500 11px/1.4 var(--font-mono); color: var(--secondary); margin-top: 3px; }
.mint-right { text-align: right; font-family: var(--font-mono); font-variant-numeric: tabular-nums; }
.mint-px { font-weight: 700; font-size: 15px; }
.mint-bps { font-size: 12px; margin-top: 3px; }
.mint-bps.good { color: var(--lime); }
.mint-bps.bad { color: var(--crimson); }
.trap-bar {
  margin-top: 14px;
  padding: 10px 14px;
  border-radius: 12px;
  background: var(--crimson-bg);
  border: 1px solid rgba(255, 69, 58, 0.28);
  font: 500 11px/1.5 var(--font-mono);
  color: #ffb3ae;
}

/* Bento Pillars */
.bento { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 16px; }
.bento-card {
  grid-column: span 6;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 20px;
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.bento-card.wide { grid-column: span 7; }
.bento-card.narrow { grid-column: span 5; }
.bento-num { font: 600 11px/1 var(--font-mono); color: var(--lime); letter-spacing: 0.12em; }
.bento-card h3 { margin: 0; font: 700 20px/1.2 var(--font-display); letter-spacing: -0.015em; }
.bento-card p { margin: 0; color: var(--secondary); font-size: 14px; }
.ep-list { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 6px; }
.ep-link {
  text-decoration: none;
  font: 500 11px/1 var(--font-mono);
  color: var(--ink);
  background: var(--elevated);
  border: 1px solid var(--line-strong);
  padding: 7px 10px;
  border-radius: 8px;
}
.ep-link:hover { border-color: var(--lime); color: var(--lime); }

/* Legal Docs */
.legal-wrap { padding: 48px 0 64px; }
.legal-card {
  background: var(--surface);
  border: 1px solid var(--line-strong);
  border-radius: 18px;
  padding: 22px 24px;
  margin: 22px 0;
}
.legal-wrap h1 { margin: 12px 0 8px; font: 700 36px/1.08 var(--font-display); letter-spacing: -0.025em; }
.legal-wrap h2 { margin: 28px 0 8px; font: 700 18px/1.25 var(--font-display); }
.legal-wrap p, .legal-wrap li { color: var(--secondary); }
.legal-wrap code { font-family: var(--font-mono); font-size: 12px; color: var(--lime); background: var(--elevated); padding: 2px 6px; border-radius: 6px; }

/* Footer */
footer {
  border-top: 1px solid var(--line);
  padding: 28px 0 44px;
  font-size: 12px;
  color: var(--muted);
}
.foot-inner {
  max-width: 1140px;
  margin: 0 auto;
  padding: 0 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}
.foot-links { display: flex; gap: 18px; flex-wrap: wrap; }
.foot-links a { color: var(--secondary); text-decoration: none; }
.foot-links a:hover { color: var(--ink); }

@media (max-width: 900px) {
  .hero-grid, .term-body { grid-template-columns: 1fr; }
  .hero { padding: 36px 0 48px; }
  .bento-card, .bento-card.wide, .bento-card.narrow { grid-column: span 12; }
  .nav-links .hide-sm { display: none; }
}
`;
