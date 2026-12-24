export const defaults = Object.freeze({
  speed: 220, sprintMultiplier: 1.55, acceleration: 1800, friction: 2100,
  airControl: 0.65, jump: 540, gravity: 1250, knockback: 290,
  staminaDrain: 24, staminaRegen: 18, rollCost: 20, rollSpeed: 460,
  rollDuration: 0.38, crouchMultiplier: 0.45
});
export const tuning = [
  ['speed','Walk speed',90,380,5], ['sprintMultiplier','Sprint multiplier',1,2.3,.05],
  ['acceleration','Acceleration',400,3500,50], ['friction','Ground friction',400,3500,50],
  ['airControl','Air control',.1,1,.05], ['jump','Jump strength',350,850,10],
  ['gravity','Gravity',500,2200,25], ['knockback','Knockback',80,650,10],
  ['staminaDrain','Sprint stamina drain',5,60,1], ['staminaRegen','Stamina recovery',5,60,1],
  ['rollCost','Roll stamina cost',5,50,1], ['rollSpeed','Roll speed',220,750,10],
  ['rollDuration','Roll duration',.2,.65,.01], ['crouchMultiplier','Crouch speed multiplier',.2,.75,.05]
];
export const weapons = Object.freeze({
  fists: { label:'Fists', damage:12, range:58, cooldown:.34, duration:.25, kind:'melee' },
  sword: { label:'Sword', damage:25, range:88, cooldown:.45, duration:.32, kind:'melee' },
  pistol: { label:'Pistol', damage:22, speed:750, cooldown:.30, duration:.17, kind:'ranged' }
});
export const slots = Object.keys(weapons);
