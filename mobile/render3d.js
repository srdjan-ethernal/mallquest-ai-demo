// Small CPU triangle renderer. A planar pose is estimated from the observed marker.
// Intrinsics are approximate; this is marker-relative AR, not SLAM/world tracking.
import {homography} from './tracker.js';
const unit=v=>{const n=Math.hypot(...v);return v.map(x=>x/n);},dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export function markerPose(corners,width,height){
  const h=homography(corners);if(!h)return null;const f=Math.max(width,height)*1.1,cx=width/2,cy=height/2;
  const a=[(h[0]-cx*h[6])/f,(h[3]-cy*h[6])/f,h[6]],b=[(h[1]-cx*h[7])/f,(h[4]-cy*h[7])/f,h[7]],t=[(h[2]-cx)/f,(h[5]-cy)/f,1];
  const scale=2/(Math.hypot(...a)+Math.hypot(...b)),r1=unit(a),proj=dot(b,r1),r2=unit(b.map((x,i)=>x-proj*r1[i])),r3=cross(r1,r2);
  return {r1,r2,r3,t:t.map(x=>x*scale),f,cx,cy};
}
function mesh(index,time){
  const angle=time*.0006,c=Math.cos(angle),s=Math.sin(angle),verts=[],faces=[];
  const add=v=>{verts.push(v.map(([x,y,z])=>[x*c-z*s+.5,y+.5,x*s+z*c]));};
  if(index===5){const n=10,points=[];for(const [r,z] of [[.31,-.7],[.12,-.34],[.06,-.3],[.06,-.1],[.23,-.08]])for(let i=0;i<n;i++){const a=i/n*Math.PI*2;points.push([Math.cos(a)*r,Math.sin(a)*r,z]);}add(points);for(let level=0;level<4;level++)for(let i=0;i<n;i++){const a=level*n+i,b=level*n+(i+1)%n,c=(level+1)*n+i,d=(level+1)*n+(i+1)%n;faces.push([a,b,c],[b,d,c]);}}
  else if(index===0||index===2){const n=index===0?8:4;const ring=Array.from({length:n},(_,i)=>{const a=i/n*Math.PI*2;return [Math.cos(a)*.3,Math.sin(a)*.3,-.32];});add([[0,0,-.78],...ring,[0,0,-.05]]);for(let i=0;i<n;i++){faces.push([0,i+1,(i+1)%n+1],[n+1,(i+1)%n+1,i+1]);}}
  else if(index===1){const ring=Array.from({length:10},(_,i)=>{const a=i/10*Math.PI*2-Math.PI/2,r=i%2?.13:.33;return [Math.cos(a)*r,Math.sin(a)*r,-.4];});add([[0,0,-.58],...ring,[0,0,-.22]]);for(let i=0;i<10;i++)faces.push([0,i+1,(i+1)%10+1],[11,(i+1)%10+1,i+1]);}
  else {const x=index===3?.27:.33,y=index===3?.34:.25;add([[-x,-y,-.06],[x,-y,-.06],[x,y,-.06],[-x,y,-.06],[-x,-y,-.55],[x,-y,-.55],[x,y,-.55],[-x,y,-.55]]);faces.push([0,1,2],[0,2,3],[4,6,5],[4,7,6],[0,4,5],[0,5,1],[1,5,6],[1,6,2],[2,6,7],[2,7,3],[3,7,4],[3,4,0]);}
  return {verts:verts[0],faces};
}
export function drawObject(ctx,corners,index,time,width,height){
  const pose=markerPose(corners,width,height);if(!pose)return;
  const {verts,faces}=mesh(index,time),{r1,r2,r3,t,f,cx,cy}=pose;
  const world=verts.map(v=>t.map((x,i)=>x+r1[i]*v[0]+r2[i]*v[1]+r3[i]*v[2]));
  const points=world.map(v=>[f*v[0]/v[2]+cx,f*v[1]/v[2]+cy]);
  const sorted=faces.map((indices,i)=>({indices,i,z:indices.reduce((s,k)=>s+world[k][2],0)/3})).sort((a,b)=>b.z-a.z);
  const hues=[335,42,177,262,22,45];
  ctx.save();ctx.lineJoin='round';for(const {indices,i} of sorted){ctx.beginPath();indices.forEach((k,j)=>j?ctx.lineTo(...points[k]):ctx.moveTo(...points[k]));ctx.closePath();ctx.fillStyle=`hsl(${hues[index]} 85% ${45+(i%4)*10}%)`;ctx.fill();ctx.strokeStyle='#ffffff88';ctx.lineWidth=.8;ctx.stroke();}ctx.restore();
}
