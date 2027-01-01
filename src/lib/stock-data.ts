import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import {
  CURATED_PEER_FALLBACKS,
  FALLBACK_PEER_SEEDS,
  normalizeParentSector,
} from "../data/peerFallbacks";
import { computeVerdict } from "./analysis";
import { computeIntrinsicValuation, type ValuationSummary } from "./valuation";
import {
  executeValuationAgentAudit,
  testByokProviderConnection,
  type ByokProvider,
  type ByokTestConnectionRequest,
  type ByokTestConnectionResponse,
  type ValuationAgentRequest,
  type ValuationAgentResponse,
} from "./valuation-agent";
import {
  buildEducationalGttPlan,
  buildLakshmiSystemPrompt,
  buildPlainGrowthDrivers,
  buildScopeMismatchReply,
  detectScopeMismatch,
  generateDeterministicLakshmiReply,
  isSameAsActiveStock,
  type ActiveStockMeta,
  type AdvisorProfile,
  type InvestorGoalProfile,
  type LakshmiBasketStock,
  type LakshmiDiscoveryCard,
  type LakshmiInstitutionalOwnership,
  type LakshmiPortfolioBasket,
  type LakshmiRecommendedStock,
  type LakshmiScopeMismatch,
  type LakshmiScopeMode,
  type LakshmiStockContext,
  type LakshmiTopFundHolder,
  type LakshmiTraceStep,
  type RiskBucketId,
} from "./lakshmi-engine";
import type { LakshmiLanguageCode } from "./lakshmi-languages";

export type Ticker = string;

export type MetricKey =
  | "pe"
  | "forwardPe"
  | "peg"
  | "evEbitda"
  | "pb"
  | "divYield"
  | "roe"
  | "roce"
  | "opm"
  | "netMargin"
  | "revCagr3"
  | "revCagr5"
  | "profitCagr3"
  | "profitCagr5"
  | "cfoEbitda"
  | "debtEquity"
  | "interestCoverage"
  | "promoter"
  | "pledge"
  | "instHolding"
  | "roa"
  | "nim"
  | "gnpa"
  | "nnpa"
  | "car";

export interface MetricPoint {
  value: number;
  sectorMedian: number;
  fiveYearMedian: number;
  neutralReason?: string;
}

export interface HoldingTrend {
  quarters: string[];
  fii: number[];
  dii: number[];
}

export interface HistoricalCandle {
  date: string;
  timestamp?: number | undefined;
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number | undefined;
}

export type ChartRangeKey = "1D" | "5D" | "1M" | "3M" | "6M" | "YTD" | "1Y" | "5Y";

export interface ChartSeriesResult {
  candles: HistoricalCandle[];
  interval: string;
  previousClose?: number | undefined;
  isLive: boolean;
}

export interface StockSummary {
  ticker: Ticker;
  name: string;
  sector: string;
  industry?: string | undefined;
  isBank: boolean;
  aliases: string[];
}

export interface Stock extends StockSummary {
  price: number;
  marketCapCr: number;
  metrics: Partial<Record<MetricKey, MetricPoint>>;
  holding: HoldingTrend;
  history?: HistoricalCandle[] | undefined;
  isLive?: boolean | undefined;
}

export type PeerMetricKey =
  | "marketCapCr"
  | "price"
  | "pe"
  | "peg"
  | "pb"
  | "roe"
  | "roce"
  | "roa"
  | "nim"
  | "gnpa"
  | "debtEquity"
  | "growth3"
  | "opm";

export type PeerRow = { ticker: string; name: string } & Record<PeerMetricKey, number | null>;

export type Sentiment = "Bullish" | "Neutral" | "Bearish";

export interface NewsItem {
  id: string;
  headline: string;
  summary: string;
  date: string;
  outlet: string;
  sentiment: Sentiment;
  url?: string | undefined;
}

export interface MacroItem {
  id: string;
  category: "Sector" | "Macro" | "Policy";
  headline: string;
  summary: string;
  date: string;
  sentiment: Sentiment;
  url?: string | undefined;
}

export type Rating = "Buy" | "Accumulate" | "Hold" | "Sell";

export type AgencyType = "brokerage" | "credit-rating" | "consensus";

export interface BrokerCall {
  broker: string;
  rating: Rating;
  target: number;
  date: string;
  url?: string | undefined;
  rationale?: string | undefined;
  agencyType?: AgencyType | undefined;
  creditGrade?: string | undefined;
}
export type SyncStatus = "updated" | "no_new_data" | "fallback";

export type PeerResolutionTier =
  | "sub-industry"
  | "sector-widened"
  | "screener-fallback"
  | "curated-fallback";

export interface SourceMeta {
  source: string;
  asOf: string;
  checkedAt?: string;
  syncStatus?: SyncStatus;
  peerTier?: PeerResolutionTier | undefined;
}

export interface Sourced<T> extends SourceMeta {
  items: T;
}

export interface StatementRow {
  label: string;
  values: (number | null)[];
  isPercent?: boolean | undefined;
  isHighlight?: boolean | undefined;
  isPerShare?: boolean | undefined;
  isDerived?: boolean | undefined;
}

export interface StatementTable {
  periods: string[];
  rows: StatementRow[];
  pdfLinks?: (string | null)[] | undefined;
  pdfRowLabel?: string | undefined;
}

export interface UpcomingQuarterExpectation {
  nextQuarterLabel: string;
  expectedNetProfitCr: number | null;
  expectedEps: number | null;
  expectedSalesCr: number | null;
  expectedYoYGrowthPct: number | null;
  analystCount?: number | undefined;
  earningsDate?: string | undefined;
  sourceLabel: "Street Consensus Estimate" | "Implied Quarterly Run-Rate";
  marketNote: string;
}

export type ReportingBasis = "consolidated" | "standalone";

export interface FinancialStatements {
  quarterly: StatementTable;
  profitLoss: StatementTable;
  balanceSheet: StatementTable;
  cashFlow: StatementTable;
  reportingBasis?: ReportingBasis | undefined;
  upcomingExpectation?: UpcomingQuarterExpectation | undefined;
  investorRelationsUrl?: string | undefined;
  companyWebsiteUrl?: string | undefined;
  bseFilingsUrl?: string | undefined;
  isLive: boolean;
}

export interface StockBundle {
  stock: Stock;
  asOf: string;
  fundamentals: SourceMeta;
  statements?: Sourced<FinancialStatements> | undefined;
  institutionalOwnership?: LakshmiInstitutionalOwnership | undefined;
  valuation?: ValuationSummary | undefined;
  niftyHistory?: HistoricalCandle[] | undefined;
  yahooBeta?: number | undefined;
  peers: Sourced<PeerRow[]>;
  news: Sourced<NewsItem[]>;
  macro: Sourced<MacroItem[]>;
  brokers: Sourced<BrokerCall[]>;
}

/* ------------------------------------------------------------------ */
/* Curated fallback tables & synthetic history generator               */
/* ------------------------------------------------------------------ */

const DATA_AS_OF = "2026-12-24";
const QUARTERS = ["Dec 2025", "Mar 2026", "Jun 2026", "Sep 2026"];

const m = (value: number, sectorMedian: number, fiveYearMedian: number): MetricPoint => ({
  value,
  sectorMedian,
  fiveYearMedian,
});

function buildSyntheticHistory(endPrice: number, points = 520): HistoricalCandle[] {
  const out: HistoricalCandle[] = [];
  const now = new Date("2026-12-24T15:30:00+05:30");
  const baseVol = Math.max(250_000, Math.round(5_000_000_000 / Math.max(endPrice, 50)));

  // Deterministic seeded pseudo-random walk (realistic equity path, never a periodic sine wave)
  let seed = Math.max(1, Math.round(endPrice * 137) + points * 31);
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0x100000000;
  };

  const tradingDays: Date[] = [];
  for (let i = points; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    if (d.getDay() === 0 || d.getDay() === 6) continue;
    tradingDays.push(d);
  }
  if (!tradingDays.length) return out;

  // Build normalized log-return walk anchored exactly to endPrice on the final bar
  const rawCloses: number[] = [100];
  for (let idx = 1; idx < tradingDays.length; idx++) {
    const shock = (nextRand() - 0.485) * 0.026;
    const prev = rawCloses[idx - 1]!;
    rawCloses.push(Math.max(10, prev * (1 + shock)));
  }
  const scale = endPrice / (rawCloses[rawCloses.length - 1] || 100);

  for (let idx = 0; idx < tradingDays.length; idx++) {
    const d = tradingDays[idx]!;
    const close = idx === tradingDays.length - 1 ? endPrice : Number(Math.max(1, rawCloses[idx]! * scale).toFixed(2));
    const prevClose = idx > 0 ? out[idx - 1]!.close : Number((close * 0.996).toFixed(2));
    const gap = (nextRand() - 0.5) * 0.008;
    const open = Number(Math.max(1, prevClose * (1 + gap)).toFixed(2));
    const upperWick = 1 + nextRand() * 0.012;
    const lowerWick = 1 - nextRand() * 0.012;
    const high = Number((Math.max(open, close) * upperWick).toFixed(2));
    const low = Number(Math.max(1, Math.min(open, close) * lowerWick).toFixed(2));
    const moveMag = Math.abs(close - open) / Math.max(open, 1);
    const volFactor = 0.55 + nextRand() * 0.9 + Math.min(moveMag * 18, 1.2);
    out.push({
      date: d.toISOString().slice(0, 10),
      timestamp: d.getTime(),
      open,
      high,
      low,
      close,
      volume: Math.round(baseVol * volFactor),
    });
  }
  return out;
}

function buildSyntheticIntradayHistory(endPrice: number, range: "1D" | "5D"): ChartSeriesResult {
  const candles: HistoricalCandle[] = [];
  const stepMinutes = range === "1D" ? 5 : 15;
  const daysCount = range === "1D" ? 1 : 5;
  const barsPerDay = Math.floor((6 * 60 + 15) / stepMinutes); // 09:15 to 15:30 IST
  const totalBars = daysCount * barsPerDay;
  const startPrice = Number((endPrice * (range === "1D" ? 0.992 : 0.978)).toFixed(2));
  const previousClose = Number((endPrice * 0.991).toFixed(2));
  const drift = (endPrice - startPrice) / Math.max(totalBars - 1, 1);
  const baseVol = Math.max(12_000, Math.round(180_000_000 / Math.max(endPrice, 50)));

  const tradingDays: Date[] = [];
  const anchor = new Date("2026-12-24T09:15:00+05:30");
  const cursorDay = new Date(anchor.getTime());
  while (tradingDays.length < daysCount) {
    if (cursorDay.getDay() !== 0 && cursorDay.getDay() !== 6) {
      tradingDays.unshift(new Date(cursorDay.getTime()));
    }
    cursorDay.setDate(cursorDay.getDate() - 1);
  }

  let idx = 0;
  let prevClose = startPrice;
  for (const day of tradingDays) {
    for (let b = 0; b < barsPerDay; b++) {
      const ts = new Date(day.getTime() + b * stepMinutes * 60 * 1000);
      const isLast = idx === totalBars - 1;
      const noise = Math.sin(idx * 0.65) * endPrice * 0.0022 + Math.cos(idx * 1.3) * endPrice * 0.0012;
      const open = Number(prevClose.toFixed(2));
      const close = isLast ? endPrice : Number(Math.max(1, startPrice + drift * idx + noise).toFixed(2));
      const spread = Math.max(Math.abs(close - open) * 0.45, endPrice * 0.0012);
      const high = Number((Math.max(open, close) + spread).toFixed(2));
      const low = Number(Math.max(1, Math.min(open, close) - spread).toFixed(2));
      // U-shaped intraday volume curve (higher near open and close)
      const sessionPos = b / Math.max(barsPerDay - 1, 1);
      const uShape = 1.6 - 2.4 * sessionPos * (1 - sessionPos);
      const volume = Math.round(baseVol * uShape * (0.8 + Math.abs(Math.sin(idx * 2.1)) * 0.5));
      const tsSec = Math.floor(ts.getTime() / 1000);
      candles.push({
        date: range === "1D" ? formatIstTime(tsSec) : formatIstShortDateTime(tsSec),
        timestamp: ts.getTime(),
        open,
        high,
        low,
        close,
        volume,
      });
      prevClose = close;
      idx++;
    }
  }

  return {
    candles,
    interval: range === "1D" ? "5m" : "15m",
    previousClose,
    isLive: false,
  };
}

const SAMPLE_STOCKS: Record<string, Stock> = {
  RELIANCE: {
    ticker: "RELIANCE",
    name: "Reliance Industries",
    sector: "Energy & Conglomerates",
    isBank: false,
    aliases: ["RIL", "RELIANCEINDUSTRIES"],
    price: 1452.3,
    marketCapCr: 1965000,
    metrics: {
      pe: m(24.6, 18.0, 25.8),
      forwardPe: m(21.3, 16.0, 22.0),
      peg: m(2.1, 1.6, 1.9),
      evEbitda: m(12.8, 8.5, 13.1),
      pb: m(2.3, 1.9, 2.2),
      divYield: m(0.4, 2.6, 0.5),
      roe: m(9.2, 13.5, 9.0),
      roce: m(10.1, 14.0, 9.8),
      opm: m(17.2, 12.5, 16.8),
      netMargin: m(8.1, 7.0, 8.4),
      revCagr3: m(11.4, 9.0, 10.2),
      revCagr5: m(12.6, 8.5, 11.0),
      profitCagr3: m(8.2, 10.5, 9.5),
      profitCagr5: m(11.8, 9.0, 11.0),
      cfoEbitda: m(106, 78, 96),
      debtEquity: m(0.44, 0.6, 0.48),
      interestCoverage: m(6.2, 7.5, 5.8),
      promoter: m(50.1, 51.0, 50.3),
      pledge: m(0, 0, 0),
      instHolding: m(37.2, 34.0, 38.5),
    },
    holding: { quarters: QUARTERS, fii: [19.6, 19.3, 19.0, 18.8], dii: [17.9, 18.1, 18.2, 18.4] },
    history: buildSyntheticHistory(1452.3),
  },
  TCS: {
    ticker: "TCS",
    name: "Tata Consultancy Services",
    sector: "IT Services",
    isBank: false,
    aliases: ["TATACONSULTANCY", "TATACONSULTANCYSERVICES"],
    price: 3284.5,
    marketCapCr: 1188000,
    metrics: {
      pe: m(31.2, 25.0, 28.4),
      forwardPe: m(28.0, 22.5, 26.0),
      peg: m(2.9, 2.0, 2.4),
      evEbitda: m(21.5, 16.8, 20.2),
      pb: m(13.6, 7.2, 12.8),
      divYield: m(1.9, 1.7, 1.6),
      roe: m(48.2, 26.0, 44.5),
      roce: m(61.5, 32.0, 56.0),
      opm: m(26.4, 21.5, 26.9),
      netMargin: m(19.1, 15.2, 19.4),
      revCagr3: m(10.8, 10.5, 12.1),
      revCagr5: m(10.2, 10.8, 10.0),
      profitCagr3: m(9.4, 9.0, 10.6),
      profitCagr5: m(10.6, 9.5, 9.8),
      cfoEbitda: m(96, 88, 94),
      debtEquity: m(0.08, 0.12, 0.09),
      interestCoverage: m(68, 40, 62),
      promoter: m(71.8, 45.0, 72.2),
      pledge: m(0.3, 0, 0.4),
      instHolding: m(23.4, 40.0, 22.5),
    },
    holding: { quarters: QUARTERS, fii: [12.9, 12.6, 12.4, 12.1], dii: [10.4, 10.7, 11.0, 11.3] },
    history: buildSyntheticHistory(3284.5),
  },
  HDFCBANK: {
    ticker: "HDFCBANK",
    name: "HDFC Bank",
    sector: "Private Banks",
    isBank: true,
    aliases: ["HDFC", "HDFCBANKLTD"],
    price: 1846.2,
    marketCapCr: 1412000,
    metrics: {
      pe: m(18.2, 17.5, 21.4),
      forwardPe: m(16.4, 15.5, 18.6),
      peg: m(1.3, 1.2, 1.5),
      pb: m(2.6, 2.4, 3.3),
      divYield: m(1.2, 1.0, 1.1),
      roe: m(15.6, 14.2, 16.4),
      roa: m(1.8, 1.3, 1.9),
      nim: m(3.5, 3.4, 4.0),
      gnpa: m(1.3, 2.6, 1.3),
      nnpa: m(0.4, 0.7, 0.4),
      car: m(19.2, 16.8, 18.6),
      netMargin: m(21.5, 17.0, 22.8),
      revCagr3: m(24.5, 15.0, 17.0),
      revCagr5: m(19.8, 13.5, 16.5),
      profitCagr3: m(21.2, 18.0, 19.0),
      profitCagr5: m(18.4, 16.0, 18.8),
      promoter: {
        value: 0,
        sectorMedian: 26.0,
        fiveYearMedian: 0,
        neutralReason: "No identified promoter in this sample set, so it is not scored.",
      },
      pledge: m(0, 0, 0),
      instHolding: m(83.9, 55.0, 82.0),
    },
    holding: { quarters: QUARTERS, fii: [47.8, 48.3, 48.9, 49.2], dii: [35.6, 35.2, 34.9, 34.7] },
    history: buildSyntheticHistory(1846.2),
  },
  INFY: {
    ticker: "INFY",
    name: "Infosys",
    sector: "IT Services",
    isBank: false,
    aliases: ["INFOSYS"],
    price: 1568.7,
    marketCapCr: 651000,
    metrics: {
      pe: m(23.4, 25.0, 26.2),
      forwardPe: m(21.0, 22.5, 23.8),
      peg: m(1.9, 2.0, 2.2),
      evEbitda: m(15.9, 16.8, 17.5),
      pb: m(7.4, 7.2, 7.9),
      divYield: m(2.7, 1.7, 2.4),
      roe: m(31.8, 26.0, 29.5),
      roce: m(40.2, 32.0, 37.8),
      opm: m(24.1, 21.5, 24.8),
      netMargin: m(16.8, 15.2, 17.4),
      revCagr3: m(12.4, 10.5, 13.6),
      revCagr5: m(13.1, 10.8, 11.9),
      profitCagr3: m(8.6, 9.0, 10.2),
      profitCagr5: m(10.9, 9.5, 10.4),
      cfoEbitda: m(92, 88, 90),
      debtEquity: m(0.1, 0.12, 0.11),
      interestCoverage: m(55, 40, 58),
      promoter: m(14.6, 45.0, 13.9),
      pledge: m(0, 0, 0),
      instHolding: m(70.8, 40.0, 68.0),
    },
    holding: { quarters: QUARTERS, fii: [33.2, 32.9, 32.4, 32.0], dii: [37.1, 37.6, 38.2, 38.8] },
    history: buildSyntheticHistory(1568.7),
  },
  TMPV: {
    ticker: "TMPV",
    name: "Tata Motors Passenger Vehicles",
    sector: "Automobiles",
    isBank: false,
    aliases: ["TATAMOTORS", "TATAMOTORSPV", "TATAMOTORSPASSENGERVEHICLES"],
    price: 412.6,
    marketCapCr: 152000,
    metrics: {
      pe: m(9.8, 22.0, 14.5),
      forwardPe: m(11.6, 19.0, 12.8),
      peg: m(0.9, 1.5, 1.2),
      evEbitda: m(5.4, 12.0, 6.8),
      pb: m(1.6, 4.2, 2.4),
      divYield: m(1.4, 1.0, 0.6),
      roe: m(11.2, 16.5, 8.4),
      roce: m(9.6, 18.0, 9.0),
      opm: m(6.8, 12.4, 8.9),
      netMargin: m(3.1, 7.8, 2.6),
      revCagr3: m(5.2, 13.0, 9.8),
      revCagr5: m(6.1, 11.5, 7.4),
      profitCagr3: m(4.1, 16.0, 12.0),
      profitCagr5: m(3.8, 12.5, 6.0),
      cfoEbitda: m(58, 76, 71),
      debtEquity: m(1.24, 0.35, 1.6),
      interestCoverage: m(2.9, 9.5, 2.4),
      promoter: m(42.6, 52.0, 43.9),
      pledge: m(5.8, 0.5, 3.1),
      instHolding: m(32.7, 38.0, 33.5),
    },
    holding: { quarters: QUARTERS, fii: [18.4, 17.6, 16.9, 16.1], dii: [16.2, 16.5, 16.4, 16.6] },
    history: buildSyntheticHistory(412.6),
  },
};

const CORE_TICKERS = Object.keys(SAMPLE_STOCKS);

export function derivePeg(
  pe: number | null | undefined,
  growthPct: number | null | undefined,
): number | null {
  if (typeof pe !== "number" || !Number.isFinite(pe) || pe <= 0) return null;
  if (typeof growthPct !== "number" || !Number.isFinite(growthPct) || growthPct <= 1) return null;
  return Number((pe / growthPct).toFixed(2));
}

export function finalizePeerRow(row: PeerRow): PeerRow {
  const peg = row.peg ?? derivePeg(row.pe, row.growth3);
  return peg === row.peg ? row : { ...row, peg };
}

export function isPeerRowPopulated(row: PeerRow): boolean {
  const numericFields: (number | null)[] = [
    row.marketCapCr,
    row.price,
    row.pe,
    row.peg,
    row.pb,
    row.roe,
    row.roce,
    row.roa,
    row.nim,
    row.gnpa,
    row.debtEquity,
    row.growth3,
    row.opm,
  ];
  const nonNullCount = numericFields.filter((v) => v !== null && Number.isFinite(v)).length;
  return (row.price !== null || row.marketCapCr !== null) && nonNullCount >= 2;
}

const peer = (
  ticker: string,
  name: string,
  v: Partial<Record<PeerMetricKey, number>>,
): PeerRow =>
  finalizePeerRow({
    ticker,
    name,
    marketCapCr: v.marketCapCr ?? null,
    price: v.price ?? null,
    pe: v.pe ?? null,
    peg: v.peg ?? null,
    pb: v.pb ?? null,
    roe: v.roe ?? null,
    roce: v.roce ?? null,
    roa: v.roa ?? null,
    nim: v.nim ?? null,
    gnpa: v.gnpa ?? null,
    debtEquity: v.debtEquity ?? null,
    growth3: v.growth3 ?? null,
    opm: v.opm ?? null,
  });

const OTHER_PEERS: Record<string, PeerRow> = {
  ONGC: peer("ONGC", "Oil & Natural Gas Corp", { marketCapCr: 312000, price: 248.1, pe: 8.4, peg: 1.1, pb: 0.9, roe: 13.8, roce: 14.6, debtEquity: 0.42, growth3: 9.6, opm: 18.4 }),
  IOC: peer("IOC", "Indian Oil Corp", { marketCapCr: 228000, price: 161.5, pe: 11.2, peg: 1.8, pb: 1.2, roe: 11.4, roce: 12.1, debtEquity: 0.78, growth3: 8.1, opm: 6.2 }),
  BPCL: peer("BPCL", "Bharat Petroleum", { marketCapCr: 142000, price: 327.4, pe: 10.1, peg: 1.4, pb: 1.7, roe: 16.9, roce: 15.8, debtEquity: 0.64, growth3: 10.3, opm: 5.9 }),
  HCLTECH: peer("HCLTECH", "HCL Technologies", { marketCapCr: 462000, price: 1702.3, pe: 26.1, peg: 2.3, pb: 6.4, roe: 24.6, roce: 30.8, debtEquity: 0.07, growth3: 11.9, opm: 21.8 }),
  WIPRO: peer("WIPRO", "Wipro", { marketCapCr: 268000, price: 256.4, pe: 20.2, peg: 2.6, pb: 3.3, roe: 16.4, roce: 19.9, debtEquity: 0.19, growth3: 6.4, opm: 17.1 }),
  TECHM: peer("TECHM", "Tech Mahindra", { marketCapCr: 152000, price: 1554.0, pe: 34.8, pb: 5.6, roe: 14.5, roce: 18.2, debtEquity: 0.08, growth3: 5.8, opm: 12.4 }),
  LTIM: peer("LTIM", "LTIMindtree", { marketCapCr: 168000, price: 5680.0, pe: 35.2, pb: 7.9, roe: 23.4, roce: 29.8, debtEquity: 0.1, growth3: 12.8, opm: 17.2 }),
  ICICIBANK: peer("ICICIBANK", "ICICI Bank", { marketCapCr: 1010000, price: 1418.6, pe: 17.4, peg: 1.1, pb: 2.9, roe: 17.8, roa: 2.2, nim: 4.3, gnpa: 1.7, growth3: 18.6 }),
  SBIN: peer("SBIN", "State Bank of India", { marketCapCr: 742000, price: 831.2, pe: 9.6, peg: 0.8, pb: 1.5, roe: 17.1, roa: 1.0, nim: 3.0, gnpa: 1.9, growth3: 14.2 }),
  KOTAKBANK: peer("KOTAKBANK", "Kotak Mahindra Bank", { marketCapCr: 428000, price: 2152.9, pe: 19.8, peg: 1.6, pb: 2.5, roe: 13.2, roa: 2.3, nim: 4.6, gnpa: 1.5, growth3: 16.8 }),
  AXISBANK: peer("AXISBANK", "Axis Bank", { marketCapCr: 374000, price: 1205.0, pe: 13.8, pb: 2.1, roe: 16.4, roa: 1.7, nim: 4.0, gnpa: 1.5, growth3: 17.4 }),
  MARUTI: peer("MARUTI", "Maruti Suzuki", { marketCapCr: 498000, price: 15840, pe: 27.2, peg: 1.9, pb: 4.6, roe: 15.9, roce: 20.8, debtEquity: 0.01, growth3: 14.9, opm: 11.6 }),
  "M&M": peer("M&M", "Mahindra & Mahindra", { marketCapCr: 438000, price: 3522.5, pe: 29.4, peg: 1.6, pb: 5.1, roe: 18.6, roce: 15.2, debtEquity: 0.42, growth3: 17.8, opm: 14.2 }),
  HYUNDAI: peer("HYUNDAI", "Hyundai Motor India", { marketCapCr: 172000, price: 2118.4, pe: 28.6, peg: 2.4, pb: 9.8, roe: 34.1, roce: 42.0, debtEquity: 0.05, growth3: 9.2, opm: 12.9 }),
  ETERNAL: peer("ETERNAL", "Eternal Ltd (Zomato)", { marketCapCr: 235000, price: 244.0, pe: 185.0, pb: 7.8, roe: 3.8, roce: 4.9, debtEquity: 0.06, growth3: 54.0, opm: 4.8 }),
  SWIGGY: peer("SWIGGY", "Swiggy Ltd", { marketCapCr: 92000, price: 405.0, pb: 8.6, roe: -18.5, roce: -14.2, debtEquity: 0.14, growth3: 36.2, opm: -12.4 }),
  NYKAA: peer("NYKAA", "FSN E-Commerce (Nykaa)", { marketCapCr: 52500, price: 183.5, pe: 420.0, pb: 36.2, roe: 5.4, roce: 9.2, debtEquity: 0.62, growth3: 26.8, opm: 6.1 }),
  NAUKRI: peer("NAUKRI", "Info Edge (India)", { marketCapCr: 96500, price: 7450.0, pe: 86.4, pb: 3.1, roe: 4.2, roce: 5.6, debtEquity: 0.02, growth3: 16.5, opm: 36.8 }),
  PAYTM: peer("PAYTM", "One 97 Communications (Paytm)", { marketCapCr: 58000, price: 910.0, pb: 4.1, roe: -9.8, roce: -7.4, debtEquity: 0.04, growth3: 14.2, opm: -8.5 }),
  POLICYBZR: peer("POLICYBZR", "PB Fintech (Policybazaar)", { marketCapCr: 78500, price: 1710.0, pe: 215.0, pb: 12.4, roe: 4.6, roce: 5.8, debtEquity: 0.05, growth3: 38.4, opm: 3.2 }),
  INDIAMART: peer("INDIAMART", "IndiaMART InterMESH", { marketCapCr: 14200, price: 2360.0, pe: 28.4, pb: 6.8, roe: 21.6, roce: 27.4, debtEquity: 0.02, growth3: 18.9, opm: 31.5 }),
  DELHIVERY: peer("DELHIVERY", "Delhivery Ltd", { marketCapCr: 26800, price: 362.0, pe: 142.0, pb: 2.9, roe: 1.8, roce: 2.4, debtEquity: 0.18, growth3: 12.1, opm: 4.2 }),
  DMART: peer("DMART", "Avenue Supermarts (DMart)", { marketCapCr: 268000, price: 4120.0, pe: 94.5, pb: 12.8, roe: 14.2, roce: 18.8, debtEquity: 0.04, growth3: 18.4, opm: 7.9 }),
  TRENT: peer("TRENT", "Trent Ltd", { marketCapCr: 196000, price: 5510.0, pe: 128.0, pb: 36.5, roe: 29.8, roce: 31.2, debtEquity: 0.36, growth3: 44.5, opm: 15.8 }),
  JUBLFOOD: peer("JUBLFOOD", "Jubilant FoodWorks", { marketCapCr: 44500, price: 674.0, pe: 112.0, pb: 19.6, roe: 12.4, roce: 14.1, debtEquity: 1.45, growth3: 14.2, opm: 19.8 }),
  DEVYANI: peer("DEVYANI", "Devyani International", { marketCapCr: 21800, price: 181.0, pe: 195.0, pb: 18.2, roe: 6.8, roce: 9.5, debtEquity: 1.62, growth3: 19.6, opm: 17.4 }),
  WESTLIFE: peer("WESTLIFE", "Westlife Foodworld (McDonald's)", { marketCapCr: 12400, price: 795.0, pe: 168.0, pb: 21.4, roe: 11.8, roce: 13.6, debtEquity: 1.88, growth3: 15.1, opm: 14.8 }),
  SAPPHIRE: peer("SAPPHIRE", "Sapphire Foods India", { marketCapCr: 10800, price: 338.0, pe: 145.0, pb: 8.1, roe: 5.4, roce: 8.9, debtEquity: 0.94, growth3: 16.4, opm: 17.2 }),
  RBA: peer("RBA", "Restaurant Brands Asia (Burger King)", { marketCapCr: 4600, price: 92.0, pb: 6.2, roe: -14.2, roce: -4.8, debtEquity: 2.1, growth3: 18.5, opm: 10.6 }),
  BARBEQUE: peer("BARBEQUE", "Barbeque-Nation Hospitality", { marketCapCr: 1680, price: 430.0, pb: 4.3, roe: -3.2, roce: 4.1, debtEquity: 1.95, growth3: 11.4, opm: 16.2 }),
  PERSISTENT: peer("PERSISTENT", "Persistent Systems", { marketCapCr: 84500, price: 5450.0, pe: 64.2, pb: 16.2, roe: 25.4, roce: 31.6, debtEquity: 0.08, growth3: 24.8, opm: 17.4 }),
  COFORGE: peer("COFORGE", "Coforge Ltd", { marketCapCr: 52000, price: 7780.0, pe: 58.4, pb: 13.8, roe: 23.1, roce: 27.4, debtEquity: 0.14, growth3: 18.2, opm: 16.1 }),
  INDUSINDBK: peer("INDUSINDBK", "IndusInd Bank", { marketCapCr: 76000, price: 975.0, pe: 10.2, pb: 1.2, roe: 13.1, roa: 1.5, nim: 4.1, gnpa: 2.1, growth3: 14.8 }),
  BANKBARODA: peer("BANKBARODA", "Bank of Baroda", { marketCapCr: 124000, price: 240.0, pe: 6.8, pb: 1.0, roe: 16.4, roa: 1.1, nim: 3.1, gnpa: 2.5, growth3: 13.2 }),
  PNB: peer("PNB", "Punjab National Bank", { marketCapCr: 116000, price: 101.0, pe: 8.4, pb: 1.0, roe: 12.2, roa: 0.8, nim: 2.9, gnpa: 4.5, growth3: 12.1 }),
  CIPLA: peer("CIPLA", "Cipla Ltd", { marketCapCr: 121000, price: 1498.0, pe: 26.4, pb: 4.4, roe: 16.8, roce: 21.4, debtEquity: 0.02, growth3: 11.2, opm: 24.8 }),
  DRREDDY: peer("DRREDDY", "Dr. Reddy's Laboratories", { marketCapCr: 108000, price: 1295.0, pe: 19.6, pb: 3.7, roe: 19.4, roce: 24.8, debtEquity: 0.07, growth3: 12.4, opm: 28.1 }),
  DIVISLAB: peer("DIVISLAB", "Divi's Laboratories", { marketCapCr: 158000, price: 5950.0, pe: 82.4, pb: 11.4, roe: 13.8, roce: 18.2, debtEquity: 0.01, growth3: 9.8, opm: 30.4 }),
  JSWSTEEL: peer("JSWSTEEL", "JSW Steel", { marketCapCr: 234000, price: 958.0, pe: 36.2, pb: 3.0, roe: 9.4, roce: 11.6, debtEquity: 1.08, growth3: 10.6, opm: 15.8 }),
  HINDALCO: peer("HINDALCO", "Hindalco Industries", { marketCapCr: 146000, price: 650.0, pe: 12.4, pb: 1.3, roe: 10.8, roce: 12.4, debtEquity: 0.54, growth3: 11.4, opm: 12.8 }),
  TITAN: peer("TITAN", "Titan Company", { marketCapCr: 308000, price: 3470.0, pe: 86.2, pb: 31.4, roe: 32.8, roce: 23.6, debtEquity: 1.45, growth3: 24.2, opm: 10.4 }),
  KALYANKJIL: peer("KALYANKJIL", "Kalyan Jewellers India", { marketCapCr: 64000, price: 620.0, pe: 94.5, pb: 14.8, roe: 15.4, roce: 14.2, debtEquity: 0.92, growth3: 29.8, opm: 7.1 }),
  HAL: peer("HAL", "Hindustan Aeronautics", { marketCapCr: 284000, price: 4250.0, pe: 34.8, pb: 9.6, roe: 28.4, roce: 37.8, debtEquity: 0.01, growth3: 14.6, opm: 31.8 }),
  BEL: peer("BEL", "Bharat Electronics", { marketCapCr: 214000, price: 292.0, pe: 46.2, pb: 12.8, roe: 26.2, roce: 34.8, debtEquity: 0.01, growth3: 14.2, opm: 25.4 }),
  POLYCAB: peer("POLYCAB", "Polycab India", { marketCapCr: 98000, price: 6520.0, pe: 51.4, pb: 11.6, roe: 23.4, roce: 31.2, debtEquity: 0.02, growth3: 24.8, opm: 13.6 }),
  HAVELLS: peer("HAVELLS", "Havells India", { marketCapCr: 104000, price: 1660.0, pe: 72.4, pb: 13.8, roe: 18.8, roce: 25.4, debtEquity: 0.04, growth3: 15.6, opm: 10.2 }),
  BERGEPAINT: peer("BERGEPAINT", "Berger Paints India", { marketCapCr: 58000, price: 498.0, pe: 49.6, pb: 10.6, roe: 22.4, roce: 27.2, debtEquity: 0.14, growth3: 12.4, opm: 16.4 }),
  "BAJAJ-AUTO": peer("BAJAJ-AUTO", "Bajaj Auto", { marketCapCr: 254000, price: 9100.0, pe: 31.2, pb: 8.8, roe: 28.2, roce: 36.4, debtEquity: 0.06, growth3: 17.8, opm: 19.8 }),
  EICHERMOT: peer("EICHERMOT", "Eicher Motors", { marketCapCr: 138000, price: 5040.0, pe: 32.4, pb: 7.6, roe: 24.2, roce: 30.8, debtEquity: 0.02, growth3: 19.4, opm: 26.2 }),
  TVSMOTOR: peer("TVSMOTOR", "TVS Motor Company", { marketCapCr: 118000, price: 2480.0, pe: 54.6, pb: 14.8, roe: 26.4, roce: 18.4, debtEquity: 1.68, growth3: 21.4, opm: 14.2 }),
  NESTLEIND: peer("NESTLEIND", "Nestle India", { marketCapCr: 218000, price: 2260.0, pe: 68.4, pb: 58.2, roe: 88.4, roce: 112.0, debtEquity: 0.1, growth3: 11.4, opm: 23.8 }),
  BRITANNIA: peer("BRITANNIA", "Britannia Industries", { marketCapCr: 124000, price: 5140.0, pe: 56.2, pb: 30.8, roe: 56.4, roce: 49.2, debtEquity: 0.54, growth3: 9.8, opm: 18.4 }),
  VBL: peer("VBL", "Varun Beverages", { marketCapCr: 196000, price: 580.0, pe: 74.2, pb: 22.8, roe: 32.4, roce: 27.6, debtEquity: 0.62, growth3: 32.4, opm: 22.6 }),
  APOLLOHOSP: peer("APOLLOHOSP", "Apollo Hospitals", { marketCapCr: 102000, price: 7080.0, pe: 84.6, pb: 13.8, roe: 14.6, roce: 15.8, debtEquity: 0.64, growth3: 16.4, opm: 13.8 }),
  MAXHEALTH: peer("MAXHEALTH", "Max Healthcare Institute", { marketCapCr: 106000, price: 1090.0, pe: 86.2, pb: 11.2, roe: 14.2, roce: 16.8, debtEquity: 0.14, growth3: 21.8, opm: 26.8 }),
  INDHOTEL: peer("INDHOTEL", "Indian Hotels Company", { marketCapCr: 114000, price: 800.0, pe: 76.4, pb: 11.6, roe: 14.8, roce: 15.4, debtEquity: 0.24, growth3: 28.4, opm: 32.4 }),
  IRCTC: peer("IRCTC", "IRCTC Ltd", { marketCapCr: 64000, price: 800.0, pe: 52.4, pb: 18.4, roe: 38.4, roce: 49.2, debtEquity: 0.02, growth3: 24.6, opm: 34.8 }),
  BSE: peer("BSE", "BSE Ltd", { marketCapCr: 74000, price: 5450.0, pe: 68.2, pb: 21.4, roe: 28.4, roce: 36.2, debtEquity: 0.0, growth3: 38.4, opm: 54.2 }),
  CDSL: peer("CDSL", "Central Depository Services", { marketCapCr: 34000, price: 1625.0, pe: 62.4, pb: 21.8, roe: 31.2, roce: 41.4, debtEquity: 0.0, growth3: 29.4, opm: 61.2 }),
  POWERGRID: peer("POWERGRID", "Power Grid Corp", { marketCapCr: 288000, price: 310.0, pe: 18.4, pb: 3.2, roe: 18.2, roce: 13.4, debtEquity: 1.42, growth3: 6.4, opm: 86.2 }),
  GODREJPROP: peer("GODREJPROP", "Godrej Properties", { marketCapCr: 78000, price: 2580.0, pe: 68.4, pb: 6.2, roe: 8.4, roce: 7.2, debtEquity: 0.96, growth3: 26.4, opm: 12.4 }),
  BAJFINANCE: peer("BAJFINANCE", "Bajaj Finance", { marketCapCr: 545000, price: 8810.0, pe: 32.4, pb: 6.2, roe: 21.4, roa: 4.4, nim: 9.8, gnpa: 1.1, growth3: 27.5 }),
  BHARTIARTL: peer("BHARTIARTL", "Bharti Airtel", { marketCapCr: 985000, price: 1695.0, pe: 48.2, pb: 9.6, roe: 18.6, roce: 14.8, debtEquity: 1.85, growth3: 14.6, opm: 53.2 }),
  ITC: peer("ITC", "ITC Ltd", { marketCapCr: 548000, price: 438.0, pe: 26.8, pb: 7.4, roe: 28.4, roce: 36.2, debtEquity: 0.01, growth3: 8.6, opm: 34.5 }),
  HINDUNILVR: peer("HINDUNILVR", "Hindustan Unilever", { marketCapCr: 562000, price: 2390.0, pe: 53.4, pb: 11.2, roe: 20.6, roce: 27.8, debtEquity: 0.03, growth3: 6.2, opm: 23.6 }),
  SUNPHARMA: peer("SUNPHARMA", "Sun Pharmaceutical", { marketCapCr: 424000, price: 1768.0, pe: 37.5, pb: 6.4, roe: 16.8, roce: 19.4, debtEquity: 0.05, growth3: 12.1, opm: 27.8 }),
  LT: peer("LT", "Larsen & Toubro", { marketCapCr: 492000, price: 3580.0, pe: 34.6, pb: 5.4, roe: 15.8, roce: 14.2, debtEquity: 1.24, growth3: 15.4, opm: 10.6 }),
  TATASTEEL: peer("TATASTEEL", "Tata Steel", { marketCapCr: 188000, price: 150.5, pe: 42.1, pb: 2.1, roe: 4.8, roce: 7.6, debtEquity: 0.96, growth3: 4.2, opm: 10.4 }),
  ULTRACEMCO: peer("ULTRACEMCO", "UltraTech Cement", { marketCapCr: 332000, price: 11520.0, pe: 48.6, pb: 5.2, roe: 11.4, roce: 13.8, debtEquity: 0.22, growth3: 11.8, opm: 18.2 }),
  ASIANPAINT: peer("ASIANPAINT", "Asian Paints", { marketCapCr: 224000, price: 2335.0, pe: 49.2, pb: 11.8, roe: 24.2, roce: 30.1, debtEquity: 0.14, growth3: 7.4, opm: 19.4 }),
  NTPC: peer("NTPC", "NTPC Ltd", { marketCapCr: 348000, price: 359.0, pe: 16.4, pb: 2.1, roe: 13.2, roce: 10.4, debtEquity: 1.48, growth3: 10.2, opm: 28.4 }),
  TATAPOWER: peer("TATAPOWER", "Tata Power", { marketCapCr: 124000, price: 388.0, pe: 31.8, pb: 3.6, roe: 11.5, roce: 10.8, debtEquity: 1.62, growth3: 13.4, opm: 18.6 }),
  DLF: peer("DLF", "DLF Ltd", { marketCapCr: 188000, price: 760.0, pe: 58.2, pb: 4.6, roe: 7.8, roce: 8.6, debtEquity: 0.12, growth3: 9.4, opm: 31.2 }),
  INDIGO: peer("INDIGO", "InterGlobe Aviation (IndiGo)", { marketCapCr: 192000, price: 4970.0, pe: 24.8, pb: 26.4, roe: 68.0, roce: 24.5, debtEquity: 6.4, growth3: 24.6, opm: 22.8 }),
};

