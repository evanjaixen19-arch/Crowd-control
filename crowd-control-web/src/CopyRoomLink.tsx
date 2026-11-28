import {useEffect,useRef,useState} from 'react';
export default function CopyRoomLink({base,code,publicGame=false}:{base:string;code:string;publicGame?:boolean}){
 const url=`${base}/?room=${encodeURIComponent(code)}`;
 const [status,setStatus]=useState(''),[busy,setBusy]=useState(false),[manual,setManual]=useState(false);
 const input=useRef<HTMLInputElement>(null),version=useRef(0);
 useEffect(()=>{version.current++;setStatus('');setManual(false);setBusy(false);},[url]);
 useEffect(()=>{if(manual){input.current?.focus();input.current?.select();}},[manual]);
 const copy=async()=>{const current=++version.current;setBusy(true);setStatus('');try{if(!navigator.clipboard?.writeText)throw Error('Clipboard unavailable');await navigator.clipboard.writeText(url);if(current===version.current){setStatus(publicGame?'Room link copied. Send it to your guests.':'Room link copied. Send it to guests on the same WiFi.');setManual(false);}}catch{if(current===version.current){setManual(true);setStatus('Automatic copying is unavailable. Select and copy the link below.');}}finally{if(current===version.current)setBusy(false);}};
 return <div className="copy-room-link"><button className="primary" disabled={busy} onClick={copy}>{busy?'COPYING…':'COPY ROOM LINK ↗'}</button>{status&&<p role="status">{status}</p>}{manual&&<label>JOIN LINK<input ref={input} readOnly value={url} onFocus={e=>e.currentTarget.select()} aria-label="Room join link"/></label>}<small>{publicGame?'Join from anywhere. The link fills in the room code.':'Same WiFi required. The link fills in the room code.'}</small></div>;
}
