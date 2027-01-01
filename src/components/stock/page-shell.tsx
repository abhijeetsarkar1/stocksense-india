import { useEffect, useState, type ReactNode } from "react";
import {
  ArrowLeftRight,
  Check,
  ChevronDown,
  ChevronUp,
  Code2,
  Cpu,
  Database,
  Globe,
  Layers,
  LogOut,
  Palette,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PERSONAS, type InvestorPersona } from "@/lib/analysis";
import { PLANNED_INDIAN_LANGUAGES } from "@/lib/lakshmi-languages";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";
import { useByok } from "@/hooks/use-byok";
import { useExperience, type ExperienceMode, type StudioThemeMode } from "@/hooks/use-experience";
import { ByokModal } from "@/components/settings/byok-modal";

export type StockSenseThemeId =
  | "lavender-blush"
  | "paper-ledger"
  | "matcha-mist"
  | "obsidian-mint"
  | "midnight-espresso"
  | "nordic-slate";

interface ThemeOption {
  id: StockSenseThemeId;
  name: string;
  vibe: string;
  scheme: "light" | "dark";
  swatches: readonly [string, string, string];
  themeColor: string;
}

export const STOCKSENSE_THEMES: readonly ThemeOption[] = [
  {
    id: "lavender-blush",
    name: "Lavender Blush",
    vibe: "Blush & frosted plum",
    scheme: "light",
    swatches: ["#FBF6F9", "#F5EFF8", "#7B3B6E"],
    themeColor: "#FBF6F9",
  },
  {
    id: "paper-ledger",
    name: "Paper Ledger",
    vibe: "Crisp archival print",
    scheme: "light",
    swatches: ["#F5F6F4", "#FFFFFF", "#1B3B6F"],
    themeColor: "#F5F6F4",
  },
  {
    id: "matcha-mist",
    name: "Matcha Mist",
    vibe: "Calm celadon & pine",
    scheme: "light",
    swatches: ["#F2F6F3", "#FCFDFC", "#276749"],
    themeColor: "#F2F6F3",
  },
  {
    id: "obsidian-mint",
    name: "Obsidian Mint",
    vibe: "Precision dark desk",
    scheme: "dark",
    swatches: ["#0B0F14", "#121820", "#22C997"],
    themeColor: "#0B0F14",
  },
  {
    id: "midnight-espresso",
    name: "Midnight Espresso",
    vibe: "Warm lounge & gold",
    scheme: "dark",
    swatches: ["#120F0D", "#1B1613", "#DDA64B"],
    themeColor: "#120F0D",
  },
  {
    id: "nordic-slate",
    name: "Nordic Slate",
    vibe: "Arctic fjord & cobalt",
    scheme: "dark",
    swatches: ["#141923", "#1C2331", "#6BA1FF"],
    themeColor: "#141923",
  },
];

const STUDIO_THEMES: readonly {
  id: StudioThemeMode;
  name: string;
  vibe: string;
  swatches: readonly [string, string, string];
  themeColor: string;
}[] = [
  {
    id: "dark",
    name: "Studio Dark",
    vibe: "Pitch Black",
    swatches: ["#000000", "#1D1D1F", "#2997FF"],
    themeColor: "#000000",
  },
  {
    id: "light",
    name: "Studio Light",
    vibe: "Pure White",
    swatches: ["#FFFFFF", "#F5F5F7", "#0071E3"],
    themeColor: "#FFFFFF",
  },
];

const DEFAULT_THEME: StockSenseThemeId = "paper-ledger";

function resolveThemeId(raw: string | null): StockSenseThemeId {
  if (raw === "light") return "paper-ledger";
  if (raw === "dark") return "obsidian-mint";
  const match = STOCKSENSE_THEMES.find((t) => t.id === raw);
  return match ? match.id : DEFAULT_THEME;
}

