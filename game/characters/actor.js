import {createInventory} from '../items/inventory.js?v=0.6.1';
export function createActor(id,x,y,type='player') {
  return {id,type,x,y,vx:0,vy:0,hp:100,stamina:100,face:1,ground:true,
    groundId:'ground',climbing:null,climbCycle:0,crouch:false,roll:0,rollDuration:0,rollDir:1,
    drop:0,attack:0,attackDuration:0,attackKind:null,attackAngle:0,strike:null,cool:0,hitstun:0,flash:0,impact:0,hitDirection:1,
    dive:false,diveTime:0,diveLanded:false,diveDir:1,tackleActive:false,tackled:[],carryTarget:null,carriedBy:null,carryGuarded:false,downed:false,downTime:0,downElapsed:0,downDirection:1,blocking:false,weapon:type==='dummy'?null:'sword',
    inventory:type==='player'?createInventory():null,reload:0,burst:null,aim:null,aiming:false,run:false,walkCycle:0,profile:0,landing:0,jumpBuffer:0,coyote:.09,staminaDelay:0};
}
export const heightOf = a => a.crouch || a.roll>0 || a.dive || a.downed || a.carriedBy ? 34 : 64;
export const halfWidth = 16;

// A knockdown lasts until landing plus a timed ground recovery. Dummies
// use the same clock without movement physics so they remain anchored.
export function tickKnockdown(a,dt){
  if(!a.downed)return;
  a.downElapsed+=dt;
  if(a.ground){
    a.downTime=Math.max(0,a.downTime-dt);
    if(a.downTime<=1e-8){a.downed=false;a.downTime=0;a.downElapsed=0;}
  }
}
