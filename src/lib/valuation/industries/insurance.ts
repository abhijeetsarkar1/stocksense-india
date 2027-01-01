import type { IndustryStrategy } from "../types";

/** Isolated Industry Strategy: Insurance (.agents/skills/ib-ind-insurance/SKILL.md) */
export const insuranceStrategy: IndustryStrategy = {
  slug: "ib-ind-insurance",
  label: "Insurance (Life, General & Reinsurance)",
  macroSector: "Financial Services",
  benchmarkIndex: "NIFTY FIN SERVICE",
  primaryModel: "Appraisal Value / Equity Cash Flow (Insurance)",
  useEquityDiscounting: true,
  unleveredBetaPrior: 0.88,
  incrementalEbitMargin: 0.24,
  maintenanceCapexDaMultiple: 1.0,
  steadyCapexBounds: [0.16, 0.26],
  fallbackSteadyCapexIntensity: 0.2,
  investingToCapexFactor: 0.2,
  growthBoundsPct: [8, 19],
  growthFadeFloorMultiplier: 0.74,
  liquidInvestmentsWeight: 0,
  otherAssetsCashWeight: 0,
  executionRiskSpreadPct: 0,
  holdCoDiscountPct: 0,
  sanityFvToCmpRange: [0.45, 2.1],
  sanityDiscountRateRange: [10.8, 14.8],
  methodologyNote:
    "Policyholder reserves are actuarial operating float rather than financial debt; distributable equity surplus (net of IRDAI solvency retention) is discounted at Cost of Equity (rₑ).",
};
