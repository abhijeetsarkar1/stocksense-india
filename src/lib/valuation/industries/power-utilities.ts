import type { IndustryStrategy } from "../types";

/** Isolated Industry Strategy: Power & Utilities (.agents/skills/ib-ind-power-utilities/SKILL.md) */
export const powerUtilitiesStrategy: IndustryStrategy = {
  slug: "ib-ind-power-utilities",
  label: "Power Generation, Grids & Utilities",
  macroSector: "Utilities",
  benchmarkIndex: "NIFTY ENERGY",
  primaryModel: "Two-Stage FCFF (Enterprise DCF)",
  useEquityDiscounting: false,
  unleveredBetaPrior: 0.58,
  incrementalEbitMargin: 0.28,
  maintenanceCapexDaMultiple: 1.75,
  steadyCapexBounds: [0.58, 0.64],
  fallbackSteadyCapexIntensity: 0.6,
  investingToCapexFactor: 0.9,
  growthBoundsPct: [5.5, 9.0],
  growthFadeFloorMultiplier: 0.68,
  liquidInvestmentsWeight: 0.65,
  otherAssetsCashWeight: 0.1,
  executionRiskSpreadPct: 0,
  holdCoDiscountPct: 0,
  sanityFvToCmpRange: [0.45, 2.1],
  sanityDiscountRateRange: [8.8, 12.2],
  methodologyNote:
    "Regulated power & transmission utilities reflect low unlevered tariff beta, full after-tax project debt shield in WACC, CWIP CapEx taper toward 1.15× D&A, and 2-Stage DDM support.",
};