// Merge Tier 3 curated monopoly/niche peer baseline seeds into OTHER_PEERS
for (const [sym, seed] of Object.entries(FALLBACK_PEER_SEEDS)) {
  if (!OTHER_PEERS[sym]) {
    const metrics: Partial<Record<PeerMetricKey, number>> = {
      marketCapCr: seed.marketCapCr,
      price: seed.price,
    };
    if (typeof seed.pe === "number") metrics.pe = seed.pe;
    if (typeof seed.pb === "number") metrics.pb = seed.pb;
    if (typeof seed.roe === "number") metrics.roe = seed.roe;
    if (typeof seed.roce === "number") metrics.roce = seed.roce;
    if (typeof seed.debtEquity === "number") metrics.debtEquity = seed.debtEquity;
    if (typeof seed.growth3 === "number") metrics.growth3 = seed.growth3;
    if (typeof seed.opm === "number") metrics.opm = seed.opm;
    OTHER_PEERS[sym] = peer(seed.ticker, seed.name, metrics);
  }
}

const PEER_SETS: Record<string, string[]> = {
  RELIANCE: ["ONGC", "IOC", "BPCL"],
  TCS: ["INFY", "HCLTECH", "WIPRO"],
  HDFCBANK: ["ICICIBANK", "SBIN", "KOTAKBANK"],
  INFY: ["TCS", "HCLTECH", "WIPRO"],
  TMPV: ["MARUTI", "M&M", "HYUNDAI"],
};

const EXTRA_TICKER_ALIASES: Record<string, string> = {
  ZOMATO: "ETERNAL",
  ZOMATOLTD: "ETERNAL",
  ETERNALLTD: "ETERNAL",
  BUNDL: "SWIGGY",
  BRAINBEES: "FIRSTCRY",
};

export interface IndustryGroup {
  id: string;
  label: string;
  sector: string;
  tickers: string[];
  /** Closely adjacent sub-industries within the SAME broader industry (e.g. Food Delivery <-> QSR) */
  relatedIds?: string[];
  /** When true, only tickers matching this industry or relatedIds pass the peer gate (prevents broad e-retail mixing) */
  strictTaxonomy?: boolean;
}

/**
 * Strictly segregated Indian equity industries so peers are true industry competitors
 * (e.g. ETERNAL compares only with SWIGGY & food/QSR companies, never Paytm or Nykaa).
 */
const INDUSTRY_GROUPS: IndustryGroup[] = [
  {
    id: "food-delivery-qcommerce",
    label: "Food Delivery & Quick Commerce",
    sector: "Consumer Services",
    tickers: ["ETERNAL", "SWIGGY"],
    relatedIds: ["qsr-food-services"],
    strictTaxonomy: true,
  },
  {
    id: "qsr-food-services",
    label: "Food Services & QSR",
    sector: "Consumer Services",
    tickers: ["JUBLFOOD", "DEVYANI", "WESTLIFE", "SAPPHIRE", "RBA", "BARBEQUE"],
    relatedIds: ["food-delivery-qcommerce"],
    strictTaxonomy: true,
  },
  {
    id: "beauty-fashion-ecommerce",
    label: "Beauty & Fashion Retail",
    sector: "Consumer Discretionary",
    tickers: ["NYKAA", "TRENT", "ABFRL", "MANYAVAR", "METROBRAND", "BATAINDIA", "CAMPUS", "SHOPERSTOP", "FIRSTCRY"],
    strictTaxonomy: true,
  },
  {
    id: "supermarkets-value-retail",
    label: "Supermarkets & Value Retail",
    sector: "Consumer Discretionary",
    tickers: ["DMART", "VMART", "V2RETAIL", "SPENCERS"],
    strictTaxonomy: true,
  },
  {
    id: "fintech-payments",
    label: "Fintech & Digital Payments",
    sector: "Financial Services",
    tickers: ["PAYTM", "INFIBEAM", "MOBIKWIK", "FINOPB"],
    strictTaxonomy: true,
  },
  {
    id: "insurtech-insurance",
    label: "Insurance & Insurtech",
    sector: "Financial Services",
    tickers: ["POLICYBZR", "LICI", "SBILIFE", "HDFCLIFE", "ICICIPRULI", "ICICIGI", "STARHEALTH", "NIACL"],
    strictTaxonomy: true,
  },
  {
    id: "capital-market-platforms",
    label: "Capital Market Platforms",
    sector: "Financial Services",
    tickers: ["BSE", "CDSL", "CAMS", "MCX", "ANGELONE", "NUVAMA", "MOTILALOFS", "KFINTECH"],
  },
  {
    id: "online-classifieds",
    label: "Online Classifieds & Marketplaces",
    sector: "Consumer Internet",
    tickers: ["NAUKRI", "INDIAMART", "JUSTDIAL", "MATRIMONY", "CARTRADE"],
    strictTaxonomy: true,
  },
  {
    id: "logistics-express",
    label: "Logistics & Express Delivery",
    sector: "Industrials",
    tickers: ["DELHIVERY", "BLUEDART", "CONCOR", "TCIEXP", "VRL", "ALLCARGO", "MAHLOG"],
    strictTaxonomy: true,
  },
  {
    id: "jewellery-watches",
    label: "Jewellery & Lifestyle",
    sector: "Consumer Discretionary",
    tickers: ["TITAN", "KALYANKJIL", "SENCO", "THANGAMAYL", "PCJEWELLER"],
  },
  {
    id: "it-services",
    label: "IT Services & Consulting",
    sector: "IT Services",
    tickers: ["TCS", "INFY", "HCLTECH", "WIPRO", "TECHM", "LTIM", "PERSISTENT", "COFORGE", "MPHASIS"],
  },
  {
    id: "private-banks",
    label: "Private Sector Banks",
    sector: "Private Banks",
    tickers: ["HDFCBANK", "ICICIBANK", "KOTAKBANK", "AXISBANK", "INDUSINDBK", "IDFCFIRSTB", "FEDERALBNK", "BANDHANBNK"],
  },
  {
    id: "psu-banks",
    label: "Public Sector Banks",
    sector: "Public Banks",
    tickers: ["SBIN", "BANKBARODA", "PNB", "CANBK", "UNIONBANK", "INDIANB", "IOB"],
  },
  {
    id: "nbfc-lending",
    label: "NBFCs & Consumer Lending",
    sector: "Financial Services",
    tickers: ["BAJFINANCE", "BAJAJFINSV", "JIOFIN", "CHOLAFIN", "SHRIRAMFIN", "MUTHOOTFIN", "SBICARD", "M&MFIN"],
  },
  {
    id: "oil-gas-refining",
    label: "Oil, Gas & Refining",
    sector: "Energy & Conglomerates",
    tickers: ["RELIANCE", "ONGC", "IOC", "BPCL", "HINDPETRO", "GAIL", "IGL", "PETRONET", "MRPL"],
  },
  {
    id: "passenger-commercial-auto",
    label: "Automobiles (PV & CV)",
    sector: "Automobiles",
    tickers: ["TMPV", "TATAMOTORS", "MARUTI", "M&M", "HYUNDAI", "ASHOKLEY", "FORCEMOT"],
  },
  {
    id: "two-wheelers",
    label: "Two-Wheelers & EV",
    sector: "Automobiles",
    tickers: ["BAJAJ-AUTO", "EICHERMOT", "HEROMOTOCO", "TVSMOTOR", "OLAELEC"],
  },
  {
    id: "fmcg-staples",
    label: "FMCG & Personal Care",
    sector: "FMCG",
    tickers: ["HINDUNILVR", "ITC", "NESTLEIND", "BRITANNIA", "DABUR", "MARICO", "GODREJCP", "COLPAL", "TATACONSUM"],
  },
  {
    id: "beverages",
    label: "Beverages & Breweries",
    sector: "FMCG",
    tickers: ["VBL", "UNITDSPR", "UBL", "RADICO"],
  },
  {
    id: "pharmaceuticals",
    label: "Pharmaceuticals",
    sector: "Healthcare",
    tickers: ["SUNPHARMA", "CIPLA", "DRREDDY", "DIVISLAB", "LUPIN", "AUROPHARMA", "TORNTPHARM", "ALKEM"],
  },
  {
    id: "hospitals-diagnostics",
    label: "Hospitals & Diagnostics",
    sector: "Healthcare",
    tickers: ["APOLLOHOSP", "MAXHEALTH", "FORTIS", "NH", "KIMS", "LALPATHLAB", "METROPOLIS"],
  },
  {
    id: "telecom",
    label: "Telecom Services & Infra",
    sector: "Telecom",
    tickers: ["BHARTIARTL", "INDUSTOWER", "IDEA", "TATACOMM"],
  },
  {
    id: "power-utilities",
    label: "Power Generation & Utilities",
    sector: "Power & Utilities",
    tickers: ["NTPC", "POWERGRID", "TATAPOWER", "ADANIPOWER", "ADANIGREEN", "JSWENERGY", "NHPC", "TORNTPOWER"],
  },
  {
    id: "metals-mining",
    label: "Steel & Metals",
    sector: "Metals & Mining",
    tickers: ["TATASTEEL", "JSWSTEEL", "HINDALCO", "VEDL", "JINDALSTEL", "SAIL", "NMDC", "COALINDIA"],
  },
  {
    id: "cement",
    label: "Cement & Building Products",
    sector: "Materials",
    tickers: ["ULTRACEMCO", "AMBUJACEM", "SHREECEM", "DALBHARAT", "ACC", "RAMCOCEM"],
  },
  {
    id: "engineering-capital-goods",
    label: "Engineering & Capital Goods",
    sector: "Industrials",
    tickers: ["LT", "SIEMENS", "ABB", "CGPOWER", "CUMMINSIND", "BHEL", "THERMAX"],
  },
  {
    id: "aerospace-defence",
    label: "Aerospace & Defence",
    sector: "Industrials",
    tickers: ["HAL", "BEL", "MAZDOCK", "BDL", "COCHINSHIP", "GRSE", "DATAPATTNS"],
  },
  {
    id: "paints",
    label: "Paints & Coatings",
    sector: "Consumer Discretionary",
    tickers: ["ASIANPAINT", "BERGEPAINT", "KANSAINER", "AKZOINDIA", "INDIGOPNTS"],
  },
  {
    id: "cables-pipes-electricals",
    label: "Cables, Pipes & Electricals",
    sector: "Industrials",
    tickers: ["POLYCAB", "KEI", "HAVELLS", "ASTRAL", "SUPREMEIND", "FINPIPE", "CROMPTON"],
  },
  {
    id: "real-estate",
    label: "Real Estate",
    sector: "Real Estate",
    tickers: ["DLF", "GODREJPROP", "MACROTECH", "OBEROIRLTY", "PRESTIGE", "PHOENIXLTD", "SOBHA"],
  },
  {
    id: "aviation",
    label: "Aviation",
    sector: "Travel & Transport",
    tickers: ["INDIGO", "SPICEJET"],
  },
  {
    id: "hotels-hospitality",
    label: "Hotels & Hospitality",
    sector: "Travel & Hospitality",
    tickers: ["INDHOTEL", "EIHOTEL", "CHALET", "LEMONTREE", "JUNIPER"],
  },
  {
    id: "online-travel",
    label: "Online Travel & Ticketing",
    sector: "Travel & Hospitality",
    tickers: ["IRCTC", "IXIGO", "EASEMYTRIP", "YATRA", "THOMASCOOK"],
    strictTaxonomy: true,
  },
];

const INDUSTRY_BY_ID = new Map<string, IndustryGroup>(INDUSTRY_GROUPS.map((g) => [g.id, g]));
const INDUSTRY_BY_TICKER = new Map<string, IndustryGroup>();
for (const group of INDUSTRY_GROUPS) {
  for (const t of group.tickers) {
    INDUSTRY_BY_TICKER.set(t, group);
  }
}

export function getIndustryForTicker(rawTicker: string): IndustryGroup | null {
  const clean = normalise(rawTicker);
  const resolved = EXTRA_TICKER_ALIASES[clean] ?? clean;
  return INDUSTRY_BY_TICKER.get(resolved) ?? null;
}

function normalizeIndustryName(name?: string | null): string {
  return (name ?? "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

/**
 * Industry verification gate: ensures candidate peers genuinely compete in the same industry.
 * Rejects cross-industry matches (e.g. Paytm/Nykaa for Eternal) across Screener, Yahoo, and cache.
 */
export function isPeerInSameIndustry(
  targetTicker: string,
  candidateTicker: string,
  opts?: {
    targetIndustry?: string | undefined;
    candidateIndustry?: string | undefined;
    source?: "screener" | "yahoo" | "cache";
  },
): boolean {
  const tClean = EXTRA_TICKER_ALIASES[normalise(targetTicker)] ?? normalise(targetTicker);
  const cClean = EXTRA_TICKER_ALIASES[normalise(candidateTicker)] ?? normalise(candidateTicker);
  if (!tClean || !cClean || tClean === cClean) return false;

  const tGroup = INDUSTRY_BY_TICKER.get(tClean);
  const cGroup = INDUSTRY_BY_TICKER.get(cClean);

  // 1. Both stocks are in our curated industry taxonomy -> strict ID match (or explicit related sub-industry)
  if (tGroup && cGroup) {
    if (tGroup.id === cGroup.id) return true;
    return Boolean(tGroup.relatedIds?.includes(cGroup.id));
  }

  // 2. Target is in a strict taxonomy group (e.g. Food Delivery & Quick Commerce) and candidate is NOT mapped
  if (tGroup?.strictTaxonomy && !cGroup) {
    const tInd = normalizeIndustryName(opts?.targetIndustry);
    const cInd = normalizeIndustryName(opts?.candidateIndustry);
    if (tInd && cInd && tInd === cInd) return true;
    return false;
  }

  // 3. Explicit live industry strings provided by upstream (Yahoo / Screener) -> verify exact match
  const tInd = normalizeIndustryName(opts?.targetIndustry);
  const cInd = normalizeIndustryName(opts?.candidateIndustry);
  if (tInd && cInd) {
    return tInd === cInd;
  }

  // 4. Screener's peer table for unmapped stocks is already sub-industry scoped
  if (opts?.source === "screener") {
    return true;
  }

  // 5. Yahoo recommendations ("people also viewed") without a verified industry match are rejected
  return false;
}

/**
 * Returns the COMPLETE, SYMMETRIC list of same-industry peer tickers (no artificial 5-6 cap).
 * If stock B is in stock A's peer group, stock A is always in stock B's peer group.
 */
export function getClusterPeerTickers(ticker: string): string[] {
  const clean = EXTRA_TICKER_ALIASES[normalise(ticker)] ?? normalise(ticker);
  if (PEER_SETS[clean]) return [...PEER_SETS[clean]!];
  const group = INDUSTRY_BY_TICKER.get(clean);
  if (!group) return [];

  const direct = group.tickers.filter((s) => s !== clean);
  if (!group.relatedIds?.length) {
    return direct;
  }

  const related: string[] = [];
  for (const relId of group.relatedIds) {
    const relGroup = INDUSTRY_BY_ID.get(relId);
    if (!relGroup) continue;
    for (const s of relGroup.tickers) {
      if (s !== clean && !direct.includes(s) && !related.includes(s)) {
        related.push(s);
      }
    }
  }
  return [...direct, ...related];
}

const SAMPLE_NEWS: Record<string, NewsItem[]> = {
  RELIANCE: [
    { id: "ril-1", headline: "Reliance outlines phased capex for new-energy units", summary: "Management guided to staged capital allocation across solar and green hydrogen complexes.", date: "2026-12-22", outlet: "NSE Corporate Filing", sentiment: "Bullish" },
    { id: "ril-2", headline: "Refining margins moderate amid regional supply shifts", summary: "Singapore GRM softness weighed modestly on O2C sequential spreads.", date: "2026-12-17", outlet: "Market Desk", sentiment: "Bearish" },
  ],
  TCS: [
    { id: "tcs-1", headline: "TCS signs multi-year core transformation mandate in Europe", summary: "Large-deal TCV stays resilient across BFSI and insurance verticals.", date: "2026-12-21", outlet: "NSE Corporate Filing", sentiment: "Bullish" },
  ],
  HDFCBANK: [
    { id: "hdfc-1", headline: "Deposit mobilization outpaces advances growth", summary: "Loan-to-deposit ratio continues its steady glide path lower.", date: "2026-12-23", outlet: "RBI / Exchange Filing", sentiment: "Bullish" },
  ],
  INFY: [
    { id: "infy-1", headline: "Infosys narrows FY revenue growth guidance upward", summary: "Stronger discretionary deal conversion supports upper-half guidance.", date: "2026-12-20", outlet: "NSE Corporate Filing", sentiment: "Bullish" },
  ],
  TMPV: [
    { id: "tmpv-1", headline: "EV portfolio expansion continues alongside domestic PV competition", summary: "New electric SUV launches aim to defend market share.", date: "2026-12-22", outlet: "Auto Desk", sentiment: "Neutral" },
  ],
};

const SAMPLE_MACRO: Record<string, MacroItem[]> = {
  "Energy & Conglomerates": [
    { id: "en-1", category: "Macro", headline: "Crude oil benchmarks trade in a narrow band", summary: "Range-bound crude supports downstream marketing stability.", date: "2026-12-18", sentiment: "Neutral" },
  ],
  "IT Services": [
    { id: "it-1", category: "Macro", headline: "Rupee movement cushions export operating margins", summary: "Currency tailwinds partially offset onshore wage inflation.", date: "2026-12-17", sentiment: "Bullish" },
  ],
  "Private Banks": [
    { id: "bk-1", category: "Policy", headline: "RBI maintains disciplined liquidity and credit-cost oversight", summary: "System asset quality remains healthy across large private banks.", date: "2026-12-20", sentiment: "Bullish" },
  ],
  Automobiles: [
    { id: "au-1", category: "Sector", headline: "Passenger vehicle wholesale dispatches normalize post festive season", summary: "Dealer inventory management remains key across mass segments.", date: "2026-12-20", sentiment: "Neutral" },
  ],
};

const SAMPLE_BROKERS: Record<string, BrokerCall[]> = {
  RELIANCE: [
    {
      broker: "Motilal Oswal",
      rating: "Buy",
      target: 1680,
      date: "2026-12-18",
      agencyType: "brokerage",
      rationale: "Retail store expansion, Jio tariff flow-through, and staged new-energy capex support steady multi-year EBITDA compounding.",
    },
    {
      broker: "Kotak Institutional",
      rating: "Accumulate",
      target: 1610,
      date: "2026-12-02",
      agencyType: "brokerage",
      rationale: "Strong digital & retail cash generation offsets near-term O2C refining margin softness.",
    },
    {
      broker: "CRISIL Ratings",
      rating: "Buy",
      target: 0,
      date: "2026-12-10",
      agencyType: "credit-rating",
      creditGrade: "AAA / Stable",
      rationale: "Highest domestic credit tier backed by diversified cash flows, large liquidity buffer, and conservative net debt/EBITDA.",
    },
  ],
  TCS: [
    {
      broker: "ICICI Securities",
      rating: "Hold",
      target: 3350,
      date: "2026-12-20",
      agencyType: "brokerage",
      rationale: "Industry-leading ROE and deal pipeline are largely priced into the current valuation multiple; awaiting US BFSI recovery.",
    },
    {
      broker: "Jefferies India",
      rating: "Buy",
      target: 3800,
      date: "2026-12-09",
      agencyType: "brokerage",
      rationale: "Resilient large-deal TCV, AI modernization wins, and superior cash conversion justify a quality premium.",
    },
  ],
  HDFCBANK: [
    {
      broker: "Morgan Stanley",
      rating: "Buy",
      target: 2150,
      date: "2026-12-21",
      agencyType: "brokerage",
      rationale: "Improving loan-to-deposit ratio and clean asset quality (low GNPA) set the stage for gradual NIM expansion.",
    },
    {
      broker: "Axis Capital",
      rating: "Buy",
      target: 2080,
      date: "2026-12-11",
      agencyType: "brokerage",
      rationale: "Strong deposit franchise and valuation below 5-year historical P/B offer a favorable risk-reward entry.",
    },
    {
      broker: "Moody's Ratings",
      rating: "Buy",
      target: 0,
      date: "2026-12-05",
      agencyType: "credit-rating",
      creditGrade: "Baa3 / Stable",
      rationale: "Sovereign-aligned investment grade backed by strong capitalization (CAR >19%) and disciplined retail underwriting.",
    },
  ],
  INFY: [
    {
      broker: "Nomura India",
      rating: "Buy",
      target: 1820,
      date: "2026-12-19",
      agencyType: "brokerage",
      rationale: "Upward FY guidance revision and improving discretionary deal conversion point to accelerating revenue momentum.",
    },
    {
      broker: "Nuvama Institutional",
      rating: "Accumulate",
      target: 1700,
      date: "2026-12-05",
      agencyType: "brokerage",
      rationale: "Attractive dividend yield and discount to historical P/E provide downside protection while margins stay stable.",
    },
  ],
  TMPV: [
    {
      broker: "Emkay Global",
      rating: "Hold",
      target: 420,
      date: "2026-12-08",
      agencyType: "brokerage",
      rationale: "Low P/E looks optically cheap, but moderating PV demand and EV competition keep near-term margins under watch.",
    },
    {
      broker: "CLSA India",
      rating: "Buy",
      target: 520,
      date: "2026-10-30",
      agencyType: "brokerage",
      rationale: "Upcoming EV SUV launches and gradual deleveraging offer re-rating upside if domestic volumes stabilize.",
    },
  ],
};

function toPeerRow(stock: Stock): PeerRow {
  const v = (key: MetricKey) => stock.metrics[key]?.value ?? null;
  return {
    ticker: stock.ticker,
    name: stock.name,
    marketCapCr: stock.marketCapCr,
    price: stock.price,
    pe: v("pe"),
    peg: v("peg"),
    pb: v("pb"),
    roe: v("roe"),
    roce: v("roce"),
    roa: v("roa"),
    nim: v("nim"),
    gnpa: v("gnpa"),
    debtEquity: v("debtEquity"),
    growth3: v("revCagr3"),
    opm: v("opm"),
  };
}

const normalise = (text: string) => text.toUpperCase().replace(/[^A-Z0-9&]/g, "");

function medianOf(values: (number | null | undefined)[], fallback: number): number {
  const nums = values.filter((v): v is number => typeof v === "number" && Number.isFinite(v)).sort((a, b) => a - b);
  if (!nums.length) return fallback;
  const mid = Math.floor(nums.length / 2);
  const res = nums.length % 2 === 1 ? nums[mid]! : (nums[mid - 1]! + nums[mid]!) / 2;
  return Number(res.toFixed(2));
}

function buildPeerFallbackMetrics(knownPeer: PeerRow | undefined, peerRows: PeerRow[], isBank: boolean): Partial<Record<MetricKey, MetricPoint>> {
  const med = (key: PeerMetricKey, def: number) => medianOf(peerRows.map((p) => p[key]), def);
  const peVal = knownPeer?.pe ?? med("pe", 24.0);
  const pbVal = knownPeer?.pb ?? med("pb", 3.5);
  const roeVal = knownPeer?.roe ?? med("roe", 15.0);
  const roceVal = knownPeer?.roce ?? med("roce", 17.5);
  const rev3Val = knownPeer?.growth3 ?? med("growth3", 14.0);
  const rev5Val = Number((rev3Val * 0.92).toFixed(1));
  const prof3Val = Number((rev3Val * 0.95).toFixed(1));
  const prof5Val = Number((rev3Val * 0.88).toFixed(1));
  const opmVal = knownPeer?.opm ?? med("opm", 16.0);
  const deVal = knownPeer?.debtEquity ?? med("debtEquity", 0.35);
  const pegVal = knownPeer?.peg ?? derivePeg(peVal, prof3Val) ?? 1.8;
  const fwdPeVal = peVal > 0 ? Number((peVal / (1 + Math.min(Math.max(prof3Val, 5), 35) / 100)).toFixed(1)) : 20.0;

  if (isBank) {
    return {
      pe: m(peVal, med("pe", 16.5), Number((peVal * 1.05).toFixed(1))),
      forwardPe: m(fwdPeVal, Number((med("pe", 16.5) * 0.9).toFixed(1)), Number((fwdPeVal * 1.05).toFixed(1))),
      peg: m(pegVal, med("peg", 1.3), Number((pegVal * 1.05).toFixed(2))),
      pb: m(pbVal, med("pb", 2.2), Number((pbVal * 1.08).toFixed(2))),
      divYield: m(1.0, 1.0, 1.0),
      roe: m(roeVal, med("roe", 15.0), Number((roeVal * 0.96).toFixed(1))),
      roa: m(knownPeer?.roa ?? med("roa", 1.6), med("roa", 1.5), 1.5),
      nim: m(knownPeer?.nim ?? med("nim", 3.8), med("nim", 3.6), 3.7),
      gnpa: m(knownPeer?.gnpa ?? med("gnpa", 2.0), med("gnpa", 2.2), 2.1),
      nnpa: m(Number(((knownPeer?.gnpa ?? 1.8) * 0.3).toFixed(2)), 0.6, 0.6),
      car: m(17.2, 16.5, 16.8),
      netMargin: m(19.0, 17.0, 18.0),
      revCagr3: m(rev3Val, med("growth3", 15.0), rev5Val),
      revCagr5: m(rev5Val, 13.5, rev5Val),
      profitCagr3: m(prof3Val, 16.0, prof5Val),
      profitCagr5: m(prof5Val, 14.5, prof5Val),
      promoter: m(26.0, 26.0, 26.0),
      pledge: m(0, 0, 0),
      instHolding: m(58.0, 52.0, 56.0),
    };
  }

  return {
    pe: m(peVal, med("pe", 24.0), Number((peVal * 1.05).toFixed(1))),
    forwardPe: m(fwdPeVal, Number((med("pe", 24.0) * 0.88).toFixed(1)), Number((fwdPeVal * 1.05).toFixed(1))),
    peg: m(pegVal, med("peg", 1.8), Number((pegVal * 1.05).toFixed(2))),
    evEbitda: m(Number(Math.max(4, peVal * 0.62).toFixed(1)), Number(Math.max(8, med("pe", 24.0) * 0.62).toFixed(1)), Number(Math.max(4, peVal * 0.65).toFixed(1))),
    pb: m(pbVal, med("pb", 4.0), Number((pbVal * 1.05).toFixed(2))),
    divYield: m(0.8, 1.0, 0.8),
    roe: m(roeVal, med("roe", 15.0), Number((roeVal * 0.95).toFixed(1))),
    roce: m(roceVal, med("roce", 17.0), Number((roceVal * 0.95).toFixed(1))),
    opm: m(opmVal, med("opm", 16.0), Number((opmVal * 0.96).toFixed(1))),
    netMargin: m(Number((opmVal * 0.55).toFixed(1)), Number((med("opm", 16.0) * 0.52).toFixed(1)), Number((opmVal * 0.52).toFixed(1))),
    revCagr3: m(rev3Val, med("growth3", 14.0), rev5Val),
    revCagr5: m(rev5Val, 12.0, rev5Val),
    profitCagr3: m(prof3Val, 14.0, prof5Val),
    profitCagr5: m(prof5Val, 12.0, prof5Val),
    cfoEbitda: m(78, 74, 75),
    debtEquity: m(deVal, med("debtEquity", 0.4), Number((deVal * 1.05).toFixed(2))),
    interestCoverage: m(deVal <= 0.15 ? 28.0 : Number(Math.max(2.5, 10 / Math.max(deVal, 0.25)).toFixed(1)), 8.0, 8.5),
    promoter: m(48.0, 48.0, 48.0),
    pledge: m(0, 0, 0),
    instHolding: m(36.0, 34.0, 35.0),
  };
}

function buildFallbackBundle(rawTicker: string): StockBundle {
  const raw = normalise(rawTicker) || "RELIANCE";
  const clean = EXTRA_TICKER_ALIASES[raw] ?? raw;
  const base = SAMPLE_STOCKS[clean];
  const industryGroup = getIndustryForTicker(clean);
  const curatedFallback = CURATED_PEER_FALLBACKS[clean];
  const knownPeer = OTHER_PEERS[clean];
  const clusterTickers = getClusterPeerTickers(clean);
  const targetMcap = base?.marketCapCr ?? knownPeer?.marketCapCr ?? 50000;

  let peerTier: PeerResolutionTier = "sub-industry";
  let peerTickers = [...clusterTickers];

  // Tier 1 / Tier 3 fallback inside fallback bundle when sub-industry has < 3 peers
  if (peerTickers.length < 3) {
    if (curatedFallback) {
      peerTickers = [...new Set([...peerTickers, ...curatedFallback.peers.filter((s) => s !== clean)])];
      peerTier = "curated-fallback";
    } else {
      const parentSector = normalizeParentSector(industryGroup?.sector);
      if (parentSector) {
        const widened = getParentSectorPeerTickers(clean, parentSector);
        if (widened.length > 0) {
          peerTickers = [...new Set([...peerTickers, ...widened])];
          peerTier = "sector-widened";
        }
      }
    }
  }

  let peers = peerTickers
    .flatMap((symbol) => {
      if (SAMPLE_STOCKS[symbol]) return [finalizePeerRow(toPeerRow(SAMPLE_STOCKS[symbol]!))];
      const row = OTHER_PEERS[symbol];
      return row ? [finalizePeerRow(row)] : [];
    })
    .filter(isPeerRowPopulated);

  if (peerTier === "sector-widened") {
    peers = rankPeersByMarketCap(peers, targetMcap, 6);
  }

  const isBank = base
    ? base.isBank
    : /BANK|FIN/.test(clean) &&
      industryGroup?.id !== "fintech-payments" &&
      industryGroup?.id !== "insurtech-insurance";

  const stock: Stock = base
    ? { ...base, industry: industryGroup?.label ?? curatedFallback?.sectorLabel, isLive: false }
    : {
        ticker: clean,
        name: knownPeer?.name ?? clean,
        sector: industryGroup?.sector ?? curatedFallback?.parentSector ?? "Indian Equities (NSE)",
        industry: industryGroup?.label ?? curatedFallback?.sectorLabel,
        isBank,
        aliases: [],
        price: knownPeer?.price ?? 1000,
        marketCapCr: knownPeer?.marketCapCr ?? 50000,
        metrics: buildPeerFallbackMetrics(knownPeer, peers, isBank),
        holding: { quarters: QUARTERS, fii: [18.0, 18.2, 18.4, 18.5], dii: [15.0, 15.1, 15.3, 15.4] },
        history: buildSyntheticHistory(knownPeer?.price ?? 1000),
        isLive: false,
      };

  const fallbackMacro: MacroItem[] = SAMPLE_MACRO[stock.sector] ?? [
    {
      id: `macro-${clean.toLowerCase()}-1`,
      category: "Sector",
      headline: `${stock.industry ?? stock.sector} demand & margin outlook stays in focus`,
      summary: `Investors are tracking quarterly revenue growth, operating margins, and competitive intensity across Indian ${stock.industry ?? stock.sector} peers.`,
      date: DATA_AS_OF,
      sentiment: "Neutral",
    },
    {
      id: `macro-${clean.toLowerCase()}-2`,
      category: "Policy",
      headline: "RBI liquidity stance & domestic institutional inflows anchor Indian equities",
      summary: "Steady domestic SIP flows and stable macro inflation trends continue to support valuations for quality NSE-listed leaders.",
      date: DATA_AS_OF,
      sentiment: "Bullish",
    },
  ];

  const fallbackBrokers = SAMPLE_BROKERS[clean] ?? buildFundamentalAnalystViews(stock, DATA_AS_OF);
  const fallbackStatements = buildFallbackStatements(stock);
  const fallbackPeerItems = [finalizePeerRow(toPeerRow(stock)), ...peers];
  const fallbackValuation = computeIntrinsicValuation({
    stock,
    statements: fallbackStatements,
    peers: fallbackPeerItems,
    newsItems: SAMPLE_NEWS[clean],
  });

  return {
    stock,
    asOf: DATA_AS_OF,
    fundamentals: { source: "Curated fallback dataset", asOf: DATA_AS_OF, syncStatus: "fallback" },
    statements: {
      source: "Estimated from key financials",
      asOf: DATA_AS_OF,
      syncStatus: "fallback",
      items: fallbackStatements,
    },
    valuation: fallbackValuation,
    peers: {
      source:
        peerTier === "curated-fallback"
          ? `${curatedFallback?.sectorLabel ?? stock.sector} · Curated peers`
          : peerTier === "sector-widened"
            ? `${stock.sector} · Sector peers`
            : industryGroup
              ? `${industryGroup.label} peers`
              : "Peer benchmark set",
      asOf: DATA_AS_OF,
      syncStatus: "fallback",
      peerTier,
      items: fallbackPeerItems,
    },
    news: { source: "Curated market digest", asOf: "2026-12-23", syncStatus: "fallback", items: SAMPLE_NEWS[clean] ?? [] },
    macro: { source: "Sector macro digest", asOf: DATA_AS_OF, syncStatus: "fallback", items: fallbackMacro },
    brokers: {
      source: SAMPLE_BROKERS[clean] ? "Institutional consensus" : "Fundamental & Credit Valuation Desk",
      asOf: DATA_AS_OF,
      syncStatus: "fallback",
      items: fallbackBrokers,
    },
  };
}

/* ------------------------------------------------------------------ */
/* Server-side Live Waterfall + Supabase 10-Stock FIFO Cache           */
/* ------------------------------------------------------------------ */

export const MAX_CACHED_STOCKS = 10;

interface CachedFundamentalsEnvelope {
  __v: 2;
  metrics: Stock["metrics"];
  industry?: string | undefined;
  holding?: HoldingTrend | undefined;
  statements?: FinancialStatements | undefined;
  sources?:
    | {
        fundamentals?: string | undefined;
        statements?: string | undefined;
        peers?: string | undefined;
        news?: string | undefined;
        macro?: string | undefined;
        brokers?: string | undefined;
      }
    | undefined;
  brokerMeta?:
    | Record<
        string,
        {
          rationale?: string | undefined;
          agencyType?: AgencyType | undefined;
          creditGrade?: string | undefined;
        }
      >
    | undefined;
  institutionalOwnership?: LakshmiInstitutionalOwnership | undefined;
}

export function packCachedEnvelope(params: {
  metrics: Stock["metrics"];
  industry?: string | undefined;
  holding?: HoldingTrend | undefined;
  statements?: FinancialStatements | undefined;
  sources?: CachedFundamentalsEnvelope["sources"];
  brokers?: BrokerCall[] | undefined;
  institutionalOwnership?: LakshmiInstitutionalOwnership | undefined;
}): CachedFundamentalsEnvelope {
  const brokerMeta: NonNullable<CachedFundamentalsEnvelope["brokerMeta"]> = {};
  for (const b of params.brokers ?? []) {
    brokerMeta[b.broker.toLowerCase()] = {
      rationale: b.rationale,
      agencyType: b.agencyType,
      creditGrade: b.creditGrade,
    };
  }
  return {
    __v: 2,
    metrics: params.metrics,
    industry: params.industry,
    holding: params.holding,
    statements: params.statements,
    sources: params.sources,
    brokerMeta: Object.keys(brokerMeta).length ? brokerMeta : undefined,
    institutionalOwnership: params.institutionalOwnership,
  };
}

export function unpackCachedEnvelope(raw: unknown): {
  isV2: boolean;
  metrics: Stock["metrics"];
  industry?: string | undefined;
  holding?: HoldingTrend | undefined;
  statements?: FinancialStatements | undefined;
  sources?: CachedFundamentalsEnvelope["sources"];
  brokerMeta?: CachedFundamentalsEnvelope["brokerMeta"];
  institutionalOwnership?: LakshmiInstitutionalOwnership | undefined;
} {
  if (raw && typeof raw === "object" && (raw as { __v?: unknown }).__v === 2) {
    const env = raw as CachedFundamentalsEnvelope;
    return {
      isV2: true,
      metrics: env.metrics ?? {},
      industry: env.industry,
      holding: env.holding,
      statements: env.statements,
      sources: env.sources,
      brokerMeta: env.brokerMeta,
      institutionalOwnership: env.institutionalOwnership,
    };
  }
  return {
    isV2: false,
    metrics: (raw && typeof raw === "object" ? (raw as Stock["metrics"]) : {}) ?? {},
  };
}

/**
 * Given cached rows sorted or unsorted by `created_at`, returns the oldest tickers
 * that must be evicted under strict FIFO so at most `maxSize` (default 10) remain.
 */
export function selectFifoEvictions(
  rows: Array<{ ticker: string; created_at?: string | null }>,
  maxSize = MAX_CACHED_STOCKS,
): string[] {
  if (rows.length <= maxSize) return [];
  const sortedNewestFirst = [...rows].sort((a, b) => {
    const ta = a.created_at ? new Date(a.created_at).getTime() : 0;
    const tb = b.created_at ? new Date(b.created_at).getTime() : 0;
    return tb - ta;
  });
  return sortedNewestFirst.slice(maxSize).map((r) => r.ticker);
}

let envLoadedFromDisk = false;

function readServerEnvVar(name: string): string | undefined {
  const workerEnv = (globalThis as Record<string, unknown>)["__STOCKSENSE_WORKER_ENV__"] as
    | Record<string, unknown>
    | undefined;
  const fromWorker = typeof workerEnv?.[name] === "string" ? (workerEnv[name] as string) : undefined;
  if (fromWorker) return fromWorker;

  if (typeof process !== "undefined" && process.env?.[name]) {
    return process.env[name];
  }

  // In local Node.js Vite dev, non-VITE_ keys in .env aren't always injected into process.env.
  // Node 20.12+/22+ provides built-in process.loadEnvFile() without needing any fs import.
  if (
    !envLoadedFromDisk &&
    typeof process !== "undefined" &&
    typeof (process as { loadEnvFile?: () => void }).loadEnvFile === "function"
  ) {
    envLoadedFromDisk = true;
    try {
      (process as { loadEnvFile: () => void }).loadEnvFile();
    } catch {
      // No local .env file or running in edge runtime
    }
    if (process.env?.[name]) return process.env[name];
  }

  const metaEnv = (import.meta as unknown as { env?: Record<string, unknown> }).env;
  const fromMeta = typeof metaEnv?.[name] === "string" ? (metaEnv[name] as string) : undefined;
  return fromMeta;
}

function getServerSupabase() {
  const url = readServerEnvVar("SUPABASE_URL") ?? readServerEnvVar("VITE_SUPABASE_URL");
  const serviceKey =
    readServerEnvVar("SUPABASE_SECRET_KEY") ?? readServerEnvVar("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, { auth: { persistSession: false } });
}

function classifyHeadlineSentiment(title: string): Sentiment {
  const t = title.toLowerCase();
  if (/(surge|jump|rally|profit up|beats|wins|upgrade|buy|growth|strong|record|dividend|outperform)/.test(t)) {
    return "Bullish";
  }
  if (/(fall|drop|slump|loss|downgrade|sell|miss|weak|decline|probe|penalty|pledge)/.test(t)) {
    return "Bearish";
  }
  return "Neutral";
}

async function fetchYahooLive(ticker: string) {
  const symbols = [`${ticker}.NS`, `${ticker}.BO`];
  const hosts = ["https://query1.finance.yahoo.com", "https://query2.finance.yahoo.com"];
  for (const sym of symbols) {
    for (const host of hosts) {
      try {
        const [chartRes, quoteRes] = await Promise.all([
          fetch(
            `${host}/v8/finance/chart/${encodeURIComponent(sym)}?range=5y&interval=1d`,
            {
              headers: YAHOO_HEADERS,
              signal: AbortSignal.timeout(8000),
            },
          ),
          fetch(
            `${host}/v7/finance/quote?symbols=${encodeURIComponent(sym)}`,
            {
              headers: YAHOO_HEADERS,
              signal: AbortSignal.timeout(8000),
            },
          ),
        ]);

        if (!chartRes.ok) continue;
        const chartJson = await chartRes.json();
        const result = chartJson?.chart?.result?.[0];
        const timestamps: number[] = result?.timestamp ?? [];
        const quote = result?.indicators?.quote?.[0];
        if (!timestamps.length || !quote) continue;

        const history: HistoricalCandle[] = [];
        for (let i = 0; i < timestamps.length; i++) {
          const ts = timestamps[i];
          const c = quote.close?.[i];
          const o = quote.open?.[i];
          const h = quote.high?.[i];
          const l = quote.low?.[i];
          if (typeof ts === "number" && typeof c === "number" && c > 0) {
            history.push({
              date: new Date(ts * 1000).toISOString().slice(0, 10),
              open: Number((o ?? c).toFixed(2)),
              high: Number((h ?? c).toFixed(2)),
              low: Number((l ?? c).toFixed(2)),
              close: Number(c.toFixed(2)),
              volume: quote.volume?.[i] ?? undefined,
            });
          }
        }

        const quoteJson = quoteRes.ok ? await quoteRes.json() : null;
        const q = quoteJson?.quoteResponse?.result?.[0] ?? {};
        const meta = result?.meta ?? {};
        const livePrice = Number(q.regularMarketPrice ?? meta.regularMarketPrice ?? history[history.length - 1]?.close ?? 0);
        if (!livePrice) continue;

        const lastTimestamp = timestamps[timestamps.length - 1];
        const dataAsOf = lastTimestamp
          ? new Date(lastTimestamp * 1000).toISOString().slice(0, 10)
          : new Date().toISOString().slice(0, 10);

        const industryGroup = getIndustryForTicker(ticker);
        return {
          symbol: sym,
          companyName: (q.longName || q.shortName || SAMPLE_STOCKS[ticker]?.name || OTHER_PEERS[ticker]?.name || ticker) as string,
          sector: (q.sector || industryGroup?.sector || SAMPLE_STOCKS[ticker]?.sector || "Indian Equities (NSE)") as string,
          industry: (industryGroup?.label || (typeof q.industry === "string" ? q.industry : undefined)) as string | undefined,
          price: Number(livePrice.toFixed(2)),
          marketCapCr: q.marketCap ? Math.round(q.marketCap / 1e7) : (SAMPLE_STOCKS[ticker]?.marketCapCr ?? OTHER_PEERS[ticker]?.marketCapCr ?? 50000),
          trailingPE: typeof q.trailingPE === "number" ? Number(q.trailingPE.toFixed(1)) : undefined,
          forwardPE: typeof q.forwardPE === "number" ? Number(q.forwardPE.toFixed(1)) : undefined,
          priceToBook: typeof q.priceToBook === "number" ? Number(q.priceToBook.toFixed(2)) : undefined,
          dividendYield:
            typeof q.trailingAnnualDividendYield === "number"
              ? Number((q.trailingAnnualDividendYield * 100).toFixed(2))
              : undefined,
          beta: typeof q.beta === "number" && Number.isFinite(q.beta) ? Number(q.beta.toFixed(2)) : undefined,
          history,
          dataAsOf,
        };
      } catch {
        // Try next Yahoo host or exchange suffix (.BO)
      }
    }
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Nifty 50 (^NSEI) Benchmark History — 1-Hour Server-Side Cache      */
/* ------------------------------------------------------------------ */

const NIFTY50_CACHE_TTL_MS = 60 * 60 * 1000;
let nifty50Cache: { expiresAt: number; candles: HistoricalCandle[] } | null = null;

async function fetchNifty50History(): Promise<HistoricalCandle[]> {
  if (nifty50Cache && nifty50Cache.expiresAt > Date.now() && nifty50Cache.candles.length >= 60) {
    return nifty50Cache.candles;
  }

  const hosts = ["https://query1.finance.yahoo.com", "https://query2.finance.yahoo.com"];
  for (const host of hosts) {
    try {
      const res = await fetch(
        `${host}/v8/finance/chart/${encodeURIComponent("^NSEI")}?range=5y&interval=1d`,
        { headers: YAHOO_HEADERS, signal: AbortSignal.timeout(7000) },
      );
      if (!res.ok) continue;
      const json = await res.json();
      const result = json?.chart?.result?.[0];
      const timestamps: number[] = result?.timestamp ?? [];
      const quote = result?.indicators?.quote?.[0];
      if (!timestamps.length || !quote) continue;

      const candles: HistoricalCandle[] = [];
      for (let i = 0; i < timestamps.length; i++) {
        const ts = timestamps[i];
        const c = quote.close?.[i];
        if (typeof ts === "number" && typeof c === "number" && c > 0) {
          const o = quote.open?.[i];
          const h = quote.high?.[i];
          const l = quote.low?.[i];
          candles.push({
            date: new Date(ts * 1000).toISOString().slice(0, 10),
            open: Number((o ?? c).toFixed(2)),
            high: Number((h ?? c).toFixed(2)),
            low: Number((l ?? c).toFixed(2)),
            close: Number(c.toFixed(2)),
          });
        }
      }
      if (candles.length >= 60) {
        nifty50Cache = { expiresAt: Date.now() + NIFTY50_CACHE_TTL_MS, candles };
        return candles;
      }
    } catch {
      // Try next Yahoo host
    }
  }
  return nifty50Cache?.candles ?? [];
}

async function fetchGoogleNewsRss(queryTerm: string, ticker: string): Promise<NewsItem[]> {
  try {
    const url = `https://news.google.com/rss/search?q=${encodeURIComponent(`${queryTerm} stock NSE`)}&hl=en-IN&gl=IN&ceid=IN:en`;
    const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } });
    if (!res.ok) return [];
    const xml = await res.text();
    const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 5);
    return items.map((match, idx) => {
      const block = match[1] ?? "";
      const rawTitle = (block.match(/<title><!\[CDATA\[([\s\S]*?)\]\]><\/title>/)?.[1] ??
        block.match(/<title>([\s\S]*?)<\/title>/)?.[1] ??
        "Market update")
        .replace(/&amp;/g, "&")
        .replace(/&#39;/g, "'")
        .replace(/&quot;/g, '"');
      const parts = rawTitle.split(" - ");
      const outlet = parts.length > 1 ? parts.pop()!.trim() : "Google News India";
      const headline = parts.join(" - ").trim();
      const link = block.match(/<link>([\s\S]*?)<\/link>/)?.[1]?.trim();
      const pubDate = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1];
      const date = pubDate ? new Date(pubDate).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10);
      return {
        id: `${ticker.toLowerCase()}-rss-${idx + 1}`,
        headline,
        summary: `Live market coverage via ${outlet}. Click source link to read full dispatch.`,
        date,
        outlet,
        sentiment: classifyHeadlineSentiment(headline),
        url: link,
      };
    });
  } catch {
    return [];
  }
}

