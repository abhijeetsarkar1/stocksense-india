import type { HistoricalCandle } from "@/lib/stock-data";

export interface EnrichedCandle extends HistoricalCandle {
  /** Original OHLC values (preserved even when Heikin Ashi transforms plotted OHLC) */
  rawOpen: number;
  rawHigh: number;
  rawLow: number;
  rawClose: number;
  /** Previous candle's close (for Hollow Candles color determination) */
  prevClose: number;
  /** Plotted [low, high] range tuple used by Recharts Bar to position wicks and bodies */
  wickRange: [number, number];
  /** Plotted OHLC (equals raw OHLC unless Heikin Ashi mode is active) */
  plotOpen: number;
  plotHigh: number;
  plotLow: number;
  plotClose: number;
  /** Technical overlays */
  sma20: number | null;
  ema50: number | null;
  dma200: number | null;
  bbUpper: number | null;
  bbMiddle: number | null;
  bbLower: number | null;
  rsi14: number | null;
}

/**
 * Computes Heikin Ashi transformed OHLC candles from raw candles.
 * Formula:
 *   HA Close = (O + H + L + C) / 4
 *   HA Open  = (prev HA Open + prev HA Close) / 2 (first candle: (O + C) / 2)
 *   HA High  = max(H, HA Open, HA Close)
 *   HA Low   = min(L, HA Open, HA Close)
 */
export function toHeikinAshi(candles: HistoricalCandle[]): HistoricalCandle[] {
  const out: HistoricalCandle[] = [];
  for (let i = 0; i < candles.length; i++) {
    const c = candles[i]!;
    const haClose = (c.open + c.high + c.low + c.close) / 4;
    const prev = out[i - 1];
    const haOpen = prev ? (prev.open + prev.close) / 2 : (c.open + c.close) / 2;
    const haHigh = Math.max(c.high, haOpen, haClose);
    const haLow = Math.min(c.low, haOpen, haClose);
    out.push({
      ...c,
      open: Number(haOpen.toFixed(2)),
      high: Number(haHigh.toFixed(2)),
      low: Number(haLow.toFixed(2)),
      close: Number(haClose.toFixed(2)),
    });
  }
  return out;
}

/** Simple Moving Average */
export function computeSMA(values: number[], period: number): (number | null)[] {
  if (period <= 0) return values.map(() => null);
  const out: (number | null)[] = new Array(values.length).fill(null);
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i]!;
    if (i >= period) sum -= values[i - period]!;
    if (i >= period - 1) {
      out[i] = Number((sum / period).toFixed(2));
    }
  }
  return out;
}

/** Exponential Moving Average (seeded with initial SMA) */
export function computeEMA(values: number[], period: number): (number | null)[] {
  if (period <= 0 || values.length < period) return values.map(() => null);
  const out: (number | null)[] = new Array(values.length).fill(null);
  let sum = 0;
  for (let i = 0; i < period; i++) sum += values[i]!;
  let ema = sum / period;
  out[period - 1] = Number(ema.toFixed(2));
  const k = 2 / (period + 1);
  for (let i = period; i < values.length; i++) {
    ema = (values[i]! - ema) * k + ema;
    out[i] = Number(ema.toFixed(2));
  }
  return out;
}

/** Bollinger Bands (SMA +/- multiplier * population standard deviation) */
export function computeBollingerBands(
  values: number[],
  period = 20,
  multiplier = 2,
): {
  middle: (number | null)[];
  upper: (number | null)[];
  lower: (number | null)[];
} {
  const middle = computeSMA(values, period);
  const upper: (number | null)[] = new Array(values.length).fill(null);
  const lower: (number | null)[] = new Array(values.length).fill(null);

  for (let i = period - 1; i < values.length; i++) {
    const mean = middle[i]!;
    let variance = 0;
    for (let j = i - period + 1; j <= i; j++) {
      const diff = values[j]! - mean;
      variance += diff * diff;
    }
    const std = Math.sqrt(variance / period);
    upper[i] = Number((mean + multiplier * std).toFixed(2));
    lower[i] = Number((mean - multiplier * std).toFixed(2));
  }

  return { middle, upper, lower };
}

