import test from 'node:test';
import assert from 'node:assert/strict';
import {createInput} from '../game/controls/input.js';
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

function setup(native=false){
  const left=new Element('move-stick'),right=new Element('aim-stick'),canvas=new Element(),root=new Element();
  const jump=new Element(),dive=new Element(),weapon=new Element(),sword=new Element();
  jump.dataset.action='jump';dive.dataset.action='dive';weapon.dataset.weapon='pistol';sword.dataset.weapon='sword';
  root.querySelector=s=>s==='#move-stick'?left:s==='#aim-stick'?right:jump;
  root.querySelectorAll=s=>s==='.knob'?[left.knob,right.knob]:s==='[data-action]'?[jump,dive]:[weapon,sword];
  const win=new Element(),doc=new Element();
  if(native)win.ontouchstart=null;
  globalThis.window=win;globalThis.document=doc;
  const input=createInput(root,canvas,(x,y)=>({x,y}),()=>({x:0,y:0}));
  return {input,left,right,jump,dive,weapon,sword,canvas,win,doc,cleanup(){delete globalThis.window;delete globalThis.document;}};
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
test('pistol touch aims while held and fires once on actual release, even after recentering',()=>{
  const h=setup(true),{input,right,left,weapon,win}=h;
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
    assert.equal(input.sample().fire,false);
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
    win.fire('touchcancel',{touches:[],changedTouches:[r]});assert.equal(input.sample().fire,false);
    start();win.fire('orientationchange');win.fire('touchend',{touches:[],changedTouches:[r]});assert.equal(input.sample().fire,false);
    start();input.pause(true);input.pause(false);assert.equal(input.sample().fire,false);
    start();sword.fire('click');weapon.fire('click');win.fire('touchend',{touches:[],changedTouches:[r]});assert.equal(input.sample().fire,false);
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
