-- Shareable reports: the public /r/<id> page and the link in report emails.
-- Run once in Supabase after 0002: SQL Editor -> New query -> paste -> Run.
--
-- A report holds the workload and its totals only. Email and company live in
-- `leads` and are never copied here, so a public report can't leak them.

create table if not exists public.reports (
  id              text        primary key check (id ~ '^[A-Za-z0-9]{10}$'),
  created_at      timestamptz not null default now(),
  -- The validated workload; the page recomputes results from it with the engine.
  workload        jsonb       not null,
  -- Recomputed by the server at creation, kept for analytics.
  current_monthly numeric     not null,
  monthly_savings numeric     not null,
  ip_hash         text        not null
);

create index if not exists reports_created_idx on public.reports (created_at desc);

-- Only the server (service role) may read or write: no policies, so anon gets nothing.
alter table public.reports enable row level security;

-- Leads can point at the report they were sent.
alter table public.leads add column if not exists report_id text references public.reports (id);
