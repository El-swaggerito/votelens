-- Reminder sign-ups for Follow My Vote.
-- Holds personal data (phone numbers / emails): RLS is on with no policies, so
-- only the service-role key used by /api/follow can read or write it.

create table if not exists public.follow_subscriptions (
  id uuid primary key default gen_random_uuid(),
  unit_code text not null check (unit_code ~ '^[0-9]{2}/[0-9]{2}/[0-9]{2}/[0-9]{3}$'),
  channel text not null check (channel in ('whatsapp', 'email')),
  contact text not null,
  consent_version text not null,
  consented_at timestamptz not null default now(),
  unsubscribed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (unit_code, channel, contact)
);

create index if not exists follow_subscriptions_unit_code_idx
  on public.follow_subscriptions (unit_code)
  where unsubscribed_at is null;

alter table public.follow_subscriptions enable row level security;
