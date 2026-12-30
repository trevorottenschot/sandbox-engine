import {CATALOG,GEAR,RESOURCE_DATA,CONSUMABLES,SLOT_NAMES,recipes,canAfford,equipItem,unequipItem,isEquipped,itemCount,useItem,equipmentStats} from './item-data.js?v=0.8.0';
import {craft} from './world.js?v=0.8.0';
import {itemIcon} from './menu-art.js?v=0.8.0';
import {renderHeroPreview} from './render.js?v=0.8.0';

const $=id=>document.getElementById(id);
function elm(tag,cls,text){const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el;}
function button(label,action,cls=''){const b=elm('button',cls,label);b.type='button';b.onclick=action;return b;}
const pct=n=>Math.round(n*100)+'%';
function statRows(item){
  const s=item.stats||{},rows=[];
  if(s.damage)rows.push(['Damage',s.damage+' per hit']);
  if(s.defense)rows.push(['Damage reduction',pct(s.defense)]);
  if(s.moveRate)rows.push(['Movement speed','+'+pct(s.moveRate-1)]);
  if(s.gatherRate)rows.push(['Gathering speed','+'+pct(s.gatherRate-1)]);
  if(s.gatherBonus)rows.push(['Gathering speed','+'+pct(s.gatherBonus)]);
  if(s.maxHp)rows.push(['Maximum health','+'+s.maxHp+' HP']);
  if(s.heal)rows.push(['Healing','+'+s.heal+' HP']);
  return rows;
}
export function createMenu({getWorld,save,onClose,newIsland}){
  const panel=$('menu-panel'),content=$('menu-content'),detail=$('item-detail'),tabs=[...panel.querySelectorAll('[data-tab]')];
  let tab='inventory',selected=null,newArmed=false;
  function resetConfirm(){newArmed=false;$('new-island').textContent='New island';}
  function tile(id,{label,sub,empty=false,muted=false,action,slot=false}={}){
    const item=CATALOG[id];const b=button('',action,'item-tile'+(muted?' muted':'')+(slot?' slot-tile':''));
    b.append(itemIcon(item?.icon??'empty'),elm('strong','item-name',label??item?.name??'Empty'));
    if(sub)b.append(elm('small','item-sub',sub));
    if(empty)b.classList.add('empty-slot');
    b.setAttribute('aria-label',[label??item?.name??'Empty',sub].filter(Boolean).join(', '));
    return b;
  }
  function showTab(next){
    tab=next;selected=null;detail.hidden=true;content.hidden=false;
    for(const b of tabs){const active=b.dataset.tab===tab;b.setAttribute('aria-selected',String(active));b.classList.toggle('selected',active);}
    renderTab();content.scrollTop=0;
  }
  function gearSlot(w,slot){
    const id=w.equipment[slot];
    return tile(id,{slot:true,label:SLOT_NAMES[slot],sub:id?CATALOG[id].name:'Empty',empty:!id,action:()=>id?openItem(id,'inventory'):openSlot(slot)});
  }
  function renderTab(){
    const w=getWorld();content.replaceChildren();
    if(tab==='inventory'){
      const setup=elm('div','equipment-layout'),left=elm('div','slot-column'),right=elm('div','slot-column'),portrait=elm('div','portrait');
      for(const slot of ['helmet','armor','shoes'])left.append(gearSlot(w,slot));
      for(const slot of ['gloves','weapon','trinket'])right.append(gearSlot(w,slot));
      const hero=document.createElement('canvas');hero.width=320;hero.height=300;hero.className='hero-portrait';hero.setAttribute('aria-label','Your explorer wearing equipped gear');
      renderHeroPreview(hero,w);
      portrait.append(hero,elm('strong','portrait-name','Explorer'));
      const stats=equipmentStats(w),stat=elm('div','portrait-stats');
      for(const [name,value] of [['Damage',stats.damage],['Defense',pct(stats.defense)],['Max HP',stats.maxHp]]){
        const box=elm('div','stat-chip');box.append(elm('b','',value),elm('small','',name));stat.append(box);
      }
      portrait.append(stat);setup.append(left,portrait,right);content.append(setup);
      const held=elm('div','section-heading');held.append(elm('h2','','Held equipment'),elm('span','',Object.keys(GEAR).filter(id=>w.upgrades[id]).length+' items'));content.append(held);
      const grid=elm('div','item-grid');for(const [id,item] of Object.entries(GEAR)){
        if(!w.upgrades[id])continue;
        const sub=item.slot?(isEquipped(w,id)?'Equipped':SLOT_NAMES[item.slot]):id==='copperPick'||!w.upgrades.copperPick?'Auto-use':'Tool';
        grid.append(tile(id,{sub,action:()=>openItem(id,'inventory')}));
      }
      content.append(grid);
    }else if(tab==='bag'){
      const heading=elm('div','section-heading');heading.append(elm('h2','','Materials & supplies'),elm('span','',Object.keys(RESOURCE_DATA).filter(id=>itemCount(w,id)>0).length+' materials'));content.append(heading);
      const grid=elm('div','item-grid');
      for(const id of Object.keys(RESOURCE_DATA))grid.append(tile(id,{sub:'×'+itemCount(w,id),muted:!itemCount(w,id),action:()=>openItem(id,'bag')}));
      for(const id of Object.keys(CONSUMABLES))if(itemCount(w,id)>0)grid.append(tile(id,{sub:'×'+itemCount(w,id),action:()=>openItem(id,'bag')}));
      content.append(grid);
    }else{
      const grid=elm('div','item-grid crafting-grid');
      for(const recipe of recipes){
        const owned=!recipe.repeat&&w.upgrades[recipe.id],ready=canAfford(w,recipe);
        grid.append(tile(recipe.id,{sub:owned?'Owned':ready?'Ready':'Needs materials',muted:!ready,action:()=>openItem(recipe.id,'crafting')}));
      }
      content.append(grid);
    }
  }
  function detailHeader(title,type,icon){
    detail.replaceChildren();
    const back=button('‹ Back',closeDetail,'detail-back');detail.append(back);
    const head=elm('div','detail-heading'),names=elm('div');head.append(itemIcon(icon,128),names);
    names.append(elm('span','detail-type',type),elm('h2','',title));detail.append(head);
  }
  function showDetail(){
    detail.hidden=false;content.hidden=true;detail.scrollTop=0;
    detail.querySelector('.detail-back')?.focus({preventScroll:true});
  }
  function closeDetail(){
    selected=null;detail.hidden=true;content.hidden=false;renderTab();
    tabs.find(b=>b.dataset.tab===tab)?.focus({preventScroll:true});
  }
  function openSlot(slot){
    selected={slot};
    detailHeader(SLOT_NAMES[slot],'Equipment slot','empty');detail.append(elm('p','detail-description','Nothing is equipped in this slot.'));
    const w=getWorld(),owned=Object.entries(GEAR).filter(([id,i])=>i.slot===slot&&w.upgrades[id]);
    if(owned.length){
      const grid=elm('div','item-grid');for(const [id] of owned)grid.append(tile(id,{action:()=>openItem(id,'inventory')}));detail.append(grid);
    }
    detail.append(button('View crafting',()=>showTab('crafting'),'primary-action'));showDetail();
  }
  function openItem(id,source){
    if(!CATALOG[id])return;selected={id,source};renderDetail();
  }
  function renderDetail(){
    const {id,source}=selected,w=getWorld(),item=CATALOG[id],recipe=recipes.find(r=>r.id===id);
    detailHeader(item.name,item.slot?SLOT_NAMES[item.slot]+' · '+item.type:item.type,item.icon);
    detail.append(elm('p','detail-description',item.description));
    const rows=statRows(item);
    if(rows.length){const stats=elm('div','detail-stats');for(const [label,value] of rows){const r=elm('div','detail-stat');r.append(elm('span','',label),elm('b','',value));stats.append(r);}detail.append(stats);}
    if(source==='crafting'&&recipe){
      detail.append(elm('h3','','Materials required'));
      const materials=elm('div','materials-list');for(const [key,needed] of Object.entries(recipe.cost)){
        const have=itemCount(w,key),row=elm('div','material-row'+(have>=needed?' enough':' missing'));
        row.append(itemIcon(CATALOG[key].icon),elm('span','',CATALOG[key].name),elm('b','',have+' / '+needed));materials.append(row);
      }
      if(recipe.requires){const row=elm('div','material-row'+(w.upgrades[recipe.requires]?' enough':' missing'));row.append(itemIcon(CATALOG[recipe.requires].icon),elm('span','',CATALOG[recipe.requires].name),elm('b','',w.upgrades[recipe.requires]?'Owned':'Required'));materials.append(row);}
      detail.append(materials);
      const owned=!recipe.repeat&&w.upgrades[id],b=button(owned?'Already owned':recipe.repeat?'Brew tonic':'Craft item',()=>{
        if(craft(w,id)){save();renderDetail();}
      },'primary-action');b.disabled=!canAfford(w,recipe);detail.append(b);
      if(owned)detail.append(button('View inventory',()=>showTab('inventory'),'secondary-action'));
      else if(recipe.repeat&&itemCount(w,id))detail.append(button('View bag · ×'+itemCount(w,id),()=>showTab('bag'),'secondary-action'));
    }else{
      detail.append(elm('div','item-owned','Owned: '+itemCount(w,id)));
      if(item.slot){
        const equipped=isEquipped(w,id),b=button(equipped?(id==='starterBlade'?'Starter weapon':item.slot==='weapon'?'Use trail blade':'Unequip'):'Equip',()=>{
          if(equipped?unequipItem(w,item.slot):equipItem(w,id)){save();renderDetail();}
        },'primary-action');b.disabled=equipped&&id==='starterBlade';detail.append(b);
        if(equipped)detail.append(elm('p','detail-note','Currently equipped.'));
      }else if(CONSUMABLES[id]){
        const b=button(w.player.hp>=w.player.maxHp?'Health is full':'Use item',()=>{
          if(useItem(w,id)){save();renderDetail();}
        },'primary-action');b.disabled=itemCount(w,id)<1||w.player.hp>=w.player.maxHp;detail.append(b);
      }else if(GEAR[id]){
        const active=id==='copperPick'||!w.upgrades.copperPick;detail.append(elm('p','detail-note',active?'Used automatically when gathering.':'A stronger tool is in use.'));
      }else{
        const used=recipes.filter(r=>r.cost?.[id]);if(used.length)detail.append(elm('p','detail-note','Used in: '+used.map(r=>r.name).join(', ')));
      }
    }
    showDetail();
  }
  for(const b of tabs)b.onclick=()=>showTab(b.dataset.tab);
  $('close-menu').onclick=onClose;
  $('new-island').onclick=()=>{
    if(!newArmed){newArmed=true;$('new-island').textContent='Confirm reset';$('save-status').textContent='This resets your island and items.';return;}
    newIsland();
  };
  return {
    open(){panel.hidden=false;resetConfirm();showTab('inventory');$('close-menu').focus({preventScroll:true});},
    close(){panel.hidden=true;resetConfirm();selected=null;},
    back(){if(selected){closeDetail();return true;}return false;}
  };
}
