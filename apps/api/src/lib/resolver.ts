import type { RwaListItem } from "./coingecko.js";

const COMMON_ALIASES: Record<string, string> = {
  nvda: "nvidia",
  nvdax: "nvidia",
  nvdaon: "nvidia",
  nvdia: "nvidia",
  nvidia: "nvidia",
  tsla: "tesla",
  tslax: "tesla",
  tslaon: "tesla",
  tesla: "tesla",
  aapl: "apple",
  aaplx: "apple",
  aaplon: "apple",
  apple: "apple",
  spy: "spdr-s-p-500-etf-trust",
  spyx: "spdr-s-p-500-etf-trust",
  sp500: "spdr-s-p-500-etf-trust",
  qqq: "invesco-qqq-trust",
  qqqx: "invesco-qqq-trust",
  gold: "gold",
  xau: "gold",
  paxg: "gold",
  xaut: "gold",
  gld: "gold",
  gldx: "gold",
  silver: "silver",
  xag: "silver",
  slv: "silver",
  msft: "microsoft",
  msftx: "microsoft",
  amzn: "amazon",
  amznx: "amazon",
  meta: "meta-platforms",
  metax: "meta-platforms",
  googl: "alphabet",
  goog: "alphabet",
  googlx: "alphabet",
  coin: "coinbase-global",
  coinx: "coinbase-global",
  mstr: "strategy",
  mstrx: "strategy",
  ant: "anthropic",
  anthropic: "anthropic",
  spacex: "spacex",
  spcx: "spacex",
  hood: "robinhood-markets",
  hoodx: "robinhood-markets",
  crcl: "circle-internet-group",
  amd: "advanced-micro-devices",
  amdx: "advanced-micro-devices",
};

const BASE58_MINT_RE = /\b[1-9A-HJ-NP-Za-km-z]{32,44}\b/g;
const CASHTAG_RE = /\$([A-Za-z][A-Za-z0-9._-]{1,12})\b/g;

export interface ResolvedQuery {
  rawInput: string;
  extractedTicker: string | null;
  extractedMint: string | null;
  matchedRwa: RwaListItem | null;
  candidates: RwaListItem[];
}

export function extractTokensFromSharedText(text: string): {
  cashtags: string[];
  mints: string[];
  words: string[];
} {
  const cashtags: string[] = [];
  for (const m of text.matchAll(CASHTAG_RE)) {
    cashtags.push(m[1].toLowerCase());
  }
  const mints = Array.from(text.matchAll(BASE58_MINT_RE)).map((m) => m[0]);
  const words = text
    .toLowerCase()
    .replace(/https?:\/\/\S+/g, " ")
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 2 && w.length <= 20);
  return { cashtags, mints, words };
}

export function resolveSharedTextToRwa(
  rawInput: string,
  catalog: RwaListItem[]
): ResolvedQuery {
  const trimmed = rawInput.trim();
  const lower = trimmed.toLowerCase();
  const { cashtags, mints, words } = extractTokensFromSharedText(trimmed);

  const byId = new Map(catalog.map((c) => [c.id.toLowerCase(), c]));
  const bySymbol = new Map<string, RwaListItem[]>();
  for (const item of catalog) {
    const sym = item.symbol.toLowerCase();
    if (!bySymbol.has(sym)) bySymbol.set(sym, []);
    bySymbol.get(sym)!.push(item);
  }

  const lookupToken = (tok: string): RwaListItem | null => {
    const clean = tok.toLowerCase().replace(/^\$/, "");
    // Strip common tokenized suffixes (x, on, b, c)
    const stripped = clean.replace(/(x|on)$/, "");
    const aliasTarget = COMMON_ALIASES[clean] ?? COMMON_ALIASES[stripped];
    if (aliasTarget) {
      if (byId.has(aliasTarget)) return byId.get(aliasTarget)!;
      const byAliasSym = bySymbol.get(aliasTarget);
      if (byAliasSym?.length) return byAliasSym[0];
      const byName = catalog.find(
        (c) =>
          c.id.toLowerCase().includes(aliasTarget) ||
          c.name.toLowerCase().includes(aliasTarget)
      );
      if (byName) return byName;
      return {
        id: aliasTarget,
        symbol: (stripped || clean).toUpperCase(),
        name: aliasTarget,
        asset_type: "stock",
      };
    }
    if (byId.has(clean)) return byId.get(clean)!;
    const exactSym = bySymbol.get(clean);
    if (exactSym?.length) return exactSym[0];
    if (stripped !== clean && stripped.length >= 2) {
      const strippedSym = bySymbol.get(stripped);
      if (strippedSym?.length) return strippedSym[0];
    }
    return null;
  };

  // Priority 1: explicit $CASHTAG
  for (const tag of cashtags) {
    const hit = lookupToken(tag);
    if (hit) {
      return {
        rawInput,
        extractedTicker: tag.toUpperCase(),
        extractedMint: mints[0] ?? null,
        matchedRwa: hit,
        candidates: [hit],
      };
    }
  }

  // Priority 2: direct query exact match
  const direct = lookupToken(lower);
  if (direct) {
    return {
      rawInput,
      extractedTicker: direct.symbol.toUpperCase(),
      extractedMint: mints[0] ?? null,
      matchedRwa: direct,
      candidates: [direct],
    };
  }

  // Priority 3: scan words in shared tweet/message for known alias or symbol
  for (const w of words) {
    if (COMMON_ALIASES[w]) {
      const hit = lookupToken(w);
      if (hit) {
        return {
          rawInput,
          extractedTicker: hit.symbol.toUpperCase(),
          extractedMint: mints[0] ?? null,
          matchedRwa: hit,
          candidates: [hit],
        };
      }
    }
  }

  // Priority 4: substring search on name/symbol/id
  const candidates = catalog
    .filter(
      (c) =>
        c.symbol.toLowerCase().includes(lower) ||
        c.name.toLowerCase().includes(lower) ||
        c.id.toLowerCase().includes(lower)
    )
    .slice(0, 8);

  return {
    rawInput,
    extractedTicker: cashtags[0]?.toUpperCase() ?? candidates[0]?.symbol.toUpperCase() ?? null,
    extractedMint: mints[0] ?? null,
    matchedRwa: candidates[0] ?? null,
    candidates,
  };
}
