import {useEffect,useState} from 'react';
export default function Fullscreen(){
 const [active,setActive]=useState(!!document.fullscreenElement),[error,setError]=useState('');
 const available=!!document.documentElement.requestFullscreen;
 useEffect(()=>{const update=()=>{setActive(!!document.fullscreenElement);setError('');};document.addEventListener('fullscreenchange',update);return()=>document.removeEventListener('fullscreenchange',update);},[]);
 const toggle=async()=>{setError('');try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{setError('Full screen is unavailable here. Use your browser’s full-screen menu or press Control–Command–F on your Mac.');}};
 return <div className="fullscreen-control">{available?<button className="icon" onClick={toggle} aria-pressed={active}>{active?'EXIT FULL SCREEN ↙':'TV FULL SCREEN ↗'}</button>:<button className="icon" onClick={()=>setError('Use your browser’s full-screen menu or press Control–Command–F on your Mac.')}>TV FULL SCREEN ↗</button>}{error&&<div className="fullscreen-help" role="status">{error}<button aria-label="Dismiss full-screen help" onClick={()=>setError('')}>×</button></div>}</div>;
}
