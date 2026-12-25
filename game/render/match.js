import {modes} from '../match/definitions.js?v=0.6.1';
import {rounded,ellipse} from './shapes.js?v=0.6.1';
const colors=['#438fc7','#d45d59'];
function text(g,label,x,y,color='#eff9f4',size=11){
  g.font='bold '+size+'px system-ui';g.textAlign='center';g.lineWidth=3;g.strokeStyle='#233b48';g.strokeText(label,x,y);g.fillStyle=color;g.fillText(label,x,y);
}
function crystal(g,x,y,phase,loose=false){
  if(!loose)y-=24+Math.sin(phase)*5;ellipse(g,x,y,20,24,'#fff0a033');
  g.beginPath();g.moveTo(x,y-17);g.lineTo(x+13,y-4);g.lineTo(x+7,y+13);g.lineTo(x-7,y+13);g.lineTo(x-13,y-4);g.closePath();
  g.fillStyle='#ffdc6d';g.fill();g.strokeStyle='#805a35';g.lineWidth=2;g.stroke();
  g.beginPath();g.moveTo(x,y-17);g.lineTo(x+4,y-4);g.lineTo(x,y+13);g.lineTo(x-5,y-4);g.closePath();g.fillStyle='#fff1af';g.fill();
}
function flag(g,x,y,color,carried=false){
  const h=carried?35:63;rounded(g,x-3,y-h,6,h+3,2,'#846a4d','#443f39',1.2);
  g.beginPath();g.moveTo(x,y-h);g.lineTo(x+32,y-h+6);g.lineTo(x+24,y-h+15);g.lineTo(x+32,y-h+24);g.lineTo(x,y-h+21);g.closePath();
  g.fillStyle=color;g.fill();g.strokeStyle='#263e4c';g.lineWidth=1.5;g.stroke();
}
export function drawMatchWorld(g,w){
  const m=w.match;if(!m)return;
  const def=modes[m.mode];
  if(m.mode==='crystals'){
    // Original looping-course gates; the bright rings signal the wrap seam.
    for(const [x,dir] of [[18,-1],[w.level.width-18,1]]){
      rounded(g,x-14,311,28,119,13,'#204f6277','#bbf2ef',2);
      for(let i=0;i<3;i++){const y=337+i*30;g.beginPath();g.moveTo(x-dir*6,y-6);g.lineTo(x+dir*5,y);g.lineTo(x-dir*6,y+6);g.lineWidth=3;g.strokeStyle='#d9fff2';g.stroke();}
      text(g,'LOOP',x-dir*35,303,'#e1ffff');
    }
    const active=m.gems[m.crystal.active];
    if(active){crystal(g,active.x,active.y,w.time*3+active.x*.01);text(g,'CHASE',active.x,active.y-57,'#fff3ad',10);}
    for(const p of m.crystal.spills){if(p.ttl<2&&Math.floor(w.time*8)%2)continue;crystal(g,p.x,p.y,w.time*3,true);}
    for(const a of [w.player,...w.contestants])if(a.crystalSlam){
      g.strokeStyle='#f7ffffa8';g.lineWidth=2.5;for(const dx of [-14,0,14]){g.beginPath();g.moveTo(a.x+dx,a.y-5);g.lineTo(a.x+dx,a.y-30);g.stroke();}
    }
  }
  if(m.mode==='flags'){
    for(const f of m.flags){
      const color=colors[f.team];rounded(g,f.home.x-53,f.home.y-6,106,6,2,color);
      text(g,f.team===0?'BLUE BASE':'RED BASE',f.home.x,f.home.y-86,color);
      if(!f.carrier)flag(g,f.x,f.y,color);
      if(f.returnIn>0)text(g,Math.ceil(f.returnIn)+'s',f.x,f.y-73);
    }
  }
  if(m.mode==='race'){
    for(const x of def.boosts){
      rounded(g,x-34,423,68,7,3,'#70d4cc','#2c716d',1);
      for(let i=-1;i<=1;i++){g.strokeStyle='#eaffef';g.lineWidth=2;g.beginPath();g.moveTo(x+i*15-4,417);g.lineTo(x+i*15+3,423);g.lineTo(x+i*15-4,429);g.stroke();}
    }
    for(const [i,x] of def.checkpoints.entries()){
      g.fillStyle='#40617788';g.fillRect(x-3,320,6,110);rounded(g,x-12,314,24,22,4,'#4f7181','#d1eceb',1);text(g,String(i+1),x,329);
    }
    for(const x of [360,def.finish]){
      rounded(g,x-3,285,6,145,2,'#607b81');rounded(g,x+81,285,6,145,2,'#607b81');
      for(let row=0;row<3;row++)for(let col=0;col<7;col++){g.fillStyle=(row+col)%2?'#f4eee0':'#24414c';g.fillRect(x+3+col*11,285+row*11,11,11);}
      text(g,x===def.finish?'FINISH':'START',x+42,277);
    }
  }
}
export function drawMatchActors(g,w){
  if(w.match?.mode!=='flags')return;
  for(const f of w.match.flags)if(f.carrier){
    const a=[w.player,...w.contestants].find(a=>a.id===f.carrier);if(a)flag(g,a.x-16,a.y-63,colors[f.team],true);
  }
}
