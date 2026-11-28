import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {Server} from 'socket.io';
import {io as client} from 'socket.io-client';
import {attachGame} from '../server/game.js';
import {PROMPTS} from '../server/prompts.js';
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn){for(let i=0;i<250;i++){if(fn())return;await delay(10);}throw Error('State timed out');}
async function harness(t,durations,extra={}){const http=createServer(),io=new Server(http);const game=attachGame(io,{durations:{promptReveal:5,answerReveal:5,...(durations||{writing:60000,voting:60000,results:60000})},tickMs:10,...extra});await new Promise(r=>http.listen(0,'127.0.0.1',r));const sockets=[];t.after(()=>{game.close();sockets.forEach(s=>s.disconnect());io.close();http.close();});const connect=async()=>{const s=client(`http://127.0.0.1:${http.address().port}`,{forceNew:true});sockets.push(s);s.on('state',v=>s.state=v);s.on('playerToken',v=>s.session=v);s.on('hostToken',v=>s.hostSession={...v,host:true});await new Promise(r=>s.on('connect',r));return s;};const host=await connect();await send(host,'create',{category:extra.legalPolicy?'family':'mixed',...(extra.legalPolicy?{legalAcceptance:{version:extra.legalPolicy.version,agreed:true,ageConfirmed:true,adultConfirmed:true}}:{})});return{host,connect,game};}
const send=(s,event,data={})=>new Promise((resolve,reject)=>s.emit(event,data,r=>r.error?reject(Error(r.error)):resolve(r)));
test('at least 200 unique original prompts',()=>{assert.ok(PROMPTS.length>=200);assert.equal(new Set(PROMPTS.map(p=>p.text)).size,PROMPTS.length);});
for(const count of Array.from({length:10},(_,i)=>i+3))test(`complete three-round game with ${count} players`,async t=>{const {host,connect,game}=await harness(t);const players=[];for(let i=0;i<count;i++){const p=await connect();await send(p,'join',{code:host.state.code,name:`Player ${i}`});players.push(p);}await send(host,'control',{command:'tutorial'});for(const p of players)await send(p,'practiceVote',{id:'a'});await send(host,'control',{command:'skip'});assert.deepEqual(host.state.practice.counts,[count,0]);assert.ok(host.state.players.every(p=>p.score===0));await send(host,'control',{command:'skip'});const used=new Set(),expectedVotes={};for(let round=1;round<=3;round++){await until(()=>players.every(p=>p.state.phase==='writing'&&p.state.round===round));const matches=game.rooms.get(host.state.code).matches;assert.equal(matches.length,round===3?1:count);for(const m of matches){assert.equal(new Set(m.authors).size,round===3?count:2);}for(const p of players)assert.equal(matches.filter(m=>m.authors.includes(p.state.me)).length,round===3?1:2);for(const m of matches){assert.ok(!used.has(m.prompt.id));used.add(m.prompt.id);}for(const p of players){assert.equal(p.state.assignments.length,round===3?1:2);for(const a of p.state.assignments)await send(p,'answer',{id:a.id,...(round===3?{lines:[`One from ${p.state.me}`,'Two funny things','The punchline']}:{text:`Funny answer ${p.state.me}`})});}await until(()=>host.state.phase==='voting');for(let idx=0;idx<(round===3?1:count);idx++){await until(()=>host.state.phase==='voting'&&host.state.index===idx);const m=game.rooms.get(host.state.code).matches[idx];assert.equal(host.state.readiness.mode,round===3?'finalVoting':'voting');assert.equal(host.state.readiness.summary.ready,0);assert.equal(host.state.readiness.summary.total,round===3?count:count-2);await until(()=>players.every(p=>p.state.phase==='voting'&&p.state.index===idx));for(const p of players){assert.equal(p.state.readiness,undefined);assert.deepEqual(p.state.highlights,[]);assert.deepEqual(p.state.awards,[]);assert.ok(p.state.match.answers.every(a=>a.author===undefined));assert.ok(p.state.match.answers.every(a=>!players.some(q=>q.state.me===a.id)));if(m.authors.includes(p.state.me)){await assert.rejects(send(p,'vote',{id:m.choiceIds[p.state.me]}));}}for(const p of players){if(round===3||!m.authors.includes(p.state.me)){const choice=m.authors.find(id=>id!==p.state.me);await send(p,'vote',{id:m.choiceIds[choice]});expectedVotes[choice]=(expectedVotes[choice]||0)+1;}}await until(()=>host.state.phase==='results');assert.ok(['noVotes','tie','sweep','comeback','close','lead','regular'].includes(host.state.match.announcerMoment));assert.ok(host.state.match.answers.every(a=>a.author));await send(host,'control',{command:'skip'});}}await until(()=>host.state.phase==='final');assert.equal(host.state.awards.length,3);assert.deepEqual([...new Set(host.state.highlights.map(h=>h.round))],[1,2,3]);for(const h of host.state.highlights){assert.ok(h.points>0&&h.votes>0);assert.ok(host.state.players.some(p=>p.id===h.player.id&&p.name===h.player.name));assert.equal(Array.isArray(h.answer),h.round===3);}const savedHighlights=structuredClone(host.state.highlights);const favorite=host.state.awards.find(a=>a.id==='favorite');assert.equal(favorite.metric,Math.max(...Object.values(expectedVotes)));assert.deepEqual(favorite.winners.map(p=>p.id).sort(),Object.keys(expectedVotes).filter(id=>expectedVotes[id]===favorite.metric).sort());const savedAwards=structuredClone(host.state.awards),savedScores=host.state.players.map(p=>p.score),reconnected=await connect();await send(reconnected,'join',players[0].session);assert.deepEqual(reconnected.state.highlights,savedHighlights);assert.deepEqual(reconnected.state.awards,savedAwards);await send(host,'control',{command:'skip'});assert.deepEqual(host.state.players.map(p=>p.score),savedScores);assert.deepEqual(host.state.highlights,savedHighlights);assert.deepEqual(host.state.awards,savedAwards);assert.ok(host.state.players.some(p=>p.score>0));await send(host,'control',{command:'restart'});await until(()=>host.state.phase==='lobby');assert.ok(host.state.players.every(p=>p.score===0));assert.deepEqual(host.state.highlights,[]);assert.deepEqual(game.rooms.get(host.state.code).highlightHistory,[]);assert.deepEqual(host.state.awards,[]);assert.deepEqual(game.rooms.get(host.state.code).awardStats,{votes:{},closeSplits:{},roundOneScores:null});});
test('reconnect retains answers, pause freezes timer, missing answers resolve',async t=>{const {host,connect,game}=await harness(t,{writing:180,voting:70,results:40});const players=[];for(let i=0;i<3;i++){const p=await connect();await send(p,'join',{code:host.state.code,name:`P${i}`});players.push(p);}await send(host,'control',{command:'start'});await until(()=>players[0].state.phase==='writing');await send(host,'control',{command:'pause'});await delay(220);assert.equal(host.state.phase,'writing');const session=players[0].session;players[0].disconnect();const replacement=await connect();await send(replacement,'join',session);assert.equal(replacement.state.me,players[0].state.me);await assert.rejects(send(replacement,'answer',{id:replacement.state.assignments[0].id,text:'blocked'}));await send(host,'control',{command:'pause'});const a=replacement.state.assignments[0];await send(replacement,'answer',{id:a.id,text:'Persist me'});replacement.disconnect();const again=await connect();await send(again,'join',session);assert.equal(again.state.assignments.find(x=>x.id===a.id).answer,'Persist me');await until(()=>host.state.phase==='final');assert.deepEqual(host.state.highlights,[]);assert.ok(host.state.players.every(p=>Number.isFinite(p.score)));});
test('tied answers receive equal bonus and disconnected voters do not stall',async t=>{const {host,connect}=await harness(t);const players=[];for(let i=0;i<4;i++){const p=await connect();await send(p,'join',{code:host.state.code,name:`Tie${i}`});players.push(p);}await send(host,'control',{command:'start'});await until(()=>players.every(p=>p.state.phase==='writing'));for(const p of players)for(const a of p.state.assignments)await send(p,'answer',{id:a.id,text:'An equally good joke'});await until(()=>players.every(p=>p.state.phase==='voting'));const voters=players.filter(p=>!p.state.match.own);const options=host.state.match.answers;await send(voters[0],'vote',{id:options[0].id});await send(voters[1],'vote',{id:options[1].id});await until(()=>host.state.phase==='results');assert.deepEqual(host.state.match.answers.map(a=>a.points),[400,400]);await send(host,'control',{command:'skip'});await until(()=>players.every(p=>p.state.phase==='voting'));const next=players.filter(p=>!p.state.match.own);next[0].disconnect();await delay(30);await send(next[1],'vote',{id:host.state.match.answers[0].id});await until(()=>host.state.phase==='results');});
test('crowd reactions stay in-room, are limited per player and never change scores',async t=>{
 const {host,connect}=await harness(t);const players=[];for(let i=0;i<3;i++){const p=await connect();await send(p,'join',{code:host.state.code,name:`React${i}`});players.push(p);}
 const outsider=await connect();await send(outsider,'create');const received=[];const leaked=[];host.on('reaction',r=>received.push(r));outsider.on('reaction',r=>leaked.push(r));
 await assert.rejects(send(players[0],'react',{kind:'laugh'}));await assert.rejects(send(host,'react',{kind:'laugh'}));
 await send(host,'control',{command:'start'});await send(host,'control',{command:'skip'});await assert.rejects(send(players[0],'react',{kind:'laugh'}));
 await until(()=>host.state.phase==='voting');await send(host,'control',{command:'skip'});await until(()=>players.every(p=>p.state.phase==='results'));
 await assert.rejects(send(players[0],'react',{kind:'fake'}));const scores=host.state.players.map(p=>p.score);
 await send(players[0],'react',{kind:'laugh'});await until(()=>received.length===1);assert.equal(received[0].kind,'laugh');assert.equal(players[0].state.reactionUsed,true);assert.deepEqual(host.state.players.map(p=>p.score),scores);
 await assert.rejects(send(players[0],'react',{kind:'gasp'}));assert.equal(leaked.length,0);
 const session=players[0].session;players[0].disconnect();const again=await connect();await send(again,'join',session);assert.equal(again.state.reactionUsed,true);await assert.rejects(send(again,'react',{kind:'groan'}));
 await send(host,'control',{command:'pause'});await assert.rejects(send(players[1],'react',{kind:'groan'}));await send(host,'control',{command:'pause'});
 await send(host,'control',{command:'skip'});await until(()=>host.state.phase==='voting');await send(host,'control',{command:'skip'});await until(()=>again.state.phase==='results');assert.equal(again.state.reactionUsed,false);await send(again,'react',{kind:'gasp'});await until(()=>received.length===2);
});
test('custom prompts are private, host reviewed, editable and retained on reconnect',async t=>{
 const {host,connect}=await harness(t);const a=await connect(),b=await connect();await send(a,'join',{code:host.state.code,name:'Author'});await send(b,'join',{code:host.state.code,name:'Other'});
 await assert.rejects(send(host,'submitPrompt',{text:'A host cannot submit this way'}));
 await assert.rejects(send(a,'submitPrompt',{text:'short'}));await assert.rejects(send(a,'submitPrompt',{text:'x'.repeat(181)}));
 await send(a,'submitPrompt',{text:'The secret reason our group is late: ___'});
 await until(()=>host.state.customPrompts.length===1);const first=host.state.customPrompts[0];assert.equal(first.status,'pending');assert.equal(b.state.customPrompts.length,0);assert.ok(!JSON.stringify(b.state).includes(first.text));assert.equal(host.state.customPromptCount,1);
 await assert.rejects(send(b,'reviewPrompt',{id:first.id,status:'approved'}));await assert.rejects(send(b,'submitPrompt',{id:first.id,text:'An attempted edit to someone else’s prompt'}));await assert.rejects(send(b,'removePrompt',{id:first.id}));
 await assert.rejects(send(b,'submitPrompt',{text:'  THE SECRET REASON OUR GROUP IS LATE: ___  '}));
 await send(host,'reviewPrompt',{id:first.id,status:'approved'});assert.equal(host.state.approvedPromptCount,1);
 await send(a,'submitPrompt',{id:first.id,text:'Our group chat needs a very unusual mascot: ___'});assert.equal(host.state.customPrompts[0].status,'pending');assert.equal(host.state.approvedPromptCount,0);
 await send(host,'reviewPrompt',{id:first.id,status:'rejected'});await send(a,'submitPrompt',{text:'The documentary about our last vacation is titled ___'});await assert.rejects(send(a,'submitPrompt',{text:'A third secret prompt that should be blocked'}));
 const session=a.session;a.disconnect();const resumed=await connect();await send(resumed,'join',session);assert.equal(resumed.state.customPrompts.length,2);assert.equal(resumed.state.customPrompts[0].status,'rejected');
 await send(resumed,'removePrompt',{id:first.id});assert.equal(host.state.customPromptCount,1);await send(resumed,'submitPrompt',{text:'The one thing we should never bring to a picnic is ___'});assert.equal(host.state.customPromptCount,2);
 const c=await connect();await send(c,'join',{code:host.state.code,name:'Third'});await send(host,'control',{command:'start'});await assert.rejects(send(resumed,'submitPrompt',{text:'This arrives after the game has already started'}));await assert.rejects(send(host,'reviewPrompt',{id:host.state.customPrompts[0]?.id,status:'approved'}));
});
for(const count of [3,5,12])test(`approved custom prompts mix without repeats for ${count} players`,async t=>{
 const {host,connect,game}=await harness(t);const players=[];for(let i=0;i<count;i++){const p=await connect();await send(p,'join',{code:host.state.code,name:`Custom${i}`});players.push(p);for(let j=0;j<2;j++)await send(p,'submitPrompt',{text:`The secret group memory number ${i} and ${j} is ___`});}
 for(const p of host.state.customPrompts)await send(host,'reviewPrompt',{id:p.id,status:'approved'});
 await send(host,'control',{command:'start'});const seen=new Set();let custom=0,total=0;
 for(let round=1;round<=3;round++){
  await until(()=>host.state.phase==='writing'&&host.state.round===round);const room=game.rooms.get(host.state.code);
  for(const m of room.matches){assert.ok(!seen.has(m.prompt.id));seen.add(m.prompt.id);if(m.prompt.category==='custom'){assert.equal(total%3,1);assert.ok(round<3);custom++;}else assert.notEqual(m.prompt.category,'custom');total++;}
  assert.equal(host.state.customPrompts.length,0);await send(host,'control',{command:'skip'});
  for(let i=0;i<room.matches.length;i++){await until(()=>host.state.phase==='voting');await send(host,'control',{command:'skip'});await send(host,'control',{command:'skip'});}
 }
 await until(()=>host.state.phase==='final');assert.equal(custom,Math.floor((count*2+1)/3));await send(host,'control',{command:'restart'});assert.equal(host.state.approvedPromptCount,count*2);assert.equal(host.state.customPrompts.length,count*2);
});
test('staged reveals withhold answers and authors, freeze on pause, reconnect, and block early voting',async t=>{
 const {host,connect,game}=await harness(t,{writing:60000,voting:60000,results:60000,promptReveal:200,answerReveal:200});
 const players=[];for(let i=0;i<3;i++){const p=await connect();await send(p,'join',{code:host.state.code,name:`Reveal${i}`});players.push(p);}
 await send(host,'control',{command:'start'});await until(()=>players.every(p=>p.state.phase==='writing'));
 for(const p of players)for(const a of p.state.assignments)await send(p,'answer',{id:a.id,text:`Secret punchline from ${p.state.me}`});
 await until(()=>host.state.phase==='reveal');assert.equal(host.state.revealCount,0);assert.ok(host.state.match.answers.every(a=>!a.revealed&&a.text===undefined&&a.author===undefined&&a.votes===undefined));
 const m=game.rooms.get(host.state.code).matches[0];const voter=players.find(p=>!m.authors.includes(p.state.me));const choice=m.choiceIds[m.authors[0]];
 await assert.rejects(send(voter,'vote',{id:choice}));await assert.rejects(send(players[0],'react',{kind:'laugh'}));
 await send(host,'control',{command:'pause'});await delay(250);assert.equal(host.state.revealCount,0);await assert.rejects(send(host,'control',{command:'skip'}));
 await send(host,'control',{command:'pause'});await until(()=>host.state.revealCount===1);await send(host,'control',{command:'pause'});
 assert.ok(host.state.match.answers[0].text.startsWith('Secret punchline'));assert.equal(host.state.match.answers[1].text,undefined);assert.equal(host.state.match.announcerMoment,undefined);assert.ok(host.state.match.answers.every(a=>a.author===undefined));
 const session=voter.session;voter.disconnect();const resumed=await connect();await send(resumed,'join',session);assert.equal(resumed.state.phase,'reveal');assert.equal(resumed.state.revealCount,1);assert.equal(resumed.state.match.answers[1].text,undefined);
 await delay(250);assert.equal(host.state.revealCount,1);await send(host,'control',{command:'pause'});await send(host,'control',{command:'skip'});
 assert.equal(host.state.revealCount,2);assert.equal(host.state.phase,'reveal');await assert.rejects(send(resumed,'vote',{id:choice}));
 await send(host,'control',{command:'skip'});assert.equal(host.state.phase,'voting');assert.ok(host.state.match.answers.every(a=>a.revealed&&a.author===undefined));await send(resumed,'vote',{id:choice});await until(()=>host.state.phase==='results');assert.ok(host.state.match.answers.every(a=>a.author));
 await send(host,'control',{command:'skip'});assert.equal(host.state.phase,'reveal');assert.equal(host.state.revealCount,0);assert.ok(host.state.match.answers.every(a=>a.text===undefined));
 await send(host,'control',{command:'restart'});assert.equal(host.state.phase,'lobby');
});
async function reachFinalWriting(host){for(let i=0;i<200;i++){if(host.state.phase==='writing'&&host.state.round===3)return;await send(host,'control',{command:host.state.phase==='lobby'?'start':'skip'});}throw Error('Could not reach final writing');}
test('Triple Trouble validates three lines, restores private drafts, auto-submits complete drafts, and scores whole sets',async t=>{
 const {host,connect,game}=await harness(t);const players=[];for(let i=0;i<3;i++){const p=await connect();await send(p,'join',{code:host.state.code,name:`Triple${i}`});players.push(p);}await reachFinalWriting(host);await until(()=>players.every(p=>p.state.phase==='writing'&&p.state.round===3));
 const a=players[0].state.assignments[0];assert.equal(a.triple,true);assert.deepEqual(a.draft,['','','']);
 for(const lines of [['one','two'],['one','','three'],['x'.repeat(81),'two','three'],['one',2,'three']])await assert.rejects(send(players[0],'answer',{id:a.id,lines}));await assert.rejects(send(players[0],'answer',{id:a.id,text:'Not a set'}));
 await send(players[0],'draftTriple',{id:a.id,lines:['first draft','second draft','']});assert.equal(host.state.submitted,0);assert.ok(!JSON.stringify(players[1].state).includes('first draft'));
 const session=players[0].session;players[0].disconnect();const resumed=await connect();await send(resumed,'join',session);players[0]=resumed;assert.deepEqual(resumed.state.assignments[0].draft,['first draft','second draft','']);
 await send(resumed,'answer',{id:a.id,lines:['  A wizard  ','A goose','A suspicious hat']});assert.equal(host.state.submitted,1);
 await send(players[1],'draftTriple',{id:a.id,lines:['A waffle','A pancake','An emergency biscuit']});await send(players[2],'draftTriple',{id:a.id,lines:['Only one','','']});
 await send(host,'control',{command:'skip'});const m=game.rooms.get(host.state.code).matches[0];assert.equal(m.prompt.id.startsWith('t'),true);assert.equal(Object.keys(m.answers).length,2);assert.ok(host.state.match.answers.every(answer=>answer.lines===undefined));
 await until(()=>players.every(p=>p.state.phase==='voting'));assert.ok(host.state.match.answers.every(answer=>!answer.author));const [p0,p1,p2]=players.map(p=>p.state.me);
 assert.deepEqual(host.state.match.answers.find(answer=>answer.id===m.choiceIds[p0]).lines,['A wizard','A goose','A suspicious hat']);assert.equal(host.state.match.answers.find(answer=>answer.id===m.choiceIds[p2]).missing,true);
 await assert.rejects(send(players[0],'vote',{id:m.choiceIds[p0]}));await assert.rejects(send(players[0],'vote',{id:m.choiceIds[p2]}));await send(players[0],'vote',{id:m.choiceIds[p1]});await send(players[1],'vote',{id:m.choiceIds[p0]});await send(players[2],'vote',{id:m.choiceIds[p0]});await until(()=>host.state.phase==='results');
 assert.equal(host.state.match.answers.find(answer=>answer.id===m.choiceIds[p0]).points,3000);assert.equal(host.state.match.answers.find(answer=>answer.id===m.choiceIds[p1]).points,300);assert.equal(host.state.match.answers.find(answer=>answer.id===m.choiceIds[p2]).points,0);
 await send(host,'control',{command:'skip'});assert.equal(host.state.phase,'final');await send(host,'control',{command:'restart'});assert.equal(host.state.round,0);
});
test('Triple Trouble writing and voting timers resolve incomplete sets and a tied vote',async t=>{
 const {host,connect}=await harness(t,{writing:60000,voting:60000,results:60000,finalWriting:200,finalVoting:100});const players=[];for(let i=0;i<3;i++){const p=await connect();await send(p,'join',{code:host.state.code,name:`Timeout${i}`});players.push(p);}await reachFinalWriting(host);await until(()=>players.every(p=>p.state.round===3));const id=players[0].state.assignments[0].id;
 await send(players[0],'draftTriple',{id,lines:['First','Second','Third']});await send(players[1],'draftTriple',{id,lines:['Another','Funny','Set']});await send(players[2],'draftTriple',{id,lines:['Not enough','','']});
 await until(()=>host.state.phase==='voting');assert.equal(host.state.match.answers.filter(a=>a.lines?.length===3).length,2);const own0=players[0].state.match.ownChoice,own1=players[1].state.match.ownChoice;await send(players[0],'vote',{id:own1});await send(players[1],'vote',{id:own0});await until(()=>host.state.phase==='results');assert.deepEqual(host.state.match.answers.filter(a=>!a.missing).map(a=>a.points),[1200,1200]);assert.equal(host.state.match.answers.find(a=>a.missing).points,0);
});
test('Crowd Sweep is hidden before results, awarded once, and retained on reconnect',async t=>{
 const {host,connect,game}=await harness(t);let hostSession;host.on('hostToken',v=>hostSession=v);await send(host,'create',{category:'family'});
 const players=[];for(let i=0;i<4;i++){const p=await connect();await send(p,'join',{code:host.state.code,name:`Sweep${i}`});players.push(p);}await send(host,'control',{command:'start'});await until(()=>players.every(p=>p.state.phase==='writing'));
 for(const p of players)for(const a of p.state.assignments)await send(p,'answer',{id:a.id,text:'A solid joke'});
 await until(()=>host.state.phase==='voting');assert.equal(host.state.match.sweep,null);assert.ok(host.state.match.answers.every(a=>a.breakdown===undefined));
 const m=game.rooms.get(host.state.code).matches[0],winner=m.authors[0],voters=players.filter(p=>!m.authors.includes(p.state.me));for(const p of voters)await send(p,'vote',{id:m.choiceIds[winner]});await until(()=>host.state.phase==='results');
 assert.equal(host.state.match.sweep.choiceId,m.choiceIds[winner]);assert.equal(host.state.match.sweep.author,players.find(p=>p.state.me===winner).session.name);assert.equal(host.state.match.sweep.bonus,500);
 const answer=host.state.match.answers.find(a=>a.id===m.choiceIds[winner]);assert.equal(answer.points,1000);assert.equal(answer.breakdown.sweepBonus,500);const scores=host.state.players.map(p=>p.score);
 const resumedHost=await connect();await send(resumedHost,'join',{...hostSession,host:true});assert.equal(resumedHost.state.match.sweep.bonus,500);assert.deepEqual(resumedHost.state.players.map(p=>p.score),scores);
 await send(host,'control',{command:'pause'});await send(host,'control',{command:'pause'});assert.deepEqual(host.state.players.map(p=>p.score),scores);
 await send(host,'control',{command:'skip'});assert.equal(host.state.match.sweep,null);await send(host,'control',{command:'restart'});assert.ok(host.state.players.every(p=>p.score===0));
});

