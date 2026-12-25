import {clamp} from '../physics/collision.js?v=0.6.1';
export function createCamera(){return {x:0,y:0,width:800,height:500,scale:1,pixelRatio:1,cssWidth:0,cssHeight:0};}
export function resizeCamera(camera,canvas,dpr=Math.min(window.devicePixelRatio||1,2)){
  // Safari can deliver resize/orientation events *before* the canvas has its final
  // layout. Trust its actual CSS box, not the event or the previous orientation.
  const r=canvas.getBoundingClientRect();
  if(!(r.width>0&&r.height>0))return false;
  const width=Math.max(1,Math.round(r.width*dpr)),height=Math.max(1,Math.round(r.height*dpr));
  const changed=canvas.width!==width||canvas.height!==height||camera.cssWidth!==r.width||camera.cssHeight!==r.height;
  if(!changed)return false;
  // Changing the backing store resets Canvas state; only do it when necessary.
  if(canvas.width!==width)canvas.width=width;
  if(canvas.height!==height)canvas.height=height;
  camera.cssWidth=r.width;camera.cssHeight=r.height;
  camera.height=500;camera.scale=height/500;camera.width=width/camera.scale;camera.pixelRatio=dpr;
  return true;
}
export function cameraTarget(c,w){
  return clamp(w.player.x-c.width*.46,0,Math.max(0,w.level.width-c.width));
}
export function cameraTargetY(c,w){return clamp(w.player.y-c.height*.72,0,Math.max(0,w.level.height-c.height));}
export function updateCamera(c,w,dt){
  const target=cameraTarget(c,w);
  if(w.match?.mode==='crystals'&&Math.abs(target-c.x)>Math.max(250,w.level.width-c.width-120))c.x=target;
  else c.x+=(target-c.x)*Math.min(1,dt*9);
  c.y=(c.y??0)+(cameraTargetY(c,w)-(c.y??0))*Math.min(1,dt*9);
}
export function screenToWorld(c,canvas,x,y){
  const r=canvas.getBoundingClientRect();
  return {x:(x-r.left)*canvas.width/Math.max(1,r.width)/c.scale+c.x,y:(y-r.top)*canvas.height/Math.max(1,r.height)/c.scale+(c.y??0)};
}
