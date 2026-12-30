// Shared Wildroot item catalog: UI, recipes, stats and save migration all use
// these definitions. Persistent ownership is separate from equipped slots.
export const SLOT_NAMES=Object.freeze({helmet:'Helmet',armor:'Armor',shoes:'Shoes',gloves:'Gloves',weapon:'Weapon',trinket:'Trinket'});
export const RESOURCE_DATA=Object.freeze({
  wood:{name:'Wood',type:'Material',icon:'wood',description:'Timber from trees and buried caches. Used for handles, armor and tools.'},
  stone:{name:'Stone',type:'Material',icon:'stone',description:'A sturdy mineral used for early equipment and crafting.'},
  ore:{name:'Copper',type:'Material',icon:'ore',description:'Copper ore for stronger tools, blades and protective gear.'},
  gems:{name:'Gems',type:'Material',icon:'gems',description:'Rare crystals found while exploring. Used to craft trinkets.'},
  coins:{name:'Coins',type:'Currency',icon:'coins',description:'Collectible currency from treasure and defeated enemies. Shops can be added later.'},
  berries:{name:'Berries',type:'Material',icon:'berries',description:'Wild berries gathered from shrubs and caches. Brew them into healing tonics.'}
});
export const ITEMS=Object.freeze(Object.fromEntries(Object.entries(RESOURCE_DATA).map(([id,item])=>[id,item.name])));
export const GEAR=Object.freeze({
  starterBlade:{name:'Trail blade',type:'Equipment',slot:'weapon',icon:'starterBlade',description:'A dependable starter blade for exploring the island.',stats:{damage:12}},
  stonePick:{name:'Stone pick',type:'Gathering tool',icon:'stonePick',description:'A stone-headed tool. Automatically used for digging and gathering when owned.',stats:{gatherRate:1.35},cost:{wood:5,stone:5}},
  copperBlade:{name:'Copper blade',type:'Equipment',slot:'weapon',icon:'copperBlade',description:'A sharper copper blade for fighting stronger creatures.',stats:{damage:28},cost:{wood:5,ore:4}},
  hideVest:{name:'Trail vest',type:'Equipment',slot:'armor',icon:'hideVest',description:'A sturdy vest that absorbs incoming blows.',stats:{defense:.4},cost:{wood:7,stone:3}},
  copperPick:{name:'Copper pick',type:'Gathering tool',icon:'copperPick',description:'A reinforced pick that doubles basic gathering speed. Automatically used when owned.',stats:{gatherRate:2},cost:{ore:6,stone:6},requires:'stonePick'},
  copperHelmet:{name:'Copper helmet',type:'Equipment',slot:'helmet',icon:'copperHelmet',description:'A rounded metal helmet that protects the head.',stats:{defense:.08},cost:{ore:3,stone:3}},
  trailShoes:{name:'Trail shoes',type:'Equipment',slot:'shoes',icon:'trailShoes',description:'Lightweight shoes for traversing the island.',stats:{moveRate:1.12},cost:{wood:4,stone:2}},
  workGloves:{name:'Work gloves',type:'Equipment',slot:'gloves',icon:'workGloves',description:'Reinforced gloves that make tool work more efficient.',stats:{gatherBonus:.15},cost:{wood:4,ore:2}},
  gemPendant:{name:'Gem pendant',type:'Equipment',slot:'trinket',icon:'gemPendant',description:'A sparkling pendant that increases maximum health.',stats:{maxHp:15},cost:{gems:2,ore:2}}
});
export const CONSUMABLES=Object.freeze({
  heartyMeal:{name:'Berry tonic',type:'Consumable',icon:'heartyMeal',description:'A restorative drink. Brew and carry it in the bag, then use it whenever you need healing.',stats:{heal:45},cost:{berries:3},repeat:true}
});
export const CATALOG=Object.freeze({...RESOURCE_DATA,...GEAR,...CONSUMABLES});
export const recipes=Object.freeze(Object.entries({...GEAR,...CONSUMABLES}).filter(([,i])=>i.cost).map(([id,item])=>({...item,id})));
export function defaultEquipment(){return {helmet:null,armor:null,shoes:null,gloves:null,weapon:'starterBlade',trinket:null};}
export function isEquipped(w,id){const slot=GEAR[id]?.slot;return !!slot&&w.equipment[slot]===id;}
export function equipmentStats(w){
  const stats={damage:12,defense:0,moveRate:1,gatherRate:1,maxHp:100};
  for(const [slot,id] of Object.entries(w.equipment)){
    const item=GEAR[id];if(!item||item.slot!==slot||!w.upgrades[id])continue;
    const s=item.stats;
    if(s.damage)stats.damage=s.damage;
    stats.defense+=s.defense||0;stats.moveRate*=s.moveRate||1;
    stats.gatherRate*=1+(s.gatherBonus||0);stats.maxHp+=s.maxHp||0;
  }
  stats.gatherRate*=w.upgrades.copperPick?2:w.upgrades.stonePick?1.35:1;
  stats.defense=Math.min(.75,stats.defense);
  return stats;
}
function syncStats(w){
  w.player.maxHp=equipmentStats(w).maxHp;w.player.hp=Math.min(w.player.hp,w.player.maxHp);
  w.task=null;
}
export function equipItem(w,id){
  const item=GEAR[id];if(!item?.slot||!w.upgrades[id]||isEquipped(w,id))return false;
  w.equipment[item.slot]=id;syncStats(w);return true;
}
export function unequipItem(w,slot){
  if(!Object.hasOwn(SLOT_NAMES,slot)||!w.equipment[slot]||w.equipment[slot]==='starterBlade')return false;
  w.equipment[slot]=slot==='weapon'?'starterBlade':null;syncStats(w);return true;
}
export function itemCount(w,id){
  if(Object.hasOwn(RESOURCE_DATA,id))return w.inventory[id]||0;
  if(Object.hasOwn(CONSUMABLES,id))return w.consumables[id]||0;
  return Object.hasOwn(GEAR,id)&&w.upgrades[id]?1:0;
}
export function canAfford(w,recipe){
  if(!recipe?.cost||!recipes.some(r=>r.id===recipe.id))return false;
  return (!recipe.requires||w.upgrades[recipe.requires])&&(recipe.repeat?itemCount(w,recipe.id)<999999:!w.upgrades[recipe.id])&&Object.entries(recipe.cost).every(([k,n])=>w.inventory[k]>=n);
}
export function craftItem(w,id){
  const recipe=recipes.find(r=>r.id===id);if(!canAfford(w,recipe))return false;
  for(const [k,n] of Object.entries(recipe.cost))w.inventory[k]-=n;
  if(recipe.repeat)w.consumables[id]=(w.consumables[id]||0)+1;
  else{w.upgrades[id]=true;syncStats(w);}
  return true;
}
export function useItem(w,id){
  const item=CONSUMABLES[id];
  if(!item||itemCount(w,id)<1||w.player.hp>=w.player.maxHp)return false;
  w.consumables[id]--;w.player.hp=Math.min(w.player.maxHp,w.player.hp+item.stats.heal);return true;
}
export function restoreItems(w,data){
  for(const id of Object.keys(GEAR))if(data.upgrades?.[id]===true)w.upgrades[id]=true;
  if(data.version<3){
    if(w.upgrades.copperBlade)w.equipment.weapon='copperBlade';
    if(w.upgrades.hideVest)w.equipment.armor='hideVest';
  }else {
    for(const slot of Object.keys(SLOT_NAMES)){
      const id=data.equipment?.[slot];
      if(GEAR[id]?.slot===slot&&w.upgrades[id])w.equipment[slot]=id;
    }
    for(const id of Object.keys(CONSUMABLES)){
      const count=data.consumables?.[id];w.consumables[id]=Number.isFinite(count)?Math.max(0,Math.min(999999,Math.floor(count))):0;
    }
  }
  syncStats(w);
}
