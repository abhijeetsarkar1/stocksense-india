/**
 * Cloud-First, Multi-Provider Valuation AI Agent
 * Supports Google Gemini (@google/genai), OpenAI (ChatGPT), Anthropic (Claude),
 * and OpenRouter (Free & Paid Models) via unified structured JSON auditing.
 *
 * Strictly typed for exactOptionalPropertyTypes, noUncheckedIndexedAccess,
 * and noPropertyAccessFromIndexSignature.
 *
 * // TODO: Re-enable 22-industry skill.md rules after BYOK valuation testing
 */

export type ByokProvider = "gemini" | "openai" | "anthropic" | "openrouter";

export interface ValuationSnapshotInput {
  currentPrice: number;
  dcfFairValue: number | null;
  ddmFairValue: number | null;
  pvgoValue: number | null;
  pvgoPctOfPrice: number | null;
  rawBeta: number;
  adjustedBeta: number;
  betaSource: string;
  costOfEquity: number;
  wacc: number;
  terminalGrowth: number;
  marginOfSafetyPct: number | null;
  peRatio: number | null;
  sectorMedianPe: number | null;
  pbRatio: number | null;
  roe: number | null;
  debtToEquity: number | null;
  isBank: boolean;
}

export interface ForecastSummaryInput {
  scenario: "pessimistic" | "balanced" | "optimistic";
  revenueCagrPct: number;
  targetOpmPct: number;
  terminalPatCr: number | null;
}

export interface ValuationAgentRequest {
  ticker: string;
  provider?: ByokProvider | undefined;
  model?: string | undefined;
  userApiKey?: string | undefined;
  userQuestion?: string | undefined;
  newsHeadlines?: string[] | undefined;
  valuationSnapshot: ValuationSnapshotInput;
  forecastSummary: ForecastSummaryInput;
}

export type ValuationVerdictBadge =
  | "Undervalued"
  | "Fairly Valued"
  | "Richly Valued"
  | "Speculative / High Growth";

export interface ValuationAuditResult {
  verdictBadge: ValuationVerdictBadge;
  calibratedFairValue: number;
  calibratedDdmValue: number | null;
  calibratedGrowthRatePct: number;
  calibratedDiscountRatePct: number;
  calibrationRationale: string;
  headlineSummary: string;
  modelReconciliation: string;
  assumptionAudit: string;
  keyRisksAndCatalysts: {
    catalysts: string[];
    risks: string[];
  };
  followUpAnswer?: string | undefined;
}

export interface ValuationAgentResponse {
  status: "ok" | "missing_key" | "error";
  provider?: ByokProvider | undefined;
  model?: string | undefined;
  audit?: ValuationAuditResult | undefined;
  message?: string | undefined;
}

export interface ByokTestConnectionRequest {
  provider: ByokProvider;
  model: string;
  apiKey: string;
}

export interface ByokTestConnectionResponse {
  ok: boolean;
  provider: ByokProvider;
  model: string;
  message: string;
}

export const DEFAULT_PROVIDER_MODELS: Record<ByokProvider, string> = {
  gemini: "gemini-3.5-flash-lite",
  openrouter: "openrouter/free",
  openai: "gpt-6-luna",
  anthropic: "claude-haiku-5-5",
};

const DEPRECATED_GEMINI_MODEL_MAP: Record<string, string> = {
  "gemini-2.5-flash": "gemini-3.5-flash-lite",
  "models/gemini-2.5-flash": "gemini-3.5-flash-lite",
  "gemini-2.5-pro": "gemini-3.1-pro-preview",
  "models/gemini-2.5-pro": "gemini-3.1-pro-preview",
};

export function normalizeModelForProvider(provider: ByokProvider, model: string): string {
  const trimmed = model.trim();
  if (!trimmed) return DEFAULT_PROVIDER_MODELS[provider];
  if (provider === "gemini") {
    return DEPRECATED_GEMINI_MODEL_MAP[trimmed] ?? trimmed;
  }
  return trimmed;
}

const VALID_BADGES = new Set<ValuationVerdictBadge>([
  "Undervalued",
  "Fairly Valued",
  "Richly Valued",
  "Speculative / High Growth",
]);

