import {createGame} from '../engine/simulation.js?v=0.7.0';
import {createCourse} from '../course/course.js?v=0.7.0';
import {createMatch} from '../match/match.js?v=0.7.0';
import {render} from '../render/renderer.js?v=0.7.0';
import {createExplorer,TILE,CAMP} from '../explore/world.js?v=0.7.0';
import {renderExplorer} from '../explore/render.js?v=0.7.0';
// Static previews are rendered using the actual game engines; no copied assets.
const get=id=>document.getElementById(id).getContext('2d');
const explore=createExplorer();explore.player.x+=TILE;explore.player.y+=TILE*.5;explore.player.faceX=0;explore.player.faceY=1;
renderExplorer(get('preview-explore'),explore,{x:CAMP.x-255,y:CAMP.y-119,width:640/1.24,height:260/1.24,scale:1.24});
const course=createCourse();course.world.player.x=365;course.world.player.y=315;course.world.player.ground=false;course.world.player.profile=.9;course.world.player.vy=-200;
const camera={x:0,y:140,width:640/.87,height:260/.87,scale:.87};
render(get('preview-course'),course.world,camera,course.config);
const match=createMatch('crystals',[{name:'Blue'},{name:'Coral'}]);match.world.player.x=394;match.world.player.y=302;match.world.player.ground=false;match.world.player.profile=.9;match.world.contestants[0].x=555;match.world.contestants[0].y=292;
render(get('preview-arcade'),match.world,{...camera,x:200},match.config);
const training=createGame();training.world.player.x=225;training.world.player.aim=0;training.world.player.aiming=true;
render(get('preview-training'),training.world,{...camera,x:0},training.config);
