import {createWorld,actors} from '../world/world.js?v=0.6.0';
import {defaults,SIM_STEP} from '../data/config.js?v=0.6.0';
import {releaseAim,HOTBAR_SIZE} from '../data/items.js?v=0.6.0';
import {selectSlot,syncEquipment} from '../items/inventory.js?v=0.6.0';
import {dropSlot,updatePickups} from '../items/ground.js?v=0.6.0';
import {tickKnockdown} from '../characters/actor.js?v=0.6.0';
import {moveActor} from '../characters/movement.js?v=0.6.0';
import {botIntent} from '../ai/bot.js?v=0.6.0';
import {attack,updateCombat,interact,resolveTackles,startReload,hitActor,damageObject} from '../combat/combat.js?v=0.6.0';
import {updateProps} from '../physics/props.js?v=0.6.0';
import {placeSelected} from '../building/placement.js?v=0.6.0';
import {resolveBodies} from '../physics/bodies.js?v=0.6.0';
export const STEP=SIM_STEP;
export function createGame(config={},level){return {config:{...defaults,...config},world:createWorld(level),tick:0};}
export function loadLevel(game,level){game.world=createWorld(level);game.tick=0;}
export function resetGame(game){loadLevel(game,game.world.level);}
// Additional contestants run the exact same input, inventory, movement and
// combat path as the primary player. A host can pass their own input packets.
export function step(game,input={},dt=STEP,otherInputs={}){
  const w=game.world,cfg=game.config;
  updateProps(w,cfg,dt,hitActor,damageObject);
  for(const r of w.resources)r.flash=Math.max(0,r.flash-dt);
  const previous=new Map(actors(w).map(b=>[b.id,b.x]));
  const intents=[];
  for(const [a,raw] of [[w.player,input],...(w.contestants??[]).map(b=>[b,otherInputs[b.id]??{}])]){
    let intent=raw;
    if(Number.isInteger(intent.slot))selectSlot(a,intent.slot);
    else if(intent.weapon){const i=a.inventory.slots.slice(0,HOTBAR_SIZE).findIndex(s=>s?.id===intent.weapon);if(i>=0)selectSlot(a,i);}
    syncEquipment(a);
    if(w.build&&a===w.player)intent={...intent,aim:null,aiming:false,fire:false,attack:false,reload:false};
    moveActor(a,intent,w,cfg,dt);intents.push([a,intent]);
  }
  const botIntents=[];
  for(const b of w.bots){const intent=botIntent(b,w);botIntents.push([b,intent]);moveActor(b,intent,w,cfg,dt);}
  for(const d of w.dummies){
    if(!d.ground&&!d.carriedBy)moveActor(d,{},w,cfg,dt);
    else if(!d.carriedBy){tickKnockdown(d,dt);d.flash=Math.max(0,d.flash-dt);d.impact=Math.max(0,d.impact-dt);}
  }
  resolveTackles(w,cfg,previous,dt);resolveBodies(w);
  for(const [a,intent] of intents){
    if(a===w.player&&intent.place&&w.build)placeSelected(w);
    if(intent.reload)startReload(a,w);
    if(intent.dropItem)dropSlot(w,a.inventory.selected,Infinity,a);
    if(releaseAim(a.weapon)?intent.fire:intent.attack)attack(a,w,cfg);
    if(intent.interact)interact(w,a);
  }
  for(const [b,intent] of botIntents)if(intent.attack)attack(b,w,cfg);
  updateCombat(w,cfg,dt);updatePickups(w,dt,cfg.gravity);w.time+=dt;game.tick++;
}
