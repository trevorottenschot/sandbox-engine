import {weapons} from '../data/items.js?v=0.6.1';
// Independent local body transforms. Simulation owns hit timing, poses only visualize it.
const TAU=Math.PI*2;
export function gaitParameters(running){
  const reach=running?17:12,stance=running?.40:.45;
  return {reach,stance,lift:running?7:4.5,cycleDistance:2*reach/stance};
}
export function advanceGait(phase,distance,running){
  return (phase+Math.abs(distance)*TAU/gaitParameters(running).cycleDistance)%TAU;
}
// During stance the planted shoe travels backward exactly as far as the actor
// travels forward. During recovery the shoe lifts, then sweeps forward.
function footfall(phase,g){
  const t=((phase%1)+1)%1;
  if(t<g.stance)return [g.reach*(1-2*t/g.stance),-5];
  const swing=(t-g.stance)/(1-g.stance);
  const ease=swing*swing*(3-2*swing);
  return [g.reach*(2*ease-1),-5-g.lift*Math.sin(Math.PI*swing)];
}
// Local +X points toward the character's face. The eye closest to that
// forward edge turns away from the camera, while the rear/visible eye stays
// broad. Actor mirroring handles both directions without separate poses.
export function eyeGeometry(profile){
  const t=Math.max(0,Math.min(1,profile));
  return [{x:-7+9*t,w:4,h:8,dy:0},{x:8+5*t,w:4-1.8*t,h:8-1.3*t,dy:.65*t}];
}
export function pose(a,time){
  const speed=Math.abs(a.vx);
  const walking=a.ground&&speed>8&&!a.downed&&!a.carriedBy,air=!a.ground;
  let profile=a.type==='dummy'?0:Math.max(0,Math.min(1,a.profile??0));
  let squash=0,stretch=0,shoeTilt=[0,0];
  let headY=-61,bodyY=-29,headX=0,bodyX=0,lean=0,feet=[[-9,-4],[9,-4]],hands=[[-19,-26],[19,-26]],rot=0,pivot=0;
  if(walking){
    const phase=a.walkCycle/TAU,g=gaitParameters(a.run);
    // Facing may be locked to aim/attacks; movement direction is independent.
    const forward=Math.sign(a.vx)*a.face;
    const [rear,lead]=[footfall(phase+.5,g),footfall(phase,g)];
    const bob=Math.sin(phase*TAU)**2*(a.run?2.6:1.8);
    headY-=bob;bodyY-=bob;
    headX=forward*(a.run?6:3.8);bodyX=forward*(a.run?3:2);
    lean=forward*(a.run?.24:.14);
    feet=[[-3+rear[0]*forward,rear[1]],[3+lead[0]*forward,lead[1]]];
    // Opposite hand/foot pairs keep the run cycle readable in both directions.
    hands=[[-16+profile*4-rear[0]*forward*.62,-26-bob+(rear[1]+5)*.8],[16-profile*3-lead[0]*forward*.62,-26-bob+(lead[1]+5)*.8]];
    shoeTilt=[rear[1]<-5?Math.sin((phase+.5)*TAU)*.13*forward:0,lead[1]<-5?Math.sin(phase*TAU)*.13*forward:0];
  }else if(!air){const breath=Math.sin(time*3+a.id.length)*.8;headY+=breath;bodyY+=breath;}
  if(air){
    const rise=Math.max(0,Math.min(1,-a.vy/330)),fall=Math.max(0,Math.min(1,a.vy/360));
    const forward=Math.sign(a.vx||a.face)*a.face;
    // Tuck one knee, trail the other shoe, and reach upward on takeoff.
    // Blend continuously through the apex into the open landing pose.
    headY=-61-2.5*rise;bodyY=-29-1.5*rise;headX=forward*(2+2*rise);bodyX=forward*2;
    lean=forward*(.05+.12*rise-.15*fall);stretch=.045*rise;
    feet=[[-forward*(9+6*rise),-6-4*fall],[forward*(8+5*rise+5*fall),-8-9*rise-2*fall]];
    hands=[[-16-5*fall,-29-13*rise],[15+5*fall,-31-10*rise]];
    shoeTilt=[forward*(.23*rise-.10*fall),-forward*(.16*rise+.12*fall)];
  }
  if(a.ground&&a.landing>0&&!a.crouch){
    // Short impact compression; feet stay planted, weapons keep their anchors.
    squash=Math.min(1,a.landing/.16);
    headY+=5*squash;bodyY+=3*squash;stretch-=.065*squash;
    hands=hands.map(([x,y])=>[x,y+2*squash]);
  }
  if(a.crouch){headX=bodyX=0;headY=-34;bodyY=-18;feet=[[-11,-4],[11,-4]];hands=[[-23,-17],[23,-17]];lean=.08;}
  if(a.blocking){headX=bodyX=0;hands=[[11,bodyY-4],[23,bodyY-12]];lean=-.14;}
  const progress=a.attackDuration?1-a.attack/a.attackDuration:1;
  const power=a.attack>0?Math.sin(Math.PI*Math.min(1,Math.max(0,progress))):0;
  const aim=(a.aiming||a.burst?.id===a.weapon)&&a.aim!==null?a.aim:a.attack>0?a.attackAngle:(a.aim??(a.face===1?0:Math.PI));
  const localAim=a.face===1?aim:Math.PI-aim;
  // Flip just the gun perpendicular to its aim axis when it points behind
  // the body. Body mirroring never turns the grip above the slide.
  const gunFlip=Math.cos(localAim)<-1e-8?-1:1;
  if((a.aiming&&weapons[a.weapon]?.kind==='ranged'||a.attack>0&&weapons[a.attackKind]?.kind==='ranged')&&!a.dive&&a.roll<=0&&a.hitstun<=0){
    // The grip is at the hand center; the slide sits eight units above it.
    // Offset the hand perpendicular to the shot so the muzzle follows the aim line.
    const origin=-(a.crouch?34:64)*.53;
    hands[1]=[19*Math.cos(localAim)-8*gunFlip*Math.sin(localAim),origin+19*Math.sin(localAim)+8*gunFlip*Math.cos(localAim)];
  }
  if(a.attack>0&&weapons[a.attackKind]?.kind==='melee'&&!a.dive&&!a.carriedBy&&!a.downed){
    // Extend exactly along the locked strike ray, reaching maximum extension
    // at the existing combat hit frame, then retract smoothly.
    const d=weapons[a.attackKind],active=d.windup/d.duration;
    const t=Math.max(0,Math.min(1,progress<active?progress/active:(1-progress)/(1-active)));
    const reach=16+(a.attackKind==='sword'?24:18)*(t*t*(3-2*t)),origin=-(a.crouch?34:64)*.53;
    hands[1]=[reach*Math.cos(localAim),origin+reach*Math.sin(localAim)];
    hands[0]=[-19,bodyY];lean=.12*Math.cos(localAim)*t;
  }
  // Carry idle weapons low and forward in a side profile so their grip and
  // blade don't obscure the eyes or mouth. Locked aim/strike anchors above
  // remain exactly aligned with gameplay. Front-facing idle is unchanged.
  if(a.weapon&&a.attack<=0&&!a.aiming&&!a.crouch&&!a.dive&&a.roll<=0&&!a.downed&&!a.carriedBy&&!a.blocking){
    const carryBlend=air?1:profile;
    hands[1]=[hands[1][0]+Math.max(0,19-hands[1][0])*carryBlend,hands[1][1]+Math.max(0,-18-hands[1][1])*carryBlend];
  }
  if(a.aiming&&a.weapon==='grenade'){const origin=-(a.crouch?34:64)*.53;hands[1]=[22*Math.cos(localAim),origin+22*Math.sin(localAim)];}
  if(a.dive){headX=bodyX=0;headY=-48;bodyY=-20;feet=[[-8,2],[8,3]];hands=[[-18,-44],[18,-44]];rot=a.diveDir*Math.PI*.43;pivot=-22;lean=.06;}
  if(a.roll>0){headX=bodyX=0;const phase=1-a.roll/a.rollDuration;headY=-33;bodyY=-17;feet=[[-9,-5],[9,-5]];hands=[[-16,-20],[16,-20]];rot=phase*Math.PI*2*a.rollDir;pivot=-20;}
  if(a.impact>0&&!a.dive&&a.roll<=0){headX=bodyX=0;const n=Math.min(1,a.impact/.28);rot=a.hitDirection*.38*n;pivot=-25;hands=[[-24,-18],[22,-12]];feet=[[-13,-5],[15,-9]];}
  if(a.carriedBy&&a.hp>0){
    headX=bodyX=0;headY=-61;bodyY=-29;lean=0;pivot=-23;
    feet=[[-9,-5],[9,-5]];hands=[[-16,-22],[16,-22]];
    rot=a.downDirection*Math.PI*.5;
  }
  if(a.downed&&a.hp>0){
    // Rotate the body toward the tackle, hold horizontal on the ground,
    // then smoothly rotate upright over the last part of recovery.
    const fall=Math.min(1,a.downElapsed/.18);
    const recovery=a.ground?Math.min(1,a.downTime/.22):1;
    const blend=Math.min(fall,recovery),ease=blend*blend*(3-2*blend);
    headX=bodyX=0;headY=-61;bodyY=-29;lean=0;pivot=-23;
    feet=[[-9,-5],[9,-5]];hands=[[-16,-22],[16,-22]];
    rot=a.downDirection*Math.PI*.5*ease;
  }
  if(a.climbing){const r=Math.sin(a.climbCycle??0);headX=bodyX=lean=0;headY=-61;bodyY=-29;feet=[[-9,-5-5*r],[9,-5+5*r]];hands=[[-15,-40+10*r],[15,-40-10*r]];shoeTilt=[0,0];}
  if(a.dive||a.roll>0||a.downed||a.carriedBy||a.hp<=0){profile=0;shoeTilt=[0,0];squash=0;stretch=0;}
  if(a.hp<=0){headX=bodyX=0;headY=-56;bodyY=-29;rot=-Math.PI/2*a.hitDirection;pivot=-26;}
  return {headX,bodyX,headY,bodyY,lean,feet,hands,rot,pivot,localAim,gunFlip,power,progress,profile,squash,stretch,shoeTilt};
}
