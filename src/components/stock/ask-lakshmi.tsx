import { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowLeftRight,
  ArrowUpRight,
  Briefcase,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Cloud,
  Cpu,
  Globe,
  LineChart,
  Loader2,
  MessageSquareText,
  RotateCcw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  UserCheck,
  X,
} from "lucide-react";
import type { InvestorPersona } from "@/lib/analysis";
import {
  advisorProfileToGoalProfile,
  buildLakshmiStarterChips,
  buildLakshmiSystemPrompt,
  buildScopeMismatchReply,
  computeDefaultBucketSplit,
  detectDiscoveryIntent,
  detectScopeMismatch,
  extractAdvisorProfile,
  extractInvestorGoalProfile,
  formatCapturedProfileSummary,
  generateDeterministicLakshmiReply,
  isAdvisorProfileComplete,
  isBasketBuilderRequest,
  resolveRiskSplit,
  riskSplitToRupeeBuckets,
  serializeLakshmiContext,
  type ActiveStockMeta,
  type AdvisorProfile,
  type InvestorGoalProfile,
  type LakshmiBasketStock,
  type LakshmiDiscoveryCard,
  type LakshmiPortfolioBasket,
  type LakshmiRecommendedStock,
  type LakshmiScopeMismatch,
  type LakshmiScopeMode,
  type LakshmiStockContext,
  type LakshmiTraceStep,
  type RiskBucketId,
} from "@/lib/lakshmi-engine";
import {
  DEFAULT_LAKSHMI_LANGUAGE,
  getActiveLakshmiLanguages,
  getLakshmiLanguage,
  type LakshmiLanguage,
  type LakshmiLanguageCode,
} from "@/lib/lakshmi-languages";
import {
  askLakshmi,
  findMentionedKnownTicker,
  getStockBundle,
  liveScreenStocks,
  screenMarketStocks,
  type LakshmiChatTurn,
  type StockBundle,
} from "@/lib/stock-data";
import { cn } from "@/lib/utils";

type InferenceMode = "cloud" | "local";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  engineLabel?: string | undefined;
  scopeTag: string;
  quickReplies?: string[] | undefined;
  discoveryCard?: LakshmiDiscoveryCard | undefined;
  recommendedStocks?: LakshmiRecommendedStock[] | undefined;
  portfolioBasket?: LakshmiPortfolioBasket | undefined;
  researchTrace?: LakshmiTraceStep[] | undefined;
  scopeMismatch?: LakshmiScopeMismatch | undefined;
}

interface WebLlmEngineLike {
  chat: {
    completions: {
      create: (request: {
        messages: Array<{ role: "system" | "user" | "assistant"; content: string }>;
        temperature?: number;
        max_tokens?: number;
      }) => Promise<{
        choices?: Array<{ message?: { content?: string | null } }>;
      }>;
    };
  };
}

const PREFERRED_LOCAL_MODELS = [
  "Qwen2.5-1.5B-Instruct-q4f16_1-MLC",
  "Llama-3.2-3B-Instruct-q4f16_1-MLC",
  "Llama-3.2-1B-Instruct-q4f16_1-MLC",
] as const;

const BUCKET_STYLES: Record<
  RiskBucketId,
  { bar: string; badge: string; border: string }
> = {
  safe: {
    bar: "bg-positive",
    badge: "border-positive/30 bg-positive-soft text-positive",
    border: "border-positive/25",
  },
  moderate: {
    bar: "bg-warning",
    badge: "border-warning-border bg-warning-soft text-warning",
    border: "border-warning-border/60",
  },
  aggressive: {
    bar: "bg-primary",
    badge: "border-primary/30 bg-primary/10 text-primary",
    border: "border-primary/25",
  },
};

