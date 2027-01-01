import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  Calculator,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  SlidersHorizontal,
  TrendingUp,
} from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { inr } from "@/lib/format";
import type { StockBundle } from "@/lib/stock-data";
import { cn } from "@/lib/utils";
import {
  DEFAULT_TERMINAL_GROWTH_PCT,
  computeIntrinsicValuation,
  type DcfValuation,
} from "@/lib/valuation";

const STANCE_STYLE: Record<DcfValuation["stance"], string> = {
  Undervalued: "bg-positive-soft text-positive",
  "Fairly Priced": "bg-warning-soft text-warning",
  "Richly Priced": "bg-negative-soft text-negative",
};

function fmtCr(val: number): string {
  return `₹${Math.round(val).toLocaleString("en-IN")} Cr`;
}

function fmtCapitalWeight(pct: number, showDecimal: boolean): string {
  if (!showDecimal) return `${Math.round(pct)}%`;
  if (pct > 0 && pct < 0.1) return "<0.1%";
  if (pct < 100 && pct > 99.9) return ">99.9%";
  return `${pct.toFixed(1)}%`;
}

export function ValuationPanel({ bundle }: { bundle: StockBundle }) {
  const { stock, statements, peers, news, niftyHistory, yahooBeta } = bundle;
  const [expanded, setExpanded] = useState(false);
  const [terminalGrowthPct, setTerminalGrowthPct] = useState<number>(DEFAULT_TERMINAL_GROWTH_PCT);
  const [discountDeltaPct, setDiscountDeltaPct] = useState<number>(0);

  // Reset sensitivity sliders whenever the user opens a different stock
  useEffect(() => {
    setTerminalGrowthPct(DEFAULT_TERMINAL_GROWTH_PCT);
    setDiscountDeltaPct(0);
  }, [stock.ticker]);

  const isAdjusted =
    Math.abs(terminalGrowthPct - DEFAULT_TERMINAL_GROWTH_PCT) > 0.001 ||
    Math.abs(discountDeltaPct) > 0.001;

  const valuation = useMemo(() => {
    if (!isAdjusted && bundle.valuation) {
      return bundle.valuation;
    }
    return computeIntrinsicValuation({
      stock,
      statements: statements?.items,
      peers: peers.items,
      newsItems: news.items,
      niftyHistory,
      yahooBeta,
      overrides: {
        terminalGrowthPct,
        discountRateDeltaPct: discountDeltaPct,
      },
    });
  }, [
    isAdjusted,
    bundle.valuation,
    stock,
    statements?.items,
    peers.items,
    news.items,
    niftyHistory,
    yahooBeta,
    terminalGrowthPct,
    discountDeltaPct,
  ]);

  const { beta, costOfCapital, dcf, pvgo, ddm } = valuation;
  const noGrowthSharePct = Math.max(0, Math.min(100, 100 - Math.max(0, pvgo.pvgoPctOfPrice)));
  const growthSharePct = Math.max(0, Math.min(100, pvgo.pvgoPctOfPrice));

  return (
    <section data-testid="intrinsic-valuation" data-studio-reveal="">
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 max-w-prose">
          <h2 className="font-display text-balance text-lg font-bold tracking-tight text-foreground">
            Intrinsic Valuation &amp; Fair Value Summary
          </h2>
          <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
            Discounted Cash Flow (DCF), Dividend Discount Model (DDM), and Growth Premium (PVGO) powered by CAPM Beta.
          </p>
        </div>

        <span
          data-testid="valuation-stance"
          className={cn(
            "inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold",
            STANCE_STYLE[dcf.stance],
          )}
        >
          <span>{dcf.stance}</span>
          <span className="tabular-nums">
            ({dcf.upsidePct >= 0 ? "+" : "−"}
            {Math.abs(dcf.upsidePct).toFixed(1)}%)
          </span>
        </span>
      </div>

      <div
        data-studio-bento=""
        className="surface-elevated overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6"
      >
        {/* Top 4 Fair Value Comparison Tiles */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div data-studio-bento-inner="" className="rounded-xl border border-border bg-panel/60 p-4">
            <p className="text-xs font-medium text-muted-foreground">Current Market Price</p>
            <p className="mt-1.5 font-display text-2xl font-bold tracking-[-0.02em] text-foreground tabular-nums">
              {inr(valuation.currentPrice)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground tabular-nums">
              {costOfCapital.discountRateLabel}: {costOfCapital.discountRatePct.toFixed(2)}%
            </p>
          </div>

          <div data-studio-bento-inner="" className="rounded-xl border border-border bg-panel/60 p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">DCF Fair Value</p>
              {isAdjusted ? (
                <span className="rounded-full bg-primary/12 px-2 py-0.5 text-[10px] font-semibold text-primary">
                  Custom
                </span>
              ) : null}
            </div>
            <p
              data-testid="dcf-fair-value"
              className="mt-1.5 font-display text-2xl font-bold tracking-[-0.02em] text-foreground tabular-nums"
            >
              {inr(dcf.fairValuePerShare)}
            </p>
            <p
              className={cn(
                "mt-1 text-xs font-medium tabular-nums",
                dcf.marginOfSafetyPct >= 0 ? "text-positive" : "text-negative",
              )}
            >
              Margin of safety: {dcf.marginOfSafetyPct >= 0 ? "+" : "−"}
              {Math.abs(dcf.marginOfSafetyPct).toFixed(1)}%
            </p>
          </div>

          <div data-studio-bento-inner="" className="rounded-xl border border-border bg-panel/60 p-4">
            <p className="text-xs font-medium text-muted-foreground">DDM Value (2-Stage)</p>
            {ddm.applicable && ddm.fairValuePerShare !== null ? (
              <>
                <p
                  data-testid="ddm-fair-value"
                  className="mt-1.5 font-display text-2xl font-bold tracking-[-0.02em] text-foreground tabular-nums"
                >
                  {inr(ddm.fairValuePerShare)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                  Yield {ddm.dividendYieldPct.toFixed(2)}% · Payout {ddm.payoutRatioPct.toFixed(0)}% · ₹
                  {ddm.currentDividendPerShare.toFixed(2)}/sh
                </p>
              </>
            ) : (
              <>
                <p
                  data-testid="ddm-fair-value"
                  className="mt-1.5 font-display text-sm font-semibold leading-snug text-muted-foreground"
                >
                  {ddm.shortLabel ?? "N/A"}
                </p>
                <p className="mt-1 text-[11px] leading-snug text-muted-foreground">
                  {ddm.payoutRatioPct > 0
                    ? `Payout ~${ddm.payoutRatioPct.toFixed(0)}% (Yield ${ddm.dividendYieldPct.toFixed(2)}%) · See DCF & PVGO`
                    : ddm.message}
                </p>
              </>
            )}
          </div>

          <div data-studio-bento-inner="" className="rounded-xl border border-border bg-panel/60 p-4">
            <p className="text-xs font-medium text-muted-foreground">PVGO Growth Premium</p>
            <p
              data-testid="pvgo-pct"
              className="mt-1.5 font-display text-2xl font-bold tracking-[-0.02em] text-foreground tabular-nums"
            >
              {pvgo.pvgoPctOfPrice >= 0 ? "+" : "−"}
              {Math.abs(pvgo.pvgoPctOfPrice).toFixed(1)}%
            </p>
            <p className="mt-1 text-xs font-medium text-primary">{pvgo.classification}</p>
          </div>
        </div>

        {/* Toggle for Step-by-Step Valuation Breakdown (Show My Math) */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-4">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-panel px-2.5 py-0.5 font-medium text-foreground">
              <Activity className="size-3.5 text-primary" strokeWidth={1.75} aria-hidden="true" />
              <span className="tabular-nums">β = {beta.adjustedBeta.toFixed(2)}</span>
            </span>
            <span
              data-testid="valuation-industry-badge"
              className="rounded-full border border-border bg-panel/70 px-2.5 py-0.5 font-medium text-foreground"
            >
              {valuation.industryLabel}
            </span>
            <span className="rounded-full border border-border bg-panel/70 px-2.5 py-0.5 font-medium capitalize text-foreground">
              {dcf.reportingBasis} basis
            </span>
            <span>{beta.sourceLabel}</span>
          </div>

          <button
            type="button"
            data-testid="valuation-breakdown-toggle"
            aria-expanded={expanded}
            onClick={() => setExpanded((v) => !v)}
            className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border border-primary/35 bg-primary/10 px-4 py-1.5 text-xs font-semibold text-primary transition-colors duration-150 hover:bg-primary/18 focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring sm:min-h-8"
          >
            <Calculator className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
            <span>{expanded ? "Hide Valuation Math" : "Step-by-Step Valuation Breakdown (Show My Math)"}</span>
            {expanded ? (
              <ChevronUp className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <ChevronDown className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Expandable 4-Step Breakdown + Live Sensitivity Sliders */}
        {expanded ? (
          <div
            data-testid="valuation-breakdown-panel"
            className="mt-5 space-y-6 border-t border-border pt-5"
          >
            {/* Interactive Sensitivity Sliders */}
            <div className="rounded-xl border border-primary/25 bg-panel/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                  <SlidersHorizontal className="size-3.5 text-primary" strokeWidth={1.75} aria-hidden="true" />
                  <span>Live Sensitivity Controls (Updates Fair Value Instantly)</span>
                </div>
                {isAdjusted ? (
                  <button
                    type="button"
                    onClick={() => {
                      setTerminalGrowthPct(DEFAULT_TERMINAL_GROWTH_PCT);
                      setDiscountDeltaPct(0);
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-border bg-card px-2.5 py-1 text-[11px] font-semibold text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
                  >
                    <RotateCcw className="size-3" strokeWidth={1.75} aria-hidden="true" />
                    Reset defaults
                  </button>
                ) : null}
              </div>

              <div className="mt-4 grid gap-5 sm:grid-cols-2">
                <label className="block space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-foreground">Terminal Growth Rate (g)</span>
                    <span className="font-mono font-semibold text-primary tabular-nums">
                      {dcf.terminalGrowthPct.toFixed(2)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={3.0}
                    max={6.0}
                    step={0.25}
                    value={terminalGrowthPct}
                    aria-label="Terminal Growth Rate percentage"
                    onChange={(e) => setTerminalGrowthPct(Number(e.target.value))}
                    className="h-2 w-full cursor-pointer accent-primary"
                  />
                  <div className="flex justify-between text-[10px] text-muted-foreground tabular-nums">
                    <span>3.0% (Conservative)</span>
                    <span>5.5% (India GDP anchor)</span>
                    <span>6.0% (Optimistic)</span>
                  </div>
                </label>

                <label className="block space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-foreground">
                      {costOfCapital.discountRateLabel} Adjustment (±1.5%)
                    </span>
                    <span className="font-mono font-semibold text-primary tabular-nums">
                      {costOfCapital.discountRatePct.toFixed(2)}% ({discountDeltaPct >= 0 ? "+" : ""}
                      {discountDeltaPct.toFixed(2)}%)
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-1.5}
                    max={1.5}
                    step={0.25}
                    value={discountDeltaPct}
                    aria-label="Discount Rate or WACC adjustment percentage"
                    onChange={(e) => setDiscountDeltaPct(Number(e.target.value))}
                    className="h-2 w-full cursor-pointer accent-primary"
                  />
                  <div className="flex justify-between text-[10px] text-muted-foreground tabular-nums">
                    <span>−1.50% (Lower risk)</span>
                    <span>0.00% (CAPM base)</span>
                    <span>+1.50% (Higher risk)</span>
                  </div>
                </label>
              </div>
            </div>

            {/* Step 1 — Risk & Discount Rate (CAPM Beta) */}
            <div className="space-y-3">
              <h3 className="font-display text-sm font-bold text-foreground">
                Step 1 — Risk &amp; Discount Rate (CAPM Beta &amp; WACC)
              </h3>
              <p className="max-w-prose text-xs leading-relaxed text-muted-foreground">
                We start with India&apos;s 10-Year G-Sec risk-free rate ({costOfCapital.riskFreeRatePct.toFixed(2)}%)
                and add this stock&apos;s Blume-adjusted market sensitivity (β) multiplied by India&apos;s Equity Risk
                Premium ({costOfCapital.erpPct.toFixed(1)}%).
              </p>

              <dl className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
                <div className="rounded-xl border border-border bg-panel/50 p-3">
                  <dt className="text-[11px] text-muted-foreground">Risk-Free (r_f)</dt>
                  <dd className="mt-1 font-display text-base font-bold text-foreground tabular-nums">
                    {costOfCapital.riskFreeRatePct.toFixed(2)}%
                  </dd>
                </div>
                <div className="rounded-xl border border-border bg-panel/50 p-3">
                  <dt className="text-[11px] text-muted-foreground">Raw / Adj. Beta</dt>
                  <dd className="mt-1 font-display text-base font-bold text-foreground tabular-nums">
                    {beta.rawBeta.toFixed(2)} → {beta.adjustedBeta.toFixed(2)}
                  </dd>
                  {beta.rSquared !== null ? (
                    <dd className="text-[10px] text-muted-foreground tabular-nums">
                      R² {(beta.rSquared * 100).toFixed(0)}% ({beta.dataPointsUsed}d)
                    </dd>
                  ) : null}
                </div>
                <div className="rounded-xl border border-border bg-panel/50 p-3">
                  <dt className="text-[11px] text-muted-foreground">Equity Risk Prem.</dt>
                  <dd className="mt-1 font-display text-base font-bold text-foreground tabular-nums">
                    {costOfCapital.erpPct.toFixed(2)}%
                  </dd>
                </div>
                <div className="rounded-xl border border-border bg-panel/50 p-3">
                  <dt className="text-[11px] text-muted-foreground">Cost of Equity (rₑ)</dt>
                  <dd className="mt-1 font-display text-base font-bold text-primary tabular-nums">
                    {costOfCapital.costOfEquityPct.toFixed(2)}%
                  </dd>
                </div>
                <div className="rounded-xl border border-border bg-panel/50 p-3">
                  <dt className="text-[11px] text-muted-foreground">After-Tax Debt</dt>
                  <dd
                    data-testid="step1-after-tax-debt"
                    className="mt-1 font-display text-base font-bold text-foreground tabular-nums"
                  >
                    {valuation.isBank || dcf.totalDebtCr === 0
                      ? "N/A"
                      : `${costOfCapital.afterTaxCostOfDebtPct.toFixed(2)}%`}
                  </dd>
                  <dd
                    data-testid="step1-capital-weights"
                    className="text-[10px] text-muted-foreground tabular-nums"
                  >
                    {(() => {
                      const showDecimal =
                        !valuation.isBank && dcf.totalDebtCr > 0 && costOfCapital.debtWeightPct < 10;
                      return `E ${fmtCapitalWeight(costOfCapital.equityWeightPct, showDecimal)} / D ${fmtCapitalWeight(costOfCapital.debtWeightPct, showDecimal)}`;
                    })()}
                  </dd>
                </div>
                <div className="rounded-xl border border-primary/30 bg-primary/10 p-3">
                  <dt className="text-[11px] font-medium text-primary">{costOfCapital.discountRateLabel}</dt>
                  <dd className="mt-1 font-display text-base font-bold text-primary tabular-nums">
                    {costOfCapital.discountRatePct.toFixed(2)}%
                  </dd>
                </div>
              </dl>
            </div>

            {/* Step 2 — 5-Year Cash Flow Projection Table */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-foreground">
                  Step 2 — 5-Year Cash Flow Projection ({dcf.methodology})
                </h3>
                <span className="text-xs text-muted-foreground tabular-nums">
                  Figures in ₹ Crores · Discounted at {dcf.discountRatePct.toFixed(2)}%
                  {!valuation.isBank
                    ? ` · CapEx ${dcf.baseCapexIntensityPct.toFixed(0)}% → ${dcf.terminalCapexIntensityPct.toFixed(0)}%`
                    : ""}
                </span>
              </div>

              <div className="overflow-x-auto rounded-xl border border-border">
                <Table>
                  <TableHeader className="bg-primary text-primary-foreground">
                    <TableRow className="border-b border-primary-foreground/15 bg-primary hover:bg-primary">
                      <TableHead className="px-3.5 py-3 text-sm font-semibold text-primary-foreground">
                        Year
                      </TableHead>
                      <TableHead className="px-3.5 py-3 text-right text-sm font-semibold text-primary-foreground tabular-nums">
                        {valuation.isBank ? "Est. Net Profit" : "Unlevered OCF"}
                      </TableHead>
                      <TableHead className="px-3.5 py-3 text-right text-sm font-semibold text-primary-foreground tabular-nums">
                        {valuation.isBank ? "Capital Retention" : "Tapered CapEx"}
                      </TableHead>
                      <TableHead className="px-3.5 py-3 text-right text-sm font-semibold text-primary-foreground tabular-nums">
                        {valuation.isBank ? "Equity Cash Flow" : "Unlevered FCFF"}
                      </TableHead>
                      <TableHead className="px-3.5 py-3 text-right text-sm font-semibold text-primary-foreground tabular-nums">
                        Discount Factor
                      </TableHead>
                      <TableHead className="px-3.5 py-3 text-right text-sm font-semibold text-primary-foreground tabular-nums">
                        Present Value
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {dcf.projections.map((row) => (
                      <TableRow key={row.yearIndex} className="border-b border-border/50">
                        <TableCell className="whitespace-nowrap px-3.5 py-2.5 font-semibold text-foreground tabular-nums">
                          Y{row.yearIndex} ({row.periodLabel})
                        </TableCell>
                        <TableCell className="whitespace-nowrap px-3.5 py-2.5 text-right text-foreground tabular-nums">
                          {row.ocfCr.toLocaleString("en-IN")}
                        </TableCell>
                        <TableCell className="whitespace-nowrap px-3.5 py-2.5 text-right text-muted-foreground tabular-nums">
                          −{row.capexCr.toLocaleString("en-IN")}
                        </TableCell>
                        <TableCell className="whitespace-nowrap px-3.5 py-2.5 text-right font-semibold text-foreground tabular-nums">
                          {row.fcfCr.toLocaleString("en-IN")}
                        </TableCell>
                        <TableCell className="whitespace-nowrap px-3.5 py-2.5 text-right font-mono text-xs text-muted-foreground tabular-nums">
                          {row.discountFactor.toFixed(4)}×
                        </TableCell>
                        <TableCell className="whitespace-nowrap px-3.5 py-2.5 text-right font-semibold text-primary tabular-nums">
                          {row.pvCr.toLocaleString("en-IN")}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>

            {/* Step 3 — Terminal Value & Bridge to Per-Share Fair Value */}
            <div className="grid gap-5 lg:grid-cols-2">
              <div className="space-y-3 rounded-xl border border-border bg-panel/45 p-4">
                <h3 className="font-display text-sm font-bold text-foreground">
                  Step 3 — Terminal Value &amp; Bridge to Fair Value
                </h3>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Year-5 Terminal Value uses the Gordon Growing Perpetuity formula (
                  <code className="font-mono text-[11px] text-foreground">
                    FCF₅ × (1 + {dcf.terminalGrowthPct.toFixed(2)}%) ÷ ({dcf.discountRatePct.toFixed(2)}% −{" "}
                    {dcf.terminalGrowthPct.toFixed(2)}%)
                  </code>
                  ) = <strong className="text-foreground tabular-nums">{fmtCr(dcf.terminalValueCr)}</strong>, then
                  discounted back 5 years.
                </p>

                <dl className="divide-y divide-border/70 text-xs tabular-nums">
                  <div className="flex items-center justify-between py-2">
                    <dt className="text-muted-foreground">Sum of 5-Year Explicit PV</dt>
                    <dd className="font-semibold text-foreground">{fmtCr(dcf.pvExplicitCr)}</dd>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <dt className="text-muted-foreground">+ PV of Terminal Value</dt>
                    <dd className="font-semibold text-foreground">{fmtCr(dcf.pvTerminalCr)}</dd>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <dt className="font-semibold text-foreground">
                      = {valuation.isBank ? "Intrinsic Equity Value" : "Implied Enterprise Value"}
                    </dt>
                    <dd className="font-bold text-foreground">{fmtCr(dcf.enterpriseValueCr)}</dd>
                  </div>
                  {!valuation.isBank ? (
                    <>
                      <div className="flex items-center justify-between py-2">
                        <dt className="text-muted-foreground">+ Cash &amp; Liquid Investments</dt>
                        <dd className="font-medium text-positive">+{fmtCr(dcf.cashCr)}</dd>
                      </div>
                      <div className="flex items-center justify-between py-2">
                        <dt className="text-muted-foreground">− Core Financial Borrowings</dt>
                        <dd className="font-medium text-negative">−{fmtCr(dcf.totalDebtCr)}</dd>
                      </div>
                      {dcf.holdCoDiscountCr > 0 ? (
                        <div className="flex items-center justify-between py-2">
                          <dt className="text-muted-foreground">− HoldCo / SOTP Discount</dt>
                          <dd className="font-medium text-negative">−{fmtCr(dcf.holdCoDiscountCr)}</dd>
                        </div>
                      ) : null}
                      <div className="flex items-center justify-between py-2">
                        <dt className="font-semibold text-foreground">= Implied Equity Value</dt>
                        <dd className="font-bold text-foreground">{fmtCr(dcf.equityValueCr)}</dd>
                      </div>
                    </>
                  ) : dcf.holdCoDiscountCr > 0 ? (
                    <>
                      <div className="flex items-center justify-between py-2">
                        <dt className="text-muted-foreground">− HoldCo / SOTP Discount</dt>
                        <dd className="font-medium text-negative">−{fmtCr(dcf.holdCoDiscountCr)}</dd>
                      </div>
                      <div className="flex items-center justify-between py-2">
                        <dt className="font-semibold text-foreground">= Implied Equity Value</dt>
                        <dd className="font-bold text-foreground">{fmtCr(dcf.equityValueCr)}</dd>
                      </div>
                    </>
                  ) : null}
                  <div className="flex items-center justify-between py-2">
                    <dt className="text-muted-foreground">÷ Diluted Shares Outstanding</dt>
                    <dd className="font-medium text-foreground">{dcf.dilutedSharesCr.toFixed(2)} Cr shares</dd>
                  </div>
                  <div className="flex items-center justify-between pt-2.5 text-sm">
                    <dt className="font-display font-bold text-foreground">= DCF Fair Value per Share</dt>
                    <dd className="font-display text-base font-bold text-primary">
                      {inr(dcf.fairValuePerShare)}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Step 4 — Income vs. Growth Split (PVGO) */}
              <div className="flex flex-col justify-between space-y-4 rounded-xl border border-border bg-panel/45 p-4">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-sm font-bold text-foreground">
                      Step 4 — Income vs. Growth Split (PVGO)
                    </h3>
                    <span className="inline-flex items-center gap-1 rounded-full bg-primary/12 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                      <TrendingUp className="size-3" strokeWidth={1.75} aria-hidden="true" />
                      {pvgo.classification}
                    </span>
                  </div>

                  <p className="text-xs leading-relaxed text-muted-foreground">{pvgo.explanation}</p>

                  {/* Visual Split Bar */}
                  <div className="space-y-2 pt-1">
                    <div className="flex h-3 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className="bg-positive transition-[width] duration-300"
                        style={{ width: `${noGrowthSharePct}%` }}
                        title={`No-Growth Value: ${inr(pvgo.noGrowthValuePerShare)}`}
                      />
                      <div
                        className="bg-primary transition-[width] duration-300"
                        style={{ width: `${growthSharePct}%` }}
                        title={`Growth Premium (PVGO): ${inr(pvgo.pvgoPerShare)}`}
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] tabular-nums">
                      <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                        <span className="size-2 rounded-full bg-positive" aria-hidden="true" />
                        No-Growth Value (EPS₁ ÷ rₑ): <strong>{inr(pvgo.noGrowthValuePerShare)}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                        <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
                        PVGO Growth Premium:{" "}
                        <strong>
                          {pvgo.pvgoPerShare >= 0 ? "+" : "−"}
                          {inr(Math.abs(pvgo.pvgoPerShare))} ({pvgo.pvgoPctOfPrice.toFixed(1)}%)
                        </strong>
                      </span>
                    </div>
                  </div>
                </div>

                {valuation.catalysts.length > 0 ? (
                  <div className="rounded-lg border border-primary/25 bg-primary/5 p-3 text-xs leading-relaxed">
                    <p className="font-semibold text-foreground">
                      Forward Cash Catalysts Applied ({valuation.catalysts.length})
                    </p>
                    <ul className="mt-1.5 space-y-1 text-muted-foreground">
                      {valuation.catalysts.map((cat, idx) => (
                        <li key={`${cat.kind}-${idx}`}>
                          <span className="font-medium text-foreground">{cat.headline}:</span> {cat.rationale}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                <div className="rounded-lg border border-border/70 bg-card p-3 text-xs leading-relaxed text-muted-foreground">
                  <strong className="text-foreground">Model Note: </strong>
                  {dcf.notes} Educational valuation framework only—always cross-check assumptions against company
                  filings.
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
