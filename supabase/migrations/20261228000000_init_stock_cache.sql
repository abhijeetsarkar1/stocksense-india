-- 1. Master cache table (enforces 10-stock FIFO sliding window)
--
create table if not exists public.cached_stocks (
  ticker text primary key,
  company_name text not null,
  sector text not null,
  is_bank boolean not null default false,
  price numeric not null,
  market_cap_cr numeric not null,
  fundamentals_json jsonb not null,
  history_json jsonb not null default '[]'::jsonb,
  data_as_of text not null,
  checked_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- 2. Peers cache (cascades on FIFO eviction)
create table if not exists public.cached_peers (
  id uuid primary key default gen_random_uuid(),
  ticker text not null references public.cached_stocks(ticker) on delete cascade,
  peer_ticker text not null,
  peer_name text not null,
  metrics_json jsonb not null,
  data_as_of text not null,
  checked_at timestamptz not null default now()
);

-- 3. Company & Macro News cache with clickable URLs (cascades on FIFO eviction)
create table if not exists public.cached_news (
  id uuid primary key default gen_random_uuid(),
  ticker text not null references public.cached_stocks(ticker) on delete cascade,
  ring_type text not null check (ring_type in ('company', 'macro')),
  category text not null default 'Company',
  headline text not null,
  summary text not null default '',
  url text not null,
  outlet text not null,
  sentiment text not null check (sentiment in ('Bullish', 'Neutral', 'Bearish')),
  published_at text not null,
  data_as_of text not null,
  checked_at timestamptz not null default now()
);

-- 4. Brokerage calls cache with clickable source links (cascades on FIFO eviction)
create table if not exists public.cached_broker_calls (
  id uuid primary key default gen_random_uuid(),
  ticker text not null references public.cached_stocks(ticker) on delete cascade,
  broker text not null,
  rating text not null check (rating in ('Buy', 'Accumulate', 'Hold', 'Sell')),
  target_price numeric not null,
  url text not null,
  call_date text not null,
  data_as_of text not null,
  checked_at timestamptz not null default now()
);

-- Indexes for fast <15ms lookups
create index if not exists idx_cached_stocks_created_at on public.cached_stocks(created_at asc);
create index if not exists idx_cached_peers_ticker on public.cached_peers(ticker);
create index if not exists idx_cached_news_ticker on public.cached_news(ticker);
create index if not exists idx_cached_brokers_ticker on public.cached_broker_calls(ticker);

-- Atomic FIFO Trigger: keeps at most 10 stocks in cached_stocks
create or replace function public.enforce_fifo_stock_cache()
returns trigger
language plpgsql
as $$
declare
  max_stocks integer := 10; -- Single source of truth for free tier limit
begin
  delete from public.cached_stocks
  where ticker in (
    select ticker
    from public.cached_stocks
    order by created_at desc
    offset max_stocks
  );
  return null;
end;
$$;

drop trigger if exists trg_enforce_fifo_stock_cache on public.cached_stocks;
create trigger trg_enforce_fifo_stock_cache
after insert on public.cached_stocks
for each statement
execute function public.enforce_fifo_stock_cache();

-- Row Level Security: public read, server-only write
alter table public.cached_stocks enable row level security;
alter table public.cached_peers enable row level security;
alter table public.cached_news enable row level security;
alter table public.cached_broker_calls enable row level security;

create policy "Public read cached_stocks" on public.cached_stocks for select using (true);
create policy "Public read cached_peers" on public.cached_peers for select using (true);
create policy "Public read cached_news" on public.cached_news for select using (true);
create policy "Public read cached_broker_calls" on public.cached_broker_calls for select using (true);