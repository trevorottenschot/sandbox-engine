import {setupArcade} from './arcade.js?v=0.7.0';
import {setupLevelUI} from './levels.js?v=0.7.0';
import {setupCrafting} from './crafting.js?v=0.7.0';
import {beginBuild,cancelBuild} from '../building/placement.js?v=0.7.0';
import {setupInventory} from './inventory.js?v=0.7.0';
import {items,releaseAim} from '../data/items.js?v=0.7.0';
import {defaults,tuning} from '../data/config.js?v=0.7.0';
import {spawnOptions,spawnEntity,clearSpawned,restoreTraining} from '../world/spawn.js?v=0.7.0';
export function setupUI(root,game,input,actions){
  const $=s=>root.querySelector(s),settings=$('#settings'),sliders=$('#sliders'),spawnPanel=$('#spawn-panel'),inventoryPanel=$('#inventory-panel'),craftPanel=$('#craft-panel'),mapsPanel=$('#maps-panel'),editorPanel=$('#level-editor'),arcadePanel=$('#arcade-panel');
  const inventory=setupInventory(root,game);
  function stopBuild(){cancelBuild(game.world);input.interrupt();}
  const crafting=setupCrafting(root,game,{
    select:id=>{panel(null);beginBuild(game.world,id);crafting.update();},
    place:()=>input.requestPlace(),cancel:()=>{stopBuild();crafting.update();}
  });
  const controls=new Map();
  for(const [key,title,min,max,step] of tuning){
    const label=document.createElement('label'),name=document.createElement('span'),value=document.createElement('output'),slider=document.createElement('input');
    name.textContent=title;slider.type='range';slider.min=min;slider.max=max;slider.step=step;slider.value=game.config[key];slider.setAttribute('aria-label',title);
    value.textContent=slider.value;slider.oninput=()=>{game.config[key]=Number(slider.value);value.textContent=slider.value;};
    label.append(name,value,slider);sliders.append(label);controls.set(key,{slider,value});
  }
  function panel(which){stopBuild();arcadePanel.hidden=which!=='arcade';mapsPanel.hidden=which!=='maps';editorPanel.hidden=which!=='editor';craftPanel.hidden=which!=='craft';settings.hidden=which!=='tune';spawnPanel.hidden=which!=='spawn';inventoryPanel.hidden=which!=='inventory';inventory.clear();input.pause(!!which);actions.pause(!!which);inventory.update();crafting.update();}
  const levels=setupLevelUI(root,game,{show:panel,play:level=>{panel(null);input.reset();actions.load(level);}});
  const arcade=setupArcade(root,game,{lan:actions.lan,show:panel,practice:actions.practice,training:actions.training,course:actions.course,events:actions.arcadeEvents});
  $('#arcade').onclick=arcade.open;
  $('#maps').onclick=levels.openMaps;$('#maps-close').onclick=()=>panel(null);
  $('#tune').onclick=()=>panel('tune');$('#close').onclick=()=>panel(null);
  $('#bag').onclick=()=>panel('inventory');$('#inventory-close').onclick=()=>panel(null);
  $('#craft').onclick=()=>panel('craft');$('#craft-close').onclick=()=>panel(null);
  window.addEventListener('keydown',e=>{
    if(e.repeat||e.target.matches?.('input,textarea,select'))return;
    if(!arcadePanel.hidden){if(e.code==='Escape')panel(null);return;}
    if(game.world.match||game.world.course)return;
    if(!editorPanel.hidden){if(e.code==='Escape')levels.openMaps();return;}
    if(!mapsPanel.hidden){if(e.code==='Escape')panel(null);return;}
    if(e.code==='KeyI'&&settings.hidden&&spawnPanel.hidden&&craftPanel.hidden){e.preventDefault();panel(inventoryPanel.hidden?'inventory':null);}
    else if(e.code==='KeyB'&&settings.hidden&&spawnPanel.hidden&&inventoryPanel.hidden){e.preventDefault();panel(craftPanel.hidden?'craft':null);}
    else if(e.code==='Escape'){if(game.world.build){stopBuild();crafting.update();}else if(!settings.hidden||!spawnPanel.hidden||!inventoryPanel.hidden||!craftPanel.hidden)panel(null);}
    else if(e.code==='Enter'&&game.world.build){e.preventDefault();input.requestPlace();}
  });
  $('#spawn').onclick=()=>panel('spawn');$('#spawn-close').onclick=()=>panel(null);
  $('#reset').onclick=()=>{panel(null);input.reset();actions.reset();};
  $('#bots').onclick=()=>{game.world.botMode=game.world.botMode==='spar'?'idle':'spar';};
  $('#defaults').onclick=()=>{Object.assign(game.config,defaults);for(const [k,c] of controls){c.slider.value=game.config[k];c.value.textContent=c.slider.value;}};
  for(const option of spawnOptions){
    const b=document.createElement('button'),name=document.createElement('strong'),detail=document.createElement('small');
    name.textContent=option.label;detail.textContent=option.detail;b.append(name,detail);
    b.onclick=()=>{$('#spawn-feedback').textContent=spawnEntity(game.world,option.id).message;};
    $('#spawn-grid').append(b);
  }
  $('#heal').onclick=()=>{restoreTraining(game.world);$('#spawn-feedback').textContent='Actors restored';};
  $('#clear-spawned').onclick=()=>{clearSpawned(game.world);$('#spawn-feedback').textContent='Spawned objects removed';};
  return ()=>{
    levels.draw();arcade.update();const w=game.world,p=w.player,c=w.course;
    root.toggleAttribute('data-course',!!c);
    $('#course-hud').hidden=!c;
    if(c){
      $('#course-stats').textContent='◆ '+c.collected+'/'+c.gems.length+'  ·  Bonus '+c.bonus+'  ·  Stomps '+c.stomps+'/'+c.enemies.length+'  ·  Retries '+c.falls;
      $('#course-message').textContent=c.messageTime>0?c.message:'Checkpoint '+(c.checkpoint+1)+'/'+c.checkpoints.length+' · '+Math.floor(c.elapsed)+'s';
      $('#course-progress i').style.width=Math.min(100,p.x/c.finish.x*100)+'%';
    }
    for(const id of ['bots','tune','spawn','craft','maps','bag'])$('#'+id).hidden=!!(w.match||w.course);
    $('#reset').hidden=!!actions.lan.session;input.syncSelection(p,actions.lan.active);inventory.update();crafting.update();
    for(const [k,n] of [['health',p.hp],['stamina',p.stamina]]){
      $('#'+k).style.width='calc('+Math.max(0,n)+'% - '+(n/100*2)+'px)';
      $('#'+k+'-value').textContent=Math.ceil(n)+(k==='health'?' HP':' ST');
    }
    $('#status').textContent=w.match?'v0.7.0 · '+w.player.name:p.hp<=0?'Defeated — reset to retry':w.botMode==='spar'?'Sparring • '+w.bots.filter(b=>b.hp>0).length+' bots':'v0.7.0 · '+(w.level.name??'Training Grounds');
    $('#bots').textContent=w.botMode==='spar'?'Spar: on':'Spar: off';$('#bots').setAttribute('aria-pressed',w.botMode==='spar');
    $('[data-action=dive]').textContent=(w.course||w.match?.mode==='crystals')?(!p.ground?'SLAM':p.crouch?'ROLL':'BURST'):p.crouch&&p.ground?'ROLL':'DIVE';
    const firearm=items[p.weapon]?.kind==='ranged',activeTouchAim=firearm&&input.touchAiming()&&p.aiming&&!w.build;
    $('#gun-actions').hidden=!activeTouchAim;
    $('#aim-stick span').textContent=w.build?'TARGET':firearm?(p.aiming?'AIMING':'AIM'):releaseAim(p.weapon)?(p.aiming?'RELEASE':'THROW'):items[p.weapon]?.kind==='consumable'?'HEAL':items[p.weapon]?.kind==='melee'?'ATTACK':'USE';
    $('#move-stick span').textContent=p.blocking&&!w.course&&w.match?.mode!=='crystals'?'GUARD':'MOVE';

  };
}
