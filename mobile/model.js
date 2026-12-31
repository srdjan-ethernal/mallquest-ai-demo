export function newRun(now=Date.now()){return {version:1,startedAt:now,completedAt:null,collected:[],hints:{},penalty:0};}
export function restoreRun(raw,now=Date.now()){
  if(!raw||raw.version!==1||!Number.isSafeInteger(raw.startedAt)||raw.startedAt<=0||raw.startedAt>now)return null;
  const run=newRun(raw.startedAt);
  if(Array.isArray(raw.collected))for(const item of raw.collected.slice(0,5))if(item&&item.index===run.collected.length&&['camera','simulation'].includes(item.mode)&&Number.isSafeInteger(item.at)&&item.at>=run.startedAt&&item.at<=now)run.collected.push({index:item.index,mode:item.mode,at:item.at});
  for(let i=0;i<5;i++)for(const level of [1,2])if(raw.hints?.[`${i}-${level}`]===true){run.hints[`${i}-${level}`]=true;run.penalty+=level===1?180000:420000;}
  if(run.collected.length===5&&Number.isSafeInteger(raw.completedAt)&&raw.completedAt>=run.collected[4].at&&raw.completedAt<=now)run.completedAt=raw.completedAt;
  // A complete restored run always freezes its timer, even if a prior write was interrupted.
  if(run.collected.length===5&&!run.completedAt)run.completedAt=run.collected[4].at;
  return run;
}
export function useHint(run,level){if(!run||run.completedAt||![1,2].includes(level))return run;const next=structuredClone(run),key=`${run.collected.length}-${level}`;if(!next.hints[key]){next.hints[key]=true;next.penalty+=level===1?180000:420000;}return next;}
export function collectMarker(run,index,mode,now=Date.now()){
  if(!run||run.completedAt||index!==run.collected.length||!['camera','simulation'].includes(mode))return run;
  const next=structuredClone(run);next.collected.push({index,mode,at:Math.max(run.startedAt,now)});if(next.collected.length===5)next.completedAt=now;return next;
}
export function elapsed(run,now=Date.now()){return run?Math.max(0,(run.completedAt??now)-run.startedAt)+run.penalty:0;}
export function formatTime(ms){const s=Math.floor(ms/1000);return `${String(Math.floor(s/3600)).padStart(2,'0')}:${String(Math.floor(s/60)%60).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;}
