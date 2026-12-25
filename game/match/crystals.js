// Crystal Rush is a weaponless, host-authoritative platform chase.
// The regular actor movement/collision system still owns terrain physics.
import {heightOf} from '../characters/actor.js?v=0.6.1';
import {actors} from '../world/world.js?v=0.6.1';
export const wrapX=(x,width)=>((x%width)+width)%width;
export function loopDelta(from,to,width){return wrapX(to-from+width/2,width)-width/2;}
const distance=(a,b,w)=>Math.hypot(loopDelta(a.x,b.x,w.level.width),a.y-b.y);
const pickupReach=(a,p,w)=>Math.abs(loopDelta(a.x,p.x,w.level.width))<31&&Math.abs(a.y-p.y)<42;
const popText=(w,a,label,color)=>w.effects.push({kind:'text',x:a.x,y:a.y-68,label,color,t:.75,max:.75});
export function initCrystalRush(m){
  m.gems.forEach((g,i)=>g.hidden=i===0?0:1);
  m.crystal={active:0,delay:0,spills:[],serial:0};
}
export function crystalTargets(w){
  const state=w.match.crystal;
  return [...(state.active>=0?[w.match.gems[state.active]]:[]),...state.spills];
}
export function chaseCommand(a,input){
  // A dive on the ground is a short movement burst, while airborne it is a
  // deliberate downward slam. No weapon, inventory or attack commands enter.
  const out={move:input.move,crouch:input.crouch,jump:input.jump,drop:input.drop};
  if(input.dive||input.roll){
    if(!a.ground&&!a.dive&&a.roll<=0&&a.hitstun<=0){
      a.vy=Math.max(a.vy,800);a.crystalSlam=true;
    }else if(a.ground)out.dive=true;
  }
  if(a.crystalSlam&&!a.ground)out.move=(input.move??0)*.38;
  return out;
}
export function spillCrystal(w,a,e,dir){
  if(e.score<=0)return false;
  e.score--;
  const state=w.match.crystal;
  state.spills.push({id:'spill-'+state.serial++,x:a.x,y:a.y-42,vx:dir*210,vy:-410,ttl:13,grace:.23,owner:a.id,lock:.75});
  popText(w,a,'−1','#ffd073');
  return true;
}
function resolveStomps(w,previous){
  const width=w.level.width,list=actors(w);
  for(const a of list){
    const prev=previous.get(a.id);
    if(!prev||a.hp<=0||prev.ground||a.hitstun>0||a.dive||a.roll>0||a.vy<0)continue;
    // A swept feet-vs-head test, not merely overlapping bodies. Victims are
    // briefly protected and the attacker bounces back into the air.
    for(const b of list){
      const old=previous.get(b.id);
      if(b===a||b.hp<=0||b.invulnerable>0||!old)continue;
      const oldHead=old.y-old.h,head=b.y-heightOf(b);
      if(prev.y>oldHead+8||a.y<head-2||prev.vy<=old.vy+45&&a.vy<=b.vy+45)continue;
      if(Math.abs(loopDelta(a.x,b.x,width))>29)continue;
      const dir=Math.sign(loopDelta(a.x,b.x,width))||a.face;
      const entrant=w.match.entrants.find(e=>e.id===b.id);
      spillCrystal(w,b,entrant,dir);
      b.invulnerable=1.15;b.hitstun=.32;b.flash=.19;b.impact=.2;b.vx=dir*250;b.vy=-150;b.ground=false;b.groundId=null;
      a.y=Math.min(a.y,head);a.vy=a.crystalSlam?-530:-450;a.ground=false;a.groundId=null;a.coyote=0;a.crystalSlam=false;
      popText(w,a,'BOUNCE!','#e9ffff');
      break;
    }
    if(a.ground)a.crystalSlam=false;
  }
  for(const a of list)if(a.ground)a.crystalSlam=false;
}
function moveSpill(p,w,dt){
  const oldY=p.y;
  p.ttl-=dt;p.grace=Math.max(0,p.grace-dt);p.lock=Math.max(0,p.lock-dt);
  p.vy+=1000*dt;p.x=wrapX(p.x+p.vx*dt,w.level.width);p.y+=p.vy*dt;
  if(p.vy>=0){
    const landing=w.platforms.filter(s=>p.x>=s.x&&p.x<=s.x+s.w&&oldY<=s.y-10+.1&&p.y>=s.y-10).sort((a,b)=>a.y-b.y)[0];
    if(landing){p.y=landing.y-10;p.vy=p.vy>100?-p.vy*.36:0;p.vx*=.68;}
  }
}
export function stepCrystals(w,previous,dt,limit){
  const m=w.match,c=m.crystal;
  resolveStomps(w,previous);
  const eligible=p=>m.entrants.find(e=>{const a=actors(w).find(a=>a.id===e.id);return !(p.grace>0)&&a.hp>0&&pickupReach(a,p,w)&&!(p.owner===a.id&&p.lock>0);});
  const collect=(e,p)=>{e.score++;popText(w,actors(w).find(a=>a.id===e.id),'+1','#ffffb4');return e.score>=limit?e:null;};
  // Primary target changes location instead of continuously respawning in the
  // same spot. Choose a far location from the last one using the loop distance.
  if(c.active>=0){
    const g=m.gems[c.active],e=eligible(g);
    if(e){g.hidden=1;c.last=c.active;c.active=-1;c.delay=1.05;const win=collect(e,g);if(win)return win;}
  }else{
    c.delay=Math.max(0,c.delay-dt);
    if(c.delay===0){
      const last=m.gems[c.last??0];
      const order=m.gems.map((g,i)=>({i,d:distance(last,g,w)})).filter(g=>g.i!==c.last).sort((a,b)=>b.d-a.d||a.i-b.i);
      c.active=order[c.serial++%Math.min(4,order.length)].i;m.gems[c.active].hidden=0;
    }
  }
  for(let i=c.spills.length-1;i>=0;i--){
    const p=c.spills[i];moveSpill(p,w,dt);
    if(p.ttl<=0||p.y>w.level.height+50){c.spills.splice(i,1);continue;}
    // A dropped pickup is anchored to its center, not the floor.
    const e=eligible({...p,y:p.y+22});
    if(e){c.spills.splice(i,1);const win=collect(e,p);if(win)return win;}
  }
  return null;
}
export function captureChasePositions(w){return new Map(actors(w).map(a=>[a.id,{x:a.x,y:a.y,vy:a.vy,ground:a.ground,h:heightOf(a)}]));}
