/**
 * StockSense MECE 22-Industry Investment Banking Valuation Engine
 * Grounded in Brealey, Myers, Allen & Edmans ("Principles of Corporate Finance", 14th Ed.)
 * and Aswath Damodaran, governed by `.agents/skills/ib-valuation-router/SKILL.md`.
 *
 * Pure, deterministic functions — zero network I/O, strictly typed.
 */
import { forecastProfitAndLoss } from "./analysis";
import type {
  FinancialStatements,
  HistoricalCandle,
  NewsItem,
  PeerRow,
  StatementTable,
  Stock,
} from "./stock-data";
import { applyNewsCatalysts } from "./valuation/catalysts";
import {
  ALL_INDUSTRY_SLUGS,
  INDUSTRY_STRATEGIES,
  resolveIndustryStrategy,
} from "./valuation/industries";
import {
  DEFAULT_TERMINAL_GROWTH_PCT,
  INDIA_CORPORATE_TAX_RATE,
  INDIA_ERP_PCT,
  INDIA_RISK_FREE_RATE_PCT,
  type AppliedCatalyst,
  type BetaEstimate,
  type BetaFallbackTier,
  type CatalystAdjustmentResult,
  type CatalystKind,
  type CostOfCapital,
  type DcfProjectionYear,
  type DcfValuation,
  type DdmValuation,
  type IndustrySlug,
  type IndustryStrategy,
  type PvgoDecomposition,
  type SanitizedValuationInputs,
  type ValuationPrimaryModel,
  type ValuationSensitivityOverrides,
  type ValuationSummary,
} from "./valuation/types";

// TODO: Re-enable 22-industry skill.md rules after BYOK valuation testing
const GENERAL_CORPORATE_STRATEGY: IndustryStrategy = {
  slug: "ib-ind-oil-gas-energy",
  label: "General Corporate Finance (DCF / DDM / PVGO)",
  macroSector: "General Equities",
  benchmarkIndex: "NIFTY 50",
  primaryModel: "Two-Stage FCFF (Enterprise DCF)",
  useEquityDiscounting: false,
  unleveredBetaPrior: 0.9,
  incrementalEbitMargin: 0.2,
  maintenanceCapexDaMultiple: 1.15,
  steadyCapexBounds: [0.15, 0.4],
  fallbackSteadyCapexIntensity: 0.36,
  investingToCapexFactor: 0.72,
  growthBoundsPct: [5.5, 22],
  growthFadeFloorMultiplier: 0.72,
  liquidInvestmentsWeight: 0.65,
  otherAssetsCashWeight: 0.1,
  executionRiskSpreadPct: 0,
  holdCoDiscountPct: 0,
  sanityFvToCmpRange: [0.35, 2.25],
  sanityDiscountRateRange: [9.0, 16.5],
  methodologyNote:
    "General corporate finance Two-Stage Unlevered FCFF DCF grounded in Brealey, Myers, Allen & Edmans (CAPM Beta, Market-Value WACC, maintenance CapEx taper, DDM, and PVGO).",
};

// TODO: Re-enable 22-industry skill.md rules after BYOK valuation testing
const GENERAL_BANK_STRATEGY: IndustryStrategy = {
  slug: "ib-ind-banking",
  label: "Financial Services (Equity Cash Flow)",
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
  growthBoundsPct: [7, 20],
  growthFadeFloorMultiplier: 0.72,
  liquidInvestmentsWeight: 0,
  otherAssetsCashWeight: 0,
  executionRiskSpreadPct: 0,
  holdCoDiscountPct: 0,
  sanityFvToCmpRange: [0.4, 2.2],
  sanityDiscountRateRange: [11.0, 16.5],
  methodologyNote:
    "General corporate finance Equity Cash Flow model for banks/NBFCs discounted strictly at CAPM Cost of Equity (rₑ).",
};

function selectBaselineStrategy(isBank: boolean | undefined): IndustryStrategy {
  return isBank ? GENERAL_BANK_STRATEGY : GENERAL_CORPORATE_STRATEGY;
}

export {
  ALL_INDUSTRY_SLUGS,
  DEFAULT_TERMINAL_GROWTH_PCT,
  INDIA_CORPORATE_TAX_RATE,
  INDIA_ERP_PCT,
  INDIA_RISK_FREE_RATE_PCT,
  INDUSTRY_STRATEGIES,
  applyNewsCatalysts,
  resolveIndustryStrategy,
};
export type {
  AppliedCatalyst,
  BetaEstimate,
  BetaFallbackTier,
  CatalystAdjustmentResult,
  CatalystKind,
  CostOfCapital,
  DcfProjectionYear,
  DcfValuation,
  DdmValuation,
  IndustrySlug,
  IndustryStrategy,
  PvgoDecomposition,
  SanitizedValuationInputs,
  ValuationPrimaryModel,
  ValuationSensitivityOverrides,
  ValuationSummary,
};

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

/** Institutional Blume adjustment (mean-reversion toward market beta 1.0): (2/3)*raw + (1/3)*1.0 */
export function applyBlumeAdjustment(rawBeta: number): number {
  return (2 / 3) * rawBeta + 1 / 3;
}

/* -------------------------------------------------------------------------- */
/*  1. Statement Extraction & Step 0 Data Hygiene Helpers                     */
/* -------------------------------------------------------------------------- */

function getLatestStatementValue(table: StatementTable | undefined, labelRe: RegExp): number | null {
  if (!table || !table.rows.length) return null;
  const row = table.rows.find((r) => labelRe.test(r.label));
  if (!row) return null;
  for (let i = row.values.length - 1; i >= 0; i--) {
    const v = row.values[i];
    if (typeof v === "number" && Number.isFinite(v)) return v;
  }
  return null;
}

