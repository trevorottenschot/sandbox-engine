import test from 'node:test';
import assert from 'node:assert/strict';
import {createInput} from '../game/controls/input.js';
import {createGame,step} from '../game/engine/simulation.js';
class Element {
  constructor(id=''){this.id=id;this.style={};this.dataset={};this.events={};this.knob={style:{}};this.attrs={};}
  addEventListener(name,fn){(this.events[name]??=[]).push(fn);}
  fire(name,props={}){for(const fn of this.events[name]||[])fn({type:name,target:this,preventDefault(){},...props});}
  querySelector(){return this.knob;}
  getBoundingClientRect(){return {left:0,top:0,width:100,height:100};}
  setPointerCapture(){}
  setAttribute(k,v){this.attrs[k]=v;}
  matches(){return false;}
}
test('two independent touch pointers preserve input and release cleanly',()=>{
  const left=new Element('move-stick'),right=new Element('aim-stick'),canvas=new Element(),root=new Element();
  const dive=new Element();dive.dataset.action='dive';
  const weapon=new Element();weapon.dataset.weapon='pistol';
  root.querySelector=s=>s==='#move-stick'?left:s==='#aim-stick'?right:dive;
  root.querySelectorAll=s=>s==='.knob'?[left.knob,right.knob]:s==='[data-action]'?[dive]:[weapon];
  globalThis.window=new Element();globalThis.document=new Element();
  try{
    const input=createInput(root,canvas,(x,y)=>({x,y}),()=>({x:0,y:0}));
    left.fire('pointerdown',{pointerId:1,clientX:85,clientY:50});
    right.fire('pointerdown',{pointerId:2,clientX:85,clientY:20});
    let state=input.sample();assert.ok(state.move>.5&&state.attack&&state.aim<0);
    right.fire('pointercancel',{pointerId:2});state=input.sample();assert.ok(state.move>.5&&!state.attack);
    dive.fire('pointerdown',{pointerId:3});dive.fire('pointerup',{pointerId:3});assert.equal(input.sample().dive,true);
    weapon.fire('click');assert.equal(input.sample().weapon,'pistol');
    left.fire('lostpointercapture',{pointerId:1});assert.equal(input.sample().move,0);
    left.fire('pointerdown',{pointerId:4,clientX:50,clientY:15});assert.equal(input.sample().jump,true);
    assert.equal(input.sample().jump,false);input.pause(true);assert.deepEqual(input.sample(),{});
    input.pause(false);assert.equal(input.sample().move,0);
  }finally{delete globalThis.window;delete globalThis.document;}
});

