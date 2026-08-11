-- ============================================================================
-- Movyza — Supabase schema
-- ----------------------------------------------------------------------------
-- Run this in the Supabase SQL Editor (Project → SQL → New query).
-- It creates the tables, Row-Level-Security policies, and a trigger that
-- mirrors each new auth user into a public `profiles` row.
--
-- After running it you can optionally load the seed catalog with
-- supabase/seed.sql (generated from src/data/seed.js — see README).
-- ============================================================================

-- Needed for gen_random_uuid()
create extension if not exists "pgcrypto";

-- ── PROFILES ────────────────────────────────────────────────────────────────
-- Public-safe mirror of auth.users so the app (and admin panel) can read basic
-- user info under RLS without the service_role key.
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  email       text,
  name        text,
  role        text not null default 'user' check (role in ('user','admin')),
  avatar      text,
  created_at  timestamptz not null default now()
);

-- Auto-create a profile whenever a new auth user signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, name, role, avatar)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email,'@',1)),
    coalesce(new.raw_user_meta_data->>'role', 'user'),
    coalesce(
      new.raw_user_meta_data->>'avatar',
      'https://i.pravatar.cc/150?u=' || new.email
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Helper: is the calling user an admin?
create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  );
$$;

-- ── CONTENT (movies + series in one table, discriminated by `type`) ──────────
create table if not exists public.content (
  id           text primary key,
  type         text not null check (type in ('movie','series')),
  tmdb_id      bigint,                 -- TMDB id for auto-import dedupe & auto-player
  title        text not null,
  tagline      text,
  description  text,
  genres       text[] not null default '{}',
  year         int,
  runtime      int,
  language     text,
  rating       numeric(3,1),
  quality      text,
  maturity     text,
  poster_url   text,
  backdrop_url text,
  trailer_url  text,
  video_url    text,
  download_url text,                  -- external download link (Drive/Dropbox/direct)
  "cast"       jsonb default '[]'::jsonb,
  seasons      jsonb,                 -- series only: [{ season, episodes:[...] }]
  trending     boolean default false,
  featured     boolean default false,
  created_at   timestamptz not null default now()
);

-- Safe migrations for projects created before a column was added.
alter table public.content add column if not exists download_url text;
alter table public.content add column if not exists tmdb_id bigint;

create index if not exists content_type_idx on public.content(type);
create index if not exists content_genres_idx on public.content using gin(genres);
create index if not exists content_title_idx on public.content using gin (to_tsvector('simple', title));
create index if not exists content_tmdb_idx on public.content(tmdb_id);

-- ── SYNC STATE (single row) ──────────────────────────────────────────────────
-- Records the automatic TMDB auto-sync bookkeeping so the admin panel can show
-- "last sync time" and "movies added". Written by the server cron (via the
-- service_role key, which bypasses RLS) and by a logged-in admin's manual
-- "Sync now". Readable by everyone so the admin UI can display it.
create table if not exists public.sync_state (
  id          smallint primary key default 1,
  last_run    timestamptz,
  last_added  int not null default 0,
  total_added int not null default 0,
  updated_at  timestamptz not null default now(),
  constraint sync_state_singleton check (id = 1)
);

-- ── FAVORITES / WATCHLIST ────────────────────────────────────────────────────
create table if not exists public.favorites (
  user_id     uuid not null references auth.users(id) on delete cascade,
  content_id  text not null references public.content(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_id, content_id)
);

-- ── WATCH HISTORY / CONTINUE WATCHING ────────────────────────────────────────
create table if not exists public.watch_history (
  user_id     uuid not null references auth.users(id) on delete cascade,
  content_id  text not null references public.content(id) on delete cascade,
  episode_id  text,
  position    int not null default 0,   -- seconds watched
  duration    int not null default 0,   -- total seconds
  updated_at  timestamptz not null default now(),
  primary key (user_id, content_id)
);

-- ============================================================================
-- ROW LEVEL SECURITY
-- ============================================================================
alter table public.profiles      enable row level security;
alter table public.content       enable row level security;
alter table public.sync_state    enable row level security;
alter table public.favorites     enable row level security;
alter table public.watch_history enable row level security;

-- profiles: anyone authenticated can read basic profiles; users edit only their
-- own row; admins can do anything.
drop policy if exists "profiles read"   on public.profiles;
drop policy if exists "profiles self"    on public.profiles;
drop policy if exists "profiles admin"   on public.profiles;
create policy "profiles read"  on public.profiles for select using (auth.role() = 'authenticated');
create policy "profiles self"  on public.profiles for update using (auth.uid() = id);
create policy "profiles admin" on public.profiles for all    using (public.is_admin()) with check (public.is_admin());

-- content: readable by everyone (public catalog); writable only by admins.
drop policy if exists "content read"  on public.content;
drop policy if exists "content admin" on public.content;
create policy "content read"  on public.content for select using (true);
create policy "content admin" on public.content for all using (public.is_admin()) with check (public.is_admin());

-- sync_state: readable by everyone (admin UI shows last sync); writable by
-- admins. The server cron writes with the service_role key, which bypasses RLS.
drop policy if exists "sync_state read"  on public.sync_state;
drop policy if exists "sync_state admin" on public.sync_state;
create policy "sync_state read"  on public.sync_state for select using (true);
create policy "sync_state admin" on public.sync_state for all using (public.is_admin()) with check (public.is_admin());

-- favorites: each user manages only their own rows.
drop policy if exists "favorites own" on public.favorites;
create policy "favorites own" on public.favorites for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- watch_history: each user manages only their own rows.
drop policy if exists "history own" on public.watch_history;
create policy "history own" on public.watch_history for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============================================================================
-- STORAGE — image uploads (posters, backdrops, cast photos, thumbnails)
-- ----------------------------------------------------------------------------
-- A single public bucket named "media". The admin panel uploads images here and
-- stores the resulting public URL on the content record. No video files are
-- uploaded — those stay as external links.
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do update set public = true;

-- Public read (the catalog images must be visible to everyone).
drop policy if exists "media public read" on storage.objects;
create policy "media public read" on storage.objects
  for select using (bucket_id = 'media');

-- Only signed-in users may upload/replace/delete (the admin panel is behind login).
drop policy if exists "media write" on storage.objects;
create policy "media write" on storage.objects
  for insert with check (bucket_id = 'media' and auth.role() = 'authenticated');

drop policy if exists "media update" on storage.objects;
create policy "media update" on storage.objects
  for update using (bucket_id = 'media' and auth.role() = 'authenticated');

drop policy if exists "media delete" on storage.objects;
create policy "media delete" on storage.objects
  for delete using (bucket_id = 'media' and auth.role() = 'authenticated');

-- ============================================================================
-- To promote your account to admin after signing up, run:
--   update public.profiles set role = 'admin' where email = 'you@example.com';
-- ============================================================================
