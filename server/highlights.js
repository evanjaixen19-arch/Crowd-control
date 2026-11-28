// Keep completed, scored answers only; never retain private drafts or sessions.
export function recordHighlights(history,players,match,round){
 for(const id of match.authors){
  const answer=match.answers[id],points=match.points[id]||0;
  const votes=Object.values(match.votes).filter(v=>v===id).length+(match.audienceWinner===id?1:0);
  if(!answer||points<=0||votes<=0)continue;
  const player=players.find(p=>p.id===id);if(!player)continue;
  history.push({id:`${match.id}-${id}`,round,prompt:match.prompt.text,answer:Array.isArray(answer)?[...answer]:answer,player:{id:player.id,name:player.name,mascotId:player.mascotId},votes,points,audienceFavorite:match.audienceWinner===id,sweep:match.sweep?.winner===id});
 }
}
export function buildHighlights(history){
 return [1,2,3].flatMap(round=>{const entries=history.filter(h=>h.round===round),best=Math.max(0,...entries.map(h=>h.points));return entries.filter(h=>h.points===best&&best>0);});
}
