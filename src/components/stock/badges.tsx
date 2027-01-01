import { CalendarDays, CheckCircle2, Clock, Database } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/format";
import type { Sentiment, SourceMeta } from "@/lib/stock-data";

function formatCheckedAt(raw?: string): string | null {
  if (!raw) return null;
  if (/^\d{4}-\d{2}-\d{2}T/.test(raw)) {
    const dt = new Date(raw);
    if (!Number.isNaN(dt.getTime())) {
      return new Intl.DateTimeFormat("en-IN", {
        day: "numeric",
        month: "short",
        hour: "numeric",
        minute: "2-digit",
      }).format(dt);
    }
  }
  return raw;
}

export function SamplePill({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-lg border border-warning-border bg-warning-soft px-2.5 py-0.5 font-mono text-[11px] font-semibold tracking-wider text-warning",
        className,
      )}
    >
      SAMPLE DATA
    </span>
  );
}

export function LivePill({ exchange = "NSE/BSE" }: { exchange?: string }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-positive/30 bg-positive-soft px-2.5 py-0.5 font-mono text-[11px] font-semibold tracking-wider text-positive">
      <span className="size-1.5 rounded-full bg-positive" aria-hidden="true" />
      LIVE ({exchange})
    </span>
  );
}

/** Displays actual data date and concise last refresh check time. */
export function SourceBadge({ meta }: { meta: SourceMeta }) {
  const status = meta.syncStatus ?? "fallback";
  const checkedLabel = formatCheckedAt(meta.checkedAt);

  return (
    <div
      className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground tabular-nums"
      data-testid="source-badge"
    >
      <span
        title={`Source: ${meta.source}`}
        className="inline-flex max-w-[260px] items-center gap-1 truncate rounded-lg border border-border bg-panel/70 px-2 py-0.5"
      >
        <Database className="size-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        <span className="truncate">{meta.source}</span>
      </span>

      <span className="inline-flex items-center gap-1 rounded-lg border border-border bg-panel/70 px-2 py-0.5 font-medium text-foreground">
        <CalendarDays className="size-3.5 shrink-0 text-primary" strokeWidth={1.75} aria-hidden="true" />
        {formatDate(meta.asOf)}
      </span>

      {status === "updated" ? (
        <span className="inline-flex items-center gap-1 rounded-lg border border-positive/30 bg-positive-soft px-2 py-0.5 font-medium text-positive">
          <CheckCircle2 className="size-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          Updated{checkedLabel ? ` · ${checkedLabel}` : ""}
        </span>
      ) : null}

      {status === "no_new_data" ? (
        <span
          title="Refresh completed successfully, but no newer records were published after the Data as of date."
          className="inline-flex items-center gap-1 rounded-lg border border-warning-border bg-warning-soft px-2 py-0.5 font-medium text-warning"
        >
          <Clock className="size-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          Checked {checkedLabel ?? "today"} · No newer records
        </span>
      ) : null}
    </div>
  );
}

export function SectionHeader({
  title,
  description,
  meta,
  hideBadge = false,
}: {
  title: string;
  description?: string;
  meta?: SourceMeta;
  hideBadge?: boolean;
}) {
  return (
    <div className="mb-4 flex flex-col gap-2.5 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0 max-w-prose">
        <h2 className="font-display text-balance text-lg font-bold tracking-tight text-foreground">{title}</h2>
        {description ? <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">{description}</p> : null}
      </div>
      {!hideBadge && meta ? <SourceBadge meta={meta} /> : null}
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
        "inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-semibold",
        SENTIMENT_CLASS[sentiment],
      )}
    >
      {sentiment}
    </span>
  );
}
