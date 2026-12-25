import {buildPreview} from '../building/placement.js?v=0.6.0';
import {rounded} from './shapes.js?v=0.6.0';
export function drawStructure(g,b){
  const {x,y,w,h,material,kind}=b,wood=material==='wood';
  const fill=wood?'#bd8b58':'#8a9da5',edge=wood?'#71513d':'#536971',light=wood?'#dfb57f':'#bdc9ce';
  rounded(g,x,y,w,h,3,fill,edge,1.5);
  if(kind==='oneWay'){
    rounded(g,x+2,y+2,w-4,5,2,light);
    // Support marks are visual; the top is the one-way collision surface.
    for(let px=x+10;px<x+w-4;px+=18)rounded(g,px,y+8,7,5,1,edge);
  }else{
    for(let py=y+16;py<y+h;py+=16){
      g.strokeStyle=edge;g.lineWidth=1.2;g.beginPath();g.moveTo(x+1,py);g.lineTo(x+w-1,py);g.stroke();
      if(!wood){const px=x+((py-y)%32===0?12:21);g.beginPath();g.moveTo(px,py-15);g.lineTo(px,py);g.stroke();}
    }
    rounded(g,x+3,y+3,4,h-6,2,light);
  }
}
export function drawBuildPreview(g,w){
  const preview=buildPreview(w),b=preview?.piece;if(!b)return;
  g.save();g.globalAlpha=.48;drawStructure(g,b);g.globalAlpha=1;
  g.strokeStyle=preview.ok?'#277e55':'#bc3f3c';g.lineWidth=2.5;g.setLineDash([5,3]);
  g.strokeRect(b.x,b.y,b.w,b.h);g.setLineDash([]);
  g.fillStyle=preview.ok?'#d6f5ce':'#ffdddd';g.strokeStyle=preview.ok?'#277e55':'#bc3f3c';
  g.textAlign='center';g.font='700 10px system-ui';const label=preview.ok?'PLACE':preview.reason.toUpperCase();
  g.lineWidth=3;g.strokeText(label,b.x+b.w/2,b.y-5);g.fillText(label,b.x+b.w/2,b.y-5);
  g.restore();
}
