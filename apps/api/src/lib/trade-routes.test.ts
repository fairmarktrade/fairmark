import { it, expect, vi } from "vitest";
import { Hono } from "hono";
import { registerTradeRoutes } from "./trade-routes.js";
it("validates wallet, signature and order before any lookup", async () => {
  const app = new Hono();
  const load = vi.fn(async () => null);
  registerTradeRoutes(app, load);
  for (const [path, body] of [
    ["trade", { side: "sell", amount: "1" }],
    ["history", { wallet: "bad" }],
    ["history", { wallet: "Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh", signature: "invalid" }],
  ] as const) {
    const response = await app.request("/api/v1/" + path, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    expect(response.status).toBe(400);
    expect(response.headers.get("cache-control")).toContain("no-store");
  }
  expect(load).not.toHaveBeenCalled();
});
