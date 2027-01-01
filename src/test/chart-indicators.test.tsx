import { describe, expect, it } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  buildEnrichedSeries,
  computeBaselineOffset,
  computeBollingerBands,
  computeEMA,
  computePeriodAverage,
  computeRSI,
  computeSMA,
  toHeikinAshi,
} from "@/lib/chart-indicators";
import {
  buildFallbackStatements,
  buildFundamentalAnalystViews,
  derivePeg,
  getClusterPeerTickers,
  getIndustryForTicker,
  getStockBundle,
  getStockChartHistory,
  isPeerInSameIndustry,
  isPeerRowPopulated,
  matchFilingToQuarterPeriod,
  packCachedEnvelope,
  parseBrokerCallHeadline,
  parseScreenerPeersHtml,
  parseScreenerStatementTable,
  rankPeersByMarketCap,
  resolveTicker,
  selectFifoEvictions,
  unpackCachedEnvelope,
  type HistoricalCandle,
} from "@/lib/stock-data";
import { analyzeFinancialStatements, summarizeBrokerCalls } from "@/lib/analysis";
import { PriceChart } from "@/components/stock/price-chart";
import { PeersTab } from "@/components/stock/peers-tab";
import { NewsTab } from "@/components/stock/news-tab";
import { HealthTab } from "@/components/stock/health-tab";
import { FinancialStatementsSection } from "@/components/stock/financial-statements";

const SAMPLE_CANDLES: HistoricalCandle[] = [
  { date: "2026-12-01", open: 100, high: 106, low: 98, close: 104, volume: 1000 },
  { date: "2026-12-02", open: 104, high: 110, low: 103, close: 108, volume: 1500 },
  { date: "2026-12-03", open: 108, high: 112, low: 105, close: 106, volume: 1200 },
  { date: "2026-12-04", open: 106, high: 107, low: 100, close: 102, volume: 2000 },
];

describe("Heikin Ashi calculation", () => {
  it("computes standard HA open, close, high and low", () => {
    const ha = toHeikinAshi(SAMPLE_CANDLES);
    expect(ha).toHaveLength(4);
    // First candle: HA Open = (100+104)/2 = 102, HA Close = (100+106+98+104)/4 = 102
    expect(ha[0]!.open).toBeCloseTo(102, 2);
    expect(ha[0]!.close).toBeCloseTo(102, 2);
    expect(ha[0]!.high).toBeCloseTo(106, 2);
    expect(ha[0]!.low).toBeCloseTo(98, 2);

    // Second candle: HA Open = (102+102)/2 = 102, HA Close = (104+110+103+108)/4 = 106.25
    expect(ha[1]!.open).toBeCloseTo(102, 2);
    expect(ha[1]!.close).toBeCloseTo(106.25, 2);
    expect(ha[1]!.high).toBeCloseTo(110, 2);
    expect(ha[1]!.low).toBeCloseTo(102, 2);
  });
});

describe("moving averages and Bollinger Bands", () => {
  it("computes SMA accurately", () => {
    const sma = computeSMA([10, 20, 30, 40, 50], 3);
    expect(sma).toEqual([null, null, 20, 30, 40]);
  });

  it("computes EMA seeded from initial SMA", () => {
    const ema = computeEMA([10, 20, 30, 40], 3);
    expect(ema[0]).toBeNull();
    expect(ema[1]).toBeNull();
    expect(ema[2]).toBe(20);
    // k = 2 / 4 = 0.5 -> (40 - 20) * 0.5 + 20 = 30
    expect(ema[3]).toBe(30);
  });

  it("computes symmetric Bollinger Bands around SMA", () => {
    const bb = computeBollingerBands([10, 20, 30, 40], 3, 2);
    expect(bb.middle[2]).toBe(20);
    // std dev of [10, 20, 30] = sqrt(200/3) ≈ 8.165 -> upper ≈ 36.33, lower ≈ 3.67
    expect(bb.upper[2]).toBeCloseTo(36.33, 1);
    expect(bb.lower[2]).toBeCloseTo(3.67, 1);
  });
});

