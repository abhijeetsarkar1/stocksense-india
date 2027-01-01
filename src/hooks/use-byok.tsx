/**
 * Client-side BYOK (Bring Your Own Key) configuration hook & provider catalog.
 * Stores `{ provider, model, apiKey }` strictly in localStorage under `"stocksense.byok.v2"`.
 * Never persists user API keys to Supabase or any server-side database.
 */
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { normalizeModelForProvider, type ByokProvider } from "@/lib/valuation-agent";

export const BYOK_STORAGE_KEY = "stocksense.byok.v2";

export interface ByokModelOption {
  id: string;
  label: string;
  tier: "free" | "paid";
  badge?: string | undefined;
}

export interface ByokProviderDefinition {
  id: ByokProvider;
  label: string;
  shortLabel: string;
  tierBadge: string;
  helperNote: string;
  docsUrl: string;
  docsLabel: string;
  placeholder: string;
  allowCustomModel: boolean;
  models: ByokModelOption[];
}

export const BYOK_PROVIDERS: ByokProviderDefinition[] = [
  {
    id: "gemini",
    label: "Google Gemini",
    shortLabel: "Gemini",
    tierBadge: "Free & Paid Tiers",
    helperNote:
      "Get a free or pay-as-you-go API key at Google AI Studio (aistudio.google.com/apikey). Flash & Flash-Lite models work on the Free Tier; Pro & Gemini 4 models unlock with billing.",
    docsUrl: "https://aistudio.google.com/apikey",
    docsLabel: "aistudio.google.com/apikey",
    placeholder: "AIzaSy...",
    allowCustomModel: true,
    models: [
      { id: "gemini-3.5-flash-lite", label: "gemini-3.5-flash-lite", tier: "free", badge: "Free & Paid · Fast Default" },
      { id: "gemini-3.1-flash-lite", label: "gemini-3.1-flash-lite", tier: "free", badge: "Free & Paid · High Throughput" },
      { id: "gemini-3.6-flash", label: "gemini-3.6-flash", tier: "free", badge: "Free & Paid · Balanced Flash" },
      { id: "gemini-3.8-flash", label: "gemini-3.8-flash", tier: "free", badge: "Free & Paid · Flagship Flash" },
      { id: "gemini-3.1-pro-preview", label: "gemini-3.1-pro-preview", tier: "paid", badge: "Paid · Deep Reasoning" },
      { id: "gemini-4-hydrogen", label: "gemini-4-hydrogen", tier: "paid", badge: "Paid · Next-Gen Flash" },
      { id: "gemini-4-neon", label: "gemini-4-neon", tier: "paid", badge: "Paid · Balanced Reasoning" },
      { id: "gemini-4-carbon", label: "gemini-4-carbon", tier: "paid", badge: "Paid · Flagship Reasoning" },
    ],
  },
  {
    id: "openrouter",
    label: "OpenRouter",
    shortLabel: "OpenRouter",
    tierBadge: "Free $0 & Paid",
    helperNote:
      "Access $0 free-tier models AND paid frontier models (Claude, GPT, Gemini, DeepSeek) with a single key via openrouter.ai/keys.",
    docsUrl: "https://openrouter.ai/keys",
    docsLabel: "openrouter.ai/keys",
    placeholder: "sk-or-v1-...",
    allowCustomModel: true,
    models: [
      { id: "openrouter/free", label: "openrouter/free (Auto Free Router)", tier: "free", badge: "$0 Free" },
      { id: "google/gemma-4-31b-it:free", label: "Google Gemma 4 31B Instruct", tier: "free", badge: "$0 Free" },
      { id: "meta-llama/llama-3.3-70b-instruct:free", label: "Meta Llama 3.3 70B Instruct", tier: "free", badge: "$0 Free" },
      { id: "qwen/qwen-2.5-72b-instruct:free", label: "Qwen 2.5 72B Instruct", tier: "free", badge: "$0 Free" },
      { id: "deepseek/deepseek-r1:free", label: "DeepSeek R1", tier: "free", badge: "$0 Free" },
      { id: "google/gemini-3.5-flash-lite", label: "Google Gemini 3.5 Flash-Lite", tier: "paid", badge: "Paid · Ultra-Low Cost" },
      { id: "deepseek/deepseek-v4.1-flash", label: "DeepSeek V4.1 Flash", tier: "paid", badge: "Paid · Pennies/1M" },
      { id: "anthropic/claude-sonnet-5.6", label: "Anthropic Claude Sonnet 5.6", tier: "paid", badge: "Paid · Balanced" },
      { id: "anthropic/claude-opus-5.6", label: "Anthropic Claude Opus 5.6", tier: "paid", badge: "Paid · Flagship" },
      { id: "openai/gpt-6-luna", label: "OpenAI GPT-6 Luna", tier: "paid", badge: "Paid · Fast" },
      { id: "openai/gpt-6.2-sol", label: "OpenAI GPT-6.2 Sol", tier: "paid", badge: "Paid · Flagship" },
    ],
  },
  {
    id: "openai",
    label: "OpenAI / ChatGPT API",
    shortLabel: "OpenAI",
    tierBadge: "Paid API",
    helperNote:
      "Requires an OpenAI Platform API key (platform.openai.com/api-keys); free ChatGPT web accounts do not include API credits.",
    docsUrl: "https://platform.openai.com/api-keys",
    docsLabel: "platform.openai.com/api-keys",
    placeholder: "sk-proj-...",
    allowCustomModel: true,
    models: [
      { id: "gpt-6-luna", label: "gpt-6-luna", tier: "paid", badge: "Paid · Fast / Low-Cost" },
      { id: "gpt-6.2-sol", label: "gpt-6.2-sol", tier: "paid", badge: "Paid · Flagship Reasoning" },
      { id: "gpt-5.4-mini", label: "gpt-5.4-mini", tier: "paid", badge: "Paid · Compact" },
      { id: "gpt-4o-mini", label: "gpt-4o-mini", tier: "paid", badge: "Paid · Legacy Budget" },
      { id: "gpt-4o", label: "gpt-4o", tier: "paid", badge: "Paid · Legacy General" },
    ],
  },
  {
    id: "anthropic",
    label: "Anthropic / Claude API",
    shortLabel: "Claude",
    tierBadge: "Paid API",
    helperNote:
      "Requires an Anthropic Console API key (platform.claude.com); free Claude.ai web accounts do not include API credits.",
    docsUrl: "https://platform.claude.com",
    docsLabel: "platform.claude.com",
    placeholder: "sk-ant-...",
    allowCustomModel: true,
    models: [
      { id: "claude-haiku-5-5", label: "claude-haiku-5-5", tier: "paid", badge: "Paid · Fast / Low-Cost" },
      { id: "claude-sonnet-5-6", label: "claude-sonnet-5-6", tier: "paid", badge: "Paid · Balanced" },
      { id: "claude-opus-5-6", label: "claude-opus-5-6", tier: "paid", badge: "Paid · Deep Analysis" },
      { id: "claude-3-5-haiku-latest", label: "claude-3-5-haiku-latest", tier: "paid", badge: "Paid · Legacy Fast" },
      { id: "claude-3-7-sonnet-latest", label: "claude-3-7-sonnet-latest", tier: "paid", badge: "Paid · Legacy Balanced" },
    ],
  },
];

