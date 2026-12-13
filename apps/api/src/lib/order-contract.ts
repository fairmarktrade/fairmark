import { TERMS_URL } from "./terms.js";
import { reasonText } from "./order.js";

export function orderContract(marketPattern: string, mintPattern: string) {
  const number = { type: "number" };
  const text = { type: "string" };
  const cost = { type: ["number", "null"] };
  const decision = { type: "string", enum: ["ALLOW", "WARN", "BLOCK"] };
  const reasons = { type: "array", items: { type: "string", enum: Object.keys(reasonText) } };
  const object = (properties: Record<string, unknown>, required = Object.keys(properties)) => ({
    type: "object",
    properties,
    required,
  });
  const order = {
    ...object(
      {
        market: { ...text, pattern: marketPattern, description: "CoinGecko RWA ID, e.g. nvidia" },
        side: { ...text, enum: ["buy", "sell"] },
        sizeUsd: {
          ...number,
          minimum: 1,
          maximum: 10_000_000,
          description: "USD value of tokens at the reference mark",
        },
        limitBps: { ...number, minimum: 0, maximum: 3500, default: 100 },
        feeBps: {
          ...number,
          minimum: 0,
          maximum: 1000,
          default: 0,
          description: "External fee on modeled cash",
        },
        mint: {
          ...text,
          pattern: mintPattern,
          description: "Exact Solana address. Required for sells.",
        },
      },
      ["market", "side", "sizeUsd"],
    ),
    additionalProperties: false,
    if: { properties: { side: { const: "sell" } } },
    then: { required: ["mint"] },
  };
  const comparison = object({
    mint: text,
    symbol: text,
    decision,
    reasons,
    costBps: cost,
    costUsd: cost,
    impactUsd: cost,
    gapUsd: cost,
    feeUsd: cost,
  });
  const result = object({
    order,
    decision,
    reasons,
    selected: { anyOf: [comparison, { type: "null" }] },
    comparisons: { type: "array", items: comparison },
    ladder: {
      type: "array",
      items: object({
        sizeUsd: number,
        mint: { type: ["string", "null"] },
        symbol: { type: ["string", "null"] },
        decision,
        costBps: cost,
        costUsd: cost,
      }),
    },
    checkedAt: { ...text, format: "date-time" },
    attribution: text,
    disclaimer: text,
  });
  const json = (schema: unknown) => ({ "application/json": { schema } });
  const error = (description: string) => ({ description, content: json(object({ error: text })) });
  return {
    openapi: "3.1.0",
    info: {
      title: "FairMark order checks",
      termsOfService: TERMS_URL,
      version: "1.0.0",
      description: `By submitting a check after this notice, you agree to the FairMark Terms of Use at ${TERMS_URL}. 30 checks per minute per IP. Positive costs are adverse. Estimates only. Data by Coingecko API. No market data redistribution.`,
    },
    paths: {
      "/api/v1/trade": {
        post: {
          operationId: "quoteTrade",
          summary:
            "Exact input Jupiter quote and optional unsigned wallet simulation. USDC leg fee 10 bps.",
          requestBody: {
            required: true,
            content: json(
              object(
                {
                  market: { ...text, pattern: marketPattern },
                  mint: { ...text, pattern: mintPattern },
                  side: { ...text, enum: ["buy", "sell"] },
                  amount: {
                    ...text,
                    description: "Decimal USDC on buys, unscaled token units on sells",
                  },
                  wallet: { ...text, pattern: mintPattern },
                  slippageBps: { type: "integer", minimum: 1, maximum: 200 },
                  limitBps: { ...number, minimum: 0, maximum: 3500 },
                },
                ["market", "mint", "side", "amount", "slippageBps", "limitBps"],
              ),
            ),
          },
          responses: {
            "200": {
              description:
                "Inspect blocked, warnings, minimum and expiresAt. Only prepared.transaction contains simulated unsigned mainnet bytes in base64.",
            },
            "422": error("Route unavailable"),
            "429": error("Rate limited"),
          },
        },
      },
      "/api/v1/history": {
        post: {
          operationId: "tradeHistory",
          summary: "Recent Jupiter USDC swaps or one signature for this wallet",
          requestBody: {
            required: true,
            content: json(
              object(
                {
                  wallet: { ...text, pattern: mintPattern },
                  signature: text,
                  before: {
                    ...text,
                    description: "Use nextBefore from the previous page. Omit signature.",
                  },
                },
                ["wallet"],
              ),
            ),
          },
          responses: {
            "200": {
              description:
                "Rows with observed amounts, status, partial coverage and optional nextBefore cursor.",
            },
          },
        },
      },

      "/api/v1/check": {
        post: {
          operationId: "checkOrder",
          summary: "Test a Solana tokenized asset order against your cost limit",
          requestBody: { required: true, content: json(order) },
          responses: {
            "200": {
              description: "Decision including blocked or unavailable estimates",
              content: json(result),
            },
            "400": error("Invalid order"),
            "404": error("Unknown market"),
            "413": error("Body exceeds 4096 bytes"),
            "415": error("JSON required"),
            "429": {
              ...error("Rate limited"),
              headers: { "Retry-After": { schema: { type: "integer" } } },
            },
            "503": error("Market inputs unavailable"),
          },
        },
      },
    },
    "x-fairmark-reasons": reasonText,
  };
}
