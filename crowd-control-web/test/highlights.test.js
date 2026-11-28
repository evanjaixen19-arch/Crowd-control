import {test} from 'node:test';
import assert from 'node:assert/strict';
import {recordHighlights,buildHighlights} from '../server/highlights.js';
const players=[{id:'a',name:'Ada',mascotId:'critter-0',token:'private-token',connected:false},{id:'b',name:'Ben',mascotId:'critter-1',token:'another-secret'}];
const match=(extra={})=>({id:'match-one',prompt:{text:'A bad name for a wizard’s pet'},authors:['a','b'],answers:{a:'Sir Needs a Nap',b:'The Regional Manager'},points:{a:1000,b:0},votes:{x:'a'},audienceWinner:'a',sweep:{winner:'a'},drafts:{b:'Never share this draft'},safety:{a:'An unused backup'},...extra});
test('recap preserves a completed answer and audience ballot, without sessions or drafts',()=>{
 const history=[];recordHighlights(history,players,match(),1);assert.deepEqual(history,[{id:'match-one-a',round:1,prompt:'A bad name for a wizard’s pet',answer:'Sir Needs a Nap',player:{id:'a',name:'Ada',mascotId:'critter-0'},votes:2,points:1000,audienceFavorite:true,sweep:true}]);assert.equal(JSON.stringify(history).includes('private-token'),false);assert.equal(JSON.stringify(history).includes('Never share'),false);
});
test('highest point totals are selected separately for each round, preserving every tie in play order',()=>{
 const h=(id,round,points)=>({id,round,points});const history=[h('r1-runner-up',1,400),h('r2-top',2,1200),h('r1-top-a',1,800),h('r3-top',3,1800),h('r1-top-b',1,800),h('r2-runner-up',2,600)];const before=structuredClone(history);assert.deepEqual(buildHighlights(history).map(h=>h.id),['r1-top-a','r1-top-b','r2-top','r3-top']);assert.deepEqual(history,before);assert.deepEqual(buildHighlights([]),[]);
});
test('missing and unvoted answers are excluded; a finale set is a snapshot of all three submitted lines',()=>{
 const history=[];recordHighlights(history,players,match({answers:{},points:{a:1000,b:1000}}),1);recordHighlights(history,players,match({votes:{},audienceWinner:null}),1);assert.deepEqual(history,[]);
 const lines=['The first odd item','An increasingly odd item','The final questionable item'],m=match({answers:{a:lines},audienceWinner:null});recordHighlights(history,players,m,3);lines[0]='Later mutation';players[0].name='Changed nickname';assert.deepEqual(history[0].answer,['The first odd item','An increasingly odd item','The final questionable item']);assert.equal(history[0].player.name,'Ada');assert.equal(buildHighlights(history)[0].round,3);players[0].name='Ada';
});
