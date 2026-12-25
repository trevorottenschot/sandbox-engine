import {propSurfaces} from '../world/objects.js?v=0.6.1';
import {pushProp} from './props.js?v=0.6.1';
import {heightOf,halfWidth} from '../characters/actor.js?v=0.6.1';
export const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
export const approach=(v,target,delta)=>v<target?Math.min(v+delta,target):Math.max(v-delta,target);
const overlap=(a,b,c,d)=>a<d-0.01&&b>c+0.01;
export function canStand(a,world) {
  const platforms=Array.isArray(world)?world:[...world.platforms,...propSurfaces(world)];
  return !platforms.some(p=>p.kind==='solid'&&overlap(a.x-halfWidth,a.x+halfWidth,p.x,p.x+p.w)&&overlap(a.y-64,a.y,p.y,p.y+p.h));
}
export function horizontalPosition(a,world,delta,allowPush=false) {
  const h=heightOf(a),oldX=a.x;
  const loop=world.match?.mode==='crystals';
  let nx=loop?oldX+delta:clamp(oldX+delta,halfWidth,world.level.width-halfWidth);
  for(const p of [...world.platforms,...propSurfaces(world)].sort((a,b)=>delta>0?a.x-b.x:(b.x+b.w)-(a.x+a.w))){
    if(p.kind!=='solid'||!overlap(a.y-h,a.y,p.y,p.y+p.h))continue;
    if(delta>0&&oldX+halfWidth<=p.x+.01&&nx+halfWidth>=p.x){
      const moved=allowPush&&p.prop?pushProp(p.prop,world,nx+halfWidth-p.x,a):0;nx=Math.min(nx,p.x-halfWidth+moved);
    }else if(delta<0&&oldX-halfWidth>=p.x+p.w-.01&&nx-halfWidth<=p.x+p.w){
      const moved=allowPush&&p.prop?pushProp(p.prop,world,nx-halfWidth-p.x-p.w,a):0;nx=Math.max(nx,p.x+p.w+halfWidth+moved);
    }
  }
  return nx;
}
export function moveAndCollide(a,world,dt) {
  const h=heightOf(a),oldY=a.y;
  const target=a.x+a.vx*dt,nx=horizontalPosition(a,world,a.vx*dt,true);
  if(Math.abs(nx-target)>.01)a.vx=(nx-a.x)/dt;
  const ps=[...world.platforms,...propSurfaces(world)];
  a.x=world.match?.mode==='crystals'?((nx%world.level.width)+world.level.width)%world.level.width:nx; let ny=oldY+a.vy*dt; a.ground=false;a.groundId=null;
  if(a.vy>=0){
    let landing=null;
    for(const p of ps){
      if(p.kind==='oneWay'&&a.drop>0)continue;
      if(!overlap(a.x-halfWidth,a.x+halfWidth,p.x,p.x+p.w))continue;
      if(oldY<=p.y+.05&&ny>=p.y&&(!landing||p.y<landing.y))landing=p;
    }
    if(landing){ny=landing.y;a.vy=0;a.ground=true;a.groundId=landing.id;}
  } else {
    for(const p of ps){
      if(p.kind!=='solid'||!overlap(a.x-halfWidth,a.x+halfWidth,p.x,p.x+p.w))continue;
      const bottom=p.y+p.h;
      if(oldY-h>=bottom-.05&&ny-h<=bottom){ny=Math.max(ny,bottom+h);a.vy=0;}
    }
  }
  a.y=ny;
}
// Segment vs box: returns time of impact in [0,1], or Infinity.
export function segmentBox(x,y,nx,ny,box){
  let low=0,high=1;
  for(const [v,d,min,max] of [[x,nx-x,box.x,box.x+box.w],[y,ny-y,box.y,box.y+box.h]]){
    if(Math.abs(d)<1e-8){if(v<min||v>max)return Infinity;continue;}
    let t0=(min-v)/d,t1=(max-v)/d;if(t0>t1)[t0,t1]=[t1,t0];
    low=Math.max(low,t0);high=Math.min(high,t1);if(low>high)return Infinity;
  }
  return low;
}
