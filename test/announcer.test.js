import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resultMoment,selectQuip} from '../shared/announcer.js';
const bank=JSON.parse(readFileSync(new URL('../src/announcer-quips.json',import.meta.url),'utf8'));
const players=[{id:'a',score:800},{id:'b',score:600},{id:'c',score:1000}];
const match={authors:['a','b'],votes:{c:'a',d:'a',e:'b'}};
test('commentary describes actual results with no-vote/tie/sweep precedence',()=>{
 assert.equal(resultMoment(players,{...match,votes:{}},{a:800,b:600,c:1000}),'noVotes');
 assert.equal(resultMoment(players,{...match,votes:{c:'a',d:'b'}},{a:0,b:0,c:0}),'tie');
 assert.equal(resultMoment(players,{...match,sweep:{winner:'a'}},{a:0,b:0,c:0}),'sweep');
 assert.equal(resultMoment(players,match,{a:800,b:600,c:1000}),'close');
 assert.equal(resultMoment(players,match,{a:0,b:500,c:1000}),'comeback');
 assert.equal(resultMoment([{id:'a',score:2000},{id:'b',score:500},{id:'c',score:100}],{...match,votes:{c:'a'}},{a:1500,b:500,c:100}),'lead');
 assert.equal(resultMoment(players,{...match,votes:{c:'a'}},{a:800,b:600,c:1000}),'regular');
});
test('quip decks exhaust before recycling, avoid boundary repeats, and survive reconnect/pause',()=>{
 const history={};const picked=[];
 for(let i=0;i<bank.close.length;i++)picked.push(selectQuip(bank,'close',`m${i}`,history,()=>0));
 assert.equal(new Set(picked).size,bank.close.length);
 const next=selectQuip(bank,'close','next',history,()=>0);assert.notEqual(next,picked.at(-1));
 const restored=JSON.parse(JSON.stringify(history));const before=JSON.stringify(restored);
 assert.equal(selectQuip(bank,'close','next',restored,()=>.99),next);assert.equal(JSON.stringify(restored),before);
 assert.equal(selectQuip(bank,'not-a-moment','missing',restored),null);
 for(let i=0;i<200;i++)selectQuip(bank,'regular',`extra${i}`,restored);
 assert.ok(Object.keys(restored.events).length<=150);
});