test('mascots are unique, authoritative, lobby-only and retained on reconnect and restart',async t=>{
 const {host,connect}=await harness(t);const a=await connect(),b=await connect();await send(a,'join',{code:host.state.code,name:'Mascot A'});await send(b,'join',{code:host.state.code,name:'Mascot B'});
 await assert.rejects(send(host,'selectMascot',{id:'critter-11'}));await assert.rejects(send(a,'selectMascot',{id:'unknown'}));await assert.rejects(send(a,'selectMascot',{id:b.state.players.find(p=>p.id===b.state.me).mascotId}));
 await send(a,'selectMascot',{id:'critter-11'});await until(()=>host.state.players.find(p=>p.id===a.state.me).mascotId==='critter-11');await assert.rejects(send(b,'selectMascot',{id:'critter-11'}));
 const session=a.session;a.disconnect();const resumed=await connect();await send(resumed,'join',session);assert.equal(resumed.state.players.find(p=>p.id===resumed.state.me).mascotId,'critter-11');
 for(let i=2;i<12;i++){const p=await connect();await send(p,'join',{code:host.state.code,name:`Mascot ${i}`});}await until(()=>host.state.players.length===12);assert.equal(new Set(host.state.players.map(p=>p.mascotId)).size,12);
 await send(host,'control',{command:'start'});await assert.rejects(send(resumed,'selectMascot',{id:'critter-11'}));await send(host,'control',{command:'restart'});assert.equal(host.state.players.find(p=>p.id===resumed.state.me).mascotId,'critter-11');
});

