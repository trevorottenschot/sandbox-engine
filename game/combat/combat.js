import {items,weapons} from '../data/items.js?v=0.6.1';
import {activeStack,consumeActive,countItem,removeItem} from '../items/inventory.js?v=0.6.1';
import {collectNearby} from '../items/ground.js?v=0.6.1';
import {allObjects,objectBox} from '../world/objects.js?v=0.6.1';
import {damageObject,resolveBlasts} from './environment.js?v=0.6.1';
export {damageObject} from './environment.js?v=0.6.1';
import {throwGrenade,updateGrenades} from './grenades.js?v=0.6.1';
import {heightOf} from '../characters/actor.js?v=0.6.1';
import {segmentBox} from '../physics/collision.js?v=0.6.1';
import {releaseCarry} from './tackle.js?v=0.6.1';
export {resolveTackles} from './tackle.js?v=0.6.1';
import {actors,canFight} from '../world/world.js?v=0.6.1';
const bodyBox=a=>({x:a.x-19,y:a.y-heightOf(a),w:38,h:heightOf(a)});
function effect(w,x,y,color,kind='impact',label=''){
  w.effects.push({x,y,t:kind==='text'?.65:.25,max:kind==='text'?.65:.25,color,kind,label});
}
function frontGuard(a,dir){
  return a.blocking&&a.stamina>=8&&a.face===-Math.sign(dir);
}
export function hitActor(a,damage,dir,cfg,w,{strength=1,stun=.23,launch=-140,tackle=false}={}){
  if(a.hp<=0||a.invulnerable>0||['race','crystals'].includes(w.match?.mode))return false;
  const blocked=frontGuard(a,dir);
  if(blocked){a.stamina=Math.max(0,a.stamina-(tackle?20:Math.max(8,damage*.75)));a.staminaDelay=.55;damage=Math.round(damage*.25);strength*=.28;stun*=.35;launch=0;}
  a.reload=0;a.burst=null;a.hp=Math.max(0,a.hp-damage);a.flash=.15;a.impact=blocked?.13:.28;a.hitDirection=dir||1;
  if(a.type!=='dummy'){
    a.vx=dir*cfg.knockback*strength;a.vy=launch;a.hitstun=stun;a.roll=0;a.dive=false;a.tackleActive=false;
    a.strike=null;a.attack=0;a.blocking=false;a.aiming=false;
    if(launch<0){a.ground=false;a.coyote=0;}
  }
  if(tackle){
    // Direct knockdown-capable hit. Dive carries use the separate tackle
    // lifecycle and release the victim only on landing.
    a.downed=true;a.downTime=cfg.knockdownDuration;a.downElapsed=0;a.downDirection=dir||1;
    a.crouch=false;a.aiming=false;a.blocking=false;a.roll=0;a.dive=false;
    a.attack=0;a.strike=null;a.jumpBuffer=0;a.coyote=0;
  }
  if(a.carryTarget)releaseCarry(a,w,cfg);
  if(a.carriedBy){
    const owner=actors(w).find(b=>b.id===a.carriedBy);
    if(owner)releaseCarry(owner,w,cfg);
  }
  const color=blocked?'#82d6f7':tackle?'#fff0a2':'#ffe0a0';
  effect(w,a.x,a.y-heightOf(a)*.55,color);
  effect(w,a.x,a.y-heightOf(a)-8,color,'text',tackle?'TAKEDOWN':blocked?'BLOCK '+damage:String(damage));
  return true;
}
function targets(a,w){return actors(w).filter(b=>canFight(a,b,w));}
function strikeMelee(a,w,cfg,move){
  const {angle,range,damage}=move,dx=Math.cos(angle),dy=Math.sin(angle);
  const y=a.y-heightOf(a)*.53,endX=a.x+dx*range,endY=y+dy*range;
  const candidates=w.platforms.map(p=>({box:p,wall:true}));
  for(const b of targets(a,w))candidates.push({box:bodyBox(b),actor:b});
  for(const c of allObjects(w))if(a.type==='player'||c.type==='crate'||c.type==='barrel')candidates.push({box:objectBox(c),object:c});
  let nearest=null,best=Infinity;
  for(const c of candidates){
    const pad=c.wall?0:9,b=c.box;
    const t=segmentBox(a.x,y,endX,endY,{x:b.x-pad,y:b.y-pad,w:b.w+2*pad,h:b.h+2*pad});
    if(t<best){nearest=c;best=t;}
  }
  const dir=Math.sign(dx)||a.face,impactX=a.x+dx*range*Math.min(1,best),impactY=y+dy*range*Math.min(1,best);
  if(nearest?.actor)hitActor(nearest.actor,damage,dir,cfg,w,{strength:1.12,stun:.23,launch:-140});
  if(nearest?.object)damageObject(nearest.object,w,weapons[move.kind]?.crateDamage??1,{source:'melee',tool:move.kind,dx:dx*210,dy:dy*160-65});
  if(nearest?.wall)effect(w,impactX,impactY,'#c7c5b0');
}
const incapacitated=a=>a.climbing||a.hp<=0||a.roll>0||a.dive||a.downed||a.carriedBy||a.hitstun>0;
function fireRound(a,w,weapon,angle){
  const stack=activeStack(a);
  if(a.inventory&&(!stack||stack.id!==a.weapon||stack.loaded<=0))return false;
  if(a.inventory)stack.loaded--;
  const dx=Math.cos(angle),dy=Math.sin(angle),y=a.y-heightOf(a)*.53;
  a.attack=a.attackDuration=weapon.duration;a.attackKind=weapon.move;a.attackAngle=angle;
  w.shots.push({owner:a.id,x:a.x+dx*17,y:y+dy*17,vx:dx*weapon.speed,vy:dy*weapon.speed,t:1.8,damage:weapon.damage});
  effect(w,a.x+dx*weapon.muzzle,y+dy*weapon.muzzle,'#fff5bd');return true;
}
export function startReload(a,w){
  const d=items[a.weapon],stack=activeStack(a);
  if(incapacitated(a)||a.reload>0||a.burst||d?.kind!=='ranged'||!stack||stack.loaded>=d.magazine||!countItem(a.inventory,'ammo'))return false;
  a.reload=d.reload;a.attack=0;a.strike=null;a.aiming=false;return true;
}
export function attack(a,w,cfg){
  if(['race','crystals'].includes(w.match?.mode)||incapacitated(a)||a.cool>0||a.blocking||a.reload>0||a.burst)return false;
  const def=items[a.weapon];if(!def||a.inventory&&activeStack(a)?.id!==a.weapon)return false;
  if(def.kind==='consumable'){
    if(a.hp>=100)return false;
    consumeActive(a);a.hp=Math.min(100,a.hp+def.heal);a.cool=def.cooldown;
    effect(w,a.x,a.y-72,'#b8f5b4','text','HEALED');return true;
  }
  if(!weapons[a.weapon])return false;
  const angle=a.aim??(a.face===1?0:Math.PI),dx=Math.cos(angle);
  if(def.kind==='ranged'){
    if(!fireRound(a,w,def,angle)){a.cool=.25;effect(w,a.x,a.y-72,'#f5dd94','text','RELOAD');return false;}
    if(def.burst>1)a.burst={remaining:def.burst-1,t:def.burstInterval,angle,id:a.weapon};
  }else if(def.kind==='throwable'){
    throwGrenade(a,w,angle);if(a.inventory)consumeActive(a);
    a.attack=a.attackDuration=def.duration;a.attackKind=def.move;a.attackAngle=angle;
  }else{
    a.attack=a.attackDuration=def.duration;a.attackKind=def.move;a.attackAngle=angle;
    a.strike={time:def.windup,angle,range:def.range,damage:def.damage,kind:def.move};
  }
  a.cool=def.cooldown;
  if(Math.abs(dx)>.12)a.face=Math.sign(dx);
  return true;
}
export function updateCombat(w,cfg,dt){
  for(const a of actors(w)){
    if(incapacitated(a)){a.reload=0;a.burst=null;}
    if(a.reload>0){
      a.reload=Math.max(0,a.reload-dt);
      if(a.reload<=1e-8){
        a.reload=0;const d=items[a.weapon],stack=activeStack(a);
        if(d?.kind==='ranged'&&stack){stack.loaded+=removeItem(a.inventory,'ammo',d.magazine-stack.loaded);effect(w,a.x,a.y-72,'#f5dd94','text','READY');}
      }
    }
    if(a.burst){
      const b=a.burst,d=weapons[b.id];b.t-=dt;
      // Follow live aim between rounds; if the input stops supplying an
      // angle, finish at the last one. Already-spawned shots keep velocity.
      if(Number.isFinite(a.aim))b.angle=a.aim;
      while(a.burst&&b.t<=1e-8){
        if(a.weapon!==b.id||!fireRound(a,w,d,b.angle)||--b.remaining<=0){a.burst=null;break;}
        b.t+=d.burstInterval;
      }
    }
    if(!a.strike)continue;
    if(a.hp<=0||a.downed||a.carriedBy||a.hitstun>0||a.dive||a.roll>0){a.strike=null;continue;}
    a.strike.time-=dt;
    if(a.strike.time<=1e-8){const move=a.strike;a.strike=null;strikeMelee(a,w,cfg,move);}
  }
  for(const s of w.shots){
    const nx=s.x+s.vx*dt,ny=s.y+s.vy*dt;
    const owner=actors(w).find(a=>a.id===s.owner);
    const candidates=w.platforms.map(p=>({box:p}));
    for(const c of allObjects(w))candidates.push({box:objectBox(c),object:c});
    if(owner)for(const b of targets(owner,w))candidates.push({box:bodyBox(b),actor:b});
    let nearest=null,best=Infinity;
    for(const c of candidates){const t=segmentBox(s.x,s.y,nx,ny,c.box);if(t<best){best=t;nearest=c;}}
    if(nearest){
      s.x+=(nx-s.x)*best;s.y+=(ny-s.y)*best;s.t=0;
      if(nearest.actor)hitActor(nearest.actor,s.damage,Math.sign(s.vx)||1,cfg,w);
      if(nearest.object)damageObject(nearest.object,w,1,{source:'shot',dx:Math.sign(s.vx)*115,dy:Math.sign(s.vy)*45-25});
      effect(w,s.x,s.y,'#fff1af');
    }else{s.x=nx;s.y=ny;s.t-=dt;}
  }
  w.shots=w.shots.filter(s=>s.t>0&&s.x>=0&&s.x<=w.level.width&&s.y>-100&&s.y<w.level.height+100);
  updateGrenades(w,cfg,dt);resolveBlasts(w,cfg,hitActor);
  w.effects=w.effects.filter(e=>(e.t-=dt)>0);
}
export function interact(w,p=w.player){if(p.hp<=0||p.downed||p.carriedBy)return;
  const pickup=collectNearby(w,p);
  if(pickup){effect(w,p.x,p.y-72,'#f5dd94','text',pickup.count?('+'+pickup.count+' '+items[pickup.id].label):'PACK FULL');return;}
  const nearby=w.dummies.find(d=>Math.abs(d.x-p.x)<105&&Math.abs(d.y-p.y)<85);
  if(nearby&&!nearby.carriedBy){nearby.hp=100;nearby.flash=.15;nearby.impact=0;nearby.downed=false;nearby.downTime=0;nearby.downElapsed=0;return;}
  // No nearby target: use is a no-op. Sparring is controlled only by the HUD.
}
