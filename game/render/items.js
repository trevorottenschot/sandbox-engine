import {rounded,ellipse} from './shapes.js?v=0.6.1';
const line='#283c49';
export function drawItem(g,id){
  // Small original item silhouettes, centered on the local origin.
  if(id==='sword'){
    rounded(g,-13,-3,27,6,2,'#dcebed',line,1.2);rounded(g,-9,-8,4,16,1,'#d6ad61',line,1);rounded(g,-19,-3,10,6,2,'#80553e',line,1);
  }else if(id==='pistol'||id==='rifle'){
    rounded(g,-14,-7,id==='rifle'?35:27,8,2,'#617b89',line,1.2);rounded(g,-10,1,8,10,2,'#405665',line,1.2);
    if(id==='rifle'){rounded(g,18,-5,9,4,1,'#344c5b',line,1);rounded(g,3,0,7,10,1,'#344c5b',line,1);}
  }else if(id==='axe'||id==='pickaxe'){
    g.save();g.rotate(-.65);rounded(g,-3,-1,6,25,2,'#a87948',line,1.2);
    if(id==='axe'){g.beginPath();g.moveTo(-3,-9);g.lineTo(12,-13);g.lineTo(17,-2);g.lineTo(12,8);g.lineTo(-3,4);g.closePath();g.fillStyle='#d2dfe1';g.fill();g.strokeStyle=line;g.lineWidth=1.3;g.stroke();}
    else{g.beginPath();g.moveTo(-15,2);g.quadraticCurveTo(-7,-15,0,-10);g.quadraticCurveTo(8,-15,15,2);g.lineTo(6,-4);g.lineTo(-6,-4);g.closePath();g.fillStyle='#c9d5d7';g.fill();g.strokeStyle=line;g.lineWidth=1.3;g.stroke();}
    g.restore();
  }else if(id==='grenade'){
    ellipse(g,0,0,8,9,'#617d54');g.strokeStyle=line;g.lineWidth=1.5;g.stroke();rounded(g,-4,-12,8,5,1,'#9db4b6',line,1);rounded(g,5,-8,3,11,1,'#d4bf75',line,1);
  }else if(id==='potion'){
    rounded(g,-8,-7,16,18,5,'#ef857c',line,1.4);rounded(g,-4,-13,8,6,2,'#dbb68b',line,1.2);g.fillStyle='#fff8e9';g.fillRect(-5,0,10,3);g.fillRect(-1.5,-3.5,3,10);
  }else if(id==='wood'){
    for(const offset of [-6,5]){rounded(g,-12,offset,24,9,4,'#9f7049',line,1.3);ellipse(g,9,offset+4,4,4,'#d8b786');}
  }else if(id==='stone'){
    g.beginPath();g.moveTo(-12,5);g.lineTo(-9,-6);g.lineTo(2,-11);g.lineTo(12,-4);g.lineTo(14,6);g.lineTo(3,11);g.closePath();g.fillStyle='#889da4';g.fill();g.strokeStyle=line;g.lineWidth=1.5;g.stroke();
  }else if(id.endsWith('_platform')||id.endsWith('_wall')){
    const wood=id.startsWith('wood'),wall=id.endsWith('_wall');
    const w=wall?14:26,h=wall?26:8;
    rounded(g,-w/2,-h/2,w,h,2,wood?'#bd8b58':'#8a9da5',line,1.2);
    for(let y=-h/2+6;y<h/2;y+=6){g.strokeStyle=line;g.lineWidth=1;g.beginPath();g.moveTo(-w/2,y);g.lineTo(w/2,y);g.stroke();}
  }else if(id==='ammo'){
    for(const x of [-7,0,7]){rounded(g,x-3,-8,6,17,2,'#e5c46d',line,1);rounded(g,x-2,-10,4,6,1,'#d9dce0',line,1);}
  }
}
