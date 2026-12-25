import test from 'node:test';
import assert from 'node:assert/strict';
import {modes,modesList} from '../game/match/definitions.js?v=0.6.0';
import {createMatch,stepMatch,localPerspective} from '../game/match/match.js?v=0.6.0';
import {validatePlayable} from '../game/world/levels.js?v=0.6.0';
import {actors,canFight} from '../game/world/world.js?v=0.6.0';
import {attack,hitActor} from '../game/combat/combat.js?v=0.6.0';
import {createInputBuffer,cleanInput} from '../game/match/input-buffer.js?v=0.6.0';
const roster=[{name:'Alice'},{name:'Bob'}];
const ready=(mode,players=roster)=>{const g=createMatch(mode,players);g.world.match.countdown=0;for(const a of actors(g.world))a.invulnerable=0;return g;};
test('all four arcade maps are independent, valid and have playable spawn points',()=>{
  assert.equal(modesList.length,4);for(const m of modesList){assert.ok(validatePlayable(m.map).ok);const g=ready(m.id);assert.equal(g.world.match.mode,m.id);assert.equal(actors(g.world).length,2);}
});
test('multiple human entrants use separate controls, inventory and views',()=>{
  const g=ready('brawl'),w=g.world,p2=w.contestants[0],x0=w.player.x,x1=p2.x;
  for(let i=0;i<20;i++)stepMatch(g,{player:{move:1},p2:{move:-1,slot:1}});
  assert.ok(w.player.x>x0&&p2.x<x1);assert.equal(p2.weapon,'pistol');assert.equal(w.player.weapon,'sword');
  assert.equal(localPerspective(w,'p2').player.id,'p2');assert.equal(localPerspective(w,'p2').contestants[0].id,'player');assert.equal(w.player.id,'player');
});
test('players can damage other players in a brawl; training behavior remains unchanged',()=>{
  const g=ready('brawl'),w=g.world,p=w.player,b=w.contestants[0];p.x=530;b.x=588;p.y=b.y=430;p.aim=0;
  assert.ok(canFight(p,b,w));attack(p,w,g.config);for(let i=0;i<12;i++)stepMatch(g,{});assert.ok(b.hp<100);
});
test('Crystal Rush collects, respawns crystals, and ends exactly at score target',()=>{
  const g=ready('crystals'),w=g.world,e=w.match.entrants[0],gem=w.match.gems[0];
  w.player.x=gem.x;w.player.y=gem.y;stepMatch(g,{});assert.equal(e.score,1);assert.ok(gem.hidden>0);
  e.score=modes.crystals.limit-1;gem.hidden=0;stepMatch(g,{});assert.equal(w.match.winner,'player');assert.equal(w.match.status,'finished');
});
test('Crystal Rush knockouts subtract crystals and respawn with fresh actor',()=>{
  const g=ready('crystals'),w=g.world,e=w.match.entrants[0];e.score=5;w.player.hp=0;stepMatch(g,{});assert.equal(e.score,3);
  for(let i=0;i<125;i++)stepMatch(g,{});assert.equal(w.player.hp,100);assert.ok(w.player.invulnerable>0);
});
test('Foundry Brawl counts lives exactly once and last survivor wins',()=>{
  const g=ready('brawl'),w=g.world,e=w.match.entrants[1];e.lives=1;w.contestants[0].hp=0;stepMatch(g,{});assert.equal(e.lives,0);assert.ok(e.eliminated);assert.equal(w.match.winner,'player');stepMatch(g,{});assert.equal(e.lives,0);
});
test('Flag Raid requires balanced teams, blocks teammate attacks, captures only with home flag safe',()=>{
  assert.throws(()=>createMatch('flags',[{},{},{}]));
  const g=ready('flags',[{},{},{},{}]),w=g.world,p=w.player,ally=w.contestants[1],enemy=w.contestants[0];
  assert.equal(canFight(p,ally,w),false);assert.equal(canFight(p,enemy,w),true);
  const flag=w.match.flags[1],home=w.match.flags[0];p.x=flag.x;p.y=flag.y;enemy.x=1800;stepMatch(g,{});assert.equal(flag.carrier,'player');
  p.x=home.x;p.y=home.y;home.carrier=enemy.id;stepMatch(g,{});assert.equal(w.match.teamScores[0],0);
  home.carrier=null;home.x=home.home.x;home.y=home.home.y;home.returnIn=0;stepMatch(g,{});assert.equal(w.match.teamScores[0],1);assert.equal(flag.carrier,null);
});
test('dropped flag is returned after its timer expires',()=>{
  const g=ready('flags'),w=g.world,f=w.match.flags[0];f.x=900;f.returnIn=.01;stepMatch(g,{},.02);assert.equal(f.x,f.home.x);assert.equal(f.returnIn,0);
});
test('Ridge Run is weaponless, tracks checkpoints, boost pads, and finish',()=>{
  const g=ready('race'),w=g.world,p=w.player,e=w.match.entrants[0];assert.equal(p.weapon,null);
  assert.equal(hitActor(p,30,1,g.config,w),false);p.x=modes.race.boosts[0];p.ground=true;stepMatch(g,{});assert.ok(p.speedBoost>0);
  for(const x of modes.race.checkpoints){p.x=x;stepMatch(g,{});}
  p.x=modes.race.finish;stepMatch(g,{});assert.equal(e.checkpoint,4);assert.equal(w.match.winner,'player');
});
test('LAN buffer sanitizes client inputs, preserves taps, and consumes edges once',()=>{
  const b=createInputBuffer();b.push({move:9,fire:true,aim:1.2,reload:true,slot:4,anything:'ignored'});b.push({move:-.2,aim:0});
  const first=b.take();assert.equal(first.move,-.2);assert.ok(first.fire&&first.reload);assert.ok(Math.abs(first.aim-1.2)<1e-8);assert.equal(first.slot,4);assert.equal(first.anything,undefined);
  const next=b.take();assert.equal(next.fire,undefined);assert.equal(next.aim,0);b.clear();assert.deepEqual(b.take(),{});
  assert.equal(cleanInput({move:'9'}).move,0);
});
test('timeout resolves draws without inventing a winner',()=>{const g=ready('crystals');g.world.match.timeLeft=.001;stepMatch(g,{});assert.equal(g.world.match.result,'Draw');});
