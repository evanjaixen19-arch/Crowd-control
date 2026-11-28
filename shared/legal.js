import {readFileSync} from 'node:fs';
export const LEGAL=JSON.parse(readFileSync(new URL('./legal-config.json',import.meta.url),'utf8'));
export function legalConfigured(policy){return policy.published===true&&typeof policy.operator==='string'&&policy.operator.trim().length>0&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(policy.contactEmail||'')&&typeof policy.jurisdiction==='string'&&policy.jurisdiction.trim().length>0&&[13,18].includes(policy.minimumAge);}
export function acceptance(policy,submitted,now=Date.now()){
 if(!policy.published)return undefined;
 if(!legalConfigured(policy))throw Error('New game sessions are temporarily unavailable while site policies are configured.');
 if(!submitted||submitted.version!==policy.version||submitted.agreed!==true||submitted.ageConfirmed!==true)throw Error('Read and accept the current Terms and confirm the minimum age before playing.');
 return {version:policy.version,acceptedAt:now,ageConfirmed:true,adultConfirmed:submitted.adultConfirmed===true};
}

export function requireAdult(policy,category,record){if(policy.published&&category!=='family'&&!record?.adultConfirmed)throw Error('Adult and Mixed rooms require an 18+ confirmation. Choose a Family room.');}
