import {roastLines} from './roasts.js';
export function createRoastHandler(findRoom,roasts){return (req,res)=>{
 const {code,token,name,kind}=req.body||{},room=findRoom(code);
 if(!room||room.host!==token)return res.sendStatus(403);
 if(!Object.hasOwn(roastLines,kind)||!room.players.some(p=>p.name===name))return res.sendStatus(400);
 if(room.settings.roasts==='off')return res.json({status:'disabled',text:''});
 res.json(roasts.request(kind,name,room.settings.roasts));
};}
