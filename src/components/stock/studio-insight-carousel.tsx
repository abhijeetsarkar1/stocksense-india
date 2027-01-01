import { useCallback, useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Gauge,
  Scale,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import {
  METRICS,
  PERSONAS,
  buildProsCons,
  computeVerdict,
  holdingChange,
  type InvestorPersona,
} from "@/lib/analysis";
import { formatMarketCap, inr } from "@/lib/format";
import type { MetricKey, StockBundle } from "@/lib/stock-data";
import { cn } from "@/lib/utils";

interface InsightCardData {
  id: string;
  eyebrow: string;
  headline: string;
  statLabel: string;
  statValue: string;
  statSub: string;
  body: string;
  tone: "positive" | "warning" | "negative" | "primary";
  highlights: { label: string; value: string }[];
  icon: typeof Sparkles;
  ctaLabel?: string;
}

function metricValue(bundle: StockBundle, key: MetricKey): string {
  const pt = bundle.stock.metrics[key];
  if (!pt) return "—";
  return METRICS[key].format(pt.value);
}

function metricSector(bundle: StockBundle, key: MetricKey): string {
  const pt = bundle.stock.metrics[key];
  if (!pt) return "—";
  return METRICS[key].format(pt.sectorMedian);
}

/**
 * iPad Pro–style horizontal snap-scrolling capability & insight deck rendered in Studio Mode.
 * Pure presentation layer over StockSense's existing computed verdict, ratios, and pros/cons.
 */
export function StudioInsightCarousel({
  bundle,
  persona = "balanced",
}: {
  bundle: StockBundle;
  persona?: InvestorPersona;
}) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(true);

  const { stock, statements } = bundle;
  const verdict = computeVerdict(stock, persona);
  const { pros, cons } = buildProsCons(stock, persona, statements?.items);
  const cfg = PERSONAS[persona];

  const primaryEffKey: MetricKey = stock.isBank ? "roa" : "roce";
  const primaryMarginKey: MetricKey = stock.isBank ? "nim" : "opm";
  const safetyKey: MetricKey = stock.isBank ? "gnpa" : "debtEquity";
  const fiiDelta = holdingChange(stock.holding.fii);
  const diiDelta = holdingChange(stock.holding.dii);

  const verdictTone: InsightCardData["tone"] =
    verdict.label === "Quality at Fair Value"
      ? "positive"
      : verdict.label === "Value Trap Warning"
        ? "negative"
        : verdict.label === "Strong Business but Expensive"
          ? "warning"
          : "primary";

  const cards: InsightCardData[] = [
    {
      id: "verdict",
      eyebrow: `${cfg.shortLabel} Verdict`,
      headline: verdict.label,
      statLabel: "Composite score",
      statValue: `${verdict.qualityScore + verdict.valuationScore}/${verdict.qualityMax + verdict.valuationMax}`,
      statSub: `Quality ${verdict.qualityScore}/${verdict.qualityMax} · Valuation ${verdict.valuationScore}/${verdict.valuationMax}`,
      body: verdict.reason,
      tone: verdictTone,
      highlights: [
        { label: "Market Cap", value: formatMarketCap(stock.marketCapCr) },
        { label: "Share Price", value: inr(stock.price) },
      ],
      icon: Sparkles,
    },
    {
      id: "moat",
      eyebrow: "Profitability Moat",
      headline: `${METRICS[primaryEffKey].label} leads capital returns.`,
      statLabel: METRICS[primaryEffKey].fullName,
      statValue: metricValue(bundle, primaryEffKey),
      statSub: `Sector median ${metricSector(bundle, primaryEffKey)}`,
      body:
        pros[0] ??
        `Earns ${metricValue(bundle, "roe")} return on equity alongside ${metricValue(bundle, primaryMarginKey)} ${METRICS[primaryMarginKey].label.toLowerCase()}.`,
      tone: "positive",
      highlights: [
        { label: "ROE", value: metricValue(bundle, "roe") },
        { label: METRICS[primaryMarginKey].label, value: metricValue(bundle, primaryMarginKey) },
      ],
      icon: Gauge,
    },
    {
      id: "valuation",
      eyebrow: "Valuation Reality",
      headline: `Trades at ${metricValue(bundle, "pe")} earnings.`,
      statLabel: "Price to Earnings",
      statValue: metricValue(bundle, "pe"),
      statSub: `Sector median ${metricSector(bundle, "pe")} · PEG ${metricValue(bundle, "peg")}`,
      body:
        cons[0] ??
        `Compared against both ${stock.sector} peers and its own 5-year historical trading band under ${cfg.shortLabel} rules.`,
      tone: "primary",
      highlights: [
        { label: "Forward P/E", value: metricValue(bundle, "forwardPe") },
        { label: "Price / Book", value: metricValue(bundle, "pb") },
      ],
      icon: Scale,
    },
    {
      id: "growth",
      eyebrow: "Compounding Engine",
      headline: `${metricValue(bundle, "profitCagr5")} 5-year profit pace.`,
      statLabel: "5Y Profit CAGR",
      statValue: metricValue(bundle, "profitCagr5"),
      statSub: `Sector median ${metricSector(bundle, "profitCagr5")}`,
      body: `Revenue compounded at ${metricValue(bundle, "revCagr5")} over 5 years and ${metricValue(bundle, "revCagr3")} over the last 3 years.`,
      tone: "primary",
      highlights: [
        { label: "3Y Sales CAGR", value: metricValue(bundle, "revCagr3") },
        { label: "3Y Profit CAGR", value: metricValue(bundle, "profitCagr3") },
      ],
      icon: TrendingUp,
    },
    {
      id: "safety",
      eyebrow: "Safety & Conviction",
      headline: `Promoters hold ${metricValue(bundle, "promoter")}.`,
      statLabel: METRICS[safetyKey].label,
      statValue: metricValue(bundle, safetyKey),
      statSub: `Pledge ${metricValue(bundle, "pledge")} · FII ${fiiDelta >= 0 ? "+" : ""}${fiiDelta.toFixed(1)} / DII ${diiDelta >= 0 ? "+" : ""}${diiDelta.toFixed(1)} pts`,
      body: `Institutional holding stands at ${metricValue(bundle, "instHolding")} across FIIs and domestic mutual funds.`,
      tone: "positive",
      highlights: [
        { label: "Promoter Pledge", value: metricValue(bundle, "pledge") },
        { label: "Inst. Holding", value: metricValue(bundle, "instHolding") },
      ],
      icon: ShieldCheck,
      ctaLabel: `Ask Lakshmi about ${stock.ticker}`,
    },
  ];

  const syncScrollState = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    setCanPrev(el.scrollLeft > 12);
    setCanNext(el.scrollLeft < maxScroll - 12);

    const firstCard = el.firstElementChild as HTMLElement | null;
    if (firstCard) {
      const step = firstCard.offsetWidth + 20;
      const idx = Math.round(el.scrollLeft / Math.max(step, 1));
      setActiveIndex(Math.max(0, Math.min(cards.length - 1, idx)));
    }
  }, [cards.length]);

  useEffect(() => {
    syncScrollState();
    const onResize = () => syncScrollState();
    window.addEventListener("resize", onResize, { passive: true });
    return () => window.removeEventListener("resize", onResize);
  }, [syncScrollState, stock.ticker]);

  const scrollByCard = (dir: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    const firstCard = el.firstElementChild as HTMLElement | null;
    const delta = (firstCard ? firstCard.offsetWidth + 20 : 380) * dir;
    el.scrollBy({ left: delta, behavior: "smooth" });
  };

  const scrollToIndex = (index: number) => {
    const el = trackRef.current;
    if (!el) return;
    const target = el.children[index] as HTMLElement | undefined;
    if (!target) return;
    el.scrollTo({ left: target.offsetLeft, behavior: "smooth" });
  };

  const openAskLakshmi = () => {
    const trigger = document.querySelector<HTMLButtonElement>('[data-testid="ask-lakshmi-trigger"]');
    trigger?.click();
  };

  const toneColor: Record<InsightCardData["tone"], string> = {
    positive: "text-positive",
    warning: "text-warning",
    negative: "text-negative",
    primary: "text-primary",
  };

  return (
    <section
      data-testid="studio-insight-carousel"
      data-studio-reveal=""
      aria-label={`${stock.name} flagship highlights`}
      className="mt-16 sm:mt-20"
    >
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-xl">
          <p className="text-xs font-semibold tracking-wide text-primary">Get the highlights</p>
          <h2 className="mt-1 font-display text-2xl font-bold tracking-[-0.03em] text-foreground sm:text-4xl">
            {stock.name}, in five sharp takeaways.
          </h2>
        </div>

        {/* Apple-style tactile circular < > navigation controls */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => scrollByCard(-1)}
            disabled={!canPrev}
            aria-label="Previous highlight card"
            className="inline-flex size-11 cursor-pointer items-center justify-center rounded-full border border-border bg-panel text-foreground transition-colors duration-150 hover:bg-accent focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-35"
          >
            <ChevronLeft className="size-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => scrollByCard(1)}
            disabled={!canNext}
            aria-label="Next highlight card"
            className="inline-flex size-11 cursor-pointer items-center justify-center rounded-full border border-border bg-panel text-foreground transition-colors duration-150 hover:bg-accent focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-35"
          >
            <ChevronRight className="size-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Full-bleed snap-scrolling showcase track */}
      <div
        ref={trackRef}
        onScroll={syncScrollState}
        className="studio-carousel-track -mx-4 flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 pb-2"
      >
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <article
              key={card.id}
              data-studio-bento=""
              className="flex w-[86vw] max-w-[440px] shrink-0 snap-start flex-col justify-between rounded-[28px] border border-border bg-card p-7 sm:w-[420px] sm:p-8"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-muted-foreground">{card.eyebrow}</span>
                  <Icon className={cn("size-5 shrink-0", toneColor[card.tone])} strokeWidth={1.75} aria-hidden="true" />
                </div>

                <h3 className="mt-3 font-display text-2xl font-bold leading-[1.15] tracking-[-0.025em] text-foreground">
                  {card.headline}
                </h3>

                <div className="mt-6 rounded-[18px] border border-border/60 bg-panel p-5">
                  <p className="text-xs font-medium text-muted-foreground">{card.statLabel}</p>
                  <p
                    className={cn(
                      "mt-1 font-display text-4xl font-bold leading-none tracking-[-0.03em] tabular-nums",
                      card.id === "verdict" ? toneColor[card.tone] : "text-foreground",
                    )}
                  >
                    {card.statValue}
                  </p>
                  <p className="mt-2 text-xs font-medium text-muted-foreground tabular-nums">{card.statSub}</p>
                </div>

                <p data-studio-prose="" className="mt-5 text-[15px] leading-relaxed text-muted-foreground">
                  {card.body}
                </p>
              </div>

              <div className="mt-6 border-t border-border/60 pt-4">
                <dl className="grid grid-cols-2 gap-3">
                  {card.highlights.map((h) => (
                    <div key={h.label}>
                      <dt className="text-[11px] font-medium text-muted-foreground">{h.label}</dt>
                      <dd className="mt-0.5 font-display text-base font-semibold text-foreground tabular-nums">
                        {h.value}
                      </dd>
                    </div>
                  ))}
                </dl>

                {card.ctaLabel ? (
                  <button
                    type="button"
                    onClick={openAskLakshmi}
                    className="mt-4 inline-flex cursor-pointer items-center gap-1 text-sm font-semibold text-primary transition-colors hover:underline focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
                  >
                    <span>{card.ctaLabel}</span>
                    <ChevronRight className="size-4" strokeWidth={2} aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            </article>
          );
        })}
      </div>

      {/* Pagination dots */}
      <div className="mt-5 flex items-center justify-center gap-2" role="tablist" aria-label="Highlight slides">
        {cards.map((card, idx) => {
          const active = idx === activeIndex;
          return (
            <button
              key={card.id}
              type="button"
              role="tab"
              aria-selected={active}
              aria-label={`View ${card.eyebrow}`}
              onClick={() => scrollToIndex(idx)}
              className={cn(
                "h-2 cursor-pointer rounded-full transition-[width,background-color] duration-200 focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring",
                active ? "w-6 bg-primary" : "w-2 bg-border hover:bg-muted-foreground/50",
              )}
            />
          );
        })}
      </div>
    </section>
  );
}
