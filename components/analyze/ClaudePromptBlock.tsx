"use client";

import { useState } from "react";
import { Copy, Check, Terminal } from "lucide-react";

interface Props {
  ticker: string;
  price: number;
  signal: "buy" | "hold" | "sell";
}

export function ClaudePromptBlock({ ticker, price, signal }: Props) {
  const [copied, setCopied] = useState(false);

  const prompt = `Read context/stock-${ticker}.json and give me a deep analysis of ${ticker} (currently at $${price.toFixed(2)}, research signal: ${signal.toUpperCase()}).

Use TWO sources throughout this analysis:
1. The context file (context/stock-${ticker}.json) — for all live market data: price, technicals, fundamentals, analyst ratings, earnings, insider transactions, news.
2. Your own knowledge about the company — for everything the context file cannot tell you: what the business actually does, its technology, its strategy, its competitive position, and how far it is from its goals. Be specific and direct. Do not be vague or generic.

Work through the context file systematically — quote, technicals, fundamentals, analystConsensus, priceTarget, earnings, insiderActivity, recentNews, and signals. If a field is null or missing, note it as unavailable rather than skipping the section.

Cover all of the following:

0. COMPANY DEEP DIVE
   Use your own knowledge to answer these — do not skip or be vague. Be concrete and specific.
   - What does ${ticker} actually do? Describe the core product or service in plain language, not marketing copy. What problem does it solve and for whom?
   - What is the company's stated strategic goal — where are they trying to go in 3-5 years? What does "winning" look like for them?
   - What are the key milestones or metrics they are working toward right now? (e.g. specific product launches, customer count targets, revenue thresholds, regulatory approvals, technology benchmarks)
   - How far are they from reaching those goals? Give an honest assessment: are they on track, behind, ahead? What evidence points to this?
   - What would need to go right for this company to become a dominant player in its space? What is the size of the prize if they execute?
   - Who are the main competitors and how does ${ticker} differentiate? Is the moat strong, weak, or still being built?
   - How do they make money, and are they actually making any yet? Walk through the business model (how revenue is generated, what customers pay for, recurring vs one-time), then cross-reference with the context file fundamentals: are they profitable, operating at a loss, what is the revenue trend, and what does the cash/debt position say about their runway?
   - Why might this be a big deal in 1-3 years — what is the actual bet here? What macro trend, technology shift, regulatory change, or market transition is this company riding, and how central is ${ticker} to that wave? Is it a picks-and-shovels play, a category creator, or a challenger to an incumbent?
   - What could kill it — the real risk, not the boilerplate? Go beyond "competition is fierce." Identify the specific existential or structural threats: a technology that makes their approach obsolete, a single customer concentration risk, a regulatory cliff, a cash burn rate that requires dilutive raises, or a founder/key-person dependency. Be direct.

1. MARKET SUMMARY
   What is price doing right now? Interpret today's move (change, volume vs avgVolume, intraday range open/high/low/close). Is this a trend day, reversal, or consolidation?

2. FUNDAMENTAL SNAPSHOT
   - Valuation: P/E, EPS, book value — is the stock cheap, fair, or expensive vs typical sector multiples?
   - Growth: revenue growth, gross margin, net margin — is the business expanding or contracting?
   - Balance sheet: debt-to-equity, free cash flow — can this company fund itself?
   - Dividend yield if any
   - Beta — how volatile is this vs the market?
   - 52-week high/low — where are we in the annual range?
   If fundamentals are unavailable, flag it and note what that means for conviction.

3. ANALYST VIEW
   - Consensus rating (buy/hold/sell breakdown) and trend — are analysts upgrading or downgrading?
   - Price target: mean, high, low — what is the implied upside/downside from current price?
   - Insider activity: net buying or selling? Any notable transactions?
   Cross-reference analyst targets with technicals — does the tape agree with the Street?

4. EARNINGS QUALITY
   Review the last 3-4 quarters: did the company beat or miss estimates? What is the surprise trend (accelerating beats, narrowing beats, or misses)? Is the next earnings date a risk event or a catalyst?

5. BULL CASE
   What would need to be true — fundamentally and technically — for this to outperform over the next 3-6 months?

6. BEAR CASE
   What are the main risks? Consider: valuation, earnings risk, balance sheet, technicals, macro/sector headwinds, and any red flags in insider or analyst activity.

7. KEY CATALYSTS (next 30-90 days)
   Earnings dates, product launches, regulatory events, macro data, sector rotation — what are the specific events that could move this stock materially?

8. TECHNICAL LEVELS
   - Trend: SMA20 vs SMA50 vs SMA200 — where is price relative to each?
   - Momentum: RSI reading and what it implies; MACD histogram direction
   - Bollinger Bands: is price compressed (coiling) or extended?
   - Key levels: support, resistance, and the SMA that matters most right now
   Present a clear entry zone, a stop level, and a target based on resistance/price target.

9. RECOMMENDATION: ADD / HOLD / TRIM
   Give a direct verdict with a clear rationale that integrates fundamentals, technicals, analyst view, and earnings. State: the entry zone, the stop, the target, and the risk/reward ratio. If data is too thin to have conviction, say so explicitly.

Context file path: context/stock-${ticker}.json`;

  function copy() {
    navigator.clipboard.writeText(prompt).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  return (
    <div className="bg-panel border border-terminal/20 rounded p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-terminal" />
          <h2 className="text-xs font-bold text-terminal uppercase tracking-wider">Deep Analysis — Claude Code Prompt</h2>
        </div>
        <button
          onClick={copy}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-terminal/10 border border-terminal/30 rounded text-xs text-terminal hover:bg-terminal/20 transition-colors"
        >
          {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
          {copied ? "Copied!" : "Copy prompt"}
        </button>
      </div>

      <p className="text-xs text-muted-foreground mb-3">
        Paste this prompt into your Claude Code terminal session. The app has written a context file with all the data Claude needs to analyze {ticker}.
      </p>

      <pre className="bg-accent rounded p-3 text-xs font-mono text-foreground overflow-x-auto whitespace-pre-wrap border border-border">
        {prompt}
      </pre>

      <div className="mt-3 text-xs text-muted-foreground">
        <span className="text-terminal">Tip:</span> Make sure you have run <code className="bg-accent px-1 rounded">npm run dev</code> and viewed the {ticker} page at least once so the context file is generated. Claude Code reads <code className="bg-accent px-1 rounded">context/stock-{ticker}.json</code> directly.
      </div>
    </div>
  );
}
