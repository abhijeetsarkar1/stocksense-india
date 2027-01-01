import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { ValuationPanel } from "@/components/stock/valuation-panel";
import {
  buildLakshmiSystemPrompt,
  generateDeterministicLakshmiReply,
  serializeLakshmiContext,
} from "@/lib/lakshmi-engine";
import { detectScreenerReportingBasis, getStockBundle, type HistoricalCandle } from "@/lib/stock-data";
import {
  ALL_INDUSTRY_SLUGS,
  DEFAULT_TERMINAL_GROWTH_PCT,
  INDIA_CORPORATE_TAX_RATE,
  INDIA_ERP_PCT,
  INDIA_RISK_FREE_RATE_PCT,
  applyNewsCatalysts,
  computeCostOfCapital,
  computeIntrinsicValuation,
  computeStockBeta,
  resolveIndustryStrategy,
  sanitizeValuationInputs,
} from "@/lib/valuation";

function buildSyntheticSeries(days: number, betaSlope: number): {
  nifty: HistoricalCandle[];
  stock: HistoricalCandle[];
} {
  const nifty: HistoricalCandle[] = [];
  const stock: HistoricalCandle[] = [];
  let nClose = 20000;
  let sClose = 1000;
  const start = new Date("2025-01-01T00:00:00Z");

  for (let i = 0; i < days; i++) {
    const dt = new Date(start.getTime() + i * 86_400_000);
    const date = dt.toISOString().slice(0, 10);
    const mRet = Math.sin(i * 0.45) * 0.012 + Math.cos(i * 0.19) * 0.008;
    const sRet = betaSlope * mRet + 0.0002;
    if (i > 0) {
      nClose = Number((nClose * (1 + mRet)).toFixed(2));
      sClose = Number((sClose * (1 + sRet)).toFixed(2));
    }
    nifty.push({ date, open: nClose, high: nClose * 1.005, low: nClose * 0.995, close: nClose, volume: 1_000_000 });
    stock.push({ date, open: sClose, high: sClose * 1.005, low: sClose * 0.995, close: sClose, volume: 500_000 });
  }
  return { nifty, stock };
}