export interface ByokConfig {
  provider: ByokProvider;
  model: string;
  apiKey: string;
}

export const DEFAULT_BYOK_CONFIG: ByokConfig = {
  provider: "gemini",
  model: "gemini-3.5-flash-lite",
  apiKey: "",
};

export function getByokProviderMeta(provider: ByokProvider): ByokProviderDefinition {
  return BYOK_PROVIDERS.find((p) => p.id === provider) ?? BYOK_PROVIDERS[0]!;
}

export function readStoredByokConfig(): ByokConfig {
  if (typeof window === "undefined") return DEFAULT_BYOK_CONFIG;
  try {
    const raw = window.localStorage?.getItem?.(BYOK_STORAGE_KEY);
    if (!raw) return DEFAULT_BYOK_CONFIG;
    const parsed = JSON.parse(raw) as Partial<ByokConfig>;
    const validProvider: ByokProvider =
      parsed.provider === "gemini" ||
      parsed.provider === "openai" ||
      parsed.provider === "anthropic" ||
      parsed.provider === "openrouter"
        ? parsed.provider
        : "gemini";
    const meta = getByokProviderMeta(validProvider);
    const rawModel =
      typeof parsed.model === "string" && parsed.model.trim().length > 0
        ? parsed.model.trim()
        : (meta.models[0]?.id ?? DEFAULT_BYOK_CONFIG.model);
    const model = normalizeModelForProvider(validProvider, rawModel);
    const apiKey = typeof parsed.apiKey === "string" ? parsed.apiKey.trim() : "";
    return { provider: validProvider, model, apiKey };
  } catch {
    return DEFAULT_BYOK_CONFIG;
  }
}

