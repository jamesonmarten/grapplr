-- Grapplr Rewards points. Run after schema.sql: Supabase → SQL Editor → Run. Safe to re-run.
-- Points have no cash value and can't be transferred. Every balance change goes through the
-- security-definer functions below; members can read their own rows but never write them.

-- Rules (keep in sync with src/lib/rewards.js) --------------------------------

create or replace function public.rewards_rule(k text) returns integer
language sql immutable as $$
  select case k
    when 'points_per_session' then 10
    when 'daily_sessions' then 2
    when 'pair_per_week' then 3
    when 'confirms_per_day' then 5
    when 'min_minutes' then 20
    when 'window_days' then 7
    when 'code_days' then 60
  end
$$;

-- Tables ---------------------------------------------------------------------

create table if not exists public.point_ledger (
  id bigint generated always as identity primary key,
  uid uuid not null references auth.users on delete cascade,
  delta integer not null check (delta <> 0),
  reason text not null check (reason in ('session', 'redeem', 'refund', 'adjust')),
  ref text,
  at bigint not null default public.now_ms()
);
create index if not exists point_ledger_uid_idx on public.point_ledger (uid);

create table if not exists public.session_confirmations (
  id text primary key default gen_random_uuid()::text,
  -- set null (not cascade) so deleting and re-logging a session can't reset the daily caps
  session_id text unique references public.sessions on delete set null,
  uid uuid not null references auth.users on delete cascade,
  confirmer_uid uuid references auth.users on delete set null,
  gym_id text,
  day date not null,
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'declined', 'expired')),
  points integer not null default 0,
  note text not null default '',
  summary jsonb not null default '{}',
  requested_at bigint not null default public.now_ms(),
  decided_at bigint,
  decided_by uuid references auth.users on delete set null,
  check (confirmer_uid is distinct from uid)
);
create index if not exists session_confirmations_uid_idx on public.session_confirmations (uid, day);
create index if not exists session_confirmations_confirmer_idx on public.session_confirmations (confirmer_uid, status);
create index if not exists session_confirmations_gym_idx on public.session_confirmations (gym_id, status);

create table if not exists public.reward_items (
  id text primary key default gen_random_uuid()::text,
  kind text not null check (kind in ('badge', 'featured', 'perk')),
  gym_id text,
  title text not null check (char_length(title) between 2 and 60),
  description text not null default '' check (char_length(description) <= 280),
  cost integer not null check (cost between 10 and 100000),
  days integer check (days between 1 and 90),
  stock integer check (stock >= 0),
  icon text not null default '',
  active boolean not null default true,
  created_by uuid references auth.users on delete set null,
  created_at bigint not null default public.now_ms(),
  check ((kind = 'perk') = (gym_id is not null))
);
create index if not exists reward_items_gym_idx on public.reward_items (gym_id);

create table if not exists public.redemptions (
  id text primary key default gen_random_uuid()::text,
  uid uuid not null references auth.users on delete cascade,
  item_id text not null references public.reward_items on delete restrict,
  kind text not null,
  gym_id text,
  title text not null,
  cost integer not null,
  code text unique,
  status text not null default 'issued' check (status in ('issued', 'used', 'expired')),
  starts_at bigint not null default public.now_ms(),
  expires_at bigint,
  used_at bigint,
  used_by uuid references auth.users on delete set null,
  at bigint not null default public.now_ms()
);
create index if not exists redemptions_uid_idx on public.redemptions (uid);
create index if not exists redemptions_gym_idx on public.redemptions (gym_id);

-- Platform catalog
insert into public.reward_items (id, kind, title, description, cost, days, icon) values
  ('badge-mat-rat', 'badge', 'Mat Rat', 'You keep showing up.', 50, null, '🐀'),
  ('badge-open-mat', 'badge', 'Open Mat Regular', 'Never misses open mat.', 150, null, '🥋'),
  ('badge-iron-lungs', 'badge', 'Iron Lungs', 'Still rolling when everyone else is sitting out.', 300, null, '🫁'),
  ('featured-7', 'featured', 'Featured profile · 7 days', 'Show up first in nearby members’ Discover deck for a week.', 200, 7, '⭐')
on conflict (id) do update set title = excluded.title, description = excluded.description, cost = excluded.cost, days = excluded.days, icon = excluded.icon;

-- Helpers ----------------------------------------------------------------------

create or replace function public.points_balance(p_uid uuid) returns integer
language sql stable security definer set search_path = public as $$
  select coalesce(sum(delta), 0)::int from point_ledger where uid = p_uid
$$;
revoke execute on function public.points_balance(uuid) from public, anon, authenticated;

