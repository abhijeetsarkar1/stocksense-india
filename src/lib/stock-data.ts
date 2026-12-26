/**
 * StockSense Invest — the ONLY data-access module.
 *
 * Everything the app shows about a stock comes through the functions exported at the
 * bottom of this file (listStocks, searchStocks, resolveTicker, getStockBundle).
 * All values below are SYNTHETIC sample data. To go live, keep the exported types and
 * function signatures and replace the bodies with API calls; no component reads the
 * sample tables directly.
 */

export type Ticker = "RELIANCE" | "TCS" | "HDFCBANK" | "INFY" | "TMPV";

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
  /** When set, the metric is not scored (shown grey) and this text explains why. */
  neutralReason?: string;
}

export interface HoldingTrend {
  quarters: string[];
  fii: number[];
  dii: number[];
}

export interface StockSummary {
  ticker: Ticker;
  name: string;
  sector: string;
  isBank: boolean;
  aliases: string[];
}

export interface Stock extends StockSummary {
  price: number;
  marketCapCr: number;
  metrics: Partial<Record<MetricKey, MetricPoint>>;
  holding: HoldingTrend;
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
}

export interface MacroItem {
  id: string;
  category: "Sector" | "Macro" | "Policy";
  headline: string;
  summary: string;
  date: string;
  sentiment: Sentiment;
}

export type Rating = "Buy" | "Accumulate" | "Hold" | "Sell";

export interface BrokerCall {
  broker: string;
  rating: Rating;
  target: number;
  date: string;
}

export interface SourceMeta {
  source: string;
  asOf: string;
}

export interface Sourced<T> extends SourceMeta {
  items: T;
}

export interface StockBundle {
  stock: Stock;
  /** Reference date of the dataset; ages (e.g. broker-call staleness) are measured from it. */
  asOf: string;
  fundamentals: SourceMeta;
  peers: Sourced<PeerRow[]>;
  news: Sourced<NewsItem[]>;
  macro: Sourced<MacroItem[]>;
  brokers: Sourced<BrokerCall[]>;
}

/* ------------------------------------------------------------------ */
/* Synthetic sample tables                                             */
/* ------------------------------------------------------------------ */

const DATA_AS_OF = "2026-12-24";
const QUARTERS = ["Dec 2025", "Mar 2026", "Jun 2026", "Sep 2026"];

const m = (value: number, sectorMedian: number, fiveYearMedian: number): MetricPoint => ({
  value,
  sectorMedian,
  fiveYearMedian,
});

const STOCKS: Record<Ticker, Stock> = {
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
      cfoEbitda: m(78, 72, 74),
      debtEquity: m(0.44, 0.6, 0.48),
      interestCoverage: m(6.2, 7.5, 5.8),
      promoter: m(50.1, 51.0, 50.3),
      pledge: m(0, 0, 0),
      instHolding: m(37.2, 34.0, 38.5),
    },
    holding: { quarters: QUARTERS, fii: [19.6, 19.3, 19.0, 18.8], dii: [17.9, 18.1, 18.2, 18.4] },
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
  },
};

const TICKERS = Object.keys(STOCKS) as Ticker[];

