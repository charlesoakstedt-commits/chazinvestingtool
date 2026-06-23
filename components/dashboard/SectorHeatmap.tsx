import type { SectorPerformance } from "@/lib/providers/types";

interface Props {
  sectors: SectorPerformance[];
}

function intensity(pct: number) {
  const abs = Math.abs(pct);
  if (abs > 2)   return { bg: 0.28, border: 0.5 };
  if (abs > 1.5) return { bg: 0.20, border: 0.40 };
  if (abs > 1)   return { bg: 0.14, border: 0.30 };
  if (abs > 0.5) return { bg: 0.08, border: 0.20 };
  return           { bg: 0.04, border: 0.12 };
}

export function SectorHeatmap({ sectors }: Props) {
  const sorted = [...sectors].sort((a, b) => b.changePct - a.changePct);

  return (
    <div className="panel-card rounded p-4">
      <h2 className="text-[10px] font-mono font-semibold tracking-[0.18em] uppercase text-neutral mb-4">
        Sector Performance
      </h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
        {sorted.map((s) => {
          const isGain = s.changePct >= 0;
          const { bg, border } = intensity(s.changePct);
          const bgColor = isGain ? `rgba(0,204,106,${bg})` : `rgba(255,68,68,${bg})`;
          const borderColor = isGain ? `rgba(0,204,106,${border})` : `rgba(255,68,68,${border})`;
          return (
            <div
              key={s.sector}
              className="rounded p-2.5 text-center"
              style={{ background: bgColor, border: `1px solid ${borderColor}` }}
            >
              <div className="text-[10px] font-semibold leading-tight text-foreground/90 mb-1">{s.sector}</div>
              <div className={`text-sm font-bold font-mono ${isGain ? "text-gain" : "text-loss"}`}>
                {isGain ? "+" : ""}{s.changePct.toFixed(2)}%
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