function clampNum(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function round2Num(val: number): number {
  return Math.round(val * 100) / 100;
}

/**
 * Strips markdown code fences and extracts the outermost JSON object so free
 * models (OpenRouter / Llama / DeepSeek) never break the structured audit UI.
 * Also bounds AI-calibrated numeric drivers cleanly against baseline DCF/DDM anchors
 * so LLMs cannot hallucinate extreme numbers.
 */
export function parseValuationAuditJson(
  rawText: string,
  hasUserQuestion: boolean,
  baselineSnapshot?: ValuationSnapshotInput | undefined,
): ValuationAuditResult {
  let cleaned = rawText.trim();

  // Strip ```json ... ``` or ``` ... ``` wrappers
  const fenced = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) {
    cleaned = fenced[1].trim();
  }

  // Extract outermost JSON object if extra prose surrounds it
  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    cleaned = cleaned.slice(firstBrace, lastBrace + 1);
  }

  const parsed = JSON.parse(cleaned) as Record<string, unknown>;

  const rawBadge = typeof parsed["verdictBadge"] === "string" ? parsed["verdictBadge"].trim() : "";
  let verdictBadge: ValuationVerdictBadge = "Fairly Valued";
  if (VALID_BADGES.has(rawBadge as ValuationVerdictBadge)) {
    verdictBadge = rawBadge as ValuationVerdictBadge;
  } else if (/undervalued/i.test(rawBadge)) {
    verdictBadge = "Undervalued";
  } else if (/speculative|high\s*growth/i.test(rawBadge)) {
    verdictBadge = "Speculative / High Growth";
  } else if (/rich|overvalued|expensive/i.test(rawBadge)) {
    verdictBadge = "Richly Valued";
  }

  // Bound AI-calibrated numeric valuation drivers cleanly against baseline anchors
  const basePrice = Math.max(baselineSnapshot?.currentPrice ?? 100, 1);
  const baseDcf = baselineSnapshot?.dcfFairValue ?? basePrice;
  const baseDdm = baselineSnapshot?.ddmFairValue ?? null;
  const baseDiscount = baselineSnapshot?.isBank
    ? (baselineSnapshot.costOfEquity ?? 12.5)
    : (baselineSnapshot?.wacc ?? 12.0);
  const baseGrowth = baselineSnapshot?.terminalGrowth ?? 5.5;

  const parseFiniteNumber = (v: unknown): number | null => {
    if (typeof v === "number" && Number.isFinite(v)) return v;
    if (typeof v === "string") {
      const n = Number(v.replace(/[₹,%\s]/g, ""));
      if (Number.isFinite(n)) return n;
    }
    return null;
  };

  const rawCalFv = parseFiniteNumber(parsed["calibratedFairValue"]);
  const fvLower = Math.max(1, Math.min(baseDcf * 0.55, basePrice * 0.45));
  const fvUpper = Math.max(baseDcf * 1.65, basePrice * 1.6);
  const calibratedFairValue = round2Num(
    rawCalFv !== null && rawCalFv > 0 ? clampNum(rawCalFv, fvLower, fvUpper) : baseDcf,
  );

  const rawCalDdm = parseFiniteNumber(parsed["calibratedDdmValue"]);
  let calibratedDdmValue: number | null = null;
  if (baseDdm !== null && baseDdm > 0) {
    calibratedDdmValue =
      rawCalDdm !== null && rawCalDdm > 0
        ? round2Num(clampNum(rawCalDdm, Math.max(1, baseDdm * 0.55), baseDdm * 1.75))
        : round2Num(baseDdm);
  }

  const rawCalDisc = parseFiniteNumber(parsed["calibratedDiscountRatePct"]);
  const calibratedDiscountRatePct = round2Num(
    rawCalDisc !== null
      ? clampNum(rawCalDisc, Math.max(7.5, baseDiscount - 2.5), Math.min(22.0, baseDiscount + 2.5))
      : baseDiscount,
  );

  const rawCalGrowth = parseFiniteNumber(parsed["calibratedGrowthRatePct"]);
  const maxSafeGrowth = Math.min(6.5, Math.max(3.0, calibratedDiscountRatePct - 1.5));
  const calibratedGrowthRatePct = round2Num(
    rawCalGrowth !== null ? clampNum(rawCalGrowth, 2.5, maxSafeGrowth) : Math.min(baseGrowth, maxSafeGrowth),
  );

  const calibrationRationale =
    typeof parsed["calibrationRationale"] === "string" && parsed["calibrationRationale"].trim().length > 0
      ? parsed["calibrationRationale"].trim()
      : "Calibrated the baseline intrinsic estimate by weighing historical cash-flow durability, peer valuation multiples, and active scenario risk assumptions.";

  const headlineSummary =
    typeof parsed["headlineSummary"] === "string" && parsed["headlineSummary"].trim().length > 0
      ? parsed["headlineSummary"].trim()
      : "Intrinsic valuation audit completed based on the active Discounted Cash Flow, Dividend Discount, and Growth Premium inputs.";

  const modelReconciliation =
    typeof parsed["modelReconciliation"] === "string" && parsed["modelReconciliation"].trim().length > 0
      ? parsed["modelReconciliation"].trim()
      : "Compare the Discounted Cash Flow estimate against the Dividend Discount Model and Present Value of Growth Opportunities to see how much of the current share price relies on future earnings expansion.";

  const assumptionAudit =
    typeof parsed["assumptionAudit"] === "string" && parsed["assumptionAudit"].trim().length > 0
      ? parsed["assumptionAudit"].trim()
      : "Review the active Weighted Average Cost of Capital, Blume-adjusted Beta, terminal growth rate, and five-year Profit and Loss assumptions using the interactive sensitivity sliders.";

  const rawRc =
    typeof parsed["keyRisksAndCatalysts"] === "object" && parsed["keyRisksAndCatalysts"] !== null
      ? (parsed["keyRisksAndCatalysts"] as Record<string, unknown>)
      : {};

  const toBullets = (val: unknown, fallback: string[]): string[] => {
    if (!Array.isArray(val)) return fallback;
    const cleanedItems = val
      .filter((x): x is string => typeof x === "string" && x.trim().length > 0)
      .map((s) => s.trim())
      .slice(0, 4);
    return cleanedItems.length > 0 ? cleanedItems : fallback;
  };

  const catalysts = toBullets(rawRc["catalysts"], [
    "Sustained revenue compounding and operating margin execution above baseline forecast assumptions.",
    "Disciplined capital allocation and improving free cash flow conversion.",
  ]);
  const risks = toBullets(rawRc["risks"], [
    "Higher discount rates or softer earnings growth compressing intrinsic value.",
    "Valuation multiple contraction if market growth expectations moderate.",
  ]);

  const rawFollowUp =
    typeof parsed["followUpAnswer"] === "string" && parsed["followUpAnswer"].trim().length > 0
      ? parsed["followUpAnswer"].trim()
      : undefined;

  return {
    verdictBadge,
    calibratedFairValue,
    calibratedDdmValue,
    calibratedGrowthRatePct,
    calibratedDiscountRatePct,
    calibrationRationale,
    headlineSummary,
    modelReconciliation,
    assumptionAudit,
    keyRisksAndCatalysts: { catalysts, risks },
    followUpAnswer: hasUserQuestion ? rawFollowUp : rawFollowUp,
  };
}

