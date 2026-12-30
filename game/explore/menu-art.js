import {rounded,ellipse} from '../render/shapes.js?v=0.7.0';
const line='#243e39';
function poly(g,pts,fill,stroke=line,width=1.5){
  g.beginPath();g.moveTo(...pts[0]);for(const p of pts.slice(1))g.lineTo(...p);g.closePath();g.fillStyle=fill;g.fill();g.strokeStyle=stroke;g.lineWidth=width;g.stroke();
}
export function itemIcon(id,size=96){
  const c=document.createElement('canvas');c.width=c.height=size;c.className='item-icon';c.setAttribute('aria-hidden','true');
  const g=c.getContext('2d');g.scale(size/64,size/64);g.lineJoin='round';g.lineCap='round';
  const r=(x,y,w,h,rr,fill)=>rounded(g,x,y,w,h,rr,fill,line,1.6);
  const log=(x,y)=>{
    g.save();g.translate(x,y);g.rotate(-.46);r(-14,-7,31,15,5,'#a7794d');ellipse(g,15,0,5,6,'#e6b878');ellipse(g,15,0,2.8,3.4,'#be8f5d');g.strokeStyle='#765337';g.lineWidth=1.5;g.beginPath();g.moveTo(-8,-2);g.lineTo(7,-2);g.stroke();g.restore();
  };
  const stone=(x,y,color='#aebcb3')=>{g.save();g.translate(x,y);poly(g,[[-15,6],[-12,-8],[1,-13],[13,-5],[16,6],[5,13],[-9,12]],color);poly(g,[[-12,-8],[1,-13],[8,-4],[-6,3],[-15,6]],'#d1d9c6',color,1);g.restore();};
  const gem=(x,y,sz=1)=>{g.save();g.translate(x,y);g.scale(sz,sz);poly(g,[[-14,-5],[-7,-13],[7,-13],[14,-5],[0,15]],'#75d7cc');poly(g,[[-14,-5],[-5,-5],[0,15]],'#379b9b');poly(g,[[-5,-5],[0,-13],[7,-13],[14,-5]],'#c6fff0');g.restore();};
  if(id==='wood'){log(24,39);log(36,25);}
  else if(id==='stone'){stone(25,37);stone(41,25,'#95a69f');}
  else if(id==='ore'){stone(30,33,'#a27965');for(const [x,y] of [[24,24],[35,31],[20,38],[40,38]])r(x-3,y-3,7,6,2,'#dc9e68');}
  else if(id==='gems'){gem(25,35,.95);gem(43,24,.75);}
  else if(id==='coins'){for(const [x,y] of [[24,41],[34,34],[40,24]]){ellipse(g,x,y,12,12,line);ellipse(g,x,y-1,10,10,'#e4bb55');ellipse(g,x,y-1,7,7,'#f5d981');ellipse(g,x,y-1,3,5,'#d2a047');}}
  else if(id==='berries'){for(const [x,y] of [[24,35],[38,32],[34,45]]){ellipse(g,x,y,10,10,line);ellipse(g,x,y,8,8,'#c96975');ellipse(g,x-3,y-3,3,3,'#f5b2b0');}poly(g,[[31,27],[20,17],[36,19],[42,12],[43,23]],'#74ad6b');}
  else if(id==='starterBlade'||id==='copperBlade'||id==='stonePick'||id==='copperPick'){
    g.save();g.translate(32,33);g.rotate(-Math.PI/4);r(-24,-3,42,6,3,'#a77a4e');
    if(id.endsWith('Blade')){poly(g,[[-9,-7],[18,-7],[27,0],[18,7],[-9,7]],id==='copperBlade'?'#dda273':'#c9d6c8');r(-13,-12,6,24,2,'#b59061');}
    else{g.beginPath();g.moveTo(14,-18);g.quadraticCurveTo(29,0,14,18);g.strokeStyle=line;g.lineWidth=10;g.stroke();g.strokeStyle=id==='copperPick'?'#dda273':'#b8c7bf';g.lineWidth=7;g.stroke();}
    g.restore();
  }
  else if(id==='hideVest'){poly(g,[[20,12],[32,20],[44,12],[52,22],[46,34],[42,30],[42,53],[22,53],[22,30],[18,34],[12,22]],'#ad8b60');r(23,37,18,7,2,'#755b43');r(30,37,5,7,1,'#e4c38a');}
  else if(id==='copperHelmet'){r(12,15,40,31,12,'#c39570');r(8,35,48,9,3,'#936c50');r(19,19,26,6,3,'#f0c6a0');}
  else if(id==='trailShoes'){for(const x of [15,33]){r(x,19,13,26,4,'#ad7d50');r(x-4,37,23,12,4,'#c99460');r(x-4,45,23,5,2,'#6e533d');}}
  else if(id==='workGloves'){for(const x of [13,35]){r(x,28,16,23,5,'#a37952');r(x+3,18,12,20,5,'#c39365');r(x-4,28,8,12,4,'#b78b60');r(x,46,16,6,2,'#705940');}}
  else if(id==='gemPendant'){g.beginPath();g.moveTo(14,10);g.quadraticCurveTo(10,37,32,39);g.quadraticCurveTo(53,37,50,10);g.strokeStyle='#ddc079';g.lineWidth=4;g.stroke();gem(32,42,.86);}
  else if(id==='heartyMeal'){r(23,12,18,9,2,'#b18a57');poly(g,[[25,21],[39,21],[39,28],[48,37],[45,51],[19,51],[16,37],[25,28]],'#d8e5cb');r(21,35,22,13,4,'#c7697e');r(23,29,4,8,2,'#f8f2db');}
  else {g.strokeStyle='#839b8a';g.lineWidth=2;g.setLineDash([3,4]);g.strokeRect(15,15,34,34);}
  return c;
}
