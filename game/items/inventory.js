import {items,HOTBAR_SIZE,INVENTORY_SIZE,starterItems} from '../data/items.js?v=0.6.1';

export function makeStack(id,count=1,loaded){
  const def=items[id];if(!def||!Number.isInteger(count)||count<1||count>def.maxStack)return null;
  const stack={id,count};
  if(def.kind==='ranged')stack.loaded=Math.max(0,Math.min(def.magazine,Number.isFinite(loaded)?Math.floor(loaded):def.magazine));
  return stack;
}
export function createInventory(){
  const slots=Array(INVENTORY_SIZE).fill(null);
  starterItems.forEach((id,i)=>slots[i]=makeStack(id,id==='grenade'?4:1));
  slots[6]=makeStack('potion',3);slots[7]=makeStack('wood',8);slots[8]=makeStack('stone',8);slots[9]=makeStack('ammo',80);
  return {slots,selected:0};
}
export const activeStack=a=>a.inventory?.slots[a.inventory.selected]??null;
export const countItem=(inv,id)=>inv.slots.reduce((n,s)=>n+(s?.id===id?s.count:0),0);
export function syncEquipment(a,force=false){
  if(!a.inventory)return;
  const id=activeStack(a)?.id??null;
  if(force||a.weapon!==id){
    a.weapon=id;a.attack=0;a.strike=null;a.aim=null;a.aiming=false;a.reload=0;a.burst=null;
  }
}
const valid=(inv,i)=>Number.isInteger(i)&&i>=0&&i<inv.slots.length;
export function selectSlot(a,i){
  if(!a.inventory||!valid(a.inventory,i)||i>=HOTBAR_SIZE)return false;
  const changed=a.inventory.selected!==i;a.inventory.selected=i;syncEquipment(a,changed);return true;
}
// Returns the uncollected count. Preserve an individual firearm's magazine.
export function addItem(inv,stack){
  const def=items[stack?.id];if(!def||!Number.isInteger(stack.count)||stack.count<=0)return stack?.count??0;
  let remaining=stack.count;
  if(def.maxStack>1)for(const s of inv.slots){
    if(s?.id!==stack.id)continue;
    const amount=Math.min(remaining,def.maxStack-s.count);s.count+=amount;remaining-=amount;if(!remaining)return 0;
  }
  for(let i=0;i<inv.slots.length&&remaining;i++){
    if(inv.slots[i])continue;
    const amount=Math.min(remaining,def.maxStack);inv.slots[i]=makeStack(stack.id,amount,stack.loaded);remaining-=amount;
  }
  return remaining;
}
export function removeItem(inv,id,n){
  let remaining=Math.max(0,Math.floor(n));
  for(let i=0;i<inv.slots.length&&remaining;i++){
    const s=inv.slots[i];if(s?.id!==id)continue;
    const take=Math.min(s.count,remaining);s.count-=take;remaining-=take;if(!s.count)inv.slots[i]=null;
  }
  return Math.max(0,Math.floor(n))-remaining;
}
export function takeSlot(inv,i,n=Infinity){
  if(!valid(inv,i)||!inv.slots[i]||!(n>=1))return null;
  const s=inv.slots[i],amount=Math.min(s.count,Math.floor(n)),out={...s,count:amount};
  s.count-=amount;if(!s.count)inv.slots[i]=null;return out;
}
export function swapSlots(a,i,j){
  const inv=a.inventory;if(!inv||!valid(inv,i)||!valid(inv,j)||i===j)return false;
  const x=inv.slots[i],y=inv.slots[j];
  if(x&&y&&x.id===y.id&&items[x.id].maxStack>1){
    const amount=Math.min(x.count,items[x.id].maxStack-y.count);y.count+=amount;x.count-=amount;if(!x.count)inv.slots[i]=null;
  }else [inv.slots[i],inv.slots[j]]=[y,x];
  syncEquipment(a,inv.selected===i||inv.selected===j);return true;
}
export function consumeActive(a,n=1){
  const stack=takeSlot(a.inventory,a.inventory.selected,n);syncEquipment(a);return stack;
}
