import type { MarketMover } from "@/lib/providers/types";
import Link from "next/link";

interface Props {
  gainers: MarketMover[];
  losers: MarketMover[];
}

function MoverRow({ mover, isGain }: { mover: MarketMover; isGain: boolean }) {
  return (
    <Link
      href={`/analyze/${mover.ticker}`}
      className="flex items-center justify-between py-2 px-2 rounded hover:bg-accent/60 transition-colors group border-b border-panel last:border-0"
    >
      <div className="min-w-0">
        <span className="text-[11px] font-mono font-bold text-terminal group-hover:text-foreground transition-colors">{mover.ticker}</span>
        <span className="text-[10px] text-neutral ml-2 truncate max-w-[90px] inline-block align-middle">{mover.name}</span>
      </div>
      <div className="text-right shrink-0 ml-2">
        <div className="text-[11px] font-mono text-foreground/80">${mover.price.toFixed(2)}</div>
        <div className={`text-[11px] font-mono font-bold ${isGain ? "text-gain" : "text-loss"}`}>
          {isGain ? "+" : ""}{mover.changePct.toFixed(2)}%
        </div>
      </div>
    </Link>
  );
}

export function TopMoversPanel({ gainers, losers }: Props) {
  return (
    <div className="panel-card rounded p-4">
      <h2 className="text-[10px] font-mono font-semibold tracking-[0.18em] uppercase text-neutral mb-4">Top Movers</h2>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <div className="flex items-center gap-1.5 mb-2 pb-2 border-b border-panel">
            <span className="w-1.5 h-1.5 rounded-full bg-gain inline-block" />
            <span className="text-[10px] font-mono font-bold text-gain tracking-wider uppercase">Gainers</span>
          </div>
          {gainers.map((m) => <MoverRow key={m.ticker} mover={m} isGain />)}
        </div>
        <div>
          <div className="flex items-center gap-1.5 mb-2 pb-2 border-b border-panel">
            <span className="w-1.5 h-1.5 rounded-full bg-loss inline-block" />
            <span className="text-[10px] font-mono font-bold text-loss tracking-wider uppercase">Losers</span>
          </div>
          {losers.map((m) => <MoverRow key={m.ticker} mover={m} isGain={false} />)}
        </div>
      </div>
    </div>
  );
}
