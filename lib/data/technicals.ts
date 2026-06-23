import type { Candle, EarningsRecord, InsiderTransaction } from "@/lib/providers/types";

export interface TechnicalIndicators {
  sma20: number | null;
  sma50: number | null;
  sma200: number | null;
  rsi: number | null;
  macdLine: number | null;
  macdSignal: number | null;
  macdHist: number | null;
  bbUpper: number | null;
  bbMiddle: number | null;
  bbLower: number | null;
  support: number | null;
  resistance: number | null;
  trend: "bullish" | "bearish" | "neutral";
}

function sma(prices: number[], period: number): number | null {
  if (prices.length < period) return null;
  const slice = prices.slice(-period);
  return slice.reduce((a, b) => a + b, 0) / period;
}

function ema(prices: number[], period: number): number[] {
  if (prices.length < period) return [];
  const k = 2 / (period + 1);
  const result: number[] = [];
  let prev = prices.slice(0, period).reduce((a, b) => a + b, 0) / period;
  result.push(prev);
  for (let i = period; i < prices.length; i++) {
    prev = prices[i] * k + prev * (1 - k);
    result.push(prev);
  }
  return result;
}

function rsi(prices: number[], period = 14): number | null {
  if (prices.length < period + 1) return null;
  const changes = prices.slice(1).map((p, i) => p - prices[i]);
  const gains = changes.map((c) => Math.max(c, 0));
  const losses = changes.map((c) => Math.max(-c, 0));

  let avgGain = gains.slice(0, period).reduce((a, b) => a + b) / period;
  let avgLoss = losses.slice(0, period).reduce((a, b) => a + b) / period;

  for (let i = period; i < changes.length; i++) {
    avgGain = (avgGain * (period - 1) + gains[i]) / period;
    avgLoss = (avgLoss * (period - 1) + losses[i]) / period;
  }

  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return +(100 - 100 / (1 + rs)).toFixed(2);
}

export function computeTechnicals(candles: Candle[]): TechnicalIndicators {
  const closes = candles.map((c) => c.close);
  const highs = candles.map((c) => c.high);
  const lows = candles.map((c) => c.low);

  const s20 = sma(closes, 20);
  const s50 = sma(closes, 50);
  const s200 = sma(closes, 200);
  const rsiVal = rsi(closes);

  // MACD (12, 26, 9)
  const ema12 = ema(closes, 12);
  const ema26 = ema(closes, 26);
  let macdLine: number | null = null;
  let macdSignal: number | null = null;
  let macdHist: number | null = null;
  if (ema12.length > 0 && ema26.length > 0) {
    const macdSeries = ema26.map((v, i) => {
      const e12idx = ema12.length - ema26.length + i;
      return e12idx >= 0 ? ema12[e12idx] - v : null;
    }).filter((v): v is number => v !== null);

    if (macdSeries.length >= 9) {
      const signalSeries = ema(macdSeries, 9);
      macdLine = +macdSeries[macdSeries.length - 1].toFixed(3);
      macdSignal = +signalSeries[signalSeries.length - 1].toFixed(3);
      macdHist = +(macdLine - macdSignal).toFixed(3);
    }
  }

  // Bollinger Bands (20, 2)
  let bbUpper: number | null = null;
  let bbMiddle: number | null = null;
  let bbLower: number | null = null;
  if (closes.length >= 20) {
    const slice = closes.slice(-20);
    const mean = slice.reduce((a, b) => a + b) / 20;
    const std = Math.sqrt(slice.map((v) => (v - mean) ** 2).reduce((a, b) => a + b) / 20);
    bbMiddle = +mean.toFixed(2);
    bbUpper = +(mean + 2 * std).toFixed(2);
    bbLower = +(mean - 2 * std).toFixed(2);
  }

  // Support & Resistance (simple: recent swing low/high over last 50 candles)
  const window = Math.min(50, candles.length);
  const recentHighs = highs.slice(-window);
  const recentLows = lows.slice(-window);
  const resistance = recentHighs.length ? +Math.max(...recentHighs).toFixed(2) : null;
  const support = recentLows.length ? +Math.min(...recentLows).toFixed(2) : null;

  // Trend classification
  const price = closes[closes.length - 1];
  let trend: "bullish" | "bearish" | "neutral" = "neutral";
  if (s20 && s50 && s200) {
    if (price > s20 && s20 > s50 && s50 > s200) trend = "bullish";
    else if (price < s20 && s20 < s50 && s50 < s200) trend = "bearish";
  }

  return {
    sma20: s20 ? +s20.toFixed(2) : null,
    sma50: s50 ? +s50.toFixed(2) : null,
    sma200: s200 ? +s200.toFixed(2) : null,
    rsi: rsiVal,
    macdLine,
    macdSignal,
    macdHist,
    bbUpper,
    bbMiddle,
    bbLower,
    support,
    resistance,
    trend,
  };
}

