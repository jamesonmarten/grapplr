-- Grapplr MMA Connect database. Paste into Supabase → SQL Editor → Run. Safe to re-run.
-- Timestamps are epoch milliseconds (bigint) to match the app's Date.now() values.

create or replace function public.now_ms() returns bigint
language sql stable as $$ select (extract(epoch from now()) * 1000)::bigint $$;

-- Tables ---------------------------------------------------------------------

create table if not exists public.profiles (
  uid uuid primary key references auth.users on delete cascade,
  data jsonb not null default '{}',
  updated_at bigint not null default public.now_ms()
);

create table if not exists public.likes (
  from_uid uuid not null references auth.users on delete cascade,
  to_uid uuid not null references auth.users on delete cascade,
  at bigint not null default public.now_ms(),
  primary key (from_uid, to_uid),
  check (from_uid <> to_uid)
);

create table if not exists public.passes (
  uid uuid not null references auth.users on delete cascade,
  target_uid uuid not null,
  primary key (uid, target_uid)
);

create table if not exists public.gyms (
  id text primary key default gen_random_uuid()::text,
  owner_uid uuid references auth.users on delete set null,
  data jsonb not null default '{}',
  created_at bigint not null default public.now_ms()
);

create table if not exists public.events (
  id text primary key default gen_random_uuid()::text,
  host_uid uuid not null references auth.users on delete cascade,
  rsvps uuid[] not null default '{}',
  data jsonb not null default '{}',
  created_at bigint not null default public.now_ms()
);

create table if not exists public.ratings (
  from_uid uuid not null references auth.users on delete cascade,
  to_uid uuid not null references auth.users on delete cascade,
  stars smallint not null check (stars between 1 and 5),
  note text not null default '' check (char_length(note) <= 280),
  at bigint not null default public.now_ms(),
  primary key (from_uid, to_uid),
  check (from_uid <> to_uid)
);

create table if not exists public.blocks (
  from_uid uuid not null references auth.users on delete cascade,
  to_uid uuid not null references auth.users on delete cascade,
  at bigint not null default public.now_ms(),
  primary key (from_uid, to_uid)
);

create table if not exists public.reports (
  id bigint generated always as identity primary key,
  from_uid uuid references auth.users on delete set null,
  to_id text not null,
  reason text not null check (char_length(reason) <= 80),
  details text not null default '' check (char_length(details) <= 1000),
  at bigint not null default public.now_ms()
);

create table if not exists public.sessions (
  id text primary key default gen_random_uuid()::text,
  uid uuid not null references auth.users on delete cascade,
  data jsonb not null default '{}',
  at bigint not null default public.now_ms()
);

create table if not exists public.posts (
  id text primary key default gen_random_uuid()::text,
  uid uuid not null references auth.users on delete cascade,
  text text not null default '' check (char_length(text) <= 1000),
  data jsonb not null default '{}',
  at bigint not null default public.now_ms()
);

create table if not exists public.post_reactions (
  post_id text not null references public.posts on delete cascade,
  uid uuid not null references auth.users on delete cascade,
  primary key (post_id, uid)
);

create table if not exists public.post_comments (
  id text primary key default gen_random_uuid()::text,
  post_id text not null references public.posts on delete cascade,
  uid uuid not null references auth.users on delete cascade,
  text text not null check (char_length(text) between 1 and 500),
  at bigint not null default public.now_ms()
);

create table if not exists public.schedules (
  gym_id text primary key,
  classes jsonb not null default '[]',
  updated_at bigint not null default public.now_ms()
);

create table if not exists public.checkins (
  uid uuid not null references auth.users on delete cascade,
  gym_id text not null,
  day text not null,
  at bigint not null default public.now_ms(),
  primary key (uid, gym_id, day)
);

create table if not exists public.gym_prices (
  id text primary key default gen_random_uuid()::text,
  gym_id text not null,
  uid uuid not null references auth.users on delete cascade,
  drop_in numeric check (drop_in between 0 and 500),
  monthly numeric check (monthly between 0 and 2000),
  open_mat numeric check (open_mat between 0 and 200),
  note text not null default '' check (char_length(note) <= 280),
  at bigint not null default public.now_ms()
);

