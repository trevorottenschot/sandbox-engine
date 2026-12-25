import {weapons} from '../data/items.js?v=0.6.1';
import {drawItem} from './items.js?v=0.6.1';
import {pose,eyeGeometry} from '../characters/animation.js?v=0.6.1';
import {rounded,ellipse} from './shapes.js?v=0.6.1';
const outline='#283c49';
const palette={player:['#4c98c7','#3678a6'],bot:['#d47760','#b24d41'],dummy:['#d5ad6a','#a8834d']};
export function drawActor(g,a,time,building=false){
  const p=pose(a,time),[shirt,shade]=a.matchColor??palette[a.type],skin=a.type==='dummy'?'#e8c98e':'#f8d9aa';
  if(a.ground)ellipse(g,a.x,a.y+1,25,5,'#34443b30');
  if(p.squash>.01&&a.ground){
    // Small visual-only landing puffs, fading outward.
    const fade=p.squash,grow=1-fade;g.save();g.globalAlpha=fade*.55;
    for(const dir of [-1,1])ellipse(g,a.x+dir*(17+grow*10),a.y-3-grow*3,5+grow*5,2+grow,'#e0d3a7');
    g.restore();
  }
  g.save();g.translate(a.x,a.y+p.pivot);g.rotate(p.rot);g.translate(0,-p.pivot);g.scale(a.face,1);
  if(a.hp<=0)g.globalAlpha=.55;else if(a.invulnerable>0&&Math.floor(time*10)%2===0)g.globalAlpha=.65;
  // Feet, rear hand, torso, head, leading hand.
  for(const [i,[x,y]] of p.feet.entries()){
    g.save();g.translate(x,y);g.rotate(p.shoeTilt[i]);
    const width=16-(i===0?2*p.profile:0),toe=1.8*p.profile;
    rounded(g,-width/2+toe,-5,width,10,4,i===0&&p.profile>.5?'#2f4654':'#344c5b',outline);
    rounded(g,-width/2+toe+2,-4,width-4,3,2,'#5e7783');g.restore();
  }
  const farHand=12-2*p.profile;
  rounded(g,p.hands[0][0]-farHand/2,p.hands[0][1]-farHand/2,farHand,farHand,5,skin,outline);
  g.save();g.translate(p.bodyX,p.bodyY);g.rotate(p.lean);
  const torsoW=28-8*p.profile;
  rounded(g,-torsoW/2,-8,torsoW,25,7,a.flash>0?'#fff3df':shirt,outline);
  rounded(g,-torsoW*.36,6,torsoW*.72,8,3,shade);rounded(g,-torsoW*.32,-5,torsoW*.57,4,2,'#ffffff37');
  g.restore();
  const headH=(a.crouch||a.roll>0||a.dive?28:37)*(1+p.stretch),headW=44-5*p.profile;
  g.save();g.translate(p.headX,p.headY);g.rotate(p.lean*.4);
  rounded(g,-headW/2,0,headW,headH,9,a.flash>0?'#fff9e8':skin,outline,2.3);
  rounded(g,-headW/2+6,4,headW-12,5,3,'#fff1d0b0');
  if(a.type==='dummy'){
    rounded(g,-9,10,18,18,7,'#a97d46',outline,1.4);ellipse(g,0,19,5,5,'#f6e6ad');
  }else{
    const eyeY=headH*.43,blink=Math.sin(time*1.7+a.id.length)> .995;
    for(const eye of eyeGeometry(p.profile))rounded(g,eye.x-eye.w/2,eyeY+eye.dy,eye.w,blink?2:eye.h,2,outline);
    const mouthX=10*p.profile;
    g.beginPath();g.moveTo(mouthX,headH*.78);g.quadraticCurveTo(mouthX+5-2*p.profile,headH*.82,mouthX+9-3*p.profile,headH*.77);g.strokeStyle='#8c6552';g.lineWidth=1.5;g.stroke();
  }
  g.restore();
  const [hx,hy]=p.hands[1],{localAim,gunFlip,power}=p;
  // Tuck weapons away while diving, rolling, carrying/being carried or
  // incapacitated. Empty hands here are visual only, never a weapon slot.
  const weapon=building||a.climbing||a.dive||a.roll>0||a.downed||a.carriedBy||a.hp<=0?null:(a.attack>0?a.attackKind:a.weapon);
  if(!weapon){
    rounded(g,hx-6,hy-6,13,13,5,skin,outline);
  }else{
    g.save();g.translate(hx,hy);
    if(weapons[weapon]?.kind==='ranged'){
      g.rotate(localAim);g.scale(1,gunFlip);g.translate(-power*5,0);
      // Grip centered under the fist, with the heel visible below the fingers.
      rounded(g,-5,-4,10,17,2,'#344b58',outline);
      rounded(g,-5,-13,33,10,3,'#526977',outline);
      rounded(g,1,-12,24,3,1,'#8b9da4');
      rounded(g,5,-3,9,8,3,'#344b58',outline);
      rounded(g,7,-2,5,4,1,'#6d8695');
      if(weapon==='rifle'){rounded(g,25,-12,22,8,2,'#526977',outline);rounded(g,45,-10,5,4,1,'#344b58',outline);rounded(g,10,-3,10,15,2,'#344b58',outline);rounded(g,-15,-11,10,8,3,'#344b58',outline);}
    }else if(weapon==='sword'){
      // Pointed blade and a straight thrust, not an angular sweep.
      g.rotate(a.attack>0?localAim:-.85+.36*p.profile);
      g.beginPath();g.moveTo(8,-4.5);g.lineTo(41,-4.5);g.lineTo(48,0);g.lineTo(41,4.5);g.lineTo(8,4.5);g.closePath();
      g.fillStyle='#cfdde0';g.fill();g.strokeStyle=outline;g.lineWidth=1.7;g.stroke();
      rounded(g,13,-3.5,29,2.5,1,'#ffffff');rounded(g,4,-11,5,22,2,'#bd924d',outline);
      rounded(g,-6,-4,12,8,2,'#74503c',outline);
    }else if(weapon==='axe'||weapon==='pickaxe'){
      const d=weapons[weapon],active=d.windup/d.duration;
      // Wind up and retract around the aim direction; align at the hit frame.
      const sweep=p.progress<active?-.65*(1-p.progress/active):.45*(p.progress-active)/(1-active);
      g.rotate(a.attack>0?localAim+sweep:-.85+.36*p.profile);
      rounded(g,-7,-3,43,6,2,'#a87948',outline);
      g.beginPath();
      if(weapon==='axe'){g.moveTo(27,-4);g.lineTo(33,-17);g.lineTo(43,-20);g.lineTo(43,13);g.lineTo(33,10);g.lineTo(27,4);}
      else{g.moveTo(29,-3);g.quadraticCurveTo(32,-15,42,-19);g.lineTo(38,-4);g.lineTo(38,4);g.lineTo(42,19);g.quadraticCurveTo(32,15,29,3);}
      g.closePath();g.fillStyle='#cfdde0';g.fill();g.strokeStyle=outline;g.lineWidth=1.5;g.stroke();
    }else{
      g.translate(8,-2);drawItem(g,weapon);g.translate(-8,2);
    }
    rounded(g,-6,-6,12,12,5,skin,outline);g.restore();
  }
  // Directional guard indicator, tucked between the hands.
  if(a.blocking){
    g.beginPath();g.arc(20,p.bodyY-4,24,-Math.PI*.55,Math.PI*.55);g.strokeStyle='#8cddf6';g.lineWidth=3;g.stroke();
  }
  g.restore();
  if(a.type!=='player'||a.name){
    const y=a.y-(a.crouch||a.dive||a.roll>0||a.downed||a.carriedBy?54:79);
    if(!a.chase){rounded(g,a.x-23,y,46,5,2,'#2037479c');
    rounded(g,a.x-22,y+1,44*a.hp/100,3,1,a.type==='dummy'?'#e1b96b':'#e36c65');}
    if(a.type==='dummy'||a.name){g.fillStyle=a.name?'#f5fff3':'#385360';g.font='bold 10px system-ui';g.textAlign='center';if(a.name){g.lineWidth=3;g.strokeStyle='#263d49';g.strokeText(a.name,a.x,y-4);}g.fillText(a.name??'DUMMY',a.x,y-4);}
  }
}
