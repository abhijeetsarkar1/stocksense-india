import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, Info, Minus, X } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import {
  PERSONAS,
  PLEDGE_RED_FLAG,
  assessMetric,
  holdingChange,
  type Comparison,
  type Grade,
  type InvestorPersona,
  type MetricDef,
  type Tone,
} from "@/lib/analysis";
import type { MetricPoint, Stock } from "@/lib/stock-data";

const TONE_TEXT: Record<Tone, string> = {
  good: "text-positive",
  bad: "text-negative",
  neutral: "text-muted-foreground",
};

const GRADE_DOT: Record<Grade, string> = {
  emerald: "bg-positive",
  amber: "bg-warning",
  orange: "bg-caution",
  red: "bg-negative",
};

const GRADE_BADGE: Record<Grade, { label: string; className: string }> = {
  emerald: { label: "Strong", className: "bg-positive-soft text-positive" },
  amber: { label: "Fair", className: "bg-warning-soft text-warning" },
  orange: { label: "Caution", className: "bg-caution-soft text-caution" },
  red: { label: "Red Flag", className: "bg-negative-soft text-negative" },
};

const TONE_WORD: Record<Tone, string> = { good: "Better", bad: "Worse", neutral: "In line" };

/** Compact 6px horizontal bullet track plotting Stock vs Sector Median vs 5Y Median. */
function BenchmarkBullet({
  value,
  sector,
  history,
  grade,
}: {
  value: number;
  sector: number;
  history: number;
  grade: Grade;
}) {
  const nums = [value, sector, history].filter((n) => Number.isFinite(n));
  if (nums.length < 2) return null;
  const rawMin = Math.min(...nums);
  const rawMax = Math.max(...nums);
  const span = rawMax - rawMin;
  const pad = span > 0 ? span * 0.22 : Math.max(Math.abs(rawMax) * 0.2, 1);
  const lo = rawMin - pad;
  const hi = rawMax + pad;
  const pos = (n: number) => Math.max(4, Math.min(96, ((n - lo) / (hi - lo)) * 100));

  const valPct = pos(value);
  const secPct = pos(sector);
  const histPct = pos(history);
  const rangeLeft = Math.min(secPct, histPct);
  const rangeWidth = Math.max(3, Math.abs(secPct - histPct));

  return (
    <div className="relative h-2.5 w-full" aria-hidden="true">
      {/* Base neutral track */}
      <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-panel" />
      {/* Benchmark range span (Sector <-> 5Y Median) */}
      <div
        className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-muted-foreground/30"
        style={{ left: `${rangeLeft}%`, width: `${rangeWidth}%` }}
      />
      {/* Sector tick */}
      <span
        className="absolute top-1/2 h-2 w-0.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-muted-foreground/65"
        style={{ left: `${secPct}%` }}
      />
      {/* 5Y median tick */}
      <span
        className="absolute top-1/2 h-2 w-0.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-muted-foreground/45"
        style={{ left: `${histPct}%` }}
      />
      {/* Stock marker dot */}
      <span
        className={cn(
          "absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-card",
          GRADE_DOT[grade],
        )}
        style={{ left: `${valPct}%` }}
      />
    </div>
  );
}

function ComparisonRow({ label, comparison, format }: { label: string; comparison: Comparison; format: (v: number) => string }) {
  const Icon = comparison.direction === "up" ? ArrowUp : comparison.direction === "down" ? ArrowDown : Minus;
  return (
    <span className="flex items-center justify-between gap-2 text-xs tabular-nums">
      <span className="min-w-0 truncate text-muted-foreground">
        {label} <span className="font-medium text-foreground/85">{format(comparison.benchmark)}</span>
      </span>
      <span className={cn("inline-flex shrink-0 items-center gap-0.5 font-medium", TONE_TEXT[comparison.tone])}>
        <Icon className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
        {TONE_WORD[comparison.tone]}
      </span>
    </span>
  );
}

function Change({ label, series }: { label: string; series: number[] }) {
  const change = holdingChange(series);
  const last = series[series.length - 1] ?? 0;
  const Icon = change > 0 ? ArrowUp : change < 0 ? ArrowDown : Minus;
  return (
    <span className="inline-flex items-center gap-0.5 tabular-nums">
      {label} <span className="font-medium text-foreground/85">{last.toFixed(1)}%</span>
      <Icon
        className={cn("size-3.5", change > 0 ? "text-positive" : change < 0 ? "text-negative" : "")}
        strokeWidth={1.75}
        aria-hidden="true"
      />
      <span className="font-medium">{Math.abs(change).toFixed(1)}</span>
    </span>
  );
}

