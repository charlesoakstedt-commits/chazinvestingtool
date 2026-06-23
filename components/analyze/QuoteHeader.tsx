"use client";

import { useState, useEffect, useRef } from "react";
import type { Quote, CompanyProfile } from "@/lib/providers/types";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, TrendingDown, Minus, BookmarkPlus, BookmarkCheck } from "lucide-react";

interface Props {
  quote: Quote;
  profile: CompanyProfile;
  overallSignal: "buy" | "hold" | "sell";
  ticker: string;
}

const SIGNAL_STYLES = {
  buy:  "bg-green/20 text-gain border-gain/40",
  hold: "bg-amber/20 text-amber border-amber/40",
  sell: "bg-red/20 text-loss border-red/40",
};

const POLL_INTERVAL = 10_000; // 10 seconds

function fmtMarketCap(v: number): string {
  if (!v) return "—";
  if (v >= 1e12) return `$${(v / 1e12).toFixed(2)}T`;
  if (v >= 1e9)  return `$${(v / 1e9).toFixed(2)}B`;
  if (v >= 1e6)  return `$${(v / 1e6).toFixed(2)}M`;
  return `$${v.toLocaleString()}`;
}

export function QuoteHeader({ quote: initial, profile, overallSignal, ticker }: Props) {
  const [quote, setQuote] = useState(initial);
  const [flash, setFlash] = useState<"up" | "down" | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [ticking, setTicking] = useState(false);
  const [inWatchlist, setInWatchlist] = useState(false);
  const [watchlistBusy, setWatchlistBusy] = useState(false);
  const prevPrice = useRef(initial.price);

  // Check watchlist membership on mount
  useEffect(() => {
    fetch("/api/watchlist")
      .then((r) => r.json())
      .then((tickers: string[]) => setInWatchlist(tickers.includes(ticker)))
      .catch(() => {});
  }, [ticker]);

  async function toggleWatchlist() {
    setWatchlistBusy(true);
    try {
      if (inWatchlist) {
        await fetch("/api/watchlist", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ticker }),
        });
        setInWatchlist(false);
      } else {
        await fetch("/api/watchlist", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ticker }),
        });
        setInWatchlist(true);
      }
    } catch {
      // keep current state on error
    } finally {
      setWatchlistBusy(false);
    }
  }

  useEffect(() => {
    async function refresh() {
      setTicking(true);
      try {
        const res = await fetch(`/api/quote/${ticker}`);
        if (!res.ok) return;
        const data: Quote = await res.json();

        // Flash the price if it moved
        if (data.price !== prevPrice.current) {
          setFlash(data.price > prevPrice.current ? "up" : "down");
          setTimeout(() => setFlash(null), 800);
          prevPrice.current = data.price;
        }

        setQuote(data);
        setLastUpdated(new Date());
      } catch {
        // keep showing last known price on network error
      } finally {
        setTicking(false);
      }
    }

    const id = setInterval(refresh, POLL_INTERVAL);
    return () => clearInterval(id);
  }, [ticker]);

  const isGain = quote.changePct >= 0;

  const priceColor =
    flash === "up"   ? "text-gain transition-colors duration-300" :
    flash === "down" ? "text-loss transition-colors duration-300" :
    "transition-colors duration-500";

  return (
    <div className="panel-card rounded p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          {/* Ticker + company info */}
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-3xl font-bold text-terminal font-mono tracking-tight">{quote.ticker}</h1>
            <span className="text-foreground/70 text-sm font-light">{profile.name}</span>
            <Badge variant="outline" className="text-[10px] border-border/60 text-neutral font-mono tracking-wider">
              {profile.exchange}
            </Badge>
            {profile.sector && (
              <Badge variant="outline" className="text-[10px] border-border/60 text-neutral font-mono">
                {profile.sector}
              </Badge>
            )}
          </div>

          {/* Price row */}
          <div className="flex items-baseline gap-4 mt-3">
            <span className={`text-5xl font-bold font-mono tracking-tight ${priceColor}`}>
              ${quote.price.toFixed(2)}
            </span>
            <div className={`flex items-center gap-1.5 text-base font-bold font-mono ${isGain ? "text-gain" : "text-loss"}`}>
              {isGain ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
              <span>{isGain ? "+" : ""}{quote.change.toFixed(2)}</span>
              <span className="opacity-60">·</span>
              <span>{isGain ? "+" : ""}{quote.changePct.toFixed(2)}%</span>
            </div>

            {/* Live / simulated indicator */}
            {quote.mock ? (
              <div className="flex items-center gap-1.5 ml-1 px-2 py-1 rounded bg-amber/10 border border-amber/30">
                <span className="w-1.5 h-1.5 rounded-full bg-amber" />
                <span className="text-[10px] text-amber font-mono font-bold tracking-widest">SIMULATED</span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 ml-1">
                <span className="live-dot" />
                <span className="text-[10px] text-neutral font-mono">
                  {lastUpdated
                    ? lastUpdated.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit" })
                    : "LIVE"}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Signal badge + watchlist */}
        <div className="flex flex-col items-end gap-2">
          <div className={`px-5 py-2.5 border rounded text-xs font-bold uppercase tracking-[0.16em] font-mono ${SIGNAL_STYLES[overallSignal]}`}>
            {overallSignal === "buy"  ? <TrendingUp   className="w-3.5 h-3.5 inline mr-1.5" /> :
             overallSignal === "sell" ? <TrendingDown  className="w-3.5 h-3.5 inline mr-1.5" /> :
                                        <Minus         className="w-3.5 h-3.5 inline mr-1.5" />}
            {overallSignal.toUpperCase()}
          </div>
          <span className="text-[10px] text-neutral font-mono">Research Signal</span>
          <button
            onClick={toggleWatchlist}
            disabled={watchlistBusy}
            className={`flex items-center gap-1.5 px-3 py-1.5 border rounded text-[10px] font-semibold font-mono tracking-wider uppercase transition-colors disabled:opacity-50 ${
              inWatchlist
                ? "border-terminal/50 text-terminal bg-terminal/8 hover:bg-terminal/15"
                : "border-border text-neutral hover:border-terminal/40 hover:text-terminal"
            }`}
          >
            {inWatchlist
              ? <><BookmarkCheck className="w-3 h-3" /> Watching</>
              : <><BookmarkPlus  className="w-3 h-3" /> Watch</>}
          </button>
        </div>
      </div>

      {/* Stats bar */}
      <div className="grid grid-cols-3 sm:grid-cols-7 gap-0 mt-5 pt-4 border-t border-panel divide-x divide-panel">
        <Stat label="OPEN"       value={`$${quote.open?.toFixed(2)      ?? "-"}`} />
        <Stat label="HIGH"       value={`$${quote.high?.toFixed(2)      ?? "-"}`} color="text-gain" />
        <Stat label="LOW"        value={`$${quote.low?.toFixed(2)       ?? "-"}`} color="text-loss" />
        <Stat label="PREV CLOSE" value={`$${quote.prevClose?.toFixed(2) ?? "-"}`} />
        <Stat label="VOLUME"     value={fmtVol(quote.volume)} />
        <Stat label="AVG VOL"    value={fmtVol(quote.avgVolume)} />
        <Stat label="MKT CAP"    value={fmtMarketCap(profile.marketCap)} />
      </div>
    </div>
  );
}

function Stat({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="px-3 first:pl-0">
      <div className="text-[9px] font-mono tracking-[0.16em] uppercase text-neutral mb-1">{label}</div>
      <div className={`text-sm font-bold font-mono ${color ?? "text-foreground"}`}>{value}</div>
    </div>
  );
}

function fmtVol(v: number | undefined) {
  if (!v) return "—";
  if (v >= 1e9) return (v / 1e9).toFixed(2) + "B";
  if (v >= 1e6) return (v / 1e6).toFixed(2) + "M";
  if (v >= 1e3) return (v / 1e3).toFixed(1) + "K";
  return v.toString();
}
