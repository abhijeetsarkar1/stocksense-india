import { useState } from "react";
import { ArrowDown, ArrowUp, Check, Minus, ThumbsDown, ThumbsUp, X } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  MAX_POINTS,
  PERSONAS,
  VERDICT_RULES,
  buildProsCons,
  computeVerdict,
  metricsFor,
  type Check as RuleCheck,
  type InvestorPersona,
  type VerdictLabel,
} from "@/lib/analysis";
import type { MetricKey, StockBundle } from "@/lib/stock-data";
import { MetricCard } from "./metric-card";
import { SectionHeader } from "./badges";
import { FinancialStatementsSection } from "./financial-statements";
import { ValuationSummaryCard } from "./valuation-summary";

const VERDICT_STYLE: Record<VerdictLabel, string> = {
  "Quality at Fair Value": "bg-positive-soft text-positive",
  "Strong Business but Expensive": "bg-warning-soft text-warning",
  "Value Trap Warning": "bg-negative-soft text-negative",
  Mixed: "bg-muted text-foreground",
};

const CORE_METRIC_KEYS = new Set<MetricKey>([
  "pe",
  "peg",
  "roe",
  "roce",
  "roa",
  "opm",
  "nim",
  "revCagr3",
  "profitCagr5",
  "debtEquity",
  "gnpa",
  "pledge",
]);

const METRIC_PILLARS: { id: string; title: string; subtitle: string; keys: MetricKey[] }[] = [
  {
    id: "valuation",
    title: "Valuation",
    subtitle: "What you pay relative to earnings, book value, and dividends",
    keys: ["pe", "forwardPe", "peg", "evEbitda", "pb", "divYield"],
  },
  {
    id: "profitability",
    title: "Profitability & Efficiency",
    subtitle: "How effectively the business turns capital and sales into profit",
    keys: ["roe", "roce", "roa", "opm", "netMargin", "nim"],
  },
  {
    id: "growth",
    title: "Growth Momentum",
    subtitle: "Multi-year compounding speed across revenue and net profit",
    keys: ["revCagr3", "revCagr5", "profitCagr3", "profitCagr5"],
  },
  {
    id: "safety",
    title: "Balance Sheet Safety & Ownership",
    subtitle: "Leverage cushion, cash conversion, promoter alignment, and institutional flows",
    keys: [
      "debtEquity",
      "interestCoverage",
      "cfoEbitda",
      "gnpa",
      "nnpa",
      "car",
      "promoter",
      "pledge",
      "instHolding",
    ],
  },
];