describe("Wilder RSI", () => {
  it("returns 100 on strictly rising prices and 0 on strictly falling prices", () => {
    const rising = Array.from({ length: 20 }, (_, i) => 100 + i * 2);
    const falling = Array.from({ length: 20 }, (_, i) => 200 - i * 2);
    expect(computeRSI(rising, 14)[14]).toBe(100);
    expect(computeRSI(falling, 14)[14]).toBe(0);
  });

  it("stays bounded between 0 and 100 on oscillating prices", () => {
    const wave = Array.from({ length: 30 }, (_, i) => 100 + Math.sin(i) * 10);
    const rsi = computeRSI(wave, 14);
    expect(rsi[13]).toBeNull();
    for (let i = 14; i < rsi.length; i++) {
      expect(rsi[i]).toBeGreaterThanOrEqual(0);
      expect(rsi[i]).toBeLessThanOrEqual(100);
    }
  });
});

describe("Baseline offset & enriched candles", () => {
  it("maps baseline into [0, 1] gradient stop coordinates", () => {
    expect(computeBaselineOffset(100, 200, 150)).toBeCloseTo(0.5, 4);
    expect(computeBaselineOffset(100, 200, 250)).toBe(0);
    expect(computeBaselineOffset(100, 200, 50)).toBe(1);
  });

  it("builds valid [low, high] wickRange tuples and preserves raw OHLC", () => {
    const enriched = buildEnrichedSeries(SAMPLE_CANDLES, true, 99);
    expect(enriched[0]!.prevClose).toBe(99);
    expect(enriched[1]!.prevClose).toBe(104);
    for (const c of enriched) {
      expect(c.wickRange[0]).toBeLessThanOrEqual(c.plotOpen);
      expect(c.wickRange[0]).toBeLessThanOrEqual(c.plotClose);
      expect(c.wickRange[1]).toBeGreaterThanOrEqual(c.plotOpen);
      expect(c.wickRange[1]).toBeGreaterThanOrEqual(c.plotClose);
    }
  });

  it("computes period average and 200 DMA accurately", () => {
    expect(computePeriodAverage(SAMPLE_CANDLES)).toBe(105);
    const longSeries: HistoricalCandle[] = Array.from({ length: 210 }, (_, i) => ({
      date: `2026-01-${String((i % 28) + 1).padStart(2, "0")}`,
      open: 100 + i,
      high: 102 + i,
      low: 99 + i,
      close: 100 + i,
      volume: 1000,
    }));
    const enriched = buildEnrichedSeries(longSeries, false);
    expect(enriched[198]!.dma200).toBeNull();
    // Average of 100..299 = 199.5
    expect(enriched[199]!.dma200).toBeCloseTo(199.5, 2);
  });
});

