/**
 * Core types & institutional constants for StockSense's MECE 22-Industry
 * Investment Banking Valuation Engine (GS/JPM GIR Standard).
 */

export const INDIA_RISK_FREE_RATE_PCT = 6.85; // India 10-Year G-Sec benchmark yield (%)
export const INDIA_ERP_PCT = 6.0; // India Equity Risk Premium (%)
export const INDIA_CORPORATE_TAX_RATE = 0.2517; // Section 115BAA (25.17%)
export const DEFAULT_TERMINAL_GROWTH_PCT = 5.5; // India long-run nominal GDP anchor (%)

export type IndustrySlug =
  | "ib-ind-banking"
  | "ib-ind-nbfc-fintech"
  | "ib-ind-insurance"
  | "ib-ind-it-services"
  | "ib-ind-consumer-internet"
  | "ib-ind-automobiles"
  | "ib-ind-capital-goods-defense"
  | "ib-ind-infra-epc"
  | "ib-ind-real-estate"
  | "ib-ind-fmcg-staples"
  | "ib-ind-consumer-discretionary"
  | "ib-ind-pharma-healthcare"
  | "ib-ind-chemicals-agri"
  | "ib-ind-metals-mining"
  | "ib-ind-oil-gas-energy"
  | "ib-ind-power-utilities"
  | "ib-ind-telecom-media"
  | "ib-ind-cement-building"
  | "ib-ind-logistics-aviation"
  | "ib-ind-textiles-paper"
  | "ib-ind-diversified-conglomerates"
  | "ib-ind-microcap-turnaround";

export type ValuationPrimaryModel =
  | "Two-Stage FCFF (Enterprise DCF)"
  | "Two-Stage Equity Cash Flow (Bank/NBFC)"
  | "Appraisal Value / Equity Cash Flow (Insurance)"
  | "SOTP-Adjusted Consolidated Valuation"
  | "Normalized Margin-Recovery FCFF (Turnaround)";

/**
 * Isolated per-industry valuation parameters — each of the 22 modules in
 * `src/lib/valuation/industries/<slug>.ts` exports one `IndustryStrategy`
 * so `valuation-self-improver` can patch a single industry with zero blast radius.
 */
export interface IndustryStrategy {
  slug: IndustrySlug;
  label: string;
  macroSector: string;
  benchmarkIndex: string;
  primaryModel: ValuationPrimaryModel;
  /** True when debt is operating inventory/float (Banks, NBFCs, Insurance, Financial HoldCos) -> discount at r_e, skip EV debt bridge */
  useEquityDiscounting: boolean;
  /** Damodaran / NSE unlevered asset beta prior (or equity beta prior when useEquityDiscounting = true) */
  unleveredBetaPrior: number;
  /** Incremental EBIT margin used by Forward Cash Catalyst Engine for Order Win TCV -> FCFF translation */
  incrementalEbitMargin: number;
  /** Steady-state Maintenance CapEx multiple of Depreciation (e.g., 1.15x D&A) */
  maintenanceCapexDaMultiple: number;
  /** [min, max] clamp on steady-state CapEx % of Unlevered OCF (or capital retention % for equity-discounted models) */
  steadyCapexBounds: [number, number];
  /** Fallback steady-state CapEx intensity when D&A is unavailable */
  fallbackSteadyCapexIntensity: number;
  /** Factor applied to Math.abs(Cash from Investing) when explicit CapEx row is unavailable */
  investingToCapexFactor: number;
  /** [min, max] Year-1 cash-flow growth clamp (%) */
  growthBoundsPct: [number, number];
  /** Terminal fade retention factor (e.g., 0.72 keeps healthy operating leverage through Y5) */
  growthFadeFloorMultiplier: number;
  /** Liquid treasury share of Balance Sheet `Investments` recognized as Cash */
  liquidInvestmentsWeight: number;
  /** Cash & bank deposit share of Balance Sheet `Other Assets` recognized as Cash */
  otherAssetsCashWeight: number;
  /** Additional execution / distress risk spread added to discount rate (%) — 0 for healthy sectors */
  executionRiskSpreadPct: number;
  /** Optional SOTP Holding-Company / Minority-Interest discount (e.g., 0.12 for conglomerates, 0 otherwise) */
  holdCoDiscountPct: number;
  /** Optional normalized target FCF margin of Sales for pre-profit/turnaround issuers */
  turnaroundTargetFcfMargin?: number | undefined;
  /** Institutional sanity bounds on Fair Value / CMP ratio for automated evals */
  sanityFvToCmpRange: [number, number];
  /** Expected WACC / Cost of Equity sanity range (%) */
  sanityDiscountRateRange: [number, number];
  /** Plain-English methodology note appended to Step 4 disclosure */
  methodologyNote: string;
}

