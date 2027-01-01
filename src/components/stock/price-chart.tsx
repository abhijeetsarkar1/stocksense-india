import { useId, useMemo, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  Activity,
  BarChart2,
  CandlestickChart,
  HelpCircle,
  Loader2,
  Mountain,
  RotateCcw,
  SlidersHorizontal,
  TrendingUp,
} from "lucide-react";
import {
  Area,
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  buildEnrichedSeries,
  computeBaselineOffset,
  computePeriodAverage,
  computeSMA,
  type EnrichedCandle,
} from "@/lib/chart-indicators";
import { inr } from "@/lib/format";
import {
  getStockChartHistory,
  type ChartRangeKey,
  type HistoricalCandle,
} from "@/lib/stock-data";
import { cn } from "@/lib/utils";

type ChartType =
  | "candle"
  | "hollow"
  | "heikin-ashi"
  | "ohlc"
  | "mountain"
  | "line"
  | "baseline";

interface RangeDef {
  key: ChartRangeKey;
  label: string;
  interval: string;
  points?: number;
  fetchRemote?: boolean;
}

const RANGES: RangeDef[] = [
  { key: "1D", label: "1D", interval: "5m", fetchRemote: true },
  { key: "5D", label: "5D", interval: "15m", fetchRemote: true },
  { key: "1M", label: "1M", interval: "1D", points: 22 },
  { key: "3M", label: "3M", interval: "1D", points: 65 },
  { key: "6M", label: "6M", interval: "1D", points: 130 },
  { key: "YTD", label: "YTD", interval: "1D" },
  { key: "1Y", label: "1Y", interval: "1D", points: 252 },
  { key: "5Y", label: "5Y", interval: "1W", fetchRemote: true },
];

interface GuideMeta {
  title: string;
  what: string;
  whenToUse: string;
}

const CHART_TYPES: ({ id: ChartType; short: string } & GuideMeta)[] = [
  {
    id: "candle",
    short: "Candle",
    title: "Candlestick Chart",
    what: "Each candle shows 4 prices: Open, High, Low, and Close. Green means the price finished higher than it opened; red means it finished lower.",
    whenToUse: "Best all-round view to see buying vs. selling pressure and big price swings.",
  },
  {
    id: "hollow",
    short: "Hollow",
    title: "Hollow Candlesticks",
    what: "An empty (hollow) candle means the price rose during that session, while a filled candle means it fell. Green or red compares against the previous close.",
    whenToUse: "Use when you want to see both today's direction and whether the stock is up vs. the prior close.",
  },
  {
    id: "heikin-ashi",
    short: "Heikin Ashi",
    title: "Heikin Ashi (Smoothed Trend)",
    what: "Averages each candle with the previous one to smooth out small daily zig-zags and market noise.",
    whenToUse: "Great for beginners to spot clean, steady uptrends (rows of green) or downtrends (rows of red).",
  },
  {
    id: "ohlc",
    short: "OHLC",
    title: "OHLC Bar Chart",
    what: "Shows a thin vertical line from Low to High, with a small left tick for Open and a right tick for Close.",
    whenToUse: "Helpful when viewing many months of data and you want a clean, less crowded alternative to candles.",
  },
  {
    id: "mountain",
    short: "Area",
    title: "Area (Mountain) Chart",
    what: "Connects closing prices with a soft shaded mountain underneath.",
    whenToUse: "Simplest view for beginners to quickly see whether a stock has grown over time.",
  },
  {
    id: "line",
    short: "Line",
    title: "Simple Line Chart",
    what: "Draws a single clean line through closing prices, hiding intraday highs and lows.",
    whenToUse: "Ideal when turning on moving averages like 200 DMA or SMA 20 so lines stay super clear.",
  },
  {
    id: "baseline",
    short: "Baseline",
    title: "Baseline (Average Comparison)",
    what: "Draws a dashed reference line at the average price for your selected timeframe (or yesterday's close on 1D). Green is above this baseline; red is below it.",
    whenToUse: "Use to check if you are buying above or below the stock's typical average price over the selected period.",
  },
];

type StudyKey = "vol" | "sma20" | "ema50" | "dma200" | "bb" | "rsi";

const STUDY_GUIDES: Record<StudyKey, GuideMeta> = {
  vol: {
    title: "Volume (Shares Traded)",
    what: "Shows how many shares were bought and sold in each time period. Taller bars mean heavier market activity.",
    whenToUse: "A price rise backed by tall green volume bars shows stronger buyer conviction than a rise on low volume.",
  },
  sma20: {
    title: "SMA 20 (20-Period Simple Average)",
    what: "The simple average of the last 20 closing prices (about 1 trading month on daily charts).",
    whenToUse: "A quick short-term health check: staying above SMA 20 means healthy short-term momentum; dipping below suggests a pause.",
  },
  ema50: {
    title: "EMA 50 (50-Period Exponential Average)",
    what: "A medium-term (~2.5 month) moving average that gives extra weight to recent prices so it reacts faster than a simple average.",
    whenToUse: "Often acts as a cushion during healthy uptrends. Many investors watch it to spot medium-term trend shifts.",
  },
  dma200: {
    title: "200 DMA (200-Day Moving Average)",
    what: "The stock's average closing price over the last 200 trading days (~10 months)—popularized by Screener and long-term investors.",
    whenToUse: "The classic long-term trend divider: above 200 DMA signals a long-term uptrend; below it warns of long-term weakness or a value zone.",
  },
  bb: {
    title: "Bollinger Bands (Volatility Envelope)",
    what: "Two outer bands drawn around the 20-period average that widen when the stock is jumpy and narrow when it is calm.",
    whenToUse: "Touching the upper band means the price has run up quickly (stretched); touching the lower band suggests a sharp pullback.",
  },
  rsi: {
    title: "RSI 14 (Momentum Speedometer)",
    what: "A 0-to-100 score measuring how fast the stock has been rising or falling over the last 14 periods.",
    whenToUse: "Above 70 is 'Overbought' (price may cool off soon); below 30 is 'Oversold' (selling may be overdone).",
  },
};

