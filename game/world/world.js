import {trainingArena} from '../data/arena.js?v=0.4.0';
import {createActor} from '../characters/actor.js?v=0.4.0';
export function createWorld(level=trainingArena) {
  return {
    level, platforms:level.platforms.map(p=>({...p})),
    crates:level.crates.map((c,i)=>({...c,id:'crate-'+i,w:34,h:36,hp:3})),
    player:createActor('player',level.spawn.x,level.spawn.y),
    bots:level.bots.map((b,i)=>createActor('bot-'+i,b.x,b.y,'bot')),
    dummies:level.dummies.map((b,i)=>createActor('dummy-'+i,b.x,b.y,'dummy')),
    shots:[], grenades:[], effects:[], pickups:[], nextEntityId:1, botMode:'idle', time:0
  };
}
export const actors = w => [w.player,...w.bots,...w.dummies];
