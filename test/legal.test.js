import test from 'node:test';
import assert from 'node:assert/strict';
import {acceptance,legalConfigured,requireAdult} from '../shared/legal.js';
const policy={published:true,version:'test-v1',operator:'Test Operator',contactEmail:'operator@example.com',jurisdiction:'Test location',minimumAge:13};
test('published legal policy requires complete configuration, current affirmative acceptance and age confirmation',()=>{
 assert.equal(legalConfigured(policy),true);for(const patch of [{operator:''},{contactEmail:''},{jurisdiction:''},{minimumAge:12}])assert.throws(()=>acceptance({...policy,...patch},{version:policy.version,agreed:true,ageConfirmed:true}));
 for(const data of [undefined,{}, {version:'old',agreed:true,ageConfirmed:true},{version:policy.version,agreed:false,ageConfirmed:true},{version:policy.version,agreed:true,ageConfirmed:false}])assert.throws(()=>acceptance(policy,data));
 const accepted=acceptance(policy,{version:policy.version,agreed:true,ageConfirmed:true},1234);assert.deepEqual(accepted,{version:policy.version,acceptedAt:1234,ageConfirmed:true,adultConfirmed:false});
 assert.equal(acceptance({...policy,published:false}),undefined);
});
test('Family allows 13+ acceptance; Adult and Mixed require separate 18+ confirmation',()=>{
 const young=acceptance(policy,{version:policy.version,agreed:true,ageConfirmed:true});
 assert.doesNotThrow(()=>requireAdult(policy,'family',young));for(const category of ['adult','mixed']){assert.throws(()=>requireAdult(policy,category,young));assert.doesNotThrow(()=>requireAdult(policy,category,{...young,adultConfirmed:true}));}
});
