import test from 'node:test';
import assert from 'node:assert/strict';
import {builtInLevels,hollowTrail,newLevel,normalizeLevel,parseLevel,exportLevel,validatePlayable,copyLevel} from '../game/world/levels.js?v=0.6.1';
import {applyEdit,resizeLevel,createHistory} from '../game/editor/operations.js?v=0.6.1';
import {readMaps,saveMap,deleteMap,STORAGE_KEY} from '../game/editor/storage.js?v=0.6.1';
import {createGame,loadLevel,resetGame,step} from '../game/engine/simulation.js?v=0.6.1';
import {createCamera,cameraTargetY,screenToWorld,updateCamera} from '../game/engine/camera.js?v=0.6.1';
const memory=()=>{const map=new Map();return {getItem:key=>map.get(key)??null,setItem:(key,v)=>map.set(key,v)};};
test('built-in maps are valid portable data and retain their original identities',()=>{
  assert.equal(builtInLevels.length,2);
  for(const l of builtInLevels){assert.ok(validatePlayable(l).ok);assert.deepEqual(parseLevel(exportLevel(l)),l);}
  assert.equal(builtInLevels[0].id,'training');assert.ok(hollowTrail.height>500);assert.ok(hollowTrail.ladders.length);
});
test('JSON imports reject malformed, oversized, duplicate and out-of-bounds data',()=>{
  const l=newLevel();
  for(const bad of ['{',JSON.stringify({...l,version:9}),JSON.stringify({...l,width:900000}),JSON.stringify({...l,platforms:[...l.platforms,l.platforms[0]]}),JSON.stringify({...l,resources:[{x:100,y:300,type:'unknown'}]}),' '.repeat(250001)])assert.throws(()=>parseLevel(bad));
  assert.equal(normalizeLevel({...l,undesired:'anything'}).undesired,undefined);
});
test('terrain drag, ladder placement, object snapping and erasing are immutable edits',()=>{
  const l=newLevel('test'),platform=applyEdit(l,'oneWay',{x:400,y:480},{x:720,y:480});
  assert.ok(platform.ok);assert.equal(l.platforms.length,1);assert.equal(platform.level.platforms.at(-1).w,320);
  const ladder=applyEdit(platform.level,'ladder',{x:480,y:480},{x:480,y:640});
  assert.ok(ladder.ok);assert.equal(ladder.level.ladders[0].h,160);
  const bot=applyEdit(ladder.level,'bot',{x:550,y:470});assert.ok(bot.ok);assert.equal(bot.level.bots[0].y,480);
  const erase=applyEdit(bot.level,'erase',{x:544,y:453});assert.ok(erase.ok);assert.equal(erase.level.bots.length,0);assert.equal(erase.level.platforms.length,2);
  assert.equal(applyEdit(ladder.level,'solid',{x:448,y:520},{x:512,y:560}).ok,false);
});
test('moving spawn requires support and headroom; removing its floor disables playtest',()=>{
  let l=newLevel();assert.equal(applyEdit(l,'spawn',{x:700,y:100}).ok,false);
  l=applyEdit(l,'spawn',{x:704,y:630}).level;assert.equal(l.spawn.y,640);assert.equal(l.spawn.x,704);
  l=applyEdit(l,'erase',{x:100,y:690}).level;assert.equal(validatePlayable(l).ok,false);
});
test('resize extends full-width ground but rejects clipped objects or terrain',()=>{
  const l=newLevel();let resized=resizeLevel(l,3200,1000);assert.ok(resized.ok);assert.equal(resized.level.platforms[0].w,3200);
  const withCrate=applyEdit(resized.level,'crate',{x:3000,y:640}).level;
  assert.equal(resizeLevel(withCrate,1600,720).ok,false);assert.equal(resizeLevel(l,640,500).ok,false);
});
test('editor undo/redo history isolates snapshots and invalidates redo after branching',()=>{
  const l=newLevel(),h=createHistory(l);const next=applyEdit(l,'crate',{x:400,y:640}).level;
  h.commit(next);assert.equal(h.level.crates.length,1);assert.ok(h.canUndo);h.undo();assert.equal(h.level.crates.length,0);h.redo();assert.equal(h.level.crates.length,1);h.undo();h.commit({...l,name:'Branch'});assert.equal(h.canRedo,false);assert.equal(l.name,'New map');
});
test('saved-map storage updates by ID, reloads independently and preserves corrupt data on failure',()=>{
  const store=memory(),l=newLevel('a','A');assert.deepEqual(readMaps(store),[]);saveMap(store,l);
  saveMap(store,{...l,name:'Edited'});saveMap(store,newLevel('b','B'));assert.deepEqual(readMaps(store).map(x=>x.name),['Edited','B']);
  const maps=readMaps(store);maps[0].name='Mutation';assert.equal(readMaps(store)[0].name,'Edited');
  assert.ok(deleteMap(store,'a'));assert.deepEqual(readMaps(store).map(x=>x.id),['b']);
  store.setItem(STORAGE_KEY,'bad');assert.throws(()=>saveMap(store,l));assert.equal(store.getItem(STORAGE_KEY),'bad');
});
test('switch and reset rebuild map runtime state without changing definitions',()=>{
  const l=copyLevel(hollowTrail),game=createGame({speed:300});loadLevel(game,l);
  assert.equal(game.world.level.id,l.id);game.world.platforms.pop();game.world.player.hp=5;game.world.crates[0].x+=100;
  resetGame(game);assert.equal(game.world.platforms.length,l.platforms.length);assert.equal(game.world.player.hp,100);assert.equal(game.world.crates[0].x,l.crates[0].x);assert.equal(game.config.speed,300);assert.deepEqual(game.world.level,l);
});
test('ladder movement suspends gravity, passes one-way surfaces, and dismounts with jump or horizontal input',()=>{
  const game=createGame({},hollowTrail),p=game.world.player,l=game.world.ladders[0];p.x=l.x+l.w/2;p.y=l.y+l.h;p.ground=true;
  for(let i=0;i<180;i++)step(game,{climb:-1});
  assert.ok(p.climbing);assert.ok(p.y<510);const y=p.y;
  for(let i=0;i<30;i++)step(game,{});assert.equal(p.y,y);
  step(game,{jump:true,ladderJump:true});assert.equal(p.climbing,null);assert.ok(p.vy<0);
  p.x=l.x+l.w/2;p.y=l.y+100;p.vx=p.vy=0;step(game,{climb:1});assert.ok(p.climbing);step(game,{move:1});assert.equal(p.climbing,null);assert.ok(p.vy>0);
});
test('vertical camera follows tall map and converts pointer coordinates',()=>{
  const game=createGame({},hollowTrail),c=createCamera();game.world.player.y=930;
  assert.equal(cameraTargetY(c,game.world),500);updateCamera(c,game.world,1);assert.equal(c.y,500);
  c.x=200;c.scale=2;const screen={width:1600,height:1000,getBoundingClientRect:()=>({left:5,top:10,width:800,height:500})};
  assert.deepEqual(screenToWorld(c,screen,405,260),{x:600,y:750});
});
