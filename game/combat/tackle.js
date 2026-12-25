import {actors} from '../world/world.js?v=0.4.0';
import {heightOf} from '../characters/actor.js?v=0.4.0';
import {bodySeparation,verticallyOverlap} from '../physics/bodies.js?v=0.4.0';
import {moveAndCollide} from '../physics/collision.js?v=0.4.0';

const carryDistance=32;
const eligible=(a,b)=>b!==a&&b.hp>0&&!b.downed&&!b.carriedBy&&!b.carryTarget&&(a.type==='player'?b.type!=='player':b.type==='player');

function grab(a,b){
  a.carryTarget=b.id;a.tackled.push(b.id);
  b.carriedBy=a.id;b.downDirection=a.diveDir;
  b.carryGuarded=b.blocking&&b.stamina>=8&&b.face===-a.diveDir;
  if(b.carryGuarded){b.stamina=Math.max(0,b.stamina-20);b.staminaDelay=.55;}
  b.aim=null;b.aiming=false;b.blocking=false;b.crouch=false;b.roll=0;b.dive=false;b.tackleActive=false;
  b.attack=0;b.strike=null;b.reload=0;b.burst=null;b.jumpBuffer=0;b.coyote=0;b.hitstun=0;b.vx=0;b.vy=0;
}

function landVictim(b,cfg,w,carrier){
  const direction=b.downDirection||1,guarded=b.carryGuarded;
  b.carriedBy=null;b.carryGuarded=false;
  if(b.hp<=0)return;
  b.downed=true;b.downTime=cfg.knockdownDuration;b.downElapsed=.18;
  b.crouch=false;b.aiming=false;b.blocking=false;b.roll=0;b.dive=false;b.attack=0;b.strike=null;b.reload=0;b.burst=null;
  b.jumpBuffer=0;b.coyote=0;
  // The victim lies down at contact; a short landing skid, not another launch.
  if(b.ground){b.vx=b.type==='dummy'?0:direction*cfg.tackleKnockback*.18*(guarded?.28:1);b.vy=0;}
  else if(carrier){b.vx=carrier.vx*.45*(guarded?.28:1);b.vy=carrier.vy;}
  b.flash=.12;b.impact=0;b.hitDirection=direction;
  const color='#fff0a2';
  w.effects.push({x:b.x,y:b.y-heightOf(b)*.5,t:.25,max:.25,color,kind:'impact',label:''});
  w.effects.push({x:b.x,y:b.y-heightOf(b)-8,t:.65,max:.65,color,kind:'text',label:'TAKEDOWN'});
}

// A carried actor is not an independent physics body. It follows the diver
// through the same terrain collision solver, never teleports through a wall.
function follow(a,b,w,dt){
  const tx=a.x+a.diveDir*carryDistance,ty=a.y-(a.ground?0:3);
  b.drop=a.drop;b.vx=(tx-b.x)/dt;b.vy=(ty-b.y)/dt;
  moveAndCollide(b,w,dt);
  const landed=b.ground;
  if(!landed){b.vx=a.vx;b.vy=a.vy;}
  return landed;
}

export function releaseCarry(a,w,cfg){
  if(!a.carryTarget)return;
  const victim=actors(w).find(b=>b.id===a.carryTarget&&b.carriedBy===a.id);
  a.carryTarget=null;
  if(victim)landVictim(victim,cfg,w,a);
}

export function resolveTackles(w,cfg,previous,dt=1/60){
  const list=actors(w),byId=new Map(list.map(a=>[a.id,a]));
  // Reconcile removals/reset and interrupted owners before grabbing anyone.
  for(const b of list)if(b.carriedBy){
    const owner=byId.get(b.carriedBy);
    if(!owner||owner.carryTarget!==b.id)landVictim(b,cfg,w,owner);
  }
  for(const a of list){
    if(a.carryTarget){
      const b=byId.get(a.carryTarget);
      if(!b||b.carriedBy!==a.id){a.carryTarget=null;continue;}
      if(a.hp<=0||a.downed||a.carriedBy||b.hp<=0||(!a.dive&&!a.diveLanded)){
        releaseCarry(a,w,cfg);continue;
      }
      // moveActor may already have started the carrier's ground roll this tick.
      if(follow(a,b,w,dt)||a.ground||!a.dive)releaseCarry(a,w,cfg);
      continue;
    }
    if(!a.tackleActive||a.hp<=0||a.carriedBy||a.tackled.length)continue;
    const old=previous.get(a.id)??a.x,dir=a.diveDir;
    const candidates=list.filter(b=>{
      if(!eligible(a,b)||!verticallyOverlap(a,b))return false;
      const before=(b.x-old)*dir,after=(b.x-a.x)*dir;
      return before>=-6&&after<=bodySeparation&&after>=-bodySeparation;
    }).sort((b,c)=>Math.abs(b.x-old)-Math.abs(c.x-old));
    const b=candidates[0];if(!b)continue;
    grab(a,b);
    if(follow(a,b,w,dt)||a.ground||!a.dive)releaseCarry(a,w,cfg);
  }
}
