import {createGame,resetGame,step,STEP} from './simulation.js';
import {createCamera,resizeCamera,updateCamera,screenToWorld} from './camera.js';
import {createInput} from '../controls/input.js';
import {render} from '../render/renderer.js';
import {setupUI} from '../ui/hud.js';
const root=document.querySelector('#game'),canvas=document.querySelector('#canvas'),g=canvas.getContext('2d');
const game=createGame(),camera=createCamera();
const input=createInput(root,canvas,(x,y)=>screenToWorld(camera,canvas,x,y),()=>game.world.player);
let paused=false,last=performance.now(),accumulator=0;
const ui=setupUI(root,game,input,{pause:v=>{paused=v;accumulator=0;},reset:()=>{resetGame(game);camera.x=0;}});
const resize=()=>{resizeCamera(camera,canvas);render(g,game.world,camera);};
window.addEventListener('resize',resize);window.visualViewport?.addEventListener('resize',resize);resize();
function frame(now){
  const dt=Math.min(.1,Math.max(0,(now-last)/1000));last=now;
  if(!paused&&!document.hidden){
    accumulator+=dt;
    while(accumulator>=STEP){step(game,input.sample());updateCamera(camera,game.world,STEP);accumulator-=STEP;}
  }else accumulator=0;
  render(g,game.world,camera);ui();requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
