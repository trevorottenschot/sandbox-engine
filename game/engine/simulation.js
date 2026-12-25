import {createWorld,actors} from '../world/world.js?v=0.3.6';
import {defaults,slots,weapons} from '../data/config.js?v=0.3.6';
import {tickKnockdown} from '../characters/actor.js?v=0.3.6';
import {moveActor} from '../characters/movement.js?v=0.3.6';
import {botIntent} from '../ai/bot.js?v=0.3.6';
import {attack,updateCombat,interact,resolveTackles} from '../combat/combat.js?v=0.3.6';
import {resolveBodies} from '../physics/bodies.js?v=0.3.6';
export const STEP=1/60;
export function createGame(config={}){return {config:{...defaults,...config},world:createWorld(),tick:0};}
export function resetGame(game){game.world=createWorld();game.tick=0;}
export function step(game,input={},dt=STEP){
  const w=game.world,cfg=game.config,a=w.player;
  const previous=new Map(actors(w).map(b=>[b.id,b.x]));
  if(slots.includes(input.weapon)&&a.weapon!==input.weapon){a.weapon=input.weapon;a.attack=0;a.strike=null;a.aiming=false;}
  moveActor(a,input,w,cfg,dt);
  const intents=[];
  for(const b of w.bots){const intent=botIntent(b,w);intents.push([b,intent]);moveActor(b,intent,w,cfg,dt);}
  for(const d of w.dummies){
    // A displaced dummy can land after an interrupted carry, then anchors.
    if(!d.ground&&!d.carriedBy)moveActor(d,{},w,cfg,dt);
    else if(!d.carriedBy){tickKnockdown(d,dt);d.flash=Math.max(0,d.flash-dt);d.impact=Math.max(0,d.impact-dt);}
  }
  resolveTackles(w,cfg,previous,dt);resolveBodies(w);
  if(weapons[a.weapon]?.kind==='ranged'?input.fire:input.attack)attack(a,w,cfg);
  if(input.interact)interact(w);
  for(const [b,intent] of intents)if(intent.attack)attack(b,w,cfg);
  updateCombat(w,cfg,dt);w.time+=dt;game.tick++;
}
