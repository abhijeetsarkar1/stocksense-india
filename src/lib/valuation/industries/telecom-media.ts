import type { IndustryStrategy } from "../types";

/** Isolated Industry Strategy: Telecom & Media (.agents/skills/ib-ind-telecom-media/SKILL.md) */
export const telecomMediaStrategy: IndustryStrategy = {
  slug: "ib-ind-telecom-media",
  label: "Telecom, Digital Infra & Media",
  macroSector: "Telecommunication",
  benchmarkIndex: "NIFTY INFRA",
  primaryModel: "Two-Stage FCFF (Enterprise DCF)",
  useEquityDiscounting: false,
  unleveredBetaPrior: 0.78,
  incrementalEbitMargin: 0.35,
  maintenanceCapexDaMultiple: 1.15,
  steadyCapexBounds: [0.16, 0.36],
  fallbackSteadyCapexIntensity: 0.32,
  investingToCapexFactor: 0.7,
  growthBoundsPct: [8, 20],
  growthFadeFloorMultiplier: 0.74,
  liquidInvestmentsWeight: 0.65,
  otherAssetsCashWeight: 0.1,
  executionRiskSpreadPct: 0,
  holdCoDiscountPct: 0,
  sanityFvToCmpRange: [0.45, 2.05],
  sanityDiscountRateRange: [9.8, 13.4],
  methodologyNote:
    "Models post-5G CapEx harvest tapering toward 1.15× D&A, isolates core debt from deferred spectrum/Ind AS 116 tower leases, and prices ARPU tariff-hike catalysts.",
};
