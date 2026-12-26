import { AlertTriangle } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { STALE_CALL_DAYS, viewBrokerCall } from "@/lib/analysis";
import { formatDate, inr } from "@/lib/format";
import type { Rating, StockBundle } from "@/lib/stock-data";
import { SectionHeader, SentimentPill } from "./badges";

const RATING_CLASS: Record<Rating, string> = {
  Buy: "bg-positive-soft text-positive",
  Accumulate: "bg-positive-soft text-positive",
  Hold: "bg-muted text-muted-foreground",
  Sell: "bg-negative-soft text-negative",
};

export function NewsTab({ bundle }: { bundle: StockBundle }) {
  const { stock, news, macro, brokers, asOf } = bundle;
  const calls = brokers.items.map((c) => viewBrokerCall(c, stock.price, asOf));

  return (
    <div className="space-y-10">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section>
          <SectionHeader title="Company news" description="Fictional headlines written for this demo." meta={news} />
          <ul className="space-y-3">
            {news.items.map((item) => (
              <li key={item.id} className="rounded-lg border bg-card p-4">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                  <h3 className="min-w-0 text-sm font-semibold leading-snug">{item.headline}</h3>
                  <SentimentPill sentiment={item.sentiment} />
                </div>
                <p className="mt-1.5 text-sm text-muted-foreground">{item.summary}</p>
                <p className="mt-2 text-xs text-muted-foreground">
                  {item.outlet} · {formatDate(item.date)}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <SectionHeader title="Sector, macro and policy" description={`Fictional backdrop for ${stock.sector}.`} meta={macro} />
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
                <h3 className="mt-2 text-sm font-semibold leading-snug">{item.headline}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{item.summary}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section>
        <SectionHeader
          title="Broker calls"
          description={`Fictional brokers. Upside is measured against the sample price of ${inr(stock.price)}; calls older than ${STALE_CALL_DAYS} days on ${formatDate(asOf)} are flagged.`}
          meta={brokers}
        />
        <div className="rounded-xl border bg-card">
          <Table data-testid="broker-table">
            <TableHeader>
              <TableRow>
                <TableHead>Broker</TableHead>
                <TableHead>Rating</TableHead>
                <TableHead className="text-right">Target</TableHead>
                <TableHead className="text-right">Upside</TableHead>
                <TableHead>Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {calls.map((call) => (
                <TableRow key={call.broker}>
                  <TableCell className="whitespace-nowrap font-medium">{call.broker}</TableCell>
                  <TableCell>
                    <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", RATING_CLASS[call.rating])}>
                      {call.rating}
                    </span>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-right font-mono">{inr(call.target, 0)}</TableCell>
                  <TableCell
                    className={cn(
                      "whitespace-nowrap text-right font-mono font-semibold",
                      call.upsidePct >= 0 ? "text-positive" : "text-negative",
                    )}
                  >
                    {call.upsidePct >= 0 ? "+" : "−"}
                    {Math.abs(call.upsidePct).toFixed(1)}%
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {formatDate(call.date)}
                    {call.stale ? (
                      <span
                        data-testid="stale-call"
                        className="ml-2 inline-flex items-center gap-1 rounded-full border border-warning-border bg-warning-soft px-2 py-0.5 text-xs font-semibold text-warning"
                      >
                        <AlertTriangle className="size-3" aria-hidden />
                        {call.ageDays} days old
                      </span>
                    ) : null}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </section>
    </div>
  );
}
