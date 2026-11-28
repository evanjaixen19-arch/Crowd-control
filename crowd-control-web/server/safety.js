import {readFileSync} from 'node:fs';
import {randomInt} from 'node:crypto';
export const SAFETY_BANK=JSON.parse(readFileSync(new URL('./safety-bank.json',import.meta.url),'utf8'));
export function hasSafetyAnswer(prompt){return SAFETY_BANK[prompt.id]?.prompt===prompt.text;}
export const safetyAnswerKey=answer=>JSON.stringify(Array.isArray(answer)?[...answer].sort():answer);
// Authored alternatives only. Custom prompts never use an unrelated fallback.
export function chooseSafetyAnswer(prompt,triple,used=new Set()){
 if(!hasSafetyAnswer(prompt))return null;
 const lines=SAFETY_BANK[prompt.id].answers;
 const candidates=[];
 if(triple){for(let a=0;a<lines.length;a++)for(let b=0;b<lines.length;b++)for(let c=0;c<lines.length;c++)if(a<b&&b<c)candidates.push([lines[a],lines[b],lines[c]]);}
 else candidates.push(...lines);
 const available=candidates.filter(answer=>!used.has(safetyAnswerKey(answer)));
 return available.length?available[randomInt(available.length)]:null;
}
