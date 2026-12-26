/**
 * Rule-based analysis: metric comparisons, tooltips, pros/cons, verdicts.
 * Pure functions over the shapes exported by stock-data.ts — no data lives here.
 */
import { daysBetween } from "./format";
import type { BrokerCall, MetricKey, MetricPoint, PeerMetricKey, PeerRow, Stock } from "./stock-data";

export type Tone = "good" | "bad" | "neutral";
export type Direction = "up" | "down" | "flat";
export type Better = "higher" | "lower";

/** Within ±5% of a benchmark counts as "in line" (grey). */
export const NEUTRAL_BAND = 0.05;
/** Promoter pledge above this is always red. */
export const PLEDGE_RED_FLAG = 5;
/** Broker calls older than this many days get a warning. */
export const STALE_CALL_DAYS = 30;

export interface Comparison {
  tone: Tone;
  direction: Direction;
  /** Signed % difference from the benchmark; null when the benchmark is zero. */
  diffPct: number | null;
  benchmark: number;
}

export function compareToBenchmark(value: number, benchmark: number, better: Better): Comparison {
  if (benchmark === 0) {
    if (value === 0) return { tone: "neutral", direction: "flat", diffPct: null, benchmark };
    const isHigher = value > 0;
    return {
      tone: isHigher === (better === "higher") ? "good" : "bad",
      direction: isHigher ? "up" : "down",
      diffPct: null,
      benchmark,
    };
  }
  const diff = (value - benchmark) / Math.abs(benchmark);
  if (Math.abs(diff) <= NEUTRAL_BAND + 1e-9) {
    return { tone: "neutral", direction: "flat", diffPct: diff * 100, benchmark };
  }
  const isHigher = diff > 0;
  return {
    tone: isHigher === (better === "higher") ? "good" : "bad",
    direction: isHigher ? "up" : "down",
    diffPct: diff * 100,
    benchmark,
  };
}

const times = (v: number) => `${v.toFixed(1)}x`;
const pct = (v: number) => `${v.toFixed(1)}%`;
const ratio = (v: number) => v.toFixed(2);
const rs = (v: number) => `₹${v.toFixed(2)}`;
const signed = (v: number) => `${v >= 0 ? "+" : "−"}${Math.abs(v).toFixed(1)}`;
const grown = (rate: number, years: number) => `₹${(100 * (1 + rate / 100) ** years).toFixed(0)}`;

export interface MetricDef {
  key: MetricKey;
  label: string;
  better: Better;
  format: (value: number) => string;
  /** Plain-language explanation using the stock's own number. */
  explain: (value: number, stock: Stock) => string;
  ruleOfThumb: string;
}

export function holdingChange(series: number[]): number {
  const first = series[0];
  const last = series[series.length - 1];
  if (first === undefined || last === undefined) return 0;
  return last - first;
}