create or replace function public.lock_points(p_uid uuid) returns void
language sql as $$ select pg_advisory_xact_lock(hashtext('points:' || p_uid::text)) $$;
revoke execute on function public.lock_points(uuid) from public, anon, authenticated;

-- Gym staff for rewards = the approved owner of a claimed directory gym. Instructor roles live in
-- member-editable profiles and user-created gyms aren't verified, so neither can confirm points.
create or replace function public.rewards_gym_staff(gid text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from gyms where id = gid and owner_uid = auth.uid() and id ~ '^(osm|ov)-')
$$;

create or replace function public.blocked_pair(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from blocks where (from_uid = a and to_uid = b) or (from_uid = b and to_uid = a))
$$;
revoke execute on function public.blocked_pair(uuid, uuid) from public, anon, authenticated;

-- Members --------------------------------------------------------------------

-- Ask a partner (p_partner) or the session's gym (p_gym) to confirm a logged session.
create or replace function public.request_session_points(p_session_id text, p_partner uuid default null, p_gym text default null)
returns public.session_confirmations
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  s sessions;
  d date;
  mins integer;
  existing session_confirmations;
  out_row session_confirmations;
begin
  if me is null then raise exception 'Sign in to earn points.'; end if;
  if (p_partner is null) = (p_gym is null) then raise exception 'Pick a training partner or your gym to confirm this session.'; end if;
  select * into s from sessions where id = p_session_id and uid = me;
  if not found then raise exception 'Session not found.'; end if;

  begin
    d := (s.data->>'date')::date;
  exception when others then
    raise exception 'This session has no valid date.';
  end;
  if d < current_date - rewards_rule('window_days') or d > current_date + 1 then
    raise exception 'Only sessions from the last % days can earn points.', rewards_rule('window_days');
  end if;
  mins := coalesce(nullif(s.data->>'duration', '')::numeric, 0)::int;
  if mins < rewards_rule('min_minutes') then
    raise exception 'Sessions need to be at least % minutes to earn points.', rewards_rule('min_minutes');
  end if;

  if p_partner is not null then
    if p_partner = me then raise exception 'You can’t confirm your own session.'; end if;
    if not exists (select 1 from profiles where uid = p_partner) then raise exception 'That partner isn’t on Grapplr.'; end if;
    if blocked_pair(me, p_partner) then raise exception 'That partner can’t confirm this session.'; end if;
  else
    if p_gym is distinct from nullif(s.data->>'gymId', '') then raise exception 'Only the gym you trained at can confirm this session.'; end if;
    if not exists (select 1 from gyms where id = p_gym and owner_uid is not null and owner_uid <> me and id ~ '^(osm|ov)-') then
      raise exception 'This gym hasn’t claimed its Grapplr listing yet. Ask a training partner instead.';
    end if;
  end if;

  select * into existing from session_confirmations where session_id = p_session_id for update;
  if found then
    if existing.status = 'confirmed' then raise exception 'This session already earned its points.'; end if;
    if existing.status = 'pending' and existing.requested_at > now_ms() - rewards_rule('window_days')::bigint * 86400000 then
      raise exception 'This session is already waiting on a confirmation.';
    end if;
    update session_confirmations
      set confirmer_uid = p_partner, gym_id = p_gym, day = d, status = 'pending', points = 0, note = '',
          summary = jsonb_build_object('type', s.data->>'type', 'duration', mins, 'gymName', s.data->>'gymName'),
          requested_at = now_ms(), decided_at = null, decided_by = null
      where id = existing.id returning * into out_row;
    return out_row;
  end if;

  insert into session_confirmations (session_id, uid, confirmer_uid, gym_id, day, summary)
  values (p_session_id, me, p_partner, p_gym, d, jsonb_build_object('type', s.data->>'type', 'duration', mins, 'gymName', s.data->>'gymName'))
  returning * into out_row;
  return out_row;
end $$;

-- The partner or gym staff answers a request. Caps decide how many points it earns.
create or replace function public.decide_session_points(p_id text, p_approve boolean)
returns public.session_confirmations
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  r session_confirmations;
  pts integer := rewards_rule('points_per_session');
  why text := '';
