import {rounded,ellipse} from '../render/shapes.js?v=0.7.0';
import {TILE,SIZE,WORLD,CAMP} from './world.js?v=0.7.0';
const outline='#284844', skin='#f8d9aa';
const grasses=['#88b66e','#85b36c','#8ab96f','#8dbb74','#84b36a'];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function explorerCamera(w,width,height){
  const scale=clamp(Math.min(width/470,height/615),.68,1.48);
  const vw=width/scale,vh=height/scale;
  return {scale,width:vw,height:vh,x:clamp(w.player.x-vw/2,0,Math.max(0,WORLD-vw)),y:clamp(w.player.y-vh*.5,0,Math.max(0,WORLD-vh))};
}
function text(g,value,x,y,size=12,color='#fff7d7'){
  g.font='700 '+size+'px system-ui';g.textAlign='center';g.lineWidth=3;g.strokeStyle='#294940';g.strokeText(value,x,y);g.fillStyle=color;g.fillText(value,x,y);
}
function flower(g,x,y,color){
  ellipse(g,x,y,4,4,color);ellipse(g,x+4,y-3,3,3,color);ellipse(g,x-3,y-4,3,3,color);ellipse(g,x,y-2,2,2,'#f9dea3');
}
function tile(g,t){
  const x=t.x-TILE/2,y=t.y-TILE/2,d=t.decor,shade=grasses[Math.floor(d*grasses.length)];
  g.fillStyle=t.type==='water'?'#559fac':t.type==='sand'?'#e1d5a1':shade;g.fillRect(x,y,TILE+.5,TILE+.5);
  if(t.type==='water'){
    if(d>.55){g.strokeStyle='#a2d8d566';g.lineWidth=1.5;g.beginPath();g.moveTo(x+11,y+20);g.quadraticCurveTo(x+23,y+24,x+36,y+20);g.moveTo(x+31,y+44);g.lineTo(x+48,y+44);g.stroke();}
    return;
  }
  if(t.type==='sand')return;
  if(t.patch){
    const fill=t.dug?'#a48260':t.patch==='stone'?'#b9bca5':t.patch==='soil'?'#c7a57c':'#a2c77e';
    const stroke=t.dug?'#80634e':t.patch==='stone'?'#858e7d':t.patch==='soil'?'#ac8a63':'#6d9d5e';
    rounded(g,x+3,y+3,TILE-6,TILE-6,9,fill,stroke,1.3);
    if(t.dug){
      ellipse(g,t.x,t.y+1,21,15,'#86694f');ellipse(g,t.x,t.y-2,17,10,'#98795b');g.fillStyle='#e0b58b';g.fillRect(t.x-15,t.y+16,11,3);
    }else{
      g.fillStyle=t.patch==='stone'?'#929b89':'#946e4c66';
      for(let i=0;i<3;i++){const dx=((i*23+t.id*7)%38)-19,dy=((i*13+t.id*3)%30)-15;rounded(g,t.x+dx,t.y+dy,4+(i%2)*2,3,1,g.fillStyle);}
      if(t.patch==='stone')rounded(g,t.x-10,t.y-7,20,13,4,'#d7d9c6','#9ea593',1);
      if(t.patch==='grass'){g.strokeStyle='#6d9a54';g.lineWidth=1.5;for(let i=0;i<3;i++){g.beginPath();g.moveTo(t.x-9+i*9,t.y+6);g.lineTo(t.x-13+i*9,t.y-3);g.stroke();}}
    }
  }else if(d>.77){
    const xx=x+12+d*25,yy=y+16+(t.id%29);
    if(d>.94)flower(g,xx,yy,'#f7e4b9');else if(d>.87)flower(g,xx,yy,'#bedb93');else {g.strokeStyle='#5d9956';g.lineWidth=2;g.beginPath();g.moveTo(xx,yy+6);g.lineTo(xx-5,yy-1);g.moveTo(xx,yy+6);g.lineTo(xx+4,yy-4);g.stroke();}
  }
}
function node(g,n){
  const {x,y}=n;
  if(n.type==='rock'){
    if(n.depleted){ellipse(g,x,y,18,9,'#5d835047');ellipse(g,x+6,y,5,3,'#a7b19b');return;}
    ellipse(g,x+1,y+10,28,12,'#37574333');
    g.beginPath();g.moveTo(x-26,y+7);g.lineTo(x-18,y-18);g.lineTo(x+3,y-28);g.lineTo(x+24,y-17);g.lineTo(x+29,y+8);g.lineTo(x+13,y+18);g.lineTo(x-15,y+16);g.closePath();
    g.fillStyle='#9eaaa1';g.fill();g.strokeStyle='#61786c';g.lineWidth=2;g.stroke();
    g.beginPath();g.moveTo(x-18,y-18);g.lineTo(x+3,y-28);g.lineTo(x+14,y-9);g.lineTo(x-5,y+1);g.lineTo(x-26,y+7);g.closePath();g.fillStyle='#c5cec1';g.fill();
    ellipse(g,x+11,y-5,4,3,'#b99a7a');return;
  }
  ellipse(g,x+3,y+13,39,15,'#345a3336');
  rounded(g,x-12,y-18,24,35,5,'#92714e','#6e593f',2);
  for(const [dx,dy] of [[-16,7],[14,8],[0,10]])ellipse(g,x+dx,y+dy,10,6,'#987449');
  if(n.depleted){ellipse(g,x,y-14,12,6,'#d6b17a');ellipse(g,x,y-14,6,3,'#b88d5d');return;}
  // Three overlapping, shaded canopy tiers with original leaf clusters.
  const b=y-31;ellipse(g,x,b,38,37,'#507e49');ellipse(g,x-21,b+5,30,27,'#689f56');ellipse(g,x+22,b+2,30,29,'#619b52');ellipse(g,x,b-16,36,34,'#81b65c');ellipse(g,x-19,b-15,24,21,'#8fc46c');ellipse(g,x+9,b-24,23,19,'#9bcb77');
  for(const [dx,dy] of [[-26,-13],[7,-29],[23,-8],[-9,7]])ellipse(g,x+dx,b+dy,7,4,'#b4d98973');
}
function camp(g,w){
  const x=CAMP.x,y=CAMP.y-24;ellipse(g,x,y,39,31,'#c9c3a056');ellipse(g,x,y,26,18,'#70654d52');
  for(let i=0;i<8;i++){const a=i*Math.PI/4;ellipse(g,x+Math.cos(a)*19,y+Math.sin(a)*12,6,4,'#bfc5ab');}
  g.save();g.translate(x,y);for(const a of [-.55,.55]){g.rotate(a);rounded(g,-14,-3,28,6,3,'#815e43');g.rotate(-a);}g.restore();
  const flicker=Math.sin(w.time*8)*3;
  g.beginPath();g.moveTo(x,y-27+flicker);g.quadraticCurveTo(x+22,y-9,x+8,y+3);g.quadraticCurveTo(x-19,y+8,x-9,y-13);g.closePath();g.fillStyle='#eea855';g.fill();ellipse(g,x,y-7,7,11,'#fff1a3');
  text(g,'CAMP',x,y-40,10);
}
function drawHero(g,p,w){
  const {x,y}=p,side=Math.abs(p.faceX)>.55,back=p.faceY<-.55&&!side,dir=Math.sign(p.faceX)||1;
  const gait=Math.sin(p.walk*1.6),moving=Math.hypot(p.vx,p.vy)>12,step=moving?gait*4:0;
  ellipse(g,x,y+12,24,10,'#2a4a3938');
  g.save();g.translate(x,y);if(p.invulnerable>0&&Math.floor(w.time*12)%2===0)g.globalAlpha=.58;
  for(const [dx,dy] of [[-9,12+step],[9,12-step]]){rounded(g,dx-7,dy-5,14,10,4,'#344e56',outline,1.6);rounded(g,dx-4,dy-4,8,3,2,'#648087');}
  rounded(g,-13,-9,26,23,7,w.upgrades.hideVest?'#a58b65':'#4c98c7',outline,2);rounded(g,-9,4,18,6,3,w.upgrades.hideVest?'#79694d':'#3678a6');
  rounded(g,-19,-36,38,35,8,skin,outline,2.3);rounded(g,-13,-32,26,4,2,'#fff1d0aa');
  if(back){rounded(g,-17,-34,34,17,7,'#bc8e66');}
  else{
    const offset=side?dir*6:0;rounded(g,-8+offset,-19,side?3:4,7,2,outline);rounded(g,5+offset,-19,side?3:4,7,2,outline);
    g.strokeStyle='#996d54';g.lineWidth=1.5;g.beginPath();g.moveTo(-4+offset,-8);g.quadraticCurveTo(offset,-6,4+offset,-8);g.stroke();
  }
  for(const [i,dx] of [-19,19].entries())rounded(g,dx-5,2+(i?step:-step)-5,11,11,5,skin,outline,1.7);
  const task=w.task,tool=task?.kind==='attack'||p.swing>0?'blade':task?.kind==='chop'?'axe':task?'pick':null;
  if(tool){
    const angle=tool==='blade'?p.attackAngle:Math.atan2((task?.target?.y??y)-y,(task?.target?.x??x+1)-x);
    const swing=tool==='blade'?p.swing/.28:Math.sin((task?.elapsed??0)*13)*.6;
    g.save();g.rotate(angle+swing*.7);g.translate(18,0);
    rounded(g,0,-2,29,5,2,'#846346',outline,1.3);
    if(tool==='blade'){rounded(g,8,-5,27,9,3,w.upgrades.copperBlade?'#dfaa70':'#d4e3db',outline,1.5);rounded(g,6,-9,5,17,2,'#9c7a50',outline,1);}
    else if(tool==='axe')rounded(g,22,-12,11,19,4,'#dfe3cd',outline,1.4);
    else {g.beginPath();g.moveTo(23,-12);g.quadraticCurveTo(34,0,23,12);g.strokeStyle='#d8dfd2';g.lineWidth=6;g.stroke();g.strokeStyle=outline;g.lineWidth=1.2;g.stroke();}
    g.restore();
  }
  g.restore();
}
function drawEnemy(g,e,w){
  const {x,y}=e,large=e.type==='guardian',s=large?1.9:e.type==='crawler'?1.1:.83;
  g.save();g.translate(x,y);g.scale(s,s);ellipse(g,0,8,26,10,'#2b4b393d');
  const color=e.flash>0?'#f6e8bf':large?'#966948':e.type==='crawler'?'#7b9396':'#78b1a0',dark=large?'#654f3b':e.type==='crawler'?'#4d6768':'#356d65';
  const step=Math.sin(w.time*10+e.x*.03)*3;ellipse(g,-12+step,9,8,6,dark);ellipse(g,12-step,9,8,6,dark);
  rounded(g,-24,-29,48,38,15,color,dark,2.2);ellipse(g,-6,-22,13,5,'#f1f1cd45');
  if(large){for(const dx of [-17,0,17]){g.beginPath();g.moveTo(dx-7,-29);g.lineTo(dx,-42);g.lineTo(dx+8,-29);g.closePath();g.fillStyle='#c6b074';g.fill();}}
  else if(e.type==='bud'){ellipse(g,0,-32,5,11,'#83aa50');}
  rounded(g,-12,-14,6,7,3,outline);rounded(g,7,-14,6,7,3,outline);
  rounded(g,-23,-42,46,5,2,'#2b4646');rounded(g,-22,-41,44*e.hp/e.maxHp,3,1,'#e89c78');
  g.restore();if(large)text(g,'BRAMBLE GUARDIAN',x,y-90,12);
}
export function renderExplorer(g,w,c,pixelRatio=1){
  const scale=c.scale*pixelRatio;
  g.setTransform(scale,0,0,scale,-c.x*scale,-c.y*scale);
  g.fillStyle='#569ba7';g.fillRect(c.x,c.y,c.width,c.height);
  const visible=(o,pad=80)=>o.x>c.x-pad&&o.x<c.x+c.width+pad&&o.y>c.y-pad&&o.y<c.y+c.height+pad;
  const startX=Math.max(0,Math.floor(c.x/TILE)),endX=Math.min(SIZE-1,Math.ceil((c.x+c.width)/TILE)),startY=Math.max(0,Math.floor(c.y/TILE)),endY=Math.min(SIZE-1,Math.ceil((c.y+c.height)/TILE));
  for(let r=startY;r<=endY;r++)for(let col=startX;col<=endX;col++)tile(g,w.tiles[r*SIZE+col]);
  const target=w.task;if(target?.kind==='dig'){
    const t=target.target;rounded(g,t.x-30,t.y-30,60,60,9,null,'#fff3b1',2.4);
  }
  const objects=[...w.nodes.filter(n=>visible(n)).map(n=>({y:n.y,draw:()=>{g.save();if(n.type==='tree'&&!n.depleted&&w.player.y<n.y&&Math.hypot(w.player.x-n.x,w.player.y-n.y)<62)g.globalAlpha=.6;node(g,n);g.restore();}})),...w.enemies.filter(e=>!e.dead&&visible(e)).map(e=>({y:e.y,draw:()=>drawEnemy(g,e,w)})),{y:w.player.y,draw:()=>drawHero(g,w.player,w)},{y:CAMP.y-24,draw:()=>camp(g,w)}];
  objects.sort((a,b)=>a.y-b.y);for(const o of objects)o.draw();
  if(w.task){const p=w.player,progress=Math.min(1,w.task.elapsed/w.task.time);g.strokeStyle='#294b43';g.lineWidth=4;g.beginPath();g.arc(p.x,p.y+17,17,0,Math.PI*2);g.stroke();g.strokeStyle='#ffe39a';g.lineWidth=3;g.beginPath();g.arc(p.x,p.y+17,17,-Math.PI/2,-Math.PI/2+progress*2*Math.PI);g.stroke();}
  for(const e of w.effects){g.globalAlpha=Math.min(1,e.life*2);text(g,e.label,e.x,e.y-18-(1-e.life)*28,12,e.color);}g.globalAlpha=1;
  g.setTransform(1,0,0,1,0,0);
}
