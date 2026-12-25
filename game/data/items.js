// Shared item catalog: ids are stable, instance state belongs to inventory stacks.
export const items=Object.freeze({
  sword:{label:'Sword',icon:'⚔',kind:'melee',maxStack:1,damage:25,range:88,cooldown:.45,duration:.36,windup:.13,move:'sword'},
  pistol:{label:'Pistol',icon:'▰',kind:'ranged',maxStack:1,damage:22,speed:750,cooldown:.30,duration:.17,magazine:8,reload:1.05,muzzle:47,move:'pistol'},
  axe:{label:'Axe',icon:'🪓',kind:'melee',maxStack:1,damage:30,range:76,cooldown:.62,duration:.49,windup:.22,crateDamage:2,move:'axe'},
  pickaxe:{label:'Pickaxe',icon:'⛏',kind:'melee',maxStack:1,damage:18,range:76,cooldown:.55,duration:.44,windup:.19,move:'pickaxe'},
  rifle:{label:'Rifle',icon:'▰',kind:'ranged',maxStack:1,damage:13,speed:950,cooldown:.72,duration:.15,magazine:25,reload:1.5,muzzle:69,burst:5,burstInterval:.085,move:'rifle'},
  grenade:{label:'Grenade',icon:'●',kind:'throwable',maxStack:20,cooldown:.55,duration:.25,move:'grenade',speed:410,fuse:1.6,radius:100,damage:55},
  potion:{label:'Health potion',icon:'♥',kind:'consumable',maxStack:20,heal:35,cooldown:.45},
  wood:{label:'Wood',icon:'▤',kind:'material',maxStack:99},
  stone:{label:'Stone',icon:'◆',kind:'material',maxStack:99},
  ammo:{label:'Ammo',icon:'▥',kind:'ammo',maxStack:99},
  wood_platform:{label:'Wood platform',icon:'═',kind:'building',maxStack:99},
  wood_wall:{label:'Wood wall',icon:'▥',kind:'building',maxStack:99},
  stone_platform:{label:'Stone platform',icon:'▰',kind:'building',maxStack:99},
  stone_wall:{label:'Stone wall',icon:'▦',kind:'building',maxStack:99}
});
export const weapons=Object.freeze(Object.fromEntries(Object.entries(items).filter(([,x])=>['melee','ranged','throwable'].includes(x.kind))));
export const HOTBAR_SIZE=6,INVENTORY_SIZE=18;
export const starterItems=['sword','pistol','axe','pickaxe','rifle','grenade'];
export const releaseAim=id=>['ranged','throwable'].includes(items[id]?.kind);
