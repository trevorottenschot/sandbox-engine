// Each pose contains independent local transforms, suitable for Canvas or a future renderer.
export function pose(a,time){
  const speed=Math.abs(a.vx),stride=Math.sin(a.walkCycle),lift=Math.cos(a.walkCycle);
  const walking=a.ground&&speed>8,air=!a.ground;
  let headY=-61,bodyY=-29,lean=0,feet=[[-9,-4],[9,-4]],hands=[[-19,-26],[19,-26]],rot=0;
  if(walking){
    const reach=a.run?11:7,bob=Math.abs(lift)*2.4;
    headY-=bob;bodyY-=bob;lean=a.run?.13:.05;
    feet=[[-9+stride*reach,-4-Math.max(0,lift)*8],[9-stride*reach,-4-Math.max(0,-lift)*8]];
    hands=[[-19-stride*5,-26+bob],[19+stride*5,-26-bob]];
  }else if(!air){const breath=Math.sin(time*3+a.id.length)*.8;headY+=breath;bodyY+=breath;}
  if(air){headY=-60;bodyY=-28;lean=a.vy<0?-.10:.11;feet=[[-12,-8],[11,-11]];hands=[[-22,-34],[22,-30]];}
  if(a.crouch){headY=-34;bodyY=-18;feet=[[-11,-4],[11,-4]];hands=[[-23,-17],[23,-17]];lean=.08;}
  if(a.roll>0){const phase=1-a.roll/a.rollDuration;headY=-28;bodyY=-17;feet=[[-9,-6],[9,-6]];hands=[[-16,-20],[16,-20]];rot=phase*Math.PI*2*a.rollDir;}
  if(a.hp<=0){headY=-56;bodyY=-29;rot=-Math.PI/2*a.face;}
  return {headY,bodyY,lean,feet,hands,rot};
}
