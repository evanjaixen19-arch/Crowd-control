import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PROMPTS} from '../server/prompts.js';
import {TRIPLE_PROMPTS} from '../server/triple-prompts.js';
import {SAFETY_BANK,chooseSafetyAnswer,hasSafetyAnswer,safetyAnswerKey} from '../server/safety.js';
test('all 260 built-in prompts have matching, original, length-safe backup choices',()=>{
 assert.equal(Object.keys(SAFETY_BANK).length,PROMPTS.length+TRIPLE_PROMPTS.length);
 for(const p of [...PROMPTS,...TRIPLE_PROMPTS]){
  const triple=p.id.startsWith('t'),bank=SAFETY_BANK[p.id];assert.equal(bank.prompt,p.text);assert.equal(hasSafetyAnswer(p),true);assert.equal(bank.answers.length,triple?7:2);assert.equal(new Set(bank.answers).size,bank.answers.length);
  assert.ok(bank.answers.every(answer=>typeof answer==='string'&&answer.trim()===answer&&answer.length>0&&answer.length<=(triple?80:140)),p.id);
  const used=new Set();for(let i=0;i<(triple?12:2);i++){const answer=chooseSafetyAnswer(p,triple,used);assert.ok(answer,p.id);assert.equal(used.has(safetyAnswerKey(answer)),false);if(triple){assert.equal(answer.length,3);assert.equal(new Set(answer).size,3);}used.add(safetyAnswerKey(answer));}
  if(!triple)assert.equal(chooseSafetyAnswer(p,false,used),null);
 }
});
test('custom or edited prompt text never silently receives an unrelated backup',()=>{
 for(const p of [{id:'custom-group',text:'An original private joke about us'}, {...PROMPTS[0],text:'Changed setup'}]){assert.equal(hasSafetyAnswer(p),false);assert.equal(chooseSafetyAnswer(p,false),null);}
});
