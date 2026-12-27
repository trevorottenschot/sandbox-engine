import {createCourse,stepCourse} from '../course/course.js?v=0.7.0';
import {createMatch,stepMatch,localPerspective,defaultPlayers} from '../match/match.js?v=0.7.0';
import {createLanClient} from '../match/client.js?v=0.7.0';
import {createGame,resetGame,loadLevel,step,STEP} from './simulation.js?v=0.7.0';
import {createCamera,resizeCamera,cameraTarget,cameraTargetY,updateCamera,screenToWorld} from './camera.js?v=0.7.0';
import {createInput} from '../controls/input.js?v=0.7.0';
import {render} from '../render/renderer.js?v=0.7.0';
import {setBuildTarget,setBuildDirection} from '../building/placement.js?v=0.7.0';
import {setupUI} from '../ui/hud.js?v=0.7.0';
const root=document.querySelector('#game'),canvas=document.querySelector('#canvas'),g=canvas.getContext('2d');
// Opt-in desktop layout preview for development and playtesting touch controls.
if(new URLSearchParams(location.search).get('touch')==='1')root.dataset.touchPreview='';
const game=new URLSearchParams(location.search).get('course')==='1'?createCourse():createGame(),camera=createCamera();
const input=createInput(root,canvas,(x,y)=>screenToWorld(camera,canvas,x,y),()=>game.world.player,{active:()=>!!game.world.build,target:pt=>setBuildTarget(game.world,pt),direction:v=>setBuildDirection(game.world,v)});
let paused=false,last=performance.now(),accumulator=0,viewportWidth=0,viewportHeight=0;
let arcadeEvents={},networkStarted=false,networkRound=0,practiceRoster=null;
const lan=createLanClient({
  lobby:(data,session)=>arcadeEvents.lobby?.(data,session),
  snapshot:(packet,session)=>{
    const view=localPerspective(packet.world,session.id);if(!view)return;
    const first=!networkStarted||networkRound!==packet.round;networkRound=packet.round;game.world=view;game.tick=packet.tick;
    if(first){networkStarted=true;input.reset();snapCamera();arcadeEvents.started?.();}
  },
  status:message=>arcadeEvents.status?.(message),
  closed:message=>{networkStarted=false;arcadeEvents.closed?.(message);}
});
function practice(mode,name,count=4){
  practiceRoster=defaultPlayers(count);practiceRoster[0].name=String(name||'You').trim().slice(0,18)||'You';
  Object.assign(game,createMatch(mode,practiceRoster));input.reset();snapCamera();
}
function course(){networkStarted=false;practiceRoster=null;Object.assign(game,createCourse());input.reset();snapCamera();}
function training(){networkStarted=false;practiceRoster=null;Object.assign(game,createGame());input.reset();snapCamera();}
const ui=setupUI(root,game,input,{
  lan,arcadeEvents:events=>{arcadeEvents=events;},practice,training,course,
  pause:v=>{paused=v;accumulator=0;lan.interrupt();},
  reset:()=>{if(lan.session)return;if(game.world.course)Object.assign(game,createCourse());else if(game.world.match)Object.assign(game,createMatch(game.world.match.mode,practiceRoster??defaultPlayers()));else resetGame(game);snapCamera();},
  load:level=>{if(game.world.course)Object.assign(game,createGame({},level));else loadLevel(game,level);snapCamera();}
});
document.querySelector('#game-home').onclick=async()=>{await lan.leave();location.assign('./');};
if(new URLSearchParams(location.search).get('arcade')==='1')document.querySelector('#arcade').click();
function snapCamera(){camera.x=cameraTarget(camera,game.world);camera.y=cameraTargetY(camera,game.world);}
function syncViewport(){
  // Dynamic Safari toolbars and rotation can resize the visible viewport after
  // the initial orientation event. Keep the root and backing store in sync.
  const vv=window.visualViewport;
  const width=Math.round(vv&&Math.abs(vv.scale-1)<.02?vv.width:window.innerWidth);
  const height=Math.round(vv&&Math.abs(vv.scale-1)<.02?vv.height:window.innerHeight);
  if(width>0&&height>0&&(width!==viewportWidth||height!==viewportHeight)){
    if(viewportWidth&&((width>height)!==(viewportWidth>viewportHeight)||Math.abs(width-viewportWidth)>8)){
      input.interrupt();accumulator=0;
    }
    viewportWidth=width;viewportHeight=height;
    root.style.setProperty('--view-width',width+'px');root.style.setProperty('--view-height',height+'px');
  }
  const oldWidth=camera.cssWidth,oldHeight=camera.cssHeight;
  if(resizeCamera(camera,canvas)){
    const rotated=oldWidth>0&&((oldWidth>oldHeight)!==(camera.cssWidth>camera.cssHeight)||Math.abs(camera.cssWidth-oldWidth)>8);
    if(rotated){input.interrupt();accumulator=0;}
    snapCamera();
  }
}
const resize=()=>{syncViewport();render(g,game.world,camera,game.config);};
window.addEventListener('resize',resize);window.visualViewport?.addEventListener('resize',resize);
const rotate=()=>{input.interrupt();accumulator=0;resize();};
window.addEventListener('orientationchange',rotate);
for(const ev of ['blur','pagehide','orientationchange'])window.addEventListener(ev,()=>lan.interrupt());
document.addEventListener('visibilitychange',()=>{if(document.hidden)lan.interrupt();});window.screen?.orientation?.addEventListener?.('change',rotate);
if(typeof ResizeObserver==='function')new ResizeObserver(resize).observe(root);
resize();
function frame(now){
  // A per-frame check catches delayed WebKit layout and backing-store changes
  // even if Safari never produces another resize event.
  syncViewport();
  const dt=Math.min(.1,Math.max(0,(now-last)/1000));last=now;
  if(lan.active){
    lan.send(!paused&&!document.hidden?input.sample():{});updateCamera(camera,game.world,dt);accumulator=0;
  }else if(!paused&&!document.hidden){
    accumulator+=dt;
    while(accumulator>=STEP){const i=input.sample();if(game.world.course){const old=game.world.player;stepCourse(game,i);if(old!==game.world.player)snapCamera();}else if(game.world.match)stepMatch(game,{player:i});else step(game,i);updateCamera(camera,game.world,STEP);accumulator-=STEP;}
  }else accumulator=0;
  render(g,game.world,camera,game.config);ui();requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
