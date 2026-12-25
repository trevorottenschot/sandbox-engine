import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createLanServer} from '../server/lan.js';
const delay=ms=>new Promise(r=>setTimeout(r,ms));
test('LAN host serves browser and synchronizes two independent client inputs and room state',{timeout:12000},async()=>{
  const host=createLanServer();host.server.listen(0,'127.0.0.1');await once(host.server,'listening');
  const root='http://127.0.0.1:'+host.server.address().port;
  const post=async(path,data)=>{const r=await fetch(root+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});return {status:r.status,body:await r.json()};};
  const abort1=new AbortController(),abort2=new AbortController();
  try{
    const index=await (await fetch(root+'/')).text();assert.match(index,/Multiplayer arcade/);
    assert.equal((await fetch(root+'/server/lan.js')).status,404);
    assert.deepEqual(await (await fetch(root+'/api/status')).json(),{lan:true});
    let {status,body:p1}=await post('/api/rooms',{mode:'brawl',name:'Host',fill:false});assert.equal(status,201);
    const created=await post('/api/rooms/join',{code:p1.code,name:'Guest'});assert.equal(created.status,200);const p2=created.body;assert.equal(p2.id,'p2');
    const url='/api/rooms/'+p1.code;
    assert.equal((await post(url+'/start',{token:p2.token})).status,403);
    const r1=await fetch(root+url+'/events?token='+p1.token,{signal:abort1.signal}),r2=await fetch(root+url+'/events?token='+p2.token,{signal:abort2.signal});
    assert.match(r1.headers.get('content-type'),/text\/event-stream/);assert.match(r2.headers.get('content-type'),/text\/event-stream/);
    const snapshot=async r=>{const reader=r.body.getReader();let str='';const d=new TextDecoder();
      for(let i=0;i<200;i++){const part=await reader.read();if(part.done)break;str+=d.decode(part.value,{stream:true});const m=str.match(/event: snapshot\ndata: (.+)\n\n/);if(m){reader.releaseLock();return JSON.parse(m[1]);}}
      reader.releaseLock();throw new Error('No snapshot');};
    assert.equal((await post(url+'/start',{token:p1.token})).status,200);
    const [s1,s2]=await Promise.all([snapshot(r1),snapshot(r2)]);
    assert.equal(s1.world.match.mode,'brawl');assert.equal(s2.world.contestants[0].name,'Guest');assert.equal(s1.world.player.x,s2.world.player.x);
    // Host simulation can be inspected during integration testing without
    // allowing clients to send arbitrary actor state or scores.
    const room=host.rooms.get(p1.code);room.game.world.match.countdown=0;
    const x=room.game.world.contestants[0].x;
    assert.equal((await post(url+'/input',{token:'wrong',seq:1,input:{move:-1}})).status,403);
    assert.equal((await post(url+'/input',{token:p2.token,seq:1,input:{move:-1,hp:999,score:999}})).status,200);
    await delay(280);assert.ok(room.game.world.contestants[0].x<x);assert.equal(room.game.world.contestants[0].hp,100);
    const current=room.game.world.contestants[0].x;await delay(1000);const settled=room.game.world.contestants[0].x;await delay(180);
    assert.ok(settled<current);assert.ok(Math.abs(room.game.world.contestants[0].x-settled)<1,'stale input neutralized');
    assert.equal((await post('/api/rooms/join',{code:p1.code,name:'Late'})).status,409);
    room.game.world.match.status='finished';
    assert.equal((await post(url+'/start',{token:p1.token})).status,200);
    assert.equal(room.round,2);assert.equal(room.game.world.match.countdown,3);
    assert.equal((await post(url+'/leave',{token:p1.token})).status,200);assert.equal(host.rooms.size,0);
  }finally{abort1.abort();abort2.abort();await host.stop();}
});
