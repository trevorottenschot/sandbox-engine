import {slots} from '../data/config.js';
export function stickVector(x,y,r,dead=.14){
  const raw=Math.hypot(x,y)/r;
  if(raw<=dead)return {x:0,y:0,magnitude:0};
  const magnitude=Math.min(1,(raw-dead)/(1-dead)),len=Math.hypot(x,y);
  return {x:x/len*magnitude,y:y/len*magnitude,magnitude};
}
export function createInput(root,canvas,worldPoint,getPlayer){
  const keys=new Set(),edges=new Set(),held=new Set();
  let move={x:0,y:0},right={x:0,y:0,magnitude:0},sprint=false,mouseAim=null,mousePoint=null,mouseAttack=false,selected='fists',queuedWeapon=null,paused=false;
  const $=s=>root.querySelector(s);
  function pick(id){if(slots.includes(id)){selected=id;queuedWeapon=id;}}
  function releaseAll(){
    keys.clear();edges.clear();held.clear();move={x:0,y:0};right={x:0,y:0,magnitude:0};
    mouseAttack=false;mouseAim=null;mousePoint=null;
    root.querySelectorAll('.knob').forEach(k=>k.style.transform='');
  }
  function bindStick(el,cb){
    let pointer=null,up=false,down=false;
    const knob=el.querySelector('.knob');
    function change(e){
      if(e.pointerId!==pointer||paused)return;
      const r=el.getBoundingClientRect(),v=stickVector(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2,r.width*.37);
      knob.style.transform='translate('+v.x*r.width*.28+'px,'+v.y*r.height*.28+'px)';
      cb(v);
      if(el.id==='move-stick'){
        if(v.y<-.65&&!up)edges.add('jump');
        if(v.y>.7&&!down&&Date.now()-lastDown<340)edges.add('drop');
        if(v.y>.7&&!down)lastDown=Date.now();
        up=v.y<-.65;down=v.y>.7;
      }
    }
    let lastDown=0;
    el.addEventListener('pointerdown',e=>{if(paused||pointer!==null)return;e.preventDefault();pointer=e.pointerId;el.setPointerCapture(pointer);change(e);});
    el.addEventListener('pointermove',change);
    function end(e){if(e.pointerId!==pointer)return;pointer=null;up=down=false;knob.style.transform='';cb({x:0,y:0,magnitude:0});}
    for(const event of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(event,end);
    return ()=>{pointer=null;up=down=false;knob.style.transform='';};
  }
  const clearMove=bindStick($('#move-stick'),v=>move=v),clearAim=bindStick($('#aim-stick'),v=>right=v);
  const actionKeys={Space:'jump',KeyK:'roll',KeyJ:'attack',KeyF:'attack',KeyR:'interact',ArrowUp:'jump',KeyW:'jump'};
  window.addEventListener('keydown',e=>{
    if(paused||e.target.matches?.('input,textarea,select'))return;
    if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','KeyW','KeyA','KeyS','KeyD',...Object.keys(actionKeys),'ShiftLeft','ShiftRight','KeyE','Digit1','Digit2','Digit3'].includes(e.code))e.preventDefault();
    keys.add(e.code);
    if(!e.repeat){
      if(actionKeys[e.code])edges.add(actionKeys[e.code]);
      if(e.code==='KeyE')pick(slots[(slots.indexOf(selected)+1)%slots.length]);
      if(/^Digit[123]$/.test(e.code))pick(slots[Number(e.code.slice(-1))-1]);
    }
  });
  window.addEventListener('keyup',e=>keys.delete(e.code));
  canvas.addEventListener('pointermove',e=>{
    if(e.pointerType==='touch')return;
    mousePoint={x:e.clientX,y:e.clientY};
    const p=getPlayer(),pt=worldPoint(e.clientX,e.clientY);
    mouseAim=Math.atan2(pt.y-(p.y-34),pt.x-p.x);
  });
  canvas.addEventListener('pointerdown',e=>{
    if(e.pointerType==='touch'||paused||e.button!==0)return;
    mousePoint={x:e.clientX,y:e.clientY};
    const p=getPlayer(),pt=worldPoint(e.clientX,e.clientY);
    mouseAim=Math.atan2(pt.y-(p.y-34),pt.x-p.x);mouseAttack=true;
    canvas.setPointerCapture(e.pointerId);edges.add('attack');
  });
  for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,()=>mouseAttack=false);
  canvas.addEventListener('pointerleave',()=>{if(!mouseAttack){mouseAim=null;mousePoint=null;}});
  root.querySelectorAll('[data-action]').forEach(b=>{
    let pointer=null;
    b.addEventListener('pointerdown',e=>{
      if(paused||pointer!==null)return;e.preventDefault();pointer=e.pointerId;b.setPointerCapture(pointer);
      const a=b.dataset.action;
      if(a==='run'){sprint=!sprint;b.setAttribute('aria-pressed',sprint);}
      else {edges.add(a);held.add(a);}
    });
    const end=e=>{if(e.pointerId===pointer){pointer=null;held.delete(b.dataset.action);}};
    for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,end);
  });
  root.querySelectorAll('[data-weapon]').forEach(b=>b.addEventListener('click',()=>pick(b.dataset.weapon)));
  // Suppress browser gestures on gameplay, but keep the settings panel scrollable and sliders usable.
  for(const event of ['contextmenu','selectstart','dblclick','gesturestart','gesturechange','gestureend'])
    root.addEventListener(event,e=>{if(!e.target.closest('#settings'))e.preventDefault();},{passive:false});
  root.addEventListener('touchmove',e=>{if(!e.target.closest('#settings'))e.preventDefault();},{passive:false});
  let touchTime=0,touchTarget=null;
  root.addEventListener('touchend',e=>{
    const now=Date.now(),target=e.target;
    // Don't suppress clicks on hotbar or menu buttons. Pointer-driven gameplay controls don't need clicks.
    if(!target.closest('#settings,#hotbar,#tools')&&now-touchTime<350&&target===touchTarget)e.preventDefault();
    touchTime=now;touchTarget=target;
  },{passive:false});
  const clear=()=>{releaseAll();clearMove();clearAim();};
  window.addEventListener('blur',clear);document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
  return {
    reset(){clear();sprint=false;$('#actions [data-action=run]').setAttribute('aria-pressed','false');pick('fists');},
    pause(value){paused=value;clear();},
    sample(){
      if(paused)return {};
      if(mousePoint){const p=getPlayer(),pt=worldPoint(mousePoint.x,mousePoint.y);mouseAim=Math.atan2(pt.y-(p.y-34),pt.x-p.x);}
      const kb=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
      const out={move:move.x||kb,crouch:move.y>.6||keys.has('KeyS')||keys.has('ArrowDown'),
        run:sprint||keys.has('ShiftLeft')||keys.has('ShiftRight'),
        jump:edges.has('jump'),drop:edges.has('drop'),roll:edges.has('roll'),interact:edges.has('interact'),
        aim:right.magnitude>.12?Math.atan2(right.y,right.x):mouseAim,
        attack:right.magnitude>.3||mouseAttack||held.has('attack')||edges.has('attack')||keys.has('KeyJ')||keys.has('KeyF'),
        weapon:queuedWeapon};
      edges.clear();queuedWeapon=null;return out;
    }
  };
}
