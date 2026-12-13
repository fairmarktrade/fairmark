import { TERMS_URL } from "./terms.js";
import type { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { z } from "zod";
import { renderOrder } from "../web/presentation.js";
import { checkOrder } from "./order.js";
import { orderContract } from "./order-contract.js";
import { addressPattern, type TradingMarket } from "./trading-market.js";

export const marketPattern = /^[a-z0-9][a-z0-9-]{0,119}$/;
const schema = z
  .object({
    market: z.string().regex(marketPattern),
    side: z.enum(["buy", "sell"]),
    sizeUsd: z.number().min(1).max(10_000_000),
    feeBps: z.number().min(0).max(1000).default(0),
    limitBps: z.number().min(0).max(3500).default(100),
    mint: z.string().regex(addressPattern).optional(),
  })
  .strict()
  .refine((order) => order.side !== "sell" || order.mint, {
    message: "Sells require an exact Solana mint.",
    path: ["mint"],
  });

export function registerOrderRoutes(
  app: Hono,
  load: (id: string, pin?: string) => Promise<TradingMarket | null>,
) {
  const clients = new Map<string, number>();
  let reset = 0;
  app.get("/openapi.json", (c) =>
    c.json(orderContract(marketPattern.source, addressPattern.source)),
  );
  app.on(
    "POST",
    ["/api/v1/check", "/api/terminal"],
    async (c, next) => {
      c.header("Link", `<${TERMS_URL}>; rel="terms-of-service"`);
      await next();
    },
    bodyLimit({
      maxSize: 4096,
      onError: (c) => c.json({ error: "Maximum request is 4096 bytes." }, 413),
    }),
    async (c) => {
      c.header("Cache-Control", "private, no-store");
      if (c.req.path === "/api/terminal" && c.req.header("sec-fetch-site") !== "same-origin")
        return c.json({ error: "Use the order check API." }, 403);
      if (c.req.header("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json")
        return c.json({ error: "Send application/json." }, 415);
      const parsed = schema.safeParse(await c.req.json().catch(() => null));
      if (!parsed.success)
        return c.json({ error: "Invalid order.", fields: parsed.error.flatten() }, 400);
      // The production origin is reachable only through the Cloudflare tunnel.
      const now = Date.now();
      if (now >= reset) {
        clients.clear();
        reset = now + 60_000;
      }
      const client = c.req.header("cf-connecting-ip") || "local";
      const used = clients.get(client) ?? 0;
      if (used >= 30 || (!used && clients.size >= 5000)) {
        c.header("Retry-After", String(Math.ceil((reset - now) / 1000)));
        return c.json({ error: "Order check limit reached. Try again in a minute." }, 429);
      }
      clients.set(client, used + 1);
      try {
        const book = await load(parsed.data.market, parsed.data.mint);
        if (!book) return c.json({ error: "Unknown CoinGecko market ID." }, 404);
        const result = checkOrder(book, parsed.data);
        const checkedAt = new Date().toISOString();
        if (c.req.path === "/api/terminal") {
          c.header("Cross-Origin-Resource-Policy", "same-origin");
          c.header("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'");
          return c.html(renderOrder({ ...result, checkedAt, book }));
        }
        return c.json({
          ...result,
          checkedAt,
          attribution: "Data by Coingecko API",
          disclaimer: "FairMark estimates. No executable quote or investment advice.",
        });
      } catch {
        return c.json({ error: "Market inputs unavailable. Retry shortly." }, 503);
      }
    },
  );
}
