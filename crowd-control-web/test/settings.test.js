import {test} from 'node:test';
import assert from 'node:assert/strict';
import {SETTINGS,updateSettings,phaseDuration} from '../server/settings.js';
import {roastText} from '../server/roasts.js';
import {createRoastHandler} from '../server/roast-route.js';
import {createServer} from 'node:http';
import express from 'express';
test('settings validate atomically and reject arbitrary, coerced and out-of-range values',()=>{
 const current={...SETTINGS.defaults};for(const patch of [null,[],{},'quick',{writing:'60'},{voting:0},{finalWriting:999},{finalVoting:NaN},{roasts:'cruel'},{category:'adult'},{writing:60,roasts:'wrong'},JSON.parse('{"__proto__":{}}')])assert.throws(()=>updateSettings(current,patch));assert.deepEqual(current,SETTINGS.defaults);
 for(const {name,...timers}of SETTINGS.presets)assert.deepEqual(updateSettings(current,timers),{...current,...timers});assert.equal(updateSettings(current,{roasts:'gentle'}).voting,25);
});
test('all four selected timers use seconds and millisecond test overrides stay isolated',()=>{
 const settings={writing:180,voting:60,finalWriting:240,finalVoting:90,roasts:'off'};assert.equal(phaseDuration(settings,'writing',1),180000);assert.equal(phaseDuration(settings,'writing',2),180000);assert.equal(phaseDuration(settings,'writing',3),240000);assert.equal(phaseDuration(settings,'voting',1),60000);assert.equal(phaseDuration(settings,'voting',3),90000);assert.equal(phaseDuration(settings,'results',1),7000);assert.equal(phaseDuration(settings,'final',3),0);assert.equal(phaseDuration(settings,'writing',3,{writing:100}),100);
});
test('gentle and playful roast scripts differ, Off has no personalized text, and nicknames stay literal',()=>{
 for(const style of ['gentle','playful'])for(const kind of ['welcome','win','miss','final']){assert.ok(roastText(kind,'$& <Alex>',style).includes('$& <Alex>'));assert.ok(roastText(kind,'Alex',style));}assert.notEqual(roastText('win','Alex','gentle'),roastText('win','Alex','playful'));assert.equal(roastText('win','Alex','off'),undefined);assert.equal(roastText('constructor','Alex'),undefined);
});
test('roast HTTP endpoint derives tone from the room and never requests a disabled roast',async t=>{
 const room={host:'secret',settings:{roasts:'gentle'},players:[{name:'Alex'}]},calls=[];const app=express();app.use(express.json());app.post('/api/roast',createRoastHandler(code=>code==='ROOM'?room:null,{request:(...args)=>{calls.push(args);return {status:'ready',text:roastText(...args)};}}));const server=createServer(app);await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>server.close());const url=`http://127.0.0.1:${server.address().port}/api/roast`,post=body=>fetch(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
 const body={code:'ROOM',token:'secret',name:'Alex',kind:'win',roasts:'playful'};assert.equal((await post({...body,token:'wrong'})).status,403);assert.equal((await post({...body,name:'Other'})).status,400);assert.equal((await post({...body,kind:'constructor'})).status,400);let response=await post(body);assert.equal(response.status,200);assert.equal((await response.json()).text,roastText('win','Alex','gentle'));assert.deepEqual(calls,[['win','Alex','gentle']]);room.settings.roasts='off';response=await post(body);assert.deepEqual(await response.json(),{status:'disabled',text:''});assert.equal(calls.length,1);
});