function setup(native=false,player={x:0,y:0,face:1}){
  const left=new Element('move-stick'),right=new Element('aim-stick'),canvas=new Element(),root=new Element();
  const jump=new Element(),dive=new Element(),weapon=new Element(),sword=new Element(),fire=new Element(),cancel=new Element();
  jump.dataset.action='jump';dive.dataset.action='dive';fire.dataset.action='gunFire';cancel.dataset.action='aimCancel';weapon.dataset.weapon='pistol';sword.dataset.weapon='sword';
  root.querySelector=s=>s==='#move-stick'?left:s==='#aim-stick'?right:jump;
  root.querySelectorAll=s=>s==='.knob'?[left.knob,right.knob]:s==='[data-action]'?[jump,dive,fire,cancel]:[weapon,sword];
  const win=new Element(),doc=new Element();
  if(native)win.ontouchstart=null;
  globalThis.window=win;globalThis.document=doc;
  const input=createInput(root,canvas,(x,y)=>({x,y}),()=>player);
  return {input,left,right,jump,dive,weapon,sword,fire,cancel,canvas,win,doc,cleanup(){delete globalThis.window;delete globalThis.document;}};
}
const finger=(identifier,clientX,clientY)=>({identifier,clientX,clientY});
test('native iOS fingers release outside the original control without stopping the other stick',()=>{
  const h=setup(true),{input,left,right,win}=h;
  try{
    const a=finger(21,95,50),b=finger(22,95,20);
    // Safari also sends pointer events for a native touch; don't count both.
    left.fire('pointerdown',{pointerType:'touch',pointerId:1,clientX:95,clientY:50});
    assert.equal(input.sample().move,0);
    win.fire('touchstart',{touches:[a],changedTouches:[a]});left.fire('touchstart',{touches:[a],changedTouches:[a]});
    win.fire('touchstart',{touches:[a,b],changedTouches:[b]});right.fire('touchstart',{touches:[a,b],changedTouches:[b]});
    assert.ok(input.sample().move>.8);assert.equal(input.sample().attack,true);
    win.fire('touchend',{touches:[b],changedTouches:[a]});
    const state=input.sample();assert.equal(state.move,0);assert.equal(state.attack,true);
    win.fire('touchcancel',{touches:[],changedTouches:[b]});assert.equal(input.sample().attack,false);
    assert.equal(left.knob.style.transform,'');assert.equal(right.knob.style.transform,'');
  }finally{h.cleanup();}
});
test('orientation interruption clears stick and held actions and permits immediate new touches',()=>{
  const h=setup(true),{input,left,right,jump,win}=h;
  try{
    const a=finger(1,90,50),b=finger(2,90,50),c=finger(3,50,50);
    left.fire('touchstart',{touches:[a],changedTouches:[a]});
    right.fire('touchstart',{touches:[a,b],changedTouches:[b]});
    jump.fire('touchstart',{touches:[a,b,c],changedTouches:[c]});
    const before=input.sample();assert.ok(before.move>0);assert.equal(before.attack,true);assert.equal(before.jump,true);
    win.fire('orientationchange');
    const state=input.sample();assert.equal(state.move,0);assert.equal(state.attack,false);assert.equal(state.aim,null);
    assert.equal(left.knob.style.transform,'');assert.equal(right.knob.style.transform,'');
    const d=finger(4,10,50);left.fire('touchstart',{touches:[d],changedTouches:[d]});
    assert.ok(input.sample().move<0);
    input.interrupt();assert.equal(input.sample().move,0);
    jump.fire('touchstart',{touches:[c],changedTouches:[c]});
    win.fire('blur');assert.equal(input.sample().jump,false);
  }finally{h.cleanup();}
});
test('lost native touch end is reconciled using the next live touch list',()=>{
  const h=setup(true),{input,left,right,win}=h;
  try{
    const a=finger(1,90,50),b=finger(2,90,50);
    left.fire('touchstart',{touches:[a],changedTouches:[a]});assert.ok(input.sample().move>0);
    // No touchend for a; the next Safari start is authoritative.
    win.fire('touchstart',{touches:[b],changedTouches:[b]});
    right.fire('touchstart',{touches:[b],changedTouches:[b]});
    const state=input.sample();assert.equal(state.move,0);assert.equal(state.attack,true);
    win.fire('touchend',{touches:[],changedTouches:[b]});assert.equal(input.sample().attack,false);
  }finally{h.cleanup();}
});
test('fallback pointer release works even if Safari rejects pointer capture',()=>{
  const h=setup(),{input,left,win}=h;
  try{
    left.setPointerCapture=()=>{throw new Error('No capture');};
    left.fire('pointerdown',{pointerType:'touch',pointerId:33,clientX:95,clientY:50});
    assert.ok(input.sample().move>0);
    win.fire('pointerup',{pointerId:33});assert.equal(input.sample().move,0);
    left.fire('pointerdown',{pointerType:'touch',pointerId:34,clientX:5,clientY:50});
    assert.ok(input.sample().move<0);win.fire('touchend',{touches:[]});assert.equal(input.sample().move,0);
  }finally{h.cleanup();}
});

