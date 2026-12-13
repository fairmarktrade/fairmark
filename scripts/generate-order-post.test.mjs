import assert from "node:assert/strict";
import test from "node:test";
import { generateOrderPost } from "./generate-order-post.mjs";

const now = Date.parse("2026-12-13T10:01:00Z");
const order = { market: "nvidia", side: "buy", sizeUsd: 1000, feeBps: 10, limitBps: 100 };

function snapshot() {
  const mint = "1".repeat(32);
  const ladder = [
    { sizeUsd: 500, decision: "WARN", costBps: -5, costUsd: -0.25 },
    { sizeUsd: 1000, decision: "WARN", costBps: 20, costUsd: 2 },
    { sizeUsd: 2000, decision: "BLOCK", costBps: 105, costUsd: 21 },
  ].map((row) => ({ ...row, mint, symbol: "TEST" }));
  const reasons = ["FREEZE_AUTHORITY", "SYMBOL_SHARED"];
  return {
    checkedAt: "2026-12-13T10:00:00.000Z",
    order: { ...order },
    decision: "WARN",
    reasons,
    selected: { ...ladder[1], reasons },
    ladder,
  };
}

test("one production check yields separate, bounded post and replay instructions", async () => {
  const { post, reply } = await generateOrderPost(
    async (url, init) => {
      assert.equal(url, "https://fairmark.trade/api/v1/check");
      assert.equal(init.method, "POST");
      assert.equal(init.headers["content-type"], "application/json");
      assert.deepEqual(JSON.parse(init.body), order);
      return Response.json(snapshot());
    },
    () => now,
  );
  assert.match(post, /\$500 WARN .*\$1,000 WARN .*\$2,000 BLOCK/s);
  assert.match(post, /Calculated 2026-12-13 10:00 UTC\. Inputs may be older\./);
  assert.match(post, /simulation/);
  assert.match(post, /-5 bps/);
  assert.match(post, /No offer or advice/);
  assert.match(post, /Data by @coingecko_api/);
  assert.match(reply, /https:\/\/www\.coingecko\.com\/en\/api/);
  assert.doesNotMatch(post, /TEST|11111|fairmark\.trade/);
  assert.match(reply, /freeze authority/);
  assert.match(reply, /shared ticker/);
  assert.match(reply, /10 bps/);
  assert.match(reply, /https:\/\/fairmark\.trade\/\?market=nvidia/);
  assert.ok(post.length <= 280 && reply.length <= 280);
});

test("preserves cost blocks and all selected warnings even with a long reason list", async () => {
  const data = snapshot();
  data.reasons.push("COST_LIMIT", "DEPTH_WARNING", "MINT_AUTHORITY", "UNKNOWN_AUTHORITY");
  for (const row of data.ladder) {
    Object.assign(row, { decision: "BLOCK", costBps: 150.25, costUsd: row.sizeUsd * 0.015025 });
  }
  data.decision = "BLOCK";
  Object.assign(data.selected, data.ladder[1]);
  const { post, reply } = await generateOrderPost(
    async () => Response.json(data),
    () => now,
  );
  assert.match(post, /\$1,000 BLOCK/);
  assert.match(reply, /cost limit/);
  assert.match(reply, /authority checks/);
  assert.ok(post.length <= 280 && reply.length <= 280);
});

test("no post on HTTP failure or malformed JSON", async () => {
  await assert.rejects(
    generateOrderPost(async () => new Response("", { status: 429 })),
    /429/,
  );
  await assert.rejects(generateOrderPost(async () => new Response("broken")));
});

test("rejects stale, incomplete or inconsistent checks", async () => {
  for (const change of [
    (s) => (s.checkedAt = "2026-12-13T09:58:59.999Z"),
    (s) => (s.checkedAt = "2026-12-13T10:05:00.000Z"),
    (s) => (s.checkedAt = "broken"),
    (s) => (s.order.feeBps = 0),
    (s) => (s.order.mint = "1".repeat(32)),
    (s) => s.ladder.pop(),
    (s) => (s.ladder[2].sizeUsd = 1000),
    (s) => (s.ladder[0].decision = "OK"),
    (s) => (s.ladder[0].costBps = null),
    (s) => (s.ladder[0].costUsd = 20),
    (s) => (s.ladder[1].decision = "ALLOW"),
    (s) => (s.selected = null),
    (s) => (s.selected.reasons = []),
    (s) => s.reasons.push("UNKNOWN"),
    (s) => (s.reasons = []),
  ]) {
    const data = snapshot();
    change(data);
    await assert.rejects(
      generateOrderPost(
        async () => Response.json(data),
        () => now,
      ),
      String(change),
    );
  }
});