function getAverageRecentStatementValue(
  table: StatementTable | undefined,
  labelRe: RegExp,
  count = 3,
): number | null {
  if (!table || !table.rows.length) return null;
  const row = table.rows.find((r) => labelRe.test(r.label));
  if (!row) return null;
  const vals: number[] = [];
  for (let i = row.values.length - 1; i >= 0 && vals.length < count; i--) {
    const v = row.values[i];
    if (typeof v === "number" && Number.isFinite(v)) vals.push(v);
  }
  if (!vals.length) return null;
  return vals.reduce((s, x) => s + x, 0) / vals.length;
}

/**
 * Step 0 — Mandatory Data Hygiene Gate (`.agents/skills/ib-valuation-router/SKILL.md`).
 * Normalizes units to ₹ Crores, cross-checks bonus/split-adjusted diluted shares,
 * clamps effective tax rate to [15%, 35%], derives missing D&A via EBITDA - EBIT,
 * normalizes CapEx via Math.abs, and separates core financial borrowings from non-debt liabilities.
 */
export function sanitizeValuationInputs(
  stock: Stock,
  statements?: FinancialStatements | undefined,
  strategyOverride?: IndustryStrategy | undefined,
): SanitizedValuationInputs {
  const pl = statements?.profitLoss;
  const bs = statements?.balanceSheet;
  const cf = statements?.cashFlow;

  const latestOpProfitCr = getLatestStatementValue(pl, /^(operating\s*profit|financing\s*profit)/i);
  const latestNetProfitCr = getLatestStatementValue(pl, /^net\s*profit/i);

  // TODO: Re-enable 22-industry skill.md rules after BYOK valuation testing
  // const strategy =
  //   strategyOverride ??
  //   resolveIndustryStrategy(stock.sector, stock.industry, undefined, {
  //     ticker: stock.ticker,
  //     isBank: stock.isBank,
  //     latestNetProfitCr,
  //     latestOpProfitCr,
  //   });
  const strategy = strategyOverride ?? selectBaselineStrategy(stock.isBank);

  // 1. Unit normalization to ₹ Crores (guard against raw INR rupee Market Cap values > 1e9)
  const rawMcap = Number.isFinite(stock.marketCapCr) && stock.marketCapCr > 0 ? stock.marketCapCr : 1;
  const marketCapCr = rawMcap > 1e9 ? rawMcap / 1e7 : rawMcap;
  const currentPrice = Math.max(Number.isFinite(stock.price) ? stock.price : 0.01, 0.01);

  // 2. Bonus/split-adjusted diluted shares: Market Cap ÷ CMP, cross-checked against P&L Net Profit ÷ EPS
  const dilutedSharesCr = Math.max(marketCapCr / currentPrice, 0.01);
  const latestEps = getLatestStatementValue(pl, /^eps\b/i);
  const impliedPlSharesCr =
    latestNetProfitCr !== null && latestNetProfitCr > 0 && latestEps !== null && latestEps > 0
      ? round2(latestNetProfitCr / latestEps)
      : null;

  // 3. Effective tax rate clamped strictly to [15%, 35%] (default 25.17% India Section 115BAA when missing/non-positive)
  const rawTaxPct = getLatestStatementValue(pl, /^tax\s*%/i);
  const latestPbt = getLatestStatementValue(pl, /^profit\s*before\s*tax/i);
  let effectiveTaxRate = INDIA_CORPORATE_TAX_RATE;
  if (rawTaxPct !== null && rawTaxPct > 0) {
    effectiveTaxRate = clamp(rawTaxPct, 15, 35) / 100;
  } else if (
    latestPbt !== null &&
    latestPbt > 0 &&
    latestNetProfitCr !== null &&
    latestNetProfitCr > 0 &&
    latestNetProfitCr < latestPbt
  ) {
    const derivedTaxPct = ((latestPbt - latestNetProfitCr) / latestPbt) * 100;
    effectiveTaxRate = clamp(derivedTaxPct, 15, 35) / 100;
  }

  // 4. D&A extraction: explicit Depreciation row -> derived EBITDA - EBIT -> fallback proxy
  const latestInterestCr = getLatestStatementValue(pl, /^interest$/i);
  const latestOtherIncome = getLatestStatementValue(pl, /^other\s*income/i) ?? 0;
  const explicitDa = getLatestStatementValue(pl, /^depreciation/i);

  let depreciationCr: number | null = null;
  let depreciationSource: SanitizedValuationInputs["depreciationSource"] = "none";

  if (explicitDa !== null && explicitDa > 0) {
    depreciationCr = Math.abs(explicitDa);
    depreciationSource = "explicit";
  } else if (latestOpProfitCr !== null && latestOpProfitCr > 0 && latestPbt !== null) {
    const derivedEbit = latestPbt + Math.max(0, latestInterestCr ?? 0) - latestOtherIncome;
    const derivedDa = latestOpProfitCr - derivedEbit;
    if (derivedDa > latestOpProfitCr * 0.02 && derivedDa < latestOpProfitCr * 0.65) {
      depreciationCr = derivedDa;
      depreciationSource = "ebitda-minus-ebit";
    }
  }
  if (depreciationCr === null && latestOpProfitCr !== null && latestOpProfitCr > 0) {
    depreciationCr = latestOpProfitCr * 0.16;
    depreciationSource = "proxy";
  }

  // 5. Core Financial Borrowings vs. Ind AS 116 leases / non-debt liabilities & Cash & Liquid Investments
  const useEquityDisc = stock.isBank || strategy.useEquityDiscounting;
  const borrowingsBs = getLatestStatementValue(bs, /^borrowings/i);
  const equityCap = getLatestStatementValue(bs, /^equity\s*capital/i) ?? 0;
  const reserves = getLatestStatementValue(bs, /^reserves/i) ?? 0;
  const bookEquityCr = Math.max(0, equityCap + reserves);
  const deRatio = stock.metrics.debtEquity?.value ?? 0;

  const reportedDebtCr = Math.max(
    0,
    borrowingsBs !== null
      ? Math.abs(borrowingsBs)
      : bookEquityCr > 0
        ? deRatio * bookEquityCr
        : deRatio * (marketCapCr / Math.max(stock.metrics.pb?.value ?? 3, 1)),
  );

  let coreDebtRaw = reportedDebtCr;
  if (!useEquityDisc && reportedDebtCr > 500 && latestInterestCr !== null && latestInterestCr > 0) {
    const rawImpliedRdPct = (latestInterestCr / reportedDebtCr) * 100;
    if (rawImpliedRdPct < 7.2) {
      const impliedCoreDebt = latestInterestCr / 0.08;
      coreDebtRaw = clamp(impliedCoreDebt, reportedDebtCr * 0.72, reportedDebtCr);
    }
  }
  const coreDebtCr = useEquityDisc ? 0 : Math.max(0, Math.round(coreDebtRaw));

  const investmentsBs = getLatestStatementValue(bs, /^investments/i);
  const otherAssetsBs = getLatestStatementValue(bs, /^other\s*assets/i);
  const cashCr = Math.max(
    0,
    Math.round(
      useEquityDisc
        ? 0
        : investmentsBs !== null
          ? Math.abs(investmentsBs) * strategy.liquidInvestmentsWeight +
            Math.max(0, otherAssetsBs ?? 0) * strategy.otherAssetsCashWeight
          : marketCapCr * 0.03,
    ),
  );

  // 6. Explicit CapEx row normalized strictly as positive magnitude (Math.abs)
  const rawCapexRow = getLatestStatementValue(cf, /(fixed\s*assets?\s*purchased|capital\s*expenditure|\bcapex\b)/i);
  const explicitCapexCr =
    rawCapexRow !== null && Math.abs(rawCapexRow) > 0 ? Math.abs(rawCapexRow) : null;

  return {
    marketCapCr,
    currentPrice,
    dilutedSharesCr,
    impliedPlSharesCr,
    effectiveTaxRate,
    depreciationCr,
    depreciationSource,
    coreDebtCr,
    cashCr,
    netDebtCr: coreDebtCr - cashCr,
    latestInterestCr,
    latestOpProfitCr,
    latestNetProfitCr,
    explicitCapexCr,
  };
}