test('audience joins midgame, votes anonymously as one ballot, reconnects and cannot use player or host actions',async t=>{
 const {host,connect,game}=await harness(t);const players=[];for(let i=0;i<3;i++){const p=await connect();await send(p,'join',{code:host.state.code,name:`Actor ${i}`});players.push(p);}await send(host,'control',{command:'start'});
 const watcher=await connect();await send(watcher,'join',{code:host.state.code,name:'Front row',audience:true});assert.equal(watcher.state.audience,true);assert.equal(watcher.state.assignments.length,0);assert.equal(watcher.state.players.length,3);assert.equal(watcher.state.audienceCount,1);assert.equal(watcher.state.customPrompts.length,0);
 await assert.rejects(send(watcher,'control',{command:'skip'}));await assert.rejects(send(watcher,'selectMascot',{id:'critter-11'}));await assert.rejects(send(watcher,'submitPrompt',{text:'The audience should never be able to submit this'}));
 const room=game.rooms.get(host.state.code),m=room.matches[0];await assert.rejects(send(watcher,'answer',{id:m.id,text:'Not a player'}));await assert.rejects(send(watcher,'draftTriple',{id:m.id,lines:['A','B','C']}));await assert.rejects(send(watcher,'vote',{id:m.choiceIds[m.authors[0]]}));
 for(const p of players)for(const a of p.state.assignments)await send(p,'answer',{id:a.id,text:'An original joke'});await until(()=>watcher.state.phase==='voting');assert.ok(watcher.state.match.answers.every(a=>!a.author));assert.equal(watcher.state.match.audienceBallot,undefined);assert.equal(watcher.state.match.audienceVotes,undefined);
 const voter=players.find(p=>!m.authors.includes(p.state.me));await send(voter,'vote',{id:m.choiceIds[m.authors[0]]});await delay(20);assert.equal(host.state.phase,'voting','connected audience has time to vote');await send(watcher,'vote',{id:m.choiceIds[m.authors[1]]});await until(()=>host.state.phase==='results');assert.equal(host.state.match.audienceBallot,m.choiceIds[m.authors[1]]);assert.equal(host.state.match.answers.find(a=>a.id===m.choiceIds[m.authors[1]]).votes,1);assert.equal(watcher.state.match.voted,true);
 await assert.rejects(send(watcher,'vote',{id:m.choiceIds[m.authors[0]]}));const scores=host.state.players.map(p=>p.score);await send(watcher,'react',{kind:'laugh'});assert.deepEqual(host.state.players.map(p=>p.score),scores);
 const session=watcher.session;watcher.disconnect();const resumed=await connect();await send(resumed,'join',session);assert.equal(resumed.state.audience,true);assert.equal(resumed.state.match.voted,true);assert.equal(resumed.state.reactionUsed,true);assert.equal(resumed.state.audienceCount,1);
 await send(host,'control',{command:'restart'});await until(()=>resumed.state.phase==='lobby');assert.equal(resumed.state.audience,true);assert.equal(resumed.state.players.length,3);assert.equal(resumed.state.audienceCount,1);
});

