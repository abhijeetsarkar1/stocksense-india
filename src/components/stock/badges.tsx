import { CalendarDays, CheckCircle2, Clock, Database } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/format";
import type { Sentiment, SourceMeta } from "@/lib/stock-data";

export function SamplePill({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full border border-warning-border bg-warning-soft px-2.5 py-0.5 font-mono text-[11px] font-semibold tracking-wider text-warning",
        className,
      )}
    >
      SAMPLE DATA
    </span>
  );
}

export function LivePill({ exchange = "NSE/BSE" }: { exchange?: string }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-positive/30 bg-positive-soft px-2.5 py-0.5 font-mono text-[11px] font-semibold tracking-wider text-positive">
      <span className="size-1.5 rounded-full bg-positive" aria-hidden />
      LIVE ({exchange})
    </span>
  );
}

/** Shown on every section: separates actual data date from last refresh check time. */
export function SourceBadge({ meta }: { meta: SourceMeta }) {
  const status = meta.syncStatus ?? "fallback";
  return (
    <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground" data-testid="source-badge">
      <span className="inline-flex items-center gap-1 rounded-md border bg-muted px-2 py-0.5">
        <Database className="size-3" aria-hidden />
        Source: {meta.source}
      </span>

      <span className="inline-flex items-center gap-1 rounded-md border bg-muted px-2 py-0.5 font-medium text-foreground">
        <CalendarDays className="size-3 text-primary" aria-hidden />
        Data as of {formatDate(meta.asOf)}
      </span>

      {status === "updated" ? (
        <span className="inline-flex items-center gap-1 rounded-md border border-positive/30 bg-positive-soft px-2 py-0.5 font-medium text-positive">
          <CheckCircle2 className="size-3" aria-hidden />
          Updated{meta.checkedAt ? ` · Checked ${meta.checkedAt}` : ""}
        </span>
      ) : null}

      {status === "no_new_data" ? (
        <span
          title="Refresh completed successfully, but no newer records were published after the Data as of date."
          className="inline-flex items-center gap-1 rounded-md border border-warning-border bg-warning-soft px-2 py-0.5 font-medium text-warning"
        >
          <Clock className="size-3" aria-hidden />
          Checked {meta.checkedAt ?? "today"} · No newer records
        </span>
      ) : null}
    </div>
  );
}

export function SectionHeader({
  title,
  description,
  meta,
}: {
  title: string;
  description?: string;
  meta: SourceMeta;
}) {
  return (
    <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
        {description ? <p className="mt-0.5 text-sm text-muted-foreground">{description}</p> : null}
      </div>
      <SourceBadge meta={meta} />
    </div>
  );
}

const SENTIMENT_CLASS: Record<Sentiment, string> = {
  Bullish: "bg-positive-soft text-positive",
  Neutral: "bg-muted text-muted-foreground",
  Bearish: "bg-negative-soft text-negative",
};

export function SentimentPill({ sentiment }: { sentiment: Sentiment }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-xs font-semibold",
        SENTIMENT_CLASS[sentiment],
      )}
    >
      {sentiment}
    </span>
  );
}