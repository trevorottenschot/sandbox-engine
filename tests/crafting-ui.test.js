import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,step} from '../game/engine/simulation.js';
import {setupCrafting} from '../game/ui/crafting.js';
import {beginBuild,cancelBuild} from '../game/building/placement.js';
class El{
  constructor(){this.children=[];this.attrs={};this.textContent='';this.hidden=false;this.disabled=false;}
  append(...e){this.children.push(...e);}
  setAttribute(k,v){this.attrs[k]=v;}
  click(){if(!this.disabled)this.onclick?.();}
}
test('craft menu changes resources, enables Build and confirms exactly one piece',()=>{
  const g=createGame(),els=new Map(),root={querySelector:s=>{if(!els.has(s))els.set(s,new El());return els.get(s);}};
  globalThis.document={createElement:()=>new El()};
  try{
    const ui=setupCrafting(root,g,{select:id=>beginBuild(g.world,id),place:()=>step(g,{place:true}),cancel:()=>cancelBuild(g.world)});
    ui.update();
    const wall=root.querySelector('#recipe-list').children[1],make=wall.children[1],build=wall.children[2];
    assert.ok(build.disabled);make.click();assert.match(root.querySelector('#craft-materials').textContent,/Wood 5/);
    assert.equal(build.disabled,false);build.click();ui.update();assert.equal(root.querySelector('#build-mode').hidden,false);
    root.querySelector('#place-piece').click();ui.update();assert.equal(g.world.platforms.filter(s=>s.built).length,1);
    assert.ok(root.querySelector('#place-piece').disabled);assert.match(root.querySelector('#build-status').textContent,/×0/);
    root.querySelector('#cancel-build').click();ui.update();assert.equal(root.querySelector('#build-mode').hidden,true);
  }finally{delete globalThis.document;}
});
