export function resultMoment(players,match,beforeScores){
 const counts=match.authors.map(id=>({id,votes:Object.values(match.votes).filter(v=>v===id).length+(match.audienceWinner===id?1:0)}));
 const max=Math.max(0,...counts.map(c=>c.votes)),winners=counts.filter(c=>c.votes===max);
 if(!max)return 'noVotes';
 if(winners.length>1)return 'tie';
 if(match.sweep)return 'sweep';
 const winner=winners[0].id,score=players.find(p=>p.id===winner)?.score??0;
 const beforeRank=1+players.filter(p=>beforeScores[p.id]>beforeScores[winner]).length;
 const afterRank=1+players.filter(p=>p.score>score).length;
 if(beforeRank>=3&&afterRank<beforeRank)return 'comeback';
 if(counts.length===2&&counts.every(c=>c.votes>0)&&Math.abs(counts[0].votes-counts[1].votes)===1)return 'close';
 const others=players.filter(p=>p.id!==winner);
 if(others.length&&score-Math.max(...others.map(p=>p.score))>=1000)return 'lead';
 return 'regular';
}
// Select once per event; pause/replay/reconnect do not consume another line.
export function selectQuip(bank,moment,eventId,history,random=Math.random){
 if(!history.events||typeof history.events!=='object'||Array.isArray(history.events))history.events={};if(!history.used||typeof history.used!=='object'||Array.isArray(history.used))history.used={};
 if(history.events[eventId]&&bank[moment]?.includes(history.events[eventId]))return history.events[eventId];
 const options=bank[moment]||[];if(!options.length)return null;
 const used=Array.isArray(history.used[moment])?history.used[moment].filter(key=>options.includes(key)):[],fresh=options.filter(key=>!used.includes(key));
 // Once a deck is exhausted, avoid an immediate repeat at the cycle boundary.
 const pool=fresh.length?fresh:options.filter(key=>key!==used.at(-1));
 const selected=(pool.length?pool:options)[Math.floor(random()*(pool.length||options.length))];
 history.used[moment]=fresh.length?[...used,selected]:[used.at(-1),selected].filter(Boolean);
 history.events[eventId]=selected;
 const keys=Object.keys(history.events);for(const key of keys.slice(0,Math.max(0,keys.length-150)))delete history.events[key];
 return selected;
}
