import {items} from '../data/items.js?v=0.4.1';
import {segmentBox} from '../physics/collision.js?v=0.4.1';
import {heightOf} from '../characters/actor.js?v=0.4.1';
import {propSurfaces} from '../world/objects.js?v=0.4.1';
import {queueBlast} from './environment.js?v=0.4.1';
const radius=6;
export function throwGrenade(a,w,angle){
  const d=items.grenade,dx=Math.cos(angle),dy=Math.sin(angle);
  w.grenades.push({owner:a.id,x:a.x+dx*18,y:a.y-heightOf(a)*.53+dy*18,vx:dx*d.speed,vy:dy*d.speed-100,fuse:d.fuse});
}
function bounce(b,w,dt){
  const nx=b.x+b.vx*dt,ny=b.y+b.vy*dt;
  let nearest=null,best=Infinity;
  for(const q of [...w.platforms,...propSurfaces(w)]){
    if(q.kind==='oneWay'&&(b.vy<0||b.y>q.y-radius+.05))continue;
    const box={x:q.x-radius,y:q.y-radius,w:q.w+2*radius,h:q.h+2*radius};
    const t=segmentBox(b.x,b.y,nx,ny,box);
    if(t<best){best=t;nearest={box,q};}
  }
  if(!nearest){b.x=nx;b.y=ny;return;}
  const box=nearest.box;
  b.x+=(nx-b.x)*best;b.y+=(ny-b.y)*best;
  const choices=[['left',Math.abs(b.x-box.x)],['right',Math.abs(b.x-box.x-box.w)],['top',Math.abs(b.y-box.y)],['bottom',Math.abs(b.y-box.y-box.h)]];
  const side=nearest.q.kind==='oneWay'?'top':choices.sort((a,c)=>a[1]-c[1])[0][0];
  if(side==='top'){b.y=box.y-.02;b.vy=Math.abs(b.vy)<35?0:-Math.abs(b.vy)*.45;b.vx*=.78;}
  else if(side==='bottom'){b.y=box.y+box.h+.02;b.vy=Math.abs(b.vy)*.4;}
  else if(side==='left'){b.x=box.x-.02;b.vx=-Math.abs(b.vx)*.5;}
  else{b.x=box.x+box.w+.02;b.vx=Math.abs(b.vx)*.5;}
}
export function updateGrenades(w,cfg,dt){
  const d=items.grenade;
  for(const b of w.grenades){
    b.vy+=cfg.gravity*.7*dt;bounce(b,w,dt);
    if(b.x<radius||b.x>w.level.width-radius){b.x=Math.max(radius,Math.min(w.level.width-radius,b.x));b.vx*=-.5;}
    b.fuse-=dt;
    if(b.fuse<=0)queueBlast(w,b.x,b.y,d);
  }
  w.grenades=w.grenades.filter(b=>b.fuse>0&&b.y<w.level.height+150);
}
