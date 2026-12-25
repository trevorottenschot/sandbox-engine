import {items,HOTBAR_SIZE} from '../data/items.js?v=0.4.4';
import {activeStack,countItem,swapSlots} from '../items/inventory.js?v=0.4.4';
import {dropSlot} from '../items/ground.js?v=0.4.4';
const txt=(el,value)=>{if(el.textContent!==value)el.textContent=value;};
function fillButton(button,stack,index,selected){
  const d=items[stack?.id],name=d?.label??'Empty';
  txt(button.querySelector('.slot-icon'),d?.icon??'·');
  txt(button.querySelector('.slot-name'),name==='Health potion'?'Potion':name);
  txt(button.querySelector('.slot-count'),!d?'':d.kind==='ranged'?String(stack.loaded):stack.count>1?String(stack.count):'');
  button.setAttribute('aria-label',(index+1)+': '+name+(stack?.count>1?' ×'+stack.count:'')+(d?.kind==='ranged'?', '+stack.loaded+' loaded':''));
  button.setAttribute('aria-pressed',String(selected));
  if(d)button.dataset.weapon=stack.id;else delete button.dataset.weapon;
}
export function setupInventory(root,game){
  const $=s=>root.querySelector(s),panel=$('#inventory-panel'),grid=$('#inventory-grid');
  const hotbar=[...root.querySelectorAll('#hotbar [data-slot]')],buttons=[];
  let chosen=null,signature='',panelSignature='';
  for(let i=0;i<game.world.player.inventory.slots.length;i++){
    const b=document.createElement('button');b.className=i<HOTBAR_SIZE?'hotbar-slot':'';
    for(const cls of ['slot-icon','slot-name','slot-count']){const el=document.createElement(cls==='slot-count'?'b':'span');el.className=cls;b.append(el);}
    b.addEventListener('click',()=>{
      const p=game.world.player;
      if(chosen===null){if(p.inventory.slots[i])chosen=i;}
      else if(chosen===i)chosen=null;
      else{swapSlots(p,chosen,i);chosen=null;}
      update();
    });
    grid.append(b);buttons.push(b);
  }
  function drop(n){
    if(chosen===null)return;
    const p=game.world.player;if(dropSlot(game.world,chosen,n)&&!p.inventory.slots[chosen])chosen=null;update();
  }
  $('#drop-one').onclick=()=>drop(1);$('#drop-stack').onclick=()=>drop(Infinity);
  function update(){
    const p=game.world.player,inv=p.inventory,s=activeStack(p),d=items[s?.id],sig=JSON.stringify(inv);
    if(signature!==sig){
      hotbar.forEach((b,i)=>fillButton(b,inv.slots[i],i,inv.selected===i));
      signature=sig;
    }
    const reserve=countItem(inv,'ammo'),ranged=d?.kind==='ranged';
    txt($('#equipped-label'),d?.label??'Empty hand');
    txt($('#ammo-label'),ranged?(p.reload>0?'Reloading…':s.loaded+' / '+reserve):d?.maxStack>1?'×'+s.count:'');
    $('#reload').hidden=!ranged;$('#reload').disabled=!ranged||p.reload>0||s.loaded>=d.magazine||!reserve;
    if(!panel.hidden){
      const psig=sig+'|'+chosen;
      if(panelSignature!==psig){
        buttons.forEach((b,i)=>fillButton(b,inv.slots[i],i,chosen===i));
        const stack=chosen===null?null:inv.slots[chosen],def=items[stack?.id];
        txt($('#inventory-detail'),stack?def.label+' ×'+stack.count+(def.kind==='ranged'?' • '+stack.loaded+'/'+def.magazine+' loaded':'')+' — choose destination or drop.':'Select an item.');
        $('#drop-one').disabled=$('#drop-stack').disabled=!stack;panelSignature=psig;
      }
    }
  }
  return {update,clear(){chosen=null;signature='';panelSignature='';}};
}
