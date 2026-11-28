import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createAwardStats,recordAwardMatch,buildAwards} from '../server/awards.js';
const players=[['a','Ada',1000],['b','Ben',1500],['c','Cleo',1500],['d','Dee',0]].map(([id,name,score],i)=>({id,name,score,mascotId:`critter-${i}`,connected:id!=='c'}));
const head=(votes,extra={})=>({authors:['a','b'],answers:{a:'A',b:'B'},votes,...extra});
test('close split awards count tied and one-vote margins, excluding walkovers and finale sets',()=>{
 const stats=createAwardStats();recordAwardMatch(stats,head({c:'a',d:'b'}),1);recordAwardMatch(stats,head({c:'a',d:'b',e:'a'}),2);
 for(const m of [head({c:'a',d:'a',e:'a',f:'b'}),head({c:'a'}),head({c:'a',d:'b'},{answers:{a:'Only one'}}),head({})])recordAwardMatch(stats,m,1);
 recordAwardMatch(stats,head({c:'a',d:'b'}),3);assert.deepEqual(stats.closeSplits,{a:2,b:2});
 const award=buildAwards(players,stats).find(a=>a.id==='divisive');assert.equal(award.metric,2);assert.deepEqual(award.winners.map(p=>p.id),['a','b']);
});
test('audience contributes one ballot to favorites, not the size of its crowd; missing answers earn none',()=>{
 const stats=createAwardStats();recordAwardMatch(stats,head({c:'a',d:'b'},{audienceWinner:'b',audienceVotes:Object.fromEntries(Array.from({length:80},(_,i)=>[`s${i}`,'b']))}),1);
 assert.deepEqual(stats.votes,{a:1,b:2});assert.deepEqual(stats.closeSplits,{a:1,b:1});const award=buildAwards(players,stats).find(a=>a.id==='favorite');assert.equal(award.metric,2);assert.deepEqual(award.winners.map(p=>p.id),['b']);
});
test('Comeback Kid measures rank gain since round one, shares ties, and includes disconnected players',()=>{
 const stats=createAwardStats();stats.roundOneScores={a:900,b:0,c:0,d:500};const before=structuredClone(players);const awards=buildAwards(players,stats),comeback=awards.find(a=>a.id==='comeback');assert.equal(comeback.metric,2);assert.deepEqual(comeback.winners.map(p=>p.id),['b','c']);assert.deepEqual(players,before,'awards never change scores');assert.deepEqual(buildAwards(players,stats),awards,'stable on reread');
});
test('unearned awards stay unclaimed, even in an all-zero game',()=>{
 const zero=players.map(p=>({...p,score:0}));for(const stats of [createAwardStats(),{...createAwardStats(),roundOneScores:{a:0,b:0,c:0,d:0}}])for(const award of buildAwards(zero,stats)){assert.equal(award.metric,0);assert.deepEqual(award.winners,[]);assert.ok(award.detail.length>0);}
 const stats=createAwardStats();stats.roundOneScores=Object.fromEntries(players.map(p=>[p.id,p.score]));assert.equal(buildAwards(players,stats).find(a=>a.id==='comeback').winners.length,0);
});
