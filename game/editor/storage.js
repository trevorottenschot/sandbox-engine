import {MAP_LIMITS,normalizeLevel,copyLevel} from '../world/levels.js?v=0.6.0';
export const STORAGE_KEY='sandbox-engine-maps-v1';
export function readMaps(storage){
  const raw=storage.getItem(STORAGE_KEY);
  if(!raw)return [];
  if(raw.length>MAP_LIMITS.bytes*MAP_LIMITS.saved)throw new Error('Saved maps exceed storage limit');
  const entries=JSON.parse(raw);
  if(!Array.isArray(entries)||entries.length>MAP_LIMITS.saved)throw new Error('Invalid saved-map list');
  const maps=entries.map(normalizeLevel),ids=new Set();
  for(const map of maps){if(ids.has(map.id))throw new Error('Duplicate saved map ID');ids.add(map.id);}
  return maps;
}
export function saveMap(storage,level){
  const map=normalizeLevel(level),maps=readMaps(storage),i=maps.findIndex(m=>m.id===map.id);
  if(i>=0)maps[i]=map;else{if(maps.length>=MAP_LIMITS.saved)throw new Error('Saved map limit reached');maps.push(map);}
  storage.setItem(STORAGE_KEY,JSON.stringify(maps));
  return copyLevel(map);
}

export function deleteMap(storage,id){
  const maps=readMaps(storage),remaining=maps.filter(m=>m.id!==id);
  if(remaining.length===maps.length)return false;
  storage.setItem(STORAGE_KEY,JSON.stringify(remaining));return true;
}
