import type { IndustryStrategy } from "../types";

/** Isolated Industry Strategy: Consumer Internet & Quick Commerce (.agents/skills/ib-ind-consumer-internet/SKILL.md) */
export const consumerInternetStrategy: IndustryStrategy = {
  slug: "ib-ind-consumer-internet",
  label: "Consumer Internet & Digital Platforms",
  macroSector: "Consumer Discretionary",
  benchmarkIndex: "NIFTY INDIA DIGITAL",
  primaryModel: "Two-Stage FCFF (Enterprise DCF)",
  useEquityDiscounting: false,
  unleveredBetaPrior: 1.12,
  incrementalEbitMargin: 0.18,
  maintenanceCapexDaMultiple: 1.15,
  steadyCapexBounds: [0.14, 0.26],
  fallbackSteadyCapexIntensity: 0.22,
  investingToCapexFactor: 0.55,
  growthBoundsPct: [14, 28],
  growthFadeFloorMultiplier: 0.76,
  liquidInvestmentsWeight: 0.8,
  otherAssetsCashWeight: 0.15,
  executionRiskSpreadPct: 0,
  holdCoDiscountPct: 0,
  turnaroundTargetFcfMargin: 0.11,
  sanityFvToCmpRange: [0.35, 2.25],
  sanityDiscountRateRange: [12.0, 16.0],
  methodologyNote:
    "Digital & Quick Commerce platforms are modeled on operating-leverage cash ramp with dark-store CapEx tapering toward 22%–26% steady-state intensity and liquid IPO/QIP treasury cash recognized in Step 3.",
};
