import { AlertTriangle, Building2, ExternalLink, ShieldCheck, TrendingDown, TrendingUp } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { STALE_CALL_DAYS, summarizeBrokerCalls, viewBrokerCall } from "@/lib/analysis";
import { formatDate, inr } from "@/lib/format";
import type { AgencyType, Rating, StockBundle } from "@/lib/stock-data";
import { SectionHeader, SentimentPill } from "./badges";

const RATING_CLASS: Record<Rating, string> = {
  Buy: "bg-positive-soft text-positive",
  Accumulate: "bg-positive-soft text-positive",
  Hold: "bg-muted text-muted-foreground",
  Sell: "bg-negative-soft text-negative",
};

const AGENCY_BADGE: Record<AgencyType, { label: string; className: string }> = {
  brokerage: { label: "Brokerage", className: "bg-primary/10 text-primary" },
  "credit-rating": { label: "Credit Rating", className: "bg-chart-4/15 text-chart-4" },
  consensus: { label: "Valuation Desk", className: "bg-muted text-muted-foreground" },
};

export function NewsTab({ bundle }: { bundle: StockBundle }) {
  const { stock, news, macro, brokers, asOf } = bundle;
  const calls = brokers.items.map((c) => viewBrokerCall(c, stock.price, asOf));
  const summary = summarizeBrokerCalls(brokers.items, stock.price);

  const bullPct = summary.total ? (summary.bullish / summary.total) * 100 : 0;
  const neutPct = summary.total ? (summary.neutral / summary.total) * 100 : 0;
  const bearPct = summary.total ? (summary.bearish / summary.total) * 100 : 0;

  return (
    <div data-studio-sections="" className="flex flex-col gap-10">
      <div data-studio-reveal="" className="grid gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section>
          <SectionHeader
            title="Company news & exchange updates"
            description="Click any headline to open the source article or NSE/BSE filing report."
            meta={news}
          />
          {news.items.length === 0 ? (
            <div className="rounded-xl border border-border bg-card p-5 text-sm text-muted-foreground">
              No recent company news dispatches found for {stock.ticker}.
            </div>
          ) : (
            <ul className="space-y-3">
              {news.items.map((item) => (
                <li
                  key={item.id}
                  className="rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/40"
                >
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                    {item.url ? (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group inline-flex items-start gap-1.5 rounded-sm text-sm font-semibold leading-snug text-foreground transition-colors hover:text-primary focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
                      >
                        <span>{item.headline}</span>
                        <ExternalLink className="mt-0.5 size-3.5 shrink-0 opacity-60 transition-opacity group-hover:opacity-100" aria-hidden="true" />
                      </a>
                    ) : (
                      <h3 className="min-w-0 text-sm font-semibold leading-snug text-foreground">{item.headline}</h3>
                    )}
                    <SentimentPill sentiment={item.sentiment} />
                  </div>
                  {item.summary ? <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{item.summary}</p> : null}
                  <p className="mt-2 text-xs text-muted-foreground tabular-nums">
                    {item.outlet} · {formatDate(item.date)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <SectionHeader
            title="Sector, macro & policy radar"
            description={`Industry trends, RBI/policy shifts, and cross-sector drivers for ${stock.industry ?? stock.sector}.`}
            meta={macro}
          />
          <ul className="divide-y divide-border rounded-xl border border-border bg-card">
            {macro.items.map((item) => (
              <li key={item.id} className="p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-secondary px-2 py-0.5 text-xs font-semibold text-secondary-foreground">
                    {item.category}
                  </span>
                  <SentimentPill sentiment={item.sentiment} />
                  <span className="text-xs text-muted-foreground tabular-nums">{formatDate(item.date)}</span>
                </div>
                {item.url ? (
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group mt-2 inline-flex items-start gap-1.5 rounded-sm text-sm font-semibold leading-snug text-foreground transition-colors hover:text-primary focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
                  >
                    <span>{item.headline}</span>
                    <ExternalLink className="mt-0.5 size-3.5 shrink-0 opacity-60 transition-opacity group-hover:opacity-100" aria-hidden="true" />
                  </a>
                ) : (
                  <h3 className="mt-2 text-sm font-semibold leading-snug text-foreground">{item.headline}</h3>
                )}
                {item.summary ? <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{item.summary}</p> : null}
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section data-studio-reveal="">
        <SectionHeader
          title="Brokerage calls, credit ratings & target prices"
          description={`Upside is measured against current price ${inr(stock.price)}; calls older than ${STALE_CALL_DAYS} days are flagged.`}
          meta={brokers}
        />

        {/* At-a-glance Bullish / Neutral / Bearish Consensus Summary */}
        {summary.total > 0 ? (
          <div
            data-testid="broker-consensus"
            data-studio-bento=""
            className="surface-elevated mb-4 grid gap-4 rounded-2xl border border-border bg-card p-5 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground tabular-nums">
                  Agency Sentiment ({summary.total} {summary.total === 1 ? "view" : "views"} vs. {inr(stock.price)})
                </span>
                <span
                  className={cn(
                    "rounded-full px-2.5 py-0.5 text-xs font-semibold",
                    summary.stanceLabel === "Mostly Bullish" || summary.stanceLabel === "Moderately Positive"
                      ? "bg-positive-soft text-positive"
                      : summary.stanceLabel === "Cautious / Bearish"
                        ? "bg-negative-soft text-negative"
                        : "bg-muted text-foreground",
                  )}
                >
                  {summary.stanceLabel}
                </span>
              </div>

              {/* Proportional Sentiment Bar */}
              <div className="mt-3 flex h-2.5 w-full overflow-hidden rounded-full bg-muted">
                {bullPct > 0 ? (
                  <div className="bg-positive transition-[width] duration-300" style={{ width: `${bullPct}%` }} />
                ) : null}
                {neutPct > 0 ? (
                  <div className="bg-warning transition-[width] duration-300" style={{ width: `${neutPct}%` }} />
                ) : null}
                {bearPct > 0 ? (
                  <div className="bg-negative transition-[width] duration-300" style={{ width: `${bearPct}%` }} />
                ) : null}
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs tabular-nums">
                <span className="inline-flex items-center gap-1.5 font-medium text-positive">
                  <TrendingUp className="size-3.5" aria-hidden="true" />
                  {summary.bullish} Bullish
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium text-muted-foreground">
                  <span className="size-2 rounded-full bg-warning" aria-hidden="true" />
                  {summary.neutral} Neutral / Hold
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium text-negative">
                  <TrendingDown className="size-3.5" aria-hidden="true" />
                  {summary.bearish} Bearish
                </span>
              </div>
            </div>

            <div className="flex flex-col justify-center border-t border-border pt-3 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
              <span className="text-xs font-medium text-muted-foreground">Average Equity Target</span>
              {summary.avgTarget !== null ? (
                <>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="font-display text-2xl font-bold tracking-[-0.02em] text-foreground tabular-nums">
                      {inr(summary.avgTarget, 0)}
                    </span>
                    {summary.avgUpsidePct !== null ? (
                      <span
                        className={cn(
                          "text-sm font-semibold tabular-nums",
                          summary.avgUpsidePct >= 0 ? "text-positive" : "text-negative",
                        )}
                      >
                        ({summary.avgUpsidePct >= 0 ? "+" : "−"}
                        {Math.abs(summary.avgUpsidePct).toFixed(1)}%)
                      </span>
                    ) : null}
                  </div>
                  {summary.minTarget !== null && summary.maxTarget !== null && summary.minTarget !== summary.maxTarget ? (
                    <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                      Range: {inr(summary.minTarget, 0)} – {inr(summary.maxTarget, 0)}
                    </p>
                  ) : null}
                </>
              ) : (
                <p className="mt-1 text-sm text-muted-foreground">Credit rating coverage only</p>
              )}
            </div>
          </div>
        ) : null}

        <div data-studio-bento="" className="overflow-hidden rounded-2xl border border-border bg-card">
          <div className="overflow-x-auto">
            <Table data-testid="broker-table">
              <TableHeader className="bg-primary text-primary-foreground">
                <TableRow className="border-b border-primary-foreground/15 bg-primary hover:bg-primary">
                  <TableHead className="px-3.5 py-3 text-sm font-semibold text-primary-foreground">Agency / Source</TableHead>
                  <TableHead className="px-3.5 py-3 text-sm font-semibold text-primary-foreground">Rating</TableHead>
                  <TableHead className="px-3.5 py-3 text-right text-sm font-semibold text-primary-foreground tabular-nums">Target / Grade</TableHead>
                  <TableHead className="px-3.5 py-3 text-right text-sm font-semibold text-primary-foreground tabular-nums">Upside</TableHead>
                  <TableHead className="px-3.5 py-3 text-sm font-semibold text-primary-foreground">Why (Key Rationale)</TableHead>
                  <TableHead className="px-3.5 py-3 text-sm font-semibold text-primary-foreground">Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {calls.map((call, idx) => {
                  const isCredit = call.agencyType === "credit-rating" || call.target <= 0;
                  const badge = AGENCY_BADGE[call.agencyType ?? (isCredit ? "credit-rating" : "brokerage")];
                  return (
                    <TableRow key={`${call.broker}-${idx}`} className="border-b border-border/50 transition-colors hover:bg-accent/35">
                      <TableCell className="whitespace-nowrap align-top font-medium text-foreground">
                        {call.url ? (
                          <a
                            href={call.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-sm text-foreground transition-colors hover:text-primary hover:underline focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
                          >
                            {call.broker}
                            <ExternalLink className="size-3 opacity-60" aria-hidden="true" />
                          </a>
                        ) : (
                          <span>{call.broker}</span>
                        )}
                        <div className="mt-1">
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold",
                              badge.className,
                            )}
                          >
                            {isCredit ? (
                              <ShieldCheck className="size-2.5" aria-hidden="true" />
                            ) : (
                              <Building2 className="size-2.5" aria-hidden="true" />
                            )}
                            {badge.label}
                          </span>
                        </div>
                      </TableCell>

                      <TableCell className="align-top">
                        <span
                          className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", RATING_CLASS[call.rating])}
                        >
                          {call.rating}
                        </span>
                      </TableCell>

                      <TableCell className="whitespace-nowrap align-top text-right font-sans font-medium tabular-nums text-foreground">
                        {isCredit ? (
                          <span className="rounded-md bg-chart-4/15 px-2 py-0.5 text-xs font-semibold text-chart-4">
                            {call.creditGrade ?? "Credit Review"}
                          </span>
                        ) : (
                          inr(call.target, 0)
                        )}
                      </TableCell>

                      <TableCell
                        className={cn(
                          "whitespace-nowrap align-top text-right font-sans font-semibold tabular-nums",
                          isCredit
                            ? "text-xs font-medium text-muted-foreground"
                            : call.upsidePct >= 0
                              ? "text-positive"
                              : "text-negative",
                        )}
                      >
                        {isCredit ? (
                          "Debt Safety"
                        ) : (
                          <>
                            {call.upsidePct >= 0 ? "+" : "−"}
                            {Math.abs(call.upsidePct).toFixed(1)}%
                          </>
                        )}
                      </TableCell>

                      <TableCell className="min-w-[240px] max-w-md whitespace-normal align-top text-xs leading-relaxed text-muted-foreground">
                        {call.rationale ??
                          `${call.broker} maintains a ${call.rating} view based on recent earnings and valuation benchmarks.`}
                      </TableCell>

                      <TableCell className="whitespace-nowrap align-top text-xs text-muted-foreground tabular-nums">
                        {formatDate(call.date)}
                        {call.stale ? (
                          <span
                            data-testid="stale-call"
                            className="mt-1 flex w-fit items-center gap-1 rounded-full border border-warning-border bg-warning-soft px-2 py-0.5 text-[11px] font-semibold text-warning"
                          >
                            <AlertTriangle className="size-3" aria-hidden="true" />
                            {call.ageDays}d old
                          </span>
                        ) : null}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </div>
      </section>
    </div>
  );
}
