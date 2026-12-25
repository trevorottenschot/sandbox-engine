import {items} from '../data/items.js?v=0.6.1';
import {recipes} from '../data/recipes.js?v=0.6.1';
import {countItem} from '../items/inventory.js?v=0.6.1';
import {canCraft,craft} from '../building/crafting.js?v=0.6.1';
import {buildPreview} from '../building/placement.js?v=0.6.1';

const txt=(el,value)=>{if(el.textContent!==value)el.textContent=value;};
export function setupCrafting(root,game,{select,place,cancel}){
  const $=s=>root.querySelector(s),rows=[];
  for(const [id,r] of Object.entries(recipes)){
    const row=document.createElement('div'),info=document.createElement('div'),name=document.createElement('strong'),detail=document.createElement('small'),owned=document.createElement('small'),make=document.createElement('button'),build=document.createElement('button');
    row.className='recipe';info.className='recipe-info';
    name.textContent=items[id].icon+' '+items[id].label;
    detail.textContent=Object.entries(r.ingredients).map(([item,n])=>n+' '+items[item].label.toLowerCase()).join(' + ')+' · '+(id.endsWith('platform')?'Walk through from below':'Solid');
    make.textContent='Craft';make.setAttribute('aria-label','Craft '+items[id].label.toLowerCase());
    build.textContent='Build';build.setAttribute('aria-label','Build '+items[id].label.toLowerCase());
    make.onclick=()=>{const result=craft(game.world.player,id);txt($('#craft-feedback'),result.ok?'Crafted '+items[id].label.toLowerCase():result.reason);update();};
    build.onclick=()=>select(id);info.append(name,detail,owned);row.append(info,make,build);$('#recipe-list').append(row);rows.push({id,owned,make,build});
  }
  $('#place-piece').onclick=place;$('#cancel-build').onclick=cancel;
  let last='';
  function update(){
    const w=game.world,p=w.player,inv=p.inventory;
    if(!$('#craft-panel').hidden){
      const sig=JSON.stringify(inv);
      if(sig!==last){
        txt($('#craft-materials'),'Wood '+countItem(inv,'wood')+'  ·  Stone '+countItem(inv,'stone'));
        for(const {id,owned,make,build} of rows){
          const n=countItem(inv,id),result=canCraft(inv,id);
          txt(owned,n+' in bag');make.disabled=!result.ok||p.hp<=0;
          make.title=result.ok?'':result.reason;build.disabled=!n||p.hp<=0;
        }
        last=sig;
      }
    }else last='';
    const mode=$('#build-mode');mode.hidden=!w.build;
    if(w.build){
      const preview=buildPreview(w),count=countItem(inv,w.build.id);
      txt($('#build-status'),items[w.build.id].label+' ×'+count+' · '+(preview.ok?'Ready — tap Place':preview.reason)+' · Tap world or aim stick');
      $('#place-piece').disabled=!preview.ok;
    }
  }
  return {update};
}
