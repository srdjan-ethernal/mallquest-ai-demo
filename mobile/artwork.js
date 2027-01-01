// Original printable picture targets. Recognition uses image detail, not encoded cells.
export const ART_NAMES=['City bloom','Golden star','Northbound','Quiet garden','Little surprise'];
export function artwork(id,size=512){
  const data=new Uint8ClampedArray(size*size*4),scale=size/512;
  const palettes=[[[238,219,226],[110,42,87],[225,126,158]],[[247,231,185],[98,59,26],[218,154,36]],[[210,229,232],[23,85,100],[61,157,164]],[[224,230,209],[48,93,55],[141,170,68]],[[231,215,239],[84,48,125],[174,106,188]]], [paper,ink,accent]=palettes[id];
  function pixel(x,y,color){x=Math.round(x);y=Math.round(y);if(x<0||y<0||x>=size||y>=size)return;const p=(y*size+x)*4;data[p]=color[0];data[p+1]=color[1];data[p+2]=color[2];data[p+3]=255;}
  function rect(x,y,w,h,color){for(let yy=Math.max(0,Math.round(y*scale));yy<Math.min(size,(y+h)*scale);yy++)for(let xx=Math.max(0,Math.round(x*scale));xx<Math.min(size,(x+w)*scale);xx++)pixel(xx,yy,color);}
  function circle(x,y,r,color){const cx=x*scale,cy=y*scale,rr=r*scale;for(let yy=Math.floor(cy-rr);yy<=cy+rr;yy++)for(let xx=Math.floor(cx-rr);xx<=cx+rr;xx++)if((xx-cx)**2+(yy-cy)**2<=rr*rr)pixel(xx,yy,color);}
  function line(x,y,u,v,width,color){const n=Math.ceil(Math.hypot(u-x,v-y)*scale);for(let i=0;i<=n;i++){const f=n?i/n:0;circle(x+(u-x)*f,y+(v-y)*f,width/2,color);}}
  function poly(points,color){const p=points.map(([x,y])=>[x*scale,y*scale]);for(let y=Math.max(0,Math.floor(Math.min(...p.map(v=>v[1]))));y<Math.min(size,Math.max(...p.map(v=>v[1])));y++)for(let x=Math.max(0,Math.floor(Math.min(...p.map(v=>v[0]))));x<Math.min(size,Math.max(...p.map(v=>v[0])));x++){let inside=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>y)!==(p[j][1]>y)&&x<(p[j][0]-p[i][0])*(y-p[i][1])/(p[j][1]-p[i][1])+p[i][0])inside=!inside;if(inside)pixel(x,y,color);}}
  rect(0,0,512,512,paper);let seed=(id+1)*67319;
  const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  // Asymmetric editorial collage gives well-distributed, non-repeating image features.
  for(let i=0;i<115;i++){const x=18+rnd()*470,y=18+rnd()*470,r=3+rnd()*16,c=i%3?accent:ink;if(i%4===0)circle(x,y,r,c);else if(i%4===1){line(x,y,x+r*2,y+r,3,c);line(x+r*2,y+r,x+r,y+r*2,3,c);}else if(i%4===2){rect(x,y,r*1.4,r*2,c);rect(x+3,y+3,3,5,paper);}else poly([[x,y],[x+r*2,y+r],[x+r*.4,y+r*2]],c);}
  circle(256,251,145,paper);circle(256,251,129,ink);circle(256,251,116,paper);
  if(id===0){for(let i=0;i<7;i++){const a=i/7*Math.PI*2;circle(256+Math.cos(a)*52,246+Math.sin(a)*52,31,accent);}circle(256,246,25,ink);line(255,290,255,339,9,ink);}
  if(id===1){const p=Array.from({length:10},(_,i)=>{const a=i*Math.PI/5-Math.PI/2,r=i%2?43:99;return [256+Math.cos(a)*r,251+Math.sin(a)*r];});poly(p,accent);circle(256,251,15,ink);}
  if(id===2){circle(256,251,88,accent);circle(256,251,68,paper);poly([[256,161],[287,275],[225,275]],ink);poly([[256,341],[225,230],[287,230]],accent);line(256,159,256,343,3,ink);line(165,251,347,251,3,ink);}
  if(id===3){line(227,328,286,169,8,ink);for(let i=0;i<5;i++){const y=191+i*25;poly([[277-i*9,y],[323-i*9,y-5],[284-i*9,y+35]],accent);poly([[267-i*9,y+10],[224-i*9,y-5],[244-i*9,y+40]],ink);}}
  if(id===4){rect(181,214,150,106,accent);rect(173,202,166,24,ink);rect(246,203,21,117,paper);line(254,199,205,160,13,ink);line(205,160,202,192,13,ink);line(202,192,254,199,13,ink);line(260,199,310,160,13,ink);line(310,160,312,192,13,ink);line(312,192,260,199,13,ink);}
  // Human-visible discovery number, not a machine-readable code.
  const digits=['00100/01100/00100/00100/01110','01110/10001/00010/00100/11111','11110/00001/00110/00001/11110','10010/10010/11111/00010/00010','11111/10000/11110/00001/11110'][id].split('/');
  rect(208,402,96,76,paper);digits.forEach((r,y)=>[...r].forEach((v,x)=>{if(v==='1')rect(220+x*14,407+y*12,11,9,ink);}));
  return {width:size,height:size,data};
}
