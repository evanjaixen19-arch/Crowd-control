import {readFileSync} from 'node:fs';
export const SETTINGS=JSON.parse(readFileSync(new URL('../src/game-settings.json',import.meta.url),'utf8'));
export function updateSettings(current,patch){
 if(!patch||typeof patch!=='object'||Array.isArray(patch)||Object.keys(patch).length===0)throw Error('Choose your game settings first.');
 for(const [key,value]of Object.entries(patch)){
  if(key==='untimed'||key==='manualReveals'){if(typeof value!=='boolean')throw Error('Choose a valid untimed setting.');}
  else if(key==='roasts'){if(!SETTINGS.roasts.some(option=>option.value===value))throw Error('Choose Off, Gentle, or Playful roasts.');}
  else if(!Object.hasOwn(SETTINGS.timers,key)||!SETTINGS.timers[key].values.includes(value))throw Error('Choose one of the available timer values.');
 }
 return {...current,...patch};
}
// Explicit millisecond overrides keep the fast multiplayer test harness useful.
export function phaseDuration(settings,phase,round,overrides={}){
 if(phase==='tutorial')return overrides.tutorial??30000;
 if(phase==='tutorialResults')return overrides.tutorialResults??10000;
 if(phase==='writing')return round===3?(overrides.finalWriting??overrides.writing??settings.finalWriting*1000):(overrides.writing??settings.writing*1000);
 if(phase==='voting')return round===3?(overrides.finalVoting??overrides.voting??settings.finalVoting*1000):(overrides.voting??settings.voting*1000);
 return phase==='results'?(overrides.results??7000):0;
}