/** Wilder's Relative Strength Index (RSI) */
export function computeRSI(values: number[], period = 14): (number | null)[] {
  const out: (number | null)[] = new Array(values.length).fill(null);
  if (period <= 0 || values.length <= period) return out;

  let avgGain = 0;
  let avgLoss = 0;
  for (let i = 1; i <= period; i++) {
    const delta = values[i]! - values[i - 1]!;
    if (delta > 0) avgGain += delta;
    else avgLoss += Math.abs(delta);
  }
  avgGain /= period;
  avgLoss /= period;

  out[period] = avgLoss === 0 ? 100 : Number((100 - 100 / (1 + avgGain / avgLoss)).toFixed(2));

  for (let i = period + 1; i < values.length; i++) {
    const delta = values[i]! - values[i - 1]!;
    const gain = delta > 0 ? delta : 0;
    const loss = delta < 0 ? Math.abs(delta) : 0;
    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;
    out[i] = avgLoss === 0 ? 100 : Number((100 - 100 / (1 + avgGain / avgLoss)).toFixed(2));
  }

  return out;
}

/**
 * Computes the gradient stop offset (0 at top/maxPrice, 1 at bottom/minPrice)
 * where the Baseline chart splits between green (above baseline) and red (below baseline).
 */
export function computeBaselineOffset(minPrice: number, maxPrice: number, baseline: number): number {
  if (maxPrice <= minPrice) return 0.5;
  if (baseline >= maxPrice) return 0;
  if (baseline <= minPrice) return 1;
  return (maxPrice - baseline) / (maxPrice - minPrice);
}

/** Computes the arithmetic average closing price over a list of candles (used for Baseline) */
export function computePeriodAverage(candles: HistoricalCandle[]): number {
  if (!candles.length) return 0;
  let sum = 0;
  for (const c of candles) sum += c.close;
  return Number((sum / candles.length).toFixed(2));
}

/** Enriches a candle series with optional Heikin Ashi coordinates + technical studies */
export function buildEnrichedSeries(
  candles: HistoricalCandle[],
  useHeikinAshi: boolean,
  previousClose?: number,
  dma200Period = 200,
): EnrichedCandle[] {
  if (!candles.length) return [];
  const plotted = useHeikinAshi ? toHeikinAshi(candles) : candles;
  const closes = candles.map((c) => c.close);
  const sma20 = computeSMA(closes, 20);
  const ema50 = computeEMA(closes, 50);
  const dma200 = computeSMA(closes, dma200Period);
  const bb = computeBollingerBands(closes, 20, 2);
  const rsi14 = computeRSI(closes, 14);

  return candles.map((raw, i) => {
    const p = plotted[i]!;
    const prevClose = i === 0 ? (previousClose ?? raw.open) : candles[i - 1]!.close;
    const lo = Math.min(p.low, p.open, p.close);
    const hi = Math.max(p.high, p.open, p.close);
    return {
      ...raw,
      open: p.open,
      high: hi,
      low: lo,
      close: p.close,
      rawOpen: raw.open,
      rawHigh: raw.high,
      rawLow: raw.low,
      rawClose: raw.close,
      prevClose,
      wickRange: [lo, hi],
      plotOpen: p.open,
      plotHigh: hi,
      plotLow: lo,
      plotClose: p.close,
      sma20: sma20[i] ?? null,
      ema50: ema50[i] ?? null,
      dma200: dma200[i] ?? null,
      bbUpper: bb.upper[i] ?? null,
      bbMiddle: bb.middle[i] ?? null,
      bbLower: bb.lower[i] ?? null,
      rsi14: rsi14[i] ?? null,
    };
  });
}
