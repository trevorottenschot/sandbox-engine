import {modes,modesList} from '../match/definitions.js?v=0.6.2';
export function setupArcade(root,game,{lan,show,practice,training,course,events}){
  const $=s=>root.querySelector(s);let mode='crystals',available=false,room=null,feedback='',busy=false,signature='';
  const setMessage=s=>{feedback=s;$('#arcade-feedback').textContent=s;};
  for(const m of modesList){
    const b=document.createElement('button'),title=document.createElement('strong'),detail=document.createElement('small');
    b.dataset.mode=m.id;title.textContent=m.name;detail.textContent=m.description;b.append(title,detail);b.setAttribute('aria-pressed',String(m.id===mode));
    b.onclick=()=>{mode=m.id;$('#practice-size').hidden=mode!=='crystals';root.querySelectorAll('#mode-grid button').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.mode===mode)));};$('#mode-grid').append(b);
  }
  function renderLobby(){
    const session=lan.session,joined=!!session;
    $('#arcade-lobby').hidden=!joined;$('#arcade-setup').hidden=joined;
    $('#arcade-host').disabled=!available||busy;$('#arcade-join').disabled=!available||busy;
    $('#room-start').hidden=!session?.host||room?.status==='match';
    $('#room-start').disabled=busy;$('#room-start').textContent=room?.status==='finished'?'Rematch':'Start match';
    if(joined&&room){
      $('#room-title').textContent=(modes[room.mode]?.name??'Arcade')+' — Room '+room.code;
      $('#room-players').replaceChildren();
      for(const p of room.players){
        const row=document.createElement('div');row.textContent=p.name+(p.host?' · Host':'')+(p.connected?' · Connected':' · Connecting');$('#room-players').append(row);
      }
      if(room.fill){const row=document.createElement('div');row.textContent=(4-room.players.length)+' bot slots if unfilled';$('#room-players').append(row);}
    }
  }
  async function attempt(fn){if(busy)return;busy=true;renderLobby();setMessage('Working…');try{await fn();setMessage('');}catch(e){setMessage(e.message);}finally{busy=false;renderLobby();}}
  async function open(){
    show('arcade');renderLobby();
    if(!lan.session){available=await lan.available();$('#lan-hint').textContent=available?'Share this computer’s LAN game address with friends, then share the room code.':'Online practice is available here. Start the LAN server on a computer to host or join with other devices on your Wi-Fi.';renderLobby();}
  }
  $('#arcade-course').onclick=()=>{course();show(null);};
  $('#arcade-practice').onclick=()=>{practice(mode,$('#arcade-name').value,mode==='crystals'?Number($('#practice-count').value):4);show(null);};
  $('#arcade-host').onclick=()=>attempt(()=>lan.host(mode,$('#arcade-name').value,$('#arcade-fill').checked));
  $('#arcade-join').onclick=()=>attempt(()=>lan.join($('#arcade-code').value,$('#arcade-name').value));
  $('#room-start').onclick=()=>attempt(()=>lan.start());
  $('#room-leave').onclick=()=>attempt(async()=>{await lan.leave();room=null;training();show('arcade');});
  $('#arcade-training').onclick=()=>attempt(async()=>{await lan.leave();room=null;training();show(null);});
  $('#arcade-close').onclick=()=>show(null);
  events({
    lobby(data){room=data;renderLobby();},
    status(message){setMessage(message);},
    started(){show(null);},
    closed(message){room=null;training();show('arcade');renderLobby();setMessage(message);}
  });
  const radar=$('#crystal-radar'),marks=new Map();
  function updateRadar(w){
    const m=w.match,active=m.gems[m.crystal.active],list=[w.player,...w.contestants].map(a=>({id:a.id,x:a.x,color:a.matchColor?.[0]??'#fff',kind:a===w.player?'local':'rival'}));
    if(active)list.push({...active,kind:'target'});
    for(const p of m.crystal.spills)list.push({...p,kind:'spill'});
    const keys=new Set(list.map(x=>x.id));
    for(const [id,d] of marks)if(!keys.has(id)){d.remove();marks.delete(id);}
    for(const p of list){
      let d=marks.get(p.id);if(!d){d=document.createElement('i');marks.set(p.id,d);radar.append(d);}
      d.className=p.kind;d.style.left=(p.x/w.level.width*100)+'%';
      if(p.color)d.style.backgroundColor=p.color;
    }
  }
  function update(){
    const w=game.world,m=w.match,box=$('#match-hud');
    box.hidden=!m;root.toggleAttribute('data-match',!!m);root.toggleAttribute('data-race',m?.mode==='race');
    const chase=m?.mode==='crystals';root.toggleAttribute('data-crystals',chase);radar.hidden=!chase;
    if(chase)updateRadar(w);
    if(!m){signature='';return;}
    const title=chase?m.name+' · First to '+modes.crystals.limit:m.name,timer=m.countdown>0?'Starts in '+Math.ceil(m.countdown):m.status==='finished'?'Finished':Math.floor(Math.ceil(m.timeLeft)/60)+':'+String(Math.ceil(m.timeLeft)%60).padStart(2,'0');
    const values=m.mode==='flags'?[['Blue',m.teamScores[0]],['Red',m.teamScores[1]]]:m.entrants.map(e=>[e.name,e.eliminated?'OUT':m.mode==='brawl'?e.lives+' lives':m.mode==='race'?Math.min(100,Math.round(e.progress/modes.race.finish*100))+'%':e.score]);
    const local=m.entrants.find(e=>e.id===w.player.id);
    const result=m.status==='finished'?m.result:local?.eliminated?'Eliminated — waiting for round end':local?.respawn>0?'Respawn in '+Math.ceil(local.respawn):'';
    const sig=JSON.stringify([title,timer,values,result]);if(signature===sig)return;signature=sig;
    $('#match-title').textContent=title;$('#match-timer').textContent=timer;$('#match-result').hidden=!result;$('#match-result').textContent=result;
    $('#match-scores').replaceChildren();for(const [label,score] of values){const span=document.createElement('span');span.textContent=label+' '+score;$('#match-scores').append(span);}
  }
  return {open,update};
}
