import {createObject} from './objects.js?v=0.4.4';
import {trainingArena} from '../data/arena.js?v=0.4.4';
import {createActor} from '../characters/actor.js?v=0.4.4';
export function createWorld(level=trainingArena) {
  return {
    level, platforms:level.platforms.map(p=>({...p})),
    crates:(level.crates??[]).map((c,i)=>createObject('crate','crate-'+i,c.x,c.y,c)),
    barrels:(level.barrels??[]).map((c,i)=>createObject('barrel','barrel-'+i,c.x,c.y,c)),
    resources:(level.resources??[]).map((c,i)=>createObject(c.type,'resource-'+i,c.x,c.y,c)),
    player:createActor('player',level.spawn.x,level.spawn.y),
    bots:level.bots.map((b,i)=>createActor('bot-'+i,b.x,b.y,'bot')),
    dummies:level.dummies.map((b,i)=>createActor('dummy-'+i,b.x,b.y,'dummy')),
    build:null, shots:[], grenades:[], blasts:[], effects:[], pickups:[], nextEntityId:1, botMode:'idle', time:0
  };
}
export const actors = w => [w.player,...w.bots,...w.dummies];
