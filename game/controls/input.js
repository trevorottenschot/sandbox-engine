import {starterItems,items,HOTBAR_SIZE,releaseAim} from '../data/items.js?v=0.6.0';
export function stickVector(x,y,r,dead=.14){
  const raw=Math.hypot(x,y)/Math.max(1,r);
  if(raw<=dead)return {x:0,y:0,magnitude:0};
  const magnitude=Math.min(1,(raw-dead)/(1-dead)),len=Math.hypot(x,y);
  return {x:x/len*magnitude,y:y/len*magnitude,magnitude};
}
export function createInput(root,canvas,worldPoint,getPlayer,building={active:()=>false,target:()=>{}}){
  const keys=new Set(),edges=new Set(),held=new Set(),clearContacts=[];
  const neutral=()=>({x:0,y:0,magnitude:0});
  let move=neutral(),right=neutral(),mousePoint=null,mousePointer=null,mouseAttack=false,stickAttack=null,fireAim=null,meleeAim=null,touchGunAim=null,selected=starterItems[0],selectedSlot=0,queuedSlot=null,queuedWeapon=null,paused=false,desktopBurstTracking=false,selectionWait=0;
  const attackKeys=new Set();
  const isGun=()=>releaseAim(selected);
  // Touch firearms aim only while held and fire on release or explicit Fire; Cancel disarms the contact.
  // Grenades and desktop hold/release retain their established behavior.
  const isFirearm=()=>items[selected]?.kind==='ranged';
  function canAimGun(){
    const p=getPlayer();
    return isFirearm()&&!paused&&!building.active()&&p&&!(p.hp<=0||p.dive||p.roll>0||p.hitstun>0||p.downed||p.carriedBy||p.reload>0||p.climbing);
  }
  function pointAim(){
    const p=getPlayer();
    if(!mousePoint)return p.face===-1?Math.PI:0;
    const pt=worldPoint(mousePoint.x,mousePoint.y);
    return Math.atan2(pt.y-(p.y-(p.crouch?18:34)),pt.x-p.x);
  }
  function cancelAttacks(){
    stickAttack=null;touchGunAim=null;desktopBurstTracking=false;clearAim();releaseMouse();attackKeys.clear();edges.delete('attack');fireAim=null;meleeAim=null;
  }
  const $=s=>root.querySelector(s);
  const nativeTouch='ontouchstart' in window || (typeof window.TouchEvent==='function'&&(window.navigator?.maxTouchPoints||0)>0);
  const touchList=list=>Array.from(list||[]);
  const prevent=e=>{if(e.cancelable!==false)e.preventDefault();};
  function pickSlot(i){
    if(!Number.isInteger(i)||i<0||i>=HOTBAR_SIZE)return;
    const inv=getPlayer()?.inventory;
    const id=inv?inv.slots[i]?.id??null:starterItems[i]??null;
    if(selected!==id||selectedSlot!==i)cancelAttacks();
    selected=id;selectedSlot=i;queuedSlot=i;queuedWeapon=null;selectionWait=Date.now()+600;
  }
  // Legacy input clients may specify an item id; resolve it to an owned slot.
  function pick(id){
    const inv=getPlayer()?.inventory;
    if(inv){const i=inv.slots.slice(0,HOTBAR_SIZE).findIndex(s=>s?.id===id);if(i>=0)pickSlot(i);}
    else if(starterItems.includes(id)){if(selected!==id)cancelAttacks();selected=id;selectedSlot=starterItems.indexOf(id);queuedWeapon=id;}
  }
  // A contact belongs to one control, even if a finger moves outside it.
  // iOS uses native touch identifiers; pointer capture remains the mouse/pen
  // and non-TouchEvent fallback. Window listeners catch releases outside a control.
  function bindContact(el,{start,move:change,end}){
    let active=null;
    function release(completed=false){
      if(!active)return;
      const previous=active;active=null;
      if(previous.kind==='pointer'){
        try{if(el.hasPointerCapture?.(previous.id))el.releasePointerCapture(previous.id);}catch{}
      }
      end?.(completed);
    }
    function matchesPointer(e){return active?.kind==='pointer'&&active.id===e.pointerId;}
    function pointerDown(e){
      if(paused||(nativeTouch&&e.pointerType==='touch')||(e.pointerType==='mouse'&&e.button!==0))return;
      if(active){if(!matchesPointer(e))return;release();}
      prevent(e);active={kind:'pointer',id:e.pointerId};
      try{el.setPointerCapture(e.pointerId);}catch{} // global fallback still works
      start?.(e);change?.(e);
    }
    function pointerMove(e){
      if(!matchesPointer(e)||paused)return;
      if(e.pointerType==='mouse'&&e.buttons===0){release();return;}
      change?.(e);
    }
    function pointerEnd(e){if(matchesPointer(e))release(e.type==='pointerup');}
    el.addEventListener('pointerdown',pointerDown);
    el.addEventListener('pointermove',pointerMove);
    window.addEventListener('pointermove',pointerMove,true);
    for(const event of ['pointerup','pointercancel']){
      el.addEventListener(event,pointerEnd);window.addEventListener(event,pointerEnd,true);
    }
    el.addEventListener('lostpointercapture',pointerEnd);
    if(nativeTouch){
      function touchStart(e){
        if(paused)return;
        const t=touchList(e.changedTouches)[0];if(!t)return;
        if(active){if(active.kind!=='touch'||active.id!==t.identifier)return;release();}
        prevent(e);active={kind:'touch',id:t.identifier};start?.(t);change?.(t);
      }
      function reconcile(e){
        if(active?.kind!=='touch')return;
        if(e.touches&&!touchList(e.touches).some(t=>t.identifier===active.id))release();
      }
      function touchMove(e){
        if(active?.kind!=='touch')return;
        reconcile(e);if(!active)return;
        const t=touchList(e.changedTouches).find(t=>t.identifier===active.id);
        if(t){prevent(e);change?.(t);}
      }
      function touchEnd(e){
        if(active?.kind!=='touch')return;
        if(touchList(e.changedTouches).some(t=>t.identifier===active.id))release(e.type==='touchend');
        else reconcile(e);
      }
      el.addEventListener('touchstart',touchStart,{passive:false});
      // Capture on the window so that Safari chrome, controls and other elements
      // cannot swallow the release; surviving fingers retain their own controls.
      window.addEventListener('touchstart',e=>{
        reconcile(e);
        if(active?.kind==='touch'&&touchList(e.changedTouches).some(t=>t.identifier===active.id))release();
      },{capture:true,passive:true});
      window.addEventListener('touchmove',touchMove,{capture:true,passive:false});
      for(const event of ['touchend','touchcancel'])window.addEventListener(event,touchEnd,{capture:true,passive:true});
    }
    clearContacts.push(release);
    return release;
  }
  function bindStick(el,cb,begin,end){
    let up=false,down=false,lastDown=0;
    const knob=el.querySelector('.knob');
    function change(e){
      const r=el.getBoundingClientRect(),v=stickVector(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2,r.width*.37);
      knob.style.transform='translate('+v.x*r.width*.28+'px,'+v.y*r.height*.28+'px)';cb(v);
      if(el.id==='move-stick'){
        if(v.y<-.65&&!up)edges.add('stickJump');
        if(v.y>.7&&!down&&Date.now()-lastDown<340)edges.add('drop');
        if(v.y>.7&&!down)lastDown=Date.now();
        up=v.y<-.65;down=v.y>.7;
      }
    }
    const release=bindContact(el,{start:begin,move:change,end:completed=>{up=down=false;knob.style.transform='';end?.(completed);cb(neutral());}});
    return ()=>{release();lastDown=0;up=down=false;};
  }
  const clearMove=bindStick($('#move-stick'),v=>move=v);
  const clearAim=bindStick($('#aim-stick'),v=>{
    right=v;
    if(!stickAttack)return;
    if(building.active()){if(v.magnitude>.18){stickAttack.dragged=true;building.direction?.(v);}return;}
    if(v.magnitude>.30){
      if(!stickAttack.dragged&&!isGun())edges.add('attack');
      stickAttack.dragged=true;
      stickAttack.angle=Math.atan2(v.y,v.x);
      if(isFirearm()&&canAimGun())touchGunAim=stickAttack.angle;
      else if(!isGun())meleeAim=stickAttack.angle;
    }else if(stickAttack.dragged&&v.magnitude>.12){
      stickAttack.angle=Math.atan2(v.y,v.x);
      if(isFirearm()&&canAimGun())touchGunAim=stickAttack.angle;
      else if(!isGun())meleeAim=stickAttack.angle;
    }
  },()=>{desktopBurstTracking=false;touchGunAim=null;stickAttack={dragged:false,angle:0,start:Date.now()};},completed=>{
    if(completed&&stickAttack){
      if(stickAttack.dragged&&isGun()&&!building.active()){
        if(isFirearm()){
          // Only a valid, completed aim contact can fire on lift.
          // Coalesce an explicit Fire press in the same simulation frame.
          if(touchGunAim!==null&&canAimGun())fireAim??=touchGunAim;
        }else fireAim=stickAttack.angle;
      }else if(!stickAttack.dragged&&Date.now()-stickAttack.start<400)edges.add('interact');
    }
    // Release always ends active aiming immediately. Cancel and missed or
    // interrupted contacts cannot queue a release shot. Other sticks remain independent.
    touchGunAim=null;
    if(!completed){edges.delete('attack');meleeAim=null;if(isFirearm())fireAim=null;}
    stickAttack=null;
  });
  const actionKeys={Space:'jump',KeyK:'dive',KeyL:'dive',KeyR:'interact',KeyX:'reload',KeyQ:'dropItem',ArrowUp:'stickJump',KeyW:'stickJump'};
  window.addEventListener('keydown',e=>{
    if(paused||e.target.matches?.('input,textarea,select'))return;
    if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','KeyW','KeyA','KeyS','KeyD',...Object.keys(actionKeys),'KeyJ','KeyF','KeyE','Digit1','Digit2','Digit3','Digit4','Digit5','Digit6'].includes(e.code))e.preventDefault();
    keys.add(e.code);
    if(!e.repeat){
      if(e.code==='Escape'&&(touchGunAim!==null||isGun()&&(mouseAttack||attackKeys.size||getPlayer()?.burst))){e.preventDefault();cancelAttacks();return;}
      if(actionKeys[e.code])edges.add(actionKeys[e.code]);
      if(e.code==='KeyJ'||e.code==='KeyF'){attackKeys.add(e.code);if(!isGun())edges.add('attack');}
      if(e.code==='KeyE')pickSlot((selectedSlot+1)%HOTBAR_SIZE);
      if(/^Digit[1-6]$/.test(e.code))pickSlot(Number(e.code.slice(-1))-1);
    }
  });
  window.addEventListener('keyup',e=>{
    keys.delete(e.code);
    if(attackKeys.delete(e.code)&&attackKeys.size===0&&isGun()&&!paused){fireAim=pointAim();desktopBurstTracking=items[selected]?.burst>1;}
  });
  canvas.addEventListener('pointermove',e=>{
    if(paused)return;
    if(building.active())return; // Click/tap locks the target while moving to Place.
    if(e.pointerType==='touch')return;
    if(e.pointerType==='mouse'&&e.buttons===0&&mouseAttack)releaseMouse();
    mousePoint={x:e.clientX,y:e.clientY};
  });
  function releaseMouse(e){
    if(e&&e.pointerId!==mousePointer)return;
    if(e?.type==='pointerup'&&mouseAttack&&isGun()&&!paused){
      if(Number.isFinite(e.clientX)&&Number.isFinite(e.clientY))mousePoint={x:e.clientX,y:e.clientY};
      fireAim=pointAim();desktopBurstTracking=items[selected]?.burst>1;
    }
    const previous=mousePointer;mousePointer=null;mouseAttack=false;
    try{if(previous!==null&&canvas.hasPointerCapture?.(previous))canvas.releasePointerCapture(previous);}catch{}
  }
  canvas.addEventListener('pointerdown',e=>{
    if(paused)return;
    if(building.active()){if(e.pointerType==='touch'&&nativeTouch)return;if(e.button===0||e.pointerType==='touch'){prevent(e);building.target(worldPoint(e.clientX,e.clientY));}return;}
    if(e.pointerType==='touch')return;
    if(e.button===2&&isGun()){prevent(e);cancelAttacks();return;}
    if(e.button!==0)return;
    mousePoint={x:e.clientX,y:e.clientY};mouseAttack=true;mousePointer=e.pointerId;
    try{canvas.setPointerCapture(e.pointerId);}catch{}if(!isGun())edges.add('attack');
  });
  if(nativeTouch)canvas.addEventListener('touchstart',e=>{
    if(paused||!building.active())return;
    const t=touchList(e.changedTouches)[0];if(t){prevent(e);building.target(worldPoint(t.clientX,t.clientY));}
  },{passive:false});
  for(const event of ['pointerup','pointercancel']){
    canvas.addEventListener(event,releaseMouse);window.addEventListener(event,releaseMouse,true);
  }
  canvas.addEventListener('lostpointercapture',releaseMouse);
  canvas.addEventListener('pointerleave',()=>{if(!mouseAttack)mousePoint=null;});
  root.querySelectorAll('[data-action]').forEach(b=>{
    const a=b.dataset.action;
    bindContact(b,{start:()=>{
      if(a==='gunFire'){
        desktopBurstTracking=false;
        if(touchGunAim!==null&&canAimGun())fireAim=touchGunAim;
        return;
      }
      if(a==='aimCancel'){cancelAttacks();return;}
      edges.add(a);held.add(a);
    },end:()=>held.delete(a)});
  });
  root.querySelectorAll('[data-slot]').forEach(b=>b.addEventListener('click',()=>{if(b.dataset.slot!==undefined)pickSlot(Number(b.dataset.slot));else pick(b.dataset.weapon);}));
  // Suppress browser gestures on gameplay, but keep settings and hotbar usable.
  for(const event of ['contextmenu','selectstart','dblclick','gesturestart','gesturechange','gestureend'])
    root.addEventListener(event,e=>{if(!e.target.closest('#settings,#spawn-panel,#inventory-panel,#craft-panel,#maps-panel,#level-editor,#arcade-panel'))prevent(e);},{passive:false});
  root.addEventListener('touchmove',e=>{if(!e.target.closest('#settings,#spawn-panel,#inventory-panel,#craft-panel,#maps-panel,#level-editor,#arcade-panel'))prevent(e);},{passive:false});
  let touchTime=0,touchTarget=null;
  root.addEventListener('touchend',e=>{
    const now=Date.now(),target=e.target;
    if(!target.closest('#settings,#spawn-panel,#inventory-panel,#craft-panel,#maps-panel,#level-editor,#arcade-panel,#hotbar,#tools,#build-mode,#gun-actions')&&now-touchTime<350&&target===touchTarget)prevent(e);
    touchTime=now;touchTarget=target;
  },{passive:false});
  function clear(){
    for(const release of clearContacts)release();
    releaseMouse();clearMove();clearAim();
    keys.clear();edges.clear();held.clear();attackKeys.clear();move=neutral();right=neutral();mousePoint=null;stickAttack=null;fireAim=null;meleeAim=null;touchGunAim=null;desktopBurstTracking=false;
    root.querySelectorAll('.knob').forEach(k=>k.style.transform='');
    touchTime=0;touchTarget=null;queuedSlot=null;queuedWeapon=null;selectionWait=0;
  }
  for(const event of ['blur','pagehide','pageshow','orientationchange'])window.addEventListener(event,clear);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
  // Pointer-only fallback: a final native touch ending is also proof that no
  // touch pointer should remain latched, even if Safari omitted pointerup.
  if(!nativeTouch){
    for(const event of ['touchend','touchcancel'])window.addEventListener(event,e=>{if(e.touches?.length===0)for(const release of clearContacts)release();},{capture:true,passive:true});
  }
  return {
    interrupt:clear,
    touchAiming(){return touchGunAim!==null&&canAimGun();},
    requestPlace(){if(!paused&&building.active())edges.add('place');},
    syncSelection(a,waitForAck=false){if(waitForAck&&Date.now()<selectionWait&&a.inventory.selected!==selectedSlot)return;if(queuedSlot===null&&queuedWeapon===null&&(a.weapon!==selected||a.inventory.selected!==selectedSlot)){cancelAttacks();selected=a.weapon;selectedSlot=a.inventory.selected;}},
    reset(){clear();selected=starterItems[0];selectedSlot=0;},
    pause(value){paused=value;clear();},
    sample(){
      if(paused)return {};
      const kb=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
      const gun=isGun();
      if(touchGunAim!==null&&!canAimGun())cancelAttacks();
      const activeTouchAim=touchGunAim!==null&&canAimGun();
      const heldAttack=!!(activeTouchAim||stickAttack?.dragged&&(!isFirearm()&&(gun||right.magnitude>.30))||mouseAttack||attackKeys.size);
      const aim=activeTouchAim?touchGunAim:stickAttack?.dragged?stickAttack.angle:pointAim();
      // Desktop release starts the burst; the cursor may keep steering its
      // later rounds even with the fire button up. Touch steers only while the right stick is held.
      const trackingBurst=desktopBurstTracking&&mousePoint!==null&&getPlayer()?.burst?.id===selected;
      const out={move:move.x||kb,crouch:move.y>.6||keys.has('KeyS')||keys.has('ArrowDown'),
        place:edges.has('place'),jump:edges.has('jump')||edges.has('stickJump'),ladderJump:edges.has('jump'),climb:Math.abs(move.y)>.35?move.y:Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp')),drop:edges.has('drop'),dive:edges.has('dive'),interact:edges.has('interact'),reload:edges.has('reload'),dropItem:edges.has('dropItem'),
        aim:(gun&&fireAim!==null)?fireAim:(items[selected]?.kind==='melee'&&(heldAttack||edges.has('attack'))?(meleeAim??aim):(heldAttack&&gun||trackingBurst)?aim:null),
        aiming:gun&&heldAttack,fire:gun&&fireAim!==null,
        attack:!gun&&(edges.has('attack')||items[selected]?.kind==='melee'&&heldAttack),
        slot:queuedSlot,weapon:queuedWeapon};
      if(building.active()){out.aim=null;out.aiming=out.fire=out.attack=out.reload=false;}
      fireAim=null;meleeAim=null;
      edges.clear();queuedSlot=null;queuedWeapon=null;return out;
    }
  };
}
