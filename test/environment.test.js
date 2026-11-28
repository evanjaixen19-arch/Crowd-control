import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {loadEnvironment} from '../server/environment.js';
test('local Neon env files load server-side without overriding hosting environment',()=>{
 const directory=mkdtempSync(join(tmpdir(),'crowd-env-'));
 try{writeFileSync(join(directory,'.env.local'),'DATABASE_URL="postgres://local"\nLOCAL_ONLY=yes\n');writeFileSync(join(directory,'.env'),'DATABASE_URL=postgres://fallback\nFALLBACK=yes\n');
 const env={DATABASE_URL:'postgres://hosting'};loadEnvironment(directory,env);assert.equal(env.DATABASE_URL,'postgres://hosting');assert.equal(env.LOCAL_ONLY,'yes');assert.equal(env.FALLBACK,'yes');
 const local={};loadEnvironment(directory,local);assert.equal(local.DATABASE_URL,'postgres://local');}finally{rmSync(directory,{recursive:true,force:true});}
});
