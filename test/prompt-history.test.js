import test from 'node:test';
import assert from 'node:assert/strict';
import {drawPrompt,freshCount,promptKey} from '../server/prompt-history.js';
const pool=Array.from({length:6},(_,i)=>({id:`p${i}`,text:`Prompt ${i}`}));
test('rematches exhaust fresh prompts before recycling and never repeat within a game',()=>{
 const history=new Map();const seen=new Set();
 for(let game=0;game<8;game++){
  const used=new Set();
  for(let i=0;i<4;i++){
   const p=drawPrompt(pool,used,history);
   assert.ok(!used.has(p.id));
   if(seen.size<pool.length)assert.ok(!seen.has(p.id));
   used.add(p.id);seen.add(p.id);
  }
 }
 assert.equal(freshCount(pool,history),0);
});
test('recycling selects oldest eligible prompt, ignores current-game prompts',()=>{
 const history=new Map(pool.map((p,i)=>[promptKey(p),i+1]));
 assert.equal(drawPrompt(pool,new Set(['p0']),history).id,'p1');
 assert.equal(drawPrompt(pool,new Set(pool.map(p=>p.id)),history),undefined);
});
test('history uses custom content, remains independent between rooms and banks',()=>{
 const history=new Map();drawPrompt([pool[0]],new Set(),history);
 assert.equal(freshCount([{id:'new-id',text:'  PROMPT   0 '}],history),0);
 assert.equal(freshCount([{id:'p0',text:'A revised prompt'}],history),1);
 assert.equal(freshCount(pool,new Map()),6);
 assert.equal(freshCount([{id:'final',text:'Finale'}],history),1);
});
