import {rounded,ellipse} from './shapes.js?v=0.6.2';
function label(g,text,x,y,size=11,color='#fff8df'){
  g.font='700 '+size+'px system-ui';g.textAlign='center';g.lineWidth=3;g.strokeStyle='#274449';g.strokeText(text,x,y);g.fillStyle=color;g.fillText(text,x,y);
}
export function drawCourseScenery(g,w,c){
  if(!w.course)return;
  // Seeded, world-positioned decorations keep the original bright cartoon
  // aesthetic without depending on external images or copied game assets.
  for(const p of w.platforms){
    if(p.kind!=='solid'||p.w<160)continue;
    for(let x=p.x+80;x<p.x+p.w-45;x+=193){
      if(x<c.x-50||x>c.x+c.width+50)continue;
      const y=p.y;
      rounded(g,x-4,y-51,8,53,3,'#977b5d');
      ellipse(g,x-12,y-46,22,19,'#99c78b');ellipse(g,x+9,y-57,26,24,'#8abf82');ellipse(g,x+24,y-40,20,15,'#b2d49a');
      for(const [dx,dy] of [[-5,-60],[20,-51]])ellipse(g,x+dx,y+dy,3,3,'#ffe4a1');
    }
  }
}
export function drawCourse(g,w){
  const c=w.course;if(!c)return;
  for(const s of c.signs){
    const leaning=s.x===780?-45:0,x=s.x+leaning,y=s.y;
    rounded(g,x-2,y-39,4,39,2,'#82674e');
    rounded(g,x-43,y-59,86,24,5,'#44635b','#b6d4aa',1.5);
    label(g,s.text,x,y-44,10);
  }
  for(const p of w.platforms){
    if(c.bumpBlocks.includes(p.id)){
      const used=c.activated.includes(p.id);
      rounded(g,p.x,p.y,p.w,p.h,7,used?'#81989a':'#e1ae58','#735b3f',2);
      rounded(g,p.x+5,p.y+5,p.w-10,p.h-10,5,used?'#a4b2ac':'#f5ce80');
      label(g,used?'✓':'✦',p.x+p.w/2,p.y+p.h/2+8,26);
    }
    if(c.breakBlocks.includes(p.id)){
      rounded(g,p.x,p.y,p.w,p.h,4,'#c48e65','#6f5847',2);
      g.beginPath();g.moveTo(p.x+p.w*.4,p.y);g.lineTo(p.x+p.w*.53,p.y+10);g.lineTo(p.x+p.w*.44,p.y+17);g.lineTo(p.x+p.w*.62,p.y+p.h);
      g.strokeStyle='#624e42';g.lineWidth=3;g.stroke();
    }
  }
  for(const gem of c.gems){
    if(gem.collected)continue;
    const x=gem.x,y=gem.y+Math.sin(w.time*4+gem.x*.03)*2;
    ellipse(g,x,y,15,17,'#ffe7863d');
    g.beginPath();g.moveTo(x,y-13);g.lineTo(x+10,y-4);g.lineTo(x+7,y+8);g.lineTo(x,y+13);g.lineTo(x-7,y+8);g.lineTo(x-10,y-4);g.closePath();
    g.fillStyle='#ffcf65';g.fill();g.lineWidth=1.8;g.strokeStyle='#92633c';g.stroke();
    g.beginPath();g.moveTo(x,y-12);g.lineTo(x-4,y);g.lineTo(x,y+12);g.lineTo(x+3,y);g.closePath();g.fillStyle='#fff4b4';g.fill();
  }
  for(const s of c.springs){
    const x=s.x,y=s.y;rounded(g,x-s.w/2,y-5,s.w,5,2,'#506d72');
    g.strokeStyle='#385968';g.lineWidth=3;g.beginPath();
    for(let i=0;i<7;i++){const px=x-23+i*7.6,py=y-5-(i%2)*13;if(i===0)g.moveTo(px,py);else g.lineTo(px,py);}g.stroke();
    rounded(g,x-s.w/2,y-22,s.w,8,4,'#6edacc','#315a64',1.5);
    for(let i=-1;i<=1;i++){g.beginPath();g.moveTo(x+i*15-4,y-24);g.lineTo(x+i*15,y-28);g.lineTo(x+i*15+4,y-24);g.strokeStyle='#caffeb';g.lineWidth=2;g.stroke();}
  }
  for(const [i,p] of c.checkpoints.entries()){
    if(!i)continue;const active=i<=c.checkpoint;
    rounded(g,p.x-4,p.y-83,8,83,4,'#7a6853','#476661',1);
    ellipse(g,p.x,p.y-80,14,14,active?'#83ead4':'#b5c0b6');
    ellipse(g,p.x-3,p.y-83,5,5,active?'#f0ffff':'#f5f8e9');
    label(g,active?'SAVED':'CHECKPOINT',p.x,p.y-102,11);
  }
  const f=c.finish;
  for(const x of [f.x-47,f.x+47]){rounded(g,x-8,f.y-98,16,98,7,'#44796e','#274d49',2);ellipse(g,x,f.y-100,12,12,'#f3d483');}
  rounded(g,f.x-57,f.y-114,114,31,12,'#416f68','#e2f3c2',2);
  label(g,c.finished?'CLEAR!':'FINISH',f.x,f.y-94,15);
  // Little bud creatures: original teal seed-shaped patrol enemies.
  for(const b of c.enemies){
    if(b.defeated)continue;
    const x=b.x,y=b.y,wiggle=Math.sin(w.time*14+b.x*.06)*3,dir=Math.sign(b.vx)||1;
    ellipse(g,x,y,21,4,'#223e3828');ellipse(g,x-11+wiggle,y-4,8,5,'#536b5e');ellipse(g,x+11-wiggle,y-4,8,5,'#536b5e');
    rounded(g,x-21,y-32,42,26,13,'#70af98','#2f6665',2);
    ellipse(g,x-5,y-26,11,4,'#add7a5');ellipse(g,x+dir*8,y-20,3,4,'#244d4c');ellipse(g,x+dir*15,y-20,2,3,'#244d4c');
    g.save();g.translate(x,y-31);g.rotate(dir*.35);ellipse(g,0,-6,4,9,'#7cac58');g.restore();
  }
  const a=w.player;
  if(a.crystalSlam){g.strokeStyle='#effff4c7';g.lineWidth=2.5;for(const dx of [-13,0,13]){g.beginPath();g.moveTo(a.x+dx,a.y-50);g.lineTo(a.x+dx,a.y-78);g.stroke();}}
}
