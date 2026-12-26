import { describe, expect, it } from "vitest";
import {
  METRICS,
  assessMetric,
  compareToBenchmark,
  computeVerdict,
  metricsFor,
  peerVerdict,
  viewBrokerCall,
} from "@/lib/analysis";
import { getStockBundle, resolveTicker, searchStocks } from "@/lib/stock-data";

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
