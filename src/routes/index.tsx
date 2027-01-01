import { useEffect, useState } from "react";
import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute, notFound, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { z } from "zod";
import { LoginScreen, ModePickerScreen, TradingComingSoonScreen } from "@/components/auth/auth-and-mode-gate";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { InvestorPersona } from "@/lib/analysis";
import { AskLakshmi } from "@/components/stock/ask-lakshmi";
import { HealthTab } from "@/components/stock/health-tab";
import { NewsTab } from "@/components/stock/news-tab";
import { PageShell } from "@/components/stock/page-shell";
import { PeersTab, type SortDir } from "@/components/stock/peers-tab";
import { StockSearch } from "@/components/stock/stock-search";
import { StockSummary } from "@/components/stock/stock-summary";
import { StudioInsightCarousel } from "@/components/stock/studio-insight-carousel";
import { useExperience } from "@/hooks/use-experience";
import { useSavedStocks } from "@/hooks/use-saved-stocks";
import { DEFAULT_TICKER, getStockBundle, listStocks, resolveTicker, type Ticker } from "@/lib/stock-data";
import { cn } from "@/lib/utils";

const searchSchema = z.object({
  ticker: z.coerce.string().optional(),
  tab: z.coerce.string().optional(),
  sort: z.coerce.string().optional(),
  dir: z.coerce.string().optional(),
});

const stockBundleQuery = (ticker: Ticker) =>
  queryOptions({
    queryKey: ["stock-bundle", ticker],
    queryFn: () => getStockBundle(ticker),
    staleTime: 5 * 60_000,
  });

const TABS = [
  { value: "health", label: "Financial Health" },
  { value: "peers", label: "Peers" },
  { value: "news", label: "News and Calls" },
] as const;

type TabValue = (typeof TABS)[number]["value"];

const TITLE = "StockSense Invest — long-term research for Indian equities";
const DESCRIPTION =
  "Check financial health, analyze interactive price charts, compare peers and read news and broker calls for Indian stocks.";

export const Route = createFileRoute("/")({
  validateSearch: searchSchema,
  loaderDeps: ({ search }) => ({ ticker: search.ticker }),
  loader: ({ context, deps }) => {
    const ticker = resolveTicker(deps.ticker ?? DEFAULT_TICKER);
    if (!ticker) throw notFound();
    return context.queryClient.ensureQueryData(stockBundleQuery(ticker));
  },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
  notFoundComponent: UnknownStock,
  errorComponent: LoadError,
});

function StockLinks() {
  return (
    <div className="flex flex-wrap gap-2">
      {listStocks().map((s) => (
        <Link
          key={s.ticker}
          to="/"
          search={{ ticker: s.ticker }}
          className="rounded-full border bg-card px-3 py-1.5 font-mono text-sm font-semibold hover:bg-accent"
        >
          {s.ticker}
        </Link>
      ))}
    </div>
  );
}

function UnknownStock() {
  const { ticker } = Route.useSearch();
  return (
    <PageShell>
      <div className="rounded-xl border bg-card p-6">
        <h1 className="text-xl font-semibold">No data found for “{ticker}”</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Try searching another NSE/BSE ticker or pick one below to continue.
        </p>
        <div className="mt-4">
          <StockLinks />
        </div>
      </div>
    </PageShell>
  );
}

function LoadError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <PageShell>
      <div className="rounded-xl border bg-card p-6">
        <h1 className="text-xl font-semibold">This stock didn't load</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {error instanceof Error && error.message ? error.message : "Something went wrong while loading stock data."}
        </p>
        <Button
          className="mt-4"
          onClick={() => {
            void router.invalidate();
            reset();
          }}
        >
          Try again
        </Button>
      </div>
    </PageShell>
  );
}