interface ByokContextValue {
  config: ByokConfig;
  isConfigured: boolean;
  providerMeta: ByokProviderDefinition;
  modalOpen: boolean;
  setModalOpen: (open: boolean) => void;
  saveConfig: (next: ByokConfig) => void;
  clearKey: () => void;
}

const ByokContext = createContext<ByokContextValue | null>(null);

export function ByokProviderRoot({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<ByokConfig>(DEFAULT_BYOK_CONFIG);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    setConfig(readStoredByokConfig());
  }, []);

  const saveConfig = useCallback((next: ByokConfig) => {
    const normalizedModel = normalizeModelForProvider(
      next.provider,
      next.model.trim() || (getByokProviderMeta(next.provider).models[0]?.id ?? "gemini-3.5-flash-lite"),
    );
    const clean: ByokConfig = {
      provider: next.provider,
      model: normalizedModel,
      apiKey: next.apiKey.trim(),
    };
    setConfig(clean);
    try {
      window.localStorage?.setItem?.(BYOK_STORAGE_KEY, JSON.stringify(clean));
    } catch {
      // Storage may be unavailable in private browsing
    }
  }, []);

  const clearKey = useCallback(() => {
    setConfig((prev) => {
      const next: ByokConfig = { ...prev, apiKey: "" };
      try {
        window.localStorage?.removeItem?.(BYOK_STORAGE_KEY);
      } catch {
        // Non-blocking
      }
      return next;
    });
  }, []);

  const providerMeta = getByokProviderMeta(config.provider);
  const isConfigured = config.apiKey.trim().length > 0;

  return (
    <ByokContext.Provider
      value={{
        config,
        isConfigured,
        providerMeta,
        modalOpen,
        setModalOpen,
        saveConfig,
        clearKey,
      }}
    >
      {children}
    </ByokContext.Provider>
  );
}

/**
 * Safe consumer hook — works cleanly inside ByokProviderRoot and degrades gracefully
 * in isolated unit tests that render PageShell or ValuationAgentCard standalone.
 */
export function useByok(): ByokContextValue {
  const ctx = useContext(ByokContext);
  const [localConfig, setLocalConfig] = useState<ByokConfig>(() => readStoredByokConfig());
  const [localModalOpen, setLocalModalOpen] = useState(false);

  if (ctx) return ctx;

  return {
    config: localConfig,
    isConfigured: localConfig.apiKey.trim().length > 0,
    providerMeta: getByokProviderMeta(localConfig.provider),
    modalOpen: localModalOpen,
    setModalOpen: setLocalModalOpen,
    saveConfig: (next) => {
      const normalizedModel = normalizeModelForProvider(
        next.provider,
        next.model.trim() || (getByokProviderMeta(next.provider).models[0]?.id ?? "gemini-3.5-flash-lite"),
      );
      const clean: ByokConfig = {
        provider: next.provider,
        model: normalizedModel,
        apiKey: next.apiKey.trim(),
      };
      setLocalConfig(clean);
      try {
        window.localStorage?.setItem?.(BYOK_STORAGE_KEY, JSON.stringify(clean));
      } catch {
        // Non-blocking
      }
    },
    clearKey: () => {
      setLocalConfig((prev) => ({ ...prev, apiKey: "" }));
      try {
        window.localStorage?.removeItem?.(BYOK_STORAGE_KEY);
      } catch {
        // Non-blocking
      }
    },
  };
}
