import {GRID,MAP_LIMITS,normalizeLevel,copyLevel,entityKeys,entityKind,entityBox,overlap,supportAt} from '../world/levels.js?v=0.5.0';
export const editorTools=[
  ['pan','Pan'],['solid','Solid terrain'],['oneWay','Platform'],['ladder','Ladder'],['spawn','Player spawn'],
  ['crate','Crate'],['barrel','Barrel'],['tree','Tree'],['rock','Stone'],['bot','Bot'],['dummy','Dummy'],['erase','Erase']
];
const groups={crate:'crates',barrel:'barrels',tree:'resources',rock:'resources',bot:'bots',dummy:'dummies'};
const snap=n=>Math.round(n/GRID)*GRID;
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
const inside=(p,r)=>p.x>=r.x&&p.x<=r.x+r.w&&p.y>=r.y&&p.y<=r.y+r.h;
const idFor=(level,kind)=>{
  const ids=new Set([...level.platforms,...level.ladders].map(p=>p.id));let i=1;
  while(ids.has(kind+'-'+i))i++;return kind+'-'+i;
};
export function piecePreview(level,tool,start,end=start){
  if(!['solid','oneWay','ladder'].includes(tool))return null;
  const drag=Math.hypot(end.x-start.x,end.y-start.y)>GRID*.75;
  const x1=snap(start.x),y1=snap(start.y),x2=snap(end.x),y2=snap(end.y);
  let x=Math.min(x1,x2),y=Math.min(y1,y2),w=drag?Math.max(GRID*2,Math.abs(x2-x1)):96,h=drag?Math.max(GRID,Math.abs(y2-y1)):32;
  if(tool==='oneWay'){h=16;if(!drag)w=128;}
  if(tool==='ladder'){x=snap(start.x)-16;w=32;h=drag?Math.max(32,Math.abs(y2-y1)):128;}
  x=clamp(x,0,level.width-w);y=clamp(y,0,level.height-h);
  return {x,y,w,h,...(tool==='ladder'?{}:{kind:tool})};
}
const allEntities=level=>[{kind:'spawn',item:level.spawn},...entityKeys.flatMap(key=>level[key].map(item=>({key,kind:entityKind(key,item),item})))];
export function applyEdit(level,tool,start,end=start){
  if(!Number.isFinite(start?.x)||!Number.isFinite(start?.y)||!Number.isFinite(end?.x)||!Number.isFinite(end?.y))return {ok:false,message:'Invalid location'};
  const next=copyLevel(level);
  try{
    if(tool==='erase'){
      // Objects before their supporting terrain, so tapping a crate does not erase its floor.
      const entity=allEntities(next).reverse().find(e=>e.key&&inside(start,entityBox(e.kind,e.item)));
      if(entity)next[entity.key].splice(next[entity.key].indexOf(entity.item),1);
      else{
        const ladder=[...next.ladders].reverse().find(p=>inside(start,p));
        const terrain=[...next.platforms].reverse().find(p=>inside(start,p));
        if(ladder)next.ladders.splice(next.ladders.indexOf(ladder),1);
        else if(terrain)next.platforms.splice(next.platforms.indexOf(terrain),1);
        else return {ok:false,message:'Tap a piece or object to erase it.'};
      }
    }else if(['solid','oneWay','ladder'].includes(tool)){
      const rect=piecePreview(next,tool,start,end);
      if(tool==='ladder'){
        if(next.ladders.some(p=>overlap(p,rect)))throw new Error('Ladder overlaps another ladder');
        if(next.platforms.some(p=>p.kind==='solid'&&overlap(p,rect)))throw new Error('Ladder must have a clear vertical path');
        next.ladders.push({...rect,id:idFor(next,'ladder')});
      }else{
        if(next.platforms.some(p=>overlap(p,rect)))throw new Error('Terrain overlaps an existing piece');
        if(tool==='solid'&&next.ladders.some(p=>overlap(p,rect)))throw new Error('Solid terrain would block a ladder');
        if(allEntities(next).some(e=>overlap(rect,entityBox(e.kind,e.item))))throw new Error('Terrain would overlap an object or spawn');
        next.platforms.push({...rect,id:idFor(next,'terrain')});
      }
    }else if(tool==='spawn'||groups[tool]){
      const shape=entityBox(tool,{x:0,y:0}),half=shape.w/2;
      const x=clamp(snap(start.x),half,next.width-half);
      // Tap near a surface; snap the object's feet to its exact top.
      const surface=supportAt(next,x,start.y,half,56);
      if(!surface)throw new Error('Tap near the top of terrain to place this object');
      const item={x,y:surface.y},box=entityBox(tool,item);
      if(next.platforms.some(p=>p.kind==='solid'&&overlap(p,box)))throw new Error('Not enough headroom');
      if(allEntities(next).some(e=>(tool!=='spawn'||e.kind!=='spawn')&&overlap(box,entityBox(e.kind,e.item))))throw new Error('An object or spawn is in the way');
      if(tool==='spawn')next.spawn=item;
      else next[groups[tool]].push({...item,...(groups[tool]==='resources'?{type:tool}:{})});
    }else return {ok:false,message:'Select a placement tool'};
    return {ok:true,level:normalizeLevel(next),message:tool==='erase'?'Removed':tool==='spawn'?'Player spawn moved':'Placed'};
  }catch(e){return {ok:false,message:e.message};}
}
export function resizeLevel(level,width,height){
  // Preserve existing coordinates. A full-width ground automatically extends
  // horizontally; shrinking may not clip other authored pieces or objects.
  const next=copyLevel(level);
  for(const p of next.platforms)if(p.id==='ground'&&p.x===0&&p.w===level.width)p.w=width;
  next.width=width;next.height=height;
  if(next.surfaceY!==undefined)next.surfaceY=Math.min(height,next.surfaceY);
  try{return {ok:true,level:normalizeLevel(next),message:'Map resized'};}catch(e){return {ok:false,message:'Cannot resize: '+e.message};}
}
export function createHistory(level){
  let current=copyLevel(level),past=[],future=[];
  return {get level(){return current;},get canUndo(){return past.length>0;},get canRedo(){return future.length>0;},
    commit(next){past.push(current);if(past.length>50)past.shift();current=copyLevel(next);future=[];},
    undo(){if(past.length){future.push(current);current=past.pop();}return current;},
    redo(){if(future.length){past.push(current);current=future.pop();}return current;}};
}