create table if not exists public.spots (
  id text primary key default gen_random_uuid()::text,
  host_uid uuid not null references auth.users on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  name text not null check (char_length(name) <= 80),
  data jsonb not null default '{}',
  created_at bigint not null default public.now_ms()
);

create table if not exists public.train_requests (
  id text primary key default gen_random_uuid()::text,
  from_uid uuid not null references auth.users on delete cascade,
  host_uid uuid references auth.users on delete set null,
  place_id text not null,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  note text not null default '' check (char_length(note) <= 500),
  data jsonb not null default '{}',
  at bigint not null default public.now_ms()
);
create index if not exists train_requests_place_idx on public.train_requests (place_id);

create table if not exists public.gym_claims (
  id text primary key default gen_random_uuid()::text,
  gym_id text not null check (char_length(gym_id) <= 64),
  uid uuid not null references auth.users on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  name text not null check (char_length(name) <= 80),
  email text not null check (char_length(email) <= 120),
  phone text not null check (char_length(phone) <= 30),
  data jsonb not null default '{}',
  at bigint not null default public.now_ms()
);

create table if not exists public.messages (
  id text primary key default gen_random_uuid()::text,
  thread_id text not null,
  from_uid uuid not null references auth.users on delete cascade,
  text text not null check (char_length(text) between 1 and 2000),
  at bigint not null default public.now_ms()
);
create index if not exists messages_thread_idx on public.messages (thread_id, at);

-- Paid Featured listings ($4.99/mo), written only by the Stripe webhook (service role).
create table if not exists public.featured_gyms (
  stripe_subscription_id text primary key,
  gym_id text not null,
  status text not null,
  current_period_end bigint not null default 0,
  stripe_customer_id text,
  email text,
  updated_at bigint not null default public.now_ms()
);
create index if not exists featured_gyms_gym_idx on public.featured_gyms (gym_id);

-- Helpers --------------------------------------------------------------------

create or replace function public.owns_gym(gid text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from gyms where id = gid and owner_uid = auth.uid())
$$;

