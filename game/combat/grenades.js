import {SIM_STEP} from '../data/config.js?v=0.6.0';
import {items} from '../data/items.js?v=0.6.0';
import {segmentBox} from '../physics/collision.js?v=0.6.0';
import {heightOf} from '../characters/actor.js?v=0.6.0';
import {propSurfaces} from '../world/objects.js?v=0.6.0';
import {queueBlast} from './environment.js?v=0.6.0';
const radius=6;
function grenadeLaunch(a,angle){
  const d=items.grenade,dx=Math.cos(angle),dy=Math.sin(angle);
  return {owner:a.id,x:a.x+dx*18,y:a.y-heightOf(a)*.53+dy*18,vx:dx*d.speed,vy:dy*d.speed-100,fuse:d.fuse};
}
export function throwGrenade(a,w,angle){w.grenades.push(grenadeLaunch(a,angle));}
function bounce(b,surfaces,dt){
  const nx=b.x+b.vx*dt,ny=b.y+b.vy*dt;
  let nearest=null,best=Infinity;
  for(const q of surfaces){
    if(q.kind==='oneWay'&&(b.vy<0||b.y>q.y-radius+.05))continue;
    const box={x:q.x-radius,y:q.y-radius,w:q.w+2*radius,h:q.h+2*radius};
    const t=segmentBox(b.x,b.y,nx,ny,box);
    if(t<best){best=t;nearest={box,q};}
  }
  if(!nearest){b.x=nx;b.y=ny;return false;}
  const box=nearest.box;
  b.x+=(nx-b.x)*best;b.y+=(ny-b.y)*best;
  const choices=[['left',Math.abs(b.x-box.x)],['right',Math.abs(b.x-box.x-box.w)],['top',Math.abs(b.y-box.y)],['bottom',Math.abs(b.y-box.y-box.h)]];
  const side=nearest.q.kind==='oneWay'?'top':choices.sort((a,c)=>a[1]-c[1])[0][0];
  if(side==='top'){b.y=box.y-.02;b.vy=Math.abs(b.vy)<35?0:-Math.abs(b.vy)*.45;b.vx*=.78;}
  else if(side==='bottom'){b.y=box.y+box.h+.02;b.vy=Math.abs(b.vy)*.4;}
  else if(side==='left'){b.x=box.x-.02;b.vx=-Math.abs(b.vx)*.5;}
  else{b.x=box.x+box.w+.02;b.vx=Math.abs(b.vx)*.5;}
  return true;
}
// Shared advance step: the preview uses the same launch, gravity, swept
// collision, radius and bounds as the thrown grenade, without side effects.
function advanceGrenade(b,w,cfg,dt,surfaces){
  b.vy+=cfg.gravity*.7*dt;
  const hit=bounce(b,surfaces,dt);
  if(b.x<radius||b.x>w.level.width-radius){
    b.x=Math.max(radius,Math.min(w.level.width-radius,b.x));b.vx*=-.5;return true;
  }
  return hit;
}
export function grenadeTrajectory(a,w,cfg,angle){
  const b=grenadeLaunch(a,angle),surfaces=[...w.platforms,...propSurfaces(w)];
  const points=[{x:b.x,y:b.y}];
  // A brief first-flight guide, not a prediction of future moving props
  // or the eventual explosion. End at the first bounce to keep it legible.
  for(let i=0;i<Math.min(Math.round(.45/SIM_STEP),Math.ceil(b.fuse/SIM_STEP));i++){
    const hit=advanceGrenade(b,w,cfg,SIM_STEP,surfaces);
    points.push({x:b.x,y:b.y});
    if(hit)break;
  }
  return points;
}
export function updateGrenades(w,cfg,dt){
  const d=items.grenade;if(!w.grenades.length)return;
  const surfaces=[...w.platforms,...propSurfaces(w)];
  for(const b of w.grenades){
    advanceGrenade(b,w,cfg,dt,surfaces);
    b.fuse-=dt;
    if(b.fuse<=0)queueBlast(w,b.x,b.y,d);
  }
  w.grenades=w.grenades.filter(b=>b.fuse>0&&b.y<w.level.height+150);
}
