import type { IndustryStrategy } from "../types";

/** Isolated Industry Strategy: Cement & Building Materials (.agents/skills/ib-ind-cement-building/SKILL.md) */
export const cementBuildingStrategy: IndustryStrategy = {
  slug: "ib-ind-cement-building",
  label: "Cement & Building Materials",
  macroSector: "Commodities",
  benchmarkIndex: "NIFTY COMMODITIES",
  primaryModel: "Two-Stage FCFF (Enterprise DCF)",
  useEquityDiscounting: false,
  unleveredBetaPrior: 0.85,
  incrementalEbitMargin: 0.22,
  maintenanceCapexDaMultiple: 1.05,
  steadyCapexBounds: [0.15, 0.28],
  fallbackSteadyCapexIntensity: 0.26,
  investingToCapexFactor: 0.65,
  growthBoundsPct: [8, 17],
  growthFadeFloorMultiplier: 0.78,
  liquidInvestmentsWeight: 0.65,
  otherAssetsCashWeight: 0.1,
  executionRiskSpreadPct: 0,
  holdCoDiscountPct: 0,
  sanityFvToCmpRange: [0.45, 2.0],
  sanityDiscountRateRange: [10.5, 13.6],
  methodologyNote:
    "Cement & building products taper clinker/grinding capacity CapEx smoothly toward 1.15× D&A maintenance levels while preserving low-NWC regional oligopoly cash conversion.",
};
