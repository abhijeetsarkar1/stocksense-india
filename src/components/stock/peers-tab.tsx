import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { PEER_VERDICT_RULE, bestInColumn, peerColumns, peerVerdict } from "@/lib/analysis";
import type { PeerMetricKey, PeerResolutionTier, StockBundle } from "@/lib/stock-data";
import { SectionHeader } from "./badges";

const PEER_TIER_BADGE: Record<PeerResolutionTier, { label: string; hint: string }> = {
  "sub-industry": {
    label: "Sub-industry peers",
    hint: "Direct competitors within the same Indian sub-industry",
  },
  "sector-widened": {
    label: "Parent sector peers · Market-cap ranked",
    hint: "Widened automatically from a niche sub-industry to comparable parent-sector leaders by market cap",
  },
  "screener-fallback": {
    label: "Sector & Screener peers",
    hint: "Resolved via server-side Screener.in peer comparison table",
  },
  "curated-fallback": {
    label: "Curated sector peers",
    hint: "Curated comparable Indian sector leaders for niche or monopoly market leaders",
  },
};

export type SortDir = "asc" | "desc";

const PAGE_SIZE = 6;

interface Props {
  bundle: StockBundle;
  sortKey: string;
  sortDir: SortDir;
  onSort: (key: string, dir: SortDir) => void;
  onSelectStock?: (ticker: string) => void;
}

