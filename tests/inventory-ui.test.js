import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../game/engine/simulation.js';
import {setupInventory} from '../game/ui/inventory.js';
class El {
  constructor(){this.children=[];this.attrs={};this.dataset={};this.textContent='';this.disabled=false;this.hidden=false;}
  append(...els){this.children.push(...els);}
  setAttribute(k,v){this.attrs[k]=v;}
  addEventListener(k,fn){this['on'+k]=fn;}
  querySelector(sel){return this.children.find(x=>'.'+x.className===sel);}
  click(){if(!this.disabled)this.onclick?.();}
}
test('bag slots display inventory state, tap-to-swap and dropping update active hotbar',()=>{
  const g=createGame(),els=new Map(),hotbar=Array.from({length:6},()=>new El());
  for(const b of hotbar)for(const cls of ['slot-icon','slot-name','slot-count']){let e=new El();e.className=cls;b.append(e);}
  const root={querySelector:s=>{if(!els.has(s))els.set(s,new El());return els.get(s);},querySelectorAll:()=>hotbar};
  globalThis.document={createElement:()=>new El()};
  try{
    const ui=setupInventory(root,g);ui.update();
    assert.equal(hotbar[0].dataset.weapon,'sword');assert.equal(hotbar[1].querySelector('.slot-count').textContent,'8');
    const grid=root.querySelector('#inventory-grid').children;assert.equal(grid.length,18);
    grid[6].click();grid[0].click();assert.equal(hotbar[0].dataset.weapon,'potion');assert.equal(g.world.player.weapon,'potion');
    grid[0].click();root.querySelector('#drop-one').click();
    assert.equal(g.world.player.inventory.slots[0].count,2);assert.equal(g.world.pickups[0].stack.count,1);
    root.querySelector('#drop-stack').click();
    assert.equal(hotbar[0].dataset.weapon,undefined);assert.equal(g.world.player.weapon,null);assert.equal(g.world.pickups[1].stack.count,2);
  }finally{delete globalThis.document;}
});
