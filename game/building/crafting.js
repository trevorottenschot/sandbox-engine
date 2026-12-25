import {recipes} from '../data/recipes.js?v=0.4.3';
import {countItem,removeItem,addItem,syncEquipment} from '../items/inventory.js?v=0.4.3';

// Plan the entire transaction against a copy. A failed recipe never takes
// ingredients, even when the output does not fit or a material slot is freed.
function plan(inv,id){
  const recipe=recipes[id];
  if(!recipe||!inv)return {ok:false,reason:'Unknown recipe'};
  for(const [item,n] of Object.entries(recipe.ingredients))
    if(countItem(inv,item)<n)return {ok:false,reason:'Not enough materials'};
  const draft={...inv,slots:inv.slots.map(s=>s?{...s}:null)};
  for(const [item,n] of Object.entries(recipe.ingredients))removeItem(draft,item,n);
  if(addItem(draft,recipe.output))return {ok:false,reason:'Inventory full'};
  return {ok:true,slots:draft.slots};
}
export function canCraft(inv,id){const {ok,reason}=plan(inv,id);return {ok,reason};}
export function craft(actor,id){
  const result=plan(actor.inventory,id);if(!result.ok)return result;
  actor.inventory.slots=result.slots;syncEquipment(actor);return {ok:true};
}
