import test from 'node:test';
import assert from 'node:assert/strict';
import {snapshotRoom,restoreRoom} from '../server/snapshots.js';
const room=()=>({code:'ABCD',host:'private-host-token',phase:'voting',players:[{id:'a',connected:true,score:700}],audience:[{id:'guest',connected:true}],matches:[{answers:{a:'Private until reveal'},votes:{guest:'a'}}],used:new Set(['p1']),safetyUsed:new Set(['a']),revokedTokens:new Set(['revoked']),promptHistory:new Map([['prompt',1]]),deadline:25000,paused:false});
test('JSON snapshot restores private state, tokens, votes and collections without exposing a live connection',()=>{
 const original=room(),snapshot=JSON.parse(JSON.stringify(snapshotRoom(original,10000))),r=restoreRoom(snapshot,20000);
 assert.equal(r.host,original.host);assert.deepEqual(r.matches,original.matches);assert.deepEqual(r.used,original.used);assert.deepEqual(r.promptHistory,original.promptHistory);assert.deepEqual(r.revokedTokens,original.revokedTokens);assert.equal(r.players[0].score,700);assert.ok([...r.players,...r.audience].every(p=>!p.connected));assert.equal(original.players[0].connected,true);
 assert.equal(r.paused,true);assert.equal(r.remaining,15000);assert.equal(r.recovered,true);
});
test('paused time survives outages; lobby/finale do not gain a pause; incompatible or expired saves are ignored',()=>{
 const original=room();original.paused=true;original.remaining=4321;
 assert.equal(restoreRoom(snapshotRoom(original,10000),20000).remaining,4321);
 for(const phase of ['lobby','final']){original.phase=phase;original.paused=false;assert.equal(restoreRoom(snapshotRoom(original,10000),20000).paused,false);}
 assert.equal(restoreRoom({version:2}),null);assert.equal(restoreRoom(snapshotRoom(original,10000),86410001),null);
});
test('practice bots survive recovery as available players while humans reconnect',()=>{
 const original=room();original.practiceParty=true;original.players.push({id:'bot',bot:true,connected:true,score:400});
 const restored=restoreRoom(JSON.parse(JSON.stringify(snapshotRoom(original,10000))),20000);
 assert.equal(restored.practiceParty,true);assert.equal(restored.players[1].connected,true);assert.equal(restored.players[0].connected,false);assert.equal(restored.players[1].score,400);assert.equal(restored.paused,true);
});
test('prompt feedback choices and prompt metadata survive a JSON checkpoint',()=>{
 const original=room();original.promptFeedback=[{id:'match',promptId:'f1',prompt:'An original setup',category:'family',round:1,practice:false,votes:{a:'loved',b:'replace'}}];
 const restored=restoreRoom(JSON.parse(JSON.stringify(snapshotRoom(original,10000))),20000);assert.deepEqual(restored.promptFeedback,original.promptFeedback);
});
