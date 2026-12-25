// Versioned, portable map data. Runtime health, inventory, projectiles and
// crafted structures are deliberately not part of a level definition.
import {trainingArena} from '../data/arena.js?v=0.6.1';
import {objectTypes} from '../data/objects.js?v=0.6.1';
import {halfWidth} from '../characters/actor.js?v=0.6.1';
export const MAP_VERSION=1, GRID=16, MAP_LIMITS=Object.freeze({minWidth:640,maxWidth:12000,minHeight:500,maxHeight:2400,platforms:256,ladders:64,entities:120,bytes:250000,saved:20});
export const copyLevel=level=>JSON.parse(JSON.stringify(level));
const number=(v,min,max,label)=>{
  if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max)throw new Error('Invalid '+label);
  return v;
};
const label=(v,label,max=60)=>{
  if(typeof v!=='string'||!v.trim()||v.length>max)throw new Error('Invalid '+label);
  return v.trim();
};
const list=(v,max,label)=>{
  if(v===undefined)return [];
  if(!Array.isArray(v)||v.length>max)throw new Error('Too many or invalid '+label);
  return v;
};
export const entityKeys=['crates','barrels','resources','bots','dummies'];
const objectDimensions=kind=>kind==='spawn'||kind==='bot'||kind==='dummy'?{w:32,h:64}:objectTypes[kind];
export function entityKind(key,e){return key==='resources'?e.type:{crates:'crate',barrels:'barrel',bots:'bot',dummies:'dummy'}[key];}
export function entityBox(kind,e){const {w,h}=objectDimensions(kind);return {x:e.x-w/2,y:e.y-h,w,h};}
export const overlap=(a,b)=>a.x<b.x+b.w-.01&&a.x+a.w>b.x+.01&&a.y<b.y+b.h-.01&&a.y+a.h>b.y+.01;
export function normalizeLevel(raw){
  if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new Error('Map must be an object');
  if(raw.version!==undefined&&raw.version!==MAP_VERSION)throw new Error('Unsupported map version');
  const width=number(raw.width,MAP_LIMITS.minWidth,MAP_LIMITS.maxWidth,'map width'),height=number(raw.height,MAP_LIMITS.minHeight,MAP_LIMITS.maxHeight,'map height');
  const result={version:MAP_VERSION,id:label(raw.id??'custom','map ID',90),name:label(raw.name??'Untitled map','map name'),width,height,spawn:null,platforms:[],ladders:[],crates:[],barrels:[],resources:[],bots:[],dummies:[]};
  if(raw.surfaceY!==undefined)result.surfaceY=number(raw.surfaceY,100,height,'surface depth');
  const ids=new Set(),rect=(p,i,ladder)=>{
    if(!p||typeof p!=='object')throw new Error('Invalid terrain piece');
    const id=label(p.id??(ladder?'ladder-':'terrain-')+i,'piece ID',90);
    if(ids.has(id))throw new Error('Duplicate piece ID');ids.add(id);
    const x=number(p.x,0,width,'piece x'),y=number(p.y,0,height,'piece y');
    const w=number(p.w,ladder?20:8,width-x,'piece width'),h=number(p.h,ladder?32:8,height+(ladder?0:100)-y,'piece height');
    if(ladder)return {id,x,y,w,h};
    if(!['solid','oneWay'].includes(p.kind))throw new Error('Invalid terrain type');
    return {id,x,y,w,h,kind:p.kind};
  };
  result.platforms=list(raw.platforms,MAP_LIMITS.platforms,'terrain pieces').map((p,i)=>rect(p,i,false));
  result.ladders=list(raw.ladders,MAP_LIMITS.ladders,'ladders').map((p,i)=>rect(p,i,true));
  const pos=(e,kind)=>{
    if(!e||typeof e!=='object')throw new Error('Invalid '+kind);
    const d=objectDimensions(kind);
    return {x:number(e.x,d.w/2,width-d.w/2,kind+' x'),y:number(e.y,d.h,height,kind+' y')};
  };
  result.spawn=pos(raw.spawn,'spawn');
  let count=0;
  for(const key of entityKeys){
    result[key]=list(raw[key],MAP_LIMITS.entities,key).map(e=>{
      const kind=entityKind(key,e??{});
      if(key==='resources'&&!['tree','rock'].includes(kind))throw new Error('Invalid resource type');
      return {...pos(e,kind),...(key==='resources'?{type:kind}:{})};
    });
    count+=result[key].length;
  }
  if(count>MAP_LIMITS.entities)throw new Error('Too many map entities');
  return result;
}
export function supportAt(level,x,y,half=halfWidth,tolerance=.06){
  return level.platforms.filter(p=>x-half>=p.x-.01&&x+half<=p.x+p.w+.01&&Math.abs(p.y-y)<=tolerance).sort((a,b)=>Math.abs(a.y-y)-Math.abs(b.y-y))[0]??null;
}
export function validatePlayable(level){
  const p=level.spawn,box=entityBox('spawn',p);
  if(!supportAt(level,p.x,p.y))return {ok:false,message:'Place the player spawn on top of a platform or solid ground.'};
  if(level.platforms.some(q=>q.kind==='solid'&&overlap(box,q)))return {ok:false,message:'Player spawn needs clear headroom.'};
  for(const key of entityKeys)if(level[key].some(e=>overlap(box,entityBox(entityKind(key,e),e))))return {ok:false,message:'Move the player spawn away from objects and enemies.'};
  return {ok:true,message:'Ready to play'};
}
export function parseLevel(json){
  if(typeof json!=='string'||json.length>MAP_LIMITS.bytes)throw new Error('Map JSON is too large');
  return normalizeLevel(JSON.parse(json));
}
export const exportLevel=level=>JSON.stringify(normalizeLevel(level),null,2);
export function newLevel(id='custom',name='New map'){
  return normalizeLevel({id,name,width:2400,height:720,spawn:{x:176,y:640},surfaceY:640,
    platforms:[{id:'ground',x:0,y:640,w:2400,h:80,kind:'solid'}]});
}
export const hollowTrail=normalizeLevel({id:'hollow-trail',name:'Hollow Trail',width:3600,height:1000,surfaceY:445,
  spawn:{x:180,y:430},
  platforms:[
    {id:'ground',x:0,y:930,w:3600,h:70,kind:'solid'},
    {id:'west',x:0,y:430,w:880,h:100,kind:'solid'},
    {id:'west-step',x:640,y:320,w:175,h:18,kind:'oneWay'},
    {id:'bridge',x:850,y:430,w:185,h:16,kind:'oneWay'},
    {id:'lower-step',x:890,y:675,w:205,h:16,kind:'oneWay'},
    {id:'east',x:1130,y:510,w:730,h:100,kind:'solid'},
    {id:'east-step',x:1530,y:405,w:205,h:16,kind:'oneWay'},
    {id:'mesa',x:1860,y:390,w:685,h:120,kind:'solid'},
    {id:'mesa-bridge',x:2545,y:390,w:180,h:16,kind:'oneWay'},
    {id:'cave-step',x:2720,y:695,w:230,h:16,kind:'oneWay'},
    {id:'east-cliff',x:2950,y:570,w:650,h:120,kind:'solid'},
    {id:'tower',x:3130,y:440,w:200,h:16,kind:'oneWay'},
    {id:'tower-top',x:3335,y:320,w:220,h:16,kind:'oneWay'}
  ],
  ladders:[{id:'west-ladder',x:956,y:430,w:32,h:500},{id:'east-ladder',x:1093,y:510,w:32,h:420},{id:'mesa-ladder',x:1824,y:390,w:32,h:120},{id:'cave-ladder',x:2630,y:390,w:32,h:540},{id:'cliff-ladder',x:2914,y:570,w:32,h:360},{id:'tower-ladder',x:3190,y:440,w:32,h:130}],
  crates:[{x:610,y:430},{x:1250,y:510},{x:2720,y:930}],
  barrels:[{x:2100,y:390},{x:1450,y:930}],
  resources:[{type:'tree',x:380,y:430},{type:'rock',x:600,y:930},{type:'rock',x:1740,y:930},{type:'tree',x:2200,y:390},{type:'tree',x:3240,y:570}],
  bots:[{x:1660,y:510},{x:2300,y:930},{x:3060,y:570}],dummies:[{x:295,y:430}]});
export const builtInLevels=[normalizeLevel({...trainingArena,name:'Training Grounds'}),hollowTrail];
