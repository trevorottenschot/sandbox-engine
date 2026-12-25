import {actors} from '../world/world.js?v=0.6.1';
import {heightOf,halfWidth} from '../characters/actor.js?v=0.6.1';
import {horizontalPosition} from './collision.js?v=0.6.1';
export const bodySeparation=halfWidth*2+4;
export function verticallyOverlap(a,b){
  return a.y>b.y-heightOf(b)+4&&b.y>a.y-heightOf(a)+4;
}
export function resolveBodies(w){
  if(['race','crystals'].includes(w.match?.mode))return;
  const list=actors(w).filter(a=>a.hp>0&&!a.downed&&!a.carriedBy);
  // Multiple passes handle a player pressed against two bodies or a wall.
  // Defeated, carried and knocked-down bodies are non-solid; upright training dummies are anchored.
  for(let pass=0;pass<4;pass++){
    for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){
      let a=list[i],b=list[j];
      if(w.match?.mode==='flags'&&a.team===b.team||!verticallyOverlap(a,b))continue;
      if(a.x>b.x||(a.x===b.x&&a.id>b.id))[a,b]=[b,a];
      const depth=bodySeparation-(b.x-a.x);if(depth<=.01)continue;
      const ma=a.type==='dummy'?0:1,mb=b.type==='dummy'?0:1;if(ma+mb===0)continue;
      const move=(actor,amount)=>{const before=actor.x;actor.x=horizontalPosition(actor,w,amount);return actor.x-before;};
      const movedA=ma?-move(a,-depth*ma/(ma+mb)):0;
      const movedB=mb?move(b,depth*mb/(ma+mb)):0;
      let rem=Math.max(0,depth-movedA-movedB);
      if(rem>.01&&ma)rem=Math.max(0,rem+move(a,-rem));
      if(rem>.01&&mb)move(b,rem);
      // Preserve outward knockback but stop inward collision velocity.
      if(a.vx>0)a.vx=0;if(b.vx<0)b.vx=0;
    }
  }
}
