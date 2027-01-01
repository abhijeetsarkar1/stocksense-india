import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import {
  BYOK_PROVIDERS,
  getByokProviderMeta,
  useByok,
} from "@/hooks/use-byok";
import { testByokConnectionFn } from "@/lib/stock-data";
import { cn } from "@/lib/utils";
import type { ByokProvider } from "@/lib/valuation-agent";

export function ByokModal() {
  const { config, modalOpen, setModalOpen, saveConfig, clearKey } = useByok();

  const [provider, setProvider] = useState<ByokProvider>(config.provider);
  const [model, setModel] = useState<string>(config.model);
  const [customModel, setCustomModel] = useState<string>("");
  const [apiKey, setApiKey] = useState<string>(config.apiKey);
  const [showKey, setShowKey] = useState(false);

  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);
  const [toastPopup, setToastPopup] = useState<{ ok: boolean; message: string } | null>(null);

  const wasOpenRef = useRef(false);
  const scrollBodyRef = useRef<HTMLDivElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = (ok: boolean, message: string) => {
    setToastPopup({ ok, message });
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastPopup(null);
      toastTimerRef.current = null;
    }, 4500);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Only hydrate draft form & clear stale banners on modal open transition (false -> true).
  // NEVER reset banners when `config` updates after clicking Save Key or Test Connection!
  useEffect(() => {
    const justOpened = modalOpen && !wasOpenRef.current;
    wasOpenRef.current = modalOpen;
    if (!justOpened) return;

    setProvider(config.provider);
    const meta = getByokProviderMeta(config.provider);
    const isPreset = meta.models.some((m) => m.id === config.model);
    if (meta.allowCustomModel && !isPreset && config.model) {
      setModel(meta.models[0]?.id ?? "");
      setCustomModel(config.model);
    } else {
      setModel(config.model || (meta.models[0]?.id ?? ""));
      setCustomModel("");
    }
    setApiKey(config.apiKey);
    setShowKey(false);
    setTestResult(null);
    setSavedBanner(null);
  }, [modalOpen, config]);

  // Hard-lock background page scroll, pause Lenis in Studio mode, move focus into modal, and bind Escape
  useEffect(() => {
    if (!modalOpen || typeof document === "undefined") return;

    const prevFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;

    document.documentElement.setAttribute("data-modal-open", "true");
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    window.dispatchEvent(new CustomEvent("stocksense:modal-toggle", { detail: { open: true } }));

    // Immediately pull keyboard & wheel focus out of the background page into the modal scroll container
    window.requestAnimationFrame(() => {
      scrollBodyRef.current?.focus({ preventScroll: true });
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModalOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.documentElement.removeAttribute("data-modal-open");
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      window.dispatchEvent(new CustomEvent("stocksense:modal-toggle", { detail: { open: false } }));
      window.removeEventListener("keydown", onKeyDown);
      prevFocused?.focus?.({ preventScroll: true });
    };
  }, [modalOpen, setModalOpen]);

  const activeMeta = getByokProviderMeta(provider);
  const freeModels = activeMeta.models.filter((m) => m.tier === "free");
  const paidModels = activeMeta.models.filter((m) => m.tier === "paid");

  const effectiveModel =
    activeMeta.allowCustomModel && customModel.trim().length > 0
      ? customModel.trim()
      : model || (activeMeta.models[0]?.id ?? "");

  const handleSelectProvider = (nextProvider: ByokProvider) => {
    setProvider(nextProvider);
    const nextMeta = getByokProviderMeta(nextProvider);
    setModel(nextMeta.models[0]?.id ?? "");
    setCustomModel("");
    setTestResult(null);
    setSavedBanner(null);
  };

  const handleSave = () => {
    const trimmedKey = apiKey.trim();
    if (!trimmedKey) {
      setTestResult({ ok: false, message: "Paste an API key before saving." });
      return;
    }
    saveConfig({
      provider,
      model: effectiveModel,
      apiKey: trimmedKey,
    });
    const msg = `Saved ${activeMeta.label} (${effectiveModel}) locally. Ready to run Valuation AI Audits.`;
    setSavedBanner(msg);
    setTestResult(null);
    showToast(true, msg);
  };

  const handleClear = () => {
    clearKey();
    setApiKey("");
    setTestResult(null);
    setSavedBanner(null);
    showToast(true, "Cleared saved BYOK API key from this browser.");
  };

  const handleTestConnection = async () => {
    const trimmedKey = apiKey.trim();
    if (!trimmedKey) {
      setTestResult({ ok: false, message: "Paste an API key first to test the connection." });
      return;
    }
    setTesting(true);
    setTestResult(null);
    setSavedBanner(null);
    try {
      const res = await testByokConnectionFn({
        data: {
          provider,
          model: effectiveModel,
          apiKey: trimmedKey,
        },
      });
      if (res.ok) {
        saveConfig({
          provider,
          model: effectiveModel,
          apiKey: trimmedKey,
        });
        const okMsg = `${res.message} Key saved and ready for Valuation AI Audits.`;
        setTestResult({ ok: true, message: okMsg });
        showToast(true, okMsg);
      } else {
        setTestResult({ ok: false, message: res.message });
        showToast(false, res.message);
      }
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : "Failed to reach provider endpoint.";
      setTestResult({ ok: false, message: errMsg });
      showToast(false, errMsg);
    } finally {
      setTesting(false);
    }
  };

  const toastNode =
    toastPopup && typeof document !== "undefined"
      ? createPortal(
          <div
            role="status"
            aria-live="polite"
            data-testid="byok-toast"
            className={cn(
              "fixed right-4 top-4 z-[70] flex max-w-md items-start gap-2.5 rounded-2xl border px-4 py-3 text-xs font-medium shadow-xl backdrop-blur-md",
              toastPopup.ok
                ? "border-positive/40 bg-card/95 text-positive"
                : "border-negative/40 bg-card/95 text-negative",
            )}
          >
            {toastPopup.ok ? (
              <CheckCircle2 className="mt-0.5 size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            ) : (
              <XCircle className="mt-0.5 size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            )}
            <span className="leading-relaxed text-foreground">{toastPopup.message}</span>
            <button
              type="button"
              onClick={() => setToastPopup(null)}
              aria-label="Dismiss notification"
              className="ml-1 inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:text-foreground"
            >
              <X className="size-3.5" strokeWidth={2} aria-hidden="true" />
            </button>
          </div>,
          document.body,
        )
      : null;

  if (!modalOpen) return toastNode;

  const modalNode = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="byok-modal-title"
      data-testid="byok-modal"
      data-lenis-prevent=""
      data-lenis-prevent-wheel=""
      data-lenis-prevent-touch=""
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-md"
      onClick={(e) => {
        if (e.target === e.currentTarget) setModalOpen(false);
      }}
    >
      <div
        data-lenis-prevent=""
        data-lenis-prevent-wheel=""
        data-lenis-prevent-touch=""
        className="surface-elevated relative flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-2xl"
      >
        {/* Sticky Header */}
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-border/70 px-6 py-5">
          <div className="flex items-center gap-3">
            <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary/12 text-primary">
              <KeyRound className="size-5" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <div>
              <h2
                id="byok-modal-title"
                className="font-display text-lg font-bold tracking-tight text-foreground"
              >
                AI Provider &amp; API Key (BYOK)
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Bring your own key to power live Valuation AI Audits across Free &amp; Paid cloud models.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setModalOpen(false)}
            aria-label="Close AI provider settings"
            className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full border border-border bg-panel text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
          >
            <X className="size-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        {/* Independently Scrollable Body (Receives Focus on Open + Lenis Paused) */}
        <div
          ref={scrollBodyRef}
          tabIndex={-1}
          data-testid="byok-modal-scroll-body"
          data-lenis-prevent=""
          data-lenis-prevent-wheel=""
          data-lenis-prevent-touch=""
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-5 outline-hidden"
        >
          {/* Provider Cards */}
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              1. Choose Cloud Provider
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2" role="radiogroup" aria-label="AI Provider">
              {BYOK_PROVIDERS.map((p) => {
                const selected = p.id === provider;
                return (
                  <button
                    key={p.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    data-testid={`byok-provider-${p.id}`}
                    onClick={() => handleSelectProvider(p.id)}
                    className={cn(
                      "flex cursor-pointer flex-col items-start gap-1 rounded-2xl border p-3.5 text-left transition-all duration-150 focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring",
                      selected
                        ? "border-primary bg-primary/8 shadow-2xs"
                        : "border-border bg-panel/50 hover:border-border/80 hover:bg-panel",
                    )}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="font-display text-sm font-semibold text-foreground">{p.label}</span>
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                          p.id === "gemini" || p.id === "openrouter"
                            ? "bg-positive-soft text-positive"
                            : "bg-muted text-muted-foreground",
                        )}
                      >
                        {p.tierBadge}
                      </span>
                    </div>
                    <span className="text-[11px] text-muted-foreground">{p.models[0]?.id}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Helper Note */}
          <div className="mt-4 flex items-start justify-between gap-3 rounded-2xl border border-border bg-panel/60 px-3.5 py-2.5 text-xs text-muted-foreground">
            <p className="leading-relaxed">{activeMeta.helperNote}</p>
            <a
              href={activeMeta.docsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1 font-semibold text-primary hover:underline"
            >
              <span>Get key</span>
              <ExternalLink className="size-3" strokeWidth={1.75} aria-hidden="true" />
            </a>
          </div>

          {/* Model Selector (Grouped into Free Tier vs. Paid / Flagship) */}
          <div className="mt-4 space-y-2.5">
            <label htmlFor="byok-model-select" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              2. Select Model (Free &amp; Paid)
            </label>
            <select
              id="byok-model-select"
              data-testid="byok-model-select"
              value={model}
              onChange={(e) => {
                setModel(e.target.value);
                setTestResult(null);
                setSavedBanner(null);
              }}
              className="w-full rounded-xl border border-border bg-panel px-3.5 py-2.5 text-sm font-medium text-foreground focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
            >
              {freeModels.length > 0 ? (
                <optgroup label="Free Tier Eligible ($0)">
                  {freeModels.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                      {m.badge ? ` — ${m.badge}` : ""}
                    </option>
                  ))}
                </optgroup>
              ) : null}
              {paidModels.length > 0 ? (
                <optgroup label="Paid / Flagship API Models">
                  {paidModels.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                      {m.badge ? ` — ${m.badge}` : ""}
                    </option>
                  ))}
                </optgroup>
              ) : null}
            </select>

            {activeMeta.allowCustomModel ? (
              <div className="space-y-1">
                <label htmlFor="byok-custom-model" className="block text-[11px] font-medium text-muted-foreground">
                  Custom Model ID Override (optional — type any new or paid model ID)
                </label>
                <input
                  id="byok-custom-model"
                  data-testid="byok-custom-model"
                  type="text"
                  value={customModel}
                  onChange={(e) => {
                    setCustomModel(e.target.value);
                    setTestResult(null);
                    setSavedBanner(null);
                  }}
                  placeholder={
                    provider === "openrouter"
                      ? "e.g. anthropic/claude-opus-5.6 or google/gemma-4-31b-it:free"
                      : `e.g. ${activeMeta.models[0]?.id ?? ""}`
                  }
                  className="w-full rounded-xl border border-border bg-panel px-3.5 py-2 font-mono text-xs text-foreground placeholder:text-muted-foreground/70 focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
                />
              </div>
            ) : null}
          </div>

          {/* API Key Input */}
          <div className="mt-4 space-y-2">
            <label htmlFor="byok-api-key-input" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              3. Paste Your {activeMeta.shortLabel} API Key
            </label>
            <div className="relative flex items-center">
              <input
                id="byok-api-key-input"
                data-testid="byok-api-key-input"
                type={showKey ? "text" : "password"}
                value={apiKey}
                onChange={(e) => {
                  setApiKey(e.target.value);
                  setTestResult(null);
                  setSavedBanner(null);
                }}
                autoComplete="off"
                spellCheck={false}
                placeholder={activeMeta.placeholder}
                className="w-full rounded-xl border border-border bg-panel py-2.5 pl-3.5 pr-11 font-mono text-sm text-foreground placeholder:text-muted-foreground/60 focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
              />
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                aria-label={showKey ? "Hide API key" : "Show API key"}
                className="absolute right-2 inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
              >
                {showKey ? (
                  <EyeOff className="size-4" strokeWidth={1.75} aria-hidden="true" />
                ) : (
                  <Eye className="size-4" strokeWidth={1.75} aria-hidden="true" />
                )}
              </button>
            </div>

            <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <ShieldCheck className="size-3.5 shrink-0 text-positive" strokeWidth={1.75} aria-hidden="true" />
              Stored strictly in your browser&apos;s <code className="font-mono">localStorage</code> (never saved to
              Supabase or Git).
            </p>
          </div>
        </div>

        {/* Persistent Status Feedback Bar (Pinned Above Footer — Never Disappears After 16ms & Always Visible) */}
        {testResult ? (
          <div
            role="status"
            aria-live="polite"
            data-testid="byok-test-result"
            className={cn(
              "mx-6 mb-3 flex shrink-0 items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium leading-relaxed",
              testResult.ok
                ? "border-positive/35 bg-positive-soft text-positive"
                : "border-negative/35 bg-negative-soft text-negative",
            )}
          >
            {testResult.ok ? (
              <CheckCircle2 className="mt-0.5 size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            ) : (
              <XCircle className="mt-0.5 size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            )}
            <span className="break-words">{testResult.message}</span>
          </div>
        ) : savedBanner ? (
          <div
            role="status"
            aria-live="polite"
            data-testid="byok-saved-banner"
            className="mx-6 mb-3 flex shrink-0 items-start gap-2 rounded-xl border border-positive/35 bg-positive-soft px-3.5 py-2.5 text-xs font-medium leading-relaxed text-positive"
          >
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span>{savedBanner}</span>
          </div>
        ) : null}

        {/* Sticky Footer Action Bar */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-border/70 bg-card px-6 py-4">
          <button
            type="button"
            data-testid="byok-clear-btn"
            onClick={handleClear}
            className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-panel px-3.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-negative focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
          >
            <Trash2 className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
            <span>Clear Key</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="byok-test-btn"
              disabled={testing}
              onClick={handleTestConnection}
              className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-primary/35 bg-primary/10 px-4 text-xs font-semibold text-primary transition-colors hover:bg-primary/18 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
            >
              {testing ? (
                <Loader2 className="size-3.5 animate-spin" strokeWidth={2} aria-hidden="true" />
              ) : (
                <Sparkles className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
              )}
              <span>{testing ? "Testing…" : "Test Connection"}</span>
            </button>

            <button
              type="button"
              data-testid="byok-save-btn"
              onClick={handleSave}
              className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full bg-primary px-5 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-92 focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
            >
              <span>Save Key</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {typeof document !== "undefined" ? createPortal(modalNode, document.body) : modalNode}
      {toastNode}
    </>
  );
}
