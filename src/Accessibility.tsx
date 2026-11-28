import {useEffect,useState} from 'react';
export default function Accessibility({phase,round,index,paused,remaining}:{phase:string;round:number;index:number;paused:boolean;remaining:number}){
 const [message,setMessage]=useState('');
 useEffect(()=>{const main=document.querySelector('main');if(main){main.id='game-content';main.tabIndex=-1;main.focus({preventScroll:true});}setMessage(paused?'Game paused.':`${phase==='writing'?'Writing is open.':phase==='voting'?'Voting is open.':phase==='reveal'?'Answers are being revealed.':phase==='results'?'Voting closed. Results are ready.':phase==='final'?'Game complete. Final scores are ready.':phase==='lobby'?'Lobby. Complete setup and wait for the host.':'Practice round.'}${round?` Round ${round}.`:''}`);},[phase,round,index,paused]);
 const seconds=Math.ceil(remaining/1000);
 useEffect(()=>{if(!paused&&[30,10,5].includes(seconds)&&['writing','voting'].includes(phase))setMessage(`${seconds} seconds remaining for ${phase}.`);},[seconds,paused,phase]);
 return <><a className="skip-link" href="#game-content">Skip to game content</a><div className="sr-only" role="status" aria-live="polite" aria-atomic="true">{message}</div></>;
}
