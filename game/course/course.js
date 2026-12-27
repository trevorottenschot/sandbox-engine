import {courseLevel,courseData} from './level.js?v=0.6.2';
import {createGame,step,STEP} from '../engine/simulation.js?v=0.6.2';
import {modes} from '../match/definitions.js?v=0.6.2';
import {chaseCommand} from '../match/crystals.js?v=0.6.2';
import {createActor,heightOf} from '../characters/actor.js?v=0.6.2';
import {syncEquipment} from '../items/inventory.js?v=0.6.2';

const fresh=x=>JSON.parse(JSON.stringify(x));
function makePlayer(pos){
  const a=createActor('player',pos.x,pos.y,'player');
  a.inventory.slots.fill(null);syncEquipment(a,true);a.chase=true;
  return a;
}
export function createCourse(){
  const g=createGame(modes.crystals.movement,courseLevel),w=g.world;
  w.player=makePlayer(courseLevel.spawn);
  w.player.groundId='west-bank';
  w.course={...fresh(courseData),checkpoint:0,collected:0,bonus:0,stomps:0,falls:0,elapsed:0,finished:false,invulnerable:0,
    message:'Reach the finish. Try every obstacle!',messageTime:4,activated:[],broken:[]};
  return g;
}
function message(c,text,time=2){c.message=text;c.messageTime=time;}
function effect(w,x,y,label,color='#fff3ae'){
  w.effects.push({kind:'text',x,y,label,color,t:.75,max:.75});
}
function launch(a,velocity){
  a.vy=-velocity;a.ground=false;a.groundId=null;a.coyote=0;a.dive=false;a.roll=0;a.crystalSlam=false;
}
function respawn(w,reason){
  const c=w.course,p=c.checkpoints[c.checkpoint],a=makePlayer(p);
  a.groundId=w.platforms.find(s=>s.y===p.y&&p.x>=s.x&&p.x<=s.x+s.w)?.id??null;
  w.player=a;c.falls++;c.invulnerable=1;message(c,reason+' · checkpoint restored',3);
}
export function stepCourse(game,input={},dt=STEP){
  const w=game.world,c=w.course,a=w.player;
  if(!c||c.finished)return;
  c.elapsed+=dt;c.messageTime=Math.max(0,c.messageTime-dt);c.invulnerable=Math.max(0,c.invulnerable-dt);
  const prev={x:a.x,y:a.y,h:heightOf(a),vy:a.vy,ground:a.ground};
  const command=chaseCommand(a,input);
  const slam=!!a.crystalSlam;
  step(game,command,dt);
  if(a.y>w.level.height+45){respawn(w,'Fell');return;}
  // All checkpoints retain collected gems, broken blocks and defeated buds.
  for(let i=c.checkpoint+1;i<c.checkpoints.length;i++){
    const p=c.checkpoints[i];
    if(a.ground&&Math.abs(a.x-p.x)<46&&Math.abs(a.y-p.y)<8){c.checkpoint=i;message(c,'Checkpoint saved');effect(w,p.x,p.y-85,'SAVED');}
  }
  for(const b of c.enemies){
    if(b.defeated)continue;
    b.x+=b.vx*dt;
    if(b.x>b.max){b.x=b.max;b.vx=-Math.abs(b.vx);}
    if(b.x<b.min){b.x=b.min;b.vx=Math.abs(b.vx);}
    const head=b.y-32,close=Math.abs(a.x-b.x)<29;
    if(close&&!prev.ground&&!a.dive&&a.roll<=0&&prev.y<=head+5&&a.y>=head-1&&a.vy>=0&&(prev.vy>30||slam)){
      b.defeated=true;c.stomps++;a.y=Math.min(a.y,head);launch(a,slam?560:465);effect(w,b.x,head-18,'BOUNCE!','#ddfff3');message(c,'Nice stomp!');continue;
    }
    if(close&&a.y>head+4&&a.y-heightOf(a)<b.y-3&&c.invulnerable<=0){
      respawn(w,'Bumped by a bud');return;
    }
  }
  // The rising head must actually hit the underside of a designated block.
  for(const id of c.bumpBlocks){
    if(c.activated.includes(id))continue;
    const b=w.platforms.find(p=>p.id===id);if(!b)continue;
    const bottom=b.y+b.h;
    if(!prev.ground&&prev.y-prev.h>=bottom-.08&&Math.abs(a.y-heightOf(a)-bottom)<1&&a.vy===0&&a.x+15>b.x&&a.x-15<b.x+b.w&&prev.vy<0){
      c.activated.push(id);c.bonus++;effect(w,b.x+b.w/2,b.y-18,'+1 BONUS');message(c,'Bonus block activated');
    }
  }
  if(slam&&a.ground&&c.breakBlocks.includes(a.groundId)){
    const id=a.groundId;c.broken.push(id);w.platforms=w.platforms.filter(p=>p.id!==id);
    effect(w,a.x,a.y-14,'CRACK!');a.ground=false;a.groundId=null;a.coyote=0;a.vy=220;a.crystalSlam=false;message(c,'Slam block broken');
  }
  for(const s of c.springs){
    if(a.ground&&Math.abs(a.y-s.y)<1&&Math.abs(a.x-s.x)<s.w/2){
      launch(a,s.power);effect(w,s.x,s.y-20,'BOOST!','#d6fff2');message(c,'Spring launch');
    }
  }
  for(const gem of c.gems){
    if(gem.collected)continue;
    if(Math.abs(a.x-gem.x)<32&&gem.y>=a.y-heightOf(a)-13&&gem.y<=a.y+13){
      gem.collected=true;c.collected++;effect(w,gem.x,gem.y-13,'+1');
    }
  }
  if(a.ground)a.crystalSlam=false;
  if(a.ground&&a.x>=c.finish.x&&Math.abs(a.y-c.finish.y)<10){
    c.finished=true;a.vx=a.vy=0;message(c,'Trail complete! Reset to run it again.',Infinity);
  }
}
