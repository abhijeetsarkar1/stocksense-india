import type { IndustryStrategy } from "../types";

/** Isolated Industry Strategy: FMCG & Consumer Staples (.agents/skills/ib-ind-fmcg-staples/SKILL.md) */
export const fmcgStaplesStrategy: IndustryStrategy = {
  slug: "ib-ind-fmcg-staples",
  label: "FMCG & Consumer Staples",
  macroSector: "Fast Moving Consumer Goods",
  benchmarkIndex: "NIFTY FMCG",
  primaryModel: "Two-Stage FCFF (Enterprise DCF)",
  useEquityDiscounting: false,
  unleveredBetaPrior: 0.64,
  incrementalEbitMargin: 0.24,
  maintenanceCapexDaMultiple: 1.15,
  steadyCapexBounds: [0.12, 0.26],
  fallbackSteadyCapexIntensity: 0.22,
  investingToCapexFactor: 0.55,
  growthBoundsPct: [6.5, 15],
  growthFadeFloorMultiplier: 0.74,
  liquidInvestmentsWeight: 0.7,
  otherAssetsCashWeight: 0.1,
  executionRiskSpreadPct: 0,
  holdCoDiscountPct: 0,
  sanityFvToCmpRange: [0.5, 1.85],
  sanityDiscountRateRange: [9.5, 12.6],
  methodologyNote:
    "Defensive low-beta staples combine negative working capital, capital-light CapEx (≤26% of OCF), and high dividend payout ratios (2-Stage DDM active whenever payout ≥25%).",
};
