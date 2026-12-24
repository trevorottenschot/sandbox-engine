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
