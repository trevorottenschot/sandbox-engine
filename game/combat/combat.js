import {weapons} from '../data/config.js';
import {heightOf} from '../characters/actor.js';
import {segmentBox,clamp} from '../physics/collision.js';
import {actors} from '../world/world.js';
const bodyBox=a=>({x:a.x-19,y:a.y-heightOf(a),w:38,h:heightOf(a)});
const crateBox=c=>({x:c.x-c.w/2,y:c.y-c.h,w:c.w,h:c.h});
export function hitActor(a,damage,dir,cfg,w){
  if(a.hp<=0)return;
  a.hp=Math.max(0,a.hp-damage);a.flash=.15;
  if(a.type!=='dummy'){a.vx=dir*cfg.knockback;a.vy=-130;a.hitstun=.2;a.roll=0;}
  w.effects.push({x:a.x,y:a.y-38,t:.23,max:.23,color:'#ffe4a2'});
}
function hitCrate(c,w){
  c.hp=Math.max(0,c.hp-1);
  w.effects.push({x:c.x,y:c.y-c.h/2,t:.3,max:.3,color:'#dbad75'});
}
function targets(a,w){
  return actors(w).filter(b=>b!==a&&b.hp>0&&(a.type==='player'?b.type!=='player':b.type==='player'));
}
export function attack(a,w,cfg){
  if(a.hp<=0||a.cool>0||a.roll>0||a.hitstun>0)return false;
  const weapon=weapons[a.weapon]||weapons.fists;
  const angle=a.aim??(a.face===1?0:Math.PI);
  const dx=Math.cos(angle),dy=Math.sin(angle),y=a.y-heightOf(a)*.53;
  a.cool=weapon.cooldown;a.attack=a.attackDuration=weapon.duration;
  if(weapon.kind==='ranged'){
    w.shots.push({owner:a.id,x:a.x+dx*17,y:y+dy*17,vx:dx*weapon.speed,vy:dy*weapon.speed,t:1.8,damage:weapon.damage});
    w.effects.push({x:a.x+dx*36,y:y+dy*36,t:.12,max:.12,color:'#fff5bd'});
  } else {
    // A directed swing, not a radial attack; solid surfaces can block it.
    const endX=a.x+dx*weapon.range,endY=y+dy*weapon.range;
    const candidates=w.platforms.map(p=>({box:p,wall:true}));
    for(const b of targets(a,w))candidates.push({box:bodyBox(b),actor:b});
    if(a.type==='player')for(const c of w.crates)if(c.hp>0)candidates.push({box:crateBox(c),crate:c});
    let nearest=null, best=Infinity;
    for(const c of candidates){
      const pad=c.wall?0:9,b=c.box;
      const t=segmentBox(a.x,y,endX,endY,{x:b.x-pad,y:b.y-pad,w:b.w+2*pad,h:b.h+2*pad});
      if(t<best){nearest=c;best=t;}
    }
    if(nearest?.actor)hitActor(nearest.actor,weapon.damage,Math.sign(dx)||a.face,cfg,w);
    if(nearest?.crate)hitCrate(nearest.crate,w);
  }
  return true;
}
export function updateCombat(w,cfg,dt){
  for(const s of w.shots){
    const nx=s.x+s.vx*dt,ny=s.y+s.vy*dt;
    const owner=actors(w).find(a=>a.id===s.owner);
    const candidates=w.platforms.map(p=>({box:p}));
    for(const c of w.crates)if(c.hp>0)candidates.push({box:crateBox(c),crate:c});
    if(owner)for(const b of targets(owner,w))candidates.push({box:bodyBox(b),actor:b});
    let nearest=null,best=Infinity;
    for(const c of candidates){const t=segmentBox(s.x,s.y,nx,ny,c.box);if(t<best){best=t;nearest=c;}}
    if(nearest){
      s.x+=(nx-s.x)*best;s.y+=(ny-s.y)*best;s.t=0;
      if(nearest.actor)hitActor(nearest.actor,s.damage,Math.sign(s.vx)||1,cfg,w);
      if(nearest.crate)hitCrate(nearest.crate,w);
      w.effects.push({x:s.x,y:s.y,t:.15,max:.15,color:'#fff1af'});
    }else{s.x=nx;s.y=ny;s.t-=dt;}
  }
  w.shots=w.shots.filter(s=>s.t>0&&s.x>=0&&s.x<=w.level.width&&s.y>-100&&s.y<w.level.height+100);
  w.effects=w.effects.filter(e=>(e.t-=dt)>0);
}
export function interact(w){
  const p=w.player;if(p.hp<=0)return;
  const nearby=w.dummies.find(d=>Math.abs(d.x-p.x)<105&&Math.abs(d.y-p.y)<85);
  if(nearby){nearby.hp=100;nearby.flash=.15;return;}
  w.botMode=w.botMode==='spar'?'idle':'spar';
}
