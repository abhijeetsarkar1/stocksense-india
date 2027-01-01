import type { IndustryStrategy } from "../types";

/** Isolated Industry Strategy: Metals & Mining (.agents/skills/ib-ind-metals-mining/SKILL.md) */
export const metalsMiningStrategy: IndustryStrategy = {
  slug: "ib-ind-metals-mining",
  label: "Metals, Steel & Mining",
  macroSector: "Commodities",
  benchmarkIndex: "NIFTY METAL",
  primaryModel: "Two-Stage FCFF (Enterprise DCF)",
  useEquityDiscounting: false,
  unleveredBetaPrior: 1.05,
  incrementalEbitMargin: 0.25,
  maintenanceCapexDaMultiple: 1.15,
  steadyCapexBounds: [0.16, 0.38],
  fallbackSteadyCapexIntensity: 0.34,
  investingToCapexFactor: 0.7,
  growthBoundsPct: [5.5, 12],
  growthFadeFloorMultiplier: 0.7,
  liquidInvestmentsWeight: 0.68,
  otherAssetsCashWeight: 0.1,
  executionRiskSpreadPct: 0,
  holdCoDiscountPct: 0,
  sanityFvToCmpRange: [0.45, 2.0],
  sanityDiscountRateRange: [11.2, 15.0],
  methodologyNote:
    "Mid-cycle normalized FCFF caps commodity cash-flow growth at 12% to avoid extrapolating peak LME spreads, tapers smelter CapEx toward 1.15× D&A, and pairs with 2-Stage DDM for high-payout miners.",
};
