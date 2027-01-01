export const TARGET_SET='pictures-v1';
export function newRun(now=Date.now()){return {version:3,targetSet:TARGET_SET,startedAt:now,completedAt:null,collected:[],hints:{},penalty:0,rewardOpenedAt:null};}
export function nextImage(run){return [0,1,2,3,4].find(i=>!run?.collected.some(c=>c.index===i))??0;}
export function collectImage(run,index,mode,now=Date.now()){
  if(!run||run.completedAt||!Number.isInteger(index)||index<0||index>4||run.collected.some(c=>c.index===index)||!['image','simulation'].includes(mode))return run;
  const next=structuredClone(run),at=Math.max(now,run.startedAt,...run.collected.map(c=>c.at));next.collected.push({index,mode,at});if(next.collected.length===5)next.completedAt=at;return next;
}
export function useHint(run,level,index=nextImage(run)){
  if(!run||run.completedAt||![1,2].includes(level))return run;const next=structuredClone(run),key=`${index}-${level}`;if(!next.hints[key]){next.hints[key]=true;next.penalty+=level===1?180000:420000;}return next;
}
export function rewardUnlocked(run){return !!run?.completedAt&&run.targetSet===TARGET_SET&&Array.isArray(run.collected)&&run.collected.length===5&&run.collected.every(c=>Number.isInteger(c.index)&&c.index>=0&&c.index<5)&&new Set(run.collected.map(c=>c.index)).size===5;}
export function openReward(run,now=Date.now()){if(!rewardUnlocked(run)||run.rewardOpenedAt)return run;const next=structuredClone(run);next.rewardOpenedAt=Math.max(now,run.completedAt);return next;}
export function restoreRun(raw,now=Date.now()){
  if(raw?.version!==3||raw.targetSet!==TARGET_SET||!Number.isSafeInteger(raw.startedAt)||raw.startedAt<=0||raw.startedAt>now)return null;
  let run=newRun(raw.startedAt);
  if(Array.isArray(raw.collected))for(const c of raw.collected.slice(0,5))if(c&&Number.isSafeInteger(c.at)&&c.at>=run.startedAt&&c.at<=now)run=collectImage(run,c.index,c.mode,c.at);
  for(let i=0;i<5;i++)for(const l of [1,2])if(raw.hints?.[`${i}-${l}`]===true){run.hints[`${i}-${l}`]=true;run.penalty+=l===1?180000:420000;}
  if(rewardUnlocked(run)&&Number.isSafeInteger(raw.rewardOpenedAt)&&raw.rewardOpenedAt>=run.completedAt&&raw.rewardOpenedAt<=now)run.rewardOpenedAt=raw.rewardOpenedAt;
  return run;
}