function parseNumCell(raw: string): number | null {
  const cleaned = raw.replace(/<[^>]+>/g, "").replace(/[,%\s]/g, "").trim();
  if (!cleaned || cleaned === "-" || cleaned === "—" || cleaned.toLowerCase() === "n/a") return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? Number(n.toFixed(2)) : null;
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&nbsp;?|&#160;?|&#xA0;?|\u00a0/gi, " ")
    .replace(/&amp;?/gi, "&")
    .replace(/&#39;?|&apos;?|&rsquo;?|&lsquo;?/gi, "'")
    .replace(/&quot;?|&ldquo;?|&rdquo;?/gi, '"')
    .replace(/&lt;?/gi, "<")
    .replace(/&gt;?/gi, ">")
    .replace(/&ndash;?/gi, "–")
    .replace(/&mdash;?/gi, "—")
    .replace(/&#(\d+);?/g, (_m, code) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-f]+);?/gi, (_m, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/\s+/g, " ")
    .trim();
}

interface LivePeersResult {
  source: string;
  industry?: string | undefined;
  peerTier: PeerResolutionTier;
  items: PeerRow[];
}

interface ScreenerCompanyData {
  warehouseId: string;
  refererUrl: string;
  name?: string | undefined;
  sector?: string | undefined;
  industry?: string | undefined;
  inlinePeersHtml?: string | undefined;
  marketCapCr?: number | undefined;
  price?: number | undefined;
  pe?: number | undefined;
  pb?: number | undefined;
  divYield?: number | undefined;
  roce?: number | undefined;
  roe?: number | undefined;
  opm?: number | undefined;
  netMargin?: number | undefined;
  revCagr3?: number | undefined;
  revCagr5?: number | undefined;
  profitCagr3?: number | undefined;
  profitCagr5?: number | undefined;
  cfoEbitda?: number | undefined;
  debtEquity?: number | undefined;
  interestCoverage?: number | undefined;
  evEbitda?: number | undefined;
  peg?: number | undefined;
  promoter?: number | undefined;
  instHolding?: number | undefined;
  holding?: HoldingTrend | undefined;
  creditRatings?: BrokerCall[] | undefined;
  reportingBasis?: ReportingBasis | undefined;
  statements?: FinancialStatements | undefined;
}

const STATEMENT_HIGHLIGHT_RE =
  /^(operating profit|financing profit|profit before tax|net profit|total liabilities|total assets|net cash flow)$/i;

function isScreenerUrl(url: string): boolean {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return host === "screener.in" || host.endsWith(".screener.in");
  } catch {
    return /screener\.in/i.test(url) || url.startsWith("/");
  }
}

const MONTH_NAME_TO_SHORT: Record<string, string> = {
  jan: "Jan",
  january: "Jan",
  feb: "Feb",
  february: "Feb",
  mar: "Mar",
  march: "Mar",
  apr: "Apr",
  april: "Apr",
  may: "May",
  jun: "Jun",
  june: "Jun",
  jul: "Jul",
  july: "Jul",
  aug: "Aug",
  august: "Aug",
  sep: "Sep",
  sept: "Sep",
  september: "Sep",
  oct: "Oct",
  october: "Oct",
  nov: "Nov",
  november: "Nov",
  dec: "Dec",
  december: "Dec",
};

/**
 * Normalizes a financial statement period label (e.g. "Sep 2026 (S)" -> "Sep 2026").
 */
function normalizePeriodKey(period: string): string {
  return period.replace(/\s*\(S\)\s*/i, "").replace(/\s+/g, " ").trim();
}

/**
 * Maps a BSE corporate filing subject / company PDF filename (plus optional filing ISO date)
 * to the corresponding Indian quarterly period label (e.g. "Sep 2026", "Jun 2026", "Mar 2026", "Dec 2025").
 */
export function matchFilingToQuarterPeriod(subject: string, filingDateIso?: string): string | null {
  const text = (subject || "").replace(/_+/g, " ");

  // 1. Explicit "Ended September 30, 2026" / "Ended 30th September, 2026" / "Ended Jun 2026"
  const endedMonthFirst = text.match(
    /(?:ended|ending)\s+(?:on\s+)?(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\.?\s*(?:\d{1,2}(?:st|nd|rd|th)?)?,?\s*(20\d{2})/i,
  );
  if (endedMonthFirst?.[1] && endedMonthFirst[2]) {
    const mon = MONTH_NAME_TO_SHORT[endedMonthFirst[1].toLowerCase()];
    if (mon) return `${mon} ${endedMonthFirst[2]}`;
  }

  const endedDayFirst = text.match(
    /(?:ended|ending)\s+(?:on\s+)?\d{1,2}(?:st|nd|rd|th)?\s+(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\.?,?\s*(20\d{2})/i,
  );
  if (endedDayFirst?.[1] && endedDayFirst[2]) {
    const mon = MONTH_NAME_TO_SHORT[endedDayFirst[1].toLowerCase()];
    if (mon) return `${mon} ${endedDayFirst[2]}`;
  }

  // 2. Numeric date like "30.09.2026" or "31/03/2026" or "30-06-2026"
  const numDate = text.match(/\b(28|29|30|31)[./-](0?[369]|12)[./-](20\d{2})\b/);
  if (numDate?.[2] && numDate[3]) {
    const mNum = Number(numDate[2]);
    const map: Record<number, string> = { 3: "Mar", 6: "Jun", 9: "Sep", 12: "Dec" };
    if (map[mNum]) return `${map[mNum]} ${numDate[3]}`;
  }

  // 3. Indian FY Quarter notation: Q1FY27 / Q2 FY27 / Q4 FY 2026 / Q2 2026-27
  const fyMatch = text.match(/\bQ([1-4])\s*[-_ ]?\s*FY\s*['’]?(20\d{2}|\d{2})\b/i);
  if (fyMatch?.[1] && fyMatch[2]) {
    const q = Number(fyMatch[1]);
    const fyYear = fyMatch[2].length === 2 ? 2000 + Number(fyMatch[2]) : Number(fyMatch[2]);
    if (q === 1) return `Jun ${fyYear - 1}`;
    if (q === 2) return `Sep ${fyYear - 1}`;
    if (q === 3) return `Dec ${fyYear - 1}`;
    if (q === 4) return `Mar ${fyYear}`;
  }

  const fyRangeMatch = text.match(/\bQ([1-4])\s*[-_ ]?\s*(20\d{2})\s*[-–]\s*(\d{2,4})\b/i);
  if (fyRangeMatch?.[1] && fyRangeMatch[2]) {
    const q = Number(fyRangeMatch[1]);
    const startYear = Number(fyRangeMatch[2]);
    if (q === 1) return `Jun ${startYear}`;
    if (q === 2) return `Sep ${startYear}`;
    if (q === 3) return `Dec ${startYear}`;
    if (q === 4) return `Mar ${startYear + 1}`;
  }

  // 4. Infer quarter from BSE filing publication date (Indian listed companies file within 45-60 days of quarter close)
  if (filingDateIso) {
    const dm = filingDateIso.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (dm?.[1] && dm[2] && dm[3]) {
      const y = Number(dm[1]);
      const mo = Number(dm[2]);
      const day = Number(dm[3]);
      if (mo === 1 || mo === 2 || (mo === 3 && day <= 15)) return `Dec ${y - 1}`;
      if (mo === 4 || mo === 5 || (mo === 6 && day <= 15)) return `Mar ${y}`;
      if (mo === 7 || mo === 8 || (mo === 9 && day <= 15)) return `Jun ${y}`;
      if (mo === 10 || mo === 11 || (mo === 12 && day <= 15)) return `Sep ${y}`;
    }
  }

  return null;
}

/**
 * Discovers the company's official Investor Relations / Financial Results webpage from its homepage HTML
 * (zero PDF downloads — reads only homepage anchor tags with a strict 2.5s timeout).
 */
export async function discoverCompanyFinancialsPage(companyWebsiteUrl?: string): Promise<string | undefined> {
  if (!companyWebsiteUrl || isScreenerUrl(companyWebsiteUrl)) return undefined;
  const normalizedUrl = companyWebsiteUrl.replace(/^http:\/\//i, "https://");

  const tryFetchHtml = async (url: string): Promise<{ html: string; finalUrl: string } | null> => {
    try {
      const res = await fetch(url, {
        headers: {
          "User-Agent": SCREENER_HEADERS["User-Agent"],
          Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8",
        },
        signal: AbortSignal.timeout(2500),
      });
      if (!res.ok) return null;
      const contentType = res.headers.get("content-type") ?? "";
      if (!/html|xml/i.test(contentType)) return null;
      const html = (await res.text()).slice(0, 220_000);
      return { html, finalUrl: res.url || url };
    } catch {
      return null;
    }
  };

  const page = (await tryFetchHtml(normalizedUrl)) ?? (normalizedUrl !== companyWebsiteUrl ? await tryFetchHtml(companyWebsiteUrl) : null);
  if (!page) return normalizedUrl;

  let bestUrl: string | undefined;
  let bestScore = 0;

  for (const m of page.html.matchAll(/<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    const rawHref = (m[1] ?? "").trim();
    if (!rawHref || rawHref === "#" || /^(javascript|mailto|tel):/i.test(rawHref)) continue;
    const text = decodeHtmlEntities((m[2] ?? "").replace(/<[^>]+>/g, ""));
    let absUrl: string;
    try {
      absUrl = new URL(rawHref, page.finalUrl).toString();
    } catch {
      continue;
    }
    if (!/^https?:\/\//i.test(absUrl) || isScreenerUrl(absUrl)) continue;
    if (/(twitter|x\.com|facebook|instagram|linkedin|youtube|youtu\.be)/i.test(absUrl)) continue;

    const hay = `${absUrl} ${text}`.toLowerCase();
    let score = 0;
    if (/(financial[-_\s]?report|financial[-_\s]?result|quarterly[-_\s]?result|financial[-_\s]?statement|reports,\s*results)/i.test(hay)) {
      score = 4;
    } else if (/investor/i.test(hay) && /(financial|quarterly|result|earning|report)/i.test(hay)) {
      score = 3;
    } else if (/(investor[-_\s]?relation|\/investors\b|\/investor-relations\b|\/ir\b)/i.test(hay)) {
      score = 2;
    } else if (/\binvestors?\b/i.test(text) && !/login|portal/i.test(hay)) {
      score = 1;
    }

    // Prefer clean HTML pages over single-document PDFs for the "Company Financials Page" link
    if (/\.pdf(\?|#|$)/i.test(absUrl)) score -= 2;

    if (score > bestScore) {
      bestScore = score;
      bestUrl = absUrl;
    }
  }

  return bestUrl ?? page.finalUrl ?? normalizedUrl;
}

const BSE_API_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  Accept: "application/json, text/plain, */*",
  Referer: "https://www.bseindia.com/",
  Origin: "https://www.bseindia.com",
};

/**
 * Fetches official quarterly Financial Results filing PDF URLs directly from BSE India's public
 * corporate announcements API across 4 rolling 360-day windows (metadata only — zero PDF bytes downloaded).
 * Returns a map of quarter label (e.g. "Sep 2026") -> direct official BSE PDF link.
 */
async function fetchBseQuarterlyResultPdfs(bseScripCode: string): Promise<Record<string, string>> {
  if (!/^\d{5,7}$/.test(bseScripCode)) return {};
  const now = new Date();
  const fmt = (d: Date) => d.toISOString().slice(0, 10).replace(/-/g, "");
  const windows = [0, 1, 2, 3].map((yrOffset) => {
    const to = new Date(now);
    to.setDate(to.getDate() - yrOffset * 360);
    const from = new Date(to);
    from.setDate(from.getDate() - 360);
    return { from: fmt(from), to: fmt(to) };
  });

  const bestByQuarter = new Map<string, { score: number; url: string }>();

  await Promise.all(
    windows.map(async (w) => {
      try {
        const url = `https://api.bseindia.com/BseIndiaAPI/api/AnnSubCategoryGetData/w?pageno=1&strCat=Result&strPrevDate=${w.from}&strScrip=${encodeURIComponent(bseScripCode)}&strSearch=P&strToDate=${w.to}&strType=C&subcategory=-1`;
        const res = await fetch(url, { headers: BSE_API_HEADERS, signal: AbortSignal.timeout(4000) });
        if (!res.ok) return;
        const json = await res.json();
        const rows: Array<{
          NEWS_DT?: string;
          NEWSSUB?: string;
          ATTACHMENTNAME?: string;
          SUBCATNAME?: string;
        }> = json?.Table ?? [];

        for (const r of rows) {
          const att = typeof r.ATTACHMENTNAME === "string" ? r.ATTACHMENTNAME.trim() : "";
          if (!att || !/\.pdf$/i.test(att)) continue;
          const sub = typeof r.NEWSSUB === "string" ? r.NEWSSUB : "";
          // Skip newspaper clips, trading-window intimations, or corrigenda unless nothing better exists
          if (/newspaper|publication|advertisement|intimation of board meeting|trading window/i.test(sub)) {
            continue;
          }
          const filingDate = typeof r.NEWS_DT === "string" ? r.NEWS_DT.slice(0, 10) : undefined;
          const period = matchFilingToQuarterPeriod(sub, filingDate);
          if (!period) continue;

          let score = 1;
          if (/financial\s+results|unaudited|audited/i.test(sub)) score += 3;
          if (/consolidated/i.test(sub)) score += 2;
          if (/quarter.*ended|results\s+for\s+the\s+quarter/i.test(sub)) score += 2;
          if (/press\s+release|presentation|investor\s+release|corrigendum/i.test(sub)) score -= 2;

          const pdfUrl = `https://www.bseindia.com/stockinfo/AnnPdfOpen.aspx?Pname=${encodeURIComponent(att)}`;
          const prev = bestByQuarter.get(period);
          if (!prev || score > prev.score) {
            bestByQuarter.set(period, { score, url: pdfUrl });
          }
        }
      } catch {
        // Non-blocking
      }
    }),
  );

  const out: Record<string, string> = {};
  for (const [period, entry] of bestByQuarter.entries()) {
    out[period] = entry.url;
  }
  return out;
}

/**
 * Parses a Screener.in HTML financial statement table (Quarterly Results, Profit & Loss,
 * Balance Sheet, or Cash Flow) into a structured StatementTable keeping the most recent `maxCols` periods.
 * Never returns Screener-hosted login-gated PDF links.
 */
export function parseScreenerStatementTable(sectionHtml: string, maxCols = 12): StatementTable {
  if (!sectionHtml) return { periods: [], rows: [] };
  const tableMatch = sectionHtml.match(/<table[^>]*class=["'][^"']*data-table[^"']*["'][^>]*>([\s\S]*?)<\/table>/i);
  const tableHtml = tableMatch?.[1] ?? sectionHtml;

  const thead = tableHtml.match(/<thead[^>]*>([\s\S]*?)<\/thead>/i)?.[1] ?? "";
  const rawPeriods: string[] = [];
  for (const th of thead.matchAll(/<th[^>]*>([\s\S]*?)<\/th>/gi)) {
    rawPeriods.push(decodeHtmlEntities((th[1] ?? "").replace(/<[^>]+>/g, "")));
  }
  // Drop first empty header cell (row-label column)
  const allPeriods = rawPeriods.slice(1).filter(Boolean);
  if (!allPeriods.length) return { periods: [], rows: [] };

  const startIdx = Math.max(0, allPeriods.length - maxCols);
  const periods = allPeriods.slice(startIdx);

  const tbody = tableHtml.match(/<tbody[^>]*>([\s\S]*?)<\/tbody>/i)?.[1] ?? tableHtml;
  const rows: StatementRow[] = [];
  let pdfLinks: (string | null)[] | undefined;

  for (const tr of tbody.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const inner = tr[1] ?? "";
    const cells = [...inner.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((m) => m[1] ?? "");
    if (cells.length < 2) continue;

    const rawLabel = decodeHtmlEntities(cells[0]!.replace(/<[^>]+>/g, ""))
      .replace(/\s*\+\s*$/, "")
      .trim();
    if (!rawLabel) continue;

    // Extract only direct non-Screener PDF links (never screener.in/company/source/quarter login redirects)
    if (/^raw\s*pdf$/i.test(rawLabel)) {
      const allLinks = cells.slice(1, allPeriods.length + 1).map((cellHtml) => {
        const href = cellHtml.match(/<a[^>]+href=["']([^"']+)["']/i)?.[1]?.trim();
        if (!href || !/^https?:\/\//i.test(href) || isScreenerUrl(href)) return null;
        return href;
      });
      const slicedLinks = allLinks.slice(startIdx);
      if (slicedLinks.some((l) => l !== null)) {
        pdfLinks = slicedLinks;
      }
      continue;
    }

    const allValues = cells.slice(1, allPeriods.length + 1).map((c) => parseNumCell(c));
    const slicedValues = allValues.slice(startIdx);
    // Skip rows that have zero numeric cells across visible periods
    if (!slicedValues.some((v) => v !== null)) continue;

    rows.push({
      label: rawLabel,
      values: slicedValues,
      isPercent: /%|growth|margin|payout|yield/i.test(rawLabel),
      isPerShare: /\beps\b/i.test(rawLabel),
      isHighlight: STATEMENT_HIGHLIGHT_RE.test(rawLabel),
    });
  }

  return pdfLinks ? { periods, rows, pdfLinks } : { periods, rows };
}

/**
 * Adds Screener-style derived analytical rows with exact 2-decimal precision:
 *  - Quarterly Results: "YoY Sales Growth %" right under Sales/Revenue (comparing col i vs col i-4)
 *  - Annual Profit & Loss: "YoY Sales Growth %" right under Sales/Revenue (comparing col i vs col i-1, skipping TTM)
 *  - Cash Flows: "Free Cash Flow" (CFO + CFI) and "CFO / EBITDA %" matched by period against Annual P&L
 */
export function enrichFinancialStatements(stmts: FinancialStatements): FinancialStatements {
  // 1. Quarterly YoY Sales Growth %
  const qRows = [...stmts.quarterly.rows];
  const hasQYoY = qRows.some((r) => /yoy.*(sales|revenue)/i.test(r.label));
  const qSalesIdx = qRows.findIndex((r) => /^(sales|revenue)$/i.test(r.label));
  if (!hasQYoY && qSalesIdx >= 0) {
    const salesVals = qRows[qSalesIdx]!.values;
    const yoyVals: (number | null)[] = salesVals.map((cur, i) => {
      if (i < 4) return null;
      const prev = salesVals[i - 4];
      if (cur === null || prev === null || prev === undefined || prev <= 0) return null;
      return Number((((cur - prev) / prev) * 100).toFixed(2));
    });
    if (yoyVals.some((v) => v !== null)) {
      qRows.splice(qSalesIdx + 1, 0, {
        label: "YoY Sales Growth %",
        values: yoyVals,
        isPercent: true,
        isDerived: true,
      });
    }
  }

  // 2. Annual P&L YoY Sales Growth %
  const plRows = [...stmts.profitLoss.rows];
  const hasPlYoY = plRows.some((r) => /yoy.*(sales|revenue)/i.test(r.label));
  const plSalesIdx = plRows.findIndex((r) => /^(sales|revenue)$/i.test(r.label));
  if (!hasPlYoY && plSalesIdx >= 0) {
    const salesVals = plRows[plSalesIdx]!.values;
    const yoyVals: (number | null)[] = salesVals.map((cur, i) => {
      if (i === 0) return null;
      if (/^ttm$/i.test(stmts.profitLoss.periods[i] ?? "")) return null;
      const prev = salesVals[i - 1];
      if (cur === null || prev === null || prev === undefined || prev <= 0) return null;
      return Number((((cur - prev) / prev) * 100).toFixed(2));
    });
    if (yoyVals.some((v) => v !== null)) {
      plRows.splice(plSalesIdx + 1, 0, {
        label: "YoY Sales Growth %",
        values: yoyVals,
        isPercent: true,
        isDerived: true,
      });
    }
  }

  // 3. Cash Flows: Free Cash Flow & CFO / EBITDA % (matched by FY period against P&L Operating Profit)
  const cfRows = [...stmts.cashFlow.rows];
  const cfoRow = cfRows.find((r) => /cash from operating/i.test(r.label));
  const cfiRow = cfRows.find((r) => /cash from investing/i.test(r.label));
  const hasFcf = cfRows.some((r) => /free cash flow/i.test(r.label));
  if (!hasFcf && cfoRow && cfiRow) {
    const fcfVals: (number | null)[] = stmts.cashFlow.periods.map((_, i) => {
      const o = cfoRow.values[i];
      const inv = cfiRow.values[i];
      if (o === null || o === undefined || inv === null || inv === undefined) return null;
      return Number((o + inv).toFixed(2));
    });
    if (fcfVals.some((v) => v !== null)) {
      cfRows.push({
        label: "Free Cash Flow",
        values: fcfVals,
        isDerived: true,
      });
    }
  }

  const hasCfoEbitda = cfRows.some((r) => /cfo\s*\/\s*ebitda/i.test(r.label));
  const opProfitRow = stmts.profitLoss.rows.find((r) => /^(operating profit|financing profit)$/i.test(r.label));
  if (!hasCfoEbitda && cfoRow && opProfitRow) {
    const opByPeriod = new Map<string, number>();
    stmts.profitLoss.periods.forEach((p, idx) => {
      const v = opProfitRow.values[idx];
      if (v !== null && v !== undefined) {
        opByPeriod.set(p.replace(/\s*\(S\)\s*/i, "").trim().toLowerCase(), v);
      }
    });
    const ratioVals: (number | null)[] = stmts.cashFlow.periods.map((p, idx) => {
      const cfo = cfoRow.values[idx];
      const op = opByPeriod.get(p.replace(/\s*\(S\)\s*/i, "").trim().toLowerCase());
      if (cfo === null || cfo === undefined || op === undefined || op <= 0) return null;
      return Number(((cfo / op) * 100).toFixed(2));
    });
    if (ratioVals.some((v) => v !== null)) {
      cfRows.push({
        label: "CFO / EBITDA %",
        values: ratioVals,
        isPercent: true,
        isDerived: true,
      });
    }
  }

  return {
    ...stmts,
    quarterly: { ...stmts.quarterly, rows: qRows },
    profitLoss: { ...stmts.profitLoss, rows: plRows },
    cashFlow: { ...stmts.cashFlow, rows: cfRows },
  };
}

interface YahooQuarterlyEstimate {
  expectedEps?: number | undefined;
  expectedSalesCr?: number | undefined;
  expectedYoYGrowthPct?: number | undefined;
  analystCount?: number | undefined;
  earningsDate?: string | undefined;
  quarterEndDate?: string | undefined;
}

function nextQuarterLabelFromPeriod(latestPeriod?: string): string {
  if (!latestPeriod) return "Upcoming Quarter";
  const m = latestPeriod.match(/^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+(\d{4})$/i);
  if (!m) return "Upcoming Quarter";
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const idx = months.findIndex((x) => x.toLowerCase() === m[1]!.toLowerCase());
  const yr = Number(m[2]);
  if (idx < 0 || !Number.isFinite(yr)) return "Upcoming Quarter";
  const nextIdx = (idx + 3) % 12;
  const nextYr = idx + 3 >= 12 ? yr + 1 : yr;
  return `${months[nextIdx]} ${nextYr} (Est.)`;
}

export function buildUpcomingQuarterExpectation(
  quarterly: StatementTable,
  stock: Stock,
  yahooEst?: YahooQuarterlyEstimate | null,
): UpcomingQuarterExpectation | undefined {
  const npRow = quarterly.rows.find((r) => /^net profit/i.test(r.label));
  const salesRow = quarterly.rows.find((r) => /^(sales|revenue)/i.test(r.label));
  const latestPeriod = quarterly.periods.at(-1);
  const nextQuarterLabel = nextQuarterLabelFromPeriod(latestPeriod);

  const npVals = npRow?.values ?? [];
  const salesVals = salesRow?.values ?? [];
  const latestNp = [...npVals].reverse().find((v): v is number => v !== null) ?? null;
  const sameQPrevYearNp = npVals.length >= 5 ? (npVals[npVals.length - 5] ?? null) : null;
  const latestSales = [...salesVals].reverse().find((v): v is number => v !== null) ?? null;

  const sharesCr = stock.price > 0 && stock.marketCapCr > 0 ? stock.marketCapCr / stock.price : null;

  // Tier 1: Street Consensus Estimate from Yahoo Finance earningsTrend
  if (yahooEst && (yahooEst.expectedEps !== undefined || yahooEst.expectedSalesCr !== undefined)) {
    const expProfitFromEps =
      yahooEst.expectedEps !== undefined && sharesCr ? Math.round(yahooEst.expectedEps * sharesCr) : null;
    const expProfitFromGrowth =
      yahooEst.expectedYoYGrowthPct !== undefined && sameQPrevYearNp && sameQPrevYearNp > 0
        ? Math.round(sameQPrevYearNp * (1 + yahooEst.expectedYoYGrowthPct / 100))
        : null;
    const expectedNetProfitCr = expProfitFromEps ?? expProfitFromGrowth;
    const yoy = yahooEst.expectedYoYGrowthPct ?? null;
    const analystNote = yahooEst.analystCount ? ` across ${yahooEst.analystCount} analysts` : "";
    const profitText =
      expectedNetProfitCr !== null
        ? `~₹${expectedNetProfitCr.toLocaleString("en-IN")} Cr net profit`
        : yahooEst.expectedEps !== undefined
          ? `EPS of ₹${yahooEst.expectedEps.toFixed(2)}`
          : "steady earnings";
    const yoyText = yoy !== null ? ` (${yoy >= 0 ? "+" : ""}${yoy.toFixed(2)}% YoY)` : "";

    return {
      nextQuarterLabel,
      expectedNetProfitCr,
      expectedEps: yahooEst.expectedEps ?? null,
      expectedSalesCr: yahooEst.expectedSalesCr ?? null,
      expectedYoYGrowthPct: yoy,
      analystCount: yahooEst.analystCount,
      earningsDate: yahooEst.earningsDate,
      sourceLabel: "Street Consensus Estimate",
      marketNote: `Street expects ${profitText}${yoyText}${analystNote} for ${nextQuarterLabel}. Beating this benchmark typically supports a post-results rally, whereas a miss can weigh on near-term sentiment.`,
    };
  }

  // Tier 2: Implied Quarterly Run-Rate derived from actual quarterly trend
  if (latestNp === null && latestSales === null) return undefined;

  let yoyGrowth = stock.metrics.profitCagr3?.value ?? stock.metrics.revCagr3?.value ?? 10;
  if (sameQPrevYearNp && sameQPrevYearNp > 0 && latestNp !== null) {
    const observedYoY = ((latestNp - sameQPrevYearNp) / Math.abs(sameQPrevYearNp)) * 100;
    yoyGrowth = Math.max(-25, Math.min(35, Number(observedYoY.toFixed(2))));
  } else {
    yoyGrowth = Math.max(-20, Math.min(30, Number(yoyGrowth.toFixed(2))));
  }

  const baseForNext = sameQPrevYearNp && sameQPrevYearNp > 0 ? sameQPrevYearNp : latestNp;
  const expectedNetProfitCr =
    baseForNext !== null ? Math.round(baseForNext * (1 + (sameQPrevYearNp ? yoyGrowth : yoyGrowth / 4) / 100)) : null;
  const expectedSalesCr =
    latestSales !== null ? Math.round(latestSales * (1 + Math.max(-10, Math.min(25, yoyGrowth)) / 400)) : null;
  const expectedEps =
    expectedNetProfitCr !== null && sharesCr && sharesCr > 0
      ? Number((expectedNetProfitCr / sharesCr).toFixed(2))
      : null;

  const profitText =
    expectedNetProfitCr !== null
      ? `~₹${expectedNetProfitCr.toLocaleString("en-IN")} Cr net profit`
      : "improving bottom-line results";

  return {
    nextQuarterLabel,
    expectedNetProfitCr,
    expectedEps,
    expectedSalesCr,
    expectedYoYGrowthPct: yoyGrowth,
    sourceLabel: "Implied Quarterly Run-Rate",
    marketNote: `Recent quarterly momentum implies ${profitText} (${yoyGrowth >= 0 ? "+" : ""}${yoyGrowth.toFixed(2)}% YoY pace) for ${nextQuarterLabel}. Falling short of this run-rate can trigger near-term selling pressure.`,
  };
}

/**
 * Builds mathematically consistent fallback financial statements derived from the stock's
 * actual Market Cap, P/E, P/B, OPM, Net Margin, 3Y Growth, Debt/Equity, and CFO/EBITDA.
 */
export function buildFallbackStatements(stock: Stock): FinancialStatements {
  const mcap = Math.max(stock.marketCapCr || 25_000, 500);
  const pe = stock.metrics.pe?.value ?? 24;
  const pb = stock.metrics.pb?.value ?? 3.5;
  const opmPct = stock.metrics.opm?.value ?? (stock.isBank ? 28 : 16);
  const netMarginPct = stock.metrics.netMargin?.value ?? (stock.isBank ? 20 : Math.max(2, opmPct * 0.55));
  const revGrowth = Math.max(-10, Math.min(45, stock.metrics.revCagr3?.value ?? 12));
  const debtEq = stock.metrics.debtEquity?.value ?? 0.35;
  const cfoPct = stock.metrics.cfoEbitda?.value ?? 78;

  // Derive annual TTM net profit & sales consistently
  const ttmNetProfit =
    pe > 0 ? Math.round(mcap / pe) : Math.round((mcap * (stock.metrics.roe?.value ?? 5)) / Math.max(pb, 1) / 100);
  const ttmSales =
    Math.abs(netMarginPct) >= 2
      ? Math.max(200, Math.round((Math.abs(ttmNetProfit) / Math.abs(netMarginPct)) * 100))
      : Math.round(mcap * 0.25);
  const sharesCr = stock.price > 0 ? mcap / stock.price : 100;

  // 1. Quarterly Results (last 8 quarters for YoY comparison across full 2 years)
  const qPeriods = ["Dec 2024", "Mar 2025", "Jun 2025", "Sep 2025", "Dec 2025", "Mar 2026", "Jun 2026", "Sep 2026"];
  const qGrowthStep = Math.pow(1 + revGrowth / 100, 0.25);
  const qSales: number[] = [];
  const qExpenses: number[] = [];
  const qOpProfit: number[] = [];
  const qOpm: number[] = [];
  const qInterest: number[] = [];
  const qNetProfit: number[] = [];
  const qEps: number[] = [];

  for (let i = 0; i < 8; i++) {
    const backSteps = 7 - i;
    const seasonal = 1 + (i % 4 === 0 ? 0.04 : i % 4 === 2 ? -0.02 : 0);
    const s = Math.round((ttmSales / 4 / Math.pow(qGrowthStep, backSteps)) * seasonal);
    const margin = Number((opmPct + (i - 3.5) * 0.2).toFixed(2));
    const op = Math.round((s * margin) / 100);
    const exp = s - op;
    const intr = Math.round(Math.max(1, (mcap / Math.max(pb, 1)) * debtEq * 0.02));
    const np = Math.round((ttmNetProfit / 4 / Math.pow(qGrowthStep, backSteps)) * seasonal);
    qSales.push(s);
    qExpenses.push(exp);
    qOpProfit.push(op);
    qOpm.push(margin);
    qInterest.push(intr);
    qNetProfit.push(np);
    qEps.push(Number((np / Math.max(sharesCr, 1)).toFixed(2)));
  }

  const quarterly: StatementTable = {
    periods: qPeriods,
    rows: [
      { label: stock.isBank ? "Revenue" : "Sales", values: qSales },
      { label: "Expenses", values: qExpenses },
      { label: stock.isBank ? "Financing Profit" : "Operating Profit", values: qOpProfit, isHighlight: true },
      { label: stock.isBank ? "Financing Margin %" : "OPM %", values: qOpm, isPercent: true },
      { label: "Interest", values: qInterest },
      { label: "Net Profit", values: qNetProfit, isHighlight: true },
      { label: "EPS in Rs", values: qEps, isPerShare: true },
    ],
  };

  // 2. Annual Profit & Loss (5 FYs + TTM)
  const fyPeriods = ["Mar 2022", "Mar 2023", "Mar 2024", "Mar 2025", "Mar 2026", "TTM"];
  const annStep = 1 + revGrowth / 100;
  const aSales: number[] = [];
  const aExpenses: number[] = [];
  const aOpProfit: number[] = [];
  const aOpm: number[] = [];
  const aInterest: number[] = [];
  const aPbt: number[] = [];
  const aNetProfit: number[] = [];
  const aEps: number[] = [];

  for (let i = 0; i < 6; i++) {
    const backYears = i === 5 ? 0 : 4.5 - i;
    const s = Math.round(ttmSales / Math.pow(annStep, backYears));
    const margin = Number((opmPct + (i - 3) * 0.35).toFixed(1));
    const op = Math.round((s * margin) / 100);
    const exp = s - op;
    const intr = Math.round(Math.max(4, (mcap / Math.max(pb, 1)) * debtEq * 0.08));
    const np = Math.round(ttmNetProfit / Math.pow(annStep, backYears));
    const pbt = Math.round(np * 1.32);
    aSales.push(s);
    aExpenses.push(exp);
    aOpProfit.push(op);
    aOpm.push(margin);
    aInterest.push(intr);
    aPbt.push(pbt);
    aNetProfit.push(np);
    aEps.push(Number((np / Math.max(sharesCr, 1)).toFixed(2)));
  }

  const profitLoss: StatementTable = {
    periods: fyPeriods,
    rows: [
      { label: stock.isBank ? "Revenue" : "Sales", values: aSales, isHighlight: true },
      { label: "Expenses", values: aExpenses },
      { label: stock.isBank ? "Financing Profit" : "Operating Profit", values: aOpProfit, isHighlight: true },
      { label: stock.isBank ? "Financing Margin %" : "OPM %", values: aOpm, isPercent: true, isHighlight: true },
      { label: "Interest", values: aInterest },
      { label: "Profit before tax", values: aPbt },
      { label: "Net Profit", values: aNetProfit, isHighlight: true },
      { label: "EPS in Rs", values: aEps, isPerShare: true, isHighlight: true },
    ],
  };

  // 3. Balance Sheet (5 FYs)
  const bsPeriods = ["Mar 2022", "Mar 2023", "Mar 2024", "Mar 2025", "Mar 2026"];
  const latestEquity = Math.max(200, Math.round(mcap / Math.max(pb, 0.5)));
  const eqCapVal = Math.max(10, Math.round(latestEquity * 0.04));
  const bsEqCap: number[] = [];
  const bsReserves: number[] = [];
  const bsBorrowings: number[] = [];
  const bsOtherLiab: number[] = [];
  const bsTotalLiab: number[] = [];
  const bsFixedAssets: number[] = [];
  const bsInvestments: number[] = [];
  const bsOtherAssets: number[] = [];
  const bsTotalAssets: number[] = [];

  for (let i = 0; i < 5; i++) {
    const scale = Math.pow(1 + Math.max(4, revGrowth * 0.7) / 100, i - 4);
    const eq = Math.round(latestEquity * scale);
    const res = Math.max(0, eq - eqCapVal);
    const debt = Math.round(eq * Math.max(0, debtEq * (1 + (4 - i) * 0.03)));
    const otherL = Math.round((eq + debt) * 0.28);
    const total = eq + debt + otherL;
    const fixed = Math.round(total * (stock.isBank ? 0.04 : 0.42));
    const inv = Math.round(total * (stock.isBank ? 0.24 : 0.18));
    const otherA = total - fixed - inv;
    bsEqCap.push(eqCapVal);
    bsReserves.push(res);
    bsBorrowings.push(debt);
    bsOtherLiab.push(otherL);
    bsTotalLiab.push(total);
    bsFixedAssets.push(fixed);
    bsInvestments.push(inv);
    bsOtherAssets.push(otherA);
    bsTotalAssets.push(total);
  }

  const balanceSheet: StatementTable = {
    periods: bsPeriods,
    rows: [
      { label: "Equity Capital", values: bsEqCap },
      { label: "Reserves", values: bsReserves, isHighlight: true },
      { label: "Borrowings", values: bsBorrowings, isHighlight: true },
      { label: "Other Liabilities", values: bsOtherLiab },
      { label: "Total Liabilities", values: bsTotalLiab, isHighlight: true },
      { label: "Fixed Assets", values: bsFixedAssets },
      { label: "Investments", values: bsInvestments },
      { label: "Other Assets", values: bsOtherAssets },
      { label: "Total Assets", values: bsTotalAssets, isHighlight: true },
    ],
  };

  // 4. Cash Flows (5 FYs)
  const cfOperating: number[] = [];
  const cfInvesting: number[] = [];
  const cfFinancing: number[] = [];
  const cfNet: number[] = [];

  for (let i = 0; i < 5; i++) {
    const opProfit = aOpProfit[i] ?? 500;
    const cfo = Math.round((opProfit * cfoPct) / 100);
    const cfi = -Math.round(Math.abs(cfo) * 0.58);
    const cff = -Math.round(Math.abs(cfo) * 0.24);
    cfOperating.push(cfo);
    cfInvesting.push(cfi);
    cfFinancing.push(cff);
    cfNet.push(cfo + cfi + cff);
  }

  const cashFlow: StatementTable = {
    periods: bsPeriods,
    rows: [
      { label: "Cash from Operating Activity", values: cfOperating, isHighlight: true },
      { label: "Cash from Investing Activity", values: cfInvesting },
      { label: "Cash from Financing Activity", values: cfFinancing },
      { label: "Net Cash Flow", values: cfNet, isHighlight: true },
    ],
  };

  return enrichFinancialStatements({
    quarterly,
    profitLoss,
    balanceSheet,
    cashFlow,
    upcomingExpectation: buildUpcomingQuarterExpectation(quarterly, stock),
    isLive: false,
  });
}

const SCREENER_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "Accept-Language": "en-IN,en;q=0.9",
};

function extractSectionHtml(html: string, sectionId: string): string {
  const re = new RegExp(`<section[^>]+id=["']${sectionId}["'][^>]*>([\\s\\S]*?)<\\/section>`, "i");
  return html.match(re)?.[1] ?? "";
}

function extractTableRowValues(sectionHtml: string, rowLabelPattern: RegExp): number[] {
  for (const tr of sectionHtml.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const inner = tr[1] ?? "";
    const cells = [...inner.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((m) => m[1] ?? "");
    if (cells.length < 2) continue;
    const label = decodeHtmlEntities(cells[0]!.replace(/<[^>]+>/g, ""));
    if (!rowLabelPattern.test(label)) continue;
    const nums: number[] = [];
    for (let i = 1; i < cells.length; i++) {
      const n = parseNumCell(cells[i]!);
      if (n !== null) nums.push(n);
    }
    if (nums.length) return nums;
  }
  return [];
}

function extractRangesTableValue(sectionHtml: string, tableTitlePattern: RegExp, periodPattern: RegExp): number | undefined {
  for (const tbl of sectionHtml.matchAll(/<table[^>]*class=["'][^"']*ranges-table[^"']*["'][^>]*>([\s\S]*?)<\/table>/gi)) {
    const inner = tbl[1] ?? "";
    if (!tableTitlePattern.test(inner)) continue;
    for (const tr of inner.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const cells = [...(tr[1] ?? "").matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((m) => m[1] ?? "");
      if (cells.length < 2) continue;
      const label = decodeHtmlEntities(cells[0]!.replace(/<[^>]+>/g, ""));
      if (!periodPattern.test(label)) continue;
      const val = parseNumCell(cells[1]!);
      if (val !== null) return val;
    }
  }
  return undefined;
}

/**
 * Fetches and parses Screener.in public company financials (ratios, CAGR tables,
 * P&L, Balance Sheet, Cash Flow, and Shareholding) in a single HTTP request.
 */
/**
 * Detects whether a Screener.in company page is Consolidated or Standalone, and
 * extracts any "View Consolidated" upgrade link when a company with subsidiaries
 * was accidentally loaded on its Standalone URL.
 */
export function detectScreenerReportingBasis(
  pageHtml: string,
  finalUrl: string,
): { basis: ReportingBasis; consolidatedUpgradeUrl: string | null } {
  const urlIsConsolidated = /\/consolidated\/?(?:\?.*)?$/i.test(finalUrl);
  const htmlSaysConsolidated =
    /consolidated\s+figures\s+in/i.test(pageHtml) ||
    /view\s+standalone/i.test(pageHtml);

  if (urlIsConsolidated || htmlSaysConsolidated) {
    return { basis: "consolidated", consolidatedUpgradeUrl: null };
  }

  // Check if Screener offers a "View Consolidated" toggle link on this Standalone page
  const explicitLink =
    pageHtml.match(
      /<a[^>]+href=["']([^"']*\/company\/[^"']+\/consolidated\/?)["'][^>]*>[\s\S]*?view\s+consolidated[\s\S]*?<\/a>/i,
    )?.[1] ??
    pageHtml.match(
      /<a[^>]+href=["'](\/company\/[^"']+\/consolidated\/?)["'][^>]*>/i,
    )?.[1];

  const consolidatedUpgradeUrl = explicitLink
    ? explicitLink.startsWith("http")
      ? explicitLink
      : `https://www.screener.in${explicitLink}`
    : null;

  return { basis: "standalone", consolidatedUpgradeUrl };
}

/**
 * Fetches rich fundamentals & full financial statements from Screener.in (top ratios, P&L,
 * Balance Sheet, Cash Flow, and Shareholding) in a single HTTP request.
 * Strictly prioritizes Consolidated statements over Standalone whenever subsidiaries exist.
 */
async function fetchScreenerCompanyData(
  ticker: string,
  timeoutMs = 5500,
  options?: { includeDocuments?: boolean | undefined },
): Promise<ScreenerCompanyData | null> {
  const pageUrls = [
    `https://www.screener.in/company/${encodeURIComponent(ticker)}/consolidated/`,
    `https://www.screener.in/company/${encodeURIComponent(ticker)}/`,
  ];

  let html: string | null = null;
  let refererUrl = pageUrls[0]!;
  let warehouseId: string | null = null;

  const tryUrl = async (url: string, reqTimeoutMs = timeoutMs): Promise<boolean> => {
    try {
      const res = await fetch(url, {
        headers: SCREENER_HEADERS,
        signal: AbortSignal.timeout(reqTimeoutMs),
      });
      if (!res.ok) return false;
      const text = await res.text();
      const match = text.match(/data-warehouse-id=["'](\d+)["']/i);
      if (!match?.[1]) return false;
      html = text;
      warehouseId = match[1];
      refererUrl = res.url || url;
      return true;
    } catch {
      return false;
    }
  };

  for (const url of pageUrls) {
    if (await tryUrl(url)) break;
  }

  if (!warehouseId) {
    try {
      const searchRes = await fetch(
        `https://www.screener.in/api/company/search/?q=${encodeURIComponent(ticker)}`,
        { headers: { ...SCREENER_HEADERS, Accept: "application/json" }, signal: AbortSignal.timeout(4000) },
      );
      if (searchRes.ok) {
        const hits: Array<{ url?: string }> = await searchRes.json();
        const firstUrl = hits?.[0]?.url;
        if (firstUrl && firstUrl.startsWith("/company/")) {
          // Always prioritize Consolidated URL before Standalone on search fallback
          const normalized = firstUrl.endsWith("/") ? firstUrl : `${firstUrl}/`;
          const searchCandidates = /\/consolidated\/$/i.test(normalized)
            ? [`https://www.screener.in${normalized}`]
            : [`https://www.screener.in${normalized}consolidated/`, `https://www.screener.in${normalized}`];
          for (const candidate of searchCandidates) {
            if (await tryUrl(candidate)) break;
          }
        }
      }
    } catch {
      // Non-blocking
    }
  }

  if (!warehouseId || !html) return null;

  // Enforce Consolidated Priority: if we landed on Standalone HTML that links to "View Consolidated",
  // upgrade immediately to the Consolidated page so P&L, Balance Sheet, and Cash Flow share one Consolidated basis.
  let basisCheck = detectScreenerReportingBasis(html, refererUrl);
  if (basisCheck.basis === "standalone" && basisCheck.consolidatedUpgradeUrl) {
    const upgraded = await tryUrl(basisCheck.consolidatedUpgradeUrl, Math.max(timeoutMs, 6500));
    if (upgraded && html) {
      basisCheck = detectScreenerReportingBasis(html, refererUrl);
    }
  }

  const reportingBasis: ReportingBasis = basisCheck.basis;
  const pageHtml: string = html;

  const nameMatch = pageHtml.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  const name = nameMatch?.[1] ? decodeHtmlEntities(nameMatch[1].replace(/<[^>]+>/g, "")) : undefined;
  const sectorMatch = pageHtml.match(/title=["']Sector["'][^>]*>([\s\S]*?)<\/a>/i);
  const sector = sectorMatch?.[1] ? decodeHtmlEntities(sectorMatch[1].replace(/<[^>]+>/g, "")) : undefined;
  const indMatch = pageHtml.match(/title=["']Industry["'][^>]*>([\s\S]*?)<\/a>/i);
  const industry = indMatch?.[1] ? decodeHtmlEntities(indMatch[1].replace(/<[^>]+>/g, "")) : undefined;

  // 1. Parse #top-ratios
  const ratios: Record<string, number> = {};
  const ratiosBlock = pageHtml.match(/<ul[^>]+id=["']top-ratios["'][^>]*>([\s\S]*?)<\/ul>/i)?.[1] ?? "";
  for (const li of ratiosBlock.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)) {
    const item = li[1] ?? "";
    const lblMatch = item.match(/<span[^>]*class=["'][^"']*name[^"']*["'][^>]*>([\s\S]*?)<\/span>/i);
    const numMatch = item.match(/<span[^>]*class=["'][^"']*number[^"']*["'][^>]*>([\s\S]*?)<\/span>/i);
    if (!lblMatch?.[1] || !numMatch?.[1]) continue;
    const lbl = decodeHtmlEntities(lblMatch[1].replace(/<[^>]+>/g, "")).toLowerCase();
    const val = parseNumCell(numMatch[1]);
    if (val !== null) ratios[lbl] = val;
  }

  const marketCapCr = ratios["market cap"] !== undefined ? Math.round(ratios["market cap"]) : undefined;
  const price = ratios["current price"];
  const pe = ratios["stock p/e"];
  const bookValue = ratios["book value"];
  const pb = price && bookValue && bookValue > 0 ? Number((price / bookValue).toFixed(2)) : undefined;
  const divYield = ratios["dividend yield"];
  const roce = ratios["roce"];
  const roe = ratios["roe"];

  // 2. Parse Profit & Loss + Compounded Growth tables
  const plHtml = extractSectionHtml(pageHtml, "profit-loss");
  const revCagr3 = extractRangesTableValue(plHtml, /compounded sales growth/i, /^3\s*years/i);
  const revCagr5 = extractRangesTableValue(plHtml, /compounded sales growth/i, /^5\s*years/i);
  const profitCagr3 = extractRangesTableValue(plHtml, /compounded profit growth/i, /^3\s*years/i);
  const profitCagr5 = extractRangesTableValue(plHtml, /compounded profit growth/i, /^5\s*years/i);

  const salesArr = extractTableRowValues(plHtml, /^(sales|revenue)/i);
  const opProfitArr = extractTableRowValues(plHtml, /^(operating profit|financing profit)/i);
  const opmArr = extractTableRowValues(plHtml, /^(opm|financing margin)/i);
  const interestArr = extractTableRowValues(plHtml, /^interest/i);
  const netProfitArr = extractTableRowValues(plHtml, /^net profit/i);

  const latestSales = salesArr.at(-1);
  const latestOpProfit = opProfitArr.at(-1);
  const opm = opmArr.at(-1);
  const latestInterest = interestArr.at(-1);
  const latestNetProfit = netProfitArr.at(-1);

  const netMargin =
    latestSales && latestSales > 0 && latestNetProfit !== undefined
      ? Number(((latestNetProfit / latestSales) * 100).toFixed(1))
      : undefined;
  const interestCoverage =
    latestOpProfit !== undefined && latestInterest && latestInterest > 0
      ? Number((latestOpProfit / latestInterest).toFixed(1))
      : undefined;

  // 3. Parse Balance Sheet (Debt/Equity & EV/EBITDA)
  const bsHtml = extractSectionHtml(pageHtml, "balance-sheet");
  const eqCap = extractTableRowValues(bsHtml, /^equity capital/i).at(-1) ?? 0;
  const reserves = extractTableRowValues(bsHtml, /^reserves/i).at(-1) ?? 0;
  const totalEquity = eqCap + reserves;
  const borrowings = extractTableRowValues(bsHtml, /^borrowings/i).at(-1);
  const debtEquity =
    borrowings !== undefined && totalEquity > 0
      ? Number(Math.max(0, borrowings / totalEquity).toFixed(2))
      : undefined;
  const evEbitda =
    marketCapCr && latestOpProfit && latestOpProfit > 0
      ? Number(((marketCapCr + (borrowings ?? 0)) / latestOpProfit).toFixed(1))
      : undefined;

  // 4. Parse Cash Flow (CFO / EBITDA)
  const cfHtml = extractSectionHtml(pageHtml, "cash-flow");
  const cfo = extractTableRowValues(cfHtml, /cash from operating/i).at(-1);
  const cfoEbitda =
    cfo !== undefined && latestOpProfit && latestOpProfit > 0
      ? Number(((cfo / latestOpProfit) * 100).toFixed(0))
      : undefined;

  // 5. Parse Shareholding Pattern (Promoters, FIIs, DIIs)
  const shHtml = extractSectionHtml(pageHtml, "shareholding");
  const shHeaders: string[] = [];
  const shThead = shHtml.match(/<thead[^>]*>([\s\S]*?)<\/thead>/i)?.[1] ?? "";
  for (const th of shThead.matchAll(/<th[^>]*>([\s\S]*?)<\/th>/gi)) {
    const text = decodeHtmlEntities((th[1] ?? "").replace(/<[^>]+>/g, ""));
    if (text) shHeaders.push(text);
  }
  const promoterArr = extractTableRowValues(shHtml, /^promoters/i);
  const fiiArr = extractTableRowValues(shHtml, /^fiis/i);
  const diiArr = extractTableRowValues(shHtml, /^diis/i);
  const promoter = promoterArr.at(-1);
  const latestFii = fiiArr.at(-1);
  const latestDii = diiArr.at(-1);
  const instHolding =
    latestFii !== undefined || latestDii !== undefined
      ? Number(((latestFii ?? 0) + (latestDii ?? 0)).toFixed(1))
      : undefined;

  let holding: HoldingTrend | undefined;
  if (fiiArr.length >= 2 && diiArr.length >= 2) {
    const count = Math.min(4, fiiArr.length, diiArr.length);
    const quarters =
      shHeaders.length >= count
        ? shHeaders.slice(-count)
        : QUARTERS.slice(-count);
    holding = {
      quarters,
      fii: fiiArr.slice(-count),
      dii: diiArr.slice(-count),
    };
  }

  const peg = derivePeg(pe, profitCagr3 ?? profitCagr5 ?? revCagr3) ?? undefined;

  // 6. Parse Credit Rating updates from Screener #documents section (CRISIL, ICRA, CARE, Moody's, India Ratings)
  const creditRatings: BrokerCall[] = [];
  const docsHtml = extractSectionHtml(pageHtml, "documents");
  const crBlock =
    docsHtml.match(/<div[^>]*class=["'][^"']*credit-ratings[^"']*["'][^>]*>([\s\S]*?)<\/div>/i)?.[1] ?? "";
  if (crBlock) {
    for (const aMatch of crBlock.matchAll(/<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
      const href = aMatch[1] ?? "";
      const rawText = decodeHtmlEntities((aMatch[2] ?? "").replace(/<[^>]+>/g, ""));
      if (!rawText) continue;
      const agencyMatch = rawText.match(/\b(CRISIL|ICRA|CARE(?:\s+Ratings)?|India\s+Ratings|Moody'?s|Fitch|S&P|Acuite|Brickwork)\b/i);
      const agencyName = agencyMatch?.[1] ? `${agencyMatch[1].replace(/\s+/g, " ")} (Credit Rating)` : "Credit Rating Agency";
      const gradeMatch = rawText.match(/\b(AAA|AA\+|AA-|AA|A\+|A-|BBB\+|BBB-|BBB|Baa[1-3]|Ba[1-3])\b/);
      const outlookMatch = rawText.match(/\b(Stable|Positive|Negative|Watch)\b/i);
      const dateMatch = rawText.match(/\b(\d{1,2}\s+[A-Za-z]{3}\s+\d{4}|[A-Za-z]{3}\s+\d{4})\b/);
      let parsedDate = new Date().toISOString().slice(0, 10);
      if (dateMatch?.[1]) {
        const d = new Date(dateMatch[1]);
        if (!Number.isNaN(d.getTime())) parsedDate = d.toISOString().slice(0, 10);
      }
      const isNegative = /downgrade|negative|default|d\b/i.test(rawText);
      const isStrong = /upgrade|reaffirm|aaa|aa\+|aa\b|positive|stable/i.test(rawText);
      const rating: Rating = isNegative ? "Sell" : isStrong ? "Buy" : "Hold";
      const creditGrade = [gradeMatch?.[1], outlookMatch?.[1]].filter(Boolean).join(" / ") || "Rating Update";
      creditRatings.push({
        broker: agencyName,
        rating,
        target: 0,
        date: parsedDate,
        url: href.startsWith("http") ? href : `https://www.screener.in${href}`,
        agencyType: "credit-rating",
        creditGrade,
        rationale: `${rawText}. Credit ratings assess debt-repayment safety and balance-sheet strength rather than short-term share price moves.`,
      });
      if (creditRatings.length >= 2) break;
    }
  }

  // 7. Parse all four full Financial Statement tables + direct Company Website / Official Exchange PDF links (zero Screener PDF redirects)
  const quartersHtml = extractSectionHtml(pageHtml, "quarters");
  const quarterlyTable = parseScreenerStatementTable(quartersHtml, 13);
  const profitLossTable = parseScreenerStatementTable(plHtml, 12);
  const balanceSheetTable = parseScreenerStatementTable(bsHtml, 12);
  const cashFlowTable = parseScreenerStatementTable(cfHtml, 10);

  let investorRelationsUrl: string | undefined;
  let companyWebsiteUrl: string | undefined;
  let bseFilingsUrl: string | undefined;

  if (options?.includeDocuments) {
    // Extract official company website URL & BSE scrip code from top links
    const topSlice = pageHtml.slice(0, 28_000);
    let bseScripCode: string | undefined;
    for (const m of topSlice.matchAll(/<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
      const href = (m[1] ?? "").trim();
      if (!/^https?:\/\//i.test(href) || isScreenerUrl(href)) continue;
      if (/bseindia\.com/i.test(href)) {
        const sc = href.match(/\/(\d{5,7})(?:\/|$)/)?.[1];
        if (sc && !bseScripCode) {
          bseScripCode = sc;
          bseFilingsUrl = href.includes("corp-announcements")
            ? href
            : `${href.replace(/\/$/, "")}/corp-announcements/`;
        }
        continue;
      }
      if (/(nseindia\.com|sebi\.gov\.in|youtu\.be|youtube\.com|twitter\.com|linkedin\.com)/i.test(href)) {
        continue;
      }
      if (/\.pdf(\?|#|$)/i.test(href)) continue;
      if (!companyWebsiteUrl) {
        companyWebsiteUrl = href.replace(/^http:\/\//i, "https://");
      }
    }
    if (!bseScripCode) {
      const fallbackBse = pageHtml.match(/https?:\/\/www\.bseindia\.com\/stock-share-price\/[^"'\s]+\/(\d{5,7})\//i);
      if (fallbackBse?.[1]) {
        bseScripCode = fallbackBse[1];
        bseFilingsUrl = `${fallbackBse[0]}corp-announcements/`;
      }
    }

    // Extract direct company-hosted quarterly PDFs (e.g. zmtcdn.com/investor-relations/...Q2FY27_Results.pdf)
    // and direct Annual Report PDFs (non-Screener only) from #documents
    const companyQuarterPdfs: Record<string, string> = {};
    const annualReportByYear: Record<string, string> = {};
    for (const m of docsHtml.matchAll(/<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
      const href = (m[1] ?? "").trim();
      if (!/^https?:\/\//i.test(href) || isScreenerUrl(href)) continue;
      const text = decodeHtmlEntities((m[2] ?? "").replace(/<[^>]+>/g, ""));
      const cleanHref = href.split("#")[0] ?? href;

      const arYear = text.match(/\b(?:annual\s*report|financial\s*year)\s*(20\d{2})\b/i)?.[1];
      if (arYear && !annualReportByYear[arYear]) {
        annualReportByYear[arYear] = cleanHref;
        continue;
      }

      // Direct company-hosted quarterly results / shareholder letter PDFs (hosted on company's own website/CDN)
      const isExchangeHost = /(bseindia\.com|nseindia\.com)/i.test(cleanHref);
      if (!isExchangeHost && /\.pdf(\?|$)/i.test(cleanHref)) {
        const period = matchFilingToQuarterPeriod(`${text} ${cleanHref}`);
        if (period && !companyQuarterPdfs[period]) {
          companyQuarterPdfs[period] = cleanHref;
        }
      }
    }

    // In parallel: discover Company Official Investor Relations / Financials page + fetch direct BSE Quarterly Result PDFs
    const [discoveredIr, bseQuarterPdfs] = await Promise.all([
      discoverCompanyFinancialsPage(companyWebsiteUrl),
      bseScripCode ? fetchBseQuarterlyResultPdfs(bseScripCode) : Promise.resolve({} as Record<string, string>),
    ]);
    investorRelationsUrl = discoveredIr ?? companyWebsiteUrl;

    // Populate Quarterly Results pdfLinks: prefer direct company website PDF, then official BSE filing PDF (NEVER Screener)
    if (quarterlyTable.periods.length) {
      const resolvedQPdfs = quarterlyTable.periods.map((period) => {
        const key = normalizePeriodKey(period);
        return companyQuarterPdfs[key] ?? bseQuarterPdfs[key] ?? null;
      });
      if (resolvedQPdfs.some((l) => l !== null)) {
        quarterlyTable.pdfLinks = resolvedQPdfs;
        quarterlyTable.pdfRowLabel = "Filing PDF";
      }
    }

    // Populate Annual Profit & Loss pdfLinks with direct official Annual Report PDFs by fiscal year
    if (profitLossTable.periods.length && Object.keys(annualReportByYear).length > 0) {
      const resolvedArPdfs = profitLossTable.periods.map((period) => {
        const yr = period.match(/\b(20\d{2})\b/)?.[1];
        return yr ? (annualReportByYear[yr] ?? null) : null;
      });
      if (resolvedArPdfs.some((l) => l !== null)) {
        profitLossTable.pdfLinks = resolvedArPdfs;
        profitLossTable.pdfRowLabel = "Annual Report";
      }
    }
  }

  const hasLiveStatements =
    quarterlyTable.periods.length >= 2 ||
    profitLossTable.periods.length >= 2 ||
    balanceSheetTable.periods.length >= 2;

  const statements: FinancialStatements | undefined = hasLiveStatements
    ? enrichFinancialStatements({
        quarterly: quarterlyTable,
        profitLoss: profitLossTable,
        balanceSheet: balanceSheetTable,
        cashFlow: cashFlowTable,
        reportingBasis,
        investorRelationsUrl,
        companyWebsiteUrl,
        bseFilingsUrl,
        isLive: true,
      })
    : undefined;

  return {
    warehouseId,
    refererUrl,
    reportingBasis,
    name,
    sector,
    industry,
    inlinePeersHtml: extractSectionHtml(pageHtml, "peers") || undefined,
    marketCapCr,
    price,
    pe,
    pb,
    divYield,
    roce,
    roe,
    opm,
    netMargin,
    revCagr3,
    revCagr5,
    profitCagr3,
    profitCagr5,
    cfoEbitda,
    debtEquity,
    interestCoverage,
    evEbitda,
    peg,
    promoter,
    instHolding,
    holding,
    creditRatings: creditRatings.length ? creditRatings : undefined,
    statements,
  };
}

/* ------------------------------------------------------------------ */
/* Live Brokerage Calls, Credit Rating Agencies & Valuation Fallback   */
/* ------------------------------------------------------------------ */

const KNOWN_AGENCIES: { pattern: RegExp; name: string; type: AgencyType }[] = [
  { pattern: /\bmotilal\s*oswal\b/i, name: "Motilal Oswal", type: "brokerage" },
  { pattern: /\bkotak\b/i, name: "Kotak Institutional", type: "brokerage" },
  { pattern: /\bjefferies\b/i, name: "Jefferies", type: "brokerage" },
  { pattern: /\bmorgan\s*stanley\b/i, name: "Morgan Stanley", type: "brokerage" },
  { pattern: /\bgoldman\s*sachs\b/i, name: "Goldman Sachs", type: "brokerage" },
  { pattern: /\bclsa\b/i, name: "CLSA", type: "brokerage" },
  { pattern: /\bnomura\b/i, name: "Nomura", type: "brokerage" },
  { pattern: /\bicici\s*(?:securities|direct)\b/i, name: "ICICI Securities", type: "brokerage" },
  { pattern: /\bhdfc\s*securities\b/i, name: "HDFC Securities", type: "brokerage" },
  { pattern: /\baxis\s*(?:capital|direct|securities)\b/i, name: "Axis Capital", type: "brokerage" },
  { pattern: /\bnuvama\b/i, name: "Nuvama Institutional", type: "brokerage" },
  { pattern: /\bemkay\b/i, name: "Emkay Global", type: "brokerage" },
  { pattern: /\bjm\s*financial\b/i, name: "JM Financial", type: "brokerage" },
  { pattern: /\biifl\b/i, name: "IIFL Securities", type: "brokerage" },
  { pattern: /\bbernstein\b/i, name: "Bernstein", type: "brokerage" },
  { pattern: /\b(?:bofa|bank\s+of\s+america)\b/i, name: "BofA Securities", type: "brokerage" },
  { pattern: /\bciti(?:group)?\b/i, name: "Citigroup", type: "brokerage" },
  { pattern: /\bhsbc\b/i, name: "HSBC", type: "brokerage" },
  { pattern: /\bmacquarie\b/i, name: "Macquarie", type: "brokerage" },
  { pattern: /\bubs\b/i, name: "UBS", type: "brokerage" },
  { pattern: /\bjp\s*morgan\b/i, name: "JPMorgan", type: "brokerage" },
  { pattern: /\belara\b/i, name: "Elara Capital", type: "brokerage" },
  { pattern: /\bsharekhan\b/i, name: "Sharekhan", type: "brokerage" },
  { pattern: /\banand\s*rathi\b/i, name: "Anand Rathi", type: "brokerage" },
  { pattern: /\bprabhudas\s*lilladher\b/i, name: "Prabhudas Lilladher", type: "brokerage" },
  { pattern: /\bantique\b/i, name: "Antique Stock Broking", type: "brokerage" },
  { pattern: /\bdolat\b/i, name: "Dolat Capital", type: "brokerage" },
  { pattern: /\bsbi\s*securities\b/i, name: "SBI Securities", type: "brokerage" },
  { pattern: /\binvestec\b/i, name: "Investec", type: "brokerage" },
  { pattern: /\bmoody'?s\b/i, name: "Moody's Ratings", type: "credit-rating" },
  { pattern: /\bcrisil\b/i, name: "CRISIL Ratings", type: "credit-rating" },
  { pattern: /\bicra\b/i, name: "ICRA", type: "credit-rating" },
  { pattern: /\bcare\s*(?:ratings|edge)\b/i, name: "CARE Ratings", type: "credit-rating" },
  { pattern: /\bindia\s*ratings\b/i, name: "India Ratings", type: "credit-rating" },
  { pattern: /\bfitch\b/i, name: "Fitch Ratings", type: "credit-rating" },
  { pattern: /\bs&p\s*global\b/i, name: "S&P Global Ratings", type: "credit-rating" },
];

/**
 * Parses a financial news headline from Google News India RSS into a structured BrokerCall
 * (supports both brokerage target-price calls and Moody's/CRISIL/ICRA credit rating actions).
 */
export function parseBrokerCallHeadline(
  headline: string,
  outlet: string,
  date: string,
  url: string | undefined,
  currentPrice: number,
): BrokerCall | null {
  const matchedAgency = KNOWN_AGENCIES.find((a) => a.pattern.test(headline));

  // Extract equity target price (validated within sensible bounds around currentPrice)
  const tpPatterns = [
    /(?:target(?:\s+price)?|tp)[^0-9₹]{0,24}(?:Rs\.?|₹|INR)\s*([0-9][0-9,]*(?:\.[0-9]+)?)/i,
    /(?:Rs\.?|₹|INR)\s*([0-9][0-9,]*(?:\.[0-9]+)?)\s*(?:target|tp\b)/i,
    /(?:to|at)\s*(?:Rs\.?|₹|INR)\s*([0-9][0-9,]*(?:\.[0-9]+)?)/i,
  ];
  let target = 0;
  for (const pat of tpPatterns) {
    const mTp = headline.match(pat);
    if (!mTp?.[1]) continue;
    const val = Number(mTp[1].replace(/,/g, ""));
    if (Number.isFinite(val) && val > 0) {
      if (currentPrice <= 0 || (val >= currentPrice * 0.45 && val <= currentPrice * 2.15)) {
        target = Number(val.toFixed(0));
        break;
      }
    }
  }

  // Extract credit grade if it's a credit rating agency headline
  const gradeMatch = headline.match(/\b(AAA|AA\+|AA-|AA|A\+|A-|BBB\+|BBB-|BBB|Baa[1-3]|Ba[1-3])\b/);
  const outlookMatch = headline.match(/\b(Stable|Positive|Negative)\b/i);
  const creditGrade =
    matchedAgency?.type === "credit-rating"
      ? [gradeMatch?.[1], outlookMatch?.[1]].filter(Boolean).join(" / ") || "Credit Review"
      : undefined;

  // Must match either a recognized agency + (target or rating keyword) OR an explicit target price
  const hasActionWord = /\b(buy|sell|hold|accumulate|add|reduce|outperform|underperform|overweight|underweight|neutral|upgrades?|downgrades?|reaffirms?|affirms?|assigns?|maintains?|retains?|initiates?|rating|outlook|target)\b/i.test(
    headline,
  );
  if (!matchedAgency && target <= 0) return null;
  if (!hasActionWord && target <= 0) return null;
  if (matchedAgency?.type === "brokerage" && target <= 0) return null;

  let rating: Rating = "Hold";
  if (/\b(sell|reduce|underperform|underweight|downgrades?|bearish|negative outlook|avoid)\b/i.test(headline)) {
    rating = "Sell";
  } else if (/\b(accumulate|add)\b/i.test(headline)) {
    rating = "Accumulate";
  } else if (/\b(buy|outperform|overweight|upgrades?|bullish|top pick|positive|reaffirms?|affirms?|aaa|aa\+|aa\b|baa[1-3])\b/i.test(headline)) {
    rating = "Buy";
  } else if (target > 0 && currentPrice > 0) {
    const upside = (target / currentPrice - 1) * 100;
    rating = upside >= 12 ? "Buy" : upside >= 4 ? "Accumulate" : upside <= -6 ? "Sell" : "Hold";
  }

  const broker = matchedAgency?.name ?? `Brokerage Note (${outlet})`;
  const agencyType: AgencyType = matchedAgency?.type ?? "brokerage";
  const cleanSummary = headline.replace(/\s+/g, " ").trim();
  const rationale =
    agencyType === "credit-rating"
      ? `${cleanSummary} (via ${outlet}). Reflects creditworthiness, cash-flow stability, and debt-servicing strength.`
      : `${cleanSummary} (reported by ${outlet}).`;

  return {
    broker,
    rating,
    target,
    date,
    url,
    agencyType,
    creditGrade,
    rationale,
  };
}

/**
 * Tier 1 Live Broker & Credit Rating Calls via Google News India RSS.
 */
async function fetchLiveBrokerCallsRss(
  companyName: string,
  ticker: string,
  currentPrice: number,
): Promise<BrokerCall[]> {
  try {
    const shortName = companyName.replace(/\b(Limited|Ltd\.?|India|Industries|Corporation)\b/gi, "").trim() || ticker;
    const query = `("${shortName}" OR "${ticker}") ("target price" OR "buy" OR "sell" OR "hold" OR "credit rating" OR "outlook") (Motilal OR Jefferies OR Kotak OR "Morgan Stanley" OR Goldman OR Nomura OR CLSA OR ICICI OR Nuvama OR Emkay OR Axis OR JM OR Bernstein OR HSBC OR Macquarie OR CRISIL OR ICRA OR Moody OR CARE OR Fitch)`;
    const url = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-IN&gl=IN&ceid=IN:en`;
    const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(5000) });
    if (!res.ok) return [];
    const xml = await res.text();
    const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 15);
    const out: BrokerCall[] = [];
    const seenBrokers = new Set<string>();

    for (const match of items) {
      const block = match[1] ?? "";
      const rawTitle = (block.match(/<title><!\[CDATA\[([\s\S]*?)\]\]><\/title>/)?.[1] ??
        block.match(/<title>([\s\S]*?)<\/title>/)?.[1] ??
        "")
        .replace(/&amp;/g, "&")
        .replace(/&#39;/g, "'")
        .replace(/&quot;/g, '"');
      if (!rawTitle) continue;
      const parts = rawTitle.split(" - ");
      const outlet = parts.length > 1 ? parts.pop()!.trim() : "Financial News";
      const headline = parts.join(" - ").trim();
      const link = block.match(/<link>([\s\S]*?)<\/link>/)?.[1]?.trim();
      const pubDate = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1];
      const date = pubDate ? new Date(pubDate).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10);

      const parsed = parseBrokerCallHeadline(headline, outlet, date, link, currentPrice);
      if (!parsed) continue;
      const key = parsed.broker.toLowerCase();
      if (seenBrokers.has(key)) continue;
      seenBrokers.add(key);
      out.push(parsed);
      if (out.length >= 6) break;
    }
    return out;
  } catch {
    return [];
  }
}

/**
 * Tier 2 Live Institutional Analyst Consensus & Upcoming Quarter Earnings Estimates
 * via Yahoo Finance quoteSummary (financialData + recommendationTrend + earningsTrend + calendarEvents).
 */
async function fetchYahooAnalystAndEarnings(
  ticker: string,
  currentPrice: number,
  asOf: string,
): Promise<{
  calls: BrokerCall[];
  quarterlyEstimate: YahooQuarterlyEstimate | null;
  yahooBeta?: number | undefined;
}> {
  for (const sym of [`${ticker}.NS`, `${ticker}.BO`]) {
    try {
      const res = await fetch(
        `https://query2.finance.yahoo.com/v10/finance/quoteSummary/${encodeURIComponent(sym)}?modules=financialData,recommendationTrend,earningsTrend,calendarEvents,defaultKeyStatistics`,
        { headers: YAHOO_HEADERS, signal: AbortSignal.timeout(4500) },
      );
      if (!res.ok) continue;
      const json = await res.json();
      const result = json?.quoteSummary?.result?.[0];
      const fd = result?.financialData;
      const keyStats = result?.defaultKeyStatistics;
      const yahooBeta =
        typeof keyStats?.beta?.raw === "number" && Number.isFinite(keyStats.beta.raw)
          ? Number(keyStats.beta.raw.toFixed(2))
          : undefined;
      const trend = result?.recommendationTrend?.trend?.[0];
      const eTrends: Array<Record<string, unknown>> = result?.earningsTrend?.trend ?? [];
      const currentQ = eTrends.find((t) => t["period"] === "0q") ?? eTrends[0];
      const calDates: Array<{ fmt?: string }> = result?.calendarEvents?.earnings?.earningsDate ?? [];

      let quarterlyEstimate: YahooQuarterlyEstimate | null = null;
      if (currentQ) {
        const ee = currentQ["earningsEstimate"] as Record<string, { raw?: number }> | undefined;
        const re = currentQ["revenueEstimate"] as Record<string, { raw?: number }> | undefined;
        const estEps = typeof ee?.["avg"]?.raw === "number" ? Number(ee["avg"].raw.toFixed(2)) : undefined;
        const estRevRaw = typeof re?.["avg"]?.raw === "number" ? re["avg"].raw : undefined;
        const estSalesCr = estRevRaw && estRevRaw > 0 ? Math.round(estRevRaw / 1e7) : undefined;
        const estGrowthRaw = typeof ee?.["growth"]?.raw === "number" ? ee["growth"].raw : undefined;
        const expectedYoYGrowthPct =
          estGrowthRaw !== undefined ? Number((estGrowthRaw * 100).toFixed(2)) : undefined;
        const analystCount =
          typeof ee?.["numberOfAnalysts"]?.raw === "number" ? ee["numberOfAnalysts"].raw : undefined;
        const earningsDate = calDates[0]?.fmt;
        const quarterEndDate = typeof currentQ["endDate"] === "string" ? currentQ["endDate"] : undefined;

        if (estEps !== undefined || estSalesCr !== undefined) {
          quarterlyEstimate = {
            expectedEps: estEps,
            expectedSalesCr: estSalesCr,
            expectedYoYGrowthPct,
            analystCount,
            earningsDate,
            quarterEndDate,
          };
        }
      }

      const calls: BrokerCall[] = [];
      if (fd) {
        const meanTarget = typeof fd.targetMeanPrice?.raw === "number" ? Math.round(fd.targetMeanPrice.raw) : 0;
        const highTarget = typeof fd.targetHighPrice?.raw === "number" ? Math.round(fd.targetHighPrice.raw) : 0;
        const lowTarget = typeof fd.targetLowPrice?.raw === "number" ? Math.round(fd.targetLowPrice.raw) : 0;
        const count = typeof fd.numberOfAnalystOpinions?.raw === "number" ? fd.numberOfAnalystOpinions.raw : 0;

        if (meanTarget > 0) {
          const buyCnt = (trend?.strongBuy ?? 0) + (trend?.buy ?? 0);
          const holdCnt = trend?.hold ?? 0;
          const sellCnt = (trend?.sell ?? 0) + (trend?.strongSell ?? 0);
          const breakdown =
            buyCnt + holdCnt + sellCnt > 0
              ? `${buyCnt} Buy, ${holdCnt} Hold, ${sellCnt} Sell across covering analysts.`
              : `Based on ${count || "institutional"} covering equity analysts.`;

          const upside = currentPrice > 0 ? ((meanTarget - currentPrice) / currentPrice) * 100 : 0;
          const meanRating: Rating =
            upside >= 12 ? "Buy" : upside >= 4 ? "Accumulate" : upside <= -6 ? "Sell" : "Hold";

          calls.push({
            broker: count > 0 ? `Street Consensus (${count} Analysts)` : "Street Analyst Consensus",
            rating: meanRating,
            target: meanTarget,
            date: asOf,
            url: `https://finance.yahoo.com/quote/${encodeURIComponent(sym)}/analysis/`,
            agencyType: "consensus",
            rationale: `Average institutional 12-month target price of ₹${meanTarget.toLocaleString("en-IN")}. ${breakdown}`,
          });

          if (highTarget > meanTarget) {
            calls.push({
              broker: "Street Bull-Case Target",
              rating: "Buy",
              target: highTarget,
              date: asOf,
              url: `https://finance.yahoo.com/quote/${encodeURIComponent(sym)}/analysis/`,
              agencyType: "consensus",
              rationale: `Highest published analyst estimate on the Street, assuming stronger-than-expected earnings growth and margin expansion.`,
            });
          }

          if (lowTarget > 0 && lowTarget < meanTarget) {
            const lowUpside = currentPrice > 0 ? ((lowTarget - currentPrice) / currentPrice) * 100 : 0;
            calls.push({
              broker: "Street Bear-Case Target",
              rating: lowUpside <= -5 ? "Sell" : "Hold",
              target: lowTarget,
              date: asOf,
              url: `https://finance.yahoo.com/quote/${encodeURIComponent(sym)}/analysis/`,
              agencyType: "consensus",
              rationale: `Most conservative published analyst target, pricing in slower volume growth or valuation multiple compression.`,
            });
          }
        }
      }

      if (calls.length > 0 || quarterlyEstimate || yahooBeta !== undefined) {
        return { calls, quarterlyEstimate, yahooBeta };
      }
    } catch {
      // Try next exchange suffix
    }
  }
  return { calls: [], quarterlyEstimate: null, yahooBeta: undefined };
}

/**
 * Tier 3 Reliable Fail-Safe: Transparent fundamentals-backed analyst & credit assessment
 * computed directly from the stock's actual valuation, growth, return ratios, and balance sheet.
 * Ensures no stock ever renders an empty Broker Calls section.
 */
export function buildFundamentalAnalystViews(stock: Stock, asOf: string): BrokerCall[] {
  const price = stock.price;
  const pe = stock.metrics.pe?.value;
  const sectorPe = stock.metrics.pe?.sectorMedian;
  const roe = stock.metrics.roe?.value;
  const roce = stock.metrics.roce?.value;
  const rev3 = stock.metrics.revCagr3?.value;
  const de = stock.metrics.debtEquity?.value;
  const icr = stock.metrics.interestCoverage?.value;
  const gnpa = stock.metrics.gnpa?.value;
  const car = stock.metrics.car?.value;
  const screenerUrl = `https://www.screener.in/company/${encodeURIComponent(stock.ticker)}/`;

  const views: BrokerCall[] = [];

  // 1. Peer-Relative Valuation View
  if (pe && pe > 0 && sectorPe && sectorPe > 0) {
    const rawRatio = sectorPe / pe;
    const clampedMult = Math.min(Math.max(rawRatio, 0.82), 1.28);
    const valTarget = Math.round(price * clampedMult);
    const diffPct = (clampedMult - 1) * 100;
    const rating: Rating = diffPct >= 10 ? "Buy" : diffPct >= 3 ? "Accumulate" : diffPct <= -7 ? "Sell" : "Hold";
    const rationale =
      pe < sectorPe
        ? `Trades at ${pe.toFixed(1)}x P/E vs. ${sectorPe.toFixed(1)}x industry median—a discount to peers that leaves room for valuation re-rating.`
        : `Trades at ${pe.toFixed(1)}x P/E vs. ${sectorPe.toFixed(1)}x industry median—priced at a premium, so sustained earnings delivery is critical.`;
    views.push({
      broker: "Peer-Relative Valuation Desk",
      rating,
      target: valTarget,
      date: asOf,
      url: screenerUrl,
      agencyType: "consensus",
      rationale,
    });
  } else {
    const revGrowth = rev3 ?? 15;
    const mult = revGrowth >= 25 ? 1.15 : revGrowth >= 12 ? 1.06 : 0.96;
    const valTarget = Math.round(price * mult);
    views.push({
      broker: "Revenue-Growth Valuation Desk",
      rating: mult >= 1.12 ? "Buy" : mult >= 1.03 ? "Accumulate" : "Hold",
      target: valTarget,
      date: asOf,
      url: screenerUrl,
      agencyType: "consensus",
      rationale: `With ${revGrowth.toFixed(1)}% 3Y revenue compounding and evolving profitability, fair value hinges on operating leverage scaling into net profits.`,
    });
  }

  // 2. Earnings Quality & Compounding View
  const qualityReturn = roe ?? roce ?? 14;
  const growth = rev3 ?? 12;
  const qMult =
    qualityReturn >= 18 && growth >= 12
      ? 1.16
      : qualityReturn >= 12 && growth >= 10
        ? 1.08
        : qualityReturn < 5
          ? 0.92
          : 1.02;
  const qTarget = Math.round(price * qMult);
  const qRating: Rating = qMult >= 1.12 ? "Buy" : qMult >= 1.05 ? "Accumulate" : qMult <= 0.95 ? "Sell" : "Hold";
  const qRationale =
    qualityReturn >= 15
      ? `Healthy return on capital (ROE ${qualityReturn.toFixed(1)}%) paired with ${growth.toFixed(1)}% 3Y sales CAGR supports steady intrinsic value compounding.`
      : qualityReturn < 5
        ? `Return ratios are currently depressed (ROE ${qualityReturn.toFixed(1)}%); watching for margin expansion and profitability inflection before turning aggressive.`
        : `Moderate return profile (ROE ${qualityReturn.toFixed(1)}%) with ${growth.toFixed(1)}% growth warrants selective accumulation on dips.`;

  views.push({
    broker: "Quality & Growth Research Desk",
    rating: qRating,
    target: qTarget,
    date: asOf,
    url: screenerUrl,
    agencyType: "consensus",
    rationale: qRationale,
  });

  // 3. Indicative Balance-Sheet Credit Assessment
  let creditGrade = "AA / Stable (Indicative)";
  let creditRating: Rating = "Buy";
  let creditRationale = "Comfortable leverage and internal cash generation indicate low financial distress risk.";

  if (stock.isBank) {
    const g = gnpa ?? 2.0;
    const c = car ?? 17.0;
    if (g <= 2.0 && c >= 16.5) {
      creditGrade = "AAA / Stable (Indicative)";
      creditRating = "Buy";
      creditRationale = `Clean asset quality (Gross NPA ${g.toFixed(1)}%) and strong capital buffer (CAR ${c.toFixed(1)}%) support top-tier credit strength.`;
    } else if (g <= 3.5) {
      creditGrade = "AA / Stable (Indicative)";
      creditRating = "Accumulate";
      creditRationale = `Adequate capital adequacy (CAR ${c.toFixed(1)}%) with manageable Gross NPA of ${g.toFixed(1)}%; monitoring credit-cost trends.`;
    } else {
      creditGrade = "A+ / Watch (Indicative)";
      creditRating = "Hold";
      creditRationale = `Elevated Gross NPA (${g.toFixed(1)}%) calls for caution on provisioning costs despite regulatory capital buffers.`;
    }
  } else {
    const debt = de ?? 0.35;
    const cov = icr ?? 10;
    if (debt <= 0.3 && cov >= 6) {
      creditGrade = "AAA / Stable (Indicative)";
      creditRating = "Buy";
      creditRationale = `Near debt-free balance sheet (Debt/Equity ${debt.toFixed(2)}x, interest cover ${cov.toFixed(1)}x) offers high financial safety across cycles.`;
    } else if (debt <= 0.85 && cov >= 3) {
      creditGrade = "AA / Stable (Indicative)";
      creditRating = "Accumulate";
      creditRationale = `Manageable leverage (Debt/Equity ${debt.toFixed(2)}x) comfortably serviced by operating profits (${cov.toFixed(1)}x interest cover).`;
    } else {
      creditGrade = "A / Caution (Indicative)";
      creditRating = "Hold";
      creditRationale = `Higher debt load (Debt/Equity ${debt.toFixed(2)}x) makes cash-flow generation and debt reduction key monitorables for credit quality.`;
    }
  }

  views.push({
    broker: "Balance-Sheet Credit Check",
    rating: creditRating,
    target: 0,
    date: asOf,
    url: screenerUrl,
    agencyType: "credit-rating",
    creditGrade,
    rationale: creditRationale,
  });

  return views;
}

async function fetchSectorMacroRss(sectorOrIndustry: string, ticker: string): Promise<MacroItem[]> {
  try {
    const query = `India "${sectorOrIndustry}" sector outlook OR RBI policy`;
    const url = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-IN&gl=IN&ceid=IN:en`;
    const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(4500) });
    if (!res.ok) return [];
    const xml = await res.text();
    const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 3);
    return items.map((match, idx) => {
      const block = match[1] ?? "";
      const rawTitle = (block.match(/<title><!\[CDATA\[([\s\S]*?)\]\]><\/title>/)?.[1] ??
        block.match(/<title>([\s\S]*?)<\/title>/)?.[1] ??
        "Sector update")
        .replace(/&amp;/g, "&")
        .replace(/&#39;/g, "'")
        .replace(/&quot;/g, '"');
      const parts = rawTitle.split(" - ");
      const outlet = parts.length > 1 ? parts.pop()!.trim() : "Market Desk";
      const headline = parts.join(" - ").trim();
      const link = block.match(/<link>([\s\S]*?)<\/link>/)?.[1]?.trim();
      const pubDate = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1];
      const date = pubDate ? new Date(pubDate).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10);
      const category: MacroItem["category"] = /rbi|sebi|gst|budget|tax|government|policy/i.test(headline)
        ? "Policy"
        : /inflation|gdp|rupee|crude|rate|fed|macro/i.test(headline)
          ? "Macro"
          : "Sector";
      return {
        id: `${ticker.toLowerCase()}-macro-${idx + 1}`,
        category,
        headline,
        summary: `Live ${category.toLowerCase()} coverage via ${outlet}.`,
        date,
        sentiment: classifyHeadlineSentiment(headline),
        url: link,
      };
    });
  } catch {
    return [];
  }
}

/**
 * Hydrates any peer rows that are missing key metrics (like price, marketCapCr, PE, ROE, ROCE, PEG, OPM)
 * in parallel via Screener.in + Yahoo chart fallback BEFORE returning to the UI.
 */
async function hydrateIncompletePeers(rows: PeerRow[]): Promise<PeerRow[]> {
  const needsHydration = rows.filter(
    (r) =>
      r.price === null ||
      r.marketCapCr === null ||
      (r.pe === null && r.roe === null && r.roce === null) ||
      (r.pe !== null && r.pe > 0 && r.peg === null && r.growth3 === null),
  );

  if (needsHydration.length === 0) {
    return rows.map(finalizePeerRow).filter(isPeerRowPopulated);
  }

  const hydratedMap = new Map<string, PeerRow>();
  // Hydrate up to 8 incomplete peers in parallel with tight timeout so page load stays snappy
  await Promise.all(
    needsHydration.slice(0, 8).map(async (row) => {
      try {
        const sc = await fetchScreenerCompanyData(row.ticker, 4000);
        if (sc) {
          hydratedMap.set(
            row.ticker,
            finalizePeerRow({
              ...row,
              name: row.name === row.ticker && sc.name ? sc.name : row.name,
              marketCapCr: sc.marketCapCr ?? row.marketCapCr,
              price: sc.price ?? row.price,
              pe: sc.pe ?? row.pe,
              peg: sc.peg ?? row.peg,
              pb: sc.pb ?? row.pb,
              roe: sc.roe ?? row.roe,
              roce: sc.roce ?? row.roce,
              debtEquity: sc.debtEquity ?? row.debtEquity,
              growth3: sc.revCagr3 ?? row.growth3,
              opm: sc.opm ?? row.opm,
            }),
          );
          return;
        }
        // Lightweight Yahoo chart meta fallback if Screener missed
        const res = await fetch(
          `https://query2.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(`${row.ticker}.NS`)}?range=5d&interval=1d`,
          { headers: YAHOO_HEADERS, signal: AbortSignal.timeout(3500) },
        );
        if (res.ok) {
          const json = await res.json();
          const meta = json?.chart?.result?.[0]?.meta;
          if (meta && typeof meta.regularMarketPrice === "number") {
            hydratedMap.set(
              row.ticker,
              finalizePeerRow({
                ...row,
                name:
                  row.name === row.ticker && (meta.longName || meta.shortName)
                    ? String(meta.longName || meta.shortName)
                    : row.name,
                price: Number(meta.regularMarketPrice.toFixed(2)),
              }),
            );
          }
        }
      } catch {
        // Non-blocking
      }
    }),
  );

  return rows
    .map((r) => finalizePeerRow(hydratedMap.get(r.ticker) ?? r))
    .filter(isPeerRowPopulated);
}

const SCREENER_PEER_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const SCREENER_PEER_CACHE = new Map<string, { expiresAt: number; result: LivePeersResult }>();

/**
 * Ranks candidate peer rows by logarithmic closeness to the target stock's market cap
 * so large-cap leaders (e.g. ₹2.15L Cr HINDZINC) are matched with large-cap sector peers.
 */
export function rankPeersByMarketCap(
  rows: PeerRow[],
  targetMarketCapCr: number,
  limit = 6,
): PeerRow[] {
  const safeTarget = Math.max(targetMarketCapCr || 50_000, 1);
  return [...rows]
    .sort((a, b) => {
      const am = a.marketCapCr && a.marketCapCr > 0 ? a.marketCapCr : null;
      const bm = b.marketCapCr && b.marketCapCr > 0 ? b.marketCapCr : null;
      if (am === null && bm === null) return 0;
      if (am === null) return 1;
      if (bm === null) return -1;
      const da = Math.abs(Math.log(am / safeTarget));
      const db = Math.abs(Math.log(bm / safeTarget));
      return da - db;
    })
    .slice(0, limit);
}

/** Returns all curated taxonomy tickers belonging to a normalized parent sector. */
function getParentSectorPeerTickers(targetTicker: string, parentSector: string): string[] {
  const clean = EXTRA_TICKER_ALIASES[normalise(targetTicker)] ?? normalise(targetTicker);
  const normParent = normalizeParentSector(parentSector);
  if (!normParent) return [];

  const out: string[] = [];
  const seen = new Set<string>([clean]);
  for (const group of INDUSTRY_GROUPS) {
    if (normalizeParentSector(group.sector) !== normParent) continue;
    for (const t of group.tickers) {
      if (!seen.has(t)) {
        seen.add(t);
        out.push(t);
      }
    }
  }
  return out;
}

/** Parses Screener.in peer table HTML (either `/api/company/{id}/peers/` or `<section id="peers">`). */
export function parseScreenerPeersHtml(
  ticker: string,
  html: string,
  options?: { allowWidenedPeers?: boolean },
): PeerRow[] {
  if (!html) return [];

  const headerRowMatch = html.match(/<tr[^>]*>([\s\S]*?)<\/tr>/i);
  const headers: string[] = [];
  if (headerRowMatch?.[1]) {
    for (const th of headerRowMatch[1].matchAll(/<th[^>]*>([\s\S]*?)<\/th>/gi)) {
      headers.push(decodeHtmlEntities((th[1] ?? "").replace(/<[^>]+>/g, "")).toLowerCase());
    }
  }

  const colMap: Partial<Record<number, PeerMetricKey>> = {};
  headers.forEach((h, idx) => {
    if (h.includes("cmp")) colMap[idx] = "price";
    else if (h === "p/e" || h.startsWith("p/e")) colMap[idx] = "pe";
    else if (h.includes("mar cap")) colMap[idx] = "marketCapCr";
    else if (h.includes("roce")) colMap[idx] = "roce";
    else if (h.includes("roe")) colMap[idx] = "roe";
    else if (h.includes("p/b") || h.includes("book")) colMap[idx] = "pb";
    else if (h.includes("sales var") || h.includes("sales growth")) colMap[idx] = "growth3";
    else if (h.includes("opm")) colMap[idx] = "opm";
    else if (h.includes("gnpa")) colMap[idx] = "gnpa";
    else if (h.includes("nim")) colMap[idx] = "nim";
    else if (h.includes("roa")) colMap[idx] = "roa";
  });

  const rows: PeerRow[] = [];
  const seen = new Set<string>([ticker]);
  const strictTarget = Boolean(getIndustryForTicker(ticker)?.strictTaxonomy);

  // 1. Standard table rows (from `/api/company/{id}/peers/` or rendered `<table>`)
  for (const trMatch of html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const trInner = trMatch[1] ?? "";
    const linkMatch = trInner.match(/<a[^>]+href=["']\/company\/([^/"']+)\/?[^"']*["'][^>]*>([\s\S]*?)<\/a>/i);
    if (!linkMatch?.[1]) continue;

    const rawSym = normalise(linkMatch[1]);
    if (!rawSym || /^\d+$/.test(rawSym)) continue;
    const peerTicker = EXTRA_TICKER_ALIASES[rawSym] ?? rawSym;
    if (!peerTicker || seen.has(peerTicker)) continue;

    if (strictTarget && !isPeerInSameIndustry(ticker, peerTicker, { source: "screener" })) continue;
    if (!options?.allowWidenedPeers && !isPeerInSameIndustry(ticker, peerTicker, { source: "screener" })) continue;

    seen.add(peerTicker);
    const peerName = decodeHtmlEntities((linkMatch[2] ?? "").replace(/<[^>]+>/g, "")) || peerTicker;
    const cells = [...trInner.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((m) => m[1] ?? "");

    const base = SAMPLE_STOCKS[peerTicker]
      ? toPeerRow(SAMPLE_STOCKS[peerTicker]!)
      : OTHER_PEERS[peerTicker] ?? peer(peerTicker, peerName, {});
    const parsed: PeerRow = { ...base, ticker: peerTicker, name: peerName };

    cells.forEach((cellHtml, idx) => {
      const key = colMap[idx];
      if (!key) return;
      const val = parseNumCell(cellHtml);
      if (val !== null) {
        parsed[key] = key === "marketCapCr" ? Math.round(val) : val;
      }
    });

    rows.push(finalizePeerRow(parsed));
    if (rows.length >= 20) break;
  }

  // 2. Fallback: extract any `/company/{SYMBOL}/` anchor links directly from `<section id="peers">`
  if (rows.length < 3) {
    for (const aMatch of html.matchAll(
      /<a[^>]+href=["']\/company\/([^/"']+)\/?[^"']*["'][^>]*>([\s\S]*?)<\/a>/gi,
    )) {
      const rawSym = normalise(aMatch[1] ?? "");
      if (!rawSym || /^\d+$/.test(rawSym)) continue;
      const peerTicker = EXTRA_TICKER_ALIASES[rawSym] ?? rawSym;
      if (!peerTicker || seen.has(peerTicker)) continue;
      if (strictTarget && !isPeerInSameIndustry(ticker, peerTicker, { source: "screener" })) continue;
      if (!options?.allowWidenedPeers && !isPeerInSameIndustry(ticker, peerTicker, { source: "screener" })) continue;

      seen.add(peerTicker);
      const peerName = decodeHtmlEntities((aMatch[2] ?? "").replace(/<[^>]+>/g, "")) || peerTicker;
      const base = SAMPLE_STOCKS[peerTicker]
        ? toPeerRow(SAMPLE_STOCKS[peerTicker]!)
        : OTHER_PEERS[peerTicker] ?? peer(peerTicker, peerName, {});
      rows.push(finalizePeerRow({ ...base, ticker: peerTicker, name: peerName }));
      if (rows.length >= 10) break;
    }
  }

  return rows;
}

/**
 * Tier 2 Server-Side Screener.in Peer Fallback (24-hour in-memory TTL cache):
 * Fetches `/api/company/{warehouseId}/peers/` AND parses inline `<section id="peers">` HTML
 * from `https://www.screener.in/company/{TICKER}/`, mapping slugs to NSE tickers.
 */
async function fetchScreenerPeers(
  ticker: string,
  prefetched?: ScreenerCompanyData | null,
  options?: { allowWidenedPeers?: boolean },
): Promise<LivePeersResult | null> {
  const cached = SCREENER_PEER_CACHE.get(ticker);
  if (cached && cached.expiresAt > Date.now() && cached.result.items.length > 0) {
    return cached.result;
  }

  const companyData = prefetched ?? (await fetchScreenerCompanyData(ticker));
  if (!companyData?.warehouseId) return null;

  let rows: PeerRow[] = [];

  try {
    const peerRes = await fetch(`https://www.screener.in/api/company/${companyData.warehouseId}/peers/`, {
      headers: {
        ...SCREENER_HEADERS,
        Referer: companyData.refererUrl,
        "X-Requested-With": "XMLHttpRequest",
      },
      signal: AbortSignal.timeout(6000),
    });
    if (peerRes.ok) {
      const apiHtml = await peerRes.text();
      rows = parseScreenerPeersHtml(ticker, apiHtml, options);
    }
  } catch {
    // Fall through to inline #peers HTML extraction
  }

  // Fallback to inline `<section id="peers">` HTML already fetched from screener.in/company/{TICKER}/
  if (rows.length < 3 && companyData.inlinePeersHtml) {
    const inlineRows = parseScreenerPeersHtml(ticker, companyData.inlinePeersHtml, options);
    const seen = new Set(rows.map((r) => r.ticker));
    for (const r of inlineRows) {
      if (!seen.has(r.ticker)) {
        seen.add(r.ticker);
        rows.push(r);
      }
    }
  }

  // Merge symmetric same-industry peers if the ticker belongs to a curated taxonomy cluster
  const seen = new Set(rows.map((r) => r.ticker));
  for (const extra of getClusterPeerTickers(ticker)) {
    if (seen.has(extra)) continue;
    seen.add(extra);
    const base = SAMPLE_STOCKS[extra]
      ? toPeerRow(SAMPLE_STOCKS[extra]!)
      : OTHER_PEERS[extra] ?? peer(extra, extra, {});
    rows.push(base);
  }

  const hydrated = await hydrateIncompletePeers(rows);
  if (hydrated.length > 0) {
    const industryGroup = getIndustryForTicker(ticker);
    const result: LivePeersResult = {
      source: options?.allowWidenedPeers
        ? "Sector & Screener.in peers"
        : "Screener.in Peers (Industry Verified)",
      industry: industryGroup?.label ?? companyData.industry,
      peerTier: options?.allowWidenedPeers ? "screener-fallback" : "sub-industry",
      items: hydrated,
    };
    if (SCREENER_PEER_CACHE.size >= 200) {
      const oldestKey = SCREENER_PEER_CACHE.keys().next().value;
      if (oldestKey) SCREENER_PEER_CACHE.delete(oldestKey);
    }
    SCREENER_PEER_CACHE.set(ticker, { expiresAt: Date.now() + SCREENER_PEER_CACHE_TTL_MS, result });
    return result;
  }

  return null;
}

/**
 * Tier 1 Live Peer Discovery: Exact Sub-Industry Match + Automatic Parent-Sector Widening
 * (ranked by closest Market Cap to the target stock whenever < 3 sub-industry peers exist).
 */
async function fetchYahooPeers(
  ticker: string,
  context?: { sector?: string | undefined; industry?: string | undefined; marketCapCr?: number | undefined },
): Promise<LivePeersResult | null> {
  const industryGroup = getIndustryForTicker(ticker);
  const clusterTickers = getClusterPeerTickers(ticker);
  const verifiedSet = new Set<string>(clusterTickers);
  const unverifiedRecs: string[] = [];
  const hosts = ["https://query1.finance.yahoo.com", "https://query2.finance.yahoo.com"];

  if (verifiedSet.size < 4 && !industryGroup?.strictTaxonomy) {
    outer: for (const sym of [`${ticker}.NS`, `${ticker}.BO`]) {
      for (const host of hosts) {
        try {
          const res = await fetch(
            `${host}/v6/finance/recommendationsbysymbol/${encodeURIComponent(sym)}`,
            { headers: YAHOO_HEADERS, signal: AbortSignal.timeout(5000) },
          );
          if (!res.ok) continue;
          const json = await res.json();
          const recs: Array<{ symbol?: string }> = json?.finance?.result?.[0]?.recommendedSymbols ?? [];
          for (const r of recs) {
            if (!r.symbol || (!r.symbol.endsWith(".NS") && !r.symbol.endsWith(".BO"))) continue;
            const clean = normalise(r.symbol.replace(/\.(NS|BO)$/i, ""));
            const mapped = EXTRA_TICKER_ALIASES[clean] ?? clean;
            if (!mapped || mapped === ticker || verifiedSet.has(mapped)) continue;
            const candGroup = getIndustryForTicker(mapped);
            if (industryGroup && candGroup) {
              if (isPeerInSameIndustry(ticker, mapped, { source: "yahoo" })) {
                verifiedSet.add(mapped);
              }
              continue;
            }
            unverifiedRecs.push(mapped);
          }
          if (recs.length > 0) break outer;
        } catch {
          // Try next host / suffix
        }
      }
    }
  }

  // Gather potential parent-sector widening candidates if sub-industry has < 3 peers
  const initialParentSector = normalizeParentSector(
    context?.sector ?? industryGroup?.sector ?? CURATED_PEER_FALLBACKS[ticker]?.parentSector ?? context?.industry,
  );
  const sectorCandidates =
    verifiedSet.size < 3 && initialParentSector && !industryGroup?.strictTaxonomy
      ? getParentSectorPeerTickers(ticker, initialParentSector)
      : [];

  const allQueryTickers = [
    ...new Set([ticker, ...verifiedSet, ...unverifiedRecs.slice(0, 12), ...sectorCandidates.slice(0, 12)]),
  ];
  if (allQueryTickers.length <= 1) return null;

  const liveMap = new Map<
    string,
    {
      name?: string | undefined;
      sector?: string | undefined;
      industry?: string | undefined;
      price?: number | undefined;
      marketCapCr?: number | undefined;
      pe?: number | undefined;
      pb?: number | undefined;
    }
  >();

  for (const host of hosts) {
    try {
      const querySymbols = allQueryTickers.map((t) => `${t}.NS`).join(",");
      const qRes = await fetch(
        `${host}/v7/finance/quote?symbols=${encodeURIComponent(querySymbols)}`,
        { headers: YAHOO_HEADERS, signal: AbortSignal.timeout(5500) },
      );
      if (!qRes.ok) continue;
      const qJson = await qRes.json();
      const results: Array<Record<string, unknown>> = qJson?.quoteResponse?.result ?? [];
      for (const q of results) {
        const sym = String(q["symbol"] ?? "").replace(/\.(NS|BO)$/i, "").toUpperCase();
        if (!sym) continue;
        liveMap.set(sym, {
          name: typeof q["longName"] === "string" ? q["longName"] : typeof q["shortName"] === "string" ? q["shortName"] : undefined,
          sector: typeof q["sector"] === "string" ? q["sector"] : undefined,
          industry: typeof q["industry"] === "string" ? q["industry"] : undefined,
          price: typeof q["regularMarketPrice"] === "number" ? Number(q["regularMarketPrice"].toFixed(2)) : undefined,
          marketCapCr: typeof q["marketCap"] === "number" ? Math.round(q["marketCap"] / 1e7) : undefined,
          pe: typeof q["trailingPE"] === "number" ? Number(q["trailingPE"].toFixed(1)) : undefined,
          pb: typeof q["priceToBook"] === "number" ? Number(q["priceToBook"].toFixed(2)) : undefined,
        });
      }
      if (liveMap.size > 0) break;
    } catch {
      // Try next host
    }
  }

  const targetLiveIndustry = liveMap.get(ticker)?.industry ?? context?.industry;
  const targetLiveSector = normalizeParentSector(
    liveMap.get(ticker)?.sector ?? initialParentSector ?? targetLiveIndustry,
  );
  const targetMarketCapCr =
    liveMap.get(ticker)?.marketCapCr ??
    context?.marketCapCr ??
    OTHER_PEERS[ticker]?.marketCapCr ??
    50_000;

  // Step 1A: Exact sub-industry verification
  for (const cand of unverifiedRecs) {
    const candLiveIndustry = liveMap.get(cand)?.industry;
    if (
      isPeerInSameIndustry(ticker, cand, {
        targetIndustry: targetLiveIndustry,
        candidateIndustry: candLiveIndustry,
        source: "yahoo",
      })
    ) {
      verifiedSet.add(cand);
    }
  }

  let widenedToSector = false;

  // Step 1B: Automatic Parent-Sector Widening if < 3 exact sub-industry peers were found
  if (verifiedSet.size < 3 && targetLiveSector && !industryGroup?.strictTaxonomy) {
    widenedToSector = true;
    const broadenedCandidates = new Set<string>([
      ...getParentSectorPeerTickers(ticker, targetLiveSector),
    ]);
    for (const cand of unverifiedRecs) {
      const candMeta = liveMap.get(cand);
      const candSector = normalizeParentSector(
        candMeta?.sector ?? getIndustryForTicker(cand)?.sector ?? candMeta?.industry,
      );
      if (candSector && candSector === targetLiveSector) {
        broadenedCandidates.add(cand);
      }
    }
    for (const cand of broadenedCandidates) {
      if (cand !== ticker) verifiedSet.add(cand);
    }
  }

  const peerTickers = [...verifiedSet];
  if (!peerTickers.length) return null;

  const rawRows: PeerRow[] = peerTickers.map((pt) => {
    const base = SAMPLE_STOCKS[pt]
      ? toPeerRow(SAMPLE_STOCKS[pt]!)
      : OTHER_PEERS[pt] ?? peer(pt, pt, {});
    const live = liveMap.get(pt);
    if (!live) return finalizePeerRow(base);
    return finalizePeerRow({
      ...base,
      name: live.name ?? base.name,
      price: live.price ?? base.price,
      marketCapCr: live.marketCapCr ?? base.marketCapCr,
      pe: live.pe ?? base.pe,
      pb: live.pb ?? base.pb,
    });
  });

  // When widened to parent sector, rank top 6 peers closest in Market Cap to the target stock
  const rankedRows = widenedToSector ? rankPeersByMarketCap(rawRows, targetMarketCapCr, 6) : rawRows;
  const hydrated = await hydrateIncompletePeers(rankedRows);
  if (!hydrated.length) return null;

  return {
    source: widenedToSector
      ? `${targetLiveSector} · Market-Cap Ranked Peers`
      : liveMap.size > 0
        ? "NSE Industry Peers (Live Quotes)"
        : "NSE Industry Peer Set",
    industry: industryGroup?.label ?? (widenedToSector ? targetLiveSector ?? targetLiveIndustry : targetLiveIndustry),
    peerTier: widenedToSector ? "sector-widened" : "sub-industry",
    items: hydrated,
  };
}

/**
 * Tier 3 Curated Monopoly & Niche Leader Fallback Resolver (`src/data/peerFallbacks.ts`):
 * Ensures Indian market monopolies (HINDZINC, IRCTC, IEX, CDSL, BSE, MCX, PIDILITIND, etc.)
 * always render a rich, live-hydrated peer benchmark table instead of an empty state.
 */
async function resolveCuratedPeerFallback(
  ticker: string,
  targetMarketCapCr?: number,
): Promise<LivePeersResult | null> {
  const entry = CURATED_PEER_FALLBACKS[ticker];
  if (!entry || entry.peers.length === 0) return null;

  const baseRows: PeerRow[] = entry.peers
    .filter((pt) => pt !== ticker)
    .map((pt) =>
      SAMPLE_STOCKS[pt]
        ? finalizePeerRow(toPeerRow(SAMPLE_STOCKS[pt]!))
        : OTHER_PEERS[pt]
          ? finalizePeerRow(OTHER_PEERS[pt]!)
          : peer(pt, pt, {}),
    );

  const ranked = targetMarketCapCr ? rankPeersByMarketCap(baseRows, targetMarketCapCr, 6) : baseRows.slice(0, 6);
  const hydrated = await hydrateIncompletePeers(ranked);
  if (!hydrated.length) return null;

  return {
    source: `${entry.sectorLabel} · Curated Sector Leaders`,
    industry: entry.sectorLabel,
    peerTier: "curated-fallback",
    items: hydrated,
  };
}

/**
 * 3-Tier Peer Resolution Pipeline:
 *  - Tier 1: Sub-industry match → automatic parent-sector widening (market-cap ranked) when < 3 peers
 *  - Tier 2: Server-side Screener.in `#peers` parser with 24h TTL cache when < 3 peers
 *  - Tier 3: Curated monopoly/niche leader fallback map (`src/data/peerFallbacks.ts`)
 */
async function fetchLivePeers(
  ticker: string,
  prefetchedCompany?: ScreenerCompanyData | null,
  context?: { sector?: string | undefined; industry?: string | undefined; marketCapCr?: number | undefined },
): Promise<LivePeersResult | null> {
  const industryGroup = getIndustryForTicker(ticker);
  const targetMcap =
    context?.marketCapCr ?? prefetchedCompany?.marketCapCr ?? OTHER_PEERS[ticker]?.marketCapCr ?? undefined;

  // Tier 2 (fast path if Screener data is already prefetched & has >= 3 exact/widened peers)
  const screenerExact = await fetchScreenerPeers(ticker, prefetchedCompany, {
    allowWidenedPeers: !industryGroup?.strictTaxonomy,
  });
  if (screenerExact && screenerExact.items.length >= 3) {
    return screenerExact;
  }

  // Tier 1: Primary market data (exact sub-industry → automatic parent-sector widening ranked by market cap)
  const yahooPeers = await fetchYahooPeers(ticker, {
    sector: context?.sector ?? prefetchedCompany?.sector,
    industry: context?.industry ?? prefetchedCompany?.industry,
    marketCapCr: targetMcap,
  });
  if (yahooPeers && yahooPeers.items.length >= 3) {
    return yahooPeers;
  }

  // Tier 2 retry (explicit Screener.in widened fallback when Tier 1 returned < 3 peers)
  if (!screenerExact) {
    const screenerFallback = await fetchScreenerPeers(ticker, null, {
      allowWidenedPeers: !industryGroup?.strictTaxonomy,
    });
    if (screenerFallback && screenerFallback.items.length >= 3) {
      return screenerFallback;
    }
  }

  // Tier 3: Curated monopoly & niche leader fallback map (`src/data/peerFallbacks.ts`)
  const curated = await resolveCuratedPeerFallback(ticker, targetMcap);
  if (curated && curated.items.length > 0) {
    return curated;
  }

  // Merge any partial peers discovered across Tier 1/2 so we never return empty unnecessarily
  const partial = [...(screenerExact?.items ?? []), ...(yahooPeers?.items ?? [])];
  if (partial.length > 0) {
    const dedup = new Map<string, PeerRow>();
    for (const r of partial) dedup.set(r.ticker, r);
    return {
      source: screenerExact?.source ?? yahooPeers?.source ?? "Sector & Screener peers",
      industry: screenerExact?.industry ?? yahooPeers?.industry,
      peerTier: screenerExact?.peerTier ?? yahooPeers?.peerTier ?? "sector-widened",
      items: [...dedup.values()],
    };
  }

  return null;
}

/** Server-side Screener.in peer fallback endpoint (avoids browser CORS, 24h in-memory cache). */
export const fetchScreenerPeersFallbackFn = createServerFn({ method: "POST" })
  .validator((payload: { ticker: string }) => payload)
  .handler(async ({ data }): Promise<LivePeersResult | null> => {
    const raw = normalise(data.ticker);
    if (!raw) return null;
    const resolved = resolveTicker(raw) ?? raw;
    return fetchLivePeers(resolved);
  });

const YAHOO_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  Accept: "application/json,text/plain,*/*",
  "Accept-Language": "en-US,en;q=0.9",
};

function formatIstTime(tsSec: number): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(tsSec * 1000));
}

function formatIstDayKey(tsSec: number): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(tsSec * 1000));
}

function formatIstShortDateTime(tsSec: number): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(new Date(tsSec * 1000));
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("day")} ${get("month")} ${get("hour")}:${get("minute")}`;
}

const YAHOO_RANGE_PARAMS: Record<ChartRangeKey, { yRange: string; yInterval: string; label: string }> = {
  "1D": { yRange: "1d", yInterval: "5m", label: "5m" },
  "5D": { yRange: "5d", yInterval: "15m", label: "15m" },
  "1M": { yRange: "1mo", yInterval: "1d", label: "1D" },
  "3M": { yRange: "3mo", yInterval: "1d", label: "1D" },
  "6M": { yRange: "6mo", yInterval: "1d", label: "1D" },
  YTD: { yRange: "ytd", yInterval: "1d", label: "1D" },
  "1Y": { yRange: "1y", yInterval: "1d", label: "1D" },
  "5Y": { yRange: "5y", yInterval: "1wk", label: "1W" },
};

function parseYahooChartCandles(
  timestamps: number[],
  quote: {
    open?: (number | null)[];
    high?: (number | null)[];
    low?: (number | null)[];
    close?: (number | null)[];
    volume?: (number | null)[];
  },
  range: ChartRangeKey,
): HistoricalCandle[] {
  const candles: HistoricalCandle[] = [];
  for (let i = 0; i < timestamps.length; i++) {
    const ts = timestamps[i];
    const c = quote.close?.[i];
    const o = quote.open?.[i];
    const h = quote.high?.[i];
    const l = quote.low?.[i];
    const v = quote.volume?.[i];
    if (typeof ts !== "number" || typeof c !== "number" || c <= 0) continue;
    const open = Number((typeof o === "number" && o > 0 ? o : c).toFixed(2));
    const close = Number(c.toFixed(2));
    const high = Number(Math.max(typeof h === "number" && h > 0 ? h : c, open, close).toFixed(2));
    const low = Number(Math.min(typeof l === "number" && l > 0 ? l : c, open, close).toFixed(2));
    const date =
      range === "1D"
        ? formatIstTime(ts)
        : range === "5D"
          ? formatIstShortDateTime(ts)
          : formatIstDayKey(ts);
    candles.push({
      date,
      timestamp: ts * 1000,
      open,
      high,
      low,
      close,
      volume: typeof v === "number" && v >= 0 ? v : undefined,
    });
  }
  return candles;
}

async function fetchYahooChart(ticker: string, range: ChartRangeKey): Promise<ChartSeriesResult | null> {
  const cfg = YAHOO_RANGE_PARAMS[range];
  const symbols = [`${ticker}.NS`, `${ticker}.BO`];
  const hosts = ["https://query1.finance.yahoo.com", "https://query2.finance.yahoo.com"];

  for (const sym of symbols) {
    for (const host of hosts) {
      try {
        const res = await fetch(
          `${host}/v8/finance/chart/${encodeURIComponent(sym)}?range=${cfg.yRange}&interval=${cfg.yInterval}`,
          { headers: YAHOO_HEADERS, signal: AbortSignal.timeout(8000) },
        );
        if (!res.ok) continue;
        const json = await res.json();
        const result = json?.chart?.result?.[0];
        const timestamps: number[] = result?.timestamp ?? [];
        const quote = result?.indicators?.quote?.[0];
        const meta = result?.meta ?? {};
        const prevClose =
          typeof meta.chartPreviousClose === "number"
            ? Number(meta.chartPreviousClose.toFixed(2))
            : typeof meta.previousClose === "number"
              ? Number(meta.previousClose.toFixed(2))
              : undefined;

        let candles = timestamps.length && quote ? parseYahooChartCandles(timestamps, quote, range) : [];

        // On weekends or pre-market hours, Yahoo 1d/5m may return < 2 bars. Pull the latest complete session from 5d/5m.
        if (range === "1D" && candles.length < 2) {
          const res5d = await fetch(
            `${host}/v8/finance/chart/${encodeURIComponent(sym)}?range=5d&interval=5m`,
            { headers: YAHOO_HEADERS, signal: AbortSignal.timeout(8000) },
          );
          if (res5d.ok) {
            const json5d = await res5d.json();
            const r5d = json5d?.chart?.result?.[0];
            const ts5d: number[] = r5d?.timestamp ?? [];
            const q5d = r5d?.indicators?.quote?.[0];
            if (ts5d.length && q5d) {
              const lastDay = formatIstDayKey(ts5d[ts5d.length - 1]!);
              const sessionTs: number[] = [];
              const sessionQuote = {
                open: [] as (number | null)[],
                high: [] as (number | null)[],
                low: [] as (number | null)[],
                close: [] as (number | null)[],
                volume: [] as (number | null)[],
              };
              let prevSessionClose: number | undefined;
              for (let i = 0; i < ts5d.length; i++) {
                const t = ts5d[i]!;
                const c = q5d.close?.[i];
                if (formatIstDayKey(t) === lastDay) {
                  sessionTs.push(t);
                  sessionQuote.open.push(q5d.open?.[i] ?? null);
                  sessionQuote.high.push(q5d.high?.[i] ?? null);
                  sessionQuote.low.push(q5d.low?.[i] ?? null);
                  sessionQuote.close.push(c ?? null);
                  sessionQuote.volume.push(q5d.volume?.[i] ?? null);
                } else if (typeof c === "number" && c > 0) {
                  prevSessionClose = Number(c.toFixed(2));
                }
              }
              candles = parseYahooChartCandles(sessionTs, sessionQuote, "1D");
              if (candles.length >= 2) {
                return {
                  candles,
                  interval: cfg.label,
                  previousClose: prevSessionClose ?? prevClose,
                  isLive: true,
                };
              }
            }
          }
        }

        if (candles.length >= 2) {
          return {
            candles,
            interval: cfg.label,
            previousClose: prevClose,
            isLive: true,
          };
        }
      } catch {
        // Try next Yahoo host or exchange suffix (.BO)
      }
    }
  }
  return null;
}

export const fetchStockChartFn = createServerFn({ method: "POST" })
  .validator(
    (payload: { ticker: string; range: ChartRangeKey; fallbackPrice?: number | undefined }) =>
      payload,
  )
  .handler(async ({ data }): Promise<ChartSeriesResult> => {
    const rawTicker = normalise(data.ticker) || "RELIANCE";
    const resolved = resolveTicker(rawTicker) ?? rawTicker;
    const live = await fetchYahooChart(resolved, data.range);
    if (live) return live;

    const basePrice = data.fallbackPrice ?? SAMPLE_STOCKS[resolved]?.price ?? 1000;
    if (data.range === "1D" || data.range === "5D") {
      return buildSyntheticIntradayHistory(basePrice, data.range);
    }
    const ptsByRange: Record<Exclude<ChartRangeKey, "1D" | "5D">, number> = {
      "1M": 32,
      "3M": 95,
      "6M": 185,
      YTD: 260,
      "1Y": 365,
      "5Y": 1260,
    };
    const candles = buildSyntheticHistory(basePrice, ptsByRange[data.range]);
    return {
      candles,
      interval: data.range === "5Y" ? "1W" : "1D",
      isLive: false,
    };
  });

export const searchLiveStocksFn = createServerFn({ method: "GET" })
  .validator((q: string) => q)
  .handler(async ({ data: query }): Promise<SearchHit[]> => {
    const local = searchStocks(query);
    const trimmed = typeof query === "string" ? query.trim() : "";
    if (trimmed.length < 2) return local;

    const endpoints = [
      `https://query2.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(trimmed)}&quotesCount=10&newsCount=0&enableFuzzyQuery=true`,
      `https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(trimmed)}&quotesCount=10&newsCount=0&enableFuzzyQuery=true`,
    ];

    for (const url of endpoints) {
      try {
        const res = await fetch(url, {
          headers: YAHOO_HEADERS,
          signal: AbortSignal.timeout(5000),
        });
        if (!res.ok) continue;

        const json = await res.json();
        const quotes: Array<{
          symbol?: string;
          shortname?: string;
          longname?: string;
          sector?: string;
          exchange?: string;
        }> = json?.quotes ?? [];

        const seen = new Set(local.map((h) => h.ticker));
        const merged = [...local];

        for (const q of quotes) {
          if (!q.symbol || (!q.symbol.endsWith(".NS") && !q.symbol.endsWith(".BO"))) continue;
          const cleanTicker = q.symbol.replace(/\.(NS|BO)$/i, "").toUpperCase();
          if (seen.has(cleanTicker)) continue;
          seen.add(cleanTicker);
          const name = q.longname || q.shortname || cleanTicker;
          merged.push({
            ticker: cleanTicker,
            name,
            sector: q.sector || (q.symbol.endsWith(".NS") ? "NSE Equity" : "BSE Equity"),
            isBank: /BANK|FIN/i.test(name),
            aliases: [],
            matchedAlias: null,
          });
        }
        return merged.slice(0, 10);
      } catch {
        // Try next Yahoo endpoint
      }
    }

    return local;
  });

export const fetchLiveStockBundleFn = createServerFn({ method: "POST" })
  .validator(
    (payload: { ticker: string; userId?: string | undefined; forceRefresh?: boolean | undefined }) =>
      payload,
  )
  .handler(async ({ data }): Promise<StockBundle> =>{
    const rawTicker = normalise(data.ticker) || "RELIANCE";
    const resolved = resolveTicker(rawTicker) ?? rawTicker;
    const nowIso = new Date().toISOString();
    const db = getServerSupabase();

    // 1. Check Supabase 10-stock FIFO cache first (<25ms) — zero upstream API calls on cache hit!
    // Only bypasses cache when the user explicitly clicks Refresh (`forceRefresh: true`).
    let cachedRow: Record<string, unknown> | null = null;
    if (db) {
      try {
        const { data: row, error: readErr } = await db
          .from("cached_stocks")
          .select("*")
          .eq("ticker", resolved)
          .maybeSingle();

        if (readErr) {
          console.warn("[StockSense Supabase Cache] read failed:", readErr.message);
        }

        if (row) {
          cachedRow = row;
          const unpacked = unpackCachedEnvelope(row.fundamentals_json);
          const hasRichMetrics = Object.keys(unpacked.metrics).length >= 12;
          const hasCompleteCache = unpacked.isV2 && Boolean(unpacked.statements) && hasRichMetrics;

          if (hasCompleteCache && !data.forceRefresh) {
            const [{ data: cachedNews }, { data: cachedPeers }, { data: cachedBrokers }] = await Promise.all([
              db.from("cached_news").select("*").eq("ticker", resolved),
              db.from("cached_peers").select("*").eq("ticker", resolved),
              db.from("cached_broker_calls").select("*").eq("ticker", resolved),
            ]);

            const fallback = buildFallbackBundle(resolved);
            const stock: Stock = {
              ticker: resolved,
              name: String(row.company_name),
              sector: String(row.sector),
              industry: unpacked.industry ?? getIndustryForTicker(resolved)?.label,
              isBank: Boolean(row.is_bank),
              aliases: fallback.stock.aliases,
              price: Number(row.price),
              marketCapCr: Number(row.market_cap_cr),
              metrics: unpacked.metrics,
              holding: unpacked.holding ?? fallback.stock.holding,
              history:
                Array.isArray(row.history_json) && row.history_json.length
                  ? (row.history_json as HistoricalCandle[])
                  : fallback.stock.history,
              isLive: true,
            };

            const companyNews: NewsItem[] = (cachedNews ?? [])
              .filter((n) => n.ring_type === "company")
              .map((n, idx) => ({
                id: String(n.id ?? `cn-${idx}`),
                headline: String(n.headline),
                summary: String(n.summary ?? ""),
                date: String(n.published_at),
                outlet: String(n.outlet),
                sentiment: (n.sentiment as Sentiment) ?? "Neutral",
                url: n.url ? String(n.url) : undefined,
              }));

            const macroNews: MacroItem[] = (cachedNews ?? [])
              .filter((n) => n.ring_type === "macro")
              .map((n, idx) => ({
                id: String(n.id ?? `mn-${idx}`),
                category: (n.category as MacroItem["category"]) ?? "Sector",
                headline: String(n.headline),
                summary: String(n.summary ?? ""),
                date: String(n.published_at),
                sentiment: (n.sentiment as Sentiment) ?? "Neutral",
                url: n.url ? String(n.url) : undefined,
              }));

            const peerRows: PeerRow[] = (cachedPeers ?? [])
              .map((p) =>
                finalizePeerRow({
                  ticker: String(p.peer_ticker),
                  name: String(p.peer_name),
                  ...(p.metrics_json as Omit<PeerRow, "ticker" | "name">),
                }),
              )
              .filter((p) => isPeerInSameIndustry(resolved, p.ticker, { source: "cache" }) && isPeerRowPopulated(p));

            const brokerCalls: BrokerCall[] = (cachedBrokers ?? []).map((b) => {
              const name = String(b.broker);
              const meta = unpacked.brokerMeta?.[name.toLowerCase()];
              const target = Number(b.target_price);
              const rating = (b.rating as Rating) ?? "Hold";
              const upside = stock.price > 0 && target > 0 ? ((target - stock.price) / stock.price) * 100 : null;
              return {
                broker: name,
                rating,
                target,
                date: String(b.call_date),
                url: b.url ? String(b.url) : undefined,
                agencyType: meta?.agencyType ?? (target <= 0 ? "credit-rating" : "brokerage"),
                creditGrade: meta?.creditGrade,
                rationale:
                  meta?.rationale ??
                  (upside !== null
                    ? `${name} assigns a ${rating} stance with a ₹${target.toLocaleString("en-IN")} target (${upside >= 0 ? "+" : ""}${upside.toFixed(1)}% vs. current price).`
                    : `${name} rating update based on balance-sheet quality and earnings outlook.`),
              };
            });

            const asOf = String(row.data_as_of);
            const checkedAt = String(row.checked_at);
            const cachedStatements = unpacked.statements!;
            const src = unpacked.sources;
            const cachedPeerItems =
              peerRows.length >= 3
                ? [finalizePeerRow(toPeerRow(stock)), ...peerRows]
                : [
                    finalizePeerRow(toPeerRow(stock)),
                    ...peerRows,
                    ...fallback.peers.items.filter(
                      (fp) => fp.ticker !== resolved && !peerRows.some((pr) => pr.ticker === fp.ticker),
                    ),
                  ];
            const niftyHistoryCached = await fetchNifty50History();
            const cachedValuation = computeIntrinsicValuation({
              stock,
              statements: cachedStatements,
              peers: cachedPeerItems,
              newsItems: companyNews.length ? companyNews : fallback.news.items,
              niftyHistory: niftyHistoryCached,
            });

            return {
              stock,
              asOf,
              fundamentals: {
                source: src?.fundamentals ? `${src.fundamentals} · Supabase Cache` : "Supabase Cache (10-Stock FIFO)",
                asOf,
                checkedAt,
                syncStatus: "updated",
              },
              statements: {
                source: src?.statements ? `${src.statements} · Cached` : "Financial Statements (Cached)",
                asOf,
                checkedAt,
                syncStatus: "updated",
                items: cachedStatements,
              },
              institutionalOwnership: unpacked.institutionalOwnership,
              valuation: cachedValuation,
              niftyHistory: niftyHistoryCached.length ? niftyHistoryCached.slice(-520) : undefined,
              peers: {
                source:
                  peerRows.length >= 3
                    ? src?.peers
                      ? `${src.peers} · Cached`
                      : "Industry Peers (Cached)"
                    : fallback.peers.source,
                asOf,
                checkedAt,
                syncStatus: "updated",
                peerTier: peerRows.length >= 3 ? "sub-industry" : fallback.peers.peerTier,
                items: cachedPeerItems,
              },
              news: {
                source: src?.news ? `${src.news} · Cached` : "Google News India RSS (Cached)",
                asOf,
                checkedAt,
                syncStatus: "updated",
                items: companyNews.length ? companyNews : fallback.news.items,
              },
              macro: {
                source: src?.macro ? `${src.macro} · Cached` : "Sector & Policy Digest (Cached)",
                asOf,
                checkedAt,
                syncStatus: "updated",
                items: macroNews.length ? macroNews : fallback.macro.items,
              },
              brokers: {
                source: src?.brokers ? `${src.brokers} · Cached` : "Brokerages & Rating Agencies (Cached)",
                asOf,
                checkedAt,
                syncStatus: "updated",
                items: brokerCalls.length ? brokerCalls : fallback.brokers.items,
              },
            };
          }
        }
      } catch (err) {
        console.warn("[StockSense Supabase Cache] read exception:", err instanceof Error ? err.message : err);
        // Proceed to live waterfall if Supabase read fails
      }
    }

    // 2. Parallel Live Upstream Waterfall (Yahoo Finance + Nifty 50 1h Cache + Screener.in Full Financials & Peers + News)
    const fallback = buildFallbackBundle(resolved);
    const [liveQuote, niftyHistory, screenerData, liveNews, liveMacro] = await Promise.all([
      fetchYahooLive(resolved),
      fetchNifty50History(),
      fetchScreenerCompanyData(resolved, 5500, { includeDocuments: true }),
      fetchGoogleNewsRss(fallback.stock.name || resolved, resolved),
      fetchSectorMacroRss(fallback.stock.industry ?? fallback.stock.sector, resolved),
    ]);
    const currentApproxPrice = liveQuote?.price ?? screenerData?.price ?? fallback.stock.price;
    const currentCompanyName = liveQuote?.companyName ?? screenerData?.name ?? fallback.stock.name;
    const [livePeers, liveRssCalls, yahooAnalysis, liveOwnership] = await Promise.all([
      fetchLivePeers(resolved, screenerData, {
        sector: liveQuote?.sector ?? screenerData?.sector ?? fallback.stock.sector,
        industry: liveQuote?.industry ?? screenerData?.industry ?? fallback.stock.industry,
        marketCapCr: screenerData?.marketCapCr ?? liveQuote?.marketCapCr ?? fallback.stock.marketCapCr,
      }),
      fetchLiveBrokerCallsRss(currentCompanyName, resolved, currentApproxPrice),
      fetchYahooAnalystAndEarnings(resolved, currentApproxPrice, liveQuote?.dataAsOf ?? DATA_AS_OF),
      fetchYahooInstitutionalOwnership(resolved, screenerData?.instHolding ?? fallback.stock.metrics.instHolding?.value),
    ]);
    const yahooConsensus = yahooAnalysis.calls;

    if (!liveQuote && !screenerData) {
      return {
        ...fallback,
        fundamentals: {
          ...fallback.fundamentals,
          checkedAt: nowIso,
          syncStatus: "fallback",
        },
      };
    }

    const dataAsOf = liveQuote?.dataAsOf ?? new Date().toISOString().slice(0, 10);
    const prevAsOf = cachedRow ? String(cachedRow["data_as_of"]) : null;
    const syncStatus: SyncStatus = prevAsOf && prevAsOf === dataAsOf ? "no_new_data" : "updated";

    const discoveredPeers = (
      livePeers?.items?.length
        ? livePeers.items.filter((p) => p.ticker !== resolved)
        : fallback.peers.items.filter((p) => p.ticker !== resolved)
    )
      .map(finalizePeerRow)
      .filter(isPeerRowPopulated);

    const peerMed = (key: PeerMetricKey, def: number) => medianOf(discoveredPeers.map((p) => p[key]), def);

    const mergedMetrics: Stock["metrics"] = { ...fallback.stock.metrics };
    const applyMetric = (key: MetricKey, value: number | undefined, sectorFallback: number) => {
      if (value === undefined || !Number.isFinite(value)) return;
      const existing = mergedMetrics[key];
      mergedMetrics[key] = {
        value,
        sectorMedian: existing?.sectorMedian ?? sectorFallback,
        fiveYearMedian: existing?.fiveYearMedian ?? value,
      };
    };

    // Merge Screener.in live fundamentals first, then Yahoo Finance quote overrides
    const livePe = liveQuote?.trailingPE ?? screenerData?.pe;
    const livePb = liveQuote?.priceToBook ?? screenerData?.pb;
    const liveDiv = liveQuote?.dividendYield ?? screenerData?.divYield;
    const liveRev3 = screenerData?.revCagr3;
    const liveProf3 = screenerData?.profitCagr3;
    const livePeg =
      screenerData?.peg ??
      derivePeg(livePe, liveProf3 ?? screenerData?.profitCagr5 ?? liveRev3) ??
      undefined;
    const liveFwdPe =
      liveQuote?.forwardPE ??
      (livePe && livePe > 0
        ? Number((livePe / (1 + Math.min(Math.max(liveProf3 ?? liveRev3 ?? 12, 5), 35) / 100)).toFixed(1))
        : undefined);

    applyMetric("pe", livePe, peerMed("pe", 24));
    applyMetric("forwardPe", liveFwdPe, Number((peerMed("pe", 24) * 0.88).toFixed(1)));
    applyMetric("peg", livePeg, peerMed("peg", 1.8));
    applyMetric("pb", livePb, peerMed("pb", 3.5));
    applyMetric("divYield", liveDiv, 1.0);
    applyMetric("roe", screenerData?.roe, peerMed("roe", 15));
    applyMetric("roce", screenerData?.roce, peerMed("roce", 17));
    applyMetric("opm", screenerData?.opm, peerMed("opm", 16));
    applyMetric("netMargin", screenerData?.netMargin, 10);
    applyMetric("revCagr3", liveRev3, peerMed("growth3", 14));
    applyMetric("revCagr5", screenerData?.revCagr5, 12);
    applyMetric("profitCagr3", liveProf3, 14);
    applyMetric("profitCagr5", screenerData?.profitCagr5, 12);
    applyMetric("cfoEbitda", screenerData?.cfoEbitda, 75);
    applyMetric("debtEquity", screenerData?.debtEquity, peerMed("debtEquity", 0.4));
    applyMetric("interestCoverage", screenerData?.interestCoverage, 8);
    applyMetric("evEbitda", screenerData?.evEbitda, 16);
    applyMetric("promoter", screenerData?.promoter, 48);
    applyMetric("instHolding", screenerData?.instHolding, 35);

    const livePrice = liveQuote?.price ?? screenerData?.price ?? fallback.stock.price;
    const liveStock: Stock = {
      ...fallback.stock,
      ticker: resolved,
      name: liveQuote?.companyName ?? screenerData?.name ?? fallback.stock.name,
      sector: liveQuote?.sector ?? screenerData?.sector ?? fallback.stock.sector,
      industry:
        getIndustryForTicker(resolved)?.label ??
        livePeers?.industry ??
        screenerData?.industry ??
        liveQuote?.industry,
      price: livePrice,
      marketCapCr: screenerData?.marketCapCr ?? liveQuote?.marketCapCr ?? fallback.stock.marketCapCr,
      metrics: mergedMetrics,
      holding: screenerData?.holding ?? fallback.stock.holding,
      history: liveQuote?.history?.length ? liveQuote.history : fallback.stock.history,
      isLive: true,
    };

    const peerItems = [finalizePeerRow(toPeerRow(liveStock)), ...discoveredPeers];
    const peerSource = livePeers?.items?.length ? livePeers.source : fallback.peers.source;
    const peerTier: PeerResolutionTier = livePeers?.items?.length
      ? livePeers.peerTier
      : (fallback.peers.peerTier ?? "sub-industry");
    const fundamentalsSource = screenerData
      ? liveQuote
        ? `Screener.in + Yahoo Finance (${liveQuote.symbol})`
        : "Screener.in Financials"
      : `Yahoo Finance (${liveQuote?.symbol ?? resolved})`;
    const newsItems = liveNews.length ? liveNews : fallback.news.items;
    const macroItems = liveMacro.length ? liveMacro : fallback.macro.items;

    // Combine live Brokerage RSS calls + Screener Credit Ratings (CRISIL/ICRA/CARE/Moody's) + Yahoo Street Consensus
    // and ensure a reliable fundamentals-backed valuation/credit view fallback so the section is never empty
    const screenerCreditCalls = screenerData?.creditRatings ?? [];
    const seenBrokerNames = new Set<string>();
    const combinedCalls: BrokerCall[] = [];
    for (const c of [...liveRssCalls, ...screenerCreditCalls, ...yahooConsensus]) {
      const k = c.broker.toLowerCase();
      if (seenBrokerNames.has(k)) continue;
      seenBrokerNames.add(k);
      combinedCalls.push(c);
    }

    const hasRealLiveCalls = combinedCalls.length > 0;
    if (combinedCalls.length < 3) {
      const supplements = SAMPLE_BROKERS[resolved] ?? buildFundamentalAnalystViews(liveStock, dataAsOf);
      for (const s of supplements) {
        const k = s.broker.toLowerCase();
        if (seenBrokerNames.has(k)) continue;
        seenBrokerNames.add(k);
        combinedCalls.push(s);
        if (combinedCalls.length >= 4) break;
      }
    }

    const brokerItems = combinedCalls.slice(0, 7);
    const brokerSource = liveRssCalls.length
      ? screenerCreditCalls.length
        ? "Brokerages & Credit Rating Agencies (Live)"
        : "Brokerage Reports (Live News RSS)"
      : yahooConsensus.length || screenerCreditCalls.length
        ? "Street Consensus & Credit Ratings"
        : hasRealLiveCalls
          ? "Institutional consensus"
          : "Fundamental & Credit Valuation Desk";

    const fallbackStmts = buildFallbackStatements(liveStock);
    const liveStmtsRaw = screenerData?.statements;
    // Strict Same-Basis Rule (SKILL.md Step 0): never mix Consolidated live Balance Sheet debt
    // with fallback/estimated Cash Flow — only use live statements when all 3 core valuation tables
    // (P&L, Balance Sheet, Cash Flow) come from the exact same live Screener reporting basis.
    const liveCoreComplete =
      Boolean(liveStmtsRaw) &&
      (liveStmtsRaw?.profitLoss.periods.length ?? 0) >= 2 &&
      (liveStmtsRaw?.balanceSheet.periods.length ?? 0) >= 2 &&
      (liveStmtsRaw?.cashFlow.periods.length ?? 0) >= 2;

    const mergedStatements: FinancialStatements =
      liveStmtsRaw && liveCoreComplete
        ? {
            quarterly: liveStmtsRaw.quarterly.periods.length >= 2 ? liveStmtsRaw.quarterly : fallbackStmts.quarterly,
            profitLoss: liveStmtsRaw.profitLoss,
            balanceSheet: liveStmtsRaw.balanceSheet,
            cashFlow: liveStmtsRaw.cashFlow,
            reportingBasis: liveStmtsRaw.reportingBasis ?? screenerData?.reportingBasis,
            investorRelationsUrl: liveStmtsRaw.investorRelationsUrl,
            companyWebsiteUrl: liveStmtsRaw.companyWebsiteUrl,
            bseFilingsUrl: liveStmtsRaw.bseFilingsUrl,
            upcomingExpectation: buildUpcomingQuarterExpectation(
              liveStmtsRaw.quarterly.periods.length >= 2 ? liveStmtsRaw.quarterly : fallbackStmts.quarterly,
              liveStock,
              yahooAnalysis.quarterlyEstimate,
            ),
            isLive: true,
          }
        : {
            ...fallbackStmts,
            upcomingExpectation: buildUpcomingQuarterExpectation(
              fallbackStmts.quarterly,
              liveStock,
              yahooAnalysis.quarterlyEstimate,
            ),
          };

    const basisTag =
      mergedStatements.reportingBasis === "consolidated"
        ? "Consolidated "
        : mergedStatements.reportingBasis === "standalone"
          ? "Standalone "
          : "";
    const statementsSource = mergedStatements.isLive
      ? `Screener.in ${basisTag}Financial Statements`
      : "Estimated from key financials";

    // 3. Persist complete bundle into Supabase 10-stock FIFO cache (no user_id column in current schema)
    if (db) {
      try {
        const envelope = packCachedEnvelope({
          metrics: liveStock.metrics,
          industry: liveStock.industry,
          holding: liveStock.holding,
          statements: mergedStatements,
          sources: {
            fundamentals: fundamentalsSource,
            statements: statementsSource,
            peers: peerSource,
            news: "Google News India RSS",
            macro: "Sector & Policy digest",
            brokers: brokerSource,
          },
          brokers: brokerItems,
          institutionalOwnership: liveOwnership,
        });

        const { error: stockUpsertErr } = await db.from("cached_stocks").upsert(
          {
            ticker: resolved,
            company_name: liveStock.name,
            sector: liveStock.sector,
            is_bank: liveStock.isBank,
            price: liveStock.price,
            market_cap_cr: liveStock.marketCapCr,
            fundamentals_json: envelope,
            history_json: (liveStock.history ?? []).slice(-1300),
            data_as_of: dataAsOf,
            checked_at: nowIso,
          },
          { onConflict: "ticker" },
        );

        if (stockUpsertErr) {
          console.warn("[StockSense Supabase Cache] cached_stocks upsert failed:", stockUpsertErr.message);
        } else {
          await Promise.all([
            db.from("cached_news").delete().eq("ticker", resolved),
            db.from("cached_peers").delete().eq("ticker", resolved),
            db.from("cached_broker_calls").delete().eq("ticker", resolved),
          ]);

          const newsInserts = [
            ...newsItems.map((n) => ({
              ticker: resolved,
              ring_type: "company",
              category: "Company",
              headline: n.headline,
              summary: n.summary,
              url: n.url || `https://www.nseindia.com/get-quotes/equity?symbol=${encodeURIComponent(resolved)}`,
              outlet: n.outlet,
              sentiment: n.sentiment,
              published_at: n.date,
              data_as_of: dataAsOf,
              checked_at: nowIso,
            })),
            ...macroItems.map((mc) => ({
              ticker: resolved,
              ring_type: "macro",
              category: mc.category,
              headline: mc.headline,
              summary: mc.summary,
              url: mc.url || "https://www.rbi.org.in/",
              outlet: "Sector & Policy Desk",
              sentiment: mc.sentiment,
              published_at: mc.date,
              data_as_of: dataAsOf,
              checked_at: nowIso,
            })),
          ];

          const peerInserts = peerItems
            .filter((p) => p.ticker !== resolved)
            .map((p) => ({
              ticker: resolved,
              peer_ticker: p.ticker,
              peer_name: p.name,
              metrics_json: p,
              data_as_of: dataAsOf,
              checked_at: nowIso,
            }));

          const brokerInserts = brokerItems.map((b) => ({
            ticker: resolved,
            broker: b.broker,
            rating: b.rating,
            target_price: b.target,
            url: b.url || `https://www.google.com/search?q=${encodeURIComponent(`${b.broker} ${resolved} target price`)}`,
            call_date: b.date,
            data_as_of: dataAsOf,
            checked_at: nowIso,
          }));

          const [newsRes, peerRes, brokerRes] = await Promise.all([
            newsInserts.length ? db.from("cached_news").insert(newsInserts) : Promise.resolve({ error: null }),
            peerInserts.length ? db.from("cached_peers").insert(peerInserts) : Promise.resolve({ error: null }),
            brokerInserts.length ? db.from("cached_broker_calls").insert(brokerInserts) : Promise.resolve({ error: null }),
          ]);
          if (newsRes.error) console.warn("[StockSense Supabase Cache] cached_news insert failed:", newsRes.error.message);
          if (peerRes.error) console.warn("[StockSense Supabase Cache] cached_peers insert failed:", peerRes.error.message);
          if (brokerRes.error) console.warn("[StockSense Supabase Cache] cached_broker_calls insert failed:", brokerRes.error.message);

          // App-level 10-stock FIFO enforcement (complements Postgres trigger trg_enforce_fifo_stock_cache)
          const { data: allCached } = await db
            .from("cached_stocks")
            .select("ticker, created_at")
            .order("created_at", { ascending: false });
          if (allCached && allCached.length > MAX_CACHED_STOCKS) {
            const evictTickers = selectFifoEvictions(allCached, MAX_CACHED_STOCKS);
            if (evictTickers.length) {
              await db.from("cached_stocks").delete().in("ticker", evictTickers);
            }
          }
        }
      } catch (err) {
        console.warn("[StockSense Supabase Cache] write exception:", err instanceof Error ? err.message : err);
        // Non-blocking: UI still renders live data even if DB write fails
      }
    }

    const yahooBeta = yahooAnalysis.yahooBeta ?? liveQuote?.beta;
    const liveValuation = computeIntrinsicValuation({
      stock: liveStock,
      statements: mergedStatements,
      peers: peerItems,
      newsItems,
      niftyHistory,
      yahooBeta,
    });

    return {
      stock: liveStock,
      asOf: dataAsOf,
      fundamentals: {
        source: fundamentalsSource,
        asOf: dataAsOf,
        checkedAt: nowIso,
        syncStatus,
      },
      statements: {
        source: statementsSource,
        asOf: dataAsOf,
        checkedAt: nowIso,
        syncStatus,
        items: mergedStatements,
      },
      institutionalOwnership: liveOwnership,
      valuation: liveValuation,
      niftyHistory: niftyHistory.length ? niftyHistory.slice(-520) : undefined,
      yahooBeta,
      peers: {
        source: peerSource,
        asOf: dataAsOf,
        checkedAt: nowIso,
        syncStatus,
        peerTier,
        items: peerItems,
      },
      news: {
        source: "Google News India RSS",
        asOf: dataAsOf,
        checkedAt: nowIso,
        syncStatus,
        items: newsItems,
      },
      macro: {
        source: "Sector & Policy digest",
        asOf: dataAsOf,
        checkedAt: nowIso,
        syncStatus,
        items: macroItems,
      },
      brokers: {
        source: brokerSource,
        asOf: dataAsOf,
        checkedAt: nowIso,
        syncStatus,
        items: brokerItems,
      },
    };
  });

/* ------------------------------------------------------------------ */
/* Public data-access API (preserved signatures)                       */
/* ------------------------------------------------------------------ */

export const DEFAULT_TICKER: Ticker = "RELIANCE";

export function listStocks(): StockSummary[] {
  return Object.values(SAMPLE_STOCKS).map(({ ticker, name, sector, isBank, aliases }) => ({
    ticker,
    name,
    sector,
    isBank,
    aliases,
  }));
}

export function resolveTicker(query: string): Ticker | null {
  const q = normalise(query);
  if (!q) return null;
  if (EXTRA_TICKER_ALIASES[q]) return EXTRA_TICKER_ALIASES[q]!;
  if (SAMPLE_STOCKS[q]) return q;
  const hit = Object.values(SAMPLE_STOCKS).find((s) => s.aliases.includes(q));
  if (hit) return hit.ticker;
  if (/^[A-Z0-9&]{2,20}$/.test(q)) return q;
  return null;
}

export interface SearchHit extends StockSummary {
  matchedAlias: string | null;
}

export function searchStocks(query: string): SearchHit[] {
  const q = normalise(query);
  const hits: SearchHit[] = [];
  for (const s of listStocks()) {
    if (!q || s.ticker.includes(q) || normalise(s.name).includes(q)) {
      hits.push({ ...s, matchedAlias: null });
      continue;
    }
    const alias = s.aliases.find((a) => a.includes(q));
    if (alias) hits.push({ ...s, matchedAlias: alias });
  }
  return hits;
}

export async function getStockBundle(
  ticker: Ticker,
  options?: { userId?: string | undefined; forceRefresh?: boolean | undefined },
): Promise<StockBundle> {
  try {
    return await fetchLiveStockBundleFn({
      data: {
        ticker,
        ...(options?.userId !== undefined ? { userId: options.userId } : {}),
        ...(options?.forceRefresh !== undefined ? { forceRefresh: options.forceRefresh } : {}),
      },
    });
  } catch {
    return buildFallbackBundle(ticker);
  }
}

export async function getStockChartHistory(
  ticker: Ticker,
  range: ChartRangeKey,
  fallbackPrice?: number,
): Promise<ChartSeriesResult> {
  try {
    return await fetchStockChartFn({
      data: {
        ticker,
        range,
        ...(fallbackPrice !== undefined ? { fallbackPrice } : {}),
      },
    });
  } catch {
    const clean = normalise(ticker) || "RELIANCE";
    const resolved = resolveTicker(clean) ?? clean;
    const basePrice = fallbackPrice ?? SAMPLE_STOCKS[resolved]?.price ?? 1000;
    if (range === "1D" || range === "5D") {
      return buildSyntheticIntradayHistory(basePrice, range);
    }
    const ptsByRange: Record<Exclude<ChartRangeKey, "1D" | "5D">, number> = {
      "1M": 32,
      "3M": 95,
      "6M": 185,
      YTD: 260,
      "1Y": 365,
      "5Y": 1260,
    };
    return {
      candles: buildSyntheticHistory(basePrice, ptsByRange[range]),
      interval: range === "5Y" ? "1W" : "1D",
      isLive: false,
    };
  }
}

/* ------------------------------------------------------------------ */
/* Market-Wide Stock Discovery Screener + "Ask Lakshmi" Server Fn     */
/* ------------------------------------------------------------------ */

export interface ScreenMarketStocksRequest {
  query: string;
  excludeTicker?: string | undefined;
  sectorHint?: string | undefined;
  styleHint?: "steady" | "growth" | "low-debt" | "dividend" | "value" | undefined;
  riskHint?: "low" | "moderate" | "high" | undefined;
  language?: LakshmiLanguageCode | undefined;
}

interface ScreenerCandidate {
  ticker: string;
  name: string;
  sector: string;
  price: number;
  marketCapCr: number;
  pe: number | null;
  roe: number | null;
  growth3: number | null;
  debtEquity: number | null;
  divYield: number | null;
  isBank: boolean;
  verdictLabel: string;
}

function buildLocalizedStockSummary(
  c: ScreenerCandidate,
  language: LakshmiLanguageCode,
): { plainPro: string; plainRisk: string } {
  const highRoe = (c.roe ?? 0) >= 16;
  const strongGrowth = (c.growth3 ?? 0) >= 14;
  const lowDebt = !c.isBank && c.debtEquity !== null && c.debtEquity <= 0.35;
  const highPe = (c.pe ?? 0) >= 38;
  const highDebt = !c.isBank && (c.debtEquity ?? 0) >= 0.85;

  if (language === "hi") {
    const plainPro = lowDebt
      ? "कर्ज़ बहुत कम है और कारोबार की बुनियादी सेहत मज़बूत है"
      : highRoe
        ? `शेयरधारकों के पैसे पर शानदार सालाना मुनाफा (~${c.roe?.toFixed(0)}%) कमाती है`
        : strongGrowth
          ? `पिछले 3 साल से बिक्री तेज़ रफ़्तार (~${c.growth3?.toFixed(0)}%/साल) से बढ़ रही है`
          : `${c.sector} सेक्टर की जानी-मानी बड़ी भारतीय कंपनी है`;

    const plainRisk = highPe
      ? `मुनाफे के मुकाबले शेयर का भाव अभी थोड़ा महंगा (~${c.pe?.toFixed(0)}x) है`
      : highDebt
        ? "कंपनी पर कर्ज़ का स्तर थोड़ा ऊँचा है, ब्याज लागत पर नज़र रखें"
        : `${c.sector} सेक्टर के उतार-चढ़ाव का असर पड़ सकता है`;

    return { plainPro, plainRisk };
  }

  if (language === "hi-Latn") {
    const plainPro = lowDebt
      ? "Company par karz bahut kam hai aur business kaafi strong aur steady hai"
      : highRoe
        ? `Shareholders ke paise par bahut achha saalana profit (~${c.roe?.toFixed(0)}%) kama rahi hai`
        : strongGrowth
          ? `Pichhle 3 saal se sales achhi speed (~${c.growth3?.toFixed(0)}%/yr) se badh rahi hai`
          : `${c.sector} sector ki established aur badi Indian company hai`;

    const plainRisk = highPe
      ? `Abhi share price kamai ke hisaab se thoda mehnga (~${c.pe?.toFixed(0)}x) chal raha hai`
      : highDebt
        ? "Debt thoda zyada hai, isliye interest pressure par nazar rakhna zaroori hai"
        : `${c.sector} sector ke normal cycles aur market dips ka asar pad sakta hai`;

    return { plainPro, plainRisk };
  }

  const plainPro = lowDebt
    ? "Very low debt gives strong safety alongside steady core profits"
    : highRoe
      ? `Generates strong annual profit (~${c.roe?.toFixed(0)}%) on every ₹100 of shareholders' money`
      : strongGrowth
        ? `Sales have expanded at a strong ~${c.growth3?.toFixed(0)}% yearly pace over the last 3 years`
        : `Established Indian market leader in ${c.sector}`;

  const plainRisk = highPe
    ? `Share price currently carries a premium (~${c.pe?.toFixed(0)} times annual profit), leaving less margin of safety`
    : highDebt
      ? "Carries higher borrowings, which can squeeze profits if business slows down"
      : `Subject to regular ${c.sector} demand cycles and broader market swings`;

  return { plainPro, plainRisk };
}

function matchesSectorHint(sectorText: string, ticker: string, isBank: boolean, hint?: string): boolean {
  if (!hint) return true;
  const hay = `${sectorText} ${ticker}`.toLowerCase();
  if (hint === "bank") return isBank || /bank|fin|nbfc|hdfc|icici|sbin|kotak|axis|bajaj/i.test(hay);
  if (hint === "it") return /it\b|software|tech|tcs|infy|wipro|hcl|ltim|techm/i.test(hay);
  if (hint === "food") return /food|qsr|delivery|swiggy|eternal|zomato|jubl|devyani|sapphire|westlife/i.test(hay);
  if (hint === "pharma") return /pharma|health|sun|cipla|drreddy|divi|apollo/i.test(hay);
  if (hint === "auto") return /auto|motor|maruti|tmpv|mahindra|bajaj-auto|eicher|hero/i.test(hay);
  if (hint === "fmcg") return /fmcg|consumer|hindunilvr|itc|nestle|dabur|britannia|titan/i.test(hay);
  if (hint === "energy") return /oil|gas|energy|power|telecom|reliance|ntpc|ongc|bharti/i.test(hay);
  return hay.includes(hint.toLowerCase());
}

function scoreScreenerCandidates(
  candidates: ScreenerCandidate[],
  req: ScreenMarketStocksRequest,
): LakshmiRecommendedStock[] {
  const exclude = req.excludeTicker?.toUpperCase();
  const lang = req.language ?? "en";

  const filtered = candidates.filter((c) => {
    if (exclude && c.ticker.toUpperCase() === exclude) return false;
    return c.price > 0 && c.marketCapCr > 0;
  });

  const sectorMatches = req.sectorHint
    ? filtered.filter((c) => matchesSectorHint(c.sector, c.ticker, c.isBank, req.sectorHint))
    : filtered;
  const pool = sectorMatches.length >= 2 ? sectorMatches : filtered;

  const scored = pool.map((c) => {
    let score = 0;
    if (c.verdictLabel === "Quality at Fair Value") score += 28;
    else if (c.verdictLabel === "Strong Business but Expensive") score += 16;
    else if (c.verdictLabel === "Value Trap Warning") score -= 18;

    if (req.sectorHint && matchesSectorHint(c.sector, c.ticker, c.isBank, req.sectorHint)) {
      score += 30;
    }

    if (req.styleHint === "low-debt" || req.riskHint === "low") {
      if (!c.isBank && c.debtEquity !== null && c.debtEquity <= 0.3) score += 24;
      if ((c.roe ?? 0) >= 15) score += 12;
      if (c.marketCapCr >= 100_000) score += 10;
    } else if (req.styleHint === "growth" || req.riskHint === "high") {
      score += Math.min(30, Math.max(0, (c.growth3 ?? 0) * 1.1));
      if ((c.roe ?? 0) >= 14) score += 8;
    } else if (req.styleHint === "dividend") {
      score += Math.min(28, Math.max(0, (c.divYield ?? 0) * 10));
      if ((c.roe ?? 0) >= 15) score += 10;
    } else if (req.styleHint === "value") {
      if (c.pe !== null && c.pe > 0 && c.pe <= 24) score += 24;
      if ((c.roe ?? 0) >= 14) score += 10;
    } else {
      // Steady compounders default
      if ((c.roe ?? 0) >= 15) score += 14;
      if ((c.growth3 ?? 0) >= 10) score += 10;
      if (!c.isBank && c.debtEquity !== null && c.debtEquity <= 0.5) score += 12;
      if (c.pe !== null && c.pe > 0 && c.pe <= 35) score += 8;
    }

    return { c, score };
  });

  scored.sort((a, b) => b.score - a.score);

  return scored.slice(0, 4).map(({ c }) => {
    const { plainPro, plainRisk } = buildLocalizedStockSummary(c, lang);
    return {
      ticker: c.ticker,
      name: c.name,
      sector: c.sector,
      price: Number(c.price.toFixed(2)),
      marketCapCr: Math.round(c.marketCapCr),
      verdictLabel: c.verdictLabel,
      plainPro,
      plainRisk,
    };
  });
}

function collectLocalScreenerCandidates(): ScreenerCandidate[] {
  const byTicker = new Map<string, ScreenerCandidate>();

  for (const s of Object.values(SAMPLE_STOCKS)) {
    const v = computeVerdict(s, "balanced");
    byTicker.set(s.ticker, {
      ticker: s.ticker,
      name: s.name,
      sector: s.industry ?? s.sector,
      price: s.price,
      marketCapCr: s.marketCapCr,
      pe: s.metrics.pe?.value ?? null,
      roe: s.metrics.roe?.value ?? null,
      growth3: s.metrics.revCagr3?.value ?? null,
      debtEquity: s.metrics.debtEquity?.value ?? null,
      divYield: s.metrics.divYield?.value ?? null,
      isBank: s.isBank,
      verdictLabel: v.label,
    });
  }

  for (const p of Object.values(OTHER_PEERS)) {
    if (byTicker.has(p.ticker) || !p.price || !p.marketCapCr) continue;
    const ind = getIndustryForTicker(p.ticker);
    const isBank = /BANK|FIN/i.test(p.ticker) && ind?.id !== "fintech-payments";
    const qualityGood = (p.roe ?? 0) >= 15 && (p.debtEquity === null || p.debtEquity <= 0.6);
    const priceFair = p.pe !== null && p.pe > 0 && p.pe <= 28;
    const verdictLabel =
      qualityGood && priceFair
        ? "Quality at Fair Value"
        : qualityGood
          ? "Strong Business but Expensive"
          : "Mixed";

    byTicker.set(p.ticker, {
      ticker: p.ticker,
      name: p.name,
      sector: ind?.label ?? ind?.sector ?? "Indian Equities (NSE)",
      price: p.price,
      marketCapCr: p.marketCapCr,
      pe: p.pe,
      roe: p.roe,
      growth3: p.growth3,
      debtEquity: p.debtEquity,
      divYield: null,
      isBank,
      verdictLabel,
    });
  }

  return [...byTicker.values()];
}

export const screenMarketStocksFn = createServerFn({ method: "POST" })
  .validator((payload: ScreenMarketStocksRequest) => payload)
  .handler(async ({ data }): Promise<LakshmiRecommendedStock[]> => {
    const map = new Map<string, ScreenerCandidate>();
    for (const c of collectLocalScreenerCandidates()) {
      map.set(c.ticker, c);
    }

    // 1. Enrich with stocks already lying in Supabase 10-stock FIFO cache
    const db = getServerSupabase();
    if (db) {
      try {
        const { data: rows } = await db
          .from("cached_stocks")
          .select("ticker, company_name, sector, is_bank, price, market_cap_cr, fundamentals_json")
          .limit(10);

        for (const r of rows ?? []) {
          const t = String(r.ticker).toUpperCase();
          const unpacked = unpackCachedEnvelope(r.fundamentals_json);
          const m = unpacked.metrics;
          const price = Number(r.price);
          const marketCapCr = Number(r.market_cap_cr);
          if (!price || !marketCapCr) continue;

          const cachedStock: Stock = {
            ticker: t,
            name: String(r.company_name),
            sector: unpacked.industry ?? String(r.sector),
            isBank: Boolean(r.is_bank),
            aliases: [],
            price,
            marketCapCr,
            metrics: m,
            holding: { quarters: QUARTERS, fii: [15, 15, 15, 15], dii: [15, 15, 15, 15] },
          };
          const verdict = computeVerdict(cachedStock, "balanced");
          map.set(t, {
            ticker: t,
            name: cachedStock.name,
            sector: cachedStock.sector,
            price,
            marketCapCr,
            pe: m.pe?.value ?? null,
            roe: m.roe?.value ?? null,
            growth3: m.revCagr3?.value ?? null,
            debtEquity: m.debtEquity?.value ?? null,
            divYield: m.divYield?.value ?? null,
            isBank: cachedStock.isBank,
            verdictLabel: verdict.label,
          });
        }
      } catch {
        // Non-blocking
      }
    }

    // 2. If user searched a specific sector/theme not well covered locally, supplement via Yahoo Finance NSE search
    const existingSectorHits = data.sectorHint
      ? [...map.values()].filter((c) => matchesSectorHint(c.sector, c.ticker, c.isBank, data.sectorHint))
      : [...map.values()];

    if (data.sectorHint && existingSectorHits.length < 3) {
      try {
        const searchTerm = `${data.sectorHint} India NSE`;
        const res = await fetch(
          `https://query2.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(searchTerm)}&quotesCount=6&newsCount=0`,
          { headers: YAHOO_HEADERS, signal: AbortSignal.timeout(4000) },
        );
        if (res.ok) {
          const json = (await res.json()) as {
            quotes?: Array<{ symbol?: string; longname?: string; shortname?: string; sector?: string }>;
          };
          const nseTickers = (json.quotes ?? [])
            .filter((q) => q.symbol && (q.symbol.endsWith(".NS") || q.symbol.endsWith(".BO")))
            .slice(0, 4);

          if (nseTickers.length) {
            const symList = nseTickers.map((q) => q.symbol!).join(",");
            const qRes = await fetch(
              `https://query2.finance.yahoo.com/v7/finance/quote?symbols=${encodeURIComponent(symList)}`,
              { headers: YAHOO_HEADERS, signal: AbortSignal.timeout(4000) },
            );
            if (qRes.ok) {
              const qJson = (await qRes.json()) as { quoteResponse?: { result?: Array<Record<string, unknown>> } };
              for (const q of qJson.quoteResponse?.result ?? []) {
                const cleanTicker = String(q["symbol"] ?? "").replace(/\.(NS|BO)$/i, "").toUpperCase();
                if (!cleanTicker || map.has(cleanTicker)) continue;
                const price = typeof q["regularMarketPrice"] === "number" ? q["regularMarketPrice"] : 0;
                const mcap = typeof q["marketCap"] === "number" ? q["marketCap"] / 1e7 : 0;
                if (price <= 0 || mcap <= 0) continue;
                const name = String(q["longName"] ?? q["shortName"] ?? cleanTicker);
                map.set(cleanTicker, {
                  ticker: cleanTicker,
                  name,
                  sector: String(q["sector"] ?? data.sectorHint),
                  price,
                  marketCapCr: mcap,
                  pe: typeof q["trailingPE"] === "number" ? Number(q["trailingPE"].toFixed(1)) : null,
                  roe: null,
                  growth3: null,
                  debtEquity: null,
                  divYield:
                    typeof q["trailingAnnualDividendYield"] === "number"
                      ? Number((q["trailingAnnualDividendYield"] * 100).toFixed(2))
                      : null,
                  isBank: /bank|fin/i.test(name),
                  verdictLabel: "Mixed",
                });
              }
            }
          }
        }
      } catch {
        // Non-blocking
      }
    }

    return scoreScreenerCandidates([...map.values()], data);
  });

export async function screenMarketStocks(
  payload: ScreenMarketStocksRequest,
): Promise<LakshmiRecommendedStock[]> {
  try {
    return await screenMarketStocksFn({ data: payload });
  } catch {
    return scoreScreenerCandidates(collectLocalScreenerCandidates(), payload);
  }
}

function localizedAumNote(language: LakshmiLanguageCode = "en"): string {
  if (language === "hi") {
    return "हर म्यूचुअल फंड स्कीम के कुल AUM में इस शेयर का सटीक % रियल-टाइम फ़ीड में सार्वजनिक नहीं होता; नीचे नवीनतम संस्थागत खुलासे दिखाए गए हैं।";
  }
  if (language === "hi-Latn") {
    return "Har mutual fund scheme ke total AUM mein is stock ka exact % real-time feeds mein publicly available nahi hota; neeche latest reported institutional disclosures diye gaye hain.";
  }
  return "Scheme-level % of each mutual fund's total AUM is not publicly disclosed in real-time feeds; holdings reflect latest reported institutional disclosures.";
}

/**
 * Fetches live Mutual Fund & Institutional Ownership from Yahoo Finance `quoteSummary`
 * (`fundOwnership,institutionOwnership,majorHoldersBreakdown`) with safe fallback to
 * institutional holding % already known on the stock. Never fabricates fund AUM %.
 */
async function fetchYahooInstitutionalOwnership(
  ticker: string,
  fallbackInstPct?: number | undefined,
  language: LakshmiLanguageCode = "en",
): Promise<LakshmiInstitutionalOwnership> {
  const aumDisclosureNote = localizedAumNote(language);
  const symbols = [`${ticker}.NS`, `${ticker}.BO`];

  for (const sym of symbols) {
    try {
      const url = `https://query2.finance.yahoo.com/v10/finance/quoteSummary/${encodeURIComponent(sym)}?modules=fundOwnership,institutionOwnership,majorHoldersBreakdown`;
      const res = await fetch(url, {
        headers: YAHOO_HEADERS,
        signal: AbortSignal.timeout(4000),
      });
      if (!res.ok) continue;
      const json = (await res.json()) as {
        quoteSummary?: {
          result?: Array<{
            majorHoldersBreakdown?: {
              institutionsPercentHeld?: { raw?: number };
              insidersPercentHeld?: { raw?: number };
            };
            fundOwnership?: {
              ownershipList?: Array<{
                organization?: string;
                pctHeld?: { raw?: number };
                reportDate?: { fmt?: string };
              }>;
            };
            institutionOwnership?: {
              ownershipList?: Array<{
                organization?: string;
                pctHeld?: { raw?: number };
                reportDate?: { fmt?: string };
              }>;
            };
          }>;
        };
      };
      const result = json.quoteSummary?.result?.[0];
      if (!result) continue;

      const instRaw = result.majorHoldersBreakdown?.institutionsPercentHeld?.raw;
      const insRaw = result.majorHoldersBreakdown?.insidersPercentHeld?.raw;
      const parseHolders = (
        list?: Array<{ organization?: string; pctHeld?: { raw?: number }; reportDate?: { fmt?: string } }>,
      ): LakshmiTopFundHolder[] =>
        (list ?? [])
          .filter((h) => typeof h.organization === "string" && h.organization.trim().length > 0)
          .slice(0, 3)
          .map((h) => ({
            name: h.organization!.trim(),
            pctHeld: typeof h.pctHeld?.raw === "number" ? Number((h.pctHeld.raw * 100).toFixed(2)) : undefined,
            reportDate: h.reportDate?.fmt,
          }));

      const topFunds = parseHolders(result.fundOwnership?.ownershipList);
      const topInstitutions = parseHolders(result.institutionOwnership?.ownershipList);
      const institutionsPctHeld =
        typeof instRaw === "number"
          ? Number((instRaw * 100).toFixed(1))
          : fallbackInstPct !== undefined
            ? Number(fallbackInstPct.toFixed(1))
            : undefined;
      const insidersPctHeld = typeof insRaw === "number" ? Number((insRaw * 100).toFixed(1)) : undefined;

      if (topFunds.length || topInstitutions.length || institutionsPctHeld !== undefined) {
        return {
          institutionsPctHeld,
          insidersPctHeld,
          topFunds,
          topInstitutions,
          aumDisclosureNote,
          isLive: topFunds.length > 0 || topInstitutions.length > 0,
        };
      }
    } catch {
      // Try next exchange suffix
    }
  }

  return {
    institutionsPctHeld: fallbackInstPct !== undefined ? Number(fallbackInstPct.toFixed(1)) : undefined,
    topFunds: [],
    topInstitutions: [],
    aumDisclosureNote,
    isLive: false,
  };
}

/* ------------------------------------------------------------------ */
/* Live NSE/BSE Multi-Bucket Screener (`liveScreenStocksFn`)           */
/* ------------------------------------------------------------------ */

export interface LiveScreenStocksRequest {
  buckets: {
    safe: number;
    moderate: number;
    aggressive: number;
  };
  totalBudgetInr: number;
  portfolioSharePct?: number | undefined;
  horizon?: "short" | "medium" | "long" | undefined;
  horizonLabel?: string | undefined;
  drawdownTolerancePct?: number | undefined;
  targetReturnPct?: number | undefined;
  language?: LakshmiLanguageCode | undefined;
  excludeTicker?: string | undefined;
}

interface RichScreenerCandidate extends ScreenerCandidate {
  opm: number | null;
  instHolding: number | null;
}

function buildLocalizedProsAndCons(
  c: RichScreenerCandidate,
  bucket: RiskBucketId,
  language: LakshmiLanguageCode,
): { pros: [string, string]; cons: [string, string] } {
  const roeVal = c.roe !== null ? `${c.roe.toFixed(1)}%` : null;
  const growthVal = c.growth3 !== null ? `${c.growth3.toFixed(1)}%` : null;
  const peVal = c.pe !== null ? `${c.pe.toFixed(1)}x` : null;

  if (language === "hi") {
    const pro1 =
      roeVal !== null
        ? `शेयरधारकों के हर ₹100 पर ~${roeVal} सालाना शुद्ध मुनाफा कमाती है, जो मज़बूत कारोबारी क्षमता दिखाता है।`
        : `${c.sector} क्षेत्र की जानी-मानी कंपनी है जिसका बाज़ार आकार ₹${Math.round(c.marketCapCr).toLocaleString("en-IN")} करोड़ है।`;
    const pro2 =
      !c.isBank && c.debtEquity !== null && c.debtEquity <= 0.4
        ? "कंपनी पर कर्ज़ बहुत कम है, जिससे कठिन बाज़ार में भी सुरक्षा बनी रहती है।"
        : growthVal !== null
          ? `पिछले 3 साल में सालाना बिक्री लगभग ${growthVal} की दर से बढ़ी है।`
          : bucket === "safe"
            ? "बड़े आकार और स्थिर ग्राहक आधार से उतार-चढ़ाव कम रहता है।"
            : "लंबे समय में बढ़ती भारतीय खपत और सेक्टर की मांग से फायदा मिलता है।";

    const con1 =
      c.pe !== null && c.pe > 32
        ? `अभी की कमाई के मुकाबले शेयर का भाव थोड़ा महंगा (${peVal}) है — एक साथ पूरा पैसा न लगाएं।`
        : `${c.sector} सेक्टर में मंदी या प्रतिस्पर्धा बढ़ने पर कुछ तिमाहियों में मुनाफे पर दबाव आ सकता है।`;
    const con2 =
      bucket === "aggressive"
        ? "तेज़ ग्रोथ शेयरों में बाज़ार गिरने पर 12%–20% का अस्थायी उतार-चढ़ाव आम बात है।"
        : !c.isBank && c.debtEquity !== null && c.debtEquity > 0.7
          ? "ब्याज दरें ऊँची रहने पर कर्ज़ का खर्च मुनाफे को थोड़ा सीमित कर सकता है।"
          : "तिमाही नतीजे उम्मीद से कमज़ोर आने पर थोड़े समय के लिए भाव नीचे जा सकता है।";

    return { pros: [pro1, pro2], cons: [con1, con2] };
  }

  if (language === "hi-Latn") {
    const pro1 =
      roeVal !== null
        ? `Shareholders ke har ₹100 par lagbhag ${roeVal} saalana net profit banati hai — strong business efficiency.`
        : `${c.sector} sector ki established company hai (total size ₹${Math.round(c.marketCapCr).toLocaleString("en-IN")} Cr).`;
    const pro2 =
      !c.isBank && c.debtEquity !== null && c.debtEquity <= 0.4
        ? "Company par karz bahut kam hai, jo market downturn mein strong safety cushion deta hai."
        : growthVal !== null
          ? `Pichhle 3 saal mein sales lagbhag ${growthVal} per year ki speed se grow hui hai.`
          : bucket === "safe"
            ? "Large market leader hone ki wajah se earnings zyada stable aur predictable rehti hain."
            : "India ki rising demand aur digital/consumption trend se long-term growth mil sakti hai.";

    const con1 =
      c.pe !== null && c.pe > 32
        ? `Abhi ke profit ke mukable share price thoda mehnga (${peVal}) hai — staggered buying behtar rahegi.`
        : `${c.sector} sector mein competition ya slowdown aane par kuch quarters mein margins par pressure aa sakta hai.`;
    const con2 =
      bucket === "aggressive"
        ? "High-growth stock hone ke kaaran market correction mein 12%–20% ka temporary swing aana normal hai."
        : !c.isBank && c.debtEquity !== null && c.debtEquity > 0.7
          ? "Debt thoda zyada hone se high interest rates ka asar profit par pad sakta hai."
          : "Agar aane wale quarterly results expectations se thode kamzor rahe toh short-term dip aa sakta hai.";

    return { pros: [pro1, pro2], cons: [con1, con2] };
  }

  const pro1 =
    roeVal !== null
      ? `Earns roughly ${roeVal} yearly profit on every ₹100 of shareholders' money, showing efficient capital use.`
      : `Established Indian player in ${c.sector} with ₹${Math.round(c.marketCapCr).toLocaleString("en-IN")} Cr market size.`;
  const pro2 =
    !c.isBank && c.debtEquity !== null && c.debtEquity <= 0.4
      ? "Very low borrowings provide a wide safety cushion during economic slowdowns."
      : growthVal !== null
        ? `Revenue has expanded steadily at roughly ${growthVal} per year over the past 3 years.`
        : bucket === "safe"
          ? "Large scale and steady cash flows keep earnings relatively resilient across cycles."
          : "Well-positioned to benefit from long-term Indian domestic demand and scale efficiencies.";

  const con1 =
    c.pe !== null && c.pe > 32
      ? `Current share price carries a valuation premium (${peVal} annual earnings), so staggered entry is safer.`
      : `Sensitive to ${c.sector} demand cycles and pricing competition over shorter 1–2 quarter windows.`;
  const con2 =
    bucket === "aggressive"
      ? "Faster-growing businesses experience wider 12%–20% temporary swings when market sentiment cools."
      : !c.isBank && c.debtEquity !== null && c.debtEquity > 0.7
        ? "Carries noticeable debt, meaning higher borrowing costs can trim net profits."
        : "Any softer-than-expected quarterly results can trigger short-term price pullbacks.";

  return { pros: [pro1, pro2], cons: [con1, con2] };
}

/**
 * Primary live Yahoo Finance India Screener query (`region: "in"` — NSI/BSE)
 * mapped to Safe / Moderate / Aggressive bucket criteria with a 6s timeout.
 */
async function fetchYahooLiveScreenerBucket(bucket: RiskBucketId): Promise<RichScreenerCandidate[]> {
  const operands: Array<Record<string, unknown>> = [
    { operator: "eq", operands: ["region", "in"] },
  ];

  if (bucket === "safe") {
    operands.push({ operator: "gt", operands: ["intradaymarketcap", 500_000_000_000] });
    operands.push({ operator: "gt", operands: ["returnonequity.lasttwelvemonths", 14] });
    operands.push({ operator: "lt", operands: ["peratio.lasttwelvemonths", 48] });
  } else if (bucket === "moderate") {
    operands.push({ operator: "gt", operands: ["intradaymarketcap", 100_000_000_000] });
    operands.push({ operator: "gt", operands: ["quarterlyrevenuegrowth.quarterly", 10] });
  } else {
    operands.push({ operator: "gt", operands: ["intradaymarketcap", 25_000_000_000] });
    operands.push({ operator: "gt", operands: ["quarterlyrevenuegrowth.quarterly", 15] });
  }

  try {
    const res = await fetch("https://query2.finance.yahoo.com/v1/finance/screener", {
      method: "POST",
      headers: {
        ...YAHOO_HEADERS,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        size: 12,
        offset: 0,
        sortField: bucket === "aggressive" ? "quarterlyrevenuegrowth.quarterly" : "intradaymarketcap",
        sortType: "DESC",
        quoteType: "EQUITY",
        query: { operator: "AND", operands },
      }),
      signal: AbortSignal.timeout(6000),
    });

    if (!res.ok) return [];
    const json = (await res.json()) as {
      finance?: {
        result?: Array<{
          quotes?: Array<Record<string, unknown>>;
        }>;
      };
    };
    const quotes = json.finance?.result?.[0]?.quotes ?? [];
    const out: RichScreenerCandidate[] = [];

    for (const q of quotes) {
      const rawSym = String(q["symbol"] ?? "");
      if (!rawSym.endsWith(".NS") && !rawSym.endsWith(".BO")) continue;
      const ticker = rawSym.replace(/\.(NS|BO)$/i, "").toUpperCase();
      const price = typeof q["regularMarketPrice"] === "number" ? q["regularMarketPrice"] : 0;
      const mcapRaw = typeof q["marketCap"] === "number" ? q["marketCap"] : 0;
      if (!ticker || price <= 0 || mcapRaw <= 0) continue;

      const name = String(q["longName"] ?? q["shortName"] ?? ticker);
      const indGroup = getIndustryForTicker(ticker);
      const sector = String(q["sector"] ?? indGroup?.sector ?? "Indian Equities (NSE)");
      const isBank = /bank|fin/i.test(`${name} ${sector}`) && indGroup?.id !== "fintech-payments";
      const pe = typeof q["trailingPE"] === "number" ? Number(q["trailingPE"].toFixed(1)) : null;
      const roe =
        typeof q["returnOnEquity"] === "number"
          ? Number((q["returnOnEquity"] * 100).toFixed(1))
          : null;
      const growth3 =
        typeof q["revenueGrowth"] === "number"
          ? Number((q["revenueGrowth"] * 100).toFixed(1))
          : null;
      const debtEquity =
        typeof q["debtToEquity"] === "number"
          ? Number((q["debtToEquity"] / 100).toFixed(2))
          : null;

      out.push({
        ticker,
        name,
        sector,
        price: Number(price.toFixed(2)),
        marketCapCr: Math.round(mcapRaw / 1e7),
        pe,
        roe,
        growth3,
        debtEquity,
        divYield:
          typeof q["trailingAnnualDividendYield"] === "number"
            ? Number((q["trailingAnnualDividendYield"] * 100).toFixed(2))
            : null,
        opm:
          typeof q["operatingMargins"] === "number"
            ? Number((q["operatingMargins"] * 100).toFixed(1))
            : null,
        instHolding: null,
        isBank,
        verdictLabel:
          pe !== null && pe <= 28 && (roe ?? 0) >= 14
            ? "Quality at Fair Value"
            : (roe ?? 0) >= 15
              ? "Strong Business but Expensive"
              : "Mixed",
      });
    }
    return out;
  } catch {
    return [];
  }
}

function collectRichFallbackCandidates(): RichScreenerCandidate[] {
  const base = collectLocalScreenerCandidates();
  return base.map((c) => {
    const sample = SAMPLE_STOCKS[c.ticker];
    const other = OTHER_PEERS[c.ticker];
    return {
      ...c,
      opm: sample?.metrics.opm?.value ?? other?.opm ?? null,
      instHolding: sample?.metrics.instHolding?.value ?? null,
    };
  });
}

function scoreCandidateForBucket(c: RichScreenerCandidate, bucket: RiskBucketId): number {
  let score = 0;
  if (bucket === "safe") {
    if (c.marketCapCr >= 250_000) score += 28;
    else if (c.marketCapCr >= 50_000) score += 16;
    else score -= 12;
    if ((c.roe ?? 0) >= 14) score += 22;
    if (!c.isBank && c.debtEquity !== null && c.debtEquity <= 0.4) score += 20;
    if (c.isBank && c.marketCapCr >= 400_000) score += 16;
    if (c.pe !== null && c.pe > 0 && c.pe <= 35) score += 14;
    if ((c.divYield ?? 0) >= 1.0) score += 8;
    if (c.verdictLabel === "Value Trap Warning") score -= 35;
  } else if (bucket === "moderate") {
    if (c.marketCapCr >= 40_000) score += 16;
    if ((c.growth3 ?? 0) >= 11 && (c.growth3 ?? 0) <= 28) score += 24;
    else if ((c.growth3 ?? 0) >= 8) score += 12;
    if ((c.roe ?? 0) >= 14) score += 18;
    if ((c.opm ?? 0) >= 14) score += 12;
    if (c.verdictLabel === "Quality at Fair Value") score += 18;
    if (c.verdictLabel === "Value Trap Warning") score -= 25;
  } else {
    // Aggressive / High-Growth bucket
    const g = c.growth3 ?? 0;
    if (g >= 20) score += 34;
    else if (g >= 15) score += 22;
    else if (g >= 11) score += 10;
    if (!c.isBank && (c.debtEquity === null || c.debtEquity <= 0.8)) score += 14;
    if (c.marketCapCr >= 10_000 && c.marketCapCr <= 450_000) score += 12;
    if (c.verdictLabel === "Value Trap Warning") score -= 18;
  }
  return score;
}

function selectUncorrelatedStocksForBucket(
  pool: RichScreenerCandidate[],
  bucket: RiskBucketId,
  desiredCount: number,
  usedTickers: Set<string>,
): RichScreenerCandidate[] {
  const ranked = pool
    .filter((c) => !usedTickers.has(c.ticker) && c.price > 0 && c.marketCapCr > 0)
    .map((c) => ({ c, score: scoreCandidateForBucket(c, bucket) }))
    .sort((a, b) => b.score - a.score);

  const picked: RichScreenerCandidate[] = [];
  const usedSectors = new Set<string>();

  // Pass 1: strictly uncorrelated sectors inside this bucket
  for (const { c } of ranked) {
    const sectorKey = c.sector.toLowerCase().split(/[(&/]/)[0]?.trim() ?? c.sector.toLowerCase();
    if (usedSectors.has(sectorKey)) continue;
    picked.push(c);
    usedSectors.add(sectorKey);
    usedTickers.add(c.ticker);
    if (picked.length >= desiredCount) return picked;
  }

  // Pass 2: if pool has fewer unique sectors than desiredCount, fill remaining unique tickers
  for (const { c } of ranked) {
    if (usedTickers.has(c.ticker)) continue;
    picked.push(c);
    usedTickers.add(c.ticker);
    if (picked.length >= desiredCount) break;
  }
  return picked;
}

function splitBucketRupees(budgetInr: number, count: number): number[] {
  if (count <= 0) return [];
  if (count === 1) return [Math.round(budgetInr)];
  const weights = count === 2 ? [0.55, 0.45] : [0.4, 0.35, 0.25];
  const out: number[] = [];
  let remaining = Math.round(budgetInr);
  for (let i = 0; i < count; i++) {
    if (i === count - 1) {
      out.push(Math.max(0, remaining));
    } else {
      const share = Math.round((budgetInr * (weights[i] ?? 1 / count)) / 100) * 100;
      const clampedShare = Math.min(remaining, Math.max(100, share));
      out.push(clampedShare);
      remaining -= clampedShare;
    }
  }
  return out;
}

async function assemblePortfolioBasket(
  req: LiveScreenStocksRequest,
  poolsByBucket: Record<RiskBucketId, RichScreenerCandidate[]>,
  sourceLabel: string,
  fetchLiveOwnership: boolean,
  initialTraceSteps: LakshmiTraceStep[] = [],
): Promise<LakshmiPortfolioBasket> {
  const language: LakshmiLanguageCode = req.language ?? "en";
  const usedTickers = new Set<string>();
  const activeBuckets: Array<{ id: RiskBucketId; budgetInr: number }> = (
    [
      { id: "safe" as const, budgetInr: Math.max(0, Math.round(req.buckets.safe)) },
      { id: "moderate" as const, budgetInr: Math.max(0, Math.round(req.buckets.moderate)) },
      { id: "aggressive" as const, budgetInr: Math.max(0, Math.round(req.buckets.aggressive)) },
    ]
  ).filter((b) => b.budgetInr > 0);

  const totalInvestmentInr =
    activeBuckets.reduce((sum, b) => sum + b.budgetInr, 0) || Math.max(1000, Math.round(req.totalBudgetInr));

  const selectStart = Date.now();
  // Choose 2–3 distinct uncorrelated stocks per active bucket (NEVER 1 stock per bucket)
  const selections = activeBuckets.map((b) => {
    const desiredCount = b.budgetInr >= 15_000 ? 3 : 2;
    const picked = selectUncorrelatedStocksForBucket(poolsByBucket[b.id], b.id, desiredCount, usedTickers);
    return { ...b, picked };
  });
  const selectDurationMs = Date.now() - selectStart;

  // Optionally refresh live prices via Yahoo v7/finance/quote + live MF/Institutional ownership in parallel
  const allPicked = selections.flatMap((s) => s.picked);
  const distinctSectors = new Set(allPicked.map((c) => c.sector)).size;
  const liveQuotePrices = new Map<string, number>();
  const ownershipMap = new Map<string, LakshmiInstitutionalOwnership>();

  const enrichStart = Date.now();
  if (fetchLiveOwnership && allPicked.length > 0) {
    const syms = allPicked.map((c) => `${c.ticker}.NS`).join(",");
    const [quoteRes, ownershipEntries] = await Promise.all([
      fetch(`https://query2.finance.yahoo.com/v7/finance/quote?symbols=${encodeURIComponent(syms)}`, {
        headers: YAHOO_HEADERS,
        signal: AbortSignal.timeout(4000),
      })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
      Promise.all(
        allPicked.map(async (c) => {
          const own = await fetchYahooInstitutionalOwnership(c.ticker, c.instHolding ?? undefined, language);
          return [c.ticker, own] as const;
        }),
      ),
    ]);

    const qResults: Array<Record<string, unknown>> =
      (quoteRes as { quoteResponse?: { result?: Array<Record<string, unknown>> } } | null)?.quoteResponse?.result ?? [];
    for (const q of qResults) {
      const t = String(q["symbol"] ?? "").replace(/\.(NS|BO)$/i, "").toUpperCase();
      const px = typeof q["regularMarketPrice"] === "number" ? q["regularMarketPrice"] : 0;
      if (t && px > 0) liveQuotePrices.set(t, Number(px.toFixed(2)));
    }
    for (const [t, own] of ownershipEntries) {
      ownershipMap.set(t, own);
    }
  }
  const enrichDurationMs = Date.now() - enrichStart;
  const liveOwnCount = [...ownershipMap.values()].filter((o) => o.isLive).length;

  const buckets: LakshmiPortfolioBasket["buckets"] = selections.map((sel) => {
    const allocs = splitBucketRupees(sel.budgetInr, sel.picked.length);
    const stocks: LakshmiBasketStock[] = sel.picked.map((c, idx) => {
      const allocationInr = allocs[idx] ?? Math.round(sel.budgetInr / Math.max(1, sel.picked.length));
      const price = liveQuotePrices.get(c.ticker) ?? c.price;
      const bucketWeightPct = sel.budgetInr > 0 ? Number(((allocationInr / sel.budgetInr) * 100).toFixed(1)) : 0;
      const portfolioWeightPct =
        totalInvestmentInr > 0 ? Number(((allocationInr / totalInvestmentInr) * 100).toFixed(1)) : 0;
      const { pros, cons } = buildLocalizedProsAndCons(c, sel.id, language);
      const ownership: LakshmiInstitutionalOwnership = ownershipMap.get(c.ticker) ?? {
        institutionsPctHeld: c.instHolding ?? undefined,
        topFunds: [],
        topInstitutions: [],
        aumDisclosureNote: localizedAumNote(language),
        isLive: false,
      };

      return {
        ticker: c.ticker,
        name: c.name,
        sector: c.sector,
        bucket: sel.id,
        price,
        marketCapCr: c.marketCapCr,
        allocationInr,
        bucketWeightPct,
        portfolioWeightPct,
        verdictLabel: c.verdictLabel,
        growthDrivers: buildPlainGrowthDrivers(
          { name: c.name, sector: c.sector, isBank: c.isBank, growth3: c.growth3, roe: c.roe },
          language,
        ),
        pros,
        cons,
        ownership,
        gttPlan: buildEducationalGttPlan(price, sel.id, language),
      };
    });

    return {
      id: sel.id,
      budgetInr: sel.budgetInr,
      weightPct: totalInvestmentInr > 0 ? Number(((sel.budgetInr / totalInvestmentInr) * 100).toFixed(1)) : 0,
      stocks,
    };
  });

  const researchTrace: LakshmiTraceStep[] = [
    ...initialTraceSteps,
    {
      id: "diversify-buckets",
      label: "Enforced sector-uncorrelated bucket allocation",
      detail: `Selected ${allPicked.length} distinct NSE stocks across ${distinctSectors} sectors (${buckets.length} risk buckets, ₹${totalInvestmentInr.toLocaleString("en-IN")} total)`,
      status: "done",
      durationMs: selectDurationMs,
    },
    {
      id: "enrich-gtt",
      label: "Refreshed quotes, MF ownership & GTT stop-loss bands",
      detail:
        liveQuotePrices.size > 0 || liveOwnCount > 0
          ? `Fetched ${liveQuotePrices.size} live NSE quotes & ${liveOwnCount} institutional ownership feeds; computed 5–14% volatility GTT bands`
          : `Used verified NSE reference quotes & computed bucket-calibrated 5–14% trailing GTT stop-loss bands`,
      status: liveQuotePrices.size > 0 || liveOwnCount > 0 ? "done" : "fallback",
      durationMs: enrichDurationMs,
    },
  ];

  return {
    totalInvestmentInr,
    portfolioSharePct: req.portfolioSharePct,
    horizonLabel: req.horizonLabel ?? (req.horizon === "short" ? "under 1 year" : req.horizon === "medium" ? "1–3 years" : "3–5+ years"),
    drawdownTolerancePct: req.drawdownTolerancePct,
    sourceLabel,
    researchTrace,
    buckets,
  };
}

export const liveScreenStocksFn = createServerFn({ method: "POST" })
  .validator((payload: LiveScreenStocksRequest) => payload)
  .handler(async ({ data }): Promise<LakshmiPortfolioBasket> => {
    const screenStart = Date.now();
    const fallbackPool = collectRichFallbackCandidates();
    const sharedMap = new Map<string, RichScreenerCandidate>();
    for (const c of fallbackPool) sharedMap.set(c.ticker, c);

    // Pull any freshly cached Supabase stocks into the shared pool
    let supabaseCount = 0;
    const db = getServerSupabase();
    if (db) {
      try {
        const { data: rows } = await db
          .from("cached_stocks")
          .select("ticker, company_name, sector, is_bank, price, market_cap_cr, fundamentals_json")
          .limit(10);

        for (const r of rows ?? []) {
          const t = String(r.ticker).toUpperCase();
          const unpacked = unpackCachedEnvelope(r.fundamentals_json);
          const m = unpacked.metrics;
          const price = Number(r.price);
          const marketCapCr = Number(r.market_cap_cr);
          if (!price || !marketCapCr) continue;

          const cachedStock: Stock = {
            ticker: t,
            name: String(r.company_name),
            sector: unpacked.industry ?? String(r.sector),
            isBank: Boolean(r.is_bank),
            aliases: [],
            price,
            marketCapCr,
            metrics: m,
            holding: { quarters: QUARTERS, fii: [15, 15, 15, 15], dii: [15, 15, 15, 15] },
          };
          const verdict = computeVerdict(cachedStock, "balanced");
          sharedMap.set(t, {
            ticker: t,
            name: cachedStock.name,
            sector: cachedStock.sector,
            price,
            marketCapCr,
            pe: m.pe?.value ?? null,
            roe: m.roe?.value ?? null,
            growth3: m.revCagr3?.value ?? null,
            debtEquity: m.debtEquity?.value ?? null,
            divYield: m.divYield?.value ?? null,
            opm: m.opm?.value ?? null,
            instHolding: m.instHolding?.value ?? null,
            isBank: cachedStock.isBank,
            verdictLabel: verdict.label,
          });
          supabaseCount += 1;
        }
      } catch {
        // Non-blocking
      }
    }

    // Query Yahoo Finance's live India screener endpoint in parallel for each active bucket
    const [liveSafe, liveMod, liveAgg] = await Promise.all([
      data.buckets.safe > 0 ? fetchYahooLiveScreenerBucket("safe") : Promise.resolve([]),
      data.buckets.moderate > 0 ? fetchYahooLiveScreenerBucket("moderate") : Promise.resolve([]),
      data.buckets.aggressive > 0 ? fetchYahooLiveScreenerBucket("aggressive") : Promise.resolve([]),
    ]);
    const screenDurationMs = Date.now() - screenStart;

    const mergePool = (liveList: RichScreenerCandidate[]): RichScreenerCandidate[] => {
      const m = new Map<string, RichScreenerCandidate>(sharedMap);
      for (const item of liveList) {
        const existing = m.get(item.ticker);
        m.set(item.ticker, {
          ...(existing ?? item),
          ...item,
          roe: item.roe ?? existing?.roe ?? null,
          growth3: item.growth3 ?? existing?.growth3 ?? null,
          debtEquity: item.debtEquity ?? existing?.debtEquity ?? null,
          instHolding: item.instHolding ?? existing?.instHolding ?? null,
        });
      }
      return [...m.values()];
    };

    const liveTotal = liveSafe.length + liveMod.length + liveAgg.length;
    const usedLiveYahoo = liveTotal > 0;
    const sourceLabel = usedLiveYahoo
      ? "Live Yahoo NSE/BSE Screener + Supabase Cache"
      : "Supabase Cache + NSE Market Screener";

    const initialTrace: LakshmiTraceStep[] = [
      {
        id: "screen-live",
        label: "Queried Yahoo Finance India Screener & Supabase FIFO cache",
        detail: usedLiveYahoo
          ? `Scanned ${liveTotal} live NSE/BSE screener matches + ${supabaseCount} Supabase cached stocks + ${fallbackPool.length} verified fundamentals`
          : `Yahoo screener timed out/rate-limited; screened ${supabaseCount} Supabase cached stocks + ${fallbackPool.length} verified NSE fundamentals`,
        status: usedLiveYahoo ? "done" : "fallback",
        durationMs: screenDurationMs,
      },
    ];

    return assemblePortfolioBasket(
      data,
      {
        safe: mergePool(liveSafe),
        moderate: mergePool(liveMod),
        aggressive: mergePool(liveAgg),
      },
      sourceLabel,
      true,
      initialTrace,
    );
  });

export async function liveScreenStocks(
  payload: LiveScreenStocksRequest,
): Promise<LakshmiPortfolioBasket> {
  try {
    return await liveScreenStocksFn({ data: payload });
  } catch {
    const localPool = collectRichFallbackCandidates();
    return assemblePortfolioBasket(
      payload,
      { safe: localPool, moderate: localPool, aggressive: localPool },
      "NSE Market Screener",
      false,
      [
        {
          id: "screen-fallback",
          label: "Screened verified NSE/BSE fundamentals pool",
          detail: `Evaluated ${localPool.length} NSE equities across Safe, Moderate & Aggressive bucket rules`,
          status: "fallback",
        },
      ],
    );
  }
}

const NON_TICKER_ACRONYMS = new Set([
  "PE",
  "PEG",
  "PB",
  "ROE",
  "ROCE",
  "ROA",
  "EBITDA",
  "EBIT",
  "EBT",
  "PAT",
  "OPM",
  "CAGR",
  "NPA",
  "GNPA",
  "NNPA",
  "CAR",
  "CRAR",
  "NIM",
  "NII",
  "CFO",
  "FCF",
  "EPS",
  "FII",
  "DII",
  "GTT",
  "AUM",
  "SEBI",
  "NSE",
  "BSE",
  "SIP",
  "ETF",
  "IPO",
  "DMA",
  "SMA",
  "EMA",
  "RSI",
  "MACD",
  "INR",
  "USD",
  "GDP",
  "RBI",
  "SAFE",
  "MODERATE",
  "AGGRESSIVE",
  "HIGH",
  "LOW",
  "BUY",
  "SELL",
  "HOLD",
  "RISK",
  "STOCK",
  "STOCKS",
  "SHARE",
  "SHARES",
  "PRICE",
  "GOAL",
  "YEAR",
  "YEARS",
  "SAAL",
  "BASKET",
  "MODE",
  "WEALTH",
  "ANALYST",
  "INDIA",
  "INDIAN",
  "LIMITED",
  "BANK",
  "BANKS",
  "TECH",
  "PHARMA",
  "AUTO",
  "FMCG",
  "ENERGY",
  "FOOD",
  "BEST",
  "GOOD",
  "THIS",
  "HERE",
  "WHAT",
  "WHEN",
  "WHY",
  "HOW",
  "WITH",
  "FROM",
  "ABOUT",
  "SHOULD",
  "COULD",
  "WOULD",
  "PLEASE",
  "EXPLAIN",
  "COMPARE",
  "SUGGEST",
  "BUILD",
]);

function escapeRegexLiteral(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Scans a user's question for any known NSE/BSE ticker, company name, or alias
 * (sourced centrally from SAMPLE_STOCKS, OTHER_PEERS, and EXTRA_TICKER_ALIASES).
 * When `excludeActiveStock` is provided, matches referring to the active stock's
 * ticker, company name, or aliases are ignored.
 */
export function findMentionedKnownTicker(
  question: string,
  excludeActiveStock?: ActiveStockMeta | undefined,
): string | null {
  const q = question.trim();
  if (!q) return null;

  const isExcluded = (ticker: string, matchedLabel: string): boolean => {
    if (!excludeActiveStock) return false;
    return (
      isSameAsActiveStock(ticker, excludeActiveStock) ||
      isSameAsActiveStock(matchedLabel, excludeActiveStock)
    );
  };

  // 1. Check SAMPLE_STOCKS tickers, aliases, and distinctive company names
  for (const stock of Object.values(SAMPLE_STOCKS)) {
    const terms = new Set<string>([stock.ticker, stock.name, ...stock.aliases]);
    const cleanName = stock.name
      .replace(/\b(Limited|Ltd\.?|India|Industries|Corporation|Services|Enterprises)\b/gi, "")
      .trim();
    if (cleanName.length >= 4) terms.add(cleanName);

    for (const term of terms) {
      const cleaned = term.trim();
      if (cleaned.length < 3 || NON_TICKER_ACRONYMS.has(cleaned.toUpperCase())) continue;
      const re = new RegExp(`(?<![A-Za-z0-9])${escapeRegexLiteral(cleaned)}(?![A-Za-z0-9])`, "i");
      if (re.test(q)) {
        if (isExcluded(stock.ticker, cleaned)) return null;
        return stock.ticker;
      }
    }
  }

  // 2. Check OTHER_PEERS tickers and company names
  for (const peer of Object.values(OTHER_PEERS)) {
    const terms = new Set<string>([peer.ticker, peer.name]);
    const cleanName = peer.name
      .replace(/\b(Limited|Ltd\.?|India|Industries|Corporation|Services|Enterprises)\b/gi, "")
      .trim();
    if (cleanName.length >= 4) terms.add(cleanName);

    for (const term of terms) {
      const cleaned = term.trim();
      if (cleaned.length < 3 || NON_TICKER_ACRONYMS.has(cleaned.toUpperCase())) continue;
      const re = new RegExp(`(?<![A-Za-z0-9])${escapeRegexLiteral(cleaned)}(?![A-Za-z0-9])`, "i");
      if (re.test(q)) {
        if (isExcluded(peer.ticker, cleaned)) return null;
        return peer.ticker;
      }
    }
  }

  // 3. Check EXTRA_TICKER_ALIASES (e.g., Zomato -> ETERNAL, Tata Motors -> TMPV, Swiggy -> SWIGGY)
  for (const [aliasKey, mappedTicker] of Object.entries(EXTRA_TICKER_ALIASES)) {
    if (aliasKey.length < 3 || NON_TICKER_ACRONYMS.has(aliasKey.toUpperCase())) continue;
    const re = new RegExp(`(?<![A-Za-z0-9])${escapeRegexLiteral(aliasKey)}(?![A-Za-z0-9])`, "i");
    if (re.test(q)) {
      if (isExcluded(mappedTicker, aliasKey)) return null;
      return mappedTicker;
    }
  }

  // 4. Check explicit ALL-CAPS NSE ticker symbols (4-15 chars, e.g. EICHERMOT, BAJFINANCE, MARUTI)
  const capsMatches = q.matchAll(/\b([A-Z][A-Z0-9&]{3,14})\b/g);
  for (const m of capsMatches) {
    const sym = m[1];
    if (!sym || NON_TICKER_ACRONYMS.has(sym)) continue;
    if (isExcluded(sym, sym)) return null;
    return sym;
  }

  return null;
}

export interface LakshmiChatTurn {
  role: "user" | "assistant";
  content: string;
}

export interface AskLakshmiRequest {
  question: string;
  language: LakshmiLanguageCode;
  mode: LakshmiScopeMode;
  stockContext?: LakshmiStockContext | undefined;
  activeStockMeta?: ActiveStockMeta | undefined;
  mentionedOtherTicker?: string | null | undefined;
  history?: LakshmiChatTurn[] | undefined;
  advisorProfile?: AdvisorProfile | undefined;
  investorProfile?: InvestorGoalProfile | undefined;
  compareContext?: LakshmiStockContext | undefined;
  screenedStocks?: LakshmiRecommendedStock[] | undefined;
  portfolioBasket?: LakshmiPortfolioBasket | undefined;
}

export interface AskLakshmiResponse {
  answer: string;
  engine: "gemini" | "openai" | "rule-grounded";
  modelLabel: string;
  quickReplies?: string[] | undefined;
  discoveryCard?: LakshmiDiscoveryCard | undefined;
  recommendedStocks?: LakshmiRecommendedStock[] | undefined;
  portfolioBasket?: LakshmiPortfolioBasket | undefined;
  updatedProfile?: InvestorGoalProfile | undefined;
  updatedAdvisorProfile?: AdvisorProfile | undefined;
  researchTrace?: LakshmiTraceStep[] | undefined;
  scopeMismatch?: LakshmiScopeMismatch | undefined;
}

export const askLakshmiServerFn = createServerFn({ method: "POST" })
  .validator((payload: AskLakshmiRequest) => payload)
  .handler(async ({ data }): Promise<AskLakshmiResponse> => {
    const question = (data.question ?? "").trim();
    const scopeMode: LakshmiScopeMode = data.mode ?? (data.stockContext ? "stock-only" : "all-stocks");
    // Strict scope isolation: in Wealth Manager ("all-stocks") mode, NEVER use background stockContext!
    const effectiveStockContext = scopeMode === "stock-only" ? data.stockContext : undefined;
    const activeMeta: ActiveStockMeta | undefined =
      scopeMode === "stock-only"
        ? (data.activeStockMeta ??
          (effectiveStockContext
            ? {
                ticker: effectiveStockContext.ticker,
                companyName: effectiveStockContext.companyName,
                aliases: effectiveStockContext.aliases,
              }
            : undefined))
        : undefined;

    const detectedOtherTicker =
      data.mentionedOtherTicker !== undefined
        ? data.mentionedOtherTicker
        : findMentionedKnownTicker(question, scopeMode === "stock-only" ? activeMeta : undefined);

    // Enforce real-time scope-mismatch guardrails BEFORE calling any LLM or fallback
    const mismatch = detectScopeMismatch({
      question,
      mode: scopeMode,
      activeStock: activeMeta,
      mentionedOtherTicker: detectedOtherTicker,
    });
    if (mismatch) {
      const guarded = buildScopeMismatchReply(mismatch, data.language, activeMeta);
      return {
        answer: guarded.answer,
        engine: "rule-grounded",
        modelLabel: "Scope Guardrail",
        updatedAdvisorProfile: data.advisorProfile,
        scopeMismatch: guarded.scopeMismatch,
      };
    }

    const deterministic = generateDeterministicLakshmiReply(
      question || (scopeMode === "stock-only" ? "Explain this stock's health" : "Help me plan a portfolio"),
      effectiveStockContext,
      data.language,
      {
        mode: scopeMode,
        activeStockMeta: activeMeta,
        mentionedOtherTicker: detectedOtherTicker,
        advisorProfile: data.advisorProfile,
        investorProfile: data.investorProfile,
        compareContext: scopeMode === "all-stocks" ? data.compareContext : undefined,
        screenedStocks: scopeMode === "all-stocks" ? data.screenedStocks : undefined,
        portfolioBasket: scopeMode === "all-stocks" ? data.portfolioBasket : undefined,
      },
    );

    if (!question || deterministic.scopeMismatch) {
      return {
        answer: deterministic.answer,
        engine: "rule-grounded",
        modelLabel: deterministic.scopeMismatch ? "Scope Guardrail" : "Wealth Guide Engine",
        quickReplies: deterministic.quickReplies,
        discoveryCard: deterministic.discoveryCard,
        recommendedStocks: deterministic.recommendedStocks,
        portfolioBasket: deterministic.portfolioBasket,
        updatedProfile: deterministic.updatedProfile,
        updatedAdvisorProfile: deterministic.updatedAdvisorProfile,
        researchTrace: deterministic.researchTrace,
        scopeMismatch: deterministic.scopeMismatch,
      };
    }

    const systemPrompt = buildLakshmiSystemPrompt(effectiveStockContext, data.language, {
      mode: scopeMode,
      advisorProfile: deterministic.updatedAdvisorProfile ?? data.advisorProfile,
      investorProfile: deterministic.updatedProfile ?? data.investorProfile,
      compareContext: scopeMode === "all-stocks" ? data.compareContext : undefined,
      screenedStocks: scopeMode === "all-stocks" ? data.screenedStocks : undefined,
      portfolioBasket: scopeMode === "all-stocks" ? data.portfolioBasket : undefined,
    });
    // Pass full multi-turn conversation history (capped only at 24 turns to prevent token overflow)
    const fullHistory = (data.history ?? []).slice(-24);

    // Tier 1A: Google Gemini API (when GEMINI_API_KEY is configured)
    const geminiKey = readServerEnvVar("GEMINI_API_KEY");
    if (geminiKey) {
      try {
        const contents = [
          ...fullHistory.map((m) => ({
            role: m.role === "assistant" ? "model" : "user",
            parts: [{ text: m.content }],
          })),
          { role: "user", parts: [{ text: question }] },
        ];
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: systemPrompt }] },
              contents,
              generationConfig: { temperature: 0.35, maxOutputTokens: 580 },
            }),
            signal: AbortSignal.timeout(12_000),
          },
        );
        if (res.ok) {
          const json = (await res.json()) as {
            candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
          };
          const text = json.candidates?.[0]?.content?.parts
            ?.map((p) => p.text ?? "")
            .join("")
            .trim();
          if (text) {
            return {
              answer: text,
              engine: "gemini",
              modelLabel: "Gemini 2.0 Flash (Cloud)",
              quickReplies: deterministic.quickReplies,
              discoveryCard: deterministic.discoveryCard,
              recommendedStocks: deterministic.recommendedStocks,
              portfolioBasket: deterministic.portfolioBasket,
              updatedProfile: deterministic.updatedProfile,
              updatedAdvisorProfile: deterministic.updatedAdvisorProfile,
              researchTrace: deterministic.researchTrace,
            };
          }
        }
      } catch {
        // Fall through cleanly to OpenAI or rule-grounded wealth engine
      }
    }

    // Tier 1B: OpenAI API (when OPENAI_API_KEY is configured)
    const openaiKey = readServerEnvVar("OPENAI_API_KEY");
    if (openaiKey) {
      try {
        const messages = [
          { role: "system", content: systemPrompt },
          ...fullHistory.map((m) => ({ role: m.role, content: m.content })),
          { role: "user", content: question },
        ];
        const res = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${openaiKey}`,
          },
          body: JSON.stringify({
            model: "gpt-4o-mini",
            messages,
            temperature: 0.35,
            max_tokens: 580,
          }),
          signal: AbortSignal.timeout(12_000),
        });
        if (res.ok) {
          const json = (await res.json()) as {
            choices?: Array<{ message?: { content?: string } }>;
          };
          const text = json.choices?.[0]?.message?.content?.trim();
          if (text) {
            return {
              answer: text,
              engine: "openai",
              modelLabel: "GPT-4o mini (Cloud)",
              quickReplies: deterministic.quickReplies,
              discoveryCard: deterministic.discoveryCard,
              recommendedStocks: deterministic.recommendedStocks,
              portfolioBasket: deterministic.portfolioBasket,
              updatedProfile: deterministic.updatedProfile,
              updatedAdvisorProfile: deterministic.updatedAdvisorProfile,
              researchTrace: deterministic.researchTrace,
            };
          }
        }
      } catch {
        // Fall through cleanly to rule-grounded wealth engine
      }
    }

    // Tier 1C: Instant, zero-API-key deterministic wealth manager engine
    return {
      answer: deterministic.answer,
      engine: "rule-grounded",
      modelLabel: "Wealth Guide Engine",
      quickReplies: deterministic.quickReplies,
      discoveryCard: deterministic.discoveryCard,
      recommendedStocks: deterministic.recommendedStocks,
      portfolioBasket: deterministic.portfolioBasket,
      updatedProfile: deterministic.updatedProfile,
      updatedAdvisorProfile: deterministic.updatedAdvisorProfile,
      researchTrace: deterministic.researchTrace,
    };
  });

export async function askLakshmi(payload: AskLakshmiRequest): Promise<AskLakshmiResponse> {
  try {
    return await askLakshmiServerFn({ data: payload });
  } catch {
    const scopeMode: LakshmiScopeMode = payload.mode ?? (payload.stockContext ? "stock-only" : "all-stocks");
    const effectiveStockContext = scopeMode === "stock-only" ? payload.stockContext : undefined;
    const activeMeta: ActiveStockMeta | undefined =
      scopeMode === "stock-only"
        ? (payload.activeStockMeta ??
          (effectiveStockContext
            ? {
                ticker: effectiveStockContext.ticker,
                companyName: effectiveStockContext.companyName,
                aliases: effectiveStockContext.aliases,
              }
            : undefined))
        : undefined;
    const detectedOtherTicker =
      payload.mentionedOtherTicker !== undefined
        ? payload.mentionedOtherTicker
        : findMentionedKnownTicker(payload.question, scopeMode === "stock-only" ? activeMeta : undefined);

    const fallback = generateDeterministicLakshmiReply(
      payload.question,
      effectiveStockContext,
      payload.language,
      {
        mode: scopeMode,
        activeStockMeta: activeMeta,
        mentionedOtherTicker: detectedOtherTicker,
        advisorProfile: payload.advisorProfile,
        investorProfile: payload.investorProfile,
        compareContext: scopeMode === "all-stocks" ? payload.compareContext : undefined,
        screenedStocks: scopeMode === "all-stocks" ? payload.screenedStocks : undefined,
        portfolioBasket: scopeMode === "all-stocks" ? payload.portfolioBasket : undefined,
      },
    );
    return {
      answer: fallback.answer,
      engine: "rule-grounded",
      modelLabel: fallback.scopeMismatch ? "Scope Guardrail" : "Wealth Guide Engine",
      quickReplies: fallback.quickReplies,
      discoveryCard: fallback.discoveryCard,
      recommendedStocks: fallback.recommendedStocks,
      portfolioBasket: fallback.portfolioBasket,
      updatedProfile: fallback.updatedProfile,
      updatedAdvisorProfile: fallback.updatedAdvisorProfile,
      researchTrace: fallback.researchTrace,
      scopeMismatch: fallback.scopeMismatch,
    };
  }
}

/* -------------------------------------------------------------------------- */
/*  Cloud-First Multi-Provider Valuation AI Agent (BYOK Server Functions)     */
/* -------------------------------------------------------------------------- */

function parseByokProvider(raw: unknown): ByokProvider | undefined {
  if (raw === "gemini" || raw === "openai" || raw === "anthropic" || raw === "openrouter") {
    return raw;
  }
  return undefined;
}

export const runValuationAgentFn = createServerFn({ method: "POST" })
  .validator((input: ValuationAgentRequest): ValuationAgentRequest => {
    const provider = parseByokProvider(input.provider);
    const scenario =
      input.forecastSummary.scenario === "pessimistic" ||
      input.forecastSummary.scenario === "optimistic"
        ? input.forecastSummary.scenario
        : "balanced";
    return {
      ticker: String(input.ticker ?? "").trim().toUpperCase(),
      provider,
      model: typeof input.model === "string" ? input.model.trim() : undefined,
      userApiKey: typeof input.userApiKey === "string" ? input.userApiKey.trim() : undefined,
      userQuestion: typeof input.userQuestion === "string" ? input.userQuestion.trim() : undefined,
      newsHeadlines: Array.isArray(input.newsHeadlines)
        ? input.newsHeadlines
            .filter((x): x is string => typeof x === "string" && x.trim().length > 0)
            .slice(0, 6)
        : undefined,
      valuationSnapshot: input.valuationSnapshot,
      forecastSummary: {
        ...input.forecastSummary,
        scenario,
      },
    };
  })
  .handler(async ({ data }): Promise<ValuationAgentResponse> => {
    return executeValuationAgentAudit(data);
  });

export const testByokConnectionFn = createServerFn({ method: "POST" })
  .validator((input: ByokTestConnectionRequest): ByokTestConnectionRequest => ({
    provider: parseByokProvider(input.provider) ?? "gemini",
    model: String(input.model ?? "").trim(),
    apiKey: String(input.apiKey ?? "").trim(),
  }))
  .handler(async ({ data }): Promise<ByokTestConnectionResponse> => {
    return testByokProviderConnection(data);
  });
