import test from 'node:test';
import assert from 'node:assert/strict';
import {createLimiter} from '../server/limits.js';
test('request buckets limit bursts, refill, isolate clients and bound memory',()=>{
 let time=0;const l=createLimiter({capacity:2,perSecond:1,maxKeys:2,now:()=>time});
 assert.ok(l.allow('a'));assert.ok(l.allow('a'));assert.equal(l.allow('a'),false);assert.ok(l.allow('b'));assert.equal(l.allow('c'),false);
 time=1000;assert.ok(l.allow('a'));assert.equal(l.allow('a'),false);l.remove('b');assert.ok(l.allow('c'));time=62000;assert.ok(l.allow('d'));
});