function Index() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const queryClient = useQueryClient();
  const ticker = resolveTicker(search.ticker ?? DEFAULT_TICKER) ?? DEFAULT_TICKER;
  const { data: bundle } = useSuspenseQuery(stockBundleQuery(ticker));
  const { stock } = bundle;
  const { ready, watchlist, lastTicker, toggleWatch, rememberTicker } = useSavedStocks();

  const [persona, setPersona] = useState<InvestorPersona>("balanced");
  const [refreshing, setRefreshing] = useState(false);
  const { user, loading: authLoading, mode } = useAuth();
  const { isStudio } = useExperience();

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      const fresh = await getStockBundle(ticker, {
        userId: user?.id,
        forceRefresh: true,
      });
      queryClient.setQueryData(["stock-bundle", ticker], fresh);
    } finally {
      setRefreshing(false);
    }
  };
  useEffect(() => {
    const saved = window.localStorage.getItem("stocksense-persona");
    if (saved === "prudent" || saved === "balanced" || saved === "aggressive") {
      setPersona(saved);
    }
  }, []);

  const handlePersonaChange = (next: InvestorPersona) => {
    setPersona(next);
    window.localStorage.setItem("stocksense-persona", next);
  };

  const requested = search.ticker;
  useEffect(() => {
    if (!ready) return;
    if (requested === undefined) {
      // First visit with no stock in the address: reopen the last one viewed.
      if (lastTicker && lastTicker !== ticker) {
        void navigate({ to: ".", search: (prev) => ({ ...prev, ticker: lastTicker }), replace: true });
      }
      return;
    }
    if (lastTicker !== ticker) rememberTicker(ticker);
  }, [ready, requested, ticker, lastTicker, navigate, rememberTicker]);

  const urlTab: TabValue = TABS.find((t) => t.value === search.tab)?.value ?? "health";
  const urlSortKey = search.sort ?? "marketCapCr";
  const urlSortDir: SortDir = search.dir === "asc" ? "asc" : "desc";

  const [activeTab, setActiveTab] = useState<TabValue>(urlTab);
  const [sortKey, setSortKey] = useState<string>(urlSortKey);
  const [sortDir, setSortDir] = useState<SortDir>(urlSortDir);

  useEffect(() => {
    setActiveTab(urlTab);
  }, [urlTab]);

  useEffect(() => {
    setSortKey(urlSortKey);
    setSortDir(urlSortDir);
  }, [urlSortKey, urlSortDir]);

  const handleTabChange = (value: string) => {
    const next: TabValue = TABS.find((t) => t.value === value)?.value ?? "health";
    setActiveTab(next);
    void navigate({
      to: ".",
      search: (prev) => ({ ...prev, tab: next }),
      replace: true,
      resetScroll: false,
    });
  };

  const handlePeerSort = (key: string, dir: SortDir) => {
    setSortKey(key);
    setSortDir(dir);
    void navigate({
      to: ".",
      search: (prev) => ({ ...prev, sort: key, dir }),
      replace: true,
      resetScroll: false,
    });
  };

  const watched = watchlist.includes(ticker);
  const openedByOldSymbol =
    requested !== undefined && requested.toUpperCase().replace(/\s+/g, "") !== ticker ? requested.toUpperCase() : null;

  const openStock = (symbol: string) =>
    void navigate({ to: ".", search: (prev) => ({ ...prev, ticker: symbol }) });

  if (authLoading) {
    return (
      <div
        aria-busy="true"
        aria-label="Loading StockSense workspace"
        className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-6 bg-background px-4 py-8"
      >
        <div className="flex items-center justify-between gap-4 border-b border-border pb-4">
          <div className="flex items-center gap-3">
            <div className="size-8 animate-pulse rounded-lg bg-muted" />
            <div className="space-y-1.5">
              <div className="h-4 w-36 animate-pulse rounded bg-muted" />
              <div className="h-3 w-48 animate-pulse rounded bg-muted/70" />
            </div>
          </div>
          <div className="h-8 w-44 animate-pulse rounded-full bg-muted" />
        </div>
        <div className="h-11 w-full animate-pulse rounded-xl bg-card border border-border" />
        <div className="rounded-2xl border border-border bg-card p-6 space-y-6">
          <div className="space-y-2">
            <div className="h-3.5 w-32 animate-pulse rounded bg-muted" />
            <div className="h-10 w-64 animate-pulse rounded bg-muted" />
          </div>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
            <div className="h-20 animate-pulse rounded-xl bg-panel" />
            <div className="h-20 animate-pulse rounded-xl bg-panel" />
            <div className="h-20 animate-pulse rounded-xl bg-panel" />
          </div>
          <div className="h-72 animate-pulse rounded-xl bg-panel" />
        </div>
      </div>
    );
  }
  if (!user) return <LoginScreen />;
  if (!mode) return <ModePickerScreen />;
  if (mode === "trading") return <TradingComingSoonScreen />;

  return (
    <PageShell onPersonaChange={handlePersonaChange} persona={persona}>
      <StockSearch onSelect={openStock} />

      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm" data-testid="watchlist">
        <span className="font-medium text-muted-foreground">Watchlist</span>
        {watchlist.length === 0 ? (
          <span className="text-muted-foreground">is empty. Use “Add to watchlist” on a stock to save it here.</span>
        ) : (
          watchlist.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => openStock(t)}
              className={cn(
                "rounded-full border px-3 py-1 font-mono text-xs font-semibold hover:bg-accent focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring",
                t === ticker ? "border-primary bg-accent text-accent-foreground" : "bg-card",
              )}
            >
              {t}
            </button>
          ))
        )}
      </div>

      <StockSummary
        stock={stock}
        watched={watched}
        onToggleWatch={() => toggleWatch(ticker)}
        openedByOldSymbol={openedByOldSymbol}
        fundamentalsMeta={bundle.fundamentals}
        onRefresh={() => void handleRefresh()}
        refreshing={refreshing}
      />

      {isStudio ? <StudioInsightCarousel bundle={bundle} persona={persona} /> : null}

      <Tabs value={activeTab} onValueChange={handleTabChange} className={cn("mt-6", isStudio && "mt-16 sm:mt-20")}>
        <div data-studio-subnav="" className={cn(isStudio && "flex items-center justify-between gap-3")}>
          <TabsList
            className={cn(
              "grid h-auto w-full grid-cols-3 sm:inline-flex sm:w-auto",
              isStudio && "rounded-full border border-border bg-panel/85 p-1",
            )}
          >
            {TABS.map((t) => (
              <TabsTrigger
                key={t.value}
                value={t.value}
                className={cn(
                  "px-2 py-2 text-xs sm:px-4 sm:text-sm",
                  isStudio && "rounded-full px-4 py-1.5 font-semibold",
                )}
              >
                {t.label}
              </TabsTrigger>
            ))}
          </TabsList>
          {isStudio ? (
            <span className="hidden items-center gap-2 text-xs font-medium text-muted-foreground sm:inline-flex">
              <span translate="no" className="font-mono font-semibold text-foreground">
                {stock.ticker}
              </span>
              <span aria-hidden="true">·</span>
              <span>{stock.name}</span>
            </span>
          ) : null}
        </div>
        <TabsContent value="health" className={cn("mt-6", isStudio && "mt-10 sm:mt-14")}>
          <HealthTab bundle={bundle} persona={persona} />
        </TabsContent>
        <TabsContent value="peers" className={cn("mt-6", isStudio && "mt-10 sm:mt-14")}>
          <PeersTab
            bundle={bundle}
            sortKey={sortKey}
            sortDir={sortDir}
            onSort={handlePeerSort}
            onSelectStock={openStock}
          />
        </TabsContent>
        <TabsContent value="news" className={cn("mt-6", isStudio && "mt-10 sm:mt-14")}>
          <NewsTab bundle={bundle} />
        </TabsContent>
      </Tabs>

      <AskLakshmi bundle={bundle} persona={persona} onSelectStock={openStock} />
    </PageShell>
  );
}