function CheckList({ title, score, max, checks }: { title: string; score: number; max: number; checks: RuleCheck[] }) {
  return (
    <div data-studio-bento-inner="" className="rounded-xl border border-border bg-panel/50 p-4">
      <div className="flex items-baseline justify-between gap-2">
        <h4 className="font-display text-sm font-semibold text-foreground">{title}</h4>
        <span className="font-display text-sm font-bold text-foreground tabular-nums">
          {score}/{max}
        </span>
      </div>
      <ul className="mt-3 space-y-2.5">
        {checks.map((c) => (
          <li key={c.label} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-2.5 text-sm">
            {c.passed ? (
              <Check className="mt-0.5 size-4 text-positive" strokeWidth={2} aria-label="Passed" />
            ) : (
              <X className="mt-0.5 size-4 text-negative" strokeWidth={2} aria-label="Not passed" />
            )}
            <span className="min-w-0 text-foreground">{c.label}</span>
            <span className="text-xs font-medium text-muted-foreground tabular-nums">{c.detail}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function PointList({ title, items, tone, empty }: { title: string; items: string[]; tone: "good" | "bad"; empty: string }) {
  const Icon = tone === "good" ? ThumbsUp : ThumbsDown;
  return (
    <div
      data-studio-bento=""
      className="surface-elevated rounded-xl border border-border bg-card p-5"
      data-testid={tone === "good" ? "pros" : "cons"}
    >
      <h3 className={cn("flex items-center gap-2 font-display text-sm font-semibold", tone === "good" ? "text-positive" : "text-negative")}>
        <Icon className="size-4" strokeWidth={1.75} aria-hidden="true" />
        {title}
      </h3>
      {items.length === 0 ? (
        <p className="mt-3 max-w-prose text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="mt-3 max-w-prose space-y-2.5 text-sm leading-relaxed text-foreground">
          {items.map((text) => (
            <li key={text} className="flex gap-2.5">
              <span className={cn("mt-2 size-1.5 shrink-0 rounded-full", tone === "good" ? "bg-positive" : "bg-negative")} aria-hidden="true" />
              <span className="tabular-nums">{text}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function HealthTab({ bundle, persona = "balanced" }: { bundle: StockBundle; persona?: InvestorPersona }) {
  const { stock, fundamentals, statements } = bundle;
  const [compactMetrics, setCompactMetrics] = useState(false);
  const entries = metricsFor(stock);
  const { pros, cons } = buildProsCons(stock, persona, statements?.items);
  const verdict = computeVerdict(stock, persona);
  const cfg = PERSONAS[persona];

  const filteredEntries = compactMetrics
    ? entries.filter((e) => CORE_METRIC_KEYS.has(e.def.key)).slice(0, 8)
    : entries;

  const entryMap = new Map(filteredEntries.map((e) => [e.def.key, e]));
  const assignedKeys = new Set<MetricKey>();
  const groupedPillars = METRIC_PILLARS.map((pillar) => {
    const items = pillar.keys
      .map((k) => {
        const found = entryMap.get(k);
        if (found) assignedKeys.add(k);
        return found;
      })
      .filter((x): x is (typeof entries)[number] => Boolean(x));
    return { ...pillar, items };
  }).filter((p) => p.items.length > 0);

  const extraEntries = filteredEntries.filter((e) => !assignedKeys.has(e.def.key));
  if (extraEntries.length > 0) {
    groupedPillars.push({
      id: "other",
      title: "Additional Indicators",
      subtitle: "Supplementary metrics reported for this sector",
      keys: extraEntries.map((e) => e.def.key),
      items: extraEntries,
    });
  }

  return (
    <div data-studio-sections="" className="flex flex-col gap-10">
      <section data-studio-reveal="">
        <SectionHeader
          title="Key metrics"
          description={`Graded for a ${cfg.label} outlook. Hover or tap any card for its full name, formula, and plain-English guide.`}
          meta={fundamentals}
        />

        <div className="mb-5 flex flex-col gap-2.5 rounded-xl border border-border bg-panel/55 px-4 py-3 text-xs text-muted-foreground">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="max-w-prose leading-relaxed">
              <span className="font-semibold text-foreground">{cfg.label}: </span>
              {cfg.summary}
            </p>
            {entries.length > 8 ? (
              <div
                role="group"
                aria-label="Metric view density"
                className="inline-flex shrink-0 rounded-lg border border-border bg-card p-0.5 text-[11px]"
              >
                <button
                  type="button"
                  aria-pressed={!compactMetrics}
                  onClick={() => setCompactMetrics(false)}
                  className={cn(
                    "min-h-8 cursor-pointer rounded-md px-2.5 py-1 font-semibold transition-colors duration-150 focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring sm:min-h-6",
                    !compactMetrics ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  All ({entries.length})
                </button>
                <button
                  type="button"
                  aria-pressed={compactMetrics}
                  onClick={() => setCompactMetrics(true)}
                  className={cn(
                    "min-h-8 cursor-pointer rounded-md px-2.5 py-1 font-semibold transition-colors duration-150 focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring sm:min-h-6",
                    compactMetrics ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  Key 8
                </button>
              </div>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border/60 pt-2">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-positive" aria-hidden="true" />
              Strong
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-warning" aria-hidden="true" />
              Fair / in line
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-caution" aria-hidden="true" />
              Caution
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-negative" aria-hidden="true" />
              Red flag
            </span>
            <span className="inline-flex items-center gap-1">
              <ArrowUp className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
              <ArrowDown className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
              <Minus className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
              vs benchmark
            </span>
          </div>
        </div>

        <div className="space-y-6">
          {groupedPillars.map((pillar) => (
            <div key={pillar.id} className="space-y-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2 px-0.5">
                <h3 className="font-display text-sm font-bold tracking-tight text-foreground">{pillar.title}</h3>
                <p className="text-xs text-muted-foreground">{pillar.subtitle}</p>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {pillar.items.map(({ def, point }) => (
                  <MetricCard key={def.key} def={def} point={point} stock={stock} persona={persona} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {statements ? (
        <FinancialStatementsSection
          statements={statements.items}
          meta={statements}
          stock={stock}
          persona={persona}
          peers={bundle.peers.items}
        />
      ) : null}

      <ValuationSummaryCard bundle={bundle} persona={persona} />

      <section data-studio-reveal="">
        <SectionHeader
          title="Pros and cons"
          description={`Built from the ratio cards and financial statements above under ${cfg.shortLabel} rules: up to ${MAX_POINTS} signals per side.`}
          meta={fundamentals}
          hideBadge
        />
        <div className="grid gap-4 md:grid-cols-2">
          <PointList title="Pros" items={pros} tone="good" empty="No metric clears both benchmarks under this outlook." />
          <PointList title="Cons" items={cons} tone="bad" empty="No metric breaches benchmarks under this outlook." />
        </div>
      </section>

      <section data-studio-reveal="">
        <SectionHeader
          title="Verdict"
          description="Calculated deterministically from the scoring rules shown below."
          meta={fundamentals}
          hideBadge
        />
        <div data-studio-bento="" className="surface-elevated rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span
              data-testid="verdict"
              className={cn("inline-flex w-fit items-center rounded-full px-4 py-1.5 text-sm font-semibold", VERDICT_STYLE[verdict.label])}
            >
              {verdict.label}
            </span>
            <p data-studio-prose="" className="max-w-prose text-sm text-muted-foreground">
              {verdict.reason}
            </p>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <CheckList title="Quality score" score={verdict.qualityScore} max={verdict.qualityMax} checks={verdict.quality} />
            <CheckList title="Valuation score" score={verdict.valuationScore} max={verdict.valuationMax} checks={verdict.valuation} />
          </div>

          <div className="mt-6">
            <h4 className="font-display text-sm font-semibold text-foreground">Scoring rules</h4>
            <p className="mt-1 max-w-prose text-sm text-muted-foreground">
              One point for each check passed. The first rule that matches, top to bottom, gives the verdict.
            </p>
            <ul className="mt-3 divide-y divide-border rounded-xl border border-border">
              {VERDICT_RULES.map((r) => {
                const active = r.label === verdict.label;
                return (
                  <li
                    key={r.label}
                    className={cn("grid gap-1 px-3.5 py-2.5 text-sm sm:grid-cols-[14rem_minmax(0,1fr)]", active && "bg-accent/70")}
                  >
                    <span className="font-medium text-foreground">
                      {r.label}
                      {active ? <span className="ml-2 text-xs font-semibold text-primary">This stock</span> : null}
                    </span>
                    <span className="text-muted-foreground">{r.rule}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
