-- Adds the "report" lead kind ("Email me this report") and records whether the email went out.
-- Run once in Supabase after 0003: SQL Editor -> New query -> paste -> Run.

alter table public.leads drop constraint if exists leads_kind_check;
alter table public.leads add constraint leads_kind_check check (kind in ('report', 'meterline', 'price_alert'));

-- null = not attempted (email not configured), true = accepted by Resend, false = send failed.
alter table public.leads add column if not exists email_sent boolean;
