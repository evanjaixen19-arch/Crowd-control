import {useState,type ReactNode} from 'react';
import type {Socket} from 'socket.io-client';
import Mascot,{MascotPicker} from './Mascot';
import {LobbyRules,type GameSettings} from './HostSettings';
export default function PlayerSetup({socket,players,me,code,audience,practice,online,settings,children}:{socket:Socket;players:{id:string;name:string;mascotId:string}[];me?:string;code:string;audience:boolean;practice:boolean;online:boolean;settings:GameSettings;children?:ReactNode}){
 const key=`crowd-ready-${code}-${me}`;
 const [ready,setReady]=useState(()=>{try{return sessionStorage.getItem(key)==='yes';}catch{return false;}});
 const player=players.find(p=>p.id===me);
 function finish(){setReady(true);try{sessionStorage.setItem(key,'yes');}catch{}}
 return <main className="player-setup"><section className="panel"><div className="eyebrow">{audience?'YOUR FRONT ROW SEAT':ready?'SETUP COMPLETE ✓':'STEP 3 OF 3 · CHOOSE YOUR LOOK'}</div>{!audience&&!ready?<><h1>Pick your<br/><span>sidekick.</span></h1><p>You’re in, {player?.name}! Tap a mascot, or keep the one we picked for you.</p><MascotPicker players={players} me={me} socket={socket} online={online}/><button className="primary" disabled={!online} onClick={finish}>LOOKING GOOD · I’M READY ✓</button></>:<><div className="ready-mascot"><Mascot id={player?.mascotId} mood="celebrate"/></div><h1>{audience?'You’re in.':`Ready, ${player?.name}?`}<span>{audience?'Judge responsibly.':'Let’s make noise.'}</span></h1><p role="status">Keep this page open. {audience?'Your voting buttons':'Your prompts'} will appear automatically when the host starts.</p>{!audience&&<button onClick={()=>setReady(false)}>CHANGE MY MASCOT</button>}</>}<p className="setup-room">ROOM <strong>{code}</strong> · {players.length}/12 players{practice?' · PRACTICE PARTY':''}</p>{children}<details><summary>HOW TO PLAY</summary><LobbyRules settings={settings}/></details></section></main>;
}
