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
    <div data-testid={`key-figure-${metric}`} className="min-w-0">
      <dt className="text-xs font-medium tracking-wide text-ink-secondary">{def.label}</dt>
      <dd className="mt-1.5 font-display text-4xl font-bold leading-none tracking-[-0.025em] tabular-nums text-ink sm:text-[42px]">
        {def.format(point.value)}
      </dd>
      <dd className="mt-2 flex items-center gap-1 text-xs font-medium text-ink-secondary tabular-nums">
        <Icon className={cn("size-3.5 shrink-0", TONE_TEXT[vsSector.tone])} strokeWidth={1.75} aria-hidden="true" />
        <span>Sector median {def.format(point.sectorMedian)}</span>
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
    <section
      data-studio-bento=""
      className="surface-elevated mt-6 rounded-2xl border border-border bg-surface p-5 text-ink sm:p-7"
    >
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs text-ink-secondary">
            <span translate="no" className="font-mono font-semibold tracking-wide text-ink">
              {stock.ticker}
            </span>
            <span aria-hidden="true" className="text-border">
              /
            </span>
            <span>{stock.sector}</span>
            {stock.isLive ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-positive-soft px-2.5 py-0.5 text-[11px] font-semibold text-positive">
                <span className="size-1.5 rounded-full bg-positive" aria-hidden="true" />
                Live NSE/BSE
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-medium text-ink-secondary">
                NSE/BSE Snapshot
              </span>
            )}
          </div>
          <h1
            data-studio-hero-title=""
            className="mt-2 font-display text-balance text-3xl font-extrabold leading-[1.08] tracking-[-0.03em] text-ink sm:text-4xl md:text-[46px]"
          >
            {stock.name}
          </h1>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <div
            className="inline-flex min-h-10 flex-wrap items-center gap-x-3 gap-y-1 rounded-full border border-border bg-panel px-4 py-1.5 sm:min-h-9"
            data-testid="summary-pill"
          >
            <span className="font-display text-base font-bold tracking-tight tabular-nums text-ink">
              {inr(stock.price)}
            </span>
            <span className="h-4 w-px bg-border" aria-hidden="true" />
            <span className="text-xs font-medium text-ink-secondary">{verdict.label}</span>
          </div>

          {onRefresh ? (
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              title="Re-fetch live market data"
              aria-label={refreshing ? "Syncing live market data" : "Refresh live market data"}
              className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-panel px-3.5 py-1.5 text-xs font-medium text-ink transition-colors duration-150 hover:bg-accent focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring disabled:opacity-50 sm:min-h-9"
            >
              <RefreshCw
                className={cn("size-3.5", refreshing && "animate-spin")}
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">{refreshing ? "Syncing…" : "Refresh"}</span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={onToggleWatch}
            aria-pressed={watched}
            className={cn(
              "inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors duration-150 focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring sm:min-h-9",
              watched
                ? "border border-action/40 bg-panel text-action hover:bg-accent"
                : "bg-action text-action-foreground hover:bg-action/90",
            )}
          >
            <Star className={cn("size-3.5", watched && "fill-current")} strokeWidth={1.75} aria-hidden="true" />
            {watched ? "In watchlist" : "Add to watchlist"}
          </button>
        </div>
      </div>

      <dl className="mt-7 grid grid-cols-1 gap-6 border-t border-border/70 pt-6 sm:grid-cols-3 sm:gap-8">
        {figures.map((key) => (
          <KeyFigure key={key} stock={stock} metric={key} />
        ))}
      </dl>

      <PriceChart ticker={stock.ticker} history={stock.history ?? []} currentPrice={stock.price} />

      <p className="mt-5 text-xs text-ink-secondary tabular-nums">
        <span className="font-semibold text-ink">
          {stock.isLive ? "Live market snapshot." : "Market snapshot."}
        </span>{" "}
        Market cap {formatMarketCap(stock.marketCapCr)}
        {fundamentalsMeta?.asOf ? ` · Data as of ${fundamentalsMeta.asOf}` : ""}
        {fundamentalsMeta?.syncStatus === "no_new_data" ? " (no newer exchange print since last check)" : ""}.
      </p>
      {openedByOldSymbol ? (
        <p className="mt-1.5 text-xs text-ink-secondary" data-testid="alias-note">
          {openedByOldSymbol} opens {stock.ticker} in this app.
        </p>
      ) : null}
    </section>
  );
}
