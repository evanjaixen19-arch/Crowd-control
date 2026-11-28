import test from 'node:test';
import assert from 'node:assert/strict';
import {openRecoveryStore} from '../server/recovery-store.js';
test('database startup claims a writer and stale deployments cannot overwrite checkpoints',async()=>{
 let owner,payload=[];const statements=[];
 const sql=async(strings,...values)=>{const text=strings.join('?');statements.push(text);
  if(text.startsWith('CREATE TABLE'))return [];
  if(text.startsWith('INSERT')){owner=values[0];return [{payload:structuredClone(payload)}];}
  if(text.startsWith('UPDATE')){if(values[1]!==owner)return [];payload=JSON.parse(values[0]);return [{id:1}];}
  throw Error('Unexpected statement');
 };
 const first=await openRecoveryStore('',{sql});await first.save([{version:1,secret:'server-only'}]);
 const second=await openRecoveryStore('',{sql});assert.deepEqual(second.snapshots,[{version:1,secret:'server-only'}]);
 await assert.rejects(first.save([]));await second.save([]);assert.deepEqual(payload,[]);
 assert.ok(statements.every(text=>!text.includes('server-only')));
});
