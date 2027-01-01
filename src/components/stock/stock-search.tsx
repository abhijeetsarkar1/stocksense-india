import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Loader2, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { resolveTicker, searchLiveStocksFn, searchStocks, type SearchHit } from "@/lib/stock-data";

interface Props {
  onSelect: (symbol: string) => void;
}

export function StockSearch({ onSelect }: Props) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hits, setHits] = useState<SearchHit[]>(() => searchStocks(""));
  const [searching, setSearching] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  useEffect(() => {
    const localHits = searchStocks(query);
    setHits(localHits);

    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSearching(false);
      return;
    }

    let cancelled = false;
    setSearching(true);
    const timer = window.setTimeout(async () => {
      try {
        const remote = await searchLiveStocksFn({ data: trimmed });
        if (!cancelled) setHits(remote);
      } catch {
        // Keep local hits on network failure
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  const choose = (symbol: string) => {
    setQuery("");
    setOpen(false);
    setError(null);
    onSelect(symbol);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const typed = query.trim();
    if (!typed) {
      setOpen(true);
      return;
    }
    const first = hits[0];
    if (first) {
      choose(first.ticker);
      return;
    }
    const resolved = resolveTicker(typed);
    if (resolved) {
      choose(resolved);
      return;
    }
    setOpen(false);
    setError("Enter a valid NSE/BSE ticker symbol (for example: RELIANCE, TCS, ICICIBANK, ETERNAL).");
  };

  return (
    <div
      ref={wrapRef}
      className="relative"
      onBlur={(e) => {
        if (!wrapRef.current?.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <form onSubmit={submit} className="flex gap-2" role="search">
        <div className="relative min-w-0 flex-1">
          {searching ? (
            <Loader2
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted-foreground"
              aria-hidden
            />
          ) : (
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
          )}
          <Input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
              setError(null);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={(e) => {
              if (e.key === "Escape") setOpen(false);
            }}
            placeholder="Search any NSE/BSE stock, e.g. TCS, ICICI, ETERNAL…"
            name="stock-search"
            spellCheck={false}
            aria-label="Search stocks"
            role="combobox"
            aria-expanded={open}
            aria-controls={listId}
            aria-autocomplete="list"
            autoComplete="off"
            className="h-11 border-border bg-card pl-9 text-base"
          />
        </div>
        <Button type="submit" className="h-11 px-5">
          Search
        </Button>
      </form>

      {open ? (
        <ul
          id={listId}
          role="listbox"
          aria-label="Matching stocks"
          className="absolute left-0 right-0 top-full z-40 mt-1 max-h-80 overflow-y-auto rounded-lg border bg-popover text-popover-foreground shadow-lg"
        >
          {hits.length === 0 ? (
            <li className="px-3 py-3 text-sm text-muted-foreground">
              {searching ? "Searching NSE & BSE…" : "No matching stocks found. Try an exact NSE ticker."}
            </li>
          ) : (
            hits.map((hit) => (
              <li key={hit.ticker} role="option" aria-selected={false}>
                <button
                  type="button"
                  onClick={() => choose(hit.ticker)}
                  className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3 py-2.5 text-left hover:bg-accent focus-visible:bg-accent focus-visible:outline-hidden"
                >
                  <span className="min-w-0">
                    <span className="font-mono text-sm font-semibold">{hit.ticker}</span>
                    <span className="ml-2 text-sm text-muted-foreground">{hit.name}</span>
                    {hit.matchedAlias ? (
                      <span className="block text-xs text-muted-foreground">
                        Matches {hit.matchedAlias}, which opens {hit.ticker}
                      </span>
                    ) : null}
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">{hit.sector}</span>
                </button>
              </li>
            ))
          )}
        </ul>
      ) : null}

      {error ? (
        <p role="alert" aria-live="polite" className="mt-2 text-sm text-negative">
          {error}
        </p>
      ) : null}
    </div>
  );
}