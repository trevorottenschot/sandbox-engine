import {approach,clamp,canStand,moveAndCollide} from '../physics/collision.js?v=0.6.2';
import {weapons,releaseAim} from '../data/items.js?v=0.6.2';
import {tickKnockdown} from './actor.js?v=0.6.2';
import {tryClimb} from './ladder.js?v=0.6.2';
import {advanceGait} from './animation.js?v=0.6.2';
function startRoll(a,cfg,dir,paid=false){
  a.rollDuration=a.roll=cfg.rollDuration;a.rollDir=dir;a.face=dir;a.aiming=false;
  if(!paid)a.stamina-=cfg.rollCost;
  a.staminaDelay=.35;a.strike=null;a.attack=0;a.reload=0;a.burst=null;
}
function startDive(a,cfg,dir){
  a.dive=true;a.diveTime=0;a.diveDir=dir;a.face=dir;a.aiming=false;a.tackled=[];a.tackleActive=true;
  a.stamina-=cfg.diveCost;a.staminaDelay=.4;a.strike=null;a.attack=0;a.reload=0;a.burst=null;a.jumpBuffer=0;
  a.vy=a.ground?-205:Math.max(a.vy,145);a.ground=false;a.groundId=null;a.coyote=0;
}
export function moveActor(a,input,world,cfg,dt){
  for(const key of ['cool','attack','roll','drop','hitstun','flash','impact','staminaDelay','jumpBuffer','coyote','landing'])
    a[key]=Math.max(0,a[key]-dt);
  tickKnockdown(a,dt);
  a.tackleActive=false;a.diveLanded=false;
  if(a.carriedBy){a.climbing=null;a.aim=null;a.aiming=false;a.blocking=false;return;} // carrier owns motion
  if(a.ground)a.coyote=.09;
  if(a.hp<=0||a.downed){input={};a.aim=null;a.roll=0;a.dive=false;a.strike=null;a.attack=0;a.jumpBuffer=0;a.coyote=0;}
  const dir=clamp(input.move||0,-1,1);
  if(tryClimb(a,input,world,cfg,dt))return;
  a.aim=input.aim??null;
  const gun=releaseAim(a.weapon);
  a.aiming=!!(gun&&a.reload<=0&&input.aiming&&a.aim!==null&&a.hp>0&&!a.dive&&a.roll<=0&&a.hitstun<=0&&!a.downed);
  const aimLocksFacing=a.aim!==null&&(gun?(a.aiming||input.fire||a.burst?.id===a.weapon):!!weapons[a.weapon]&&input.attack);
  const attackLocksFacing=a.attack>0&&weapons[a.attackKind]?.kind==='melee'&&a.attackKind;
  if(a.dive)a.face=a.diveDir;
  else if(a.roll>0)a.face=a.rollDir;
  else if(attackLocksFacing)a.face=Math.cos(a.attackAngle)>=0?1:-1;
  else if(aimLocksFacing&&Math.abs(Math.cos(a.aim))>.12)a.face=Math.cos(a.aim)>0?1:-1;
  else if(dir)a.face=Math.sign(dir);
  else if(input.face===1||input.face===-1)a.face=input.face;
  if(input.jump)a.jumpBuffer=.12;
  const surface=world.platforms.find(p=>p.id===a.groundId);
  const free=a.roll<=0&&!a.dive&&!a.downed&&a.hitstun<=0;
  if(free&&(input.drop||(input.jump&&input.crouch))&&a.ground&&surface?.kind==='oneWay'){
    a.drop=.24;a.ground=false;a.groundId=null;a.coyote=0;a.jumpBuffer=0;a.y+=2;a.vy=60;
  }else if(free&&a.jumpBuffer>0&&a.coyote>0){
    a.vy=-cfg.jump;a.ground=false;a.coyote=0;a.jumpBuffer=0;
  }
  // One context-sensitive action: crouch rolls; moving upright dives;
  // a stationary upright press is intentionally reserved for a future move.
  a.crouch=!a.downed&&(!a.dive&&!!(input.crouch&&a.ground)||!canStand(a,world));
  const dashDir=Math.abs(dir)>.15?Math.sign(dir):a.face;
  if(free&&(input.dive||input.roll)){
    if(a.crouch&&a.ground&&a.stamina>=cfg.rollCost)startRoll(a,cfg,dashDir);
    else if(!a.crouch&&Math.abs(dir)>.15&&a.stamina>=cfg.diveCost)startDive(a,cfg,dashDir);
  }
  // Ducking automatically guards; starting an attack or aiming lowers guard
  // temporarily so crouched combat is still available.
  a.blocking=!!(!world.course&&world.match?.mode!=='crystals'&&a.crouch&&a.ground&&a.roll<=0&&!a.dive&&!a.downed&&a.attack<=0&&a.hitstun<=0&&a.stamina>=8&&a.hp>0&&!input.attack&&!input.fire&&!a.aiming);
  a.run=(!!world.course||world.match?.mode==='crystals')&&Math.abs(dir)>.65&&!a.crouch; // Chase uses a brisk platforming gait; no sprint input.
  if(a.staminaDelay<=0&&a.roll<=0&&!a.dive&&!a.blocking)a.stamina+=cfg.staminaRegen*dt;
  a.stamina=clamp(a.stamina,0,100);
  const movementMultiplier=Math.min(a.crouch||a.blocking?cfg.crouchMultiplier:1,a.aiming?cfg.aimSpeedMultiplier:1);
  const target=dir*cfg.speed*movementMultiplier*(a.speedBoost>0?1.5:1);
  // Enter aim immediately instead of sliding at the old walking speed.
  if(a.aiming)a.vx=clamp(a.vx,-cfg.speed*movementMultiplier,cfg.speed*movementMultiplier);
  if(a.dive){a.diveTime+=dt;a.tackleActive=a.diveTime<=.6;a.vx=a.diveDir*cfg.diveSpeed*(a.diveTime>.6?.55:1);}
  else if(a.roll>0)a.vx=a.rollDir*cfg.rollSpeed;
  else if(a.downed)a.vx=approach(a.vx,0,(a.ground?900:120)*dt);
  else if(a.hitstun<=0){
    const rate=(dir?cfg.acceleration:cfg.friction)*(a.ground?1:cfg.airControl);
    a.vx=approach(a.vx,target,rate*dt);
  }else a.vx=approach(a.vx,0,120*dt);
  const oldX=a.x,wasGround=a.ground;
  // Slightly softer gravity lengthens dives without altering ordinary jumps.
  a.vy+=cfg.gravity*(a.dive?cfg.diveGravityMultiplier:1)*dt;
  const landingSpeed=a.vy;
  moveAndCollide(a,world,dt);
  if(!wasGround&&a.ground&&landingSpeed>170&&!a.dive&&!a.downed&&a.roll<=0&&a.hp>0)a.landing=.16;
  // Visual turn blend, separate from physics and combat facing. Stop always
  // returns to the original front-facing idle expression.
  const urgency=Math.min(1,Math.abs(a.vx)/75);
  const turnTarget=a.type==='dummy'||a.hp<=0||a.downed||a.carriedBy?0:Math.max(urgency,(a.aiming||a.attack>0||!a.ground)? .95:0);
  a.profile=approach(a.profile??0,turnTarget,dt*(turnTarget>(a.profile??0)?13:8));
  // A successful dive always ends in a ground roll without charging stamina twice.
  if(a.dive&&a.ground){a.dive=false;a.diveLanded=true;startRoll(a,cfg,a.diveDir,true);}
  if(!world.course&&a.y>world.level.height+150){a.x=world.level.spawn.x;a.y=world.level.spawn.y;a.vx=a.vy=0;a.climbing=null;a.dive=false;a.roll=0;a.downed=false;a.downTime=0;a.downElapsed=0;}
  if(!a.dive&&!a.downed&&a.roll<=0&&a.hitstun<=0&&!attackLocksFacing&&!aimLocksFacing&&Math.abs(a.vx)>8)
    a.face=Math.sign(a.vx);
  if(a.ground&&!a.dive&&!a.downed&&a.roll<=0&&a.hp>0)
    a.walkCycle=advanceGait(a.walkCycle,world.match?.mode==='crystals'&&Math.abs(a.x-oldX)>world.level.width/2?a.vx*dt:a.x-oldX,a.run);
}
