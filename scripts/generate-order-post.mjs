#!/usr/bin/env node
// Prints a draft and reply only. Running this submits one check under https://fairmark.trade/terms.
import { pathToFileURL } from "node:url";

const order = { market: "nvidia", side: "buy", sizeUsd: 1000, feeBps: 10, limitBps: 100 };
const flags = {
  COST_LIMIT: "cost limit exceeded",
  DEPTH_WARNING: "thin liquidity",
  SYMBOL_SHARED: "shared ticker",
  FREEZE_AUTHORITY: "active freeze authority",
  MINT_AUTHORITY: "active mint authority",
  UNKNOWN_AUTHORITY: "incomplete authority checks",
};

function validRow(row, size) {
  // Both costs are independently rounded to two decimals. A rounded 100 can be on either side.
  return (
    row?.sizeUsd === size &&
    typeof row.mint === "string" &&
    /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(row.mint) &&
    Number.isFinite(row.costUsd) &&
    Number.isFinite(row.costBps) &&
    Math.abs(row.costUsd - (row.costBps * size) / 10000) <= 0.0061 &&
    (row.decision === "BLOCK"
      ? row.costBps >= order.limitBps
      : ["ALLOW", "WARN"].includes(row.decision) && row.costBps <= order.limitBps)
  );
}

function validate({ checkedAt, order: echo, decision, reasons, selected, ladder }, now) {
  const time = Date.parse(checkedAt);
  // Match the terminal's two-minute expiry. The API does not timestamp individual inputs.
  if (
    !Number.isFinite(time) ||
    new Date(time).toISOString() !== checkedAt ||
    now - time >= 120_000 ||
    time - now > 5_000
  ) {
    throw new Error("Missing, invalid or expired calculation time.");
  }
  if (
    !echo ||
    "mint" in echo ||
    Object.keys(order).some((key) => order[key] !== echo[key]) ||
    !Array.isArray(ladder) ||
    ladder.length !== 3 ||
    ![500, 1000, 2000].every((size, i) => validRow(ladder[i], size))
  ) {
    throw new Error("Order mismatch or missing size estimates.");
  }
  if (
    !selected ||
    !Array.isArray(reasons) ||
    reasons.some((key) => typeof key !== "string" || !Object.hasOwn(flags, key)) ||
    JSON.stringify(reasons) !== JSON.stringify(selected.reasons) ||
    decision !== (reasons.includes("COST_LIMIT") ? "BLOCK" : reasons.length ? "WARN" : "ALLOW") ||
    decision !== selected.decision ||
    ["mint", "decision", "costBps", "costUsd"].some((key) => selected[key] !== ladder[1][key])
  ) {
    throw new Error("Inconsistent decision or unknown warning.");
  }
}

export async function generateOrderPost(request = fetch, clock = Date.now) {
  const response = await request("https://fairmark.trade/api/v1/check", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(order),
    redirect: "error",
    signal: AbortSignal.timeout(24_000),
  });
  if (!response.ok) throw new Error(`Order check failed (HTTP ${response.status}).`);
  const data = await response.json().catch(() => {
    throw new Error("Invalid order response.");
  });
  validate(data, clock());
  const time = data.checkedAt.slice(0, 16).replace("T", " ");
  const post = [
    "FairMark · Solana Nvidia buy simulation vs. mark",
    data.ladder
      .map((r) => `$${r.sizeUsd.toLocaleString("en-US")} ${r.decision} (${r.costBps} bps)`)
      .join("\n"),
    "10 bps fee, 100 bps limit.",
    `Calculated ${time} UTC. Inputs may be older.`,
    "No offer or advice.",
    "Data by @coingecko_api",
  ].join("\n");
  const reply = [
    data.reasons.length
      ? `$1,000 flags include ${data.reasons.map((key) => flags[key]).join(", ")}.`
      : "At $1,000 the model flagged no issues. Execution can differ.",
    "Buy · $1,000 · 10 bps fee · 100 bps limit",
    "https://fairmark.trade/?market=nvidia",
    "https://www.coingecko.com/en/api",
  ].join("\n");
  if (post.length > 280 || reply.length > 280) throw new Error("Draft exceeds 280 characters.");
  return { post, reply };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const { post, reply } = await generateOrderPost();
    console.log(`POST\n\n${post}\n\nREPLY\n\n${reply}`);
  } catch (error) {
    console.error("No draft generated.", error.message);
    process.exitCode = 1;
  }
}
