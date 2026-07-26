import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ClosetItem, ClosetItemInput } from '../types/closet';
import { bestEffort, deleteCloudRow, getAuthenticatedUserId, mergeById, pullCloudData, upsertCloudRows } from './cloudSyncService';

const STORAGE_KEY = 'flightfits.closet';
const createId = () => `closet-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

async function readLocal(): Promise<ClosetItem[]> {
  try { const raw = await AsyncStorage.getItem(STORAGE_KEY); const parsed = raw ? JSON.parse(raw) : []; return Array.isArray(parsed) ? parsed : []; } catch { return []; }
}
async function writeLocal(items: ClosetItem[]) { await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(items)); }
async function push(item: ClosetItem) {
  const userId = await getAuthenticatedUserId(); if (!userId) return;
  await upsertCloudRows('closet_items', [{ id:item.id,user_id:userId,name:item.name,category:item.category,image_uri:item.imageUri??null,favorite:item.favorite,data:item,updated_at:item.updatedAt }]);
}
export async function getClosetItems(): Promise<ClosetItem[]> {
  const local=await readLocal();
  try { const merged=mergeById(local,await pullCloudData<ClosetItem>('closet_items'),x=>x.id).sort((a,b)=>b.createdAt.localeCompare(a.createdAt)); await writeLocal(merged); return merged; } catch { return local.sort((a,b)=>b.createdAt.localeCompare(a.createdAt)); }
}
export async function getClosetItem(id:string){ return (await getClosetItems()).find(x=>x.id===id)??null; }
export async function createClosetItem(input:ClosetItemInput){ const now=new Date().toISOString(); const item:ClosetItem={id:createId(),name:input.name.trim(),category:input.category,color:input.color.trim(),brand:input.brand?.trim()||undefined,imageUri:input.imageUri,seasons:input.seasons,tags:input.tags,notes:input.notes?.trim()||undefined,favorite:input.favorite??false,createdAt:now,updatedAt:now}; await writeLocal([item,...await readLocal()]); await bestEffort(()=>push(item)); return item; }
export async function updateClosetItem(id:string,input:ClosetItemInput){ const items=await readLocal(); const existing=items.find(x=>x.id===id); if(!existing) throw new Error('Closet item not found.'); const updated:ClosetItem={...existing,...input,id,name:input.name.trim(),color:input.color.trim(),brand:input.brand?.trim()||undefined,notes:input.notes?.trim()||undefined,updatedAt:new Date().toISOString()}; await writeLocal(items.map(x=>x.id===id?updated:x)); await bestEffort(()=>push(updated)); return updated; }
export async function toggleClosetFavorite(id:string){ const items=await readLocal(); const updated=items.find(x=>x.id===id); if(!updated)return; const next={...updated,favorite:!updated.favorite,updatedAt:new Date().toISOString()}; await writeLocal(items.map(x=>x.id===id?next:x)); await bestEffort(()=>push(next)); }
export async function deleteClosetItem(id:string){ await writeLocal((await readLocal()).filter(x=>x.id!==id)); await bestEffort(()=>deleteCloudRow('closet_items',id)); }
