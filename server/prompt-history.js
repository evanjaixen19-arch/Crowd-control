// Content keys prevent resubmitting the same custom text from bypassing history.
export const promptKey = p => p.text.trim().toLowerCase().replace(/\s+/g,' ');
export function drawPrompt(pool, used, history) {
 const available=pool.filter(p=>!used.has(p.id));
 if(!available.length)return undefined;
 const oldest=Math.min(...available.map(p=>history.get(promptKey(p))??0));
 const candidates=available.filter(p=>(history.get(promptKey(p))??0)===oldest);
 const prompt=candidates[Math.floor(Math.random()*candidates.length)];
 history.set(promptKey(prompt),Math.max(0,...history.values())+1);
 return prompt;
}
export function freshCount(pool,history){return pool.filter(p=>!history.has(promptKey(p))).length;}
