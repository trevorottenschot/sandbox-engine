import test from 'node:test';
import assert from 'node:assert/strict';
import {createExplorer,stepExplorer,serializeExplorer,restoreExplorer,craft,canAfford,recipes,tileAt,TILE,SIZE,CAMP} from '../game/explore/world.js';
const tick=(w,n,input={})=>{for(let i=0;i<n;i++)stepExplorer(w,input);};
test('island generator is deterministic with walkable camp, coast and varied resources',()=>{
  const a=createExplorer(818),b=createExplorer(818),c=createExplorer(819);
  assert.equal(a.tiles.length,SIZE*SIZE);assert.deepEqual(a.tiles,b.tiles);assert.notDeepEqual(a.tiles,c.tiles);
  assert.equal(tileAt(a,CAMP.x,CAMP.y).type,'grass');
  assert.ok(a.tiles.some(t=>t.type==='water'));assert.ok(a.tiles.some(t=>t.type==='sand'));
  assert.ok(a.nodes.some(n=>n.type==='tree')&&a.nodes.some(n=>n.type==='rock'));
  assert.equal(new Set(a.nodes.map(n=>n.x+','+n.y)).size,a.nodes.length);
});
test('normalized diagonal motion is no faster than axial movement and stops after release',()=>{
  const a=createExplorer(),b=createExplorer();tick(a,30,{x:1});tick(b,30,{x:1,y:1});
  assert.ok(Math.abs(Math.hypot(b.player.x-CAMP.x,b.player.y-CAMP.y)-(a.player.x-CAMP.x))<1);
  tick(a,80);const x=a.player.x;tick(a,30);assert.ok(Math.abs(a.player.x-x)<.1);
});
test('shore water blocks player movement',()=>{
  const w=createExplorer(),t=w.tiles.find(t=>t.type==='sand'&&tileAt(w,t.x-TILE,t.y)?.type==='water');
  w.player.x=t.x;w.player.y=t.y;tick(w,90,{x:-1});
  assert.notEqual(tileAt(w,w.player.x,w.player.y).type,'water');
});
test('digging the first marked square automatically grants the resource exactly once',()=>{
  const w=createExplorer();tick(w,18,{x:1});tick(w,100);
  assert.equal(w.dug,1);assert.equal(w.inventory.wood,3);tick(w,100);assert.equal(w.inventory.wood,3);
  assert.equal(tileAt(w,w.player.x,w.player.y).dug,true);
});
test('trees and rocks produce materials when approached and gathered',()=>{
  const w=createExplorer(),n=w.nodes.find(n=>n.id==='starter-tree');w.player.x=n.x-45;w.player.y=n.y;
  tick(w,100);assert.equal(n.depleted,true);assert.equal(w.inventory.wood,4);assert.equal(w.inventory.berries,1);
  const r=w.nodes.find(n=>n.id==='starter-rock');w.player.x=r.x+45;w.player.y=r.y;tick(w,100);
  assert.equal(r.depleted,true);assert.equal(w.inventory.stone,4);assert.equal(w.inventory.ore,1);
});
test('auto attack takes priority over digging and awards loot for defeating enemies',()=>{
  const w=createExplorer(),e=w.enemies.find(e=>e.type==='bud');w.player.x=e.x-32;w.player.y=e.y;
  const t=tileAt(w,w.player.x,w.player.y);t.patch='soil';t.dug=false;
  tick(w,30);assert.ok(e.hp<e.maxHp);assert.equal(w.dug,0);tick(w,80);assert.ok(e.dead);assert.equal(w.kills,1);assert.ok(w.inventory.coins>=3);
});
test('camp heals, defeat returns to camp without deleting materials',()=>{
  const w=createExplorer(),e=w.enemies.find(e=>e.type==='bud');w.player.hp=50;tick(w,120);assert.ok(w.player.hp>90);
  w.inventory.wood=4;w.player.hp=1;w.player.x=e.x-20;w.player.y=e.y;tick(w,4);
  assert.equal(w.deaths,1);assert.ok(Math.hypot(w.player.x-CAMP.x,w.player.y-CAMP.y)<5);assert.equal(w.inventory.wood,4);
});
test('crafting spends resources and enforces prerequisites and equipped items',()=>{
  const w=createExplorer();assert.equal(craft(w,'stonePick'),false);w.inventory.wood=10;w.inventory.stone=12;w.inventory.ore=9;
  assert.ok(!canAfford(w,recipes.find(r=>r.id==='copperPick')));assert.equal(craft(w,'stonePick'),true);assert.equal(w.inventory.wood,5);assert.equal(craft(w,'stonePick'),false);
  assert.equal(craft(w,'copperPick'),true);assert.ok(w.upgrades.copperPick);
  w.inventory.berries=3;w.player.hp=20;assert.equal(craft(w,'heartyMeal'),true);assert.equal(w.player.hp,65);
});
test('save regenerates terrain and restores dug patches, depleted nodes, equipment and materials',()=>{
  const w=createExplorer();tick(w,18,{x:1});tick(w,100);w.nodes[0].depleted=true;w.enemies[0].dead=true;w.upgrades.stonePick=true;
  const restored=restoreExplorer(JSON.parse(JSON.stringify(serializeExplorer(w))));
  assert.equal(restored.dug,1);assert.equal(restored.inventory.wood,3);assert.ok(restored.nodes[0].depleted);assert.ok(restored.enemies[0].dead);assert.ok(restored.upgrades.stonePick);assert.equal(restored.player.x,w.player.x);
  assert.equal(restoreExplorer({version:999}),null);
});
