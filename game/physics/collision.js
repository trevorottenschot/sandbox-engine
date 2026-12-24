import {heightOf,halfWidth} from '../characters/actor.js?v=0.3.1';
export const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
export const approach=(v,target,delta)=>v<target?Math.min(v+delta,target):Math.max(v-delta,target);
const overlap=(a,b,c,d)=>a<d-0.01&&b>c+0.01;
export function canStand(a,platforms) {
  return !platforms.some(p=>p.kind==='solid'&&overlap(a.x-halfWidth,a.x+halfWidth,p.x,p.x+p.w)&&overlap(a.y-64,a.y,p.y,p.y+p.h));
}
export function horizontalPosition(a,world,delta) {
  const h=heightOf(a),oldX=a.x;
  let nx=clamp(oldX+delta,halfWidth,world.level.width-halfWidth);
  for(const p of world.platforms){
    if(p.kind!=='solid'||!overlap(a.y-h,a.y,p.y,p.y+p.h))continue;
    if(delta>0&&oldX+halfWidth<=p.x+.01&&nx+halfWidth>=p.x)nx=Math.min(nx,p.x-halfWidth);
    else if(delta<0&&oldX-halfWidth>=p.x+p.w-.01&&nx-halfWidth<=p.x+p.w)nx=Math.max(nx,p.x+p.w+halfWidth);
  }
  return nx;
}
export function moveAndCollide(a,world,dt) {
  const ps=world.platforms,h=heightOf(a),oldY=a.y;
  const target=a.x+a.vx*dt,nx=horizontalPosition(a,world,a.vx*dt);
  if(Math.abs(nx-target)>.01)a.vx=0;
  a.x=nx; let ny=oldY+a.vy*dt; a.ground=false;a.groundId=null;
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
