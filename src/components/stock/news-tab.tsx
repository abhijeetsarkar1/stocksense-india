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
  brokerage: { label: "Brokerage", className: "bg-blue-500/10 text-blue-600 dark:text-blue-400" },
  "credit-rating": { label: "Credit Rating", className: "bg-violet-500/10 text-violet-600 dark:text-violet-400" },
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
    <div className="space-y-10">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section>
          <SectionHeader
            title="Company news & exchange updates"
            description="Click any headline to open the source article or NSE/BSE filing report."
            meta={news}
          />
          {news.items.length === 0 ? (
            <div className="rounded-lg border bg-card p-4 text-sm text-muted-foreground">
              No recent company news dispatches found for {stock.ticker}.
            </div>
          ) : (
            <ul className="space-y-3">
              {news.items.map((item) => (
                <li key={item.id} className="rounded-lg border bg-card p-4 transition-colors hover:border-primary/40">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                    {item.url ? (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group inline-flex items-start gap-1.5 text-sm font-semibold leading-snug text-foreground hover:text-primary"
                      >
                        <span>{item.headline}</span>
                        <ExternalLink className="mt-0.5 size-3.5 shrink-0 opacity-60 group-hover:opacity-100" aria-hidden />
                      </a>
                    ) : (
                      <h3 className="min-w-0 text-sm font-semibold leading-snug">{item.headline}</h3>
                    )}
                    <SentimentPill sentiment={item.sentiment} />
                  </div>
                  {item.summary ? <p className="mt-1.5 text-sm text-muted-foreground">{item.summary}</p> : null}
                  <p className="mt-2 text-xs text-muted-foreground">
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
          <ul className="divide-y rounded-lg border bg-card">
            {macro.items.map((item) => (
              <li key={item.id} className="p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-secondary px-2 py-0.5 text-xs font-semibold text-secondary-foreground">
                    {item.category}
                  </span>
                  <SentimentPill sentiment={item.sentiment} />
                  <span className="text-xs text-muted-foreground">{formatDate(item.date)}</span>
                </div>
                {item.url ? (
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group mt-2 inline-flex items-start gap-1.5 text-sm font-semibold leading-snug text-foreground hover:text-primary"
                  >
                    <span>{item.headline}</span>
                    <ExternalLink className="mt-0.5 size-3.5 shrink-0 opacity-60 group-hover:opacity-100" aria-hidden />
                  </a>
                ) : (
                  <h3 className="mt-2 text-sm font-semibold leading-snug">{item.headline}</h3>
                )}
                {item.summary ? <p className="mt-1 text-sm text-muted-foreground">{item.summary}</p> : null}
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section>
        <SectionHeader
          title="Brokerage calls, credit ratings & target prices"
          description={`Upside is measured against current price ${inr(stock.price)}; calls older than ${STALE_CALL_DAYS} days are flagged.`}
          meta={brokers}
        />

        {/* At-a-glance Bullish / Neutral / Bearish Consensus Summary */}
        {summary.total > 0 ? (
          <div
            data-testid="broker-consensus"
            className="mb-4 grid gap-4 rounded-xl border bg-card p-4 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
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
              <div className="mt-2.5 flex h-2.5 w-full overflow-hidden rounded-full bg-muted">
                {bullPct > 0 ? (
                  <div className="bg-emerald-500 transition-all" style={{ width: `${bullPct}%` }} />
                ) : null}
                {neutPct > 0 ? (
                  <div className="bg-amber-400 transition-all" style={{ width: `${neutPct}%` }} />
                ) : null}
                {bearPct > 0 ? (
                  <div className="bg-red-500 transition-all" style={{ width: `${bearPct}%` }} />
                ) : null}
              </div>

              <div className="mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-positive">
                  <TrendingUp className="size-3.5" aria-hidden />
                  {summary.bullish} Bullish
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium text-muted-foreground">
                  <span className="size-2 rounded-full bg-amber-400" aria-hidden />
                  {summary.neutral} Neutral / Hold
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium text-negative">
                  <TrendingDown className="size-3.5" aria-hidden />
                  {summary.bearish} Bearish
                </span>
              </div>
            </div>

            <div className="flex flex-col justify-center border-t pt-3 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
              <span className="text-xs font-medium text-muted-foreground">Average Equity Target</span>
              {summary.avgTarget !== null ? (
                <>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="font-mono text-2xl font-bold tracking-tight tabular-nums">
                      {inr(summary.avgTarget, 0)}
                    </span>
                    {summary.avgUpsidePct !== null ? (
                      <span
                        className={cn(
                          "font-mono text-sm font-semibold tabular-nums",
                          summary.avgUpsidePct >= 0 ? "text-positive" : "text-negative",
                        )}
                      >
                        ({summary.avgUpsidePct >= 0 ? "+" : "−"}
                        {Math.abs(summary.avgUpsidePct).toFixed(1)}%)
                      </span>
                    ) : null}
                  </div>
                  {summary.minTarget !== null && summary.maxTarget !== null && summary.minTarget !== summary.maxTarget ? (
                    <p className="mt-0.5 font-mono text-xs text-muted-foreground tabular-nums">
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

        <div className="rounded-xl border bg-card">
          <Table data-testid="broker-table">
            <TableHeader>
              <TableRow>
                <TableHead>Agency / Source</TableHead>
                <TableHead>Rating</TableHead>
                <TableHead className="text-right">Target / Grade</TableHead>
                <TableHead className="text-right">Upside</TableHead>
                <TableHead>Why (Key Rationale)</TableHead>
                <TableHead>Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {calls.map((call, idx) => {
                const isCredit = call.agencyType === "credit-rating" || call.target <= 0;
                const badge = AGENCY_BADGE[call.agencyType ?? (isCredit ? "credit-rating" : "brokerage")];
                return (
                  <TableRow key={`${call.broker}-${idx}`}>
                    <TableCell className="whitespace-nowrap align-top font-medium">
                      {call.url ? (
                        <a
                          href={call.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-foreground hover:text-primary hover:underline"
                        >
                          {call.broker}
                          <ExternalLink className="size-3 opacity-60" aria-hidden />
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
                            <ShieldCheck className="size-2.5" aria-hidden />
                          ) : (
                            <Building2 className="size-2.5" aria-hidden />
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

                    <TableCell className="whitespace-nowrap align-top text-right font-mono">
                      {isCredit ? (
                        <span className="rounded-md bg-violet-500/10 px-2 py-0.5 text-xs font-semibold text-violet-600 dark:text-violet-400">
                          {call.creditGrade ?? "Credit Review"}
                        </span>
                      ) : (
                        inr(call.target, 0)
                      )}
                    </TableCell>

                    <TableCell
                      className={cn(
                        "whitespace-nowrap align-top text-right font-mono font-semibold",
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

                    <TableCell className="whitespace-nowrap align-top text-xs">
                      {formatDate(call.date)}
                      {call.stale ? (
                        <span
                          data-testid="stale-call"
                          className="mt-1 flex w-fit items-center gap-1 rounded-full border border-warning-border bg-warning-soft px-2 py-0.5 text-[11px] font-semibold text-warning"
                        >
                          <AlertTriangle className="size-3" aria-hidden />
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
      </section>
    </div>
  );
}
