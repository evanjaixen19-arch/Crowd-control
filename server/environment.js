import {existsSync,readFileSync} from 'node:fs';
import {parseEnv} from 'node:util';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
export function loadEnvironment(directory,env=process.env){
 for(const name of ['.env.local','.env']){
  const path=join(directory,name);if(!existsSync(path))continue;
  for(const [key,value]of Object.entries(parseEnv(readFileSync(path,'utf8'))))if(env[key]===undefined)env[key]=value;
 }
}
loadEnvironment(fileURLToPath(new URL('../',import.meta.url)));
