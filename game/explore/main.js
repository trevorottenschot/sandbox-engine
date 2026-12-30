import {createExplorer,stepExplorer,restoreExplorer,serializeExplorer,recipes,canAfford,craft,ITEMS,TILE,CAMP} from './world.js?v=0.7.1';
import {explorerCamera,renderExplorer} from './render.js?v=0.7.2';
const $=s=>document.querySelector(s),root=$('#explorer'),canvas=$('#explore-canvas'),g=canvas.getContext('2d'),stick=$('#joystick'),knob=$('#knob'),panel=$('#craft-panel');
const key='sandbox-engine-wildroot-1',query=new URLSearchParams(location.search);
if(query.get('touch')==='1')root.dataset.touchPreview='';
let w;try{w=restoreExplorer(JSON.parse(localStorage.getItem(key)))??createExplorer();}catch{w=createExplorer();}
let paused=false,pointer=null,origin=null,joy={x:0,y:0},keys=new Set(),width=0,height=0,dpr=1,acc=0,last=performance.now(),savedAt=0,newArmed=false;
const symbols={wood:'▤',stone:'◆',ore:'⬟',gems:'✦',coins:'●',berries:'✿'};
function resources(el){
  if(!el.children.length)for(const [id,name] of Object.entries(ITEMS)){
    const box=document.createElement('div'),label=document.createElement('span'),count=document.createElement('b');box.className='resource';label.textContent=symbols[id]+' '+name;count.dataset.resource=id;box.append(label,count);el.append(box);
  }
  for(const n of el.querySelectorAll('[data-resource]'))n.textContent=w.inventory[n.dataset.resource];
}
function save(){try{localStorage.setItem(key,JSON.stringify(serializeExplorer(w)));$('#save-status').textContent='Progress saved on this device';}catch{$('#save-status').textContent='Local save unavailable';}}
// Canvas owns the contact; the floating joystick is only visual. Keeping the
// first contact as the origin avoids movement jumps and ignores extra fingers.
function releaseStick(){
  const id=pointer;pointer=null;origin=null;joy={x:0,y:0};knob.style.transform='';stick.hidden=true;
  if(id!==null){try{if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);}catch{}}
}
function clear(){releaseStick();keys.clear();}
function steer(e){
  if(!origin)return;
  const dx=e.clientX-origin.x,dy=e.clientY-origin.y,radius=stick.offsetWidth*.36,d=Math.hypot(dx,dy),m=Math.min(d/Math.max(1,radius),1),strength=m<.12?0:(m-.12)/.88;
  joy={x:d?dx/d*strength:0,y:d?dy/d*strength:0};
  knob.style.transform='translate('+joy.x*radius+'px,'+joy.y*radius+'px)';
}
canvas.addEventListener('pointerdown',e=>{
  if(paused||pointer!==null||e.button!==0)return;
  e.preventDefault();pointer=e.pointerId;origin={x:e.clientX,y:e.clientY};
  const bounds=root.getBoundingClientRect();
  stick.style.left=(e.clientX-bounds.left)+'px';stick.style.top=(e.clientY-bounds.top)+'px';
  stick.hidden=false;knob.style.transform='';joy={x:0,y:0};
  try{canvas.setPointerCapture(pointer);}catch{}
});
window.addEventListener('pointermove',e=>{if(e.pointerId===pointer){e.preventDefault();steer(e);}},{passive:false});
for(const event of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(event,e=>{if(e.pointerId===pointer)releaseStick();},true);
const directions=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
window.addEventListener('keydown',e=>{
  if(directions.includes(e.code)){e.preventDefault();if(!paused)keys.add(e.code);}
  if(e.repeat)return;if(e.code==='KeyC'||e.code==='Escape'){e.preventDefault();if(e.code==='KeyC'||paused)showCraft(!paused);}
});
window.addEventListener('keyup',e=>keys.delete(e.code));
for(const event of ['blur','pagehide','orientationchange'])window.addEventListener(event,()=>{clear();save();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){clear();save();}});
for(const event of ['contextmenu','selectstart','dblclick','gesturestart','gesturechange','gestureend'])root.addEventListener(event,e=>{if(!e.target.closest('#craft-panel'))e.preventDefault();},{passive:false});
root.addEventListener('touchmove',e=>{if(!e.target.closest('#craft-panel'))e.preventDefault();},{passive:false});
function resize(){
  const vv=window.visualViewport,nw=Math.round(vv?.width??innerWidth),nh=Math.round(vv?.height??innerHeight);
  if(nw<=0||nh<=0)return;
  const ndpr=Math.min(devicePixelRatio||1,2);
  if(nw===width&&nh===height&&ndpr===dpr)return;
  if(width&&(Math.abs(nw-width)>8||Math.abs(nh-height)>80))clear();
  width=nw;height=nh;dpr=ndpr;root.style.setProperty('--width',width+'px');root.style.setProperty('--height',height+'px');canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
}
function showCraft(open){
  paused=open;panel.hidden=!open;clear();acc=0;newArmed=false;$('#new-island').textContent='New island';if(open)updateCraft();else save();
}
function updateCraft(){
  resources($('#craft-resources'));const list=$('#recipes');list.replaceChildren();
  for(const r of recipes){
    const row=document.createElement('div'),info=document.createElement('div'),name=document.createElement('strong'),description=document.createElement('small'),cost=document.createElement('small'),button=document.createElement('button');
    row.className='recipe';name.textContent=r.name;description.textContent=r.description;
    cost.className='cost';cost.textContent=Object.entries(r.cost).map(([k,n])=>n+' '+ITEMS[k]).join(' · ')+(r.requires&&!w.upgrades[r.requires]?' · Requires Stone pick':'');
    button.textContent=w.upgrades[r.id]?'Equipped':r.repeat?'Brew':'Craft';button.disabled=!canAfford(w,r);
    button.onclick=()=>{if(craft(w,r.id)){save();updateCraft();}};
    info.append(name,description,cost);row.append(info,button);list.append(row);
  }
}
$('#open-craft').onclick=()=>showCraft(true);$('#close-craft').onclick=()=>showCraft(false);
$('#new-island').onclick=()=>{
  if(!newArmed){newArmed=true;$('#new-island').textContent='Confirm new island';$('#save-status').textContent='This resets your current progress.';return;}
  w=createExplorer(Math.floor(Math.random()*0xffffffff));save();showCraft(false);
};
function updateUI(){
  const p=w.player;$('#health-fill').style.width='calc('+Math.max(0,p.hp/p.maxHp*100)+'% - 4px)';$('#hp').textContent=Math.ceil(p.hp)+' / '+p.maxHp+' HP';
  resources($('#resources'));$('#stats').textContent='Dug '+w.dug+' · Defeated '+w.kills+' · Returns '+w.deaths;
  const d=Math.hypot(p.x-CAMP.x,p.y-CAMP.y);$('#zone').textContent=d<170?'Camp · healing':d>12*TILE?'Deep wilds':'Meadow';
  const notice=$('#notice');notice.hidden=w.messageTime<=0;notice.textContent=w.message;
  const task=w.task;$('#action-status').hidden=!task;
  if(task){$('#action-label').textContent={attack:'Auto attack',chop:'Gathering wood',mine:'Mining stone',dig:'Digging'}[task.kind];$('#action-progress').style.width=Math.min(100,task.elapsed/task.time*100)+'%';}
}
function frame(now){
  resize();const dt=Math.min(.1,(now-last)/1000);last=now;
  if(!paused&&!document.hidden){
    acc+=dt;while(acc>=1/60){
      const dx=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft')),dy=Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'));
      stepExplorer(w,{x:joy.x||dx,y:joy.y||dy});acc-=1/60;
    }
    if(now-savedAt>3000){save();savedAt=now;}
  }else acc=0;
  renderExplorer(g,w,explorerCamera(w,width,height),dpr);updateUI();requestAnimationFrame(frame);
}
resize();requestAnimationFrame(frame);
