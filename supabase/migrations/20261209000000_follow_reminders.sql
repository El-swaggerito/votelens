-- Reminder sending for Follow My Vote.
--
-- follow_reminder_log has one row per (sign-up, reminder) once the reminder is
-- claimed for sending, so nobody gets the same reminder twice, even when two
-- runs of the job overlap. Rows go with the sign-up (on delete cascade), so
-- unsubscribing leaves nothing behind.
--
-- Like the other follow_ functions, these are callable only with the
-- service-role key.

create table if not exists public.follow_reminder_log (
  subscription_id uuid not null
    references public.follow_subscriptions (id) on delete cascade,
  reminder_id text not null check (reminder_id ~ '^[a-z][a-z-]{0,40}$'),
  claimed_at timestamptz not null default now(),
  primary key (subscription_id, reminder_id)
);

alter table public.follow_reminder_log enable row level security;

-- Claims up to `p_limit` active sign-ups on `p_channel` that haven't had
-- `p_reminder_id`, and returns them. SKIP LOCKED lets overlapping runs share
-- the work instead of waiting on, or double-claiming, the same rows.
-- A plain SQL function: in plpgsql the output column names would clash with
-- the table's columns.
create or replace function public.follow_claim_reminders(
  p_reminder_id text,
  p_channel text,
  p_limit integer
) returns table (subscription_id uuid, unit_code text, contact text)
language sql
set search_path = public
as $$
  with picked as (
    select s.id, s.unit_code, s.contact
    from follow_subscriptions s
    where s.status = 'active'
      and s.channel = p_channel
      and not exists (
        select 1 from follow_reminder_log l
        where l.subscription_id = s.id and l.reminder_id = p_reminder_id
      )
    order by s.id
    limit least(greatest(p_limit, 0), 100)
    for update of s skip locked
  ),
  claimed as (
    insert into follow_reminder_log (subscription_id, reminder_id)
    select id, p_reminder_id from picked
    on conflict do nothing
    returning follow_reminder_log.subscription_id
  )
  select picked.id, picked.unit_code, picked.contact
  from picked
  join claimed on claimed.subscription_id = picked.id
  order by picked.id;
$$;

-- Undoes claims whose message could not be sent, so the next run retries them.
create or replace function public.follow_release_reminders(
  p_reminder_id text,
  p_subscription_ids uuid[]
) returns void
language sql
set search_path = public
as $$
  delete from follow_reminder_log
  where reminder_id = p_reminder_id
    and subscription_id = any (p_subscription_ids);
$$;

revoke execute on function public.follow_claim_reminders(text, text, integer)
  from public, anon, authenticated;
revoke execute on function public.follow_release_reminders(text, uuid[])
  from public, anon, authenticated;

grant execute on function public.follow_claim_reminders(text, text, integer) to service_role;
grant execute on function public.follow_release_reminders(text, uuid[]) to service_role;
