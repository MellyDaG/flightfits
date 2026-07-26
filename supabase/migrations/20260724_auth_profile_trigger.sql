-- FlightFits Phase 7.5: secure profile creation and RLS repair
-- Run this entire file once in Supabase Dashboard -> SQL Editor.

alter table public.profiles enable row level security;

-- Replace any older profile policy with explicit per-operation policies.
drop policy if exists "Users manage own profile" on public.profiles;
drop policy if exists "Users can read own profile" on public.profiles;
drop policy if exists "Users can update own profile" on public.profiles;
drop policy if exists "Users can insert own profile" on public.profiles;

create policy "Users can read own profile"
on public.profiles
for select
to authenticated
using ((select auth.uid()) = id);

create policy "Users can update own profile"
on public.profiles
for update
to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

create policy "Users can insert own profile"
on public.profiles
for insert
to authenticated
with check ((select auth.uid()) = id);

-- Auth triggers run outside the client request and safely create the matching profile.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, created_at, updated_at)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), split_part(new.email, '@', 1), 'Traveler'),
    now(),
    now()
  )
  on conflict (id) do update
  set display_name = excluded.display_name,
      updated_at = now();

  return new;
end;
$$;

revoke all on function public.handle_new_user() from public;

-- Recreate the trigger so it is deterministic even if an older version exists.
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert or update of raw_user_meta_data, email on auth.users
for each row execute procedure public.handle_new_user();

-- Backfill profiles for users created before this trigger was installed.
insert into public.profiles (id, display_name, created_at, updated_at)
select
  u.id,
  coalesce(nullif(trim(u.raw_user_meta_data ->> 'display_name'), ''), split_part(u.email, '@', 1), 'Traveler'),
  coalesce(u.created_at, now()),
  now()
from auth.users u
on conflict (id) do update
set display_name = excluded.display_name,
    updated_at = now();
