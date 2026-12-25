import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,step,resetGame} from '../game/engine/simulation.js';
import {createObject} from '../game/world/objects.js';
import {impulseProp} from '../game/physics/props.js';
import {attack,updateCombat,damageObject,interact} from '../game/combat/combat.js';
import {selectSlot,countItem} from '../game/items/inventory.js';
import {spawnEntity,clearSpawned} from '../game/world/spawn.js';
const tick=(g,n,input={})=>{for(let i=0;i<n;i++)step(g,input);};
function isolated(){
  const g=createGame(),w=g.world;
  w.bots=[];w.dummies=[];w.crates=[];w.barrels=[];w.resources=[];w.platforms=w.platforms.filter(x=>x.id==='ground');
  return g;
}
function prop(w,type,x,y=430,id=type+'-test'){
  const p=createObject(type,id,x,y);(type==='crate'?w.crates:type==='barrel'?w.barrels:w.resources).push(p);return p;
}
test('walking pushes a crate slowly without damaging it or overlapping its sides',()=>{
  const g=isolated(),w=g.world,p=w.player,c=prop(w,'crate',320);
  p.x=270;tick(g,100,{move:1});
  assert.ok(c.x>360,'crate moves');assert.ok(p.x+16<=c.x-c.w/2+.02,'no penetration');
  assert.equal(c.hp,3);assert.equal(p.hp,100);assert.ok(p.vx<g.config.speed);
  tick(g,90);assert.equal(c.vx,0);assert.equal(c.y,430);
});
test('crate and actor cannot be pushed through a solid wall or another prop',()=>{
  const g=isolated(),w=g.world,p=w.player;
  w.platforms.push({id:'wall',x:500,y:300,w:40,h:130,kind:'solid'});
  const a=prop(w,'crate',449),b=prop(w,'crate',483,430,'second');
  p.x=410;tick(g,90,{move:1});
  assert.ok(b.x+b.w/2<=500.02);assert.ok(a.x+a.w/2<=b.x-b.w/2+.02);assert.ok(p.x+16<=a.x-a.w/2+.02);
});
test('props drop from ledges and land on terrain; stacking settles without sinking',()=>{
  const g=isolated(),w=g.world,p=w.player;p.x=100;
  w.platforms.push({id:'ledge',x:300,y:335,w:100,h:18,kind:'oneWay'});
  const c=prop(w,'crate',390,335);impulseProp(c,340,0);tick(g,120);
  assert.ok(c.x>400);assert.equal(c.y,430);assert.ok(c.ground);
  const top=prop(w,'crate',c.x,290,'top');top.ground=false;tick(g,120);
  assert.equal(top.y,c.y-c.h);assert.equal(top.groundId,c.id);assert.equal(top.vy,0);
});
test('jumping on a crate creates solid support and riders follow moving props',()=>{
  const g=isolated(),w=g.world,p=w.player,c=prop(w,'crate',300);p.x=255;
  step(g,{move:1,jump:true});tick(g,15,{move:1});tick(g,55);
  assert.equal(p.groundId,c.id);assert.equal(p.y,c.y-c.h);
  const offset=p.x-c.x;impulseProp(c,150,0);tick(g,12);
  assert.ok(c.x>300);assert.ok(Math.abs(p.x-c.x-offset)<.05);assert.equal(p.groundId,c.id);
});
test('fast moving crates damage characters and slow crate contact does not',()=>{
  const g=isolated(),w=g.world,p=w.player,c=prop(w,'crate',430);p.x=500;
  impulseProp(c,550,0);tick(g,15);assert.ok(p.hp<100);assert.ok(p.hp>=70);
  const h=isolated(),v=h.world,b=v.player,d=prop(v,'crate',430);b.x=470;
  impulseProp(d,70,0);tick(h,50);assert.equal(b.hp,100);
});
test('falling crates can hit a character, and fast prop collisions transfer momentum',()=>{
  const g=isolated(),w=g.world,p=w.player;p.x=450;
  const c=prop(w,'crate',450,230);c.ground=false;tick(g,50);assert.ok(p.hp<100);
  const h=isolated(),v=h.world;v.player.x=100;
  const a=prop(v,'crate',400),b=prop(v,'crate',455,430,'other');impulseProp(a,490,0);tick(h,15);
  assert.ok(b.x>455);assert.ok(a.x+a.w/2<=b.x-b.w/2+.05);
});
test('a surviving crate gains momentum from a weapon strike; destroying it drops wood once',()=>{
  const g=isolated(),w=g.world,p=w.player,c=prop(w,'crate',400);p.x=345;p.aim=0;
  assert.ok(attack(p,w,g.config));updateCombat(w,g.config,.15);
  assert.equal(c.hp,2);assert.ok(c.vx>0);assert.ok(c.vy<0);
  tick(g,15);assert.ok(c.x>400);
  damageObject(c,w,3,{source:'shot'});damageObject(c,w,3,{source:'shot'});
  assert.equal(c.hp,0);assert.equal(w.pickups.length,1);assert.equal(w.pickups[0].stack.id,'wood');assert.equal(w.pickups[0].stack.count,2);
});
test('a shot detonates a barrel, chains nearby barrels once and damages actors',()=>{
  const g=isolated(),w=g.world,p=w.player;p.x=430;
  const a=prop(w,'barrel',500),b=prop(w,'barrel',580,430,'barrel-two');
  const far=prop(w,'barrel',900,430,'barrel-far');
  w.shots=[{owner:p.id,x:445,y:410,vx:750,vy:0,t:1,damage:22}];
  updateCombat(w,g.config,.10);
  assert.equal(a.hp,0);assert.equal(b.hp,0);assert.equal(far.hp,1);assert.ok(p.hp<100);
  assert.equal(w.blasts.length,0);assert.equal(w.effects.filter(x=>x.kind==='blast').length,2);
  updateCombat(w,g.config,.01);assert.equal(w.effects.filter(x=>x.kind==='blast').length,2);
});
test('solid terrain shields actors and barrels from blast chains',()=>{
  const g=isolated(),w=g.world,p=w.player;p.x=560;
  w.platforms.push({id:'wall',x:500,y:300,w:20,h:130,kind:'solid'});
  const a=prop(w,'barrel',455),b=prop(w,'barrel',555,430,'other');
  damageObject(a,w,1,{source:'melee'});updateCombat(w,g.config,.01);
  assert.equal(b.hp,1);assert.equal(p.hp,100);assert.equal(w.effects.filter(x=>x.kind==='blast').length,1);
});
test('grenade explosions trigger barrels and do not harvest resource nodes',()=>{
  const g=isolated(),w=g.world,p=w.player;p.x=150;
  const b=prop(w,'barrel',500),r=prop(w,'tree',540);
  w.grenades=[{x:470,y:410,vx:0,vy:0,fuse:.01,owner:p.id}];updateCombat(w,g.config,.02);
  assert.equal(b.hp,0);assert.equal(r.hp,r.maxHp);assert.equal(w.effects.filter(x=>x.kind==='blast').length,2);
});
test('trees require an axe; rocks require a pickaxe; collected drops enter the actual inventory',()=>{
  const g=isolated(),w=g.world,p=w.player,t=prop(w,'tree',400),r=prop(w,'rock',600);
  p.x=t.x-60;p.aim=0;
  attack(p,w,g.config);updateCombat(w,g.config,.35);assert.equal(t.hp,4);
  selectSlot(p,3);p.cool=0;p.aim=0;attack(p,w,g.config);updateCombat(w,g.config,.35);assert.equal(t.hp,4);
  selectSlot(p,2);
  for(let i=0;i<4;i++){p.cool=0;p.aim=0;attack(p,w,g.config);updateCombat(w,g.config,.25);}
  assert.equal(t.hp,0);assert.equal(w.pickups[0].stack.count,6);p.x=t.x;
  const wood=countItem(p.inventory,'wood');interact(w);assert.equal(countItem(p.inventory,'wood'),wood+6);
  p.x=r.x-60;p.cool=0;p.aim=0;attack(p,w,g.config);updateCombat(w,g.config,.25);assert.equal(r.hp,4);
  selectSlot(p,3);
  for(let i=0;i<4;i++){p.cool=0;p.aim=0;attack(p,w,g.config);updateCombat(w,g.config,.25);}
  assert.equal(r.hp,0);assert.equal(w.pickups.length,1);assert.equal(w.pickups[0].stack.id,'stone');
  const stone=countItem(p.inventory,'stone');p.x=r.x;interact(w);assert.equal(countItem(p.inventory,'stone'),stone+5);
  damageObject(r,w,1,{source:'melee',tool:'pickaxe'});assert.equal(w.pickups.length,0);
});
test('spawn and clear include all object types; reset restores original nodes and props',()=>{
  const g=createGame(),w=g.world;
  const n=[w.crates.length,w.barrels.length,w.resources.length];
  for(const id of ['crate','barrel','tree','rock'])assert.equal(spawnEntity(w,id).ok,true,id);
  assert.deepEqual([w.crates.length,w.barrels.length,w.resources.length],[n[0]+1,n[1]+1,n[2]+2]);
  clearSpawned(w);assert.deepEqual([w.crates.length,w.barrels.length,w.resources.length],n);
  w.resources[0].hp=0;w.barrels[0].hp=0;resetGame(g);
  assert.ok(g.world.resources.every(x=>x.hp===x.maxHp));assert.ok(g.world.barrels.every(x=>x.hp>0));
});