begin
  if me is null then raise exception 'Sign in first.'; end if;
  select * into r from session_confirmations where id = p_id for update;
  if not found then raise exception 'Request not found.'; end if;
  if me = r.uid then raise exception 'You can’t confirm your own session.'; end if;
  if not (coalesce(r.confirmer_uid = me, false) or (r.gym_id is not null and rewards_gym_staff(r.gym_id))) then
    raise exception 'This request isn’t yours to confirm.';
  end if;
  if r.status <> 'pending' then raise exception 'This request was already answered.'; end if;
  if r.requested_at < now_ms() - rewards_rule('window_days')::bigint * 86400000 then
    update session_confirmations set status = 'expired', decided_at = now_ms() where id = p_id returning * into r;
    return r;
  end if;

  if not p_approve then
    update session_confirmations set status = 'declined', decided_at = now_ms(), decided_by = me where id = p_id returning * into r;
    return r;
  end if;

  if r.confirmer_uid is not null then
    if blocked_pair(me, r.uid) then raise exception 'This request isn’t yours to confirm.'; end if;
    if (select count(*) from session_confirmations
        where decided_by = me and confirmer_uid = me and status = 'confirmed' and decided_at > now_ms() - 86400000) >= rewards_rule('confirms_per_day') then
      raise exception 'You’ve confirmed % sessions in the last 24 hours. Try again tomorrow.', rewards_rule('confirms_per_day');
    end if;
  end if;

  perform lock_points(r.uid);
  if (select count(*) from session_confirmations where uid = r.uid and day = r.day and status = 'confirmed' and points > 0) >= rewards_rule('daily_sessions') then
    pts := 0; why := 'daily cap';
  elsif r.confirmer_uid is not null and exists (
    select 1 from session_confirmations where uid = r.uid and confirmer_uid = r.confirmer_uid and day = r.day and status = 'confirmed' and points > 0) then
    pts := 0; why := 'same partner today';
  elsif r.confirmer_uid is not null and (
    select count(*) from session_confirmations where uid = r.uid and confirmer_uid = r.confirmer_uid
      and day between r.day - 6 and r.day + 6 and status = 'confirmed' and points > 0) >= rewards_rule('pair_per_week') then
    pts := 0; why := 'same partner this week';
  end if;

  update session_confirmations set status = 'confirmed', points = pts, note = why, decided_at = now_ms(), decided_by = me
    where id = p_id returning * into r;
  if pts > 0 then
    insert into point_ledger (uid, delta, reason, ref) values (r.uid, pts, 'session', r.id);
  end if;
  return r;
end $$;

create or replace function public.my_points() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'balance', coalesce(sum(delta), 0),
    'earned', coalesce(sum(delta) filter (where delta > 0), 0),
    'spent', coalesce(-sum(delta) filter (where delta < 0), 0),
    'todaySessions', (select count(*) from session_confirmations where uid = auth.uid() and day = current_date and status = 'confirmed' and points > 0)
  ) from point_ledger where uid = auth.uid()
$$;

create or replace function public.redeem_reward(p_item text) returns public.redemptions
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  it reward_items;
  bal integer;
  out_row redemptions;
  start_ms bigint := now_ms();
  code_text text;
begin
  if me is null then raise exception 'Sign in first.'; end if;
  select * into it from reward_items where id = p_item and active for update;
  if not found then raise exception 'That reward isn’t available.'; end if;
  perform lock_points(me);

  if it.kind = 'badge' and exists (select 1 from redemptions where uid = me and item_id = it.id) then
    raise exception 'You already have this badge.';
  end if;
  if it.kind = 'perk' then
    if exists (select 1 from redemptions where uid = me and item_id = it.id and status = 'issued' and expires_at > now_ms()) then
      raise exception 'Use your current code for this perk first.';
    end if;
    if it.stock is not null and it.stock <= 0 then raise exception 'This perk is sold out.'; end if;
  end if;

  bal := points_balance(me);
  if bal < it.cost then raise exception 'You need % more points.', it.cost - bal; end if;

  if it.kind = 'featured' then
    select greatest(start_ms, coalesce(max(expires_at), 0)) into start_ms
      from redemptions where uid = me and kind = 'featured' and expires_at > now_ms();
  end if;
  if it.kind = 'perk' then
    loop
      code_text := upper(substr(translate(replace(gen_random_uuid()::text, '-', ''), '01', ''), 1, 6));
      exit when char_length(code_text) = 6 and not exists (select 1 from redemptions where code = code_text);
    end loop;
    update reward_items set stock = stock - 1 where id = it.id and stock is not null;
  end if;

  insert into redemptions (uid, item_id, kind, gym_id, title, cost, code, starts_at, expires_at)
  values (me, it.id, it.kind, it.gym_id, it.title, it.cost, code_text, start_ms,
    case it.kind
      when 'featured' then start_ms + it.days::bigint * 86400000
      when 'perk' then now_ms() + rewards_rule('code_days')::bigint * 86400000
    end)
  returning * into out_row;
  insert into point_ledger (uid, delta, reason, ref) values (me, -it.cost, 'redeem', out_row.id);
  return out_row;
end $$;

