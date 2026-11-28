export type QuipHistory={events?:Record<string,string>;used?:Record<string,string[]>};
export function selectQuip(bank:Record<string,string[]>,moment:string,eventId:string,history:QuipHistory,random?:()=>number):string|null;
export function resultMoment(players:{id:string;score:number}[],match:any,beforeScores:Record<string,number>):string;
