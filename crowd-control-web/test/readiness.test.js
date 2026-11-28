import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildReadiness} from '../server/readiness.js';
const roster=()=>['a','b','c','d','e'].map(id=>({id,name:`Player ${id}`,mascotId:'critter-0',connected:true,token:'never send this'}));
const room=(extra={})=>({phase:'voting',round:1,index:0,players:roster(),audience:[{id:'watcher',connected:true}],matches:[{id:'secret-match',prompt:{text:'Secret setup'},authors:['a','b'],answers:{a:'Secret answer',b:'Secret answer B'},votes:{c:'a'},audienceVotes:{watcher:'b'},drafts:{a:'Private draft'}}],...extra});
test('writing reports locked counts only, retaining disconnected progress and ignoring drafts',()=>{
 const r=room({phase:'writing'});r.players=r.players.slice(0,3);r.players[0].connected=false;r.matches=[{authors:['a','b'],answers:{a:'Locked'},drafts:{b:['Complete','But','Not locked']}},{authors:['a','c'],answers:{a:'Also locked'},drafts:{}},{authors:['b','c'],answers:{},drafts:{}}];const data=buildReadiness(r);assert.deepEqual(data.summary,{ready:1,total:3,pending:2});assert.equal(data.players[0].completed,2);assert.equal(data.players[0].connected,false);assert.equal(data.players[1].completed,0);assert.equal(JSON.stringify(data).includes('Locked'),false);assert.equal(JSON.stringify(data).includes('never send'),false);assert.equal(data.audience,null);
});
test('head-to-head readiness cannot identify authors, individual voters, or choices',()=>{
 const first=room(),second=room();second.matches[0]={...second.matches[0],authors:['c','d'],votes:{a:'d'},audienceVotes:{watcher:'c'}};assert.deepEqual(buildReadiness(first),buildReadiness(second));const data=buildReadiness(first);assert.deepEqual(data.summary,{ready:1,total:3,pending:2});for(const p of data.players)assert.deepEqual(Object.keys(p).sort(),['connected','id','mascotId','name']);assert.equal(JSON.stringify(data).includes('Secret'),false);assert.equal(JSON.stringify(data).includes('Private'),false);
});
test('voting progress counts connected voters consistently, even if submitted voters disconnect',()=>{
 const r=room();r.players.find(p=>p.id==='c').connected=false;r.audience.push({id:'offline-watcher',connected:false});r.matches[0].audienceVotes['offline-watcher']='a';const data=buildReadiness(r);assert.deepEqual(data.summary,{ready:0,total:2,pending:2});assert.deepEqual(data.audience,{ready:1,total:1,pending:0});assert.ok(data.players.some(p=>p.id==='c'&&!p.connected));
});
test('finale vote status is named but choices are never disclosed; other phases have no progress panel',()=>{
 const r=room({round:3});r.matches[0].authors=r.players.map(p=>p.id);const data=buildReadiness(r);assert.equal(data.mode,'finalVoting');assert.deepEqual(data.summary,{ready:1,total:5,pending:4});assert.equal(data.players.find(p=>p.id==='c').voted,true);assert.equal(data.players.find(p=>p.id==='a').voted,false);r.matches[0].votes.c='b';assert.deepEqual(buildReadiness(r),data);for(const phase of ['lobby','reveal','results','final'])assert.equal(buildReadiness({...r,phase}),null);
});
