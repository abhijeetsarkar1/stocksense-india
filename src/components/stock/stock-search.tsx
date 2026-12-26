import { useId, useRef, useState, type FormEvent } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { listStocks, resolveTicker, searchStocks } from "@/lib/stock-data";

interface Props {
  /** Receives what to open: a ticker, or an exact old symbol such as TATAMOTORS. */
  onSelect: (symbol: string) => void;
}

export function StockSearch({ onSelect }: Props) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const hits = searchStocks(query);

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
    if (resolveTicker(typed)) {
      choose(typed.toUpperCase().replace(/\s+/g, ""));
      return;
    }
    const first = hits[0];
    if (first) {
      choose(first.ticker);
      return;
    }
    setOpen(false);
    setError(
      `No sample data for “${typed}”. Available: ${listStocks()
        .map((s) => s.ticker)
        .join(", ")}.`,
    );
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
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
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
            placeholder="Search a stock, e.g. TCS or Infosys"
            aria-label="Search stocks"
            role="combobox"
            aria-expanded={open}
            aria-controls={listId}
            aria-autocomplete="list"
            autoComplete="off"
            className="h-11 bg-card pl-9 text-base"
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
          className="absolute left-0 right-0 top-full z-40 mt-1 overflow-hidden rounded-lg border bg-popover text-popover-foreground shadow-lg"
        >
          {hits.length === 0 ? (
            <li className="px-3 py-3 text-sm text-muted-foreground">
              No match. Available: {listStocks().map((s) => s.ticker).join(", ")}.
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
        <p role="alert" className="mt-2 text-sm text-negative">
          {error}
        </p>
      ) : null}
    </div>
  );
}
