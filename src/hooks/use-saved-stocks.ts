import { useCallback, useEffect, useState } from "react";
import { resolveTicker, type Ticker } from "@/lib/stock-data";

const WATCHLIST_KEY = "stocksense.watchlist";
const LAST_TICKER_KEY = "stocksense.lastTicker";

function readWatchlist(): Ticker[] {
  try {
    const raw = window.localStorage.getItem(WATCHLIST_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    const out: Ticker[] = [];
    for (const item of parsed) {
      const t = typeof item === "string" ? resolveTicker(item) : null;
      if (t && !out.includes(t)) out.push(t);
    }
    return out;
  } catch {
    return [];
  }
}

function readLastTicker(): Ticker | null {
  try {
    const raw = window.localStorage.getItem(LAST_TICKER_KEY);
    return raw ? resolveTicker(raw) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage can be blocked (private mode); the app still works for this visit.
  }
}

/** Watchlist and last-viewed ticker, kept in this browser's localStorage. */
export function useSavedStocks() {
  const [ready, setReady] = useState(false);
  const [watchlist, setWatchlist] = useState<Ticker[]>([]);
  const [lastTicker, setLastTicker] = useState<Ticker | null>(null);

  useEffect(() => {
    setWatchlist(readWatchlist());
    setLastTicker(readLastTicker());
    setReady(true);
  }, []);

  const toggleWatch = useCallback((ticker: Ticker) => {
    setWatchlist((current) => {
      const next = current.includes(ticker)
        ? current.filter((t) => t !== ticker)
        : [...current, ticker];
      write(WATCHLIST_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const rememberTicker = useCallback((ticker: Ticker) => {
    write(LAST_TICKER_KEY, ticker);
    setLastTicker(ticker);
  }, []);

  return { ready, watchlist, lastTicker, toggleWatch, rememberTicker };
}
