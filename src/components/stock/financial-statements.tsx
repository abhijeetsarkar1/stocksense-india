import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  Building2,
  CalendarClock,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileText,
  HelpCircle,
  Layers,
  LineChart,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import {
  FORECAST_SCENARIO_SPREADS,
  forecastProfitAndLoss,
  type ForecastAssumptions,
  type ForecastHorizon,
  type InvestorPersona,
} from "@/lib/analysis";
import type {
  FinancialStatements,
  PeerRow,
  SourceMeta,
  StatementRow,
  StatementTable,
  Stock,
  UpcomingQuarterExpectation,
} from "@/lib/stock-data";
import { cn } from "@/lib/utils";
import { SectionHeader } from "./badges";

type StatementKey = "quarterly" | "profitLoss" | "balanceSheet" | "cashFlow";

const STATEMENT_META: {
  key: StatementKey;
  label: string;
  subtitle: string;
  beginnerTip: string;
}[] = [
  {
    key: "quarterly",
    label: "Quarterly Results",
    subtitle: "Consolidated figures in ₹ Crores · Quarter-by-quarter performance driving near-term sentiment.",
    beginnerTip:
      "Shaded columns highlight the same quarter each year so you can compare year-on-year growth at a glance.",
  },
  {
    key: "profitLoss",
    label: "Profit & Loss",
    subtitle: "Consolidated figures in ₹ Crores · Multi-year Sales, YoY Growth, OPM %, Net Profit, and TTM.",
    beginnerTip:
      "Look for steadily rising Sales and Net Profit with stable or expanding OPM % over 5–10 years.",
  },
  {
    key: "balanceSheet",
    label: "Balance Sheet",
    subtitle: "Consolidated figures in ₹ Crores · Equity, Reserves, Borrowings, Liabilities, and Total Assets.",
    beginnerTip:
      "Strong companies grow Reserves faster than Borrowings, keeping debt manageable through downturns.",
  },
  {
    key: "cashFlow",
    label: "Cash Flows",
    subtitle: "Consolidated figures in ₹ Crores · Operating, Investing, Financing, Free Cash Flow, and CFO/EBITDA.",
    beginnerTip:
      "Cash from Operating Activity should stay positive and closely track EBITDA/Net Profit—proving earnings are real cash.",
  },
];

function isGrowthRow(row: StatementRow): boolean {
  return /yoy|growth/i.test(row.label);
}

function formatCell(row: StatementRow, val: number | null): string {
  if (val === null || !Number.isFinite(val)) return "—";
  if (row.isPercent) {
    if (isGrowthRow(row)) {
      return `${val > 0 ? "+" : ""}${val.toFixed(2)}%`;
    }
    return `${val.toFixed(2)}%`;
  }
  if (row.isPerShare) return val.toFixed(2);
  if (Math.abs(val) > 0 && Math.abs(val) < 10) {
    return val.toFixed(2);
  }
  return Math.round(val).toLocaleString("en-IN");
}

function splitPeriodHeader(period: string): { top: string; bottom?: string } {
  const cleaned = period.trim();
  const match = cleaned.match(/^([A-Za-z]+)\s+(\d{4}E?(?:\s*\(S\))?)$/);
  if (match) {
    return { top: match[1]!, bottom: match[2]! };
  }
  return { top: cleaned };
}

function isEstimatePeriod(period: string): boolean {
  return /\d{4}E$/i.test(period.trim());
}

/** Inline 48x16 trend mini-sparkbar for highlighted statement rows (Sales, Operating Profit, Net Profit). */
function MiniSparkbar({ values }: { values: (number | null)[] }) {
  const nums = values.filter((v): v is number => typeof v === "number" && Number.isFinite(v)).slice(-8);
  if (nums.length < 3) return null;
  const maxAbs = Math.max(...nums.map((n) => Math.abs(n)), 1);
  const w = 44;
  const h = 14;
  const gap = 1.5;
  const barW = Math.max(2, (w - gap * (nums.length - 1)) / nums.length);

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      width={w}
      height={h}
      className="ml-2 inline-block shrink-0 align-middle opacity-85"
      aria-hidden="true"
    >
      {nums.map((v, idx) => {
        const ratio = Math.max(0.15, Math.abs(v) / maxAbs);
        const barH = Math.max(2, ratio * (h - 2));
        const x = idx * (barW + gap);
        const y = h - barH;
        const fill = v < 0 ? "var(--metric-negative)" : idx === nums.length - 1 ? "var(--accent-primary)" : "var(--text-secondary)";
        return (
          <rect
            key={idx}
            x={x}
            y={y}
            width={barW}
            height={barH}
            rx={1}
            fill={fill}
            fillOpacity={idx === nums.length - 1 ? 0.95 : 0.45}
          />
        );
      })}
    </svg>
  );
}

