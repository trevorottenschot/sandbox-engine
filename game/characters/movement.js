import {approach,clamp,canStand,moveAndCollide} from '../physics/collision.js';
export function moveActor(a, input, world, cfg, dt) {
  for(const key of ['cool','attack','roll','drop','hitstun','flash','staminaDelay','jumpBuffer','coyote'])
    a[key]=Math.max(0,a[key]-dt);
  if(a.ground)a.coyote=.09;
  if(a.hp<=0){input={};a.aim=null;a.roll=0;}
  const dir=clamp(input.move||0,-1,1);
  a.aim=input.aim??null;
  if(a.aim!==null&&Math.abs(Math.cos(a.aim))>.12)a.face=Math.cos(a.aim)>0?1:-1;
  else if(dir&&a.roll<=0)a.face=Math.sign(dir);
  if(input.jump)a.jumpBuffer=.12;
  const surface=world.platforms.find(p=>p.id===a.groundId);
  if((input.drop||(input.jump&&input.crouch))&&a.ground&&surface?.kind==='oneWay'){
    a.drop=.24;a.ground=false;a.groundId=null;a.coyote=0;a.jumpBuffer=0;a.y+=2;a.vy=60;
  } else if(a.jumpBuffer>0&&a.coyote>0&&a.roll<=0&&a.hitstun<=0){
    a.vy=-cfg.jump;a.ground=false;a.coyote=0;a.jumpBuffer=0;
  }
  if(input.roll&&a.ground&&a.roll<=0&&a.hitstun<=0&&a.stamina>=cfg.rollCost){
    a.rollDuration=a.roll=cfg.rollDuration;a.rollDir=dir?Math.sign(dir):a.face;
    a.stamina-=cfg.rollCost;a.staminaDelay=.35;
  }
  if(a.stamina<=0)a.exhausted=true;
  if(a.stamina>=15)a.exhausted=false;
  a.crouch=!!(input.crouch&&a.ground)||!canStand(a,world.platforms);
  a.run=!!(input.run&&Math.abs(dir)>.15&&!a.exhausted&&a.stamina>0&&!a.crouch&&a.roll<=0&&a.hitstun<=0);
  if(a.run){a.stamina-=cfg.staminaDrain*dt;a.staminaDelay=.35;}
  else if(a.staminaDelay<=0&&a.roll<=0)a.stamina+=cfg.staminaRegen*dt;
  a.stamina=clamp(a.stamina,0,100);
  let target=dir*cfg.speed*(a.run?cfg.sprintMultiplier:a.crouch?cfg.crouchMultiplier:1);
  if(a.roll>0)a.vx=a.rollDir*cfg.rollSpeed;
  else if(a.hitstun<=0){
    const rate=(dir?cfg.acceleration:cfg.friction)*(a.ground?1:cfg.airControl);
    a.vx=approach(a.vx,target,rate*dt);
  } else a.vx=approach(a.vx,0,120*dt);
  a.vy+=cfg.gravity*dt;
  moveAndCollide(a,world,dt);
  if(a.y>world.level.height+150){a.x=world.level.spawn.x;a.y=world.level.spawn.y;a.vx=a.vy=0;}
  a.walkCycle+=Math.abs(a.vx)*dt*.065;
}