export type BetaFallbackTier = "nifty-ols" | "yahoo-stats" | "hamada-sector";

export interface BetaEstimate {
  tier: BetaFallbackTier;
  rawBeta: number;
  adjustedBeta: number;
  sourceLabel: string;
  benchmarkIndex: string;
  rSquared: number | null;
  dataPointsUsed: number;
  unleveredSectorBeta?: number | undefined;
}

export interface CostOfCapital {
  riskFreeRatePct: number;
  erpPct: number;
  costOfEquityPct: number;
  preTaxCostOfDebtPct: number;
  afterTaxCostOfDebtPct: number;
  taxRatePct: number;
  equityWeightPct: number;
  debtWeightPct: number;
  waccPct: number;
  /** Discount rate actually used in DCF (WACC for non-financials, Cost of Equity r_e for banks/NBFCs/insurers/zero-debt). */
  discountRatePct: number;
  discountRateLabel: "WACC" | "Cost of Equity (rₑ)";
  isDebtFree: boolean;
}

export interface DcfProjectionYear {
  yearIndex: number;
  periodLabel: string;
  ocfCr: number;
  capexCr: number;
  fcfCr: number;
  discountFactor: number;
  pvCr: number;
}

export type CatalystKind =
  | "order-win"
  | "cwip-commissioning"
  | "pricing-regulatory"
  | "deleveraging-equity";

export interface AppliedCatalyst {
  kind: CatalystKind;
  headline: string;
  /** Cumulative Year 1–3 FCFF delta in ₹ Crores */
  fcffDeltaCr: number;
  /** Step 3 Net Debt delta in ₹ Crores (negative reduces Net Debt / increases Equity Value) */
  netDebtDeltaCr: number;
  rationale: string;
}

export interface CatalystAdjustmentResult {
  adjustedProjections: DcfProjectionYear[];
  netDebtDeltaCr: number;
  catalysts: AppliedCatalyst[];
}

export interface DcfValuation {
  methodology: ValuationPrimaryModel;
  reportingBasis: "consolidated" | "standalone" | "estimated";
  baseOcfCr: number;
  afterTaxInterestAddBackCr: number;
  effectiveTaxRatePct: number;
  baseCapexCr: number;
  baseCapexIntensityPct: number;
  terminalCapexIntensityPct: number;
  baseFcfCr: number;
  terminalGrowthPct: number;
  discountRatePct: number;
  projections: DcfProjectionYear[];
  pvExplicitCr: number;
  terminalValueCr: number;
  pvTerminalCr: number;
  enterpriseValueCr: number;
  cashCr: number;
  totalDebtCr: number;
  holdCoDiscountCr: number;
  equityValueCr: number;
  dilutedSharesCr: number;
  fairValuePerShare: number;
  upsidePct: number;
  marginOfSafetyPct: number;
  stance: "Undervalued" | "Fairly Priced" | "Richly Priced";
  notes: string;
}

export interface PvgoDecomposition {
  forwardEps: number;
  noGrowthValuePerShare: number;
  pvgoPerShare: number;
  pvgoPctOfPrice: number;
  classification: "Income / Value Stock" | "Balanced Growth" | "High-Growth Stock";
  explanation: string;
}

export interface DdmValuation {
  applicable: boolean;
  dividendYieldPct: number;
  payoutRatioPct: number;
  currentDividendPerShare: number;
  nearTermGrowthPct: number;
  terminalGrowthPct: number;
  fairValuePerShare: number | null;
  upsidePct: number | null;
  shortLabel?: string | undefined;
  message: string;
}

export interface ValuationSensitivityOverrides {
  terminalGrowthPct?: number | undefined;
  discountRateDeltaPct?: number | undefined;
}

export interface ValuationSummary {
  ticker: string;
  currentPrice: number;
  isBank: boolean;
  industrySlug: IndustrySlug;
  industryLabel: string;
  benchmarkIndex: string;
  beta: BetaEstimate;
  costOfCapital: CostOfCapital;
  dcf: DcfValuation;
  pvgo: PvgoDecomposition;
  ddm: DdmValuation;
  catalysts: AppliedCatalyst[];
}

export interface SanitizedValuationInputs {
  marketCapCr: number;
  currentPrice: number;
  dilutedSharesCr: number;
  impliedPlSharesCr: number | null;
  effectiveTaxRate: number;
  depreciationCr: number | null;
  depreciationSource: "explicit" | "ebitda-minus-ebit" | "proxy" | "none";
  coreDebtCr: number;
  cashCr: number;
  netDebtCr: number;
  latestInterestCr: number | null;
  latestOpProfitCr: number | null;
  latestNetProfitCr: number | null;
  explicitCapexCr: number | null;
}
