import AsyncStorage from '@react-native-async-storage/async-storage';
import { getAuthenticatedUserId } from './cloudSyncService';
import { supabase } from '@/lib/supabase';
const KEY='flightfits.userPreferences';
export type UserPreferences=Record<string,unknown>;
export async function getUserPreferences():Promise<UserPreferences>{
  const local=JSON.parse((await AsyncStorage.getItem(KEY))??'{}') as UserPreferences;
  const userId=await getAuthenticatedUserId(); if(!userId)return local;
  const {data,error}=await supabase.from('user_preferences').select('preferences').eq('user_id',userId).maybeSingle();
  if(error)return local; const merged={...local,...(data?.preferences??{})}; await AsyncStorage.setItem(KEY,JSON.stringify(merged)); return merged;
}
export async function saveUserPreferences(value:UserPreferences):Promise<void>{
  await AsyncStorage.setItem(KEY,JSON.stringify(value)); const userId=await getAuthenticatedUserId(); if(!userId)return;
  const {error}=await supabase.from('user_preferences').upsert({user_id:userId,preferences:value,updated_at:new Date().toISOString()},{onConflict:'user_id'}); if(error)console.warn('Preference sync deferred:',error.message);
}
