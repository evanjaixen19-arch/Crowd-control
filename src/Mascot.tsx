import {useState} from 'react';
import type {Socket} from 'socket.io-client';
import mascots from './mascots.json';
export default function Mascot({id,mood='idle'}:{id?:string;mood?:'idle'|'celebrate'|'sulk'}){
 const m=mascots.find(m=>m.id===id)||mascots[0],k=m.kind;
 return <svg className={`mascot mascot-${mood}`} viewBox="0 0 100 110" role="img" aria-label={`${m.name}${mood==='idle'?'':` · ${mood==='celebrate'?'celebrating':'sulking'}`}`}>
 <ellipse cx="50" cy="103" rx="28" ry="4" fill="#110826" opacity=".3"/>
 <g className="mascot-body" stroke="#251440" strokeWidth="3" strokeLinejoin="round">
 <path d="M28 78 19 92M72 78 81 92" stroke={m.color} strokeWidth="9" strokeLinecap="round"/>
 {k%3===0?<path d="M23 35 16 9 40 27M60 27 84 9 77 35" fill={m.color}/>:k%3===1?<path d="M33 30 31 13M67 30 69 13" stroke={m.color} strokeWidth="8" strokeLinecap="round"/>:<path d="M22 43Q0 14 25 22L38 39M78 43Q100 14 75 22L62 39" fill={m.color}/>}
 {k%4===0?<path d="M18 69Q11 35 32 30Q50 15 68 30Q89 35 82 69L74 87 26 87Z" fill={m.color}/>:k%4===1?<rect x="20" y="28" width="60" height="62" rx="19" fill={m.color}/>:k%4===2?<path d="M50 23Q79 33 84 79Q76 96 50 88Q24 96 16 79Q21 33 50 23Z" fill={m.color}/>:<ellipse cx="50" cy="59" rx="34" ry="32" fill={m.color}/>}
 {k>=6&&<path d="M24 44 50 34 76 44 50 48Z" fill="#ffdc60"/>}
 <g className="mascot-eyes" fill="white"><ellipse cx="37" cy="54" rx="9" ry="11"/><ellipse cx="63" cy="54" rx="9" ry="11"/><circle cx="39" cy="55" r="3.5" fill="#251440" stroke="none"/><circle cx="61" cy="55" r="3.5" fill="#251440" stroke="none"/></g>
 <path d={mood==='sulk'?'M40 77Q50 67 60 77':mood==='celebrate'?'M36 70Q50 94 64 70Z':'M40 73Q50 82 60 73'} fill={mood==='celebrate'?'#251440':'none'} strokeLinecap="round"/>
 {k%2===0&&<g fill="#ff559d" stroke="none" opacity=".6"><ellipse cx="26" cy="68" rx="6" ry="3"/><ellipse cx="74" cy="68" rx="6" ry="3"/></g>}
 {k%3===1&&<path d="M38 88 50 82 62 88 50 94Z" fill="#ff559d"/>}
 </g></svg>;
}
export function MascotPicker({players,me,socket,online}:{players:{id:string;name:string;mascotId:string}[];me?:string;socket:Socket;online:boolean}){
 const [error,setError]=useState(''),[pending,setPending]=useState(false);const mine=players.find(p=>p.id===me)?.mascotId;
 return <section className="mascot-picker panel"><div className="eyebrow">PICK YOUR PARTNER IN CRIME</div><h2>A face for the chaos.</h2><p>Your mascot follows you through the show.</p><div className="mascot-grid">{mascots.map(m=>{const owner=players.find(p=>p.mascotId===m.id),selected=mine===m.id,taken=!!owner&&!selected;return <button key={m.id} className={selected?'selected':''} disabled={!online||pending||taken} aria-pressed={selected} onClick={()=>{setPending(true);socket.timeout(5000).emit('selectMascot',{id:m.id},(err:Error|null,res:{error?:string})=>{setPending(false);setError(err?'Connection interrupted. Try again.':res?.error||'');});}}><Mascot id={m.id}/><strong>{m.name}</strong><small>{selected?'YOUR SIDEKICK ✓':taken?`${owner.name}’s sidekick`:'PICK ME'}</small></button>})}</div>{error&&<p role="alert">{error}</p>}</section>;
}