const SCENARIO_OPTIONS: {
  id: InvestorPersona;
  label: string;
  activeClass: string;
}[] = [
  {
    id: "prudent",
    label: "Pessimistic",
    activeClass: "border-negative/40 bg-negative-soft text-negative",
  },
  {
    id: "balanced",
    label: "Balanced",
    activeClass: "border-warning-border bg-warning-soft text-warning",
  },
  {
    id: "aggressive",
    label: "Optimistic",
    activeClass: "border-positive/40 bg-positive-soft text-positive",
  },
];

function fmtBps(bps: number): string {
  if (bps === 0) return "0 bps (base)";
  return `${bps > 0 ? "+" : ""}${bps} bps`;
}

function ForecastAssumptionsBanner({
  assumptions,
  scenario,
  onScenarioChange,
  horizon,
  onHorizonChange,
}: {
  assumptions: ForecastAssumptions;
  scenario: InvestorPersona;
  onScenarioChange: (next: InvestorPersona) => void;
  horizon: ForecastHorizon;
  onHorizonChange: (next: ForecastHorizon) => void;
}) {
  return (
    <div
      data-testid="pl-forecast-banner"
      className="mb-4 rounded-xl border border-primary/25 bg-panel/65 p-4 text-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-primary/12 px-2.5 py-0.5 font-semibold text-primary">
            <LineChart className="size-3" aria-hidden="true" />
            {horizon}-Year P&amp;L Forecast ({assumptions.scenarioLabel})
          </span>
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
              >
                <HelpCircle className="size-3" aria-hidden="true" />
                Model logic
              </button>
            </TooltipTrigger>
            <TooltipContent
              side="top"
              className="w-80 rounded-xl border border-border bg-popover p-3 text-left text-xs leading-relaxed text-popover-foreground shadow-sm"
            >
              <p className="font-semibold text-foreground">Percent-of-Sales &amp; Competitive Mean Reversion</p>
              <p className="mt-1 text-muted-foreground">{assumptions.methodologyNote}</p>
            </TooltipContent>
          </Tooltip>
        </div>

        {/* Inline Scenario Switcher + Live Assumed Revenue CAGR & Target OPM + 3Y/5Y Horizon */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            className="inline-flex rounded-lg border border-border bg-card p-0.5"
            role="group"
            aria-label="Forecast scenario"
          >
            {SCENARIO_OPTIONS.map((opt) => {
              const active = scenario === opt.id;
              const spreadInfo = FORECAST_SCENARIO_SPREADS[opt.id];
              return (
                <Tooltip key={opt.id}>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      onClick={() => onScenarioChange(opt.id)}
                      aria-pressed={active}
                      className={cn(
                        "rounded-md border border-transparent px-2.5 py-1 text-[11px] font-semibold transition-colors focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring",
                        active ? opt.activeClass : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {opt.label}
                    </button>
                  </TooltipTrigger>
                  <TooltipContent
                    side="top"
                    className="w-64 rounded-lg border border-border bg-popover p-2.5 text-left text-[11px] leading-relaxed text-popover-foreground shadow-sm"
                  >
                    <p className="font-semibold text-foreground">{spreadInfo.label}</p>
                    <p className="mt-0.5 text-muted-foreground">{spreadInfo.rationale}</p>
                  </TooltipContent>
                </Tooltip>
              );
            })}
          </div>

          {/* Active Scenario's Assumed Revenue CAGR % and Target Operating Margin % right next to toggle */}
          <div
            data-testid="scenario-active-drivers"
            className="inline-flex flex-wrap items-center gap-2 rounded-lg border border-border bg-card px-2.5 py-1 font-mono text-[11px] tabular-nums"
          >
            <span className="text-muted-foreground">
              Rev CAGR:{" "}
              <strong className="text-foreground">
                {assumptions.projectedSalesCagrPct >= 0 ? "+" : ""}
                {assumptions.projectedSalesCagrPct.toFixed(2)}%
              </strong>
            </span>
            <span className="text-border" aria-hidden="true">
              |
            </span>
            <span className="text-muted-foreground">
              Target {assumptions.isBankModel ? "Margin" : "OPM"}:{" "}
              <strong className="text-foreground">{assumptions.targetOpmPct.toFixed(2)}%</strong>
            </span>
          </div>

          <div
            className="inline-flex rounded-lg border border-border bg-card p-0.5"
            role="group"
            aria-label="Forecast horizon"
          >
            {([3, 5] as ForecastHorizon[]).map((yrs) => (
              <button
                key={yrs}
                type="button"
                onClick={() => onHorizonChange(yrs)}
                aria-pressed={horizon === yrs}
                className={cn(
                  "rounded-md px-2 py-1 font-mono text-[11px] font-semibold tabular-nums transition-colors focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring",
                  horizon === yrs
                    ? "bg-primary/15 text-primary"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {yrs}Y
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Key Driver Metrics Strip */}
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div className="rounded-lg border border-border bg-card px-2.5 py-2 tabular-nums">
          <span className="block text-[10px] uppercase tracking-wider text-muted-foreground">
            Sales Growth Fade
          </span>
          <span className="font-mono text-xs font-semibold text-foreground">
            {assumptions.year1GrowthPct.toFixed(2)}% → {assumptions.terminalGrowthPct.toFixed(2)}%
          </span>
          <span className="block text-[10px] text-muted-foreground">
            Spread: {fmtBps(assumptions.revGrowthSpreadBps)} · Sector: {assumptions.industryGrowthPct.toFixed(2)}%
          </span>
        </div>

        <div className="rounded-lg border border-border bg-card px-2.5 py-2 tabular-nums">
          <span className="block text-[10px] uppercase tracking-wider text-muted-foreground">
            {assumptions.isBankModel ? "Financing Margin %" : "OPM % Trajectory"}
          </span>
          <span className="font-mono text-xs font-semibold text-foreground">
            {assumptions.baseOpmPct.toFixed(2)}% → {assumptions.targetOpmPct.toFixed(2)}%
          </span>
          <span className="block text-[10px] text-muted-foreground">
            Spread: {fmtBps(assumptions.opmSpreadBps)} · Sector: {assumptions.industryOpmPct.toFixed(2)}%
          </span>
        </div>

        <div className="rounded-lg border border-border bg-card px-2.5 py-2 tabular-nums">
          <span className="block text-[10px] uppercase tracking-wider text-muted-foreground">
            Projected {horizon}Y Sales CAGR
          </span>
          <span className="font-mono text-xs font-semibold text-primary">
            {assumptions.projectedSalesCagrPct >= 0 ? "+" : ""}
            {assumptions.projectedSalesCagrPct.toFixed(2)}%
          </span>
          <span className="block text-[10px] text-muted-foreground">
            Target Net Margin: {assumptions.targetNetMarginPct.toFixed(2)}%
          </span>
        </div>

        <div className="rounded-lg border border-border bg-card px-2.5 py-2 tabular-nums">
          <span className="block text-[10px] uppercase tracking-wider text-muted-foreground">
            Effective Tax Rate
          </span>
          <span className="font-mono text-xs font-semibold text-foreground">
            {assumptions.effectiveTaxRatePct.toFixed(2)}%
          </span>
          <span className="block text-[10px] text-muted-foreground">
            {assumptions.projectedProfitCagrPct !== null
              ? `Est. PAT CAGR: ${assumptions.projectedProfitCagrPct >= 0 ? "+" : ""}${assumptions.projectedProfitCagrPct.toFixed(2)}%`
              : "India Sec. 115BAA (~25.17%)"}
          </span>
        </div>
      </div>
    </div>
  );
}

function ForecastAssumptionsCard({ assumptions }: { assumptions: ForecastAssumptions }) {
  const [expanded, setExpanded] = useState(true);

  return (
    <div
      data-testid="pl-forecast-assumptions-card"
      className="mt-4 rounded-xl border border-border/80 bg-muted/20 text-xs"
    >
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left transition-colors hover:bg-muted/35 focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
      >
        <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
          <BookOpen className="size-3.5 text-primary" aria-hidden />
          Forecast Assumptions &amp; Methodology
          <span className="rounded-md bg-primary/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary">
            {assumptions.scenarioLabel}
          </span>
        </span>
        {expanded ? (
          <ChevronUp className="size-4 text-muted-foreground" aria-hidden />
        ) : (
          <ChevronDown className="size-4 text-muted-foreground" aria-hidden />
        )}
      </button>

      {expanded ? (
        <div className="space-y-3 border-t border-border/60 px-3.5 py-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Valuation &amp; Projection Method
            </p>
            <p className="mt-1 leading-relaxed text-foreground/90">{assumptions.methodologyNote}</p>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Live Driver Inputs Used ({assumptions.basePeriod} Base → {assumptions.horizonYears}Y Horizon)
            </p>
            <dl className="mt-1.5 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              <div className="rounded-lg border border-border/60 bg-card px-2.5 py-2">
                <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">
                  Year-1 &amp; Terminal Revenue Growth
                </dt>
                <dd className="mt-0.5 font-mono font-semibold text-foreground">
                  {assumptions.year1GrowthPct.toFixed(2)}% → {assumptions.terminalGrowthPct.toFixed(2)}%
                </dd>
                <dd className="text-[10px] text-muted-foreground">
                  Company 3Y: {assumptions.companyHistGrowthPct.toFixed(2)}% · Sector: {assumptions.industryGrowthPct.toFixed(2)}% ({fmtBps(assumptions.revGrowthSpreadBps)})
                </dd>
              </div>

              <div className="rounded-lg border border-border/60 bg-card px-2.5 py-2">
                <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">
                  Target {assumptions.isBankModel ? "Financing Margin" : "Operating Margin (OPM)"}
                </dt>
                <dd className="mt-0.5 font-mono font-semibold text-foreground">
                  {assumptions.targetOpmPct.toFixed(2)}% (from {assumptions.baseOpmPct.toFixed(2)}%)
                </dd>
                <dd className="text-[10px] text-muted-foreground">
                  Sector median: {assumptions.industryOpmPct.toFixed(2)}% ({fmtBps(assumptions.opmSpreadBps)})
                </dd>
              </div>

              <div className="rounded-lg border border-border/60 bg-card px-2.5 py-2">
                <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">
                  D&amp;A % of Sales
                </dt>
                <dd className="mt-0.5 font-mono font-semibold text-foreground">
                  {assumptions.daToSalesPct.toFixed(2)}%
                </dd>
                <dd className="text-[10px] text-muted-foreground">{assumptions.daSourceNote}</dd>
              </div>

              <div className="rounded-lg border border-border/60 bg-card px-2.5 py-2">
                <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">
                  Interest Expense Assumption
                </dt>
                <dd className="mt-0.5 text-[11px] font-medium text-foreground">
                  {assumptions.interestAssumptionNote}
                </dd>
              </div>

              <div className="rounded-lg border border-border/60 bg-card px-2.5 py-2">
                <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">
                  Corporate Tax Rate
                </dt>
                <dd className="mt-0.5 font-mono font-semibold text-foreground">
                  {assumptions.effectiveTaxRatePct.toFixed(2)}%
                </dd>
                <dd className="text-[10px] text-muted-foreground">
                  India Sec. 115BAA (~25.17% benchmark, bounded 20%–30%; 0% if EBT ≤ 0)
                </dd>
              </div>

              <div className="rounded-lg border border-border/60 bg-card px-2.5 py-2">
                <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">
                  Implied Year-{assumptions.horizonYears} Net Profit Margin
                </dt>
                <dd className="mt-0.5 font-mono font-semibold text-foreground">
                  {assumptions.targetNetMarginPct.toFixed(2)}%
                </dd>
                <dd className="text-[10px] text-muted-foreground">
                  PAT ÷ Revenue (constant diluted share count)
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-lg border border-border/60 bg-card/70 px-2.5 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Key Modeling Limitations
            </p>
            <p className="mt-0.5 leading-relaxed text-muted-foreground">{assumptions.limitationsNote}</p>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function getLinkHostLabel(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./i, "");
  } catch {
    return "official source";
  }
}

function ExpectationBanner({ exp }: { exp: UpcomingQuarterExpectation }) {
  const isPositive = (exp.expectedYoYGrowthPct ?? 0) >= 0;
  return (
    <div
      data-testid="upcoming-quarter-expectation"
      className="mb-4 rounded-xl border border-primary/25 bg-panel/65 p-3.5 text-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2.5 py-0.5 font-semibold text-primary">
            <Sparkles className="size-3" aria-hidden />
            Market Expectation · {exp.nextQuarterLabel}
          </span>
          <span className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
            {exp.sourceLabel}
          </span>
          {exp.earningsDate ? (
            <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
              <CalendarClock className="size-3" aria-hidden />
              Est. Results: {exp.earningsDate}
            </span>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums">
          {exp.expectedNetProfitCr !== null ? (
            <span className="text-foreground">
              Exp. Net Profit:{" "}
              <strong className="text-sm font-bold">
                ₹{exp.expectedNetProfitCr.toLocaleString("en-IN")} Cr
              </strong>
            </span>
          ) : null}
          {exp.expectedEps !== null ? (
            <span className="text-muted-foreground">
              Exp. EPS: <strong className="text-foreground">₹{exp.expectedEps.toFixed(2)}</strong>
            </span>
          ) : null}
          {exp.expectedYoYGrowthPct !== null ? (
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold",
                isPositive ? "bg-positive-soft text-positive" : "bg-negative-soft text-negative",
              )}
            >
              {isPositive ? (
                <TrendingUp className="size-3" aria-hidden />
              ) : (
                <TrendingDown className="size-3" aria-hidden />
              )}
              {isPositive ? "+" : ""}
              {exp.expectedYoYGrowthPct.toFixed(2)}% YoY
            </span>
          ) : null}
        </div>
      </div>

      <p className="mt-2 leading-relaxed text-muted-foreground">{exp.marketNote}</p>
    </div>
  );
}

function StatementCard({
  statementKey,
  title,
  subtitle,
  table,
  expectation,
  investorRelationsUrl,
  bseFilingsUrl,
  forecastControls,
}: {
  statementKey: StatementKey;
  title: string;
  subtitle: string;
  table: StatementTable;
  expectation?: UpcomingQuarterExpectation | undefined;
  investorRelationsUrl?: string | undefined;
  bseFilingsUrl?: string | undefined;
  forecastControls?:
    | {
        enabled: boolean;
        onToggle: () => void;
        canForecast: boolean;
        forecastStartIndex?: number | undefined;
        assumptions?: ForecastAssumptions | undefined;
        scenario: InvestorPersona;
        onScenarioChange: (next: InvestorPersona) => void;
        horizon: ForecastHorizon;
        onHorizonChange: (next: ForecastHorizon) => void;
      }
    | undefined;
}) {
  if (!table.periods.length || !table.rows.length) {
    return (
      <div className="rounded-xl border bg-card p-5 text-sm text-muted-foreground">
        {title} data is not available for this stock yet.
      </div>
    );
  }

  // On Quarterly Results, highlight every column sharing the latest quarter's month (YoY alignment, just like Screener!)
  const latestMonth =
    statementKey === "quarterly"
      ? (table.periods.at(-1)?.match(/^([A-Za-z]+)/)?.[1]?.toLowerCase() ?? null)
      : null;

  const isYoYColumn = (period: string) =>
    Boolean(latestMonth && period.toLowerCase().startsWith(latestMonth));

  const hasStandalone = table.periods.some((p) => /\(S\)/i.test(p));
  const hasPdfLinks = Boolean(table.pdfLinks?.some((l) => l !== null));
  const isForecastActive = Boolean(forecastControls?.enabled && forecastControls.assumptions);
  const forecastStartIdx = isForecastActive ? (forecastControls?.forecastStartIndex ?? -1) : -1;

  return (
    <div data-studio-bento="" className="surface-elevated rounded-2xl border border-border bg-card p-4 sm:p-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold tracking-tight text-foreground">{title}</h3>
          <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {forecastControls?.canForecast ? (
            <button
              type="button"
              data-testid="toggle-pl-forecast"
              onClick={forecastControls.onToggle}
              aria-pressed={forecastControls.enabled}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring",
                forecastControls.enabled
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-primary/40 bg-primary/8 text-primary hover:bg-primary/15",
              )}
            >
              <LineChart className="size-3.5" aria-hidden="true" />
              {forecastControls.enabled ? "Forecast: ON" : "Forecast P&L"}
            </button>
          ) : null}
          {investorRelationsUrl ? (
            <a
              href={investorRelationsUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="company-financials-link"
              title={`Open official financial statements page on ${getLinkHostLabel(investorRelationsUrl)}`}
              className="inline-flex items-center gap-1 rounded-md border border-primary/30 bg-primary/8 px-2.5 py-1 text-[11px] font-semibold text-primary transition-colors hover:bg-primary/15 focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
            >
              <Building2 className="size-3" aria-hidden="true" />
              Company Financials
              <ExternalLink className="size-3" aria-hidden="true" />
            </a>
          ) : null}
          {bseFilingsUrl ? (
            <a
              href={bseFilingsUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Open official corporate filings on bseindia.com"
              className="inline-flex items-center gap-1 rounded-md border border-border bg-panel/70 px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
            >
              BSE Filings
              <ExternalLink className="size-3" aria-hidden="true" />
            </a>
          ) : null}
          <span className="text-[11px] font-medium text-muted-foreground">
            {isForecastActive && forecastStartIdx > 0
              ? `${forecastStartIdx}Y actual + ${table.periods.length - forecastStartIdx}Y est.`
              : `${table.periods.length} periods`}
          </span>
        </div>
      </div>

      {expectation ? <ExpectationBanner exp={expectation} /> : null}

      {isForecastActive && forecastControls?.assumptions ? (
        <ForecastAssumptionsBanner
          assumptions={forecastControls.assumptions}
          scenario={forecastControls.scenario}
          onScenarioChange={forecastControls.onScenarioChange}
          horizon={forecastControls.horizon}
          onHorizonChange={forecastControls.onHorizonChange}
        />
      ) : null}

      <div className="overflow-x-auto rounded-xl border border-border/70">
        <Table>
          <TableHeader className="bg-primary text-primary-foreground">
            <TableRow className="border-b border-primary-foreground/15 bg-primary hover:bg-primary">
              <TableHead className="sticky left-0 z-10 min-w-[185px] border-r border-primary-foreground/15 bg-primary px-3.5 py-3 text-sm font-semibold text-primary-foreground">
                Particulars
              </TableHead>
              {table.periods.map((period, idx) => {
                const { top, bottom } = splitPeriodHeader(period);
                const shaded = isYoYColumn(period);
                const isEst = isEstimatePeriod(period);
                const isFirstEst = isForecastActive && idx === forecastStartIdx;
                return (
                  <TableHead
                    key={period}
                    className={cn(
                      "whitespace-nowrap px-3.5 py-3 text-right text-sm font-semibold text-primary-foreground tabular-nums",
                      shaded && "bg-primary-foreground/15 text-primary-foreground",
                      isEst && "bg-primary-foreground/20 text-primary-foreground",
                      isFirstEst && "border-l-2 border-dashed border-primary-foreground/60",
                    )}
                  >
                    <span className="block leading-tight">{top}</span>
                    {bottom ? <span className="block leading-tight">{bottom}</span> : null}
                  </TableHead>
                );
              })}
            </TableRow>
          </TableHeader>

          <TableBody>
            {table.rows.map((row, rowIdx) => {
              const growth = isGrowthRow(row);
              const striped = rowIdx % 2 === 1;
              return (
                <TableRow
                  key={row.label}
                  className={cn(
                    "border-b border-border/40 transition-colors hover:bg-accent/35",
                    striped && !row.isHighlight && "bg-muted/15",
                    row.isHighlight && "border-border/70 bg-muted/25",
                    row.isDerived && "bg-muted/10",
                  )}
                >
                  <TableCell
                    className={cn(
                      "sticky left-0 z-10 whitespace-nowrap border-r border-border/50 bg-card py-2.5 text-xs sm:text-[13px]",
                      striped && !row.isHighlight && "bg-card",
                      row.isHighlight
                        ? "font-semibold text-foreground"
                        : row.isDerived
                          ? "italic text-muted-foreground"
                          : "font-medium text-foreground/85",
                    )}
                  >
                    <span className="inline-flex items-center">
                      <span>{row.label}</span>
                      {row.isHighlight && !row.isPercent && !row.isPerShare ? (
                        <MiniSparkbar values={row.values} />
                      ) : null}
                    </span>
                  </TableCell>

                  {table.periods.map((period, idx) => {
                    const val = row.values[idx] ?? null;
                    const isNeg = typeof val === "number" && val < 0;
                    const isPos = typeof val === "number" && val > 0;
                    const shaded = isYoYColumn(period);
                    const isEst = isEstimatePeriod(period);
                    const isFirstEst = isForecastActive && idx === forecastStartIdx;
                    return (
                      <TableCell
                        key={idx}
                        className={cn(
                          "whitespace-nowrap px-3 py-2.5 text-right font-sans text-xs tabular-nums sm:text-[13px]",
                          shaded && "bg-panel/60",
                          isEst && "bg-primary/[0.05]",
                          isFirstEst && "border-l-2 border-dashed border-primary/55",
                          row.isHighlight && "font-semibold text-foreground",
                          row.isDerived && !growth && "text-muted-foreground",
                          growth && isPos && "font-medium text-positive",
                          growth && isNeg && "font-medium text-negative",
                          !growth && isNeg && "text-negative",
                        )}
                      >
                        {formatCell(row, val)}
                      </TableCell>
                    );
                  })}
                </TableRow>
              );
            })}

            {/* Clickable Direct Official Filing PDF Row (Company Website / BSE Official Filings — never Screener) */}
            {hasPdfLinks ? (
              <TableRow
                data-testid="raw-pdf-row"
                className="border-t border-border/70 bg-muted/10 hover:bg-muted/20"
              >
                <TableCell className="sticky left-0 z-10 whitespace-nowrap border-r border-border/50 bg-card py-2.5 text-xs font-medium text-muted-foreground">
                  {table.pdfRowLabel ?? "Filing PDF"}
                </TableCell>
                {table.periods.map((period, idx) => {
                  const pdfUrl = table.pdfLinks?.[idx] ?? null;
                  const shaded = isYoYColumn(period);
                  const isEst = isEstimatePeriod(period);
                  const isFirstEst = isForecastActive && idx === forecastStartIdx;
                  const host = pdfUrl ? getLinkHostLabel(pdfUrl) : "";
                  return (
                    <TableCell
                      key={idx}
                      className={cn(
                        "px-3 py-2 text-right",
                        shaded && "bg-muted/35",
                        isEst && "bg-primary/[0.04]",
                        isFirstEst && "border-l-2 border-dashed border-primary/35",
                      )}
                    >
                      {pdfUrl ? (
                        <a
                          href={pdfUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={`Open ${period} official PDF (${host})`}
                          aria-label={`Open ${period} official PDF on ${host}`}
                          className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg p-1.5 text-muted-foreground transition-colors duration-150 hover:bg-primary/15 hover:text-primary focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring sm:min-h-7 sm:min-w-7 sm:p-1"
                        >
                          <FileText className="size-4" aria-hidden />
                        </a>
                      ) : (
                        <span className="text-xs text-muted-foreground/40">—</span>
                      )}
                    </TableCell>
                  );
                })}
              </TableRow>
            ) : null}
          </TableBody>
        </Table>
      </div>

      {isForecastActive && forecastControls?.assumptions ? (
        <ForecastAssumptionsCard assumptions={forecastControls.assumptions} />
      ) : null}

      {isForecastActive ? (
        <div
          data-testid="pl-forecast-disclaimer"
          className="mt-3 flex items-start gap-2 rounded-lg border border-warning-border/70 bg-warning-soft/50 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground"
        >
          <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-warning" aria-hidden />
          <p>
            <strong className="font-semibold text-foreground">Forecast Disclaimer: </strong>
            Columns ending in <strong className="font-mono text-primary">E</strong> represent model-generated
            projected estimates based on historical trends, industry peer benchmarks, and your selected scenario
            (Pessimistic / Balanced / Optimistic). Treat these figures strictly as illustrative expectations—not
            actual company earnings, management guidance, or investment advice.
          </p>
        </div>
      ) : null}

      {hasStandalone ? (
        <p className="mt-2.5 text-[11px] text-muted-foreground">
          (S): Standalone figures, shown where consolidated figures are not available.
        </p>
      ) : null}
    </div>
  );
}

export function FinancialStatementsSection({
  statements,
  meta,
  stock,
  persona = "balanced",
  peers,
}: {
  statements: FinancialStatements;
  meta: SourceMeta;
  stock?: Stock | undefined;
  persona?: InvestorPersona | undefined;
  peers?: PeerRow[] | undefined;
}) {
  const [active, setActive] = useState<StatementKey>("quarterly");
  const [showAll, setShowAll] = useState(false);
  const [forecastEnabled, setForecastEnabled] = useState(false);
  const [forecastScenario, setForecastScenario] = useState<InvestorPersona>(persona);
  const [forecastHorizon, setForecastHorizon] = useState<ForecastHorizon>(5);

  // Sync forecast scenario automatically whenever the user switches their global Investor Persona
  useEffect(() => {
    setForecastScenario(persona);
  }, [persona]);

  const plForecast = useMemo(() => {
    if (!stock) return null;
    return forecastProfitAndLoss(statements.profitLoss, stock, {
      persona: forecastScenario,
      peers,
      horizonYears: forecastHorizon,
      historyYears: 5,
    });
  }, [statements.profitLoss, stock, forecastScenario, peers, forecastHorizon]);

  const visibleDefs = showAll
    ? STATEMENT_META
    : STATEMENT_META.filter((d) => d.key === active);

  return (
    <TooltipProvider delayDuration={150}>
      <section data-testid="financial-statements" data-studio-reveal="">
        <SectionHeader
          title="Financial statements"
          description="Quarterly earnings momentum, annual Profit & Loss, Balance Sheet, and Cash Flows."
          meta={meta}
        />

        {/* Statement Switcher + View All 4 Toggle */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div
            className="inline-flex flex-wrap gap-1 rounded-lg border bg-muted/60 p-1 text-xs"
            role="tablist"
            aria-label="Financial statements"
          >
            {STATEMENT_META.map((item) => {
              const isSelected = !showAll && active === item.key;
              return (
                <Tooltip key={item.key}>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => {
                        setShowAll(false);
                        setActive(item.key);
                      }}
                      className={cn(
                        "rounded-md px-3 py-1.5 font-semibold transition-colors focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring",
                        isSelected
                          ? "bg-card text-foreground"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {item.label}
                    </button>
                  </TooltipTrigger>
                  <TooltipContent
                    side="top"
                    className="w-72 rounded-xl border border-border bg-popover p-3 text-left text-xs leading-relaxed text-popover-foreground shadow-sm"
                  >
                    <p className="font-semibold text-foreground">{item.label}</p>
                    <p className="mt-1 text-muted-foreground">{item.subtitle}</p>
                    <p className="mt-1.5 rounded-md bg-muted/70 px-2 py-1 text-[11px] text-foreground">
                      <span className="font-semibold text-primary">What to check: </span>
                      {item.beginnerTip}
                    </p>
                  </TooltipContent>
                </Tooltip>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setShowAll((v) => !v)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring",
              showAll
                ? "border-primary bg-primary/10 text-primary"
                : "border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground",
            )}
          >
            <Layers className="size-3.5" aria-hidden />
            {showAll ? "Single view" : "View all 4"}
          </button>
        </div>

        <div className="space-y-5">
          {visibleDefs.map((def) => {
            const isPl = def.key === "profitLoss";
            const useForecastTable = Boolean(isPl && forecastEnabled && plForecast);
            const tableToRender = useForecastTable && plForecast ? plForecast.table : statements[def.key];

            return (
              <StatementCard
                key={def.key}
                statementKey={def.key}
                title={def.label}
                subtitle={def.subtitle}
                table={tableToRender}
                expectation={def.key === "quarterly" ? statements.upcomingExpectation : undefined}
                investorRelationsUrl={statements.investorRelationsUrl ?? statements.companyWebsiteUrl}
                bseFilingsUrl={statements.bseFilingsUrl}
                forecastControls={
                  isPl
                    ? {
                        enabled: forecastEnabled,
                        onToggle: () => setForecastEnabled((v) => !v),
                        canForecast: Boolean(plForecast),
                        forecastStartIndex: plForecast?.forecastStartIndex,
                        assumptions: plForecast?.assumptions,
                        scenario: forecastScenario,
                        onScenarioChange: setForecastScenario,
                        horizon: forecastHorizon,
                        onHorizonChange: setForecastHorizon,
                      }
                    : undefined
                }
              />
            );
          })}
        </div>
      </section>
    </TooltipProvider>
  );
}
