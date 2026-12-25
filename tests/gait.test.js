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
test('unarmed walker faces travel; active gun aim can override facing',()=>{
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