export interface Signal {
  label: string;
  type: "bull" | "bear";
  reason: string;
}

export function computeSignals(
  price: number,
  tech: TechnicalIndicators,
  fundamentals: { pe: number | null; revenueGrowth: number | null; netMargin: number | null; fiftyTwoWeekHigh?: number | null; fiftyTwoWeekLow?: number | null },
  analystBuy: number,
  analystSell: number,
  earnings: EarningsRecord[] = [],
  insider: InsiderTransaction[] = []
): { bullSignals: Signal[]; bearSignals: Signal[]; overallSignal: "buy" | "hold" | "sell" } {
  const bullSignals: Signal[] = [];
  const bearSignals: Signal[] = [];

  if (tech.rsi !== null) {
    if (tech.rsi < 30) bullSignals.push({ label: "RSI Oversold", type: "bull", reason: `RSI at ${tech.rsi} — historically a mean-reversion opportunity` });
    if (tech.rsi > 70) bearSignals.push({ label: "RSI Overbought", type: "bear", reason: `RSI at ${tech.rsi} — elevated, watch for pullback` });
  }

  if (tech.sma20 && tech.sma50) {
    if (tech.sma20 > tech.sma50) bullSignals.push({ label: "Golden Cross (20/50)", type: "bull", reason: "SMA20 above SMA50 — short-term bullish momentum" });
    else bearSignals.push({ label: "Death Cross (20/50)", type: "bear", reason: "SMA20 below SMA50 — short-term bearish momentum" });
  }

  if (tech.sma200) {
    if (price > tech.sma200) bullSignals.push({ label: "Above 200 SMA", type: "bull", reason: "Price trading above long-term trend line" });
    else bearSignals.push({ label: "Below 200 SMA", type: "bear", reason: "Price trading below long-term trend line" });
  }

  if (tech.macdHist !== null) {
    if (tech.macdHist > 0) bullSignals.push({ label: "MACD Positive", type: "bull", reason: "MACD histogram positive — bullish momentum" });
    else bearSignals.push({ label: "MACD Negative", type: "bear", reason: "MACD histogram negative — bearish momentum" });
  }

  if (tech.bbLower && price < tech.bbLower) bullSignals.push({ label: "BB Lower Band Touch", type: "bull", reason: "Price near lower Bollinger Band — potential bounce" });
  if (tech.bbUpper && price > tech.bbUpper) bearSignals.push({ label: "BB Upper Band Touch", type: "bear", reason: "Price near upper Bollinger Band — potential resistance" });

  if (tech.trend === "bullish") bullSignals.push({ label: "Uptrend", type: "bull", reason: "Price > SMA20 > SMA50 > SMA200 — strong uptrend alignment" });
  if (tech.trend === "bearish") bearSignals.push({ label: "Downtrend", type: "bear", reason: "Price < SMA20 < SMA50 < SMA200 — strong downtrend alignment" });

  if (fundamentals.pe !== null) {
    if (fundamentals.pe < 20) bullSignals.push({ label: "Low P/E", type: "bull", reason: `P/E of ${fundamentals.pe.toFixed(1)}x is attractive relative to market` });
    if (fundamentals.pe > 50) bearSignals.push({ label: "High P/E", type: "bear", reason: `P/E of ${fundamentals.pe.toFixed(1)}x prices in significant growth — execution risk` });
  }

  if (fundamentals.revenueGrowth !== null && fundamentals.revenueGrowth > 0.2)
    bullSignals.push({ label: "Strong Revenue Growth", type: "bull", reason: `${(fundamentals.revenueGrowth * 100).toFixed(0)}% revenue growth — above-market expansion` });

  if (analystBuy > analystSell * 2) bullSignals.push({ label: "Analyst Consensus Buy", type: "bull", reason: `${analystBuy} Buy vs ${analystSell} Sell ratings — strong consensus` });
  if (analystSell > analystBuy) bearSignals.push({ label: "Analyst Consensus Sell", type: "bear", reason: `${analystSell} Sell vs ${analystBuy} Buy ratings — cautious consensus` });

  // Earnings beat/miss signal — most recent quarter only
  const latest = earnings[0];
  if (latest?.surprisePct != null) {
    if (latest.surprisePct >= 20) {
      bullSignals.push({ label: "Earnings Beat", type: "bull", reason: `${latest.period} EPS beat by +${latest.surprisePct.toFixed(0)}% — strong execution` });
    } else if (latest.surprisePct > 0) {
      bullSignals.push({ label: "Earnings Beat", type: "bull", reason: `${latest.period} EPS beat estimate by +${latest.surprisePct.toFixed(0)}%` });
    } else if (latest.surprisePct <= -20) {
      bearSignals.push({ label: "Earnings Miss", type: "bear", reason: `${latest.period} EPS missed by ${latest.surprisePct.toFixed(0)}% — execution concern` });
    } else {
      bearSignals.push({ label: "Earnings Miss", type: "bear", reason: `${latest.period} EPS missed estimate by ${latest.surprisePct.toFixed(0)}%` });
    }
  }

  // Earnings trend — 3 consecutive beats or misses adds a second signal
  const recentEarnings = earnings.slice(0, 3).filter((e) => e.surprisePct != null);
  if (recentEarnings.length >= 3) {
    const allBeats = recentEarnings.every((e) => (e.surprisePct ?? 0) > 0);
    const allMisses = recentEarnings.every((e) => (e.surprisePct ?? 0) < 0);
    if (allBeats) {
      bullSignals.push({ label: "3 Consecutive Beats", type: "bull", reason: "Three straight EPS beats — management has execution momentum" });
    } else if (allMisses) {
      bearSignals.push({ label: "3 Consecutive Misses", type: "bear", reason: "Three straight EPS misses — management is consistently missing expectations" });
    }
  }

  // 52-week range signals
  const hi52 = fundamentals.fiftyTwoWeekHigh;
  const lo52 = fundamentals.fiftyTwoWeekLow;
  if (hi52 && lo52 && hi52 > lo52) {
    if (price >= hi52 * 0.97) {
      bullSignals.push({ label: "Near 52-Week High", type: "bull", reason: `Price within 3% of 52-week high ($${hi52.toFixed(2)}) — strong momentum` });
    } else if (price <= lo52 * 1.08) {
      bearSignals.push({ label: "Near 52-Week Low", type: "bear", reason: `Price within 8% of 52-week low ($${lo52.toFixed(2)}) — significant downside has occurred` });
    }
  }

  // Insider net open-market activity (exclude awards: code "A")
  const openMarket = insider.filter((t) => t.transactionCode === "P" || t.transactionCode === "S");
  if (openMarket.length >= 2) {
    const purchases = openMarket.filter((t) => t.transactionCode === "P");
    const sales = openMarket.filter((t) => t.transactionCode === "S");
    const netShares = purchases.reduce((s, t) => s + Math.abs(t.change), 0)
                   - sales.reduce((s, t) => s + Math.abs(t.change), 0);
    if (netShares > 0 && purchases.length >= sales.length) {
      bullSignals.push({ label: "Insider Net Buying", type: "bull", reason: `${purchases.length} open-market purchase(s) vs ${sales.length} sale(s) — insiders buying with conviction` });
    } else if (netShares < 0 && sales.length > purchases.length) {
      bearSignals.push({ label: "Insider Net Selling", type: "bear", reason: `${sales.length} open-market sale(s) vs ${purchases.length} purchase(s) — insiders selling at current prices` });
    }
  }

  const score = bullSignals.length - bearSignals.length;
  const overallSignal: "buy" | "hold" | "sell" = score >= 2 ? "buy" : score <= -2 ? "sell" : "hold";

  return { bullSignals, bearSignals, overallSignal };
}