function applyAppearanceToDocument(
  themeId: StockSenseThemeId,
  experience: ExperienceMode,
  studioTheme: StudioThemeMode,
) {
  const classicDef = STOCKSENSE_THEMES.find((t) => t.id === themeId) ?? STOCKSENSE_THEMES[1]!;
  const studioDef = STUDIO_THEMES.find((t) => t.id === studioTheme) ?? STUDIO_THEMES[0]!;
  const root = document.documentElement;
  root.setAttribute("data-theme", classicDef.id);
  root.classList.toggle("dark", experience === "studio" ? studioTheme === "dark" : classicDef.scheme === "dark");

  let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "theme-color";
    document.head.appendChild(meta);
  }
  meta.content = experience === "studio" ? studioDef.themeColor : classicDef.themeColor;
}

function Logo() {
  return (
    <svg viewBox="0 0 32 32" className="size-8 shrink-0" aria-hidden="true">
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
  { id: "prudent", label: "Prudent", dotClass: "bg-negative", activeBg: "bg-negative text-destructive-foreground" },
  { id: "balanced", label: "Balanced", dotClass: "bg-warning", activeBg: "bg-warning text-warning-foreground" },
  { id: "aggressive", label: "Aggressive", dotClass: "bg-positive", activeBg: "bg-positive text-positive-foreground" },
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
  const [theme, setTheme] = useState<StockSenseThemeId>(DEFAULT_THEME);
  const [devNotesOpen, setDevNotesOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const { setMode, signOut } = useAuth();
  const { isConfigured: byokConfigured, providerMeta: byokProviderMeta, setModalOpen: setByokModalOpen } = useByok();
  const { experience, isStudio, studioTheme, setExperience, setStudioTheme } = useExperience();

  useEffect(() => {
    try {
      const saved = window.localStorage?.getItem?.("stocksense-theme") ?? null;
      const resolved = resolveThemeId(saved);
      setTheme(resolved);
    } catch {
      // Storage may be unavailable in restricted/private contexts
    }
  }, []);

  useEffect(() => {
    applyAppearanceToDocument(theme, experience, studioTheme);
  }, [theme, experience, studioTheme]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const selectTheme = (next: StockSenseThemeId) => {
    setTheme(next);
    const chosen = STOCKSENSE_THEMES.find((t) => t.id === next);
    if (chosen) setAnnouncement(`Theme switched to ${chosen.name}.`);
    try {
      window.localStorage?.setItem?.("stocksense-theme", next);
    } catch {
      // Non-blocking
    }
  };

  const selectStudioTheme = (next: StudioThemeMode) => {
    setStudioTheme(next);
    const chosen = STUDIO_THEMES.find((t) => t.id === next);
    if (chosen) setAnnouncement(`Studio appearance set to ${chosen.name} (${chosen.vibe}).`);
  };

  const handlePersonaSelect = (next: InvestorPersona) => {
    onPersonaChange?.(next);
    setAnnouncement(`Investor outlook set to ${PERSONAS[next].label}.`);
  };

  const handleExperienceSelect = (next: ExperienceMode) => {
    setExperience(next);
    setAnnouncement(
      next === "studio"
        ? "Switched to Studio flagship experience."
        : "Switched to Classic research experience.",
    );
  };

  const activeTheme = STOCKSENSE_THEMES.find((t) => t.id === theme) ?? STOCKSENSE_THEMES[1]!;
  const activeStudioTheme = STUDIO_THEMES.find((t) => t.id === studioTheme) ?? STUDIO_THEMES[0]!;
  const activeTriggerSwatches = isStudio ? activeStudioTheme.swatches : activeTheme.swatches;
  const activeTriggerLabel = isStudio ? activeStudioTheme.name : activeTheme.name;
  const daylightThemes = STOCKSENSE_THEMES.filter((t) => t.scheme === "light");
  const afterHoursThemes = STOCKSENSE_THEMES.filter((t) => t.scheme === "dark");

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground transition-colors duration-200">
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      <header
        data-studio-header=""
        data-scrolled={scrolled ? "true" : "false"}
        className="sticky top-0 z-30 border-b border-border bg-card/94 backdrop-blur-md"
      >
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 sm:py-3 lg:flex-nowrap">
          <div className="flex min-w-0 shrink-0 items-center gap-2.5">
            <Logo />
            <div className="min-w-0">
              <p translate="no" className="truncate font-display text-base font-bold tracking-tight text-foreground">
                StockSense Invest
              </p>
              <p className="truncate text-xs text-muted-foreground">Long-term research for Indian equities</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 lg:flex-nowrap">
            {onPersonaChange ? (
              <div
                role="radiogroup"
                aria-label="Investor risk outlook"
                title={PERSONAS[persona].summary}
                className="inline-flex shrink-0 items-center rounded-full border border-border bg-panel p-0.5 text-xs"
              >
                {SLIDER_STOPS.map((stop) => {
                  const active = persona === stop.id;
                  return (
                    <button
                      key={stop.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => handlePersonaSelect(stop.id)}
                      className={cn(
                        "inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 font-semibold transition-colors duration-150 focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring sm:min-h-7",
                        active ? stop.activeBg : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <span
                        className={cn("size-2 rounded-full", active ? "bg-current opacity-85" : stop.dotClass)}
                        aria-hidden="true"
                      />
                      {stop.label}
                    </button>
                  );
                })}
              </div>
            ) : null}

            {/* Top-Level Experience Switch (Classic vs. Studio) */}
            <div
              role="radiogroup"
              aria-label="Interface experience"
              data-testid="experience-switch"
              className="inline-flex shrink-0 items-center rounded-full border border-border bg-panel p-0.5 text-xs"
            >
              <button
                type="button"
                role="radio"
                aria-checked={experience === "classic"}
                data-testid="experience-classic"
                onClick={() => handleExperienceSelect("classic")}
                className={cn(
                  "inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 font-semibold transition-colors duration-150 focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring sm:min-h-7",
                  experience === "classic"
                    ? "bg-card text-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Layers className="size-3" strokeWidth={1.75} aria-hidden="true" />
                <span>Classic</span>
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={experience === "studio"}
                data-testid="experience-studio"
                onClick={() => handleExperienceSelect("studio")}
                className={cn(
                  "inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 font-semibold transition-colors duration-150 focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring sm:min-h-7",
                  experience === "studio"
                    ? "bg-primary text-primary-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Sparkles className="size-3" strokeWidth={1.75} aria-hidden="true" />
                <span>Studio</span>
              </button>
            </div>

            {/* Context-Aware Theme Switcher (6 Classic themes vs 2 Apple Studio themes) */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  data-testid="theme-dropdown-trigger"
                  aria-label={`Color theme: ${activeTriggerLabel}`}
                  className="inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-2 rounded-full border border-border bg-card px-2.5 text-xs font-medium text-foreground transition-colors duration-150 hover:bg-accent focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring sm:min-h-8"
                >
                  <Palette className="size-4 text-primary sm:hidden" strokeWidth={1.75} aria-hidden="true" />
                  <span className="inline-flex items-center -space-x-1" aria-hidden="true">
                    {activeTriggerSwatches.map((hex, i) => (
                      <span
                        key={i}
                        className="size-2.5 rounded-full ring-1 ring-border"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </span>
                  <span className="hidden xl:inline">{activeTriggerLabel}</span>
                  <ChevronDown className="size-3.5 text-muted-foreground" strokeWidth={1.75} aria-hidden="true" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60 rounded-xl border-border p-1.5">
                {isStudio ? (
                  <>
                    <DropdownMenuLabel className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Studio Appearance
                    </DropdownMenuLabel>
                    <DropdownMenuGroup>
                      {STUDIO_THEMES.map((opt) => {
                        const selected = opt.id === studioTheme;
                        return (
                          <DropdownMenuItem
                            key={opt.id}
                            data-testid={`studio-theme-option-${opt.id}`}
                            onSelect={() => selectStudioTheme(opt.id)}
                            className="flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2 py-2"
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <span className="inline-flex shrink-0 items-center -space-x-1" aria-hidden="true">
                                {opt.swatches.map((hex, i) => (
                                  <span
                                    key={i}
                                    className="size-3 rounded-full ring-1 ring-border"
                                    style={{ backgroundColor: hex }}
                                  />
                                ))}
                              </span>
                              <div className="min-w-0">
                                <p className="truncate text-xs font-semibold text-foreground">{opt.name}</p>
                                <p className="truncate text-[11px] text-muted-foreground">{opt.vibe}</p>
                              </div>
                            </div>
                            {selected ? (
                              <Check className="size-3.5 shrink-0 text-primary" strokeWidth={2} aria-hidden="true" />
                            ) : null}
                          </DropdownMenuItem>
                        );
                      })}
                    </DropdownMenuGroup>
                  </>
                ) : (
                  <>
                    <DropdownMenuLabel className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Daylight
                    </DropdownMenuLabel>
                    <DropdownMenuGroup>
                      {daylightThemes.map((opt) => {
                        const selected = opt.id === theme;
                        return (
                          <DropdownMenuItem
                            key={opt.id}
                            data-testid={`theme-option-${opt.id}`}
                            onSelect={() => selectTheme(opt.id)}
                            className="flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2 py-2"
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <span className="inline-flex shrink-0 items-center -space-x-1" aria-hidden="true">
                                {opt.swatches.map((hex, i) => (
                                  <span
                                    key={i}
                                    className="size-3 rounded-full ring-1 ring-border"
                                    style={{ backgroundColor: hex }}
                                  />
                                ))}
                              </span>
                              <div className="min-w-0">
                                <p className="truncate text-xs font-semibold text-foreground">{opt.name}</p>
                                <p className="truncate text-[11px] text-muted-foreground">{opt.vibe}</p>
                              </div>
                            </div>
                            {selected ? (
                              <Check className="size-3.5 shrink-0 text-primary" strokeWidth={2} aria-hidden="true" />
                            ) : null}
                          </DropdownMenuItem>
                        );
                      })}
                    </DropdownMenuGroup>

                    <DropdownMenuSeparator className="my-1.5" />

                    <DropdownMenuLabel className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      After-Hours
                    </DropdownMenuLabel>
                    <DropdownMenuGroup>
                      {afterHoursThemes.map((opt) => {
                        const selected = opt.id === theme;
                        return (
                          <DropdownMenuItem
                            key={opt.id}
                            data-testid={`theme-option-${opt.id}`}
                            onSelect={() => selectTheme(opt.id)}
                            className="flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2 py-2"
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <span className="inline-flex shrink-0 items-center -space-x-1" aria-hidden="true">
                                {opt.swatches.map((hex, i) => (
                                  <span
                                    key={i}
                                    className="size-3 rounded-full ring-1 ring-border"
                                    style={{ backgroundColor: hex }}
                                  />
                                ))}
                              </span>
                              <div className="min-w-0">
                                <p className="truncate text-xs font-semibold text-foreground">{opt.name}</p>
                                <p className="truncate text-[11px] text-muted-foreground">{opt.vibe}</p>
                              </div>
                            </div>
                            {selected ? (
                              <Check className="size-3.5 shrink-0 text-primary" strokeWidth={2} aria-hidden="true" />
                            ) : null}
                          </DropdownMenuItem>
                        );
                      })}
                    </DropdownMenuGroup>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* BYOK AI Provider Status Pill */}
            <button
              type="button"
              data-testid="byok-header-trigger"
              onClick={() => setByokModalOpen(true)}
              title="Configure AI Provider & API Key (Gemini, OpenRouter, OpenAI, Claude)"
              className="inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-card px-2.5 text-xs font-semibold text-foreground transition-colors duration-150 hover:bg-accent focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring sm:min-h-8"
            >
              <span
                className={cn(
                  "size-2 shrink-0 rounded-full",
                  byokConfigured ? "bg-positive" : "bg-warning",
                )}
                aria-hidden="true"
              />
              <span className="whitespace-nowrap">
                {byokConfigured ? `AI Ready • ${byokProviderMeta.shortLabel}` : "Connect AI Key (BYOK)"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMode(null)}
              title="Switch between Investing and Trading mode"
              aria-label="Switch Mode"
              className="inline-flex min-h-10 min-w-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-2.5 text-xs font-medium text-foreground transition-colors duration-150 hover:bg-accent focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring sm:min-h-8 sm:min-w-0"
            >
              <ArrowLeftRight className="size-4 sm:size-3.5" strokeWidth={1.75} aria-hidden="true" />
              <span className="hidden xl:inline">Switch Mode</span>
            </button>

            <button
              type="button"
              onClick={() => void signOut()}
              title="Sign out"
              aria-label="Sign out"
              className="inline-flex min-h-10 min-w-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-2.5 text-xs font-medium text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring sm:min-h-8 sm:min-w-0"
            >
              <LogOut className="size-4 sm:size-3.5" strokeWidth={1.75} aria-hidden="true" />
              <span className="hidden xl:inline">Sign out</span>
            </button>
          </div>
        </div>
      </header>
      <main
        id="main-content"
        className={cn(
          "mx-auto w-full max-w-6xl flex-1 px-4 pb-24 pt-6",
          isStudio && "pt-10 sm:pb-28 sm:pt-12",
        )}
      >
        {children}
      </main>
      <footer className={cn("border-t border-border bg-card", isStudio && "border-t-[0.5px]")}>
        <div className="mx-auto w-full max-w-6xl px-4 py-8 pb-24 text-sm text-muted-foreground sm:pb-8">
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
              className="inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground transition-colors duration-150 hover:bg-accent focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring sm:min-h-8"
            >
              <Code2 className="size-3.5 text-primary" strokeWidth={1.75} aria-hidden="true" />
              Developer Notes
              {devNotesOpen ? (
                <ChevronUp className="size-3.5 text-muted-foreground" strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <ChevronDown className="size-3.5 text-muted-foreground" strokeWidth={1.75} aria-hidden="true" />
              )}
            </button>
          </div>

          {devNotesOpen ? (
            <div
              data-testid="developer-notes-panel"
              className="mt-4 grid gap-3 rounded-xl border border-border bg-panel/60 p-4 text-left text-xs sm:grid-cols-3"
            >
              <div className="space-y-1.5">
                <p className="flex items-center gap-1.5 font-semibold text-foreground">
                  <Database className="size-3.5 text-primary" strokeWidth={1.75} aria-hidden="true" />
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
                  <Cpu className="size-3.5 text-primary" strokeWidth={1.75} aria-hidden="true" />
                  Ask Lakshmi Hybrid Inference &amp; Languages
                </p>
                <p className="leading-relaxed text-muted-foreground">
                  <strong className="text-foreground">Tier 1 (Default):</strong> Fast Cloud server function
                  (Gemini/OpenAI when configured) with an instant zero-key deterministic metric educator fallback.{" "}
                  <strong className="text-foreground">Tier 2 (Optional):</strong> 100% offline in-browser ~2 GB
                  WebGPU local LLM via <code className="font-mono text-[11px]">@mlc-ai/web-llm</code>.
                </p>
                <p className="flex items-start gap-1 leading-relaxed text-muted-foreground">
                  <Globe className="mt-0.5 size-3.5 shrink-0 text-primary" strokeWidth={1.75} aria-hidden="true" />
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
                  <ShieldCheck className="size-3.5 text-positive" strokeWidth={1.75} aria-hidden="true" />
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
      <ByokModal />
    </div>
  );
}
