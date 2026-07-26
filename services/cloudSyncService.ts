import AsyncStorage from '@react-native-async-storage/async-storage';

import { supabase } from '@/lib/supabase';

export type CloudTable =
  | 'trips'
  | 'packing_lists'
  | 'closet_items'
  | 'outfits';

type CloudRow = Record<string, unknown>;
type Identifiable = { id: string };

const TRIPS_KEY = 'flightfits.trips';
const PACKING_KEY = 'flightfits.packingLists';
const CLOSET_KEY = 'flightfits.closet';
const OUTFITS_KEY = 'flightfits.plannedOutfits';
const PREFERENCES_KEY = 'flightfits.userPreferences';
const MIGRATION_MARKER_PREFIX = 'flightfits.cloudMigration.v1';

export async function getAuthenticatedUserId(): Promise<string | null> {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  return session?.user.id ?? null;
}

export async function upsertCloudRows(
  table: CloudTable,
  rows: CloudRow[],
): Promise<void> {
  if (rows.length === 0) return;

  const userId = await getAuthenticatedUserId();
  if (!userId) return;

  const ownedRows = rows.map((row) => ({
    ...row,
    user_id: userId,
  }));

  const { error } = await supabase
    .from(table)
    .upsert(ownedRows, { onConflict: 'id' });

  if (error) throw new Error(error.message);
}

export async function pullCloudData<T>(table: CloudTable): Promise<T[]> {
  const userId = await getAuthenticatedUserId();
  if (!userId) return [];

  const { data, error } = await supabase
    .from(table)
    .select('data')
    .eq('user_id', userId);

  if (error) throw new Error(error.message);

  return (data ?? [])
    .map((row) => row.data as T | null)
    .filter((value): value is T => value !== null && value !== undefined);
}

export async function deleteCloudRow(
  table: CloudTable,
  id: string,
): Promise<void> {
  const userId = await getAuthenticatedUserId();
  if (!userId) return;

  const { error } = await supabase
    .from(table)
    .delete()
    .eq('id', id)
    .eq('user_id', userId);

  if (error) throw new Error(error.message);
}

export async function bestEffort(operation: () => Promise<void>): Promise<void> {
  try {
    await operation();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.warn(`Cloud sync deferred: ${message}`);
  }
}

export function mergeById<T>(
  local: T[],
  cloud: T[],
  getId: (item: T) => string,
): T[] {
  const merged = new Map<string, T>();

  for (const item of local) merged.set(getId(item), item);
  for (const item of cloud) merged.set(getId(item), item);

  return [...merged.values()];
}

function parseArray<T>(raw: string | null): T[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function parseObject<T extends object>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as T)
      : null;
  } catch {
    return null;
  }
}

function stringValue(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function updatedAt(value: CloudRow): string {
  return stringValue(value.updatedAt, stringValue(value.createdAt, new Date().toISOString()));
}

async function migrateTrips(raw: string | null): Promise<void> {
  const trips = parseArray<CloudRow & Identifiable>(raw);
  await upsertCloudRows(
    'trips',
    trips.map((trip) => ({
      id: trip.id,
      trip_name: stringValue(trip.name, 'Untitled trip'),
      destination: stringValue(trip.destination, 'Unknown destination'),
      start_date: trip.startDate ?? null,
      end_date: trip.endDate ?? null,
      travelers: trip.travelers ?? 1,
      budget: trip.budget ?? null,
      luggage: trip.luggageType ?? trip.luggage ?? null,
      activities: trip.activities ?? [],
      status: trip.status ?? null,
      data: trip,
      updated_at: updatedAt(trip),
    })),
  );
}

async function migratePackingLists(raw: string | null): Promise<void> {
  const lists = parseObject<Record<string, CloudRow>>(raw) ?? {};
  await upsertCloudRows(
    'packing_lists',
    Object.values(lists).map((list) => {
      const tripId = stringValue(list.tripId);
      return {
        id: `packing-${tripId}`,
        trip_id: tripId,
        items: list.items ?? [],
        data: list,
        updated_at: updatedAt(list),
      };
    }).filter((row) => row.trip_id.length > 0),
  );
}

async function migrateCloset(raw: string | null): Promise<void> {
  const items = parseArray<CloudRow & Identifiable>(raw);
  await upsertCloudRows(
    'closet_items',
    items.map((item) => ({
      id: item.id,
      name: stringValue(item.name, 'Closet item'),
      category: item.category ?? null,
      image_uri: item.imageUri ?? null,
      favorite: item.favorite === true,
      data: item,
      updated_at: updatedAt(item),
    })),
  );
}

async function migrateOutfits(raw: string | null): Promise<void> {
  const outfits = parseArray<CloudRow & Identifiable>(raw);
  await upsertCloudRows(
    'outfits',
    outfits.map((outfit) => ({
      id: outfit.id,
      trip_id: outfit.tripId ?? null,
      name: stringValue(outfit.name, 'Untitled outfit'),
      closet_item_ids: outfit.closetItemIds ?? [],
      data: outfit,
      updated_at: updatedAt(outfit),
    })),
  );
}

async function migratePreferences(raw: string | null, userId: string): Promise<void> {
  const preferences = parseObject<Record<string, unknown>>(raw);
  if (!preferences) return;

  const { error } = await supabase.from('user_preferences').upsert(
    {
      user_id: userId,
      preferences,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' },
  );

  if (error) throw new Error(error.message);
}

export async function migrateGuestDataToCloud(): Promise<void> {
  const userId = await getAuthenticatedUserId();
  if (!userId) return;

  const markerKey = `${MIGRATION_MARKER_PREFIX}.${userId}`;
  if ((await AsyncStorage.getItem(markerKey)) === 'complete') return;

  try {
    const entries = await AsyncStorage.multiGet([
      TRIPS_KEY,
      PACKING_KEY,
      CLOSET_KEY,
      OUTFITS_KEY,
      PREFERENCES_KEY,
    ]);
    const values = new Map(entries);

    await migrateTrips(values.get(TRIPS_KEY) ?? null);
    await migratePackingLists(values.get(PACKING_KEY) ?? null);
    await migrateCloset(values.get(CLOSET_KEY) ?? null);
    await migrateOutfits(values.get(OUTFITS_KEY) ?? null);
    await migratePreferences(values.get(PREFERENCES_KEY) ?? null, userId);

    await AsyncStorage.setItem(markerKey, 'complete');
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.warn(`Guest data migration deferred: ${message}`);
  }
}
