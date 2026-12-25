import {createGame,resetGame,loadLevel,step,STEP} from './simulation.js?v=0.5.0';
import {createCamera,resizeCamera,cameraTarget,cameraTargetY,updateCamera,screenToWorld} from './camera.js?v=0.5.0';
import {createInput} from '../controls/input.js?v=0.5.0';
import {render} from '../render/renderer.js?v=0.5.0';
import {setBuildTarget,setBuildDirection} from '../building/placement.js?v=0.5.0';
import {setupUI} from '../ui/hud.js?v=0.5.0';
const root=document.querySelector('#game'),canvas=document.querySelector('#canvas'),g=canvas.getContext('2d');
// Opt-in desktop layout preview for development and playtesting touch controls.
if(new URLSearchParams(location.search).get('touch')==='1')root.dataset.touchPreview='';
const game=createGame(),camera=createCamera();
const input=createInput(root,canvas,(x,y)=>screenToWorld(camera,canvas,x,y),()=>game.world.player,{active:()=>!!game.world.build,target:pt=>setBuildTarget(game.world,pt),direction:v=>setBuildDirection(game.world,v)});
let paused=false,last=performance.now(),accumulator=0,viewportWidth=0,viewportHeight=0;
const ui=setupUI(root,game,input,{pause:v=>{paused=v;accumulator=0;},reset:()=>{resetGame(game);snapCamera();},load:level=>{loadLevel(game,level);snapCamera();}});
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
window.addEventListener('orientationchange',rotate);window.screen?.orientation?.addEventListener?.('change',rotate);
if(typeof ResizeObserver==='function')new ResizeObserver(resize).observe(root);
resize();
function frame(now){
  // A per-frame check catches delayed WebKit layout and backing-store changes
  // even if Safari never produces another resize event.
  syncViewport();
  const dt=Math.min(.1,Math.max(0,(now-last)/1000));last=now;
  if(!paused&&!document.hidden){
    accumulator+=dt;
    while(accumulator>=STEP){step(game,input.sample());updateCamera(camera,game.world,STEP);accumulator-=STEP;}
  }else accumulator=0;
  render(g,game.world,camera,game.config);ui();requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