export function MetricCard({
  def,
  point,
  stock,
  persona = "balanced",
}: {
  def: MetricDef;
  point: MetricPoint;
  stock: Stock;
  persona?: InvestorPersona;
}) {
  const assessment = assessMetric(def, point, persona);
  const [open, setOpen] = useState(false);
  const hovering = useRef(false);
  const badge = GRADE_BADGE[assessment.grade];

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          data-testid={`metric-${def.key}`}
          data-tone={assessment.overall}
          data-grade={assessment.grade}
          data-studio-bento-inner=""
          aria-label={`${def.label} (${def.fullName}): ${def.format(point.value)}. Show explanation`}
          onPointerEnter={(e) => {
            if (e.pointerType === "mouse") {
              hovering.current = true;
              setOpen(true);
            }
          }}
          onPointerLeave={(e) => {
            if (e.pointerType === "mouse") {
              hovering.current = false;
              setOpen(false);
            }
          }}
          onClick={(e) => {
            if (hovering.current) e.preventDefault();
          }}
          className="surface-elevated flex h-full w-full cursor-pointer flex-col gap-2.5 rounded-xl border border-border bg-card p-4 text-left transition-colors duration-150 hover:border-primary/40 hover:bg-accent/25 focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
        >
          <span className="flex items-center justify-between gap-2">
            <span className="min-w-0 truncate text-xs font-medium text-muted-foreground">{def.label}</span>
            <span className="inline-flex shrink-0 items-center gap-1.5">
              <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold", badge.className)}>
                <span className={cn("size-1.5 rounded-full", GRADE_DOT[assessment.grade])} aria-hidden="true" />
                {badge.label}
              </span>
              <Info className="size-3.5 text-muted-foreground/70" strokeWidth={1.75} aria-hidden="true" />
            </span>
          </span>

          <span className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <span className="font-display text-2xl font-bold tracking-[-0.02em] text-foreground tabular-nums">
              {def.format(point.value)}
            </span>
            {assessment.pledgeAlert ? (
              <span className="rounded-full bg-negative-soft px-2 py-0.5 text-[11px] font-semibold text-negative tabular-nums">
                Above {PLEDGE_RED_FLAG}%
              </span>
            ) : null}
          </span>

          <BenchmarkBullet
            value={point.value}
            sector={point.sectorMedian}
            history={point.fiveYearMedian}
            grade={assessment.grade}
          />

          {def.key === "instHolding" ? (
            <span className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground tabular-nums">
              <Change label="FII" series={stock.holding.fii} />
              <Change label="DII" series={stock.holding.dii} />
              <span>pts over 4 qtrs</span>
            </span>
          ) : null}

          <span className="mt-auto flex flex-col gap-1 border-t border-border/70 pt-2.5">
            <ComparisonRow label="Sector" comparison={assessment.vsSector} format={def.format} />
            <ComparisonRow label="5Y median" comparison={assessment.vsHistory} format={def.format} />
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent
        side="top"
        className="w-80 rounded-xl border-border bg-popover p-4 text-sm text-popover-foreground shadow-sm"
        onOpenAutoFocus={(e) => e.preventDefault()}
        data-testid={`tip-${def.key}`}
      >
        <div className="border-b border-border pb-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="font-display font-semibold text-foreground">{def.label}</p>
            <div className="flex items-center gap-1.5">
              <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", badge.className)}>
                {badge.label} ({PERSONAS[persona].shortLabel})
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={`Close ${def.label} explanation`}
                className="inline-flex size-6 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
              >
                <X className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
          </div>
          <p className="mt-0.5 text-xs font-medium text-primary">{def.fullName}</p>
          <p className="mt-1.5 rounded-lg bg-panel px-2.5 py-1.5 font-mono text-[11px] text-muted-foreground">
            Formula: {def.formula}
          </p>
        </div>

        <p className="mt-2.5 leading-relaxed text-foreground">{def.explain(point.value, stock)}</p>

        <div className="mt-2.5 rounded-lg bg-panel/80 p-2.5 text-xs leading-relaxed">
          <span className="font-semibold text-foreground">Why {badge.label}: </span>
          <span className="text-muted-foreground">{assessment.personaRationale}</span>
        </div>

        <p className="mt-2.5 border-t border-border pt-2 text-xs text-muted-foreground">
          <span className="font-semibold text-foreground">Rule of thumb:</span> {def.ruleOfThumb}
        </p>
      </PopoverContent>
    </Popover>
  );
}
