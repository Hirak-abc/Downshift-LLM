-- Leads: Meterline quote requests and price-drop alert signups.
-- Run once in Supabase after 0001: SQL Editor -> New query -> paste -> Run.

create table if not exists public.leads (
  id              uuid        primary key default gen_random_uuid(),
  created_at      timestamptz not null default now(),
  kind            text        not null check (kind in ('meterline', 'price_alert')),
  email           text        not null check (length(email) <= 254),
  company         text        check (length(company) <= 120),
  role            text,
  spend_band      text,
  -- The workload as submitted (validated server-side), so a report can be rebuilt.
  workload        jsonb       not null,
  -- Recomputed by the server's engine, never taken from the client.
  current_monthly numeric     not null,
  monthly_savings numeric     not null,
  ip_hash         text        not null
);

create index if not exists leads_kind_created_idx on public.leads (kind, created_at desc);
create index if not exists leads_email_idx on public.leads (email);

-- Only the server (service role) may read or write leads: no policies, so anon gets nothing.
alter table public.leads enable row level security;
