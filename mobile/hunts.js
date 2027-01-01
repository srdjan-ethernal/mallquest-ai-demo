import {restoreRun} from './image-game.js';

export const JOIN_BASE='https://srdjan-ethernal.github.io/mallquest-ai-demo/mobile/';
// Treat QR data as a selector, never as executable content or a navigation target.
export function parseJoinCode(value){
  if(typeof value!=='string'||value.length>250)return null;
  const text=value.trim();
  if(/^[0-9]{6}$/.test(text))return text;
  try{
    const url=new URL(text),base=new URL(JOIN_BASE);
    if(url.origin!==base.origin||url.pathname!==base.pathname||url.username||url.password||url.hash)return null;
    const entries=[...url.searchParams];
    return entries.length===1&&entries[0][0]==='hunt'&&/^[0-9]{6}$/.test(entries[0][1])?entries[0][1]:null;
  }catch{return null;}
}
export function resolveHunt(value,hunts){const code=parseJoinCode(value);return code?hunts.find(h=>h.code===code)||null:null;}
export function joinURL(hunt){return JOIN_BASE+'?hunt='+hunt.code;}
export function restoreHuntRecords(raw,hunts,now=Date.now()){
  const records={};
  for(const hunt of hunts){
    const r=raw?.[hunt.id];
    records[hunt.id]={run:restoreRun(r?.run,now),history:Array.isArray(r?.history)?r.history.map(x=>restoreRun(x,now)).filter(x=>x?.completedAt).slice(-10):[]};
  }
  return records;
}