test('missing audience votes resolve on the timer and a late audience member cannot see vote tallies',async t=>{
 const {host,connect}=await harness(t,{writing:60000,voting:140,results:60000});for(let i=0;i<3;i++){const p=await connect();await send(p,'join',{code:host.state.code,name:`Timer ${i}`});}await send(host,'control',{command:'start'});const watcher=await connect();await send(watcher,'join',{code:host.state.code,name:'Late audience',audience:true});await send(host,'control',{command:'skip'});await until(()=>watcher.state.phase==='voting');assert.equal(watcher.state.match.audienceVotes,undefined);await assert.rejects(send(watcher,'vote',{id:watcher.state.match.answers[0].id}),'missing answers cannot receive votes');await until(()=>host.state.phase==='results');assert.equal(host.state.match.audienceBallot,null);assert.ok(host.state.players.every(p=>p.score===0));
});

test('complete three-round game includes audience ballots in every matchup and the finale',async t=>{
 const {host,connect,game}=await harness(t);const players=[],audience=[];for(let i=0;i<3;i++){const p=await connect();await send(p,'join',{code:host.state.code,name:`Finalist ${i}`});players.push(p);}for(let i=0;i<2;i++){const p=await connect();await send(p,'join',{code:host.state.code,name:`Seat ${i}`,audience:true});audience.push(p);}await send(host,'control',{command:'start'});
 for(let round=1;round<=3;round++){
  await until(()=>players.every(p=>p.state.phase==='writing'&&p.state.round===round));assert.ok(audience.every(p=>p.state.assignments.length===0));
  for(const p of players)for(const a of p.state.assignments)await send(p,'answer',{id:a.id,...(round===3?{lines:['Opening line','Escalation','Punchline']}:{text:'A competitive answer'})});
  for(let i=0;i<(round===3?1:3);i++){
   await until(()=>host.state.phase==='voting'&&host.state.index===i);const m=game.rooms.get(host.state.code).matches[i];
   for(const p of players)if(round===3||!m.authors.includes(p.state.me))await send(p,'vote',{id:m.choiceIds[m.authors.find(id=>id!==p.state.me)]});
   await send(host,'control',{command:'pause'});await assert.rejects(send(audience[0],'vote',{id:m.choiceIds[m.authors[0]]}));await send(host,'control',{command:'pause'});
   for(const p of audience)await send(p,'vote',{id:m.choiceIds[m.authors[0]]});await until(()=>host.state.phase==='results');assert.equal(host.state.match.audienceBallot,m.choiceIds[m.authors[0]]);assert.equal(host.state.match.audienceVotes[m.choiceIds[m.authors[0]]],2);assert.equal(host.state.players.length,3);await send(host,'control',{command:'skip'});
  }
 }
 await until(()=>audience.every(p=>p.state.phase==='final'));assert.equal(host.state.audienceCount,2);assert.ok(host.state.players.some(p=>p.score>0));
});

test('safety drafts are private, optional to lock, limited across assignments and stable on retries and reconnects',async t=>{
 const {host,connect,game}=await harness(t);const players=[];for(let i=0;i<3;i++){const p=await connect();await send(p,'join',{code:host.state.code,name:`Lifeline ${i}`});players.push(p);}const audience=await connect();await send(audience,'join',{code:host.state.code,name:'Watcher',audience:true});await assert.rejects(send(players[0],'safetyAnswer',{id:'lobby'}));await send(host,'control',{command:'start'});await until(()=>players[0].state.phase==='writing');const a=players[0].state.assignments[0],other=players[0].state.assignments[1],room=game.rooms.get(host.state.code),m=room.matches.find(m=>m.id===a.id);
 await assert.rejects(send(host,'safetyAnswer',{id:a.id}));await assert.rejects(send(audience,'safetyAnswer',{id:a.id}));const outsider=players.find(p=>!m.authors.includes(p.state.me));await assert.rejects(send(outsider,'safetyAnswer',{id:a.id}));await assert.rejects(send(players[0],'safetyAnswer',{id:'invented'}));await send(host,'control',{command:'pause'});await assert.rejects(send(players[0],'safetyAnswer',{id:a.id}));await send(host,'control',{command:'pause'});
 const {safety}=await send(players[0],'safetyAnswer',{id:a.id});assert.equal(typeof safety,'string');assert.equal(players[0].state.assignments[0].safety,safety);assert.equal(players[0].state.assignments[0].answer,'');assert.equal(players[0].state.safetyUsed,true);assert.equal(host.state.submitted,0);assert.equal(JSON.stringify(host.state).includes(safety),false);assert.equal(JSON.stringify(audience.state).includes(safety),false);assert.equal(JSON.stringify(outsider.state).includes(safety),false);assert.equal((await send(players[0],'safetyAnswer',{id:a.id})).safety,safety);await assert.rejects(send(players[0],'safetyAnswer',{id:other.id}));
 const rival=players.find(p=>p.state.me!==players[0].state.me&&m.authors.includes(p.state.me));const alternate=await send(rival,'safetyAnswer',{id:a.id});assert.notEqual(alternate.safety,safety);
 const session=players[0].session;players[0].disconnect();const resumed=await connect();await send(resumed,'join',session);assert.equal(resumed.state.safetyUsed,true);assert.equal(resumed.state.assignments.find(x=>x.id===a.id).safety,safety);await assert.rejects(send(resumed,'safetyAnswer',{id:other.id}));await send(resumed,'answer',{id:a.id,text:safety+'!'});assert.equal(resumed.state.assignments.find(x=>x.id===a.id).answer,safety+'!');await send(host,'control',{command:'skip'});await assert.rejects(send(resumed,'safetyAnswer',{id:a.id}));await until(()=>host.state.phase==='voting');assert.ok(host.state.match.answers.every(answer=>answer.author===undefined&&answer.safety===undefined));await send(host,'control',{command:'restart'});await until(()=>resumed.state.phase==='lobby');assert.equal(resumed.state.safetyUsed,false);
});

