import {rounded,ellipse} from './shapes.js?v=0.4.5';
const outline='#354b45';
function label(g,text,x,y){
  g.textAlign='center';g.font='600 10px system-ui';g.fillStyle='#27454d';g.fillText(text,x,y);
}
function progress(g,p,offset=12){
  if(p.hp>=p.maxHp||p.hp<=0)return;
  const y=p.y-p.h-offset;
  rounded(g,p.x-23,y,46,5,2,'#2037478c');rounded(g,p.x-22,y+1,44*p.hp/p.maxHp,3,1,'#e9c56a');
}
function tree(g,p){
  const x=p.x,y=p.y;
  ellipse(g,x,y,32,5,'#314c3728');
  if(!p.hp){
    rounded(g,x-15,y-14,30,14,4,'#9a744d','#70583e',1.5);
    ellipse(g,x,y-13,15,5,'#e0bb79');ellipse(g,x,y-13,8,2.5,'#c79859');return;
  }
  rounded(g,x-14,y-85,28,85,5,p.flash>0?'#cda574':'#a67c50','#70583e',2);
  rounded(g,x-9,y-65,5,53,2,'#c39965');
  // The broad canopy gives the resource a distinct silhouette; only its
  // narrower trunk is the combat/harvest target.
  g.beginPath();g.moveTo(x,y-148);g.bezierCurveTo(x-32,y-147,x-48,y-112,x-37,y-88);
  g.bezierCurveTo(x-50,y-74,x-33,y-60,x-12,y-70);
  g.bezierCurveTo(x+5,y-53,x+32,y-63,x+39,y-82);
  g.bezierCurveTo(x+52,y-112,x+31,y-142,x,y-148);g.closePath();
  g.fillStyle='#609a61';g.fill();g.strokeStyle='#3e704b';g.lineWidth=2;g.stroke();
  ellipse(g,x-15,y-119,19,10,'#8abd75');ellipse(g,x+17,y-93,14,8,'#75ae66');
  if(p.hp<p.maxHp){rounded(g,x-11,y-35,13,3,1,'#704f39');rounded(g,x+3,y-27,9,3,1,'#704f39');}
  label(g,'TREE · AXE',x,y-155);
  if(p.hp<p.maxHp){rounded(g,x-23,y-168,46,5,2,'#2037478c');rounded(g,x-22,y-167,44*p.hp/p.maxHp,3,1,'#e9c56a');}
}
function rock(g,p){
  const x=p.x,y=p.y;
  ellipse(g,x,y+1,26,4,'#314c3728');
  if(p.hp<=0){
    ellipse(g,x-12,y-3,9,4,'#7a929b');ellipse(g,x+7,y-4,12,5,'#90a2a7');return;
  }
  g.beginPath();g.moveTo(x-24,y);g.lineTo(x-24,y-21);g.lineTo(x-10,y-38);g.lineTo(x+8,y-36);g.lineTo(x+22,y-25);g.lineTo(x+26,y-5);g.lineTo(x+18,y);g.closePath();
  g.fillStyle=p.flash>0?'#c6d5d8':'#90a5ad';g.fill();g.lineWidth=2;g.strokeStyle='#526c75';g.stroke();
  g.beginPath();g.moveTo(x-10,y-37);g.lineTo(x-4,y-20);g.lineTo(x+22,y-25);g.lineTo(x+8,y-36);g.closePath();g.fillStyle='#b5c4c8';g.fill();
  if(p.hp<p.maxHp){g.beginPath();g.moveTo(x-12,y-32);g.lineTo(x-5,y-18);g.lineTo(x-10,y-10);g.lineTo(x+7,y-4);g.strokeStyle='#526c75';g.lineWidth=1.5;g.stroke();}
  label(g,'STONE · PICKAXE',x,y-46);progress(g,p,19);
}
function crate(g,p){
  if(!p.hp)return;
  const x=p.x-p.w/2,y=p.y-p.h;
  rounded(g,x,y,p.w,p.h,3,p.flash>0?'#e8bc89':'#caa270','#6a513d',2);
  rounded(g,x+4,y+4,p.w-8,p.h-8,2,'#ac8457','#8e693f',1);
  g.strokeStyle='#77573d';g.lineWidth=3;g.beginPath();g.moveTo(x+5,y+5);g.lineTo(x+p.w-5,y+p.h-5);g.moveTo(x+p.w-5,y+5);g.lineTo(x+5,y+p.h-5);g.stroke();
  if(p.hp<p.maxHp){g.lineWidth=1.5;g.strokeStyle='#503e31';g.beginPath();g.moveTo(x+p.w*.7,y);g.lineTo(x+p.w*.45,y+13);g.lineTo(x+p.w*.75,y+20);g.stroke();}
  progress(g,p,8);
}
function barrel(g,p){
  if(!p.hp)return;
  const x=p.x-p.w/2,y=p.y-p.h;
  rounded(g,x,y,p.w,p.h,7,p.flash>0?'#f0b1a0':'#c9544b','#713a38',2);
  rounded(g,x+4,y+5,6,p.h-10,3,'#ea8172');
  for(const n of [7,p.h-11])rounded(g,x-1,y+n,p.w+2,5,2,'#713f43','#58343b',1);
  ellipse(g,p.x,y+3,p.w*.43,4,'#94443f');ellipse(g,p.x+6,y+3,4,2,'#dba69b');
  // A generic spark symbol for our fictional explosive object.
  g.beginPath();g.moveTo(p.x,y+15);g.lineTo(p.x+8,y+23);g.lineTo(p.x,y+31);g.lineTo(p.x-8,y+23);g.closePath();g.fillStyle='#f4d67d';g.fill();g.strokeStyle='#733e3b';g.lineWidth=1;g.stroke();
  g.beginPath();g.moveTo(p.x+1,y+18);g.lineTo(p.x-3,y+24);g.lineTo(p.x+2,y+24);g.lineTo(p.x-1,y+29);g.strokeStyle='#743f39';g.lineWidth=1.5;g.stroke();
  label(g,'BARREL',p.x,y-8);
}
export function drawEnvironment(g,w,c){
  const visible=p=>p.x+55>=c.x&&p.x-55<=c.x+c.width;
  for(const p of w.resources)if(visible(p)){if(p.type==='tree')tree(g,p);else rock(g,p);}
  for(const p of [...w.crates,...w.barrels].sort((a,b)=>a.y-b.y))if(p.hp>0&&visible(p)){
    if(p.ground)ellipse(g,p.x,p.y+1,p.w*.55,4,'#314c3728');
    if(p.type==='barrel')barrel(g,p);else crate(g,p);
  }
}