-- Members who are featured right now (for the Discover deck).
create or replace function public.featured_members() returns setof uuid
language sql stable security definer set search_path = public as $$
  select distinct uid from redemptions where kind = 'featured' and starts_at <= now_ms() and expires_at > now_ms()
$$;

-- Badges anyone can see on a profile.
create or replace function public.member_badges(p_uid uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'title', i.title, 'icon', i.icon) order by r.at), '[]')
  from redemptions r join reward_items i on i.id = r.item_id
  where r.uid = p_uid and r.kind = 'badge'
$$;

-- Gym staff ------------------------------------------------------------------

create or replace function public.use_redemption(p_code text) returns public.redemptions
language plpgsql security definer set search_path = public as $$
declare r redemptions;
begin
  select * into r from redemptions where code = upper(trim(p_code)) for update;
  if not found or r.gym_id is null or not rewards_gym_staff(r.gym_id) then raise exception 'No code like that for your gym.'; end if;
  if r.uid = auth.uid() then raise exception 'You can’t mark your own code as used.'; end if;
  if r.status = 'used' then raise exception 'That code was already used.'; end if;
  if r.expires_at < now_ms() then
    update redemptions set status = 'expired' where id = r.id;
    raise exception 'That code has expired.';
  end if;
  update redemptions set status = 'used', used_at = now_ms(), used_by = auth.uid() where id = r.id returning * into r;
  return r;
end $$;

grant execute on function public.request_session_points(text, uuid, text) to authenticated;
grant execute on function public.decide_session_points(text, boolean) to authenticated;
grant execute on function public.my_points() to authenticated;
grant execute on function public.redeem_reward(text) to authenticated;
grant execute on function public.featured_members() to authenticated;
grant execute on function public.member_badges(uuid) to authenticated;
grant execute on function public.rewards_gym_staff(text) to authenticated;
grant execute on function public.use_redemption(text) to authenticated;
revoke execute on function public.request_session_points(text, uuid, text) from public, anon;
revoke execute on function public.decide_session_points(text, boolean) from public, anon;
revoke execute on function public.my_points() from public, anon;
revoke execute on function public.redeem_reward(text) from public, anon;
revoke execute on function public.use_redemption(text) from public, anon;

-- Row level security ---------------------------------------------------------

alter table public.point_ledger enable row level security;
alter table public.session_confirmations enable row level security;
alter table public.reward_items enable row level security;
alter table public.redemptions enable row level security;

drop policy if exists "read own points" on public.point_ledger;
create policy "read own points" on public.point_ledger for select to authenticated using (uid = auth.uid());

drop policy if exists "read confirmations" on public.session_confirmations;
create policy "read confirmations" on public.session_confirmations for select to authenticated
  using (uid = auth.uid() or confirmer_uid = auth.uid() or (gym_id is not null and public.rewards_gym_staff(gym_id)));

drop policy if exists "read rewards" on public.reward_items;
create policy "read rewards" on public.reward_items for select using (active or (gym_id is not null and public.rewards_gym_staff(gym_id)));
drop policy if exists "add gym perk" on public.reward_items;
create policy "add gym perk" on public.reward_items for insert to authenticated
  with check (kind = 'perk' and gym_id is not null and public.rewards_gym_staff(gym_id) and created_by = auth.uid());
drop policy if exists "edit gym perk" on public.reward_items;
create policy "edit gym perk" on public.reward_items for update to authenticated
  using (kind = 'perk' and public.rewards_gym_staff(gym_id)) with check (kind = 'perk' and public.rewards_gym_staff(gym_id));

drop policy if exists "read redemptions" on public.redemptions;
create policy "read redemptions" on public.redemptions for select to authenticated
  using (uid = auth.uid() or (gym_id is not null and public.rewards_gym_staff(gym_id)));

-- Users never write points, confirmations or redemptions directly.
revoke insert, update, delete on public.point_ledger, public.session_confirmations, public.redemptions from anon, authenticated;
revoke insert, update, delete on public.reward_items from anon;
revoke update on public.reward_items from authenticated;
grant update (title, description, cost, stock, active) on public.reward_items to authenticated;

-- Realtime --------------------------------------------------------------------

do $$
declare t text;
begin
  foreach t in array array['session_confirmations', 'point_ledger', 'redemptions'] loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- Tidy-ups from the Supabase security advisor.
alter function public.rewards_rule(text) set search_path = public;
alter function public.lock_points(uuid) set search_path = public;
revoke execute on function public.featured_members() from public, anon;
revoke execute on function public.member_badges(uuid) from public, anon;
revoke execute on function public.rewards_gym_staff(text) from public, anon;