test('right stick tap interacts, deflection attacks with sword toward aim',()=>{
  const h=setup(),{input,right,win}=h;
  try{
    right.fire('pointerdown',{pointerId:1,clientX:50,clientY:50});
    assert.equal(input.sample().attack,false);
    win.fire('pointerup',{pointerId:1});
    assert.equal(input.sample().interact,true);assert.equal(input.sample().interact,false);
    right.fire('pointerdown',{pointerId:2,clientX:5,clientY:70});
    const hit=input.sample();assert.equal(hit.attack,true);assert.ok(Math.cos(hit.aim)<0);
    win.fire('pointerup',{pointerId:2});
    assert.equal(input.sample().interact,false);
    assert.equal(input.sample().attack,false);
  }finally{h.cleanup();}
});
test('pistol touch fires once on release and lowers gun; explicit fire and cancel preserve movement',()=>{
  const h=setup(true),{input,right,left,weapon,fire,cancel,win}=h;
  try{
    weapon.fire('click');assert.equal(input.sample().weapon,'pistol');
    const l=finger(1,95,50),r=finger(2,10,20);
    left.fire('touchstart',{touches:[l],changedTouches:[l]});
    right.fire('touchstart',{touches:[l,r],changedTouches:[r]});
    let s=input.sample();assert.ok(s.move>0&&s.aiming);assert.equal(s.fire,false);assert.equal(s.attack,false);
    const angle=s.aim;
    const centered=finger(2,50,50);
    win.fire('touchmove',{touches:[l,centered],changedTouches:[centered]});
    s=input.sample();assert.equal(s.aim,angle);assert.equal(s.aiming,true);assert.equal(s.fire,false);
    win.fire('touchend',{touches:[l],changedTouches:[centered]});
    s=input.sample();assert.equal(s.fire,true);assert.equal(s.aim,angle);assert.equal(s.aiming,false);assert.ok(s.move>0);
    assert.equal(input.sample().fire,false);assert.equal(input.touchAiming(),false);
    // A stale/hidden Fire button must not fire after aim release.
    const stale=finger(30,10,10);
    fire.fire('touchstart',{touches:[l,stale],changedTouches:[stale]});assert.equal(input.sample().fire,false);
    win.fire('touchend',{touches:[l],changedTouches:[stale]});
    right.fire('touchstart',{touches:[l,r],changedTouches:[r]});
    assert.equal(input.sample().aim,angle);
    const f=finger(3,10,10);
    fire.fire('touchstart',{touches:[l,r,f],changedTouches:[f]});
    s=input.sample();assert.equal(s.fire,true);assert.equal(s.aim,angle);assert.equal(s.aiming,true);assert.ok(s.move>0);
    assert.equal(input.sample().fire,false);
    win.fire('touchend',{touches:[l,r],changedTouches:[f]});
    assert.equal(input.sample().aiming,true);
    const c=finger(4,10,10);
    cancel.fire('touchstart',{touches:[l,r,c],changedTouches:[c]});
    s=input.sample();assert.equal(s.fire,false);assert.equal(s.aiming,false);assert.equal(s.aim,null);assert.ok(s.move>0);
    assert.equal(input.touchAiming(),false);
    win.fire('touchend',{touches:[l,c],changedTouches:[r]});
    s=input.sample();assert.equal(s.fire,false);assert.equal(s.aiming,false);assert.ok(s.move>0);
    win.fire('touchend',{touches:[l],changedTouches:[c]});
    win.fire('touchend',{touches:[],changedTouches:[l]});
    assert.equal(input.sample().move,0);
  }finally{h.cleanup();}
});
test('gun aim cancels on orientation, canceled touch, pause and weapon selection',()=>{
  const h=setup(true),{input,right,weapon,sword,win}=h;
  try{
    weapon.fire('click');input.sample();
    const r=finger(2,90,50);
    const start=()=>right.fire('touchstart',{touches:[r],changedTouches:[r]});
    start();assert.equal(input.sample().aiming,true);
    win.fire('touchcancel',{touches:[],changedTouches:[r]});assert.equal(input.sample().fire,false);assert.equal(input.sample().aiming,false);
    start();win.fire('orientationchange');win.fire('touchend',{touches:[],changedTouches:[r]});assert.equal(input.sample().fire,false);assert.equal(input.touchAiming(),false);
    start();input.pause(true);input.pause(false);assert.equal(input.sample().fire,false);assert.equal(input.touchAiming(),false);
    start();sword.fire('click');weapon.fire('click');win.fire('touchend',{touches:[],changedTouches:[r]});assert.equal(input.sample().fire,false);assert.equal(input.touchAiming(),false);
  }finally{h.cleanup();}
});
test('desktop mouse and keyboard aim on hold and fire once on release',()=>{
  const h=setup(),{input,canvas,win,weapon}=h;
  try{
    weapon.fire('click');input.sample();
    canvas.fire('pointerdown',{pointerType:'mouse',pointerId:7,button:0,clientX:100,clientY:0});
    assert.equal(input.sample().aiming,true);assert.equal(input.sample().fire,false);
    win.fire('pointerup',{pointerId:7,clientX:-100,clientY:0});
    let s=input.sample();assert.equal(s.fire,true);assert.ok(Math.cos(s.aim)<0);assert.equal(input.sample().fire,false);
    win.fire('keydown',{code:'KeyJ'});s=input.sample();assert.equal(s.aiming,true);assert.equal(s.fire,false);
    win.fire('keyup',{code:'KeyJ'});assert.equal(input.sample().fire,true);assert.equal(input.sample().fire,false);
    canvas.fire('pointerdown',{pointerType:'mouse',pointerId:8,button:0,clientX:100,clientY:0});
    win.fire('pointercancel',{pointerId:8});assert.equal(input.sample().fire,false);
  }finally{h.cleanup();}
});

