// Zero-dependency, host-authoritative LAN arcade server. Do not expose this
// unauthenticated local game server to the public internet.
import http from 'node:http';
import {randomBytes,randomUUID} from 'node:crypto';
import {readFile,stat} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {networkInterfaces} from 'node:os';
import {modes} from '../game/match/definitions.js?v=0.7.0';
import {createMatch,stepMatch} from '../game/match/match.js?v=0.7.0';
import {createInputBuffer} from '../game/match/input-buffer.js?v=0.7.0';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const MAX_ROOMS=12, MAX_BODY=4096, ALPHABET='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8'};
const error=(status,message)=>Object.assign(new Error(message),{status});
function json(res,status,data){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data));}
async function body(req){
  if(!String(req.headers['content-type']??'').startsWith('application/json'))throw error(415,'JSON required');
  let length=0,parts=[];
  for await(const chunk of req){length+=chunk.length;if(length>MAX_BODY)throw error(413,'Request too large');parts.push(chunk);}
  try{const data=JSON.parse(Buffer.concat(parts));if(!data||typeof data!=='object'||Array.isArray(data))throw Error();return data;}catch{throw error(400,'Invalid request');}
}
const name=(value,fallback)=>String(typeof value==='string'?value:fallback).trim().slice(0,18)||fallback;
const contestantId=i=>i===0?'player':'p'+(i+1);
function lobby(room){return {code:room.code,mode:room.mode,fill:room.fill,status:room.game?(room.game.world.match.status==='finished'?'finished':'match'):'lobby',players:room.members.map((p,i)=>({id:contestantId(i),name:p.name,host:i===0,connected:p.streams.size>0})),max:4};}
function memberFor(room,token){const m=room.members.find(p=>!p.departed&&p.token===token);if(!m)throw error(403,'Invalid room token');return m;}
function tell(m,event,data){
  const packet='event: '+event+'\ndata: '+JSON.stringify(data)+'\n\n';
  for(const res of m.streams){if(res.destroyed||res.writableEnded){m.streams.delete(res);continue;}
    // Don't build a queue of stale snapshots on an overloaded connection.
    if(res.writableLength>256*1024){res.destroy();m.streams.delete(res);continue;}res.write(packet);}
}
function broadcastLobby(room){for(const m of room.members)tell(m,'lobby',lobby(room));}
export function createLanServer(){
  const rooms=new Map();
  let last=performance.now(),acc=0,frame=0;
  const timer=setInterval(()=>{
    const now=performance.now();acc+=Math.min(100,Math.max(0,now-last))/1000;last=now;
    while(acc>=1/60){
      for(const room of rooms.values()){
        if(!room.game)continue;
        const inputs={};
        for(const [i,m] of room.members.entries()){
          if(now-m.lastInput>650)m.input.clear();
          inputs[contestantId(i)]=m.input.take();
        }
        const before=room.game.world.match.status;stepMatch(room.game,inputs,1/60);
        if(before!=='finished'&&room.game.world.match.status==='finished')broadcastLobby(room);
      }
      acc-=1/60;frame++;
      if(frame%2===0)for(const room of rooms.values())if(room.game){
        // One full JSON snapshot; 30 Hz. Only the host simulates collision,
        // objectives, ammo, damage, and scoring. Clients submit input only.
        const snapshot={round:room.round,tick:room.game.tick,world:room.game.world};
        for(const m of room.members)tell(m,'snapshot',snapshot);
      }
    }
    // Keep lobby-only streams alive and discard abandoned rooms.
    if(frame%120<3)for(const [code,room] of rooms){
      if(room.members.every(m=>m.streams.size===0)&&now-room.touched>10*60*1000){rooms.delete(code);continue;}
      if(!room.game)broadcastLobby(room);
    }
  },16);timer.unref();
  const server=http.createServer(async(req,res)=>{
    try{
      const u=new URL(req.url,'http://lan.local'),p=u.pathname;
      if(p.startsWith('/api/')){
        // No cross-origin requests or permissive CORS: clients must visit the
        // LAN server's own webpage (not the HTTPS GitHub Pages URL).
        if(req.headers['sec-fetch-site']==='cross-site')throw error(403,'Open the LAN host address directly');
        if(p==='/api/status'&&req.method==='GET')return json(res,200,{lan:true});
        if(p==='/api/rooms'&&req.method==='POST'){
          const b=await body(req);if(!Object.hasOwn(modes,b.mode))throw error(400,'Unknown mode');if(rooms.size>=MAX_ROOMS)throw error(429,'Room limit reached');
          let code;do{code=Array.from(randomBytes(5),v=>ALPHABET[v%ALPHABET.length]).join('');}while(rooms.has(code));
          const m={token:randomUUID(),name:name(b.name,'Host'),streams:new Set(),input:createInputBuffer(),lastInput:0,seq:-1};
          const room={code,mode:b.mode,fill:b.fill!==false,members:[m],game:null,round:0,touched:performance.now()};rooms.set(code,room);
          return json(res,201,{code,token:m.token,id:'player',host:true,lobby:lobby(room)});
        }
        if(p==='/api/rooms/join'&&req.method==='POST'){
          const b=await body(req),room=rooms.get(String(b.code??'').toUpperCase());
          if(!room)throw error(404,'Room not found');if(room.game)throw error(409,'Match already started');const vacant=room.members.findIndex(p=>p.departed);if(room.members.length>=4&&vacant<0)throw error(409,'Room is full');
          const i=vacant>=0?vacant:room.members.length,m={token:randomUUID(),name:name(b.name,'Player '+(i+1)),streams:new Set(),input:createInputBuffer(),lastInput:0,seq:-1};
          if(vacant>=0)room.members[i]=m;else room.members.push(m);room.touched=performance.now();broadcastLobby(room);
          return json(res,200,{code:room.code,token:m.token,id:contestantId(i),host:false,lobby:lobby(room)});
        }
        const match=p.match(/^\/api\/rooms\/([A-Z2-9]{5})\/(events|start|input|leave)$/);
        if(!match)throw error(404,'Unknown API endpoint');
        const room=rooms.get(match[1]),action=match[2];if(!room)throw error(404,'Room not found');
        if(action==='events'&&req.method==='GET'){
          const m=memberFor(room,u.searchParams.get('token'));if(m.streams.size>=2)throw error(429,'Too many connections');
          res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache, no-store','Connection':'keep-alive','X-Accel-Buffering':'no'});
          res.write(': connected\n\n');m.streams.add(res);room.touched=performance.now();
          res.on('close',()=>{m.streams.delete(res);m.input.clear();room.touched=performance.now();broadcastLobby(room);});
          broadcastLobby(room);if(room.game)tell(m,'snapshot',{round:room.round,tick:room.game.tick,world:room.game.world});return;
        }
        if(req.method!=='POST')throw error(405,'Method not allowed');
        const b=await body(req),m=memberFor(room,b.token);room.touched=performance.now();
        if(action==='start'){
          if(m!==room.members[0])throw error(403,'Only the host starts the match');
          if(room.game&&room.game.world.match.status!=='finished')throw error(409,'Match already started');
          const roster=room.members.map(p=>({name:p.departed?'Bot '+(room.members.indexOf(p)+1):p.name,bot:!!p.departed}));
          const count=room.fill?4:roster.length;
          if(count<2||room.mode==='flags'&&count%2!==0)throw error(400,'Need 2 or 4 participants (or fill with bots)');
          while(roster.length<count)roster.push({name:'Bot '+(roster.length+1),bot:true});
          room.game=createMatch(room.mode,roster);room.round++;for(const x of room.members)x.input.clear();broadcastLobby(room);
          return json(res,200,{ok:true});
        }
        if(action==='input'){
          if(!room.game)throw error(409,'Match has not started');
          if(!Number.isSafeInteger(b.seq)||b.seq<0||b.seq>1e9)throw error(400,'Invalid sequence');
          if(b.seq>m.seq){m.seq=b.seq;m.lastInput=performance.now();m.input.push(b.input??{});}
          return json(res,200,{ok:true});
        }
        if(action==='leave'){
          // Preserve participant IDs; a live disconnect idles rather than
          // reassigning identities. The room is retired when the host leaves.
          if(m===room.members[0]){
            for(const x of room.members){tell(x,'closed',{message:'Host left the room'});for(const stream of x.streams)stream.end();}
            rooms.delete(room.code);
          }else{m.input.clear();if(room.game){const e=room.game.world.match.entrants.find(e=>e.id===contestantId(room.members.indexOf(m)));if(e)e.bot=true;}
            else {m.name='Open slot';m.departed=true;}for(const stream of m.streams)stream.end();m.streams.clear();broadcastLobby(room);}
          return json(res,200,{ok:true});
        }
      }
      if(req.method!=='GET'&&req.method!=='HEAD')throw error(405,'Method not allowed');
      // Serve only the public web game. Never expose server files or repository metadata.
      const relative=p==='/'?'index.html':decodeURIComponent(p.slice(1));
      if(!['index.html','play.html','explore.html'].includes(relative)&&!/^game\/[a-z0-9_/-]+\.(js|css)$/i.test(relative))throw error(404,'Not found');
      const file=path.resolve(ROOT,relative);
      if(!file.startsWith(ROOT+path.sep))throw error(404,'Not found');
      const meta=await stat(file).catch(()=>null);if(!meta?.isFile())throw error(404,'Not found');
      res.writeHead(200,{'Content-Type':mime[path.extname(file)]??'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
      res.end(req.method==='HEAD'?undefined:await readFile(file));
    }catch(e){if(!res.headersSent)json(res,e.status??500,{error:e.status?e.message:'Server error'});else res.end();}
  });
  server.on('close',()=>clearInterval(timer));
  return {server,rooms,stop:()=>{clearInterval(timer);for(const room of rooms.values())for(const m of room.members)for(const res of m.streams)res.end();server.closeAllConnections?.();return new Promise(resolve=>server.close(resolve));}};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const port=Number(process.env.PORT??8080);
  const {server}=createLanServer();server.listen(port,'0.0.0.0',()=>{
    console.log('Sandbox LAN host — share one of these addresses on the same Wi-Fi:');
    const actualPort=server.address().port;
    try{
      const addresses=Object.values(networkInterfaces()).flat().filter(n=>n?.family==='IPv4'&&!n.internal);
      for(const n of addresses)console.log('  http://'+n.address+':'+actualPort);
      if(!addresses.length)console.log('  No LAN IP detected; find your computer’s IPv4 address in network settings.');
    }catch{console.log('  LAN IP detection unavailable; find your computer’s IPv4 address in network settings.');}
    console.log('  Local: http://localhost:'+actualPort+' (do not forward this port to the internet)');
  });
}