describe("Module 1 — Brealey-Myers Intrinsic Valuation Engine (CAPM, DCF, PVGO, DDM)", () => {
  it("computes Tier 1 Nifty 50 OLS Beta with Blume adjustment when >= 60 overlapping days exist", async () => {
    const bundle = await getStockBundle("RELIANCE");
    const { nifty, stock } = buildSyntheticSeries(120, 1.3);

    const beta = computeStockBeta({
      stockHistory: stock,
      niftyHistory: nifty,
      yahooBeta: 0.9,
      sector: bundle.stock.sector,
      industry: bundle.stock.industry,
      isBank: bundle.stock.isBank,
    });

    expect(beta.tier).toBe("nifty-ols");
    expect(beta.dataPointsUsed).toBeGreaterThanOrEqual(118);
    expect(beta.rawBeta).toBeCloseTo(1.3, 1);
    const expectedBlume = (2 / 3) * beta.rawBeta + 1 / 3;
    expect(beta.adjustedBeta).toBeCloseTo(expectedBlume, 2);
    expect(beta.rSquared).not.toBeNull();
    expect(beta.rSquared!).toBeGreaterThan(0.95);
    expect(beta.sourceLabel).toMatch(/Nifty 50/i);
  });

  it("falls back to Tier 2 Yahoo Key Statistics Beta (clamped [0.35, 2.5]) when overlapping history < 60 days", async () => {
    const bundle = await getStockBundle("TCS");
    const { nifty, stock } = buildSyntheticSeries(20, 1.2);

    const betaClampedHigh = computeStockBeta({
      stockHistory: stock,
      niftyHistory: nifty,
      yahooBeta: 3.4,
      sector: bundle.stock.sector,
    });
    expect(betaClampedHigh.tier).toBe("yahoo-stats");
    expect(betaClampedHigh.rawBeta).toBe(2.5);
    expect(betaClampedHigh.adjustedBeta).toBeCloseTo((2 / 3) * 2.5 + 1 / 3, 2);
    expect(betaClampedHigh.sourceLabel).toMatch(/Yahoo/i);

    const betaNormal = computeStockBeta({
      stockHistory: stock,
      niftyHistory: nifty,
      yahooBeta: 0.82,
      sector: bundle.stock.sector,
    });
    expect(betaNormal.tier).toBe("yahoo-stats");
    expect(betaNormal.rawBeta).toBeCloseTo(0.82, 2);
    expect(betaNormal.adjustedBeta).toBeCloseTo((2 / 3) * 0.82 + 1 / 3, 2);
  });

  it("falls back to Tier 3 Hamada/MM relevered sector beta when Nifty history and Yahoo beta are unavailable", async () => {
    const bundle = await getStockBundle("RELIANCE");
    const debtEquity = 0.6;

    const beta = computeStockBeta({
      stockHistory: [],
      niftyHistory: undefined,
      yahooBeta: undefined,
      sector: bundle.stock.sector,
      industry: bundle.stock.industry,
      debtToEquity: debtEquity,
      isBank: false,
    });

    expect(beta.tier).toBe("hamada-sector");
    expect(beta.unleveredSectorBeta).toBeDefined();
    const expectedHamada =
      beta.unleveredSectorBeta! * (1 + (1 - INDIA_CORPORATE_TAX_RATE) * debtEquity);
    expect(beta.rawBeta).toBeCloseTo(expectedHamada, 2);
    expect(beta.adjustedBeta).toBeCloseTo((2 / 3) * beta.rawBeta + 1 / 3, 2);
    expect(beta.sourceLabel).toMatch(/Hamada/i);
  });

  it("computes CAPM Cost of Equity and after-tax WACC cleanly across levered, debt-free, and bank stocks", async () => {
    const relBundle = await getStockBundle("RELIANCE");
    const betaEst = {
      tier: "yahoo-stats" as const,
      rawBeta: 1.1,
      adjustedBeta: 1.1,
      benchmarkIndex: "NIFTY OIL & GAS",
      sourceLabel: "Tier 2 · Yahoo Finance Key Statistics (Blume-adjusted)",
      rSquared: null,
      dataPointsUsed: 0,
    };

    const baseDe = relBundle.stock.metrics.debtEquity ?? {
      value: 0.4,
      sectorMedian: 0.5,
      fiveYearMedian: 0.45,
    };

    // 1. Levered corporate stock -> WACC < r_e due to tax shield & lower debt cost
    const { costOfCapital: leveredWacc } = computeCostOfCapital({
      stock: {
        ...relBundle.stock,
        isBank: false,
        metrics: {
          ...relBundle.stock.metrics,
          debtEquity: { ...baseDe, value: 0.5 },
        },
      },
      beta: betaEst,
    });
    const expectedRe = INDIA_RISK_FREE_RATE_PCT + 1.1 * INDIA_ERP_PCT;
    expect(leveredWacc.costOfEquityPct).toBeCloseTo(expectedRe, 2);
    expect(leveredWacc.isDebtFree).toBe(false);
    expect(leveredWacc.waccPct).toBeLessThan(leveredWacc.costOfEquityPct);
    expect(leveredWacc.discountRateLabel).toBe("WACC");

    // 2. Debt-free stock -> WACC === Cost of Equity
    const { costOfCapital: debtFreeWacc } = computeCostOfCapital({
      stock: {
        ...relBundle.stock,
        isBank: false,
        metrics: {
          ...relBundle.stock.metrics,
          debtEquity: { ...baseDe, value: 0.0 },
        },
      },
      beta: betaEst,
    });
    expect(debtFreeWacc.isDebtFree).toBe(true);
    expect(debtFreeWacc.waccPct).toBeCloseTo(debtFreeWacc.costOfEquityPct, 2);

    // 3. Bank / NBFC -> Equity discounting via Cost of Equity (r_e)
    const bankBundle = await getStockBundle("HDFCBANK");
    const { costOfCapital: bankCoc } = computeCostOfCapital({ stock: bankBundle.stock, beta: betaEst });
    expect(bankCoc.discountRateLabel).toBe("Cost of Equity (rₑ)");
    expect(bankCoc.debtWeightPct).toBe(0);
    expect(bankCoc.discountRatePct).toBeCloseTo(bankCoc.costOfEquityPct, 2);
  });

  it("computes Two-Stage DCF, PVGO decomposition, sensitivity shifts, and DDM (dividend vs. zero-dividend)", async () => {
    const tcsBundle = await getStockBundle("TCS");
    const base = computeIntrinsicValuation({
      stock: tcsBundle.stock,
      statements: tcsBundle.statements?.items,
      peers: tcsBundle.peers.items,
      niftyHistory: tcsBundle.niftyHistory,
      yahooBeta: tcsBundle.yahooBeta,
    });

    // DCF checks
    expect(base.dcf.projections).toHaveLength(5);
    expect(base.dcf.projections[0]!.discountFactor).toBeGreaterThan(base.dcf.projections[4]!.discountFactor);
    expect(base.dcf.terminalValueCr).toBeGreaterThan(0);
    expect(base.dcf.fairValuePerShare).toBeGreaterThan(0);
    expect(["Undervalued", "Fairly Priced", "Richly Priced"]).toContain(base.dcf.stance);

    // Sensitivity checks: higher terminal growth raises fair value; higher WACC lowers fair value
    const higherGrowth = computeIntrinsicValuation({
      stock: tcsBundle.stock,
      statements: tcsBundle.statements?.items,
      peers: tcsBundle.peers.items,
      overrides: { terminalGrowthPct: 5.75, discountRateDeltaPct: 0 },
    });
    const higherDiscount = computeIntrinsicValuation({
      stock: tcsBundle.stock,
      statements: tcsBundle.statements?.items,
      peers: tcsBundle.peers.items,
      overrides: { terminalGrowthPct: 5.0, discountRateDeltaPct: 1.5 },
    });
    expect(higherGrowth.dcf.fairValuePerShare).toBeGreaterThan(base.dcf.fairValuePerShare);
    expect(higherDiscount.dcf.fairValuePerShare).toBeLessThan(base.dcf.fairValuePerShare);

    // PVGO identity: No-Growth Value + PVGO === Current Market Price
    expect(base.pvgo.noGrowthValuePerShare + base.pvgo.pvgoPerShare).toBeCloseTo(base.currentPrice, 0);

    // DDM for dividend-paying TCS
    expect(base.ddm.applicable).toBe(true);
    expect(base.ddm.fairValuePerShare).not.toBeNull();
    expect(base.ddm.fairValuePerShare!).toBeGreaterThan(0);

    // DDM for zero-dividend growth stock
    const baseDiv = tcsBundle.stock.metrics.divYield ?? {
      value: 1.5,
      sectorMedian: 1.2,
      fiveYearMedian: 1.4,
    };
    const zeroDivStock = {
      ...tcsBundle.stock,
      metrics: {
        ...tcsBundle.stock.metrics,
        divYield: { ...baseDiv, value: 0 },
      },
    };
    const zeroDivVal = computeIntrinsicValuation({
      stock: zeroDivStock,
      statements: tcsBundle.statements?.items,
      peers: tcsBundle.peers.items,
    });
    expect(zeroDivVal.ddm.applicable).toBe(false);
    expect(zeroDivVal.ddm.fairValuePerShare).toBeNull();
    expect(zeroDivVal.ddm.message).toBe(
      "N/A — Company retains 100% of earnings for reinvestment (see DCF & PVGO)",
    );
  });

  it("renders interactive ValuationPanel with Show My Math breakdown and live sensitivity sliders", async () => {
    const bundle = await getStockBundle("TCS");
    render(<ValuationPanel bundle={bundle} />);

    expect(screen.getByTestId("intrinsic-valuation")).toBeInTheDocument();
    const initialFairValueText = screen.getByTestId("dcf-fair-value").textContent;
    expect(initialFairValueText).toMatch(/₹/);
    expect(screen.getByTestId("ddm-fair-value")).toBeInTheDocument();
    expect(screen.getByTestId("pvgo-pct")).toBeInTheDocument();
    expect(screen.getByTestId("valuation-stance")).toBeInTheDocument();

    // Expand "Show My Math"
    expect(screen.queryByTestId("valuation-breakdown-panel")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("valuation-breakdown-toggle"));

    const breakdown = screen.getByTestId("valuation-breakdown-panel");
    expect(breakdown).toBeInTheDocument();
    expect(within(breakdown).getByText(/Step 1 — Risk & Discount Rate/i)).toBeInTheDocument();
    expect(within(breakdown).getByText(/Step 2 — 5-Year Cash Flow Projection/i)).toBeInTheDocument();
    expect(within(breakdown).getByText(/Step 3 — Terminal Value & Bridge/i)).toBeInTheDocument();
    expect(within(breakdown).getByText(/Step 4 — Income vs\. Growth Split \(PVGO\)/i)).toBeInTheDocument();

    // Move Discount Rate slider up by +1.5% -> DCF Fair Value updates live
    const discountSlider = within(breakdown).getByLabelText(/Discount Rate or WACC adjustment/i);
    fireEvent.change(discountSlider, { target: { value: "1.5" } });
    const updatedFairValueText = screen.getByTestId("dcf-fair-value").textContent;
    expect(updatedFairValueText).not.toBe(initialFairValueText);
  });

  it("wires ValuationSummary into Ask Lakshmi (Stock Analyst EN/HI/Hinglish) while keeping Wealth Manager isolated", async () => {
    const bundle = await getStockBundle("RELIANCE");
    const ctx = serializeLakshmiContext(bundle, "balanced");
    expect(ctx.valuation).toBeDefined();

    // System prompt includes valuation in Stock Analyst mode, never in Wealth Manager mode
    const analystPrompt = buildLakshmiSystemPrompt(ctx, "en", { mode: "stock-only" });
    expect(analystPrompt).toContain("INTRINSIC VALUATION ENGINE");
    expect(analystPrompt).toContain("DCF Fair Value");

    const wmPrompt = buildLakshmiSystemPrompt(ctx, "en", { mode: "all-stocks" });
    expect(wmPrompt).not.toContain("INTRINSIC VALUATION ENGINE");

    // Deterministic plain-language replies across EN, HI, Hinglish
    const enReply = generateDeterministicLakshmiReply("Is RELIANCE overvalued?", ctx, "en", {
      mode: "stock-only",
    });
    expect(enReply.answer).toMatch(/Discounted Cash Flow \(DCF\)/i);
    expect(enReply.answer).toMatch(/PVGO|Present Value of Growth Opportunities/i);
    expect(enReply.answer).toMatch(/CAPM Beta/i);

    const hiReply = generateDeterministicLakshmiReply("क्या यह शेयर महंगा है?", ctx, "hi", {
      mode: "stock-only",
    });
    expect(hiReply.answer).toMatch(/DCF Fair Value/i);
    expect(hiReply.answer).toMatch(/PVGO/i);
    expect((hiReply.answer.match(/[\u0900-\u097F]/g) ?? []).length).toBeGreaterThan(40);

    const hinglishReply = generateDeterministicLakshmiReply("Kya yeh stock overvalued hai?", ctx, "hi-Latn", {
      mode: "stock-only",
    });
    expect(hinglishReply.answer).toMatch(/DCF/i);
    expect(hinglishReply.answer).toMatch(/PVGO/i);
    expect(hinglishReply.answer).toMatch(/CAPM Beta/i);
  });

  it("fixes unlevered FCFF, CapEx taper, core net debt bridge, dividend-paying DDM, and unified Margin of Safety on RELIANCE & HDFCBANK", async () => {
    const relBundle = await getStockBundle("RELIANCE");

    // 1. Seed RELIANCE bundle: dividendYield > 0 -> real 2-Stage DDM intrinsic value (only N/A when dividendYield === 0)
    const seedVal = computeIntrinsicValuation({
      stock: relBundle.stock,
      statements: relBundle.statements?.items,
      peers: relBundle.peers.items,
      yahooBeta: 1.03,
    });
    expect(seedVal.ddm.applicable).toBe(true);
    expect(seedVal.ddm.fairValuePerShare).not.toBeNull();
    expect(seedVal.ddm.fairValuePerShare!).toBeGreaterThan(0);
    expect(seedVal.dcf.baseOcfCr).toBeGreaterThan(165000);
    expect(Math.abs(seedVal.dcf.afterTaxInterestAddBackCr)).toBeGreaterThan(0);
    expect(seedVal.dcf.terminalCapexIntensityPct).toBeLessThanOrEqual(seedVal.dcf.baseCapexIntensityPct);

    // Unified Margin of Safety formula parity: ((fairValue - currentPrice) / currentPrice) * 100
    const expectedSeedMos =
      Math.round(((seedVal.dcf.fairValuePerShare - seedVal.currentPrice) / seedVal.currentPrice) * 10000) /
      100;
    expect(seedVal.dcf.marginOfSafetyPct).toBeCloseTo(expectedSeedMos, 2);
    expect(seedVal.dcf.upsidePct).toBeCloseTo(expectedSeedMos, 2);

    // 2. Realistic live Consolidated Screener RELIANCE profile (~₹1.86L Cr OCF, 5.50% default terminal growth)
    const liveRelianceStock = {
      ...relBundle.stock,
      price: 1222,
      marketCapCr: 1653610, // ~1,353.2 Cr diluted shares
      history: [],
      metrics: {
        ...relBundle.stock.metrics,
        pe: { value: 24.6, sectorMedian: 18.0, fiveYearMedian: 25.8 },
        forwardPe: { value: 21.3, sectorMedian: 16.0, fiveYearMedian: 22.0 },
        divYield: { value: 0.49, sectorMedian: 2.6, fiveYearMedian: 0.5 },
        revCagr5: { value: 12.6, sectorMedian: 8.5, fiveYearMedian: 11.0 },
        profitCagr5: { value: 11.8, sectorMedian: 9.0, fiveYearMedian: 11.0 },
        debtEquity: { value: 0.44, sectorMedian: 0.6, fiveYearMedian: 0.48 },
      },
    };
    const liveStatements = {
      ...relBundle.statements!.items,
      reportingBasis: "consolidated" as const,
      isLive: true,
      profitLoss: {
        periods: ["Mar 2022", "Mar 2023", "Mar 2024", "Mar 2025", "Mar 2026"],
        rows: [
          { label: "Sales", values: [721634, 877835, 901064, 964693, 1020000] },
          { label: "Operating Profit", values: [110460, 142162, 162233, 165444, 178000] },
          { label: "OPM %", values: [15.3, 16.2, 18.0, 17.1, 17.5], isPercent: true },
          { label: "Interest", values: [14584, 19571, 23118, 24269, 23500] },
          { label: "Depreciation", values: [29797, 40303, 50832, 53136, 54000] },
          { label: "Tax %", values: [20, 22, 24, 25, 25], isPercent: true },
          { label: "Net Profit", values: [67845, 74088, 79020, 81309, 84500] },
        ],
      },
      balanceSheet: {
        periods: ["Mar 2022", "Mar 2023", "Mar 2024", "Mar 2025", "Mar 2026"],
        rows: [
          { label: "Equity Capital", values: [6765, 6766, 6766, 13532, 13532] },
          { label: "Reserves", values: [772720, 709106, 786715, 829668, 880000] },
          { label: "Borrowings", values: [281974, 334392, 346142, 369575, 405322] },
          { label: "Other Liabilities", values: [437163, 557167, 616363, 660000, 690000] },
          { label: "Investments", values: [394264, 235560, 225672, 227000, 230000] },
          { label: "Other Assets", values: [315000, 290000, 260000, 250000, 255000] },
        ],
      },
      cashFlow: {
        periods: ["Mar 2022", "Mar 2023", "Mar 2024", "Mar 2025", "Mar 2026"],
        rows: [
          { label: "Cash from Operating Activity", values: [110654, 115032, 158788, 178703, 186000] },
          { label: "Cash from Investing Activity", values: [-110103, -91235, -114301, -137535, -142000] },
          { label: "Cash from Financing Activity", values: [5728, 10455, -16646, -31000, -25000] },
        ],
      },
    };

    expect(DEFAULT_TERMINAL_GROWTH_PCT).toBe(5.5);

    const liveVal = computeIntrinsicValuation({
      stock: liveRelianceStock,
      statements: liveStatements,
      peers: relBundle.peers.items,
      yahooBeta: 1.03,
    });

    // Beta ~1.02, PVGO ~60%, Consolidated basis & 5.50% default terminal growth
    expect(liveVal.beta.adjustedBeta).toBeCloseTo(1.02, 2);
    expect(liveVal.pvgo.pvgoPctOfPrice).toBeGreaterThan(55);
    expect(liveVal.pvgo.pvgoPctOfPrice).toBeLessThan(68);
    expect(liveVal.dcf.reportingBasis).toBe("consolidated");
    expect(liveVal.dcf.terminalGrowthPct).toBe(5.5);

    // Consolidated OCF (~₹1.86L Cr base) + Ind AS tax-shield adjustment + CapEx taper toward ~1.15x D&A
    expect(liveVal.dcf.baseOcfCr).toBeGreaterThan(175000);
    expect(liveVal.dcf.afterTaxInterestAddBackCr).toBeCloseTo(-5875, -2);
    expect(liveVal.dcf.baseCapexIntensityPct).toBeGreaterThan(45);
    expect(liveVal.dcf.terminalCapexIntensityPct).toBeLessThanOrEqual(40);
    expect(liveVal.dcf.terminalCapexIntensityPct).toBeLessThan(liveVal.dcf.baseCapexIntensityPct);

    // Core financial borrowings stripped below reported ₹4,05,322 Cr & realistic ₹1,200–₹1,350 DCF range
    expect(liveVal.dcf.totalDebtCr).toBeLessThan(405322);
    expect(liveVal.dcf.fairValuePerShare).toBeGreaterThanOrEqual(1200);
    expect(liveVal.dcf.fairValuePerShare).toBeLessThanOrEqual(1350);

    // Dividend-paying RELIANCE (0.49% yield) computes real 2-Stage DDM instead of N/A
    expect(liveVal.ddm.applicable).toBe(true);
    expect(liveVal.ddm.fairValuePerShare).not.toBeNull();
    expect(liveVal.ddm.fairValuePerShare!).toBeGreaterThan(0);

    // Dividend-paying bank HDFCBANK (1.54% yield) computes real 2-Stage DDM + unified Margin of Safety parity
    const hdfcBundle = await getStockBundle("HDFCBANK");
    const hdfcWithYield = {
      ...hdfcBundle.stock,
      metrics: {
        ...hdfcBundle.stock.metrics,
        divYield: {
          value: 1.54,
          sectorMedian: hdfcBundle.stock.metrics.divYield?.sectorMedian ?? 1.2,
          fiveYearMedian: hdfcBundle.stock.metrics.divYield?.fiveYearMedian ?? 1.1,
        },
      },
    };
    const hdfcVal = computeIntrinsicValuation({
      stock: hdfcWithYield,
      statements: hdfcBundle.statements?.items,
      peers: hdfcBundle.peers.items,
    });
    expect(hdfcVal.isBank).toBe(true);
    expect(hdfcVal.ddm.applicable).toBe(true);
    expect(hdfcVal.ddm.fairValuePerShare).not.toBeNull();
    expect(hdfcVal.ddm.fairValuePerShare!).toBeGreaterThan(0);
    const expectedHdfcMos =
      Math.round(((hdfcVal.dcf.fairValuePerShare - hdfcVal.currentPrice) / hdfcVal.currentPrice) * 10000) /
      100;
    expect(hdfcVal.dcf.marginOfSafetyPct).toBeCloseTo(expectedHdfcMos, 2);
    expect(hdfcVal.dcf.upsidePct).toBeCloseTo(expectedHdfcMos, 2);

    // Verify Screener Consolidated detection & Standalone -> Consolidated upgrade link extraction
    expect(
      detectScreenerReportingBasis(
        `<p>Consolidated Figures in Rs. Crores / <a href="/company/RELIANCE/">View Standalone</a></p>`,
        "https://www.screener.in/company/RELIANCE/consolidated/",
      ),
    ).toEqual({ basis: "consolidated", consolidatedUpgradeUrl: null });

    expect(
      detectScreenerReportingBasis(
        `<p>Standalone Figures in Rs. Crores / <a href="/company/RELIANCE/consolidated/">View Consolidated</a></p>`,
        "https://www.screener.in/company/RELIANCE/",
      ),
    ).toEqual({
      basis: "standalone",
      consolidatedUpgradeUrl: "https://www.screener.in/company/RELIANCE/consolidated/",
    });
  });

  it("enforces SKILL.md Step 0 input hygiene (unit normalization, EBITDA-EBIT D&A, tax clamp [15%, 35%], positive CapEx)", async () => {
    const relBundle = await getStockBundle("RELIANCE");
    const dirtyStatements = {
      ...relBundle.statements!.items,
      profitLoss: {
        periods: ["Mar 2025", "Mar 2026"],
        rows: [
          { label: "Sales", values: [900000, 1000000] },
          { label: "Operating Profit", values: [150000, 175000] },
          { label: "Other Income", values: [12000, 15000] },
          { label: "Interest", values: [20000, 22000] },
          // Deliberately omit Depreciation -> must derive D&A = EBITDA - (PBT + Interest - Other Income) = 175000 - (118000 + 22000 - 15000) = 50000
          { label: "Profit before tax", values: [100000, 118000] },
          // Deliberately below 15% floor -> must clamp strictly to 15%
          { label: "Tax %", values: [9, 8], isPercent: true },
          { label: "Net Profit", values: [91000, 108560] },
          { label: "EPS in Rs", values: [67.2, 80.2], isPerShare: true },
        ],
      },
      cashFlow: {
        periods: ["Mar 2025", "Mar 2026"],
        rows: [
          { label: "Cash from Operating Activity", values: [160000, 175000] },
          { label: "Fixed assets purchased", values: [-92000, -98500] },
        ],
      },
    };

    const sanitized = sanitizeValuationInputs(
      { ...relBundle.stock, marketCapCr: 16_536_100_000_000, price: 1222 }, // raw INR (>1e9) -> normalizes to ₹16,53,610 Cr
      dirtyStatements,
    );

    expect(sanitized.marketCapCr).toBeCloseTo(1653610, 0);
    expect(sanitized.dilutedSharesCr).toBeCloseTo(1353.2, 1);
    expect(sanitized.impliedPlSharesCr).toBeCloseTo(1353.6, 0);
    expect(sanitized.effectiveTaxRate).toBeCloseTo(0.15, 4); // clamped from 8% -> 15%
    expect(sanitized.depreciationSource).toBe("ebitda-minus-ebit");
    expect(sanitized.depreciationCr).toBeCloseTo(50000, 0);
    expect(sanitized.explicitCapexCr).toBe(98500); // normalized via Math.abs

    // Upper tax clamp (44% -> 35%)
    const highTaxSanitized = sanitizeValuationInputs(relBundle.stock, {
      ...dirtyStatements,
      profitLoss: {
        ...dirtyStatements.profitLoss,
        rows: dirtyStatements.profitLoss.rows.map((r) =>
          r.label === "Tax %" ? { ...r, values: [42, 44] } : r,
        ),
      },
    });
    expect(highTaxSanitized.effectiveTaxRate).toBeCloseTo(0.35, 4);
  });

  it("enforces Single Source of Truth for Debt on low-debt EICHERMOT (₹515 Cr vs ₹2.32L Cr market cap -> E 99.8% / D 0.2%)", async () => {
    const baseBundle = await getStockBundle("EICHERMOT");
    const eicherStock = {
      ...baseBundle.stock,
      ticker: "EICHERMOT",
      name: "Eicher Motors",
      sector: "Automobiles",
      isBank: false,
      price: 8450,
      marketCapCr: 232000,
      metrics: {
        ...baseBundle.stock.metrics,
        debtEquity: { value: 0.02, sectorMedian: 0.87, fiveYearMedian: 0.02 },
      },
    };
    const eicherStatements = {
      ...baseBundle.statements!.items,
      reportingBasis: "consolidated" as const,
      isLive: true,
      profitLoss: {
        periods: ["Mar 2024", "Mar 2025", "Mar 2026"],
        rows: [
          { label: "Sales", values: [16536, 18870, 21500] },
          { label: "Operating Profit", values: [4327, 4712, 5400] },
          { label: "Interest", values: [46, 51, 52] },
          { label: "Depreciation", values: [598, 690, 740] },
          { label: "Tax %", values: [24, 23, 23], isPercent: true },
          { label: "Net Profit", values: [4001, 4734, 5350] },
        ],
      },
      balanceSheet: {
        periods: ["Mar 2024", "Mar 2025", "Mar 2026"],
        rows: [
          { label: "Equity Capital", values: [27, 27, 27] },
          { label: "Reserves", values: [18018, 21200, 24500] },
          { label: "Borrowings", values: [419, 480, 515] },
          { label: "Investments", values: [13000, 15200, 17000] },
          { label: "Other Assets", values: [3500, 3800, 4100] },
        ],
      },
      cashFlow: {
        periods: ["Mar 2024", "Mar 2025", "Mar 2026"],
        rows: [
          { label: "Cash from Operating Activity", values: [3700, 4150, 4600] },
          { label: "Cash from Investing Activity", values: [-2800, -3100, -3200] },
        ],
      },
    };

    const eicherVal = computeIntrinsicValuation({
      stock: eicherStock,
      statements: eicherStatements,
      peers: baseBundle.peers.items,
      yahooBeta: 0.9,
    });

    // Step 1 and Step 3 use the exact same ₹515 Cr Core Financial Borrowings
    expect(eicherVal.dcf.totalDebtCr).toBe(515);
    expect(eicherVal.costOfCapital.isDebtFree).toBe(false);
    expect(eicherVal.costOfCapital.discountRateLabel).toBe("WACC");
    expect(eicherVal.costOfCapital.debtWeightPct).toBeCloseTo(0.22, 2);
    expect(eicherVal.costOfCapital.equityWeightPct).toBeCloseTo(99.78, 2);
    expect(eicherVal.costOfCapital.afterTaxCostOfDebtPct).toBeGreaterThan(5);

    // Step 1 UI card renders exact 1-decimal weights (E 99.8% / D 0.2%) and numeric After-Tax Debt (never N/A)
    const eicherBundle = {
      ...baseBundle,
      stock: eicherStock,
      statements: { ...baseBundle.statements!, items: eicherStatements },
      valuation: eicherVal,
    };
    const { unmount } = render(<ValuationPanel bundle={eicherBundle} />);
    fireEvent.click(screen.getByTestId("valuation-breakdown-toggle"));
    expect(screen.getByTestId("step1-after-tax-debt").textContent).toMatch(/^\d+\.\d{2}%$/);
    expect(screen.getByTestId("step1-after-tax-debt").textContent).not.toBe("N/A");
    expect(screen.getByTestId("step1-capital-weights")).toHaveTextContent("E 99.8% / D 0.2%");
    unmount();

    // Truly zero-debt stock (Borrowings === 0) renders N/A and E 100% / D 0%
    const zeroDebtStatements = {
      ...eicherStatements,
      balanceSheet: {
        ...eicherStatements.balanceSheet,
        rows: eicherStatements.balanceSheet.rows.map((r) =>
          r.label === "Borrowings" ? { ...r, values: [0, 0, 0] } : r,
        ),
      },
    };
    const zeroDebtVal = computeIntrinsicValuation({
      stock: { ...eicherStock, metrics: { ...eicherStock.metrics, debtEquity: { value: 0, sectorMedian: 0.5, fiveYearMedian: 0 } } },
      statements: zeroDebtStatements,
      peers: baseBundle.peers.items,
      yahooBeta: 0.9,
    });
    expect(zeroDebtVal.dcf.totalDebtCr).toBe(0);
    expect(zeroDebtVal.costOfCapital.isDebtFree).toBe(true);
    expect(zeroDebtVal.costOfCapital.equityWeightPct).toBe(100);
    expect(zeroDebtVal.costOfCapital.debtWeightPct).toBe(0);
  });

  it("routes all 22 NSE industries deterministically and applies quantified Forward Cash Catalysts while ignoring rumors", async () => {
    expect(ALL_INDUSTRY_SLUGS).toHaveLength(22);

    // Deterministic MECE routing across distinct NSE macro-sectors
    expect(resolveIndustryStrategy("Banking", "Private Sector Bank").slug).toBe("ib-ind-banking");
    expect(resolveIndustryStrategy("Financial Services", "Life Insurance").slug).toBe("ib-ind-insurance");
    expect(resolveIndustryStrategy("Consumer Discretionary", "Quick Commerce & Food Delivery").slug).toBe(
      "ib-ind-consumer-internet",
    );
    expect(resolveIndustryStrategy("Industrials", "Aerospace & Defense").slug).toBe("ib-ind-capital-goods-defense");
    expect(resolveIndustryStrategy("Services", "Passenger Airlines").slug).toBe("ib-ind-logistics-aviation");
    expect(
      resolveIndustryStrategy("Industrials", "Machinery", undefined, {
        latestNetProfitCr: -450,
        latestOpProfitCr: -120,
      }).slug,
    ).toBe("ib-ind-microcap-turnaround");

    // Forward Cash Catalyst Engine: Order Win >= 10% TTM Sales, CWIP Commissioning, USFDA/Tariff, Deleveraging vs. Rumor rejection
    const halStrategy = resolveIndustryStrategy("Industrials", "Aerospace & Defense", undefined, {
      ticker: "HAL",
    });
    const baseProj = [
      { yearIndex: 1, periodLabel: "FY27E", ocfCr: 10000, capexCr: 3000, fcfCr: 7000, discountFactor: 0.885, pvCr: 6195 },
      { yearIndex: 2, periodLabel: "FY28E", ocfCr: 11200, capexCr: 3100, fcfCr: 8100, discountFactor: 0.783, pvCr: 6342 },
      { yearIndex: 3, periodLabel: "FY29E", ocfCr: 12400, capexCr: 3200, fcfCr: 9200, discountFactor: 0.693, pvCr: 6376 },
      { yearIndex: 4, periodLabel: "FY30E", ocfCr: 13600, capexCr: 3400, fcfCr: 10200, discountFactor: 0.613, pvCr: 6253 },
      { yearIndex: 5, periodLabel: "FY31E", ocfCr: 14800, capexCr: 3600, fcfCr: 11200, discountFactor: 0.543, pvCr: 6082 },
    ];

    const catalystRes = applyNewsCatalysts(
      baseProj,
      [
        {
          id: "cat-1",
          headline: "HAL bags order worth ₹15,000 crore from Ministry of Defence for helicopters",
          summary: "Multi-year procurement contract adds to sovereign orderbook.",
          date: "2026-12-20",
          outlet: "NSE Filing",
          sentiment: "Bullish",
        },
        {
          id: "cat-2",
          headline: "Sources say company may consider ₹20,000 crore acquisition",
          summary: "Unverified market rumour.",
          date: "2026-12-21",
          outlet: "Rumour Wire",
          sentiment: "Neutral",
        },
        {
          id: "cat-3",
          headline: "Company completes QIP raised ₹1,200 crore for debt repayment",
          summary: "Post-balance-sheet deleveraging reduces net debt.",
          date: "2026-12-22",
          outlet: "BSE Filing",
          sentiment: "Bullish",
        },
      ],
      {
        ttmSalesCr: 32000,
        effectiveTaxRate: 0.25,
        discountRate: 0.13,
        totalDebtCr: 4000,
        strategy: halStrategy,
      },
    );

    expect(catalystRes.catalysts.map((c) => c.kind)).toEqual(["order-win", "deleveraging-equity"]);
    expect(catalystRes.adjustedProjections[0]!.fcfCr).toBeGreaterThan(baseProj[0]!.fcfCr);
    expect(catalystRes.netDebtDeltaCr).toBe(-1200);
  });
});
