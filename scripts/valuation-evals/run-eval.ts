/**
 * StockSense 22-Industry Institutional Valuation Evaluation Harness
 * Runs all 22 benchmark NSE tickers (1 per MECE industry) through the production
 * valuation engine via Vite's SSR loader, checks institutional invariants, tracks
 * cross-industry regression drift (<0.5%), and writes any anomalies to IMPROVEMENT_LOG.md.
 *
 * Run via: npm run eval:valuation
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

interface BenchmarkTicker {
  ticker: string;
  name: string;
  expectedSlug: string;
  sector: string;
  industry: string;
  isBank: boolean;
  price: number;
  marketCapCr: number;
  pe: number;
  forwardPe: number;
  divYield: number;
  revCagr5: number;
  profitCagr5: number;
  debtEquity: number;
  yahooBeta: number;
  salesCr: number;
  opProfitCr: number;
  interestCr: number;
  depreciationCr: number;
  taxPct: number;
  netProfitCr: number;
  borrowingsCr: number;
  investmentsCr: number;
  otherAssetsCr: number;
  ocfCr: number;
  investingCr: number;
  expectDdmApplicable: boolean;
  expectExactDebtCr?: number;
  fvRange?: [number, number];
  fvToCmpRange?: [number, number];
}

interface EvalRow {
  ticker: string;
  slug: string;
  cmp: number;
  dcfFv: number;
  fvRatio: number;
  beta: number;
  discountRate: number;
  pvgoPct: number;
  ddmLabel: string;
  debtCr: number;
  passed: boolean;
  anomalies: string[];
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "../..");
const tickersPath = path.join(__dirname, "tickers.json");
const baselinePath = path.join(__dirname, "baseline-snapshot.json");
const logPath = path.join(rootDir, "IMPROVEMENT_LOG.md");

async function main() {
  const benchmarks: BenchmarkTicker[] = JSON.parse(fs.readFileSync(tickersPath, "utf8"));

  const vite = await createServer({
    root: rootDir,
    logLevel: "error",
    server: { middlewareMode: true },
    appType: "custom",
  });

  try {
    const valMod = await vite.ssrLoadModule("/src/lib/valuation.ts");
    const stockMod = await vite.ssrLoadModule("/src/lib/stock-data.ts");

    const computeIntrinsicValuation = valMod.computeIntrinsicValuation as (
      params: Record<string, unknown>,
    ) => {
      industrySlug: string;
      industryLabel: string;
      benchmarkIndex: string;
      currentPrice: number;
      isBank: boolean;
      beta: { adjustedBeta: number };
      costOfCapital: {
        discountRatePct: number;
        discountRateLabel: string;
        isDebtFree: boolean;
        equityWeightPct: number;
        debtWeightPct: number;
      };
      dcf: {
        fairValuePerShare: number;
        totalDebtCr: number;
        cashCr: number;
        terminalGrowthPct: number;
        reportingBasis: string;
      };
      pvgo: {
        noGrowthValuePerShare: number;
        pvgoPerShare: number;
        pvgoPctOfPrice: number;
      };
      ddm: {
        applicable: boolean;
        fairValuePerShare: number | null;
        shortLabel?: string;
      };
    };
    const INDUSTRY_STRATEGIES = valMod.INDUSTRY_STRATEGIES as Record<
      string,
      { sanityFvToCmpRange: [number, number]; sanityDiscountRateRange: [number, number] }
    >;
    const getStockBundle = stockMod.getStockBundle as (ticker: string) => Promise<{
      stock: Record<string, unknown>;
      peers: { items: unknown[] };
      statements?: { items: Record<string, unknown> };
    }>;

    const results: EvalRow[] = [];
    const newSnapshot: Record<string, { dcfFv: number; slug: string }> = {};

    for (const b of benchmarks) {
      const baseBundle = await getStockBundle(b.ticker);
      const baseStock = baseBundle.stock as { metrics: Record<string, unknown> };

      const metric = (v: number, sec: number, med: number) => ({
        value: v,
        sectorMedian: sec,
        fiveYearMedian: med,
      });

      const stock = {
        ...baseStock,
        ticker: b.ticker,
        name: b.name,
        sector: b.sector,
        industry: b.industry,
        isBank: b.isBank,
        price: b.price,
        marketCapCr: b.marketCapCr,
        history: [],
        metrics: {
          ...baseStock.metrics,
          pe: metric(b.pe, Math.max(b.pe, 15), Math.max(b.pe, 15)),
          forwardPe: metric(b.forwardPe, Math.max(b.forwardPe, 14), Math.max(b.forwardPe, 14)),
          divYield: metric(b.divYield, 1.2, b.divYield),
          revCagr5: metric(b.revCagr5, 11, b.revCagr5),
          profitCagr5: metric(b.profitCagr5, 12, b.profitCagr5),
          debtEquity: metric(b.debtEquity, 0.4, b.debtEquity),
        },
      };

      const gFactor = 1 + Math.min(Math.max(b.revCagr5, 5), 25) / 100;
      const scaleBack = (v: number, yrs: number) => Math.round(v / Math.pow(gFactor, yrs));

      const statements = {
        ...(baseBundle.statements?.items ?? {}),
        reportingBasis: "consolidated",
        isLive: true,
        profitLoss: {
          periods: ["Mar 2022", "Mar 2023", "Mar 2024", "Mar 2025", "Mar 2026"],
          rows: [
            { label: "Sales", values: [4, 3, 2, 1, 0].map((y) => scaleBack(b.salesCr, y)) },
            { label: "Operating Profit", values: [4, 3, 2, 1, 0].map((y) => scaleBack(b.opProfitCr, y)) },
            { label: "Interest", values: [4, 3, 2, 1, 0].map((y) => scaleBack(b.interestCr, y)) },
            { label: "Depreciation", values: [4, 3, 2, 1, 0].map((y) => scaleBack(b.depreciationCr, y)) },
            { label: "Tax %", values: [b.taxPct, b.taxPct, b.taxPct, b.taxPct, b.taxPct], isPercent: true },
            { label: "Net Profit", values: [4, 3, 2, 1, 0].map((y) => scaleBack(b.netProfitCr, y)) },
          ],
        },
        balanceSheet: {
          periods: ["Mar 2024", "Mar 2025", "Mar 2026"],
          rows: [
            { label: "Equity Capital", values: [100, 100, 100] },
            { label: "Reserves", values: [10000, 12000, 14000] },
            { label: "Borrowings", values: [b.borrowingsCr, b.borrowingsCr, b.borrowingsCr] },
            { label: "Investments", values: [b.investmentsCr, b.investmentsCr, b.investmentsCr] },
            { label: "Other Assets", values: [b.otherAssetsCr, b.otherAssetsCr, b.otherAssetsCr] },
          ],
        },
        cashFlow: {
          periods: ["Mar 2024", "Mar 2025", "Mar 2026"],
          rows: [
            {
              label: "Cash from Operating Activity",
              values: [scaleBack(b.ocfCr, 2), scaleBack(b.ocfCr, 1), b.ocfCr],
            },
            {
              label: "Cash from Investing Activity",
              values: [scaleBack(b.investingCr, 2), scaleBack(b.investingCr, 1), b.investingCr],
            },
          ],
        },
      };

      const val = computeIntrinsicValuation({
        stock,
        statements,
        peers: baseBundle.peers.items,
        yahooBeta: b.yahooBeta,
      });

      const higherG = computeIntrinsicValuation({
        stock,
        statements,
        peers: baseBundle.peers.items,
        yahooBeta: b.yahooBeta,
        overrides: { terminalGrowthPct: 6.0, discountRateDeltaPct: 0 },
      });

      const higherR = computeIntrinsicValuation({
        stock,
        statements,
        peers: baseBundle.peers.items,
        yahooBeta: b.yahooBeta,
        overrides: { terminalGrowthPct: 5.5, discountRateDeltaPct: 1.0 },
      });

      const strategy = INDUSTRY_STRATEGIES[val.industrySlug]!;
      const anomalies: string[] = [];

      // Invariant 1: Exact MECE Industry routing
      if (val.industrySlug !== b.expectedSlug) {
        anomalies.push(`ROUTING_MISMATCH: expected ${b.expectedSlug}, got ${val.industrySlug}`);
      }

      // Invariant 2: Finite positive Fair Value & Sanity FV/CMP Range
      const fvRatio = Number((val.dcf.fairValuePerShare / b.price).toFixed(2));
      const [minRatio, maxRatio] = b.fvToCmpRange ?? strategy.sanityFvToCmpRange;
      if (!Number.isFinite(val.dcf.fairValuePerShare) || val.dcf.fairValuePerShare <= 0) {
        anomalies.push(`INVALID_FV: ${val.dcf.fairValuePerShare}`);
      } else if (b.fvRange) {
        if (val.dcf.fairValuePerShare < b.fvRange[0] || val.dcf.fairValuePerShare > b.fvRange[1]) {
          anomalies.push(
            `FV_BENCHMARK_OUT_OF_BAND: ₹${val.dcf.fairValuePerShare} outside [₹${b.fvRange[0]}, ₹${b.fvRange[1]}]`,
          );
        }
      } else if (fvRatio < minRatio || fvRatio > maxRatio) {
        anomalies.push(
          `FV_TO_CMP_ANOMALY: ${fvRatio}x (₹${val.dcf.fairValuePerShare} vs CMP ₹${b.price}) outside [${minRatio}x, ${maxRatio}x]`,
        );
      }

      // Invariant 3: Discount rate sanity range
      const [minR, maxR] = strategy.sanityDiscountRateRange;
      if (val.costOfCapital.discountRatePct < minR || val.costOfCapital.discountRatePct > maxR) {
        anomalies.push(
          `DISCOUNT_RATE_OUT_OF_BAND: ${val.costOfCapital.discountRatePct}% outside [${minR}%, ${maxR}%]`,
        );
      }

      // Invariant 4: Single Source of Truth for Debt (Step 1 WACC <-> Step 3 Bridge)
      if (!val.isBank) {
        if (val.dcf.totalDebtCr > 0 && val.costOfCapital.isDebtFree) {
          anomalies.push(`DEBT_SINGLE_SOURCE_VIOLATION: Step 3 debt ₹${val.dcf.totalDebtCr} Cr but Step 1 isDebtFree=true`);
        }
        if (val.dcf.totalDebtCr === 0 && !val.costOfCapital.isDebtFree) {
          anomalies.push(`DEBT_SINGLE_SOURCE_VIOLATION: Step 3 debt ₹0 Cr but Step 1 isDebtFree=false`);
        }
        if (b.expectExactDebtCr !== undefined && val.dcf.totalDebtCr !== b.expectExactDebtCr) {
          anomalies.push(`DEBT_MISMATCH: expected ₹${b.expectExactDebtCr} Cr, got ₹${val.dcf.totalDebtCr} Cr`);
        }
      }

      // Invariant 5: DDM Guardrail compliance
      if (val.ddm.applicable !== b.expectDdmApplicable) {
        anomalies.push(
          `DDM_GUARDRAIL_MISMATCH: expected applicable=${b.expectDdmApplicable}, got ${val.ddm.applicable}`,
        );
      }

      // Invariant 6: PVGO identity (No-Growth Value + PVGO === Current Price)
      const pvgoSumErr = Math.abs(val.pvgo.noGrowthValuePerShare + val.pvgo.pvgoPerShare - val.currentPrice);
      if (pvgoSumErr > 1.5) {
        anomalies.push(`PVGO_IDENTITY_ERROR: delta ₹${pvgoSumErr.toFixed(2)}`);
      }

      // Invariant 7: Sensitivity monotonicity (unless floored by liquidation cash floor)
      if (higherG.dcf.fairValuePerShare < val.dcf.fairValuePerShare) {
        anomalies.push(`SENSITIVITY_G_INVERTED: g=6.0% FV ₹${higherG.dcf.fairValuePerShare} < base ₹${val.dcf.fairValuePerShare}`);
      }
      if (higherR.dcf.fairValuePerShare > val.dcf.fairValuePerShare) {
        anomalies.push(`SENSITIVITY_R_INVERTED: r+1% FV ₹${higherR.dcf.fairValuePerShare} > base ₹${val.dcf.fairValuePerShare}`);
      }

      // Invariant 8: Consolidated reporting basis & 5.50% default terminal growth
      if (val.dcf.reportingBasis !== "consolidated") {
        anomalies.push(`BASIS_NOT_CONSOLIDATED: got ${val.dcf.reportingBasis}`);
      }
      if (val.dcf.terminalGrowthPct !== 5.5) {
        anomalies.push(`TERMINAL_G_NOT_5_5: got ${val.dcf.terminalGrowthPct}%`);
      }

      newSnapshot[b.ticker] = { dcfFv: val.dcf.fairValuePerShare, slug: val.industrySlug };

      results.push({
        ticker: b.ticker,
        slug: val.industrySlug,
        cmp: b.price,
        dcfFv: val.dcf.fairValuePerShare,
        fvRatio,
        beta: val.beta.adjustedBeta,
        discountRate: val.costOfCapital.discountRatePct,
        pvgoPct: val.pvgo.pvgoPctOfPrice,
        ddmLabel: val.ddm.applicable ? `₹${val.ddm.fairValuePerShare}` : (val.ddm.shortLabel ?? "N/A"),
        debtCr: val.dcf.totalDebtCr,
        passed: anomalies.length === 0,
        anomalies,
      });
    }

    // Print institutional scorecard table
    console.log("\n=== StockSense 22-Industry Institutional Valuation Eval Scorecard ===\n");
    console.log(
      "Ticker".padEnd(13) +
        "Industry Skill".padEnd(34) +
        "CMP".padStart(9) +
        "DCF FV".padStart(10) +
        "FV/CMP".padStart(8) +
        "Beta".padStart(6) +
        "Disc%".padStart(7) +
        "PVGO%".padStart(8) +
        "  DDM".padEnd(28) +
        "Status",
    );
    console.log("-".repeat(132));

    for (const r of results) {
      console.log(
        r.ticker.padEnd(13) +
          r.slug.padEnd(34) +
          `₹${r.cmp}`.padStart(9) +
          `₹${r.dcfFv}`.padStart(10) +
          `${r.fvRatio.toFixed(2)}x`.padStart(8) +
          r.beta.toFixed(2).padStart(6) +
          `${r.discountRate.toFixed(1)}%`.padStart(7) +
          `${r.pvgoPct.toFixed(0)}%`.padStart(8) +
          `  ${r.ddmLabel}`.padEnd(28) +
          (r.passed ? "PASS" : `FAIL (${r.anomalies.join("; ")})`),
      );
    }

    const failed = results.filter((r) => !r.passed);
    console.log(`\nSummary: ${results.length - failed.length}/${results.length} benchmark industries passed.\n`);

    // Check cross-industry drift if a prior baseline snapshot exists
    if (fs.existsSync(baselinePath)) {
      const prev: Record<string, { dcfFv: number; slug: string }> = JSON.parse(
        fs.readFileSync(baselinePath, "utf8"),
      );
      const drifts: string[] = [];
      for (const r of results) {
        const old = prev[r.ticker];
        if (old && old.dcfFv > 0) {
          const pctDrift = Math.abs((r.dcfFv - old.dcfFv) / old.dcfFv) * 100;
          if (pctDrift >= 0.5) {
            drifts.push(`${r.ticker} (${r.slug}): ${pctDrift.toFixed(2)}% (₹${old.dcfFv} -> ₹${r.dcfFv})`);
          }
        }
      }
      if (drifts.length) {
        console.log(`Drift >= 0.5% vs baseline: ${drifts.join(", ")}`);
      } else {
        console.log("Regression drift check: < 0.5% across all 22 industries.");
      }
    }

    // Persist snapshot when all 22 pass
    if (failed.length === 0) {
      fs.writeFileSync(baselinePath, `${JSON.stringify(newSnapshot, null, 2)}\n`, "utf8");
    } else {
      // Log open anomalies to IMPROVEMENT_LOG.md for valuation-self-improver
      const timestamp = new Date().toISOString();
      const entries = failed
        .map(
          (f) =>
            `### [${f.ticker}] \`${f.slug}\` — Open (${timestamp})\n` +
            `- **Status:** Open\n` +
            `- **Observed:** DCF ₹${f.dcfFv} vs CMP ₹${f.cmp} (${f.fvRatio}x), Beta ${f.beta}, Discount ${f.discountRate}%, Debt ₹${f.debtCr} Cr\n` +
            `- **Anomalies:** ${f.anomalies.join(" | ")}\n` +
            `- **Action Required:** Follow \`.agents/skills/valuation-self-improver/SKILL.md\` to patch ONLY \`.agents/skills/${f.slug}/SKILL.md\` and \`src/lib/valuation/industries/${f.slug.replace(/^ib-ind-/, "")}.ts\`.\n`,
        )
        .join("\n");
      const header = fs.existsSync(logPath)
        ? fs.readFileSync(logPath, "utf8")
        : "# StockSense Valuation Improvement Log\n\n";
      fs.writeFileSync(logPath, `${header.trimEnd()}\n\n${entries}\n`, "utf8");
      process.exitCode = 1;
    }
  } finally {
    await vite.close();
  }
}

main().catch((err) => {
  console.error("[eval:valuation] Fatal error:", err);
  process.exit(1);
});
