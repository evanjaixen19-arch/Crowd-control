import test from 'node:test';
import assert from 'node:assert/strict';
import {publicAddress} from '../server/network.js';
test('public links use configured origin, Render fallback, and local defaults',()=>{
 assert.equal(publicAddress({}),null);
 assert.equal(publicAddress({RENDER_EXTERNAL_URL:'https://example.onrender.com/'}),'https://example.onrender.com');
 assert.equal(publicAddress({PUBLIC_URL:'https://game.example.com/path?private=ignore',RENDER_EXTERNAL_URL:'https://other.example.com'}),'https://game.example.com');
 for(const value of ['javascript:alert(1)','file:///tmp/game','https://user:secret@example.com','invalid'])assert.throws(()=>publicAddress({PUBLIC_URL:value}));
});