describe("Dynamic Indian equity peer discovery", () => {
  it("resolves ZOMATO to ETERNAL and includes SWIGGY while strictly excluding non-food stocks like PAYTM and NYKAA", async () => {
    expect(resolveTicker("ZOMATO")).toBe("ETERNAL");
    expect(getIndustryForTicker("ETERNAL")?.label).toBe("Food Delivery & Quick Commerce");
    const bundle = await getStockBundle("ETERNAL");
    const peerTickers = bundle.peers.items.map((p) => p.ticker);

    expect(peerTickers).toContain("ETERNAL");
    expect(peerTickers).toContain("SWIGGY");
    expect(peerTickers).not.toContain("PAYTM");
    expect(peerTickers).not.toContain("NYKAA");
    expect(peerTickers).not.toContain("NAUKRI");
    expect(peerTickers).not.toContain("POLICYBZR");
    expect(peerTickers).not.toContain("DELHIVERY");
  });

  it("enforces the same-industry verification gate across Screener, Yahoo, and cache sources", () => {
    // Food Delivery <-> Food Delivery / Food Services: allowed
    expect(isPeerInSameIndustry("ETERNAL", "SWIGGY", { source: "screener" })).toBe(true);
    expect(isPeerInSameIndustry("ETERNAL", "JUBLFOOD", { source: "yahoo" })).toBe(true);

    // Cross-industry noise: always rejected
    expect(isPeerInSameIndustry("ETERNAL", "PAYTM", { source: "screener" })).toBe(false);
    expect(isPeerInSameIndustry("ETERNAL", "NYKAA", { source: "screener" })).toBe(false);
    expect(isPeerInSameIndustry("ETERNAL", "FIRSTCRY", { source: "screener" })).toBe(false);
    expect(isPeerInSameIndustry("ETERNAL", "PAYTM", { source: "cache" })).toBe(false);
    expect(isPeerInSameIndustry("PAYTM", "NYKAA", { source: "yahoo" })).toBe(false);

    // Unmapped stocks via Yahoo recommendations must match live industry string
    expect(
      isPeerInSameIndustry("UNKNOWNCO1", "UNKNOWNCO2", {
        targetIndustry: "Specialty Chemicals",
        candidateIndustry: "Specialty Chemicals",
        source: "yahoo",
      }),
    ).toBe(true);
    expect(
      isPeerInSameIndustry("UNKNOWNCO1", "UNKNOWNCO3", {
        targetIndustry: "Specialty Chemicals",
        candidateIndustry: "Banks - Regional",
        source: "yahoo",
      }),
    ).toBe(false);
    expect(isPeerInSameIndustry("UNKNOWNCO1", "UNKNOWNCO4", { source: "yahoo" })).toBe(false);
  });

  it("keeps peer lists symmetric across SWIGGY, ETERNAL, JUBLFOOD and BARBEQUE with no empty rows and populated PEG", async () => {
    const swiggyPeers = getClusterPeerTickers("SWIGGY");
    const jublPeers = getClusterPeerTickers("JUBLFOOD");
    const barbequePeers = getClusterPeerTickers("BARBEQUE");

    expect(swiggyPeers).toContain("JUBLFOOD");
    expect(swiggyPeers).toContain("BARBEQUE");
    expect(jublPeers).toContain("SWIGGY");
    expect(jublPeers).toContain("ETERNAL");
    expect(jublPeers).toContain("BARBEQUE");
    expect(barbequePeers).toContain("SWIGGY");
    expect(barbequePeers).toContain("ETERNAL");

    const swiggyBundle = await getStockBundle("SWIGGY");
    const jublBundle = await getStockBundle("JUBLFOOD");

    // Same full universe of food peers
    const swiggySet = new Set(swiggyBundle.peers.items.map((p) => p.ticker));
    const jublSet = new Set(jublBundle.peers.items.map((p) => p.ticker));
    expect(swiggySet).toEqual(jublSet);

    // Every single peer row (including BARBEQUE) must be populated—zero hollow n/a rows
    expect(derivePeg(112, 14.2)).toBeCloseTo(7.89, 2);
    for (const row of swiggyBundle.peers.items) {
      expect(isPeerRowPopulated(row)).toBe(true);
      if (row.pe !== null && row.pe > 0 && row.growth3 !== null && row.growth3 > 1) {
        expect(row.peg).not.toBeNull();
        expect(row.peg!).toBeGreaterThan(0);
      }
    }

    const bbq = swiggyBundle.peers.items.find((p) => p.ticker === "BARBEQUE");
    expect(bbq).toBeDefined();
    expect(bbq!.price).toBeGreaterThan(0);
    expect(bbq!.marketCapCr).toBeGreaterThan(0);

    // Non-starter stocks receive full comprehensive Financial Health cards (not just 6)
    expect(Object.keys(swiggyBundle.stock.metrics).length).toBeGreaterThanOrEqual(18);
    expect(Object.keys(jublBundle.stock.metrics).length).toBeGreaterThanOrEqual(18);
  });

  it("paginates peer lists over 6 rows and lets users toggle Show all", async () => {
    const bundle = await getStockBundle("SWIGGY");
    render(<PeersTab bundle={bundle} sortKey="marketCapCr" sortDir="desc" onSort={() => {}} />);

    expect(screen.getByTestId("peer-tier-badge")).toBeInTheDocument();
    expect(screen.getByText(/Showing 1–6 of 8 companies/i)).toBeInTheDocument();
    const showAllBtn = screen.getByRole("button", { name: /Show all \(8\)/i });
    fireEvent.click(showAllBtn);
    expect(screen.getByText(/Showing all 8 companies/i)).toBeInTheDocument();
  });

  it("resolves peers for monopoly/niche leaders like HINDZINC, IEX, and PIDILITIND via 3-tier fallback pipeline", async () => {
    // Tier 1 helper: ranks closest-market-cap sector peers first
    const ranked = rankPeersByMarketCap(
      [
        { ticker: "MICRO", name: "Micro Metal", marketCapCr: 2000, price: 50, pe: 10, peg: null, pb: 1, roe: 10, roce: 12, roa: null, nim: null, gnpa: null, debtEquity: 0.2, growth3: 5, opm: 10 },
        { ticker: "JSWSTEEL", name: "JSW Steel", marketCapCr: 234000, price: 958, pe: 36, peg: null, pb: 3, roe: 9, roce: 11, roa: null, nim: null, gnpa: null, debtEquity: 1.0, growth3: 10, opm: 15 },
        { ticker: "VEDL", name: "Vedanta", marketCapCr: 176000, price: 450, pe: 16, peg: null, pb: 5, roe: 24, roce: 21, roa: null, nim: null, gnpa: null, debtEquity: 1.8, growth3: 8, opm: 26 },
      ],
      215000,
      2,
    );
    expect(ranked.map((r) => r.ticker)).toEqual(["JSWSTEEL", "VEDL"]);

    // Tier 2 parser: extracts Screener #peers HTML for HINDZINC and rejects Paytm for strict ETERNAL
    const screenerHtml = `
      <table>
        <tr><th>Name</th><th>CMP Rs.</th><th>P/E</th><th>Mar Cap Rs.Cr.</th></tr>
        <tr><td><a href="/company/JSWSTEEL/consolidated/">JSW Steel</a></td><td>958</td><td>36.2</td><td>234000</td></tr>
        <tr><td><a href="/company/HINDALCO/consolidated/">Hindalco Inds.</a></td><td>650</td><td>12.4</td><td>146000</td></tr>
        <tr><td><a href="/company/VEDL/consolidated/">Vedanta</a></td><td>450</td><td>16.8</td><td>176000</td></tr>
        <tr><td><a href="/company/NATIONALUM/">NALCO</a></td><td>231</td><td>12.6</td><td>42500</td></tr>
      </table>
    `;
    const parsedHz = parseScreenerPeersHtml("HINDZINC", screenerHtml, { allowWidenedPeers: true });
    expect(parsedHz.map((r) => r.ticker)).toEqual(["JSWSTEEL", "HINDALCO", "VEDL", "NATIONALUM"]);

    const strictHtml = `
      <a href="/company/SWIGGY/">Swiggy</a>
      <a href="/company/PAYTM/">Paytm</a>
    `;
    const parsedEternal = parseScreenerPeersHtml("ETERNAL", strictHtml, { allowWidenedPeers: true });
    expect(parsedEternal.map((r) => r.ticker)).toEqual(["SWIGGY"]);

    // Tier 3 / end-to-end bundle for HINDZINC, IEX, PIDILITIND -> never empty!
    for (const sym of ["HINDZINC", "IEX", "PIDILITIND"] as const) {
      const b = await getStockBundle(sym);
      const tickers = b.peers.items.map((p) => p.ticker);
      expect(tickers).toContain(sym);
      expect(tickers.length).toBeGreaterThanOrEqual(5);
      for (const row of b.peers.items) {
        expect(isPeerRowPopulated(row)).toBe(true);
      }
    }

    const hzBundle = await getStockBundle("HINDZINC");
    const hzTickers = hzBundle.peers.items.map((p) => p.ticker);
    expect(hzTickers).toContain("HINDALCO");
    expect(hzTickers).toContain("VEDL");
    expect(hzTickers).toContain("JSWSTEEL");
  });
});

