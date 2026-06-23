import { getProvider } from "@/lib/providers";
import { getDb, schema } from "@/lib/db";

const FALLBACK_TICKERS = ["AAPL", "MSFT", "NVDA", "GOOGL", "META", "AMZN", "TSLA", "AMD", "SPY", "QQQ"];

async function getTapeData() {
  const provider = getProvider();
  let tickers: string[];
  try {
    const watchlist = getDb().select().from(schema.userWatchlist).all().map((r) => r.ticker);
    tickers = watchlist.length > 0 ? watchlist : FALLBACK_TICKERS;
  } catch {
    tickers = FALLBACK_TICKERS;
  }
  const quotes = await Promise.allSettled(tickers.map((t) => provider.getQuote(t)));
  return quotes
    .map((r, i) => {
      if (r.status !== "fulfilled") return null;
      const { ticker: _t, ...rest } = r.value;
      return { ticker: tickers[i], ...rest };
    })
    .filter(Boolean);
}

function fmt(n: number) {
  return n.toFixed(2);
}

export async function TickerTape() {
  const items = await getTapeData();

  return (
    <div className="border-b border-panel overflow-hidden h-7 flex items-center"
      style={{ background: "rgba(6,15,10,0.7)", backdropFilter: "blur(8px)" }}>
      <div className="flex items-center gap-6 animate-ticker whitespace-nowrap px-6">
        {[...items, ...items].map((item, i) => {
          if (!item) return null;
          const isGain = (item.changePct ?? 0) >= 0;
          return (
            <span key={`${item.ticker}-${i}`} className="flex items-center gap-2 shrink-0">
              <a href={`/analyze/${item.ticker}`} className="text-[10px] tracking-[0.14em] text-terminal/80 hover:text-terminal font-mono font-bold transition-colors uppercase">
                {item.ticker}
              </a>
              <span className="text-[10px] font-mono text-foreground/60 font-medium">{fmt(item.price)}</span>
              <span className={`text-[10px] font-mono font-bold ${isGain ? "text-gain" : "text-loss"}`}>
                {isGain ? "+" : ""}{(item.changePct ?? 0).toFixed(2)}%
              </span>
              <span className="text-neutral/30 text-[8px]">·</span>
            </span>
          );
        })}
      </div>
    </div>
  );
}