export const METRICS: Record<MetricKey, MetricDef> = {
  pe: {
    key: "pe",
    label: "P/E",
    better: "lower",
    format: times,
    explain: (v) => `At a P/E of ${times(v)} you pay ${rs(v)} for every ₹1 of annual profit.`,
    ruleOfThumb: "Lower is cheaper, but judge it against the sector and the stock's own history.",
  },
  forwardPe: {
    key: "forwardPe",
    label: "Forward P/E",
    better: "lower",
    format: times,
    explain: (v) => `At a forward P/E of ${times(v)} you pay ${rs(v)} for every ₹1 of profit expected next year.`,
    ruleOfThumb: "A forward P/E below the trailing P/E means profits are expected to grow.",
  },
  peg: {
    key: "peg",
    label: "PEG",
    better: "lower",
    format: ratio,
    explain: (v) => `A PEG of ${ratio(v)} means the P/E is ${ratio(v)} times the expected yearly profit growth rate.`,
    ruleOfThumb: "Below 1 is often cheap for the growth on offer; above 2 is pricey.",
  },
  evEbitda: {
    key: "evEbitda",
    label: "EV/EBITDA",
    better: "lower",
    format: times,
    explain: (v) => `At ${times(v)} EV/EBITDA, buying the whole business including its debt costs about ${v.toFixed(1)} years of operating profit.`,
    ruleOfThumb: "Under 10x is usually moderate; handy for comparing companies with different debt levels.",
  },
  pb: {
    key: "pb",
    label: "P/B",
    better: "lower",
    format: times,
    explain: (v) => `At a P/B of ${times(v)} you pay ${rs(v)} for every ₹1 of net assets on the books.`,
    ruleOfThumb: "Matters most for banks and asset-heavy firms; a high P/B needs a high ROE to justify it.",
  },
  divYield: {
    key: "divYield",
    label: "Dividend yield",
    better: "higher",
    format: pct,
    explain: (v) => `A ${pct(v)} yield pays about ₹${(v * 100).toFixed(0)} a year in dividends on every ₹10,000 invested.`,
    ruleOfThumb: "Above 2% is a decent income; a very high yield can simply mean a fallen price.",
  },
  roe: {
    key: "roe",
    label: "ROE",
    better: "higher",
    format: pct,
    explain: (v) => `An ROE of ${pct(v)} means the company earns ${rs(v)} of profit a year on every ₹100 of shareholders' money.`,
    ruleOfThumb: "Above 15%, sustained for years, is a sign of a quality business.",
  },
  roce: {
    key: "roce",
    label: "ROCE",
    better: "higher",
    format: pct,
    explain: (v) => `An ROCE of ${pct(v)} means ${rs(v)} of operating profit on every ₹100 of total capital, equity and debt combined.`,
    ruleOfThumb: "Above 15% and comfortably above the cost of borrowing is healthy.",
  },
  opm: {
    key: "opm",
    label: "OPM",
    better: "higher",
    format: pct,
    explain: (v) => `An operating margin of ${pct(v)} means ${rs(v)} of every ₹100 of sales is left after running costs.`,
    ruleOfThumb: "Stable or rising margins point to pricing power; compare within the same industry.",
  },
  netMargin: {
    key: "netMargin",
    label: "Net margin",
    better: "higher",
    format: pct,
    explain: (v) => `A net margin of ${pct(v)} means ${rs(v)} of every ₹100 of income ends up as profit for shareholders.`,
    ruleOfThumb: "Higher is better, and steadiness matters more than a single good year.",
  },
  revCagr3: {
    key: "revCagr3",
    label: "3Y revenue CAGR",
    better: "higher",
    format: pct,
    explain: (v) => `Sales grew ${pct(v)} a year for 3 years, so every ₹100 of sales became ${grown(v, 3)}.`,
    ruleOfThumb: "Above 10% a year is solid growth for a large company.",
  },
  revCagr5: {
    key: "revCagr5",
    label: "5Y revenue CAGR",
    better: "higher",
    format: pct,
    explain: (v) => `Sales grew ${pct(v)} a year for 5 years, so every ₹100 of sales became ${grown(v, 5)}.`,
    ruleOfThumb: "The 5-year figure smooths out one-off good or bad years.",
  },
  profitCagr3: {
    key: "profitCagr3",
    label: "3Y profit CAGR",
    better: "higher",
    format: pct,
    explain: (v) => `Profit grew ${pct(v)} a year for 3 years, so every ₹100 of profit became ${grown(v, 3)}.`,
    ruleOfThumb: "Profit growing faster than sales means margins are improving.",
  },
  profitCagr5: {
    key: "profitCagr5",
    label: "5Y profit CAGR",
    better: "higher",
    format: pct,
    explain: (v) => `Profit grew ${pct(v)} a year for 5 years, so every ₹100 of profit became ${grown(v, 5)}.`,
    ruleOfThumb: "Above 10% a year over 5 years is what long-term compounders deliver.",
  },
  cfoEbitda: {
    key: "cfoEbitda",
    label: "Cash flow / EBITDA",
    better: "higher",
    format: (v) => `${v.toFixed(0)}%`,
    explain: (v) => `₹${v.toFixed(0)} of every ₹100 of operating profit (EBITDA) arrived as actual cash.`,
    ruleOfThumb: "Above 70% suggests reported profits are backed by cash.",
  },
  debtEquity: {
    key: "debtEquity",
    label: "Debt / Equity",
    better: "lower",
    format: ratio,
    explain: (v) => `A debt/equity of ${ratio(v)} means the company borrows ${rs(v)} for every ₹1 of shareholders' money.`,
    ruleOfThumb: "Below 1 is comfortable for most non-financial companies.",
  },
  interestCoverage: {
    key: "interestCoverage",
    label: "Interest coverage",
    better: "higher",
    format: times,
    explain: (v) => `Operating profit covers the yearly interest bill ${v.toFixed(1)} times over.`,
    ruleOfThumb: "Below 3x is a strain; above 5x is comfortable.",
  },
  promoter: {
    key: "promoter",
    label: "Promoter %",
    better: "higher",
    format: pct,
    explain: (v, s) =>
      v === 0
        ? `${s.name} has no identified promoter here; it is owned entirely by public and institutional shareholders.`
        : `Promoters own ${pct(v)} of the company, or ${rs(v)} of every ₹100 of shares.`,
    ruleOfThumb: "A high, stable promoter stake shows the founders have skin in the game.",
  },
  pledge: {
    key: "pledge",
    label: "Pledge %",
    better: "lower",
    format: pct,
    explain: (v) =>
      v === 0
        ? "None of the promoters' shares are pledged as collateral for loans."
        : `${pct(v)} of the promoters' shares are pledged as collateral for loans.`,
    ruleOfThumb: `Anything above ${PLEDGE_RED_FLAG}% is a red flag: lenders can sell pledged shares if the price falls.`,
  },
  instHolding: {
    key: "instHolding",
    label: "FII / DII trend",
    better: "higher",
    format: pct,
    explain: (v, s) =>
      `Foreign (FII) and domestic (DII) institutions together hold ${pct(v)}. Over 4 quarters FII moved ${signed(holdingChange(s.holding.fii))} pts and DII ${signed(holdingChange(s.holding.dii))} pts.`,
    ruleOfThumb: "Rising institutional ownership signals growing professional confidence; steady selling is a caution.",
  },
  roa: {
    key: "roa",
    label: "ROA",
    better: "higher",
    format: pct,
    explain: (v) => `An ROA of ${pct(v)} means the bank earns ${rs(v)} of profit a year on every ₹100 of assets, mostly loans.`,
    ruleOfThumb: "Above 1% is good for a bank; above 1.5% is excellent.",
  },
  nim: {
    key: "nim",
    label: "NIM",
    better: "higher",
    format: pct,
    explain: (v) => `A NIM of ${pct(v)} means the bank keeps ${rs(v)} on every ₹100 it lends after paying depositors.`,
    ruleOfThumb: "Above 3% is healthy; it shows the gap between lending and deposit rates.",
  },
  gnpa: {
    key: "gnpa",
    label: "Gross NPA",
    better: "lower",
    format: pct,
    explain: (v) => `${rs(v)} of every ₹100 lent is overdue by more than 90 days.`,
    ruleOfThumb: "Below 2% is a clean loan book; lower is better.",
  },
  nnpa: {
    key: "nnpa",
    label: "Net NPA",
    better: "lower",
    format: pct,
    explain: (v) => `After the money already set aside for bad loans, ${rs(v)} of every ₹100 lent is still at risk.`,
    ruleOfThumb: "Below 1% means bad loans are well provided for.",
  },
  car: {
    key: "car",
    label: "Capital adequacy",
    better: "higher",
    format: pct,
    explain: (v) => `The bank holds ${rs(v)} of its own capital for every ₹100 of risk-weighted loans.`,
    ruleOfThumb: "Above 15% is a comfortable cushion to absorb losses and keep lending.",
  },
};

