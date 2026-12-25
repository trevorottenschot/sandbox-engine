import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,step,resetGame} from '../game/engine/simulation.js';
import {attack,updateCombat} from '../game/combat/combat.js';
import {stickVector} from '../game/controls/input.js';
import {segmentBox} from '../game/physics/collision.js';
import {pose} from '../game/characters/animation.js';
const tick=(g,n,input={})=>{for(let i=0;i<n;i++)step(g,input);};
test('walk accelerates and ground friction stops player',()=>{
  const g=createGame(),p=g.world.player,x=p.x;tick(g,1,{move:1});assert.ok(p.vx>0&&p.vx<g.config.speed);
  tick(g,59,{move:1});assert.equal(p.vx,g.config.speed);assert.ok(p.x>x+100);
  tick(g,30);assert.equal(p.vx,0);assert.equal(p.y,430);
});
test('jump and land on one-way platform; down+jump drops through',()=>{
  const g=createGame(),p=g.world.player;p.x=400;step(g,{jump:true});assert.ok(p.vy<0);
  tick(g,60);assert.equal(p.y,335);assert.equal(p.groundId,'p1');
  step(g,{crouch:true,jump:true});assert.ok(p.y>335);tick(g,45);assert.equal(p.y,430);
});
test('solid block stops horizontal movement',()=>{
  const g=createGame(),p=g.world.player;p.x=1750;tick(g,60,{move:1});
  assert.equal(p.x,1794);assert.equal(p.vx,0);
});
test('crouch slows and roll uses stamina',()=>{
  const g=createGame(),p=g.world.player;tick(g,20,{move:1,crouch:true});
  assert.equal(p.crouch,true);assert.ok(p.vx<g.config.speed);
  step(g,{dive:true,crouch:true,move:-1});assert.ok(p.roll>0&&p.vx<0);assert.equal(p.stamina,80);
  tick(g,65);assert.equal(p.roll,0);assert.ok(p.stamina>80);
});
test('walking no longer consumes stamina or responds to sprint',()=>{
  const g=createGame(),p=g.world.player;p.stamina=40;g.world.bots=[];g.world.dummies=[];
  tick(g,60,{move:1,run:true});
  assert.equal(p.run,false);assert.equal(p.vx,g.config.speed);assert.ok(p.stamina>40);
});
test('gun aim slows movement and only a release fires',()=>{
  const g=createGame(),p=g.world.player,x=p.x;g.world.dummies=[];g.world.bots=[];
  tick(g,15,{move:1});assert.equal(p.vx,g.config.speed);
  tick(g,30,{move:1,aim:Math.PI,aiming:true,weapon:'pistol',attack:true});
  assert.ok(p.x>x);assert.equal(p.face,-1);assert.ok(p.aiming);
  assert.equal(p.vx,g.config.speed*g.config.aimSpeedMultiplier);assert.equal(g.world.shots.length,0);
  step(g,{move:1,aim:Math.PI,fire:true});assert.equal(p.aiming,false);
  assert.equal(g.world.shots.length,1);assert.ok(g.world.shots[0].vx<0);
  tick(g,12,{move:1});assert.equal(p.vx,g.config.speed);assert.equal(g.world.shots.length,1);
});
test('sword thrust hits in aimed direction, locking that direction until impact',()=>{
  const g=createGame(),w=g.world,p=w.player,d=w.dummies[0];
  p.x=d.x+70;p.face=-1;p.aim=0;
  attack(p,w,g.config);assert.equal(d.hp,100);updateCombat(w,g.config,.15);assert.equal(d.hp,100);
  p.cool=0;p.face=1;p.aim=Math.PI;
  attack(p,w,g.config);assert.equal(d.hp,100);p.aim=0;updateCombat(w,g.config,.15);assert.equal(d.hp,75);
});
test('swept projectile hits crate rather than target behind it',()=>{
  const g=createGame(),w=g.world,b=w.bots[0],c=w.crates[0];
  b.x=c.x+60;b.y=c.y;w.shots=[{owner:'player',x:c.x-80,y:c.y-20,vx:750,vy:0,t:1,damage:22}];
  updateCombat(w,g.config,.2);assert.equal(c.hp,2);assert.equal(b.hp,100);assert.equal(w.shots.length,0);
});
test('spar mode moves bots, idle mode does not; reset preserves tuning',()=>{
  const g=createGame({speed:250}),b=g.world.bots[0],x=b.x;tick(g,30);assert.equal(b.x,x);
  g.world.botMode='spar';tick(g,30);assert.ok(b.x<x);resetGame(g);assert.equal(g.config.speed,250);assert.equal(g.world.botMode,'idle');
});
test('use restores a nearby dummy without toggling sparring',()=>{
  const g=createGame(),p=g.world.player,d=g.world.dummies[0];d.hp=0;p.x=d.x-35;
  step(g,{interact:true});assert.equal(d.hp,100);assert.equal(g.world.botMode,'idle');
});
test('repeated use with nothing nearby leaves both spar modes unchanged',()=>{
  const g=createGame(),w=g.world,p=w.player;p.x=450;w.dummies=[];w.pickups=[];
  for(const mode of ['idle','spar']){
    w.botMode=mode;tick(g,4,{interact:true});assert.equal(w.botMode,mode);
    assert.equal(w.pickups.length,0);
  }
});
test('stick deadzone and radial clamp preserve precise angles',()=>{
  assert.equal(stickVector(1,1,30).magnitude,0);
  const v=stickVector(60,-60,30);assert.equal(v.magnitude,1);assert.ok(Math.abs(Math.atan2(v.y,v.x)+Math.PI/4)<1e-10);
});
test('segment collision returns nearest time',()=>assert.equal(segmentBox(0,5,100,5,{x:50,y:0,w:10,h:10}),.5));
test('animation poses respond to crouch, airborne and roll states',()=>{
  const a=createGame().world.player,idle=pose(a,0);
  a.crouch=true;assert.ok(pose(a,0).headY>idle.headY);a.crouch=false;a.ground=false;a.vy=-100;
  assert.notEqual(pose(a,0).lean,idle.lean);a.roll=.15;a.rollDuration=.4;assert.notEqual(pose(a,0).rot,0);
});
