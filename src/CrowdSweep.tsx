import {useEffect,useRef} from 'react';
export type Sweep={choiceId:string;author:string;bonus:number;votes:number;eligible:number};
export default function CrowdSweep({sweep,matchId,host,muted,paused}:{sweep:Sweep;matchId:string;host:boolean;muted:boolean;paused:boolean}){
 const played=useRef('');
 useEffect(()=>{if(!host||muted||paused||played.current===matchId)return;played.current=matchId;
 let context:AudioContext|undefined;
 try{const C=window.AudioContext||(window as any).webkitAudioContext;context=new C();const audio=context!;
 [523.25,659.25,783.99,1046.5].forEach((note,i)=>{const oscillator=audio.createOscillator(),gain=audio.createGain(),at=audio.currentTime+i*.12;oscillator.type='triangle';oscillator.frequency.value=note;gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(.09,at+.02);gain.gain.exponentialRampToValueAtTime(.001,at+.38);oscillator.connect(gain);gain.connect(audio.destination);oscillator.start(at);oscillator.stop(at+.4);});
 }catch{}
 const timer=setTimeout(()=>context?.close().catch(()=>{}),1400);return()=>{clearTimeout(timer);context?.close().catch(()=>{});};
 },[matchId,host,muted,paused]);
 return <section className={`sweep-celebration ${paused?'sweep-paused':''}`} aria-label="Crowd Sweep celebration"><div className="sweep-sparkles" aria-hidden="true">{Array.from({length:26},(_,i)=><i key={`${matchId}-${i}`} style={{left:`${i*37%100}%`,background:['#ffdc60','#ff559d','#48d9ff'][i%3],animationDelay:`${i*.045}s`}}/>)}</div><span className="sweep-star" aria-hidden="true">✦</span><div className="sweep-copy"><small>UNANIMOUS. UNSTOPPABLE.</small><h2>CROWD SWEEP!</h2><p><strong>{sweep.author}</strong> won every eligible vote — {sweep.votes}/{sweep.eligible}.</p></div><div className="sweep-bonus">+{sweep.bonus.toLocaleString()}<span>SWEEP BONUS</span></div></section>;
}
