import AsyncStorage from '@react-native-async-storage/async-storage';

import { bestEffort, deleteCloudRow, getAuthenticatedUserId, mergeById, pullCloudData, upsertCloudRows } from '@/services/cloudSyncService';
import type { SavedTrip } from '@/types/savedTrip';

const STORAGE_KEY = 'flightfits.trips';

function normalizeTrip(trip: Omit<SavedTrip, 'updatedAt'> & { updatedAt?: string }): SavedTrip {
  return { ...trip, updatedAt: trip.updatedAt ?? trip.createdAt ?? new Date().toISOString() };
}

async function readLocal(): Promise<SavedTrip[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map(normalizeTrip) : [];
  } catch { return []; }
}

async function writeLocal(trips: SavedTrip[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(trips));
}

async function pushTrip(trip: SavedTrip): Promise<void> {
  const userId = await getAuthenticatedUserId();
  if (!userId) return;
  await upsertCloudRows('trips', [{
    id: trip.id, user_id: userId, trip_name: trip.name, destination: trip.destination,
    start_date: trip.startDate, end_date: trip.endDate, travelers: trip.travelers,
    budget: trip.budget ?? null, luggage: trip.luggageType, activities: trip.activities,
    data: trip, updated_at: trip.updatedAt,
  }]);
}

export async function getTrips(): Promise<SavedTrip[]> {
  const local = await readLocal();
  try {
    const cloud = (await pullCloudData<SavedTrip>('trips')).map(normalizeTrip);
    const merged = mergeById(local, cloud, (trip) => trip.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    await writeLocal(merged);
    return merged;
  } catch { return local.sort((a, b) => b.createdAt.localeCompare(a.createdAt)); }
}

export async function getTrip(id: string): Promise<SavedTrip | null> {
  return (await getTrips()).find((trip) => trip.id === id) ?? null;
}

export async function createTrip(input: Omit<SavedTrip, 'updatedAt'>): Promise<SavedTrip> {
  const trip = normalizeTrip(input);
  const local = await readLocal();
  await writeLocal([trip, ...local.filter((item) => item.id !== trip.id)]);
  await bestEffort(() => pushTrip(trip));
  return trip;
}

export async function saveTrip(trip: SavedTrip): Promise<void> {
  const updated = { ...trip, updatedAt: new Date().toISOString() };
  const local = await readLocal();
  await writeLocal(local.map((item) => item.id === updated.id ? updated : item));
  await bestEffort(() => pushTrip(updated));
}

export async function deleteTrip(id: string): Promise<void> {
  await writeLocal((await readLocal()).filter((trip) => trip.id !== id));
  await bestEffort(() => deleteCloudRow('trips', id));
}
