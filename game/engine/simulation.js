import {createWorld,actors} from '../world/world.js?v=0.5.0';
import {defaults,SIM_STEP} from '../data/config.js?v=0.5.0';
import {releaseAim,HOTBAR_SIZE} from '../data/items.js?v=0.5.0';
import {selectSlot,syncEquipment} from '../items/inventory.js?v=0.5.0';
import {dropSlot,updatePickups} from '../items/ground.js?v=0.5.0';
import {tickKnockdown} from '../characters/actor.js?v=0.5.0';
import {moveActor} from '../characters/movement.js?v=0.5.0';
import {botIntent} from '../ai/bot.js?v=0.5.0';
import {attack,updateCombat,interact,resolveTackles,startReload,hitActor,damageObject} from '../combat/combat.js?v=0.5.0';
import {updateProps} from '../physics/props.js?v=0.5.0';
import {placeSelected} from '../building/placement.js?v=0.5.0';
import {resolveBodies} from '../physics/bodies.js?v=0.5.0';
export const STEP=SIM_STEP;
export function createGame(config={},level){return {config:{...defaults,...config},world:createWorld(level),tick:0};}
export function loadLevel(game,level){game.world=createWorld(level);game.tick=0;}
export function resetGame(game){loadLevel(game,game.world.level);}
export function step(game,input={},dt=STEP){
  const w=game.world,cfg=game.config,a=w.player;
  updateProps(w,cfg,dt,hitActor,damageObject);
  for(const r of w.resources)r.flash=Math.max(0,r.flash-dt);
  const previous=new Map(actors(w).map(b=>[b.id,b.x]));
  if(Number.isInteger(input.slot))selectSlot(a,input.slot);
  else if(input.weapon){const i=a.inventory.slots.slice(0,HOTBAR_SIZE).findIndex(s=>s?.id===input.weapon);if(i>=0)selectSlot(a,i);}
  syncEquipment(a);
  // Building inputs must never attack, fire, or reload an equipped weapon.
  if(w.build)input={...input,aim:null,aiming:false,fire:false,attack:false,reload:false};
  moveActor(a,input,w,cfg,dt);
  const intents=[];
  for(const b of w.bots){const intent=botIntent(b,w);intents.push([b,intent]);moveActor(b,intent,w,cfg,dt);}
  for(const d of w.dummies){
    // A displaced dummy can land after an interrupted carry, then anchors.
    if(!d.ground&&!d.carriedBy)moveActor(d,{},w,cfg,dt);
    else if(!d.carriedBy){tickKnockdown(d,dt);d.flash=Math.max(0,d.flash-dt);d.impact=Math.max(0,d.impact-dt);}
  }
  resolveTackles(w,cfg,previous,dt);resolveBodies(w);
  if(input.place&&w.build)placeSelected(w);
  if(input.reload)startReload(a,w);
  if(input.dropItem)dropSlot(w,a.inventory.selected);
  if(releaseAim(a.weapon)?input.fire:input.attack)attack(a,w,cfg);
  if(input.interact)interact(w);
  for(const [b,intent] of intents)if(intent.attack)attack(b,w,cfg);
  updateCombat(w,cfg,dt);updatePickups(w,dt,cfg.gravity);w.time+=dt;game.tick++;
}
