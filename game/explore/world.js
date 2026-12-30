// Independent top-down exploration simulation. All positions are world units.
export const TILE=64, SIZE=54, WORLD=SIZE*TILE;
export const PATCH_RESPAWN_MIN=180000,PATCH_RESPAWN_MAX=300000;
export const CAMP={x:(Math.floor(SIZE/2)+.5)*TILE,y:(Math.floor(SIZE/2)+.5)*TILE};
export const ITEMS=Object.freeze({wood:'Wood',stone:'Stone',ore:'Copper',gems:'Gems',coins:'Coins',berries:'Berries'});
export const recipes=[
  {id:'stonePick',name:'Stone pick',description:'Dig and gather 35% faster',cost:{wood:5,stone:5}},
  {id:'copperBlade',name:'Copper blade',description:'Deal 28 damage instead of 12',cost:{wood:5,ore:4}},
  {id:'hideVest',name:'Trail vest',description:'Reduce incoming damage by 40%',cost:{wood:7,stone:3}},
  {id:'copperPick',name:'Copper pick',description:'Dig and gather twice as fast',cost:{ore:6,stone:6},requires:'stonePick'},
  {id:'heartyMeal',name:'Berry tonic',description:'Restore 45 health',cost:{berries:3},repeat:true}
];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function rng(seed){let s=seed>>>0;return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};}
const inside=(col,row)=>{
  const x=(col-(SIZE-1)/2)/(SIZE*.45),y=(row-(SIZE-1)/2)/(SIZE*.45);
  return x*x+y*y<1+.055*Math.sin(col*.9)+.055*Math.cos(row*.7);
};
const center=(c,r)=>({x:(c+.5)*TILE,y:(r+.5)*TILE});
export function tileAt(w,x,y){const c=Math.floor(x/TILE),r=Math.floor(y/TILE);if(c<0||r<0||c>=SIZE||r>=SIZE)return null;return w.tiles[r*SIZE+c];}
function makeTile(c,r,random){
  const land=inside(c,r),beach=land&&(!inside(c+1,r)||!inside(c-1,r)||!inside(c,r+1)||!inside(c,r-1));
  const q=random(),v=random(),loot=random(),decor=random();
  const patch=land&&!beach&&q<.32?(v<.46?'soil':v<.74?'stone':'grass'):null;
  const reward=loot<.26?['coins',4]:loot<.45?['wood',2]:loot<.64?['stone',2]:loot<.78?['ore',2]:loot<.9?['berries',2]:loot<.97?['gems',1]:['ambush',1];
  return {id:r*SIZE+c,col:c,row:r,...center(c,r),type:land?(beach?'sand':'grass'):'water',patch,reward,dug:false,decor};
}
const enemyTypes={bud:{hp:32,damage:8,speed:58,reward:{coins:3,berries:1}},crawler:{hp:64,damage:13,speed:72,reward:{coins:6,ore:2}},guardian:{hp:220,damage:19,speed:65,reward:{coins:40,gems:6,ore:8}}};
function makeEnemy(id,type,x,y){const d=enemyTypes[type];return {id,type,x,y,homeX:x,homeY:y,hp:d.hp,maxHp:d.hp,damage:d.damage,speed:d.speed,reward:{...d.reward},attack:0,flash:0,dead:false};}
export function createExplorer(seed=81726){
  const random=rng(seed),tiles=[],nodes=[],enemies=[];
  for(let r=0;r<SIZE;r++)for(let c=0;c<SIZE;c++)tiles.push(makeTile(c,r,random));
  const w={seed:seed>>>0,tiles,nodes,enemies,player:{x:CAMP.x,y:CAMP.y,vx:0,vy:0,faceX:0,faceY:1,hp:100,maxHp:100,invulnerable:0,walk:0,swing:0,attackAngle:0,lastTool:null},inventory:Object.fromEntries(Object.keys(ITEMS).map(k=>[k,0])),upgrades:{},dug:0,kills:0,deaths:0,time:0,task:null,respawns:new Map(),effects:[],message:'Move onto a marked square to dig automatically.',messageTime:5,enemySerial:0};
  // Scattered groves, not an even repeating grid. Reserve a safe starter clearing.
  const groves=[[-12,-9],[10,-13],[-13,8],[12,10],[0,15],[-1,-17],[-18,0],[18,0]];
  for(const t of tiles){
    if(t.type!=='grass'||t.patch||dist(t,CAMP)<TILE*3.1)continue;
    const grove=groves.some(([x,y])=>Math.hypot(t.col-27-x,t.row-27-y)<4.4);
    const p=random();if(p>(grove ? .28 : .032))continue;
    const type=random()<.72?'tree':'rock';
    nodes.push({id:'n'+t.id,type,x:t.x,y:t.y,depleted:false});
  }
  // Starter resource placements and dig sites are deterministic and reachable.
  const start=[[1,0,'soil',['wood',3]],[-1,0,'soil',['stone',3]],[0,1,'grass',['berries',3]],[0,-1,'stone',['ore',2]],[2,1,'soil',['coins',5]],[-2,1,'stone',['stone',3]],[1,-2,'soil',['wood',3]],[-1,-2,'stone',['ore',2]]];
  for(let r=25;r<=29;r++)for(let c=25;c<=29;c++)tiles[r*SIZE+c].patch=null;
  for(const [dx,dy,patch,reward] of start)Object.assign(tiles[(27+dy)*SIZE+27+dx],{patch,reward,dug:false});
  const fixed=[['starter-tree','tree',3,0],['starter-rock','rock',-3,0],['starter-tree2','tree',3,2],['starter-rock2','rock',-3,-2]];
  for(const [id,type,dx,dy] of fixed){const x=CAMP.x+dx*TILE,y=CAMP.y+dy*TILE;for(let i=nodes.length-1;i>=0;i--)if(nodes[i].x===x&&nodes[i].y===y)nodes.splice(i,1);const tile=tileAt(w,x,y);if(tile)tile.patch=null;nodes.push({id,type,x,y,depleted:false});}
  for(let i=nodes.length-1;i>=0;i--)if(nodes[i].x===CAMP.x&&nodes[i].y===CAMP.y-18*TILE)nodes.splice(i,1);
  for(const t of tiles){
    const d=dist(t,CAMP);
    if(t.type==='grass'&&d>TILE*5&&d<TILE*21&&random()<.014&&!nodes.some(n=>n.x===t.x&&n.y===t.y))enemies.push(makeEnemy('e'+t.id,d>TILE*12&&random()<.58?'crawler':'bud',t.x,t.y));
  }
  const gx=CAMP.x,gy=CAMP.y-18*TILE;for(let i=enemies.length-1;i>=0;i--)if(Math.hypot(enemies[i].x-gx,enemies[i].y-gy)<TILE)enemies.splice(i,1);enemies.push(makeEnemy('guardian','guardian',gx,gy));
  return w;
}
export function canAfford(w,recipe){return (!recipe.requires||w.upgrades[recipe.requires])&&(recipe.repeat||!w.upgrades[recipe.id])&&Object.entries(recipe.cost).every(([k,n])=>w.inventory[k]>=n)&&(!recipe.repeat||w.player.hp<w.player.maxHp);}
export function craft(w,id){
  const r=recipes.find(r=>r.id===id);if(!r||!canAfford(w,r))return false;
  for(const [k,n] of Object.entries(r.cost))w.inventory[k]-=n;
  if(r.repeat)w.player.hp=Math.min(w.player.maxHp,w.player.hp+45);else w.upgrades[id]=true;
  tell(w,r.name+' crafted!',2.5);return true;
}
const tell=(w,s,t=2)=>{w.message=s;w.messageTime=t;};
function float(w,x,y,label,color='#fff2a8'){w.effects.push({x,y,label,color,life:.9});}
function reward(w,items,x,y){let row=0;for(const [key,value] of Object.entries(items)){w.inventory[key]+=value;float(w,x,y-15*row++,'+'+value+' '+ITEMS[key]);}}
function passable(w,x,y,r=13){
  for(const [dx,dy] of [[0,0],[r,0],[-r,0],[0,r],[0,-r]]){if(!tileAt(w,x+dx,y+dy)||tileAt(w,x+dx,y+dy).type==='water')return false;}
  return !w.nodes.some(n=>!n.depleted&&Math.hypot(x-n.x,y-n.y)<(n.type==='tree'?22:20)+r);
}
function move(w,a,x,y){
  if(passable(w,x,a.y))a.x=x;
  if(passable(w,a.x,y))a.y=y;
}
function closest(w,targets,radius){let best=null,min=radius;for(const t of targets){const d=dist(t,w.player);if(d<min){min=d;best=t;}}return best;}
export function gatherTarget(w){
  const p=w.player;
  const e=closest(w,w.enemies.filter(e=>!e.dead),76);if(e)return {kind:'attack',id:e.id,target:e,time:.47};
  const n=closest(w,w.nodes.filter(n=>!n.depleted),56);
  const rate=w.upgrades.copperPick?2:w.upgrades.stonePick?1.35:1;
  if(n)return {kind:n.type==='tree'?'chop':'mine',id:n.id,target:n,time:1.25/rate};
  const tile=tileAt(w,p.x,p.y);
  if(tile?.patch&&!tile.dug)return {kind:'dig',id:'t'+tile.id,target:tile,time:(tile.patch==='stone'?1.12:.83)/rate};
  return null;
}
// Each depleted square has its own real-time deadline, including offline time.
function hidePatch(w,t,now,random=Math.random){
  t.dug=true;w.respawns.set(t.id,now+PATCH_RESPAWN_MIN+Math.floor(random()*(PATCH_RESPAWN_MAX-PATCH_RESPAWN_MIN+1)));
}
export function respawnPatches(w,now=Date.now()){
  for(const [id,at] of w.respawns)if(now>=at){w.tiles[id].dug=false;w.respawns.delete(id);}
}
function spawnAmbush(w,t){
  const id='ambush-'+t.id;
  const existing=w.enemies.find(e=>e.id===id);
  if(existing&&!existing.dead)return false;
  const loc=[[TILE,0],[-TILE,0],[0,TILE],[0,-TILE]].map(([dx,dy])=>({x:t.x+dx,y:t.y+dy})).find(s=>passable(w,s.x,s.y));
  if(!loc)return false;
  if(existing)w.enemies.splice(w.enemies.indexOf(existing),1);
  w.enemies.push(makeEnemy(id,'bud',loc.x,loc.y));return true;
}
function complete(w,task,now){
  const p=w.player,t=task.target;
  const angle=task.kind==='dig'?Math.PI/2:Math.atan2(t.y-p.y,t.x-p.x);
  p.lastTool={kind:task.kind,angle,remaining:.18};
  if(task.kind==='attack'){
    if(t.dead||dist(p,t)>86)return;
    const damage=w.upgrades.copperBlade?28:12;t.hp=Math.max(0,t.hp-damage);t.flash=.14;p.swing=.28;p.attackAngle=angle;
    float(w,t.x,t.y-20,'−'+damage,'#fff5db');
    if(t.hp===0){t.dead=true;w.kills++;reward(w,t.reward,t.x,t.y);if(t.type==='guardian')tell(w,'Bramble guardian defeated!',5);}
    return;
  }
  if(task.kind==='dig'){
    if(t.dug)return;hidePatch(w,t,now);w.dug++;const [item,amount]=t.reward;
    if(item==='ambush'){
      if(spawnAmbush(w,t))tell(w,'A hidden bud!');else reward(w,{coins:3},t.x,t.y);
    }else reward(w,{[item]:amount},t.x,t.y);
  }else{
    if(t.depleted)return;t.depleted=true;reward(w,t.type==='tree'?{wood:4,berries:1}:{stone:4,ore:1},t.x,t.y);
  }
}
export function stepExplorer(w,input={},dt=1/60,now=Date.now()){
  respawnPatches(w,now);
  const p=w.player;w.time+=dt;w.messageTime=Math.max(0,w.messageTime-dt);p.invulnerable=Math.max(0,p.invulnerable-dt);p.swing=Math.max(0,p.swing-dt);
  if(p.lastTool&&(p.lastTool.remaining-=dt)<=0)p.lastTool=null;
  w.effects=w.effects.filter(e=>(e.life-=dt)>0);
  let dx=Number.isFinite(input.x)?input.x:0,dy=Number.isFinite(input.y)?input.y:0,m=Math.hypot(dx,dy);
  if(m>1){dx/=m;dy/=m;}if(m>.08){p.faceX=dx;p.faceY=dy;}
  const targetX=dx*205,targetY=dy*205,k=Math.min(1,dt*17);
  p.vx+=(targetX-p.vx)*k;p.vy+=(targetY-p.vy)*k;const ox=p.x,oy=p.y;
  move(w,p,p.x+p.vx*dt,p.y+p.vy*dt);p.walk+=Math.hypot(p.x-ox,p.y-oy)/10;
  // Automatic combat has priority over mining and digging.
  const next=gatherTarget(w);
  if(!next)w.task=null;
  else{
    if(!w.task||w.task.id!==next.id||w.task.kind!==next.kind)w.task={...next,elapsed:0};
    // Gather while standing over/near a resource; moving does not build progress.
    if(next.kind==='attack'||Math.hypot(p.x-ox,p.y-oy)<1.05){w.task.elapsed+=dt;if(w.task.elapsed>=w.task.time){complete(w,w.task,now);w.task=null;}}
    else w.task.elapsed=Math.max(0,w.task.elapsed-dt*2);
  }
  for(const e of w.enemies){
    if(e.dead)continue;e.attack=Math.max(0,e.attack-dt);e.flash=Math.max(0,e.flash-dt);
    const d=dist(p,e);
    if(d<265&&d>35&&dist(p,CAMP)>TILE*2.5){const s=e.speed*dt;move(w,e,e.x+(p.x-e.x)/d*s,e.y+(p.y-e.y)/d*s);}
    else if(d>265&&Math.hypot(e.x-e.homeX,e.y-e.homeY)>6){const n=Math.hypot(e.x-e.homeX,e.y-e.homeY);move(w,e,e.x+(e.homeX-e.x)/n*e.speed*.5*dt,e.y+(e.homeY-e.y)/n*e.speed*.5*dt);}
    if(d<41&&e.attack<=0&&p.invulnerable<=0&&dist(p,CAMP)>TILE*2.5){
      e.attack=.8;p.invulnerable=.55;const hit=Math.round(e.damage*(w.upgrades.hideVest ? .6 : 1));p.hp=Math.max(0,p.hp-hit);float(w,p.x,p.y-38,'−'+hit,'#ff9897');
    }
  }
  if(dist(p,CAMP)<90)p.hp=Math.min(p.maxHp,p.hp+25*dt);
  if(p.hp<=0){w.deaths++;Object.assign(p,{x:CAMP.x,y:CAMP.y,hp:p.maxHp,vx:0,vy:0,invulnerable:2,lastTool:null,swing:0});w.task=null;tell(w,'Returned to camp. Your supplies are safe.',4);}
}
// Compact, versioned local save; regenerate immutable geography from the seed.
// v1 saves are migrated in place: old holes start a fresh respawn timer.
export function serializeExplorer(w){
  return {version:2,seed:w.seed,player:{x:w.player.x,y:w.player.y,hp:w.player.hp},inventory:{...w.inventory},upgrades:{...w.upgrades},dug:[...w.respawns.keys()],respawns:[...w.respawns],dugTotal:w.dug,depleted:w.nodes.filter(n=>n.depleted).map(n=>n.id),dead:w.enemies.filter(e=>e.dead).map(e=>e.id),ambushes:w.enemies.filter(e=>e.id.startsWith('ambush-')&&!e.dead).map(e=>e.id),deaths:w.deaths,kills:w.kills};
}
export function restoreExplorer(data,now=Date.now()){
  if(![1,2].includes(data?.version)||!Number.isInteger(data.seed)||!Array.isArray(data.dug)||!Array.isArray(data.depleted)||!Array.isArray(data.dead))return null;
  const w=createExplorer(data.seed),dug=new Set(data.dug),depleted=new Set(data.depleted),dead=new Set(data.dead);
  const deadlines=new Map((Array.isArray(data.respawns)?data.respawns:[]).filter(e=>Array.isArray(e)&&e.length===2&&Number.isFinite(e[1])));
  for(const t of w.tiles)if(t.patch&&dug.has(t.id)){
    if(data.version===1||!deadlines.has(t.id))hidePatch(w,t,now);
    else if(deadlines.get(t.id)>now){t.dug=true;w.respawns.set(t.id,deadlines.get(t.id));}
    w.dug++;
  }
  if(data.version===2&&Number.isFinite(data.dugTotal))w.dug=Math.max(w.dug,Math.floor(data.dugTotal));
  for(const n of w.nodes)n.depleted=depleted.has(n.id);
  const ambushes=new Set(Array.isArray(data.ambushes)?data.ambushes:[]);
  for(const t of w.tiles)if(t.patch&&t.reward[0]==='ambush'&&(data.version===1?dug.has(t.id):ambushes.has('ambush-'+t.id))&&!dead.has('ambush-'+t.id))spawnAmbush(w,t);
  for(const e of w.enemies)if(dead.has(e.id)){e.dead=true;e.hp=0;}
  for(const k of Object.keys(ITEMS))w.inventory[k]=clamp(Number.isFinite(data.inventory?.[k])?Math.floor(data.inventory[k]):0,0,999999);
  for(const r of recipes)if(!r.repeat&&data.upgrades?.[r.id]===true)w.upgrades[r.id]=true;
  const p=data.player;
  if(Number.isFinite(p?.x)&&Number.isFinite(p?.y)&&passable(w,p.x,p.y))Object.assign(w.player,{x:p.x,y:p.y,hp:clamp(Number.isFinite(p.hp)?p.hp:100,1,100),invulnerable:1});
  w.deaths=clamp(Number(data.deaths)||0,0,999999);w.kills=clamp(Number(data.kills)||0,0,999999);
  return w;
}
