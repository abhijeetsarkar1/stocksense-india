import { useEffect, useState, type ReactNode } from "react";
import { ArrowLeftRight, ChevronDown, ChevronUp, Code2, Cpu, Database, Globe, LogOut, Moon, ShieldCheck, Sun } from "lucide-react";
import { PERSONAS, type InvestorPersona } from "@/lib/analysis";
import { PLANNED_INDIAN_LANGUAGES } from "@/lib/lakshmi-languages";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";

function Logo() {
  return (
    <svg viewBox="0 0 32 32" className="size-8 shrink-0" aria-hidden>
      <rect width="32" height="32" rx="8" className="fill-primary" />
      <path
        d="M7 21.5l6-6.5 4.5 4L25 10.5"
        fill="none"
        className="stroke-primary-foreground"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="25" cy="10.5" r="2.2" className="fill-warning-border" />
    </svg>
  );
}

const SLIDER_STOPS: { id: InvestorPersona; label: string; dotClass: string; activeBg: string }[] = [
  { id: "prudent", label: "Prudent", dotClass: "bg-negative", activeBg: "bg-negative text-white shadow-xs" },
  { id: "balanced", label: "Balanced", dotClass: "bg-warning", activeBg: "bg-warning text-white shadow-xs" },
  { id: "aggressive", label: "Aggressive", dotClass: "bg-positive", activeBg: "bg-positive text-white shadow-xs" },
];

