import type { IndustryStrategy } from "../types";

/** Isolated Industry Strategy: Real Estate, REITs & Hospitality (.agents/skills/ib-ind-real-estate/SKILL.md) */
export const realEstateStrategy: IndustryStrategy = {
  slug: "ib-ind-real-estate",
  label: "Real Estate, REITs & Hospitality",
  macroSector: "Realty",
  benchmarkIndex: "NIFTY REALTY",
  primaryModel: "Two-Stage FCFF (Enterprise DCF)",
  useEquityDiscounting: false,
  unleveredBetaPrior: 1.04,
  incrementalEbitMargin: 0.28,
  maintenanceCapexDaMultiple: 1.15,
  steadyCapexBounds: [0.16, 0.36],
  fallbackSteadyCapexIntensity: 0.3,
  investingToCapexFactor: 0.65,
  growthBoundsPct: [8, 20],
  growthFadeFloorMultiplier: 0.72,
  liquidInvestmentsWeight: 0.65,
  otherAssetsCashWeight: 0.1,
  executionRiskSpreadPct: 0,
  holdCoDiscountPct: 0,
  sanityFvToCmpRange: [0.4, 2.2],
  sanityDiscountRateRange: [11.2, 14.8],
  methodologyNote:
    "Anchored on consolidated customer-collection OCF & annuity rentals (bypassing Ind AS 115 project-completion revenue lag) while excluding customer booking advances from financial debt.",
};