export function PeersTab({ bundle, sortKey, sortDir, onSort, onSelectStock }: Props) {
  const { stock, peers } = bundle;
  const [page, setPage] = useState(1);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    setPage(1);
  }, [stock.ticker, sortKey, sortDir]);

  const columns = peerColumns(stock.isBank);
  const activeColumn = columns.find((c) => c.key === sortKey);
  const activeKey: PeerMetricKey | "ticker" = activeColumn
    ? activeColumn.key
    : sortKey === "ticker"
      ? "ticker"
      : "marketCapCr";

  const rows = [...peers.items].sort((a, b) => {
    const sign = sortDir === "asc" ? 1 : -1;
    if (activeKey === "ticker") return sign * a.ticker.localeCompare(b.ticker);
    const av = a[activeKey];
    const bv = b[activeKey];
    if (av === null) return 1;
    if (bv === null) return -1;
    return sign * (av - bv);
  });

  const totalRows = rows.length;
  const totalPages = Math.max(1, Math.ceil(totalRows / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const visibleRows = showAll || totalRows <= PAGE_SIZE ? rows : rows.slice(startIdx, startIdx + PAGE_SIZE);

  const header = (key: string, label: string, alignRight: boolean) => {
    const active = activeKey === key;
    const Icon = !active ? ArrowUpDown : sortDir === "asc" ? ArrowUp : ArrowDown;
    return (
      <TableHead
        key={key}
        aria-sort={active ? (sortDir === "asc" ? "ascending" : "descending") : "none"}
        className={cn(
          "whitespace-nowrap bg-primary px-3.5 py-3 text-sm font-semibold text-primary-foreground tabular-nums",
          active && "bg-primary-foreground/15",
          alignRight && "text-right",
        )}
      >
        <button
          type="button"
          onClick={() =>
            onSort(key, active ? (sortDir === "asc" ? "desc" : "asc") : key === "ticker" ? "asc" : "desc")
          }
          className={cn(
            "inline-flex cursor-pointer items-center gap-1.5 rounded-sm font-semibold text-primary-foreground/90 transition-colors hover:text-primary-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary-foreground",
            active && "text-primary-foreground",
          )}
        >
          {label}
          <Icon className={cn("size-3.5", !active && "opacity-65")} strokeWidth={1.75} aria-hidden="true" />
        </button>
      </TableHead>
    );
  };

  const industryLabel = stock.industry ?? stock.sector;
  const resolvedTier: PeerResolutionTier =
    peers.peerTier ??
    (/screener/i.test(peers.source)
      ? "screener-fallback"
      : /curated/i.test(peers.source)
        ? "curated-fallback"
        : /market-cap|sector/i.test(peers.source)
          ? "sector-widened"
          : "sub-industry");
  const tierBadge = PEER_TIER_BADGE[resolvedTier];

  return (
    <section data-studio-reveal="">
      <SectionHeader
        title={`${stock.ticker} against its peers`}
        description={`Industry: ${industryLabel}. Tap a column heading to sort or click a peer to open it. Highlighted cells are the best value across all ${totalRows} companies.`}
        meta={peers}
      />

      {/* Subtle theme-tokenized peer resolution tier badge */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span
          data-testid="peer-tier-badge"
          title={tierBadge.hint}
          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-panel px-3 py-1 font-medium text-foreground"
        >
          <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
          <span>{tierBadge.label}</span>
        </span>
        <span className="text-muted-foreground tabular-nums">
          {Math.max(0, totalRows - 1)} comparable {totalRows - 1 === 1 ? "peer" : "peers"}
        </span>
      </div>
      <div data-studio-bento="" className="surface-elevated overflow-hidden rounded-2xl border border-border bg-card">
        <div className="overflow-x-auto">
          <Table data-testid="peer-table">
            <TableHeader className="bg-primary text-primary-foreground">
              <TableRow className="border-b border-primary-foreground/15 bg-primary hover:bg-primary">
                {header("ticker", "Company", false)}
                {columns.map((c) => header(c.key, c.label, true))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {visibleRows.map((row) => {
                const isSelf = row.ticker === stock.ticker;
                return (
                  <TableRow
                    key={row.ticker}
                    className={cn(
                      "border-b border-border/50 transition-colors hover:bg-accent/35",
                      isSelf && "bg-accent/55 hover:bg-accent/60",
                    )}
                  >
                    <TableCell className="whitespace-nowrap">
                      {!isSelf && onSelectStock ? (
                        <button
                          type="button"
                          onClick={() => onSelectStock(row.ticker)}
                          className="group rounded-sm text-left focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
                        >
                          <span translate="no" className="font-mono text-sm font-semibold text-primary group-hover:underline">
                            {row.ticker}
                          </span>
                          <span className="block text-xs text-muted-foreground group-hover:text-foreground">
                            {row.name}
                          </span>
                        </button>
                      ) : (
                        <>
                          <span translate="no" className="font-mono text-sm font-semibold text-foreground">
                            {row.ticker}
                          </span>
                          {isSelf ? (
                            <span className="ml-2 rounded-full bg-primary px-2 py-0.5 text-[11px] font-semibold text-primary-foreground">
                              This stock
                            </span>
                          ) : null}
                          <span className="block text-xs text-muted-foreground">{row.name}</span>
                        </>
                      )}
                    </TableCell>
                    {columns.map((c) => {
                      const value = row[c.key];
                      const best = value !== null && value === bestInColumn(peers.items, c);
                      return (
                        <TableCell key={c.key} className="whitespace-nowrap text-right font-sans text-sm tabular-nums text-foreground">
                          {value === null ? (
                            <span className="text-muted-foreground">n/a</span>
                          ) : (
                            <span
                              data-best={best ? "true" : undefined}
                              className={cn(
                                best && "rounded-md bg-positive-soft px-1.5 py-0.5 font-semibold text-positive",
                              )}
                            >
                              {c.format(value)}
                            </span>
                          )}
                        </TableCell>
                      );
                    })}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>

        {totalRows > PAGE_SIZE ? (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-panel/40 px-4 py-2.5 text-xs text-muted-foreground tabular-nums">
            <span>
              {showAll
                ? `Showing all ${totalRows} companies`
                : `Showing ${startIdx + 1}–${Math.min(startIdx + PAGE_SIZE, totalRows)} of ${totalRows} companies`}
            </span>

            <div className="flex items-center gap-2">
              {!showAll ? (
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex min-h-10 cursor-pointer items-center gap-0.5 rounded-lg border border-border bg-card px-2.5 py-1 font-medium text-foreground transition-colors duration-150 hover:bg-accent focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring disabled:opacity-40 sm:min-h-7 sm:px-2"
                  >
                    <ChevronLeft className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                    Prev
                  </button>
                  <span className="px-2 text-[11px] font-medium tabular-nums">
                    {safePage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex min-h-10 cursor-pointer items-center gap-0.5 rounded-lg border border-border bg-card px-2.5 py-1 font-medium text-foreground transition-colors duration-150 hover:bg-accent focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring disabled:opacity-40 sm:min-h-7 sm:px-2"
                  >
                    Next
                    <ChevronRight className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                  </button>
                </div>
              ) : null}

              <button
                type="button"
                onClick={() => setShowAll((v) => !v)}
                className="min-h-10 cursor-pointer rounded-lg border border-border bg-card px-2.5 py-1 font-medium text-primary transition-colors duration-150 hover:bg-accent focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring sm:min-h-7"
              >
                {showAll ? "Paginate" : `Show all (${totalRows})`}
              </button>
            </div>
          </div>
        ) : null}
      </div>

      <div data-studio-bento="" className="mt-4 rounded-2xl border border-border bg-card p-5">
        <h3 className="text-sm font-semibold text-foreground">Peer verdict</h3>
        <p data-studio-prose="" className="mt-1.5 text-sm leading-relaxed text-foreground tabular-nums" data-testid="peer-verdict">
          {peerVerdict(peers.items, stock.ticker, stock.isBank)}
        </p>
        <p className="mt-2 text-xs text-muted-foreground">{PEER_VERDICT_RULE}</p>
      </div>
    </section>
  );
}
