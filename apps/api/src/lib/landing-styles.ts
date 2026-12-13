export const LANDING_CSS = `
:root {
  --bg: #000000;
  --shell: rgba(255, 255, 255, 0.036);
  --core: #0d0d10;
  --core-hi: #141418;
  --line: rgba(255, 255, 255, 0.085);
  --line-hi: rgba(255, 255, 255, 0.16);
  --ink: #ffffff;
  --sec: #9196a1;
  --muted: #5a5f69;
  --lime: #d4ff00;
  --lime-bg: rgba(212, 255, 0, 0.11);
  --lime-bd: rgba(212, 255, 0, 0.34);
  --cg: #4bcc00;
  --cg-pill: #a6ef5f;
  --amber: #ff9f0a;
  --crimson: #ff453a;
  --crimson-bg: rgba(255, 69, 58, 0.13);
  --cyan: #64d2ff;
  --ease: cubic-bezier(0.32, 0.72, 0, 1);
  --font-display: "Space Grotesk", -apple-system, sans-serif;
  --font-sans: "Plus Jakarta Sans", -apple-system, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, monospace;
}

* { box-sizing: border-box; }
html { scroll-behavior: smooth; background: var(--bg); color: var(--ink); }
body { margin: 0; background: var(--bg); color: var(--ink); font: 15px/1.6 var(--font-sans); -webkit-font-smoothing: antialiased; overflow-x: hidden; }
.mono { font-family: var(--font-mono); font-variant-numeric: tabular-nums; }

/* Fixed Atmosphere & Subtle Grain */
.bg-atmo {
  position: fixed; inset: 0; pointer-events: none; z-index: 0;
  background-image:
    radial-gradient(ellipse 60% 42% at 78% 6%, rgba(212, 255, 0, 0.08), transparent 62%),
    radial-gradient(ellipse 46% 36% at 18% 18%, rgba(75, 204, 0, 0.07), transparent 60%),
    linear-gradient(to right, rgba(255, 255, 255, 0.03) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(255, 255, 255, 0.03) 1px, transparent 1px);
  background-size: 100% 100%, 100% 100%, 60px 60px, 60px 60px;
  mask-image: linear-gradient(to bottom, rgba(0, 0, 0, 0.96) 0%, rgba(0, 0, 0, 0.45) 68%, transparent 100%);
}
.bg-grain {
  position: fixed; inset: 0; pointer-events: none; z-index: 2; opacity: 0.03;
  background-image: radial-gradient(rgba(255, 255, 255, 0.7) 0.6px, transparent 0.6px);
  background-size: 4px 4px;
}

.page { position: relative; z-index: 1; display: flex; flex-direction: column; min-height: 100vh; min-height: 100dvh; }
.page > main { width: 100%; }
.wrap { max-width: 1160px; margin: 0 auto; padding: 0 24px; }
.wrap-narrow { max-width: 820px; margin: 0 auto; padding: 0 24px; }

/* Floating Fluid-Island Navbar */
.island-wrap { position: sticky; top: 16px; z-index: 40; display: flex; justify-content: center; padding: 0 16px; pointer-events: none; }
.island-nav {
  pointer-events: auto;
  display: inline-flex; align-items: center; gap: 18px;
  padding: 6px 7px 6px 16px; border-radius: 999px;
  background: rgba(14, 14, 18, 0.78); backdrop-filter: blur(22px);
  border: 1px solid var(--line-hi);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.12), 0 18px 44px rgba(0, 0, 0, 0.65);
}
.brand { display: inline-flex; align-items: center; gap: 9px; text-decoration: none; color: var(--ink); font: 700 14px/1 var(--font-display); letter-spacing: 0.1em; }
.island-sep { width: 1px; height: 16px; background: var(--line-hi); }
.island-links { display: inline-flex; align-items: center; gap: 16px; font-size: 13px; }
.island-links a { color: var(--sec); text-decoration: none; transition: color 0.3s var(--ease); }
.island-links a:hover, .island-links a.active { color: var(--ink); }
.island-status { display: inline-flex; align-items: center; gap: 7px; font: 500 11px/1 var(--font-mono); color: var(--sec); white-space: nowrap; }
.pulse-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--cg); box-shadow: 0 0 10px var(--cg); animation: pulse 2s ease-in-out infinite; }
.pulse-dot.amber { background: var(--amber); box-shadow: 0 0 10px var(--amber); }
@keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }

/* Button-in-Button CTA Architecture */
.cta-pill {
  display: inline-flex; align-items: center; gap: 12px;
  padding: 6px 6px 6px 20px; border-radius: 999px;
  text-decoration: none; font: 700 14px/1 var(--font-sans);
  cursor: pointer; border: 1px solid transparent;
  transition: transform 0.38s var(--ease), border-color 0.38s var(--ease), background-color 0.38s var(--ease);
}
.cta-pill:active { transform: scale(0.98); }
.cta-pill.sm { padding: 4px 4px 4px 14px; gap: 8px; font-size: 12px; }
.cta-pill.lime { background: var(--lime); color: #090b00; }
.cta-pill.white { background: var(--ink); color: #000; }
.cta-pill.ghost { background: rgba(255, 255, 255, 0.04); color: var(--ink); border-color: var(--line-hi); }
.cta-pill.ghost:hover { border-color: rgba(255, 255, 255, 0.34); background: rgba(255, 255, 255, 0.07); }
.cta-orb {
  width: 34px; height: 34px; border-radius: 50%;
  display: inline-flex; align-items: center; justify-content: center;
  background: rgba(0, 0, 0, 0.11); font-size: 14px;
  transition: transform 0.42s var(--ease);
}
.cta-pill.sm .cta-orb { width: 26px; height: 26px; font-size: 12px; }
.cta-pill.ghost .cta-orb { background: rgba(255, 255, 255, 0.09); }
.cta-pill:hover .cta-orb { transform: translate(2px, -1px) scale(1.06); }

/* Double-Bezel Hardware Architecture */
.bezel {
  background: var(--shell); border: 1px solid var(--line);
  padding: 6px; border-radius: 28px;
}
.bezel-core {
  background: var(--core); border-radius: 22px;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.09);
  height: 100%;
}

/* Hero — Editorial Split */
.hero { padding: 42px 0 68px; }
.hero-grid { display: grid; grid-template-columns: minmax(0, 1.14fr) minmax(0, 0.86fr); gap: 44px; align-items: center; }
.eyebrow {
  display: inline-flex; align-items: center; gap: 9px;
  padding: 6px 13px; border-radius: 999px;
  background: var(--core); border: 1px solid var(--line-hi);
  font: 600 10.5px/1 var(--font-mono); letter-spacing: 0.14em; text-transform: uppercase; color: var(--sec);
  margin-bottom: 22px;
}
.api-chip { background: var(--cg-pill); color: #0d1217; font: 700 9.5px/1 var(--font-mono); padding: 3px 6px; border-radius: 5px; letter-spacing: 0.06em; }
.hero-h1 { margin: 0; font: 700 clamp(44px, 5.8vw, 70px)/0.97 var(--font-display); letter-spacing: -0.04em; }
.hero-h1 .lime { color: var(--lime); }
.hero-lead { margin: 20px 0 0; color: var(--sec); font-size: 17px; line-height: 1.58; max-width: 520px; }
.hero-lead strong { color: var(--ink); font-weight: 600; }
.cta-row { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 28px; }

/* Live Mini Ticker inside Hero */
.hero-tape {
  margin-top: 28px; display: flex; flex-wrap: wrap; gap: 8px;
}
.tape-chip {
  display: inline-flex; align-items: center; gap: 7px;
  padding: 7px 11px; border-radius: 999px;
  background: var(--core); border: 1px solid var(--line);
  font: 500 11px/1 var(--font-mono); color: var(--sec); cursor: pointer;
  transition: border-color 0.3s var(--ease), transform 0.3s var(--ease);
}
.tape-chip:hover { border-color: var(--lime-bd); transform: translateY(-1px); }
.tape-chip strong { color: var(--ink); }
.tape-chip .bps { color: var(--lime); }
.tape-chip .bps.bad { color: var(--crimson); }

/* Seeker Hardware Stage */
.device-stage { position: relative; display: flex; flex-direction: column; align-items: center; gap: 14px; }
.seeker-shell {
  width: min(274px, 100%); aspect-ratio: 1200 / 2670; padding: 8px; border-radius: 40px;
  background: linear-gradient(155deg, rgba(255, 255, 255, 0.16), rgba(255, 255, 255, 0.03) 45%, rgba(212, 255, 0, 0.14));
  box-shadow: 0 36px 90px rgba(0, 0, 0, 0.9), 0 0 60px rgba(212, 255, 0, 0.08);
}
.seeker-screen { width: 100%; height: 100%; border-radius: 32px; overflow: hidden; background: #000; border: 1px solid rgba(255, 255, 255, 0.08); }
.seeker-screen img { width: 100%; height: 100%; object-fit: cover; display: block; transition: opacity 0.28s var(--ease); }
.float-proof {
  position: absolute; left: -12px; bottom: 72px;
  padding: 10px 14px; border-radius: 16px;
  background: rgba(14, 14, 18, 0.88); backdrop-filter: blur(18px);
  border: 1px solid var(--lime-bd);
  box-shadow: 0 18px 40px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(255, 255, 255, 0.1);
  display: flex; flex-direction: column; gap: 3px;
}
.float-k { font: 600 9.5px/1 var(--font-mono); letter-spacing: 0.12em; color: var(--lime); }
.float-v { font: 700 15px/1.1 var(--font-mono); color: var(--ink); }
.screen-pills { display: flex; flex-wrap: wrap; justify-content: center; gap: 5px; }
.screen-pill {
  appearance: none; border: 1px solid var(--line); background: var(--core); color: var(--sec);
  font: 500 10.5px/1 var(--font-mono); padding: 7px 11px; border-radius: 999px; cursor: pointer;
  transition: all 0.3s var(--ease);
}
.screen-pill:hover { color: var(--ink); border-color: var(--line-hi); }
.screen-pill.active { background: var(--ink); color: #000; border-color: var(--ink); font-weight: 700; }

/* Three-Yes Pitch Strip */
.section { padding: 84px 0; border-top: 1px solid var(--line); }
.yes-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; margin-top: 28px; }
.yes-core { padding: 24px; display: flex; flex-direction: column; justify-content: space-between; gap: 18px; }
.yes-q { margin: 0; font: 600 18px/1.35 var(--font-display); letter-spacing: -0.02em; color: var(--ink); }
.yes-a { display: inline-flex; align-items: center; gap: 8px; font: 700 11px/1 var(--font-mono); letter-spacing: 0.12em; color: var(--lime); }

/* Asymmetrical Custom Bento Grid */
.sec-head { max-width: 640px; margin-bottom: 36px; }
.sec-h2 { margin: 12px 0 10px; font: 700 clamp(28px, 4vw, 44px)/1.04 var(--font-display); letter-spacing: -0.03em; }
.sec-sub { margin: 0; color: var(--sec); font-size: 16px; }
.bento { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 18px; }
.b-7 { grid-column: span 7; }
.b-5 { grid-column: span 5; }
.b-4 { grid-column: span 4; }
.b-core { padding: 26px; display: flex; flex-direction: column; gap: 16px; }
.b-kicker { font: 600 10.5px/1 var(--font-mono); letter-spacing: 0.14em; color: var(--lime); text-transform: uppercase; }
.b-title { margin: 0; font: 700 22px/1.18 var(--font-display); letter-spacing: -0.02em; }
.b-copy { margin: 0; color: var(--sec); font-size: 14px; line-height: 1.55; }

/* Custom Comp 1: Live Spread Ruler + Mint Ranker */
.rwa-tabs { display: flex; flex-wrap: wrap; gap: 6px; }
.rwa-tab {
  appearance: none; border: 1px solid var(--line-hi); background: transparent; color: var(--sec);
  font: 700 11px/1 var(--font-mono); padding: 7px 12px; border-radius: 999px; cursor: pointer;
  transition: all 0.28s var(--ease);
}
.rwa-tab.active { background: var(--lime); color: #090b00; border-color: var(--lime); }
.mark-row { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.mark-big { font: 700 clamp(30px, 4vw, 42px)/1 var(--font-mono); letter-spacing: -0.03em; }
.save-badge { font: 700 11px/1 var(--font-mono); color: #090b00; background: var(--lime); padding: 6px 10px; border-radius: 999px; }
.ruler-box { padding: 14px 16px; border-radius: 14px; background: var(--core-hi); border: 1px solid var(--line); }
.ruler-track { position: relative; height: 6px; border-radius: 999px; background: rgba(255, 255, 255, 0.08); margin: 14px 0 10px; }
.ruler-cons { position: absolute; left: 50%; top: -5px; width: 2px; height: 16px; background: #fff; border-radius: 2px; }
.ruler-pin { position: absolute; top: -4px; width: 14px; height: 14px; border-radius: 50%; transform: translateX(-50%); transition: left 0.55s var(--ease); }
.ruler-pin.best { background: var(--lime); box-shadow: 0 0 14px var(--lime); }
.ruler-pin.worst { background: var(--crimson); box-shadow: 0 0 12px var(--crimson); }
.ruler-labels { display: flex; justify-content: space-between; font: 500 10.5px/1 var(--font-mono); color: var(--sec); }
.mint-list { display: flex; flex-direction: column; gap: 8px; }
.mint-row {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  padding: 11px 14px; border-radius: 13px; background: var(--core-hi); border: 1px solid var(--line);
}
.mint-row.best { border-color: var(--lime-bd); background: linear-gradient(90deg, rgba(212, 255, 0, 0.09), var(--core-hi) 56%); }
.mint-name { font: 700 14px/1.2 var(--font-display); display: flex; align-items: center; gap: 7px; }
.mint-meta { font: 500 10.5px/1.3 var(--font-mono); color: var(--sec); margin-top: 2px; }
.mint-right { text-align: right; font: 700 13.5px/1.2 var(--font-mono); }
.bps-ok { color: var(--lime); font-size: 11px; font-weight: 500; }
.bps-bad { color: var(--crimson); font-size: 11px; font-weight: 500; }

/* Custom Comp 2: Interactive Overpay Guardrail */
.guard-card {
  padding: 16px; border-radius: 16px;
  background: var(--crimson-bg); border: 1px solid rgba(255, 69, 58, 0.36);
  display: flex; flex-direction: column; gap: 12px;
  transition: background-color 0.4s var(--ease), border-color 0.4s var(--ease);
}
.guard-card.safe { background: var(--lime-bg); border-color: var(--lime-bd); }
.guard-top { display: flex; justify-content: space-between; align-items: center; font: 700 11px/1 var(--font-mono); color: #ff9c96; }
.guard-card.safe .guard-top { color: var(--lime); }
.guard-amt { font: 700 28px/1 var(--font-mono); color: var(--ink); }
.guard-btn {
  align-self: flex-start; appearance: none; border: 0; border-radius: 999px;
  padding: 9px 15px; font: 700 12px/1 var(--font-sans); cursor: pointer;
  background: var(--ink); color: #000; transition: transform 0.25s var(--ease);
}
.guard-btn:active { transform: scale(0.97); }

/* Custom Comp 3, 4, 5: Micro-widgets inside 4-col Bento tiles */
.trap-item {
  display: flex; justify-content: space-between; align-items: center;
  padding: 10px 12px; border-radius: 11px; background: var(--core-hi); border: 1px solid var(--line);
  font: 500 11.5px/1 var(--font-mono);
}
.trap-tag { color: var(--crimson); font-weight: 700; font-size: 10px; }
.pass-mini {
  padding: 15px; border-radius: 15px; background: linear-gradient(145deg, #17181d, #0d0e11);
  border: 1px solid var(--line-hi); display: flex; flex-direction: column; gap: 8px;
}
.pass-line { display: flex; justify-content: space-between; align-items: center; font: 600 11px/1 var(--font-mono); }
.ep-grid { display: flex; flex-wrap: wrap; gap: 7px; }
.ep-chip {
  text-decoration: none; font: 500 11px/1 var(--font-mono); color: var(--ink);
  background: var(--core-hi); border: 1px solid var(--line-hi); padding: 8px 10px; border-radius: 9px;
  transition: border-color 0.25s var(--ease), color 0.25s var(--ease);
}
.ep-chip:hover { border-color: var(--lime); color: var(--lime); }

/* Closing CTA & Legal */
.closing-core {
  padding: 52px 36px; text-align: center;
  background: radial-gradient(ellipse 70% 80% at 50% 0%, rgba(212, 255, 0, 0.1), var(--core) 68%);
  display: flex; flex-direction: column; align-items: center; gap: 16px;
}
.closing-core h2 { margin: 0; font: 700 clamp(30px, 4.4vw, 48px)/1.04 var(--font-display); letter-spacing: -0.03em; }
.legal-wrap { padding: 56px 0 80px; }
.legal-wrap h1 { margin: 12px 0 8px; font: 700 38px/1.06 var(--font-display); letter-spacing: -0.03em; }
.legal-wrap h2 { margin: 28px 0 8px; font: 700 18px/1.25 var(--font-display); }
.legal-wrap p, .legal-wrap li { color: var(--sec); }
.legal-wrap code { font-family: var(--font-mono); font-size: 12px; color: var(--lime); background: var(--core-hi); padding: 2px 6px; border-radius: 6px; }

.terms { overflow-wrap: anywhere; }
.terms p, .terms li { color: #b6bac3; line-height: 1.75; }
.terms a, .install-notice a { color: var(--lime); text-decoration: underline; text-underline-offset: 3px; }
.terms .terms-risk { border-left: 3px solid var(--lime); padding: 14px 20px; background: var(--shell); color: var(--ink); }
.terms .terms-meta, .terms .terms-tools, .terms .terms-links, .install-notice { font-size: 14px; }
.terms section, .terms nav { scroll-margin-top: 96px; }
.terms section { border-top: 1px solid var(--line); margin-top: 30px; }
.terms h2 { font-size: 21px; line-height: 1.25; }
.terms ol { columns: 2 290px; column-gap: 40px; padding-left: 24px; }
.terms li { break-inside: avoid; padding-block: 4px; }
.terms li a { color: var(--ink); }
.terms a:hover { color: var(--cyan); }
.terms-top { display: inline-block; margin-top: 18px; }
@media print {
  html, body, .terms p, .terms a, .terms h2, .terms .terms-risk { color: black; background: white; }
  .bg-atmo, .bg-grain, .island-wrap, footer, .terms nav, .terms-tools, .terms-top, .terms .eyebrow { display: none; }
  .page { display: block; min-height: 0; }
  .terms { padding: 0; font-size: 11pt; }
  .terms h2 { break-after: avoid; }
  .terms-links a::after { content: " (" attr(href) ")"; }
}

footer { margin-top: auto; border-top: 1px solid var(--line); padding: 28px 0 calc(48px + env(safe-area-inset-bottom, 0px)); font-size: 12px; color: var(--muted); }
.foot-inner { max-width: 1160px; margin: 0 auto; padding: 0 24px; display: flex; justify-content: space-between; gap: 16px; flex-wrap: wrap; align-items: center; }
.foot-links { display: flex; gap: 18px; flex-wrap: wrap; }
.foot-links a { color: var(--sec); text-decoration: none; display: inline-flex; align-items: center; gap: 6px; }
.foot-links a:hover { color: var(--ink); }
.foot-links svg { flex: none; }

/* Scroll Reveals (GPU-safe transform + opacity) */
.reveal { opacity: 0; transform: translateY(22px); transition: opacity 0.72s var(--ease), transform 0.72s var(--ease); transition-delay: var(--d, 0ms); }
.reveal.in { opacity: 1; transform: translateY(0); }

@media (max-width: 860px) {
  .island-status, .island-sep { display: none; }
}
@media (max-width: 767px) {
  .hero-grid, .yes-grid { grid-template-columns: 1fr; }
  .b-7, .b-5, .b-4 { grid-column: span 12; }
  .float-proof { position: static; margin-top: 4px; width: min(274px, 100%); }
  .island-links .hide-sm { display: none; }
  .wrap, .wrap-narrow { padding-inline: 16px; }
  .legal-wrap { padding-block: 42px 48px; }
  .foot-inner { padding-inline: 16px; }
  .hero { padding: 28px 0 48px; }
  .section { padding: 56px 0; }
  .closing-core { padding: 36px 20px; }
}
@media (max-width: 460px) {
  /* Install is also present in the link group. Keep the page within the footer width. */
  .island-nav > .cta-pill { display: none; }
  .island-nav { gap: 12px; padding-inline: 12px; }
  .island-links { gap: 12px; }
  .foot-links { max-width: 300px; row-gap: 12px; }
}
`;
