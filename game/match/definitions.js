// Original arcade layouts authored in the same world-space format as the
// level editor. Rules use separate objective data, not hardcoded map positions.
import {normalizeLevel} from '../world/levels.js?v=0.6.1';
const surface=(id,x,y,w,kind='oneWay',h=18)=>({id,x,y,w,h,kind});
const floor=(w,y=430)=>surface('ground',0,y,w,'solid',100);
const map=(id,name,width,platforms,spawns,props={})=>normalizeLevel({
  id,name,width,height:500,spawn:spawns[0],platforms,...props
});
const spawn=(x,y=430)=>({x,y});
const crystalSpawns=[spawn(170),spawn(1390,430),spawn(670,430),spawn(1810,430)];
const arenaSpawns=[spawn(150),spawn(1450),spawn(520),spawn(1080)];
const flagSpawns=[spawn(170),spawn(2030),spawn(310),spawn(1890)];
const raceSpawns=[spawn(120),spawn(180),spawn(240),spawn(300)];
// Original Skyroot Circuit: a continuous lower route and offset elevated
// routes, reachable from the ground with the chase-specific jump profile.
const crystalMap=map('skyroot-circuit','Skyroot Circuit',2000,[
  floor(2000),surface('west-step',235,370,110,'solid',60),
  surface('west-bridge',350,292,245),surface('west-ledge',605,350,155),
  surface('canopy',775,268,280),surface('island',1115,358,130,'solid',72),
  surface('east-ramp',1260,295,230),surface('east-high',1510,270,195),
  surface('east-bridge',1725,350,145)
],crystalSpawns);
const arenaMap=map('foundry-yard','Foundry Yard',1600,[
  floor(1600),surface('west-deck',240,326,290),surface('west-high',460,225,180),
  surface('middle',645,350,310),surface('east-high',960,225,180),surface('east-deck',1070,326,290),
  surface('west-cover',360,368,70,'solid',62),surface('east-cover',1170,368,70,'solid',62)
],arenaSpawns,{crates:[spawn(625),spawn(975),spawn(380,326),spawn(1220,326)],barrels:[spawn(770,350),spawn(820),spawn(230),spawn(1370)]});
const flagMap=map('twin-outposts','Twin Outposts',2200,[
  floor(2200),surface('west',260,326,370),surface('west-top',620,230,270),
  surface('center',890,335,420),surface('east-top',1310,230,270),surface('east',1570,326,370),
  surface('west-step',690,372,85,'solid',58),surface('east-step',1425,372,85,'solid',58)
],flagSpawns,{crates:[spawn(480),spawn(1720),spawn(1040,335),spawn(1160,335)],barrels:[spawn(970),spawn(1230)]});
const raceWidth=4900;
const raceMap=map('ridge-relay','Ridge Relay',raceWidth,[
  floor(raceWidth),surface('hurdle-1',620,382,70,'solid',48),surface('hurdle-2',1000,350,110,'solid',80),
  surface('deck-1',1120,320,280),surface('hurdle-3',1640,374,80,'solid',56),surface('hurdle-4',2060,340,120,'solid',90),
  surface('deck-2',2200,316,260),surface('hurdle-5',2810,358,100,'solid',72),surface('hurdle-6',3450,380,80,'solid',50),
  surface('deck-3',3540,330,220),surface('hurdle-7',4070,348,125,'solid',82),surface('hurdle-8',4500,376,70,'solid',54)
],raceSpawns);
const gems=[spawn(475,292),spawn(1600,270),spawn(920,268),spawn(130,430),spawn(1360,295),spawn(680,350),spawn(1850,350),spawn(1080,430),spawn(780,430)];
// Objective coordinates are floor anchors. Rendered pickups float above them.
export const modes=Object.freeze({
  crystals:{id:'crystals',name:'Crystal Rush',description:'Chase one crystal around a looping course. Land on rivals or slam to spill their crystals. First to six wins.',map:crystalMap,spawns:crystalSpawns,limit:6,time:120,gems,wrapX:true,movement:{speed:318,acceleration:2450,friction:2400,airControl:.88,jump:700,gravity:1450,diveSpeed:420,diveCost:0,rollCost:0,rollSpeed:345,rollDuration:.27,staminaRegen:45}},
  brawl:{id:'brawl',name:'Foundry Brawl',description:'Three lives per player. Fight with weapons and explosive props; last survivor wins.',map:arenaMap,spawns:arenaSpawns,lives:3,time:150},
  flags:{id:'flags',name:'Flag Raid',description:'Two teams. Bring the rival flag to your home base while your own flag is safe. First to three captures.',map:flagMap,spawns:flagSpawns,limit:3,time:180,flags:[spawn(115),spawn(2085)]},
  race:{id:'race',name:'Ridge Run',description:'Race across hurdles and boost pads. Reach every checkpoint and cross the finish first.',map:raceMap,spawns:raceSpawns,time:90,checkpoints:[850,1750,2750,3850],finish:4750,boosts:[470,1450,2520,3260,4270]}
});
export const modesList=Object.values(modes);
export const teamColors=[['#4c98c7','#3678a6'],['#d47760','#b24d41'],['#8cbd78','#548744'],['#bb91d8','#8b61ae']];
