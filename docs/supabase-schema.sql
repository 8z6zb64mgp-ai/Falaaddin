-- Yıldızım — PROPOSED Supabase schema (not applied, not yet verified).
-- Apply it through the Supabase-backed project workflow once the project is
-- connected, then verify every policy with two test users before going live.
-- Column names match src/lib/services/supabase.ts.

-- ---------- Roles (never stored on profiles or in user metadata) ----------
create type public.app_role as enum ('admin', 'editor');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.app_role not null,
  unique (user_id, role)
);
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

-- Users may read their own roles; only the service role can grant or revoke.
create policy "read own roles" on public.user_roles
  for select to authenticated using (user_id = auth.uid());

-- Reusable updated_at maintenance trigger.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------- Profiles ----------
create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 60),
  locale text not null default 'tr' check (locale in ('tr', 'en')),
  birth_date date,
  birth_time time,
  birth_time_unknown boolean not null default false,
  birth_city text not null default '' check (char_length(birth_city) <= 80),
  birth_country text not null default '' check (char_length(birth_country) <= 80),
  birth_lat double precision check (birth_lat between -90 and 90),
  birth_lon double precision check (birth_lon between -180 and 180),
  birth_tz double precision check (birth_tz between -12 and 14),
  ai_memory_enabled boolean not null default true,
  privacy_consent_at timestamptz,
  entertainment_consent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- An unknown birth time must never carry a value.
  constraint birth_time_consistent check (not (birth_time_unknown and birth_time is not null))
);
alter table public.profiles enable row level security;
create policy "own profile select" on public.profiles for select to authenticated using (user_id = auth.uid());
create policy "own profile insert" on public.profiles for insert to authenticated with check (user_id = auth.uid());
create policy "own profile update" on public.profiles for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------- Preferences ----------
create table public.user_preferences (
  user_id uuid primary key references auth.users (id) on delete cascade,
  locale text not null default 'tr' check (locale in ('tr', 'en')),
  notifications jsonb not null default '{}'::jsonb,
  personalization boolean not null default true,
  analytics boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.user_preferences enable row level security;
create policy "own prefs select" on public.user_preferences for select to authenticated using (user_id = auth.uid());
create policy "own prefs insert" on public.user_preferences for insert to authenticated with check (user_id = auth.uid());
create policy "own prefs update" on public.user_preferences for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------- Readings ----------
create table public.readings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  type text not null check (type in ('tarot', 'dream', 'coffee', 'compatibility')),
  locale text not null check (locale in ('tr', 'en')),
  title text not null default '' check (char_length(title) <= 200),
  input jsonb not null default '{}'::jsonb,
  result_text text not null default '' check (char_length(result_text) <= 20000),
  created_at timestamptz not null default now()
);
create index readings_user_created on public.readings (user_id, created_at desc);
create index readings_user_type_created on public.readings (user_id, type, created_at desc);
alter table public.readings enable row level security;
create policy "own readings select" on public.readings for select to authenticated using (user_id = auth.uid());
create policy "own readings insert" on public.readings for insert to authenticated with check (user_id = auth.uid());
create policy "own readings delete" on public.readings for delete to authenticated using (user_id = auth.uid());

-- Helper to count today's UTC readings for the authenticated user (used for free daily limits).
create or replace function public.free_daily_usage_count(_type text)
returns integer
language sql stable security invoker set search_path = public
as $$
  select count(*)::integer
  from public.readings
  where user_id = auth.uid()
    and type = _type
    and created_at >= date_trunc('day', now() at time zone 'utc') at time zone 'utc'
$$;

-- ---------- Journal & Mood Entries ----------
create table public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  entry_date date not null,
  mood text not null check (mood in ('radiant', 'calm', 'neutral', 'reflective', 'anxious', 'low')),
  energy integer not null check (energy between 1 and 5),
  note text not null default '' check (char_length(note) <= 4000),
  tags text[] not null default '{}'::text[],
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index journal_user_date on public.journal_entries (user_id, entry_date desc, created_at desc);
alter table public.journal_entries enable row level security;
create policy "own journal select" on public.journal_entries for select to authenticated using (user_id = auth.uid());
create policy "own journal insert" on public.journal_entries for insert to authenticated with check (user_id = auth.uid());
create policy "own journal update" on public.journal_entries for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own journal delete" on public.journal_entries for delete to authenticated using (user_id = auth.uid());