const STANDARD_ORDER: MetricKey[] = [
  "pe", "forwardPe", "peg", "evEbitda", "pb", "divYield", "roe", "roce", "opm", "netMargin",
  "revCagr3", "revCagr5", "profitCagr3", "profitCagr5", "cfoEbitda", "debtEquity",
  "interestCoverage", "promoter", "pledge", "instHolding",
];

const BANK_ORDER: MetricKey[] = [
  "pe", "forwardPe", "peg", "pb", "divYield", "roe", "roa", "nim", "gnpa", "nnpa", "car",
  "netMargin", "revCagr3", "revCagr5", "profitCagr3", "profitCagr5", "promoter", "pledge",
  "instHolding",
];

export interface MetricEntry {
  def: MetricDef;
  point: MetricPoint;
}

/** The cards to show for a stock, in order; banks swap in bank-specific metrics. */
export function metricsFor(stock: Stock): MetricEntry[] {
  const order = stock.isBank ? BANK_ORDER : STANDARD_ORDER;
  return order.flatMap((key) => {
    const point = stock.metrics[key];
    return point ? [{ def: METRICS[key], point }] : [];
  });
}

export interface Assessment {
  vsSector: Comparison;
  vsHistory: Comparison;
  overall: Tone;
  pledgeAlert: boolean;
}

