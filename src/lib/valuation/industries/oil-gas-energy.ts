import type { IndustryStrategy } from "../types";

/** Isolated Industry Strategy: Oil, Gas & Integrated Energy (.agents/skills/ib-ind-oil-gas-energy/SKILL.md) */
export const oilGasEnergyStrategy: IndustryStrategy = {
  slug: "ib-ind-oil-gas-energy",
  label: "Oil, Gas & Integrated Energy",
  macroSector: "Energy",
  benchmarkIndex: "NIFTY OIL & GAS",
  primaryModel: "Two-Stage FCFF (Enterprise DCF)",
  useEquityDiscounting: false,
  unleveredBetaPrior: 0.88,
  incrementalEbitMargin: 0.18,
  maintenanceCapexDaMultiple: 1.25,
  steadyCapexBounds: [0.15, 0.4],
  fallbackSteadyCapexIntensity: 0.38,
  investingToCapexFactor: 0.72,
  growthBoundsPct: [5.5, 20],
  growthFadeFloorMultiplier: 0.72,
  liquidInvestmentsWeight: 0.65,
  otherAssetsCashWeight: 0.1,
  executionRiskSpreadPct: 0,
  holdCoDiscountPct: 0,
  sanityFvToCmpRange: [0.45, 2.0],
  sanityDiscountRateRange: [10.4, 13.5],
  methodologyNote:
    "Strictly enforces Consolidated energy + subsidiary cash flows, strips non-debt liabilities via Step 0 core debt checks, and tapers heavy O2C/5G/New Energy expansion CapEx toward 1.15× D&A.",
};
