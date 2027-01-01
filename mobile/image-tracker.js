// Offline planar picture tracking: FAST / oriented ORB / ratio matching / RANSAC.
// It matches registered flat images, not arbitrary semantic objects or world geometry.
const pop=x=>{x-=(x>>>1)&0x55555555;x=(x&0x33333333)+((x>>>2)&0x33333333);return (((x+(x>>>4))&0x0f0f0f0f)*0x01010101)>>>24;};
function orientation(gray,x,y,w){let a=0,b=0;for(let yy=-15;yy<=15;yy++){const r=Math.floor(Math.sqrt(225-yy*yy));for(let xx=-r;xx<=r;xx++){const v=gray[(y+yy)*w+x+xx];a+=xx*v;b+=yy*v;}}return Math.atan2(b,a);}
const cornerPools=new Map();
export function features(image,J=globalThis.jsfeat,limit=450){
  if(!J)throw Error('Offline image tracker unavailable');
  const {width:w,height:h,data}=image,g=new J.matrix_t(w,h,J.U8_t|J.C1_t);
  J.imgproc.grayscale(data,w,h,g);J.imgproc.gaussian_blur(g,g,5,1.2);J.fast_corners.set_threshold(17);
  const key=w+'x'+h;let pool=cornerPools.get(key);if(!pool){pool=Array.from({length:Math.ceil(w*h/2)},()=>new J.keypoint_t(0,0,0,0));cornerPools.set(key,pool);}
  const count=J.fast_corners.detect(g,pool,20),cells=new Uint8Array(36),points=[];
  const all=pool.slice(0,count);all.sort((a,b)=>b.score-a.score);
  for(const p of all){const cell=Math.min(5,Math.floor(p.y/h*6))*6+Math.min(5,Math.floor(p.x/w*6));if(cells[cell]>=Math.ceil(limit/25))continue;cells[cell]++;p.angle=orientation(g.data,p.x,p.y,w);points.push({...p});if(points.length>=limit)break;}
  const d=new J.matrix_t(32,Math.max(1,points.length),J.U8_t|J.C1_t);if(points.length)J.orb.describe(g,points,points.length,d);
  return {points,descriptors:new Int32Array(d.buffer.i32.slice(0,points.length*8)),width:w,height:h};
}
export function compileTarget(image,J=globalThis.jsfeat){
  const groups=[];
  for(const size of [512,362,256]){const w=Math.min(size,image.width),h=Math.round(image.height*w/image.width),data=new Uint8ClampedArray(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const xx=Math.min(image.width-1,Math.round(x*image.width/w)),yy=Math.min(image.height-1,Math.round(y*image.height/h));for(let k=0;k<4;k++)data[(y*w+x)*4+k]=image.data[(yy*image.width+xx)*4+k];}const f=features({width:w,height:h,data},J,300);for(const p of f.points){p.x*=image.width/w;p.y*=image.height/h;}groups.push(f);}
  return {width:image.width,height:image.height,groups,quality:groups[0].points.length};
}
function correspondences(target,frame){
  const bestByFrame=new Map();
  for(const f of target.groups){const a=f.descriptors,b=frame.descriptors;for(let i=0;i<f.points.length;i++){let best=257,second=257,k=-1;for(let j=0;j<frame.points.length;j++){let dist=0;for(let z=0;z<8;z++)dist+=pop(a[i*8+z]^b[j*8+z]);if(dist<best){second=best;best=dist;k=j;}else if(dist<second)second=dist;}
    if(best<=64&&best<second*.76){const prior=bestByFrame.get(k);if(!prior||best<prior.distance)bestByFrame.set(k,{from:f.points[i],to:frame.points[k],distance:best});}
  }}const unique=[];for(const pair of [...bestByFrame.values()].sort((a,b)=>a.distance-b.distance)){if(unique.some(p=>Math.hypot(p.from.x-pair.from.x,p.from.y-pair.from.y)<3))continue;unique.push(pair);if(unique.length===120)break;}return unique;
}
const project=(m,x,y)=>{const z=m[6]*x+m[7]*y+1;return [(m[0]*x+m[1]*y+m[2])/z,(m[3]*x+m[4]*y+m[5])/z];};
function estimate(from,to,J){
  // Fixed, progressive sampling makes acceptance reproducible across devices/tests.
  const kernel=new J.motion_model.homography2d(),model=new J.matrix_t(3,3,J.F32_t|J.C1_t);let seed=7613,best=[],bestModel=null;
  const random=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%n;};
  for(let iter=0;iter<320;iter++){
    const pool=Math.min(from.length,12+Math.floor(iter/4)),ids=[];while(ids.length<4){const n=random(pool);if(!ids.includes(n))ids.push(n);}
    const a=ids.map(i=>from[i]),b=ids.map(i=>to[i]);if(!kernel.check_subset(a,b,4)||kernel.run(a,b,model,4)<=0)continue;
    const m=model.data,inside=[];for(let i=0;i<from.length;i++){const p=project(m,from[i].x,from[i].y);if(Math.hypot(p[0]-to[i].x,p[1]-to[i].y)<=3)inside.push(i);}
    if(inside.length>best.length){best=inside;bestModel=Array.from(m);}if(best.length>=from.length*.92&&iter>40)break;
  }
  if(!bestModel)return null;for(let round=0;round<2;round++){kernel.run(best.map(i=>from[i]),best.map(i=>to[i]),model,best.length);const inside=[];for(let i=0;i<from.length;i++){const p=project(model.data,from[i].x,from[i].y);if(Math.hypot(p[0]-to[i].x,p[1]-to[i].y)<=3)inside.push(i);}if(inside.length<best.length)break;best=inside;bestModel=Array.from(model.data);}
  return {model:bestModel,inside:best};
}
export function matchTarget(target,frame,J=globalThis.jsfeat,preparedPairs=null){
  const pairs=preparedPairs||correspondences(target,frame);if(pairs.length<12)return null;
  const from=pairs.map(p=>p.from),to=pairs.map(p=>p.to),estimated=estimate(from,to,J);if(!estimated)return null;
  const a=estimated.inside.map(i=>from[i]),b=estimated.inside.map(i=>to[i]);
  if(a.length<12||a.length/pairs.length<.48)return null;
  const m=estimated.model;
  const corners=[[0,0],[target.width,0],[target.width,target.height],[0,target.height]].map(([x,y])=>project(m,x,y));
  if(corners.some(p=>p.some(v=>!Number.isFinite(v)))||corners.some(([x,y])=>x< -frame.width*.15||x>frame.width*1.15||y< -frame.height*.15||y>frame.height*1.15))return null;
  const cross=corners.map((p,i)=>{const q=corners[(i+1)%4],r=corners[(i+2)%4];return (q[0]-p[0])*(r[1]-q[1])-(q[1]-p[1])*(r[0]-q[0]);});if(cross.some(v=>v<=0))return null;
  const area=Math.abs(corners.reduce((s,p,i)=>s+p[0]*corners[(i+1)%4][1]-p[1]*corners[(i+1)%4][0],0))/2;
  const spread=(Math.max(...a.map(p=>p.x))-Math.min(...a.map(p=>p.x)))*(Math.max(...a.map(p=>p.y))-Math.min(...a.map(p=>p.y)))/(target.width*target.height);
  if(area<frame.width*frame.height*.025||area>frame.width*frame.height*1.4||spread<.16)return null;
  const error=b.reduce((s,p,i)=>{const q=project(m,a[i].x,a[i].y);return s+Math.hypot(q[0]-p.x,q[1]-p.y);},0)/a.length;
  if(error>2.8)return null;return {corners,inliers:a.length,matches:pairs.length,error};
}
export function detectPictures(targets,frame,J=globalThis.jsfeat){
  const candidates=targets.map((target,index)=>({target,index,pairs:correspondences(target,frame)})).filter(c=>c.pairs.length>=12).sort((a,b)=>b.pairs.length-a.pairs.length);
  for(const c of candidates.slice(0,2)){const found=matchTarget(c.target,frame,J,c.pairs);if(found)return {...found,index:c.index};}return null;
}
export class PictureLock{
  constructor(){this.reset();}
  reset(){this.id=null;this.first=0;this.last=0;this.count=0;this.progress=0;}
  update(id,now){if(id===null){this.reset();return 0;}if(id!==this.id||now-this.last>900){this.id=id;this.first=now;this.count=0;}this.last=now;this.count++;this.progress=Math.min(1,(now-this.first)/1100,this.count/4);return this.progress;}
}
