import {defaults,tuning} from '../data/config.js';
export function setupUI(root,game,input,actions){
  const $=s=>root.querySelector(s),settings=$('#settings'),sliders=$('#sliders');
  const controls=new Map();
  for(const [key,title,min,max,step] of tuning){
    const label=document.createElement('label'),name=document.createElement('span'),value=document.createElement('output'),slider=document.createElement('input');
    name.textContent=title;slider.type='range';slider.min=min;slider.max=max;slider.step=step;slider.value=game.config[key];slider.setAttribute('aria-label',title);
    value.textContent=slider.value;slider.oninput=()=>{game.config[key]=Number(slider.value);value.textContent=slider.value;};
    label.append(name,value,slider);sliders.append(label);controls.set(key,{slider,value});
  }
  function open(value){settings.hidden=!value;input.pause(value);actions.pause(value);}
  $('#tune').onclick=()=>open(true);$('#close').onclick=()=>open(false);
  $('#reset').onclick=()=>{input.reset();actions.reset();};
  $('#bots').onclick=()=>{game.world.botMode=game.world.botMode==='spar'?'idle':'spar';};
  $('#defaults').onclick=()=>{Object.assign(game.config,defaults);for(const [k,c] of controls){c.slider.value=game.config[k];c.value.textContent=c.slider.value;}};
  return ()=>{
    const w=game.world,p=w.player;
    for(const [k,n] of [['health',p.hp],['stamina',p.stamina]]){
      $('#'+k).style.width='calc('+Math.max(0,n)+'% - '+(n/100*2)+'px)';
      $('#'+k+'-value').textContent=Math.ceil(n)+(k==='health'?' HP':' ST');
    }
    $('#status').textContent=p.hp<=0?'Defeated — reset to retry':w.botMode==='spar'?'Sparring • '+w.bots.filter(b=>b.hp>0).length+' bots':'v0.2.1 • bots idle';
    $('#bots').textContent=w.botMode==='spar'?'Spar: on':'Spar: off';
    $('#bots').setAttribute('aria-pressed',w.botMode==='spar');
    root.querySelectorAll('[data-weapon]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.weapon===p.weapon));
  };
}
