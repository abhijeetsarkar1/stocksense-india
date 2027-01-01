import type { IndustryStrategy } from "../types";

/** Isolated Industry Strategy: Automobiles & Auto Ancillaries (.agents/skills/ib-ind-automobiles/SKILL.md) */
export const automobilesStrategy: IndustryStrategy = {
  slug: "ib-ind-automobiles",
  label: "Automobiles & Auto Ancillaries",
  macroSector: "Consumer Discretionary",
  benchmarkIndex: "NIFTY AUTO",
  primaryModel: "Two-Stage FCFF (Enterprise DCF)",
  useEquityDiscounting: false,
  unleveredBetaPrior: 0.92,
  incrementalEbitMargin: 0.18,
  maintenanceCapexDaMultiple: 1.15,
  steadyCapexBounds: [0.15, 0.36],
  fallbackSteadyCapexIntensity: 0.32,
  investingToCapexFactor: 0.65,
  growthBoundsPct: [7, 18],
  growthFadeFloorMultiplier: 0.72,
  liquidInvestmentsWeight: 0.68,
  otherAssetsCashWeight: 0.1,
  executionRiskSpreadPct: 0,
  holdCoDiscountPct: 0,
  sanityFvToCmpRange: [0.45, 2.0],
  sanityDiscountRateRange: [11.0, 14.2],
  methodologyNote:
    "Auto OEMs and ancillaries taper EV/tooling expansion CapEx smoothly toward 1.15× D&A maintenance levels while preserving strict Step 1 ↔ Step 3 debt parity.",
};
