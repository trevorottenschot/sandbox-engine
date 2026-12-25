import {items,weapons} from '../data/items.js?v=0.4.0';
import {drawItem} from './items.js?v=0.4.0';
import {actors} from '../world/world.js?v=0.4.0';
import {rounded,ellipse} from './shapes.js?v=0.4.0';
import {heightOf} from '../characters/actor.js?v=0.4.0';
import {drawActor} from './character.js?v=0.4.0';
function background(g,c){
  const sky=g.createLinearGradient(0,0,0,500);sky.addColorStop(0,'#80c4e5');sky.addColorStop(1,'#e4f1ca');
  g.fillStyle=sky;g.fillRect(0,0,c.width,500);
  ellipse(g,c.width*.78,85,42,42,'#fff0b7bf');
  for(let layer=0;layer<2;layer++){
    const step=245+layer*70,offset=(c.x*(.13+layer*.12))%step;
    for(let x=-step-offset;x<c.width+step;x+=step){
      ellipse(g,x,410,180+layer*32,145-layer*22,layer?'#9ebf9e':'#b6d8c4');
    }
  }
  for(let i=0;i<8;i++){
    const x=(i*237-c.x*.12+3000)%1900-100,y=85+(i%3)*38;
    ellipse(g,x,y,35,10,'#ffffff8d');ellipse(g,x+28,y-3,24,13,'#ffffff8d');
  }
}
function drawPickup(g,item,time){
  const y=item.y-11+Math.sin(time*4+item.x*.1)*3;
  ellipse(g,item.x,item.y,17,4,'#20374735');g.save();g.translate(item.x,y);
  drawItem(g,item.stack.id);g.restore();
  g.fillStyle='#254650';g.textAlign='center';g.font='600 10px system-ui';
  g.fillText(items[item.stack.id].label+(item.stack.count>1?' ×'+item.stack.count:''),item.x,item.y-31);
}
function terrain(g,w,c){
  for(const p of w.platforms){
    if(p.x+p.w<c.x-10||p.x>c.x+c.width+10)continue;
    rounded(g,p.x,p.y,p.w,p.h,4,p.kind==='solid'?'#9a7758':'#ae8865','#725b48',1.5);
    rounded(g,p.x,p.y,p.w,8,3,'#76a85a','#577c49',1.5);
    g.fillStyle='#74584632';
    for(let x=p.x+15;x<p.x+p.w-5;x+=37)g.fillRect(x,p.y+11,11,3);
  }
  for(let x=18;x<w.level.width;x+=54){
    if(x<c.x-20||x>c.x+c.width+20)continue;
    const h=5+(x%11);g.strokeStyle='#57864f';g.lineWidth=1.7;g.beginPath();g.moveTo(x,430);g.lineTo(x-3,430-h*.65);g.moveTo(x,430);g.lineTo(x+4,430-h);g.stroke();
  }
  for(const q of w.crates){
    if(q.hp<=0)continue;
    const x=q.x-q.w/2,y=q.y-q.h;
    rounded(g,x,y,q.w,q.h,3,'#caa270','#6a513d',2);
    rounded(g,x+4,y+4,q.w-8,q.h-8,2,'#ac8457','#8e693f',1);
    g.strokeStyle='#77573d';g.lineWidth=3;g.beginPath();g.moveTo(x+5,y+5);g.lineTo(x+q.w-5,y+q.h-5);g.moveTo(x+q.w-5,y+5);g.lineTo(x+5,y+q.h-5);g.stroke();
    if(q.hp<3){g.lineWidth=1.5;g.strokeStyle='#503e31';g.beginPath();g.moveTo(x+q.w*.7,y);g.lineTo(x+q.w*.45,y+13);g.lineTo(x+q.w*.75,y+20);g.stroke();}
  }
}
// The slide ends 47 units along the aim axis. Put the crosshair just
// beyond it, rather than indicating a long trajectory.
export function aimReticle(p){
  if(!['ranged','throwable'].includes(weapons[p.weapon]?.kind)||!p.aiming||p.aim===null||p.hp<=0||p.dive||p.downed||p.carriedBy||p.roll>0)return null;
  const reach=(weapons[p.weapon].muzzle??32)+12;return {x:p.x+Math.cos(p.aim)*reach,y:p.y-heightOf(p)*.53+Math.sin(p.aim)*reach};
}
export function render(g,w,c){
  g.setTransform(c.scale,0,0,c.scale,0,0);background(g,c);
  g.save();g.translate(-c.x,0);terrain(g,w,c);
  for(const item of w.pickups)drawPickup(g,item,w.time);
  for(const b of w.grenades){g.save();g.translate(b.x,b.y);g.rotate(w.time*8);drawItem(g,'grenade');g.restore();}
  for(const a of actors(w).sort((a,b)=>a.y-b.y))drawActor(g,a,w.time);
  for(const s of w.shots){
    g.strokeStyle='#fff3a4';g.lineWidth=3;g.beginPath();g.moveTo(s.x,s.y);g.lineTo(s.x-s.vx*.018,s.y-s.vy*.018);g.stroke();
  }
  for(const e of w.effects){
    const progress=1-e.t/e.max;g.globalAlpha=Math.min(1,e.t/e.max*2);
    if(e.kind==='text'){
      g.textAlign='center';g.font='bold 14px system-ui';g.lineWidth=3;g.strokeStyle='#263d49';
      g.strokeText(e.label,e.x,e.y-progress*24);g.fillStyle=e.color;g.fillText(e.label,e.x,e.y-progress*24);
    }else if(e.kind==='blast'){
      ellipse(g,e.x,e.y,e.radius*progress,e.radius*progress,'#ffe0a055');g.strokeStyle=e.color;g.lineWidth=3;g.stroke();
    }else{
      g.strokeStyle=e.color;g.lineWidth=2.5;
      for(let i=0;i<6;i++){const angle=i*Math.PI/3;const r=5+progress*14;g.beginPath();g.moveTo(e.x+Math.cos(angle)*r,e.y+Math.sin(angle)*r);g.lineTo(e.x+Math.cos(angle)*(r+6),e.y+Math.sin(angle)*(r+6));g.stroke();}
      ellipse(g,e.x,e.y,3+progress*5,3+progress*5,e.color);
    }
    g.globalAlpha=1;
  }
  const reticle=aimReticle(w.player);
  if(reticle){
    const {x,y}=reticle;
    // Compact reticle with a transparent center, no aim line.
    g.beginPath();
    g.moveTo(x-6,y);g.lineTo(x-2,y);g.moveTo(x+2,y);g.lineTo(x+6,y);
    g.moveTo(x,y-6);g.lineTo(x,y-2);g.moveTo(x,y+2);g.lineTo(x,y+6);
    g.lineCap='round';g.strokeStyle='#f5fff5';g.lineWidth=3.5;g.stroke();
    g.strokeStyle='#203747';g.lineWidth=1.5;g.stroke();
  }
  g.restore();
}
