import {useEffect,useState} from 'react';
import type {Socket} from 'socket.io-client';
const choices=[{kind:'laugh',emoji:'😂',label:'Laugh'},{kind:'gasp',emoji:'😮',label:'Gasp'},{kind:'groan',emoji:'🙄',label:'Groan'}];
type Burst={kind:string;id:string;phase:string;matchId?:string};
export default function Reactions({socket,host,phase,matchId,paused,used,online}:{socket:Socket;host:boolean;phase:string;matchId?:string;paused:boolean;used:boolean;online:boolean}){
 const [bursts,setBursts]=useState<(Burst&{at:number;left:number})[]>([]),[pending,setPending]=useState(false),[error,setError]=useState('');
 useEffect(()=>{setBursts([]);setPending(false);setError('');const receive=(event:Burst)=>{if(event.phase!==phase||event.matchId!==matchId||!choices.some(c=>c.kind===event.kind))return;setBursts(old=>[...old.slice(-11),{...event,at:Date.now(),left:12+Math.random()*76}]);};socket.on('reaction',receive);const timer=setInterval(()=>setBursts(old=>old.filter(b=>Date.now()-b.at<3200)),500);return()=>{socket.off('reaction',receive);clearInterval(timer);};},[socket,phase,matchId]);
 if(!['results','final'].includes(phase))return null;
 if(host)return <div className="reaction-bursts" aria-label="Live crowd reactions" aria-live="polite">{bursts.map(b=><span key={b.id} style={{left:`${b.left}%`}}>{choices.find(c=>c.kind===b.kind)?.emoji}<small>{choices.find(c=>c.kind===b.kind)?.label}</small></span>)}</div>;
 return <section className="reaction-controller" aria-label="React to the reveal"><strong>{used?'REACTION SENT ✓':'GIVE THE CROWD YOUR REVIEW'}</strong><div>{choices.map(c=><button key={c.kind} disabled={used||pending||paused||!online} onClick={()=>{setPending(true);setError('');socket.emit('react',{kind:c.kind},(r:{error?:string})=>{setPending(false);if(r?.error)setError(r.error);});}}><span>{c.emoji}</span>{c.label}</button>)}</div><small>{error||'Just for laughs. Reactions don’t change points.'}</small></section>;
}
