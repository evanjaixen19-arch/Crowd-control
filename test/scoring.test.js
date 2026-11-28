import {test} from 'node:test';
import assert from 'node:assert/strict';
import {scoreMatch} from '../server/scoring.js';
const players=['a','b','c','d'].map(id=>({id,connected:true}));
const match=(votes,answers={a:'One joke',b:'Another joke'})=>({authors:['a','b'],answers,votes});
for(const round of [1,2])test(`unanimous sweep adds its bonus exactly once in round ${round}`,()=>{
 const result=scoreMatch(players,match({c:'a',d:'a'}),round);
 assert.deepEqual(result.sweep,{winner:'a',bonus:500*round,votes:2,eligible:2});
 assert.deepEqual(result.breakdown.a,{votePoints:200*round,winnerBonus:300*round,sweepBonus:500*round,total:1000*round});assert.equal(result.breakdown.b.total,0);
});
test('partial votes, ties, walkovers, zero votes and one-voter matchups never sweep',()=>{
 for(const m of [match({c:'a'}),match({c:'a',d:'b'}),match({c:'a',d:'a'},{a:'Only answer'}),match({})])assert.equal(scoreMatch(players,m,1).sweep,null);
 assert.equal(scoreMatch(players.slice(0,3),match({c:'a'}),1).sweep,null);
 const disconnected=players.map(p=>({...p,connected:p.id!=='d'}));assert.equal(scoreMatch(disconnected,match({c:'a'}),1).sweep,null);
});
test('Triple Trouble sweep counts every other player and ignores the winner’s own required vote',()=>{
 const m={authors:['a','b','c'],answers:{a:['One','Two','Three'],b:['A','B','C'],c:['X','Y','Z']},votes:{a:'b',b:'a',c:'a'}};
 const result=scoreMatch(players.slice(0,3),m,3);assert.equal(result.sweep.winner,'a');assert.equal(result.sweep.bonus,1500);assert.equal(result.sweep.eligible,2);assert.equal(result.breakdown.a.total,3000);assert.equal(result.breakdown.b.total,300);
 delete m.votes.c;assert.equal(scoreMatch(players.slice(0,3),m,3).sweep,null);
});

test('audience majority contributes exactly one ballot; audience ties abstain and dissent blocks sweeps',()=>{
 const m=match({c:'a',d:'b'});m.audienceVotes=Object.fromEntries(Array.from({length:50},(_,i)=>[`aud${i}`,'b']));
 const result=scoreMatch(players,m,2);assert.equal(result.audienceWinner,'b');assert.equal(result.breakdown.b.votePoints,400);assert.equal(result.breakdown.b.winnerBonus,600);assert.equal(result.breakdown.a.winnerBonus,0);
 m.audienceVotes={x:'a',y:'b'};const tie=scoreMatch(players,m,1);assert.equal(tie.audienceWinner,null);assert.equal(tie.breakdown.a.total,400);assert.equal(tie.breakdown.b.total,400);
 m.votes={c:'a',d:'a'};assert.equal(scoreMatch(players,m,1).sweep,null);m.audienceVotes={x:'b'};assert.equal(scoreMatch(players,m,1).sweep,null);m.audienceVotes={x:'a'};assert.equal(scoreMatch(players,m,1).sweep.winner,'a');
});
