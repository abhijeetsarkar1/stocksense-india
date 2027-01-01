import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { AuthProvider } from "@/hooks/use-auth";
import { BYOK_STORAGE_KEY, ByokProviderRoot } from "@/hooks/use-byok";
import { PageShell } from "@/components/stock/page-shell";
import { ValuationSummaryCard } from "@/components/stock/valuation-summary";
import * as stockDataMod from "@/lib/stock-data";
import {
  DEFAULT_PROVIDER_MODELS,
  executeValuationAgentAudit,
  normalizeModelForProvider,
  parseValuationAuditJson,
  type ValuationAgentRequest,
} from "@/lib/valuation-agent";

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

describe("Cloud-First Multi-Provider Valuation AI Agent & BYOK UI", () => {
  beforeEach(() => {
    const mem = createMemoryStorage();
    Object.defineProperty(window, "localStorage", {
      value: mem,
      configurable: true,
      writable: true,
    });
  });

  it("parses markdown-fenced JSON and bounds AI-calibrated valuation drivers cleanly against hallucinations", () => {
    const baselineSnapshot = {
      currentPrice: 1222,
      dcfFairValue: 1280,
      ddmFairValue: 110,
      pvgoValue: 740,
      pvgoPctOfPrice: 60.5,
      rawBeta: 1.03,
      adjustedBeta: 1.02,
      betaSource: "Yahoo Finance",
      costOfEquity: 12.97,
      wacc: 11.8,
      terminalGrowth: 5.5,
      marginOfSafetyPct: 4.75,
      peRatio: 24.6,
      sectorMedianPe: 18.0,
      pbRatio: 2.3,
      roe: 9.2,
      debtToEquity: 0.44,
      isBank: false,
    };

    const raw = `Here is the audit:\n\`\`\`json\n${JSON.stringify({
      verdictBadge: "Fairly Valued",
      calibratedFairValue: 999999, // absurd LLM hallucination -> must clamp safely!
      calibratedDdmValue: 125.5,
      calibratedGrowthRatePct: 5.75,
      calibratedDiscountRatePct: 11.5,
      calibrationRationale:
        "Adjusted Discounted Cash Flow slightly upward after factoring in steady retail margin expansion and resilient operating cash generation.",
      headlineSummary:
        "Reliance Industries trades close to its Discounted Cash Flow intrinsic value. Future growth expectations remain balanced.",
      modelReconciliation:
        "Discounted Cash Flow captures full operating cash flows while the Dividend Discount Model reflects a modest cash payout ratio.",
      assumptionAudit:
        "Weighted Average Cost of Capital and Blume-adjusted Beta look realistic relative to Indian large-cap peers.",
      keyRisksAndCatalysts: {
        catalysts: ["Retail margin expansion", "Telecom tariff hikes"],
        risks: ["Refining margin volatility", "Elevated capital expenditure"],
      },
      followUpAnswer: "Yes, a 5.5% terminal growth rate aligns with long-run nominal Indian GDP.",
    })}\n\`\`\`\nHope this helps!`;

    const parsed = parseValuationAuditJson(raw, true, baselineSnapshot);
    expect(parsed.verdictBadge).toBe("Fairly Valued");
    expect(parsed.calibratedFairValue).toBeLessThanOrEqual(1280 * 1.65);
    expect(parsed.calibratedFairValue).toBeGreaterThan(1280);
    expect(parsed.calibratedDdmValue).toBe(125.5);
    expect(parsed.calibratedGrowthRatePct).toBe(5.75);
    expect(parsed.calibratedDiscountRatePct).toBe(11.5);
    expect(parsed.calibrationRationale).toContain("retail margin expansion");
    expect(parsed.headlineSummary).toContain("Discounted Cash Flow");
    expect(parsed.keyRisksAndCatalysts.catalysts).toHaveLength(2);
    expect(parsed.keyRisksAndCatalysts.risks).toHaveLength(2);
    expect(parsed.followUpAnswer).toContain("5.5%");
  });

  it("returns status missing_key cleanly without throwing when neither BYOK nor GEMINI_API_KEY is set", async () => {
    const prevEnvKey = process.env["GEMINI_API_KEY"];
    delete process.env["GEMINI_API_KEY"];
    try {
      const payload: ValuationAgentRequest = {
        ticker: "RELIANCE",
        provider: "gemini",
        model: "gemini-2.5-flash",
        userApiKey: "",
        valuationSnapshot: {
          currentPrice: 1222,
          dcfFairValue: 1280,
          ddmFairValue: null,
          pvgoValue: 740,
          pvgoPctOfPrice: 60.5,
          rawBeta: 1.03,
          adjustedBeta: 1.02,
          betaSource: "Yahoo Finance",
          costOfEquity: 12.97,
          wacc: 11.8,
          terminalGrowth: 5.5,
          marginOfSafetyPct: 4.5,
          peRatio: 24.6,
          sectorMedianPe: 18.0,
          pbRatio: 2.3,
          roe: 9.2,
          debtToEquity: 0.44,
          isBank: false,
        },
        forecastSummary: {
          scenario: "balanced",
          revenueCagrPct: 11.2,
          targetOpmPct: 17.4,
          terminalPatCr: 128000,
        },
      };

      const res = await executeValuationAgentAudit(payload);
      expect(res.status).toBe("missing_key");
      expect(res.message).toMatch(/Connect a Gemini, OpenRouter \(free\), ChatGPT, or Claude API key/i);
    } finally {
      if (prevEnvKey !== undefined) {
        process.env["GEMINI_API_KEY"] = prevEnvKey;
      }
    }
  });

  it("opens BYOK modal from header pill, switches all 4 providers, persists to stocksense.byok.v2, and updates status pill", () => {
    render(
      <AuthProvider>
        <ByokProviderRoot>
          <PageShell>
            <div>Body</div>
          </PageShell>
        </ByokProviderRoot>
      </AuthProvider>,
    );

    const trigger = screen.getByTestId("byok-header-trigger");
    expect(trigger).toHaveTextContent("Connect AI Key (BYOK)");

    fireEvent.click(trigger);
    const modal = screen.getByTestId("byok-modal");
    expect(modal).toBeInTheDocument();
    // Lenis scroll-hijack protection attribute present for Studio mode wheel scrolling
    expect(modal).toHaveAttribute("data-lenis-prevent");

    // Deprecated Gemini 2.5 auto-migrates cleanly to live gemini-3.5-flash-lite default
    expect(DEFAULT_PROVIDER_MODELS.gemini).toBe("gemini-3.5-flash-lite");
    expect(normalizeModelForProvider("gemini", "gemini-2.5-flash")).toBe("gemini-3.5-flash-lite");
    expect(normalizeModelForProvider("gemini", "gemini-2.5-pro")).toBe("gemini-3.1-pro-preview");

    // Both Free and Paid models exist in Gemini & OpenRouter dropdowns
    const geminiSelect = within(modal).getByTestId("byok-model-select");
    expect(geminiSelect.innerHTML).toContain("gemini-3.5-flash-lite");
    expect(geminiSelect.innerHTML).toContain("gemini-4-carbon");

    // All 4 providers present
    expect(within(modal).getByTestId("byok-provider-gemini")).toBeInTheDocument();
    expect(within(modal).getByTestId("byok-provider-openrouter")).toBeInTheDocument();
    expect(within(modal).getByTestId("byok-provider-openai")).toBeInTheDocument();
    expect(within(modal).getByTestId("byok-provider-anthropic")).toBeInTheDocument();

    // Select OpenRouter -> Free AND Paid models + custom model input appear
    fireEvent.click(within(modal).getByTestId("byok-provider-openrouter"));
    const orSelect = within(modal).getByTestId("byok-model-select");
    expect(orSelect.innerHTML).toContain("openrouter/free");
    expect(orSelect.innerHTML).toContain("anthropic/claude-opus-5.6");
    const customInput = within(modal).getByTestId("byok-custom-model");
    expect(customInput).toBeInTheDocument();
    fireEvent.change(customInput, { target: { value: "qwen/qwen-2.5-72b-instruct:free" } });

    // Paste API key & Save -> green saved banner AND toast pop-up MUST stay visible (never auto-wiped by config effect!)
    fireEvent.change(within(modal).getByTestId("byok-api-key-input"), {
      target: { value: "sk-or-v1-test-key-123" },
    });
    fireEvent.click(within(modal).getByTestId("byok-save-btn"));

    expect(within(modal).getByTestId("byok-saved-banner")).toHaveTextContent(
      /Saved OpenRouter \(qwen\/qwen-2\.5-72b-instruct:free\) locally/i,
    );
    expect(screen.getByTestId("byok-toast")).toHaveTextContent(/Saved OpenRouter/i);
    expect(document.documentElement.getAttribute("data-modal-open")).toBe("true");

    const saved = JSON.parse(window.localStorage.getItem(BYOK_STORAGE_KEY) ?? "{}") as Record<
      string,
      string
    >;
    expect(saved["provider"]).toBe("openrouter");
    expect(saved["model"]).toBe("qwen/qwen-2.5-72b-instruct:free");
    expect(saved["apiKey"]).toBe("sk-or-v1-test-key-123");

    // Header pill updates to AI Ready • OpenRouter
    expect(screen.getByTestId("byok-header-trigger")).toHaveTextContent("AI Ready • OpenRouter");

    // Clear Key resets storage & header pill
    fireEvent.click(within(modal).getByTestId("byok-clear-btn"));
    expect(window.localStorage.getItem(BYOK_STORAGE_KEY)).toBeNull();
    expect(screen.getByTestId("byok-header-trigger")).toHaveTextContent("Connect AI Key (BYOK)");
  });

  it("renders unified ValuationSummaryCard with Baseline -> AI-Calibrated in-place upgrade, unified Margin of Safety, and dynamic disclaimers", async () => {
    const bundle = await stockDataMod.getStockBundle("HDFCBANK");
    const calibratedFv = Math.round(bundle.stock.price * 1.18 * 100) / 100;
    const spy = vi.spyOn(stockDataMod, "runValuationAgentFn").mockResolvedValueOnce({
      status: "ok",
      provider: "gemini",
      model: "gemini-3.5-flash-lite",
      audit: {
        verdictBadge: "Undervalued",
        calibratedFairValue: calibratedFv,
        calibratedDdmValue: 412.5,
        calibratedGrowthRatePct: 5.75,
        calibratedDiscountRatePct: 12.1,
        calibrationRationale:
          "Calibrated fair value upward based on steady deposit growth and improving net interest margin visibility.",
        headlineSummary:
          "HDFC Bank trades below our calibrated intrinsic value estimate. Credit quality and scale support long-term compounding.",
        modelReconciliation:
          "Equity Cash Flow captures retained earnings growth while the Dividend Discount Model reflects direct cash payouts.",
        assumptionAudit:
          "Cost of Equity and terminal growth rate sit comfortably within Indian large-cap private banking norms.",
        keyRisksAndCatalysts: {
          catalysts: ["Steady deposit accretion", "Gradual loan-to-deposit ratio normalization"],
          risks: ["Margin compression from deposit competition", "Macroeconomic credit cycle swings"],
        },
      },
    });

    try {
      render(
        <ByokProviderRoot>
          <ValuationSummaryCard bundle={bundle} persona="balanced" />
        </ByokProviderRoot>,
      );

      // 1. Default Baseline Formula Model state
      const card = screen.getByTestId("intrinsic-valuation");
      expect(within(card).getByTestId("valuation-mode-pill")).toHaveTextContent("Baseline Formula Model");
      expect(within(card).getByTestId("run-valuation-audit-btn")).toHaveTextContent("Run AI Valuation");
      expect(within(card).getByTestId("valuation-agent-change-key")).toBeInTheDocument();
      expect(within(card).getByTestId("valuation-agent-question-input")).toBeInTheDocument();
      expect(within(card).getByTestId("valuation-disclaimer")).toHaveTextContent(
        /Baseline Quantitative Estimate:/i,
      );

      // Unified Margin of Safety parity between top-right badge and DCF sub-label
      const stanceText = within(card).getByTestId("valuation-stance").textContent ?? "";
      const mosText = within(card).getByTestId("dcf-margin-of-safety").textContent ?? "";
      const stancePctMatch = stanceText.match(/[+−]\d+\.\d+%/);
      const mosPctMatch = mosText.match(/[+−]\d+\.\d+%/);
      expect(stancePctMatch).not.toBeNull();
      expect(mosPctMatch).not.toBeNull();
      expect(stancePctMatch![0]).toBe(mosPctMatch![0]);

      // 2. Click "Run AI Valuation" -> upgrades in-place to AI-Calibrated state
      fireEvent.click(within(card).getByTestId("run-valuation-audit-btn"));

      await waitFor(() => {
        expect(within(card).getByTestId("valuation-mode-pill")).toHaveTextContent(
          "AI-Calibrated • gemini-3.5-flash-lite",
        );
      });

      expect(within(card).getByTestId("dcf-baseline-sublabel")).toHaveTextContent(/Baseline:/i);
      expect(within(card).getByTestId("reset-to-baseline-btn")).toHaveTextContent("Reset to Baseline");
      expect(within(card).getByTestId("valuation-stance")).toHaveTextContent("Undervalued");
      expect(within(card).getByTestId("valuation-stance")).toHaveTextContent("+18.0%");
      expect(within(card).getByTestId("dcf-margin-of-safety")).toHaveTextContent("+18.0%");
      expect(within(card).getByTestId("valuation-disclaimer")).toHaveTextContent(
        /AI-Calibrated Estimate \(Google Gemini · gemini-3\.5-flash-lite\):/i,
      );

      // Expand "Show My Math & AI Audit Breakdown" -> shows Step 5 AI Audit Deep-Dive inside the same unified card
      fireEvent.click(within(card).getByTestId("valuation-breakdown-toggle"));
      expect(within(card).getByTestId("valuation-ai-audit-breakdown")).toHaveTextContent(
        /Model Reconciliation/i,
      );

      // 3. Click "Reset to Baseline" -> reverts cleanly to Baseline Formula Model
      fireEvent.click(within(card).getByTestId("reset-to-baseline-btn"));
      expect(within(card).getByTestId("valuation-mode-pill")).toHaveTextContent("Baseline Formula Model");
      expect(within(card).getByTestId("valuation-disclaimer")).toHaveTextContent(
        /Baseline Quantitative Estimate:/i,
      );
    } finally {
      spy.mockRestore();
    }
  });
});