describe("Brokerage calls, credit ratings & consensus", () => {
  it("parses live brokerage target-price headlines and Moody's/CRISIL credit ratings accurately", () => {
    const motilal = parseBrokerCallHeadline(
      "Motilal Oswal maintains Buy on Eternal with target price of Rs 310 on Blinkit growth",
      "Moneycontrol",
      "2026-12-26",
      "https://example.com/1",
      244,
    );
    expect(motilal).not.toBeNull();
    expect(motilal!.broker).toBe("Motilal Oswal");
    expect(motilal!.rating).toBe("Buy");
    expect(motilal!.target).toBe(310);
    expect(motilal!.agencyType).toBe("brokerage");
    expect(motilal!.rationale).toContain("Blinkit");

    const moodys = parseBrokerCallHeadline(
      "Moody's affirms Baa2 rating on NTPC with Stable outlook on strong cash flows",
      "Economic Times",
      "2026-12-25",
      "https://example.com/2",
      359,
    );
    expect(moodys).not.toBeNull();
    expect(moodys!.broker).toBe("Moody's Ratings");
    expect(moodys!.agencyType).toBe("credit-rating");
    expect(moodys!.creditGrade).toBe("Baa2 / Stable");
    expect(moodys!.target).toBe(0);

    // Rejects crore figures that are far outside reasonable target-price bounds
    const bogus = parseBrokerCallHeadline(
      "Eternal announces Rs 5,000 crore expansion plan",
      "Business Standard",
      "2026-12-25",
      undefined,
      244,
    );
    expect(bogus).toBeNull();
  });

  it("summarizes bullish, neutral, and bearish counts vs current price and excludes credit ratings from avg target", () => {
    const summary = summarizeBrokerCalls(
      [
        { broker: "Motilal Oswal", rating: "Buy", target: 300, date: "2026-12-20", agencyType: "brokerage" },
        { broker: "Jefferies", rating: "Accumulate", target: 280, date: "2026-12-19", agencyType: "brokerage" },
        { broker: "Emkay Global", rating: "Sell", target: 200, date: "2026-12-18", agencyType: "brokerage" },
        { broker: "CRISIL Ratings", rating: "Buy", target: 0, date: "2026-12-15", agencyType: "credit-rating", creditGrade: "AA+ / Stable" },
      ],
      250,
    );
    expect(summary.total).toBe(4);
    expect(summary.bullish).toBe(3);
    expect(summary.bearish).toBe(1);
    expect(summary.neutral).toBe(0);
    // Average of 300, 280, 200 = 260 (ignores target=0 credit rating!)
    expect(summary.avgTarget).toBe(260);
    expect(summary.avgUpsidePct).toBeCloseTo(4.0, 1);
    expect(summary.stanceLabel).toBe("Mostly Bullish");
  });

  it("always populates non-empty broker calls with rationales and renders consensus UI in NewsTab", async () => {
    const bundle = await getStockBundle("ETERNAL");
    expect(bundle.brokers.items.length).toBeGreaterThanOrEqual(3);
    expect(bundle.macro.items.length).toBeGreaterThanOrEqual(1);
    for (const c of bundle.brokers.items) {
      expect(c.rationale && c.rationale.length > 15).toBe(true);
    }

    // Also verify buildFundamentalAnalystViews directly
    const views = buildFundamentalAnalystViews(bundle.stock, "2026-12-24");
    expect(views.some((v) => v.agencyType === "credit-rating")).toBe(true);

    render(<NewsTab bundle={bundle} />);
    const consensus = screen.getByTestId("broker-consensus");
    expect(consensus).toBeInTheDocument();
    expect(within(consensus).getByText(/\d+\s+Bullish/i)).toBeInTheDocument();
    expect(within(consensus).getByText(/\d+\s+Bearish/i)).toBeInTheDocument();
    expect(screen.getByText(/Why \(Key Rationale\)/i)).toBeInTheDocument();
  });
});

