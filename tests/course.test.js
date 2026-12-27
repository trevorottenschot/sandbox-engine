import test from 'node:test';
import assert from 'node:assert/strict';
import {createCourse,stepCourse} from '../game/course/course.js?v=0.6.2';
import {courseLevel} from '../game/course/level.js?v=0.6.2';
import {validatePlayable} from '../game/world/levels.js?v=0.6.2';
import {createMatch} from '../game/match/match.js?v=0.6.2';
const ready=()=>createCourse();
function place(g,x,y,ground=true,groundId=null){
  Object.assign(g.world.player,{x,y,vx:0,vy:0,ground,groundId,coyote:ground?.09:0,dive:false,roll:0,drop:0,crystalSlam:false});
}
test('Sunridge Trail uses a valid original non-looping map and the chase movement profile',()=>{
  const g=ready(),w=g.world;
  assert.ok(validatePlayable(courseLevel).ok);assert.equal(w.match,undefined);assert.equal(w.player.weapon,null);
  assert.equal(g.config.jump,createMatch('crystals',[{},{ }]).config.jump);
  place(g,w.level.width-16,425,true,'finish-bank');
  // The course is not a looping match; the ordinary wall clamp applies.
  stepCourse(g,{move:1});assert.ok(w.player.x>3600);assert.equal(w.player.weapon,null);
});
test('jumping and collecting a gem counts it once, and weapons are unavailable',()=>{
  const g=ready(),w=g.world;place(g,195,430,true,'west-bank');
  stepCourse(g,{attack:true,fire:true,slot:1});assert.equal(w.course.collected,1);assert.equal(w.player.weapon,null);
  stepCourse(g,{});assert.equal(w.course.collected,1);
  stepCourse(g,{jump:true});assert.ok(w.player.vy<0);assert.equal(w.player.ground,false);
});
test('descending onto a patrol bud defeats it and rebounds; side contact retries',()=>{
  const g=ready(),w=g.world,b=w.course.enemies[0];
  place(g,b.x,b.y-36,false);w.player.vy=360;
  stepCourse(g,{});assert.equal(b.defeated,true);assert.equal(w.course.stomps,1);assert.ok(w.player.vy<0);
  const other=w.course.enemies[1];place(g,other.x,other.y,true,'spring-bank');
  stepCourse(g,{});assert.equal(w.course.falls,1);assert.equal(w.player.x,100);assert.equal(w.course.stomps,1);
});
test('spring pad launches player high enough to reach the canopy',()=>{
  const g=ready(),w=g.world;place(g,1730,440,true,'spring-bank');
  stepCourse(g,{});assert.ok(w.player.vy<-800);assert.equal(w.player.ground,false);
  for(let i=0;i<25;i++)stepCourse(g,{move:1});
  assert.ok(w.player.y<237);
});
test('underside bonus block activates only once on actual head contact',()=>{
  const g=ready(),w=g.world;place(g,1078,410,true,'orchard-bank');
  stepCourse(g,{jump:true});
  for(let i=0;i<60;i++)stepCourse(g,{});
  assert.equal(w.course.bonus,1);assert.ok(w.course.activated.includes('bump-block'));
  stepCourse(g,{jump:true});for(let i=0;i<60;i++)stepCourse(g,{});
  assert.equal(w.course.bonus,1);
});
test('airborne slam breaks only the designated cracked slab',()=>{
  const g=ready(),w=g.world;place(g,1227,272,false);
  stepCourse(g,{dive:true});assert.ok(w.course.broken.includes('crumble-block'));assert.equal(w.platforms.some(p=>p.id==='crumble-block'),false);assert.ok(w.player.vy>0);
  assert.ok(w.platforms.some(p=>p.id==='orchard-bank'));assert.ok(courseLevel.platforms.some(p=>p.id==='crumble-block'));
});
test('checkpoint rescues a pit fall while preserving collected objectives and reset clears them',()=>{
  const g=ready(),w=g.world;place(g,195,430,true,'west-bank');stepCourse(g,{});
  place(g,1320,410,true,'orchard-bank');stepCourse(g,{});assert.equal(w.course.checkpoint,1);
  place(g,810,w.level.height+50,false);stepCourse(g,{});assert.equal(w.course.falls,1);
  assert.equal(w.player.x,1320);assert.equal(w.player.y,410);assert.equal(w.course.collected,1);
  const reset=ready();assert.equal(reset.world.course.checkpoint,0);assert.equal(reset.world.course.collected,0);
});
test('actual movement and jumps can finish Sunridge Trail without teleporting or falling',()=>{
  const g=ready(),w=g.world;
  const jumps=[[202,265],[580,745],[1360,1430],[1465,1556],[2030,2165],[2500,2750],[2800,2860],[2920,2975],[3150,3210]];
  for(let i=0;i<1000&&!w.course.finished;i++){
    const p=w.player,jump=p.ground&&jumps.some(([lo,hi])=>p.x>=lo&&p.x<=hi);
    stepCourse(g,{move:1,jump});
  }
  assert.equal(w.course.finished,true);assert.equal(w.course.falls,0);assert.equal(w.course.checkpoint,2);
  assert.ok(w.course.collected>=10);assert.equal(w.player.vx,0);
  const x=w.player.x;stepCourse(g,{move:-1});assert.equal(w.player.x,x);
});
