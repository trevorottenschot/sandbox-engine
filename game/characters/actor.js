export function createActor(id,x,y,type='player') {
  return {id,type,x,y,vx:0,vy:0,hp:100,stamina:100,face:1,ground:true,
    groundId:'ground',crouch:false,roll:0,rollDuration:0,rollDir:1,
    drop:0,attack:0,attackDuration:0,cool:0,hitstun:0,flash:0,weapon:'fists',
    aim:null,run:false,walkCycle:0,jumpBuffer:0,coyote:.09,staminaDelay:0,exhausted:false};
}
export const heightOf = a => a.crouch || a.roll>0 ? 34 : 64;
export const halfWidth = 16;
