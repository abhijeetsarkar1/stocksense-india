/**
 * Rule-based analysis: persona-aware metric grading, expanded acronym/formula tooltips,
 * 5Y forecast haircuts, pros/cons, and verdicts.
 * Pure functions over the shapes exported by stock-data.ts.
 */
import { daysBetween } from "./format";
import type {
  BrokerCall,
  FinancialStatements,
  MetricKey,
  MetricPoint,
  PeerMetricKey,
  PeerRow,
  StatementTable,
  Stock,
} from "./stock-data";

export type Tone = "good" | "bad" | "neutral";
export type Grade = "emerald" | "amber" | "orange" | "red";
export type Direction = "up" | "down" | "flat";
export type Better = "higher" | "lower";

/**
 * Red (left) = prudent / defensive
 * Amber (middle) = balanced / GARP
 * Green (right) = aggressive / growth-first
 */
export type InvestorPersona = "prudent" | "balanced" | "aggressive";

export interface PersonaConfig {
  id: InvestorPersona;
  label: string;
  shortLabel: string;
  sliderStop: 0 | 1 | 2;
  colorClass: string;
  badgeClass: string;
  summary: string;
  /** Margin-of-safety hurdle shift applied to benchmarks (+ = stricter, - = more lenient). */
  valuationHurdleShift: number;
  qualityHurdleShift: number;
  maxDebtEquity: number;
  maxPledgePct: number;
  /** Forecast multipliers applied to historical 5Y CAGR & margins. */
  revGrowthMultiplier: number;
  opmOffsetPts: number;
  exitPeMultiplier: number;
}

export const PERSONAS: Record<InvestorPersona, PersonaConfig> = {
  prudent: {
    id: "prudent",
    label: "Prudent (Defensive)",
    shortLabel: "Prudent",
    sliderStop: 0,
    colorClass: "bg-negative text-white",
    badgeClass: "border-negative/30 bg-negative-soft text-negative",
    summary: "Capital safety first. Demands a wide valuation discount, low debt, and applies a 30% haircut to historical growth.",
    valuationHurdleShift: 0.15, // Must be >=15% cheaper than benchmark to earn Emerald
    qualityHurdleShift: 0.10,   // Must beat benchmark by >=10% to earn Emerald
    maxDebtEquity: 0.5,
    maxPledgePct: 2,
    revGrowthMultiplier: 0.70,  // e.g., 10% historical -> 7.0% forecast
    opmOffsetPts: -1.5,         // Models margin compression
    exitPeMultiplier: 0.80,     // Models 20% multiple contraction
  },
  balanced: {
    id: "balanced",
    label: "Balanced (Moderate)",
    shortLabel: "Balanced",
    sliderStop: 1,
    colorClass: "bg-warning text-white",
    badgeClass: "border-warning-border bg-warning-soft text-warning",
    summary: "Steady-state GARP approach. Uses sector and 5-year medians as fair value and projects historical 5Y averages.",
    valuationHurdleShift: 0.05,
    qualityHurdleShift: 0.05,
    maxDebtEquity: 1.0,
    maxPledgePct: 5,
    revGrowthMultiplier: 1.00,
    opmOffsetPts: 0,
    exitPeMultiplier: 1.00,
  },
  aggressive: {
    id: "aggressive",
    label: "Aggressive (Growth-First)",
    shortLabel: "Aggressive",
    sliderStop: 2,
    colorClass: "bg-positive text-white",
    badgeClass: "border-positive/30 bg-positive-soft text-positive",
    summary: "High risk appetite. Tolerates richer P/E multiples for fast compounders and models operating leverage upside.",
    valuationHurdleShift: -0.12, // Allows up to 12% valuation premium if quality/growth holds
    qualityHurdleShift: 0.0,
    maxDebtEquity: 1.75,
    maxPledgePct: 5,
    revGrowthMultiplier: 1.15,   // e.g., 10% historical -> 11.5% forecast
    opmOffsetPts: 1.0,           // Models +100 bps margin expansion
    exitPeMultiplier: 1.10,      // Models 10% multiple expansion
  },
};

/** Within ±5% of a benchmark counts as "in line" (grey/amber). */
export const NEUTRAL_BAND = 0.05;
/** Promoter pledge above this is always red. */
export const PLEDGE_RED_FLAG = 5;
/** Broker calls older than this many days get a warning. */
export const STALE_CALL_DAYS = 30;

export interface Comparison {
  tone: Tone;
  direction: Direction;
  diffPct: number | null;
  benchmark: number;
}