describe("Financial statements & statement-driven Pros/Cons", () => {
  it("parses Screener HTML tables cleanly (including semicolon-less &nbsp) and strips Screener-hosted Raw PDF redirects", () => {
    const html = `
      <table class="data-table">
        <thead>
          <tr><th></th><th>Jun 2025</th><th>Sep 2025</th><th>Dec 2025</th></tr>
        </thead>
        <tbody>
          <tr><td class="text">Sales&nbsp<span>+</span></td><td>1,000</td><td>1,150</td><td>1,300</td></tr>
          <tr><td class="text">Expenses&nbsp<span>+</span></td><td>820</td><td>931</td><td>1,027</td></tr>
          <tr><td class="text">Other Income&nbsp;<span>+</span></td><td>24</td><td>28</td><td>31</td></tr>
          <tr><td class="text">OPM %</td><td>18.00%</td><td>19.04%</td><td>21.00%</td></tr>
          <tr><td class="text">Net Profit&nbsp<span>+</span></td><td>140</td><td>165</td><td>195</td></tr>
          <tr><td class="text">EPS in Rs</td><td>1.40</td><td>1.65</td><td>1.95</td></tr>
          <tr>
            <td class="text">Raw PDF</td>
            <td><a href="/company/source/quarter/1274709/6/2025/">PDF</a></td>
            <td><a href="https://www.screener.in/company/source/quarter/1274709/9/2025/">PDF</a></td>
            <td><a href="https://www.bseindia.com/stockinfo/AnnPdfOpen.aspx?Pname=sample.pdf">PDF</a></td>
          </tr>
        </tbody>
      </table>
    `;
    const parsed = parseScreenerStatementTable(html, 12);
    expect(parsed.periods).toEqual(["Jun 2025", "Sep 2025", "Dec 2025"]);
    expect(parsed.rows.map((r) => r.label)).toEqual([
      "Sales",
      "Expenses",
      "Other Income",
      "OPM %",
      "Net Profit",
      "EPS in Rs",
    ]);
    for (const r of parsed.rows) {
      expect(r.label.toLowerCase()).not.toContain("nbsp");
    }
    // Screener links are stripped out; only direct non-Screener external PDFs remain
    expect(parsed.pdfLinks).toEqual([
      null,
      null,
      "https://www.bseindia.com/stockinfo/AnnPdfOpen.aspx?Pname=sample.pdf",
    ]);
    expect(parsed.rows[0]!.values).toEqual([1000, 1150, 1300]);
    expect(parsed.rows[3]!.isPercent).toBe(true);
    expect(parsed.rows[5]!.isPerShare).toBe(true);
  });

  it("matches official BSE filings and company PDF filenames to exact Indian fiscal quarters", () => {
    expect(
      matchFilingToQuarterPeriod("Results For The Quarter And Half Year Ended September 30, 2026", "2026-10-21"),
    ).toBe("Sep 2026");
    expect(
      matchFilingToQuarterPeriod("Financial Results For The Quarter Ended June 30, 2026", "2026-07-22"),
    ).toBe("Jun 2026");
    expect(
      matchFilingToQuarterPeriod("https://b.zmtcdn.com/investor-relations/Eternal_Limited_Shareholders_Letter_Q2FY27_Results.pdf"),
    ).toBe("Sep 2026");
    expect(
      matchFilingToQuarterPeriod("Eternal_Shareholders_Letter_Q4FY26_Results.pdf"),
    ).toBe("Mar 2026");
    expect(
      matchFilingToQuarterPeriod("Outcome Of The Board Meeting", "2026-04-24"),
    ).toBe("Mar 2026");
  });

  it("renders Company Financials link and direct non-Screener PDF links in FinancialStatementsSection", async () => {
    const bundle = await getStockBundle("RELIANCE");
    const baseStmts = bundle.statements?.items ?? buildFallbackStatements(bundle.stock);
    const enriched = {
      ...baseStmts,
      investorRelationsUrl: "https://www.ril.com/investors/financial-reporting",
      bseFilingsUrl: "https://www.bseindia.com/stock-share-price/reliance-industries-ltd/RELIANCE/500325/corp-announcements/",
      quarterly: {
        ...baseStmts.quarterly,
        pdfRowLabel: "Filing PDF",
        pdfLinks: baseStmts.quarterly.periods.map((_, i) =>
          i === baseStmts.quarterly.periods.length - 1
            ? "https://www.bseindia.com/stockinfo/AnnPdfOpen.aspx?Pname=880087f6.pdf"
            : null,
        ),
      },
    };
    render(
      <FinancialStatementsSection
        statements={enriched}
        meta={{ source: "Test", asOf: "2026-12-24" }}
      />,
    );
    const irLink = screen.getByTestId("company-financials-link");
    expect(irLink).toHaveAttribute("href", "https://www.ril.com/investors/financial-reporting");

    const pdfRow = screen.getByTestId("raw-pdf-row");
    const pdfAnchors = within(pdfRow).getAllByRole("link");
    expect(pdfAnchors).toHaveLength(1);
    expect(pdfAnchors[0]!.getAttribute("href")).toContain("bseindia.com");
    expect(pdfAnchors[0]!.getAttribute("href")).not.toContain("screener.in");
  });

  it("extracts statement-level Pros and Cons plus YoY Sales Growth, Free Cash Flow, and CFO/EBITDA rows", async () => {
    const bundle = await getStockBundle("ETERNAL");
    const stmts = bundle.statements?.items ?? buildFallbackStatements(bundle.stock);
    expect(stmts.quarterly.periods.length).toBeGreaterThanOrEqual(8);
    expect(stmts.quarterly.rows.some((r) => r.label === "YoY Sales Growth %")).toBe(true);
    expect(stmts.profitLoss.rows.some((r) => r.label === "YoY Sales Growth %")).toBe(true);
    expect(stmts.cashFlow.rows.some((r) => r.label === "Free Cash Flow")).toBe(true);
    expect(stmts.cashFlow.rows.some((r) => r.label === "CFO / EBITDA %")).toBe(true);
    expect(stmts.upcomingExpectation).toBeDefined();
    expect(stmts.upcomingExpectation!.marketNote.length).toBeGreaterThan(20);

    const insights = analyzeFinancialStatements(stmts);
    expect(insights.pros.length + insights.cons.length).toBeGreaterThanOrEqual(1);
  });

  it("renders Financial Statements before Pros & Cons in HealthTab with upcoming quarter expectation and View all 4", async () => {
    const bundle = await getStockBundle("RELIANCE");
    render(<HealthTab bundle={bundle} persona="balanced" />);

    const stmtsEl = screen.getByTestId("financial-statements");
    const prosEl = screen.getByTestId("pros");
    // Financial Statements appear BEFORE Pros and Cons in DOM order
    expect(stmtsEl.compareDocumentPosition(prosEl) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    // Upcoming quarter expectation banner is shown on default Quarterly Results view with 2-decimal YoY %
    const expBanner = screen.getByTestId("upcoming-quarter-expectation");
    expect(expBanner).toBeInTheDocument();
    expect(within(expBanner).getAllByText(/\d+\.\d{2}% YoY/).length).toBeGreaterThanOrEqual(1);

    // Switch across all 4 statements & View all 4
    fireEvent.click(screen.getByRole("tab", { name: "Profit & Loss" }));

    // Toggle P&L Forecasting ON and verify E-suffixed columns, scenario controls, active drivers, assumptions card, 3Y/5Y switch, and disclaimer
    const forecastBtn = screen.getByTestId("toggle-pl-forecast");
    expect(forecastBtn).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(forecastBtn);
    expect(forecastBtn).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByTestId("pl-forecast-banner")).toBeInTheDocument();
    expect(screen.getByTestId("scenario-active-drivers")).toBeInTheDocument();
    expect(screen.getByTestId("pl-forecast-assumptions-card")).toBeInTheDocument();
    expect(screen.getByTestId("pl-forecast-disclaimer")).toBeInTheDocument();
    expect(screen.getByText("2027E")).toBeInTheDocument();
    expect(screen.getByText("2031E")).toBeInTheDocument();

    // Switch between Pessimistic and Optimistic scenarios and verify active driver strip updates
    const banner = screen.getByTestId("pl-forecast-banner");
    const driversPill = screen.getByTestId("scenario-active-drivers");
    const balDriversText = driversPill.textContent;
    fireEvent.click(within(banner).getByRole("button", { name: "Pessimistic" }));
    expect(within(banner).getByText(/Pessimistic \(Bear Case\)/i)).toBeInTheDocument();
    expect(driversPill.textContent).not.toBe(balDriversText);
    fireEvent.click(within(banner).getByRole("button", { name: "Optimistic" }));
    expect(within(banner).getByText(/Optimistic \(Bull Case\)/i)).toBeInTheDocument();

    // Switch to 3Y forecast horizon -> 2029E present, 2031E removed
    fireEvent.click(within(banner).getByRole("button", { name: "3Y" }));
    expect(screen.getByText("2029E")).toBeInTheDocument();
    expect(screen.queryByText("2031E")).not.toBeInTheDocument();

    // Toggle Forecast back OFF cleanly
    fireEvent.click(forecastBtn);
    expect(screen.queryByTestId("pl-forecast-assumptions-card")).not.toBeInTheDocument();
    expect(screen.queryByTestId("pl-forecast-disclaimer")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Balance Sheet" }));
    fireEvent.click(screen.getByRole("tab", { name: "Cash Flows" }));
    fireEvent.click(screen.getByRole("button", { name: /View all 4/i }));
    expect(screen.getByTestId("upcoming-quarter-expectation")).toBeInTheDocument();
  });
});

describe("Intraday chart history API", () => {
  it("returns 5m intraday candles for 1D and 15m intraday candles for 5D", async () => {
    const oneDay = await getStockChartHistory("RELIANCE", "1D", 1450);
    expect(oneDay.interval).toBe("5m");
    expect(oneDay.candles.length).toBeGreaterThan(20);
    expect(oneDay.previousClose).toBeGreaterThan(0);

    const fiveDay = await getStockChartHistory("RELIANCE", "5D", 1450);
    expect(fiveDay.interval).toBe("15m");
    expect(fiveDay.candles.length).toBeGreaterThan(50);
  });
});

describe("PriceChart UI controls", () => {
  it("renders 1D/5D ranges, Zerodha chart types, and technical studies toggles", () => {
    if (typeof globalThis.ResizeObserver === "undefined") {
      globalThis.ResizeObserver = class {
        observe() {}
        unobserve() {}
        disconnect() {}
      };
    }
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const history: HistoricalCandle[] = Array.from({ length: 220 }, (_, i) => ({
      date: `2026-10-${String((i % 28) + 1).padStart(2, "0")}`,
      open: 1400 + i,
      high: 1410 + i,
      low: 1395 + i,
      close: 1405 + i,
      volume: 500_000 + i * 1000,
    }));

    render(
      <QueryClientProvider client={queryClient}>
        <PriceChart ticker="RELIANCE" history={history} currentPrice={1625} />
      </QueryClientProvider>,
    );

    // Beginner guide button
    expect(screen.getByRole("button", { name: /How to read this chart/i })).toBeInTheDocument();

    // Timeframes including 1D, 5D, YTD
    for (const label of ["1D", "5D", "1M", "3M", "6M", "YTD", "1Y", "5Y"]) {
      expect(screen.getByRole("button", { name: label })).toBeInTheDocument();
    }

    // Zerodha chart types
    for (const label of ["Candle", "Hollow", "Heikin Ashi", "OHLC", "Area", "Line", "Baseline"]) {
      const btn = screen.getByRole("button", { name: label });
      expect(btn).toBeInTheDocument();
      fireEvent.click(btn);
    }

    // Baseline contextual callout explaining the period average
    expect(screen.getByText(/Dashed line shows the 1Y average price/i)).toBeInTheDocument();

    // Studies toggles including 200 DMA
    for (const label of ["Vol", "SMA 20", "EMA 50", "200 DMA", "BB", "RSI 14"]) {
      const btn = screen.getByRole("button", { name: label });
      expect(btn).toBeInTheDocument();
      fireEvent.click(btn);
    }

    // 200 DMA callout shown when enabled
    expect(screen.getByText(/its 200-day average/i)).toBeInTheDocument();

    // Switch to 1D and 5D
    fireEvent.click(screen.getByRole("button", { name: "1D" }));
    expect(screen.getByText(/Price Action \(1D\)/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "5D" }));
    expect(screen.getByText(/Price Action \(5D\)/i)).toBeInTheDocument();
  });
});