/* -------------------------------------------------------------------------- */
/*  2. 3-Tier CAPM Beta Calculator (Ch. 7, 8, 9 & 18)                         */
/* -------------------------------------------------------------------------- */

export function computeStockBeta(params: {
  stockHistory?: HistoricalCandle[] | undefined;
  niftyHistory?: HistoricalCandle[] | undefined;
  yahooBeta?: number | undefined;
  sector?: string | undefined;
  industry?: string | undefined;
  basicIndustry?: string | undefined;
  ticker?: string | undefined;
  debtToEquity?: number | undefined;
  isBank?: boolean | undefined;
  taxRate?: number | undefined;
  strategy?: IndustryStrategy | undefined;
}): BetaEstimate {
  const taxRate = params.taxRate ?? INDIA_CORPORATE_TAX_RATE;
  // TODO: Re-enable 22-industry skill.md rules after BYOK valuation testing
  // const strategy =
  //   params.strategy ??
  //   resolveIndustryStrategy(params.sector, params.industry, params.basicIndustry, {
  //     ticker: params.ticker,
  //     isBank: params.isBank,
  //   });
  const strategy = params.strategy ?? selectBaselineStrategy(params.isBank);
  const benchmarkIndex = strategy.benchmarkIndex;

  // --- Tier 1: Live OLS Regression vs. Nifty 50 (^NSEI) ---
  if (params.stockHistory && params.niftyHistory && params.stockHistory.length >= 61 && params.niftyHistory.length >= 61) {
    const niftyByDate = new Map<string, number>();
    for (const c of params.niftyHistory) {
      if (c.date && Number.isFinite(c.close) && c.close > 0) {
        niftyByDate.set(c.date.slice(0, 10), c.close);
      }
    }

    const aligned: { sClose: number; mClose: number }[] = [];
    for (const c of params.stockHistory) {
      const key = c.date?.slice(0, 10);
      if (!key || !Number.isFinite(c.close) || c.close <= 0) continue;
      const mClose = niftyByDate.get(key);
      if (mClose !== undefined && mClose > 0) {
        aligned.push({ sClose: c.close, mClose });
      }
    }

    if (aligned.length >= 61) {
      const stockReturns: number[] = [];
      const marketReturns: number[] = [];
      for (let i = 1; i < aligned.length; i++) {
        const prev = aligned[i - 1]!;
        const curr = aligned[i]!;
        const rs = (curr.sClose - prev.sClose) / prev.sClose;
        const rm = (curr.mClose - prev.mClose) / prev.mClose;
        if (Number.isFinite(rs) && Number.isFinite(rm) && Math.abs(rs) < 0.35 && Math.abs(rm) < 0.25) {
          stockReturns.push(rs);
          marketReturns.push(rm);
        }
      }

      if (stockReturns.length >= 60) {
        const n = stockReturns.length;
        let meanS = 0;
        let meanM = 0;
        for (let i = 0; i < n; i++) {
          meanS += stockReturns[i]!;
          meanM += marketReturns[i]!;
        }
        meanS /= n;
        meanM /= n;

        let cov = 0;
        let varM = 0;
        let varS = 0;
        for (let i = 0; i < n; i++) {
          const ds = stockReturns[i]! - meanS;
          const dm = marketReturns[i]! - meanM;
          cov += ds * dm;
          varM += dm * dm;
          varS += ds * ds;
        }

        if (varM > 1e-12) {
          const rawBeta = round2(clamp(cov / varM, 0.25, 2.8));
          const adjustedBeta = round2(clamp(applyBlumeAdjustment(rawBeta), 0.35, 2.5));
          const rSquared = varS > 1e-12 ? round2(clamp((cov * cov) / (varS * varM), 0, 1)) : 0;

          return {
            tier: "nifty-ols",
            rawBeta,
            adjustedBeta,
            benchmarkIndex,
            sourceLabel: `Tier 1 · Nifty 50 OLS Regression (${n}d, Blume-adjusted · Sector: ${benchmarkIndex})`,
            rSquared,
            dataPointsUsed: n,
          };
        }
      }
    }
  }

  // --- Tier 2: Yahoo Finance Key Statistics Reported Beta ---
  if (typeof params.yahooBeta === "number" && Number.isFinite(params.yahooBeta) && params.yahooBeta > 0) {
    const rawBeta = round2(clamp(params.yahooBeta, 0.35, 2.5));
    const adjustedBeta = round2(clamp(applyBlumeAdjustment(rawBeta), 0.35, 2.5));
    return {
      tier: "yahoo-stats",
      rawBeta,
      adjustedBeta,
      benchmarkIndex,
      sourceLabel: `Tier 2 · Yahoo Finance Key Statistics (Blume-adjusted · ${benchmarkIndex})`,
      rSquared: null,
      dataPointsUsed: 0,
    };
  }

  // --- Tier 3: Hamada / MM Formula Relevered Sector Unlevered Beta (Ch. 18) ---
  const betaA = strategy.unleveredBetaPrior;
  const skipLeverage = Boolean(params.isBank) || strategy.useEquityDiscounting;
  const de = skipLeverage ? 0 : Math.max(0, Math.min(params.debtToEquity ?? 0.25, 3.5));
  const relevered = skipLeverage ? betaA : betaA * (1 + (1 - taxRate) * de);
  const rawBeta = round2(clamp(relevered, 0.4, 2.2));
  const adjustedBeta = round2(clamp(applyBlumeAdjustment(rawBeta), 0.45, 2.1));

  return {
    tier: "hamada-sector",
    rawBeta,
    adjustedBeta,
    benchmarkIndex,
    sourceLabel: skipLeverage
      ? `Tier 3 · ${strategy.label} Equity Beta Prior (${benchmarkIndex})`
      : `Tier 3 · Hamada Relevered ${strategy.label} Beta (βₐ ${betaA.toFixed(2)}, D/E ${de.toFixed(2)}x · ${benchmarkIndex})`,
    rSquared: null,
    dataPointsUsed: 0,
    unleveredSectorBeta: betaA,
  };
}

