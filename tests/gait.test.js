import test from 'node:test';
import assert from 'node:assert/strict';
import {advanceGait,gaitParameters,pose} from '../game/characters/animation.js';
import {createActor} from '../game/characters/actor.js';
import {createGame,step} from '../game/engine/simulation.js';
const TAU=Math.PI*2;
test('planted foot remains stationary in world space while walking or running in either direction',()=>{
  for(const run of [false,true])for(const face of [-1,1])for(const dir of [-1,1]){
    const a=createActor('test',100,430);a.vx=dir*220;a.face=face;a.run=run;
    a.walkCycle=TAU*.10;
    const before=pose(a,0);const distance=3;
    a.x+=distance*dir;a.walkCycle=advanceGait(a.walkCycle,distance,run);
    const after=pose(a,0);
    assert.equal(before.feet[1][1],-5);assert.equal(after.feet[1][1],-5);
    assert.ok(Math.abs(distance*dir+(after.feet[1][0]-before.feet[1][0])*face)<1e-7);
    assert.equal(Math.sign(after.lean*face),dir);
    assert.equal(Math.sign(after.headX*face),dir);
  }
});
test('recovering foot lifts and sweeps in the direction of travel even when aiming backward',()=>{
  for(const run of [false,true])for(const face of [-1,1])for(const dir of [-1,1]){
    const a=createActor('test',100,430);a.vx=dir*220;a.face=face;a.run=run;
    const g=gaitParameters(run);a.walkCycle=TAU*(g.stance+(1-g.stance)*.25);
    const before=pose(a,0);a.walkCycle+=TAU*(1-g.stance)*.1;
    const after=pose(a,0);
    assert.ok(before.feet[1][1]<-5&&after.feet[1][1]<-5);
    assert.equal(Math.sign((after.feet[1][0]-before.feet[1][0])*face),dir);
  }
});
test('walker faces travel; active gun aim can override facing',()=>{
  const g=createGame(),p=g.world.player;g.world.bots=[];g.world.dummies=[];
  for(let i=0;i<15;i++)step(g,{move:1,run:true,aim:Math.PI,aiming:false});
  assert.equal(p.face,1);assert.ok(p.vx>0);
  step(g,{move:1,aim:Math.PI,aiming:true,weapon:'pistol'});assert.equal(p.face,-1);assert.ok(p.vx>0);
  for(let i=0;i<20;i++)step(g,{move:-1,aim:0,aiming:false});
  assert.equal(p.face,-1);assert.ok(p.vx<0);
});
test('walking and running now have short low-amplitude footfalls',()=>{
  const walk=gaitParameters(false),run=gaitParameters(true);
  assert.ok(walk.reach<=12&&walk.lift<=4.5);
  assert.ok(run.reach<=17&&run.lift<=7);
});
test('movement blends toward a side-facing pose and smoothly restores original front idle',()=>{
  const game=createGame(),p=game.world.player;game.world.bots=[];game.world.dummies=[];
  assert.equal(pose(p,0).profile,0);
  for(let i=0;i<15;i++)step(game,{move:1});
  assert.equal(p.face,1);assert.ok(pose(p,game.world.time).profile>.95);
  for(let i=0;i<25;i++)step(game,{move:-1});
  assert.equal(p.face,-1);assert.ok(pose(p,game.world.time).profile>.95);
  for(let i=0;i<30;i++)step(game,{});
  assert.equal(pose(p,game.world.time).profile,0);
});
test('jump ascent, apex and landing generate distinct shapes without modifying physics',()=>{
  const g=createGame(),p=g.world.player;g.world.bots=[];g.world.dummies=[];
  step(g,{jump:true});const rising=pose(p,g.world.time);
  assert.ok(rising.stretch>0&&rising.feet[1][1]<-14);
  let falling;
  for(let i=0;i<100&&!p.ground;i++){step(g,{});if(p.vy>220&&!p.ground)falling=pose(p,g.world.time);}
  assert.ok(falling);assert.ok(falling.stretch<rising.stretch);assert.ok(p.ground);
  const landed=pose(p,g.world.time);assert.ok(landed.squash>.8);
  for(let i=0;i<20;i++)step(g,{});assert.equal(pose(p,g.world.time).squash,0);
});
test('side profile narrows the forward eye symmetrically and preserves the original idle eyes',async()=>{
  const {eyeGeometry}=await import('../game/characters/animation.js');
  const idle=eyeGeometry(0),side=eyeGeometry(1);
  assert.equal(idle[0].w,idle[1].w);assert.equal(idle[0].h,idle[1].h);
  assert.ok(side[1].x>side[0].x&&side[1].w<side[0].w&&side[1].h<side[0].h);
  for(const facing of [-1,1]){
    const forwardEye=side[1],rearEye=side[0];
    assert.ok((forwardEye.x-rearEye.x)*facing*facing>0);
    assert.ok(forwardEye.w<rearEye.w);
  }
});
