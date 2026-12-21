-- Abuse protection: per-IP rate limits and a hard daily LLM spend cap.
-- Run once in Supabase: SQL Editor -> New query -> paste -> Run.
-- Both functions are atomic, so concurrent requests cannot race past a limit.

create table if not exists public.rate_limits (
  bucket       text        not null,  -- e.g. 'intake:min:<ip-hash>'
  window_start timestamptz not null,
  hits         integer     not null default 0,
  primary key (bucket, window_start)
);

create table if not exists public.llm_spend (
  day   date    primary key,
  usd   numeric not null default 0,
  calls integer not null default 0
);

-- Only the server (service role) may touch these tables.
alter table public.rate_limits enable row level security;
alter table public.llm_spend  enable row level security;

-- Counts a hit in the current fixed window; returns true if the caller is within the limit.
create or replace function public.hit_rate_limit(p_bucket text, p_window_seconds integer, p_limit integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_window timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  v_hits integer;
begin
  insert into rate_limits (bucket, window_start, hits)
  values (p_bucket, v_window, 1)
  on conflict (bucket, window_start) do update set hits = rate_limits.hits + 1
  returning hits into v_hits;

  -- Opportunistic cleanup of old windows.
  delete from rate_limits where window_start < now() - interval '2 days';

  return v_hits <= p_limit;
end;
$$;

-- Reserves p_cost dollars of today's (UTC) budget. Returns false, and reserves nothing,
-- if that would take today's spend over p_cap.
create or replace function public.reserve_llm_budget(p_cost numeric, p_cap numeric)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ok boolean;
begin
  insert into llm_spend (day, usd, calls) values (current_date, 0, 0)
  on conflict (day) do nothing;

  update llm_spend
     set usd = usd + p_cost, calls = calls + 1
   where day = current_date and usd + p_cost <= p_cap
  returning true into v_ok;

  return coalesce(v_ok, false);
end;
$$;

revoke all on function public.hit_rate_limit(text, integer, integer) from public, anon, authenticated;
revoke all on function public.reserve_llm_budget(numeric, numeric) from public, anon, authenticated;