for(const count of [5,12])test(`complete game with ${count} players using a safety answer every round`,async t=>{
 const {host,connect,game}=await harness(t);const players=[];for(let i=0;i<count;i++){const p=await connect();await send(p,'join',{code:host.state.code,name:`Safety ${i}`});players.push(p);}await send(host,'control',{command:'start'});
 for(let round=1;round<=3;round++){
  await until(()=>players.every(p=>p.state.phase==='writing'&&p.state.round===round));assert.ok(players.every(p=>!p.state.safetyUsed));const sets=[];
  for(const p of players){const a=p.state.assignments[0];const {safety}=await send(p,'safetyAnswer',{id:a.id});assert.equal(p.state.safetyUsed,true);if(round===3){assert.equal(safety.length,3);assert.deepEqual(p.state.assignments[0].draft,safety);sets.push(JSON.stringify([...safety].sort()));}if(round!==3||p!==players.at(-1))await send(p,'answer',{id:a.id,...(round===3?{lines:safety}:{text:safety})});if(round!==3){const second=p.state.assignments[1];await assert.rejects(send(p,'safetyAnswer',{id:second.id}));await send(p,'answer',{id:second.id,text:'An answer I wrote myself'});}}
  if(round===3){assert.equal(new Set(sets).size,count);assert.equal(host.state.phase,'writing');await send(host,'control',{command:'skip'});}for(let i=0;i<(round===3?1:count);i++){await until(()=>host.state.phase==='voting'&&host.state.index===i);const m=game.rooms.get(host.state.code).matches[i];assert.ok(host.state.match.answers.every(a=>!a.author&&a.safety===undefined));for(const p of players)if(round===3||!m.authors.includes(p.state.me))await send(p,'vote',{id:m.choiceIds[m.authors.find(id=>id!==p.state.me)]});await until(()=>host.state.phase==='results');await send(host,'control',{command:'skip'});}
 }
 await until(()=>host.state.phase==='final');assert.ok(host.state.players.some(p=>p.score>0));await send(host,'control',{command:'restart'});assert.ok(host.state.players.every(p=>p.score===0));await send(host,'control',{command:'start'});await until(()=>players.every(p=>p.state.phase==='writing'&&!p.state.safetyUsed));await send(players[0],'safetyAnswer',{id:players[0].state.assignments[0].id});
});

test('custom prompts offer no unrelated safety answer, and requesting one does not consume the lifeline',async t=>{
 const {host,connect}=await harness(t);const players=[];for(let i=0;i<3;i++){const p=await connect();await send(p,'join',{code:host.state.code,name:`Custom safety ${i}`});players.push(p);}await send(players[0],'submitPrompt',{text:'The group vacation souvenir that nobody will explain is ___'});await send(host,'reviewPrompt',{id:host.state.customPrompts[0].id,status:'approved'});await send(host,'control',{command:'start'});await until(()=>players.every(p=>p.state.phase==='writing'));const owner=players.find(p=>p.state.assignments.some(a=>!a.safetyAvailable)),custom=owner.state.assignments.find(a=>!a.safetyAvailable);await assert.rejects(send(owner,'safetyAnswer',{id:custom.id}),/built-in prompts/);assert.equal(owner.state.safetyUsed,false);await send(owner,'safetyAnswer',{id:owner.state.assignments.find(a=>a.safetyAvailable).id});assert.equal(owner.state.safetyUsed,true);
});

test('host settings are room-scoped, saved across reconnects and restart, and enforced for all four timers',async t=>{
 const {host,connect,game}=await harness(t,{results:60000});const code=host.state.code,otherHost=await connect();await send(otherHost,'create');const players=[];for(let i=0;i<3;i++){const p=await connect();await send(p,'join',{code,name:`Settings ${i}`});players.push(p);}const audience=await connect();await send(audience,'join',{code,name:'Settings audience',audience:true});await assert.rejects(send(players[0],'updateSettings',{settings:{writing:60}}));await assert.rejects(send(audience,'updateSettings',{settings:{writing:60}}));await assert.rejects(send(host,'updateSettings',{settings:{writing:60,finalVoting:999}}));assert.equal(host.state.settings.writing,90);
 const selected={writing:180,voting:60,finalWriting:240,finalVoting:90,roasts:'off',untimed:false,manualReveals:false};await send(host,'updateSettings',{settings:selected});await until(()=>players.every(p=>p.state.settings.writing===180)&&audience.state.settings.roasts==='off');assert.equal(otherHost.state.settings.writing,90);assert.deepEqual(host.state.settings,selected);
 const replacement=await connect();await send(replacement,'join',{code,token:game.rooms.get(code).host,host:true});assert.deepEqual(replacement.state.settings,selected);const resumed=await connect();await send(resumed,'join',players[0].session);assert.deepEqual(resumed.state.settings,selected);await send(host,'control',{command:'start'});
 const checkDuration=(ms)=>assert.ok(host.state.remaining>ms-1000&&host.state.remaining<=ms,`expected ${ms}ms, got ${host.state.remaining}`);
 for(let round=1;round<=3;round++){
  await until(()=>host.state.phase==='writing'&&host.state.round===round);checkDuration(round===3?240000:180000);await assert.rejects(send(host,'updateSettings',{settings:{roasts:'gentle'}}));await send(host,'control',{command:'skip'});
  for(let i=0;i<(round===3?1:3);i++){await until(()=>host.state.phase==='voting'&&host.state.index===i);checkDuration(round===3?90000:60000);await send(host,'control',{command:'pause'});const frozen=host.state.remaining;await delay(25);assert.equal(host.state.remaining,frozen);await assert.rejects(send(host,'updateSettings',{settings:{voting:15}}));await send(host,'control',{command:'pause'});await send(host,'control',{command:'skip'});await send(host,'control',{command:'skip'});}
 }
 await until(()=>host.state.phase==='final');await send(host,'control',{command:'restart'});assert.deepEqual(host.state.settings,selected);await send(host,'updateSettings',{settings:{roasts:'gentle'}});assert.equal(host.state.settings.roasts,'gentle');assert.equal(host.state.settings.writing,180);
});

test('host readiness updates privately through writing, disconnect, reconnect, pause and anonymous voting',async t=>{
 const {host,connect,game}=await harness(t);const players=[];for(let i=0;i<5;i++){const p=await connect();await send(p,'join',{code:host.state.code,name:`Ready ${i}`});players.push(p);}const audience=await connect();await send(audience,'join',{code:host.state.code,name:'Readiness audience',audience:true});assert.equal(host.state.readiness,null);await send(host,'control',{command:'start'});assert.equal(host.state.readiness.players.length,5);assert.equal(host.state.readiness.summary.ready,0);assert.equal(players[0].state.readiness,undefined);assert.equal(audience.state.readiness,undefined);
 await until(()=>players.every(p=>p.state.phase==='writing'));const assignment=players[0].state.assignments[0];await send(players[0],'answer',{id:assignment.id,text:'Keep this answer private'});await until(()=>host.state.readiness.players.find(p=>p.id===players[0].state.me).completed===1);assert.equal(JSON.stringify(host.state.readiness).includes('Keep this answer'),false);const session=players[0].session,id=players[0].state.me;players[0].disconnect();await until(()=>host.state.readiness.players.find(p=>p.id===id).connected===false);assert.equal(host.state.readiness.players.find(p=>p.id===id).completed,1);const resumed=await connect();await send(resumed,'join',session);players[0]=resumed;await until(()=>host.state.readiness.players.find(p=>p.id===id).connected);assert.equal(host.state.readiness.players.find(p=>p.id===id).completed,1);
 await send(host,'control',{command:'pause'});const before=structuredClone(host.state.readiness);await assert.rejects(send(resumed,'answer',{id:assignment.id,text:'Blocked'}));assert.deepEqual(host.state.readiness,before);await send(host,'control',{command:'pause'});
 for(const p of players)for(const a of p.state.assignments)await send(p,'answer',{id:a.id,text:'A locked answer'});await until(()=>host.state.phase==='voting');const m=game.rooms.get(host.state.code).matches[0],voter=players.find(p=>!m.authors.includes(p.state.me));assert.equal(host.state.readiness.mode,'voting');assert.deepEqual(host.state.readiness.summary,{ready:0,total:3,pending:3});await send(voter,'vote',{id:m.choiceIds[m.authors[0]]});await until(()=>host.state.readiness.summary.ready===1);assert.ok(host.state.readiness.players.every(p=>p.voted===undefined&&p.completed===undefined));assert.equal(JSON.stringify(host.state.readiness).includes(m.choiceIds[m.authors[0]]),false);voter.disconnect();await until(()=>host.state.readiness.summary.total===2);assert.equal(host.state.readiness.summary.ready,0);await send(audience,'vote',{id:m.choiceIds[m.authors[1]]});await until(()=>host.state.readiness.audience.ready===1);assert.equal(audience.state.readiness,undefined);assert.equal(resumed.state.readiness,undefined);await send(host,'control',{command:'skip'});assert.equal(host.state.readiness,null);await send(host,'control',{command:'restart'});assert.equal(host.state.readiness,null);
});

