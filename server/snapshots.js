const ACTIVE=new Set(['tutorial','tutorialResults','writing','reveal','voting','results']);
const SETS=['used','safetyUsed','revokedTokens'];
export function snapshotRoom(room,now=Date.now()){
 const state=structuredClone(room);
 for(const key of SETS)state[key]=[...(room[key]||[])];
 state.promptHistory=[...(room.promptHistory||[])];
 state.remaining=room.paused?room.remaining:Math.max(0,room.deadline-now);
 return {version:1,savedAt:now,state};
}
export function restoreRoom(snapshot,now=Date.now()){
 if(snapshot?.version!==1||!Number.isFinite(snapshot.savedAt)||now-snapshot.savedAt>86400000)return null;
 const r=structuredClone(snapshot.state);
 if(!r||!(/^[A-Z]{4}$/).test(r.code)||typeof r.host!=='string'||!Array.isArray(r.players)||!Array.isArray(r.audience)||!Array.isArray(r.matches))return null;
 for(const key of SETS)r[key]=new Set(r[key]||[]);
 r.promptHistory=new Map(r.promptHistory||[]);
 for(const p of [...r.players,...r.audience])p.connected=!!p.bot;
 // Never silently consume writing or voting time during a server outage.
 if(ACTIVE.has(r.phase)){r.paused=true;r.remaining=Math.max(0,r.remaining||0);r.recovered=true;}
 r.deadline=0;r.lastActive=now;r.idleSince=now;
 return r;
}
