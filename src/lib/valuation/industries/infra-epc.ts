import type { IndustryStrategy } from "../types";

/** Isolated Industry Strategy: Infrastructure & EPC (.agents/skills/ib-ind-infra-epc/SKILL.md) */
export const infraEpcStrategy: IndustryStrategy = {
  slug: "ib-ind-infra-epc",
  label: "Infrastructure, EPC, Ports & Roads",
  macroSector: "Industrials",
  benchmarkIndex: "NIFTY INFRA",
  primaryModel: "Two-Stage FCFF (Enterprise DCF)",
  useEquityDiscounting: false,
  unleveredBetaPrior: 0.94,
  incrementalEbitMargin: 0.13,
  maintenanceCapexDaMultiple: 1.15,
  steadyCapexBounds: [0.16, 0.38],
  fallbackSteadyCapexIntensity: 0.34,
  investingToCapexFactor: 0.68,
  growthBoundsPct: [8, 18],
  growthFadeFloorMultiplier: 0.72,
  liquidInvestmentsWeight: 0.65,
  otherAssetsCashWeight: 0.1,
  executionRiskSpreadPct: 0,
  holdCoDiscountPct: 0,
  sanityFvToCmpRange: [0.45, 2.0],
  sanityDiscountRateRange: [10.5, 14.0],
  methodologyNote:
    "EPC, Ports, and Highway concessions taper construction CapEx toward 1.15× D&A maintenance levels while reconciling consolidated project borrowings consistently across WACC and Step 3.",
};
