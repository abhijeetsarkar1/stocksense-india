import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { AuthProvider } from "@/hooks/use-auth";
import { AskLakshmi } from "@/components/stock/ask-lakshmi";
import { PageShell } from "@/components/stock/page-shell";
import {
  buildEducationalGttPlan,
  buildLakshmiStarterChips,
  buildLakshmiSystemPrompt,
  detectDiscoveryIntent,
  detectScopeMismatch,
  extractAdvisorProfile,
  extractComparisonTarget,
  extractInvestorGoalProfile,
  generateDeterministicLakshmiReply,
  resolveRiskSplit,
  serializeLakshmiContext,
} from "@/lib/lakshmi-engine";
import {
  PLANNED_INDIAN_LANGUAGES,
  getActiveLakshmiLanguages,
  getLakshmiLanguage,
} from "@/lib/lakshmi-languages";
import {
  findMentionedKnownTicker,
  getStockBundle,
  liveScreenStocks,
  screenMarketStocks,
} from "@/lib/stock-data";

describe("Ask Lakshmi Private Wealth Manager, Basket Builder & Zero-Jargon Engine", () => {
  it("exposes English, Hindi, and Hinglish with Eighth Schedule roadmap", () => {
    const active = getActiveLakshmiLanguages();
    expect(active.map((l) => l.code)).toEqual(["en", "hi", "hi-Latn"]);
    expect(getLakshmiLanguage("hi").nativeLabel).toBe("हिन्दी");
    expect(getLakshmiLanguage("unknown-code").code).toBe("en");
    expect(PLANNED_INDIAN_LANGUAGES.length).toBeGreaterThanOrEqual(8);
  });

  it("enforces zero-jargon plain explanations in English, Hindi, and conversational Hinglish", async () => {
    const bundle = await getStockBundle("TCS");
    const ctx = serializeLakshmiContext(bundle, "balanced");

    expect(ctx.ticker).toBe("TCS");
    expect(ctx.forecastScenarios).toBeDefined();
    expect(ctx.forecastScenarios!.pessimistic.salesCagr5Y).toBeLessThan(ctx.forecastScenarios!.optimistic.salesCagr5Y);

    const enChips = buildLakshmiStarterChips(ctx, "en");
    const hiChips = buildLakshmiStarterChips(ctx, "hi");
    const hinglishChips = buildLakshmiStarterChips(ctx, "hi-Latn");
    expect(enChips.length).toBeGreaterThanOrEqual(3);
    expect(hiChips.length).toBeGreaterThanOrEqual(3);
    expect(hinglishChips.length).toBeGreaterThanOrEqual(3);

    // Zero-jargon PEG explanation spells out full name & everyday meaning
    const pegEn = generateDeterministicLakshmiReply("What is PEG ratio?", ctx, "en");
    expect(pegEn.answer).toContain("Price-to-Earnings Growth");
    expect(pegEn.answer).toContain("whether the share price is fair");

    // Hinglish MUST be genuine conversational Roman-script Hindi, not pure English
    const pegHinglish = generateDeterministicLakshmiReply("PEG ratio kya hota hai?", ctx, "hi-Latn");
    expect(pegHinglish.answer).toMatch(/\b(aap|hai|hain|hisaab|samajhte|kitni)\b/i);

    // Hindi MUST be natural Devanagari Hindi
    const pegHi = generateDeterministicLakshmiReply("PEG क्या है?", ctx, "hi");
    expect((pegHi.answer.match(/[\u0900-\u097F]/g) ?? []).length).toBeGreaterThan(40);

    const prompt = buildLakshmiSystemPrompt(ctx, "hi-Latn");
    expect(prompt).toContain("5-YEAR PROFIT & LOSS FORECAST SCENARIOS");
    expect(prompt).toContain("NEVER drop unexplained financial acronyms");
  });

  it("runs the Stock Analyst discovery flow and Wealth Manager progressive intake with strict scope isolation", async () => {
    const bundle = await getStockBundle("RELIANCE");
    const ctx = serializeLakshmiContext(bundle, "balanced");

    // Stock Analyst mode: asks for horizon & target return via interactive A/B/C/D card, then gives suitability verdict
    const step1 = generateDeterministicLakshmiReply("Should I invest in Reliance?", ctx, "en", {
      mode: "stock-only",
    });
    expect(step1.answer).toMatch(/time horizon & target return/i);
    expect(step1.discoveryCard?.kind).toBe("horizon-return");
    expect(step1.discoveryCard?.options.map((o) => o.key)).toEqual(["A", "B", "C", "D"]);
    expect(step1.researchTrace && step1.researchTrace.length).toBeGreaterThanOrEqual(2);

    const step2 = generateDeterministicLakshmiReply(
      "3–5+ years · Steady 10–12% return · 10% drawdown (Low risk)",
      ctx,
      "en",
      { mode: "stock-only" },
    );
    expect(step2.answer).toMatch(/5-Year Profit Forecast/i);
    expect(step2.answer).toMatch(/Portfolio Sizing/i);
    expect(step2.updatedProfile?.horizon).toBe("long");
    expect(step2.updatedProfile?.drawdownTolerancePct).toBe(10);

    // Wealth Manager mode: NEVER injects background stock context into system prompt or intake
    const wmPrompt = buildLakshmiSystemPrompt(ctx, "en", { mode: "all-stocks" });
    expect(wmPrompt).not.toContain("RELIANCE");
    expect(wmPrompt).toContain("Wealth Manager");

    const wmIntake = generateDeterministicLakshmiReply("Help me plan my portfolio", ctx, "en", {
      mode: "all-stocks",
    });
    expect(wmIntake.discoveryCard?.kind).toBe("capital");
    expect(wmIntake.discoveryCard?.stepNumber).toBe(1);
    expect(wmIntake.answer).not.toContain("Reliance");
  });

  it("auto-computes remaining risk-bucket percentages and preserves multi-turn AdvisorProfile memory across language switches", () => {
    // Auto-calculate 3rd bucket % when any 2 buckets are given
    expect(resolveRiskSplit({ aggressivePct: 20, moderatePct: 40 })).toEqual({
      aggressivePct: 20,
      moderatePct: 40,
      safePct: 40,
      autoComputedBucket: "safe",
    });
    expect(resolveRiskSplit({ safePct: 50, moderatePct: 30 })).toEqual({
      aggressivePct: 20,
      moderatePct: 30,
      safePct: 50,
      autoComputedBucket: "aggressive",
    });
    expect(resolveRiskSplit({ aggressivePct: 30, safePct: 45 })).toEqual({
      aggressivePct: 30,
      moderatePct: 25,
      safePct: 45,
      autoComputedBucket: "moderate",
    });

    // Turn 1 (English): Capital & Portfolio Share -> does NOT collide 40% share with targetReturnRange
    const p1 = extractAdvisorProfile("I want to invest ₹5,000 which is 40% of my total portfolio");
    expect(p1.deployableAmountInr).toBe(5000);
    expect(p1.portfolioSharePct).toBe(40);
    expect(p1.targetReturnRange).toBeUndefined();

    // Engine asks Step 2 (risk-split) — NEVER repeats Step 1 (capital)!
    const r1 = generateDeterministicLakshmiReply(
      "I want to invest ₹5,000 which is 40% of my total portfolio",
      undefined,
      "en",
      { mode: "all-stocks" },
    );
    expect(r1.discoveryCard?.kind).toBe("risk-split");
    expect(r1.discoveryCard?.stepNumber).toBe(2);
    expect(r1.answer).toContain("₹5,000");

    // Turn 2 (Switched mid-chat to Hinglish!): 20% aggressive, 40% moderate -> Safe auto-computes to 40%, retains ₹5,000 & 40% share!
    const r2 = generateDeterministicLakshmiReply("20% aggressive, 40% moderate", undefined, "hi-Latn", {
      mode: "all-stocks",
      advisorProfile: r1.updatedAdvisorProfile,
    });
    expect(r2.updatedAdvisorProfile?.deployableAmountInr).toBe(5000);
    expect(r2.updatedAdvisorProfile?.portfolioSharePct).toBe(40);
    expect(r2.updatedAdvisorProfile?.riskSplit).toEqual({
      aggressivePct: 20,
      moderatePct: 40,
      safePct: 40,
      autoComputedBucket: "safe",
    });
    expect(r2.discoveryCard?.kind).toBe("horizon-return");
    expect(r2.discoveryCard?.stepNumber).toBe(3);
    expect(r2.answer).toContain("40% Safe");
  });

  it("enforces Case A and Case B scope-mismatch guardrails across EN, HI, and Hinglish without false positives on aliases", async () => {
    const relianceBundle = await getStockBundle("RELIANCE");
    const relianceCtx = serializeLakshmiContext(relianceBundle, "balanced");

    // Case A: Wealth Manager mode + vague "this stock" / "here" references -> blocks & suggests Stock Analyst
    for (const q of [
      "How is this stock?",
      "Should I buy this?",
      "Why is P/E red here?",
      "is stock mein invest karun?",
    ]) {
      const m = detectScopeMismatch({ question: q, mode: "all-stocks" });
      expect(m).toEqual({ targetMode: "stock-only", originalQuestion: q });
    }

    const caseAEn = generateDeterministicLakshmiReply("How is this stock?", relianceCtx, "en", {
      mode: "all-stocks",
    });
    expect(caseAEn.scopeMismatch?.targetMode).toBe("stock-only");
    expect(caseAEn.answer).toContain("Which stock are you referring to?");
    expect(caseAEn.answer).not.toContain("Reliance");

    const caseAHi = generateDeterministicLakshmiReply("इस शेयर में निवेश करूँ?", relianceCtx, "hi", {
      mode: "all-stocks",
    });
    expect(caseAHi.scopeMismatch?.targetMode).toBe("stock-only");
    expect(caseAHi.answer).toContain("वेल्थ मैनेजर");

    const caseAHinglish = generateDeterministicLakshmiReply("is stock mein invest karun?", relianceCtx, "hi-Latn", {
      mode: "all-stocks",
    });
    expect(caseAHinglish.scopeMismatch?.targetMode).toBe("stock-only");
    expect(caseAHinglish.answer).toContain("Wealth Manager");

    // Case B: Stock Analyst mode + market-wide request OR another company -> blocks & suggests Wealth Manager
    for (const q of [
      "Which stocks should I buy?",
      "Suggest safe stocks",
      "Allocate ₹30,000 across stocks",
      "Best IT stocks",
    ]) {
      const m = detectScopeMismatch({
        question: q,
        mode: "stock-only",
        activeStock: {
          ticker: relianceCtx.ticker,
          companyName: relianceCtx.companyName,
          aliases: relianceCtx.aliases,
        },
      });
      expect(m).toEqual({ targetMode: "all-stocks", originalQuestion: q });
    }

    const mentionedTcs = findMentionedKnownTicker("How is TCS doing?", {
      ticker: relianceCtx.ticker,
      companyName: relianceCtx.companyName,
      aliases: relianceCtx.aliases,
    });
    expect(mentionedTcs).toBe("TCS");
    const caseBOtherStock = generateDeterministicLakshmiReply("How is TCS doing?", relianceCtx, "en", {
      mode: "stock-only",
      mentionedOtherTicker: mentionedTcs,
    });
    expect(caseBOtherStock.scopeMismatch?.targetMode).toBe("all-stocks");
    expect(caseBOtherStock.answer).toContain("locked to");
    expect(caseBOtherStock.answer).toContain("RELIANCE");

    // Alias safety: asking about "Zomato" while ETERNAL is open must NOT falsely trigger Case B
    const eternalMeta = { ticker: "ETERNAL", companyName: "Eternal Limited", aliases: ["ZOMATO"] };
    expect(findMentionedKnownTicker("Is Zomato fairly priced?", eternalMeta)).toBeNull();
    expect(
      detectScopeMismatch({
        question: "Is Zomato fairly priced?",
        mode: "stock-only",
        activeStock: eternalMeta,
        mentionedOtherTicker: null,
      }),
    ).toBeNull();

    // Lump-sum multi-bucket prompt parses total ₹30,000 cleanly (not 100% into Safe)
    const parsed30k = extractInvestorGoalProfile("Build a ₹30,000 Safe + Moderate + Aggressive basket");
    expect(parsed30k.totalAmountInr).toBe(30000);
    expect(parsed30k.bucketSplit).toBeUndefined();
  });

  it("parses multi-bucket capital splits and builds a diversified basket with 2-3 stocks per bucket and GTT plans", async () => {
    const profile = extractInvestorGoalProfile(
      "₹8,000 Aggressive + ₹20,000 Moderate + ₹5,000 Safe · 25% of portfolio · 3–5+ years · 20% drawdown",
    );
    expect(profile.bucketSplit).toEqual({ safe: 5000, moderate: 20000, aggressive: 8000 });
    expect(profile.totalAmountInr).toBe(33000);
    expect(profile.portfolioSharePct).toBe(25);
    expect(profile.drawdownTolerancePct).toBe(20);

    const basket = await liveScreenStocks({
      buckets: profile.bucketSplit!,
      totalBudgetInr: profile.totalAmountInr!,
      portfolioSharePct: profile.portfolioSharePct,
      horizon: profile.horizon,
      horizonLabel: profile.horizonLabel,
      drawdownTolerancePct: profile.drawdownTolerancePct,
      language: "en",
    });

    expect(basket.totalInvestmentInr).toBe(33000);
    expect(basket.buckets).toHaveLength(3);

    const allTickers = new Set<string>();
    for (const b of basket.buckets) {
      // Never 1 stock per bucket — always 2 to 3 distinct stocks!
      expect(b.stocks.length).toBeGreaterThanOrEqual(2);
      expect(b.stocks.length).toBeLessThanOrEqual(3);
      const sumInr = b.stocks.reduce((s, st) => s + st.allocationInr, 0);
      expect(sumInr).toBe(b.budgetInr);

      for (const st of b.stocks) {
        expect(allTickers.has(st.ticker)).toBe(false);
        allTickers.add(st.ticker);
        expect(st.pros).toHaveLength(2);
        expect(st.cons).toHaveLength(2);
        expect(st.growthDrivers.length).toBeGreaterThan(20);
        expect(st.ownership.aumDisclosureNote.toLowerCase()).toContain("aum");
        expect(st.gttPlan.whyNotTightStopNote).toContain("₹1–₹2");
      }
    }

    // Verify volatility-appropriate GTT stop bands across buckets
    const safeGtt = buildEducationalGttPlan(1000, "safe", "en");
    const modGtt = buildEducationalGttPlan(1000, "moderate", "en");
    const aggGtt = buildEducationalGttPlan(1000, "aggressive", "en");
    expect(safeGtt.trailingStopPctMin).toBe(5);
    expect(safeGtt.trailingStopPctMax).toBe(7);
    expect(modGtt.trailingStopPctMin).toBe(8);
    expect(modGtt.trailingStopPctMax).toBe(10);
    expect(aggGtt.trailingStopPctMin).toBe(10);
    expect(aggGtt.trailingStopPctMax).toBe(14);
    expect(safeGtt.initialGttTriggerPrice).toBeGreaterThan(modGtt.initialGttTriggerPrice);
    expect(modGtt.initialGttTriggerPrice).toBeGreaterThan(aggGtt.initialGttTriggerPrice);
  });

  it("detects cross-ticker comparisons and screens Indian market stocks", async () => {
    expect(extractComparisonTarget("Compare this with HDFC Bank", "RELIANCE")).toBe("HDFC Bank");
    expect(extractComparisonTarget("Swiggy se compare karo", "ETERNAL")).toBe("Swiggy");
    expect(detectDiscoveryIntent("Suggest better IT stocks for 5 years")).toMatchObject({
      wantsDiscovery: true,
      sectorHint: "it",
    });

    const screened = await screenMarketStocks({
      query: "steady low-debt Indian stocks",
      excludeTicker: "RELIANCE",
      styleHint: "low-debt",
      language: "en",
    });
    expect(screened.length).toBeGreaterThanOrEqual(3);
    expect(screened.every((s) => s.ticker !== "RELIANCE")).toBe(true);
  });
});

