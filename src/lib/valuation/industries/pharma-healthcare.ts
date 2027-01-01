import type { IndustryStrategy } from "../types";

/** Isolated Industry Strategy: Pharma & Healthcare (.agents/skills/ib-ind-pharma-healthcare/SKILL.md) */
export const pharmaHealthcareStrategy: IndustryStrategy = {
  slug: "ib-ind-pharma-healthcare",
  label: "Pharma, CDMO, Hospitals & Diagnostics",
  macroSector: "Healthcare",
  benchmarkIndex: "NIFTY PHARMA",
  primaryModel: "Two-Stage FCFF (Enterprise DCF)",
  useEquityDiscounting: false,
  unleveredBetaPrior: 0.68,
  incrementalEbitMargin: 0.26,
  maintenanceCapexDaMultiple: 1.15,
  steadyCapexBounds: [0.14, 0.3],
  fallbackSteadyCapexIntensity: 0.26,
  investingToCapexFactor: 0.62,
  growthBoundsPct: [8, 18],
  growthFadeFloorMultiplier: 0.74,
  liquidInvestmentsWeight: 0.7,
  otherAssetsCashWeight: 0.12,
  executionRiskSpreadPct: 0,
  holdCoDiscountPct: 0,
  sanityFvToCmpRange: [0.45, 2.0],
  sanityDiscountRateRange: [9.8, 12.8],
  methodologyNote:
    "Defensive healthcare & pharma cash flows expense R&D directly inside OCF, taper facility/bed-expansion CapEx toward 1.15× D&A, and incorporate USFDA catalysts via the Catalyst Engine.",
};
