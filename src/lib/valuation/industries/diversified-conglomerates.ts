import type { IndustryStrategy } from "../types";

/** Isolated Industry Strategy: Diversified Conglomerates & HoldCos (.agents/skills/ib-ind-diversified-conglomerates/SKILL.md) */
export const diversifiedConglomeratesStrategy: IndustryStrategy = {
  slug: "ib-ind-diversified-conglomerates",
  label: "Diversified Conglomerates & HoldCos",
  macroSector: "Diversified",
  benchmarkIndex: "NIFTY 50",
  primaryModel: "SOTP-Adjusted Consolidated Valuation",
  useEquityDiscounting: true,
  unleveredBetaPrior: 1.02,
  incrementalEbitMargin: 0.22,
  maintenanceCapexDaMultiple: 1.15,
  steadyCapexBounds: [0.18, 0.32],
  fallbackSteadyCapexIntensity: 0.24,
  investingToCapexFactor: 0.5,
  growthBoundsPct: [8, 20],
  growthFadeFloorMultiplier: 0.74,
  liquidInvestmentsWeight: 0.65,
  otherAssetsCashWeight: 0.1,
  executionRiskSpreadPct: 0,
  holdCoDiscountPct: 0.12,
  sanityFvToCmpRange: [0.45, 2.0],
  sanityDiscountRateRange: [11.2, 14.8],
  methodologyNote:
    "Applies an institutional 12% SOTP Holding-Company / Minority-Interest discount to consolidated subsidiary cash flows so partially owned operating subsidiaries are not double-counted to parent shareholders.",
};
