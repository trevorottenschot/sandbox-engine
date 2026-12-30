import test from 'node:test';
import assert from 'node:assert/strict';
import {createExplorer,stepExplorer,serializeExplorer,restoreExplorer,craft,canAfford,recipes,tileAt,TILE,SIZE,CAMP,respawnPatches} from '../game/explore/world.js';
import {toolPose} from '../game/explore/render.js';
import {SLOT_NAMES,GEAR,equipItem,unequipItem,itemCount,useItem,equipmentStats} from '../game/explore/item-data.js';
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
  w.inventory.berries=3;w.player.hp=20;assert.equal(craft(w,'heartyMeal'),true);assert.equal(w.player.hp,20);assert.equal(itemCount(w,'heartyMeal'),1);assert.equal(useItem(w,'heartyMeal'),true);assert.equal(w.player.hp,65);assert.equal(itemCount(w,'heartyMeal'),0);
});
test('save regenerates terrain and restores dug patches, depleted nodes, equipment and materials',()=>{
  const w=createExplorer();tick(w,18,{x:1});tick(w,100);w.nodes[0].depleted=true;w.enemies[0].dead=true;w.upgrades.stonePick=true;
  const restored=restoreExplorer(JSON.parse(JSON.stringify(serializeExplorer(w))));
  assert.equal(restored.dug,1);assert.equal(restored.inventory.wood,3);assert.ok(restored.nodes[0].depleted);assert.ok(restored.enemies[0].dead);assert.ok(restored.upgrades.stonePick);assert.equal(restored.player.x,w.player.x);
  assert.equal(restoreExplorer({version:999}),null);
});

test('dug squares return at independent 3–5 minute deadlines, without extra loot or lost dig count',()=>{
  const w=createExplorer(),now=1_000_000;
  const first=tileAt(w,CAMP.x+TILE,CAMP.y),second=tileAt(w,CAMP.x-TILE,CAMP.y);
  const dig=t=>{Object.assign(w.player,{x:t.x,y:t.y,vx:0,vy:0});for(let i=0;i<100;i++)stepExplorer(w,{},1/60,now);};
  dig(first);dig(second);
  assert.equal(w.dug,2);assert.ok(first.dug&&second.dug);
  const a=w.respawns.get(first.id),b=w.respawns.get(second.id);
  for(const at of [a,b])assert.ok(at>=now+180000&&at<=now+300000);
  const before={...w.inventory};respawnPatches(w,Math.min(a,b)-1);
  assert.ok(first.dug&&second.dug);
  respawnPatches(w,Math.max(a,b));assert.ok(!first.dug&&!second.dug);
  assert.equal(w.respawns.size,0);assert.deepEqual(w.inventory,before);assert.equal(w.dug,2);
  for(let i=0;i<100;i++)stepExplorer(w,{},1/60,Math.max(a,b));
  assert.equal(w.dug,3);assert.equal(w.inventory.stone,before.stone+3);
});

test('real-time respawn deadlines and cumulative dig count survive saves and old saves migrate',()=>{
  const w=createExplorer(),now=1_000_000,t=tileAt(w,CAMP.x+TILE,CAMP.y);
  Object.assign(w.player,{x:t.x,y:t.y});
  for(let i=0;i<100;i++)stepExplorer(w,{},1/60,now);
  const save=serializeExplorer(w),at=w.respawns.get(t.id);
  const before=restoreExplorer(save,at-1),after=restoreExplorer(save,at);
  assert.equal(before.respawns.get(t.id),at);assert.equal(before.tiles[t.id].dug,true);
  assert.equal(after.tiles[t.id].dug,false);assert.equal(after.dug,1);assert.equal(after.inventory.wood,3);
  const legacy={...save,version:1};delete legacy.respawns;delete legacy.dugTotal;
  const migrated=restoreExplorer(legacy,now+1000);
  assert.ok(migrated.tiles[t.id].dug);assert.ok(migrated.respawns.get(t.id)>=now+181000);
  assert.equal(migrated.inventory.wood,3);
});

