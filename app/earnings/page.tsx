import { getProvider } from "@/lib/providers";
import type { EarningsCalendarEntry } from "@/lib/providers/types";
import Link from "next/link";
import { AutoRefresh } from "@/components/auto-refresh";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function toYMD(date: Date): string {
  return date.toISOString().split("T")[0];
}

function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

function fmtRev(n: number | null): string {
  if (n == null) return "—";
  if (Math.abs(n) >= 1e12) return `$${(n / 1e12).toFixed(1)}T`;
  if (Math.abs(n) >= 1e9) return `$${(n / 1e9).toFixed(1)}B`;
  if (Math.abs(n) >= 1e6) return `$${(n / 1e6).toFixed(1)}M`;
  return `$${n.toFixed(0)}`;
}

function hourLabel(hour: string) {
  if (hour === "bmo") return { label: "Pre-mkt", cls: "text-amber" };
  if (hour === "amc") return { label: "After-mkt", cls: "text-terminal" };
  return { label: "Intraday", cls: "text-neutral" };
}

function fmtDate(dateStr: string): string {
  const d = new Date(dateStr + "T12:00:00Z");
  return d.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });
}

function isToday(dateStr: string): boolean {
  return dateStr === toYMD(new Date());
}

function groupByDate(entries: EarningsCalendarEntry[]): Map<string, EarningsCalendarEntry[]> {
  const map = new Map<string, EarningsCalendarEntry[]>();
  for (const e of entries) {
    const list = map.get(e.date) ?? [];
    list.push(e);
    map.set(e.date, list);
  }
  return map;
}

