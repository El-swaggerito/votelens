-- Double opt-in and rate limiting for Follow My Vote reminders.
--
-- A sign-up is stored as 'pending' with the SHA-256 hash of a one-time
-- confirmation token (the raw token only ever exists in the message we send).
-- It becomes 'active' when the owner of the contact confirms. Unconfirmed
-- sign-ups are deleted after 7 days; unsubscribing deletes the row.
--
-- All functions here are callable only with the service-role key: EXECUTE is
-- revoked from public, anon and authenticated, since Supabase exposes every
-- function in the public schema through PostgREST.

-- Unsubscribing now deletes the row, so this column has no use.
alter table public.follow_subscriptions drop column if exists unsubscribed_at;
drop index if exists public.follow_subscriptions_unit_code_idx;

alter table public.follow_subscriptions
  add column if not exists status text not null default 'pending'
    check (status in ('pending', 'active')),
  add column if not exists confirm_token_hash text,
  add column if not exists confirm_sent_at timestamptz,
  add column if not exists confirmed_at timestamptz;

create unique index if not exists follow_subscriptions_confirm_token_idx
  on public.follow_subscriptions (confirm_token_hash)
  where confirm_token_hash is not null;

create index if not exists follow_subscriptions_active_unit_idx
  on public.follow_subscriptions (unit_code)
  where status = 'active';

create index if not exists follow_subscriptions_pending_idx
  on public.follow_subscriptions (confirm_sent_at)
  where status = 'pending';

-- Fixed-window counters. Keys are HMACs of an IP address or contact, never the
-- raw value, and rows older than 2 days are deleted on every call.
create table if not exists public.follow_rate_limits (
  key text not null,
  window_start timestamptz not null,
  hits integer not null default 0,
  primary key (key, window_start)
);

create index if not exists follow_rate_limits_window_idx
  on public.follow_rate_limits (window_start);

alter table public.follow_rate_limits enable row level security;

-- Counts one hit against `p_key` and says whether it is still within the limit.
create or replace function public.follow_rate_limit_hit(
  p_key text,
  p_window_seconds integer,
  p_max_hits integer
) returns boolean
language plpgsql
set search_path = public
as $$
declare
  v_window timestamptz :=
    to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  v_hits integer;
begin
  delete from follow_rate_limits where window_start < now() - interval '2 days';

  insert into follow_rate_limits (key, window_start, hits)
  values (p_key, v_window, 1)
  on conflict (key, window_start) do update set hits = follow_rate_limits.hits + 1
  returning hits into v_hits;

  return v_hits <= p_max_hits;
end;
$$;

-- Starts (or restarts) a sign-up. Returns 'pending' when a confirmation should
-- be sent, or 'active' when the contact already confirmed this unit (the
-- caller then sends an "already signed up" note instead, so the response never
-- reveals which contacts are subscribed).
create or replace function public.follow_start_signup(
  p_unit_code text,
  p_channel text,
  p_contact text,
  p_consent_version text,
  p_confirm_token_hash text
) returns text
language plpgsql
set search_path = public
as $$
declare
  v_status text;
begin
  delete from follow_subscriptions
  where status = 'pending' and confirm_sent_at < now() - interval '7 days';

  select status into v_status
  from follow_subscriptions
  where unit_code = p_unit_code and channel = p_channel and contact = p_contact
  for update;

  if v_status = 'active' then
    return 'active';
  end if;

  insert into follow_subscriptions (
    unit_code, channel, contact, consent_version, consented_at,
    status, confirm_token_hash, confirm_sent_at
  ) values (
    p_unit_code, p_channel, p_contact, p_consent_version, now(),
    'pending', p_confirm_token_hash, now()
  )
  on conflict (unit_code, channel, contact) do update set
    consent_version = excluded.consent_version,
    consented_at = excluded.consented_at,
    status = 'pending',
    confirm_token_hash = excluded.confirm_token_hash,
    confirm_sent_at = excluded.confirm_sent_at,
    confirmed_at = null;

  return 'pending';
end;
$$;

-- Confirms a pending sign-up whose token was sent less than `p_max_age_hours`
-- ago. The token is single-use. Returns the unit code, or null if the token is
-- unknown, used or expired.
create or replace function public.follow_confirm_signup(
  p_confirm_token_hash text,
  p_max_age_hours integer
) returns text
language plpgsql
set search_path = public
as $$
declare
  v_unit_code text;
begin
  update follow_subscriptions
  set status = 'active', confirmed_at = now(), confirm_token_hash = null
  where confirm_token_hash = p_confirm_token_hash
    and status = 'pending'
    and confirm_sent_at > now() - make_interval(hours => p_max_age_hours)
  returning unit_code into v_unit_code;

  return v_unit_code;
end;
$$;

revoke execute on function public.follow_rate_limit_hit(text, integer, integer)
  from public, anon, authenticated;
revoke execute on function public.follow_start_signup(text, text, text, text, text)
  from public, anon, authenticated;
revoke execute on function public.follow_confirm_signup(text, integer)
  from public, anon, authenticated;

grant execute on function public.follow_rate_limit_hit(text, integer, integer) to service_role;
grant execute on function public.follow_start_signup(text, text, text, text, text) to service_role;
grant execute on function public.follow_confirm_signup(text, integer) to service_role;
