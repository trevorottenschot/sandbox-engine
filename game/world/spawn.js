import {createActor} from '../characters/actor.js?v=0.6.1';
import {actors} from './world.js?v=0.6.1';
import {objectTypes} from '../data/objects.js?v=0.6.1';
import {createObject,allObjects} from './objects.js?v=0.6.1';
import {items} from '../data/items.js?v=0.6.1';
import {makeStack} from '../items/inventory.js?v=0.6.1';
import {addPickup} from '../items/ground.js?v=0.6.1';
export const spawnOptions=[
  {id:'bot',label:'Training bot',detail:'Fights when Spar is on',icon:'BOT'},
  {id:'dummy',label:'Practice dummy',detail:'Stationary target',icon:'DUMMY'},
  {id:'crate',label:'Wooden crate',detail:'Push, jump onto, hit or break',icon:'BOX'},
  {id:'barrel',label:'Explosive barrel',detail:'Movable; detonates when damaged',icon:'BARREL'},
  {id:'tree',label:'Tree',detail:'Harvest wood using an axe',icon:'TREE'},
  {id:'rock',label:'Stone deposit',detail:'Harvest stone using a pickaxe',icon:'ROCK'},
  ...Object.entries(items).map(([id,item])=>({id,label:item.label+' pickup',detail:'Tap Use nearby to collect',icon:item.icon}))
];
function spot(w,kind){
  const p=w.player,range=kind==='bot'||kind==='dummy'?40:Math.max(24,(objectTypes[kind]?.w??0)/2+4);
  for(const direction of [p.face,-p.face])for(let i=0;i<10;i++){
    const x=p.x+direction*(80+i*53);
    if(x<range||x>w.level.width-range)continue;
    const surfaces=w.platforms.filter(q=>x-range>=q.x&&x+range<=q.x+q.w&&q.y>=p.y-25).sort((a,b)=>a.y-b.y);
    if(!surfaces.length)continue;
    const y=surfaces[0].y;
    const occupied=actors(w).some(a=>a.hp>0&&Math.abs(a.x-x)<range+22&&Math.abs(a.y-y)<64)
      || allObjects(w).some(a=>Math.abs(a.x-x)<range+a.w/2&&Math.abs(a.y-y)<Math.max(a.h,45))
      || w.pickups.some(a=>Math.abs(a.x-x)<range+10&&Math.abs(a.y-y)<30);
    if(!occupied)return {x,y,groundId:surfaces[0].id};
  }
  return null;
}
export function spawnEntity(w,kind){
  if(!spawnOptions.some(o=>o.id===kind))return {ok:false,message:'Unknown object'};
  const count=[...w.bots,...w.dummies,...w.crates,...w.barrels,...w.resources,...w.pickups].filter(o=>o.spawned).length;
  if(count>=24)return {ok:false,message:'Spawn limit reached. Clear spawned objects first.'};
  const pos=spot(w,kind);if(!pos)return {ok:false,message:'Not enough space nearby'};
  const id='spawn-'+w.nextEntityId++;
  if(kind==='bot'||kind==='dummy'){
    const a=createActor(id,pos.x,pos.y,kind);a.groundId=pos.groundId;a.face=-w.player.face;a.spawned=true;
    (kind==='bot'?w.bots:w.dummies).push(a);
  }else if(objectTypes[kind]){const o=createObject(kind,id,pos.x,pos.y,{...pos,spawned:true});(kind==='crate'?w.crates:kind==='barrel'?w.barrels:w.resources).push(o);}
  else if(items[kind])addPickup(w,makeStack(kind,kind==='ammo'?30:kind==='wood'||kind==='stone'?10:kind==='grenade'||kind==='potion'?3:1),pos.x,pos.y,true);
  return {ok:true,message:spawnOptions.find(o=>o.id===kind).label+' spawned'};
}
export function clearSpawned(w){
  for(const key of ['bots','dummies','crates','barrels','resources','pickups'])w[key]=w[key].filter(a=>!a.spawned);
  w.shots=w.shots.filter(s=>!s.owner.startsWith('spawn-'));
}
export function restoreTraining(w){
  for(const a of actors(w)){a.hp=100;a.stamina=100;a.flash=.13;a.hitstun=0;a.impact=0;a.vx=a.vy=0;a.climbing=null;a.strike=null;a.attack=0;a.reload=0;a.burst=null;a.roll=0;a.dive=false;a.blocking=false;a.aiming=false;a.downed=false;a.downTime=0;a.downElapsed=0;a.carriedBy=null;a.carryTarget=null;a.carryGuarded=false;}
}
