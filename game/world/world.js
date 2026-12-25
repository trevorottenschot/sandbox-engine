import {createObject} from './objects.js?v=0.6.1';
import {trainingArena} from '../data/arena.js?v=0.6.1';
import {createActor} from '../characters/actor.js?v=0.6.1';
export function createWorld(level=trainingArena) {
  level=JSON.parse(JSON.stringify(level));
  const actor=(id,pos,type)=>{
    const a=createActor(id,pos.x,pos.y,type);
    const ground=level.platforms.find(p=>Math.abs(p.y-pos.y)<.05&&pos.x+16>p.x&&pos.x-16<p.x+p.w);
    a.ground=!!ground;a.groundId=ground?.id??null;a.coyote=ground ? .09 : 0;
    return a;
  };
  return {
    level, ladders:(level.ladders??[]).map(p=>({...p})), platforms:level.platforms.map(p=>({...p})),
    crates:(level.crates??[]).map((c,i)=>createObject('crate','crate-'+i,c.x,c.y,c)),
    barrels:(level.barrels??[]).map((c,i)=>createObject('barrel','barrel-'+i,c.x,c.y,c)),
    resources:(level.resources??[]).map((c,i)=>createObject(c.type,'resource-'+i,c.x,c.y,c)),
    player:actor('player',level.spawn,'player'),
    bots:(level.bots??[]).map((b,i)=>actor('bot-'+i,b,'bot')),
    dummies:(level.dummies??[]).map((b,i)=>actor('dummy-'+i,b,'dummy')),
    build:null, shots:[], grenades:[], blasts:[], effects:[], pickups:[], nextEntityId:1, botMode:'idle', time:0
  };
}
export const actors = w => [w.player,...(w.contestants??[]),...w.bots,...w.dummies];
// Training bots retain the original player-vs-bot relationship. Arcade entrants
// all use the same player actor type and may be rivals or teammates.
export const canFight=(a,b,w)=>a!==b&&b.hp>0&&(w.match?(!['race','crystals'].includes(w.match.mode)&&(w.match.mode!=='flags'||a.team!==b.team)):(a.type==='player'?b.type!=='player':b.type==='player'));
