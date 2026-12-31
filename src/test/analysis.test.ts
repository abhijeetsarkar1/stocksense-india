import { describe, expect, it } from "vitest";
import {
  METRICS,
  assessMetric,
  compareToBenchmark,
  computeVerdict,
  forecastProfitAndLoss,
  metricsFor,
  peerVerdict,
  viewBrokerCall,
} from "@/lib/analysis";
import { buildFallbackStatements, getStockBundle, resolveTicker, searchStocks } from "@/lib/stock-data";

describe("benchmark comparison", () => {
  it("is grey within 5% of the benchmark", () => {
    expect(compareToBenchmark(10.5, 10, "higher").tone).toBe("neutral");
    expect(compareToBenchmark(9.5, 10, "lower").tone).toBe("neutral");
  });
  it("is green when better and red when worse", () => {
    expect(compareToBenchmark(20, 10, "higher").tone).toBe("good");
    expect(compareToBenchmark(20, 10, "lower").tone).toBe("bad");
    expect(compareToBenchmark(8, 10, "lower").tone).toBe("good");
    expect(compareToBenchmark(8, 10, "higher").tone).toBe("bad");
  });
  it("points the arrow at where the number sits against the benchmark", () => {
    expect(compareToBenchmark(8, 10, "lower").direction).toBe("down");
    expect(compareToBenchmark(20, 10, "lower").direction).toBe("up");
  });
});

describe("pledge rule", () => {
  it("is always red above 5%, even when below both medians", () => {
    const a = assessMetric(METRICS.pledge, { value: 5.1, sectorMedian: 9, fiveYearMedian: 12 });
    expect(a.overall).toBe("bad");
    expect(a.vsSector.tone).toBe("bad");
    expect(a.vsHistory.tone).toBe("bad");
  });
  it("is compared normally at 5% or below", () => {
    const a = assessMetric(METRICS.pledge, { value: 5, sectorMedian: 9, fiveYearMedian: 12 });
    expect(a.overall).toBe("good");
  });
});

describe("bank metrics", () => {
  it("swaps in bank metrics for HDFCBANK", async () => {
    const { stock } = await getStockBundle("HDFCBANK");
    const keys = metricsFor(stock).map((e) => e.def.key);
    for (const k of ["roa", "nim", "gnpa", "nnpa", "car"]) expect(keys).toContain(k);
    for (const k of ["evEbitda", "roce", "opm", "cfoEbitda", "debtEquity", "interestCoverage"]) {
      expect(keys).not.toContain(k);
    }
  });
});

describe("verdict", () => {
  it("gives each sample stock the verdict its scores call for", async () => {
    const label = async (t: Parameters<typeof getStockBundle>[0]) =>
      computeVerdict((await getStockBundle(t)).stock).label;
    expect(await label("TCS")).toBe("Strong Business but Expensive");
    expect(await label("HDFCBANK")).toBe("Quality at Fair Value");
    expect(await label("INFY")).toBe("Quality at Fair Value");
    expect(await label("TMPV")).toBe("Value Trap Warning");
    expect(await label("RELIANCE")).toBe("Mixed");
  });
});

describe("search", () => {
  it("opens TMPV for TATAMOTORS", () => {
    expect(resolveTicker("TATAMOTORS")).toBe("TMPV");
    expect(resolveTicker("tata motors")).toBe("TMPV");
    expect(searchStocks("tatamot").map((s) => s.ticker)).toEqual(["TMPV"]);
    expect(resolveTicker("NOPE")).toBeNull();
  });
});

describe("broker calls", () => {
  it("warns only when a call is older than 30 days", () => {
    const call = { broker: "Sample Broker A", rating: "Buy" as const, target: 110, date: "2026-11-24" };
    expect(viewBrokerCall(call, 100, "2026-12-24").stale).toBe(false);
    expect(viewBrokerCall(call, 100, "2026-12-25").stale).toBe(true);
    expect(viewBrokerCall(call, 100, "2026-12-24").upsidePct).toBeCloseTo(10);
  });
});

describe("peer verdict", () => {
  it("calls out a premium price for the best returns", async () => {
    const { peers } = await getStockBundle("TCS");
    expect(peerVerdict(peers.items, "TCS", false)).toContain("highest P/E of the group and also the best ROE");
  });
});

