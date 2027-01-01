import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Calculator,
  ChevronDown,
  ChevronUp,
  Info,
  KeyRound,
  Loader2,
  RotateCcw,
  Send,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getByokProviderMeta, useByok } from "@/hooks/use-byok";
import { forecastProfitAndLoss, type InvestorPersona } from "@/lib/analysis";
import { inr } from "@/lib/format";
import { runValuationAgentFn, type StockBundle } from "@/lib/stock-data";
import { cn } from "@/lib/utils";
import {
  DEFAULT_TERMINAL_GROWTH_PCT,
  computeIntrinsicValuation,
  type DcfValuation,
} from "@/lib/valuation";
import type {
  ByokProvider,
  ForecastSummaryInput,
  ValuationAuditResult,
  ValuationSnapshotInput,
  ValuationVerdictBadge,
} from "@/lib/valuation-agent";

const STANCE_STYLE: Record<DcfValuation["stance"], string> = {
  Undervalued: "bg-positive-soft text-positive",
  "Fairly Priced": "bg-warning-soft text-warning",
  "Richly Priced": "bg-negative-soft text-negative",
};

const AUDIT_BADGE_STYLE: Record<ValuationVerdictBadge, string> = {
  Undervalued: "bg-positive-soft text-positive",
  "Fairly Valued": "bg-warning-soft text-warning",
  "Richly Valued": "bg-negative-soft text-negative",
  "Speculative / High Growth": "bg-primary/14 text-primary",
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

function personaToScenario(persona: InvestorPersona): ForecastSummaryInput["scenario"] {
  if (persona === "prudent") return "pessimistic";
  if (persona === "aggressive") return "optimistic";
  return "balanced";
}

function stanceFromMarginPct(marginPct: number): DcfValuation["stance"] {
  if (marginPct >= 12) return "Undervalued";
  if (marginPct <= -12) return "Richly Priced";
  return "Fairly Priced";
}

export function ValuationSummaryCard({
  bundle,
  persona = "balanced",
}: {
  bundle: StockBundle;
  persona?: InvestorPersona;
}) {
  const { stock, statements, peers, news, niftyHistory, yahooBeta } = bundle;
  const { config, isConfigured, providerMeta, setModalOpen } = useByok();

  const [expanded, setExpanded] = useState(false);
  const [terminalGrowthPct, setTerminalGrowthPct] = useState<number>(DEFAULT_TERMINAL_GROWTH_PCT);
  const [discountDeltaPct, setDiscountDeltaPct] = useState<number>(0);

  // Unified AI-Calibrated state (upgrades the 4 metric tiles in-place when run)
  const [aiLoading, setAiLoading] = useState(false);
  const [aiAudit, setAiAudit] = useState<ValuationAuditResult | null>(null);
  const [aiMeta, setAiMeta] = useState<{ provider: ByokProvider; model: string } | null>(null);
  const [missingKeyMsg, setMissingKeyMsg] = useState<string | null>(null);
  const [aiErrorMsg, setAiErrorMsg] = useState<string | null>(null);
  const [question, setQuestion] = useState("");

  const hasRunOnceRef = useRef(false);
  const lastScenarioRef = useRef<ForecastSummaryInput["scenario"]>(personaToScenario(persona));
  const lastTickerRef = useRef<string>(stock.ticker);

  const scenario = personaToScenario(persona);

  // Reset sensitivity sliders & AI state whenever user switches stock
  useEffect(() => {
    if (lastTickerRef.current !== stock.ticker) {
      lastTickerRef.current = stock.ticker;
      setTerminalGrowthPct(DEFAULT_TERMINAL_GROWTH_PCT);
      setDiscountDeltaPct(0);
      hasRunOnceRef.current = false;
      setAiAudit(null);
      setAiMeta(null);
      setMissingKeyMsg(null);
      setAiErrorMsg(null);
      setQuestion("");
    }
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

  const forecastSummary = useMemo<ForecastSummaryInput>(() => {
    const plTable = statements?.items.profitLoss;
    if (plTable && plTable.periods.length >= 2) {
      const fc = forecastProfitAndLoss(plTable, stock, {
        persona,
        peers: peers.items,
        horizonYears: 5,
      });
      if (fc) {
        const netProfitRow = fc.table.rows.find((r) => /^net\s*profit/i.test(r.label));
        const terminalPat = netProfitRow?.values[netProfitRow.values.length - 1] ?? null;
        return {
          scenario,
          revenueCagrPct: fc.assumptions.projectedSalesCagrPct,
          targetOpmPct: fc.assumptions.targetOpmPct,
          terminalPatCr: typeof terminalPat === "number" && Number.isFinite(terminalPat) ? terminalPat : null,
        };
      }
    }
    return {
      scenario,
      revenueCagrPct: stock.metrics.revCagr5?.value ?? stock.metrics.revCagr3?.value ?? 11,
      targetOpmPct: stock.metrics.opm?.value ?? 16,
      terminalPatCr: null,
    };
  }, [statements?.items.profitLoss, stock, peers.items, persona, scenario]);

  const valuationSnapshot = useMemo<ValuationSnapshotInput>(
    () => ({
      currentPrice: valuation.currentPrice,
      dcfFairValue: Number.isFinite(valuation.dcf.fairValuePerShare)
        ? valuation.dcf.fairValuePerShare
        : null,
      ddmFairValue: valuation.ddm.applicable ? valuation.ddm.fairValuePerShare : null,
      pvgoValue: Number.isFinite(valuation.pvgo.pvgoPerShare) ? valuation.pvgo.pvgoPerShare : null,
      pvgoPctOfPrice: Number.isFinite(valuation.pvgo.pvgoPctOfPrice)
        ? valuation.pvgo.pvgoPctOfPrice
        : null,
      rawBeta: valuation.beta.rawBeta,
      adjustedBeta: valuation.beta.adjustedBeta,
      betaSource: valuation.beta.sourceLabel,
      costOfEquity: valuation.costOfCapital.costOfEquityPct,
      wacc: valuation.costOfCapital.waccPct,
      terminalGrowth: valuation.dcf.terminalGrowthPct,
      marginOfSafetyPct: Number.isFinite(valuation.dcf.marginOfSafetyPct)
        ? valuation.dcf.marginOfSafetyPct
        : null,
      peRatio: stock.metrics.pe?.value ?? null,
      sectorMedianPe: stock.metrics.pe?.sectorMedian ?? null,
      pbRatio: stock.metrics.pb?.value ?? null,
      roe: stock.metrics.roe?.value ?? null,
      debtToEquity: stock.metrics.debtEquity?.value ?? null,
      isBank: valuation.isBank,
    }),
    [valuation, stock.metrics],
  );

  const runAiValuation = useCallback(
    async (customQuestion?: string) => {
      setAiLoading(true);
      setAiErrorMsg(null);
      setMissingKeyMsg(null);
      try {
        const res = await runValuationAgentFn({
          data: {
            ticker: stock.ticker,
            provider: config.provider,
            model: config.model,
            userApiKey: config.apiKey || undefined,
            userQuestion: customQuestion?.trim() || undefined,
            newsHeadlines: news.items.slice(0, 5).map((n) => `[${n.sentiment}] ${n.headline}`),
            valuationSnapshot,
            forecastSummary,
          },
        });
        if (res.status === "missing_key") {
          setMissingKeyMsg(
            res.message ??
              "Connect a Gemini, OpenRouter (free), ChatGPT, or Claude API key to run the AI Valuation.",
          );
          return;
        }
        if (res.status === "error" || !res.audit) {
          setAiErrorMsg(res.message ?? "Unable to complete the AI Valuation right now.");
          return;
        }
        hasRunOnceRef.current = true;
        setAiAudit(res.audit);
        setAiMeta({
          provider: res.provider ?? config.provider,
          model: res.model ?? config.model,
        });
      } catch (err) {
        setAiErrorMsg(err instanceof Error ? err.message : "Network error running AI Valuation.");
      } finally {
        setAiLoading(false);
      }
    },
    [stock.ticker, config.provider, config.model, config.apiKey, news.items, valuationSnapshot, forecastSummary],
  );

  // Auto-update when the P&L scenario toggles (if user has already run AI Valuation on this stock)
  useEffect(() => {
    if (lastScenarioRef.current !== scenario) {
      lastScenarioRef.current = scenario;
      if (hasRunOnceRef.current && !aiLoading) {
        void runAiValuation(question || undefined);
      }
    }
  }, [scenario, aiLoading, runAiValuation, question]);

  const handleResetToBaseline = () => {
    hasRunOnceRef.current = false;
    setAiAudit(null);
    setAiMeta(null);
    setAiErrorMsg(null);
    setMissingKeyMsg(null);
  };

  const { beta, costOfCapital, dcf, pvgo, ddm } = valuation;
  const isAiCalibrated = aiAudit !== null;

  // Unified active values (Baseline Formula -> AI-Calibrated in-place!)
  const activeFairValue = isAiCalibrated ? aiAudit.calibratedFairValue : dcf.fairValuePerShare;
  // Exact single Margin of Safety formula: ((fairValue - currentPrice) / currentPrice) * 100
  const activeMarginPct =
    Math.round(((activeFairValue - valuation.currentPrice) / Math.max(valuation.currentPrice, 0.01)) * 1000) /
    10;
  const activeStance = stanceFromMarginPct(activeMarginPct);

  const activeDdmValue =
    isAiCalibrated && aiAudit.calibratedDdmValue !== null
      ? aiAudit.calibratedDdmValue
      : ddm.fairValuePerShare;

  // Dynamically update PVGO if AI shifted discount rate / growth rate
  const activeDiscountRatePct = isAiCalibrated
    ? aiAudit.calibratedDiscountRatePct
    : costOfCapital.discountRatePct;
  const activeCostOfEquityPct = isAiCalibrated
    ? valuation.isBank
      ? aiAudit.calibratedDiscountRatePct
      : Math.max(
          8,
          costOfCapital.costOfEquityPct + (aiAudit.calibratedDiscountRatePct - costOfCapital.discountRatePct),
        )
    : costOfCapital.costOfEquityPct;

  const activeNoGrowthValue =
    Math.round((pvgo.forwardEps / Math.max(activeCostOfEquityPct / 100, 0.05)) * 100) / 100;
  const activePvgoPerShare = Math.round((valuation.currentPrice - activeNoGrowthValue) * 100) / 100;
  const activePvgoPct =
    Math.round((activePvgoPerShare / Math.max(valuation.currentPrice, 0.01)) * 1000) / 10;
  const activePvgoClass =
    activePvgoPct < 25
      ? "Income / Value Stock"
      : activePvgoPct <= 55
        ? "Balanced Growth"
        : "High-Growth Stock";

  const noGrowthSharePct = Math.max(0, Math.min(100, 100 - Math.max(0, activePvgoPct)));
  const growthSharePct = Math.max(0, Math.min(100, activePvgoPct));

  const aiProviderLabel = aiMeta ? getByokProviderMeta(aiMeta.provider).label : providerMeta.label;
  const aiModelDisplay = aiMeta?.model ?? config.model;

  return (
    <section data-testid="intrinsic-valuation" data-studio-reveal="">
      {/* Unified Header Row */}
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 max-w-prose">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-balance text-lg font-bold tracking-tight text-foreground">
              Intrinsic Valuation &amp; Fair Value Summary
            </h2>
            <span
              data-testid="valuation-mode-pill"
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                isAiCalibrated
                  ? "border-primary/35 bg-primary/12 text-primary"
                  : "border-border bg-panel text-muted-foreground",
              )}
            >
              {isAiCalibrated ? (
                <>
                  <Sparkles className="size-3" strokeWidth={2} aria-hidden="true" />
                  <span className="max-w-52 truncate">AI-Calibrated • {aiModelDisplay}</span>
                </>
              ) : (
                <span>Baseline Formula Model</span>
              )}
            </span>
          </div>
          <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
            Discounted Cash Flow (DCF), Dividend Discount Model (DDM), and Growth Premium (PVGO) powered by CAPM
            Beta{isAiCalibrated ? ` — calibrated with ${aiProviderLabel}` : ""}.
          </p>
        </div>

        {/* Top-Right Controls: Unified Stance Badge, Run AI Valuation, Reset to Baseline, Change Provider/Key */}
        <div className="flex flex-wrap items-center gap-2">
          <span
            data-testid="valuation-stance"
            className={cn(
              "inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold",
              STANCE_STYLE[activeStance],
            )}
          >
            <span>{activeStance}</span>
            <span className="tabular-nums">
              ({activeMarginPct >= 0 ? "+" : "−"}
              {Math.abs(activeMarginPct).toFixed(1)}%)
            </span>
          </span>

          <button
            type="button"
            data-testid="run-valuation-audit-btn"
            disabled={aiLoading}
            onClick={() => void runAiValuation(question || undefined)}
            className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-92 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring sm:min-h-8"
          >
            {aiLoading ? (
              <Loader2 className="size-3.5 animate-spin" strokeWidth={2} aria-hidden="true" />
            ) : (
              <Sparkles className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
            )}
            <span>{aiLoading ? "Calibrating…" : isAiCalibrated ? "Re-run AI Valuation" : "Run AI Valuation"}</span>
          </button>

          {isAiCalibrated ? (
            <button
              type="button"
              data-testid="reset-to-baseline-btn"
              onClick={handleResetToBaseline}
              className="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-full border border-border bg-card px-3 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring sm:min-h-8"
            >
              <RotateCcw className="size-3" strokeWidth={1.75} aria-hidden="true" />
              <span>Reset to Baseline</span>
            </button>
          ) : null}

          <button
            type="button"
            data-testid="valuation-agent-change-key"
            onClick={() => setModalOpen(true)}
            className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-card px-3 text-xs font-semibold text-foreground transition-colors hover:bg-accent focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring sm:min-h-8"
          >
            <span
              className={cn("size-2 rounded-full", isConfigured ? "bg-positive" : "bg-warning")}
              aria-hidden="true"
            />
            <KeyRound className="size-3 text-primary" strokeWidth={1.75} aria-hidden="true" />
            <span>Change Provider / Key</span>
          </button>
        </div>
      </div>

      {/* Single Unified Valuation Card */}
      <div
        data-studio-bento=""
        className="surface-elevated overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6"
      >
        {/* Unified 4-Metric Grid (Updates In-Place When AI Runs) */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {/* 1. Current Market Price */}
          <div data-studio-bento-inner="" className="rounded-xl border border-border bg-panel/60 p-4">
            <p className="text-xs font-medium text-muted-foreground">Current Market Price</p>
            <p className="mt-1.5 font-display text-2xl font-bold tracking-[-0.02em] text-foreground tabular-nums">
              {inr(valuation.currentPrice)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground tabular-nums">
              Cost of Equity (rₑ): {activeCostOfEquityPct.toFixed(2)}%
              {!valuation.isBank ? ` · WACC ${activeDiscountRatePct.toFixed(2)}%` : ""}
            </p>
          </div>

          {/* 2. DCF / Equity Cash Flow Fair Value */}
          <div
            data-studio-bento-inner=""
            className={cn(
              "rounded-xl border p-4 transition-colors",
              isAiCalibrated ? "border-primary/35 bg-primary/6" : "border-border bg-panel/60",
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">
                {valuation.isBank ? "Equity Cash Flow Fair Value" : "DCF Fair Value"}
              </p>
              {isAiCalibrated ? (
                <span className="rounded-full bg-primary/14 px-2 py-0.5 text-[10px] font-semibold text-primary">
                  AI-Calibrated
                </span>
              ) : isAdjusted ? (
                <span className="rounded-full bg-primary/12 px-2 py-0.5 text-[10px] font-semibold text-primary">
                  Custom
                </span>
              ) : null}
            </div>
            <p
              data-testid="dcf-fair-value"
              className="mt-1.5 font-display text-2xl font-bold tracking-[-0.02em] text-foreground tabular-nums"
            >
              {inr(activeFairValue)}
            </p>
            {isAiCalibrated ? (
              <p
                data-testid="dcf-baseline-sublabel"
                className="mt-0.5 text-[11px] text-muted-foreground tabular-nums"
              >
                Baseline: <span className="line-through">{inr(dcf.fairValuePerShare)}</span>
              </p>
            ) : null}
            <p
              data-testid="dcf-margin-of-safety"
              className={cn(
                "mt-1 text-xs font-medium tabular-nums",
                activeMarginPct >= 0 ? "text-positive" : "text-negative",
              )}
            >
              Margin of safety: {activeMarginPct >= 0 ? "+" : "−"}
              {Math.abs(activeMarginPct).toFixed(1)}%
            </p>
          </div>

          {/* 3. DDM Value (2-Stage) */}
          <div
            data-studio-bento-inner=""
            className={cn(
              "rounded-xl border p-4 transition-colors",
              isAiCalibrated && activeDdmValue !== null
                ? "border-primary/35 bg-primary/6"
                : "border-border bg-panel/60",
            )}
          >
            <p className="text-xs font-medium text-muted-foreground">DDM Value (2-Stage)</p>
            {ddm.applicable && activeDdmValue !== null ? (
              <>
                <p
                  data-testid="ddm-fair-value"
                  className="mt-1.5 font-display text-2xl font-bold tracking-[-0.02em] text-foreground tabular-nums"
                >
                  {inr(activeDdmValue)}
                </p>
                {isAiCalibrated &&
                ddm.fairValuePerShare !== null &&
                Math.abs(activeDdmValue - ddm.fairValuePerShare) >= 0.5 ? (
                  <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                    Baseline: <span className="line-through">{inr(ddm.fairValuePerShare)}</span>
                  </p>
                ) : null}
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
                <p className="mt-1 text-[11px] leading-snug text-muted-foreground">{ddm.message}</p>
              </>
            )}
          </div>

          {/* 4. PVGO Growth Premium */}
          <div
            data-studio-bento-inner=""
            className={cn(
              "rounded-xl border p-4 transition-colors",
              isAiCalibrated ? "border-primary/35 bg-primary/6" : "border-border bg-panel/60",
            )}
          >
            <p className="text-xs font-medium text-muted-foreground">PVGO Growth Premium</p>
            <p
              data-testid="pvgo-pct"
              className="mt-1.5 font-display text-2xl font-bold tracking-[-0.02em] text-foreground tabular-nums"
            >
              {activePvgoPct >= 0 ? "+" : "−"}
              {Math.abs(activePvgoPct).toFixed(1)}%
            </p>
            {isAiCalibrated && Math.abs(activePvgoPct - pvgo.pvgoPctOfPrice) >= 0.2 ? (
              <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                Baseline: <span className="line-through">{pvgo.pvgoPctOfPrice.toFixed(1)}%</span>
              </p>
            ) : null}
            <p className="mt-1 text-xs font-medium text-primary">{activePvgoClass}</p>
          </div>
        </div>

        {/* Inline AI Valuation Question Input */}
        <form
          className="mt-4 flex flex-col gap-2 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            void runAiValuation(question);
          }}
        >
          <input
            type="text"
            data-testid="valuation-agent-question-input"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={`Ask a valuation question about ${stock.ticker} (e.g., "Why did DCF differ from market price?" or "Is WACC conservative?")`}
            className="min-h-10 flex-1 rounded-xl border border-border bg-panel/70 px-3.5 text-xs text-foreground placeholder:text-muted-foreground/80 focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring sm:min-h-9"
          />
          <button
            type="submit"
            disabled={aiLoading}
            className="inline-flex min-h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-primary/35 bg-primary/10 px-4 text-xs font-semibold text-primary transition-colors hover:bg-primary/18 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring sm:min-h-9"
          >
            <Send className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
            <span>Ask &amp; Calibrate</span>
          </button>
        </form>

        {/* Missing Key Callout */}
        {missingKeyMsg ? (
          <div
            data-testid="valuation-agent-missing-key"
            className="mt-4 flex flex-col gap-2.5 rounded-xl border border-warning/35 bg-warning-soft/70 p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-2.5 text-xs text-foreground">
              <KeyRound className="mt-0.5 size-4 shrink-0 text-warning" strokeWidth={1.75} aria-hidden="true" />
              <p className="leading-relaxed">{missingKeyMsg}</p>
            </div>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex min-h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-primary px-3.5 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-92"
            >
              <span>Connect AI Key</span>
            </button>
          </div>
        ) : null}

        {/* Provider Error Banner */}
        {aiErrorMsg ? (
          <div
            data-testid="valuation-agent-error"
            className="mt-4 flex items-start gap-2.5 rounded-xl border border-negative/30 bg-negative-soft p-3.5 text-xs text-negative"
          >
            <AlertTriangle className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span className="leading-relaxed">{aiErrorMsg}</span>
          </div>
        ) : null}

        {/* AI Calibration Takeaway Strip (Visible Immediately After AI Runs) */}
        {isAiCalibrated ? (
          <div
            data-testid="valuation-agent-result"
            className="mt-4 space-y-3 rounded-xl border border-primary/25 bg-primary/5 p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  data-testid="valuation-agent-verdict-badge"
                  className={cn(
                    "inline-flex items-center rounded-full px-3 py-0.5 text-xs font-semibold",
                    AUDIT_BADGE_STYLE[aiAudit.verdictBadge],
                  )}
                >
                  AI Verdict: {aiAudit.verdictBadge}
                </span>
                <span className="text-[11px] text-muted-foreground tabular-nums">
                  Calibrated r = {aiAudit.calibratedDiscountRatePct.toFixed(2)}% · g ={" "}
                  {aiAudit.calibratedGrowthRatePct.toFixed(2)}%
                </span>
              </div>
              <span className="font-mono text-[11px] text-muted-foreground">
                {aiProviderLabel} · {aiModelDisplay}
              </span>
            </div>

            <p className="max-w-prose text-sm leading-relaxed text-foreground">{aiAudit.headlineSummary}</p>

            <div className="rounded-lg border border-border/70 bg-card/80 px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
              <strong className="text-foreground">Why AI Adjusted the Baseline: </strong>
              {aiAudit.calibrationRationale}
            </div>

            {aiAudit.followUpAnswer ? (
              <div className="rounded-lg border border-primary/25 bg-card px-3.5 py-2.5 text-xs leading-relaxed">
                <p className="font-semibold text-primary">Answer to Your Valuation Question</p>
                <p className="mt-1 text-foreground">{aiAudit.followUpAnswer}</p>
              </div>
            ) : null}
          </div>
        ) : null}

        {/* Disclosure Bar + Unified Toggle for "Show My Math & AI Audit Breakdown" */}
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
            <span>
              {expanded ? "Hide Math & AI Audit Breakdown" : "Show My Math & AI Audit Breakdown"}
            </span>
            {expanded ? (
              <ChevronUp className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <ChevronDown className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Expandable Unified Breakdown Drawer (4 Formula Steps + Live Sensitivity Sliders + Full AI Audit) */}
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
                  <span>Live Sensitivity Controls (Updates Baseline Math Instantly)</span>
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

            {/* Step 1 — Risk & Discount Rate (CAPM Beta & WACC) */}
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

            {/* Step 3 & Step 4 */}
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
                  ) : null}
                  <div className="flex items-center justify-between py-2">
                    <dt className="text-muted-foreground">÷ Diluted Shares Outstanding</dt>
                    <dd className="font-medium text-foreground">{dcf.dilutedSharesCr.toFixed(2)} Cr shares</dd>
                  </div>
                  <div className="flex items-center justify-between pt-2.5 text-sm">
                    <dt className="font-display font-bold text-foreground">= Baseline DCF Fair Value</dt>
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
                      {activePvgoClass}
                    </span>
                  </div>

                  <p className="text-xs leading-relaxed text-muted-foreground">{pvgo.explanation}</p>

                  <div className="space-y-2 pt-1">
                    <div className="flex h-3 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className="bg-positive transition-[width] duration-300"
                        style={{ width: `${noGrowthSharePct}%` }}
                        title={`No-Growth Value: ${inr(activeNoGrowthValue)}`}
                      />
                      <div
                        className="bg-primary transition-[width] duration-300"
                        style={{ width: `${growthSharePct}%` }}
                        title={`Growth Premium (PVGO): ${inr(activePvgoPerShare)}`}
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] tabular-nums">
                      <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                        <span className="size-2 rounded-full bg-positive" aria-hidden="true" />
                        No-Growth Value (EPS₁ ÷ rₑ): <strong>{inr(activeNoGrowthValue)}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                        <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
                        PVGO Growth Premium:{" "}
                        <strong>
                          {activePvgoPerShare >= 0 ? "+" : "−"}
                          {inr(Math.abs(activePvgoPerShare))} ({activePvgoPct.toFixed(1)}%)
                        </strong>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="rounded-lg border border-border/70 bg-card p-3 text-xs leading-relaxed text-muted-foreground">
                  <strong className="text-foreground">Model Note: </strong>
                  {dcf.notes}
                </div>
              </div>
            </div>

            {/* Step 5 — AI Audit Deep-Dive (Model Reconciliation, Assumption Stress-Check, Catalysts vs. Risks) */}
            {isAiCalibrated ? (
              <div data-testid="valuation-ai-audit-breakdown" className="space-y-4 border-t border-border pt-5">
                <h3 className="flex items-center gap-2 font-display text-sm font-bold text-foreground">
                  <Sparkles className="size-4 text-primary" strokeWidth={1.75} aria-hidden="true" />
                  <span>Step 5 — AI Audit Breakdown ({aiProviderLabel} · {aiModelDisplay})</span>
                </h3>

                <div className="grid gap-4 lg:grid-cols-2">
                  <div className="rounded-xl border border-border bg-panel/45 p-4">
                    <h4 className="font-display text-xs font-bold text-foreground">
                      Model Reconciliation (DCF vs. DDM vs. PVGO)
                    </h4>
                    <p className="mt-1.5 max-w-prose text-xs leading-relaxed text-muted-foreground">
                      {aiAudit.modelReconciliation}
                    </p>
                  </div>

                  <div className="rounded-xl border border-border bg-panel/45 p-4">
                    <h4 className="font-display text-xs font-bold text-foreground">Assumption Stress-Check</h4>
                    <p className="mt-1.5 max-w-prose text-xs leading-relaxed text-muted-foreground">
                      {aiAudit.assumptionAudit}
                    </p>
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-xl border border-border bg-panel/45 p-4">
                    <h4 className="flex items-center gap-1.5 font-display text-xs font-bold text-positive">
                      <TrendingUp className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                      <span>Bull Catalysts</span>
                    </h4>
                    <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-foreground">
                      {aiAudit.keyRisksAndCatalysts.catalysts.map((item, idx) => (
                        <li key={idx} className="flex gap-2">
                          <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-positive" aria-hidden="true" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl border border-border bg-panel/45 p-4">
                    <h4 className="flex items-center gap-1.5 font-display text-xs font-bold text-negative">
                      <ShieldAlert className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                      <span>Key Risks</span>
                    </h4>
                    <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-foreground">
                      {aiAudit.keyRisksAndCatalysts.risks.map((item, idx) => (
                        <li key={idx} className="flex gap-2">
                          <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-negative" aria-hidden="true" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        ) : null}

        {/* Dynamic State-Aware Disclaimer Banner at the Bottom of the Unified Card */}
        <div
          data-testid="valuation-disclaimer"
          className={cn(
            "mt-5 flex items-start gap-2.5 rounded-xl border px-4 py-3 text-[11px] leading-relaxed",
            isAiCalibrated
              ? "border-primary/25 bg-primary/6 text-muted-foreground"
              : "border-border/80 bg-panel/50 text-muted-foreground",
          )}
        >
          <Info
            className={cn("mt-0.5 size-4 shrink-0", isAiCalibrated ? "text-primary" : "text-muted-foreground")}
            strokeWidth={1.75}
            aria-hidden="true"
          />
          {isAiCalibrated ? (
            <p>
              <strong className="text-foreground">
                AI-Calibrated Estimate ({aiProviderLabel} · {aiModelDisplay}):
              </strong>{" "}
              These updated valuation figures incorporate AI synthesis of available financial disclosures, recent
              news/earnings context, and scenario assumptions. Valuation models rely on forward estimates that carry
              inherent ambiguity and market risk; use this as educational decision support rather than guaranteed
              financial advice.
            </p>
          ) : (
            <p>
              <strong className="text-foreground">Baseline Quantitative Estimate:</strong> These figures are generated
              strictly using standard corporate finance formulas (DCF, DDM, PVGO, and CAPM Beta) from historical
              financial statements and the selected P&amp;L forecast scenario. They do not yet incorporate qualitative
              earnings-call commentary or forward management guidance.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
