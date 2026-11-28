import {fork} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync,mkdirSync,readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
export const roastLines=JSON.parse(readFileSync(new URL('../src/roast-lines.json',import.meta.url),'utf8'));
export const gentleLines=JSON.parse(readFileSync(new URL('../src/roast-gentle.json',import.meta.url),'utf8'));
export const roastText=(kind,name,style='playful')=>{const bank=style==='gentle'?gentleLines:style==='playful'?roastLines:null;return bank&&Object.hasOwn(bank,kind)?bank[kind].replace('{name}',()=>name):undefined;};
export function createRoasts(){
 const directory=fileURLToPath(new URL('../.voice-cache/',import.meta.url));mkdirSync(directory,{recursive:true});
 const jobs=new Map(),queue=[];let worker,ready=false,unavailable=false,busy=false;
 function next(){if(!ready||busy||!queue.length)return;busy=true;worker.send(queue.shift());}
 function start(){if(worker||unavailable)return;const path=new URL('../tools/voice/roast-worker.mjs',import.meta.url);if(!existsSync(new URL('../tools/voice/node_modules/kokoro-js',import.meta.url))){unavailable=true;return;}worker=fork(path,[],{stdio:['ignore','ignore','ignore','ipc']});worker.on('message',m=>{if(m.ready)ready=true;if(m.unavailable)unavailable=true;if(m.key){jobs.set(m.key,m.done?'ready':'failed');busy=false;}next();});worker.on('error',()=>{unavailable=true;ready=false;});worker.on('exit',()=>{unavailable=true;ready=false;busy=false;});}
 function request(kind,name,style='playful'){if(style==='off')return {text:'',status:'disabled'};const text=roastText(kind,name,style);if(!text)return null;const key=createHash('sha256').update(`fenrir-v1:${text}`).digest('hex');const path=`${directory}${key}.wav`;if(existsSync(path))return {text,url:`/api/roast-audio/${key}.wav`,status:'ready'};start();if(unavailable)return {text,status:'unavailable'};if(!jobs.has(key)&&queue.length<100){jobs.set(key,'queued');queue.push({key,text,path});next();}return {text,status:jobs.get(key)||'queued'};}
 return {request,directory,close:()=>worker?.kill()};
}
