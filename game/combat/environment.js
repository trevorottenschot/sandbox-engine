import {objectTypes} from '../data/objects.js?v=0.6.0';
import {dynamicProps} from '../world/objects.js?v=0.6.0';
import {makeStack} from '../items/inventory.js?v=0.6.0';
import {addPickup} from '../items/ground.js?v=0.6.0';
import {impulseProp} from '../physics/props.js?v=0.6.0';
import {segmentBox} from '../physics/collision.js?v=0.6.0';
import {heightOf} from '../characters/actor.js?v=0.6.0';
import {actors} from '../world/world.js?v=0.6.0';
function feedback(w,p,text,color='#f5dd94'){
  w.effects.push({x:p.x,y:p.y-p.h-8,t:.65,max:.65,color,kind:'text',label:text});
}
export function queueBlast(w,x,y,definition){
  w.blasts.push({x,y,radius:definition.radius,damage:definition.damage});
}
// One path for melee, projectiles, moving-object impacts and blasts.
// Resources accept only their matching harvesting tool; props are physical.
export function damageObject(p,w,amount=1,{source='melee',tool=null,dx=0,dy=0}={}){
  if(!p||p.hp<=0)return false;
  const d=objectTypes[p.type??'crate'];if(!d)return false;
  if(d.kind==='resource'&&(source!=='melee'||tool!==d.tool)){
    if(source==='melee')feedback(w,p,d.tool==='axe'?'NEEDS AXE':'NEEDS PICKAXE');
    return false;
  }
  p.hp=Math.max(0,p.hp-(d.kind==='resource'?1:Math.max(0,amount)));
  p.flash=.16;
  w.effects.push({x:p.x,y:p.y-p.h*.55,t:.25,max:.25,color:d.kind==='resource'?'#c5d6a1':'#dbad75',kind:'impact',label:''});
  if(p.hp>0){
    if(d.kind==='prop')impulseProp(p,dx,dy);
    return true;
  }
  if(d.blast)queueBlast(w,p.x,p.y-p.h*.5,d.blast);
  if(d.loot){
    addPickup(w,makeStack(d.loot.id,d.loot.count),p.x,p.y-6,p.spawned);
    if(d.kind==='resource')feedback(w,p,d.loot.count+' '+d.loot.id.toUpperCase(),'#b8efaa');
  }
  return true;
}
function visible(w,x,y,tx,ty){
  return !w.platforms.some(q=>q.kind==='solid'&&segmentBox(x,y,tx,ty,q)<.99);
}
// Queue-based chain reactions: each barrel is marked destroyed before adding
// its blast, so overlapping barrels cannot re-trigger each other forever.
export function resolveBlasts(w,cfg,damageActor){
  while(w.blasts.length){
    const b=w.blasts.shift();
    w.effects.push({x:b.x,y:b.y,t:.46,max:.46,color:'#ffe0a0',kind:'blast',radius:b.radius});
    for(const a of actors(w)){
      const y=a.y-heightOf(a)*.5,dist=Math.hypot(a.x-b.x,y-b.y);
      if(a.hp<=0||dist>=b.radius||!visible(w,b.x,b.y,a.x,y))continue;
      const force=1-dist/b.radius;
      damageActor(a,Math.max(1,Math.round(b.damage*(.3+.7*force))),Math.sign(a.x-b.x)||1,cfg,w,{strength:.65+force*.9,launch:-100-force*150});
    }
    for(const p of dynamicProps(w)){
      const y=p.y-p.h*.5,dist=Math.hypot(p.x-b.x,y-b.y);
      if(dist>=b.radius||!visible(w,b.x,b.y,p.x,y))continue;
      const force=1-dist/b.radius,dir=Math.sign(p.x-b.x)||1;
      damageObject(p,w,Math.max(1,Math.ceil(force*3)),{source:'blast',dx:dir*(210+force*390),dy:-100-force*220});
    }
  }
}
