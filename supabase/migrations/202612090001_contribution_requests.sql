-- Run this migration in the Mahamagham Supabase SQL Editor before deploying the matching website code.
create table if not exists public.contribution_requests (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null,
  amount_paise bigint not null check (amount_paise > 0),
  currency text not null default 'INR',
  kind text not null default 'donation',
  category text not null,
  option_key text,
  status text not null default 'pending_payment',
  source text not null default 'website'
);
create index if not exists contribution_requests_created_at_idx on public.contribution_requests (created_at desc);
create index if not exists contribution_requests_status_idx on public.contribution_requests (status);
alter table public.contribution_requests enable row level security;
-- Intentionally no public/anon policies; the server API writes with the Supabase secret key.