function buildValuationSystemPrompt(): string {
  // TODO: Re-enable 22-industry skill.md rules after BYOK valuation testing
  return [
    "You are an institutional Equity Valuation Analyst auditing an Indian NSE/BSE stock for everyday long-term investors using general corporate finance principles (Brealey, Myers, Allen & Edmans: Discounted Cash Flow, Dividend Discount Model, Present Value of Growth Opportunities, Capital Asset Pricing Model Beta, Weighted Average Cost of Capital, and peer valuation multiples).",
    "Rules:",
    "1. Always spell out financial ratios and concepts in plain English (for example: Price-to-Earnings ratio, Price-to-Book ratio, Return on Equity, Weighted Average Cost of Capital, Discounted Cash Flow, Dividend Discount Model, Present Value of Growth Opportunities) — never drop unexplained acronyms.",
    "2. Be strictly grounded in the exact numeric valuationSnapshot and forecastSummary provided; never fabricate financial figures.",
    "3. Keep tone objective, clear, and educational (not SEBI-registered investment advice).",
    "4. Return ONLY a single valid JSON object matching this exact schema (no extra commentary outside JSON):",
    `{`,
    `  "verdictBadge": "Undervalued" | "Fairly Valued" | "Richly Valued" | "Speculative / High Growth",`,
    `  "calibratedFairValue": 1250.5,`,
    `  "calibratedDdmValue": 420.0 (or null if baseline DDM is N/A),`,
    `  "calibratedGrowthRatePct": 5.5,`,
    `  "calibratedDiscountRatePct": 12.2,`,
    `  "calibrationRationale": "Plain-English explanation of why you shifted (or kept) the baseline fair value, discount rate, and terminal growth after weighing recent news/earnings context and peer multiples — zero unexplained acronyms.",`,
    `  "headlineSummary": "Exactly 2 clear plain-English sentences comparing calibrated intrinsic value vs current share price.",`,
    `  "modelReconciliation": "Plain-English explanation of why Discounted Cash Flow, Dividend Discount Model, and Present Value of Growth Opportunities agree or diverge.",`,
    `  "assumptionAudit": "Critical audit of whether the active Weighted Average Cost of Capital, Blume-adjusted Beta, terminal growth rate, and Profit & Loss scenario assumptions look conservative, realistic, or stretched.",`,
    `  "keyRisksAndCatalysts": { "catalysts": ["2-3 concise bullets"], "risks": ["2-3 concise bullets"] },`,
    `  "followUpAnswer": "Direct plain-English answer to userQuestion if provided, otherwise empty string."`,
    `}`,
  ].join("\n");
}

