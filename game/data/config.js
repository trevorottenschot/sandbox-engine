export const defaults = Object.freeze({
  speed: 220, aimSpeedMultiplier: 0.25, acceleration: 1800, friction: 2100,
  airControl: 0.65, jump: 540, gravity: 1250, knockback: 290,
  staminaRegen: 18, rollCost: 20, rollSpeed: 460,
  rollDuration: 0.38, crouchMultiplier: 0.45,
  diveCost: 26, diveSpeed: 540, tackleKnockback: 380, knockdownDuration: 0.9
});
export const tuning = [
  ['speed','Walk speed',90,380,5], ['aimSpeedMultiplier','Aiming speed multiplier',.1,.5,.05],
  ['acceleration','Acceleration',400,3500,50], ['friction','Ground friction',400,3500,50],
  ['airControl','Air control',.1,1,.05], ['jump','Jump strength',350,850,10],
  ['gravity','Gravity',500,2200,25], ['knockback','Knockback',80,650,10],
  ['staminaRegen','Stamina recovery',5,60,1],
  ['rollCost','Roll stamina cost',5,50,1], ['rollSpeed','Roll speed',220,750,10],
  ['rollDuration','Roll duration',.2,.65,.01], ['crouchMultiplier','Crouch speed multiplier',.2,.75,.05],
  ['diveCost','Dive stamina cost',10,50,1], ['diveSpeed','Dive speed',300,780,10], ['tackleKnockback','Tackle knockback',150,650,10], ['knockdownDuration','Knockdown recovery (seconds)',.4,2,.1]
];
export const weapons = Object.freeze({
  fists: { label:'Fists', damage:12, range:61, cooldown:.34, duration:.27, windup:.085, kind:'melee', move:'punch' },
  sword: { label:'Sword', damage:25, range:88, cooldown:.45, duration:.36, windup:.13, kind:'melee', move:'sword' },
  pistol: { label:'Pistol', damage:22, speed:750, cooldown:.30, duration:.17, kind:'ranged', move:'pistol' }
});
export const slots = Object.keys(weapons);

export const aerialKick=Object.freeze({damage:16,range:72,cooldown:.43,duration:.33,windup:.10,kind:'melee',move:'kick'});
