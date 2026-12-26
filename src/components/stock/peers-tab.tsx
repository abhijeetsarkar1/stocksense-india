import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { PEER_VERDICT_RULE, bestInColumn, peerColumns, peerVerdict } from "@/lib/analysis";
import type { PeerMetricKey, StockBundle } from "@/lib/stock-data";
import { SectionHeader } from "./badges";

export type SortDir = "asc" | "desc";

interface Props {
  bundle: StockBundle;
  sortKey: string;
  sortDir: SortDir;
  onSort: (key: string, dir: SortDir) => void;
}

export function PeersTab({ bundle, sortKey, sortDir, onSort }: Props) {
  const { stock, peers } = bundle;
  const columns = peerColumns(stock.isBank);
  const activeColumn = columns.find((c) => c.key === sortKey);
  const activeKey: PeerMetricKey | "ticker" = activeColumn ? activeColumn.key : sortKey === "ticker" ? "ticker" : "marketCapCr";

  const rows = [...peers.items].sort((a, b) => {
    const sign = sortDir === "asc" ? 1 : -1;
    if (activeKey === "ticker") return sign * a.ticker.localeCompare(b.ticker);
    const av = a[activeKey];
    const bv = b[activeKey];
    if (av === null) return 1;
    if (bv === null) return -1;
    return sign * (av - bv);
  });

  const header = (key: string, label: string, alignRight: boolean) => {
    const active = activeKey === key;
    const Icon = !active ? ArrowUpDown : sortDir === "asc" ? ArrowUp : ArrowDown;
    return (
      <TableHead
        key={key}
        aria-sort={active ? (sortDir === "asc" ? "ascending" : "descending") : "none"}
        className={cn("whitespace-nowrap", alignRight && "text-right")}
      >
        <button
          type="button"
          onClick={() => onSort(key, active ? (sortDir === "asc" ? "desc" : "asc") : key === "ticker" ? "asc" : "desc")}
          className={cn(
            "inline-flex items-center gap-1 rounded-sm font-medium hover:text-foreground focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring",
            active && "text-foreground",
          )}
        >
          {label}
          <Icon className={cn("size-3.5", !active && "opacity-50")} aria-hidden />
        </button>
      </TableHead>
    );
  };

  return (
    <section>
      <SectionHeader
        title={`${stock.ticker} against its peers`}
        description="Tap a column heading to sort. Highlighted cells are the best value in that column."
        meta={peers}
      />
      <div className="rounded-xl border bg-card">
        <Table data-testid="peer-table">
          <TableHeader>
            <TableRow>
              {header("ticker", "Company", false)}
              {columns.map((c) => header(c.key, c.label, true))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => {
              const isSelf = row.ticker === stock.ticker;
              return (
                <TableRow key={row.ticker} className={cn(isSelf && "bg-accent/60 hover:bg-accent/60")}>
                  <TableCell className="whitespace-nowrap">
                    <span className="font-mono text-sm font-semibold">{row.ticker}</span>
                    {isSelf ? (
                      <span className="ml-2 rounded-full bg-primary px-2 py-0.5 text-[11px] font-semibold text-primary-foreground">
                        This stock
                      </span>
                    ) : null}
                    <span className="block text-xs text-muted-foreground">{row.name}</span>
                  </TableCell>
                  {columns.map((c) => {
                    const value = row[c.key];
                    const best = value !== null && value === bestInColumn(peers.items, c);
                    return (
                      <TableCell key={c.key} className="whitespace-nowrap text-right font-mono text-sm">
                        {value === null ? (
                          <span className="text-muted-foreground">n/a</span>
                        ) : (
                          <span
                            data-best={best ? "true" : undefined}
                            className={cn(best && "rounded-md bg-positive-soft px-1.5 py-0.5 font-semibold text-positive")}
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

      <div className="mt-4 rounded-xl border bg-card p-4">
        <h3 className="text-sm font-semibold">Peer verdict</h3>
        <p className="mt-1.5 text-sm leading-relaxed" data-testid="peer-verdict">
          {peerVerdict(peers.items, stock.ticker, stock.isBank)}
        </p>
        <p className="mt-2 text-xs text-muted-foreground">{PEER_VERDICT_RULE}</p>
      </div>
    </section>
  );
}