test('tool pose begins raised, sweeps down, mirrors the active grip, and faces the target',()=>{
  const w=createExplorer(),p=w.player;
  const task={kind:'chop',target:{x:p.x+40,y:p.y},time:1,elapsed:.05};
  const early=toolPose(p,task),middle=toolPose(p,{...task,elapsed:.58}),hit=toolPose(p,{...task,elapsed:1});
  assert.equal(early.side,1);assert.equal(early.angle,-Math.PI/2);assert.ok(middle.angle>early.angle);assert.ok(hit.angle>middle.angle);
  assert.ok(Math.hypot(hit.x-early.x,hit.y-early.y)>25);
  const left=toolPose(p,{...task,target:{x:p.x-40,y:p.y},elapsed:.58});
  assert.equal(left.side,-1);assert.ok(left.x<0);assert.ok(middle.x>0);assert.ok(Math.abs(left.y-middle.y)<.001);
  const dig=toolPose(p,{kind:'dig',target:{x:p.x,y:p.y},time:.83,elapsed:.5});
  assert.equal(dig.aim,Math.PI/2);assert.ok(Number.isFinite(dig.angle));
  assert.equal(toolPose(p,null),null);
});

test('every direction has a wide one-way downward strike and holds the impact pose without an upswing',()=>{
  const w=createExplorer(),p=w.player;
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
    for(const kind of ['mine','chop','attack','dig']){
      const task={kind,target:{x:p.x+dx*40,y:p.y+dy*40},time:1,elapsed:.05};
      const raised=toolPose(p,task),middle=toolPose(p,{...task,elapsed:.62}),end=toolPose(p,{...task,elapsed:1});
      assert.ok(raised.y<=-30);
      assert.ok(raised.y+Math.sin(raised.angle)*33<-50);
      assert.ok(Math.abs(middle.x)>Math.abs(raised.x)+5);
      let last=raised;
      for(let i=6;i<=100;i++){
        const pose=toolPose(p,{...task,elapsed:i/100});
        const tip=q=>q.y+Math.sin(q.angle)*33;
        assert.ok(pose.y>=last.y-1e-7,'grip never lifts during stroke');
        assert.ok(tip(pose)>=tip(last)-1e-7,'tool tip never swings upward');
        last=pose;
      }
      for(const remaining of [.18,.09,.01]){
        const recovery=toolPose({...p,lastTool:{kind,angle:raised.aim,remaining}},null);
        assert.ok(Math.abs(recovery.x-end.x)<1e-8&&Math.abs(recovery.y-end.y)<1e-8);
        assert.ok(Math.abs(recovery.angle-end.angle)<1e-8);
      }
      assert.equal(toolPose(p,{...task,elapsed:.5,working:false}),null);
    }
  }
});
test('interrupted gathering does not display a reversed strike when task progress decreases',()=>{
  const w=createExplorer(),t=tileAt(w,CAMP.x+TILE,CAMP.y);
  Object.assign(w.player,{x:t.x,y:t.y,vx:0,vy:0});tick(w,22);
  assert.ok(w.task.working);assert.ok(toolPose(w.player,w.task));
  tick(w,5,{y:1});
  assert.equal(w.task.working,false);assert.equal(toolPose(w.player,w.task),null);
});

