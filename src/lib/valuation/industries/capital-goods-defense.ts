import type { IndustryStrategy } from "../types";

/** Isolated Industry Strategy: Capital Goods & Defense (.agents/skills/ib-ind-capital-goods-defense/SKILL.md) */
export const capitalGoodsDefenseStrategy: IndustryStrategy = {
  slug: "ib-ind-capital-goods-defense",
  label: "Capital Goods, Defense & Aerospace",
  macroSector: "Industrials",
  benchmarkIndex: "NIFTY INDIA DEFENCE",
  primaryModel: "Two-Stage FCFF (Enterprise DCF)",
  useEquityDiscounting: false,
  unleveredBetaPrior: 0.95,
  incrementalEbitMargin: 0.21,
  maintenanceCapexDaMultiple: 1.15,
  steadyCapexBounds: [0.15, 0.32],
  fallbackSteadyCapexIntensity: 0.28,
  investingToCapexFactor: 0.62,
  growthBoundsPct: [9, 22],
  growthFadeFloorMultiplier: 0.74,
  liquidInvestmentsWeight: 0.65,
  otherAssetsCashWeight: 0.1,
  executionRiskSpreadPct: 0,
  holdCoDiscountPct: 0,
  sanityFvToCmpRange: [0.4, 2.1],
  sanityDiscountRateRange: [11.2, 14.5],
  methodologyNote:
    "Orderbook-backed Defense & Capital Goods exclude customer contract advances from financial debt and integrate quantified order-win catalysts (≥10% of TTM revenue).",
};
