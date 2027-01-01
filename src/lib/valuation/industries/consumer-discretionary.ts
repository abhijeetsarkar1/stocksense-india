import type { IndustryStrategy } from "../types";

/** Isolated Industry Strategy: Consumer Discretionary & Retail (.agents/skills/ib-ind-consumer-discretionary/SKILL.md) */
export const consumerDiscretionaryStrategy: IndustryStrategy = {
  slug: "ib-ind-consumer-discretionary",
  label: "Consumer Discretionary, Retail & EMS",
  macroSector: "Consumer Discretionary",
  benchmarkIndex: "NIFTY CONSUMPTION",
  primaryModel: "Two-Stage FCFF (Enterprise DCF)",
  useEquityDiscounting: false,
  unleveredBetaPrior: 0.88,
  incrementalEbitMargin: 0.16,
  maintenanceCapexDaMultiple: 1.15,
  steadyCapexBounds: [0.15, 0.32],
  fallbackSteadyCapexIntensity: 0.28,
  investingToCapexFactor: 0.65,
  growthBoundsPct: [9, 22],
  growthFadeFloorMultiplier: 0.74,
  liquidInvestmentsWeight: 0.65,
  otherAssetsCashWeight: 0.1,
  executionRiskSpreadPct: 0,
  holdCoDiscountPct: 0,
  sanityFvToCmpRange: [0.4, 2.05],
  sanityDiscountRateRange: [10.8, 14.0],
  methodologyNote:
    "Retail, Jewelry, QSR, Paints, and EMS compounders normalize Ind AS 116 store-lease / gold-on-lease borrowings cleanly while tapering store-rollout CapEx toward 1.15× D&A.",
};