create or replace function public.can_edit_schedule(gid text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.owns_gym(gid) or exists (
    select 1 from profiles where uid = auth.uid() and data->>'role' = 'instructor' and data->>'gymId' = gid
  )
$$;

-- Merge-patch the caller's profile (like Firestore setDoc merge).
create or replace function public.save_profile(patch jsonb) returns jsonb
language sql security invoker set search_path = public as $$
  insert into profiles (uid, data) values (auth.uid(), patch - 'uid')
  on conflict (uid) do update set data = profiles.data || excluded.data, updated_at = public.now_ms()
  returning data
$$;

create or replace function public.toggle_rsvp(event_id text, going boolean) returns void
language sql security definer set search_path = public as $$
  update events
  set rsvps = case when going then array(select distinct unnest(rsvps || auth.uid())) else array_remove(rsvps, auth.uid()) end
  where id = event_id and auth.uid() is not null
$$;

-- Number of distinct athletes who asked to train at a gym (shown on unclaimed listings).
create or replace function public.gym_demand(gid text) returns integer
language sql stable security definer set search_path = public as $$
  select count(distinct from_uid)::int from train_requests where place_id = gid
$$;

create or replace function public.delete_my_account() returns void
language sql security definer set search_path = public, auth as $$
  delete from auth.users where id = auth.uid()
$$;

-- Admin only (run in SQL Editor): select approve_gym_claim('<claim id>');
create or replace function public.approve_gym_claim(claim_id text) returns void
language plpgsql security definer set search_path = public as $$
declare c gym_claims;
begin
  select * into c from gym_claims where id = claim_id;
  if not found then raise exception 'Claim % not found', claim_id; end if;
  insert into gyms (id, owner_uid, data) values (c.gym_id, c.uid, jsonb_build_object('claimedAt', public.now_ms()))
  on conflict (id) do update set owner_uid = excluded.owner_uid;
  update gym_claims set status = 'approved' where id = claim_id;
  update gym_claims set status = 'rejected' where gym_id = c.gym_id and id <> claim_id and status = 'pending';
  update train_requests set host_uid = c.uid where place_id = c.gym_id and host_uid is null;
  insert into profiles (uid, data) values (c.uid, '{"role":"instructor"}'::jsonb || jsonb_build_object('gymId', c.gym_id))
  on conflict (uid) do update set data = profiles.data || excluded.data;
  -- Founding gym offer: claims approved before 2027-03-01 get 90 days of Featured placement free.
  if public.now_ms() < 1803859200000 then
    insert into featured_gyms (stripe_subscription_id, gym_id, status, current_period_end, email)
    values ('founding-' || c.gym_id, c.gym_id, 'active', public.now_ms() + 90::bigint * 86400000, c.email)
    on conflict (stripe_subscription_id) do nothing;
  end if;
end $$;

-- Public, minimal Featured status for one gym: whether it is paid, and when any free (founding/comp) period ends.
create or replace function public.featured_info(gid text) returns jsonb
language sql stable security definer set search_path = public as $$
  select case when count(*) = 0 then null else jsonb_build_object(
    'paid', bool_or(stripe_subscription_id !~ '^(founding|comp)-'),
    'freeUntil', max(current_period_end) filter (where stripe_subscription_id ~ '^(founding|comp)-')
  ) end
  from featured_gyms
  where gym_id = gid and status in ('active', 'trialing', 'past_due') and current_period_end > public.now_ms()
$$;
grant execute on function public.featured_info(text) to anon, authenticated;

revoke execute on function public.approve_gym_claim(text) from public, anon, authenticated;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- Row level security ---------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.likes enable row level security;
alter table public.passes enable row level security;
alter table public.gyms enable row level security;
alter table public.events enable row level security;
alter table public.ratings enable row level security;
alter table public.blocks enable row level security;
alter table public.reports enable row level security;
alter table public.sessions enable row level security;
alter table public.posts enable row level security;
alter table public.post_reactions enable row level security;
alter table public.post_comments enable row level security;
alter table public.schedules enable row level security;
alter table public.checkins enable row level security;
alter table public.gym_prices enable row level security;
alter table public.spots enable row level security;
alter table public.train_requests enable row level security;
alter table public.gym_claims enable row level security;
alter table public.messages enable row level security;
alter table public.featured_gyms enable row level security;

do $$
declare p record;
begin
  for p in select policyname, tablename from pg_policies where schemaname = 'public' loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;

create policy "read profiles" on public.profiles for select to authenticated using (true);
create policy "write own profile" on public.profiles for all to authenticated using (uid = auth.uid()) with check (uid = auth.uid());

create policy "read own likes" on public.likes for select to authenticated using (auth.uid() in (from_uid, to_uid));
create policy "like" on public.likes for insert to authenticated with check (from_uid = auth.uid());

create policy "own passes" on public.passes for all to authenticated using (uid = auth.uid()) with check (uid = auth.uid());

create policy "read gyms" on public.gyms for select using (true);
create policy "create gym" on public.gyms for insert to authenticated
  with check (owner_uid = auth.uid() and id !~ '^(osm|ov)-');
create policy "edit own gym" on public.gyms for update to authenticated using (owner_uid = auth.uid()) with check (owner_uid = auth.uid());
create policy "delete own gym" on public.gyms for delete to authenticated using (owner_uid = auth.uid());

create policy "read events" on public.events for select using (true);
create policy "host event" on public.events for insert to authenticated with check (host_uid = auth.uid());
create policy "edit own event" on public.events for update to authenticated using (host_uid = auth.uid()) with check (host_uid = auth.uid());
create policy "delete own event" on public.events for delete to authenticated using (host_uid = auth.uid());

create policy "read ratings" on public.ratings for select to authenticated using (true);
create policy "rate" on public.ratings for insert to authenticated with check (from_uid = auth.uid());
create policy "edit own rating" on public.ratings for update to authenticated using (from_uid = auth.uid()) with check (from_uid = auth.uid());
create policy "delete own rating" on public.ratings for delete to authenticated using (from_uid = auth.uid());

create policy "read own blocks" on public.blocks for select to authenticated using (auth.uid() in (from_uid, to_uid));
create policy "block" on public.blocks for insert to authenticated with check (from_uid = auth.uid());
create policy "unblock" on public.blocks for delete to authenticated using (from_uid = auth.uid());

-- Write-only for users; review in Table Editor.
create policy "report" on public.reports for insert to authenticated with check (from_uid = auth.uid());

create policy "own sessions" on public.sessions for all to authenticated using (uid = auth.uid()) with check (uid = auth.uid());

create policy "read posts" on public.posts for select to authenticated using (true);
create policy "post" on public.posts for insert to authenticated with check (uid = auth.uid());
create policy "edit own post" on public.posts for update to authenticated using (uid = auth.uid()) with check (uid = auth.uid());
create policy "delete own post" on public.posts for delete to authenticated using (uid = auth.uid());

create policy "read reactions" on public.post_reactions for select to authenticated using (true);
create policy "react" on public.post_reactions for insert to authenticated with check (uid = auth.uid());
create policy "unreact" on public.post_reactions for delete to authenticated using (uid = auth.uid());

create policy "read comments" on public.post_comments for select to authenticated using (true);
create policy "comment" on public.post_comments for insert to authenticated with check (uid = auth.uid());
create policy "delete own comment" on public.post_comments for delete to authenticated using (uid = auth.uid());

create policy "read schedules" on public.schedules for select using (true);
create policy "create schedule" on public.schedules for insert to authenticated with check (public.can_edit_schedule(gym_id));
create policy "edit schedule" on public.schedules for update to authenticated
  using (public.can_edit_schedule(gym_id)) with check (public.can_edit_schedule(gym_id));

create policy "read checkins" on public.checkins for select to authenticated using (true);
create policy "check in" on public.checkins for insert to authenticated with check (uid = auth.uid());

create policy "read prices" on public.gym_prices for select using (true);
create policy "report price" on public.gym_prices for insert to authenticated with check (uid = auth.uid());
create policy "delete own price" on public.gym_prices for delete to authenticated using (uid = auth.uid());

-- Spots are moderated: hosts create them pending; approve by setting status in Table Editor.
create policy "read spots" on public.spots for select using (status = 'approved' or host_uid = auth.uid());
create policy "add spot" on public.spots for insert to authenticated with check (host_uid = auth.uid() and status = 'pending');
create policy "edit own spot" on public.spots for update to authenticated using (host_uid = auth.uid()) with check (host_uid = auth.uid());
create policy "delete own spot" on public.spots for delete to authenticated using (host_uid = auth.uid());

create policy "read own requests" on public.train_requests for select to authenticated
  using (from_uid = auth.uid() or host_uid = auth.uid() or public.owns_gym(place_id));
create policy "request" on public.train_requests for insert to authenticated with check (from_uid = auth.uid() and status = 'pending');
create policy "respond" on public.train_requests for update to authenticated
  using (host_uid = auth.uid() or public.owns_gym(place_id))
  with check (status in ('accepted', 'declined'));
create policy "cancel request" on public.train_requests for delete to authenticated using (from_uid = auth.uid());

create policy "read own claims" on public.gym_claims for select to authenticated using (uid = auth.uid());
create policy "claim" on public.gym_claims for insert to authenticated with check (uid = auth.uid() and status = 'pending');

create policy "read thread" on public.messages for select to authenticated
  using (auth.uid()::text = any (string_to_array(thread_id, '_')));
create policy "send" on public.messages for insert to authenticated
  with check (from_uid = auth.uid() and auth.uid()::text = any (string_to_array(thread_id, '_')));

create policy "read featured" on public.featured_gyms for select using (true);

-- Column-level limits: hosts can't approve their own spots; responders can only change status.
revoke update on public.spots from anon, authenticated;
grant update (name, data) on public.spots to authenticated;
revoke update on public.train_requests from anon, authenticated;
grant update (status) on public.train_requests to authenticated;
revoke update on public.gyms from anon, authenticated;
grant update (data) on public.gyms to authenticated;
revoke update on public.events from anon, authenticated;
grant update (data) on public.events to authenticated;
-- Billing details stay private; the app only needs which gyms are featured and until when.
revoke all on public.featured_gyms from anon, authenticated;
grant select (gym_id, status, current_period_end) on public.featured_gyms to anon, authenticated;

-- Realtime --------------------------------------------------------------------

do $$
declare t text;
begin
  foreach t in array array['posts', 'post_reactions', 'post_comments', 'spots', 'train_requests', 'messages'] loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
