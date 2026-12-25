import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,resetGame,step} from '../game/engine/simulation.js';
import {craft,canCraft} from '../game/building/crafting.js';
import {beginBuild,buildPreview,placeSelected,setBuildTarget,validatePlacement,cancelBuild,snappedPiece} from '../game/building/placement.js';
import {countItem,makeStack} from '../game/items/inventory.js';
const prepare=()=>{const game=createGame(),w=game.world;w.bots=[];w.dummies=[];w.crates=[];w.barrels=[];w.resources=[];return {game,w,p:w.player};};
test('craft consumes exact resources, stacks output, and preserves firearm state',()=>{
  const {p}=prepare();p.inventory.slots[1].loaded=4;
  assert.ok(craft(p,'wood_platform').ok);assert.ok(craft(p,'wood_platform').ok);
  assert.equal(countItem(p.inventory,'wood'),4);assert.equal(countItem(p.inventory,'wood_platform'),2);
  assert.equal(p.inventory.slots[1].loaded,4);
  assert.ok(craft(p,'wood_wall').ok);assert.equal(countItem(p.inventory,'wood'),1);
  const before=JSON.stringify(p.inventory);assert.equal(craft(p,'wood_platform').ok,false);assert.equal(JSON.stringify(p.inventory),before);
});
test('recipe handles a full bag transaction atomically, including a newly freed material slot',()=>{
  const {p}=prepare(),inv=p.inventory;
  inv.slots.fill(null);inv.slots=inv.slots.map(()=>makeStack('sword'));inv.slots[7]=makeStack('wood',3);
  const before=JSON.stringify(inv);assert.deepEqual(canCraft(inv,'wood_platform'),{ok:false,reason:'Inventory full'});
  assert.equal(craft(p,'wood_platform').ok,false);assert.equal(JSON.stringify(inv),before);
  assert.ok(craft(p,'wood_wall').ok);assert.equal(countItem(inv,'wood_wall'),1);assert.equal(countItem(inv,'wood'),0);
});
test('stone recipes consume stone and never wood',()=>{
  const {p}=prepare();assert.ok(craft(p,'stone_platform').ok);assert.ok(craft(p,'stone_wall').ok);
  assert.equal(countItem(p.inventory,'stone'),3);assert.equal(countItem(p.inventory,'wood'),8);
});
test('preview and commit resolve same snapped geometry and consume exactly one piece',()=>{
  const {w,p}=prepare();craft(p,'wood_wall');craft(p,'wood_wall');assert.ok(beginBuild(w,'wood_wall'));
  const preview=buildPreview(w);assert.ok(preview.ok);
  assert.equal(preview.piece.y+preview.piece.h,430);
  const placed=placeSelected(w);assert.ok(placed.ok);
  assert.equal(placed.piece.x,preview.piece.x);assert.equal(placed.piece.y,preview.piece.y);
  assert.equal(countItem(p.inventory,'wood_wall'),1);assert.ok(w.platforms.includes(placed.piece));
  assert.equal(placeSelected(w).ok,false);assert.equal(countItem(p.inventory,'wood_wall'),1);
});
test('invalid targets, actor overlap, outside bounds and distance never spend pieces',()=>{
  const {w,p}=prepare();craft(p,'wood_wall');beginBuild(w,'wood_wall');
  for(const target of [{x:p.x,y:p.y-32},{x:p.x+500,y:250},{x:-100,y:300},{x:p.x+88,y:450}]){
    setBuildTarget(w,target);assert.equal(buildPreview(w).ok,false);assert.equal(placeSelected(w).ok,false);assert.equal(countItem(p.inventory,'wood_wall'),1);
  }
  assert.equal(snappedPiece(w,'wood_wall',{x:Infinity,y:0}),null);
  p.downed=true;assert.equal(validatePlacement(w,'wood_wall',{x:p.x+88,y:398}).ok,false);
});
test('preview blocks dynamic props and resource nodes but accepts touching boundaries',()=>{
  const game=createGame(),w=game.world,p=w.player;craft(p,'wood_wall');beginBuild(w,'wood_wall');
  p.x=320;setBuildTarget(w,{x:390,y:398});assert.equal(buildPreview(w).reason,'Object in the way');
  p.x=460;setBuildTarget(w,{x:530,y:398});assert.equal(buildPreview(w).ok,false);
});
test('build mode suppresses attacks even when inputs are sent directly; reset clears structures',()=>{
  const {game,w,p}=prepare();craft(p,'wood_wall');beginBuild(w,'wood_wall');
  step(game,{weapon:'pistol',fire:true,aim:0,place:true});
  assert.equal(w.shots.length,0);assert.equal(w.platforms.filter(x=>x.built).length,1);
  assert.equal(p.inventory.slots[1].loaded,8);
  cancelBuild(w);step(game,{fire:true,aim:0});assert.equal(w.shots.length,1);
  resetGame(game);assert.equal(game.world.build,null);assert.equal(game.world.platforms.filter(x=>x.built).length,0);
});
test('solid wall blocks walking, one-way platform permits ascent and supports landing',()=>{
  const {game,w,p}=prepare();craft(p,'wood_wall');beginBuild(w,'wood_wall');
  const wall=placeSelected(w).piece;cancelBuild(w);
  for(let i=0;i<70;i++)step(game,{move:1});
  assert.ok(Math.abs(p.x+16-wall.x)<.05);
  // Rebuild a floating platform directly above the player; valid clear gap.
  resetGame(game);const nw=game.world,a=nw.player;nw.dummies=[];nw.bots=[];nw.resources=[];craft(a,'wood_platform');beginBuild(nw,'wood_platform');
  setBuildTarget(nw,{x:a.x,y:a.y-90});const platform=placeSelected(nw).piece;assert.ok(platform);
  cancelBuild(nw);step(game,{jump:true});
  for(let i=0;i<75;i++)step(game,{});
  assert.equal(a.groundId,platform.id);assert.equal(a.y,platform.y);
  step(game,{drop:true,crouch:true});assert.notEqual(a.groundId,platform.id);
});
test('crafted pieces remain available when preview is canceled',()=>{
  const {w,p}=prepare();craft(p,'stone_platform');beginBuild(w,'stone_platform');cancelBuild(w);
  assert.equal(countItem(p.inventory,'stone_platform'),1);assert.equal(w.build,null);
});
test('placement via a joystick direction keeps the preview in reach and does not spend stock',async()=>{
  const {setBuildDirection}=await import('../game/building/placement.js');
  const {w,p}=prepare();craft(p,'wood_platform');beginBuild(w,'wood_platform');
  setBuildDirection(w,{x:.65,y:-.12,magnitude:.66});
  assert.ok(w.build.target.x>p.x&&w.build.target.y<p.y-32);
  assert.equal(countItem(p.inventory,'wood_platform'),1);
  assert.ok(buildPreview(w).ok);
});
