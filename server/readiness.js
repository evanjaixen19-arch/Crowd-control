export function buildReadiness(room){
 if(!['writing','voting'].includes(room.phase))return null;
 const players=room.players.map(({id,name,mascotId,connected})=>({id,name,mascotId,connected}));
 if(room.phase==='writing'){
  for(const p of players){const assignments=room.matches.filter(m=>m.authors.includes(p.id));p.total=assignments.length;p.completed=assignments.filter(m=>m.answers[p.id]!==undefined).length;}
  const ready=players.filter(p=>p.total>0&&p.completed===p.total).length;
  return {mode:'writing',players,summary:{ready,total:players.length,pending:players.length-ready},audience:null};
 }
 const match=room.matches[room.index],eligible=room.players.filter(p=>p.connected&&(room.round===3||!match.authors.includes(p.id)));
 const ready=eligible.filter(p=>match.votes[p.id]!==undefined).length,watchers=room.audience.filter(p=>p.connected),audienceReady=watchers.filter(p=>match.audienceVotes[p.id]!==undefined).length;
 // Never identify exempt authors, eligible voters, or individual vote status
 // during a head-to-head matchup. Totals and connection state are sufficient.
 if(room.round===3)for(const p of players)p.voted=match.votes[p.id]!==undefined;
 return {mode:room.round===3?'finalVoting':'voting',players,summary:{ready,total:eligible.length,pending:eligible.length-ready},audience:{ready:audienceReady,total:watchers.length,pending:watchers.length-audienceReady}};
}
