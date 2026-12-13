import type { Order, OrderResult } from "../lib/order.js";
import type { TradingMarket } from "../lib/trading-market.js";
export interface Market {
  id: string;
  symbol: string;
  name: string;
  assetType: string;
  image?: string | null;
  priceUsd?: number | null;
  change24hPct?: number | null;
}
export type Snapshot = OrderResult & { book: TradingMarket; checkedAt: string };
export type Fields = Record<keyof Order, string>;
export function ticket({ market, side, mint, sizeUsd, feeBps, limitBps }: Fields): Order | null {
  const valid = (v: string, min: number, max: number) =>
    typeof v === "string" && v.trim() !== "" && +v >= min && +v <= max;
  if (
    !/^[a-z0-9][a-z0-9-]{0,119}$/.test(market) ||
    (side !== "buy" && side !== "sell") ||
    ((mint || side === "sell") && !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(mint)) ||
    !valid(sizeUsd, 1, 1e7) ||
    !valid(feeBps, 0, 1000) ||
    !valid(limitBps, 0, 3500)
  )
    return null;
  return {
    market,
    side,
    sizeUsd: +sizeUsd,
    feeBps: +feeBps,
    limitBps: +limitBps,
    ...(mint ? { mint } : {}),
  };
}

export function readSaved(value: string): Order[] {
  try {
    const rows: Order[] = JSON.parse(value);
    if (!Array.isArray(rows)) return [];
    return rows.slice(0, 20).flatMap((row) => {
      if (
        !row ||
        typeof row.market !== "string" ||
        (typeof row.mint !== "string" && row.mint != null)
      )
        return [];
      const parsed = ticket({
        ...row,
        mint: row.mint ?? "",
        sizeUsd: String(row.sizeUsd),
        feeBps: String(row.feeBps),
        limitBps: String(row.limitBps),
      });
      return parsed ? [parsed] : [];
    });
  } catch {
    return [];
  }
}
export function local(key: string) {
  try {
    return localStorage.getItem("fm." + key) ?? "[]";
  } catch {
    return "[]";
  }
}
export function store(key: string, value: unknown) {
  try {
    localStorage.setItem("fm." + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
export function favorites(): Market[] {
  try {
    const rows: Market[] = JSON.parse(local("stars"));
    return rows
      .filter((r) => r && [r.name, r.id, r.symbol, r.assetType].every((v) => typeof v === "string"))
      .slice(0, 100);
  } catch {
    return [];
  }
}

export async function request<T>(url: string, order?: Order, signal?: AbortSignal): Promise<T> {
  const response = await fetch(url, {
    signal,
    cache: "no-store",
    ...(order !== undefined
      ? {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(order),
        }
      : {}),
  });
  const body = await response.json();
  if (!response.ok)
    throw new Error(typeof body.error === "string" ? body.error : "Request failed. Please retry.");
  return body as T;
}

type Check = Pick<Snapshot, "order" | "decision"> & { book: { symbol: string } };
export function transition(previous: Check | null, next: Check) {
  if (
    !previous ||
    previous.decision === next.decision ||
    JSON.stringify(previous.order) !== JSON.stringify(next.order)
  )
    return "";
  return next.book.symbol + " · " + previous.decision + " → " + next.decision;
}

export async function display(order: Order, signal: AbortSignal) {
  const res = await fetch("/api/terminal", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(order),
    signal,
    cache: "no-store",
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(typeof error.error === "string" ? error.error : "Market check unavailable.");
  }
  const doc = new DOMParser().parseFromString(await res.text(), "text/html");
  const meta = doc.querySelector("article")?.dataset;
  const receipt = doc.querySelector<HTMLTemplateElement>("#receipt");
  const decision = receipt?.content.querySelector<HTMLElement>("[data-decision]")?.dataset.decision;
  if (
    meta?.market !== order.market ||
    !meta.symbol ||
    !meta.name ||
    !meta.type ||
    (decision !== "ALLOW" && decision !== "WARN" && decision !== "BLOCK")
  )
    throw new Error("Market changed. Retry.");
  const book = { symbol: meta.symbol, name: meta.name, id: meta.market, assetType: meta.type };
  const fragment = (key: string) => doc.getElementById(key)!.innerHTML;
  return { order, book, decision: decision as Snapshot["decision"], fragment, doc };
}
export type Display = Awaited<ReturnType<typeof display>>;
