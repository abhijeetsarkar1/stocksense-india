import type { IndustryStrategy } from "../types";

/** Isolated Industry Strategy: Chemicals & Agri-Inputs (.agents/skills/ib-ind-chemicals-agri/SKILL.md) */
export const chemicalsAgriStrategy: IndustryStrategy = {
  slug: "ib-ind-chemicals-agri",
  label: "Specialty Chemicals, Adhesives & Agri",
  macroSector: "Commodities",
  benchmarkIndex: "NIFTY COMMODITIES",
  primaryModel: "Two-Stage FCFF (Enterprise DCF)",
  useEquityDiscounting: false,
  unleveredBetaPrior: 0.86,
  incrementalEbitMargin: 0.22,
  maintenanceCapexDaMultiple: 1.15,
  steadyCapexBounds: [0.14, 0.36],
  fallbackSteadyCapexIntensity: 0.3,
  investingToCapexFactor: 0.68,
  growthBoundsPct: [8, 18],
  growthFadeFloorMultiplier: 0.72,
  liquidInvestmentsWeight: 0.65,
  otherAssetsCashWeight: 0.1,
  executionRiskSpreadPct: 0,
  holdCoDiscountPct: 0,
  sanityFvToCmpRange: [0.45, 2.0],
  sanityDiscountRateRange: [10.8, 14.0],
  methodologyNote:
    "Chemicals & Agri-Inputs taper China+1 CWIP expansion CapEx smoothly toward 1.15× D&A maintenance intensity without inflating capital-light consumer adhesives upward.",
};