test('building locks tap target and suppresses mouse/keyboard combat until canceled',()=>{
  const left=new Element('move-stick'),right=new Element('aim-stick'),canvas=new Element(),root=new Element(),win=new Element(),doc=new Element();
  const target=[];
  root.querySelector=s=>s==='#move-stick'?left:right;
  root.querySelectorAll=s=>s==='.knob'?[left.knob,right.knob]:[];
  globalThis.window=win;globalThis.document=doc;
  let active=true;
  try{
    const input=createInput(root,canvas,(x,y)=>({x,y}),()=>({x:0,y:0,face:1}),{active:()=>active,target:pt=>target.push(pt)});
    canvas.fire('pointerdown',{pointerType:'mouse',button:0,pointerId:1,clientX:70,clientY:20});
    canvas.fire('pointermove',{pointerType:'mouse',button:0,pointerId:1,clientX:30,clientY:60});
    canvas.fire('pointerup',{pointerType:'mouse',button:0,pointerId:1});
    win.fire('keydown',{code:'KeyJ'});input.requestPlace();
    const state=input.sample();
    assert.deepEqual(target,[{x:70,y:20}]);assert.equal(state.attack,false);assert.equal(state.fire,false);assert.equal(state.place,true);
    assert.equal(input.sample().place,false);
    input.interrupt();active=false;
    canvas.fire('pointerdown',{pointerType:'mouse',button:0,pointerId:2,clientX:10,clientY:20});
    assert.equal(input.sample().attack,true);
  }finally{delete globalThis.window;delete globalThis.document;}
});

