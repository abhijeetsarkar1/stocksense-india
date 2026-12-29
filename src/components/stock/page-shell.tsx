import { useEffect, useState, type ReactNode } from "react";
import { Moon, Sun } from "lucide-react";
import { PERSONAS, type InvestorPersona } from "@/lib/analysis";
import { cn } from "@/lib/utils";
import { ArrowLeftRight, LogOut } from "lucide-react";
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
  const { setMode, signOut } = useAuth();
  useEffect(() => {
    const saved = window.localStorage.getItem("stocksense-theme");
    const isDark = saved === "dark";
    setDark(isDark);
    document.documentElement.classList.toggle("dark", isDark);
  }, []);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    window.localStorage.setItem("stocksense-theme", next ? "dark" : "light");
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
        <div className="mx-auto w-full max-w-6xl px-4 py-5 text-center text-sm text-muted-foreground">
          <p className="font-medium text-foreground">Educational tool. Not investment advice.</p>
          <p className="mt-1">Market prices and charts are sourced from NSE/BSE feeds; verify figures before investing.</p>
        </div>
      </footer>
    </div>
  );
}