-- DRAFT ONLY. NOT APPLIED. NOT TESTED.
-- Patchup Connect (Phase 2) schema sketch. Kept outside supabase/migrations on purpose.
-- Review with docs/CONNECT_ARCHITECTURE.md before moving into migrations.

create table public.connect_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 40),
  region text not null,
  interests text[] not null default '{}',
  bio text check (char_length(bio) <= 280),
  status text not null default 'active' check (status in ('active','paused','suspended')),
  rules_accepted_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table public.friendship_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  min_age int check (min_age >= 18),
  max_age int,
  regions text[] not null default '{}',
  interests text[] not null default '{}',
  open_to_groups boolean not null default false
);

create table public.blocks (
  blocker_id uuid not null references auth.users(id) on delete cascade,
  blocked_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id)
);

create or replace function public.is_blocked(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.blocks where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a));
$$;

create table public.friendship_requests (
  id uuid primary key default gen_random_uuid(),
  from_user uuid not null references auth.users(id) on delete cascade,
  to_user uuid not null references auth.users(id) on delete cascade,
  note text check (char_length(note) <= 200),
  status text not null default 'pending' check (status in ('pending','accepted','declined','expired')),
  created_at timestamptz not null default now(),
  check (from_user <> to_user),
  unique (from_user, to_user)
);

create table public.friendship_matches (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references auth.users(id) on delete cascade,
  user_b uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  ended_at timestamptz,
  check (user_a < user_b),
  unique (user_a, user_b)
);

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null unique references public.friendship_matches(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  body_ciphertext text not null,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table public.user_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references auth.users(id) on delete set null,
  reported_user_id uuid references auth.users(id) on delete set null,
  message_id uuid references public.messages(id) on delete set null,
  reason text not null check (reason in ('harassment','spam','sexual','self_harm','underage','ex_partner','other')),
  details text check (char_length(details) <= 1000),
  status text not null default 'open' check (status in ('open','reviewing','closed')),
  created_at timestamptz not null default now()
);

create table public.moderation_actions (
  id uuid primary key default gen_random_uuid(),
  report_id uuid references public.user_reports(id) on delete set null,
  moderator_id uuid references auth.users(id) on delete set null,
  action text not null check (action in ('warn','suspend','ban','dismiss')),
  notes text,
  created_at timestamptz not null default now()
);

alter table public.connect_profiles enable row level security;
alter table public.friendship_preferences enable row level security;
alter table public.blocks enable row level security;
alter table public.friendship_requests enable row level security;
alter table public.friendship_matches enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.user_reports enable row level security;
alter table public.moderation_actions enable row level security;

create policy own_profile on public.connect_profiles for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy see_active_unblocked on public.connect_profiles for select
  using (status = 'active' and not public.is_blocked(auth.uid(), user_id));
create policy own_prefs on public.friendship_preferences for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own_blocks on public.blocks for all using (blocker_id = auth.uid()) with check (blocker_id = auth.uid());
create policy req_parties on public.friendship_requests for select using (auth.uid() in (from_user, to_user));
create policy req_send on public.friendship_requests for insert
  with check (from_user = auth.uid() and status = 'pending' and not public.is_blocked(from_user, to_user));
-- Accepting a request and creating the match should go through a security-definer RPC, not direct updates.
create policy match_parties on public.friendship_matches for select using (auth.uid() in (user_a, user_b));
create policy convo_parties on public.conversations for select using (
  exists (select 1 from public.friendship_matches m where m.id = match_id and auth.uid() in (m.user_a, m.user_b) and m.ended_at is null));
-- Messages are written by the server (to encrypt), so clients only read.
create policy msg_read on public.messages for select using (
  exists (select 1 from public.conversations c join public.friendship_matches m on m.id = c.match_id
          where c.id = conversation_id and auth.uid() in (m.user_a, m.user_b)
          and not public.is_blocked(m.user_a, m.user_b)));
create policy report_insert on public.user_reports for insert with check (reporter_id = auth.uid());
-- No client policies on moderation_actions: service role only.