export function compareToBenchmark(value: number, benchmark: number, better: Better, hurdle = NEUTRAL_BAND): Comparison {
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
  if (Math.abs(diff) <= Math.abs(hurdle) + 1e-9) {
    return { tone: "neutral", direction: diff > 0.01 ? "up" : diff < -0.01 ? "down" : "flat", diffPct: diff * 100, benchmark };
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
const pct2 = (v: number) => `${v.toFixed(2)}%`;
const ratio = (v: number) => v.toFixed(2);
const rs = (v: number) => `₹${v.toFixed(2)}`;
const signed = (v: number) => `${v >= 0 ? "+" : "−"}${Math.abs(v).toFixed(1)}`;
const grown = (rate: number, years: number) => `₹${(100 * (1 + rate / 100) ** years).toFixed(0)}`;

export type MetricCategory = "valuation" | "quality" | "growth" | "safety";

export interface MetricDef {
  key: MetricKey;
  label: string;
  /** Full spelled-out name shown in hover tooltip so beginners never guess acronyms. */
  fullName: string;
  /** Plain formula shown in hover tooltip. */
  formula: string;
  category: MetricCategory;
  better: Better;
  format: (value: number) => string;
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
    fullName: "Price-to-Earnings Ratio (Trailing 12 Months)",
    formula: "Current Share Price ÷ Earnings Per Share (EPS)",
    category: "valuation",
    better: "lower",
    format: times,
    explain: (v) => `At a P/E of ${times(v)}, you are paying ${rs(v)} today for every ₹1 of annual profit the company earns.`,
    ruleOfThumb: "Lower is cheaper, but always compare against sector peers and the company's own 5-year median.",
  },
  forwardPe: {
    key: "forwardPe",
    label: "Forward P/E",
    fullName: "Forward Price-to-Earnings Ratio (1-Year Est.)",
    formula: "Current Share Price ÷ Estimated Next-Year EPS",
    category: "valuation",
    better: "lower",
    format: times,
    explain: (v) => `At a forward P/E of ${times(v)}, you pay ${rs(v)} for every ₹1 of profit expected over the next 12 months.`,
    ruleOfThumb: "When Forward P/E is lower than Trailing P/E, analysts expect profits to grow.",
  },
  peg: {
    key: "peg",
    label: "PEG",
    fullName: "Price / Earnings-to-Growth Ratio",
    formula: "P/E Ratio ÷ Annual EPS Growth Rate (%)",
    category: "valuation",
    better: "lower",
    format: ratio,
    explain: (v) => `A PEG of ${ratio(v)} means the P/E multiple is ${ratio(v)} times the company's annual profit growth rate.`,
    ruleOfThumb: "Below 1.0 suggests growth is reasonably priced; above 2.0 means you are paying heavily for future growth.",
  },
  evEbitda: {
    key: "evEbitda",
    label: "EV/EBITDA",
    fullName: "Enterprise Value to Operating Profit (EBITDA)",
    formula: "(Market Cap + Total Debt − Cash) ÷ EBITDA",
    category: "valuation",
    better: "lower",
    format: times,
    explain: (v) => `At ${times(v)} EV/EBITDA, acquiring the entire business (including its debt) equals ${v.toFixed(1)} years of operating cash earnings.`,
    ruleOfThumb: "Under 10x is moderate; useful for comparing companies with very different debt loads.",
  },
  pb: {
    key: "pb",
    label: "P/B",
    fullName: "Price-to-Book Value Ratio",
    formula: "Current Share Price ÷ Book Value Per Share",
    category: "valuation",
    better: "lower",
    format: times,
    explain: (v) => `At a P/B of ${times(v)}, you pay ${rs(v)} for every ₹1 of net accounting assets (assets minus liabilities).`,
    ruleOfThumb: "Crucial for banks and asset-heavy industries; a high P/B requires a high ROE to justify it.",
  },
  divYield: {
    key: "divYield",
    label: "Dividend yield",
    fullName: "Annual Dividend Yield (%)",
    formula: "(Annual Dividend Per Share ÷ Share Price) × 100",
    category: "valuation",
    better: "higher",
    format: pct,
    explain: (v) => `A ${pct(v)} yield pays roughly ₹${(v * 100).toFixed(0)} a year in cash dividends on every ₹10,000 invested.`,
    ruleOfThumb: "Above 2% adds steady cash income; check payout safety if yield spikes because the share price crashed.",
  },
  roe: {
    key: "roe",
    label: "ROE",
    fullName: "Return on Equity",
    formula: "(Net Profit ÷ Shareholders' Equity) × 100",
    category: "quality",
    better: "higher",
    format: pct,
    explain: (v) => `An ROE of ${pct(v)} means the business generates ${rs(v)} of net profit per year on every ₹100 of shareholders' money.`,
    ruleOfThumb: "Above 15% sustained over 5+ years signals a strong competitive moat.",
  },
  roce: {
    key: "roce",
    label: "ROCE",
    fullName: "Return on Capital Employed",
    formula: "(Operating Profit [EBIT] ÷ [Total Equity + Debt]) × 100",
    category: "quality",
    better: "higher",
    format: pct,
    explain: (v) => `An ROCE of ${pct(v)} means the company earns ${rs(v)} of operating profit on every ₹100 of total capital (equity + debt) invested.`,
    ruleOfThumb: "Above 15%—and comfortably above bank borrowing rates (~8–9%)—shows disciplined capital allocation.",
  },
  opm: {
    key: "opm",
    label: "OPM",
    fullName: "Operating Profit Margin",
    formula: "(Operating Profit [EBITDA] ÷ Revenue) × 100",
    category: "quality",
    better: "higher",
    format: pct,
    explain: (v) => `An operating margin of ${pct(v)} means ${rs(v)} out of every ₹100 of sales remains after direct operating costs.`,
    ruleOfThumb: "Stable or expanding OPM indicates pricing power over customers and suppliers.",
  },
  netMargin: {
    key: "netMargin",
    label: "Net margin",
    fullName: "Net Profit Margin (PAT Margin)",
    formula: "(Profit After Tax ÷ Total Revenue) × 100",
    category: "quality",
    better: "higher",
    format: pct,
    explain: (v) => `A net margin of ${pct(v)} means ${rs(v)} of every ₹100 of revenue reaches the bottom line after interest and taxes.`,
    ruleOfThumb: "Compare within the same sector; consistency across cycles matters more than one peak year.",
  },
  revCagr3: {
    key: "revCagr3",
    label: "3Y revenue CAGR",
    fullName: "3-Year Compound Annual Revenue Growth Rate",
    formula: "[(Revenue Today ÷ Revenue 3Y Ago)^(1/3) − 1] × 100",
    category: "growth",
    better: "higher",
    format: pct2,
    explain: (v) => `Sales compounded at ${pct2(v)} annually over 3 years—turning every ₹100 of revenue into ${grown(v, 3)}.`,
    ruleOfThumb: "Above 10–12% a year is healthy top-line expansion for an established Indian large-cap.",
  },
  revCagr5: {
    key: "revCagr5",
    label: "5Y revenue CAGR",
    fullName: "5-Year Compound Annual Revenue Growth Rate",
    formula: "[(Revenue Today ÷ Revenue 5Y Ago)^(1/5) − 1] × 100",
    category: "growth",
    better: "higher",
    format: pct2,
    explain: (v) => `Sales compounded at ${pct2(v)} annually over 5 years—turning every ₹100 of revenue into ${grown(v, 5)}.`,
    ruleOfThumb: "Smooths out single-year booms or slowdowns to show true multi-year demand.",
  },
  profitCagr3: {
    key: "profitCagr3",
    label: "3Y profit CAGR",
    fullName: "3-Year Compound Annual Net Profit Growth Rate",
    formula: "[(Net Profit Today ÷ Net Profit 3Y Ago)^(1/3) − 1] × 100",
    category: "growth",
    better: "higher",
    format: pct2,
    explain: (v) => `Net profit compounded at ${pct2(v)} annually over 3 years—turning every ₹100 of profit into ${grown(v, 3)}.`,
    ruleOfThumb: "When Profit CAGR outpaces Revenue CAGR, the company is gaining operating efficiency.",
  },
  profitCagr5: {
    key: "profitCagr5",
    label: "5Y profit CAGR",
    fullName: "5-Year Compound Annual Net Profit Growth Rate",
    formula: "[(Net Profit Today ÷ Net Profit 5Y Ago)^(1/5) − 1] × 100",
    category: "growth",
    better: "higher",
    format: pct2,
    explain: (v) => `Net profit compounded at ${pct2(v)} annually over 5 years—turning every ₹100 of profit into ${grown(v, 5)}.`,
    ruleOfThumb: "Sustained >12% 5Y profit CAGR is the primary engine behind long-term share price compounding.",
  },
  cfoEbitda: {
    key: "cfoEbitda",
    label: "Cash flow / EBITDA",
    fullName: "Operating Cash Flow to EBITDA Conversion Ratio",
    formula: "(Cash Flow from Operations ÷ EBITDA) × 100",
    category: "quality",
    better: "higher",
    format: (v) => `${v.toFixed(0)}%`,
    explain: (v) => `₹${v.toFixed(0)} of every ₹100 of reported operating profit (EBITDA) actually arrived in the bank as cash.`,
    ruleOfThumb: "Above 70% confirms profits are real cash rather than unpaid customer receivables.",
  },
  debtEquity: {
    key: "debtEquity",
    label: "Debt / Equity",
    fullName: "Total Debt-to-Shareholders' Equity Ratio",
    formula: "Total Borrowings ÷ Shareholders' Equity",
    category: "safety",
    better: "lower",
    format: ratio,
    explain: (v) => `A Debt/Equity of ${ratio(v)} means the company carries ${rs(v)} of debt for every ₹1 of shareholder equity.`,
    ruleOfThumb: "Under 0.5x is fortress-like; above 1.0x increases vulnerability when interest rates rise or demand dips.",
  },
  interestCoverage: {
    key: "interestCoverage",
    label: "Interest coverage",
    fullName: "Interest Coverage Ratio (ICR)",
    formula: "Operating Profit (EBIT) ÷ Annual Interest Expense",
    category: "safety",
    better: "higher",
    format: times,
    explain: (v) => `Operating profit covers annual loan interest payments ${v.toFixed(1)} times over.`,
    ruleOfThumb: "Above 5x provides a wide safety cushion; below 2.5x means debt service eats heavily into earnings.",
  },
  promoter: {
    key: "promoter",
    label: "Promoter %",
    fullName: "Promoter & Founder Shareholding Percentage",
    formula: "(Shares Held by Promoters ÷ Total Shares) × 100",
    category: "safety",
    better: "higher",
    format: pct,
    explain: (v, s) =>
      v === 0
        ? `${s.name} is professionally managed with no single controlling promoter group.`
        : `Founders/promoters own ${pct(v)} of the company (${rs(v)} of every ₹100 of equity).`,
    ruleOfThumb: "Stable or rising promoter ownership above 45–50% aligns management with minority shareholders.",
  },
  pledge: {
    key: "pledge",
    label: "Pledge %",
    fullName: "Promoter Pledged Shares Percentage",
    formula: "(Promoter Shares Pledged as Loan Collateral ÷ Total Promoter Shares) × 100",
    category: "safety",
    better: "lower",
    format: pct,
    explain: (v) =>
      v === 0
        ? "Zero promoter shares are mortgaged as collateral for personal or group loans."
        : `${pct(v)} of promoter shares are pledged as loan collateral.`,
    ruleOfThumb: `Anything above ${PLEDGE_RED_FLAG}% is a major red flag: lenders can dump pledged shares in a falling market.`,
  },
  instHolding: {
    key: "instHolding",
    label: "FII / DII trend",
    fullName: "Institutional Ownership (Foreign & Domestic Funds)",
    formula: "FII Holding % + DII (Mutual Funds / Insurance) Holding %",
    category: "safety",
    better: "higher",
    format: pct,
    explain: (v, s) =>
      `Foreign (FII) and domestic (DII) institutions hold ${pct(v)} combined. Over 4 quarters, FII shifted ${signed(holdingChange(s.holding.fii))} pts and DII shifted ${signed(holdingChange(s.holding.dii))} pts.`,
    ruleOfThumb: "Steady DII/FII accumulation reflects institutional due diligence and liquidity support.",
  },
  roa: {
    key: "roa",
    label: "ROA",
    fullName: "Return on Assets (Banking Efficiency)",
    formula: "(Net Profit ÷ Total Bank Assets) × 100",
    category: "quality",
    better: "higher",
    format: pct,
    explain: (v) => `An ROA of ${pct(v)} means the bank earns ${rs(v)} of profit per year for every ₹100 of loans and assets on its balance sheet.`,
    ruleOfThumb: "Above 1.0% is solid for an Indian bank; above 1.5% is top-tier.",
  },
  nim: {
    key: "nim",
    label: "NIM",
    fullName: "Net Interest Margin",
    formula: "[(Interest Earned − Interest Paid on Deposits) ÷ Average Earning Assets] × 100",
    category: "quality",
    better: "higher",
    format: pct,
    explain: (v) => `A NIM of ${pct(v)} means the bank keeps ${rs(v)} in net spread on every ₹100 lent after paying depositors.`,
    ruleOfThumb: "Above 3.2% indicates strong low-cost deposit franchise (CASA) and pricing discipline.",
  },
  gnpa: {
    key: "gnpa",
    label: "Gross NPA",
    fullName: "Gross Non-Performing Assets Ratio",
    formula: "(Total Bad Loans >90 Days Overdue ÷ Total Advances) × 100",
    category: "safety",
    better: "lower",
    format: pct,
    explain: (v) => `${rs(v)} out of every ₹100 lent is overdue by more than 90 days before accounting for provisions.`,
    ruleOfThumb: "Below 2.0% indicates clean underwriting and disciplined borrower selection.",
  },
  nnpa: {
    key: "nnpa",
    label: "Net NPA",
    fullName: "Net Non-Performing Assets Ratio",
    formula: "[(Gross NPAs − Loan Loss Provisions) ÷ Net Advances] × 100",
    category: "safety",
    better: "lower",
    format: pct,
    explain: (v) => `After subtracting cash buffers already set aside for bad loans, ${rs(v)} of every ₹100 lent remains unprovisioned risk.`,
    ruleOfThumb: "Below 0.6–1.0% means the bank has already absorbed potential credit shocks.",
  },
  car: {
    key: "car",
    label: "Capital adequacy",
    fullName: "Capital Adequacy Ratio (CRAR / Basel III)",
    formula: "[(Tier 1 Capital + Tier 2 Capital) ÷ Risk-Weighted Assets] × 100",
    category: "safety",
    better: "higher",
    format: pct,
    explain: (v) => `The bank holds ${rs(v)} of its own capital buffer for every ₹100 of risk-weighted loans.`,
    ruleOfThumb: "RBI mandates ~11.5%; above 15% gives ample fuel for future loan growth without dilution.",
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
  grade: Grade;
  pledgeAlert: boolean;
  personaRationale: string;
}

export function assessMetric(def: MetricDef, point: MetricPoint, persona: InvestorPersona = "balanced"): Assessment {
  const cfg = PERSONAS[persona];
  const hurdle = def.category === "valuation" ? cfg.valuationHurdleShift : cfg.qualityHurdleShift;

  // Apply persona-shifted benchmark target for valuation/quality hurdle
  const adjustBenchmark = (bench: number) => {
    if (def.better === "lower") {
      // In prudent mode (hurdle = +0.15), target is 15% LOWER than raw median to earn green
      return bench * (1 - hurdle);
    }
    // In prudent mode (hurdle = +0.10), target is 10% HIGHER than raw median to earn green
    return bench * (1 + hurdle);
  };

  const vsSector = compareToBenchmark(point.value, adjustBenchmark(point.sectorMedian), def.better, NEUTRAL_BAND);
  const vsHistory = compareToBenchmark(point.value, adjustBenchmark(point.fiveYearMedian), def.better, NEUTRAL_BAND);

  // Raw (unshifted) comparison against industry standard so we can tell a Prudent user
  // when an Orange badge is still completely fine by industry norms.
  const rawVsSector = compareToBenchmark(point.value, point.sectorMedian, def.better, NEUTRAL_BAND);

  if (def.key === "pledge" && point.value > cfg.maxPledgePct) {
    return {
      vsSector: { ...vsSector, tone: "bad" },
      vsHistory: { ...vsHistory, tone: "bad" },
      overall: "bad",
      grade: "red",
      pledgeAlert: point.value > PLEDGE_RED_FLAG,
      personaRationale: `In ${cfg.shortLabel} mode, promoter pledging above ${cfg.maxPledgePct}% triggers an automatic Red risk flag.`,
    };
  }

  if (def.key === "debtEquity" && point.value > cfg.maxDebtEquity) {
    return {
      vsSector: { ...vsSector, tone: "bad" },
      vsHistory: { ...vsHistory, tone: "bad" },
      overall: "bad",
      grade: persona === "prudent" && point.value <= 1.0 ? "orange" : "red",
      pledgeAlert: false,
      personaRationale:
        persona === "prudent" && point.value <= 1.0
          ? `Debt/Equity of ${point.value.toFixed(2)}x is manageable by industry standards, but marked Orange because Prudent mode prefers ≤ ${cfg.maxDebtEquity}x.`
          : `Debt/Equity of ${point.value.toFixed(2)}x exceeds the ${cfg.shortLabel} comfort limit of ${cfg.maxDebtEquity}x.`,
    };
  }

  if (point.neutralReason) {
    return {
      vsSector: { ...vsSector, tone: "neutral", direction: "flat" },
      vsHistory: { ...vsHistory, tone: "neutral", direction: "flat" },
      overall: "neutral",
      grade: "amber",
      pledgeAlert: false,
      personaRationale: point.neutralReason,
    };
  }

  const sectorEdge = def.better === "lower"
    ? (adjustBenchmark(point.sectorMedian) - point.value) / Math.max(Math.abs(point.sectorMedian), 0.01)
    : (point.value - adjustBenchmark(point.sectorMedian)) / Math.max(Math.abs(point.sectorMedian), 0.01);
  const histEdge = def.better === "lower"
    ? (adjustBenchmark(point.fiveYearMedian) - point.value) / Math.max(Math.abs(point.fiveYearMedian), 0.01)
    : (point.value - adjustBenchmark(point.fiveYearMedian)) / Math.max(Math.abs(point.fiveYearMedian), 0.01);

  const combinedEdge = 0.6 * sectorEdge + 0.4 * histEdge;

  let grade: Grade;
  let overall: Tone;
  let personaRationale: string;

  if (combinedEdge >= 0.08) {
    grade = "emerald";
    overall = "good";
    personaRationale =
      persona === "prudent"
        ? `Stands out as Emerald even under strict Prudent filters—offers a genuine margin of safety vs. both peers and 5Y history.`
        : `Rated Emerald in ${cfg.shortLabel} mode: beats adjusted sector and 5-year benchmarks cleanly.`;
  } else if (combinedEdge >= -0.06) {
    grade = "amber";
    overall = "neutral";
    personaRationale = `Rated Amber (Fair / In Line) for a ${cfg.shortLabel} outlook—tracks close to expected benchmarks.`;
  } else if (combinedEdge >= -0.22) {
    grade = "orange";
    overall = "bad";
    personaRationale =
      persona === "prudent" && rawVsSector.tone !== "bad"
        ? `Marked Orange because Prudent mode demands a steep safety discount—however, this number is still fair by standard industry norms.`
        : `Rated Orange (Caution) in ${cfg.shortLabel} mode: trails the adjusted benchmark and warrants a closer look.`;
  } else {
    grade = "red";
    overall = "bad";
    personaRationale = `Rated Red in ${cfg.shortLabel} mode: falls well short of safety and valuation thresholds.`;
  }

  return {
    vsSector,
    vsHistory,
    overall,
    grade,
    pledgeAlert: false,
    personaRationale,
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

function findStatementRow(table: StatementTable | undefined, pattern: RegExp): number[] {
  if (!table?.rows.length) return [];
  const row = table.rows.find((r) => pattern.test(r.label));
  if (!row) return [];
  return row.values.filter((v): v is number => v !== null && Number.isFinite(v));
}

const fmtCr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")} Cr`;

/**
 * Extracts deterministic, data-backed Pros and Cons from Quarterly Results,
 * Annual Profit & Loss, Balance Sheet, and Cash Flow statements.
 */
export function analyzeFinancialStatements(statements?: FinancialStatements): ProsCons {
  if (!statements) return { pros: [], cons: [] };
  const pros: string[] = [];
  const cons: string[] = [];

  // 1. Quarterly Results: YoY Net Profit momentum
  const qNetProfit = findStatementRow(statements.quarterly, /^net profit/i);
  if (qNetProfit.length >= 2) {
    const latest = qNetProfit[qNetProfit.length - 1]!;
    const priorIdx = qNetProfit.length >= 5 ? qNetProfit.length - 5 : 0;
    const prior = qNetProfit[priorIdx]!;
    if (prior > 0) {
      const yoyPct = ((latest - prior) / prior) * 100;
      if (yoyPct >= 12 && latest > 0) {
        pros.push(
          `Quarterly P&L: Latest quarter net profit grew +${yoyPct.toFixed(2)}% YoY (${fmtCr(latest)} vs ${fmtCr(prior)}), reinforcing near-term earnings momentum.`,
        );
      } else if (yoyPct <= -10) {
        cons.push(
          `Quarterly P&L: Latest quarter net profit slipped ${yoyPct.toFixed(2)}% YoY (${fmtCr(latest)} vs ${fmtCr(prior)}), which can weigh on short-term market sentiment.`,
        );
      }
    } else if (latest < 0) {
      cons.push(
        `Quarterly P&L: Company posted a net loss of ${fmtCr(latest)} in the latest quarter—watch for a swing back to sustained profitability.`,
      );
    }
  }

  // 2. Annual Profit & Loss: Multi-year revenue & OPM trend
  const annSales = findStatementRow(statements.profitLoss, /^(sales|revenue)/i);
  if (annSales.length >= 3) {
    const first = annSales[0]!;
    const prev = annSales[annSales.length - 2]!;
    const latest = annSales[annSales.length - 1]!;
    if (first > 0) {
      const totalChg = ((latest - first) / first) * 100;
      if (totalChg >= 25 && latest >= prev) {
        pros.push(
          `Annual P&L: Revenue expanded steadily from ${fmtCr(first)} to ${fmtCr(latest)} (+${totalChg.toFixed(2)}%), confirming durable top-line demand.`,
        );
      } else if (totalChg <= -5) {
        cons.push(
          `Annual P&L: Annual revenue contracted from ${fmtCr(first)} to ${fmtCr(latest)} (${totalChg.toFixed(2)}%), signaling demand or market-share pressure.`,
        );
      }
    }
  }

  const annOpm = findStatementRow(statements.profitLoss, /^(opm|financing margin)/i);
  if (annOpm.length >= 3) {
    const first = annOpm[0]!;
    const latest = annOpm[annOpm.length - 1]!;
    const delta = latest - first;
    if (delta >= 1.5 && latest > 0) {
      pros.push(
        `Annual P&L: Operating margin widened from ${first.toFixed(2)}% to ${latest.toFixed(2)}%, pointing to better pricing power or operating leverage.`,
      );
    } else if (delta <= -2.0) {
      cons.push(
        `Annual P&L: Operating margin narrowed from ${first.toFixed(2)}% to ${latest.toFixed(2)}%, indicating cost inflation or tougher competition.`,
      );
    }
  }

  // 3. Balance Sheet: Borrowings vs Reserves trajectory
  const bsBorrowings = findStatementRow(statements.balanceSheet, /^borrowings/i);
  const bsReserves = findStatementRow(statements.balanceSheet, /^reserves/i);
  if (bsBorrowings.length >= 3 && bsReserves.length >= 3) {
    const firstDebt = bsBorrowings[0]!;
    const latestDebt = bsBorrowings[bsBorrowings.length - 1]!;
    const firstRes = bsReserves[0]!;
    const latestRes = bsReserves[bsReserves.length - 1]!;
    if (firstDebt > 0 && latestDebt <= firstDebt * 0.9 && latestRes > firstRes) {
      const cutPct = ((firstDebt - latestDebt) / firstDebt) * 100;
      pros.push(
        `Balance Sheet: Borrowings declined ${cutPct.toFixed(2)}% while reserves grew to ${fmtCr(latestRes)}, strengthening balance-sheet safety.`,
      );
    } else if (
      firstDebt > 0 &&
      latestDebt >= firstDebt * 1.4 &&
      latestRes > 0 &&
      latestDebt > latestRes * 0.35
    ) {
      const risePct = ((latestDebt - firstDebt) / firstDebt) * 100;
      cons.push(
        `Balance Sheet: Borrowings jumped +${risePct.toFixed(2)}% over recent years to ${fmtCr(latestDebt)}, increasing debt-servicing obligations.`,
      );
    }
  }

  // 4. Cash Flows: Operating Cash Flow consistency
  const cfOps = findStatementRow(statements.cashFlow, /cash from operating/i);
  const annNp = findStatementRow(statements.profitLoss, /^net profit/i);
  if (cfOps.length >= 3) {
    const latestCfo = cfOps[cfOps.length - 1]!;
    const allPositive = cfOps.every((v) => v > 0);
    const latestNp = annNp[annNp.length - 1];
    if (allPositive && (latestNp === undefined || latestNp <= 0 || latestCfo >= latestNp * 0.75)) {
      pros.push(
        `Cash Flows: Operating cash flow stayed positive in every reported year (latest ${fmtCr(latestCfo)}), confirming reported earnings convert to real cash.`,
      );
    } else if (latestCfo < 0) {
      cons.push(
        `Cash Flows: Operating cash flow turned negative (${fmtCr(latestCfo)}) in the latest year—check working-capital buildup or receivables.`,
      );
    }
  }

  return { pros: pros.slice(0, 3), cons: cons.slice(0, 3) };
}

export function buildProsCons(
  stock: Stock,
  persona: InvestorPersona = "balanced",
  statements?: FinancialStatements,
): ProsCons {
  const scored = metricsFor(stock).flatMap(({ def, point }) => {
    const a = assessMetric(def, point, persona);
    if (a.overall === "neutral") return [];
    const strength = a.pledgeAlert
      ? Number.POSITIVE_INFINITY
      : Math.abs(a.vsSector.diffPct ?? 100) + Math.abs(a.vsHistory.diffPct ?? 100);
    const text = a.pledgeAlert
      ? `${def.label} of ${def.format(point.value)} is above the ${PLEDGE_RED_FLAG}% red-flag line.`
      : `${def.label} of ${def.format(point.value)} is ${phrase(a.vsSector.tone)} the ${PERSONAS[persona].shortLabel.toLowerCase()} sector target (${def.format(point.sectorMedian)} raw) and ${phrase(a.vsHistory.tone)} its 5-year median (${def.format(point.fiveYearMedian)}).`;
    return [{ tone: a.overall, strength, text }];
  });
  scored.sort((a, b) => b.strength - a.strength);

  const stmtInsights = analyzeFinancialStatements(statements);
  const ratioPros = scored.filter((s) => s.tone === "good").map((s) => s.text);
  const ratioCons = scored.filter((s) => s.tone === "bad").map((s) => s.text);

  const stmtPros = stmtInsights.pros.slice(0, 2);
  const stmtCons = stmtInsights.cons.slice(0, 2);

  return {
    pros: [...ratioPros.slice(0, MAX_POINTS - stmtPros.length), ...stmtPros].slice(0, MAX_POINTS),
    cons: [...ratioCons.slice(0, MAX_POINTS - stmtCons.length), ...stmtCons].slice(0, MAX_POINTS),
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
  { label: "Quality at Fair Value", rule: "Quality 4–5, valuation 2–4, and pledge within persona limit." },
  { label: "Strong Business but Expensive", rule: "Quality 4–5, valuation 0–1, and pledge within persona limit." },
  { label: "Value Trap Warning", rule: "Valuation 3–4 (looks cheap) with quality 0–2 or high pledge." },
  { label: "Mixed", rule: "Anything else." },
];

export function computeVerdict(stock: Stock, persona: InvestorPersona = "balanced"): Verdict {
  const cfg = PERSONAS[persona];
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
    const cap = p[bench] * (1 - cfg.valuationHurdleShift + NEUTRAL_BAND);
    valuation.push({
      label: `${def.label} within ${cfg.shortLabel} cap vs ${name}`,
      detail: `${def.format(p.value)} vs ${def.format(cap)}`,
      passed: p.value <= cap + 1e-9,
    });
  };

  atLeast(quality, "roe", persona === "prudent" ? 16 : 15);
  if (stock.isBank) {
    atLeast(quality, "roa", 1.2);
    atLeast(quality, "profitCagr5", persona === "aggressive" ? 14 : 10);
    atMost(quality, "nnpa", persona === "prudent" ? 0.7 : 1.0);
    atLeast(quality, "car", 15);
  } else {
    atLeast(quality, "roce", persona === "prudent" ? 16 : 15);
    atLeast(quality, "profitCagr5", persona === "aggressive" ? 14 : 10);
    atMost(quality, "debtEquity", cfg.maxDebtEquity);
    atLeast(quality, "cfoEbitda", persona === "prudent" ? 75 : 70);
  }

  notAbove("pe", "sectorMedian");
  notAbove("pe", "fiveYearMedian");
  atMost(valuation, "peg", persona === "prudent" ? 1.2 : persona === "aggressive" ? 2.0 : 1.5);
  notAbove(stock.isBank ? "pb" : "evEbitda", "sectorMedian");

  const qualityScore = quality.filter((c) => c.passed).length;
  const valuationScore = valuation.filter((c) => c.passed).length;
  const pledgeFlag = (stock.metrics.pledge?.value ?? 0) > cfg.maxPledgePct;

  let label: VerdictLabel = "Mixed";
  if (!pledgeFlag && qualityScore >= 4 && valuationScore >= 2) label = "Quality at Fair Value";
  else if (!pledgeFlag && qualityScore >= 4) label = "Strong Business but Expensive";
  else if (valuationScore >= 3 && (qualityScore <= 2 || pledgeFlag)) label = "Value Trap Warning";

  const reason = `${cfg.shortLabel} view: quality ${qualityScore}/${quality.length}, valuation ${valuationScore}/${valuation.length}${pledgeFlag ? `, pledge above ${cfg.maxPledgePct}%` : ""}.`;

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
  growth3: { key: "growth3", label: "3Y growth", better: "higher", format: pct2 },
  opm: { key: "opm", label: "OPM", better: "higher", format: pct },
};

export function peerColumns(isBank: boolean): PeerColumn[] {
  const keys: PeerMetricKey[] = isBank
    ? ["marketCapCr", "price", "pe", "peg", "pb", "roe", "roa", "nim", "gnpa", "growth3"]
    : ["marketCapCr", "price", "pe", "peg", "roe", "roce", "debtEquity", "growth3", "opm"];
  return keys.map((k) => COL[k]);
}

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
    upsidePct: call.target > 0 && currentPrice > 0 ? (call.target / currentPrice - 1) * 100 : 0,
    ageDays,
    stale: ageDays > STALE_CALL_DAYS,
  };
}

export interface BrokerConsensusSummary {
  total: number;
  bullish: number;
  neutral: number;
  bearish: number;
  avgTarget: number | null;
  minTarget: number | null;
  maxTarget: number | null;
  avgUpsidePct: number | null;
  stanceLabel:
    | "Mostly Bullish"
    | "Moderately Positive"
    | "Mixed / Neutral"
    | "Cautious / Bearish"
    | "No Coverage";
}

/**
 * Summarizes bullish, neutral, and bearish brokerage/credit calls relative to currentPrice,
 * plus average equity target price and implied upside/downside.
 */
export function summarizeBrokerCalls(calls: BrokerCall[], currentPrice: number): BrokerConsensusSummary {
  if (!calls.length) {
    return {
      total: 0,
      bullish: 0,
      neutral: 0,
      bearish: 0,
      avgTarget: null,
      minTarget: null,
      maxTarget: null,
      avgUpsidePct: null,
      stanceLabel: "No Coverage",
    };
  }

  let bullish = 0;
  let neutral = 0;
  let bearish = 0;
  const targets: number[] = [];

  for (const c of calls) {
    if (c.target > 0) {
      targets.push(c.target);
      const upside = currentPrice > 0 ? ((c.target - currentPrice) / currentPrice) * 100 : 0;
      if (c.rating === "Sell" || upside <= -5) {
        bearish++;
      } else if ((c.rating === "Buy" || c.rating === "Accumulate") && upside > -2) {
        bullish++;
      } else {
        neutral++;
      }
    } else {
      // Credit rating agency view (no equity target price)
      if (c.rating === "Sell") bearish++;
      else if (c.rating === "Buy" || c.rating === "Accumulate") bullish++;
      else neutral++;
    }
  }

  const avgTarget = targets.length
    ? Math.round(targets.reduce((sum, t) => sum + t, 0) / targets.length)
    : null;
  const minTarget = targets.length ? Math.min(...targets) : null;
  const maxTarget = targets.length ? Math.max(...targets) : null;
  const avgUpsidePct =
    avgTarget !== null && currentPrice > 0
      ? Number((((avgTarget - currentPrice) / currentPrice) * 100).toFixed(1))
      : null;

  const bullRatio = bullish / calls.length;
  const bearRatio = bearish / calls.length;
  let stanceLabel: BrokerConsensusSummary["stanceLabel"] = "Mixed / Neutral";
  if (bullRatio >= 0.6) stanceLabel = "Mostly Bullish";
  else if (bearRatio >= 0.5) stanceLabel = "Cautious / Bearish";
  else if (bullish > bearish && bullRatio >= 0.4) stanceLabel = "Moderately Positive";

  return {
    total: calls.length,
    bullish,
    neutral,
    bearish,
    avgTarget,
    minTarget,
    maxTarget,
    avgUpsidePct,
    stanceLabel,
  };
}

/* -------------------------------------------------------------------------- */
/*  Corporate-Finance P&L Forecasting Engine (Indian B-School Methodology)    */
/* -------------------------------------------------------------------------- */

export type ForecastHorizon = 3 | 5;

export interface ScenarioDriverSpread {
  id: InvestorPersona;
  label: string;
  shortLabel: string;
  /** Basis-point adjustment applied to top-line revenue growth driver vs. Balanced base case. */
  revGrowthSpreadBps: number;
  /** Basis-point adjustment applied to target operating margin (OPM / Financing Margin) vs. Balanced. */
  opmSpreadBps: number;
  /** Plain-English financial rationale for this scenario's driver spread. */
  rationale: string;
}

/**
 * Explicit, auditable scenario driver spreads (in basis points) applied to model inputs —
 * never hardcoded rupee outputs.
 */
export const FORECAST_SCENARIO_SPREADS: Record<InvestorPersona, ScenarioDriverSpread> = {
  prudent: {
    id: "prudent",
    label: "Pessimistic (Bear Case)",
    shortLabel: "Pessimistic",
    revGrowthSpreadBps: -350, // -3.50% downside haircut for macro/demand slowdown
    opmSpreadBps: -175,       // -1.75% margin compression from input-cost pressure
    rationale: "Applies a -350 bps revenue growth haircut and -175 bps OPM compression to stress-test macro slowdown and cost inflation.",
  },
  balanced: {
    id: "balanced",
    label: "Balanced (Base Case)",
    shortLabel: "Balanced",
    revGrowthSpreadBps: 0,
    opmSpreadBps: 0,
    rationale: "Uses the blended 70/30 company-to-sector Year-1 growth fading toward sector median, with gradual OPM convergence.",
  },
  aggressive: {
    id: "aggressive",
    label: "Optimistic (Bull Case)",
    shortLabel: "Optimistic",
    revGrowthSpreadBps: 300,  // +3.00% upside spread for market-share gains
    opmSpreadBps: 125,        // +1.25% operating leverage expansion toward top-quartile peer OPM
    rationale: "Applies a +300 bps revenue growth spread and +125 bps operating leverage margin expansion for sustained share gains.",
  },
};

/** India corporate statutory effective tax rate under Section 115BAA (22% + 10% surcharge + 4% cess). */
export const INDIA_STATUTORY_TAX_RATE_PCT = 25.17;

export interface ForecastAssumptions {
  scenario: InvestorPersona;
  scenarioLabel: string;
  horizonYears: ForecastHorizon;
  basePeriod: string;
  isBankModel: boolean;
  /** Explicit scenario driver spreads in basis points. */
  revGrowthSpreadBps: number;
  opmSpreadBps: number;
  /** Company historical normalized revenue CAGR (%) used as starting anchor. */
  companyHistGrowthPct: number;
  /** Same-industry peer median revenue growth (%) used for mean reversion. */
  industryGrowthPct: number;
  /** Year-1 projected sales growth (%) fading smoothly to Year-N terminal growth (%). */
  year1GrowthPct: number;
  terminalGrowthPct: number;
  /** Operating margin (OPM / Financing Margin %) trajectory from base FY to Year-N. */
  baseOpmPct: number;
  industryOpmPct: number;
  targetOpmPct: number;
  /** Stable Depreciation & Amortization % of Revenue used in Percent-of-Sales model. */
  daToSalesPct: number;
  daSourceNote: string;
  /** Anchored annual interest expense (₹ Cr) for non-banks, or cost-of-funds % for banks. */
  anchoredInterestCr: number;
  interestAssumptionNote: string;
  /** Effective tax rate bounded [20%, 30%], anchored to India's Sec. 115BAA (25.17%) on positive EBT. */
  effectiveTaxRatePct: number;
  /** Implied projected Sales CAGR, Net Profit CAGR, and Year-N Net Profit Margin %. */
  projectedSalesCagrPct: number;
  projectedProfitCagrPct: number | null;
  targetNetMarginPct: number;
  methodologyNote: string;
  limitationsNote: string;
}

export interface ProfitLossForecastResult {
  /** Combined P&L table: last `historyCount` completed FYs + `horizonYears` forecasted `E` columns. */
  table: StatementTable;
  /** Index of the first forecasted column (`periods[forecastStartIndex]` ends with `E`). */
  forecastStartIndex: number;
  /** Quantitative driver assumptions exposed transparently to the user. */
  assumptions: ForecastAssumptions;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function medianValues(vals: number[]): number | null {
  const clean = vals.filter((v) => Number.isFinite(v)).sort((a, b) => a - b);
  if (!clean.length) return null;
  const mid = Math.floor(clean.length / 2);
  return clean.length % 2 === 1 ? clean[mid]! : (clean[mid - 1]! + clean[mid]!) / 2;
}

function cagr(start: number, end: number, years: number): number | null {
  if (years <= 0 || start <= 0 || end <= 0) return null;
  return (Math.pow(end / start, 1 / years) - 1) * 100;
}

function parseFiscalLabel(period: string): { month: string; year: number } {
  const clean = period.replace(/\s*\(S\)\s*/i, "").trim();
  const m = clean.match(/^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+(\d{4})$/i);
  if (m?.[1] && m[2]) {
    const mon = m[1][0]!.toUpperCase() + m[1].slice(1, 3).toLowerCase();
    return { month: mon, year: Number(m[2]) };
  }
  const yrOnly = clean.match(/(20\d{2})/);
  return { month: "Mar", year: yrOnly?.[1] ? Number(yrOnly[1]) : 2026 };
}

function sectorDaNormPct(stock: Stock): number {
  if (stock.isBank) return 1.2;
  const s = `${stock.sector} ${stock.industry ?? ""}`.toLowerCase();
  if (/(software|it|tech|services|consulting)/.test(s)) return 3.0;
  if (/(telecom|oil|energy|power|utility|metal|steel|cement|infra|auto)/.test(s)) return 5.5;
  if (/(fmcg|consumer|food|qsr|retail|pharma)/.test(s)) return 3.8;
  return 4.0;
}

/**
 * Projects a company's Profit & Loss statement over 3 or 5 fiscal years using B-school
 * corporate finance standards (Percent-of-Sales Pro Forma + Competitive Mean Reversion):
 *
 *  1. Top-Line Revenue: Anchors FY0 on latest annual revenue. Year-1 Balanced growth blends
 *     70% Company Historical Growth (3Y CAGR, winsorized) + 30% Industry Benchmark Growth,
 *     then linearly mean-reverts toward the sustainable Industry Benchmark by Year N.
 *  2. Operating Costs & EBITDA (Percent-of-Sales): Projects OPM % gradually toward the sector
 *     median, computing EBITDA = Revenue * OPM% and Operating Expenses = Revenue - EBITDA.
 *  3. Below-EBITDA Cascade:
 *     - D&A: Stable % of Revenue based on 3Y historical D&A-to-Sales (or sector norm fallback).
 *     - EBIT = EBITDA - D&A.
 *     - Interest: Held anchored to latest FY debt/interest burden (non-banks); for Banks/NBFCs,
 *       adapts top-line to Net Interest Income (NII = Revenue - Interest) + Other Income - Opex/Provisions.
 *     - EBT = EBIT + Other Income - Interest (non-banks).
 *     - Tax: Indian Sec. 115BAA (~25.17%) or trailing effective tax rate bounded in [20%, 30%] on positive EBT (0 if EBT <= 0).
 *     - PAT = EBT - Tax; Net Profit Margin % = (PAT / Revenue) * 100; EPS = PAT / Constant Diluted Shares.
 *  4. Scenario Toggles: Adjusts explicit bps spreads (Pessimistic: -350 bps rev / -175 bps OPM;
 *     Balanced: 0 / 0; Optimistic: +300 bps rev / +125 bps OPM) and recalculates the full cascade.
 */
export function forecastProfitAndLoss(
  profitLoss: StatementTable,
  stock: Stock,
  options?: {
    persona?: InvestorPersona | undefined;
    peers?: PeerRow[] | undefined;
    horizonYears?: ForecastHorizon | undefined;
    historyYears?: number | undefined;
  },
): ProfitLossForecastResult | null {
  const persona: InvestorPersona = options?.persona ?? "balanced";
  const horizonYears: ForecastHorizon = options?.horizonYears ?? 5;
  const historyYears = options?.historyYears ?? 5;
  const peers = options?.peers ?? [];
  const spread = FORECAST_SCENARIO_SPREADS[persona];

  if (!profitLoss.periods.length || !profitLoss.rows.length) return null;

  // Identify TTM column (used only as momentum cross-check, excluded from displayed FY columns)
  const ttmIndex = profitLoss.periods.findIndex((p) => /^ttm$/i.test(p.trim()));
  const fyIndices = profitLoss.periods
    .map((p, idx) => ({ p, idx }))
    .filter(({ p }) => !/^ttm$/i.test(p.trim()))
    .map(({ idx }) => idx);

  if (fyIndices.length < 2) return null;

  const lastFyIdx = fyIndices[fyIndices.length - 1]!;
  const visibleHistIndices = fyIndices.slice(-historyYears);

  const findRow = (re: RegExp) => profitLoss.rows.find((r) => re.test(r.label));
  const salesRow = findRow(/^(sales|revenue)$/i);
  if (!salesRow) return null;

  const lastSales = salesRow.values[lastFyIdx];
  if (lastSales === null || lastSales === undefined || !Number.isFinite(lastSales) || lastSales <= 0) {
    return null;
  }

  const isBankModel =
    stock.isBank || profitLoss.rows.some((r) => /^financing profit$/i.test(r.label));

  const opProfitRow = findRow(/^(operating profit|financing profit)$/i);
  const opmRow = findRow(/^(opm|financing margin)/i);
  const otherIncomeRow = findRow(/^other income$/i);
  const interestRow = findRow(/^interest$/i);
  const depRow = findRow(/^depreciation$/i);
  const taxPctRow = findRow(/^tax\s*%$/i);
  const netProfitRow = findRow(/^net profit$/i);
  const epsRow = findRow(/^eps/i);
  const payoutRow = findRow(/^dividend payout/i);

  const recentNonNull = (row: StatementTable["rows"][number] | undefined, count = 3): number[] => {
    if (!row) return [];
    const vals: number[] = [];
    for (let i = fyIndices.length - 1; i >= 0 && vals.length < count; i--) {
      const v = row.values[fyIndices[i]!];
      if (v !== null && v !== undefined && Number.isFinite(v)) vals.push(v);
    }
    return vals;
  };

  // --- 1. Top-Line Revenue Growth Drivers (70/30 Blended Growth + Competitive Mean Reversion) ---
  const fySalesSeries = fyIndices
    .map((i) => salesRow.values[i])
    .filter((v): v is number => v !== null && v !== undefined && Number.isFinite(v) && v > 0);
  const nSales = fySalesSeries.length;

  const histCagr3 =
    (nSales >= 4 ? cagr(fySalesSeries[nSales - 4]!, fySalesSeries[nSales - 1]!, 3) : null) ??
    stock.metrics.revCagr3?.value ??
    null;
  const latestYoY =
    nSales >= 2
      ? ((fySalesSeries[nSales - 1]! - fySalesSeries[nSales - 2]!) / fySalesSeries[nSales - 2]!) * 100
      : null;

  // Cap company historical growth within [-10%, +35%] so single-year or startup outliers never break projections
  const rawCompanyGrowth = histCagr3 ?? latestYoY ?? stock.metrics.revCagr5?.value ?? 11.0;
  const companyHistGrowth = clamp(rawCompanyGrowth, -10.0, 35.0);

  // Industry benchmark growth from active sector's peer median (excluding self when >= 2 peers have data)
  const peerGrowthVals = peers
    .filter((p) => p.ticker !== stock.ticker && p.growth3 !== null && Number.isFinite(p.growth3))
    .map((p) => p.growth3!);
  const industryGrowth = clamp(
    medianValues(peerGrowthVals) ?? stock.metrics.revCagr3?.sectorMedian ?? 10.5,
    4.0,
    22.0,
  );

  // Year 1 Balanced Growth: 70% Company Momentum + 30% Industry Benchmark
  let baseYr1Growth = clamp(0.7 * companyHistGrowth + 0.3 * industryGrowth, -5.0, 35.0);

  // Honor real-time TTM run-rate gently if TTM revenue is already ahead of FY0
  const ttmSales = ttmIndex >= 0 ? salesRow.values[ttmIndex] : null;
  if (ttmSales !== null && ttmSales !== undefined && Number.isFinite(ttmSales) && ttmSales > lastSales * 1.03) {
    const ttmPace = clamp(((ttmSales - lastSales) / lastSales) * 100, 0, 38);
    baseYr1Growth = clamp(Math.max(baseYr1Growth, 0.5 * baseYr1Growth + 0.5 * ttmPace), 2.0, 36.0);
  }

  // Sustainable terminal rate converges cleanly toward the industry benchmark (bounded to [6%, 15%])
  const baseTerminalGrowth = clamp(industryGrowth, 6.0, 15.0);

  // --- 2. Operating Margin (OPM %) Drivers (Percent-of-Sales + Sector Median Convergence) ---
  const lastOpmFromRow = opmRow?.values[lastFyIdx];
  const lastOpProfit = opProfitRow?.values[lastFyIdx];
  const baseOpmPct = clamp(
    lastOpmFromRow !== null && lastOpmFromRow !== undefined && Number.isFinite(lastOpmFromRow)
      ? lastOpmFromRow
      : lastOpProfit !== null && lastOpProfit !== undefined && Number.isFinite(lastOpProfit)
        ? (lastOpProfit / lastSales) * 100
        : (stock.metrics.opm?.value ?? 15.0),
    -35.0,
    75.0,
  );

  const peerOpmVals = peers
    .filter((p) => p.ticker !== stock.ticker && p.opm !== null && Number.isFinite(p.opm))
    .map((p) => p.opm!)
    .sort((a, b) => a - b);
  const industryOpmPct = clamp(
    medianValues(peerOpmVals) ?? stock.metrics.opm?.sectorMedian ?? baseOpmPct,
    -5.0,
    60.0,
  );

  // Balanced target OPM gradually adjusts 30% toward sector median by Year N
  const baseTargetOpm = clamp(0.7 * baseOpmPct + 0.3 * industryOpmPct, -15.0, 70.0);

  // --- 3. Apply Explicit Scenario Spreads (bps) to Growth & Margin Drivers ---
  const revSpreadPct = spread.revGrowthSpreadBps / 100;
  const opmSpreadPct = spread.opmSpreadBps / 100;

  const year1GrowthPct = clamp(baseYr1Growth + revSpreadPct, -8.0, 42.0);
  const terminalGrowthPct = clamp(baseTerminalGrowth + revSpreadPct * 0.65, 2.0, 20.0);
  const targetOpmPct = clamp(baseTargetOpm + opmSpreadPct, -20.0, 75.0);

  // --- 4. Below-EBITDA Stable Drivers (D&A % of Sales, Anchored Interest, Sec. 115BAA Tax) ---
  const depRatios: number[] = [];
  for (let i = Math.max(0, fyIndices.length - 3); i < fyIndices.length; i++) {
    const idx = fyIndices[i]!;
    const s = salesRow.values[idx];
    const d = depRow?.values[idx];
    if (s !== null && s !== undefined && s > 0 && d !== null && d !== undefined && Number.isFinite(d) && d >= 0) {
      depRatios.push((d / s) * 100);
    }
  }
  const hasHistDa = depRatios.length > 0;
  const daToSalesPct = clamp(
    hasHistDa ? depRatios.reduce((a, b) => a + b, 0) / depRatios.length : sectorDaNormPct(stock),
    0.0,
    25.0,
  );
  const daSourceNote = hasHistDa
    ? `${daToSalesPct.toFixed(2)}% of Sales (3Y historical avg)`
    : `${daToSalesPct.toFixed(2)}% of Sales (sector norm fallback)`;

  // Non-banks: Interest strictly anchored to latest FY debt burden (no linear scaling with revenue)
  // Banks/NBFCs: Interest Expended scales with funding base to model Net Interest Income (NII)
  const rawLastInterest = interestRow?.values[lastFyIdx];
  const anchoredInterestCr =
    rawLastInterest !== null && rawLastInterest !== undefined && Number.isFinite(rawLastInterest)
      ? Math.max(0, rawLastInterest)
      : 0;

  const bankInterestRatios: number[] = [];
  if (isBankModel) {
    for (let i = Math.max(0, fyIndices.length - 3); i < fyIndices.length; i++) {
      const idx = fyIndices[i]!;
      const s = salesRow.values[idx];
      const intr = interestRow?.values[idx];
      if (s !== null && s !== undefined && s > 0 && intr !== null && intr !== undefined && intr >= 0) {
        bankInterestRatios.push((intr / s) * 100);
      }
    }
  }
  const baseBankCostOfFundsPct = clamp(
    bankInterestRatios.length
      ? bankInterestRatios.reduce((a, b) => a + b, 0) / bankInterestRatios.length
      : (anchoredInterestCr / lastSales) * 100,
    5.0,
    85.0,
  );

  const interestAssumptionNote = isBankModel
    ? `Bank NII model: Interest Expended anchored at ${baseBankCostOfFundsPct.toFixed(2)}% of Revenue (NIM spread ${persona === "aggressive" ? "+50 bps" : persona === "prudent" ? "-50 bps" : "steady"})`
    : `Anchored flat at FY0 debt burden (₹${Math.round(anchoredInterestCr).toLocaleString("en-IN")} Cr/yr; no unannounced refinancing)`;

  // Other Income held stable at 3-year median (filters out extraordinary one-off items)
  const recentOtherInc = recentNonNull(otherIncomeRow, 3);
  const stableOtherIncome = otherIncomeRow
    ? (medianValues(recentOtherInc) ?? (otherIncomeRow.values[lastFyIdx] ?? 0))
    : 0;

  // Effective Tax Rate: trailing effective rate bounded [20%, 30%], converging smoothly to 25.17% (India Sec. 115BAA)
  const validTrailingTax = recentNonNull(taxPctRow, 3).filter((t) => t > 0 && t < 50);
  const trailingTaxBounded = validTrailingTax.length
    ? clamp(validTrailingTax.reduce((a, b) => a + b, 0) / validTrailingTax.length, 20.0, 30.0)
    : INDIA_STATUTORY_TAX_RATE_PCT;
  const effectiveTaxRatePct = Number(
    clamp(0.5 * trailingTaxBounded + 0.5 * INDIA_STATUTORY_TAX_RATE_PCT, 20.0, 30.0).toFixed(2),
  );

  // Constant diluted share count (assumes zero unannounced equity dilution / buybacks)
  const lastNp = netProfitRow?.values[lastFyIdx] ?? null;
  const lastEps = epsRow?.values[lastFyIdx] ?? null;
  const impliedSharesCr =
    lastNp !== null &&
    lastEps !== null &&
    Math.abs(lastEps) >= 0.01 &&
    Math.abs(lastNp / lastEps) > 0.1
      ? Math.abs(lastNp / lastEps)
      : stock.price > 0 && stock.marketCapCr > 0
        ? stock.marketCapCr / stock.price
        : null;

  const medianPayoutPct = clamp(medianValues(recentNonNull(payoutRow, 3)) ?? 0, 0, 100);

  // --- 5. Generate Deterministic Year-by-Year P&L Cascade ---
  const { month: baseMonth, year: baseYear } = parseFiscalLabel(profitLoss.periods[lastFyIdx]!);
  const forecastPeriods: string[] = [];

  const fSales: number[] = [];
  const fYoY: number[] = [];
  const fExpenses: number[] = [];
  const fOpProfit: number[] = [];
  const fOpm: number[] = [];
  const fNii: number[] = [];
  const fOtherIncome: number[] = [];
  const fInterest: number[] = [];
  const fDep: number[] = [];
  const fEbit: number[] = [];
  const fPbt: number[] = [];
  const fTaxPct: number[] = [];
  const fNetProfit: number[] = [];
  const fNetMargin: number[] = [];
  const fEps: (number | null)[] = [];
  const fPayout: number[] = [];

  let prevSales = lastSales;

  for (let y = 1; y <= horizonYears; y++) {
    forecastPeriods.push(`${baseMonth} ${baseYear + y}E`);
    const progress = horizonYears > 1 ? (y - 1) / (horizonYears - 1) : 0;
    const ramp = y / horizonYears;

    // 5a. Top-Line Revenue with linear competitive mean reversion toward industry benchmark
    const gYear = year1GrowthPct + progress * (terminalGrowthPct - year1GrowthPct);
    const sales = Number((prevSales * (1 + gYear / 100)).toFixed(2));
    const actualYoY = prevSales > 0 ? Number((((sales - prevSales) / prevSales) * 100).toFixed(2)) : 0;

    // 5b. Operating Margin (OPM %) converging smoothly toward scenario target
    const opm = Number((baseOpmPct + ramp * (targetOpmPct - baseOpmPct)).toFixed(2));
    const ebitda = Number(((sales * opm) / 100).toFixed(2));

    // 5c. Stable D&A % of Sales (Percent-of-Sales)
    const dep = Number(((sales * daToSalesPct) / 100).toFixed(2));

    // 5d. Operating Expenses, Interest, NII / EBIT, and EBT
    let interest: number;
    let expenses: number;
    let ebit: number;
    let pbt: number;
    let nii = 0;

    if (isBankModel) {
      const nimShift = persona === "prudent" ? 0.5 : persona === "aggressive" ? -0.5 : 0;
      const intPct = clamp(baseBankCostOfFundsPct + ramp * nimShift, 5.0, 85.0);
      interest = Number(((sales * intPct) / 100).toFixed(2));
      nii = Number((sales - interest).toFixed(2));
      // For Banks: Financing Profit = NII - Operating Expenses/Provisions
      expenses = Number((nii - ebitda).toFixed(2));
      ebit = Number((ebitda - dep).toFixed(2));
      pbt = Number((ebitda + stableOtherIncome - dep).toFixed(2));
    } else {
      // Non-Banks: Expenses = Sales - EBITDA; EBIT = EBITDA - D&A; Interest anchored to FY0 debt burden
      expenses = Number((sales - ebitda).toFixed(2));
      interest = Number(anchoredInterestCr.toFixed(2));
      ebit = Number((ebitda - dep).toFixed(2));
      pbt = Number((ebit + stableOtherIncome - interest).toFixed(2));
    }

    // 5e. Effective Corporate Tax Rate (India Sec. 115BAA ~25.17%, bounded [20%, 30%]; 0 if EBT <= 0)
    const taxPct = pbt > 0 ? effectiveTaxRatePct : 0;
    const netProfit =
      pbt > 0 ? Number((pbt * (1 - taxPct / 100)).toFixed(2)) : Number(pbt.toFixed(2));
    const netMargin = sales > 0 ? Number(((netProfit / sales) * 100).toFixed(2)) : 0;

    // 5f. EPS on constant diluted shares (no unannounced equity dilution)
    const eps =
      impliedSharesCr !== null && impliedSharesCr > 0
        ? Number((netProfit / impliedSharesCr).toFixed(2))
        : null;
    const payout = netProfit > 0 ? Number(medianPayoutPct.toFixed(2)) : 0;

    fSales.push(sales);
    fYoY.push(actualYoY);
    fExpenses.push(expenses);
    fOpProfit.push(ebitda);
    fOpm.push(opm);
    fNii.push(nii);
    fOtherIncome.push(Number(stableOtherIncome.toFixed(2)));
    fInterest.push(interest);
    fDep.push(dep);
    fEbit.push(ebit);
    fPbt.push(pbt);
    fTaxPct.push(taxPct);
    fNetProfit.push(netProfit);
    fNetMargin.push(netMargin);
    fEps.push(eps);
    fPayout.push(payout);

    prevSales = sales;
  }

  // --- 6. Assemble Combined StatementTable (Last N Historical FYs + Forecasted E Years) ---
  const combinedPeriods = [
    ...visibleHistIndices.map((idx) => profitLoss.periods[idx]!),
    ...forecastPeriods,
  ];

  const getForecastSeriesForRow = (label: string): (number | null)[] => {
    if (/^(sales|revenue)$/i.test(label)) return fSales;
    if (/yoy.*(sales|revenue)/i.test(label)) return fYoY;
    if (/^expenses$/i.test(label)) return fExpenses;
    if (/^(operating profit|financing profit)$/i.test(label)) return fOpProfit;
    if (/^(opm|financing margin)/i.test(label)) return fOpm;
    if (/^other income$/i.test(label)) return fOtherIncome;
    if (/^interest$/i.test(label)) return fInterest;
    if (/^depreciation$/i.test(label)) return fDep;
    if (/^profit before tax$/i.test(label)) return fPbt;
    if (/^tax\s*%$/i.test(label)) return fTaxPct;
    if (/^net profit$/i.test(label)) return fNetProfit;
    if (/^eps/i.test(label)) return fEps;
    if (/^dividend payout/i.test(label)) return fPayout;
    return Array.from({ length: horizonYears }, () => null);
  };

  const combinedRows: StatementTable["rows"] = profitLoss.rows.map((row) => ({
    ...row,
    values: [
      ...visibleHistIndices.map((idx) => row.values[idx] ?? null),
      ...getForecastSeriesForRow(row.label),
    ],
  }));

  // Ensure full transparent cascade rows are present in forecast view:
  // 1) For Banks: Net Interest Income (NII) row right after Interest
  if (isBankModel && !combinedRows.some((r) => /net interest income|\bnii\b/i.test(r.label))) {
    const histNii = visibleHistIndices.map((idx) => {
      const s = salesRow.values[idx];
      const intr = interestRow?.values[idx];
      if (s === null || s === undefined || intr === null || intr === undefined) return null;
      return Number((s - intr).toFixed(2));
    });
    const intrIdx = combinedRows.findIndex((r) => /^interest$/i.test(r.label));
    const insertAt = intrIdx >= 0 ? intrIdx + 1 : 2;
    combinedRows.splice(insertAt, 0, {
      label: "Net Interest Income (NII)",
      values: [...histNii, ...fNii],
      isDerived: true,
    });
  }

  // 2) For Non-Banks: Ensure Depreciation & EBIT (EBITDA - D&A) rows are visible so cascade reconciles
  if (!isBankModel) {
    if (!combinedRows.some((r) => /^depreciation$/i.test(r.label))) {
      const pbtIdx = combinedRows.findIndex((r) => /^profit before tax$/i.test(r.label));
      const insertAt = pbtIdx >= 0 ? pbtIdx : combinedRows.length;
      combinedRows.splice(insertAt, 0, {
        label: "Depreciation",
        values: [...visibleHistIndices.map(() => null), ...fDep],
        isDerived: true,
      });
    }
    if (!combinedRows.some((r) => /^ebit\b/i.test(r.label))) {
      const histEbit = visibleHistIndices.map((idx) => {
        const eb = opProfitRow?.values[idx];
        const dp = depRow?.values[idx];
        if (eb === null || eb === undefined) return null;
        return dp !== null && dp !== undefined ? Number((eb - dp).toFixed(2)) : null;
      });
      const depIdx = combinedRows.findIndex((r) => /^depreciation$/i.test(r.label));
      const insertAt = depIdx >= 0 ? depIdx + 1 : combinedRows.length;
      combinedRows.splice(insertAt, 0, {
        label: "EBIT",
        values: [...histEbit, ...fEbit],
        isDerived: true,
      });
    }
  }

  // 3) Ensure Tax % row is visible when absent from fallback statements
  if (!combinedRows.some((r) => /^tax\s*%$/i.test(r.label))) {
    const npIdx = combinedRows.findIndex((r) => /^net profit$/i.test(r.label));
    const insertAt = npIdx >= 0 ? npIdx : combinedRows.length;
    combinedRows.splice(insertAt, 0, {
      label: "Tax %",
      values: [...visibleHistIndices.map(() => null), ...fTaxPct],
      isPercent: true,
      isDerived: true,
    });
  }

  // 4) Always show Net Profit Margin % (PAT / Revenue) directly below Net Profit
  if (!combinedRows.some((r) => /net profit margin|pat margin/i.test(r.label))) {
    const histNetMargin = visibleHistIndices.map((idx) => {
      const s = salesRow.values[idx];
      const np = netProfitRow?.values[idx];
      if (s === null || s === undefined || s <= 0 || np === null || np === undefined) return null;
      return Number(((np / s) * 100).toFixed(2));
    });
    const npIdx = combinedRows.findIndex((r) => /^net profit$/i.test(r.label));
    const insertAt = npIdx >= 0 ? npIdx + 1 : combinedRows.length;
    combinedRows.splice(insertAt, 0, {
      label: "Net Profit Margin %",
      values: [...histNetMargin, ...fNetMargin],
      isPercent: true,
      isDerived: true,
    });
  }

  const combinedPdfLinks = profitLoss.pdfLinks
    ? [
        ...visibleHistIndices.map((idx) => profitLoss.pdfLinks?.[idx] ?? null),
        ...Array.from({ length: horizonYears }, () => null),
      ]
    : undefined;

  const finalSales = fSales[fSales.length - 1]!;
  const projectedSalesCagrPct = Number(
    (cagr(lastSales, finalSales, horizonYears) ?? year1GrowthPct).toFixed(2),
  );
  const finalNp = fNetProfit[fNetProfit.length - 1]!;
  const projectedProfitCagrPct =
    lastNp !== null && lastNp > 0 && finalNp > 0
      ? Number((cagr(lastNp, finalNp, horizonYears) ?? 0).toFixed(2))
      : null;
  const targetNetMarginPct = fNetMargin[fNetMargin.length - 1] ?? 0;

  return {
    table: {
      periods: combinedPeriods,
      rows: combinedRows,
      ...(combinedPdfLinks ? { pdfLinks: combinedPdfLinks, pdfRowLabel: profitLoss.pdfRowLabel } : {}),
    },
    forecastStartIndex: visibleHistIndices.length,
    assumptions: {
      scenario: persona,
      scenarioLabel: spread.label,
      horizonYears,
      basePeriod: profitLoss.periods[lastFyIdx]!,
      isBankModel,
      revGrowthSpreadBps: spread.revGrowthSpreadBps,
      opmSpreadBps: spread.opmSpreadBps,
      companyHistGrowthPct: Number(companyHistGrowth.toFixed(2)),
      industryGrowthPct: Number(industryGrowth.toFixed(2)),
      year1GrowthPct: Number(year1GrowthPct.toFixed(2)),
      terminalGrowthPct: Number(terminalGrowthPct.toFixed(2)),
      baseOpmPct: Number(baseOpmPct.toFixed(2)),
      industryOpmPct: Number(industryOpmPct.toFixed(2)),
      targetOpmPct: Number(targetOpmPct.toFixed(2)),
      daToSalesPct: Number(daToSalesPct.toFixed(2)),
      daSourceNote,
      anchoredInterestCr: Number(anchoredInterestCr.toFixed(2)),
      interestAssumptionNote,
      effectiveTaxRatePct,
      projectedSalesCagrPct,
      projectedProfitCagrPct,
      targetNetMarginPct,
      methodologyNote: isBankModel
        ? "Bank/NBFC NII-Based Pro Forma Model: top-line revenue blends 70% company historical growth with 30% sector median growth and mean-reverts over the forecast horizon; Interest Expended scales with funding base to derive Net Interest Income (NII), operating expenses/provisions follow Percent-of-Sales convergence, and positive EBT is taxed at India's Sec. 115BAA benchmark (~25.17%)."
        : "Percent-of-Sales Pro Forma & Competitive Mean Reversion Model: Year-1 revenue growth blends 70% company 3Y CAGR with 30% industry median growth and gradually converges toward the industry benchmark; Operating Expenses scale as % of Revenue (EBITDA = Revenue × OPM %), D&A stays at a stable % of Sales, Interest holds anchored to FY0 debt burden, and positive EBT is taxed at India's Sec. 115BAA benchmark (~25.17%).",
      limitationsNote:
        "Assumes organic operations with no unannounced M&A, equity dilution/buybacks, major debt restructuring, regulatory tariff shocks, or extraordinary one-off items during the forecast window.",
    },
  };
}