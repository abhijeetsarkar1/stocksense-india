import type { IndustryStrategy } from "../types";

/** Isolated Industry Strategy: Pre-Profit, Turnaround & Distressed (.agents/skills/ib-ind-microcap-turnaround/SKILL.md) */
export const microcapTurnaroundStrategy: IndustryStrategy = {
  slug: "ib-ind-microcap-turnaround",
  label: "Pre-Profit, Turnaround & Special Situations",
  macroSector: "Special Situations",
  benchmarkIndex: "NIFTY SMALLCAP 250",
  primaryModel: "Normalized Margin-Recovery FCFF (Turnaround)",
  useEquityDiscounting: false,
  unleveredBetaPrior: 1.25,
  incrementalEbitMargin: 0.14,
  maintenanceCapexDaMultiple: 1.15,
  steadyCapexBounds: [0.15, 0.28],
  fallbackSteadyCapexIntensity: 0.22,
  investingToCapexFactor: 0.5,
  growthBoundsPct: [8, 22],
  growthFadeFloorMultiplier: 0.72,
  liquidInvestmentsWeight: 0.78,
  otherAssetsCashWeight: 0.15,
  executionRiskSpreadPct: 1.25,
  holdCoDiscountPct: 0,
  turnaroundTargetFcfMargin: 0.09,
  sanityFvToCmpRange: [0.35, 2.25],
  sanityDiscountRateRange: [13.2, 18.0],
  methodologyNote:
    "Values pre-profit / turnaround issuers on conservative normalized steady-state FCF margins discounted with a +125 bps execution risk premium, anchored by a liquid Net Cash liquidation floor.",
};
