import {weapons,aerialKick} from '../data/config.js?v=0.3.3';
import {heightOf} from '../characters/actor.js?v=0.3.3';
import {segmentBox,clamp} from '../physics/collision.js?v=0.3.3';
import {verticallyOverlap,bodySeparation} from '../physics/bodies.js?v=0.3.3';
import {actors} from '../world/world.js?v=0.3.3';
const bodyBox=a=>({x:a.x-19,y:a.y-heightOf(a),w:38,h:heightOf(a)});
const crateBox=c=>({x:c.x-c.w/2,y:c.y-c.h,w:c.w,h:c.h});
function effect(w,x,y,color,kind='impact',label=''){
  w.effects.push({x,y,t:kind==='text'?.65:.25,max:kind==='text'?.65:.25,color,kind,label});
}
function frontGuard(a,dir){
  return a.blocking&&a.stamina>=8&&a.face===-Math.sign(dir);
}
export function hitActor(a,damage,dir,cfg,w,{strength=1,stun=.23,launch=-140,tackle=false}={}){
  if(a.hp<=0)return false;
  const blocked=frontGuard(a,dir);
  if(blocked){a.stamina=Math.max(0,a.stamina-(tackle?20:Math.max(8,damage*.75)));a.staminaDelay=.55;damage=Math.round(damage*.25);strength*=.28;stun*=.35;launch=0;}
  a.hp=Math.max(0,a.hp-damage);a.flash=.15;a.impact=blocked?.13:.28;a.hitDirection=dir||1;
  if(a.type!=='dummy'){
    a.vx=dir*cfg.knockback*strength;a.vy=launch;a.hitstun=stun;a.roll=0;a.dive=false;a.tackleActive=false;
    a.strike=null;a.attack=0;a.blocking=false;a.aiming=false;
    if(launch<0){a.ground=false;a.coyote=0;}
  }
  if(tackle){
    // A tackle is non-damaging, but always takes the victim down. Guard
    // still reduces launch/slide and costs stamina. A dummy tips in place.
    a.downed=true;a.downTime=cfg.knockdownDuration;a.downElapsed=0;a.downDirection=dir||1;
    a.crouch=false;a.aiming=false;a.blocking=false;a.roll=0;a.dive=false;
    a.attack=0;a.strike=null;a.jumpBuffer=0;a.coyote=0;
  }
  const color=blocked?'#82d6f7':tackle?'#fff0a2':'#ffe0a0';
  effect(w,a.x,a.y-heightOf(a)*.55,color);
  effect(w,a.x,a.y-heightOf(a)-8,color,'text',tackle?'TAKEDOWN':blocked?'BLOCK '+damage:String(damage));
  return true;
}
function hitCrate(c,w){c.hp=Math.max(0,c.hp-1);effect(w,c.x,c.y-c.h/2,'#dbad75');}
function targets(a,w){return actors(w).filter(b=>b!==a&&b.hp>0&&(a.type==='player'?b.type!=='player':b.type==='player'));}
function strikeMelee(a,w,cfg,move){
  const {angle,range,damage,kind}=move,dx=Math.cos(angle),dy=Math.sin(angle);
  const y=a.y-(kind==='kick'?19:heightOf(a)*.53),endX=a.x+dx*range,endY=y+dy*range;
  const candidates=w.platforms.map(p=>({box:p,wall:true}));
  for(const b of targets(a,w))candidates.push({box:bodyBox(b),actor:b});
  if(a.type==='player')for(const c of w.crates)if(c.hp>0)candidates.push({box:crateBox(c),crate:c});
  let nearest=null,best=Infinity;
  for(const c of candidates){
    const pad=c.wall?0:9,b=c.box;
    const t=segmentBox(a.x,y,endX,endY,{x:b.x-pad,y:b.y-pad,w:b.w+2*pad,h:b.h+2*pad});
    if(t<best){nearest=c;best=t;}
  }
  const dir=Math.sign(dx)||a.face,impactX=a.x+dx*range*Math.min(1,best),impactY=y+dy*range*Math.min(1,best);
  if(nearest?.actor)hitActor(nearest.actor,damage,dir,cfg,w,{strength:kind==='kick'?1.42:kind==='sword'?1.12:1,stun:kind==='kick'?.31:.23,launch:kind==='kick'?-185:-140});
  if(nearest?.crate)hitCrate(nearest.crate,w);
  if(nearest?.wall)effect(w,impactX,impactY,'#c7c5b0');
}
export function attack(a,w,cfg){
  if(a.hp<=0||a.cool>0||a.roll>0||a.dive||a.downed||a.hitstun>0||a.blocking)return false;
  const weapon=a.weapon==='fists'&&!a.ground?aerialKick:weapons[a.weapon]||weapons.fists;
  const angle=a.weapon==='fists'?(a.face===1?0:Math.PI):(a.aim??(a.face===1?0:Math.PI)),dx=Math.cos(angle),dy=Math.sin(angle),y=a.y-heightOf(a)*.53;
  a.cool=weapon.cooldown;a.attack=a.attackDuration=weapon.duration;a.attackKind=weapon.move;a.attackAngle=angle;
  if(Math.abs(dx)>.12)a.face=Math.sign(dx);
  if(weapon.kind==='ranged'){
    w.shots.push({owner:a.id,x:a.x+dx*17,y:y+dy*17,vx:dx*weapon.speed,vy:dy*weapon.speed,t:1.8,damage:weapon.damage});
    effect(w,a.x+dx*47,y+dy*47,'#fff5bd');
  }else{
    // Direction is locked through the wind-up and the active hit frame.
    a.strike={time:weapon.windup,angle,range:weapon.range,damage:weapon.damage,kind:weapon.move};
  }
  return true;
}
export function resolveTackles(w,cfg,previous){
  for(const a of actors(w)){
    if(!a.tackleActive||a.hp<=0)continue;
    const old=previous.get(a.id)??a.x;
    for(const b of targets(a,w)){
      if(b.downed||a.tackled.includes(b.id)||!verticallyOverlap(a,b))continue;
      const before=b.x-old,after=b.x-a.x,dir=a.diveDir;
      if(before*dir<-6||after*dir>bodySeparation||after*dir<-bodySeparation)continue;
      a.tackled.push(b.id);
      hitActor(b,0,dir,cfg,w,{strength:cfg.tackleKnockback/Math.max(1,cfg.knockback),stun:.49,launch:-210,tackle:true});
    }
  }
}
export function updateCombat(w,cfg,dt){
  for(const a of actors(w)){
    if(!a.strike)continue;
    if(a.hp<=0||a.downed||a.hitstun>0||a.dive||a.roll>0){a.strike=null;continue;}
    a.strike.time-=dt;
    if(a.strike.time<=1e-8){const move=a.strike;a.strike=null;strikeMelee(a,w,cfg,move);}
  }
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
      effect(w,s.x,s.y,'#fff1af');
    }else{s.x=nx;s.y=ny;s.t-=dt;}
  }
  w.shots=w.shots.filter(s=>s.t>0&&s.x>=0&&s.x<=w.level.width&&s.y>-100&&s.y<w.level.height+100);
  w.effects=w.effects.filter(e=>(e.t-=dt)>0);
}
export function interact(w){
  const p=w.player;if(p.hp<=0||p.downed)return;
  const pickup=w.pickups.filter(d=>Math.abs(d.x-p.x)<90&&Math.abs(d.y-p.y)<70).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0];
  if(pickup){p.weapon=pickup.weapon;w.pickups=w.pickups.filter(e=>e!==pickup);effect(w,p.x,p.y-72,'#f5dd94','text','EQUIPPED');return;}
  const nearby=w.dummies.find(d=>Math.abs(d.x-p.x)<105&&Math.abs(d.y-p.y)<85);
  if(nearby){nearby.hp=100;nearby.flash=.15;nearby.impact=0;nearby.downed=false;nearby.downTime=0;nearby.downElapsed=0;return;}
  w.botMode=w.botMode==='spar'?'idle':'spar';
}