function buildValuationUserPrompt(payload: ValuationAgentRequest): string {
  const s = payload.valuationSnapshot;
  const f = payload.forecastSummary;
  return [
    `Stock Ticker: ${payload.ticker} (${s.isBank ? "Banking / Financial Services — Equity Cash Flow at Cost of Equity" : "Non-Bank Corporate — Enterprise Free Cash Flow at WACC"})`,
    `Valuation Snapshot:`,
    `- Current Market Price: ₹${s.currentPrice.toLocaleString("en-IN")}`,
    `- Discounted Cash Flow Fair Value: ${s.dcfFairValue !== null ? `₹${s.dcfFairValue.toLocaleString("en-IN")}` : "Not available"}`,
    `- Margin of Safety: ${s.marginOfSafetyPct !== null ? `${s.marginOfSafetyPct.toFixed(1)}%` : "N/A"}`,
    `- Dividend Discount Model Fair Value: ${s.ddmFairValue !== null ? `₹${s.ddmFairValue.toLocaleString("en-IN")}` : "N/A (Low/Zero Dividend Payout — Reinvests for Growth)"}`,
    `- Present Value of Growth Opportunities (PVGO): ${s.pvgoValue !== null ? `₹${s.pvgoValue.toLocaleString("en-IN")}` : "N/A"} (${s.pvgoPctOfPrice !== null ? `${s.pvgoPctOfPrice.toFixed(1)}% of share price` : "N/A"})`,
    `- Capital Asset Pricing Model Beta: Raw ${s.rawBeta.toFixed(2)} -> Blume-adjusted ${s.adjustedBeta.toFixed(2)} (Source: ${s.betaSource})`,
    `- Cost of Equity: ${s.costOfEquity.toFixed(2)}% | Weighted Average Cost of Capital: ${s.wacc.toFixed(2)}% | Terminal Growth Rate: ${s.terminalGrowth.toFixed(2)}%`,
    `- Multiples & Quality: Price-to-Earnings ${s.peRatio !== null ? `${s.peRatio.toFixed(1)}x` : "N/A"} (Sector median ${s.sectorMedianPe !== null ? `${s.sectorMedianPe.toFixed(1)}x` : "N/A"}), Price-to-Book ${s.pbRatio !== null ? `${s.pbRatio.toFixed(1)}x` : "N/A"}, Return on Equity ${s.roe !== null ? `${s.roe.toFixed(1)}%` : "N/A"}, Debt-to-Equity ${s.debtToEquity !== null ? `${s.debtToEquity.toFixed(2)}x` : "N/A"}`,
    `Active 5-Year Profit & Loss Forecast Scenario (${f.scenario.toUpperCase()}):`,
    `- Projected Revenue Compound Annual Growth Rate: ${f.revenueCagrPct.toFixed(1)}%`,
    `- Target Operating Profit Margin: ${f.targetOpmPct.toFixed(1)}%`,
    `- Terminal Year Projected Net Profit: ${f.terminalPatCr !== null ? `₹${Math.round(f.terminalPatCr).toLocaleString("en-IN")} Crores` : "N/A"}`,
    payload.newsHeadlines?.length
      ? `Recent News & Corporate Disclosures:\n${payload.newsHeadlines.slice(0, 5).map((h) => `- ${h}`).join("\n")}`
      : `Recent News & Corporate Disclosures: None supplied.`,
    payload.userQuestion?.trim()
      ? `Specific Investor Question to answer directly in followUpAnswer: "${payload.userQuestion.trim()}"`
      : `No specific follow-up question provided (leave followUpAnswer as "").`,
  ].join("\n");
}

