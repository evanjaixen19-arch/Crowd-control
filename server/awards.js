export const createAwardStats=()=>({votes:{},closeSplits:{},roundOneScores:null});
export function recordAwardMatch(stats,match,round){
 const counts=Object.fromEntries(match.authors.map(id=>[id,match.answers[id]?Object.values(match.votes).filter(v=>v===id).length+(match.audienceWinner===id?1:0):0]));
 for(const [id,count]of Object.entries(counts))stats.votes[id]=(stats.votes[id]||0)+count;
 // Head-to-head results only: both answers must earn votes, at most one apart.
 if(round<3&&match.authors.length===2){const [a,b]=match.authors;if(counts[a]>0&&counts[b]>0&&Math.abs(counts[a]-counts[b])<=1)for(const id of [a,b])stats.closeSplits[id]=(stats.closeSplits[id]||0)+1;}
}
const rank=(players,scores,id)=>1+players.filter(p=>(scores[p.id]||0)>(scores[id]||0)).length;
export function buildAwards(players,stats){
 const finalScores=Object.fromEntries(players.map(p=>[p.id,p.score]));
 const gains=Object.fromEntries(players.map(p=>[p.id,stats.roundOneScores?Math.max(0,rank(players,stats.roundOneScores,p.id)-rank(players,finalScores,p.id)):0]));
 const definitions=[
  {id:'divisive',title:'Most Divisive',quip:'The room would like a word. In two separate groups.',values:stats.closeSplits,unit:n=>`${n} close head-to-head result${n===1?'':'s'}`,rule:'Most head-to-head results with votes for both answers and a margin of one or less.',empty:'No close splits this time. The room was suspiciously decisive.'},
  {id:'comeback',title:'Comeback Kid',quip:'Apparently the first round was just a sound check.',values:gains,unit:n=>`Climbed ${n} place${n===1?'':'s'} after round 1`,rule:'Biggest improvement in rank from the end of round 1 to the final scoreboard.',empty:'No one climbed the standings after round 1. An unusually stable disaster.'},
  {id:'favorite',title:'Crowd Favorite',quip:'Your ego has requested a larger dressing room.',values:stats.votes,unit:n=>`${n} vote${n===1?'':'s'} earned across all rounds`,rule:'Most ballots earned. Each audience favorite counts as one ballot.',empty:'No votes cast. A bold experiment in silent comedy.'}
 ];
 return definitions.map(({values,unit,empty,...definition})=>{const metric=Math.max(0,...players.map(p=>values[p.id]||0));const winners=metric?players.filter(p=>values[p.id]===metric).map(({id,name,mascotId})=>({id,name,mascotId})):[];return {...definition,metric,winners,detail:metric?unit(metric):empty};});
}
