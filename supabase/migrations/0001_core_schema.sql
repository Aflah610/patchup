-- Patch Up Yourself — core schema (Phase 1 launch)
-- Target: Supabase Postgres. Relies on auth.users and auth.uid().
--
-- Access model
--  * The Next.js server connects with a privileged role (DATABASE_URL) and
--    always scopes queries by the authenticated user id.
--  * Row Level Security is enabled on EVERY table as defence in depth, so the
--    public anon/authenticated keys can never read another user's rows, and
--    can never read secrets (user_keys), payments internals or audit logs.
--  * Sensitive free text is stored only as application-encrypted ciphertext
--    (*_enc columns). See docs/SECURITY.md.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- profiles
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now()
);
create index profiles_email_idx on public.profiles (lower(email));

-- Wrapped per-user data-encryption keys. Never exposed to clients.
create table public.user_keys (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  wrapped_key text not null,
  kek_version int not null default 1,
  created_at timestamptz not null default now()
);

create table public.preferences (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table public.notification_preferences (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  enabled boolean not null default false,
  reminder_time text check (reminder_time is null or reminder_time ~ '^[0-2][0-9]:[0-5][0-9]$'),
  timezone text,
  quiet_hours boolean not null default true,
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------- content
create table public.journeys (
  id text primary key,
  title text not null,
  total_days int not null check (total_days > 0)
);

create table public.journey_days (
  journey_id text not null references public.journeys (id) on delete cascade,
  day int not null check (day between 1 and 365),
  week int not null,
  title text not null,
  is_free boolean not null default false,
  primary key (journey_id, day)
);

create table public.content_versions (
  id uuid primary key default gen_random_uuid(),
  version text not null unique,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  notes text not null default '',
  overrides jsonb not null default '{}'::jsonb,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  published_at timestamptz
);
create unique index content_versions_one_published on public.content_versions ((status)) where status = 'published';

-- Materialised per-day session payloads for a content version (optional CMS storage).
create table public.journey_content (
  content_version_id uuid not null references public.content_versions (id) on delete cascade,
  journey_id text not null references public.journeys (id) on delete cascade,
  day int not null,
  payload jsonb not null,
  primary key (content_version_id, journey_id, day)
);

-- ------------------------------------------------------------ user journey
create table public.user_journeys (
  user_id uuid not null references public.profiles (id) on delete cascade,
  journey_id text not null references public.journeys (id),
  started_at timestamptz not null default now(),
  content_version text not null,
  primary key (user_id, journey_id)
);

create table public.day_progress (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day int not null check (day between 1 and 30),
  status text not null check (status in ('in_progress', 'completed')),
  step int not null default 0 check (step between 0 and 10),
  one_minute boolean not null default false,
  content_version text not null,
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, day)
);

create table public.mood_checkins (
  id uuid primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  mood smallint not null check (mood between 1 and 5),
  feelings text[] not null default '{}',
  context text not null check (context in ('checkin', 'day', 'pause', 'night')),
  day int,
  created_at timestamptz not null default now()
);
create index mood_checkins_user_time on public.mood_checkins (user_id, created_at);

create table public.boundary_events (
  id uuid primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null check (type in ('urge_managed', 'contact', 'checked_profile', 'necessary_contact', 'reflection')),
  strategy text,
  note_enc text,
  created_at timestamptz not null default now()
);
create index boundary_events_user_time on public.boundary_events (user_id, created_at);

create table public.personal_goals (
  id uuid primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  text_enc text not null,
  status text not null default 'active' check (status in ('active', 'done')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index personal_goals_user on public.personal_goals (user_id);

create table public.mini_game_states (
  user_id uuid not null references public.profiles (id) on delete cascade,
  game text not null,
  state_enc text not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, game)
);

create table public.mini_game_sessions (
  id uuid primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  game text not null,
  day int,
  completed_at timestamptz not null default now()
);
create index mini_game_sessions_user on public.mini_game_sessions (user_id);
create index mini_game_sessions_game on public.mini_game_sessions (game);

create table public.encrypted_journal_entries (
  id uuid primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('journal', 'reflection', 'thought_park', 'night')),
  day int,
  mood smallint check (mood between 1 and 5),
  body_enc text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index journal_user_time on public.encrypted_journal_entries (user_id, created_at desc);

create table public.unsent_letters (
  id uuid primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('unsent', 'future')),
  recipient_enc text not null,
  body_enc text not null,
  sealed_at timestamptz not null default now(),
  opens_at timestamptz,
  archived boolean not null default false,
  created_at timestamptz not null default now()
);
create index letters_user_time on public.unsent_letters (user_id, created_at desc);

-- ---------------------------------------------------------------- payments
create table public.payment_orders (
  id uuid primary key,
  -- set null on account deletion: payment records are retained for accounting
  user_id uuid references public.profiles (id) on delete set null,
  provider text not null check (provider in ('razorpay', 'sandbox')),
  provider_order_id text not null unique,
  amount_cents int not null check (amount_cents > 0),
  currency text not null,
  status text not null check (status in ('created', 'attempted', 'paid', 'failed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index payment_orders_user on public.payment_orders (user_id, created_at desc);

create table public.payment_transactions (
  id uuid primary key,
  order_id uuid not null references public.payment_orders (id) on delete cascade,
  provider_payment_id text not null,
  kind text not null check (kind in ('payment', 'refund', 'dispute')),
  status text not null,
  amount_cents int not null,
  created_at timestamptz not null default now(),
  unique (provider_payment_id, kind)
);

create table public.webhook_events (
  event_id text primary key,
  type text not null,
  received_at timestamptz not null default now()
);

create table public.entitlements (
  user_id uuid not null references public.profiles (id) on delete cascade,
  product text not null,
  status text not null check (status in ('active', 'revoked')),
  source_order_id uuid references public.payment_orders (id) on delete set null,
  granted_at timestamptz not null default now(),
  revoked_at timestamptz,
  reason text,
  primary key (user_id, product)
);

-- ---------------------------------------------------------------- operations
create table public.audit_events (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  action text not null,
  target_user_id uuid,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_events_time on public.audit_events (created_at desc);

create table public.support_requests (
  id uuid primary key,
  user_id uuid references public.profiles (id) on delete set null,
  kind text not null check (kind in ('access', 'payment', 'deletion', 'safety', 'other')),
  status text not null default 'open' check (status in ('open', 'resolved')),
  message text not null check (char_length(message) <= 2000),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

-- ------------------------------------------------------------- RLS policies
alter table public.profiles enable row level security;
alter table public.user_keys enable row level security;
alter table public.preferences enable row level security;
alter table public.notification_preferences enable row level security;
alter table public.journeys enable row level security;
alter table public.journey_days enable row level security;
alter table public.content_versions enable row level security;
alter table public.journey_content enable row level security;
alter table public.user_journeys enable row level security;
alter table public.day_progress enable row level security;
alter table public.mood_checkins enable row level security;
alter table public.boundary_events enable row level security;
alter table public.personal_goals enable row level security;
alter table public.mini_game_states enable row level security;
alter table public.mini_game_sessions enable row level security;
alter table public.encrypted_journal_entries enable row level security;
alter table public.unsent_letters enable row level security;
alter table public.payment_orders enable row level security;
alter table public.payment_transactions enable row level security;
alter table public.webhook_events enable row level security;
alter table public.entitlements enable row level security;
alter table public.audit_events enable row level security;
alter table public.support_requests enable row level security;

-- Profiles: read own row only. No client updates (role must not be self-assignable).
create policy profiles_select_own on public.profiles for select to authenticated using (id = auth.uid());

-- Owner-only CRUD for personal data tables.
do $$
declare t text;
begin
  foreach t in array array[
    'preferences', 'notification_preferences', 'user_journeys', 'day_progress', 'mood_checkins',
    'boundary_events', 'personal_goals', 'mini_game_states', 'mini_game_sessions',
    'encrypted_journal_entries', 'unsent_letters'
  ] loop
    execute format('create policy %I on public.%I for select to authenticated using (user_id = auth.uid())', t || '_select_own', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (user_id = auth.uid())', t || '_insert_own', t);
    execute format('create policy %I on public.%I for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid())', t || '_update_own', t);
    execute format('create policy %I on public.%I for delete to authenticated using (user_id = auth.uid())', t || '_delete_own', t);
  end loop;
end $$;

-- Read-only for owners: payments state and entitlements are server-controlled.
create policy payment_orders_select_own on public.payment_orders for select to authenticated using (user_id = auth.uid());
create policy entitlements_select_own on public.entitlements for select to authenticated using (user_id = auth.uid());

-- Public catalogue data.
create policy journeys_read on public.journeys for select to anon, authenticated using (true);
create policy journey_days_read on public.journey_days for select to anon, authenticated using (true);
create policy content_versions_read_published on public.content_versions for select to authenticated using (status = 'published');
-- journey_content: no client policy (premium payloads are served only by the entitlement-checked API).

-- Support: users may file a request, and read their own.
create policy support_insert_own on public.support_requests for insert to authenticated with check (user_id = auth.uid());
create policy support_select_own on public.support_requests for select to authenticated using (user_id = auth.uid());

-- No policies at all (=> no client access): user_keys, payment_transactions,
-- webhook_events, audit_events, journey_content.

-- Profiles are created by the server on first sign-in; this trigger also
-- covers sign-ups that never reach the app.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email) on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Seed the journey catalogue.
insert into public.journeys (id, title, total_days) values ('core-30', 'Patch Up Yourself: 30 days', 30);
insert into public.journey_days (journey_id, day, week, title, is_free)
select 'core-30', d, ((d - 1) / 7) + 1 - case when d > 28 then 1 else 0 end, 'Day ' || d, d <= 3
from generate_series(1, 30) d;
