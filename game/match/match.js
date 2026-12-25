import {modes,teamColors} from './definitions.js?v=0.6.1';
import {createGame,step,STEP} from '../engine/simulation.js?v=0.6.1';
import {createActor} from '../characters/actor.js?v=0.6.1';
import {syncEquipment} from '../items/inventory.js?v=0.6.1';
import {propSurfaces} from '../world/objects.js?v=0.6.1';
import {actors} from '../world/world.js?v=0.6.1';
import {releaseCarry} from '../combat/tackle.js?v=0.6.1';
import {initCrystalRush,crystalTargets,chaseCommand,stepCrystals,captureChasePositions,spillCrystal,loopDelta} from './crystals.js?v=0.6.1';
const copy=x=>JSON.parse(JSON.stringify(x));
const entrantId=i=>i===0?'player':'p'+(i+1);
export const defaultPlayers=(count=4)=>Array.from({length:count},(_,i)=>({name:i===0?'You':'Bot '+i,bot:i!==0}));
const find=(w,id)=>actors(w).find(a=>a.id===id);
function actorFor(def,e,index){
  const p=def.spawns[index],a=createActor(e.id,p.x,p.y,'player');
  a.team=e.team;a.chase=def.id==='crystals';a.name=e.name;a.matchColor=e.color;a.invulnerable=1.1;a.speedBoost=0;
  // Matches use a fixed fair loadout; resources/building are not part of arcade rounds.
  for(let i=0;i<a.inventory.slots.length;i++)if(i===2||i===3||i===6||i===7||i===8||['race','crystals'].includes(def.id))a.inventory.slots[i]=null;
  if(def.id!=='race'&&a.inventory.slots[5])a.inventory.slots[5].count=2;
  syncEquipment(a,true);if(index%2)a.face=-1;
  return a;
}
export function createMatch(mode,players=defaultPlayers()){
  const def=Object.hasOwn(modes,mode)?modes[mode]:null;if(!def||!Array.isArray(players)||players.length<2||players.length>4)throw new Error('Choose a mode and 2–4 contestants');
  if(mode==='flags'&&players.length%2)throw new Error('Flag Raid needs balanced teams');
  const game=createGame(def.movement??{},def.map),w=game.world;
  const entrants=players.map((p,i)=>({id:entrantId(i),name:String(p.name??'Player '+(i+1)).slice(0,18),bot:!!p.bot,team:mode==='flags'?i%2:i,color:teamColors[mode==='flags'?i%2:i],score:0,lives:def.lives??0,respawn:0,eliminated:false,checkpoint:0,progress:0,boosted:[]}));
  w.player=actorFor(def,entrants[0],0);w.contestants=entrants.slice(1).map((e,i)=>actorFor(def,e,i+1));
  w.match={mode,name:def.name,status:'playing',timeLeft:def.time,entrants,teamScores:[0,0],winner:null,result:'',gems:copy(def.gems??[]).map((p,i)=>({...p,id:'gem-'+i,hidden:0})),flags:copy(def.flags??[]).map((p,i)=>({team:i,home:{...p},x:p.x,y:p.y,carrier:null,returnIn:0})),countdown:3};
  if(mode==='crystals')initCrystalRush(w.match);
  return game;
}
function respawn(w,e,index,cfg){
  const old=find(w,e.id);if(old?.carryTarget)releaseCarry(old,w,cfg);
  const a=actorFor(modes[w.match.mode],e,index);
  if(w.match.mode==='race'&&e.checkpoint){a.x=modes.race.checkpoints[e.checkpoint-1];a.invulnerable=0;}
  if(index===0)w.player=a;else w.contestants[index-1]=a;
  return a;
}
function finish(w,winner,result){
  w.match.status='finished';w.match.winner=winner;w.match.result=result;
  for(const a of actors(w)){a.vx=a.vy=0;a.aiming=false;a.aim=null;a.burst=null;a.strike=null;}
}
function best(entrants,metric){
  const sorted=[...entrants].sort((a,b)=>metric(b)-metric(a));
  return sorted.length>1&&metric(sorted[0])===metric(sorted[1])?null:sorted[0];
}
function winner(w,e,reason='wins'){
  finish(w,e?.id??null,e?e.name+' '+reason:'Draw');
}
function teamWin(w,team){finish(w,team===null?null:'team-'+team,team===null?'Draw':(team===0?'Blue':'Red')+' team wins');}
const near=(a,p,r=38)=>Math.abs(a.x-p.x)<r&&Math.abs(a.y-p.y)<60;
function updateDeath(w,e,index,dt,cfg){
  const a=find(w,e.id),m=w.match;
  a.invulnerable=Math.max(0,(a.invulnerable??0)-dt);a.speedBoost=Math.max(0,(a.speedBoost??0)-dt);
  if(a.hp>0||e.eliminated)return;
  if(e.respawn===0){
    if(m.mode==='brawl'&&--e.lives<=0){e.eliminated=true;return;}
    if(m.mode==='crystals')spillCrystal(w,a,e,a.face);
    e.respawn=2;
  }else{
    e.respawn=Math.max(0,e.respawn-dt);
    if(e.respawn<=1e-8){e.respawn=0;respawn(w,e,index,cfg);}
  }
}
function resetFlag(f){f.carrier=null;f.x=f.home.x;f.y=f.home.y;f.returnIn=0;}
function updateFlags(w,dt){
  const m=w.match;
  for(const f of m.flags){
    if(f.carrier){
      const a=find(w,f.carrier);
      if(!a||a.hp<=0||a.downed||a.carriedBy){if(a){f.x=a.x;f.y=a.y;}f.carrier=null;f.returnIn=12;}
      else{f.x=a.x;f.y=a.y;}
    }else if(f.returnIn>0){f.returnIn=Math.max(0,f.returnIn-dt);if(f.returnIn===0)resetFlag(f);}
    // Recover own dropped flag; opponents take the flag by contact.
    if(!f.carrier){
      for(const e of m.entrants){const a=find(w,e.id);if(a.hp<=0||a.downed||a.carriedBy||!near(a,f,44))continue;
        if(e.team===f.team){if(f.returnIn>0)resetFlag(f);}
        else {f.carrier=a.id;f.returnIn=0;break;}
      }
    }
  }
  for(const f of m.flags){
    if(!f.carrier)continue;
    const a=find(w,f.carrier),home=m.flags[a.team];
    if(!home.carrier&&home.returnIn===0&&near(a,home.home,65)){
      resetFlag(f);m.teamScores[a.team]++;
      if(m.teamScores[a.team]>=modes.flags.limit){teamWin(w,a.team);return;}
    }
  }
}
function updateRace(w,e,a){
  const def=modes.race;
  if(e.checkpoint<def.checkpoints.length&&a.x>=def.checkpoints[e.checkpoint])e.checkpoint++;
  e.progress=Math.max(e.progress,a.x);
  for(let i=0;i<def.boosts.length;i++)if(!e.boosted.includes(i)&&Math.abs(a.x-def.boosts[i])<30&&a.ground){e.boosted.push(i);a.speedBoost=1.6;}
  if(e.checkpoint===def.checkpoints.length&&a.x>=def.finish)winner(w,e,'finishes first');
}
// Simple objective-seeking bots use the same actor controls as remote humans.
export function matchBotIntent(w,e){
  const a=find(w,e.id),m=w.match,def=modes[m.mode];if(!a||a.hp<=0)return {};
  const rivals=m.entrants.filter(p=>p.id!==e.id&&!p.eliminated&&(m.mode!=='flags'||p.team!==e.team)).map(p=>find(w,p.id)).filter(p=>p.hp>0);
  const delta=x=>m.mode==='crystals'?loopDelta(a.x,x,w.level.width):x-a.x;
  const nearest=xs=>xs.sort((p,q)=>Math.hypot(delta(p.x),p.y-a.y)-Math.hypot(delta(q.x),q.y-a.y))[0];
  const rival=nearest(rivals);let target=rival;
  if(m.mode==='crystals'){
    target=nearest(crystalTargets(w))??rival;
    // When the active crystal is distant, a nearby leading rival becomes a
    // tactical target. Bots jump toward them and can slam from overhead.
    const threat=nearest(rivals.filter(b=>m.entrants.find(p=>p.id===b.id)?.score>0));
    if(threat&&Math.abs(delta(threat.x))<125&&Math.abs(threat.y-a.y)<145&&(!target||Math.abs(delta(target.x))>170))target=threat;
  }
  if(m.mode==='flags')target=m.flags[1-e.team].carrier===a.id?m.flags[e.team].home:m.flags[e.team].carrier?find(w,m.flags[e.team].carrier):m.flags[1-e.team];
  if(m.mode==='race')target={x:def.finish,y:430};
  if(!target)return {};
  const dx=delta(target.x),dy=target.y-a.y,dir=Math.sign(dx),wall=[...w.platforms,...propSurfaces(w)].some(p=>p.kind==='solid'&&p.y<a.y-8&&p.y+p.h>=a.y&&dir*(p.x+p.w*.5-a.x)>0&&Math.abs((dir===1?p.x:p.x+p.w)-a.x)<72);
  const chaseRival=m.mode==='crystals'&&rivals.includes(target);
  const nearby=rival&&Math.abs(rival.x-a.x)<83&&Math.abs(rival.y-a.y)<42;
  const ranged=m.mode==='brawl'&&rival&&Math.abs(rival.x-a.x)>105&&Math.abs(rival.x-a.x)<340&&Math.abs(rival.y-a.y)<100;
  const pistol=a.inventory.slots[1],shoot=!!(ranged&&pistol?.loaded>0),reload=!!(ranged&&pistol?.loaded===0);
  const aim=(nearby||shoot)?Math.atan2(rival.y-a.y,rival.x-a.x):null;
  return {move:Math.abs(dx)>15?dir*(m.mode==='race'||m.mode==='crystals'?(.86+(e.team%3)*.04):.8):0,
    jump:a.ground&&(wall||chaseRival&&Math.abs(dx)<125||dy<-48&&Math.abs(dx)<(m.mode==='crystals'?205:160)||m.mode==='flags'&&nearby&&Math.abs(dx)>60),
    dive:chaseRival&&!a.ground&&a.y<target.y-80&&Math.abs(dx)<26&&a.vy>=-100,
    attack:m.mode!=='race'&&!!nearby,aim,fire:shoot,aiming:shoot,reload,slot:m.mode==='brawl'?(shoot||reload?1:0):undefined};
}
export function stepMatch(game,inputs={},dt=STEP){
  const w=game.world,m=w.match;if(!m||m.status!=='playing')return;
  if(m.countdown>0){m.countdown=Math.max(0,m.countdown-dt);return;}
  const commands={};
  for(const e of m.entrants)commands[e.id]=e.eliminated?{}:e.bot?matchBotIntent(w,e):inputs[e.id]??{};
  const previous=m.mode==='crystals'?captureChasePositions(w):null;
  if(previous)for(const e of m.entrants)commands[e.id]=chaseCommand(find(w,e.id),commands[e.id]);
  step(game,commands.player,dt,commands);
  m.timeLeft=Math.max(0,m.timeLeft-dt);
  for(const [i,e] of m.entrants.entries())updateDeath(w,e,i,dt,game.config);
  if(m.mode==='crystals'){
    const win=stepCrystals(w,previous,dt,modes.crystals.limit);if(win){winner(w,win);return;}
  }else if(m.mode==='brawl'){
    const alive=m.entrants.filter(e=>!e.eliminated);if(alive.length<=1){winner(w,alive[0]);return;}
  }else if(m.mode==='flags')updateFlags(w,dt);
  else if(m.mode==='race'){for(const e of m.entrants){updateRace(w,e,find(w,e.id));if(m.status==='finished')return;}}
  if(m.status==='finished')return;
  if(m.timeLeft===0){
    if(m.mode==='flags')teamWin(w,m.teamScores[0]===m.teamScores[1]?null:m.teamScores[0]>m.teamScores[1]?0:1);
    else winner(w,best(m.entrants,m.mode==='brawl'?e=>e.lives:m.mode==='race'?e=>e.progress:e=>e.score));
  }
}
export function localPerspective(w,id){
  const all=[w.player,...(w.contestants??[])],p=all.find(a=>a.id===id);
  if(!p)return null;
  return {...w,player:p,contestants:all.filter(a=>a.id!==id)};
}
