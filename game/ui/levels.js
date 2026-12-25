import {builtInLevels,normalizeLevel,copyLevel,newLevel,parseLevel,exportLevel,validatePlayable,GRID} from '../world/levels.js?v=0.6.0';
import {applyEdit,createHistory,editorTools,piecePreview,resizeLevel} from '../editor/operations.js?v=0.6.0';
import {readMaps,saveMap,deleteMap} from '../editor/storage.js?v=0.6.0';
import {createWorld} from '../world/world.js?v=0.6.0';
import {render} from '../render/renderer.js?v=0.6.0';
import {clamp} from '../physics/collision.js?v=0.6.0';

const uid=()=> 'map-'+(globalThis.crypto?.randomUUID?.()??Date.now()+'-'+Math.random().toString(36).slice(2));
export function setupLevelUI(root,game,{show,play}){
  const $=s=>root.querySelector(s),panel=$('#level-editor'),canvas=$('#editor-canvas'),g=canvas.getContext('2d');
  const camera={x:0,y:0,width:800,height:500,scale:1};
  let history=null,preview=null,dirty=true,zoom=1,tool='solid',contact=null,cssW=0,cssH=0,savedSnapshot=null;
  const msg=s=>{$('#editor-feedback').textContent=s;},mapMsg=s=>{$('#map-feedback').textContent=s;};
  const level=()=>history?.level;
  const hints={pan:'Drag the map or use the arrows.',solid:'Drag to draw terrain, or tap for a small block.',oneWay:'Drag horizontally to draw a one-way platform.',ladder:'Drag vertically to draw a ladder.',spawn:'Tap near the top of terrain to move spawn.',erase:'Tap an object or terrain to remove it.'};
  function selectTool(t){
    tool=t;contact=null;
    for(const b of root.querySelectorAll('#editor-palette button'))b.setAttribute('aria-pressed',String(b.dataset.tool===tool));
    msg(hints[t]??'Tap near the top of terrain to place an object.');dirty=true;
  }
  for(const [id,title] of editorTools){const b=document.createElement('button');b.textContent=title;b.dataset.tool=id;b.onclick=()=>selectTool(id);$('#editor-palette').append(b);}
  function refresh(fields=true){
    const l=level();preview=createWorld(l);dirty=true;
    if(fields){$('#editor-name').value=l.name;$('#editor-width').value=l.width;$('#editor-height').value=l.height;}
    $('#editor-undo').disabled=!history.canUndo;$('#editor-redo').disabled=!history.canRedo;
  }
  function commit(next){history.commit(next);refresh();}
  function nameDraft(){
    const name=$('#editor-name').value.trim();
    if(name===level().name)return true;
    try{commit(normalizeLevel({...level(),name}));return true;}catch(e){msg(e.message);return false;}
  }
  function startEditor(l,saved=false){
    if(history&&exportLevel(level())!==savedSnapshot&&!window.confirm("Discard the current unsaved editor draft?"))return;
    history=createHistory(l);savedSnapshot=saved?exportLevel(l):null;zoom=1;camera.x=Math.max(0,l.spawn.x-220);camera.y=Math.max(0,l.spawn.y-390);
    refresh();show('editor');selectTool('solid');draw();
  }
  function load(l){
    const valid=validatePlayable(l);
    if(!valid.ok){mapMsg(valid.message);return;}
    play(copyLevel(l));
  }
  function openMaps(){
    contact=null;show('maps');mapMsg('');$('#resume-edit').hidden=!history;const list=$('#map-list');list.replaceChildren();
    let saved=[];
    try{saved=readMaps(window.localStorage);}catch(e){mapMsg('Saved maps unavailable: '+e.message);}
    const add=(l,builtin)=>{
      const row=document.createElement('article');row.className='map-row';
      const info=document.createElement('div'),name=document.createElement('strong'),detail=document.createElement('small');
      name.textContent=l.name;detail.textContent=(builtin?'Built-in':'Saved locally')+' · '+l.width+' × '+l.height;
      info.append(name,detail);row.append(info);
      const button=(label,fn)=>{const b=document.createElement('button');b.textContent=label;b.onclick=fn;row.append(b);};
      button('Play',()=>load(l));button(builtin?'Copy & edit':'Edit',()=>startEditor(builtin?normalizeLevel({...l,id:uid(),name:l.name.slice(0,54)+' copy'}):l,!builtin));
      if(!builtin)button('Delete',()=>{if(!window.confirm('Delete saved map '+l.name+'?'))return;try{deleteMap(window.localStorage,l.id);if(history?.level.id===l.id)savedSnapshot=null;openMaps();mapMsg('Saved map deleted.');}catch(e){mapMsg(e.message);}});
      button('JSON',()=>{$('#map-json').value=exportLevel(l);$('#maps-panel details').open=true;mapMsg('Map JSON ready to copy.');});list.append(row);
    };
    builtInLevels.forEach(l=>add(l,true));saved.forEach(l=>add(l,false));
  }
  $('#new-map').onclick=()=>startEditor(newLevel(uid()));
  $('#resume-edit').onclick=()=>{show('editor');dirty=true;draw();};
  $('#map-import').onclick=()=>{
    try{const l=parseLevel($('#map-json').value);startEditor(normalizeLevel({...l,id:uid()}));msg('Imported. Edit, save or playtest this copy.');}catch(e){mapMsg('Import failed: '+e.message);}
  };
  $('#map-copy').onclick=async()=>{
    const field=$('#map-json');if(!field.value)return mapMsg('Choose JSON beside a map first.');
    try{await navigator.clipboard.writeText(field.value);mapMsg('JSON copied.');}
    catch{field.focus();field.select();mapMsg('Select and copy the JSON manually.');}
  };
  $('#editor-back').onclick=()=>{nameDraft();openMaps();};
  $('#editor-name').onchange=nameDraft;
  $('#editor-save').onclick=()=>{if(!nameDraft())return;
    try{saveMap(window.localStorage,level());savedSnapshot=exportLevel(level());msg('Saved on this device.');}catch(e){msg('Save failed: '+e.message);}
  };
  $('#editor-play').onclick=()=>{if(!nameDraft())return;const valid=validatePlayable(level());if(!valid.ok)return msg(valid.message);play(copyLevel(level()));};
  $('#editor-export').onclick=()=>{
    if(!nameDraft())return;
    const blob=new Blob([exportLevel(level())],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download=level().name.replace(/[^a-z0-9_-]+/gi,'-')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);msg('Map JSON exported.');
  };
  $('#editor-resize').onclick=()=>{if(!nameDraft())return;const result=resizeLevel(level(),Number($('#editor-width').value),Number($('#editor-height').value));if(result.ok)commit(result.level);msg(result.message);};
  $('#editor-undo').onclick=()=>{history.undo();refresh();msg('Undone');};
  $('#editor-redo').onclick=()=>{history.redo();refresh();msg('Redone');};
  function constrain(){const l=level();camera.x=clamp(camera.x,0,Math.max(0,l.width-camera.width));camera.y=clamp(camera.y,0,Math.max(0,l.height-camera.height));}
  function pan(x,y){camera.x+=x;camera.y+=y;constrain();dirty=true;}
  root.querySelectorAll('[data-pan]').forEach(b=>b.onclick=()=>{const [x,y]=b.dataset.pan.split(',').map(Number);pan(x*camera.width*.35,y*camera.height*.35);});
  function changeZoom(factor){const cx=camera.x+camera.width/2,cy=camera.y+camera.height/2,old=zoom;zoom=clamp(zoom*factor,.35,3);camera.x=cx-camera.width*old/(2*zoom);camera.y=cy-camera.height*old/(2*zoom);dirty=true;}
  $('#editor-minus').onclick=()=>changeZoom(.8);$('#editor-plus').onclick=()=>changeZoom(1.25);
  function point(e){const r=canvas.getBoundingClientRect();return {x:camera.x+(e.clientX-r.left)*canvas.width/r.width/camera.scale,y:camera.y+(e.clientY-r.top)*canvas.height/r.height/camera.scale};}
  function cancel(){contact=null;dirty=true;}
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('pointerdown',e=>{
    if(contact||e.button!==0||!history)return;e.preventDefault();const start=point(e);contact={id:e.pointerId,start,end:start,cx:e.clientX,cy:e.clientY};try{canvas.setPointerCapture(e.pointerId);}catch{}dirty=true;
  });
  canvas.addEventListener('pointermove',e=>{
    if(contact?.id!==e.pointerId)return;e.preventDefault();
    if(tool==='pan'){pan((contact.cx-e.clientX)*camera.width/cssW,(contact.cy-e.clientY)*camera.height/cssH);contact.cx=e.clientX;contact.cy=e.clientY;}
    else contact.end=point(e);dirty=true;
  });
  canvas.addEventListener('pointerup',e=>{
    if(contact?.id!==e.pointerId)return;e.preventDefault();const start=contact.start,end=point(e);cancel();if(tool==='pan')return;
    const result=applyEdit(level(),tool,start,end);if(result.ok)commit(result.level);msg(result.message);
  });
  for(const event of ['pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>{if(contact?.id===e.pointerId)cancel();});
  window.addEventListener('blur',cancel);window.addEventListener('orientationchange',cancel);
  function draw(){
    if(!history||panel.hidden)return;
    const r=canvas.getBoundingClientRect();if(r.width<1||r.height<1)return;
    const ratio=Math.min(window.devicePixelRatio||1,2),w=Math.round(r.width*ratio),h=Math.round(r.height*ratio);
    if(w!==canvas.width||h!==canvas.height||cssW!==r.width||cssH!==r.height){cancel();canvas.width=w;canvas.height=h;cssW=r.width;cssH=r.height;}
    if(!dirty)return;dirty=false;
    camera.scale=h/500*zoom;camera.width=w/camera.scale;camera.height=h/camera.scale;constrain();
    render(g,preview,camera,game.config);
    g.setTransform(camera.scale,0,0,camera.scale,-camera.x*camera.scale,-camera.y*camera.scale);
    const l=level(),step=GRID*(zoom<.7?4:zoom<1.2?2:1);
    g.save();g.beginPath();g.rect(0,0,l.width,l.height);g.clip();g.strokeStyle='#21434b32';g.lineWidth=.65/camera.scale;
    const endX=Math.min(l.width,camera.x+camera.width),endY=Math.min(l.height,camera.y+camera.height);
    g.beginPath();for(let x=Math.floor(camera.x/step)*step;x<=endX;x+=step){g.moveTo(x,camera.y);g.lineTo(x,endY);}
    for(let y=Math.floor(camera.y/step)*step;y<=endY;y+=step){g.moveTo(camera.x,y);g.lineTo(endX,y);}g.stroke();g.restore();
    g.lineWidth=2/camera.scale;g.strokeStyle='#ffe5a5';g.setLineDash([6/camera.scale,5/camera.scale]);g.strokeRect(0,0,l.width,l.height);
    g.setLineDash([]);g.fillStyle='#183747';g.font='bold 12px system-ui';g.textAlign='center';g.fillText('SPAWN',l.spawn.x,l.spawn.y-75);
    const rect=contact&&piecePreview(l,tool,contact.start,contact.end);
    if(rect){g.fillStyle='#ffed9b70';g.fillRect(rect.x,rect.y,rect.w,rect.h);g.strokeStyle='#ffed9b';g.strokeRect(rect.x,rect.y,rect.w,rect.h);}
    $('#editor-coords').textContent=Math.round(camera.x)+', '+Math.round(camera.y)+' · '+Math.round(zoom*100)+'%';
  }
  return {openMaps,draw};
}
