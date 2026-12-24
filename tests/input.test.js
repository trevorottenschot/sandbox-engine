import test from 'node:test';
import assert from 'node:assert/strict';
import {createInput} from '../game/controls/input.js';
class Element {
  constructor(id=''){this.id=id;this.style={};this.dataset={};this.events={};this.knob={style:{}};this.attrs={};}
  addEventListener(name,fn){(this.events[name]??=[]).push(fn);}
  fire(name,props={}){for(const fn of this.events[name]||[])fn({target:this,preventDefault(){},...props});}
  querySelector(){return this.knob;}
  getBoundingClientRect(){return {left:0,top:0,width:100,height:100};}
  setPointerCapture(){}
  setAttribute(k,v){this.attrs[k]=v;}
  matches(){return false;}
}
test('two independent touch pointers preserve input and release cleanly',()=>{
  const left=new Element('move-stick'),right=new Element('aim-stick'),canvas=new Element(),root=new Element();
  const run=new Element();run.dataset.action='run';
  const weapon=new Element();weapon.dataset.weapon='pistol';
  root.querySelector=s=>s==='#move-stick'?left:s==='#aim-stick'?right:run;
  root.querySelectorAll=s=>s==='.knob'?[left.knob,right.knob]:s==='[data-action]'?[run]:[weapon];
  globalThis.window=new Element();globalThis.document=new Element();
  try{
    const input=createInput(root,canvas,(x,y)=>({x,y}),()=>({x:0,y:0}));
    left.fire('pointerdown',{pointerId:1,clientX:85,clientY:50});
    right.fire('pointerdown',{pointerId:2,clientX:85,clientY:20});
    let state=input.sample();assert.ok(state.move>.5&&state.attack&&state.aim<0);
    right.fire('pointercancel',{pointerId:2});state=input.sample();assert.ok(state.move>.5&&!state.attack);
    run.fire('pointerdown',{pointerId:3});run.fire('pointerup',{pointerId:3});assert.ok(input.sample().run);
    weapon.fire('click');assert.equal(input.sample().weapon,'pistol');
    left.fire('lostpointercapture',{pointerId:1});assert.equal(input.sample().move,0);
    left.fire('pointerdown',{pointerId:4,clientX:50,clientY:15});assert.equal(input.sample().jump,true);
    assert.equal(input.sample().jump,false);input.pause(true);assert.deepEqual(input.sample(),{});
    input.pause(false);assert.equal(input.sample().move,0);
  }finally{delete globalThis.window;delete globalThis.document;}
});

function setup(native=false){
  const left=new Element('move-stick'),right=new Element('aim-stick'),canvas=new Element(),root=new Element();
  const run=new Element(),hit=new Element(),roll=new Element(),weapon=new Element();
  run.dataset.action='run';hit.dataset.action='attack';roll.dataset.action='roll';weapon.dataset.weapon='pistol';
  root.querySelector=s=>s==='#move-stick'?left:s==='#aim-stick'?right:run;
  root.querySelectorAll=s=>s==='.knob'?[left.knob,right.knob]:s==='[data-action]'?[run,hit,roll]:[weapon];
  const win=new Element(),doc=new Element();
  if(native)win.ontouchstart=null;
  globalThis.window=win;globalThis.document=doc;
  const input=createInput(root,canvas,(x,y)=>({x,y}),()=>({x:0,y:0}));
  return {input,left,right,hit,roll,run,win,doc,cleanup(){delete globalThis.window;delete globalThis.document;}};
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
  const h=setup(true),{input,left,right,hit,win}=h;
  try{
    const a=finger(1,90,50),b=finger(2,90,50),c=finger(3,50,50);
    left.fire('touchstart',{touches:[a],changedTouches:[a]});
    right.fire('touchstart',{touches:[a,b],changedTouches:[b]});
    hit.fire('touchstart',{touches:[a,b,c],changedTouches:[c]});
    assert.ok(input.sample().move>0);assert.equal(input.sample().attack,true);
    win.fire('orientationchange');
    const state=input.sample();assert.equal(state.move,0);assert.equal(state.attack,false);assert.equal(state.aim,null);
    assert.equal(left.knob.style.transform,'');assert.equal(right.knob.style.transform,'');
    const d=finger(4,10,50);left.fire('touchstart',{touches:[d],changedTouches:[d]});
    assert.ok(input.sample().move<0);
    input.interrupt();assert.equal(input.sample().move,0);
    hit.fire('touchstart',{touches:[c],changedTouches:[c]});assert.equal(input.sample().attack,true);
    win.fire('blur');assert.equal(input.sample().attack,false);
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
