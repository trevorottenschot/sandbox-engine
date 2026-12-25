// A latest held-input sample plus separately latched one-shot commands. Used
// by the LAN client and host so that a short tap between network ticks survives.
const edges=['jump','ladderJump','drop','dive','fire','interact','reload','dropItem'];
const unit=v=>typeof v==='number'&&Number.isFinite(v)?Math.max(-1,Math.min(1,v)):0;
export function cleanInput(raw={}){
  if(!raw||typeof raw!=='object')raw={};
  const i={move:unit(raw.move),climb:unit(raw.climb),crouch:raw.crouch===true,aiming:raw.aiming===true,attack:raw.attack===true,
    aim:typeof raw.aim==='number'&&Number.isFinite(raw.aim)?Math.atan2(Math.sin(raw.aim),Math.cos(raw.aim)):null};
  for(const key of edges)i[key]=raw[key]===true;
  if(Number.isInteger(raw.slot)&&raw.slot>=0&&raw.slot<6)i.slot=raw.slot;
  return i;
}
export function createInputBuffer(){
  let held={},pending={},fireAngle=null,hasFire=false;
  return {
    push(raw){
      const i=cleanInput(raw);
      held={move:i.move,climb:i.climb,crouch:i.crouch,aiming:i.aiming,attack:i.attack,aim:i.aim};
      for(const k of edges)if(i[k])pending[k]=true;
      if(i.attack)pending.attack=true;
      if(i.slot!==undefined)pending.slot=i.slot;
      if(i.fire){hasFire=true;fireAngle=i.aim;}
    },
    take(){
      const out={...held,...pending};if(hasFire)out.aim=fireAngle;
      pending={};hasFire=false;fireAngle=null;return out;
    },
    clear(){held={};pending={};hasFire=false;fireAngle=null;}
  };
}
