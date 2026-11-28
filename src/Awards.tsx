import {useEffect,useState,type ReactNode} from 'react';
import Highlights,{type Highlight} from './Highlights';
import Mascot from './Mascot';
export type Award={id:string;title:string;quip:string;rule:string;metric:number;detail:string;winners:{id:string;name:string;mascotId:string}[]};
const symbols:Record<string,string>={divisive:'↯',comeback:'↗',favorite:'★'};
export default function Awards({awards}:{awards:Award[]}){
 if(!awards.length)return null;
 return <section className="awards" aria-label="End-of-game awards"><div className="eyebrow">THE AFTERPARTY AWARDS</div><h2>A little extra glory.</h2><p className="awards-intro">Real votes. Earned bragging rights. No extra points.</p><div className="award-grid">{awards.map((award,i)=><article key={award.id} className={`award-card award-${award.id} ${award.winners.length?'':'award-empty'}`} style={{animationDelay:`${i*.16}s`}}><span className="award-symbol" aria-hidden="true">{symbols[award.id]||'✦'}</span><h3>{award.title}</h3>{award.winners.length?<><div className="award-winners">{award.winners.map(p=><div key={p.id}><Mascot id={p.mascotId} mood="celebrate"/><strong>{p.name}</strong></div>)}</div>{award.winners.length>1&&<small className="award-shared">SHARED GLORY · TIED WINNERS</small>}<p className="award-stat">{award.detail}</p><p className="award-quip">{award.quip}</p></>:<><strong className="award-unclaimed">UNCLAIMED</strong><p className="award-quip">{award.detail}</p></>}<details><summary>How it’s earned</summary><p>{award.rule} Ties share the award.</p></details></article>)}</div></section>;
}

export function FinalePresentation({awards,highlights,autoAdvance,children}:{awards:Award[];highlights:Highlight[];autoAdvance:boolean;children:ReactNode}){
 const [view,setView]=useState<'scores'|'awards'|'highlights'>('scores'),[manual,setManual]=useState(false);const available=awards.length>0;
 useEffect(()=>{if(!autoAdvance||!available||manual)return;const timer=setTimeout(()=>setView('awards'),12000);return()=>clearTimeout(timer);},[autoAdvance,available,manual]);
 return <>{autoAdvance&&available&&!manual&&<button className="icon" onClick={()=>setManual(true)}>PAUSE AUTOMATIC AWARDS TRANSITION</button>}<nav className="finale-tabs" aria-label="Finale screens"><button aria-pressed={view==='scores'} onClick={()=>{setManual(true);setView('scores');}}>WINNER & SCORES</button>{available&&<button aria-pressed={view==='awards'} onClick={()=>{setManual(true);setView('awards');}}>AFTERPARTY AWARDS ✦</button>}<button aria-pressed={view==='highlights'} onClick={()=>{setManual(true);setView('highlights');}}>BEST OF THE NIGHT ↺</button></nav>{view==='highlights'?<Highlights highlights={highlights}/>:view==='awards'?<Awards awards={awards}/>:<>{children}{autoAdvance&&available&&<p className="awards-coming">Afterparty awards follow the winner celebration. Use the tabs any time.</p>}</>}</>;
}