function extractReadableException(err: unknown, providerLabel: string): string {
  const raw = err instanceof Error ? err.message : String(err ?? "");
  const trimmed = raw.trim();
  if (!trimmed) return `Unexpected error contacting ${providerLabel}.`;
  // Unwrap nested JSON error blobs thrown by SDKs like @google/genai
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    try {
      const parsed = JSON.parse(trimmed.slice(firstBrace, lastBrace + 1)) as Record<string, unknown>;
      const errObj =
        typeof parsed["error"] === "object" && parsed["error"] !== null
          ? (parsed["error"] as Record<string, unknown>)
          : undefined;
      const code = errObj?.["code"];
      const msg =
        (typeof errObj?.["message"] === "string" && errObj["message"]) ||
        (typeof parsed["message"] === "string" && parsed["message"]);
      if (msg) {
        return code !== undefined ? `${providerLabel} (${String(code)}): ${msg}` : `${providerLabel}: ${msg}`;
      }
    } catch {
      // Fall through to raw message
    }
  }
  return trimmed;
}

function extractProviderErrorMessage(status: number, rawBody: string, providerLabel: string): string {
  try {
    const parsed = JSON.parse(rawBody) as Record<string, unknown>;
    const errObj =
      typeof parsed["error"] === "object" && parsed["error"] !== null
        ? (parsed["error"] as Record<string, unknown>)
        : undefined;
    const msg =
      (typeof errObj?.["message"] === "string" && errObj["message"]) ||
      (typeof parsed["message"] === "string" && parsed["message"]) ||
      (typeof parsed["error"] === "string" && parsed["error"]);
    if (msg) return `${providerLabel} (${status}): ${msg}`;
  } catch {
    // Use plain text snippet
  }
  const snippet = rawBody.trim().slice(0, 220);
  return snippet ? `${providerLabel} (${status}): ${snippet}` : `${providerLabel} returned HTTP ${status}.`;
}

async function callGeminiAudit(
  apiKey: string,
  model: string,
  systemPrompt: string,
  userPrompt: string,
): Promise<string> {
  const { GoogleGenAI, Type } = await import("@google/genai");
  const ai = new GoogleGenAI({ apiKey });

  const response = await ai.models.generateContent({
    model,
    contents: userPrompt,
    config: {
      systemInstruction: systemPrompt,
      temperature: 0.2,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          verdictBadge: {
            type: Type.STRING,
            enum: ["Undervalued", "Fairly Valued", "Richly Valued", "Speculative / High Growth"],
          },
          calibratedFairValue: { type: Type.NUMBER },
          calibratedDdmValue: { type: Type.NUMBER, nullable: true },
          calibratedGrowthRatePct: { type: Type.NUMBER },
          calibratedDiscountRatePct: { type: Type.NUMBER },
          calibrationRationale: { type: Type.STRING },
          headlineSummary: { type: Type.STRING },
          modelReconciliation: { type: Type.STRING },
          assumptionAudit: { type: Type.STRING },
          keyRisksAndCatalysts: {
            type: Type.OBJECT,
            properties: {
              catalysts: { type: Type.ARRAY, items: { type: Type.STRING } },
              risks: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ["catalysts", "risks"],
          },
          followUpAnswer: { type: Type.STRING },
        },
        required: [
          "verdictBadge",
          "calibratedFairValue",
          "calibratedGrowthRatePct",
          "calibratedDiscountRatePct",
          "calibrationRationale",
          "headlineSummary",
          "modelReconciliation",
          "assumptionAudit",
          "keyRisksAndCatalysts",
        ],
      },
    },
  });

  const text = response.text?.trim();
  if (!text) {
    throw new Error("Google Gemini returned an empty response.");
  }
  return text;
}

