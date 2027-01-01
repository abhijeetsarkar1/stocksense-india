import type { IndustryStrategy } from "../types";

/** Isolated Industry Strategy: IT Services & Software (.agents/skills/ib-ind-it-services/SKILL.md) */
export const itServicesStrategy: IndustryStrategy = {
  slug: "ib-ind-it-services",
  label: "IT Services, ER&D & Software",
  macroSector: "Information Technology",
  benchmarkIndex: "NIFTY IT",
  primaryModel: "Two-Stage FCFF (Enterprise DCF)",
  useEquityDiscounting: false,
  unleveredBetaPrior: 0.86,
  incrementalEbitMargin: 0.22,
  maintenanceCapexDaMultiple: 1.15,
  steadyCapexBounds: [0.08, 0.18],
  fallbackSteadyCapexIntensity: 0.14,
  investingToCapexFactor: 0.35,
  growthBoundsPct: [6, 18],
  growthFadeFloorMultiplier: 0.72,
  liquidInvestmentsWeight: 0.75,
  otherAssetsCashWeight: 0.12,
  executionRiskSpreadPct: 0,
  holdCoDiscountPct: 0,
  sanityFvToCmpRange: [0.5, 1.85],
  sanityDiscountRateRange: [10.8, 14.0],
  methodologyNote:
    "Asset-light IT services maintain high cash conversion (85%–100% CFO/EBITDA) with low steady-state CapEx (≤18% of OCF) and net treasury cash added in Step 3.",
};
