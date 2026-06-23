import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export interface SearchResult {
  ticker: string;
  name: string;
  exchange: string;
  type: string;
}

const ALLOWED_TYPES = new Set(["Common Stock", "ETP", "ADR", "REIT"]);

/** Primary: Finnhub symbol search — uses the same API key as the rest of the app. */
async function searchFinnhub(q: string): Promise<SearchResult[]> {
  const apiKey = process.env.FINNHUB_API_KEY?.trim();
  if (!apiKey) throw new Error("No Finnhub key");

  const url = `https://finnhub.io/api/v1/search?q=${encodeURIComponent(q)}&token=${apiKey}`;
  const res = await fetch(url, { next: { revalidate: 0 } });
  if (!res.ok) throw new Error(`Finnhub search ${res.status}`);

  const data = await res.json();
  const items: Array<{ symbol: string; displaySymbol: string; description: string; type: string }> =
    data?.result ?? [];

  return items
    .filter((r) => ALLOWED_TYPES.has(r.type) && r.displaySymbol && !r.displaySymbol.includes("."))
    .slice(0, 8)
    .map((r) => ({
      ticker: r.displaySymbol,
      name: r.description,
      exchange: "",
      type: r.type,
    }));
}

/** Fallback: Yahoo Finance search — sometimes blocked but worth trying. */
async function searchYahoo(q: string): Promise<SearchResult[]> {
  const url =
    `https://query1.finance.yahoo.com/v1/finance/search` +
    `?q=${encodeURIComponent(q)}&quotesCount=8&newsCount=0&listsCount=0` +
    `&enableFuzzyQuery=true&enableEnhancedTrivialQuery=true`;

  const res = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
      "Accept": "application/json",
    },
    next: { revalidate: 0 },
  });
  if (!res.ok) throw new Error(`Yahoo search ${res.status}`);

  const data = await res.json();
  const quotes: Record<string, unknown>[] = data?.quotes ?? [];

  return quotes
    .filter((r) => r.isYahooFinance && ["EQUITY", "ETF"].includes(String(r.quoteType ?? "")))
    .slice(0, 8)
    .map((r) => ({
      ticker: String(r.symbol ?? ""),
      name: String(r.longname ?? r.shortname ?? r.symbol ?? ""),
      exchange: String(r.exchange ?? ""),
      type: String(r.typeDisp ?? "Equity"),
    }))
    .filter((r) => r.ticker);
}

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim();
  if (!q || q.length < 1) return NextResponse.json({ results: [] });

  // Try Finnhub first (reliable, same key), fall back to Yahoo
  try {
    const results = await searchFinnhub(q);
    if (results.length > 0) return NextResponse.json({ results });
  } catch {
    // fall through to Yahoo
  }

  try {
    const results = await searchYahoo(q);
    return NextResponse.json({ results });
  } catch {
    return NextResponse.json({ results: [] });
  }
}