async function callOpenAiCompatibleAudit(
  endpoint: string,
  providerLabel: string,
  apiKey: string,
  model: string,
  systemPrompt: string,
  userPrompt: string,
  extraHeaders?: Record<string, string>,
): Promise<string> {
  const doRequest = async (useJsonFormat: boolean) => {
    const body: Record<string, unknown> = {
      model,
      temperature: 0.2,
      max_tokens: 1100,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    };
    if (useJsonFormat) {
      body["response_format"] = { type: "json_object" };
    }
    return fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
        ...(extraHeaders ?? {}),
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(35_000),
    });
  };

  let res = await doRequest(true);
  // Some free OpenRouter models reject response_format: json_object with HTTP 400 -> retry cleanly without it
  if (!res.ok && res.status === 400 && endpoint.includes("openrouter.ai")) {
    res = await doRequest(false);
  }

  const rawBody = await res.text();
  if (!res.ok) {
    throw new Error(extractProviderErrorMessage(res.status, rawBody, providerLabel));
  }

  const parsed = JSON.parse(rawBody) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = parsed.choices?.[0]?.message?.content?.trim();
  if (!content) {
    throw new Error(`${providerLabel} returned an empty response.`);
  }
  return content;
}

async function callAnthropicAudit(
  apiKey: string,
  model: string,
  systemPrompt: string,
  userPrompt: string,
): Promise<string> {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model,
      max_tokens: 1100,
      temperature: 0.2,
      system: systemPrompt,
      messages: [{ role: "user", content: userPrompt }],
    }),
    signal: AbortSignal.timeout(35_000),
  });

  const rawBody = await res.text();
  if (!res.ok) {
    throw new Error(extractProviderErrorMessage(res.status, rawBody, "Anthropic Claude"));
  }

  const parsed = JSON.parse(rawBody) as {
    content?: Array<{ type?: string; text?: string }>;
  };
  const textBlock = parsed.content?.find((b) => b.type === "text" && typeof b.text === "string");
  const content = textBlock?.text?.trim();
  if (!content) {
    throw new Error("Anthropic Claude returned an empty response.");
  }
  return content;
}

/**
 * Executes a structured multi-provider Valuation AI Audit.
 * Resolves user BYOK key first, falling back to server GEMINI_API_KEY,
 * or returning `{ status: "missing_key" }` gracefully without HTTP 500.
 */
export async function executeValuationAgentAudit(
  payload: ValuationAgentRequest,
): Promise<ValuationAgentResponse> {
  const trimmedUserKey = payload.userApiKey?.trim() ?? "";
  const envGeminiKey =
    typeof process !== "undefined" ? (process.env["GEMINI_API_KEY"]?.trim() ?? "") : "";

  let provider: ByokProvider;
  let apiKey: string;
  let model: string;

  if (trimmedUserKey.length > 0) {
    provider = payload.provider ?? "gemini";
    apiKey = trimmedUserKey;
    model = normalizeModelForProvider(provider, payload.model ?? "");
  } else if (envGeminiKey.length > 0) {
    provider = "gemini";
    apiKey = envGeminiKey;
    model =
      payload.provider === "gemini" && payload.model?.trim()
        ? normalizeModelForProvider("gemini", payload.model)
        : DEFAULT_PROVIDER_MODELS.gemini;
  } else {
    return {
      status: "missing_key",
      message:
        "Connect a Gemini, OpenRouter (free), ChatGPT, or Claude API key to run the Valuation AI Audit.",
    };
  }

  const systemPrompt = buildValuationSystemPrompt();
  const userPrompt = buildValuationUserPrompt(payload);

  try {
    let rawJsonText: string;
    if (provider === "gemini") {
      rawJsonText = await callGeminiAudit(apiKey, model, systemPrompt, userPrompt);
    } else if (provider === "openai") {
      rawJsonText = await callOpenAiCompatibleAudit(
        "https://api.openai.com/v1/chat/completions",
        "OpenAI",
        apiKey,
        model,
        systemPrompt,
        userPrompt,
      );
    } else if (provider === "openrouter") {
      rawJsonText = await callOpenAiCompatibleAudit(
        "https://openrouter.ai/api/v1/chat/completions",
        "OpenRouter",
        apiKey,
        model,
        systemPrompt,
        userPrompt,
        {
          "HTTP-Referer": "https://stocksense.india",
          "X-Title": "StockSense India Valuation Agent",
        },
      );
    } else {
      rawJsonText = await callAnthropicAudit(apiKey, model, systemPrompt, userPrompt);
    }

    const audit = parseValuationAuditJson(
      rawJsonText,
      Boolean(payload.userQuestion?.trim()),
      payload.valuationSnapshot,
    );
    return {
      status: "ok",
      provider,
      model,
      audit,
    };
  } catch (err) {
    const providerLabels: Record<ByokProvider, string> = {
      gemini: "Google Gemini",
      openrouter: "OpenRouter",
      openai: "OpenAI",
      anthropic: "Anthropic Claude",
    };
    const message = extractReadableException(err, providerLabels[provider]);
    return {
      status: "error",
      provider,
      model,
      message,
    };
  }
}

