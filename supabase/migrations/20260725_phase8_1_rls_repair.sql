-- FlightFits Phase 8.1 RLS policy repair.
-- Run in Supabase Dashboard -> SQL Editor after the Phase 8 schema migration.

alter table public.trips enable row level security;
alter table public.packing_lists enable row level security;
alter table public.closet_items enable row level security;
alter table public.outfits enable row level security;
alter table public.user_preferences enable row level security;

drop policy if exists "Users manage own trips" on public.trips;
create policy "Users manage own trips"
on public.trips for all to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

drop policy if exists "Users manage own packing lists" on public.packing_lists;
create policy "Users manage own packing lists"
on public.packing_lists for all to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

drop policy if exists "Users manage own closet items" on public.closet_items;
create policy "Users manage own closet items"
on public.closet_items for all to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

drop policy if exists "Users manage own outfits" on public.outfits;
create policy "Users manage own outfits"
on public.outfits for all to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

drop policy if exists "Users manage own preferences" on public.user_preferences;
create policy "Users manage own preferences"
on public.user_preferences for all to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);