const toneScore = (tone: Tone) => (tone === "good" ? 1 : tone === "bad" ? -1 : 0);

export function assessMetric(def: MetricDef, point: MetricPoint): Assessment {
  const vsSector = compareToBenchmark(point.value, point.sectorMedian, def.better);
  const vsHistory = compareToBenchmark(point.value, point.fiveYearMedian, def.better);

  if (def.key === "pledge" && point.value > PLEDGE_RED_FLAG) {
    return {
      vsSector: { ...vsSector, tone: "bad" },
      vsHistory: { ...vsHistory, tone: "bad" },
      overall: "bad",
      pledgeAlert: true,
    };
  }
  if (point.neutralReason) {
    return {
      vsSector: { ...vsSector, tone: "neutral", direction: "flat" },
      vsHistory: { ...vsHistory, tone: "neutral", direction: "flat" },
      overall: "neutral",
      pledgeAlert: false,
    };
  }
  const total = toneScore(vsSector.tone) + toneScore(vsHistory.tone);
  return {
    vsSector,
    vsHistory,
    overall: total > 0 ? "good" : total < 0 ? "bad" : "neutral",
    pledgeAlert: false,
  };
}

/* ------------------------------ Pros and cons ------------------------------ */

const phrase = (tone: Tone) =>
  tone === "good" ? "better than" : tone === "bad" ? "worse than" : "in line with";

export interface ProsCons {
  pros: string[];
  cons: string[];
}

export const MAX_POINTS = 6;

export function buildProsCons(stock: Stock): ProsCons {
  const scored = metricsFor(stock).flatMap(({ def, point }) => {
    const a = assessMetric(def, point);
    if (a.overall === "neutral") return [];
    const strength = a.pledgeAlert
      ? Number.POSITIVE_INFINITY
      : Math.abs(a.vsSector.diffPct ?? 100) + Math.abs(a.vsHistory.diffPct ?? 100);
    const text = a.pledgeAlert
      ? `${def.label} of ${def.format(point.value)} is above the ${PLEDGE_RED_FLAG}% red-flag line.`
      : `${def.label} of ${def.format(point.value)} is ${phrase(a.vsSector.tone)} the sector median (${def.format(point.sectorMedian)}) and ${phrase(a.vsHistory.tone)} its own 5-year median (${def.format(point.fiveYearMedian)}).`;
    return [{ tone: a.overall, strength, text }];
  });
  scored.sort((a, b) => b.strength - a.strength);
  return {
    pros: scored.filter((s) => s.tone === "good").slice(0, MAX_POINTS).map((s) => s.text),
    cons: scored.filter((s) => s.tone === "bad").slice(0, MAX_POINTS).map((s) => s.text),
  };
}

/* --------------------------------- Verdict --------------------------------- */

export type VerdictLabel =
  | "Quality at Fair Value"
  | "Strong Business but Expensive"
  | "Value Trap Warning"
  | "Mixed";

export interface Check {
  label: string;
  detail: string;
  passed: boolean;
}

export interface Verdict {
  label: VerdictLabel;
  qualityScore: number;
  qualityMax: number;
  valuationScore: number;
  valuationMax: number;
  quality: Check[];
  valuation: Check[];
  pledgeFlag: boolean;
  reason: string;
}