test('last pending voter disconnect finishes voting immediately, or after resuming if paused',async t=>{
 const {host,connect}=await harness(t);const players=[];for(let i=0;i<4;i++){const p=await connect();await send(p,'join',{code:host.state.code,name:`Disconnect ${i}`});players.push(p);}const audience=await connect();await send(audience,'join',{code:host.state.code,name:'Last voter',audience:true});const session=audience.session;await send(host,'control',{command:'start'});await until(()=>players.every(p=>p.state.phase==='writing'));for(const p of players)for(const a of p.state.assignments)await send(p,'answer',{id:a.id,text:'A fully submitted answer'});await until(()=>players.every(p=>p.state.phase==='voting'));for(const p of players.filter(p=>!p.state.match.own))await send(p,'vote',{id:host.state.match.answers[0].id});assert.equal(host.state.phase,'voting');await send(host,'control',{command:'pause'});audience.disconnect();await until(()=>host.state.readiness.audience.total===0);assert.equal(host.state.phase,'voting');assert.equal(host.state.paused,true);await send(host,'control',{command:'pause'});await until(()=>host.state.phase==='results');
 const resumed=await connect();await send(resumed,'join',session);await send(host,'control',{command:'skip'});await until(()=>players.every(p=>p.state.phase==='voting'));for(const p of players.filter(p=>!p.state.match.own))await send(p,'vote',{id:host.state.match.answers[0].id});assert.equal(host.state.phase,'voting');resumed.disconnect();await until(()=>host.state.phase==='results');const scores=host.state.players.map(p=>p.score);await delay(25);assert.deepEqual(host.state.players.map(p=>p.score),scores);
});

test('room prompt history survives repeated restarts and stays private',async t=>{
 const {host,connect,game}=await harness(t);
 for(let i=0;i<3;i++){const p=await connect();await send(p,'join',{code:host.state.code,name:`Rematch${i}`});}
 const seen=new Set();const initial=host.state.promptHistory.fresh;
 for(let n=0;n<5;n++){
  await send(host,'control',{command:'start'});
  const room=game.rooms.get(host.state.code);
  for(const m of room.matches){assert.ok(!seen.has(m.prompt.id));seen.add(m.prompt.id);}
  await send(host,'control',{command:'restart'});
  assert.equal(room.used.size,0);
  assert.equal(room.promptHistory.size,seen.size);
  await until(()=>host.state.phase==='lobby');
  assert.equal(host.state.promptHistory.fresh,initial-seen.size);
  assert.deepEqual(Object.keys(host.state.promptHistory).sort(),['finales','fresh']);
 }
});

test('tutorial votes are private, reconnectable, unscored and isolated from round one',async t=>{
 const {host,connect,game}=await harness(t,{tutorial:60000,tutorialResults:60000,writing:60000});
 const players=[];for(let i=0;i<3;i++){const p=await connect();await send(p,'join',{code:host.state.code,name:`Learn${i}`});players.push(p);}
 const audience=await connect();await send(audience,'join',{code:host.state.code,name:'Watcher',audience:true});
 await assert.rejects(send(players[0],'control',{command:'tutorial'}));
 await send(host,'control',{command:'tutorial'});
 await send(players[0],'practiceVote',{id:'a'});await send(audience,'practiceVote',{id:'b'});
 await assert.rejects(send(players[0],'practiceVote',{id:'b'}));await assert.rejects(send(host,'practiceVote',{id:'a'}));
 assert.equal(host.state.practice.counts,undefined);
 await send(host,'control',{command:'pause'});await assert.rejects(send(players[1],'practiceVote',{id:'a'}));
 const session=players[0].session;players[0].disconnect();const resumed=await connect();await send(resumed,'join',session);assert.equal(resumed.state.practice.voted,true);
 await send(host,'control',{command:'pause'});await send(host,'control',{command:'skip'});
 assert.deepEqual(host.state.practice.counts,[1,1]);assert.ok(host.state.players.every(p=>p.score===0));
 const room=game.rooms.get(host.state.code);assert.equal(room.used.size,0);assert.equal(room.promptHistory.size,0);
 await assert.rejects(send(players[1],'practiceVote',{id:'a'}));
 await send(host,'control',{command:'skip'});assert.equal(host.state.phase,'writing');assert.equal(host.state.round,1);assert.equal(host.state.practice,undefined);
 await send(host,'control',{command:'restart'});await send(host,'control',{command:'tutorial'});assert.equal(host.state.practice.total,0);
});
test('tutorial timers advance through practice results into the game',async t=>{
 const {host,connect}=await harness(t,{tutorial:40,tutorialResults:40,writing:60000});
 for(let i=0;i<3;i++){const p=await connect();await send(p,'join',{code:host.state.code,name:`AutoLearn${i}`});}
 await send(host,'control',{command:'tutorial'});await until(()=>host.state.phase==='writing');assert.equal(host.state.round,1);
});

test('host removes lobby players, revokes reconnects, frees identity and removes private prompts',async t=>{
 const {host,connect}=await harness(t);const a=await connect(),b=await connect();
 await send(a,'join',{code:host.state.code,name:'Abandoned'});await send(b,'join',{code:host.state.code,name:'Keeper'});
 const id=a.state.me,session=a.session,mascot=a.state.players.find(p=>p.id===id).mascotId;
 await send(a,'submitPrompt',{text:'The secret abandoned controller prompt is ___'});
 await assert.rejects(send(b,'removePlayer',{id}));
 let removed=false;a.on('removed',()=>removed=true);
 await send(host,'removePlayer',{id});await until(()=>removed);
 assert.equal(host.state.players.length,1);assert.equal(host.state.customPromptCount,0);
 await assert.rejects(send(a,'join',session),/removed/);await assert.rejects(send(a,'submitPrompt',{text:'Trying to add another secret prompt'}));
 await send(a,'join',{code:host.state.code,name:'Abandoned'});assert.notEqual(a.state.me,id);await send(a,'selectMascot',{id:mascot});
 const c=await connect();await send(c,'join',{code:host.state.code,name:'Third'});
 await send(host,'control',{command:'tutorial'});await assert.rejects(send(host,'removePlayer',{id:a.state.me}),/lobby/);
 await send(host,'control',{command:'restart'});b.disconnect();await until(()=>host.state.players.some(p=>p.name==='Keeper'&&!p.connected));
 await send(host,'removePlayer',{id:host.state.players.find(p=>p.name==='Keeper').id});assert.equal(host.state.players.length,2);
 await assert.rejects(send(host,'control',{command:'start'}),/3 players/);
});

test('host changes lobby humor with validation, rematch history and category-specific draws',async t=>{
 const {host,connect,game}=await harness(t);let player;
 for(let i=0;i<3;i++){player=await connect();await send(player,'join',{code:host.state.code,name:`Vibe${i}`});}
 await assert.rejects(send(player,'setCategory',{category:'adult'}),/Host only/);
 await assert.rejects(send(host,'setCategory',{category:'unknown'}));
 await send(host,'setCategory',{category:'adult'});assert.equal(host.state.category,'adult');assert.equal(host.state.promptHistory.fresh,60);
 await send(host,'control',{command:'start'});const room=game.rooms.get(host.state.code),used=room.matches.map(m=>m.prompt.id);assert.ok(room.matches.every(m=>m.prompt.category==='adult'));
 await assert.rejects(send(host,'setCategory',{category:'family'}),/lobby/);
 await send(host,'control',{command:'restart'});assert.equal(host.state.category,'adult');
 await send(host,'setCategory',{category:'family'});assert.equal(host.state.promptHistory.fresh,160);
 await send(host,'setCategory',{category:'adult'});assert.equal(host.state.promptHistory.fresh,57);
 await send(host,'control',{command:'start'});assert.ok(room.matches.every(m=>!used.includes(m.prompt.id)));
});

test('malformed socket packets are rejected without crashing the room',async t=>{
 const {host}=await harness(t);
 const result=await new Promise(resolve=>host.emit('create',null,resolve));assert.match(result.error,/Invalid request/);
 host.emit('control',{command:'start'},'invalid acknowledgement');await delay(20);
 await send(host,'setCategory',{category:'adult'});assert.equal(host.state.category,'adult');
});
test('room capacity and abandonment cleanup preserve connected rooms',async t=>{
 const http=createServer(),io=new Server(http),game=attachGame(io,{maxRooms:1,roomIdleMs:35,tickMs:5});
 await new Promise(resolve=>http.listen(0,'127.0.0.1',resolve));const sockets=[];
 t.after(()=>{sockets.forEach(s=>s.disconnect());game.close();io.close();http.close();});
 const open=async()=>{const s=client(`http://127.0.0.1:${http.address().port}`,{forceNew:true});sockets.push(s);await new Promise(resolve=>s.on('connect',resolve));return s;};
 const a=await open(),b=await open();await send(a,'create',{token:'guessable'});assert.notEqual([...game.rooms.values()][0].host,'guessable');
 await assert.rejects(send(b,'create'),/full/);await delay(70);assert.equal(game.rooms.size,1);
 a.disconnect();await until(()=>game.rooms.size===0);await send(b,'create');assert.equal(game.rooms.size,1);
});