export default async function EarningsPage() {
  const provider = getProvider();

  const today = new Date();
  const from = toYMD(today);
  const to = toYMD(addDays(today, 13)); // next 2 weeks

  let entries: EarningsCalendarEntry[] = [];
  try {
    entries = await provider.getEarningsCalendar(from, to);
  } catch {
    // show empty state below
  }

  // Sort by date then by symbol
  entries.sort((a, b) => a.date.localeCompare(b.date) || a.symbol.localeCompare(b.symbol));

  const grouped = groupByDate(entries);
  const dates = Array.from(grouped.keys()).sort();

  return (
    <div className="min-h-screen">
      <AutoRefresh intervalMs={60_000} />
      <div className="max-w-screen-xl mx-auto px-4 py-6 space-y-6">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-sm font-bold uppercase tracking-wider text-foreground">
              Earnings Calendar
            </h1>
            <p className="text-xs text-neutral mt-1 font-mono">
              {fmtDate(from)} — {fmtDate(to)}
            </p>
          </div>
          <div className="flex items-center gap-4 text-[10px] font-mono text-neutral">
            <span><span className="text-amber">●</span> Pre-market</span>
            <span><span className="text-terminal">●</span> After-market</span>
            <span><span className="text-neutral">●</span> Intraday</span>
          </div>
        </div>

        {entries.length === 0 ? (
          <div className="panel-card rounded p-12 text-center">
            <p className="text-neutral text-sm">No earnings data available for this period.</p>
            <p className="text-neutral/60 text-xs mt-2 font-mono">Check your Finnhub API key in Settings.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {dates.map((date) => {
              const dayEntries = grouped.get(date)!;
              const today = isToday(date);
              return (
                <div key={date} className="panel-card rounded overflow-hidden">
                  {/* Date header */}
                  <div className={`px-4 py-2.5 border-b border-panel flex items-center gap-3 ${today ? "bg-terminal/6" : ""}`}>
                    <span className="text-[10px] font-mono font-bold tracking-[0.18em] uppercase text-neutral">
                      {fmtDate(date)}
                    </span>
                    {today && (
                      <span className="text-[9px] font-mono font-bold tracking-widest uppercase text-terminal px-1.5 py-0.5 border border-terminal/30 rounded-sm bg-terminal/8">
                        Today
                      </span>
                    )}
                    <span className="text-[10px] font-mono text-neutral/50 ml-auto">
                      {dayEntries.length} report{dayEntries.length !== 1 ? "s" : ""}
                    </span>
                  </div>

                  {/* Table */}
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-panel">
                          <th className="text-left px-4 py-2 text-[9px] font-mono tracking-[0.16em] uppercase text-neutral/60">Ticker</th>
                          <th className="text-left px-4 py-2 text-[9px] font-mono tracking-[0.16em] uppercase text-neutral/60">Time</th>
                          <th className="text-right px-4 py-2 text-[9px] font-mono tracking-[0.16em] uppercase text-neutral/60">EPS Est.</th>
                          <th className="text-right px-4 py-2 text-[9px] font-mono tracking-[0.16em] uppercase text-neutral/60">EPS Actual</th>
                          <th className="text-right px-4 py-2 text-[9px] font-mono tracking-[0.16em] uppercase text-neutral/60">Rev. Est.</th>
                          <th className="text-right px-4 py-2 text-[9px] font-mono tracking-[0.16em] uppercase text-neutral/60">Rev. Actual</th>
                          <th className="text-right px-4 py-2 text-[9px] font-mono tracking-[0.16em] uppercase text-neutral/60">Period</th>
                          <th className="px-4 py-2" />
                        </tr>
                      </thead>
                      <tbody>
                        {dayEntries.map((e, idx) => {
                          const { label, cls } = hourLabel(e.hour);
                          const hasActual = e.epsActual !== null;
                          const beat = hasActual && e.epsEstimate !== null && e.epsActual! >= e.epsEstimate;
                          const miss = hasActual && e.epsEstimate !== null && e.epsActual! < e.epsEstimate;
                          return (
                            <tr
                              key={`${e.symbol}-${e.date}-${idx}`}
                              className="border-b border-panel/50 last:border-0 hover:bg-accent/40 transition-colors group"
                            >
                              <td className="px-4 py-2.5">
                                <Link
                                  href={`/analyze/${e.symbol}`}
                                  className="text-[11px] font-mono font-bold text-terminal hover:text-foreground transition-colors tracking-wider"
                                >
                                  {e.symbol}
                                </Link>
                              </td>
                              <td className="px-4 py-2.5">
                                <span className={`text-[10px] font-mono ${cls}`}>{label}</span>
                              </td>
                              <td className="px-4 py-2.5 text-right">
                                <span className="text-[11px] font-mono text-foreground/70">
                                  {e.epsEstimate !== null ? `$${e.epsEstimate.toFixed(2)}` : "—"}
                                </span>
                              </td>
                              <td className="px-4 py-2.5 text-right">
                                <span className={`text-[11px] font-mono font-bold ${
                                  beat ? "text-gain" : miss ? "text-loss" : "text-foreground/70"
                                }`}>
                                  {e.epsActual !== null ? `$${e.epsActual.toFixed(2)}` : "—"}
                                </span>
                              </td>
                              <td className="px-4 py-2.5 text-right">
                                <span className="text-[11px] font-mono text-foreground/70">
                                  {fmtRev(e.revenueEstimate)}
                                </span>
                              </td>
                              <td className="px-4 py-2.5 text-right">
                                <span className="text-[11px] font-mono text-foreground/70">
                                  {fmtRev(e.revenueActual)}
                                </span>
                              </td>
                              <td className="px-4 py-2.5 text-right">
                                <span className="text-[10px] font-mono text-neutral">
                                  {e.year && e.quarter ? `Q${e.quarter} ${e.year}` : "—"}
                                </span>
                              </td>
                              <td className="px-4 py-2.5 text-right">
                                <Link
                                  href={`/analyze/${e.symbol}`}
                                  className="text-[10px] font-mono text-neutral/40 hover:text-terminal transition-colors opacity-0 group-hover:opacity-100"
                                >
                                  Analyse →
                                </Link>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