test('three simultaneous fingers can fire while moving and actively adjusting pistol aim',()=>{
  const h=setup(true),{input,left,right,weapon,fire,cancel,win}=h;
  try{
    weapon.fire('click');input.sample();
    const l=finger(1,95,50),r=finger(2,90,35),f=finger(3,10,10);
    left.fire('touchstart',{touches:[l],changedTouches:[l]});
    right.fire('touchstart',{touches:[l,r],changedTouches:[r]});
    fire.fire('touchstart',{touches:[l,r,f],changedTouches:[f]});
    let s=input.sample();assert.ok(s.move>.8&&s.aiming&&s.fire&&s.aim<0);
    win.fire('touchend',{touches:[l,r],changedTouches:[f]});
    const reverse=finger(2,10,50);
    win.fire('touchmove',{touches:[l,reverse],changedTouches:[reverse]});
    s=input.sample();assert.ok(s.move>.8&&s.aiming&&Math.cos(s.aim)<0&&!s.fire);
    const c=finger(4,10,10);cancel.fire('touchstart',{touches:[l,reverse,c],changedTouches:[c]});
    assert.equal(right.knob.style.transform,'');
    win.fire('touchmove',{touches:[l,reverse,c],changedTouches:[reverse]}); // old finger cannot revive canceled aim
    s=input.sample();assert.ok(s.move>.8&&!s.fire&&!s.aiming);
    win.fire('touchend',{touches:[],changedTouches:[l,reverse,c]});
  }finally{h.cleanup();}
});
test('fire while held consumes ammo once per press; normal release fires one shot and restores walking speed',()=>{
  const g=createGame(),p=g.world.player;g.world.bots=[];g.world.dummies=[];g.world.crates=[];g.world.barrels=[];g.world.resources=[];
  const h=setup(false,p),{input,right,weapon,fire,cancel,left,win}=h;
  try{
    const tick=()=>step(g,input.sample());
    weapon.fire('click');tick();
    right.fire('pointerdown',{pointerId:1,clientX:90,clientY:25});tick();
    const angle=p.aim;
    assert.equal(p.aiming,true);assert.equal(p.inventory.slots[1].loaded,8);
    left.fire('pointerdown',{pointerId:2,clientX:95,clientY:50});
    fire.fire('pointerdown',{pointerId:3});tick();
    assert.equal(p.inventory.slots[1].loaded,7);assert.equal(p.aiming,true);assert.equal(p.aim,angle);
    for(let i=0;i<25;i++)tick();
    assert.equal(p.inventory.slots[1].loaded,7);assert.ok(Math.abs(p.vx)<=g.config.speed*g.config.aimSpeedMultiplier+.01);
    win.fire('pointerup',{pointerId:3});
    fire.fire('pointerdown',{pointerId:4});tick();assert.equal(p.inventory.slots[1].loaded,6);
    win.fire('pointerup',{pointerId:4});
    for(let i=0;i<25;i++)tick(); // wait for regular pistol cooldown
    win.fire('pointerup',{pointerId:1});tick();
    assert.equal(p.aiming,false);assert.equal(p.aim,angle);assert.equal(p.inventory.slots[1].loaded,5);
    assert.equal(input.touchAiming(),false);
    for(let i=0;i<15;i++)tick();assert.ok(Math.abs(p.vx-g.config.speed)<.01);
    assert.equal(p.aim,null);assert.equal(p.inventory.slots[1].loaded,5);
  }finally{h.cleanup();}
});
test('held gun aim is cleared by reload or incapacitation and never resumes automatically',()=>{
  const g=createGame(),p=g.world.player;
  const h=setup(false,p),{input,right,weapon,win}=h;
  try{
    weapon.fire('click');step(g,input.sample());
    const start=i=>{right.fire('pointerdown',{pointerId:i,clientX:90,clientY:50});};
    start(1);assert.ok(input.touchAiming());p.reload=.5;
    assert.equal(input.sample().aiming,false);p.reload=0;assert.equal(input.sample().aiming,false);
    start(2);assert.ok(input.touchAiming());p.hitstun=.2;assert.equal(input.sample().aiming,false);
    p.hitstun=0;assert.equal(input.touchAiming(),false);
  }finally{h.cleanup();}
});
test('grenades retain throw on release and firearms retrigger aim after cancel',()=>{
  const h=setup(),{input,right,weapon,fire,cancel,win}=h;
  try{
    win.fire('keydown',{code:'Digit6'});input.sample();
    right.fire('pointerdown',{pointerId:1,clientX:90,clientY:50});
    assert.equal(input.sample().aiming,true);assert.equal(input.touchAiming(),false);
    win.fire('pointerup',{pointerId:1});assert.equal(input.sample().fire,true);assert.equal(input.sample().fire,false);
    weapon.fire('click');input.sample();
    right.fire('pointerdown',{pointerId:2,clientX:90,clientY:50});
    fire.fire('pointerdown',{pointerId:3});cancel.fire('pointerdown',{pointerId:4}); // cancel before the tick discards queued shot
    assert.equal(input.sample().fire,false);assert.equal(input.sample().aiming,false);
    right.fire('pointerdown',{pointerId:5,clientX:10,clientY:50});
    assert.equal(input.sample().aiming,true);assert.ok(input.touchAiming());
    win.fire('pointerup',{pointerId:5});const release=input.sample();assert.equal(release.aiming,false);assert.equal(release.fire,true);
  }finally{h.cleanup();}
});
test('desktop aim cancels by Escape or right-click, releasing afterward cannot fire',()=>{
  const h=setup(),{input,canvas,weapon,win}=h;
  try{
    weapon.fire('click');input.sample();
    canvas.fire('pointerdown',{pointerType:'mouse',pointerId:1,button:0,clientX:100,clientY:0});
    assert.ok(input.sample().aiming);
    canvas.fire('pointerdown',{pointerType:'mouse',pointerId:1,button:2,clientX:100,clientY:0});
    win.fire('pointerup',{pointerId:1});assert.equal(input.sample().fire,false);
    win.fire('keydown',{code:'KeyJ'});assert.ok(input.sample().aiming);
    win.fire('keydown',{code:'Escape'});win.fire('keyup',{code:'KeyJ'});
    assert.equal(input.sample().aiming,false);assert.equal(input.sample().fire,false);
  }finally{h.cleanup();}
});