export const VERDICT_RULES: { label: VerdictLabel; rule: string }[] = [
  { label: "Quality at Fair Value", rule: "Quality 4–5, valuation 2–4, and pledge at or below 5%." },
  { label: "Strong Business but Expensive", rule: "Quality 4–5, valuation 0–1, and pledge at or below 5%." },
  { label: "Value Trap Warning", rule: "Valuation 3–4 (looks cheap) with quality 0–2 or pledge above 5%." },
  { label: "Mixed", rule: "Anything else." },
];

export function computeVerdict(stock: Stock): Verdict {
  const quality: Check[] = [];
  const valuation: Check[] = [];

  const atLeast = (list: Check[], key: MetricKey, min: number) => {
    const p = stock.metrics[key];
    if (!p) return;
    const def = METRICS[key];
    list.push({ label: `${def.label} at least ${def.format(min)}`, detail: def.format(p.value), passed: p.value >= min });
  };
  const atMost = (list: Check[], key: MetricKey, max: number) => {
    const p = stock.metrics[key];
    if (!p) return;
    const def = METRICS[key];
    list.push({ label: `${def.label} at most ${def.format(max)}`, detail: def.format(p.value), passed: p.value <= max });
  };
  const notAbove = (key: MetricKey, bench: "sectorMedian" | "fiveYearMedian") => {
    const p = stock.metrics[key];
    if (!p) return;
    const def = METRICS[key];
    const name = bench === "sectorMedian" ? "sector median" : "own 5-year median";
    valuation.push({
      label: `${def.label} no more than 5% above ${name}`,
      detail: `${def.format(p.value)} vs ${def.format(p[bench])}`,
      passed: p.value <= p[bench] * (1 + NEUTRAL_BAND) + 1e-9,
    });
  };

  atLeast(quality, "roe", 15);
  if (stock.isBank) {
    atLeast(quality, "roa", 1.2);
    atLeast(quality, "profitCagr5", 10);
    atMost(quality, "nnpa", 1);
    atLeast(quality, "car", 15);
  } else {
    atLeast(quality, "roce", 15);
    atLeast(quality, "profitCagr5", 10);
    atMost(quality, "debtEquity", 1);
    atLeast(quality, "cfoEbitda", 70);
  }

  notAbove("pe", "sectorMedian");
  notAbove("pe", "fiveYearMedian");
  atMost(valuation, "peg", 1.5);
  notAbove(stock.isBank ? "pb" : "evEbitda", "sectorMedian");

  const qualityScore = quality.filter((c) => c.passed).length;
  const valuationScore = valuation.filter((c) => c.passed).length;
  const pledgeFlag = (stock.metrics.pledge?.value ?? 0) > PLEDGE_RED_FLAG;

  let label: VerdictLabel = "Mixed";
  if (!pledgeFlag && qualityScore >= 4 && valuationScore >= 2) label = "Quality at Fair Value";
  else if (!pledgeFlag && qualityScore >= 4) label = "Strong Business but Expensive";
  else if (valuationScore >= 3 && (qualityScore <= 2 || pledgeFlag)) label = "Value Trap Warning";

  const reason = `Quality ${qualityScore}/${quality.length}, valuation ${valuationScore}/${valuation.length}${pledgeFlag ? `, pledge above ${PLEDGE_RED_FLAG}%` : ""}.`;

  return {
    label,
    qualityScore,
    qualityMax: quality.length,
    valuationScore,
    valuationMax: valuation.length,
    quality,
    valuation,
    pledgeFlag,
    reason,
  };
}

/* ---------------------------------- Peers ---------------------------------- */

export interface PeerColumn {
  key: PeerMetricKey;
  label: string;
  /** Which direction is "best"; omitted for size/price columns that have no best. */
  better?: Better;
  format: (value: number) => string;
}

const crore = (v: number) =>
  v >= 100_000 ? `${(v / 100_000).toFixed(2)} L cr` : `${v.toLocaleString("en-IN")} cr`;
