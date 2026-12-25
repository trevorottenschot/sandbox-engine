import {items} from '../data/items.js?v=0.5.0';
import {addItem,syncEquipment,takeSlot} from './inventory.js?v=0.5.0';
import {propSurfaces} from '../world/objects.js?v=0.5.0';
import {segmentBox} from '../physics/collision.js?v=0.5.0';
export function addPickup(w,stack,x,y,spawned=false){
  if(!stack||!items[stack.id])return null;
  const item={id:'item-'+w.nextEntityId++,stack:{...stack},x,y,vy:0,spawned};w.pickups.push(item);return item;
}
export function collectNearby(w){
  const a=w.player,fromY=a.y-18;
  const found=w.pickups.filter(p=>Math.abs(p.x-a.x)<90&&Math.abs(p.y-a.y)<70&&
    !w.platforms.some(q=>q.kind==='solid'&&segmentBox(a.x,fromY,p.x,p.y-8,q)<1))
    .sort((x,y)=>Math.hypot(x.x-a.x,x.y-a.y)-Math.hypot(y.x-a.x,y.y-a.y))[0];
  if(!found)return null;
  const count=found.stack.count,remaining=addItem(a.inventory,found.stack);
  if(remaining)found.stack.count=remaining;else w.pickups=w.pickups.filter(p=>p!==found);
  syncEquipment(a);return {id:found.stack.id,count:count-remaining,full:remaining>0};
}
export function dropSlot(w,index,count=Infinity){
  const a=w.player;if(a.hp<=0||a.downed||a.carriedBy)return false;
  const stack=takeSlot(a.inventory,index,count);if(!stack)return false;
  // Drop at the player's feet so the item cannot appear on the other side of a wall.
  addPickup(w,stack,a.x,a.y-6);syncEquipment(a,index===a.inventory.selected);return true;
}
export function updatePickups(w,dt,gravity){
  for(const p of w.pickups){
    const old=p.y;p.vy+=gravity*dt;let next=old+p.vy*dt;
    const surface=[...w.platforms,...propSurfaces(w)].filter(q=>p.x>=q.x&&p.x<=q.x+q.w&&old<=q.y+.01&&next>=q.y).sort((a,b)=>a.y-b.y)[0];
    if(surface){next=surface.y;p.vy=0;}p.y=next;
  }
  w.pickups=w.pickups.filter(p=>p.y<w.level.height+150);
}