describe("Supabase 10-stock FIFO cache helpers", () => {
  it("evicts only the oldest stocks beyond 10 under strict FIFO ordering", () => {
    const rows = Array.from({ length: 12 }, (_, idx) => ({
      ticker: `STK${idx + 1}`,
      created_at: new Date(Date.UTC(2026, 11, idx + 1)).toISOString(),
    }));
    // STK1 and STK2 are the two oldest and must be evicted; STK3..STK12 remain
    expect(selectFifoEvictions(rows, 10)).toEqual(["STK2", "STK1"]);
    // 10 or fewer stocks triggers zero evictions
    expect(selectFifoEvictions(rows.slice(0, 10), 10)).toEqual([]);
  });

  it("round-trips the v2 cached envelope with statements and broker metadata intact", async () => {
    const bundle = await getStockBundle("RELIANCE");
    const env = packCachedEnvelope({
      metrics: bundle.stock.metrics,
      industry: bundle.stock.industry,
      holding: bundle.stock.holding,
      statements: bundle.statements?.items,
      sources: { fundamentals: "Screener.in + Yahoo Finance" },
      brokers: bundle.brokers.items,
    });
    const unpacked = unpackCachedEnvelope(env);
    expect(unpacked.isV2).toBe(true);
    expect(unpacked.statements?.quarterly.periods.length).toBeGreaterThanOrEqual(8);
    expect(Object.keys(unpacked.metrics).length).toBeGreaterThanOrEqual(12);
    expect(unpacked.sources?.fundamentals).toBe("Screener.in + Yahoo Finance");
  });
});
