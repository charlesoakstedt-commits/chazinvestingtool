"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import { Search, Sun, Moon } from "lucide-react";
import type { SearchResult } from "@/app/api/search/route";

const NAV_LINKS = [
  { href: "/dashboard",  label: "Overview"  },
  { href: "/watchlist",  label: "Watchlist" },
  { href: "/earnings",   label: "Earnings"  },
  { href: "/news",       label: "News"      },
  { href: "/portfolio",  label: "Portfolio" },
  { href: "/trades",     label: "Trades"    },
  { href: "/settings",   label: "Settings"  },
];

export function TopNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const [isLight, setIsLight] = useState(false);

  useEffect(() => {
    setIsLight(document.documentElement.classList.contains("light"));
  }, []);

  function toggleTheme() {
    const next = !isLight;
    setIsLight(next);
    try { localStorage.setItem("oak-theme", next ? "light" : "dark"); } catch { /* */ }
    if (next) {
      document.documentElement.classList.add("light");
    } else {
      document.documentElement.classList.remove("light");
    }
  }
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!query.trim()) { setResults([]); setOpen(false); return; }
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
        const data = await res.json();
        setResults(data.results ?? []);
        setOpen((data.results ?? []).length > 0);
        setActiveIdx(-1);
      } catch {
        setResults([]);
      }
    }, 200);
  }, [query]);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  function navigate(ticker: string) {
    router.push(`/analyze/${ticker}`);
    setQuery("");
    setOpen(false);
    setResults([]);
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (activeIdx >= 0 && results[activeIdx]) {
      navigate(results[activeIdx].ticker);
    } else {
      const ticker = query.trim().toUpperCase();
      if (ticker) navigate(ticker);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (!open || results.length === 0) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setActiveIdx((i) => Math.min(i + 1, results.length - 1)); }
    if (e.key === "ArrowUp")   { e.preventDefault(); setActiveIdx((i) => Math.max(i - 1, -1)); }
    if (e.key === "Escape")    { setOpen(false); setActiveIdx(-1); }
  }

  return (
    <header className="top-nav-glass border-b border-panel px-6 py-3 flex items-center gap-8">

      {/* Wordmark — Cormorant Garamond italic, silver gradient */}
      <Link href="/dashboard" className="shrink-0">
        <span className="font-heading text-[22px] tracking-[0.1em] leading-none text-silver">
          chazinvesting
        </span>
      </Link>

      {/* Divider */}
      <div className="w-px h-5 bg-border/80 shrink-0" />

      {/* Nav */}
      <nav className="flex items-center gap-0.5">
        {NAV_LINKS.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            className={`px-3 py-1.5 text-[11px] tracking-[0.12em] uppercase font-mono transition-colors rounded-sm ${
              pathname.startsWith(href)
                ? "text-terminal bg-terminal/8"
                : "text-neutral hover:text-foreground hover:bg-accent/50"
            }`}
          >
            {label}
          </Link>
        ))}
      </nav>

      {/* Search */}
      <form onSubmit={handleSearch} className="ml-auto flex items-center gap-3">
        <div className="relative" ref={wrapperRef}>
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3 h-3 text-neutral z-10" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            onFocus={() => results.length > 0 && setOpen(true)}
            placeholder="Search ticker or company…"
            className="pl-8 pr-3 py-1.5 bg-transparent border border-border rounded-sm text-[11px] w-60 focus:outline-none focus:border-terminal/50 focus:ring-0 placeholder:text-neutral/40 font-mono tracking-wide transition-colors"
          />
          {open && results.length > 0 && (
            <div className="absolute top-full left-0 mt-1 w-80 bg-popover border border-border rounded-sm z-50 overflow-hidden"
              style={{ boxShadow: "var(--panel-shadow)" }}>
              {results.map((r, i) => (
                <button
                  key={r.ticker}
                  type="button"
                  onMouseDown={() => navigate(r.ticker)}
                  onMouseEnter={() => setActiveIdx(i)}
                  className={`w-full flex items-center justify-between px-4 py-2.5 text-left transition-colors border-b border-panel last:border-0 ${
                    i === activeIdx ? "bg-accent" : "hover:bg-accent/60"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono font-bold text-terminal text-[11px] shrink-0 tracking-wider">{r.ticker}</span>
                    <span className="text-[11px] text-neutral truncate">{r.name}</span>
                  </div>
                  <span className="text-[10px] text-neutral/60 shrink-0 ml-2 font-mono">{r.exchange}</span>
                </button>
              ))}
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={toggleTheme}
          className="p-1.5 border border-border rounded-sm text-neutral hover:text-foreground hover:border-terminal/50 transition-colors"
          title={isLight ? "Switch to dark mode" : "Switch to light mode"}
        >
          {isLight ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
        </button>
        <button
          type="submit"
          className="px-4 py-1.5 border border-terminal/50 text-terminal text-[10px] tracking-[0.16em] uppercase font-mono font-semibold rounded-sm hover:bg-terminal/10 hover:border-terminal/70 transition-colors"
        >
          Analyse
        </button>
      </form>
    </header>
  );
}
