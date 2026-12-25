import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,step,STEP} from '../game/engine/simulation.js';
import {throwGrenade,updateGrenades,grenadeTrajectory} from '../game/combat/grenades.js';
import {grenadeAimGuide,aimReticle} from '../game/render/renderer.js';
import {pose} from '../game/characters/animation.js';
import {items} from '../game/data/items.js';
function arena(){
  const g=createGame(),w=g.world;
  w.bots=[];w.dummies=[];w.crates=[];w.barrels=[];w.resources=[];
  w.platforms=w.platforms.filter(p=>p.id==='ground');
  w.player.x=550;
  return g;
}
test('each new rifle round follows the live angle, previous bullets stay unchanged, and missing input keeps last angle',()=>{
  const g=arena(),w=g.world,p=w.player;step(g,{slot:4,aim:0,aiming:true,fire:true});
  assert.equal(w.shots.length,1);const first=w.shots[0],speed=items.rifle.speed;
  assert.equal(first.vx,speed);assert.equal(first.vy,0);
  for(let i=0;i<6;i++)step(g,{aim:-Math.PI/4,aiming:true});
  assert.equal(w.shots.length,2);assert.ok(w.shots[1].vx>0&&w.shots[1].vy<0);
  for(let i=0;i<6;i++)step(g,{aim:-Math.PI*.75,aiming:true});
  assert.equal(w.shots.length,3);assert.ok(w.shots[2].vx<0&&w.shots[2].vy<0);
  assert.equal(p.face,-1);assert.equal(first.vx,speed);assert.equal(first.vy,0);
  const last=w.shots[2];for(let i=0;i<20;i++)step(g,{});
  assert.equal(w.shots.length,5);assert.equal(p.inventory.slots[4].loaded,20);
  for(const s of w.shots.slice(3)){assert.equal(s.vx,last.vx);assert.equal(s.vy,last.vy);}
});
test('desktop rifle visual follows the current direction mid-burst before the next shot',()=>{
  const g=arena(),w=g.world,p=w.player;
  step(g,{slot:4,aim:0,fire:true});
  step(g,{aim:-2.4});
  assert.equal(w.shots.length,1);assert.equal(p.aiming,false);
  assert.equal(p.face,-1);assert.ok(Math.abs(pose(p,w.time).localAim-(Math.PI+2.4))<1e-9);
  assert.ok(aimReticle(p).x<p.x);
});
test('grenade preview matches actual fixed-step trajectory, including gravity, crouch and leftward aiming',()=>{
  for(const gravity of [750,1250,2000])for(const angle of [-.65,-Math.PI+.65,.1])for(const crouch of [false,true]){
    const g=arena(),p=g.world.player,w=g.world;g.config.gravity=gravity;p.crouch=crouch;
    const before=JSON.stringify(w),points=grenadeTrajectory(p,w,g.config,angle);
    assert.equal(JSON.stringify(w),before);
    assert.ok(points.length>=2&&points.length<=28);
    throwGrenade(p,w,angle);
    assert.deepEqual(points[0],{x:w.grenades[0].x,y:w.grenades[0].y});
    for(const point of points.slice(1)){updateGrenades(w,g.config,STEP);assert.deepEqual(point,{x:w.grenades[0].x,y:w.grenades[0].y});}
  }
});
test('short grenade arc ends at first solid collision and curves under gravity',()=>{
  const g=arena(),w=g.world,p=w.player;p.y=310;
  const free=grenadeTrajectory(p,w,g.config,0);
  assert.equal(free.length,28);
  assert.ok(free[4].y<free[0].y);assert.ok(free.at(-1).y>free[0].y);
  w.platforms.push({x:645,y:220,w:18,h:170,kind:'solid',id:'test-wall'});
  const blocked=grenadeTrajectory(p,w,g.config,0);
  assert.ok(blocked.length<free.length);
  assert.ok(blocked.at(-1).x<=639);
  assert.ok(blocked.at(-1).x>638);
});
test('grenade guide does not appear when idle, fired, building, stunned, diving or using another item',()=>{
  const g=arena(),p=g.world.player,w=g.world;
  step(g,{slot:5,aim:-.6,aiming:true});
  assert.ok(grenadeAimGuide(w,g.config));assert.equal(aimReticle(p),null);
  w.build={};assert.equal(grenadeAimGuide(w,g.config),null);w.build=null;
  p.hitstun=.2;assert.equal(grenadeAimGuide(w,g.config),null);p.hitstun=0;
  p.dive=true;assert.equal(grenadeAimGuide(w,g.config),null);p.dive=false;
  step(g,{aim:-.6,fire:true});assert.equal(grenadeAimGuide(w,g.config),null);assert.equal(w.grenades.length,1);
  step(g,{slot:4,aim:0,aiming:true});assert.equal(grenadeAimGuide(w,g.config),null);assert.ok(aimReticle(p));
});
