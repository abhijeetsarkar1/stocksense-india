import type { IndustryStrategy } from "../types";

/** Isolated Industry Strategy: NBFCs, Capital Markets & Fintech (.agents/skills/ib-ind-nbfc-fintech/SKILL.md) */
export const nbfcFintechStrategy: IndustryStrategy = {
  slug: "ib-ind-nbfc-fintech",
  label: "NBFCs, Capital Markets & Fintech",
  macroSector: "Financial Services",
  benchmarkIndex: "NIFTY FIN SERVICE",
  primaryModel: "Two-Stage Equity Cash Flow (Bank/NBFC)",
  useEquityDiscounting: true,
  unleveredBetaPrior: 1.08,
  incrementalEbitMargin: 0.32,
  maintenanceCapexDaMultiple: 1.0,
  steadyCapexBounds: [0.18, 0.32],
  fallbackSteadyCapexIntensity: 0.24,
  investingToCapexFactor: 0.25,
  growthBoundsPct: [8, 22],
  growthFadeFloorMultiplier: 0.74,
  liquidInvestmentsWeight: 0,
  otherAssetsCashWeight: 0,
  executionRiskSpreadPct: 0,
  holdCoDiscountPct: 0,
  sanityFvToCmpRange: [0.4, 2.2],
  sanityDiscountRateRange: [11.5, 16.5],
  methodologyNote:
    "For NBFCs, HFCs, and financial lenders, borrowings fund the loan book rather than corporate capital structure; distributable Equity Cash Flows are discounted strictly at Cost of Equity (rₑ).",
};