function BeginnerTooltipCard({
  title,
  what,
  whenToUse,
  extra,
}: GuideMeta & { extra?: string | undefined }) {
  return (
    <div className="space-y-1.5">
      <p className="font-semibold text-foreground">{title}</p>
      <p className="text-muted-foreground">{what}</p>
      <p className="rounded-md bg-muted/70 px-2 py-1.5 text-[11px] text-foreground">
        <span className="font-semibold text-primary">Tip: </span>
        {whenToUse}
      </p>
      {extra ? (
        <p className="border-t border-border/60 pt-1.5 font-mono text-[11px] text-foreground">
          {extra}
        </p>
      ) : null}
    </div>
  );
}

function formatVolume(vol?: number): string {
  if (vol === undefined || !Number.isFinite(vol) || vol <= 0) return "—";
  if (vol >= 1e7) return `${(vol / 1e7).toFixed(2)} Cr`;
  if (vol >= 1e5) return `${(vol / 1e5).toFixed(2)} L`;
  if (vol >= 1e3) return `${(vol / 1e3).toFixed(1)} K`;
  return String(Math.round(vol));
}

function formatXAxisTick(value: string, range: ChartRangeKey): string {
  if (range === "1D" || range === "5D") return value;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split("-");
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const mName = months[Number(month) - 1] ?? month;
    if (range === "5Y") return `${mName} '${year!.slice(2)}`;
    return `${Number(day)} ${mName}`;
  }
  return value;
}

/** Aggregates real daily OHLCV candles into weekly (Monday-anchored) bars for instant live 5Y fallback. */
function aggregateDailyToWeekly(candles: HistoricalCandle[]): HistoricalCandle[] {
  if (candles.length <= 2) return candles;
  const buckets = new Map<string, HistoricalCandle>();
  for (const c of candles) {
    let weekKey = c.date;
    if (/^\d{4}-\d{2}-\d{2}$/.test(c.date)) {
      const dt = new Date(`${c.date}T00:00:00Z`);
      if (!Number.isNaN(dt.getTime())) {
        const day = dt.getUTCDay();
        const diffToMon = (day + 6) % 7;
        dt.setUTCDate(dt.getUTCDate() - diffToMon);
        weekKey = dt.toISOString().slice(0, 10);
      }
    }
    const existing = buckets.get(weekKey);
    if (!existing) {
      buckets.set(weekKey, { ...c });
    } else {
      existing.high = Math.max(existing.high, c.high);
      existing.low = Math.min(existing.low, c.low);
      existing.close = c.close;
      existing.date = c.date;
      if (c.timestamp !== undefined) existing.timestamp = c.timestamp;
      if (c.volume !== undefined) {
        existing.volume = (existing.volume ?? 0) + c.volume;
      }
    }
  }
  return Array.from(buckets.values());
}

interface OhlcShapeProps {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  payload?: EnrichedCandle;
  mode: "candle" | "hollow" | "heikin-ashi" | "ohlc";
}

function OhlcShape({ x = 0, y = 0, width = 6, height = 0, payload, mode }: OhlcShapeProps) {
  if (!payload || !Number.isFinite(x) || !Number.isFinite(y)) return null;

  const high = payload.plotHigh;
  const low = payload.plotLow;
  const open = payload.plotOpen;
  const close = payload.plotClose;

  const span = high - low;
  const safeH = Math.max(height, 0);
  const toY = (price: number) => (span > 0 ? y + ((high - price) / span) * safeH : y);

  const yHigh = y;
  const yLow = y + safeH;
  const yOpen = toY(open);
  const yClose = toY(close);

  const isUp = close >= open;
  const isUpVsPrev = close >= payload.prevClose;
  const center = x + width / 2;
  const bodyWidth = Math.max(Math.min(width * 0.72, 12), 2);
  const halfW = bodyWidth / 2;

  if (mode === "ohlc") {
    const color = isUp ? "var(--metric-positive)" : "var(--metric-negative)";
    const tick = Math.max(halfW, 2.5);
    return (
      <g>
        <line x1={center} y1={yHigh} x2={center} y2={yLow} stroke={color} strokeWidth={1.4} />
        <line x1={center - tick} y1={yOpen} x2={center} y2={yOpen} stroke={color} strokeWidth={1.6} />
        <line x1={center} y1={yClose} x2={center + tick} y2={yClose} stroke={color} strokeWidth={1.6} />
      </g>
    );
  }

  const bodyTop = Math.min(yOpen, yClose);
  const bodyBottom = Math.max(yOpen, yClose);
  const bodyHeight = Math.max(bodyBottom - bodyTop, 1.5);

  if (mode === "hollow") {
    const color = isUpVsPrev ? "var(--metric-positive)" : "var(--metric-negative)";
    const isHollow = close >= open;
    if (isHollow) {
      return (
        <g>
          {yHigh < bodyTop ? (
            <line x1={center} y1={yHigh} x2={center} y2={bodyTop} stroke={color} strokeWidth={1.2} />
          ) : null}
          {yLow > bodyBottom ? (
            <line x1={center} y1={bodyBottom} x2={center} y2={yLow} stroke={color} strokeWidth={1.2} />
          ) : null}
          <rect
            x={center - halfW}
            y={bodyTop}
            width={bodyWidth}
            height={bodyHeight}
            fill="transparent"
            stroke={color}
            strokeWidth={1.4}
            rx={0.8}
          />
        </g>
      );
    }
    return (
      <g>
        <line x1={center} y1={yHigh} x2={center} y2={yLow} stroke={color} strokeWidth={1.2} />
        <rect
          x={center - halfW}
          y={bodyTop}
          width={bodyWidth}
          height={bodyHeight}
          fill={color}
          rx={0.8}
        />
      </g>
    );
  }

  const color = isUp ? "var(--metric-positive)" : "var(--metric-negative)";
  return (
    <g>
      <line x1={center} y1={yHigh} x2={center} y2={yLow} stroke={color} strokeWidth={1.2} />
      <rect
        x={center - halfW}
        y={bodyTop}
        width={bodyWidth}
        height={bodyHeight}
        fill={color}
        rx={0.8}
      />
    </g>
  );
}

