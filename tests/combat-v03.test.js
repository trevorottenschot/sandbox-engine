import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,step} from '../game/engine/simulation.js';
import {attack,updateCombat,hitActor,resolveTackles} from '../game/combat/combat.js';
import {bodySeparation,resolveBodies} from '../game/physics/bodies.js';
import {spawnEntity,clearSpawned,restoreTraining} from '../game/world/spawn.js';
import {pose} from '../game/characters/animation.js';
const tick=(g,n,input={})=>{for(let i=0;i<n;i++)step(g,input);};
test('living actor bodies separate without passing through their anchored training dummy',()=>{
  const g=createGame(),p=g.world.player,d=g.world.dummies[0];
  p.x=d.x+70;tick(g,45,{move:-1});
  assert.ok(p.x-d.x>=bodySeparation-.1);assert.equal(d.x,145);
  d.hp=0;tick(g,30,{move:-1});assert.ok(p.x<d.x);
});
test('body separation does not push a fighter through a solid wall',()=>{
  const g=createGame(),w=g.world,p=w.player,b=w.bots[0];
  w.dummies=[];p.x=1794;b.x=1778;p.y=b.y=430;resolveBodies(w);
  assert.equal(p.x,1794);assert.ok(p.x-b.x>=bodySeparation-.1);
});
test('unarmed airborne attack is a kick with its own timing and stronger hit',()=>{
  const g=createGame(),w=g.world,p=w.player,d=w.dummies[0];
  p.x=d.x-50;p.y=d.y-20;p.ground=false;p.aim=0;
  assert.equal(attack(p,w,g.config),true);assert.equal(p.attackKind,'kick');assert.equal(d.hp,100);
  updateCombat(w,g.config,.06);assert.equal(d.hp,100);
  updateCombat(w,g.config,.05);assert.equal(d.hp,84);
  updateCombat(w,g.config,.2);assert.equal(d.hp,84);
});
test('wind-up punch is canceled when the fighter is stunned',()=>{
  const g=createGame(),w=g.world,p=w.player,b=w.bots[0];p.x=b.x-45;p.aim=0;
  attack(p,w,g.config);hitActor(p,10,-1,g.config,w);updateCombat(w,g.config,.15);
  assert.equal(b.hp,100);assert.equal(p.strike,null);assert.ok(p.hitstun>0);
});
test('jump kick extends independent foot pose',()=>{
  const g=createGame(),p=g.world.player;p.ground=false;p.aim=0;
  attack(p,g.world,g.config);p.attack=p.attackDuration*.5;
  const kick=pose(p,0);assert.ok(kick.feet[1][0]>30);
});
test('sprint + roll dives, consumes stamina once and lands in a roll',()=>{
  const g=createGame(),p=g.world.player;g.world.bots=[];g.world.dummies=[];
  step(g,{run:true,roll:true,move:1});assert.equal(p.dive,true);assert.equal(p.stamina,100-g.config.diveCost);assert.ok(p.vx>0);
  let landed=false;
  for(let i=0;i<100;i++){step(g,{});if(!p.dive&&p.roll>0){landed=true;assert.ok(p.ground);assert.equal(p.stamina,100-g.config.diveCost);break;}}
  assert.ok(landed);tick(g,60);assert.equal(p.roll,0);assert.ok(p.stamina>100-g.config.diveCost);
});
test('dive from air moves down and low stamina prevents dive',()=>{
  const g=createGame(),p=g.world.player;step(g,{jump:true});assert.ok(p.vy<0);
  step(g,{roll:true,move:1});assert.ok(p.dive&&p.vy>0);
  const h=createGame();h.world.player.stamina=5;step(h,{dive:true});assert.equal(h.world.player.dive,false);
});
test('tackle knocks enemy back without damage, once per dive',()=>{
  const g=createGame(),w=g.world,p=w.player,b=w.bots[0];
  w.dummies=[];p.x=b.x-40;p.y=b.y=430;step(g,{dive:true,move:1});assert.equal(b.hp,100);assert.ok(b.hitstun>0);assert.ok(b.vx>0);
  assert.equal(p.tackled.filter(id=>id===b.id).length,1);
  resolveTackles(w,g.config,new Map([[p.id,p.x-20]]));assert.equal(p.tackled.filter(id=>id===b.id).length,1);
});
test('front guard reduces damage and consumes stamina; rear attack is not blocked',()=>{
  const g=createGame(),p=g.world.player,w=g.world;
  p.face=1;step(g,{block:true});assert.ok(p.blocking);
  hitActor(p,20,-1,g.config,w);assert.equal(p.hp,95);assert.ok(p.stamina<100);
  p.blocking=true;p.face=1;hitActor(p,20,1,g.config,w);assert.equal(p.hp,75);
});
test('spawn menu positions entities safely and clears only spawned objects',()=>{
  const g=createGame(),w=g.world,n=w.bots.length;
  for(const kind of ['bot','dummy','crate','sword','pistol'])assert.equal(spawnEntity(w,kind).ok,true,kind);
  assert.equal(w.bots.length,n+1);assert.equal(w.pickups.length,2);
  const ids=[...w.bots,...w.dummies,...w.crates,...w.pickups].map(a=>a.id);assert.equal(new Set(ids).size,ids.length);
  assert.ok(w.bots.at(-1).x!==w.player.x);
  clearSpawned(w);assert.equal(w.bots.length,n);assert.equal(w.pickups.length,0);assert.equal(w.crates.length,4);
});
test('spawned weapons equip via interaction, and restore training preserves arena',()=>{
  const g=createGame(),w=g.world,p=w.player;assert.equal(spawnEntity(w,'sword').ok,true);
  const item=w.pickups[0];p.x=item.x;p.y=item.y;step(g,{interact:true});assert.equal(p.weapon,'sword');assert.equal(w.pickups.length,0);
  p.hp=12;p.stamina=5;p.hitstun=.4;restoreTraining(w);assert.equal(p.hp,100);assert.equal(p.stamina,100);assert.equal(p.hitstun,0);
});
