import { useEffect } from "react";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute, notFound, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { Star } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SamplePill } from "@/components/stock/badges";
import { HealthTab } from "@/components/stock/health-tab";
import { NewsTab } from "@/components/stock/news-tab";
import { PageShell } from "@/components/stock/page-shell";
import { PeersTab, type SortDir } from "@/components/stock/peers-tab";
import { StockSearch } from "@/components/stock/stock-search";
import { useSavedStocks } from "@/hooks/use-saved-stocks";
import { formatMarketCap, inr } from "@/lib/format";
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
  "Check financial health, compare peers and read news and broker calls for Indian stocks. A learning tool built on clearly labelled sample data.";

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
        <h1 className="text-xl font-semibold">No sample data for “{ticker}”</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This demo covers five stocks. Pick one to continue.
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
          {error instanceof Error && error.message ? error.message : "Something went wrong while reading the sample data."}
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
  const ticker = resolveTicker(search.ticker ?? DEFAULT_TICKER) ?? DEFAULT_TICKER;
  const { data: bundle } = useSuspenseQuery(stockBundleQuery(ticker));
  const { stock } = bundle;
  const { ready, watchlist, lastTicker, toggleWatch, rememberTicker } = useSavedStocks();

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

  const tab: TabValue = TABS.find((t) => t.value === search.tab)?.value ?? "health";
  const sortDir: SortDir = search.dir === "asc" ? "asc" : "desc";
  const watched = watchlist.includes(ticker);
  const openedByOldSymbol =
    requested !== undefined && requested.toUpperCase().replace(/\s+/g, "") !== ticker ? requested.toUpperCase() : null;

  const openStock = (symbol: string) =>
    void navigate({ to: ".", search: (prev) => ({ ...prev, ticker: symbol }) });

  return (
    <PageShell>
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

      <section className="mt-5 rounded-xl border bg-card p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-primary px-2 py-0.5 font-mono text-sm font-semibold text-primary-foreground">
                {stock.ticker}
              </span>
              <span className="text-xs text-muted-foreground">{stock.sector}</span>
              <SamplePill />
            </div>
            <h1 className="mt-2 text-2xl font-bold tracking-tight">{stock.name}</h1>
            {openedByOldSymbol ? (
              <p className="mt-1 text-sm text-muted-foreground" data-testid="alias-note">
                {openedByOldSymbol} opens {stock.ticker} in this app.
              </p>
            ) : null}
            <dl className="mt-3 flex flex-wrap gap-x-8 gap-y-2">
              <div>
                <dt className="text-xs text-muted-foreground">Sample price</dt>
                <dd className="font-mono text-lg font-semibold">{inr(stock.price)}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Sample market cap</dt>
                <dd className="font-mono text-lg font-semibold">{formatMarketCap(stock.marketCapCr)}</dd>
              </div>
            </dl>
          </div>
          <Button
            variant={watched ? "secondary" : "outline"}
            onClick={() => toggleWatch(ticker)}
            aria-pressed={watched}
            className="shrink-0"
          >
            <Star className={cn("size-4", watched && "fill-current")} aria-hidden />
            {watched ? "In watchlist" : "Add to watchlist"}
          </Button>
        </div>
      </section>

      <Tabs
        value={tab}
        onValueChange={(value) => void navigate({ to: ".", search: (prev) => ({ ...prev, tab: value }) })}
        className="mt-5"
      >
        <TabsList className="grid h-auto w-full grid-cols-3 sm:inline-flex sm:w-auto">
          {TABS.map((t) => (
            <TabsTrigger key={t.value} value={t.value} className="px-2 py-2 text-xs sm:px-4 sm:text-sm">
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="health" className="mt-6">
          <HealthTab bundle={bundle} />
        </TabsContent>
        <TabsContent value="peers" className="mt-6">
          <PeersTab
            bundle={bundle}
            sortKey={search.sort ?? "marketCapCr"}
            sortDir={sortDir}
            onSort={(key, dir) => void navigate({ to: ".", search: (prev) => ({ ...prev, sort: key, dir }) })}
          />
        </TabsContent>
        <TabsContent value="news" className="mt-6">
          <NewsTab bundle={bundle} />
        </TabsContent>
      </Tabs>
    </PageShell>
  );
}