function ChartTooltip({
  active,
  payload,
  chartType,
  baseline,
  baselineLabel,
  showSma20,
  showEma50,
  showDma200,
  showBB,
  showRsi,
}: {
  active?: boolean;
  payload?: Array<{ payload?: EnrichedCandle }>;
  chartType: ChartType;
  baseline: number;
  baselineLabel: string;
  showSma20: boolean;
  showEma50: boolean;
  showDma200: boolean;
  showBB: boolean;
  showRsi: boolean;
}) {
  const c = payload?.[0]?.payload;
  if (!active || !c) return null;

  const isUp = c.rawClose >= c.rawOpen;
  const barChgPct = c.prevClose > 0 ? ((c.rawClose - c.prevClose) / c.prevClose) * 100 : 0;
  const vsBaselinePct = baseline > 0 ? ((c.rawClose - baseline) / baseline) * 100 : 0;

  return (
    <div className="min-w-[195px] rounded-xl border border-border bg-popover/95 p-3 text-xs text-popover-foreground shadow-sm backdrop-blur-xs">
      <div className="mb-1.5 flex items-center justify-between gap-3 border-b border-border/60 pb-1">
        <span className="font-semibold text-foreground">{c.date}</span>
        <span
          className={cn(
            "font-mono font-semibold tabular-nums",
            barChgPct >= 0 ? "text-positive" : "text-negative",
          )}
        >
          {barChgPct >= 0 ? "+" : ""}
          {barChgPct.toFixed(2)}%
        </span>
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-1 font-mono tabular-nums">
        <span className="text-muted-foreground">
          O <strong className="text-foreground">{inr(c.rawOpen)}</strong>
        </span>
        <span className="text-muted-foreground">
          H <strong className="text-foreground">{inr(c.rawHigh)}</strong>
        </span>
        <span className="text-muted-foreground">
          L <strong className="text-foreground">{inr(c.rawLow)}</strong>
        </span>
        <span className="text-muted-foreground">
          C{" "}
          <strong className={isUp ? "text-positive" : "text-negative"}>
            {inr(c.rawClose)}
          </strong>
        </span>
      </div>

      {chartType === "baseline" && baseline > 0 ? (
        <p
          className={cn(
            "mt-1.5 border-t border-border/50 pt-1 text-[11px] font-medium",
            vsBaselinePct >= 0 ? "text-positive" : "text-negative",
          )}
        >
          {vsBaselinePct >= 0 ? "Above" : "Below"} {baselineLabel} ({vsBaselinePct >= 0 ? "+" : ""}
          {vsBaselinePct.toFixed(1)}%)
        </p>
      ) : null}

      {chartType === "heikin-ashi" ? (
        <p className="mt-1.5 border-t border-border/50 pt-1 font-mono text-[11px] text-muted-foreground tabular-nums">
          HA: O {inr(c.plotOpen)} · C {inr(c.plotClose)}
        </p>
      ) : null}

      {c.volume !== undefined && c.volume > 0 ? (
        <p className="mt-1 font-mono text-[11px] text-muted-foreground tabular-nums">
          Vol: <span className="font-semibold text-foreground">{formatVolume(c.volume)}</span>
        </p>
      ) : null}

      {showSma20 || showEma50 || showDma200 || showBB || showRsi ? (
        <div className="mt-1.5 space-y-0.5 border-t border-border/50 pt-1 font-mono text-[11px] tabular-nums">
          {showSma20 && c.sma20 !== null ? (
            <p className="text-chart-1">SMA 20: {inr(c.sma20)}</p>
          ) : null}
          {showEma50 && c.ema50 !== null ? (
            <p className="text-chart-2">EMA 50: {inr(c.ema50)}</p>
          ) : null}
          {showDma200 && c.dma200 !== null ? (
            <p className="text-chart-3">200 DMA: {inr(c.dma200)}</p>
          ) : null}
          {showBB && c.bbUpper !== null && c.bbLower !== null ? (
            <p className="text-chart-4">
              BB: {inr(c.bbLower)} – {inr(c.bbUpper)}
            </p>
          ) : null}
          {showRsi && c.rsi14 !== null ? (
            <p className="text-chart-5">RSI 14: {c.rsi14.toFixed(1)}</p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function PriceChart({
  ticker,
  history,
  currentPrice,
}: {
  ticker: string;
  history: HistoricalCandle[];
  currentPrice: number;
}) {
  const [range, setRange] = useState<ChartRangeKey>("1Y");
  const [chartType, setChartType] = useState<ChartType>("candle");
  const [showVolume, setShowVolume] = useState(true);
  const [showSma20, setShowSma20] = useState(false);
  const [showEma50, setShowEma50] = useState(false);
  const [showDma200, setShowDma200] = useState(false);
  const [showBB, setShowBB] = useState(false);
  const [showRsi, setShowRsi] = useState(false);
  const [hoveredCandle, setHoveredCandle] = useState<EnrichedCandle | null>(null);

  const uid = useId().replace(/:/g, "");
  const areaGradId = `priceFill-${uid}`;
  const baseFillId = `baseFill-${uid}`;
  const baseStrokeId = `baseStroke-${uid}`;
  const syncId = `stocksense-chart-${uid}`;

  const rangeDef = RANGES.find((r) => r.key === range) ?? RANGES[6]!;
  const needsRemote = Boolean(rangeDef.fetchRemote);
  const isIntraday = range === "1D" || range === "5D";

  const remoteQuery = useQuery({
    queryKey: ["stock-chart", ticker, range],
    queryFn: () => getStockChartHistory(ticker, range, currentPrice),
    enabled: needsRemote,
    staleTime: range === "1D" ? 60_000 : 5 * 60_000,
    placeholderData: keepPreviousData,
  });

  // Always compute latest daily 200 DMA from full daily history (even when viewing 1D/5D intraday)
  const latestDailyDma200 = useMemo(() => {
    if (history.length < 200) return null;
    const closes = history.map((c) => c.close);
    const dmaArr = computeSMA(closes, 200);
    return dmaArr[dmaArr.length - 1] ?? null;
  }, [history]);

  // Compute indicators on full available history BEFORE slicing so 1M/3M/YTD/1Y have continuous EMA 50 & 200 DMA
  const { series, intervalLabel, previousClose, isSimulatedFallback } = useMemo(() => {
    const useHA = chartType === "heikin-ashi";

    if (needsRemote) {
      const remoteData = remoteQuery.data;
      const remoteCandles = remoteData?.candles ?? [];

      // Prefer live Yahoo candles whenever available
      if (remoteData?.isLive && remoteCandles.length >= 2) {
        const dmaPeriod = range === "5Y" ? 40 : 200;
        return {
          series: buildEnrichedSeries(remoteCandles, useHA, remoteData.previousClose, dmaPeriod),
          intervalLabel: remoteData.interval ?? rangeDef.interval,
          previousClose: remoteData.previousClose,
          isSimulatedFallback: false,
        };
      }

      // On 5Y, if live remote weekly call failed/rate-limited, aggregate REAL daily stock.history into genuine 1W bars
      if (range === "5Y" && history.length >= 30) {
        const weekly = aggregateDailyToWeekly(history);
        return {
          series: buildEnrichedSeries(weekly, useHA, undefined, 40),
          intervalLabel: "1W",
          previousClose: undefined,
          isSimulatedFallback: false,
        };
      }

      if (remoteCandles.length >= 2) {
        const dmaPeriod = range === "5Y" ? 40 : 200;
        return {
          series: buildEnrichedSeries(remoteCandles, useHA, remoteData?.previousClose, dmaPeriod),
          intervalLabel: remoteData?.interval ?? rangeDef.interval,
          previousClose: remoteData?.previousClose,
          isSimulatedFallback: remoteData?.isLive === false,
        };
      }

      const fallbackSlice = range === "5Y" ? aggregateDailyToWeekly(history) : history.slice(-22);
      return {
        series: buildEnrichedSeries(fallbackSlice, useHA, undefined, range === "5Y" ? 40 : 200),
        intervalLabel: rangeDef.interval,
        previousClose: undefined,
        isSimulatedFallback: false,
      };
    }

    if (!history.length) {
      return {
        series: [],
        intervalLabel: rangeDef.interval,
        previousClose: undefined,
        isSimulatedFallback: false,
      };
    }

    const fullEnriched = buildEnrichedSeries(history, useHA, undefined, 200);

    if (range === "YTD") {
      const latestDate = history[history.length - 1]?.date ?? "";
      const latestYear = latestDate.slice(0, 4);
      const ytd = latestYear
        ? fullEnriched.filter((c) => c.date.startsWith(latestYear))
        : fullEnriched.slice(-180);
      return {
        series: ytd.length >= 2 ? ytd : fullEnriched.slice(-22),
        intervalLabel: "1D",
        previousClose: undefined,
        isSimulatedFallback: false,
      };
    }

    const limit = rangeDef.points ?? 252;
    return {
      series: fullEnriched.slice(-limit),
      intervalLabel: "1D",
      previousClose: undefined,
      isSimulatedFallback: false,
    };
  }, [needsRemote, remoteQuery.data, history, range, rangeDef, chartType]);

  const hasCustomView =
    range !== "1Y" ||
    chartType !== "candle" ||
    !showVolume ||
    showSma20 ||
    showEma50 ||
    showDma200 ||
    showBB ||
    showRsi;

  const resetChartView = () => {
    setRange("1Y");
    setChartType("candle");
    setShowVolume(true);
    setShowSma20(false);
    setShowEma50(false);
    setShowDma200(false);
    setShowBB(false);
    setShowRsi(false);
    setHoveredCandle(null);
  };

  const {
    minPrice,
    maxPrice,
    periodHigh,
    periodLow,
    pctChange,
    absChange,
    isPositive,
    baseline,
    baselineLabel,
    baselineOffset,
    baselineVsCurrentPct,
    hasVolume,
  } = useMemo(() => {
    if (!series.length) {
      return {
        minPrice: currentPrice * 0.9,
        maxPrice: currentPrice * 1.1,
        periodHigh: currentPrice,
        periodLow: currentPrice,
        pctChange: 0,
        absChange: 0,
        isPositive: true,
        baseline: currentPrice,
        baselineLabel: `${range} avg`,
        baselineOffset: 0.5,
        baselineVsCurrentPct: 0,
        hasVolume: false,
      };
    }

    let pLow = Infinity;
    let pHigh = -Infinity;
    let axisMin = Infinity;
    let axisMax = -Infinity;
    let volPresent = false;

    for (const c of series) {
      if (c.rawLow < pLow) pLow = c.rawLow;
      if (c.rawHigh > pHigh) pHigh = c.rawHigh;
      if (c.plotLow < axisMin) axisMin = c.plotLow;
      if (c.plotHigh > axisMax) axisMax = c.plotHigh;
      if (showSma20 && c.sma20 !== null) {
        if (c.sma20 < axisMin) axisMin = c.sma20;
        if (c.sma20 > axisMax) axisMax = c.sma20;
      }
      if (showEma50 && c.ema50 !== null) {
        if (c.ema50 < axisMin) axisMin = c.ema50;
        if (c.ema50 > axisMax) axisMax = c.ema50;
      }
      if (showDma200 && c.dma200 !== null) {
        if (c.dma200 < axisMin) axisMin = c.dma200;
        if (c.dma200 > axisMax) axisMax = c.dma200;
      }
      if (showBB) {
        if (c.bbLower !== null && c.bbLower < axisMin) axisMin = c.bbLower;
        if (c.bbUpper !== null && c.bbUpper > axisMax) axisMax = c.bbUpper;
      }
      if (c.volume !== undefined && c.volume > 0) volPresent = true;
    }

    const firstRef =
      range === "1D" && previousClose && previousClose > 0
        ? previousClose
        : (series[0]?.rawOpen ?? series[0]?.rawClose ?? currentPrice);
    const last = series[series.length - 1]?.rawClose ?? currentPrice;
    const diff = last - firstRef;
    const pct = firstRef > 0 ? (diff / firstRef) * 100 : 0;

    // Baseline = Previous Close on 1D; Period Average price on 5D through 5Y
    const periodAvg = computePeriodAverage(series);
    const usePrevClose = range === "1D" && previousClose && previousClose > 0;
    const baseVal = usePrevClose ? previousClose! : periodAvg || firstRef;
    const baseLbl = usePrevClose ? "Prev Close" : `${range} avg`;
    const baseDiffPct = baseVal > 0 ? ((last - baseVal) / baseVal) * 100 : 0;

    if (chartType === "baseline" || usePrevClose) {
      if (baseVal < axisMin) axisMin = baseVal;
      if (baseVal > axisMax) axisMax = baseVal;
    }

    const pad = (axisMax - axisMin) * 0.08 || currentPrice * 0.02;
    const minP = Math.max(0, axisMin - pad);
    const maxP = axisMax + pad;

    return {
      minPrice: minP,
      maxPrice: maxP,
      periodHigh: pHigh,
      periodLow: pLow,
      pctChange: pct,
      absChange: diff,
      isPositive: diff >= 0,
      baseline: baseVal,
      baselineLabel: baseLbl,
      baselineOffset: computeBaselineOffset(minP, maxP, baseVal),
      baselineVsCurrentPct: baseDiffPct,
      hasVolume: volPresent,
    };
  }, [series, currentPrice, range, previousClose, chartType, showSma20, showEma50, showDma200, showBB]);

  if (!series.length && !remoteQuery.isLoading) return null;

  const strokeColor = isPositive ? "var(--metric-positive)" : "var(--metric-negative)";
  const activeCandle = hoveredCandle ?? series[series.length - 1];
  const activeChartGuide = CHART_TYPES.find((t) => t.id === chartType) ?? CHART_TYPES[0]!;
  const isOhlcChart =
    chartType === "candle" ||
    chartType === "hollow" ||
    chartType === "heikin-ashi" ||
    chartType === "ohlc";
  const showVolumePane = showVolume && hasVolume;

  const currentDma200 = activeCandle?.dma200 ?? latestDailyDma200;
  const dma200DiffPct =
    currentDma200 && activeCandle
      ? ((activeCandle.rawClose - currentDma200) / currentDma200) * 100
      : null;

  const yAxisFormatter = (v: number) => {
    if (v >= 1000) return `₹${Math.round(v).toLocaleString("en-IN")}`;
    return `₹${v.toFixed(1)}`;
  };

  const studiesList: { key: StudyKey; label: string; active: boolean; toggle: () => void; dot: string }[] = [
    { key: "vol", label: "Vol", active: showVolume, toggle: () => setShowVolume((v) => !v), dot: "bg-positive" },
    { key: "sma20", label: "SMA 20", active: showSma20, toggle: () => setShowSma20((v) => !v), dot: "bg-chart-1" },
    { key: "ema50", label: "EMA 50", active: showEma50, toggle: () => setShowEma50((v) => !v), dot: "bg-chart-2" },
    { key: "dma200", label: "200 DMA", active: showDma200, toggle: () => setShowDma200((v) => !v), dot: "bg-chart-3" },
    { key: "bb", label: "BB", active: showBB, toggle: () => setShowBB((v) => !v), dot: "bg-chart-4" },
    { key: "rsi", label: "RSI 14", active: showRsi, toggle: () => setShowRsi((v) => !v), dot: "bg-chart-5" },
  ];

  const activeChartContextExtra =
    chartType === "baseline"
      ? range === "1D"
        ? `Dashed line = Yesterday's close (${inr(baseline)}). Currently ${Math.abs(baselineVsCurrentPct).toFixed(1)}% ${baselineVsCurrentPct >= 0 ? "above" : "below"} it.`
        : `Dashed line = ${range} average price (${inr(baseline)}). Currently ${Math.abs(baselineVsCurrentPct).toFixed(1)}% ${baselineVsCurrentPct >= 0 ? "above (paying above recent average)" : "below (trading below recent average)"}.`
      : undefined;

  return (
    <TooltipProvider delayDuration={150} skipDelayDuration={100}>
      <div data-studio-bento-inner="" className="mt-7 rounded-2xl border border-border bg-panel/60 p-4 sm:p-5">
        {/* Row 1: Title, Active Chart Guide, Return Pill, Interval + Timeframe Selector */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold uppercase tracking-wider text-ink-secondary">
              Price Action ({range})
            </span>
            <span className="rounded-md border border-border/70 bg-surface px-1.5 py-0.5 font-mono text-[11px] font-medium text-ink-secondary">
              {intervalLabel}
            </span>
            <span
              className={cn(
                "rounded-full px-2 py-0.5 font-mono font-semibold tabular-nums",
                isPositive ? "bg-positive-soft text-positive" : "bg-negative-soft text-negative",
              )}
            >
              {isPositive ? "+" : ""}
              {absChange.toFixed(2)} ({isPositive ? "+" : ""}
              {pctChange.toFixed(2)}%)
            </span>

            {/* Plain-English Active Chart Guide */}
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  aria-label="How to read this chart"
                  className="inline-flex items-center gap-1 rounded-full border border-border bg-surface px-2 py-0.5 text-[11px] font-medium text-ink-secondary transition-colors hover:border-action/50 hover:text-ink focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
                >
                  <HelpCircle className="size-3" aria-hidden="true" />
                  <span>Guide</span>
                </button>
              </TooltipTrigger>
              <TooltipContent
                side="bottom"
                align="start"
                className="w-80 rounded-xl border border-border bg-popover p-3.5 text-left text-xs leading-relaxed text-popover-foreground shadow-sm"
              >
                <BeginnerTooltipCard
                  title={activeChartGuide.title}
                  what={activeChartGuide.what}
                  whenToUse={activeChartGuide.whenToUse}
                  extra={activeChartContextExtra}
                />
              </TooltipContent>
            </Tooltip>

            {isSimulatedFallback ? (
              <button
                type="button"
                onClick={() => void remoteQuery.refetch()}
                title="Live intraday/5Y feed was temporarily unavailable. Click to retry fetching live NSE/BSE candles."
                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-warning-border bg-warning-soft px-2 py-0.5 text-[11px] font-medium text-warning transition-colors duration-150 hover:bg-warning-soft/80 focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
              >
                <RotateCcw className="size-3" strokeWidth={1.75} aria-hidden="true" />
                <span>Simulated feed · Retry</span>
              </button>
            ) : null}

            {hasCustomView ? (
              <button
                type="button"
                onClick={resetChartView}
                aria-label="Reset chart timeframe and studies to defaults"
                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-border bg-surface px-2 py-0.5 text-[11px] font-medium text-ink-secondary transition-colors duration-150 hover:text-ink focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
              >
                <RotateCcw className="size-3" strokeWidth={1.75} aria-hidden="true" />
                <span>Reset</span>
              </button>
            ) : null}

            {remoteQuery.isFetching ? (
              <Loader2 className="size-3.5 animate-spin text-ink-secondary" aria-label="Loading chart data" />
            ) : null}
          </div>

          <p className="sr-only" aria-live="polite">
            {ticker} {range} chart summary: {isPositive ? "up" : "down"} {Math.abs(pctChange).toFixed(2)} percent, period high {inr(periodHigh)}, period low {inr(periodLow)}.
          </p>

          {/* Timeframe Selector */}
          <div
            className="inline-flex flex-wrap rounded-lg border border-border/70 bg-surface p-0.5 text-xs"
            role="group"
            aria-label="Chart timeframe"
          >
            {RANGES.map((r) => (
              <button
                key={r.key}
                type="button"
                aria-pressed={range === r.key}
                onClick={() => {
                  setRange(r.key);
                  setHoveredCandle(null);
                }}
                className={cn(
                  "rounded-md px-2.5 py-1 font-semibold tabular-nums transition-colors focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring",
                  range === r.key
                    ? "bg-action text-action-foreground"
                    : "text-ink-secondary hover:text-ink",
                )}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        {/* Row 2: Chart Types + Technical Studies (each with Beginner Hover Pop-up) */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2.5 border-y border-border/70 py-2.5">
          {/* Chart Type Selector */}
          <div
            className="inline-flex flex-wrap items-center gap-0.5 rounded-lg border border-border/70 bg-surface p-0.5 text-xs"
            role="group"
            aria-label="Chart type"
          >
            {CHART_TYPES.map((t) => (
              <Tooltip key={t.id}>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    aria-pressed={chartType === t.id}
                    onClick={() => setChartType(t.id)}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium transition-colors focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring",
                      chartType === t.id
                        ? "bg-action text-action-foreground"
                        : "text-ink-secondary hover:text-ink",
                    )}
                  >
                    {t.id === "candle" ? <CandlestickChart className="size-3.5" aria-hidden="true" /> : null}
                    {t.id === "mountain" ? <Mountain className="size-3.5" aria-hidden="true" /> : null}
                    {t.id === "line" ? <TrendingUp className="size-3.5" aria-hidden="true" /> : null}
                    {t.id === "ohlc" ? <BarChart2 className="size-3.5" aria-hidden="true" /> : null}
                    {t.id === "baseline" ? <Activity className="size-3.5" aria-hidden="true" /> : null}
                    <span>{t.short}</span>
                  </button>
                </TooltipTrigger>
                <TooltipContent
                  side="top"
                  className="w-72 rounded-xl border border-border bg-popover p-3 text-left text-xs leading-relaxed text-popover-foreground shadow-sm"
                >
                  <BeginnerTooltipCard
                    title={t.title}
                    what={t.what}
                    whenToUse={t.whenToUse}
                    extra={
                      t.id === "baseline"
                        ? `Current ${range} baseline: ${inr(baseline)} (${baselineLabel})`
                        : undefined
                    }
                  />
                </TooltipContent>
              </Tooltip>
            ))}
          </div>

          {/* Technical Studies / Overlays */}
          <div
            className="flex flex-wrap items-center gap-1.5 text-xs"
            role="group"
            aria-label="Technical studies"
          >
            <span className="mr-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-ink-secondary">
              <SlidersHorizontal className="size-3" aria-hidden="true" />
              Studies
            </span>
            {studiesList.map((s) => {
              const guide = STUDY_GUIDES[s.key];
              return (
                <Tooltip key={s.key}>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      aria-pressed={s.active}
                      onClick={s.toggle}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring",
                        s.active
                          ? "border-action/50 bg-action/12 text-ink"
                          : "border-border bg-surface text-ink-secondary hover:text-ink",
                      )}
                    >
                      <span
                        className={cn("size-1.5 rounded-full", s.active ? s.dot : "bg-ink-secondary/40")}
                        aria-hidden="true"
                      />
                      {s.label}
                    </button>
                  </TooltipTrigger>
                  <TooltipContent
                    side="top"
                    className="w-72 rounded-xl border border-border bg-popover p-3 text-left text-xs leading-relaxed text-popover-foreground shadow-sm"
                  >
                    <BeginnerTooltipCard
                      title={guide.title}
                      what={guide.what}
                      whenToUse={guide.whenToUse}
                      extra={
                        s.key === "dma200" && currentDma200
                          ? `Current 200 DMA: ${inr(currentDma200)}${
                              dma200DiffPct !== null
                                ? ` (${Math.abs(dma200DiffPct).toFixed(1)}% ${dma200DiffPct >= 0 ? "above" : "below"})`
                                : ""
                            }`
                          : undefined
                      }
                    />
                  </TooltipContent>
                </Tooltip>
              );
            })}
          </div>
        </div>

        {/* Beginner Contextual Callout for Baseline or 200 DMA */}
        {chartType === "baseline" ? (
          <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border border-border/70 bg-surface px-3 py-1.5 text-xs text-ink-secondary tabular-nums">
            <span className="font-semibold text-ink">
              Baseline ({baselineLabel}: {inr(baseline)}):
            </span>
            <span>
              {range === "1D"
                ? "Green is above yesterday's close; red is below it."
                : `Dashed line shows the ${range} average price. Green = above average (higher price); red = below average.`}{" "}
              <strong className={baselineVsCurrentPct >= 0 ? "text-positive" : "text-negative"}>
                Currently {Math.abs(baselineVsCurrentPct).toFixed(1)}%{" "}
                {baselineVsCurrentPct >= 0 ? "above" : "below"} {baselineLabel}.
              </strong>
            </span>
          </div>
        ) : null}

        {showDma200 && currentDma200 ? (
          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border border-chart-3/25 bg-chart-3/10 px-3 py-1.5 text-xs text-ink-secondary tabular-nums">
            <span className="inline-flex items-center gap-1.5 font-semibold text-chart-3">
              <span className="size-2 rounded-full bg-chart-3" aria-hidden="true" />
              200 DMA: {inr(currentDma200)}
            </span>
            {dma200DiffPct !== null ? (
              <span>
                Price is{" "}
                <strong className={dma200DiffPct >= 0 ? "text-positive" : "text-negative"}>
                  {Math.abs(dma200DiffPct).toFixed(1)}% {dma200DiffPct >= 0 ? "above" : "below"}
                </strong>{" "}
                its 200-day average ({dma200DiffPct >= 0 ? "long-term uptrend" : "below long-term trend"}).
                {isIntraday ? " Switch to 1M–5Y to see the full 200 DMA curve." : ""}
              </span>
            ) : null}
          </div>
        ) : null}

        {/* Row 3: Live OHLCV & Period Range Strip */}
        {activeCandle ? (
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 font-mono text-[11px] text-ink-secondary tabular-nums">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
              <span className="font-semibold text-ink">{activeCandle.date}</span>
              <span>
                O <strong className="text-ink">{inr(activeCandle.rawOpen)}</strong>
              </span>
              <span>
                H <strong className="text-ink">{inr(activeCandle.rawHigh)}</strong>
              </span>
              <span>
                L <strong className="text-ink">{inr(activeCandle.rawLow)}</strong>
              </span>
              <span>
                C{" "}
                <strong className={activeCandle.rawClose >= activeCandle.rawOpen ? "text-positive" : "text-negative"}>
                  {inr(activeCandle.rawClose)}
                </strong>
              </span>
              {activeCandle.volume !== undefined && activeCandle.volume > 0 ? (
                <span>
                  V <strong className="text-ink">{formatVolume(activeCandle.volume)}</strong>
                </span>
              ) : null}
              {showSma20 && activeCandle.sma20 !== null ? (
                <span className="text-chart-1">SMA20 {inr(activeCandle.sma20)}</span>
              ) : null}
              {showEma50 && activeCandle.ema50 !== null ? (
                <span className="text-chart-2">EMA50 {inr(activeCandle.ema50)}</span>
              ) : null}
              {showDma200 && currentDma200 !== null ? (
                <span className="text-chart-3">200DMA {inr(currentDma200)}</span>
              ) : null}
              {showRsi && activeCandle.rsi14 !== null ? (
                <span className="text-chart-5">RSI {activeCandle.rsi14.toFixed(1)}</span>
              ) : null}
            </div>

            <div className="flex items-center gap-3">
              <span>
                {range} High <strong className="text-ink">{inr(periodHigh)}</strong>
              </span>
              <span>
                {range} Low <strong className="text-ink">{inr(periodLow)}</strong>
              </span>
            </div>
          </div>
        ) : null}

        {/* Main Price Chart */}
        <div className="relative mt-3 h-72 w-full sm:h-80" aria-busy={remoteQuery.isFetching}>
          {remoteQuery.isFetching ? (
            <div className="pointer-events-none absolute right-3 top-2 z-10 inline-flex items-center gap-1.5 rounded-full border border-border bg-card/90 px-2.5 py-1 text-[11px] font-medium text-muted-foreground backdrop-blur-xs">
              <Loader2 className="size-3 animate-spin text-primary" aria-hidden="true" />
              <span>Loading {range} candles…</span>
            </div>
          ) : null}
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={series}
              syncId={syncId}
              margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
              onMouseMove={(state) => {
                const p = state?.activePayload?.[0]?.payload as EnrichedCandle | undefined;
                if (p) setHoveredCandle(p);
              }}
              onMouseLeave={() => setHoveredCandle(null)}
            >
              <defs>
                <linearGradient id={areaGradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={strokeColor} stopOpacity={0.28} />
                  <stop offset="100%" stopColor={strokeColor} stopOpacity={0.0} />
                </linearGradient>

                <linearGradient id={baseFillId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--metric-positive)" stopOpacity={0.28} />
                  <stop offset={`${(baselineOffset * 100).toFixed(2)}%`} stopColor="var(--metric-positive)" stopOpacity={0.04} />
                  <stop offset={`${(baselineOffset * 100).toFixed(2)}%`} stopColor="var(--metric-negative)" stopOpacity={0.04} />
                  <stop offset="100%" stopColor="var(--metric-negative)" stopOpacity={0.28} />
                </linearGradient>

                <linearGradient id={baseStrokeId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--metric-positive)" stopOpacity={1} />
                  <stop offset={`${(baselineOffset * 100).toFixed(2)}%`} stopColor="var(--metric-positive)" stopOpacity={1} />
                  <stop offset={`${(baselineOffset * 100).toFixed(2)}%`} stopColor="var(--metric-negative)" stopOpacity={1} />
                  <stop offset="100%" stopColor="var(--metric-negative)" stopOpacity={1} />
                </linearGradient>
              </defs>

              <CartesianGrid
                strokeDasharray="3 3"
                stroke="currentColor"
                className="text-border/40"
                vertical={false}
              />

              <XAxis
                dataKey="date"
                tick={{ fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                minTickGap={38}
                hide={showVolumePane || showRsi}
                tickFormatter={(v: string) => formatXAxisTick(v, range)}
                className="text-ink-secondary"
              />

              <YAxis
                domain={[minPrice, maxPrice]}
                tick={{ fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                width={68}
                tickFormatter={yAxisFormatter}
                className="text-ink-secondary"
              />

              <RechartsTooltip
                content={
                  <ChartTooltip
                    chartType={chartType}
                    baseline={baseline}
                    baselineLabel={baselineLabel}
                    showSma20={showSma20}
                    showEma50={showEma50}
                    showDma200={showDma200}
                    showBB={showBB}
                    showRsi={showRsi}
                  />
                }
              />

              {/* Previous close / Period Average Baseline reference line */}
              {chartType === "baseline" || (range === "1D" && previousClose) ? (
                <ReferenceLine
                  y={baseline}
                  stroke="currentColor"
                  strokeDasharray="4 4"
                  strokeOpacity={0.55}
                  className="text-ink-secondary"
                  label={{
                    value: `${baselineLabel} ${inr(baseline)}`,
                    position: "insideTopRight",
                    fontSize: 10,
                    fill: "currentColor",
                  }}
                />
              ) : null}

              {/* Primary Series */}
              {chartType === "mountain" ? (
                <Area
                  type="monotone"
                  dataKey="plotClose"
                  stroke={strokeColor}
                  strokeWidth={2}
                  fill={`url(#${areaGradId})`}
                  isAnimationActive={false}
                />
              ) : chartType === "line" ? (
                <Line
                  type="monotone"
                  dataKey="plotClose"
                  stroke={strokeColor}
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={false}
                />
              ) : chartType === "baseline" ? (
                <Area
                  type="monotone"
                  dataKey="plotClose"
                  baseValue={baseline}
                  stroke={`url(#${baseStrokeId})`}
                  strokeWidth={2}
                  fill={`url(#${baseFillId})`}
                  isAnimationActive={false}
                />
              ) : isOhlcChart ? (
                <Bar
                  dataKey="wickRange"
                  isAnimationActive={false}
                  shape={(barProps: unknown) => (
                    <OhlcShape
                      {...(barProps as OhlcShapeProps)}
                      mode={chartType}
                    />
                  )}
                />
              ) : null}

              {/* Technical Study Overlays (distinct stroke patterns + semantic tokens) */}
              {showBB ? (
                <>
                  <Line
                    type="monotone"
                    dataKey="bbUpper"
                    stroke="var(--chart-4)"
                    strokeWidth={1.2}
                    strokeDasharray="2 3"
                    dot={false}
                    connectNulls
                    isAnimationActive={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="bbMiddle"
                    stroke="var(--chart-4)"
                    strokeOpacity={0.5}
                    strokeWidth={1}
                    strokeDasharray="2 3"
                    dot={false}
                    connectNulls
                    isAnimationActive={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="bbLower"
                    stroke="var(--chart-4)"
                    strokeWidth={1.2}
                    strokeDasharray="2 3"
                    dot={false}
                    connectNulls
                    isAnimationActive={false}
                  />
                </>
              ) : null}

              {showSma20 ? (
                <Line
                  type="monotone"
                  dataKey="sma20"
                  stroke="var(--chart-1)"
                  strokeWidth={1.6}
                  dot={false}
                  connectNulls
                  isAnimationActive={false}
                />
              ) : null}

              {showEma50 ? (
                <Line
                  type="monotone"
                  dataKey="ema50"
                  stroke="var(--chart-2)"
                  strokeWidth={1.6}
                  strokeDasharray="6 3"
                  dot={false}
                  connectNulls
                  isAnimationActive={false}
                />
              ) : null}

              {showDma200 ? (
                <Line
                  type="monotone"
                  dataKey="dma200"
                  stroke="var(--chart-3)"
                  strokeWidth={2.2}
                  dot={false}
                  connectNulls
                  isAnimationActive={false}
                />
              ) : null}
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {/* Volume Histogram Sub-Pane */}
        {showVolumePane ? (
          <div className="mt-1 border-t border-border/40 pt-1">
            <div className="flex items-center justify-between px-1 text-[10px] font-medium uppercase tracking-wider text-ink-secondary">
              <span>Volume</span>
              {activeCandle?.volume ? (
                <span className="font-mono tabular-nums">{formatVolume(activeCandle.volume)}</span>
              ) : null}
            </div>
            <div className="h-16 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={series}
                  syncId={syncId}
                  margin={{ top: 2, right: 8, bottom: 0, left: 0 }}
                >
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11 }}
                    tickLine={false}
                    axisLine={false}
                    minTickGap={38}
                    hide={showRsi}
                    tickFormatter={(v: string) => formatXAxisTick(v, range)}
                    className="text-ink-secondary"
                  />
                  <YAxis
                    tick={{ fontSize: 10 }}
                    tickLine={false}
                    axisLine={false}
                    width={68}
                    tickCount={2}
                    tickFormatter={(v: number) => formatVolume(v)}
                    className="text-ink-secondary"
                  />
                  <RechartsTooltip content={() => null} />
                  <Bar dataKey="volume" isAnimationActive={false} radius={[1, 1, 0, 0]}>
                    {series.map((entry, idx) => (
                      <Cell
                        key={`vol-${idx}`}
                        fill={
                          entry.rawClose >= entry.rawOpen
                            ? "var(--metric-positive)"
                            : "var(--metric-negative)"
                        }
                        fillOpacity={0.38}
                      />
                    ))}
                  </Bar>
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>
        ) : null}

        {/* RSI (14) Momentum Sub-Pane */}
        {showRsi ? (
          <div className="mt-1 border-t border-border/40 pt-1">
            <div className="flex items-center justify-between px-1 text-[10px] font-medium uppercase tracking-wider text-ink-secondary">
              <span>RSI (14)</span>
              {activeCandle?.rsi14 !== null && activeCandle?.rsi14 !== undefined ? (
                <span
                  className={cn(
                    "font-mono font-semibold tabular-nums",
                    activeCandle.rsi14 >= 70
                      ? "text-negative"
                      : activeCandle.rsi14 <= 30
                        ? "text-positive"
                        : "text-chart-5",
                  )}
                >
                  {activeCandle.rsi14.toFixed(1)}
                  {activeCandle.rsi14 >= 70 ? " · Overbought" : activeCandle.rsi14 <= 30 ? " · Oversold" : ""}
                </span>
              ) : null}
            </div>
            <div className="h-24 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={series}
                  syncId={syncId}
                  margin={{ top: 4, right: 8, bottom: 0, left: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="currentColor"
                    className="text-border/30"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11 }}
                    tickLine={false}
                    axisLine={false}
                    minTickGap={38}
                    tickFormatter={(v: string) => formatXAxisTick(v, range)}
                    className="text-ink-secondary"
                  />
                  <YAxis
                    domain={[0, 100]}
                    ticks={[30, 50, 70]}
                    tick={{ fontSize: 10 }}
                    tickLine={false}
                    axisLine={false}
                    width={68}
                    className="text-ink-secondary"
                  />
                  <RechartsTooltip content={() => null} />
                  <ReferenceLine y={70} stroke="var(--metric-negative)" strokeDasharray="3 3" strokeOpacity={0.5} />
                  <ReferenceLine y={50} stroke="currentColor" strokeDasharray="2 4" strokeOpacity={0.25} />
                  <ReferenceLine y={30} stroke="var(--metric-positive)" strokeDasharray="3 3" strokeOpacity={0.5} />
                  <Line
                    type="monotone"
                    dataKey="rsi14"
                    stroke="var(--chart-5)"
                    strokeWidth={1.6}
                    dot={false}
                    connectNulls
                    isAnimationActive={false}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>
        ) : null}
      </div>
    </TooltipProvider>
  );
}
