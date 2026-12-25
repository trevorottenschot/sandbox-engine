import {objectTypes} from '../data/objects.js?v=0.4.2';
export function createObject(type,id,x,y,options={}){
  const d=objectTypes[type];if(!d)return null;
  return {id,type,x,y,w:d.w,h:d.h,hp:d.hp,maxHp:d.hp,vx:0,vy:0,ground:true,groundId:null,flash:0,impactCooldown:0,spawned:false,...options};
}
export const dynamicProps=w=>[...(w.crates??[]),...(w.barrels??[])].filter(p=>p.hp>0);
export const resourceNodes=w=>(w.resources??[]).filter(p=>p.hp>0);
export const objectBox=p=>({x:p.x-p.w/2,y:p.y-p.h,w:p.w,h:p.h});
export const propSurfaces=w=>dynamicProps(w).map(p=>({...objectBox(p),id:p.id,kind:'solid',prop:p}));
export const allObjects=w=>[...dynamicProps(w),...resourceNodes(w)];