test('touch rifle continues steering later shots while Fire is pressed once',()=>{
  const g=createGame(),p=g.world.player,w=g.world;p.x=550;w.bots=[];w.dummies=[];w.crates=[];w.barrels=[];w.resources=[];w.platforms=w.platforms.filter(q=>q.id==='ground');
  const h=setup(false,p),{input,right,fire,win}=h;
  try{
    const tick=()=>step(g,input.sample());
    win.fire('keydown',{code:'Digit5'});tick();
    right.fire('pointerdown',{pointerId:1,clientX:95,clientY:50});tick();
    fire.fire('pointerdown',{pointerId:2});tick();
    assert.equal(w.shots.length,1);assert.ok(w.shots[0].vx>0);
    win.fire('pointerup',{pointerId:2});
    win.fire('pointermove',{pointerId:1,clientX:15,clientY:15});
    for(let i=0;i<6;i++)tick();
    assert.equal(w.shots.length,2);assert.ok(w.shots[1].vx<0&&w.shots[1].vy<0);
    win.fire('pointerup',{pointerId:1});for(let i=0;i<20;i++)tick();
    assert.equal(w.shots.length,5);assert.ok(w.shots.slice(1).every(s=>s.vx<0&&s.vy<0));
    assert.equal(input.touchAiming(),false);assert.equal(p.aiming,false);
  }finally{h.cleanup();}
});
test('desktop rifle follows mouse motion after release, without needing another click',()=>{
  const g=createGame(),w=g.world,p=w.player;p.x=550;w.bots=[];w.dummies=[];w.crates=[];w.barrels=[];w.resources=[];w.platforms=w.platforms.filter(q=>q.id==='ground');
  const h=setup(false,p),{input,canvas,win}=h;
  try{
    const tick=()=>step(g,input.sample());
    win.fire('keydown',{code:'Digit5'});tick();
    canvas.fire('pointerdown',{pointerType:'mouse',pointerId:1,button:0,clientX:900,clientY:396});tick();
    win.fire('pointerup',{pointerId:1,clientX:900,clientY:396});tick();
    assert.equal(w.shots.length,1);assert.ok(w.shots[0].vx>0);
    canvas.fire('pointermove',{pointerType:'mouse',buttons:0,clientX:250,clientY:270});
    for(let i=0;i<6;i++)tick();
    assert.equal(w.shots.length,2);assert.ok(w.shots[1].vx<0&&w.shots[1].vy<0);
    win.fire('keydown',{code:'Escape'});assert.equal(input.sample().aim,null);
    for(let i=0;i<20;i++)tick();assert.equal(w.shots.length,5);
  }finally{h.cleanup();}
});

