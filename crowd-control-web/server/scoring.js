// Everyone in the game's roster counts, even if they disconnect during voting.
// In the finale the candidate cannot vote for their own set, so their vote is
// excluded only from that candidate's sweep electorate.
export function scoreMatch(players,match,round){
 const audience=Object.values(match.audienceVotes||{});
 const audienceCounts=match.authors.map(id=>[id,audience.filter(v=>v===id).length]);
 const audienceMax=Math.max(0,...audienceCounts.map(([,count])=>count));
 const favorites=audienceCounts.filter(([,count])=>count===audienceMax&&count>0);
 const audienceWinner=favorites.length===1&&match.answers[favorites[0][0]]?favorites[0][0]:null;
 const votes=[...Object.values(match.votes),...(audienceWinner?[audienceWinner]:[])];
 const counts=Object.fromEntries(match.authors.map(id=>[id,votes.filter(v=>v===id).length]));
 const maximum=Math.max(0,...Object.values(counts));
 const valid=match.authors.filter(id=>Boolean(match.answers[id]));
 let sweep=null;
 if(valid.length>=2)for(const id of valid){
  const eligible=players.filter(p=>round===3?p.id!==id:!match.authors.includes(p.id));
  if(eligible.length>=2&&eligible.every(p=>match.votes[p.id]===id)&&(!audience.length||audienceWinner===id)){
   sweep={winner:id,bonus:500*round,votes:eligible.length,eligible:eligible.length};break;
  }
 }
 const breakdown=Object.fromEntries(match.authors.map(id=>{
  const votePoints=match.answers[id]?counts[id]*100*round:0;
  const winnerBonus=match.answers[id]&&counts[id]>0&&counts[id]===maximum?300*round:0;
  const sweepBonus=sweep?.winner===id?sweep.bonus:0;
  return [id,{votePoints,winnerBonus,sweepBonus,total:votePoints+winnerBonus+sweepBonus}];
 }));
 return {sweep,breakdown,audienceWinner};
}
