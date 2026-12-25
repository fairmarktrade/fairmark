import { Hono } from "hono";
import { describe, expect, it } from "vitest";
import { registerCrawlerRoutes, SITE_ORIGIN } from "./crawler-routes.js";

function makeApp() {
  const app = new Hono();
  registerCrawlerRoutes(app);
  return app;
}

describe("FairMark crawler and AI agent discovery routes", () => {
  it("serves /robots.txt with AI search bots allowed and sitemap URL", async () => {
    const res = await makeApp().request("/robots.txt");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/plain");
    const body = await res.text();
    expect(body).toContain("User-agent: *");
    expect(body).toContain("User-agent: OAI-SearchBot");
    expect(body).toContain("User-agent: PerplexityBot");
    expect(body).toContain("Disallow: /api/wallet/");
    expect(body).toContain("Disallow: /api/swap/");
    expect(body).toContain(`Sitemap: ${SITE_ORIGIN}/sitemap.xml`);
  });

  it("serves /sitemap.xml with canonical public URLs", async () => {
    const res = await makeApp().request("/sitemap.xml");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("application/xml");
    const body = await res.text();
    expect(body).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(body).toContain(`<loc>${SITE_ORIGIN}/</loc>`);
    expect(body).toContain(`<loc>${SITE_ORIGIN}/developers</loc>`);
    expect(body).toContain(`<loc>${SITE_ORIGIN}/seeker</loc>`);
    expect(body).toContain(`<loc>${SITE_ORIGIN}/llms.txt</loc>`);
    expect(body).toContain(`<loc>${SITE_ORIGIN}/SKILL.md</loc>`);
  });

  it("serves /llms.txt with factual API map and non-custodial disclosure", async () => {
    const res = await makeApp().request("/llms.txt");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/plain");
    const body = await res.text();
    expect(body).toContain("# FairMark");
    expect(body).toContain("POST /api/v1/check");
    expect(body).toContain("GET /openapi.json");
    expect(body).toContain("10 bps");
    expect(body).toContain(`${SITE_ORIGIN}/SKILL.md`);
  });

  it("serves identical text/markdown at /SKILL.md and /skill.md", async () => {
    const app = makeApp();
    const upper = await app.request("/SKILL.md");
    const lower = await app.request("/skill.md");
    expect(upper.status).toBe(200);
    expect(lower.status).toBe(200);
    expect(upper.headers.get("content-type")).toContain("text/markdown");
    expect(lower.headers.get("content-type")).toContain("text/markdown");
    const upperBody = await upper.text();
    const lowerBody = await lower.text();
    expect(upperBody).toBe(lowerBody);
    expect(upperBody).toMatch(/^---\nname: fairmark\n/);
    expect(upperBody).toContain("POST /api/v1/check");
    expect(upperBody).toContain("mint");
    expect(upperBody).toContain("never accepts private keys");
  });
});
