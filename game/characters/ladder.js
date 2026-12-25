import {clamp,approach,horizontalPosition} from '../physics/collision.js?v=0.6.0';
import {propSurfaces} from '../world/objects.js?v=0.6.0';
import {halfWidth} from './actor.js?v=0.6.0';
// Ladders have no collision volume. They only suspend gravity while grabbed.
export function tryClimb(a,input,world,cfg,dt){
  const vertical=clamp(input.climb||0,-1,1),horizontal=input.move||0;
  const active=a.climbing;
  const stop=()=>{a.climbing=null;return false;};
  if(a.hp<=0||a.downed||a.carriedBy||a.roll>0||a.dive||a.hitstun>0||input.dive)return stop();
  if(active&&(input.ladderJump||Math.abs(horizontal)>.65&&Math.abs(vertical)<.4)){
    if(input.ladderJump){a.vy=-cfg.jump;a.ground=false;a.coyote=0;}
    return stop();
  }
  if(!active&&input.ladderJump)return false;
  const ladder=(world.ladders??[]).find(l=>active===l.id||(!active&&Math.abs(vertical)>.35&&Math.abs(a.x-l.x-l.w/2)<=l.w/2+halfWidth&&a.y>=l.y-4&&a.y<=l.y+l.h+4));
  if(!ladder)return stop();
  const center=ladder.x+ladder.w/2;
  if(Math.abs(a.x-center)>ladder.w/2+halfWidth+5||a.y<ladder.y-5||a.y>ladder.y+ladder.h+5)return stop();
  const oldY=a.y,oldX=a.x;
  a.crouch=false;
  a.x=horizontalPosition(a,world,approach(a.x,center,240*dt)-a.x);
  let next=clamp(a.y+vertical*(cfg.climbSpeed??145)*dt,ladder.y,ladder.y+ladder.h);
  const h=64;
  for(const p of [...world.platforms,...propSurfaces(world)]){
    if(p.kind!=='solid'||a.x+halfWidth<=p.x+.01||a.x-halfWidth>=p.x+p.w-.01)continue;
    if(next>oldY&&oldY<=p.y+.05&&next>=p.y)next=Math.min(next,p.y);
    if(next<oldY&&oldY-h>=p.y+p.h-.05&&next-h<=p.y+p.h)next=Math.max(next,p.y+p.h+h);
    if(next>p.y+.01&&next-h<p.y+p.h-.01){a.x=oldX;next=oldY;}
  }
  a.y=next;a.climbing=ladder.id;a.climbCycle+=(Math.abs(next-oldY))*.12;
  a.vx=a.vy=0;a.ground=false;a.groundId=null;a.coyote=a.jumpBuffer=0;
  a.aim=null;a.aiming=a.blocking=false;a.reload=a.attack=0;a.burst=a.strike=null;
  a.profile=approach(a.profile??0,.45,dt*8);
  if(a.staminaDelay<=0)a.stamina=Math.min(100,a.stamina+cfg.staminaRegen*dt);
  return true;
}