test('durable room restores private submissions and reconnect tokens, then resumes without duplicated scores',async t=>{
 let checkpoints=[];const persist=async snapshots=>{checkpoints=JSON.parse(JSON.stringify(snapshots));};
 const first=await harness(t,undefined,{persist});const players=[];
 for(let i=0;i<3;i++){const p=await first.connect();await send(p,'join',{code:first.host.state.code,name:`Recovery${i}`});players.push(p);}
 await send(first.host,'control',{command:'start'});await until(()=>players.every(p=>p.state.phase==='writing'));
 const assignment=players[0].state.assignments[0];await send(players[0],'answer',{id:assignment.id,text:'The saved secret answer'});
 const sessions=players.map(p=>p.session),hostSession=first.host.hostSession,code=first.host.state.code;
 first.game.close();for(const p of players)p.disconnect();first.host.disconnect();await delay(20);await first.game.flush();
 const second=await harness(t,undefined,{persist,initialRooms:checkpoints});await send(second.host,'join',hostSession);
 assert.equal(second.host.state.paused,true);assert.equal(second.host.state.recovery.restored,true);assert.equal(second.host.state.assignments.length,0);
 const restored=[];for(const session of sessions){const p=await second.connect();await send(p,'join',session);restored.push(p);}
 assert.equal(restored[0].state.assignments.find(a=>a.id===assignment.id).answer,'The saved secret answer');
 for(const p of restored.slice(1))assert.ok(p.state.assignments.every(a=>a.id!==assignment.id||a.answer!== 'The saved secret answer'));
 await send(second.host,'control',{command:'pause'});assert.equal(second.host.state.recovery.restored,false);
 for(const p of restored)for(const a of p.state.assignments)await send(p,'answer',{id:a.id,text:a.answer||'A recovered joke'});
 await until(()=>restored.every(p=>p.state.phase==='voting'));
 const voter=restored.find(p=>!p.state.match.own);await send(voter,'vote',{id:voter.state.match.answers[0].id});await until(()=>second.host.state.phase==='results');
 const scores=second.host.state.players.map(p=>p.score);assert.ok(scores.some(n=>n>0));
 second.game.close();for(const p of restored)p.disconnect();second.host.disconnect();await delay(20);await second.game.flush();
 const third=await harness(t,undefined,{persist,initialRooms:checkpoints});await send(third.host,'join',hostSession);
 assert.equal(third.host.state.code,code);assert.equal(third.host.state.phase,'results');assert.deepEqual(third.host.state.players.map(p=>p.score),scores);
 await send(third.host,'control',{command:'pause'});await send(third.host,'control',{command:'skip'});assert.deepEqual(third.host.state.players.map(p=>p.score),scores);
});
test('database failure pauses games, blocks further mutations and retries a checkpoint',async t=>{
 let fail=false,saves=0;const {host,connect,game}=await harness(t,undefined,{persist:async()=>{if(fail)throw Error('Database offline');saves++;},recoveryRetryMs:20});
 for(let i=0;i<3;i++){const p=await connect();await send(p,'join',{code:host.state.code,name:`Outage${i}`});}
 await send(host,'control',{command:'start'});fail=true;
 await assert.rejects(send(host,'control',{command:'pause'}),/saving is unavailable/);assert.equal(host.state.recovery.unavailable,true);assert.equal(host.state.paused,true);
 await assert.rejects(send(host,'control',{command:'skip'}),/saving is unavailable/);
 const previous=saves;fail=false;await until(()=>!game.recoveryStatus().unavailable);assert.ok(saves>previous);assert.equal(host.state.paused,true);
 await send(host,'control',{command:'pause'});assert.equal(host.state.paused,false);
});

test('durable commands are acknowledged and broadcast only after their checkpoint succeeds',async t=>{
 let release,hold=false;const {host,connect}=await harness(t,undefined,{persist:async()=>{if(hold)await new Promise(resolve=>release=resolve);}});
 const p=await connect();await send(p,'join',{code:host.state.code,name:'Checkpoint'});
 hold=true;let acknowledged=false;const pending=send(host,'setCategory',{category:'adult'}).then(()=>acknowledged=true);
 await until(()=>!!release);assert.equal(acknowledged,false);assert.equal(p.state.category,'mixed');
 hold=false;release();await pending;await until(()=>p.state.category==='adult');assert.equal(acknowledged,true);
});

test('practice party runs three rounds with one phone, pauses bots and returns to real play',async t=>{
 const {host,connect,game}=await harness(t,undefined,{botDelayMs:40});
 const human=await connect();await send(human,'join',{code:host.state.code,name:'Solo'});
 await assert.rejects(send(human,'setPractice',{enabled:true}),/Host only/);
 await send(host,'setPractice',{enabled:true});await send(host,'setPractice',{enabled:true});
 assert.equal(host.state.players.length,3);assert.equal(host.state.players.filter(p=>p.bot).length,2);assert.equal(human.state.practiceParty,true);
 await send(host,'control',{command:'tutorial'});await until(()=>host.state.practice.total===2);await send(human,'practiceVote',{id:'a'});
 await send(host,'control',{command:'skip'});await send(host,'control',{command:'skip'});
 await assert.rejects(send(host,'setPractice',{enabled:false}),/lobby/);
 await send(host,'control',{command:'pause'});await delay(80);
 const room=game.rooms.get(host.state.code);assert.ok(room.matches.every(m=>Object.keys(m.answers).length===0));
 await send(host,'control',{command:'pause'});
 let matchups=0;
 for(let round=1;round<=3;round++){
  await until(()=>human.state.phase==='writing'&&human.state.round===round);
  for(const a of human.state.assignments)await send(human,'answer',{id:a.id,...(round===3?{lines:['One','Two','Three']}:{text:'My solo punchline'})});
  for(let i=0;i<(round===3?1:3);i++){
   await until(()=>['voting','results'].includes(human.state.phase)&&human.state.index===i);
   if(human.state.phase==='voting'&&(round===3||!human.state.match.own))await send(human,'vote',{id:human.state.match.answers.find(a=>a.id!==human.state.match.ownChoice&&!a.missing).id});
   await until(()=>host.state.phase==='results');assert.ok(host.state.match.answers.every(a=>!a.missing));
   const m=room.matches[i];for(const p of room.players.filter(p=>p.bot))assert.notEqual(m.votes[p.id],p.id);
   matchups++;await send(host,'control',{command:'skip'});
  }
 }
 await until(()=>host.state.phase==='final');assert.equal(matchups,7);assert.ok(host.state.players.some(p=>p.score>0));
 const saved=human.session;human.disconnect();const again=await connect();await send(again,'join',saved);assert.equal(again.state.practiceParty,true);
 await send(host,'control',{command:'restart'});await send(host,'setPractice',{enabled:false});assert.equal(host.state.practiceParty,false);assert.equal(host.state.players.length,1);assert.ok(host.state.players.every(p=>!p.bot&&p.score===0));
 await assert.rejects(send(host,'control',{command:'start'}),/3 players/);
});
test('practice requires a human controller and respects the twelve-seat cap',async t=>{
 const {host,connect}=await harness(t);await send(host,'setPractice',{enabled:true});
 await assert.rejects(send(host,'control',{command:'start'}));await assert.rejects(send(host,'control',{command:'tutorial'}));
 await send(host,'setPractice',{enabled:false});for(let i=0;i<11;i++){const p=await connect();await send(p,'join',{code:host.state.code,name:`Seat${i}`});}
 await assert.rejects(send(host,'setPractice',{enabled:true}),/two free seats/);assert.equal(host.state.players.length,11);assert.equal(host.state.practiceParty,false);
});

test('lobby readiness is authoritative, controller-only, survives reconnect and resets on edits and rematch',async t=>{
 const {host,connect,game}=await harness(t);const p=await connect();await send(p,'join',{code:host.state.code,name:'Ready Player'});
 await assert.rejects(send(host,'setReady',{ready:true}));await assert.rejects(send(p,'setReady',{ready:'yes'}));
 await send(p,'setReady',{ready:true});assert.equal(host.state.players[0].ready,true);
 const session=p.session;p.disconnect();await until(()=>!host.state.players[0].connected);assert.equal(host.state.players[0].ready,true);
 const again=await connect();await send(again,'join',session);assert.equal(again.state.players[0].ready,true);
 await send(again,'selectMascot',{id:again.state.players[0].mascotId});assert.equal(host.state.players[0].ready,false);
 await send(again,'setReady',{ready:true});await send(again,'setReady',{ready:false});assert.equal(host.state.players[0].ready,false);
 await send(host,'setPractice',{enabled:true});assert.ok(host.state.players.filter(p=>p.bot).every(p=>p.ready));
 await send(again,'setReady',{ready:true});await send(host,'control',{command:'start'});await assert.rejects(send(again,'setReady',{ready:true}));
 await send(host,'control',{command:'restart'});assert.equal(host.state.players.find(p=>!p.bot).ready,false);assert.equal(game.rooms.get(host.state.code).players.find(p=>!p.bot).ready,false);
});

