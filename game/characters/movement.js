import {approach,clamp,canStand,moveAndCollide} from '../physics/collision.js?v=0.3.1';
import {advanceGait} from './animation.js?v=0.3.1';
function startRoll(a,cfg,dir,paid=false){
  a.rollDuration=a.roll=cfg.rollDuration;a.rollDir=dir;
  if(!paid)a.stamina-=cfg.rollCost;
  a.staminaDelay=.35;a.strike=null;a.attack=0;
}
function startDive(a,cfg,dir){
  a.dive=true;a.diveTime=0;a.diveDir=dir;a.tackled=[];a.tackleActive=true;
  a.stamina-=cfg.diveCost;a.staminaDelay=.4;a.strike=null;a.attack=0;a.jumpBuffer=0;
  a.vy=a.ground?-205:Math.max(a.vy,145);a.ground=false;a.groundId=null;a.coyote=0;
}
export function moveActor(a,input,world,cfg,dt){
  for(const key of ['cool','attack','roll','drop','hitstun','flash','impact','staminaDelay','jumpBuffer','coyote'])
    a[key]=Math.max(0,a[key]-dt);
  a.tackleActive=false;
  if(a.ground)a.coyote=.09;
  if(a.hp<=0){input={};a.aim=null;a.roll=0;a.dive=false;a.strike=null;a.attack=0;}
  const dir=clamp(input.move||0,-1,1);
  a.aim=input.aim??null;
  const aimLocksFacing=a.aim!==null&&(input.aiming!==false||input.attack||input.block||a.weapon!=='fists');
  const attackLocksFacing=a.attack>0&&a.attackKind!=='pistol'&&a.attackKind;
  if(a.dive)a.face=a.diveDir;
  else if(a.roll>0)a.face=a.rollDir;
  else if(attackLocksFacing)a.face=Math.cos(a.attackAngle)>=0?1:-1;
  else if(aimLocksFacing&&Math.abs(Math.cos(a.aim))>.12)a.face=Math.cos(a.aim)>0?1:-1;
  else if(dir)a.face=Math.sign(dir);
  if(input.jump)a.jumpBuffer=.12;
  const surface=world.platforms.find(p=>p.id===a.groundId);
  const free=a.roll<=0&&!a.dive&&a.hitstun<=0;
  if(free&&(input.drop||(input.jump&&input.crouch))&&a.ground&&surface?.kind==='oneWay'){
    a.drop=.24;a.ground=false;a.groundId=null;a.coyote=0;a.jumpBuffer=0;a.y+=2;a.vy=60;
  }else if(free&&a.jumpBuffer>0&&a.coyote>0){
    a.vy=-cfg.jump;a.ground=false;a.coyote=0;a.jumpBuffer=0;
  }
  const wantDive=input.dive||(input.roll&&(!a.ground||input.run));
  const dashDir=dir?Math.sign(dir):a.face;
  if(free&&wantDive&&a.stamina>=cfg.diveCost)startDive(a,cfg,dashDir);
  else if(free&&!wantDive&&input.roll&&a.ground&&a.stamina>=cfg.rollCost)startRoll(a,cfg,dashDir);
  if(a.stamina<=0)a.exhausted=true;
  if(a.stamina>=15)a.exhausted=false;
  a.crouch=!a.dive&&!!(input.crouch&&a.ground)||!canStand(a,world.platforms);
  a.blocking=!!(input.block&&a.ground&&a.roll<=0&&!a.dive&&a.attack<=0&&a.hitstun<=0&&a.stamina>0&&a.hp>0);
  a.run=!!(input.run&&Math.abs(dir)>.15&&!a.exhausted&&a.stamina>0&&!a.crouch&&!a.blocking&&a.roll<=0&&!a.dive&&a.hitstun<=0);
  if(a.run){a.stamina-=cfg.staminaDrain*dt;a.staminaDelay=.35;}
  else if(a.staminaDelay<=0&&a.roll<=0&&!a.dive&&!a.blocking)a.stamina+=cfg.staminaRegen*dt;
  a.stamina=clamp(a.stamina,0,100);
  const target=dir*cfg.speed*(a.run?cfg.sprintMultiplier:a.crouch||a.blocking?cfg.crouchMultiplier:1);
  if(a.dive){a.diveTime+=dt;a.tackleActive=a.diveTime<=.6;a.vx=a.diveDir*cfg.diveSpeed*(a.diveTime>.6?.55:1);}
  else if(a.roll>0)a.vx=a.rollDir*cfg.rollSpeed;
  else if(a.hitstun<=0){
    const rate=(dir?cfg.acceleration:cfg.friction)*(a.ground?1:cfg.airControl);
    a.vx=approach(a.vx,target,rate*dt);
  }else a.vx=approach(a.vx,0,120*dt);
  const oldX=a.x;
  a.vy+=cfg.gravity*dt;
  moveAndCollide(a,world,dt);
  // A successful dive always ends in a ground roll without charging stamina twice.
  if(a.dive&&a.ground){a.dive=false;startRoll(a,cfg,a.diveDir,true);}
  if(a.y>world.level.height+150){a.x=world.level.spawn.x;a.y=world.level.spawn.y;a.vx=a.vy=0;a.dive=false;a.roll=0;}
  if(!a.dive&&a.roll<=0&&a.hitstun<=0&&!attackLocksFacing&&!aimLocksFacing&&Math.abs(a.vx)>8)
    a.face=Math.sign(a.vx);
  if(a.ground&&!a.dive&&a.roll<=0&&a.hp>0)
    a.walkCycle=advanceGait(a.walkCycle,a.x-oldX,a.run);
}
