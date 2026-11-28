import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const root=new URL('../',import.meta.url);
test('every announcer cue has a valid bundled offline recording and matching caption',async()=>{
 const lines=JSON.parse(await readFile(new URL('src/voice-lines.json',root),'utf8'));
 const quips=JSON.parse(await readFile(new URL('src/announcer-quips.json',root),'utf8'));
 const resultCues=new Set(Object.values(quips).flat());
 for(const key of resultCues)assert.equal(typeof lines[key],'string',`${key} needs a matching caption`);
 const manifest=JSON.parse(await readFile(new URL('public/voice/manifest.json',root),'utf8'));
 assert.equal(manifest.voice,'am_fenrir');
 for(const [key,text]of Object.entries(lines)){
  const audio=await readFile(new URL(`public/voice/${key}.wav`,root));
  assert.equal(audio.toString('ascii',0,4),'RIFF');assert.equal(audio.toString('ascii',8,12),'WAVE');
  assert.equal(audio.readUInt16LE(20),1);assert.equal(audio.readUInt16LE(34),16);
  assert.equal(audio.readUInt32LE(40),audio.length-44);
  assert.equal(manifest.clips[key].text,text);
  const duration=(audio.length-44)/audio.readUInt32LE(28);
  assert.ok(duration>0);assert.ok(Math.abs(duration-manifest.clips[key].duration)<.001);
  if(resultCues.has(key)||key.startsWith('results')||key==='tie'||key==='noVotes'||key==='sweep')assert.ok(duration<7,`${key} must fit its results timer`);
 }
});
