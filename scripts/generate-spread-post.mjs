#!/usr/bin/env node
/**
 * FairMark Live Social Post Generator
 * Pulls live cross-venue consensus, Solana mint rankings, and fake-OI traps
 * from https://fairmark.chainsona.dev and prints ready-to-paste X posts.
 *
 * Usage:
 *   node scripts/generate-spread-post.mjs
 *   node scripts/generate-spread-post.mjs --ids=nvidia,tesla,apple,gold --holiday
 */

const args = process.argv.slice(2);
const getArg = (prefix, fallback) => {
  const hit = args.find((a) => a.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : fallback;
};

const BASE = getArg("--base=", "https://fairmark.chainsona.dev").replace(/\/$/, "");
const IDS = getArg("--ids=", "nvidia,tesla,apple,gold")
  .split(",")
  .map((s) => s.trim().toLowerCase())
  .filter(Boolean);
const IS_HOLIDAY = args.includes("--holiday");

const fmtUsd = (n) =>
  n == null || !Number.isFinite(n)
    ? "—"
    : `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const fmtBps = (b) =>
  b == null || !Number.isFinite(b) ? "—" : `${b > 0 ? "+" : ""}${b.toFixed(1)} bps`;

async function fetchAsset(id) {
  const res = await fetch(`${BASE}/api/rwa/${encodeURIComponent(id)}`, {
    headers: { accept: "application/json", "user-agent": "FairMark-PostGen/1.0" },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} on ${id}`);
  return res.json();
}

async function main() {
  const rows = [];
  for (const id of IDS) {
    try {
      rows.push(await fetchAsset(id));
    } catch (err) {
      console.error(`[skip ${id}] ${err.message}`);
    }
  }
  if (rows.length === 0) {
    console.error("No RWA markets fetched from", BASE);
    process.exit(1);
  }

  const session = rows[0].session;
  const header = IS_HOLIDAY
    ? "Wall Street is closed for the holiday. Tokenized stocks on Solana aren't."
    : session?.tradFiOpen
      ? `Live FairMark Spread Check (${session.etTimeLabel})`
      : `Weekend Spread Report — Wall St closed (${session?.etTimeLabel || "off-hours"}), Solana live 24/7.`;

  const lines = rows.map((d) => {
    const rec = d.reconciliation;
    const best = rec.bestSolanaMint;
    const mintStr = best ? `${best.symbol} (${fmtBps(best.bpsVsConsensus)})` : "no SPL mint";
    return `• $${d.symbol}: ${fmtUsd(rec.consensusMarkUsd)} (${rec.healthyVenueCount} venues) · Best SPL: ${mintStr}`;
  });

  // Pick single sharpest overpay example (excluding unit-scale mismatch)
  let topAlert = null;
  for (const d of rows) {
    const rec = d.reconciliation;
    const best = rec.bestSolanaMint;
    const comparable = rec.solanaMints.filter(
      (m) => m.bpsVsConsensus != null && Math.abs(m.bpsVsConsensus) <= 3500
    );
    if (!best || comparable.length < 2) continue;
    const worst = comparable.reduce((a, b) =>
      (b.bpsVsConsensus ?? -Infinity) > (a.bpsVsConsensus ?? -Infinity) ? b : a
    );
    const savePer100 = (((worst.bpsVsConsensus ?? 0) - (best.bpsVsConsensus ?? 0)) / 10_000) * 100;
    if (!topAlert || savePer100 > topAlert.savePer100) {
      topAlert = { d, rec, best, worst, savePer100 };
    }
  }

  console.log("=== OPTION 1: MULTI-ASSET SPREAD REPORT (X SINGLE POST) ===\n");
  console.log(
    [
      header,
      "",
      ...lines,
      "",
      "Check the real consensus mark before swapping on @solanamobile Seeker.",
      "Consensus & rankings computed by FairMark · Data by @coingecko_api",
    ].join("\n")
  );

  if (topAlert && topAlert.savePer100 >= 0.5) {
    const { d, rec, best, worst, savePer100 } = topAlert;
    const trap = rec.trapVenues?.[0];
    console.log("\n=== OPTION 2: SINGLE-ASSET OVERPAY ALERT (X HOOK POST) ===\n");
    console.log(
      [
        `Right now on Solana, $${d.symbol} spans ${rec.solanaMintCount} competing SPL mints (${rec.healthyVenueCount} global venues, consensus ${fmtUsd(rec.consensusMarkUsd)}):`,
        "",
        `• #1 ${best.symbol} (${best.issuerName}): ${fmtBps(best.bpsVsConsensus)}`,
        `• Thin mint ${worst.symbol} (${worst.issuerName}): ${fmtBps(worst.bpsVsConsensus)}`,
        `-> Saves $${savePer100.toFixed(2)} per $100 before slippage.`,
        trap ? `• Fake-OI trap excluded: ${trap.market} (${trap.trapReason})` : null,
        "",
        "FairMark: see the real price on @solanamobile Seeker.",
        "Rankings & guardrails computed by FairMark · Data by @coingecko_api",
      ]
        .filter((l) => l !== null)
        .join("\n")
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
