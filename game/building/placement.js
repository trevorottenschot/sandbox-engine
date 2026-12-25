import {structures,BUILD_GRID,BUILD_REACH} from '../data/recipes.js?v=0.4.2';
import {items} from '../data/items.js?v=0.4.2';
import {countItem,removeItem,syncEquipment} from '../items/inventory.js?v=0.4.2';
import {actors} from '../world/world.js?v=0.4.2';
import {allObjects,objectBox} from '../world/objects.js?v=0.4.2';
import {heightOf,halfWidth} from '../characters/actor.js?v=0.4.2';

const overlap=(a,b)=>a.x<b.x+b.w-.01&&a.x+a.w>b.x+.01&&a.y<b.y+b.h-.01&&a.y+a.h>b.y+.01;
const ready=p=>p.hp>0&&!p.downed&&!p.carriedBy&&!p.dive&&p.roll<=0&&p.hitstun<=0;
export function snappedPiece(w,id,target){
  const d=structures[id];if(!d||!target||!Number.isFinite(target.x)||!Number.isFinite(target.y))return null;
  // Snap bottom edge relative to arena floor so walls can meet the ground.
  // The pointer targets the center of a piece, not its top-left corner.
  const base=w.level.platforms.find(p=>p.id==='ground')?.y??w.level.height;
  return {itemId:id,kind:d.kind,material:d.material,w:d.w,h:d.h,
    x:Math.round((target.x-d.w/2)/BUILD_GRID)*BUILD_GRID,
    y:base+Math.round((target.y+d.h/2-base)/BUILD_GRID)*BUILD_GRID-d.h};
}
export function validatePlacement(w,id,target){
  const b=snappedPiece(w,id,target),p=w.player;
  if(!b)return {ok:false,reason:'Select a building piece',piece:null};
  const reject=reason=>({ok:false,reason,piece:b});
  if(!ready(p))return reject('Cannot build right now');
  if(!countItem(p.inventory,id))return reject('No pieces left');
  if(b.x<0||b.x+b.w>w.level.width||b.y<0||b.y+b.h>w.level.height)return reject('Outside the world');
  if(Math.hypot(b.x+b.w/2-p.x,b.y+b.h/2-(p.y-32))>BUILD_REACH)return reject('Too far away');
  if(w.platforms.some(s=>overlap(b,s)))return reject('Terrain or structure in the way');
  if(actors(w).some(a=>a.hp>0&&overlap(b,{x:a.x-halfWidth,y:a.y-heightOf(a),w:2*halfWidth,h:heightOf(a)})))return reject('Character in the way');
  if(allObjects(w).some(o=>overlap(b,objectBox(o))))return reject('Object in the way');
  return {ok:true,reason:'Ready to place',piece:b};
}
export function beginBuild(w,id){
  if(!structures[id]||!countItem(w.player.inventory,id)||!ready(w.player))return false;
  const p=w.player,d=structures[id];p.attack=0;p.strike=null;p.reload=0;p.burst=null;p.aiming=false;p.aim=null;w.build={id,target:{x:p.x+p.face*88,y:p.y-d.h/2},message:''};return true;
}
export function cancelBuild(w){w.build=null;}
export function setBuildTarget(w,target){
  if(w.build&&Number.isFinite(target?.x)&&Number.isFinite(target?.y)){w.build.target={x:target.x,y:target.y};w.build.message='';}
}
export function setBuildDirection(w,v){
  if(!w.build||v.magnitude<.18)return;
  const p=w.player,r=BUILD_REACH-18;
  setBuildTarget(w,{x:p.x+v.x*r,y:p.y-32+v.y*r});
}
export function buildPreview(w){
  return w.build?validatePlacement(w,w.build.id,w.build.target):null;
}
export function placeSelected(w){
  const preview=buildPreview(w);if(!preview?.ok)return preview??{ok:false,reason:'Not building'};
  const id=w.build.id,p=w.player;
  if(removeItem(p.inventory,id,1)!==1)return {ok:false,reason:'No pieces left'};
  syncEquipment(p);
  const piece={...preview.piece,id:'built-'+w.nextEntityId++,built:true};
  w.platforms.push(piece);
  w.build.message=items[id].label+' placed';
  // Stay in build mode for repeated placement; the menu can craft more.
  return {ok:true,piece};
}
