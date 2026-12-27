// Original single-player platforming test course. Terrain uses the standard
// map format; course objectives and interactive pieces are separate data.
import {normalizeLevel} from '../world/levels.js?v=0.7.0';
const solid=(id,x,y,w,h=120)=>({id,x,y,w,h,kind:'solid'});
const ledge=(id,x,y,w)=>({id,x,y,w,h:18,kind:'oneWay'});
export const courseLevel=normalizeLevel({
  id:'sunridge-trail',name:'Sunridge Trail',width:3640,height:560,spawn:{x:100,y:430},
  platforms:[
    solid('west-bank',0,430,780,130),solid('intro-step',265,375,82,55),
    ledge('intro-ledge',425,316,195),
    solid('orchard-bank',900,410,530,150),solid('bump-block',1045,280,66,42),
    solid('crumble-block',1180,282,94,24),
    ledge('crossing',1490,370,66),
    solid('spring-bank',1600,440,570,120),ledge('spring-canopy',1780,237,245),
    solid('ridge-step',2080,384,90,56),
    solid('ridge-bank',2290,390,570,170),ledge('ridge-ledge',2680,276,160),
    ledge('last-crossing',2910,364,65),
    solid('finish-bank',3020,425,620,135),solid('finish-step',3210,365,88,60)
  ]
});
export const courseData={
  checkpoints:[{x:100,y:430},{x:1320,y:410},{x:2400,y:390}],
  finish:{x:3500,y:425},
  enemies:[{id:'bud-1',x:690,y:430,min:642,max:740,vx:65},{id:'bud-2',x:1960,y:440,min:1900,max:2040,vx:-80},{id:'bud-3',x:2610,y:390,min:2530,max:2650,vx:76}],
  springs:[{x:1730,y:440,w:66,power:910}],
  bumpBlocks:['bump-block'],breakBlocks:['crumble-block'],
  // Coordinates are actual gem centers, not platform anchors.
  gems:[{x:195,y:392},{x:306,y:339},{x:455,y:278},{x:520,y:278},{x:585,y:278},
    {x:815,y:324},{x:866,y:317},{x:965,y:372},{x:1078,y:331},
    {x:1227,y:244},{x:1498,y:334},{x:1565,y:332},{x:1690,y:402},
    {x:1830,y:199},{x:1900,y:199},{x:1970,y:199},{x:2125,y:346},
    {x:2210,y:316},{x:2480,y:352},{x:2720,y:238},{x:2790,y:238},
    {x:2940,y:326},{x:3130,y:387},{x:3254,y:327},{x:3420,y:387}],
  signs:[{x:130,y:430,text:'JUMP / SPACE',hint:'Run and jump'},{x:668,y:430,text:'STOMP',hint:'Land on a bud'},{x:780,y:430,text:'GAP',hint:'Jump from the edge'},{x:1044,y:410,text:'BUMP',hint:'Hit from below'},{x:1218,y:410,text:'SLAM',hint:'Break from above'},{x:1730,y:440,text:'SPRING',hint:'Land on the pad'},{x:2750,y:390,text:'HIGH PATH',hint:'Optional ledge'}]
};
