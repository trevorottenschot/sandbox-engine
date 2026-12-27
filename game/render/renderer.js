import {defaults} from '../data/config.js?v=0.6.2';
import {grenadeTrajectory} from '../combat/grenades.js?v=0.6.2';
import {drawStructure,drawBuildPreview} from './building.js?v=0.6.2';
import {drawEnvironment} from './environment.js?v=0.6.2';
import {items,weapons} from '../data/items.js?v=0.6.2';
import {drawItem} from './items.js?v=0.6.2';
import {actors} from '../world/world.js?v=0.6.2';
import {rounded,ellipse} from './shapes.js?v=0.6.2';
import {heightOf} from '../characters/actor.js?v=0.6.2';
import {drawMatchWorld,drawMatchActors} from './match.js?v=0.6.2';
import {drawCourseScenery,drawCourse} from './course.js?v=0.6.2';
import {drawActor} from './character.js?v=0.6.2';
function background(g,c,w){
  const sky=g.createLinearGradient(0,0,0,c.height);sky.addColorStop(0,w.course?'#76c9e4':'#80c4e5');sky.addColorStop(1,w.course?'#fff2c8':'#e4f1ca');
  g.fillStyle=sky;g.fillRect(0,0,c.width,c.height);
  ellipse(g,c.width*.78,85-(c.y??0)*.3,42,42,'#fff0b7bf');
  for(let layer=0;layer<2;layer++){
    const step=245+layer*70,offset=(c.x*(.13+layer*.12))%step;
    for(let x=-step-offset;x<c.width+step;x+=step){
      ellipse(g,x,c.height*.82-(c.y??0)*.3,180+layer*32,145-layer*22,layer?'#9ebf9e':'#b6d8c4');
    }
  }
  for(let i=0;i<8;i++){
    const x=(i*237-c.x*.12+3000)%1900-100,y=85+(i%3)*38-(c.y??0)*.3;
    ellipse(g,x,y,35,10,'#ffffff8d');ellipse(g,x+28,y-3,24,13,'#ffffff8d');
  }
  if(w.level.surfaceY!==undefined){
    const top=w.level.surfaceY-(c.y??0);
    if(top<c.height){
      const below=g.createLinearGradient(0,top,0,top+Math.max(100,w.level.height-w.level.surfaceY));
      below.addColorStop(0,'#a8b9a3');below.addColorStop(.42,'#647e7c');below.addColorStop(1,'#354f57');
      g.fillStyle=below;g.fillRect(0,Math.max(0,top),c.width,c.height-Math.max(0,top));
    }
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
  const chase=w.match?.mode==='crystals';
  for(const p of w.platforms){
    if(p.x+p.w<c.x-10||p.x>c.x+c.width+10||p.y+p.h<(c.y??0)-10||p.y>(c.y??0)+c.height+10)continue;
    if(p.built){drawStructure(g,p);continue;}
    rounded(g,p.x,p.y,p.w,p.h,4,chase?(p.kind==='solid'?'#758b87':'#8aa6a5'):(p.kind==='solid'?'#9a7758':'#ae8865'),chase?'#4e7071':'#725b48',1.5);
    rounded(g,p.x,p.y,p.w,8,3,chase?'#82c9ae':'#76a85a',chase?'#4e9580':'#577c49',1.5);
    g.fillStyle='#74584632';
    for(let x=p.x+15;x<p.x+p.w-5;x+=37)g.fillRect(x,p.y+11,11,3);
  }
  for(const p of w.platforms){
    if(p.kind!=='solid'||p.built||p.w<100||p.y<(c.y??0)-20||p.y>(c.y??0)+c.height+10)continue;
    for(let x=p.x+18;x<p.x+p.w-10;x+=54){
      if(x<c.x-20||x>c.x+c.width+20)continue;
      const h=5+(x%11);g.strokeStyle='#57864f';g.lineWidth=1.7;g.beginPath();g.moveTo(x,p.y);g.lineTo(x-3,p.y-h*.65);g.moveTo(x,p.y);g.lineTo(x+4,p.y-h);g.stroke();
    }
  }
}
function ladders(g,w,c){
  for(const l of w.ladders??[]){
    if(l.x+l.w<c.x||l.x>c.x+c.width||l.y+l.h<(c.y??0)||l.y>(c.y??0)+c.height)continue;
    const a=l.x+4,b=l.x+l.w-4;
    for(let y=l.y+12;y<l.y+l.h;y+=17)rounded(g,a,y,b-a,5,2,'#dab583','#66513b',1.2);
    rounded(g,a-3,l.y,6,l.h,2,'#ae8050','#66513b',1.2);
    rounded(g,b-3,l.y,6,l.h,2,'#ae8050','#66513b',1.2);
  }
}
// The slide ends 47 units along the aim axis. Put the crosshair just
// beyond it, rather than indicating a long trajectory.
function canShowAim(p){
  return Number.isFinite(p.aim)&&p.hp>0&&!p.dive&&!p.downed&&!p.carriedBy&&p.roll<=0&&p.hitstun<=0&&p.reload<=0;
}
export function aimReticle(p){
  if(weapons[p.weapon]?.kind!=='ranged'||!(p.aiming||p.burst?.id===p.weapon)||!canShowAim(p))return null;
  const reach=(weapons[p.weapon].muzzle??32)+12;return {x:p.x+Math.cos(p.aim)*reach,y:p.y-heightOf(p)*.53+Math.sin(p.aim)*reach};
}
export function grenadeAimGuide(w,cfg){
  const p=w.player;
  if(w.build||p.weapon!=='grenade'||!p.aiming||!canShowAim(p))return null;
  return grenadeTrajectory(p,w,cfg,p.aim);
}
function drawGrenadeGuide(g,points){
  // Start just beyond the hand; when a wall is very close show the
  // shortened guide rather than suggesting the grenade goes through it.
  const start=points.length>4?2:0,end=points.at(-1);
  g.save();g.lineCap='round';g.lineJoin='round';
  g.beginPath();g.moveTo(points[start].x,points[start].y);
  for(let i=start+1;i<points.length;i++)g.lineTo(points[i].x,points[i].y);
  g.setLineDash([6,5]);g.lineWidth=4;g.strokeStyle='#263d49cf';g.stroke();
  g.lineWidth=2;g.strokeStyle='#fff6cf';g.stroke();
  g.setLineDash([]);ellipse(g,end.x,end.y,3,3,'#fff6cf');g.strokeStyle='#263d49';g.lineWidth=1.4;g.stroke();g.restore();
}
export function render(g,w,c,cfg=defaults){
  g.setTransform(c.scale,0,0,c.scale,0,0);background(g,c,w);
  g.save();g.translate(-c.x,-(c.y??0));drawCourseScenery(g,w,c);terrain(g,w,c);ladders(g,w,c);drawCourse(g,w);drawMatchWorld(g,w);drawEnvironment(g,w,c);
  for(const item of w.pickups)drawPickup(g,item,w.time);
  for(const b of w.grenades){g.save();g.translate(b.x,b.y);g.rotate(w.time*8);drawItem(g,'grenade');g.restore();}
  for(const a of actors(w).sort((a,b)=>a.y-b.y))drawActor(g,a,w.time,a===w.player&&!!w.build);
  drawMatchActors(g,w);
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
  drawBuildPreview(g,w);
  const guide=grenadeAimGuide(w,cfg);if(guide)drawGrenadeGuide(g,guide);
  const reticle=w.build?null:aimReticle(w.player);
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
