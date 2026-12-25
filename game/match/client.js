import {createInputBuffer} from './input-buffer.js?v=0.6.1';
const post=async(url,data)=>{
  const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  const result=await r.json().catch(()=>({error:'LAN host unavailable'}));if(!r.ok)throw new Error(result.error??'Network request failed');return result;
};
export function createLanClient({lobby,snapshot,status,closed}){
  let session=null,stream=null,seq=0,buffer=createInputBuffer(),inFlight=false,active=false,interval=null;
  function path(action){return '/api/rooms/'+session.code+'/'+action;}
  function disconnect(){active=false;stream?.close();stream=null;clearInterval(interval);interval=null;session=null;seq=0;inFlight=false;buffer.clear();}
  async function connect(data){
    disconnect();session=data;lobby(data.lobby,data);const current=data;
    stream=new EventSource(path('events')+'?token='+encodeURIComponent(data.token));
    stream.onopen=()=>{if(session===current)status('Connected to LAN host');};
    stream.onerror=()=>{if(session===current){buffer.clear();status('Connection interrupted — reconnecting');}};
    stream.addEventListener('lobby',e=>{if(session===current)lobby(JSON.parse(e.data),current);});
    stream.addEventListener('snapshot',e=>{if(session!==current)return;active=true;snapshot(JSON.parse(e.data),current);});
    stream.addEventListener('closed',e=>{if(session===current){const message=JSON.parse(e.data).message;disconnect();closed(message);}});
    interval=setInterval(async()=>{
      if(!active||inFlight||session!==current)return;
      inFlight=true;const i=buffer.take();
      try{await post(path('input'),{token:current.token,seq:++seq,input:i});}
      catch(e){if(session===current)status(e.message);}
      finally{if(session===current)inFlight=false;}
    },33);
    return current;
  }
  return {
    get session(){return session;},
    get active(){return active;},
    async available(){if(location.hostname.endsWith('.github.io'))return false;try{return (await (await fetch('/api/status',{cache:'no-store'})).json()).lan===true;}catch{return false;}},
    async host(mode,name,fill){return connect(await post('/api/rooms',{mode,name,fill}));},
    async join(code,name){return connect(await post('/api/rooms/join',{code:code.trim().toUpperCase(),name}));},
    async start(){if(session)await post(path('start'),{token:session.token});},
    send(i){if(active)buffer.push(i);},
    interrupt(){buffer.clear();},
    async leave(){if(session){const u=path('leave'),token=session.token;disconnect();try{await post(u,{token});}catch{}}}
  };
}