-- ---------- Yıldızım AI Messages ----------
create table public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  thread_id uuid not null,
  role text not null check (role in ('user', 'assistant')),
  content text not null check (char_length(content) <= 12000),
  created_at timestamptz not null default now()
);
create index ai_messages_user_thread on public.ai_messages (user_id, thread_id, created_at asc);
alter table public.ai_messages enable row level security;
create policy "own ai messages select" on public.ai_messages for select to authenticated using (user_id = auth.uid());
create policy "own ai messages insert" on public.ai_messages for insert to authenticated with check (user_id = auth.uid());
create policy "own ai messages delete" on public.ai_messages for delete to authenticated using (user_id = auth.uid());

-- ---------- Uploaded media ----------
create table public.uploaded_media (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  storage_path text not null,
  kind text not null check (kind in ('coffee_cup')),
  status text not null default 'uploaded'
    check (status in ('uploaded', 'analysis_pending', 'analyzed', 'failed')),
  created_at timestamptz not null default now(),
  constraint path_in_owner_folder check (storage_path like user_id::text || '/%')
);
alter table public.uploaded_media enable row level security;
create policy "own media select" on public.uploaded_media for select to authenticated using (user_id = auth.uid());
create policy "own media insert" on public.uploaded_media for insert to authenticated
  with check (user_id = auth.uid() and status = 'uploaded');
create policy "own media update" on public.uploaded_media for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own media delete" on public.uploaded_media for delete to authenticated using (user_id = auth.uid());

-- ---------- Subscription entitlements (server-written only) ----------
create table public.subscription_entitlements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  platform text not null check (platform in ('ios', 'android')),
  product_id text not null,
  status text not null check (status in ('active', 'grace', 'expired')),
  expires_at timestamptz,
  verified_at timestamptz not null default now(),
  unique (user_id, platform, product_id)
);
alter table public.subscription_entitlements enable row level security;
create policy "own entitlement select" on public.subscription_entitlements
  for select to authenticated using (user_id = auth.uid());

-- ---------- Account deletion requests ----------
create table public.account_deletion_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'processing', 'done')),
  requested_at timestamptz not null default now()
);
alter table public.account_deletion_requests enable row level security;
create policy "own deletion select" on public.account_deletion_requests
  for select to authenticated using (user_id = auth.uid());
create policy "own deletion insert" on public.account_deletion_requests
  for insert to authenticated with check (user_id = auth.uid() and status = 'pending');
create policy "own deletion cancel" on public.account_deletion_requests
  for delete to authenticated using (user_id = auth.uid() and status = 'pending');

-- ---------- Editorial content ----------
create table public.editorial_content (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('daily', 'weekly', 'monthly', 'sky_event')),
  locale text not null check (locale in ('tr', 'en')),
  title text not null,
  body text not null,
  state text not null default 'draft' check (state in ('draft', 'published')),
  updated_at timestamptz not null default now()
);
alter table public.editorial_content enable row level security;
create policy "read published content" on public.editorial_content
  for select to authenticated using (state = 'published' or public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'editor'));
create policy "staff manage content" on public.editorial_content
  for all to authenticated
  using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'editor'))
  with check (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'editor'));

-- ---------- Storage: private bucket "coffee-photos" ----------
create policy "coffee photos: owner read" on storage.objects for select to authenticated
  using (bucket_id = 'coffee-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "coffee photos: owner upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'coffee-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "coffee photos: owner delete" on storage.objects for delete to authenticated
  using (bucket_id = 'coffee-photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------- Automatic updated_at triggers ----------
create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger user_preferences_set_updated_at before update on public.user_preferences
  for each row execute function public.set_updated_at();
create trigger journal_entries_set_updated_at before update on public.journal_entries
  for each row execute function public.set_updated_at();
create trigger editorial_content_set_updated_at before update on public.editorial_content
  for each row execute function public.set_updated_at();

-- ---------- Table privileges ----------
grant select, insert, update on public.profiles, public.user_preferences to authenticated;
grant select, insert, delete on public.readings, public.ai_messages to authenticated;
grant select, insert, update, delete on public.journal_entries, public.uploaded_media to authenticated;
grant select on public.user_roles, public.subscription_entitlements to authenticated;
grant select, insert, delete on public.account_deletion_requests to authenticated;
grant select, insert, update, delete on public.editorial_content to authenticated;
