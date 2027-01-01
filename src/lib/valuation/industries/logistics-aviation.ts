import type { IndustryStrategy } from "../types";

/** Isolated Industry Strategy: Logistics & Aviation (.agents/skills/ib-ind-logistics-aviation/SKILL.md) */
export const logisticsAviationStrategy: IndustryStrategy = {
  slug: "ib-ind-logistics-aviation",
  label: "Aviation, Shipping & Logistics",
  macroSector: "Services",
  benchmarkIndex: "NIFTY INFRA",
  primaryModel: "Two-Stage FCFF (Enterprise DCF)",
  useEquityDiscounting: false,
  unleveredBetaPrior: 0.98,
  incrementalEbitMargin: 0.16,
  maintenanceCapexDaMultiple: 1.35,
  steadyCapexBounds: [0.46, 0.58],
  fallbackSteadyCapexIntensity: 0.52,
  investingToCapexFactor: 0.85,
  growthBoundsPct: [7, 13],
  growthFadeFloorMultiplier: 0.7,
  liquidInvestmentsWeight: 0.68,
  otherAssetsCashWeight: 0.18,
  executionRiskSpreadPct: 0.6,
  holdCoDiscountPct: 0,
  sanityFvToCmpRange: [0.4, 2.15],
  sanityDiscountRateRange: [10.2, 14.2],
  methodologyNote:
    "Ind AS 116 aircraft/fleet lease liabilities are normalized via Step 0 core-debt hygiene alongside full recognition of airline/logistics bank-deposit cash reserves in Step 3.",
};
