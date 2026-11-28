import {useEffect,useState} from 'react';
import type {Highlight} from './Highlights';

function wrap(ctx:CanvasRenderingContext2D,text:string,width:number){
 const lines:string[]=[];let line='';
 for(const character of Array.from(text)){
  if(character==='\n'){lines.push(line);line='';continue;}
  if(ctx.measureText(line+character).width>width&&line){lines.push(line);line=character;}else line+=character;
 }
 if(line)lines.push(line);return lines;
}
async function makeCard(entry:Highlight):Promise<Blob>{
 await document.fonts.ready;
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
 if(!ctx)throw Error('Your browser could not create the image.');
 const width=1200,pad=88,content=width-pad*2;
 const measure=(text:string,size:number,weight=800)=>{ctx.font=`${weight} ${size}px system-ui, sans-serif`;return wrap(ctx,text,content);};
 const prompt=measure(entry.prompt,42),answers=(Array.isArray(entry.answer)?entry.answer:[entry.answer]).map((answer,i)=>measure(Array.isArray(entry.answer)?`${i+1}. ${answer}`:answer,56));
 const name=measure(entry.player.name,36),answerHeight=answers.reduce((sum,lines)=>sum+lines.length*74+28,0);
 canvas.width=width;canvas.height=Math.max(1100,650+prompt.length*58+answerHeight+name.length*48);
 ctx.fillStyle='#190b38';ctx.fillRect(0,0,width,canvas.height);
 ctx.fillStyle='#ec409844';ctx.beginPath();ctx.arc(1130,40,270,0,Math.PI*2);ctx.fill();
 ctx.strokeStyle='#36d6ff';ctx.lineWidth=14;ctx.beginPath();ctx.arc(70,canvas.height-45,155,0,Math.PI*2);ctx.stroke();
 const text=(value:string,x:number,y:number,size:number,color:string,weight=800)=>{ctx.fillStyle=color;ctx.font=`${weight} ${size}px system-ui, sans-serif`;ctx.fillText(value,x,y);};
 text('CROWD CONTROL',pad,105,48,'#ffffff');text('BEST OF THE NIGHT',pad,163,25,'#ffdc55');
 text(`ROUND ${entry.round}  /  +${entry.points.toLocaleString()} POINTS`,pad,241,28,'#36d6ff');
 let y=315;for(const line of prompt){text(line,pad,y,42,'#ffffff');y+=58;}
 y+=45;ctx.fillStyle='#f3d644';ctx.fillRect(pad,y-20,76,7);y+=65;
 for(const lines of answers){for(const line of lines){text(line,pad,y,56,'#ff66b4');y+=74;}y+=28;}
 y+=25;for(const line of name){text(line,pad,y,36,'#ffffff');y+=48;}
 text(`${entry.votes} ${entry.votes===1?'VOTE':'VOTES'} EARNED`,pad,y+12,24,'#c6b6dc');
 const badges=[entry.sweep?'CROWD SWEEP':null,entry.audienceFavorite?'AUDIENCE FAVORITE':null].filter(Boolean).join('  /  ');
 if(badges)text(badges,pad,y+62,23,'#ffdc55');
 return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('Could not export the card.')),'image/png'));
}
export default function SaveHighlight({entry}:{entry:Highlight}){
 const [url,setUrl]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 useEffect(()=>()=>{if(url)URL.revokeObjectURL(url);},[url]);
 const create=async()=>{setBusy(true);setError('');try{setUrl(URL.createObjectURL(await makeCard(entry)));}catch(e){setError(e instanceof Error?e.message:'Could not create the card.');}finally{setBusy(false);}};
 return <div className="save-highlight"><button disabled={busy} onClick={create}>{busy?'MAKING YOUR CARD…':url?'RECREATE CARD ↗':'SAVE THIS LAUGH ↓'}</button>{error&&<p role="alert">{error}</p>}{url&&<div className="saved-card panel"><h3>Your bragging rights, bottled.</h3><p>Download the PNG, or touch and hold the image on your phone to save it. The card includes this revealed answer and player name.</p><a className="primary" href={url} download={`crowd-control-round-${entry.round}.png`}>DOWNLOAD CARD ↓</a><img src={url} alt={`Crowd Control answer card for ${entry.player.name}, round ${entry.round}`}/><button onClick={()=>setUrl('')}>CLOSE PREVIEW ×</button></div>}</div>;
}
