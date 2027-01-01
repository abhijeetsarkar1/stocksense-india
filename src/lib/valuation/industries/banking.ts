import type { IndustryStrategy } from "../types";

/** Isolated Industry Strategy: Banking (.agents/skills/ib-ind-banking/SKILL.md) */
export const bankingStrategy: IndustryStrategy = {
  slug: "ib-ind-banking",
  label: "Banking (Private, PSU & SFB)",
  macroSector: "Financial Services",
  benchmarkIndex: "NIFTY BANK",
  primaryModel: "Two-Stage Equity Cash Flow (Bank/NBFC)",
  useEquityDiscounting: true,
  unleveredBetaPrior: 0.98,
  incrementalEbitMargin: 0.28,
  maintenanceCapexDaMultiple: 1.0,
  steadyCapexBounds: [0.18, 0.3],
  fallbackSteadyCapexIntensity: 0.25,
  investingToCapexFactor: 0.25,
  growthBoundsPct: [7, 19],
  growthFadeFloorMultiplier: 0.72,
  liquidInvestmentsWeight: 0,
  otherAssetsCashWeight: 0,
  executionRiskSpreadPct: 0,
  holdCoDiscountPct: 0,
  sanityFvToCmpRange: [0.45, 2.1],
  sanityDiscountRateRange: [11.0, 16.0],
  methodologyNote:
    "Deposits and interbank borrowings are raw operating inventory for banks, so distributable Equity Cash Flows (net of RBI Tier-1 capital retention) are discounted strictly at Cost of Equity (rₑ).",
};
