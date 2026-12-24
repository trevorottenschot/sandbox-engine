import test from 'node:test';
import assert from 'node:assert/strict';
import {createCamera,resizeCamera,screenToWorld,cameraTarget} from '../game/engine/camera.js';
test('delayed Safari rotation resizes the backing store using actual CSS dimensions',()=>{
  const c=createCamera();let rect={left:0,top:0,width:402,height:874},writes=0;
  let w=300,h=150;
  const canvas={get width(){return w;},set width(v){w=v;writes++;},get height(){return h;},set height(v){h=v;writes++;},getBoundingClientRect(){return rect;}};
  assert.equal(resizeCamera(c,canvas,2),true);
  assert.equal(canvas.width,804);assert.equal(canvas.height,1748);
  // The event can occur before CSS has changed. Do not stretch/reset.
  assert.equal(resizeCamera(c,canvas,2),false);assert.equal(writes,2);
  // Later frame observes final landscape dimensions with no additional event.
  rect={left:0,top:0,width:874,height:402};
  assert.equal(resizeCamera(c,canvas,2),true);
  assert.equal(canvas.width,1748);assert.equal(canvas.height,804);
  assert.equal(c.width/c.height,874/402);
  // Same world-space circle radius on both displayed axes.
  assert.ok(Math.abs(c.scale*rect.width/canvas.width-c.scale*rect.height/canvas.height)<1e-10);
  assert.equal(resizeCamera(c,canvas,2),false);assert.equal(writes,4);
  const center=screenToWorld(c,canvas,437,201);
  assert.ok(Math.abs(center.x-c.width/2)<1e-9);assert.ok(Math.abs(center.y-250)<1e-9);
  // Zero-sized transient layout must not wipe the drawing buffer.
  rect={left:0,top:0,width:0,height:0};assert.equal(resizeCamera(c,canvas,2),false);
  assert.equal(canvas.height,804);
});
test('toolbar and fractional CSS size changes remain proportionate',()=>{
  const c=createCamera(),r={width:852.5,height:363.25,left:0,top:0};
  const canvas={width:300,height:150,getBoundingClientRect:()=>r};
  resizeCamera(c,canvas,1.5);
  assert.ok(Math.abs(canvas.width/canvas.height-r.width/r.height)<.005);
  r.height=396;resizeCamera(c,canvas,1.5);
  assert.equal(canvas.height,594);
  c.x=2100;
  assert.ok(cameraTarget(c,{level:{width:2400},player:{x:10}})===0);
});
