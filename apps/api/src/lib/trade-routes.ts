import type { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { z } from "zod";
import { TradeError, executeQuote, tradeSchema, publicKey } from "./execution.js";
import { tradeHistory } from "./trade-history.js";
import type { Book } from "./order.js";
const historySchema = z
  .object({
    wallet: publicKey,
    before: z
      .string()
      .regex(/^[1-9A-HJ-NP-Za-km-z]{64,88}$/)
      .optional(),
    signature: z
      .string()
      .regex(/^[1-9A-HJ-NP-Za-km-z]{64,88}$/)
      .optional(),
  })
  .strict()
  .refine((d) => !(d.signature && d.before));
export function registerTradeRoutes(
  app: Hono,
  load: (id: string, mint: string) => Promise<Book | null>,
) {
  let reset = 0;
  const budget = new Map<string, number>();
  app.on("POST", ["/api/v1/trade", "/api/v1/history"], bodyLimit({ maxSize: 2048 }), async (c) => {
    c.header("Cache-Control", "private, no-store");
    const ip = c.req.header("cf-connecting-ip") || "local";
    if (Date.now() > reset) {
      budget.clear();
      reset = Date.now() + 60000;
    }
    const used = budget.get(ip) || 0;
    if (used >= 24 || (!used && budget.size >= 5000))
      return c.json({ error: "Too many requests. Wait one minute." }, 429);
    budget.set(ip, used + 1);
    if (c.req.header("content-type")?.split(";")[0] !== "application/json")
      return c.json({ error: "Send JSON." }, 415);
    const body = await c.req.json().catch(() => null);
    try {
      if (c.req.path.endsWith("/history")) {
        const p = historySchema.safeParse(body);
        if (!p.success) return c.json({ error: "Invalid wallet or signature." }, 400);
        return c.json(await tradeHistory(p.data.wallet, p.data.signature, p.data.before));
      }
      const p = tradeSchema.safeParse(body);
      if (!p.success)
        return c.json({ error: "Check market, mint, input amount, cost and slippage." }, 400);
      const book = await load(p.data.market, p.data.mint);
      if (!book) return c.json({ error: "Market unavailable." }, 404);
      return c.json(await executeQuote(p.data, book));
    } catch (e) {
      if (e instanceof TradeError) return c.json({ error: e.message }, 422);
      return c.json({ error: "Provider unavailable. Retry shortly." }, 503);
    }
  });
}