/** Live / Collapsible Backend Research & Screening Trace rendered inside Lakshmi replies. */
function ResearchTraceView({
  steps,
  langConfig,
  live = false,
}: {
  steps: LakshmiTraceStep[];
  langConfig: LakshmiLanguage;
  live?: boolean | undefined;
}) {
  const [expanded, setExpanded] = useState(live);
  if (steps.length === 0) return null;

  return (
    <div
      data-testid={live ? "lakshmi-live-trace" : "lakshmi-research-trace"}
      className="mt-2.5 rounded-xl border border-border/70 bg-card/85 text-[10.5px]"
    >
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left font-semibold text-foreground transition-colors hover:bg-muted/40 focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
      >
        <span className="flex items-center gap-1.5">
          {live ? (
            <Loader2 className="size-3 animate-spin text-primary" aria-hidden="true" />
          ) : (
            <Activity className="size-3 text-primary" aria-hidden="true" />
          )}
          <span>{live ? langConfig.ui.traceRunningLabel : langConfig.ui.traceHeading}</span>
          {!live ? (
            <span className="rounded-full bg-muted px-1.5 py-0.5 font-mono text-[9.5px] font-medium text-muted-foreground tabular-nums">
              {steps.length} {langConfig.ui.traceDoneLabel}
            </span>
          ) : null}
        </span>
        {expanded ? (
          <ChevronDown className="size-3.5 text-muted-foreground" aria-hidden="true" />
        ) : (
          <ChevronRight className="size-3.5 text-muted-foreground" aria-hidden="true" />
        )}
      </button>

      {expanded ? (
        <ol className="space-y-1.5 border-t border-border/60 px-2.5 py-2">
          {steps.map((step) => (
            <li key={step.id} className="flex items-start gap-2">
              {step.status === "running" ? (
                <Loader2 className="mt-0.5 size-3 shrink-0 animate-spin text-primary" aria-hidden="true" />
              ) : step.status === "fallback" ? (
                <AlertTriangle className="mt-0.5 size-3 shrink-0 text-warning" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="mt-0.5 size-3 shrink-0 text-positive" aria-hidden="true" />
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-foreground">{step.label}</span>
                  {step.durationMs !== undefined ? (
                    <span className="shrink-0 font-mono text-[9.5px] text-muted-foreground tabular-nums">
                      {step.durationMs}ms
                    </span>
                  ) : null}
                </div>
                <p className="text-[10px] leading-snug text-muted-foreground">{step.detail}</p>
              </div>
            </li>
          ))}
        </ol>
      ) : null}
    </div>
  );
}

/** Interactive A/B/C/D + Fill-in-the-Blank Discovery Card with live auto-computed 3rd bucket %. */
function InteractiveDiscoveryCard({
  card,
  langConfig,
  disabled,
  onSubmitAnswer,
}: {
  card: LakshmiDiscoveryCard;
  langConfig: LakshmiLanguage;
  disabled: boolean;
  onSubmitAnswer: (replyText: string, profilePatch?: Partial<AdvisorProfile>) => void;
}) {
  const [showCustom, setShowCustom] = useState(false);
  // Capital fill-in-the-blank state
  const [customAmount, setCustomAmount] = useState("");
  const [customPortfolioPct, setCustomPortfolioPct] = useState("");
  // Risk-split fill-in-the-blank state (auto-computes 3rd bucket to 100%!)
  const [customAgg, setCustomAgg] = useState("20");
  const [customMod, setCustomMod] = useState("40");
  // Horizon & Return fill-in-the-blank state
  const [customHorizon, setCustomHorizon] = useState("");
  const [customReturn, setCustomReturn] = useState("");

  const customInputRef = useRef<HTMLInputElement | null>(null);

  const parsedAgg = Math.max(0, Math.min(100, Number(customAgg) || 0));
  const parsedMod = Math.max(0, Math.min(100 - parsedAgg, Number(customMod) || 0));
  const autoSafe = Math.max(0, 100 - parsedAgg - parsedMod);

  const handleOptionClick = (opt: LakshmiDiscoveryCard["options"][number]) => {
    if (opt.focusCustom) {
      setShowCustom(true);
      setTimeout(() => customInputRef.current?.focus(), 20);
      return;
    }
    onSubmitAnswer(opt.replyText, opt.profilePatch);
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (disabled) return;

    if (card.kind === "capital") {
      const amt = Math.round(Number(customAmount.replace(/[^0-9.]/g, "")));
      if (!Number.isFinite(amt) || amt < 1000) return;
      const pct = Math.round(Number(customPortfolioPct.replace(/[^0-9.]/g, "")));
      const validPct = Number.isFinite(pct) && pct > 0 && pct <= 100 ? pct : undefined;
      const reply = validPct
        ? `₹${amt.toLocaleString("en-IN")} (${validPct}% of my total portfolio)`
        : `₹${amt.toLocaleString("en-IN")}`;
      onSubmitAnswer(reply, {
        deployableAmountInr: amt,
        ...(validPct !== undefined ? { portfolioSharePct: validPct } : {}),
      });
      return;
    }

    if (card.kind === "risk-split") {
      const split = resolveRiskSplit({ aggressivePct: parsedAgg, moderatePct: parsedMod });
      if (!split) return;
      const reply = `${split.aggressivePct}% Aggressive, ${split.moderatePct}% Moderate (${split.safePct}% Safe auto-calculated)`;
      onSubmitAnswer(reply, { riskSplit: split });
      return;
    }

    // kind === "horizon-return"
    const h = customHorizon.trim() || "3–5 years";
    const rRaw = customReturn.trim() || "12–15% p.a.";
    const r = /%/.test(rRaw) ? rRaw : `${rRaw}% p.a.`;
    onSubmitAnswer(`${h} horizon, ${r} target return`, {
      horizonYears: h,
      targetReturnRange: r,
    });
  };

  return (
    <div
      data-testid="lakshmi-discovery-card"
      className="mt-3 space-y-2 rounded-xl border border-primary/25 bg-card p-3 text-[11px]"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="rounded-full bg-primary/10 px-2 py-0.5 font-mono text-[10px] font-bold text-primary">
          Step {card.stepNumber}/{card.totalSteps}
        </span>
        {card.helperText ? (
          <span className="truncate text-[10px] text-muted-foreground">{card.helperText}</span>
        ) : null}
      </div>

      {/* Interactive A / B / C / D Multiple-Choice Options */}
      <div className="grid gap-1.5">
        {card.options.map((opt) => (
          <button
            key={opt.key}
            type="button"
            disabled={disabled}
            data-testid={`lakshmi-option-${opt.key}`}
            onClick={() => handleOptionClick(opt)}
            className="flex items-start gap-2 rounded-lg border border-border bg-panel/50 px-2.5 py-2 text-left transition-colors hover:border-primary/45 hover:bg-accent/50 focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring disabled:opacity-50"
          >
            <span className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full border border-primary/40 bg-primary/10 font-mono text-[10px] font-bold text-primary">
              {opt.key}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold text-foreground">{opt.label}</span>
              {opt.sublabel ? (
                <span className="block text-[10px] text-muted-foreground">{opt.sublabel}</span>
              ) : null}
            </span>
          </button>
        ))}
      </div>

      {/* Fill-in-the-Blank Custom Input Strip (Always visible for fast typing, auto-focused when D is clicked) */}
      <form
        onSubmit={handleCustomSubmit}
        data-testid={`lakshmi-fill-blank-${card.kind}`}
        className={cn(
          "space-y-2 rounded-lg border p-2.5 transition-colors",
          showCustom ? "border-primary bg-primary/[0.04]" : "border-border/60 bg-muted/20",
        )}
      >
        {card.kind === "capital" ? (
          <div className="grid grid-cols-2 gap-2">
            <input
              ref={customInputRef}
              type="number"
              min={1000}
              step={500}
              value={customAmount}
              onChange={(e) => setCustomAmount(e.target.value)}
              placeholder={langConfig.ui.amountPlaceholder}
              aria-label={langConfig.ui.amountPlaceholder}
              disabled={disabled}
              className="rounded-md border bg-background px-2 py-1.5 text-[11px] text-foreground placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            />
            <input
              type="number"
              min={1}
              max={100}
              value={customPortfolioPct}
              onChange={(e) => setCustomPortfolioPct(e.target.value)}
              placeholder={langConfig.ui.portfolioSharePlaceholder}
              aria-label={langConfig.ui.portfolioSharePlaceholder}
              disabled={disabled}
              className="rounded-md border bg-background px-2 py-1.5 text-[11px] text-foreground placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
        ) : null}

        {card.kind === "risk-split" ? (
          <div className="space-y-1.5">
            <div className="grid grid-cols-3 gap-1.5">
              <label className="space-y-0.5">
                <span className="block text-[9.5px] font-semibold text-primary">Aggressive %</span>
                <input
                  ref={customInputRef}
                  type="number"
                  min={0}
                  max={100}
                  value={customAgg}
                  onChange={(e) => setCustomAgg(e.target.value)}
                  aria-label="Aggressive percentage"
                  disabled={disabled}
                  className="w-full rounded-md border bg-background px-2 py-1 font-mono text-[11px] text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                />
              </label>
              <label className="space-y-0.5">
                <span className="block text-[9.5px] font-semibold text-warning">Moderate %</span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={customMod}
                  onChange={(e) => setCustomMod(e.target.value)}
                  aria-label="Moderate percentage"
                  disabled={disabled}
                  className="w-full rounded-md border bg-background px-2 py-1 font-mono text-[11px] text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                />
              </label>
              <div className="space-y-0.5">
                <span className="block text-[9.5px] font-semibold text-positive">
                  Safe % ({langConfig.ui.autoComputedLabel})
                </span>
                <div
                  data-testid="lakshmi-auto-safe-pct"
                  className="rounded-md border border-positive/30 bg-positive-soft px-2 py-1 font-mono text-[11px] font-bold text-positive tabular-nums"
                >
                  {autoSafe}%
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {card.kind === "horizon-return" ? (
          <div className="grid grid-cols-2 gap-2">
            <input
              ref={customInputRef}
              type="text"
              value={customHorizon}
              onChange={(e) => setCustomHorizon(e.target.value)}
              placeholder={langConfig.ui.horizonPlaceholder}
              aria-label={langConfig.ui.horizonPlaceholder}
              disabled={disabled}
              className="rounded-md border bg-background px-2 py-1.5 text-[11px] text-foreground placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            />
            <input
              type="text"
              value={customReturn}
              onChange={(e) => setCustomReturn(e.target.value)}
              placeholder={langConfig.ui.targetReturnPlaceholder}
              aria-label={langConfig.ui.targetReturnPlaceholder}
              disabled={disabled}
              className="rounded-md border bg-background px-2 py-1.5 text-[11px] text-foreground placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
        ) : null}

        <button
          type="submit"
          disabled={disabled}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-primary px-2.5 py-1.5 text-[11px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
        >
          <span>{langConfig.ui.customSubmitLabel}</span>
          <ArrowUpRight className="size-3" aria-hidden />
        </button>
      </form>
    </div>
  );
}

/** Renders simple inline **bold** segments safely without dangerouslySetInnerHTML. */
function FormattedMessageText({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <div className="space-y-1.5 leading-relaxed">
      {lines.map((line, lineIdx) => {
        if (!line.trim()) return <div key={lineIdx} className="h-1" />;
        const parts = line.split(/(\*\*[^*]+\*\*)/g);
        return (
          <p key={lineIdx} className="break-words">
            {parts.map((part, pIdx) => {
              if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
                return (
                  <strong key={pIdx} className="font-semibold text-foreground">
                    {part.slice(2, -2)}
                  </strong>
                );
              }
              return <span key={pIdx}>{part}</span>;
            })}
          </p>
        );
      })}
    </div>
  );
}

/** Rich per-stock card inside the smallcase-style portfolio basket. */
function BasketStockCard({
  item,
  langConfig,
  onSelect,
}: {
  item: LakshmiBasketStock;
  langConfig: LakshmiLanguage;
  onSelect: (ticker: string) => void;
}) {
  const style = BUCKET_STYLES[item.bucket];
  const topHolders =
    item.ownership.topFunds.length > 0 ? item.ownership.topFunds : item.ownership.topInstitutions;

  return (
    <div
      data-testid="lakshmi-basket-stock-card"
      className={cn("rounded-xl border bg-card p-3 text-[11px]", style.border)}
    >
      {/* 1. Clickable Stock Header + Exact Rupee Allocation & % Weight */}
      <div className="flex items-start justify-between gap-2">
        <button
          type="button"
          data-testid={`lakshmi-basket-open-${item.ticker}`}
          onClick={() => onSelect(item.ticker)}
          className="group min-w-0 rounded-sm text-left focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
        >
          <p className="flex items-center gap-1 font-bold text-foreground group-hover:text-primary">
            <span className="truncate">{item.name}</span>
            <ArrowUpRight className="size-3 shrink-0 text-primary transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
          </p>
          <p className="mt-0.5 text-[10px] text-muted-foreground tabular-nums">
            <span translate="no" className="font-mono font-semibold text-foreground">{item.ticker}</span> · {item.sector} · ₹
            {item.price.toLocaleString("en-IN")}
          </p>
        </button>

        <div className="shrink-0 text-right font-mono tabular-nums">
          <p className="font-bold text-foreground">₹{item.allocationInr.toLocaleString("en-IN")}</p>
          <p className="text-[10px] text-muted-foreground">
            {item.portfolioWeightPct.toFixed(1)}% basket ({item.bucketWeightPct.toFixed(0)}% bucket)
          </p>
        </div>
      </div>

      {/* 2. Plain-Language Growth Drivers */}
      <div className="mt-2.5 rounded-lg bg-muted/35 p-2">
        <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          <TrendingUp className="size-3 text-primary" aria-hidden />
          {langConfig.ui.growthDriversHeading}
        </p>
        <p className="mt-1 leading-relaxed text-foreground/90">{item.growthDrivers}</p>
      </div>

      {/* 3. Positives (Pros) & Watchouts (Cons) */}
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        <div className="rounded-lg border border-positive/20 bg-positive-soft/35 p-2">
          <p className="flex items-center gap-1 text-[10px] font-semibold text-positive">
            <CheckCircle2 className="size-3" aria-hidden />
            {langConfig.ui.prosHeading}
          </p>
          <ul className="mt-1 space-y-1 text-[10.5px] leading-snug text-foreground/90">
            {item.pros.map((p, idx) => (
              <li key={idx}>• {p}</li>
            ))}
          </ul>
        </div>

        <div className="rounded-lg border border-negative/20 bg-negative-soft/35 p-2">
          <p className="flex items-center gap-1 text-[10px] font-semibold text-negative">
            <AlertTriangle className="size-3" aria-hidden />
            {langConfig.ui.consHeading}
          </p>
          <ul className="mt-1 space-y-1 text-[10.5px] leading-snug text-foreground/90">
            {item.cons.map((c, idx) => (
              <li key={idx}>• {c}</li>
            ))}
          </ul>
        </div>
      </div>

      {/* 4. Mutual Fund & Institutional Ownership Snapshot */}
      <div className="mt-2 rounded-lg border border-border/60 bg-muted/20 p-2">
        <div className="flex flex-wrap items-center justify-between gap-1">
          <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            <Building2 className="size-3 text-primary" aria-hidden />
            {langConfig.ui.mfHoldingsHeading}
          </p>
          {item.ownership.institutionsPctHeld !== undefined ? (
            <span className="rounded-full bg-primary/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-primary">
              Inst. {item.ownership.institutionsPctHeld.toFixed(1)}%
            </span>
          ) : null}
        </div>
        {topHolders.length > 0 ? (
          <p className="mt-1 text-[10.5px] text-foreground/90">
            {topHolders
              .map((h) => `${h.name}${h.pctHeld !== undefined ? ` (${h.pctHeld.toFixed(2)}%)` : ""}`)
              .join(" · ")}
          </p>
        ) : null}
        <p className="mt-1 text-[10px] leading-snug text-muted-foreground">
          {item.ownership.aumDisclosureNote}
        </p>
      </div>

      {/* 5. Educational Entry Zone, 12–18M Target & GTT Trailing Stop-Loss Plan */}
      <div className="mt-2 rounded-lg border border-primary/20 bg-primary/[0.04] p-2">
        <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-primary">
          <Target className="size-3" aria-hidden />
          {langConfig.ui.gttPlanHeading}
        </p>
        <div className="mt-1.5 grid grid-cols-3 gap-1.5 font-mono text-[10px] tabular-nums">
          <div className="rounded-md border border-border/60 bg-card px-1.5 py-1">
            <span className="block font-sans text-[9px] text-muted-foreground">
              {langConfig.ui.entryZoneLabel}
            </span>
            <strong className="text-foreground">
              ₹{item.gttPlan.entryZoneLow.toLocaleString("en-IN")}–₹{item.gttPlan.entryZoneHigh.toLocaleString("en-IN")}
            </strong>
          </div>
          <div className="rounded-md border border-border/60 bg-card px-1.5 py-1">
            <span className="block font-sans text-[9px] text-muted-foreground">
              {langConfig.ui.targetRangeLabel}
            </span>
            <strong className="text-positive">
              ₹{item.gttPlan.target12To18MLow.toLocaleString("en-IN")}–₹{item.gttPlan.target12To18MHigh.toLocaleString("en-IN")}
            </strong>
          </div>
          <div className="rounded-md border border-border/60 bg-card px-1.5 py-1">
            <span className="block font-sans text-[9px] text-muted-foreground">
              {langConfig.ui.gttStopLabel}
            </span>
            <strong className="text-negative">
              ₹{item.gttPlan.initialGttTriggerPrice.toLocaleString("en-IN")} ({item.gttPlan.trailingStopPctMin}–{item.gttPlan.trailingStopPctMax}%)
            </strong>
          </div>
        </div>
        <p className="mt-1.5 text-[10px] leading-snug text-foreground/90">
          {item.gttPlan.stepUpRule}
        </p>
        <p className="mt-1 flex items-start gap-1 text-[10px] leading-snug text-muted-foreground">
          <ShieldAlert className="mt-0.5 size-3 shrink-0 text-warning" aria-hidden />
          <span>{item.gttPlan.whyNotTightStopNote}</span>
        </p>
      </div>
    </div>
  );
}

/** Smallcase-style Diversified Multi-Bucket Portfolio Basket Summary + Stock Cards. */
function PortfolioBasketView({
  basket,
  langConfig,
  onSelectStock,
}: {
  basket: LakshmiPortfolioBasket;
  langConfig: LakshmiLanguage;
  onSelectStock: (ticker: string) => void;
}) {
  return (
    <div
      data-testid="lakshmi-basket-summary"
      className="mt-3 space-y-3 border-t border-border/70 pt-3"
    >
      {/* Smallcase-style Header Card */}
      <div className="rounded-xl border border-primary/25 bg-card p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Briefcase className="size-3.5 text-primary" aria-hidden />
            <span className="text-xs font-bold text-foreground">{langConfig.ui.basketTitle}</span>
          </div>
          <span className="rounded-full bg-primary/10 px-2 py-0.5 font-mono text-[11px] font-bold text-primary tabular-nums">
            ₹{basket.totalInvestmentInr.toLocaleString("en-IN")}
          </span>
        </div>

        <p className="mt-1 text-[10px] text-muted-foreground">
          {basket.horizonLabel}
          {basket.portfolioSharePct ? ` · ${basket.portfolioSharePct}% of portfolio` : ""}
          {" · "}
          {basket.sourceLabel}
        </p>

        {/* Visual Multi-Bucket Allocation Bar */}
        <div className="mt-2.5 flex h-2 w-full overflow-hidden rounded-full bg-muted">
          {basket.buckets.map((b) => (
            <div
              key={b.id}
              className={cn("h-full", BUCKET_STYLES[b.id].bar)}
              style={{ width: `${Math.max(4, b.weightPct)}%` }}
              title={`${langConfig.ui.bucketLabels[b.id]}: ₹${b.budgetInr.toLocaleString("en-IN")} (${b.weightPct}%)`}
            />
          ))}
        </div>

        <div className="mt-2 flex flex-wrap gap-1.5">
          {basket.buckets.map((b) => (
            <span
              key={b.id}
              className={cn(
                "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-semibold",
                BUCKET_STYLES[b.id].badge,
              )}
            >
              <span>{langConfig.ui.bucketLabels[b.id]}</span>
              <span className="font-mono">
                ₹{b.budgetInr.toLocaleString("en-IN")} ({b.weightPct.toFixed(0)}%)
              </span>
            </span>
          ))}
        </div>
      </div>

      {/* Per-Bucket Diversified Stock Cards (2–3 Distinct Stocks Per Bucket) */}
      {basket.buckets.map((b) => (
        <div key={b.id} className="space-y-2">
          <div className="flex items-center justify-between gap-2 px-0.5">
            <span
              className={cn(
                "inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-semibold",
                BUCKET_STYLES[b.id].badge,
              )}
            >
              {langConfig.ui.bucketLabels[b.id]}
            </span>
            <span className="font-mono text-[10px] text-muted-foreground">
              {b.stocks.length} stocks · ₹{b.budgetInr.toLocaleString("en-IN")}
            </span>
          </div>

          {b.stocks.map((stockItem) => (
            <BasketStockCard
              key={stockItem.ticker}
              item={stockItem}
              langConfig={langConfig}
              onSelect={onSelectStock}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export function AskLakshmi({
  bundle,
  persona = "balanced",
  onSelectStock,
}: {
  bundle: StockBundle;
  persona?: InvestorPersona | undefined;
  onSelectStock?: ((ticker: string) => void) | undefined;
}) {
  const [open, setOpen] = useState(false);
  const [scopeMode, setScopeMode] = useState<LakshmiScopeMode>("stock-only");
  const [language, setLanguage] = useState<LakshmiLanguageCode>(DEFAULT_LAKSHMI_LANGUAGE);
  const [mode, setMode] = useState<InferenceMode>("cloud");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [advisorProfile, setAdvisorProfile] = useState<AdvisorProfile>({});
  const [investorProfile, setInvestorProfile] = useState<InvestorGoalProfile>({});
  const [liveTraceSteps, setLiveTraceSteps] = useState<LakshmiTraceStep[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);

  // Tier 2 Offline WebGPU state
  const [localStatus, setLocalStatus] = useState<"idle" | "loading" | "ready" | "unsupported" | "error">("idle");
  const [localProgress, setLocalProgress] = useState(0);
  const [localProgressText, setLocalProgressText] = useState("");
  const [localModelName, setLocalModelName] = useState<string>(PREFERRED_LOCAL_MODELS[0]);
  const [modeNotice, setModeNotice] = useState<string | null>(null);
  const localEngineRef = useRef<WebLlmEngineLike | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  const activeLanguages = useMemo(() => getActiveLakshmiLanguages(), []);
  const langConfig = useMemo(() => getLakshmiLanguage(language), [language]);
  const stockContext = useMemo(
    () => serializeLakshmiContext(bundle, persona),
    [bundle, persona],
  );
  const activeStockMeta = useMemo<ActiveStockMeta>(
    () => ({
      ticker: stockContext.ticker,
      companyName: stockContext.companyName,
      aliases: stockContext.aliases,
    }),
    [stockContext.ticker, stockContext.companyName, stockContext.aliases],
  );
  const savedProfileSummary = useMemo(
    () => formatCapturedProfileSummary(advisorProfile, language),
    [advisorProfile, language],
  );
  const starterChips = useMemo(
    () => buildLakshmiStarterChips(stockContext, language, scopeMode),
    [stockContext, language, scopeMode],
  );

  // Listen for desktop header launcher ("stocksense:open-lakshmi")
  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener("stocksense:open-lakshmi", onOpen);
    return () => window.removeEventListener("stocksense:open-lakshmi", onOpen);
  }, []);

  // Close drawer on Escape key
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  // Auto-scroll to latest message
  useEffect(() => {
    if (!open) return;
    scrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending, open]);

  const initLocalWebGpuModel = async (): Promise<WebLlmEngineLike | null> => {
    if (localEngineRef.current) {
      setLocalStatus("ready");
      return localEngineRef.current;
    }

    const hasWebGpu =
      typeof navigator !== "undefined" &&
      "gpu" in navigator &&
      Boolean((navigator as unknown as { gpu?: unknown }).gpu);

    if (!hasWebGpu) {
      setLocalStatus("unsupported");
      setMode("cloud");
      setModeNotice(langConfig.ui.webgpuUnsupported);
      return null;
    }

    setLocalStatus("loading");
    setLocalProgress(0);
    setLocalProgressText(langConfig.ui.localDownloadHeading);
    setModeNotice(null);

    try {
      if (import.meta.env.SSR) return null;
      const webllm = await import("@mlc-ai/web-llm");
      const availableIds = new Set(
        (webllm.prebuiltAppConfig?.model_list ?? []).map((m) => m.model_id),
      );
      const selectedModel =
        PREFERRED_LOCAL_MODELS.find((id) => availableIds.has(id)) ??
        webllm.prebuiltAppConfig?.model_list?.[0]?.model_id ??
        PREFERRED_LOCAL_MODELS[0];

      setLocalModelName(selectedModel);

      const engine = await webllm.CreateMLCEngine(selectedModel, {
        initProgressCallback: (report) => {
          const pct = Math.max(0, Math.min(100, Math.round((report.progress ?? 0) * 100)));
          setLocalProgress(pct);
          if (report.text) setLocalProgressText(report.text);
        },
      });

      localEngineRef.current = engine as unknown as WebLlmEngineLike;
      setLocalStatus("ready");
      setLocalProgress(100);
      return localEngineRef.current;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to initialize WebGPU engine.";
      setLocalStatus("error");
      setMode("cloud");
      setModeNotice(`Offline WebGPU unavailable (${msg}). Switched back to Fast Cloud mode.`);
      return null;
    }
  };

  const handleModeSwitch = (nextMode: InferenceMode) => {
    setModeNotice(null);
    if (nextMode === "cloud") {
      setMode("cloud");
      return;
    }
    setMode("local");
    void initLocalWebGpuModel();
  };

  const handleSelectRecommendedStock = (ticker: string) => {
    if (onSelectStock) {
      onSelectStock(ticker);
    }
    // Close drawer automatically on mobile viewports so the user immediately sees the loaded stock dashboard
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setOpen(false);
    }
  };

  const handleSwitchModeAndRetry = (mismatch: LakshmiScopeMismatch) => {
    setScopeMode(mismatch.targetMode);
    void handleSend(mismatch.originalQuestion, mismatch.targetMode);
  };

  const handleSend = async (
    rawQuestion?: string,
    overrideMode?: LakshmiScopeMode,
    profilePatch?: Partial<AdvisorProfile>,
  ) => {
    const question = (rawQuestion ?? input).trim();
    if (!question || sending) return;

    const effectiveMode: LakshmiScopeMode = overrideMode ?? scopeMode;
    const scopeTag = effectiveMode === "stock-only" ? stockContext.ticker : "All NSE/BSE";

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: question,
      scopeTag,
    };

    // Pass full multi-turn conversation history so Lakshmi never loses context across turns or language switches
    const fullHistoryTurns: LakshmiChatTurn[] = messages.map((m) => ({
      role: m.role,
      content: m.content,
    }));

    setMessages((prev) => [...prev, userMsg]);
    if (rawQuestion === undefined) setInput("");

    // 1. Real-Time Intent & Scope-Mismatch Guardrail (Case A & Case B)
    const mentionedTicker = findMentionedKnownTicker(
      question,
      effectiveMode === "stock-only" ? activeStockMeta : undefined,
    );
    const mismatch = detectScopeMismatch({
      question,
      mode: effectiveMode,
      activeStock: effectiveMode === "stock-only" ? activeStockMeta : undefined,
      mentionedOtherTicker: mentionedTicker,
    });

    if (mismatch) {
      const guarded = buildScopeMismatchReply(
        mismatch,
        language,
        effectiveMode === "stock-only" ? activeStockMeta : undefined,
      );
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now() + 1}`,
          role: "assistant",
          content: guarded.answer,
          engineLabel: "Scope Guardrail",
          scopeTag,
          scopeMismatch: guarded.scopeMismatch,
        },
      ]);
      return;
    }

    // Merge any structured discovery-card patch + free-text extraction into persistent AdvisorProfile
    const patchedBase: AdvisorProfile = {
      ...advisorProfile,
      ...(profilePatch ?? {}),
    };
    const nextAdvisorProfile = extractAdvisorProfile(question, patchedBase);
    const nextGoalProfile: InvestorGoalProfile = {
      ...extractInvestorGoalProfile(question, investorProfile),
      ...advisorProfileToGoalProfile(nextAdvisorProfile),
    };
    setAdvisorProfile(nextAdvisorProfile);
    setInvestorProfile(nextGoalProfile);
    setSending(true);

    const profileTraceLabel = formatCapturedProfileSummary(nextAdvisorProfile, "en");
    const initialLiveSteps: LakshmiTraceStep[] = [
      {
        id: "live-profile",
        label:
          effectiveMode === "stock-only"
            ? `Inspecting ${stockContext.ticker} on-screen metrics & 5Y P&L forecast`
            : "Updating persistent investor profile & checking NSE/BSE screener",
        detail:
          profileTraceLabel ??
          (effectiveMode === "stock-only"
            ? `${stockContext.companyName} (${stockContext.ticker}) · ${stockContext.metrics.length} live ratios`
            : "Preparing Wealth Manager consultation across NSE/BSE equities"),
        status: "running",
      },
    ];
    setLiveTraceSteps(initialLiveSteps);

    try {
      // Strict Scope Isolation:
      // - In "stock-only" (Stock Analyst) mode: ONLY use active stockContext; NEVER call market screeners or baskets.
      // - In "all-stocks" (Wealth Manager) mode: NEVER inject background stockContext; run market screeners / baskets / explicitly named lookups only.
      let namedStockContext: LakshmiStockContext | undefined;
      let portfolioBasket: LakshmiPortfolioBasket | undefined;
      let screenedStocks: LakshmiRecommendedStock[] | undefined;

      if (effectiveMode === "all-stocks") {
        const parsedFromTurn = extractInvestorGoalProfile(question);
        const explicitOneShotBasket =
          Boolean(parsedFromTurn.bucketSplit) ||
          (isBasketBuilderRequest(question, parsedFromTurn) &&
            Boolean(nextAdvisorProfile.deployableAmountInr && nextAdvisorProfile.riskSplit));
        const profileCompleteReady =
          isAdvisorProfileComplete(nextAdvisorProfile, "all-stocks") &&
          Boolean(nextAdvisorProfile.deployableAmountInr && nextAdvisorProfile.riskSplit);

        if (profileCompleteReady || explicitOneShotBasket) {
          const totalBudget = nextAdvisorProfile.deployableAmountInr ?? nextGoalProfile.totalAmountInr ?? 30_000;
          const buckets = nextAdvisorProfile.riskSplit
            ? riskSplitToRupeeBuckets(totalBudget, nextAdvisorProfile.riskSplit)
            : (nextGoalProfile.bucketSplit ??
              computeDefaultBucketSplit(
                totalBudget,
                nextGoalProfile.riskComfort,
                nextGoalProfile.drawdownTolerancePct,
              ));

          setLiveTraceSteps([
            {
              id: "live-profile",
              label: "Locked persistent investor profile",
              detail:
                profileTraceLabel ??
                `₹${totalBudget.toLocaleString("en-IN")} across Safe/Moderate/Aggressive buckets`,
              status: "done",
            },
            {
              id: "live-screen",
              label: "Querying Yahoo Finance India Screener & Supabase cache",
              detail: "Screening sector-uncorrelated NSE stocks + live quotes & MF holdings...",
              status: "running",
            },
          ]);

          try {
            portfolioBasket = await liveScreenStocks({
              buckets,
              totalBudgetInr: totalBudget,
              portfolioSharePct: nextAdvisorProfile.portfolioSharePct ?? nextGoalProfile.portfolioSharePct,
              horizon: nextGoalProfile.horizon,
              horizonLabel: nextAdvisorProfile.horizonYears ?? nextGoalProfile.horizonLabel,
              drawdownTolerancePct:
                nextAdvisorProfile.drawdownTolerancePct ?? nextGoalProfile.drawdownTolerancePct,
              targetReturnPct: nextGoalProfile.targetReturnPct,
              language,
            });
          } catch {
            // Non-blocking
          }
        }

        const discovery = detectDiscoveryIntent(question);
        if (!portfolioBasket && discovery.wantsDiscovery) {
          setLiveTraceSteps([
            {
              id: "live-screen",
              label: "Screening NSE/BSE market universe",
              detail: `Filtering by ${discovery.sectorHint ?? "all sectors"} · ${discovery.styleHint ?? "balanced"} style`,
              status: "running",
            },
          ]);
          try {
            screenedStocks = await screenMarketStocks({
              query: question,
              sectorHint: discovery.sectorHint,
              styleHint: discovery.styleHint,
              riskHint: discovery.riskHint,
              language,
            });
          } catch {
            // Non-blocking
          }
        }

        // If user explicitly named a company (e.g. "How is TCS?") in Wealth Manager mode, fetch ONLY that named company
        if (!portfolioBasket && !screenedStocks && mentionedTicker) {
          try {
            const namedBundle = await getStockBundle(mentionedTicker);
            namedStockContext = serializeLakshmiContext(namedBundle, persona);
          } catch {
            // Non-blocking
          }
        }
      }

      const isolatedStockContext = effectiveMode === "stock-only" ? stockContext : undefined;

      // 2. Tier 2: Offline Local (~2 GB WebGPU) when selected and initialized
      if (mode === "local") {
        const engine = localEngineRef.current ?? (await initLocalWebGpuModel());
        if (engine) {
          try {
            const systemPrompt = buildLakshmiSystemPrompt(isolatedStockContext, language, {
              mode: effectiveMode,
              advisorProfile: nextAdvisorProfile,
              investorProfile: nextGoalProfile,
              compareContext: namedStockContext,
              screenedStocks,
              portfolioBasket,
            });
            const localMeta = generateDeterministicLakshmiReply(
              question,
              isolatedStockContext,
              language,
              {
                mode: effectiveMode,
                activeStockMeta: effectiveMode === "stock-only" ? activeStockMeta : undefined,
                mentionedOtherTicker: mentionedTicker,
                advisorProfile: nextAdvisorProfile,
                investorProfile: nextGoalProfile,
                compareContext: namedStockContext,
                screenedStocks,
                portfolioBasket,
              },
            );
            const completion = await engine.chat.completions.create({
              messages: [
                { role: "system", content: systemPrompt },
                ...fullHistoryTurns.slice(-16),
                { role: "user", content: question },
              ],
              temperature: 0.35,
              max_tokens: 520,
            });
            const localAnswer = completion.choices?.[0]?.message?.content?.trim();
            if (localAnswer) {
              setMessages((prev) => [
                ...prev,
                {
                  id: `a-${Date.now()}`,
                  role: "assistant",
                  content: localAnswer,
                  engineLabel: `Offline WebGPU · ${localModelName.split("-q4")[0] ?? "Local LLM"}`,
                  scopeTag,
                  quickReplies: localMeta.quickReplies,
                  discoveryCard: localMeta.discoveryCard,
                  recommendedStocks: localMeta.recommendedStocks,
                  portfolioBasket: localMeta.portfolioBasket,
                  researchTrace: localMeta.researchTrace,
                  scopeMismatch: localMeta.scopeMismatch,
                },
              ]);
              return;
            }
          } catch {
            setModeNotice("Local WebGPU reply failed — answered via Fast Cloud fallback.");
          }
        }
      }

      // 3. Tier 1: Fast Cloud / Private Wealth Guide Engine (always receives FULL messages history + persistent advisorProfile!)
      const res = await askLakshmi({
        question,
        language,
        mode: effectiveMode,
        stockContext: isolatedStockContext,
        activeStockMeta: effectiveMode === "stock-only" ? activeStockMeta : undefined,
        mentionedOtherTicker: mentionedTicker,
        history: fullHistoryTurns,
        advisorProfile: nextAdvisorProfile,
        investorProfile: nextGoalProfile,
        compareContext: namedStockContext,
        screenedStocks,
        portfolioBasket,
      });

      if (res.updatedAdvisorProfile) {
        setAdvisorProfile(res.updatedAdvisorProfile);
      }
      if (res.updatedProfile) {
        setInvestorProfile(res.updatedProfile);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: res.answer,
          engineLabel: res.modelLabel,
          scopeTag,
          quickReplies: res.quickReplies,
          discoveryCard: res.discoveryCard,
          recommendedStocks: res.recommendedStocks,
          portfolioBasket: res.portfolioBasket,
          researchTrace: res.researchTrace,
          scopeMismatch: res.scopeMismatch,
        },
      ]);
    } finally {
      setLiveTraceSteps([]);
      setSending(false);
    }
  };

  return (
    <>
      {/* Floating Trigger Button (mobile only on live screen; desktop opens from sticky header to avoid occluding data) */}
      <button
        type="button"
        data-testid="ask-lakshmi-trigger"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="fixed bottom-4 right-4 z-40 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-primary/30 bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground shadow-sm transition-[transform,background-color] duration-150 hover:scale-[1.02] hover:bg-primary/92 focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring sm:hidden"
      >
        <Sparkles className="size-4" strokeWidth={1.75} aria-hidden="true" />
        <span>Ask Lakshmi</span>
        <span translate="no" className="rounded-full bg-primary-foreground/20 px-2 py-0.5 font-mono text-[11px]">
          {stockContext.ticker}
        </span>
      </button>

      {/* Backdrop */}
      {open ? (
        <div
          aria-hidden="true"
          onClick={() => setOpen(false)}
          className="animate-in fade-in fixed inset-0 z-40 bg-foreground/25 backdrop-blur-[1px] duration-200"
        />
      ) : null}

      {/* Slide-Over Copilot Drawer */}
      {open ? (
        <aside
          role="dialog"
          aria-modal="true"
          aria-label="Ask Lakshmi wealth guide"
          data-testid="ask-lakshmi-drawer"
          className="animate-in slide-in-from-right fixed inset-y-0 right-0 z-50 flex w-full max-w-lg flex-col overscroll-contain border-l border-border bg-card text-foreground shadow-md duration-200 ease-out"
        >
          {/* Drawer Header */}
          <div className="border-b bg-card px-4 py-3.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                    <Sparkles className="size-4" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <h2 className="truncate text-sm font-bold tracking-tight">{langConfig.ui.title}</h2>
                    <p className="truncate text-[11px] text-muted-foreground">
                      {langConfig.ui.subtitle}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                {messages.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMessages([]);
                      setAdvisorProfile({});
                      setInvestorProfile({});
                    }}
                    title={langConfig.ui.clearLabel}
                    aria-label={langConfig.ui.clearLabel}
                    className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
                  >
                    <RotateCcw className="size-3.5" aria-hidden="true" />
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close Ask Lakshmi"
                  className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Prominent Two-Mode Scope Switcher (Stock Analyst vs. Wealth Manager) */}
            <div className="mt-3 space-y-2">
              <div
                className="grid grid-cols-2 gap-1 rounded-xl border border-primary/25 bg-panel p-1 text-xs"
                role="group"
                aria-label="Lakshmi analysis mode"
                data-testid="lakshmi-scope-switcher"
              >
                <button
                  type="button"
                  aria-pressed={scopeMode === "stock-only"}
                  onClick={() => setScopeMode("stock-only")}
                  className={cn(
                    "inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 font-semibold transition-colors focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring",
                    scopeMode === "stock-only"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <LineChart className="size-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{langConfig.ui.stockAnalystModeLabel}</span>
                </button>
                <button
                  type="button"
                  aria-pressed={scopeMode === "all-stocks"}
                  onClick={() => setScopeMode("all-stocks")}
                  className={cn(
                    "inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 font-semibold transition-colors focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring",
                    scopeMode === "all-stocks"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Briefcase className="size-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{langConfig.ui.wealthManagerModeLabel}</span>
                </button>
              </div>

              {/* Active Scope Indicator Badge + Language Switcher */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  data-testid="lakshmi-scope-badge"
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                    scopeMode === "stock-only"
                      ? "border-primary/30 bg-primary/10 text-primary"
                      : "border-positive/30 bg-positive-soft text-positive",
                  )}
                >
                  <span
                    className={cn(
                      "size-1.5 rounded-full",
                      scopeMode === "stock-only" ? "bg-primary" : "bg-positive",
                    )}
                    aria-hidden
                  />
                  <span className="truncate">
                    {scopeMode === "stock-only"
                      ? langConfig.ui.analyzingStockBadge(stockContext.ticker)
                      : langConfig.ui.wealthManagerScopeBadge}
                  </span>
                </span>

                <div
                  className="inline-flex items-center gap-1 rounded-lg border bg-muted/60 p-0.5 text-[11px]"
                  role="group"
                  aria-label="Response language"
                  data-testid="lakshmi-language-switcher"
                >
                  <Globe className="ml-1.5 mr-0.5 size-3 text-muted-foreground" aria-hidden />
                  {activeLanguages.map((lang) => {
                    const selected = lang.code === language;
                    return (
                      <button
                        key={lang.code}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setLanguage(lang.code)}
                        className={cn(
                          "rounded-md px-2 py-1 font-semibold transition-colors",
                          selected
                            ? "bg-card text-foreground shadow-xs"
                            : "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        {lang.nativeLabel}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Two-Tier Inference Mode Switch (Fast Cloud vs Offline Local ~2 GB WebGPU) */}
            <div
              className="mt-2.5 grid grid-cols-2 gap-1 rounded-lg border bg-muted/50 p-1 text-[11px]"
              role="group"
              aria-label="Inference mode"
              data-testid="lakshmi-mode-switcher"
            >
              <button
                type="button"
                aria-pressed={mode === "cloud"}
                onClick={() => handleModeSwitch("cloud")}
                className={cn(
                  "inline-flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 font-semibold transition-colors",
                  mode === "cloud"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Cloud className="size-3.5 text-primary" aria-hidden />
                <span className="truncate">{langConfig.ui.cloudModeLabel}</span>
              </button>
              <button
                type="button"
                aria-pressed={mode === "local"}
                onClick={() => handleModeSwitch("local")}
                className={cn(
                  "inline-flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 font-semibold transition-colors",
                  mode === "local"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Cpu className="size-3.5 text-primary" aria-hidden />
                <span className="truncate">{langConfig.ui.localModeLabel}</span>
              </button>
            </div>

            {/* Local WebGPU Download Progress / Status */}
            {mode === "local" && localStatus === "loading" ? (
              <div
                data-testid="lakshmi-webgpu-progress"
                className="mt-2.5 rounded-lg border border-primary/25 bg-primary/5 p-2.5 text-[11px]"
              >
                <div className="flex items-center justify-between gap-2 font-medium text-foreground">
                  <span className="truncate">{localModelName}</span>
                  <span className="font-mono">{localProgress}%</span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary transition-[width] duration-300"
                    style={{ width: `${localProgress}%` }}
                  />
                </div>
                <p className="mt-1 truncate text-[10px] text-muted-foreground">{localProgressText}</p>
              </div>
            ) : null}

            {mode === "local" && localStatus === "ready" ? (
              <p className="mt-2 text-[11px] font-medium text-positive">
                ✓ {langConfig.ui.localReadyLabel}
              </p>
            ) : null}

            {modeNotice ? (
              <p
                data-testid="lakshmi-mode-notice"
                aria-live="polite"
                className="mt-2 rounded-md border border-warning-border bg-warning-soft px-2.5 py-1.5 text-[11px] text-warning"
              >
                {modeNotice}
              </p>
            ) : null}
          </div>

          {/* Wealth Guide & SEBI Strip */}
          <div className="flex items-center gap-1.5 border-b bg-muted/35 px-4 py-1.5 text-[11px] text-muted-foreground">
            <ShieldCheck className="size-3.5 shrink-0 text-positive" aria-hidden />
            <span className="truncate">{langConfig.ui.sebiBadge}</span>
          </div>

          {/* Persistent Captured AdvisorProfile Pill Bar (Remembers answers across turns & language switches) */}
          {savedProfileSummary ? (
            <div
              data-testid="lakshmi-saved-profile"
              className="flex items-center gap-1.5 border-b border-primary/15 bg-primary/[0.04] px-4 py-1.5 text-[10.5px] text-foreground"
            >
              <UserCheck className="size-3.5 shrink-0 text-primary" aria-hidden />
              <span className="shrink-0 font-semibold text-primary">
                {langConfig.ui.capturedProfileHeading}:
              </span>
              <span className="truncate font-medium">{savedProfileSummary}</span>
            </div>
          ) : null}

          {/* Conversation Body */}
          <div className="flex-1 space-y-3.5 overflow-y-auto overscroll-contain px-4 py-4">
            {/* Localized Mode-Aware Welcome Bubble */}
            <div
              data-testid="lakshmi-welcome"
              className="rounded-2xl rounded-tl-sm border bg-muted/30 p-3.5 text-xs leading-relaxed text-foreground"
            >
              <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-primary">
                <MessageSquareText className="size-3.5" aria-hidden />
                <span>Lakshmi</span>
                <span className="rounded-full bg-primary/10 px-2 py-0.5 font-mono text-[10px]">
                  {scopeMode === "stock-only"
                    ? stockContext.ticker
                    : langConfig.ui.wealthManagerModeLabel}
                </span>
              </div>
              <FormattedMessageText
                text={
                  scopeMode === "stock-only"
                    ? langConfig.ui.stockAnalystWelcome(
                        stockContext.companyName,
                        stockContext.ticker,
                      )
                    : langConfig.ui.wealthManagerWelcome
                }
              />
            </div>

            {/* Dynamic Smart Starter Chips */}
            <div data-testid="lakshmi-starter-chips">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {langConfig.ui.starterHeading}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {starterChips.map((chip) => (
                  <button
                    key={chip.id}
                    type="button"
                    disabled={sending}
                    onClick={() => void handleSend(chip.question)}
                    className={cn(
                      "rounded-full border px-3 py-1.5 text-left text-xs font-medium transition-colors hover:bg-accent disabled:opacity-50",
                      chip.tone === "bad"
                        ? "border-negative/30 bg-negative-soft/60 text-foreground"
                        : chip.tone === "good"
                          ? "border-positive/30 bg-positive-soft/60 text-foreground"
                          : "bg-card text-foreground",
                    )}
                  >
                    {chip.question}
                  </button>
                ))}
              </div>
            </div>

            {/* Messages Thread */}
            {messages.map((msg) => (
              <div
                key={msg.id}
                data-testid={msg.role === "user" ? "lakshmi-user-msg" : "lakshmi-assistant-msg"}
                className={cn(
                  "flex flex-col",
                  msg.role === "user" ? "items-end" : "items-start",
                )}
              >
                <div
                  className={cn(
                    "rounded-2xl px-3.5 py-2.5 text-xs",
                    msg.role === "user"
                      ? "max-w-[90%] rounded-tr-sm bg-primary text-primary-foreground"
                      : msg.portfolioBasket
                        ? "w-full rounded-tl-sm border bg-muted/25 text-foreground"
                        : "max-w-[94%] rounded-tl-sm border bg-muted/25 text-foreground",
                  )}
                >
                  {msg.role === "user" ? (
                    <p className="break-words leading-relaxed">{msg.content}</p>
                  ) : (
                    <FormattedMessageText text={msg.content} />
                  )}

                  {/* Inline One-Click "Switch Mode & Retry" Button on Scope Mismatch */}
                  {msg.scopeMismatch ? (
                    <div className="mt-3 border-t border-border/60 pt-2.5">
                      <button
                        type="button"
                        data-testid="lakshmi-switch-retry-btn"
                        disabled={sending}
                        onClick={() => handleSwitchModeAndRetry(msg.scopeMismatch!)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-primary/40 bg-primary px-3 py-1.5 text-[11px] font-semibold text-primary-foreground shadow-2xs transition-colors hover:bg-primary/90 disabled:opacity-50"
                      >
                        <ArrowLeftRight className="size-3.5 shrink-0" aria-hidden />
                        <span>
                          {msg.scopeMismatch.targetMode === "stock-only"
                            ? langConfig.ui.switchToStockAnalystLabel(stockContext.ticker)
                            : langConfig.ui.switchToWealthManagerLabel}
                        </span>
                      </button>
                    </div>
                  ) : null}

                  {/* Backend Research & Screening Trace (Collapsible) */}
                  {msg.researchTrace && msg.researchTrace.length > 0 ? (
                    <ResearchTraceView steps={msg.researchTrace} langConfig={langConfig} />
                  ) : null}

                  {/* Interactive A/B/C/D + Fill-in-the-Blank Discovery Card */}
                  {msg.discoveryCard ? (
                    <InteractiveDiscoveryCard
                      card={msg.discoveryCard}
                      langConfig={langConfig}
                      disabled={sending}
                      onSubmitAnswer={(replyText, patch) => {
                        void handleSend(replyText, undefined, patch);
                      }}
                    />
                  ) : null}

                  {/* Clickable Discovery Quick-Reply Chips (shown only when no structured discovery card is present) */}
                  {!msg.discoveryCard && msg.quickReplies && msg.quickReplies.length > 0 ? (
                    <div
                      data-testid="lakshmi-quick-replies"
                      className="mt-3 space-y-1.5 border-t border-border/60 pt-2.5"
                    >
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                        {langConfig.ui.quickRepliesHeading}
                      </p>
                      <div className="flex flex-col gap-1.5">
                        {msg.quickReplies.map((reply) => (
                          <button
                            key={reply}
                            type="button"
                            disabled={sending}
                            onClick={() => void handleSend(reply)}
                            className="rounded-lg border border-primary/30 bg-primary/5 px-2.5 py-1.5 text-left text-[11px] font-medium text-foreground transition-colors hover:bg-primary/15 disabled:opacity-50"
                          >
                            {reply}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {/* Smallcase-Style Diversified Multi-Bucket Portfolio Basket + Rich Stock Cards */}
                  {msg.portfolioBasket ? (
                    <PortfolioBasketView
                      basket={msg.portfolioBasket}
                      langConfig={langConfig}
                      onSelectStock={handleSelectRecommendedStock}
                    />
                  ) : null}

                  {/* Clickable Stock Cards from Thematic Screener / Cross-Stock Compare */}
                  {msg.recommendedStocks && msg.recommendedStocks.length > 0 ? (
                    <div
                      data-testid="lakshmi-stock-cards"
                      className="mt-3 space-y-2 border-t border-border/60 pt-2.5"
                    >
                      {msg.recommendedStocks.map((item) => (
                        <div
                          key={item.ticker}
                          className="rounded-xl border border-border/70 bg-card p-2.5 text-[11px]"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-foreground">
                                {item.name}{" "}
                                <span className="font-mono text-[10px] text-muted-foreground">
                                  ({item.ticker})
                                </span>
                              </p>
                              <p className="text-[10px] text-muted-foreground">
                                {item.sector} · ₹{item.price.toLocaleString("en-IN")}
                              </p>
                            </div>
                            <button
                              type="button"
                              data-testid={`lakshmi-open-${item.ticker}`}
                              onClick={() => handleSelectRecommendedStock(item.ticker)}
                              className="inline-flex shrink-0 items-center gap-1 rounded-md border border-primary/30 bg-primary/10 px-2 py-1 text-[10px] font-semibold text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
                            >
                              <span>{langConfig.ui.openStockLabel}</span>
                              <ArrowUpRight className="size-3" aria-hidden />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>

                {msg.engineLabel ? (
                  <span className="mt-1 px-1 text-[10px] text-muted-foreground">
                    {msg.engineLabel} · {msg.scopeTag}
                  </span>
                ) : null}
              </div>
            ))}

            {sending ? (
              <div className="w-full space-y-2">
                {liveTraceSteps.length > 0 ? (
                  <ResearchTraceView steps={liveTraceSteps} langConfig={langConfig} live />
                ) : (
                  <div className="inline-flex items-center gap-2 rounded-2xl rounded-tl-sm border bg-muted/25 px-3.5 py-2.5 text-xs text-muted-foreground">
                    <Loader2 className="size-3.5 animate-spin text-primary" aria-hidden />
                    <span>{langConfig.ui.thinkingLabel}</span>
                  </div>
                )}
              </div>
            ) : null}

            <div ref={scrollEndRef} />
          </div>

          {/* Composer & Educational Disclaimer Footer */}
          <div className="border-t bg-card px-4 py-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleSend();
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                name="lakshmi-message"
                autoComplete="off"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  scopeMode === "stock-only"
                    ? langConfig.ui.stockAnalystPlaceholder(stockContext.ticker)
                    : langConfig.ui.wealthManagerPlaceholder
                }
                aria-label={
                  scopeMode === "stock-only"
                    ? langConfig.ui.stockAnalystPlaceholder(stockContext.ticker)
                    : langConfig.ui.wealthManagerPlaceholder
                }
                disabled={sending}
                className="flex-1 rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                aria-label={langConfig.ui.sendLabel}
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring disabled:opacity-50"
              >
                <Send className="size-3.5" aria-hidden />
                <span className="hidden sm:inline">{langConfig.ui.sendLabel}</span>
              </button>
            </form>
            <p className="mt-2 text-center text-[10px] leading-snug text-muted-foreground">
              {langConfig.ui.disclaimer}
            </p>
          </div>
        </aside>
      ) : null}
    </>
  );
}