/* -------------------------------------------------------------------------- */
/*  3. CAPM Cost of Equity (r_e) & After-Tax WACC (Ch. 8 & 18)                */
/* -------------------------------------------------------------------------- */

export function computeCostOfCapital(params: {
  stock: Stock;
  beta: BetaEstimate;
  statements?: FinancialStatements | undefined;
  discountRateDeltaPct?: number | undefined;
  strategy?: IndustryStrategy | undefined;
}): { costOfCapital: CostOfCapital; totalDebtCr: number; cashCr: number } {
  const { stock, beta, statements } = params;
  const delta = clamp(params.discountRateDeltaPct ?? 0, -2.5, 2.5);

  const clean = sanitizeValuationInputs(stock, statements, params.strategy);
  // TODO: Re-enable 22-industry skill.md rules after BYOK valuation testing
  // const strategy =
  //   params.strategy ??
  //   resolveIndustryStrategy(stock.sector, stock.industry, undefined, {
  //     ticker: stock.ticker,
  //     isBank: stock.isBank,
  //     latestNetProfitCr: clean.latestNetProfitCr,
  //     latestOpProfitCr: clean.latestOpProfitCr,
  //   });
  const strategy = params.strategy ?? selectBaselineStrategy(stock.isBank);

  const rf = INDIA_RISK_FREE_RATE_PCT;
  const erp = INDIA_ERP_PCT;
  const baseRe = rf + beta.adjustedBeta * erp + strategy.executionRiskSpreadPct;
  const costOfEquityPct = round2(clamp(baseRe + delta, 8.0, 24.0));

  const totalDebtCr = clean.coreDebtCr;
  const cashCr = clean.cashCr;
  const effectiveTaxRate = clean.effectiveTaxRate;
  const latestInterest = clean.latestInterestCr;

  // Implied pre-tax cost of debt k_d = Interest / Core Financial Debt (bounded to Indian corporate bond yields)
  const impliedRd =
    latestInterest !== null && latestInterest > 0 && totalDebtCr > 0
      ? (latestInterest / totalDebtCr) * 100
      : 8.5;
  const preTaxCostOfDebtPct = round2(clamp(impliedRd, 7.0, 12.5));
  const afterTaxCostOfDebtPct = round2(preTaxCostOfDebtPct * (1 - effectiveTaxRate));

  // Single Source of Truth for Debt (SKILL.md Step 1):
  // E = Market Cap, D = exact same Core Financial Borrowings subtracted in Step 3 bridge.
  // Only treat as debt-free (E 100% / D 0%, After-Tax Debt: N/A) when Core Financial Borrowings === 0.
  const useEquityDisc = stock.isBank || strategy.useEquityDiscounting;
  const marketCapCr = clean.marketCapCr;
  const totalCapital = marketCapCr + totalDebtCr;
  const isDebtFree = !useEquityDisc && totalDebtCr === 0;

  if (useEquityDisc || isDebtFree) {
    return {
      costOfCapital: {
        riskFreeRatePct: rf,
        erpPct: erp,
        costOfEquityPct,
        preTaxCostOfDebtPct,
        afterTaxCostOfDebtPct,
        taxRatePct: round2(effectiveTaxRate * 100),
        equityWeightPct: 100,
        debtWeightPct: 0,
        waccPct: costOfEquityPct,
        discountRatePct: costOfEquityPct,
        discountRateLabel: "Cost of Equity (rₑ)",
        isDebtFree: !useEquityDisc,
      },
      totalDebtCr,
      cashCr,
    };
  }

  const wE = marketCapCr / totalCapital;
  const wD = totalDebtCr / totalCapital;
  const waccBase = wE * baseRe + wD * afterTaxCostOfDebtPct;
  const waccPct = round2(clamp(waccBase + delta, 7.5, 22.0));
  const debtWeightPct = round2(wD * 100);
  const equityWeightPct = round2(100 - debtWeightPct);

  return {
    costOfCapital: {
      riskFreeRatePct: rf,
      erpPct: erp,
      costOfEquityPct,
      preTaxCostOfDebtPct,
      afterTaxCostOfDebtPct,
      taxRatePct: round2(effectiveTaxRate * 100),
      equityWeightPct,
      debtWeightPct,
      waccPct,
      discountRatePct: waccPct,
      discountRateLabel: "WACC",
      isDebtFree: false,
    },
    totalDebtCr,
    cashCr,
  };
}

