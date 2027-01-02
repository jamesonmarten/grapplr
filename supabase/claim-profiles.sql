-- Claim profiles + owner stats (Jan 2027). NOT applied yet: run in the SQL editor only when this ships.
-- 1) New claims need a short member profile (name, headshot, belt) so owners also show in Discover.
-- 2) Owners who have that profile get Featured free through July 2, 2027 (extends, never shortens).
-- 3) Gym page views and clicks (website, phone, directions) counted per day, readable only by the gym's owner.

create or replace function public.has_claim_profile(u uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from profiles
    where uid = u and coalesce(trim(data->>'name'), '') <> '' and coalesce(data->>'photo', '') <> '' and coalesce(data->>'belt', '') <> ''
  )
$$;
revoke execute on function public.has_claim_profile(uuid) from public, anon;
grant execute on function public.has_claim_profile(uuid) to authenticated;

drop policy if exists "claim" on public.gym_claims;
create policy "claim" on public.gym_claims for insert to authenticated
  with check (uid = auth.uid() and status = 'pending' and public.has_claim_profile(auth.uid()));

-- Featured free through July 2, 2027 23:59:59 UTC for every gym the caller owns, once their profile is done.
create or replace function public.claim_profile_reward() returns integer
language plpgsql security definer set search_path = public as $$
declare until_ms bigint := 1814572799000; n integer := 0; g record;
begin
  if auth.uid() is null or public.now_ms() >= until_ms or not public.has_claim_profile(auth.uid()) then return 0; end if;
  for g in select id from gyms where owner_uid = auth.uid() loop
    insert into featured_gyms (stripe_subscription_id, gym_id, status, current_period_end)
    values ('founding-' || g.id, g.id, 'active', until_ms)
    on conflict (stripe_subscription_id) do update
      set current_period_end = greatest(featured_gyms.current_period_end, excluded.current_period_end), status = 'active', updated_at = public.now_ms();
    n := n + 1;
  end loop;
  return n;
end $$;
revoke execute on function public.claim_profile_reward() from public, anon;
grant execute on function public.claim_profile_reward() to authenticated;

-- Daily counters only: no user ids, IPs or referrers are stored.
create table if not exists public.gym_stats (
  gym_id text not null check (char_length(gym_id) <= 64),
  day date not null,
  kind text not null check (kind in ('view', 'website', 'phone', 'directions')),
  src text not null default 'app' check (src in ('app', 'web')),
  n integer not null default 0,
  primary key (gym_id, day, kind, src)
);
alter table public.gym_stats enable row level security;
-- No policies: written by track_gym_event, read by gym_stats_for.

create or replace function public.track_gym_event(gid text, k text, s text default 'app') returns void
language sql security definer set search_path = public as $$
  insert into gym_stats (gym_id, day, kind, src, n)
  select gid, (now() at time zone 'utc')::date, k, s, 1
  where char_length(gid) between 1 and 64 and k in ('view', 'website', 'phone', 'directions') and s in ('app', 'web')
  on conflict (gym_id, day, kind, src) do update set n = gym_stats.n + 1
$$;
revoke execute on function public.track_gym_event(text, text, text) from public, anon, authenticated;
-- Only the /api/track endpoint (service role) calls it, so bots can be filtered there.

create or replace function public.gym_stats_for(gid text, days integer default 90) returns table (day date, kind text, src text, n integer)
language sql stable security definer set search_path = public as $$
  select s.day, s.kind, s.src, s.n from gym_stats s
  where s.gym_id = gid and s.day >= (now() at time zone 'utc')::date - least(greatest(days, 1), 400)
    and exists (select 1 from gyms where id = gid and owner_uid = auth.uid())
  order by s.day
$$;
revoke execute on function public.gym_stats_for(text, integer) from public, anon;
grant execute on function public.gym_stats_for(text, integer) to authenticated;
