import type { IndustryStrategy } from "../types";

/** Isolated Industry Strategy: Textiles, Apparel Exports & Paper/Packaging (.agents/skills/ib-ind-textiles-paper/SKILL.md) */
export const textilesPaperStrategy: IndustryStrategy = {
  slug: "ib-ind-textiles-paper",
  label: "Textiles, Apparel Exports & Paper/Packaging",
  macroSector: "Consumer Discretionary",
  benchmarkIndex: "NIFTY COMMODITIES",
  primaryModel: "Two-Stage FCFF (Enterprise DCF)",
  useEquityDiscounting: false,
  unleveredBetaPrior: 0.88,
  incrementalEbitMargin: 0.16,
  maintenanceCapexDaMultiple: 1.15,
  steadyCapexBounds: [0.15, 0.35],
  fallbackSteadyCapexIntensity: 0.3,
  investingToCapexFactor: 0.65,
  growthBoundsPct: [7, 16],
  growthFadeFloorMultiplier: 0.72,
  liquidInvestmentsWeight: 0.65,
  otherAssetsCashWeight: 0.1,
  executionRiskSpreadPct: 0,
  holdCoDiscountPct: 0,
  sanityFvToCmpRange: [0.45, 2.0],
  sanityDiscountRateRange: [10.8, 14.0],
  methodologyNote:
    "Integrated textile exporters and paper/packaging manufacturers normalize working-capital seasonality and taper mill-expansion CapEx toward 1.15× D&A maintenance intensity.",
};
