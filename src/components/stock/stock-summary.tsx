import { ArrowDown, ArrowUp, Minus, RefreshCw, Star } from "lucide-react";
import { METRICS, assessMetric, computeVerdict, type Tone } from "@/lib/analysis";
import { formatMarketCap, inr } from "@/lib/format";
import type { MetricKey, SourceMeta, Stock } from "@/lib/stock-data";
import { cn } from "@/lib/utils";
import { PriceChart } from "./price-chart";

const TONE_TEXT: Record<Tone, string> = {
  good: "text-positive",
  bad: "text-negative",
  neutral: "text-ink-secondary",
};

function KeyFigure({ stock, metric }: { stock: Stock; metric: MetricKey }) {
  const point = stock.metrics[metric];
  if (!point) return null;
  const def = METRICS[metric];
  const { vsSector } = assessMetric(def, point);
  const Icon = vsSector.direction === "up" ? ArrowUp : vsSector.direction === "down" ? ArrowDown : Minus;
  return (
    <div data-testid={`key-figure-${metric}`}>
      <dt className="text-sm text-ink-secondary">{def.label}</dt>
      <dd className="mt-1 text-5xl font-bold leading-none tracking-tight tabular-nums text-ink">
        {def.format(point.value)}
      </dd>
      <dd className="mt-2 flex items-center gap-1 text-sm text-ink-secondary">
        <Icon className={cn("size-3.5 shrink-0", TONE_TEXT[vsSector.tone])} aria-hidden />
        Sector median {def.format(point.sectorMedian)}
      </dd>
    </div>
  );
}

interface Props {
  stock: Stock;
  watched: boolean;
  onToggleWatch: () => void;
  openedByOldSymbol: string | null;
  fundamentalsMeta?: SourceMeta;
  onRefresh?: () => void;
  refreshing?: boolean;
}

export function StockSummary({
  stock,
  watched,
  onToggleWatch,
  openedByOldSymbol,
  fundamentalsMeta,
  onRefresh,
  refreshing,
}: Props) {
  const verdict = computeVerdict(stock);
  const figures: MetricKey[] = ["roe", stock.isBank ? "roa" : "roce", "pe"];

  return (
    <section className="mt-6 rounded-3xl bg-surface p-6 font-display text-[17px] text-ink sm:p-8">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-ink-secondary">
            <span className="font-semibold text-ink">{stock.ticker}</span>
            <span>{stock.sector}</span>
            {stock.isLive ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-positive">
                <span className="size-1.5 rounded-full bg-emerald-500" />
                Live NSE/BSE
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-ink-secondary">
                NSE/BSE Snapshot
              </span>
            )}
          </div>
          <h1 className="mt-3 bg-linear-to-r from-headline-from to-headline-to bg-clip-text pb-1 text-4xl font-bold leading-[1.05] tracking-[-0.03em] text-transparent md:text-[56px]">
            {stock.name}
          </h1>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-3">
          <div
            className="inline-flex flex-wrap items-center gap-x-3 gap-y-1 rounded-full bg-panel px-5 py-2.5"
            data-testid="summary-pill"
          >
            <span className="font-semibold tabular-nums text-ink">{inr(stock.price)}</span>
            <span className="h-4 w-px bg-ink-secondary/30" aria-hidden />
            <span className="text-sm text-ink-secondary">{verdict.label}</span>
          </div>

          {onRefresh ? (
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              title="Re-fetch live market data"
              className="inline-flex items-center gap-1.5 rounded-full bg-panel px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-accent disabled:opacity-50"
            >
              <RefreshCw className={cn("size-4", refreshing && "animate-spin")} aria-hidden />
              <span className="hidden sm:inline">{refreshing ? "Syncing..." : "Refresh"}</span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={onToggleWatch}
            aria-pressed={watched}
            className={cn(
              "inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-action/40",
              watched ? "bg-panel text-action" : "bg-action text-action-foreground",
            )}
          >
            <Star className={cn("size-4", watched && "fill-current")} aria-hidden />
            {watched ? "In watchlist" : "Add to watchlist"}
          </button>
        </div>
      </div>

      <dl className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-3 sm:gap-6">
        {figures.map((key) => (
          <KeyFigure key={key} stock={stock} metric={key} />
        ))}
      </dl>

      <PriceChart ticker={stock.ticker} history={stock.history ?? []} currentPrice={stock.price} />

      <p className="mt-8 text-sm text-ink-secondary">
        <span className="font-semibold text-ink">
          {stock.isLive ? "Live market snapshot." : "Market snapshot."}
        </span>{" "}
        Market cap {formatMarketCap(stock.marketCapCr)}
        {fundamentalsMeta?.asOf ? ` · Data as of ${fundamentalsMeta.asOf}` : ""}
        {fundamentalsMeta?.syncStatus === "no_new_data" ? " (no newer exchange print since last check)" : ""}.
      </p>
      {openedByOldSymbol ? (
        <p className="mt-2 text-sm text-ink-secondary" data-testid="alias-note">
          {openedByOldSymbol} opens {stock.ticker} in this app.
        </p>
      ) : null}
    </section>
  );
}