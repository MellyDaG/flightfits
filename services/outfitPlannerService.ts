import AsyncStorage from '@react-native-async-storage/async-storage';
import type { PlannedOutfit, PlannedOutfitInput } from '../types/outfitPlanner';
import { bestEffort, deleteCloudRow, getAuthenticatedUserId, mergeById, pullCloudData, upsertCloudRows } from './cloudSyncService';
const STORAGE_KEY='flightfits.plannedOutfits';
const createId=()=>`outfit-${Date.now()}-${Math.random().toString(36).slice(2,9)}`;
async function readLocal():Promise<PlannedOutfit[]>{try{const raw=await AsyncStorage.getItem(STORAGE_KEY);const p=raw?JSON.parse(raw):[];return Array.isArray(p)?p:[]}catch{return[]}}
async function writeLocal(v:PlannedOutfit[]){await AsyncStorage.setItem(STORAGE_KEY,JSON.stringify(v))}
async function push(o:PlannedOutfit){const userId=await getAuthenticatedUserId();if(!userId)return;await upsertCloudRows('outfits',[{id:o.id,user_id:userId,trip_id:o.tripId??null,name:o.name,closet_item_ids:o.closetItemIds,data:o,updated_at:o.updatedAt}])}
export async function getPlannedOutfits(tripId?:string){const local=await readLocal();let all=local;try{all=mergeById(local,await pullCloudData<PlannedOutfit>('outfits'),x=>x.id);await writeLocal(all)}catch{}const f=tripId?all.filter(x=>x.tripId===tripId):all;return f.sort((a,b)=>a.date&&b.date?a.date.localeCompare(b.date):a.date?-1:b.date?1:b.createdAt.localeCompare(a.createdAt))}
export async function getPlannedOutfit(id:string){return(await getPlannedOutfits()).find(x=>x.id===id)??null}
export async function createPlannedOutfit(input:PlannedOutfitInput){const now=new Date().toISOString();const o:PlannedOutfit={id:createId(),tripId:input.tripId,name:input.name.trim(),date:input.date,occasion:input.occasion,closetItemIds:input.closetItemIds,notes:input.notes?.trim()||undefined,favorite:input.favorite??false,createdAt:now,updatedAt:now};await writeLocal([o,...await readLocal()]);await bestEffort(()=>push(o));return o}
export async function updatePlannedOutfit(id:string,input:PlannedOutfitInput){const all=await readLocal();const ex=all.find(x=>x.id===id);if(!ex)throw new Error('Outfit not found.');const o:PlannedOutfit={...ex,...input,id,name:input.name.trim(),notes:input.notes?.trim()||undefined,updatedAt:new Date().toISOString()};await writeLocal(all.map(x=>x.id===id?o:x));await bestEffort(()=>push(o));return o}
export async function deletePlannedOutfit(id:string){await writeLocal((await readLocal()).filter(x=>x.id!==id));await bestEffort(()=>deleteCloudRow('outfits',id))}
export async function toggleOutfitFavorite(id:string){const all=await readLocal();const ex=all.find(x=>x.id===id);if(!ex)return;const o={...ex,favorite:!ex.favorite,updatedAt:new Date().toISOString()};await writeLocal(all.map(x=>x.id===id?o:x));await bestEffort(()=>push(o))}