test('published policies enforce consent for hosts, players and audience, and block adult category changes around younger players',async t=>{
 const legalPolicy={published:true,version:'legal-test',operator:'Test Operator',contactEmail:'test@example.com',jurisdiction:'Test',minimumAge:13};
 const yes={version:legalPolicy.version,agreed:true,ageConfirmed:true,adultConfirmed:true},young={...yes,adultConfirmed:false};
 const {host,connect,game}=await harness(t,undefined,{legalPolicy});const p=await connect();
 await assert.rejects(send(p,'create'),/Terms/);await assert.rejects(send(p,'join',{code:host.state.code,name:'No consent'}),/Terms/);
 await assert.rejects(send(p,'join',{code:host.state.code,name:'Old terms',legalAcceptance:{...yes,version:'old'}}),/Terms/);
 await send(p,'join',{code:host.state.code,name:'Family Player',legalAcceptance:young});
 const room=game.rooms.get(host.state.code);assert.equal(room.players[0].legalAcceptance.version,legalPolicy.version);assert.ok(room.players[0].legalAcceptance.acceptedAt>0);
 await assert.rejects(send(host,'setCategory',{category:'adult'}),/18/);assert.equal(host.state.category,'family');
 await send(p,'join',{...p.session,legalAcceptance:yes});await send(host,'setCategory',{category:'adult'});
 const spectator=await connect();await assert.rejects(send(spectator,'join',{code:host.state.code,name:'Younger audience',audience:true,legalAcceptance:young}),/18/);
 await send(host,'setCategory',{category:'family'});await send(spectator,'join',{code:host.state.code,name:'Family audience',audience:true,legalAcceptance:young});
 await assert.rejects(send(host,'setCategory',{category:'mixed'}),/18/);
 const hostAgain=await connect();await assert.rejects(send(hostAgain,'join',{...host.hostSession,legalAcceptance:{...yes,version:'old'}}),/Terms/);
 assert.equal(JSON.stringify(p.state).includes('acceptedAt'),false);
});

test('untimed writing and voting wait for completion or host skip, including pause',async t=>{
 const {host,connect,game}=await harness(t,{writing:50,voting:50,results:60000});const players=[];
 for(let i=0;i<3;i++){const p=await connect();await send(p,'join',{code:host.state.code,name:`Untimed${i}`});players.push(p);}
 await send(host,'updateSettings',{settings:{untimed:true}});await send(host,'control',{command:'start'});assert.equal(host.state.deadline,0);await delay(100);assert.equal(host.state.phase,'writing');
 await send(host,'control',{command:'pause'});await send(host,'control',{command:'pause'});assert.equal(host.state.deadline,0);await delay(100);assert.equal(host.state.phase,'writing');
 for(const p of players)for(const a of p.state.assignments)await send(p,'answer',{id:a.id,text:'No rush punchline'});
 await until(()=>host.state.phase==='voting');assert.equal(host.state.deadline,0);await delay(100);assert.equal(host.state.phase,'voting');await send(host,'control',{command:'pause'});await send(host,'control',{command:'pause'});assert.equal(host.state.deadline,0);
 const voter=players.find(p=>!p.state.match.own);await send(voter,'vote',{id:host.state.match.answers[0].id});await until(()=>host.state.phase==='results');
 await send(host,'control',{command:'restart'});assert.equal(host.state.settings.untimed,true);await send(host,'updateSettings',{settings:{untimed:false}});assert.equal(game.rooms.get(host.state.code).settings.untimed,false);
});

test('host-paced reveals hold every answer and result through all three rounds, reject stale clicks and preserve scoring',async t=>{
 const {host,connect,game}=await harness(t,{writing:60000,voting:60000,results:20,promptReveal:10,answerReveal:10});const players=[];
 for(let i=0;i<3;i++){const p=await connect();await send(p,'join',{code:host.state.code,name:`Pace${i}`});players.push(p);}
 await send(host,'updateSettings',{settings:{manualReveals:true}});await send(host,'control',{command:'start'});
 const expected=()=>({phase:host.state.phase,matchId:host.state.match.id,revealCount:host.state.revealCount});
 let results=0;
 for(let round=1;round<=3;round++){
  await until(()=>players.every(p=>p.state.phase==='writing'&&p.state.round===round));
  for(const p of players)for(const a of p.state.assignments)await send(p,'answer',{id:a.id,...(round===3?{lines:['First','Second','Third']}:{text:'A punchline worth waiting for'})});
  for(let index=0;index<(round===3?1:3);index++){
   await until(()=>host.state.phase==='reveal'&&host.state.index===index);assert.equal(host.state.deadline,0);await delay(30);assert.equal(host.state.revealCount,0);
   const old=expected();await assert.rejects(send(players[0],'control',{command:'next',expected:old}),/Host only/);
   await send(host,'control',{command:'pause'});await assert.rejects(send(host,'control',{command:'next',expected:old}),/Resume/);await send(host,'control',{command:'pause'});assert.equal(host.state.deadline,0);
   const freshHost=await connect();await send(freshHost,'join',host.hostSession);assert.equal(freshHost.state.settings.manualReveals,true);
   for(let reveal=1;reveal<=host.state.match.answers.length;reveal++){
    await send(host,'control',{command:'next',expected:expected()});assert.equal(host.state.revealCount,reveal);assert.equal(host.state.deadline,0);await delay(30);assert.equal(host.state.phase,'reveal');assert.equal(host.state.revealCount,reveal);assert.ok(host.state.match.answers.every(a=>a.author===undefined));
   }
   await assert.rejects(send(host,'control',{command:'next',expected:old}),/already moved/);
   await send(host,'control',{command:'next',expected:expected()});await until(()=>players.every(p=>p.state.phase==='voting'));
   for(const p of players)if(round===3||!p.state.match.own)await send(p,'vote',{id:p.state.match.answers.find(a=>a.id!==p.state.match.ownChoice).id});
   await until(()=>host.state.phase==='results');const scores=host.state.players.map(p=>p.score);assert.equal(host.state.deadline,0);await delay(40);assert.equal(host.state.phase,'results');
   const completed=expected();await send(host,'control',{command:'next',expected:completed});await assert.rejects(send(host,'control',{command:'next',expected:completed}));assert.deepEqual(host.state.players.map(p=>p.score),scores);results++;
  }
 }
 await until(()=>host.state.phase==='final');assert.equal(results,7);assert.equal(host.state.awards.length,3);
 await send(host,'control',{command:'restart'});assert.equal(host.state.settings.manualReveals,true);assert.equal(game.rooms.get(host.state.code).settings.manualReveals,true);
});

test('prompt feedback is editable, private, room-scoped, reconnectable and separate from scores',async t=>{
 const {host,connect,game}=await harness(t);const players=[];for(let i=0;i<3;i++){const p=await connect();await send(p,'join',{code:host.state.code,name:`Rate${i}`});players.push(p);}
 const audience=await connect();await send(audience,'join',{code:host.state.code,name:'Watcher',audience:true});const outsider=await connect();await send(outsider,'create');
 await assert.rejects(send(players[0],'promptFeedback',{id:'fake',choice:'loved'}));await send(host,'control',{command:'start'});await send(host,'control',{command:'skip'});await until(()=>host.state.phase==='voting');await send(host,'control',{command:'skip'});
 const id=host.state.match.id,scores=host.state.players.map(p=>p.score),room=game.rooms.get(host.state.code);
 await assert.rejects(send(host,'promptFeedback',{id,choice:'loved'}));await assert.rejects(send(audience,'promptFeedback',{id,choice:'loved'}));await assert.rejects(send(outsider,'promptFeedback',{id,choice:'loved'}));await assert.rejects(send(players[0],'promptFeedback',{id,choice:'wrong'}));
 await send(players[0],'promptFeedback',{id,choice:'loved'});await send(players[0],'promptFeedback',{id,choice:'loved'});await send(players[1],'promptFeedback',{id,choice:'replace'});
 assert.equal(host.state.promptFeedback[0].loved,1);assert.equal(host.state.promptFeedback[0].replace,1);assert.equal(players[0].state.match.feedbackChoice,'loved');assert.equal(players[1].state.match.feedbackChoice,'replace');assert.deepEqual(players[2].state.promptFeedback,[]);assert.equal(players[2].state.match.feedbackChoice,undefined);assert.equal(host.state.promptFeedback[0].votes,undefined);assert.equal(host.state.match.feedbackChoice,undefined);
 await send(players[0],'promptFeedback',{id,choice:'replace'});assert.equal(host.state.promptFeedback[0].loved,0);assert.equal(host.state.promptFeedback[0].replace,2);assert.deepEqual(host.state.players.map(p=>p.score),scores);
 const saved=players[0].session;players[0].disconnect();const again=await connect();await send(again,'join',saved);assert.equal(again.state.match.feedbackChoice,'replace');await send(host,'control',{command:'pause'});await assert.rejects(send(again,'promptFeedback',{id,choice:'loved'}));await send(host,'control',{command:'pause'});
 await send(host,'control',{command:'skip'});await until(()=>host.state.phase==='voting');await send(host,'control',{command:'skip'});await assert.rejects(send(again,'promptFeedback',{id,choice:'loved'}));assert.equal(host.state.promptFeedback.length,2);assert.equal(room.promptFeedback[0].votes[again.state.me],'replace');
 await send(host,'control',{command:'restart'});assert.deepEqual(room.promptFeedback,[]);assert.deepEqual(host.state.promptFeedback,[]);
});
