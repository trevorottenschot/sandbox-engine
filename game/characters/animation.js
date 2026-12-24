// Independent local body transforms. Simulation owns hit timing, poses only visualize it.
export function pose(a,time){
  const speed=Math.abs(a.vx),stride=Math.sin(a.walkCycle),lift=Math.cos(a.walkCycle);
  const walking=a.ground&&speed>8,air=!a.ground;
  let headY=-61,bodyY=-29,lean=0,feet=[[-9,-4],[9,-4]],hands=[[-19,-26],[19,-26]],rot=0,pivot=0;
  if(walking){
    const reach=a.run?11:7,bob=Math.abs(lift)*2.4;
    headY-=bob;bodyY-=bob;lean=a.run?.13:.05;
    feet=[[-9+stride*reach,-4-Math.max(0,lift)*8],[9-stride*reach,-4-Math.max(0,-lift)*8]];
    hands=[[-19-stride*5,-26+bob],[19+stride*5,-26-bob]];
  }else if(!air){const breath=Math.sin(time*3+a.id.length)*.8;headY+=breath;bodyY+=breath;}
  if(air){headY=-60;bodyY=-28;lean=a.vy<0?-.10:.11;feet=[[-12,-8],[11,-11]];hands=[[-22,-34],[22,-30]];}
  if(a.crouch){headY=-34;bodyY=-18;feet=[[-11,-4],[11,-4]];hands=[[-23,-17],[23,-17]];lean=.08;}
  if(a.blocking){hands=[[11,bodyY-4],[23,bodyY-12]];lean=-.14;}
  const progress=a.attackDuration?1-a.attack/a.attackDuration:1;
  const power=a.attack>0?Math.sin(Math.PI*Math.min(1,Math.max(0,progress))):0;
  const aim=a.attack>0?a.attackAngle:(a.aim??(a.face===1?0:Math.PI));
  const localAim=a.face===1?aim:Math.PI-aim;
  if(a.attack>0&&a.attackKind==='kick'&&!a.dive){
    feet=[[-18,-9],[12+Math.cos(localAim)*29*power,-13+Math.sin(localAim)*23*power]];
    hands=[[-21,-39],[12,-39]];lean=-.24*power;
  }
  if(a.dive){headY=-48;bodyY=-20;feet=[[-8,2],[8,3]];hands=[[-18,-44],[18,-44]];rot=a.diveDir*Math.PI*.43;pivot=-22;lean=.06;}
  if(a.roll>0){const phase=1-a.roll/a.rollDuration;headY=-33;bodyY=-17;feet=[[-9,-5],[9,-5]];hands=[[-16,-20],[16,-20]];rot=phase*Math.PI*2*a.rollDir;pivot=-20;}
  if(a.impact>0&&!a.dive&&a.roll<=0){const n=Math.min(1,a.impact/.28);rot=a.hitDirection*.38*n;pivot=-25;hands=[[-24,-18],[22,-12]];feet=[[-13,-5],[15,-9]];}
  if(a.hp<=0){headY=-56;bodyY=-29;rot=-Math.PI/2*a.hitDirection;pivot=-26;}
  return {headY,bodyY,lean,feet,hands,rot,pivot,localAim,power,progress};
}