/**
 * Tiny 1-token connection test for the BYOK modal ("Test Connection" button).
 */
export async function testByokProviderConnection(
  payload: ByokTestConnectionRequest,
): Promise<ByokTestConnectionResponse> {
  const apiKey = payload.apiKey.trim();
  const model = normalizeModelForProvider(payload.provider, payload.model);

  if (!apiKey) {
    return {
      ok: false,
      provider: payload.provider,
      model,
      message: "Please paste an API key before testing the connection.",
    };
  }

  try {
    if (payload.provider === "gemini") {
      const { GoogleGenAI } = await import("@google/genai");
      const ai = new GoogleGenAI({ apiKey });
      const res = await ai.models.generateContent({
        model,
        contents: "Reply with OK.",
        config: { maxOutputTokens: 8, temperature: 0 },
      });
      if (!res.text) {
        return { ok: false, provider: "gemini", model, message: "Gemini returned an empty response." };
      }
      return { ok: true, provider: "gemini", model, message: `Connected to Google Gemini (${model}).` };
    }

    if (payload.provider === "openai" || payload.provider === "openrouter") {
      const isOr = payload.provider === "openrouter";
      const endpoint = isOr
        ? "https://openrouter.ai/api/v1/chat/completions"
        : "https://api.openai.com/v1/chat/completions";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
          ...(isOr
            ? {
                "HTTP-Referer": "https://stocksense.india",
                "X-Title": "StockSense India BYOK Test",
              }
            : {}),
        },
        body: JSON.stringify({
          model,
          max_tokens: 8,
          temperature: 0,
          messages: [{ role: "user", content: "Reply with OK." }],
        }),
        signal: AbortSignal.timeout(15_000),
      });
      const rawBody = await res.text();
      if (!res.ok) {
        return {
          ok: false,
          provider: payload.provider,
          model,
          message: extractProviderErrorMessage(res.status, rawBody, isOr ? "OpenRouter" : "OpenAI"),
        };
      }
      return {
        ok: true,
        provider: payload.provider,
        model,
        message: `Connected to ${isOr ? "OpenRouter" : "OpenAI"} (${model}).`,
      };
    }

    // Anthropic
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model,
        max_tokens: 8,
        messages: [{ role: "user", content: "Reply with OK." }],
      }),
      signal: AbortSignal.timeout(15_000),
    });
    const rawBody = await res.text();
    if (!res.ok) {
      return {
        ok: false,
        provider: "anthropic",
        model,
        message: extractProviderErrorMessage(res.status, rawBody, "Anthropic Claude"),
      };
    }
    return {
      ok: true,
      provider: "anthropic",
      model,
      message: `Connected to Anthropic Claude (${model}).`,
    };
  } catch (err) {
    const providerLabels: Record<ByokProvider, string> = {
      gemini: "Google Gemini",
      openrouter: "OpenRouter",
      openai: "OpenAI",
      anthropic: "Anthropic Claude",
    };
    return {
      ok: false,
      provider: payload.provider,
      model,
      message: extractReadableException(err, providerLabels[payload.provider]),
    };
  }
}
