import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,step,resetGame} from '../game/engine/simulation.js';
import {items,HOTBAR_SIZE,INVENTORY_SIZE} from '../game/data/items.js';
import {activeStack,addItem,countItem,makeStack,selectSlot,swapSlots} from '../game/items/inventory.js';
import {addPickup,dropSlot} from '../game/items/ground.js';
import {attack,interact,updateCombat,startReload} from '../game/combat/combat.js';
import {spawnEntity} from '../game/world/spawn.js';
import {aimReticle,grenadeAimGuide} from '../game/render/renderer.js';
const tick=(g,n,input={})=>{for(let i=0;i<n;i++)step(g,input);};
function isolated(){const g=createGame();g.world.bots=[];g.world.dummies=[];g.world.barrels=[];g.world.resources=[];g.world.platforms=g.world.platforms.filter(p=>p.id==='ground');return g;}
test('starter inventory has six hotbar slots, twelve bag slots and independent item state',()=>{
  const g=createGame(),h=createGame(),p=g.world.player;
  assert.equal(p.inventory.slots.length,INVENTORY_SIZE);
  assert.equal(HOTBAR_SIZE,6);assert.equal(activeStack(p).id,'sword');
  p.inventory.slots[1].loaded=2;assert.equal(h.world.player.inventory.slots[1].loaded,8);
  resetGame(g);assert.equal(g.world.player.inventory.slots[1].loaded,8);
});
test('selecting empty slots cannot summon weapons; dropped guns preserve loaded rounds',()=>{
  const g=isolated(),w=g.world,p=w.player;
  step(g,{slot:1});assert.equal(p.weapon,'pistol');
  activeStack(p).loaded=3;assert.equal(dropSlot(w,1),true);assert.equal(p.weapon,null);
  step(g,{weapon:'pistol',fire:true,aim:0});assert.equal(p.weapon,null);assert.equal(w.shots.length,0);
  assert.equal(w.pickups[0].stack.loaded,3);
  interact(w);assert.equal(w.pickups.length,0);assert.equal(activeStack(p).loaded,3);
});
test('inventory stacks merge partially, excess is retained in world when the bag is full',()=>{
  const g=isolated(),w=g.world,p=w.player,inv=p.inventory;
  inv.slots=Array.from({length:INVENTORY_SIZE},()=>makeStack('sword'));inv.slots[4]=makeStack('wood',97);
  addPickup(w,makeStack('wood',10),p.x,p.y);
  interact(w);assert.equal(inv.slots[4].count,99);assert.equal(w.pickups[0].stack.count,8);
  interact(w);assert.equal(w.pickups[0].stack.count,8);
  inv.slots[15]=null;interact(w);assert.equal(w.pickups.length,0);assert.equal(inv.slots[15].count,8);
});
test('moving bag items into hotbar and merging stacks updates selection and cancels reload',()=>{
  const g=isolated(),p=g.world.player;selectSlot(p,1);activeStack(p).loaded=3;
  assert.equal(startReload(p,g.world),true);assert.ok(p.reload>0);
  swapSlots(p,6,1);assert.equal(p.weapon,'potion');assert.equal(p.reload,0);
  assert.equal(p.inventory.slots[6].loaded,3);
  p.inventory.slots[11]=makeStack('wood',95);swapSlots(p,7,11);
  assert.equal(p.inventory.slots[11].count,99);assert.equal(p.inventory.slots[7].count,4);
});
test('drop one preserves stack counts and the world item falls onto the floor',()=>{
  const g=isolated(),w=g.world,p=w.player;p.y=320;p.ground=false;
  assert.equal(dropSlot(w,5,1),true);assert.equal(p.inventory.slots[5].count,3);assert.equal(w.pickups[0].stack.count,1);
  tick(g,60);assert.equal(w.pickups[0].y,430);assert.equal(w.pickups[0].vy,0);
});
test('pistol spends one loaded round, reload transfers reserve only on completion',()=>{
  const g=isolated(),w=g.world,p=w.player;selectSlot(p,1);
  step(g,{aim:0,aiming:true});assert.equal(activeStack(p).loaded,8);
  step(g,{aim:0,fire:true});assert.equal(activeStack(p).loaded,7);assert.equal(countItem(p.inventory,'ammo'),80);
  step(g,{reload:true});assert.ok(p.reload>0);tick(g,25);assert.equal(activeStack(p).loaded,7);
  tick(g,60);assert.equal(p.reload,0);assert.equal(activeStack(p).loaded,8);assert.equal(countItem(p.inventory,'ammo'),79);
});
test('no ammo prevents firing or reloading; partial reload consumes only available reserve',()=>{
  const g=isolated(),w=g.world,p=w.player;selectSlot(p,1);activeStack(p).loaded=0;
  p.inventory.slots[9]=null;assert.equal(attack(p,w,g.config),false);assert.equal(w.shots.length,0);assert.equal(startReload(p,w),false);
  p.inventory.slots[9]=makeStack('ammo',2);assert.equal(startReload(p,w),true);tick(g,70);
  assert.equal(activeStack(p).loaded,2);assert.equal(countItem(p.inventory,'ammo'),0);
});
test('switching or diving interrupts reload without spending reserve',()=>{
  const g=isolated(),w=g.world,p=w.player;selectSlot(p,1);activeStack(p).loaded=0;
  startReload(p,w);tick(g,15);step(g,{slot:0});assert.equal(p.reload,0);tick(g,100);assert.equal(countItem(p.inventory,'ammo'),80);assert.equal(p.inventory.slots[1].loaded,0);
  selectSlot(p,1);startReload(p,w);step(g,{dive:true,move:1});assert.equal(p.reload,0);assert.equal(countItem(p.inventory,'ammo'),80);
});
test('rifle release fires at most five rounds, respects magazine, cancels burst on switch',()=>{
  const g=isolated(),w=g.world,p=w.player;p.x=250;w.crates=[];
  step(g,{slot:4,aim:0,aiming:true});assert.equal(activeStack(p).loaded,25);
  step(g,{aim:0,fire:true});assert.equal(activeStack(p).loaded,24);
  tick(g,30);assert.equal(activeStack(p).loaded,20);assert.equal(w.shots.length,5);
  tick(g,30);activeStack(p).loaded=2;step(g,{aim:0,fire:true});tick(g,30);assert.equal(activeStack(p).loaded,0);
  tick(g,35);activeStack(p).loaded=5;step(g,{aim:0,fire:true});step(g,{slot:0});tick(g,30);assert.equal(p.inventory.slots[4].loaded,4);
});
test('grenade consumes one on release, bounces, explodes once and damages nearby actors',()=>{
  const g=isolated(),w=g.world,p=w.player;p.x=300;w.crates=[];
  step(g,{slot:5,aim:-.2,aiming:true});assert.equal(activeStack(p).count,4);
  step(g,{aim:-.2,fire:true});assert.equal(activeStack(p).count,3);assert.equal(w.grenades.length,1);
  tick(g,70);assert.equal(w.grenades.length,1);const b=w.grenades[0];assert.ok(b.y<=424.01&&b.x>300);
  p.x=b.x;p.y=430;p.ground=true;p.vx=0;tick(g,35);assert.equal(w.grenades.length,0);assert.ok(p.hp<100);assert.ok(w.effects.some(x=>x.kind==='blast'));
});
test('last grenade empties slot, potion heals only when needed, materials cannot attack',()=>{
  const g=isolated(),w=g.world,p=w.player;selectSlot(p,5);activeStack(p).count=1;
  step(g,{aim:-.2,fire:true});assert.equal(p.inventory.slots[5],null);assert.equal(p.weapon,null);assert.equal(w.grenades.length,1);
  swapSlots(p,6,0);selectSlot(p,0);p.cool=0;assert.equal(attack(p,w,g.config),false);assert.equal(activeStack(p).count,3);
  p.hp=50;assert.equal(attack(p,w,g.config),true);assert.equal(p.hp,85);assert.equal(activeStack(p).count,2);
  swapSlots(p,7,0);p.cool=0;assert.equal(attack(p,w,g.config),false);
});
test('axe breaks crates faster and leaves collectible wood; all catalog items spawn',()=>{
  const g=isolated(),w=g.world,p=w.player,c=w.crates[0];p.x=c.x-55;selectSlot(p,2);p.aim=0;
  attack(p,w,g.config);updateCombat(w,g.config,.25);assert.equal(c.hp,1);
  p.cool=0;attack(p,w,g.config);updateCombat(w,g.config,.25);assert.equal(c.hp,0);assert.equal(w.pickups[0].stack.id,'wood');
  const wood=countItem(p.inventory,'wood');p.x=c.x;interact(w);assert.equal(countItem(p.inventory,'wood'),wood+2);
  for(const id of Object.keys(items)){const h=createGame();assert.equal(spawnEntity(h.world,id).ok,true,id);assert.equal(h.world.pickups[0].stack.id,id);}
});
test('only firearms use compact directional reticles; grenades show trajectories',()=>{
  const g=createGame(),p=g.world.player;
  for(const id of ['rifle','grenade','axe']){
    p.weapon=id;p.aiming=true;p.aim=Math.PI;
    const reticle=aimReticle(p);
    if(id==='rifle')assert.ok(reticle.x<p.x);else assert.equal(reticle,null);
    assert.equal(!!grenadeAimGuide(g.world,g.config),id==='grenade');
  }
});
