import type { Hono } from "hono";
import { z } from "zod";
import { buildJupiterSwapTx, fetchJupiterQuote, SOL_MINT, USDC_MINT } from "./solana.js";

const quoteQuerySchema = z.object({
  inputMint: z.string().default(USDC_MINT),
  outputMint: z.string().min(32),
  amount: z.string().regex(/^\d+$/),
  slippageBps: z.coerce.number().int().min(10).max(1500).default(100),
});

const swapBuildSchema = z.object({
  userPublicKey: z.string().min(32),
  quoteResponse: z.record(z.string(), z.unknown()),
});

/** Jupiter quote and compact Version 0 swap build, kept out of the route entrypoint. */
export function registerSwapRoutes(app: Hono): void {
  app.get("/api/swap/quote", async (c) => {
    const parsed = quoteQuerySchema.safeParse({
      inputMint: c.req.query("inputMint") || USDC_MINT,
      outputMint: c.req.query("outputMint"),
      amount: c.req.query("amount"),
      slippageBps: c.req.query("slippageBps") || 100,
    });
    if (!parsed.success) {
      return c.json({ error: parsed.error.flatten() }, 400);
    }
    try {
      const quote = await fetchJupiterQuote(parsed.data);
      return c.json({
        ...quote,
        supportedPayMints: { SOL: SOL_MINT, USDC: USDC_MINT },
      });
    } catch (err) {
      return c.json({ error: err instanceof Error ? err.message : "Jupiter quote failed" }, 502);
    }
  });

  app.post("/api/swap/build", async (c) => {
    const body = await c.req.json().catch(() => null);
    const parsed = swapBuildSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: parsed.error.flatten() }, 400);
    }
    try {
      const tx = await buildJupiterSwapTx(parsed.data);
      return c.json(tx);
    } catch (err) {
      return c.json({ error: err instanceof Error ? err.message : "Swap build failed" }, 502);
    }
  });
}
