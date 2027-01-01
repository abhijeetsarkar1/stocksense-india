import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type ExperienceMode = "classic" | "studio";
export type StudioThemeMode = "dark" | "light";

/**
 * Clean subscription-gating boundary so Studio Mode can be tied to a Pro tier later
 * without touching any consumer components.
 */
export interface ExperienceEntitlement {
  canAccessStudio: boolean;
  requiresUpgrade: boolean;
  tierLabel: string;
}

const EXPERIENCE_STORAGE_KEY = "stocksense-experience";
const STUDIO_THEME_STORAGE_KEY = "stocksense-studio-theme";
const DEFAULT_EXPERIENCE: ExperienceMode = "classic";
const DEFAULT_STUDIO_THEME: StudioThemeMode = "dark";

// Flip this to derive from user subscription metadata when Pro billing is enabled.
const STUDIO_PREVIEW_UNLOCKED = true;

interface ExperienceContextValue {
  experience: ExperienceMode;
  isStudio: boolean;
  studioTheme: StudioThemeMode;
  entitlement: ExperienceEntitlement;
  setExperience: (next: ExperienceMode) => void;
  toggleExperience: () => void;
  setStudioTheme: (next: StudioThemeMode) => void;
}

const ExperienceContext = createContext<ExperienceContextValue>({
  experience: DEFAULT_EXPERIENCE,
  isStudio: false,
  studioTheme: DEFAULT_STUDIO_THEME,
  entitlement: {
    canAccessStudio: true,
    requiresUpgrade: false,
    tierLabel: "Studio",
  },
  setExperience: () => {},
  toggleExperience: () => {},
  setStudioTheme: () => {},
});

function resolveExperience(raw: string | null): ExperienceMode {
  return raw === "studio" ? "studio" : "classic";
}

function resolveStudioTheme(raw: string | null): StudioThemeMode {
  return raw === "light" ? "light" : "dark";
}

function applyExperienceToDocument(mode: ExperienceMode, studioTheme: StudioThemeMode) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.setAttribute("data-experience", mode);
  root.setAttribute("data-studio-theme", studioTheme);
}

/**
 * Manages global Lenis inertial scrolling + GSAP ScrollTrigger choreography in Studio mode,
 * and cleanly tears everything down when returning to Classic mode (or under reduced motion).
 */
function useStudioMotionEngine(enabled: boolean) {
  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;

    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
    if (reducedMotion) return;

    let cancelled = false;
    let cleanup: (() => void) | null = null;

    void (async () => {
      try {
        const [{ default: Lenis }, { default: gsap }, { ScrollTrigger }] = await Promise.all([
          import("lenis"),
          import("gsap"),
          import("gsap/ScrollTrigger"),
        ]);

        if (cancelled) return;

        gsap.registerPlugin(ScrollTrigger);

        const lenis = new Lenis({
          duration: 1.15,
          easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
          smoothWheel: true,
          wheelMultiplier: 0.95,
          touchMultiplier: 1.4,
          prevent: (node: HTMLElement) =>
            document.documentElement.hasAttribute("data-modal-open") ||
            Boolean(node?.closest?.("[data-lenis-prevent]")),
        });

        if (document.documentElement.hasAttribute("data-modal-open")) {
          lenis.stop();
        }

        const onModalToggle = (event: Event) => {
          const detail = (event as CustomEvent<{ open?: boolean }>).detail;
          if (detail?.open) {
            lenis.stop();
          } else {
            lenis.start();
          }
        };
        window.addEventListener("stocksense:modal-toggle", onModalToggle);

        const onLenisScroll = () => {
          ScrollTrigger.update();
        };
        lenis.on("scroll", onLenisScroll);

        const onTick = (time: number) => {
          lenis.raf(time * 1000);
        };
        gsap.ticker.add(onTick);
        gsap.ticker.lagSmoothing(0);

        const ctx = gsap.context(() => {
          const heroTitles = gsap.utils.toArray<HTMLElement>("[data-studio-hero-title]");
          heroTitles.forEach((el) => {
            gsap.fromTo(
              el,
              { opacity: 0.92, y: 12 },
              {
                opacity: 1,
                y: 0,
                duration: 0.7,
                ease: "power3.out",
                clearProps: "transform,opacity",
              },
            );
            gsap.to(el, {
              y: -14,
              scale: 0.985,
              opacity: 0.88,
              ease: "none",
              scrollTrigger: {
                trigger: el,
                start: "top 18%",
                end: "bottom top",
                scrub: 0.6,
              },
            });
          });

          const reveals = gsap.utils.toArray<HTMLElement>("[data-studio-reveal]");
          reveals.forEach((el) => {
            gsap.fromTo(
              el,
              { opacity: 0, y: 28 },
              {
                opacity: 1,
                y: 0,
                duration: 0.75,
                ease: "power3.out",
                clearProps: "transform,opacity",
                scrollTrigger: {
                  trigger: el,
                  start: "top 88%",
                  once: true,
                },
              },
            );
          });

          const bentos = gsap.utils.toArray<HTMLElement>("[data-studio-bento]");
          bentos.forEach((el) => {
            gsap.fromTo(
              el,
              { y: 18, opacity: 0.94 },
              {
                y: 0,
                opacity: 1,
                duration: 0.65,
                ease: "power2.out",
                clearProps: "transform,opacity",
                scrollTrigger: {
                  trigger: el,
                  start: "top 90%",
                  once: true,
                },
              },
            );
          });
        });

        const refreshTimer = window.setTimeout(() => {
          if (!cancelled) ScrollTrigger.refresh();
        }, 250);

        cleanup = () => {
          window.clearTimeout(refreshTimer);
          window.removeEventListener("stocksense:modal-toggle", onModalToggle);
          ctx.revert();
          ScrollTrigger.getAll().forEach((t) => t.kill());
          gsap.ticker.remove(onTick);
          lenis.off("scroll", onLenisScroll);
          lenis.destroy();
          document.documentElement.classList.remove("lenis", "lenis-smooth", "lenis-scrolling", "lenis-stopped");
        };
      } catch {
        // Non-blocking fallback to native scroll in restricted/test environments
      }
    })();

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [enabled]);
}

