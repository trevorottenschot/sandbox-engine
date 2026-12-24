import {clamp} from '../physics/collision.js';
export function createCamera(){return {x:0,width:800,height:500,scale:1,pixelRatio:1};}
export function resizeCamera(camera,canvas){
  const r=canvas.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,2);
  canvas.width=Math.max(1,Math.round(r.width*dpr));canvas.height=Math.max(1,Math.round(r.height*dpr));
  camera.height=500;camera.scale=canvas.height/500;camera.width=canvas.width/camera.scale;camera.pixelRatio=dpr;
}
export function updateCamera(c,w,dt){
  const target=clamp(w.player.x-c.width*.46,0,Math.max(0,w.level.width-c.width));
  c.x+=(target-c.x)*Math.min(1,dt*9);
}
export function screenToWorld(c,canvas,x,y){
  const r=canvas.getBoundingClientRect();
  return {x:(x-r.left)*canvas.width/r.width/c.scale+c.x,y:(y-r.top)*canvas.height/r.height/c.scale};
}