test('lost native gun touch is reconciled without slowing or firing while the movement finger continues',()=>{
  const g=createGame(),w=g.world,p=w.player;w.bots=[];w.dummies=[];w.crates=[];w.barrels=[];w.resources=[];
  const h=setup(true,p),{input,left,right,win}=h;
  try{
    const tick=()=>step(g,input.sample());
    win.fire('keydown',{code:'Digit5'});tick();
    const l=finger(1,95,50),r=finger(2,90,25);
    left.fire('touchstart',{touches:[l],changedTouches:[l]});
    right.fire('touchstart',{touches:[l,r],changedTouches:[r]});
    for(let i=0;i<15;i++)tick();
    assert.ok(p.aiming);assert.ok(p.vx<=g.config.speed*g.config.aimSpeedMultiplier+.01);
    // Safari missed the right finger's touchend; next left touchmove contains
    // only the surviving left contact and is authoritative.
    const next=finger(1,96,50);
    win.fire('touchmove',{touches:[next],changedTouches:[next]});
    tick();assert.equal(p.aiming,false);assert.equal(p.aim,null);
    for(let i=0;i<15;i++)tick();
    assert.ok(Math.abs(p.vx-g.config.speed)<.01);assert.equal(p.inventory.slots[4].loaded,25);
    assert.equal(w.shots.length,0);assert.equal(right.knob.style.transform,'');assert.equal(input.touchAiming(),false);
  }finally{h.cleanup();}
});
test('ordinary joystick lift and explicit Fire in the same frame coalesce, but touch cancel discards it',()=>{
  const h=setup(),{input,right,fire,weapon,win}=h;
  try{
    weapon.fire('click');input.sample();
    right.fire('pointerdown',{pointerId:1,clientX:90,clientY:50});
    fire.fire('pointerdown',{pointerId:2});
    win.fire('pointerup',{pointerId:1});
    let s=input.sample();assert.equal(s.fire,true);assert.equal(s.aiming,false);assert.equal(s.aim,0);
    assert.equal(input.sample().fire,false);
    win.fire('pointerup',{pointerId:2});
    right.fire('pointerdown',{pointerId:3,clientX:90,clientY:50});
    fire.fire('pointerdown',{pointerId:4});
    win.fire('pointercancel',{pointerId:3});
    s=input.sample();assert.equal(s.fire,false);assert.equal(s.aiming,false);assert.equal(s.aim,null);
  }finally{h.cleanup();}
});

test('a clean rifle joystick release fires one burst, restores normal speed, and Cancel blocks the next release',()=>{
  const g=createGame(),p=g.world.player,w=g.world;p.x=550;w.bots=[];w.dummies=[];w.crates=[];w.barrels=[];w.resources=[];w.platforms=w.platforms.filter(q=>q.id==='ground');
  const h=setup(true,p),{input,right,left,cancel,win}=h;
  try{
    const tick=()=>step(g,input.sample());
    win.fire('keydown',{code:'Digit5'});tick();
    const l=finger(1,95,50),r=finger(2,90,35),c=finger(3,10,10);
    left.fire('touchstart',{touches:[l],changedTouches:[l]});
    right.fire('touchstart',{touches:[l,r],changedTouches:[r]});
    for(let i=0;i<15;i++)tick();
    assert.equal(p.inventory.slots[4].loaded,25);assert.ok(p.aiming);
    win.fire('touchend',{touches:[l],changedTouches:[r]});tick();
    assert.equal(p.aiming,false);assert.equal(p.inventory.slots[4].loaded,24);
    for(let i=0;i<48;i++)tick();
    assert.equal(p.inventory.slots[4].loaded,20);assert.ok(Math.abs(p.vx-g.config.speed)<.01);
    right.fire('touchstart',{touches:[l,r],changedTouches:[r]});tick();assert.ok(p.aiming);
    cancel.fire('touchstart',{touches:[l,r,c],changedTouches:[c]});tick();assert.equal(p.aiming,false);
    win.fire('touchend',{touches:[l,c],changedTouches:[r]});
    win.fire('touchend',{touches:[l],changedTouches:[c]});
    for(let i=0;i<15;i++)tick();
    assert.equal(p.inventory.slots[4].loaded,20);assert.ok(Math.abs(p.vx-g.config.speed)<.01);
  }finally{h.cleanup();}
});
test('firearm center tap is use, not shooting; incapacitated or reloading aim cannot fire on release',()=>{
  const g=createGame(),p=g.world.player;
  const h=setup(false,p),{input,right,weapon,win}=h;
  try{
    weapon.fire('click');step(g,input.sample());
    right.fire('pointerdown',{pointerId:1,clientX:50,clientY:50});
    win.fire('pointerup',{pointerId:1});
    let s=input.sample();assert.equal(s.fire,false);assert.equal(s.interact,true);
    right.fire('pointerdown',{pointerId:2,clientX:90,clientY:50});assert.ok(input.touchAiming());
    p.reload=.5;win.fire('pointerup',{pointerId:2});
    s=input.sample();assert.equal(s.fire,false);assert.equal(s.aiming,false);
    p.reload=0;right.fire('pointerdown',{pointerId:3,clientX:90,clientY:50});assert.ok(input.touchAiming());
    p.hitstun=.2;win.fire('pointerup',{pointerId:3});assert.equal(input.sample().fire,false);
  }finally{h.cleanup();}
});
