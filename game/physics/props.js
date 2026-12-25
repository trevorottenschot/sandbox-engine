import {dynamicProps,objectBox,propSurfaces} from '../world/objects.js?v=0.4.4';
import {objectTypes} from '../data/objects.js?v=0.4.4';
import {heightOf,halfWidth} from '../characters/actor.js?v=0.4.4';
const overlap=(a,b,c,d)=>a<d-.01&&b>c+.01;
const actors=w=>[w.player,...w.bots,...w.dummies];
const solidActors=w=>actors(w).filter(a=>a.hp>0&&!a.downed&&!a.carriedBy);
const actorBox=a=>({x:a.x-halfWidth,y:a.y-heightOf(a),w:halfWidth*2,h:heightOf(a),actor:a});
const approach=(v,target,delta)=>v<target?Math.min(v+delta,target):Math.max(v-delta,target);
function horizontalLimit(box,obstacles,delta,width){
  let dx=Math.max(-box.x,Math.min(width-box.x-box.w,delta)),hit=null;
  for(const q of obstacles){
    if(!overlap(box.y,box.y+box.h,q.y,q.y+q.h))continue;
    if(delta>0&&box.x+box.w<=q.x+.02&&box.x+box.w+dx>=q.x){dx=Math.min(dx,Math.max(0,q.x-box.x-box.w));hit=q;}
    else if(delta<0&&box.x>=q.x+q.w-.02&&box.x+dx<=q.x+q.w){dx=Math.max(dx,Math.min(0,q.x+q.w-box.x));hit=q;}
  }
  return {dx,hit};
}
// A standing rider is translated with its supporting prop; walls still clip
// the rider's horizontal travel. Actor motion rechecks support each tick.
function moveRiders(p,w,dx,dy){
  for(const a of solidActors(w)){
    if(!a.ground||a.groundId!==p.id||a.type==='dummy')continue;
    const obstacles=[...w.platforms.filter(q=>q.kind==='solid'),...propSurfaces(w).filter(q=>q.prop!==p)];
    const result=horizontalLimit(actorBox(a),obstacles,dx,w.level.width);
    a.x+=result.dx;
    if(Math.abs(result.dx-dx)>.01){a.ground=false;a.groundId=null;continue;}
    let y=a.y+dy;
    if(dy<0)for(const q of obstacles){
      if(overlap(a.x-halfWidth,a.x+halfWidth,q.x,q.x+q.w)&&a.y-heightOf(a)>=q.y+q.h-.01&&y-heightOf(a)<q.y+q.h)y=q.y+q.h+heightOf(a);
    }
    a.y=y;
  }
}
function propObstacles(p,w,ignoreActor){
  return [...w.platforms.filter(q=>q.kind==='solid'),...propSurfaces(w).filter(q=>q.prop!==p),
    ...solidActors(w).filter(a=>a!==ignoreActor&&a.groundId!==p.id).map(actorBox)];
}
function translateX(p,w,delta,ignoreActor){
  const result=horizontalLimit(objectBox(p),propObstacles(p,w,ignoreActor),delta,w.level.width);
  p.x+=result.dx;moveRiders(p,w,result.dx,0);return result;
}
// Used by the actor's swept horizontal movement. Direct pushes are slow;
// a dive or roll gives a separate short momentum impulse.
export function pushProp(p,w,delta,actor){
  if(!p||p.hp<=0||!delta||actor.hp<=0||actor.downed||actor.carriedBy||actor.hitstun>0||actor.type==='dummy')return 0;
  if(!actor.ground&&!actor.dive&&!actor.roll)return 0;
  const d=objectTypes[p.type],factor=d?.push??.6;
  const result=translateX(p,w,delta*factor,actor);
  if(Math.abs(result.dx)>.01){
    const kick=actor.dive||actor.roll>0;
    const speed=Math.min(kick?330:65,Math.abs(actor.vx)*(kick?.68:.26)/(d?.mass??1));
    if(Math.sign(p.vx)!==Math.sign(delta)||Math.abs(p.vx)<speed)p.vx=Math.sign(delta)*speed;
  }
  return result.dx;
}
export function impulseProp(p,dx,dy){
  if(p.hp<=0)return;
  const mass=objectTypes[p.type]?.mass??1;
  p.vx=Math.max(-720,Math.min(720,p.vx+dx/mass));
  p.vy=Math.max(-620,Math.min(620,p.vy+dy/mass));
  if(p.vy<0){p.ground=false;p.groundId=null;}
}
function hitMoving(p,obstacle,speed,dir,w,cfg,onActor,onProp,axis='x'){
  if(speed<240||p.impactCooldown>0||!obstacle)return;
  if(obstacle.actor&&obstacle.actor.hp>0){
    const damage=Math.min(30,Math.max(5,Math.round((speed-190)/17)));
    p.impactCooldown=.28;onActor(obstacle.actor,damage,dir||1,cfg,w,{strength:.65,launch:-100,stun:.2});
  }else if(obstacle.prop&&obstacle.prop.hp>0){
    p.impactCooldown=.20;
    // Vertical, centered stacking must transfer load rather than launching
    // the supporting crate sideways. Glancing impacts can still move it.
    if(axis==='x')impulseProp(obstacle.prop,dir*speed*.55,-Math.min(80,speed*.18));
    else if(Math.abs(obstacle.prop.x-p.x)>p.w*.3)impulseProp(obstacle.prop,Math.sign(obstacle.prop.x-p.x)*speed*.18,0);
    if(speed>=350){onProp(obstacle.prop,w,1,{source:'impact',dx:0,dy:0});if(p.hp>0&&p.type==='barrel')onProp(p,w,1,{source:'impact'});}
  }else if(p.type==='barrel'&&speed>=430){onProp(p,w,1,{source:'impact'});}
}
export function updateProps(w,cfg,dt,onActor,onProp){
  // Bottom-first supports stable stacks. Fixed-step sweeps avoid tunnelling.
  const list=dynamicProps(w).sort((a,b)=>b.y-a.y);
  for(const p of list){
    if(p.hp<=0)continue;
    p.flash=Math.max(0,p.flash-dt);p.impactCooldown=Math.max(0,p.impactCooldown-dt);
    p.vx=approach(p.vx,0,(p.ground?cfg.propFriction:35)*dt);
    const speed=p.vx,horizontal=translateX(p,w,speed*dt);
    if(Math.abs(horizontal.dx-speed*dt)>.01){
      hitMoving(p,horizontal.hit,Math.abs(speed),Math.sign(speed),w,cfg,onActor,onProp);
      p.vx=-speed*.20;
    }
    if(p.hp<=0)continue;
    const old=p.y,top=old-p.h,vy=p.vy+cfg.gravity*dt;
    let next=old+vy*dt,hit=null;
    const surfaces=[...w.platforms,...propSurfaces(w).filter(q=>q.prop!==p),
      ...solidActors(w).filter(a=>a.groundId!==p.id).map(actorBox)];
    if(vy>=0){
      for(const q of surfaces){
        if(!overlap(p.x-p.w/2,p.x+p.w/2,q.x,q.x+q.w))continue;
        if(old<=q.y+.05&&next>=q.y){next=q.y;hit=q;}
      }
      if(hit){
        hitMoving(p,hit,Math.abs(vy),Math.sign(p.vx)||Math.sign((hit.actor?.x??p.x+1)-p.x)||1,w,cfg,onActor,onProp,'y');
        const bounce=hit.actor?Math.min(130,vy*.28):vy>260?vy*.18:0;
        p.vy=bounce?-bounce:0;p.ground=bounce===0;p.groundId=p.ground?(hit.id??null):null;
      }else{p.vy=vy;p.ground=false;p.groundId=null;}
    }else{
      for(const q of surfaces){
        if(q.kind==='oneWay'||!overlap(p.x-p.w/2,p.x+p.w/2,q.x,q.x+q.w))continue;
        if(top>=q.y+q.h-.05&&next-p.h<=q.y+q.h){next=q.y+q.h+p.h;hit=q;}
      }
      p.vy=hit?Math.abs(vy)*.2:vy;p.ground=false;p.groundId=null;
      if(hit)hitMoving(p,hit,Math.abs(vy),Math.sign(p.vx)||1,w,cfg,onActor,onProp,'y');
    }
    if(p.hp<=0)continue;
    p.y=next;moveRiders(p,w,0,next-old);
    if(p.y>w.level.height+150)p.hp=0;
  }
}