const price = (v: number) => `₹${v.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const COL: Record<PeerMetricKey, PeerColumn> = {
  marketCapCr: { key: "marketCapCr", label: "Market cap", format: crore },
  price: { key: "price", label: "Price", format: price },
  pe: { key: "pe", label: "P/E", better: "lower", format: times },
  peg: { key: "peg", label: "PEG", better: "lower", format: ratio },
  pb: { key: "pb", label: "P/B", better: "lower", format: times },
  roe: { key: "roe", label: "ROE", better: "higher", format: pct },
  roce: { key: "roce", label: "ROCE", better: "higher", format: pct },
  roa: { key: "roa", label: "ROA", better: "higher", format: pct },
  nim: { key: "nim", label: "NIM", better: "higher", format: pct },
  gnpa: { key: "gnpa", label: "Gross NPA", better: "lower", format: pct },
  debtEquity: { key: "debtEquity", label: "D/E", better: "lower", format: ratio },
  growth3: { key: "growth3", label: "3Y growth", better: "higher", format: pct },
  opm: { key: "opm", label: "OPM", better: "higher", format: pct },
};

export function peerColumns(isBank: boolean): PeerColumn[] {
  const keys: PeerMetricKey[] = isBank
    ? ["marketCapCr", "price", "pe", "peg", "pb", "roe", "roa", "nim", "gnpa", "growth3"]
    : ["marketCapCr", "price", "pe", "peg", "roe", "roce", "debtEquity", "growth3", "opm"];
  return keys.map((k) => COL[k]);
}

/** Best value in a column, or null when the column has no "best" or no data. */
export function bestInColumn(rows: PeerRow[], column: PeerColumn): number | null {
  if (!column.better) return null;
  const values = rows.map((r) => r[column.key]).filter((v): v is number => v !== null);
  if (values.length === 0) return null;
  return column.better === "lower" ? Math.min(...values) : Math.max(...values);
}

export const PEER_VERDICT_RULE =
  "Rule: rank the stock on P/E (cheapest first) and ROE (highest first) within the group, then count the columns where it has the best value.";

export function peerVerdict(rows: PeerRow[], ticker: string, isBank: boolean): string {
  const self = rows.find((r) => r.ticker === ticker);
  if (!self || self.pe === null || self.roe === null) return "Not enough data to compare this stock with its peers.";
  const n = rows.length;
  const selfPe = self.pe;
  const selfRoe = self.roe;
  const peRank = 1 + rows.filter((r) => r.pe !== null && r.pe < selfPe).length;
  const roeRank = 1 + rows.filter((r) => r.roe !== null && r.roe > selfRoe).length;

  const scored = peerColumns(isBank).filter((c) => c.better);
  const wins = scored.filter((c) => self[c.key] !== null && self[c.key] === bestInColumn(rows, c));

  let lead: string;
  if (peRank === 1 && roeRank <= 2) {
    lead = `${ticker} is the cheapest of the group on P/E and ranks #${roeRank} of ${n} on ROE, so it screens as the better-value pick here.`;
  } else if (peRank === 1 && roeRank === n) {
    lead = `${ticker} is the cheapest of the group on P/E but also has the weakest ROE, so the discount reflects weaker returns.`;
  } else if (peRank === n && roeRank === 1) {
    lead = `${ticker} has the highest P/E of the group and also the best ROE: a premium price for the strongest returns.`;
  } else if (peRank === n) {
    lead = `${ticker} has the highest P/E of the group without leading on ROE (#${roeRank} of ${n}), so peers offer more return for a lower price.`;
  } else {
    lead = `${ticker} sits mid-pack: #${peRank} of ${n} on P/E (cheapest first) and #${roeRank} of ${n} on ROE.`;
  }
  const tail =
    wins.length === 0
      ? "It does not have the best value in any column."
      : `It has the best value in ${wins.length} of ${scored.length} columns (${wins.map((c) => c.label).join(", ")}).`;
  return `${lead} ${tail}`;
}

/* --------------------------------- Brokers --------------------------------- */

export interface BrokerView extends BrokerCall {
  upsidePct: number;
  ageDays: number;
  stale: boolean;
}

export function viewBrokerCall(call: BrokerCall, currentPrice: number, asOf: string): BrokerView {
  const ageDays = daysBetween(call.date, asOf);
  return {
    ...call,
    upsidePct: (call.target / currentPrice - 1) * 100,
    ageDays,
    stale: ageDays > STALE_CALL_DAYS,
  };
}