test('gear crafting owns items, equipping applies stats and swaps without destroying old gear',()=>{
  const w=createExplorer();
  assert.deepEqual(Object.keys(w.equipment),Object.keys(SLOT_NAMES));
  assert.equal(w.equipment.weapon,'starterBlade');assert.equal(equipItem(w,'copperBlade'),false);
  for(const id of Object.keys(w.inventory))w.inventory[id]=100;
  for(const id of ['copperBlade','hideVest','copperHelmet','trailShoes','workGloves','gemPendant','stonePick','copperPick'])assert.ok(craft(w,id),id);
  assert.equal(equipmentStats(w).damage,12);
  for(const id of ['copperBlade','hideVest','copperHelmet','trailShoes','workGloves','gemPendant'])assert.ok(equipItem(w,id),id);
  const stats=equipmentStats(w);
  assert.equal(stats.damage,28);assert.ok(Math.abs(stats.defense-.48)<.0001);
  assert.equal(stats.moveRate,1.12);assert.equal(stats.gatherRate,2.3);assert.equal(w.player.maxHp,115);
  assert.equal(equipItem(w,'copperPick'),false);assert.equal(itemCount(w,'starterBlade'),1);
  w.player.hp=115;assert.ok(unequipItem(w,'trinket'));assert.equal(w.player.hp,100);
  assert.ok(unequipItem(w,'weapon'));assert.equal(w.equipment.weapon,'starterBlade');assert.equal(itemCount(w,'copperBlade'),1);
  assert.ok(!unequipItem(w,'fake'));
});
test('tonics can be crafted at full health, stored, and only consumed when healing is useful',()=>{
  const w=createExplorer();w.inventory.berries=6;
  assert.ok(craft(w,'heartyMeal'));assert.ok(craft(w,'heartyMeal'));assert.equal(itemCount(w,'heartyMeal'),2);
  assert.equal(useItem(w,'heartyMeal'),false);assert.equal(itemCount(w,'heartyMeal'),2);
  w.player.hp=90;assert.ok(useItem(w,'heartyMeal'));assert.equal(w.player.hp,100);assert.equal(itemCount(w,'heartyMeal'),1);
  assert.equal(craft(w,'heartyMeal'),false);assert.equal(w.inventory.berries,0);
});
test('v3 gear and bag persist; v2 auto-equipped upgrades migrate without losing ownership or supplies',()=>{
  const w=createExplorer();for(const id of Object.keys(w.inventory))w.inventory[id]=100;
  for(const id of ['copperBlade','hideVest','gemPendant','heartyMeal'])assert.ok(craft(w,id));
  equipItem(w,'gemPendant');w.player.hp=110;
  const data=serializeExplorer(w),a=restoreExplorer(JSON.parse(JSON.stringify(data)));
  assert.equal(data.version,3);assert.equal(a.equipment.weapon,'starterBlade');assert.ok(a.upgrades.copperBlade);
  assert.equal(a.equipment.trinket,'gemPendant');assert.equal(a.player.maxHp,115);assert.equal(a.player.hp,110);
  assert.equal(itemCount(a,'heartyMeal'),1);
  const old={...data,version:2};delete old.equipment;delete old.consumables;
  const b=restoreExplorer(old);assert.equal(b.equipment.weapon,'copperBlade');assert.equal(b.equipment.armor,'hideVest');
  assert.equal(equipmentStats(b).damage,28);assert.equal(b.inventory.wood,w.inventory.wood);
  const invalid=restoreExplorer({...data,equipment:{...data.equipment,helmet:'copperBlade',armor:'unknown'}});
  assert.equal(invalid.equipment.helmet,null);assert.equal(invalid.equipment.armor,null);
});
test('equipped weapon, armor, shoes, and gloves affect actual simulation',()=>{
  const a=createExplorer(),b=createExplorer();
  for(const id of ['copperBlade','hideVest','trailShoes','workGloves']){b.upgrades[id]=true;assert.ok(equipItem(b,id));}
  tick(a,20,{x:1});tick(b,20,{x:1});assert.ok(b.player.x>a.player.x);
  const ta=tileAt(a,CAMP.x-TILE,CAMP.y),tb=tileAt(b,CAMP.x-TILE,CAMP.y);
  for(const [w,t] of [[a,ta],[b,tb]])Object.assign(w.player,{x:t.x,y:t.y,vx:0,vy:0});
  tick(a,47);tick(b,47);assert.equal(a.dug,0);assert.equal(b.dug,1);
  const ea=a.enemies.find(e=>e.type==='bud'),eb=b.enemies.find(e=>e.id===ea.id);
  for(const [w,e] of [[a,ea],[b,eb]]){Object.assign(w.player,{x:e.x-22,y:e.y,vx:0,vy:0,hp:100,invulnerable:0});w.task=null;}
  tick(a,30);tick(b,30);assert.equal(ea.maxHp-ea.hp,12);assert.equal(eb.maxHp-eb.hp,28);assert.ok(b.player.hp>a.player.hp);
});
