import {useEffect,useState} from 'react';
import type {Socket} from 'socket.io-client';
export default function ConnectionNotice({socket}:{socket:Socket}){
 const [connected,setConnected]=useState(socket.connected),[seconds,setSeconds]=useState(0);
 useEffect(()=>{const connect=()=>{setConnected(true);setSeconds(0);},lost=()=>setConnected(false);socket.on('connect',connect);socket.on('disconnect',lost);socket.on('connect_error',lost);return()=>{socket.off('connect',connect);socket.off('disconnect',lost);socket.off('connect_error',lost);};},[socket]);
 useEffect(()=>{if(connected)return;const timer=setInterval(()=>setSeconds(n=>n+1),1000);return()=>clearInterval(timer);},[connected]);
 if(connected)return null;
 return <aside className="connection-notice panel" role="status"><strong>{seconds<10?'Connecting to the game…':'Still trying to reach the game…'}</strong><p>The free server may be waking up; this can take about a minute. We’ll retry automatically. Keep this page open. Your unsent drafts stay on this phone when browser storage is available.</p>{seconds>=20&&<p>Check your internet connection. After a restart, saved games return paused when recovery is enabled. If the room has expired, ask the host for a new code.</p>}<button className="icon" onClick={()=>{if(!socket.connected)socket.connect();}}>TRY CONNECTION AGAIN ↻</button></aside>;
}