describe("profit and loss forecasting", () => {
  it("trims history to 5 FYs, appends 5 E-suffixed forecast years, anchors interest, and preserves full B-school cascade", async () => {
    const bundle = await getStockBundle("RELIANCE");
    const stmts = bundle.statements?.items ?? buildFallbackStatements(bundle.stock);
    const res = forecastProfitAndLoss(stmts.profitLoss, bundle.stock, {
      persona: "balanced",
      peers: bundle.peers.items,
      horizonYears: 5,
      historyYears: 5,
    });
    expect(res).not.toBeNull();
    expect(res!.forecastStartIndex).toBeLessThanOrEqual(5);
    const estPeriods = res!.table.periods.slice(res!.forecastStartIndex);
    expect(estPeriods).toHaveLength(5);
    for (const p of estPeriods) {
      expect(p).toMatch(/E$/);
    }
    expect(res!.table.periods.every((p) => !/^TTM$/i.test(p))).toBe(true);

    const rowBy = (re: RegExp) => res!.table.rows.find((r) => re.test(r.label));
    const sales = rowBy(/^(sales|revenue)$/i)!;
    const exp = rowBy(/^expenses$/i)!;
    const op = rowBy(/^operating profit$/i)!;
    const dep = rowBy(/^depreciation$/i)!;
    const ebit = rowBy(/^ebit$/i)!;
    const other = rowBy(/^other income$/i);
    const intr = rowBy(/^interest$/i)!;
    const pbt = rowBy(/^profit before tax$/i)!;
    const tax = rowBy(/^tax\s*%$/i)!;
    const np = rowBy(/^net profit$/i)!;
    const netMargin = rowBy(/^net profit margin %$/i)!;

    const anchoredInterest = intr.values[res!.forecastStartIndex]!;
    for (let i = res!.forecastStartIndex; i < res!.table.periods.length; i++) {
      const s = sales.values[i]!;
      const e = exp.values[i]!;
      const o = op.values[i]!;
      const d = dep.values[i]!;
      const eb = ebit.values[i]!;
      expect(s - e).toBeCloseTo(o, 1);
      expect(o - d).toBeCloseTo(eb, 1);

      // Non-bank interest must stay anchored flat to latest FY debt burden
      expect(intr.values[i]).toBeCloseTo(anchoredInterest, 2);

      const oi = other?.values[i] ?? 0;
      expect(eb + oi - intr.values[i]!).toBeCloseTo(pbt.values[i]!, 1);

      if (pbt.values[i]! > 0) {
        expect(tax.values[i]!).toBeGreaterThanOrEqual(20);
        expect(tax.values[i]!).toBeLessThanOrEqual(30);
        expect(pbt.values[i]! * (1 - tax.values[i]! / 100)).toBeCloseTo(np.values[i]!, 0);
      } else {
        expect(tax.values[i]).toBe(0);
      }

      expect((np.values[i]! / s) * 100).toBeCloseTo(netMargin.values[i]!, 1);
    }
  });

  it("strictly orders Pessimistic < Balanced < Optimistic via explicit bps driver spreads", async () => {
    const bundle = await getStockBundle("TCS");
    const stmts = bundle.statements?.items ?? buildFallbackStatements(bundle.stock);

    const pess = forecastProfitAndLoss(stmts.profitLoss, bundle.stock, {
      persona: "prudent",
      peers: bundle.peers.items,
      horizonYears: 5,
    })!;
    const bal = forecastProfitAndLoss(stmts.profitLoss, bundle.stock, {
      persona: "balanced",
      peers: bundle.peers.items,
      horizonYears: 5,
    })!;
    const opt = forecastProfitAndLoss(stmts.profitLoss, bundle.stock, {
      persona: "aggressive",
      peers: bundle.peers.items,
      horizonYears: 5,
    })!;

    expect(pess.assumptions.revGrowthSpreadBps).toBe(-350);
    expect(pess.assumptions.opmSpreadBps).toBe(-175);
    expect(bal.assumptions.revGrowthSpreadBps).toBe(0);
    expect(opt.assumptions.revGrowthSpreadBps).toBe(300);
    expect(opt.assumptions.opmSpreadBps).toBe(125);

    const getLast = (res: typeof bal, re: RegExp) =>
      res.table.rows.find((r) => re.test(r.label))!.values.at(-1)!;

    expect(getLast(pess, /^sales$/i)).toBeLessThan(getLast(bal, /^sales$/i));
    expect(getLast(bal, /^sales$/i)).toBeLessThan(getLast(opt, /^sales$/i));
    expect(getLast(pess, /^net profit$/i)).toBeLessThan(getLast(bal, /^net profit$/i));
    expect(getLast(bal, /^net profit$/i)).toBeLessThan(getLast(opt, /^net profit$/i));
    expect(pess.assumptions.projectedSalesCagrPct).toBeLessThan(bal.assumptions.projectedSalesCagrPct);
    expect(bal.assumptions.projectedSalesCagrPct).toBeLessThan(opt.assumptions.projectedSalesCagrPct);
  });

  it("supports bank NII / Financing Profit waterfall and 3Y forecast horizon", async () => {
    const bundle = await getStockBundle("HDFCBANK");
    const stmts = bundle.statements?.items ?? buildFallbackStatements(bundle.stock);
    const res = forecastProfitAndLoss(stmts.profitLoss, bundle.stock, {
      persona: "balanced",
      peers: bundle.peers.items,
      horizonYears: 3,
    })!;
    expect(res.assumptions.isBankModel).toBe(true);
    const estPeriods = res.table.periods.slice(res.forecastStartIndex);
    expect(estPeriods).toHaveLength(3);
    expect(estPeriods.every((p) => p.endsWith("E"))).toBe(true);

    const rev = res.table.rows.find((r) => /^revenue$/i.test(r.label))!;
    const intr = res.table.rows.find((r) => /^interest$/i.test(r.label))!;
    const nii = res.table.rows.find((r) => /net interest income/i.test(r.label))!;
    const exp = res.table.rows.find((r) => /^expenses$/i.test(r.label))!;
    const fp = res.table.rows.find((r) => /^financing profit$/i.test(r.label))!;
    const idx = res.forecastStartIndex;
    expect(rev.values[idx]! - intr.values[idx]!).toBeCloseTo(nii.values[idx]!, 1);
    expect(nii.values[idx]! - exp.values[idx]!).toBeCloseTo(fp.values[idx]!, 1);
  });
});
