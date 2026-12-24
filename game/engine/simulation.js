import {createWorld} from '../world/world.js';
import {defaults,slots} from '../data/config.js';
import {moveActor} from '../characters/movement.js';
import {botIntent} from '../ai/bot.js';
import {attack,updateCombat,interact} from '../combat/combat.js';
export const STEP=1/60;
export function createGame(config={}){
  return {config:{...defaults,...config},world:createWorld(),tick:0};
}
export function resetGame(game){game.world=createWorld();game.tick=0;}
export function step(game,input={},dt=STEP){
  const w=game.world,cfg=game.config,a=w.player;
  if(slots.includes(input.weapon))a.weapon=input.weapon;
  moveActor(a,input,w,cfg,dt);
  if(input.attack)attack(a,w,cfg);
  if(input.interact)interact(w);
  for(const b of w.bots){
    const intent=botIntent(b,w);moveActor(b,intent,w,cfg,dt);
    if(intent.attack)attack(b,w,cfg);
  }
  for(const d of w.dummies)d.flash=Math.max(0,d.flash-dt);
  updateCombat(w,cfg,dt);w.time+=dt;game.tick++;
}