/* -------------------------------------------------------------------------- */
/*  4. Master Intrinsic Valuation Orchestrator (22-Industry Router + Catalysts)*/
/* -------------------------------------------------------------------------- */

export function computeIntrinsicValuation(params: {
  stock: Stock;
  statements?: FinancialStatements | undefined;
  peers?: PeerRow[] | undefined;
  newsItems?: NewsItem[] | undefined;
  niftyHistory?: HistoricalCandle[] | undefined;
  yahooBeta?: number | undefined;
  overrides?: ValuationSensitivityOverrides | undefined;
  basicIndustry?: string | undefined;
}): ValuationSummary {
  const { stock, statements, peers, newsItems, niftyHistory, yahooBeta, overrides, basicIndustry } = params;

  const plTable = statements?.profitLoss;
  const cfTable = statements?.cashFlow;
  // TODO: Re-enable 22-industry skill.md rules after BYOK valuation testing
  // const rawOpProfit = getLatestStatementValue(plTable, /^(operating\s*profit|financing\s*profit)/i);
  // const rawNetProfit = getLatestStatementValue(plTable, /^net\s*profit/i);
  // const strategy = resolveIndustryStrategy(stock.sector, stock.industry, basicIndustry, {
  //   ticker: stock.ticker,
  //   isBank: stock.isBank,
  //   latestNetProfitCr: rawNetProfit,
  //   latestOpProfitCr: rawOpProfit,
  // });
  void basicIndustry;
  void newsItems;
  const strategy = selectBaselineStrategy(stock.isBank);

  const clean = sanitizeValuationInputs(stock, statements, strategy);
  const useEquityDisc = stock.isBank || strategy.useEquityDiscounting;

  const beta = computeStockBeta({
    stockHistory: stock.history,
    niftyHistory,
    yahooBeta,
    sector: stock.sector,
    industry: stock.industry,
    basicIndustry,
    ticker: stock.ticker,
    debtToEquity: stock.metrics.debtEquity?.value,
    isBank: stock.isBank,
    taxRate: clean.effectiveTaxRate,
    strategy,
  });

  const { costOfCapital, totalDebtCr, cashCr } = computeCostOfCapital({
    stock,
    beta,
    statements,
    discountRateDeltaPct: overrides?.discountRateDeltaPct,
    strategy,
  });

  const discountRatePct = costOfCapital.discountRatePct;
  const r = discountRatePct / 100;
  const re = costOfCapital.costOfEquityPct / 100;

  // Bound terminal growth strictly below discount rate by at least 1.5%
  const requestedG = overrides?.terminalGrowthPct ?? DEFAULT_TERMINAL_GROWTH_PCT;
  const maxSafeG = Math.max(2.0, discountRatePct - 1.5);
  const terminalGrowthPct = round2(clamp(requestedG, 2.5, Math.min(6.5, maxSafeG)));
  const gTerm = terminalGrowthPct / 100;

  const price = clean.currentPrice;
  const dilutedSharesCr = clean.dilutedSharesCr;

  // Pull 5-year balanced P&L forecast if available
  const forecast =
    plTable && plTable.periods.length >= 2
      ? forecastProfitAndLoss(plTable, stock, {
          persona: "balanced",
          peers,
          horizonYears: 5,
          historyYears: 5,
        })
      : null;

  const latestSales = getLatestStatementValue(plTable, /^(sales|revenue)/i);
  const latestOpProfit = clean.latestOpProfitCr;
  const latestNetProfit = clean.latestNetProfitCr;
  const latestDepreciation = clean.depreciationCr;
  const latestInterest = clean.latestInterestCr;
  const effectiveTaxRate = clean.effectiveTaxRate;

  const peVal = stock.metrics.pe?.value;
  const impliedNetProfitCr =
    latestNetProfit !== null && latestNetProfit > 0
      ? latestNetProfit
      : peVal && peVal > 0
        ? clean.marketCapCr / peVal
        : clean.marketCapCr / 24;

  const avgOcfCr = getAverageRecentStatementValue(cfTable, /cash\s*from\s*operating/i, 3);
  const latestOcfCr = getLatestStatementValue(cfTable, /cash\s*from\s*operating/i);
  const avgInvestingCr = getAverageRecentStatementValue(cfTable, /cash\s*from\s*investing/i, 3);
  const latestFcfRow = getLatestStatementValue(cfTable, /^free\s*cash\s*flow/i);

  // True Unlevered Operating Cash Flow (FCFF pre-CapEx) with Ind AS 7 vs. post-interest reconciliation
  const daProxy = latestDepreciation ?? (latestOpProfit !== null && latestOpProfit > 0 ? latestOpProfit * 0.16 : 0);
  const nopatPlusDa =
    latestOpProfit !== null && latestOpProfit > 0
      ? Math.max(0, latestOpProfit - daProxy) * (1 - effectiveTaxRate) + daProxy
      : 0;

  let afterTaxInterestAddBackCr = 0;
  let estimatedUnleveredOcfCr: number;

  const isTurnaroundDepressed =
    strategy.turnaroundTargetFcfMargin !== undefined &&
    latestSales !== null &&
    latestSales > 0 &&
    (latestOcfCr === null || latestOcfCr <= latestSales * 0.04);

  if (isTurnaroundDepressed && latestSales !== null && strategy.turnaroundTargetFcfMargin !== undefined) {
    // Normalized unit-economics cash-flow anchor for pre-profit / turnaround issuers
    estimatedUnleveredOcfCr = Math.max(1, latestSales * (strategy.turnaroundTargetFcfMargin / (1 - strategy.fallbackSteadyCapexIntensity)));
  } else if (latestOcfCr !== null && latestOcfCr > 0) {
    const withinNormalBand =
      avgOcfCr === null || avgOcfCr <= 0 || (latestOcfCr >= avgOcfCr * 0.6 && latestOcfCr <= avgOcfCr * 1.55);
    const baseReportedOcf = withinNormalBand ? latestOcfCr : latestOcfCr * 0.65 + avgOcfCr * 0.35;

    if (!useEquityDisc && latestInterest !== null && latestInterest > 0) {
      if (nopatPlusDa > 0 && baseReportedOcf > nopatPlusDa * 1.05) {
        afterTaxInterestAddBackCr = -latestInterest * effectiveTaxRate;
        estimatedUnleveredOcfCr = Math.max(nopatPlusDa, baseReportedOcf + afterTaxInterestAddBackCr);
      } else {
        afterTaxInterestAddBackCr = latestInterest * (1 - effectiveTaxRate);
        estimatedUnleveredOcfCr = baseReportedOcf + afterTaxInterestAddBackCr;
      }
    } else {
      estimatedUnleveredOcfCr = baseReportedOcf;
    }
  } else if (nopatPlusDa > 0) {
    estimatedUnleveredOcfCr = nopatPlusDa;
  } else {
    afterTaxInterestAddBackCr =
      !useEquityDisc && latestInterest !== null && latestInterest > 0
        ? latestInterest * (1 - effectiveTaxRate)
        : 0;
    estimatedUnleveredOcfCr = impliedNetProfitCr * 1.18 + afterTaxInterestAddBackCr;
  }

  // CapEx estimation normalized strictly as positive outflow magnitude (Math.abs)
  let baseCapexCr: number;
  if (useEquityDisc) {
    baseCapexCr = Math.max(0, impliedNetProfitCr * strategy.fallbackSteadyCapexIntensity);
  } else if (clean.explicitCapexCr !== null) {
    baseCapexCr = Math.min(Math.abs(clean.explicitCapexCr), estimatedUnleveredOcfCr * 0.65);
  } else if (
    latestFcfRow !== null &&
    latestOcfCr !== null &&
    latestOcfCr > 0 &&
    latestFcfRow > 0 &&
    latestFcfRow < latestOcfCr
  ) {
    baseCapexCr = Math.abs(latestOcfCr - latestFcfRow);
  } else if (avgInvestingCr !== null && avgInvestingCr < 0) {
    baseCapexCr = Math.min(
      Math.abs(avgInvestingCr) * strategy.investingToCapexFactor,
      estimatedUnleveredOcfCr * 0.62,
    );
  } else if (latestDepreciation !== null && latestDepreciation > 0) {
    baseCapexCr = Math.min(
      Math.abs(latestDepreciation) * strategy.maintenanceCapexDaMultiple,
      estimatedUnleveredOcfCr * 0.55,
    );
  } else {
    baseCapexCr = estimatedUnleveredOcfCr * strategy.fallbackSteadyCapexIntensity;
  }

  const baseOcfCr = useEquityDisc ? Math.max(1, impliedNetProfitCr) : Math.max(1, estimatedUnleveredOcfCr);
  const baseCapexIntensity = clamp(baseCapexCr / baseOcfCr, 0.06, 0.65);

  // Taper expansion CapEx smoothly toward industry specialist steady-state maintenance intensity (~1.15x D&A)
  let targetCapexIntensity: number;
  if (useEquityDisc) {
    targetCapexIntensity = clamp(strategy.steadyCapexBounds[0] + 0.02, 0.16, baseCapexIntensity);
  } else {
    const [minCapex, maxCapex] = strategy.steadyCapexBounds;
    const maintenanceIntensity =
      latestDepreciation !== null && latestDepreciation > 0
        ? clamp((latestDepreciation * strategy.maintenanceCapexDaMultiple) / baseOcfCr, minCapex, maxCapex)
        : strategy.fallbackSteadyCapexIntensity;
    targetCapexIntensity = Math.min(baseCapexIntensity, maintenanceIntensity);
  }

  const baseFcfCr = Math.max(baseOcfCr * 0.18, baseOcfCr - baseCapexCr);

  // Determine 5-year cash-flow growth trajectory bounded by the industry specialist strategy
  const forecastCagr =
    forecast?.assumptions.projectedProfitCagrPct ?? forecast?.assumptions.projectedSalesCagrPct;
  const historicalCagr = stock.metrics.profitCagr5?.value ?? stock.metrics.revCagr5?.value;
  const blendedCagr =
    forecastCagr !== undefined && forecastCagr !== null && historicalCagr !== undefined
      ? forecastCagr * 0.6 + historicalCagr * 0.4
      : (forecastCagr ?? historicalCagr ?? 11);
  const [minG, maxG] = strategy.growthBoundsPct;
  const year1GrowthPct = clamp(blendedCagr, minG, maxG);

  const forecastPeriods = forecast
    ? forecast.table.periods.slice(forecast.forecastStartIndex, forecast.forecastStartIndex + 5)
    : [];
  const baseYearNum = new Date().getFullYear();

  const rawProjections: DcfProjectionYear[] = [];
  let runningOcf = baseOcfCr;

  for (let yr = 1; yr <= 5; yr++) {
    const fadeWeight = (yr - 1) / 4;
    const stepGrowthPct =
      year1GrowthPct * (1 - fadeWeight) +
      Math.max(terminalGrowthPct + 1.5, year1GrowthPct * strategy.growthFadeFloorMultiplier) * fadeWeight;
    const g = stepGrowthPct / 100;

    runningOcf = runningOcf * (1 + g);

    const taperWeight = yr / 5;
    const yearCapexIntensity =
      baseCapexIntensity * (1 - taperWeight) + targetCapexIntensity * taperWeight;
    const yearCapex = runningOcf * yearCapexIntensity;

    const fcfCr = Math.max(1, runningOcf - yearCapex);
    const discountFactor = 1 / Math.pow(1 + r, yr);
    const pvCr = fcfCr * discountFactor;

    const periodLabel = forecastPeriods[yr - 1] ?? `FY${baseYearNum + yr}E`;
    rawProjections.push({
      yearIndex: yr,
      periodLabel,
      ocfCr: Math.round(runningOcf),
      capexCr: Math.round(yearCapex),
      fcfCr: Math.round(fcfCr),
      discountFactor: Number(discountFactor.toFixed(4)),
      pvCr: Math.round(pvCr),
    });
  }

  // TODO: Re-enable 22-industry skill.md rules after BYOK valuation testing
  // const catalystResult = applyNewsCatalysts(rawProjections, newsItems, {
  //   ttmSalesCr: latestSales,
  //   effectiveTaxRate,
  //   discountRate: r,
  //   totalDebtCr,
  //   strategy,
  // });
  const catalystResult: CatalystAdjustmentResult = {
    adjustedProjections: rawProjections,
    netDebtDeltaCr: 0,
    catalysts: [],
  };

  const projections = catalystResult.adjustedProjections;
  const pvExplicitCr = projections.reduce((s, p) => s + p.pvCr, 0);

  // Gordon Growing Perpetuity Terminal Value at Year 5: TV_5 = FCFF_5 * (1 + g) / (r - g)
  const fcfYear5 = projections[projections.length - 1]?.fcfCr ?? baseFcfCr;
  const terminalValueCr = (fcfYear5 * (1 + gTerm)) / Math.max(r - gTerm, 0.015);
  const pvTerminalCr = terminalValueCr / Math.pow(1 + r, 5);

  const enterpriseValueCr = pvExplicitCr + pvTerminalCr;
  const effectiveDebtCr = useEquityDisc ? 0 : Math.max(0, totalDebtCr + catalystResult.netDebtDeltaCr);
  const effectiveCashCr = useEquityDisc ? 0 : cashCr;

  const preDiscountEquityCr = useEquityDisc
    ? enterpriseValueCr
    : Math.max(0, enterpriseValueCr + effectiveCashCr - effectiveDebtCr);

  const holdCoDiscountCr =
    strategy.holdCoDiscountPct > 0 ? Math.round(preDiscountEquityCr * strategy.holdCoDiscountPct) : 0;
  let equityValueCr = Math.max(0, preDiscountEquityCr - holdCoDiscountCr);

  // Turnaround Liquidation Floor: never value a net-cash turnaround below 0.85x Net Cash
  if (strategy.slug === "ib-ind-microcap-turnaround" && effectiveCashCr > effectiveDebtCr) {
    const netCashFloor = (effectiveCashCr - effectiveDebtCr) * 0.85;
    equityValueCr = Math.max(equityValueCr, netCashFloor);
  }

  const fairValuePerShare = round2(Math.max(1, equityValueCr / dilutedSharesCr));
  // Unified Margin of Safety / Implied Upside formula: ((fairValue - currentPrice) / currentPrice) * 100
  const marginOfSafetyPct = round2(((fairValuePerShare - price) / price) * 100);
  const upsidePct = marginOfSafetyPct;

  const stance: DcfValuation["stance"] =
    marginOfSafetyPct >= 12 ? "Undervalued" : marginOfSafetyPct <= -12 ? "Richly Priced" : "Fairly Priced";

  const baseCapexIntensityPct = round2(baseCapexIntensity * 100);
  const terminalCapexIntensityPct = round2(targetCapexIntensity * 100);

  const reportingBasis: DcfValuation["reportingBasis"] = statements?.reportingBasis
    ? statements.reportingBasis
    : statements?.isLive
      ? "consolidated"
      : "estimated";

  const dcf: DcfValuation = {
    methodology: strategy.primaryModel,
    reportingBasis,
    baseOcfCr: Math.round(baseOcfCr),
    afterTaxInterestAddBackCr: Math.round(afterTaxInterestAddBackCr),
    effectiveTaxRatePct: round2(effectiveTaxRate * 100),
    baseCapexCr: Math.round(baseCapexCr),
    baseCapexIntensityPct,
    terminalCapexIntensityPct,
    baseFcfCr: Math.round(baseFcfCr),
    terminalGrowthPct,
    discountRatePct,
    projections,
    pvExplicitCr: Math.round(pvExplicitCr),
    terminalValueCr: Math.round(terminalValueCr),
    pvTerminalCr: Math.round(pvTerminalCr),
    enterpriseValueCr: Math.round(enterpriseValueCr),
    cashCr: Math.round(effectiveCashCr),
    totalDebtCr: Math.round(effectiveDebtCr),
    holdCoDiscountCr,
    equityValueCr: Math.round(equityValueCr),
    dilutedSharesCr: round2(dilutedSharesCr),
    fairValuePerShare,
    upsidePct,
    marginOfSafetyPct,
    stance,
    notes: useEquityDisc
      ? strategy.methodologyNote
      : `${strategy.methodologyNote} Unlevered FCFF (${afterTaxInterestAddBackCr >= 0 ? `+₹${Math.round(afterTaxInterestAddBackCr).toLocaleString("en-IN")} Cr after-tax interest add-back` : `Ind AS OCF adjusted by −₹${Math.abs(Math.round(afterTaxInterestAddBackCr)).toLocaleString("en-IN")} Cr interest tax shield`} at ${round2(effectiveTaxRate * 100).toFixed(1)}% tax) discounted at ${costOfCapital.discountRateLabel} (${discountRatePct.toFixed(2)}%), tapering CapEx ${baseCapexIntensityPct.toFixed(0)}% → ${terminalCapexIntensityPct.toFixed(0)}% by Y5.`,
  };

  /* --- Model 2: Income vs. Growth Stock Decomposition — PVGO (Ch. 4, Sec. 4-5) --- */
  const forwardPe = stock.metrics.forwardPe?.value;
  const trailingPe = stock.metrics.pe?.value;
  const baseEps =
    forwardPe && forwardPe > 0
      ? price / forwardPe
      : trailingPe && trailingPe > 0
        ? (price / trailingPe) * (1 + clamp(year1GrowthPct, 0, 25) / 100)
        : (impliedNetProfitCr / dilutedSharesCr) * (1 + clamp(year1GrowthPct, 0, 25) / 100);
  const forwardEps = round2(Math.max(0.01, baseEps));
  const noGrowthValuePerShare = round2(forwardEps / Math.max(re, 0.05));
  const pvgoPerShare = round2(price - noGrowthValuePerShare);
  const pvgoPctOfPrice = round2((pvgoPerShare / price) * 100);

  const pvgoClass: PvgoDecomposition["classification"] =
    pvgoPctOfPrice < 25
      ? "Income / Value Stock"
      : pvgoPctOfPrice <= 55
        ? "Balanced Growth"
        : "High-Growth Stock";

  const pvgo: PvgoDecomposition = {
    forwardEps,
    noGrowthValuePerShare,
    pvgoPerShare,
    pvgoPctOfPrice,
    classification: pvgoClass,
    explanation:
      pvgoPerShare >= 0
        ? `If ${stock.name} stopped growing and paid 100% of next year's earnings (₹${forwardEps.toFixed(2)}/sh) as dividends, its no-growth value would be ₹${noGrowthValuePerShare.toLocaleString("en-IN")}. The remaining ₹${pvgoPerShare.toLocaleString("en-IN")} (${pvgoPctOfPrice.toFixed(1)}% of today's price) represents the market's expectation for future growth (PVGO).`
        : `Today's share price (₹${price.toLocaleString("en-IN")}) sits below the zero-growth earnings value (₹${noGrowthValuePerShare.toLocaleString("en-IN")}), implying negative PVGO (${pvgoPctOfPrice.toFixed(1)}%)—the market is pricing in earnings headwinds or cyclical mean reversion.`,
  };

  /* --- Model 3: Two-Stage Dividend Discount Model — DDM (Ch. 4, Sec. 4-4) --- */
  const dividendYieldPct = round2(Math.max(0, stock.metrics.divYield?.value ?? 0));
  const trailingEps =
    trailingPe && trailingPe > 0
      ? price / trailingPe
      : latestNetProfit !== null && latestNetProfit > 0
        ? latestNetProfit / dilutedSharesCr
        : forwardEps;
  const div0 = (price * dividendYieldPct) / 100;
  const payoutRatioPct = trailingEps > 0 ? round2((div0 / trailingEps) * 100) : 0;

  let ddm: DdmValuation;

  if (dividendYieldPct <= 0) {
    ddm = {
      applicable: false,
      dividendYieldPct: 0,
      payoutRatioPct: 0,
      currentDividendPerShare: 0,
      nearTermGrowthPct: 0,
      terminalGrowthPct,
      fairValuePerShare: null,
      upsidePct: null,
      shortLabel: "N/A",
      message: "N/A — Company retains 100% of earnings for reinvestment (see DCF & PVGO)",
    };
  } else {
    const divNearGrowthPct = round2(clamp(year1GrowthPct * 0.85, 4.0, 16.0));
    const gNear = divNearGrowthPct / 100;
    const safeDdmG = Math.min(gTerm, Math.max(0.02, re - 0.015));

    let pvDivs = 0;
    let divT = div0;
    for (let t = 1; t <= 5; t++) {
      divT = divT * (1 + gNear);
      pvDivs += divT / Math.pow(1 + re, t);
    }
    const tvDiv5 = (divT * (1 + safeDdmG)) / Math.max(re - safeDdmG, 0.015);
    const pvTvDiv = tvDiv5 / Math.pow(1 + re, 5);
    const ddmFair = round2(pvDivs + pvTvDiv);
    const ddmUpside = round2(((ddmFair - price) / price) * 100);

    ddm = {
      applicable: true,
      dividendYieldPct,
      payoutRatioPct,
      currentDividendPerShare: round2(div0),
      nearTermGrowthPct: divNearGrowthPct,
      terminalGrowthPct: round2(safeDdmG * 100),
      fairValuePerShare: ddmFair,
      upsidePct: ddmUpside,
      message: `Two-stage DDM discounting projected dividends (starting at ₹${div0.toFixed(2)}/sh, ~${payoutRatioPct.toFixed(0)}% payout, growing ${divNearGrowthPct.toFixed(1)}% for 5Y then ${(safeDdmG * 100).toFixed(1)}%) at Cost of Equity (${costOfCapital.costOfEquityPct.toFixed(2)}%).`,
    };
  }

  return {
    ticker: stock.ticker,
    currentPrice: price,
    isBank: useEquityDisc,
    industrySlug: strategy.slug,
    industryLabel: strategy.label,
    benchmarkIndex: strategy.benchmarkIndex,
    beta,
    costOfCapital,
    dcf,
    pvgo,
    ddm,
    catalysts: catalystResult.catalysts,
  };
}
