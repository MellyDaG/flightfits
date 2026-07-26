-- FlightFits Phase 8 cloud-sync schema. Safe to run more than once.
create extension if not exists pgcrypto;

create table if not exists public.trips (
  id text primary key, user_id uuid not null references auth.users(id) on delete cascade,
  trip_name text not null, destination text not null, start_date text, end_date text,
  travelers jsonb not null default '1'::jsonb, budget jsonb, luggage jsonb,
  activities jsonb not null default '[]'::jsonb, status text,
  data jsonb not null default '{}'::jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.packing_lists (
  id text primary key, user_id uuid not null references auth.users(id) on delete cascade,
  trip_id text, items jsonb not null default '[]'::jsonb, data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.closet_items (
  id text primary key, user_id uuid not null references auth.users(id) on delete cascade,
  name text not null, category text, image_uri text, favorite boolean not null default false,
  data jsonb not null default '{}'::jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.outfits (
  id text primary key, user_id uuid not null references auth.users(id) on delete cascade,
  trip_id text, name text not null, closet_item_ids jsonb not null default '[]'::jsonb,
  data jsonb not null default '{}'::jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  preferences jsonb not null default '{}'::jsonb, updated_at timestamptz not null default now()
);

alter table public.trips enable row level security;
alter table public.packing_lists enable row level security;
alter table public.closet_items enable row level security;
alter table public.outfits enable row level security;
alter table public.user_preferences enable row level security;

drop policy if exists "Users manage own trips" on public.trips;
create policy "Users manage own trips" on public.trips for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Users manage own packing lists" on public.packing_lists;
create policy "Users manage own packing lists" on public.packing_lists for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Users manage own closet items" on public.closet_items;
create policy "Users manage own closet items" on public.closet_items for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Users manage own outfits" on public.outfits;
create policy "Users manage own outfits" on public.outfits for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Users manage own preferences" on public.user_preferences;
create policy "Users manage own preferences" on public.user_preferences for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index if not exists trips_user_id_idx on public.trips(user_id);
create index if not exists packing_lists_user_id_idx on public.packing_lists(user_id);
create index if not exists closet_items_user_id_idx on public.closet_items(user_id);
create index if not exists outfits_user_id_idx on public.outfits(user_id);
