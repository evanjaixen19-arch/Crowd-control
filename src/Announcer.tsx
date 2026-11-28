import {useEffect,useRef,useState} from 'react';
import lines from './voice-lines.json';
import roastLines from './roast-lines.json';
import gentleLines from './roast-gentle.json';
import quips from './announcer-quips.json';
import {selectQuip,type QuipHistory} from '../shared/announcer.js';

type Game={settings:{roasts:'off'|'gentle'|'playful'};code:string;phase:string;round:number;index:number;paused:boolean;players:{name:string;score:number}[];match:null|{id:string;announcerMoment?:string;sweep?:unknown;answers:{votes?:number;author?:string;missing?:boolean}[]}};
type Cue=keyof typeof lines;
export function announcementCue(s:Game):Cue|null {
 if(s.paused)return 'pause';
 if(['reveal','tutorial','tutorialResults'].includes(s.phase))return null;
 if(s.phase==='writing')return s.round===3?'writing3':s.round===2?'writing2':'writing1';
 if(s.phase==='voting')return s.round===3?'voting3':`voting${s.index%3}` as Cue;
 if(s.phase==='results'){
  if(s.match?.sweep)return 'sweep';
  const votes=s.match?.answers.map(a=>a.votes||0)||[];const max=Math.max(0,...votes);
  if(!max)return 'noVotes';
  if(votes.filter(n=>n===max).length>1)return 'tie';
  return `results${s.index%3}` as Cue;
 }
 if(s.phase==='final'){const top=Math.max(...s.players.map(p=>p.score));return s.players.filter(p=>p.score===top).length>1?'finalTie':'final';}
 return 'lobby';
}
type RoastKind=keyof typeof roastLines;
function namedRoast(s:Game):{kind:RoastKind;name:string}|null{
 if(s.paused||s.settings.roasts==='off')return null;
 if(s.phase==='final'){
  const top=Math.max(...s.players.map(p=>p.score));const winners=s.players.filter(p=>p.score===top);
  return winners.length===1?{kind:'final',name:winners[0].name}:null;
 }
 if(s.phase!=='results'||s.index%2!==0||s.match?.sweep)return null;
 const answers=s.match?.answers||[];
 const missing=answers.find(a=>a.missing&&a.author);
 if(missing)return {kind:'miss',name:missing.author!};
 const max=Math.max(0,...answers.map(a=>a.votes||0));const winners=answers.filter(a=>a.votes===max&&max>0);
 return winners.length===1&&winners[0].author?{kind:'win',name:winners[0].author}:null;
}
export default function Announcer({game,muted,onTestEffect}:{game:Game;muted:boolean;onTestEffect:()=>void}){
 const [enabled,setEnabled]=useState(false),[speaking,setSpeaking]=useState(false),[status,setStatus]=useState(''),[caption,setCaption]=useState(''),[roastCaption,setRoastCaption]=useState('');
 const enabledRef=useRef(false);
 const quipHistory=useRef<{room:string;history:QuipHistory}>({room:'',history:{}});
 const player=useRef<HTMLAudioElement|null>(null);const request=useRef(0);const stage=useRef(0);
 const cue=announcementCue(game),line=cue?lines[cue]:(game.phase.startsWith('tutorial')?'Practice round! Read the rules on the TV and try a vote on your phone. No points are at stake.':'Enjoy the reveal. Voting opens once every answer is on screen.');
 const selected=useRef({url:cue?`/voice/${cue}.wav`:'',text:line as string});
 const stop=()=>{request.current++;if(player.current){player.current.pause();player.current.onended=null;player.current.onerror=null;player.current=null;}setSpeaking(false);};
 const speak=()=>{stop();if(!selected.current.url)return;const version=request.current;const audio=new Audio(selected.current.url);player.current=audio;setStatus('');audio.onended=()=>{if(request.current===version)setSpeaking(false);};audio.onerror=()=>{if(request.current===version){setSpeaking(false);setStatus('Audio could not load. Captions are still available.');}};audio.play().then(()=>{if(request.current===version)setSpeaking(true);}).catch(()=>{if(request.current===version){setSpeaking(false);setStatus('Tap Replay to allow audio playback.');}});};
 // Never wait for synthesis: a queued roast uses the bundled line and a text quip.
 useEffect(()=>{
  const version=++stage.current;stop();setStatus('');
  let selectedCue=cue;
  if(game.phase==='results'&&!game.paused&&game.match){
   if(quipHistory.current.room!==game.code){let history:QuipHistory={};try{const saved=JSON.parse(sessionStorage.getItem(`crowd-quips-${game.code}`)||'{}');if(saved&&typeof saved==='object')history=saved;}catch{}quipHistory.current={room:game.code,history};}
   const moment=game.match.announcerMoment|| (cue==='tie'?'tie':cue==='sweep'?'sweep':cue==='noVotes'?'noVotes':'regular');
   selectedCue=(selectQuip(quips,moment,game.match.id,quipHistory.current.history)||cue) as Cue;
   try{sessionStorage.setItem(`crowd-quips-${game.code}`,JSON.stringify(quipHistory.current.history));}catch{}
  }
  const selectedLine=selectedCue?lines[selectedCue]:line;
  setCaption(selectedLine);setRoastCaption('');selected.current={url:selectedCue?`/voice/${selectedCue}.wav`:'',text:selectedLine};
  const target=namedRoast(game);const controller=new AbortController();
  if(!target){if(enabledRef.current)speak();return()=>controller.abort();}
  const text=(game.settings.roasts==='gentle'?gentleLines:roastLines)[target.kind].replace('{name}',()=>target.name);setRoastCaption(text);
  let session:{token?:string}={};try{session=JSON.parse(localStorage.getItem('crowd-session')||'{}');}catch{}
  const timeout=setTimeout(()=>controller.abort(),1000);
  fetch('/api/roast',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code:game.code,token:session.token,...target}),signal:controller.signal}).then(r=>r.ok?r.json():null).then(r=>{
   if(version!==stage.current)return;
   if(r?.status==='ready'&&r.url){selected.current={url:r.url,text:r.text};setCaption(r.text);setRoastCaption('');}
   if(enabledRef.current)speak();
  }).catch(()=>{if(version===stage.current&&enabledRef.current)speak();}).finally(()=>clearTimeout(timeout));
  return()=>{stage.current++;clearTimeout(timeout);controller.abort();};
 },[game.code,game.round,game.phase,game.index,game.paused,game.settings.roasts]);
 useEffect(()=>()=>{request.current++;player.current?.pause();},[]);
 return <><aside className={`announcer ${speaking?'speaking':''}`} aria-label="Game announcer"><div className="announcer-avatar" aria-hidden="true">✳</div><div className="announcer-copy"><strong>YOUR HOST · MAX VOLUME · LOCAL AI VOICE</strong><p aria-live="polite">{caption||line}</p>{roastCaption&&<p className="roast-quip">{roastCaption}</p>}{status&&<small role="status">{status}</small>}</div><div className="announcer-controls"><button className="icon" onClick={()=>{if(enabled){enabledRef.current=false;stop();setEnabled(false);}else{enabledRef.current=true;setEnabled(true);speak();}}}>{enabled?'VOICE ON · MUTE':'ENABLE VOICE'}</button>{enabled&&<button className="icon" disabled={!cue} onClick={speak}>Replay ↻</button>}</div></aside>{game.phase==='lobby'&&<details className="sound-check panel"><summary>TV SOUND CHECK ♪</summary><p>Set your Mac’s sound output to the TV or speakers, then try both buttons. Adjust volume on your TV or Mac.</p><div className="sound-check-buttons"><button onClick={()=>{enabledRef.current=true;setEnabled(true);speak();}}>TEST ANNOUNCER ▶</button><button disabled={muted} onClick={onTestEffect}>TEST GAME EFFECT ♪</button><button disabled={!speaking} onClick={stop}>STOP VOICE ■</button></div><p role="status">{speaking?'Announcer playing.':enabled?'Announcer enabled for the game.':'Announcer is off. Test announcer enables it for the game.'} {muted?'Game effects are muted. Use ♪ OFF in the header to enable them.':'Game effects are on.'}</p><small>Phones can stay quiet; keep the host screen open on the TV. Captions appear above if audio is unavailable.</small></details>}</>;
}