export function PageShell({
  children,
  persona = "balanced",
  onPersonaChange,
}: {
  children: ReactNode;
  persona?: InvestorPersona;
  onPersonaChange?: (next: InvestorPersona) => void;
}) {
  const [dark, setDark] = useState(false);
  const [devNotesOpen, setDevNotesOpen] = useState(false);
  const { setMode, signOut } = useAuth();
  useEffect(() => {
    try {
      const saved = window.localStorage?.getItem?.("stocksense-theme");
      const isDark = saved === "dark";
      setDark(isDark);
      document.documentElement.classList.toggle("dark", isDark);
    } catch {
      // Storage may be unavailable in restricted/private contexts
    }
  }, []);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      window.localStorage?.setItem?.("stocksense-theme", next ? "dark" : "light");
    } catch {
      // Non-blocking
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground transition-colors">
      <header className="sticky top-0 z-30 border-b bg-card/90 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <Logo />
            <div className="min-w-0">
              <p className="truncate text-base font-bold tracking-tight">StockSense Invest</p>
              <p className="truncate text-xs text-muted-foreground">Long-term research for Indian equities</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {onPersonaChange ? (
              <div
                role="radiogroup"
                aria-label="Investor risk outlook"
                title={PERSONAS[persona].summary}
                className="inline-flex items-center rounded-full border bg-muted p-1 text-xs"
              >
                {SLIDER_STOPS.map((stop) => {
                  const active = persona === stop.id;
                  return (
                    <button
                      key={stop.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => onPersonaChange(stop.id)}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-semibold transition-all",
                        active ? stop.activeBg : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <span className={cn("size-2 rounded-full", active ? "bg-white" : stop.dotClass)} aria-hidden />
                      {stop.label}
                    </button>
                  );
                })}
              </div>
            ) : null}

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
              className="inline-flex size-8 items-center justify-center rounded-full border bg-card text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </button>
            <button
  type="button"
  onClick={() => setMode(null)}
  title="Switch between Investing and Trading mode"
  className="inline-flex items-center gap-1.5 rounded-lg border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-accent"
>
  <ArrowLeftRight className="size-3.5" aria-hidden />
  <span className="hidden sm:inline">Switch Mode</span>
</button>

<button
  type="button"
  onClick={() => void signOut()}
  title="Sign out"
  className="inline-flex items-center gap-1.5 rounded-lg border bg-background px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
>
  <LogOut className="size-3.5" aria-hidden />
  <span className="hidden sm:inline">Sign out</span>
</button>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>
      <footer className="border-t bg-card">
        <div className="mx-auto w-full max-w-6xl px-4 py-6 text-sm text-muted-foreground">
          <div className="flex flex-col items-center justify-between gap-3 text-center sm:flex-row sm:text-left">
            <div>
              <p className="font-medium text-foreground">Educational tool. Not investment advice.</p>
              <p className="mt-0.5 text-xs">
                Market prices, financial statements, and filings are sourced from NSE/BSE feeds; verify figures before investing.
              </p>
            </div>
            <button
              type="button"
              data-testid="developer-notes-toggle"
              aria-expanded={devNotesOpen}
              onClick={() => setDevNotesOpen((v) => !v)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border bg-background px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-accent"
            >
              <Code2 className="size-3.5 text-primary" aria-hidden />
              Developer Notes
              {devNotesOpen ? (
                <ChevronUp className="size-3.5 text-muted-foreground" aria-hidden />
              ) : (
                <ChevronDown className="size-3.5 text-muted-foreground" aria-hidden />
              )}
            </button>
          </div>

          {devNotesOpen ? (
            <div
              data-testid="developer-notes-panel"
              className="mt-4 grid gap-3 rounded-xl border bg-muted/25 p-4 text-left text-xs sm:grid-cols-3"
            >
              <div className="space-y-1.5">
                <p className="flex items-center gap-1.5 font-semibold text-foreground">
                  <Database className="size-3.5 text-primary" aria-hidden />
                  Data &amp; Cache Architecture
                </p>
                <p className="leading-relaxed text-muted-foreground">
                  Built on <strong className="text-foreground">TanStack Start</strong> + React 19 with a{" "}
                  <strong className="text-foreground">Supabase 10-stock FIFO cache</strong> (zero upstream API
                  calls on cache hit; oldest entry auto-evicts beyond 10 stocks) backed by a live{" "}
                  <strong className="text-foreground">Yahoo Finance (.NS/.BO)</strong>, Screener.in, BSE official
                  filings, and <strong className="text-foreground">Google News India RSS</strong> waterfall.
                </p>
              </div>

              <div className="space-y-1.5">
                <p className="flex items-center gap-1.5 font-semibold text-foreground">
                  <Cpu className="size-3.5 text-primary" aria-hidden />
                  Ask Lakshmi Hybrid Inference &amp; Languages
                </p>
                <p className="leading-relaxed text-muted-foreground">
                  <strong className="text-foreground">Tier 1 (Default):</strong> Fast Cloud server function
                  (Gemini/OpenAI when configured) with an instant zero-key deterministic metric educator fallback.{" "}
                  <strong className="text-foreground">Tier 2 (Optional):</strong> 100% offline in-browser ~2 GB
                  WebGPU local LLM via <code className="font-mono text-[11px]">@mlc-ai/web-llm</code>.
                </p>
                <p className="flex items-start gap-1 leading-relaxed text-muted-foreground">
                  <Globe className="mt-0.5 size-3 shrink-0 text-primary" aria-hidden />
                  <span>
                    <strong className="text-foreground">Active:</strong> English, हिन्दी (Hindi), Hinglish.{" "}
                    <strong className="text-foreground">Planned (Eighth Schedule):</strong>{" "}
                    {PLANNED_INDIAN_LANGUAGES.slice(0, 8)
                      .map((l) => l.name)
                      .join(", ")}{" "}
                    &amp; more.
                  </span>
                </p>
              </div>

              <div className="space-y-1.5">
                <p className="flex items-center gap-1.5 font-semibold text-foreground">
                  <ShieldCheck className="size-3.5 text-positive" aria-hidden />
                  Educational &amp; SEBI Non-Advisory Policy
                </p>
                <p className="leading-relaxed text-muted-foreground">
                  All ratio grading, P&amp;L forecasts (Percent-of-Sales + Competitive Mean Reversion), and Ask
                  Lakshmi responses are strictly educational interpretations of on-screen financial data. StockSense
                  Invest is <strong className="text-foreground">not</strong> a SEBI-registered investment advisor and
                  never issues personalized Buy/Sell recommendations.
                </p>
              </div>
            </div>
          ) : null}
        </div>
      </footer>
    </div>
  );
}