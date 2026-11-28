import {useEffect,useState} from 'react';
type Preference='system'|'reduced';
export default function MotionSettings(){
 const [preference,setPreference]=useState<Preference>(()=>{try{return localStorage.getItem('crowd-motion')==='reduced'?'reduced':'system';}catch{return 'system';}});
 const [systemReduced,setSystemReduced]=useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches);
 const [saved,setSaved]=useState(true);
 const reduced=preference==='reduced'||systemReduced;
 useEffect(()=>{const media=window.matchMedia('(prefers-reduced-motion: reduce)'),change=()=>setSystemReduced(media.matches);media.addEventListener('change',change);return()=>media.removeEventListener('change',change);},[]);
 useEffect(()=>{document.documentElement.dataset.reducedMotion=String(reduced);},[reduced]);
 const update=(value:Preference)=>{setPreference(value);try{localStorage.setItem('crowd-motion',value);setSaved(true);}catch{setSaved(false);}};
 return <details className="motion-settings"><summary>MOTION {reduced?'LOW':'AUTO'}</summary><div className="motion-menu panel"><label htmlFor="motion-choice">ANIMATION PREFERENCE</label><select id="motion-choice" value={preference} onChange={e=>update(e.target.value as Preference)}><option value="system">Follow device setting</option><option value="reduced">Reduce motion</option></select><p role="status">{reduced?'Reduced motion is on. Confetti is hidden and animations are still.':'Animations follow your device’s motion preference.'}{!saved?' This choice could not be saved; it applies until you reload.':''}</p><small>Applies to this screen only. Timers, reveals, and sound keep working.</small></div></details>;
}