export function ExperienceProvider({ children }: { children: ReactNode }) {
  const [experience, setExperienceState] = useState<ExperienceMode>(DEFAULT_EXPERIENCE);
  const [studioTheme, setStudioThemeState] = useState<StudioThemeMode>(DEFAULT_STUDIO_THEME);

  const entitlement = useMemo<ExperienceEntitlement>(
    () => ({
      canAccessStudio: STUDIO_PREVIEW_UNLOCKED,
      requiresUpgrade: !STUDIO_PREVIEW_UNLOCKED,
      tierLabel: "Studio",
    }),
    [],
  );

  useEffect(() => {
    try {
      const savedExp = window.localStorage?.getItem?.(EXPERIENCE_STORAGE_KEY) ?? null;
      const savedStudio = window.localStorage?.getItem?.(STUDIO_THEME_STORAGE_KEY) ?? null;
      const resolvedExp = entitlement.canAccessStudio ? resolveExperience(savedExp) : "classic";
      const resolvedStudio = resolveStudioTheme(savedStudio);
      setExperienceState(resolvedExp);
      setStudioThemeState(resolvedStudio);
      applyExperienceToDocument(resolvedExp, resolvedStudio);
    } catch {
      applyExperienceToDocument(DEFAULT_EXPERIENCE, DEFAULT_STUDIO_THEME);
    }
  }, [entitlement.canAccessStudio]);

  const setExperience = useCallback(
    (next: ExperienceMode) => {
      const target: ExperienceMode = next === "studio" && !entitlement.canAccessStudio ? "classic" : next;
      setExperienceState(target);
      applyExperienceToDocument(target, studioTheme);
      try {
        window.localStorage?.setItem?.(EXPERIENCE_STORAGE_KEY, target);
      } catch {
        // Non-blocking
      }
    },
    [entitlement.canAccessStudio, studioTheme],
  );

  const setStudioTheme = useCallback(
    (next: StudioThemeMode) => {
      setStudioThemeState(next);
      applyExperienceToDocument(experience, next);
      try {
        window.localStorage?.setItem?.(STUDIO_THEME_STORAGE_KEY, next);
      } catch {
        // Non-blocking
      }
    },
    [experience],
  );

  const toggleExperience = useCallback(() => {
    setExperience(experience === "studio" ? "classic" : "studio");
  }, [experience, setExperience]);

  useStudioMotionEngine(experience === "studio");

  const value = useMemo<ExperienceContextValue>(
    () => ({
      experience,
      isStudio: experience === "studio",
      studioTheme,
      entitlement,
      setExperience,
      toggleExperience,
      setStudioTheme,
    }),
    [experience, studioTheme, entitlement, setExperience, toggleExperience, setStudioTheme],
  );

  return <ExperienceContext.Provider value={value}>{children}</ExperienceContext.Provider>;
}

export function useExperience() {
  return useContext(ExperienceContext);
}