describe("AskLakshmi Two-Mode Switcher UI, Guardrails, Basket Cards & Developer Notes Footer", () => {
  it("supports Two-Mode toggle, Case A & Case B Switch-and-Retry buttons, basket cards, language switch, and missing WebGPU fallback", async () => {
    if (typeof Element.prototype.scrollIntoView !== "function") {
      Element.prototype.scrollIntoView = () => {};
    }

    const onSelectStock = vi.fn();
    const bundle = await getStockBundle("RELIANCE");
    render(<AskLakshmi bundle={bundle} persona="balanced" onSelectStock={onSelectStock} />);

    fireEvent.click(screen.getByTestId("ask-lakshmi-trigger"));
    const drawer = screen.getByTestId("ask-lakshmi-drawer");
    expect(drawer).toBeInTheDocument();

    // 1. Default mode is Stock Analyst ("stock-only") showing Analyzing: RELIANCE & Stock Analyst chips
    expect(within(drawer).getByTestId("lakshmi-scope-badge")).toHaveTextContent("Analyzing: RELIANCE");
    const chipsContainer = within(drawer).getByTestId("lakshmi-starter-chips");
    expect(within(chipsContainer).getByRole("button", { name: /Is RELIANCE fairly priced/i })).toBeInTheDocument();
    expect(within(chipsContainer).getByRole("button", { name: /Explain the red metrics/i })).toBeInTheDocument();
    expect(within(chipsContainer).getByRole("button", { name: /Does RELIANCE fit a 3-year goal/i })).toBeInTheDocument();

    // 2. Case B Guardrail: ask for a multi-stock basket while locked in Stock Analyst mode -> Switch & Retry builds the basket!
    const input = within(drawer).getByRole("textbox");
    fireEvent.change(input, { target: { value: "Build a ₹30,000 Safe + Moderate + Aggressive basket" } });
    fireEvent.click(within(drawer).getByRole("button", { name: /Send/i }));

    const switchToWmBtn = await within(drawer).findByRole("button", {
      name: /Switch to Wealth Manager Mode/i,
    });
    expect(switchToWmBtn).toBeInTheDocument();
    fireEvent.click(switchToWmBtn);

    // Automatically flipped to Wealth Manager mode and re-ran the question -> renders smallcase-style basket!
    expect(within(drawer).getByTestId("lakshmi-scope-badge")).toHaveTextContent(
      "Scope: All NSE/BSE Stocks • Portfolio Builder",
    );
    const basketView = await within(drawer).findByTestId("lakshmi-basket-summary");
    expect(basketView).toBeInTheDocument();
    const stockCards = within(basketView).getAllByTestId("lakshmi-basket-stock-card");
    expect(stockCards.length).toBeGreaterThanOrEqual(6);

    // Clicking a recommended stock header loads that stock onto the main dashboard
    const firstCardBtn = within(stockCards[0]!).getAllByRole("button")[0]!;
    fireEvent.click(firstCardBtn);
    expect(onSelectStock).toHaveBeenCalledTimes(1);

    // 3. Verify Wealth Manager starter chips updated dynamically
    expect(
      within(within(drawer).getByTestId("lakshmi-starter-chips")).getByRole("button", {
        name: /Suggest 3 steady blue-chip compounders/i,
      }),
    ).toBeInTheDocument();

    // 4. Case A Guardrail: in Wealth Manager mode, ask "Why is P/E red here?" -> Switch to Stock Analyst (RELIANCE) & auto-retry!
    fireEvent.change(within(drawer).getByRole("textbox"), { target: { value: "Why is P/E red here?" } });
    fireEvent.click(within(drawer).getByRole("button", { name: /Send/i }));

    const switchToSaBtn = await within(drawer).findByRole("button", {
      name: /Switch to Stock Analyst \(RELIANCE\)/i,
    });
    expect(switchToSaBtn).toBeInTheDocument();
    fireEvent.click(switchToSaBtn);

    await waitFor(() => {
      expect(within(drawer).getByTestId("lakshmi-scope-badge")).toHaveTextContent("Analyzing: RELIANCE");
      const assistantMsgs = within(drawer).getAllByTestId("lakshmi-assistant-msg");
      expect(assistantMsgs[assistantMsgs.length - 1]).toHaveTextContent(/Price-to-Earnings/i);
    });

    // 5. Switch language to Hindi & Hinglish without losing conversation history
    const countBeforeLangSwitch = within(drawer).getAllByTestId("lakshmi-assistant-msg").length;
    const langSwitcher = within(drawer).getByTestId("lakshmi-language-switcher");
    fireEvent.click(within(langSwitcher).getByRole("button", { name: "हिन्दी" }));
    expect(within(drawer).getAllByTestId("lakshmi-assistant-msg")).toHaveLength(countBeforeLangSwitch);
    expect(within(drawer).getByTestId("lakshmi-scope-badge")).toHaveTextContent("विश्लेषण: RELIANCE");
    fireEvent.click(within(langSwitcher).getByRole("button", { name: "Hinglish" }));
    expect(within(drawer).getAllByTestId("lakshmi-assistant-msg")).toHaveLength(countBeforeLangSwitch);

    // 6. Switch to Offline Local (~2 GB WebGPU) without navigator.gpu -> graceful fallback notice, no crash
    const modeSwitcher = within(drawer).getByTestId("lakshmi-mode-switcher");
    fireEvent.click(within(modeSwitcher).getByRole("button", { name: /WebGPU/i }));
    expect(within(drawer).getByTestId("lakshmi-mode-notice")).toBeInTheDocument();
  });

  it("completes multi-turn A/B/C/D + fill-in-the-blank discovery across language switches with auto-computed risk split and backend research trace", async () => {
    if (typeof Element.prototype.scrollIntoView !== "function") {
      Element.prototype.scrollIntoView = () => {};
    }

    const bundle = await getStockBundle("RELIANCE");
    render(<AskLakshmi bundle={bundle} persona="balanced" />);

    fireEvent.click(screen.getByTestId("ask-lakshmi-trigger"));
    const drawer = screen.getByTestId("ask-lakshmi-drawer");

    // Switch to Wealth Manager mode
    const scopeSwitcher = within(drawer).getByTestId("lakshmi-scope-switcher");
    fireEvent.click(within(scopeSwitcher).getByRole("button", { name: /Wealth Manager/i }));

    // Turn 1: Start consultation -> renders Step 1/3 interactive capital A/B/C/D + fill-in-the-blank card
    fireEvent.change(within(drawer).getByRole("textbox"), {
      target: { value: "Help me plan my portfolio" },
    });
    fireEvent.click(within(drawer).getByRole("button", { name: /Send/i }));

    const step1Form = await within(drawer).findByTestId("lakshmi-fill-blank-capital");
    const capInputs = within(step1Form).getAllByRole("spinbutton");
    fireEvent.change(capInputs[0]!, { target: { value: "5000" } });
    fireEvent.change(capInputs[1]!, { target: { value: "40" } });
    fireEvent.submit(step1Form);

    // Step 2/3 card renders & Saved Profile bar shows ₹5,000 (40% of portfolio)
    const step2Form = await within(drawer).findByTestId("lakshmi-fill-blank-risk-split");
    expect(within(drawer).getByTestId("lakshmi-saved-profile")).toHaveTextContent("₹5,000");
    expect(within(drawer).getByTestId("lakshmi-saved-profile")).toHaveTextContent("40%");

    // Switch language mid-chat to Hinglish -> conversation & Saved Profile remain intact!
    const langSwitcher = within(drawer).getByTestId("lakshmi-language-switcher");
    fireEvent.click(within(langSwitcher).getByRole("button", { name: "Hinglish" }));
    expect(within(drawer).getByTestId("lakshmi-saved-profile")).toHaveTextContent("₹5,000");

    // Verify live auto-computed Safe % in Risk Split fill-in-the-blank (20% Agg + 40% Mod => 40% Safe)
    expect(within(step2Form).getByTestId("lakshmi-auto-safe-pct")).toHaveTextContent("40%");
    fireEvent.submit(step2Form);

    // Step 3/3 (Horizon & Return) card renders in Hinglish without repeating Steps 1 or 2!
    const step3Form = await within(drawer).findByTestId("lakshmi-fill-blank-horizon-return");
    expect(step3Form).toBeInTheDocument();
    const cards = within(drawer).getAllByTestId("lakshmi-discovery-card");
    const latestCard = cards[cards.length - 1]!;
    fireEvent.click(within(latestCard).getByTestId("lakshmi-option-C"));

    // Profile is complete -> auto-runs live screener, renders Research & Screening Trace + ₹5,000 Diversified Basket!
    const basket = await within(drawer).findByTestId("lakshmi-basket-summary");
    expect(basket).toHaveTextContent("₹5,000");
    const traces = within(drawer).getAllByTestId("lakshmi-research-trace");
    expect(traces.length).toBeGreaterThanOrEqual(1);

    // Expand trace to verify real screening steps are displayed
    const latestTrace = traces[traces.length - 1]!;
    fireEvent.click(within(latestTrace).getByRole("button"));
    expect(latestTrace).toHaveTextContent(/sector-uncorrelated|NSE/i);
  });

  it("toggles the Developer Notes footer panel in PageShell", () => {
    render(
      <AuthProvider>
        <PageShell>
          <div>Body</div>
        </PageShell>
      </AuthProvider>,
    );

    const toggle = screen.getByTestId("developer-notes-toggle");
    expect(screen.queryByTestId("developer-notes-panel")).not.toBeInTheDocument();

    fireEvent.click(toggle);
    const panel = screen.getByTestId("developer-notes-panel");
    expect(panel).toBeInTheDocument();
    expect(within(panel).getByText(/Supabase 10-stock FIFO cache/i)).toBeInTheDocument();
    expect(within(panel).getByText(/@mlc-ai\/web-llm/i)).toBeInTheDocument();
    expect(within(panel).getByText(/SEBI-registered investment advisor/i)).toBeInTheDocument();
  });
});
