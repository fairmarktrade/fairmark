import { sample } from "../web/sample.js";
import { Hono } from "hono";
import { describe, it, expect, vi } from "vitest";
import { registerOrderRoutes } from "./order-routes.js";

const valid = { market: "nvidia", side: "buy", sizeUsd: 1000 };
const fixture = {
  ...sample().book,
  listings: [],
  sparkline: [[1797100000123, 128.39024853] as [number, number]],
};
function setup() {
  const app = new Hono();
  const load = vi.fn(async () => fixture);
  registerOrderRoutes(app, load);
  const post = (body: unknown, url = "/api/v1/check") =>
    app.request(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Sec-Fetch-Site": "same-origin" },
      body: JSON.stringify(body),
    });
  return { app, post, load };
}
describe("order API", () => {
  it("links terms from OpenAPI and from successful and rejected requests", async () => {
    const { app, post } = setup();
    const info = (await (await app.request("/openapi.json")).json()).info;
    expect(info.termsOfService).toBe("https://fairmark.trade/terms");
    for (const path of ["/api/v1/check", "/api/terminal"]) {
      for (const [data, status] of [
        [valid, 200],
        [{}, 400],
        ["a".repeat(4200), 413],
      ] as const) {
        const response = await post(data, path);
        expect(response.status).toBe(status);
        expect(response.headers.get("link")).toContain(
          '<https://fairmark.trade/terms>; rel="terms-of-service"',
        );
      }
    }
  });
  it("validates all inputs before market access", async () => {
    const { app, post, load } = setup();
    for (const part of [
      { market: "../a" },
      { market: "" },
      { side: "sell" },
      { mint: "NVDAX" },
      { sizeUsd: "10" },
      { limitBps: -1 },
      { feeBps: 1001 },
      { sizeUsd: 10_000_001 },
      { side: "bid" },
      { price: 1 },
    ]) {
      expect((await post({ ...valid, ...part })).status).toBe(400);
    }
    expect((await post("a".repeat(4200))).status).toBe(413);
    expect((await app.request("/api/v1/check", { method: "POST", body: "{}" })).status).toBe(415);
    expect(load).not.toHaveBeenCalled();
  });
  it("returns attributed decisions without republishing the display payload", async () => {
    const { post } = setup();
    const res = await post(valid);
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toContain("no-store");
    const result = await res.json();
    expect(result).toMatchObject({
      decision: "BLOCK",
      order: { ...valid, limitBps: 100, feeBps: 0 },
      attribution: "Data by Coingecko API",
    });
    for (const key of ["book", "sparkline", "mark", "listings"])
      expect(result).not.toHaveProperty(key);
  });
  it("only sends rendered views even if a direct client supplies same-origin metadata", async () => {
    const { post } = setup();
    const res = await post(valid, "/api/terminal");
    expect(res.headers.get("content-type")).toContain("text/html");
    const html = await res.text();
    expect(html).toContain('id="instrument"');
    expect(html).toContain("Data by Coingecko API");
    expect(html).not.toMatch(/"book"|"sparkline"|1797100000123|128\.39024853/);
  });
  it("restricts display observations to same-origin browser requests", async () => {
    const { app, load } = setup();
    const response = await app.request("/api/terminal", {
      method: "POST",
      headers: { "content-type": "application/json", "sec-fetch-site": "cross-site" },
      body: JSON.stringify(valid),
    });
    expect(response.status).toBe(403);
    expect(load).not.toHaveBeenCalled();
  });
  it("sanitizes errors, distinguishes unknown markets and publishes the contract", async () => {
    const { app, load, post } = setup();
    load.mockRejectedValueOnce(new Error("secret"));
    const failed = await post(valid);
    expect(failed.status).toBe(503);
    expect(await failed.text()).not.toContain("secret");
    load.mockResolvedValueOnce(null as never);
    expect((await post(valid)).status).toBe(404);
    const schema = await app.request("/openapi.json");
    expect(await schema.json()).toHaveProperty(["paths", "/api/v1/check", "post"]);
  });
  it("bounds requests even when a client changes market", async () => {
    const { post, load } = setup();
    for (let i = 0; i < 30; i++) await post(valid);
    const response = await post({ ...valid, market: "tesla" });
    expect(response.status).toBe(429);
    expect(response.headers.has("retry-after")).toBe(true);
    expect(load).toHaveBeenCalledTimes(30);
  });
});
