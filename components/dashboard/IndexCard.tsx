import type { Quote } from "@/lib/providers/types";
import { TrendingUp, TrendingDown } from "lucide-react";
import Link from "next/link";

interface Props {
  ticker: string;
  label: string;
  quote: Quote;
}

export function IndexCard({ ticker, label, quote }: Props) {
  const isGain = quote.changePct >= 0;
  return (
    <Link
      href={`/analyze/${ticker}`}
      className={`block panel-card rounded p-4 group ${isGain ? "hover:glow-gain" : "hover:glow-loss"}`}
    >
      <div className="flex items-start justify-between mb-3">
        <div>
          <div className="text-[10px] font-mono tracking-[0.18em] uppercase text-neutral mb-0.5">{label}</div>
          <div className="text-[11px] font-mono font-semibold tracking-wider text-terminal">{ticker}</div>
        </div>
        <div className={`w-7 h-7 rounded flex items-center justify-center ${isGain ? "bg-green/10" : "bg-red/10"}`}>
          {isGain
            ? <TrendingUp className="w-3.5 h-3.5 text-gain" />
            : <TrendingDown className="w-3.5 h-3.5 text-loss" />}
        </div>
      </div>
      <div className="text-2xl font-bold font-mono text-foreground tracking-tight">
        ${quote.price.toFixed(2)}
      </div>
      <div className={`flex items-center gap-1.5 text-xs font-semibold font-mono mt-1 ${isGain ? "text-gain" : "text-loss"}`}>
        <span>{isGain ? "+" : ""}{quote.change.toFixed(2)}</span>
        <span className="text-neutral font-normal">·</span>
        <span>{isGain ? "+" : ""}{quote.changePct.toFixed(2)}%</span>
      </div>
      <div className={`mt-3 h-0.5 rounded-full ${isGain ? "bg-gain/30" : "bg-loss/30"}`} />
    </Link>
  );
}