const peer = (
  ticker: string,
  name: string,
  v: Partial<Record<PeerMetricKey, number>>,
): PeerRow => ({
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

/** Peers that are not one of the five covered stocks. */
const OTHER_PEERS: Record<string, PeerRow> = {
  ONGC: peer("ONGC", "Oil & Natural Gas Corp", { marketCapCr: 312000, price: 248.1, pe: 8.4, peg: 1.1, pb: 0.9, roe: 13.8, roce: 14.6, debtEquity: 0.42, growth3: 9.6, opm: 18.4 }),
  IOC: peer("IOC", "Indian Oil Corp", { marketCapCr: 228000, price: 161.5, pe: 11.2, peg: 1.8, pb: 1.2, roe: 11.4, roce: 12.1, debtEquity: 0.78, growth3: 8.1, opm: 6.2 }),
  BPCL: peer("BPCL", "Bharat Petroleum", { marketCapCr: 142000, price: 327.4, pe: 10.1, peg: 1.4, pb: 1.7, roe: 16.9, roce: 15.8, debtEquity: 0.64, growth3: 10.3, opm: 5.9 }),
  HCLTECH: peer("HCLTECH", "HCL Technologies", { marketCapCr: 462000, price: 1702.3, pe: 26.1, peg: 2.3, pb: 6.4, roe: 24.6, roce: 30.8, debtEquity: 0.07, growth3: 11.9, opm: 21.8 }),
  WIPRO: peer("WIPRO", "Wipro", { marketCapCr: 268000, price: 256.4, pe: 20.2, peg: 2.6, pb: 3.3, roe: 16.4, roce: 19.9, debtEquity: 0.19, growth3: 6.4, opm: 17.1 }),
  ICICIBANK: peer("ICICIBANK", "ICICI Bank", { marketCapCr: 1010000, price: 1418.6, pe: 17.4, peg: 1.1, pb: 2.9, roe: 17.8, roa: 2.2, nim: 4.3, gnpa: 1.7, growth3: 18.6 }),
  SBIN: peer("SBIN", "State Bank of India", { marketCapCr: 742000, price: 831.2, pe: 9.6, peg: 0.8, pb: 1.5, roe: 17.1, roa: 1.0, nim: 3.0, gnpa: 1.9, growth3: 14.2 }),
  KOTAKBANK: peer("KOTAKBANK", "Kotak Mahindra Bank", { marketCapCr: 428000, price: 2152.9, pe: 19.8, peg: 1.6, pb: 2.5, roe: 13.2, roa: 2.3, nim: 4.6, gnpa: 1.5, growth3: 16.8 }),
  MARUTI: peer("MARUTI", "Maruti Suzuki", { marketCapCr: 498000, price: 15840, pe: 27.2, peg: 1.9, pb: 4.6, roe: 15.9, roce: 20.8, debtEquity: 0.01, growth3: 14.9, opm: 11.6 }),
  "M&M": peer("M&M", "Mahindra & Mahindra", { marketCapCr: 438000, price: 3522.5, pe: 29.4, peg: 1.6, pb: 5.1, roe: 18.6, roce: 15.2, debtEquity: 0.42, growth3: 17.8, opm: 14.2 }),
  HYUNDAI: peer("HYUNDAI", "Hyundai Motor India", { marketCapCr: 172000, price: 2118.4, pe: 28.6, peg: 2.4, pb: 9.8, roe: 34.1, roce: 42.0, debtEquity: 0.05, growth3: 9.2, opm: 12.9 }),
};

const PEER_SETS: Record<Ticker, string[]> = {
  RELIANCE: ["ONGC", "IOC", "BPCL"],
  TCS: ["INFY", "HCLTECH", "WIPRO"],
  HDFCBANK: ["ICICIBANK", "SBIN", "KOTAKBANK"],
  INFY: ["TCS", "HCLTECH", "WIPRO"],
  TMPV: ["MARUTI", "M&M", "HYUNDAI"],
};

const NEWS: Record<Ticker, NewsItem[]> = {
  RELIANCE: [
    { id: "ril-1", headline: "Sample: Reliance outlines phased capex for new-energy units", summary: "Fictional report says management guided to a slower, staged spend, easing near-term cash-flow worries.", date: "2026-12-22", outlet: "Sample Newswire", sentiment: "Bullish" },
    { id: "ril-2", headline: "Sample: Refining margins soften for a second month", summary: "Fictional industry tracker shows weaker regional spreads; the impact on quarterly profit is described as modest.", date: "2026-12-17", outlet: "Demo Market Desk", sentiment: "Bearish" },
    { id: "ril-3", headline: "Sample: Retail arm adds stores at a steady pace", summary: "Fictional update notes store additions in line with last year, with no change to stated targets.", date: "2026-12-10", outlet: "Sample Newswire", sentiment: "Neutral" },
    { id: "ril-4", headline: "Sample: Telecom unit reports higher revenue per user", summary: "Fictional quarterly note points to tariff-led growth and stable subscriber additions.", date: "2026-12-03", outlet: "Mock Business Daily", sentiment: "Bullish" },
  ],
  TCS: [
    { id: "tcs-1", headline: "Sample: TCS wins multi-year deal with a fictional European insurer", summary: "Fictional release puts the contract in the large-deal bracket, with ramp-up starting next quarter.", date: "2026-12-21", outlet: "Sample Newswire", sentiment: "Bullish" },
    { id: "tcs-2", headline: "Sample: Client budgets for next year seen flat", summary: "Fictional survey of technology buyers suggests discretionary spending stays cautious.", date: "2026-12-16", outlet: "Demo Market Desk", sentiment: "Neutral" },
    { id: "tcs-3", headline: "Sample: Wage revision to weigh on margins for a quarter", summary: "Fictional commentary expects a temporary dip in operating margin after annual salary hikes.", date: "2026-12-09", outlet: "Mock Business Daily", sentiment: "Bearish" },
    { id: "tcs-4", headline: "Sample: Board to consider interim dividend", summary: "Fictional exchange notice lists a dividend proposal on the agenda of the next board meeting.", date: "2026-12-01", outlet: "Sample Newswire", sentiment: "Neutral" },
  ],
  HDFCBANK: [
    { id: "hdfc-1", headline: "Sample: Deposit growth outpaces loans for the quarter", summary: "Fictional business update shows the loan-to-deposit ratio easing, a positive for funding costs.", date: "2026-12-23", outlet: "Sample Newswire", sentiment: "Bullish" },
    { id: "hdfc-2", headline: "Sample: Margins expected to stay range-bound", summary: "Fictional analyst meet takeaways point to stable net interest margin over the next two quarters.", date: "2026-12-15", outlet: "Demo Market Desk", sentiment: "Neutral" },
    { id: "hdfc-3", headline: "Sample: Unsecured retail slippages tick up", summary: "Fictional note flags a small rise in stress in personal loans, still within management's stated range.", date: "2026-12-08", outlet: "Mock Business Daily", sentiment: "Bearish" },
    { id: "hdfc-4", headline: "Sample: Branch expansion continues in smaller towns", summary: "Fictional update says new branches are being added at the planned pace.", date: "2026-11-30", outlet: "Sample Newswire", sentiment: "Neutral" },
  ],
  INFY: [
    { id: "infy-1", headline: "Sample: Infosys narrows revenue guidance to the upper half", summary: "Fictional update says stronger deal conversion supports the higher end of the earlier range.", date: "2026-12-20", outlet: "Sample Newswire", sentiment: "Bullish" },
    { id: "infy-2", headline: "Sample: Attrition steady at last quarter's level", summary: "Fictional HR data shows no material change in employee churn.", date: "2026-12-14", outlet: "Demo Market Desk", sentiment: "Neutral" },
    { id: "infy-3", headline: "Sample: Large fictional retail client delays a project", summary: "Fictional report says a transformation programme has been pushed out by two quarters.", date: "2026-12-07", outlet: "Mock Business Daily", sentiment: "Bearish" },
    { id: "infy-4", headline: "Sample: Buyback proposal under review", summary: "Fictional exchange notice says the board will evaluate capital-return options.", date: "2026-11-29", outlet: "Sample Newswire", sentiment: "Bullish" },
  ],
  TMPV: [
    { id: "tmpv-1", headline: "Sample: Passenger vehicle dispatches slip year on year", summary: "Fictional monthly numbers show lower wholesale volumes, with dealers carrying higher stock.", date: "2026-12-22", outlet: "Sample Newswire", sentiment: "Bearish" },
    { id: "tmpv-2", headline: "Sample: Promoter group pledges additional shares", summary: "Fictional disclosure shows pledged promoter holding rising above the 5% mark.", date: "2026-12-16", outlet: "Demo Market Desk", sentiment: "Bearish" },
    { id: "tmpv-3", headline: "Sample: New electric SUV bookings open", summary: "Fictional launch note says early bookings are in line with internal expectations.", date: "2026-12-09", outlet: "Mock Business Daily", sentiment: "Bullish" },
    { id: "tmpv-4", headline: "Sample: Input costs largely unchanged", summary: "Fictional commodity tracker shows steel and aluminium prices moving sideways.", date: "2026-12-02", outlet: "Sample Newswire", sentiment: "Neutral" },
  ],
};

const MACRO: Record<string, MacroItem[]> = {
  "Energy & Conglomerates": [
    { id: "en-1", category: "Sector", headline: "Sample: Regional fuel demand grows at a moderate pace", summary: "Fictional sector data points to steady petrol and diesel consumption.", date: "2026-12-19", sentiment: "Neutral" },
    { id: "en-2", category: "Macro", headline: "Sample: Crude prices drift lower on supply outlook", summary: "Fictional commodity commentary; lower crude helps consumers but squeezes upstream producers.", date: "2026-12-18", sentiment: "Neutral" },
    { id: "en-3", category: "Policy", headline: "Sample: Draft incentives proposed for green hydrogen", summary: "Fictional policy paper outlines support for domestic electrolyser manufacturing.", date: "2026-12-11", sentiment: "Bullish" },
  ],
  "IT Services": [
    { id: "it-1", category: "Sector", headline: "Sample: Deal pipelines improve, decision cycles remain long", summary: "Fictional industry body survey shows more enquiries but slower sign-offs.", date: "2026-12-19", sentiment: "Neutral" },
    { id: "it-2", category: "Macro", headline: "Sample: Rupee weakens against the dollar", summary: "Fictional currency note; a weaker rupee typically supports exporters' margins.", date: "2026-12-17", sentiment: "Bullish" },
    { id: "it-3", category: "Policy", headline: "Sample: Overseas work-visa fees under review", summary: "Fictional policy report says higher fees are being discussed in a key export market.", date: "2026-12-10", sentiment: "Bearish" },
  ],
  "Private Banks": [
    { id: "bk-1", category: "Sector", headline: "Sample: System credit growth moderates", summary: "Fictional banking data shows loan growth cooling while deposits catch up.", date: "2026-12-20", sentiment: "Neutral" },
    { id: "bk-2", category: "Macro", headline: "Sample: Inflation print stays within the target band", summary: "Fictional macro release keeps the door open for stable interest rates.", date: "2026-12-14", sentiment: "Bullish" },
    { id: "bk-3", category: "Policy", headline: "Sample: Tighter norms floated for unsecured lending", summary: "Fictional regulatory discussion paper proposes higher risk weights on personal loans.", date: "2026-12-08", sentiment: "Bearish" },
  ],
  Automobiles: [
    { id: "au-1", category: "Sector", headline: "Sample: Dealer inventory rises across passenger vehicles", summary: "Fictional dealer-association data shows stock levels above the comfortable range.", date: "2026-12-20", sentiment: "Bearish" },
    { id: "au-2", category: "Macro", headline: "Sample: Rural demand indicators stabilise", summary: "Fictional macro tracker shows two-wheeler and tractor sales holding steady.", date: "2026-12-15", sentiment: "Neutral" },
    { id: "au-3", category: "Policy", headline: "Sample: EV incentive scheme extended by a year", summary: "Fictional policy note says purchase incentives for electric cars will continue.", date: "2026-12-09", sentiment: "Bullish" },
  ],
};

const BROKERS: Record<Ticker, BrokerCall[]> = {
  RELIANCE: [
    { broker: "Sample Broker A", rating: "Buy", target: 1680, date: "2026-12-18" },
    { broker: "Sample Broker B", rating: "Hold", target: 1500, date: "2026-12-02" },
    { broker: "Sample Broker C", rating: "Accumulate", target: 1610, date: "2026-11-12" },
    { broker: "Sample Broker D", rating: "Sell", target: 1290, date: "2026-10-28" },
  ],
  TCS: [
    { broker: "Sample Broker A", rating: "Hold", target: 3350, date: "2026-12-20" },
    { broker: "Sample Broker B", rating: "Buy", target: 3800, date: "2026-12-09" },
    { broker: "Sample Broker C", rating: "Sell", target: 2950, date: "2026-11-20" },
    { broker: "Sample Broker D", rating: "Hold", target: 3300, date: "2026-12-15" },
  ],
  HDFCBANK: [
    { broker: "Sample Broker A", rating: "Buy", target: 2150, date: "2026-12-21" },
    { broker: "Sample Broker B", rating: "Buy", target: 2080, date: "2026-12-11" },
    { broker: "Sample Broker C", rating: "Accumulate", target: 2000, date: "2026-11-28" },
    { broker: "Sample Broker D", rating: "Hold", target: 1880, date: "2026-11-05" },
  ],
  INFY: [
    { broker: "Sample Broker A", rating: "Buy", target: 1820, date: "2026-12-19" },
    { broker: "Sample Broker B", rating: "Accumulate", target: 1700, date: "2026-12-05" },
    { broker: "Sample Broker C", rating: "Hold", target: 1600, date: "2026-11-18" },
    { broker: "Sample Broker D", rating: "Buy", target: 1790, date: "2026-12-22" },
  ],
  TMPV: [
    { broker: "Sample Broker A", rating: "Sell", target: 360, date: "2026-12-17" },
    { broker: "Sample Broker B", rating: "Hold", target: 420, date: "2026-12-08" },
    { broker: "Sample Broker C", rating: "Buy", target: 520, date: "2026-10-30" },
    { broker: "Sample Broker D", rating: "Sell", target: 375, date: "2026-11-26" },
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

function isTicker(value: string): value is Ticker {
  return (TICKERS as string[]).includes(value);
}

const normalise = (text: string) => text.toUpperCase().replace(/[^A-Z0-9&]/g, "");

/* ------------------------------------------------------------------ */
/* Public data-access API                                              */
/* ------------------------------------------------------------------ */

export const DEFAULT_TICKER: Ticker = "RELIANCE";

/** All stocks the app covers. */
export function listStocks(): StockSummary[] {
  return TICKERS.map((t) => {
    const { ticker, name, sector, isBank, aliases } = STOCKS[t];
    return { ticker, name, sector, isBank, aliases };
  });
}

/** Exact match on a ticker or an alias (e.g. TATAMOTORS -> TMPV); null when unknown. */
export function resolveTicker(query: string): Ticker | null {
  const q = normalise(query);
  if (!q) return null;
  if (isTicker(q)) return q;
  const hit = TICKERS.find((t) => STOCKS[t].aliases.includes(q));
  return hit ?? null;
}

export interface SearchHit extends StockSummary {
  /** Set when the query matched an old or alternative symbol rather than the ticker or name. */
  matchedAlias: string | null;
}

/** Suggestions for the search box; an empty query lists everything. */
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

/** Everything the three tabs need for one stock. */
export async function getStockBundle(ticker: Ticker): Promise<StockBundle> {
  const stock = STOCKS[ticker];
  const peers = PEER_SETS[ticker].flatMap((symbol) => {
    if (isTicker(symbol)) return [toPeerRow(STOCKS[symbol])];
    const row = OTHER_PEERS[symbol];
    return row ? [row] : [];
  });
  return {
    stock,
    asOf: DATA_AS_OF,
    fundamentals: { source: "Synthetic fundamentals set", asOf: DATA_AS_OF },
    peers: { source: "Synthetic peer set", asOf: DATA_AS_OF, items: [toPeerRow(stock), ...peers] },
    news: { source: "Fictional newswire", asOf: "2026-12-23", items: NEWS[ticker] },
    macro: { source: "Fictional macro digest", asOf: "2026-12-20", items: MACRO[stock.sector] ?? [] },
    brokers: { source: "Fictional broker notes", asOf: "2026-12-22", items: BROKERS[ticker] },
  };
}
