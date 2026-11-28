import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {createRoasts,roastText} from '../server/roasts.js';
test('named roast templates preserve names as text',()=>{
 assert.match(roastText('win','Sam'),/^Sam takes it!/);
 assert.ok(roastText('miss','<script>Not code</script>').includes('<script>Not code</script>'));
 assert.equal(roastText('absent','Sam'),undefined);
});
test('optional local worker generates and caches a real named WAV', {skip:!existsSync(new URL('../tools/voice/.cache/',import.meta.url)),timeout:60000},async t=>{
 const roasts=createRoasts();t.after(()=>roasts.close());let reply=roasts.request('win','Sam');
 const deadline=Date.now()+50000;
 while(reply.status!=='ready'&&reply.status!=='unavailable'&&Date.now()<deadline){await new Promise(r=>setTimeout(r,200));reply=roasts.request('win','Sam');}
 assert.equal(reply.status,'ready');assert.match(reply.text,/Sam takes it/);
 const audio=readFileSync(roasts.directory+reply.url.split('/').pop());assert.equal(audio.toString('ascii',0,4),'RIFF');assert.equal(audio.readUInt32LE(40),audio.length-44);
 assert.ok((audio.length-44)/audio.readUInt32LE(28)<7,'results roast fits the seven-second timer');
 assert.equal(roasts.request('win','Sam').url,reply.url);
});
