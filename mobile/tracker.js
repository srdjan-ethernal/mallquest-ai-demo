// Original square fiducials. These are not QR codes or a learned image recognizer.
export const PAYLOADS=['1001011010100010','1100100101110010','1010011110010110','1110100001100100','1001110100101010'];
export function markerGrid(id){
  if(!Number.isInteger(id)||id<0||id>=PAYLOADS.length)throw Error('Unknown marker');
  return Array.from({length:6},(_,y)=>Array.from({length:6},(_,x)=>x===0||y===0||x===5||y===5?1:Number(PAYLOADS[id][(y-1)*4+x-1])));
}
export function markerSVG(id){const g=markerGrid(id);return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 880"><rect width="800" height="880" fill="white"/><g transform="translate(100 100)">${g.flatMap((r,y)=>r.map((v,x)=>v?`<rect x="${x*100}" y="${y*100}" width="100" height="100" fill="black"/>`:'')).join('')}</g><text x="400" y="778" text-anchor="middle" font-family="Arial" font-size="26" fill="black">AR ADVANTURE / MQ-0${id+1}</text><text x="400" y="820" text-anchor="middle" font-family="Arial" font-size="18" fill="black">Independent concept marker. Not installed at Macy's.</text></svg>`;}
export function homography(corners){
  const source=[[0,0],[1,0],[1,1],[0,1]],a=[];
  for(let i=0;i<4;i++){const [x,y]=source[i],[u,v]=corners[i];a.push([x,y,1,0,0,0,-u*x,-u*y,u],[0,0,0,x,y,1,-v*x,-v*y,v]);}
  for(let c=0;c<8;c++){let pivot=c;for(let r=c+1;r<8;r++)if(Math.abs(a[r][c])>Math.abs(a[pivot][c]))pivot=r;if(Math.abs(a[pivot][c])<1e-9)return null;[a[c],a[pivot]]=[a[pivot],a[c]];const v=a[c][c];for(let j=c;j<9;j++)a[c][j]/=v;for(let r=0;r<8;r++)if(r!==c){const f=a[r][c];for(let j=c;j<9;j++)a[r][j]-=f*a[c][j];}}
  return a.map(r=>r[8]).concat(1);
}
export function project(h,x,y){const d=h[6]*x+h[7]*y+1;return [(h[0]*x+h[1]*y+h[2])/d,(h[3]*x+h[4]*y+h[5])/d];}
function rotateGrid(g){return g[0].map((_,x)=>g.map(r=>r[x]).reverse());}
export function decodeGrid(sample){
  let best=null;
  for(let id=0;id<PAYLOADS.length;id++){let g=markerGrid(id);for(let turn=0;turn<4;turn++){
    let errors=0,borderErrors=0;
    for(let y=0;y<6;y++)for(let x=0;x<6;x++)if(sample[y][x]!==g[y][x]){errors++;if(!x||!y||x===5||y===5)borderErrors++;}
    if(borderErrors===0&&errors<=1&&(!best||errors<best.errors))best={id,turn,errors};g=rotateGrid(g);
  }}return best;
}
export function detectMarkers(image){
  const {width:w,height:h,data}=image;if(w<40||h<40)return [];
  const gray=new Uint8Array(w*h),hist=new Uint32Array(256);
  for(let i=0;i<gray.length;i++){const p=i*4;gray[i]=Math.round(data[p]*.299+data[p+1]*.587+data[p+2]*.114);hist[gray[i]]++;}
  let sum=0;for(let i=0;i<256;i++)sum+=i*hist[i];let back=0,bSum=0,max=0,threshold=110;
  for(let t=0;t<255;t++){back+=hist[t];if(!back)continue;const fore=gray.length-back;if(!fore)break;bSum+=t*hist[t];const score=back*fore*(bSum/back-(sum-bSum)/fore)**2;if(score>max){max=score;threshold=t;}}
  threshold=Math.max(35,Math.min(170,threshold));
  const seen=new Uint8Array(w*h),q=new Int32Array(w*h),found=[];
  for(let start=0;start<gray.length;start++){
    if(seen[start]||gray[start]>threshold)continue;
    let head=0,tail=1;q[0]=start;seen[start]=1;let minX=w,minY=h,maxX=0,maxY=0;
    const extrema=[Infinity,-Infinity,-Infinity,Infinity],corners=Array.from({length:4},()=>[0,0]);
    while(head<tail){const p=q[head++],x=p%w,y=(p/w)|0;minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
      const s=x+y,d=x-y;if(s<extrema[0]){extrema[0]=s;corners[0]=[x,y];}if(d>extrema[1]){extrema[1]=d;corners[1]=[x,y];}if(s>extrema[2]){extrema[2]=s;corners[2]=[x,y];}if(d<extrema[3]){extrema[3]=d;corners[3]=[x,y];}
      for(const n of [x>0?p-1:-1,x<w-1?p+1:-1,y>0?p-w:-1,y<h-1?p+w:-1])if(n>=0&&!seen[n]&&gray[n]<=threshold){seen[n]=1;q[tail++]=n;}
    }
    if(tail<160||maxX-minX<35||maxY-minY<35||minX<2||minY<2||maxX>w-3||maxY>h-3)continue;
    const area=Math.abs(corners.reduce((s,p,i)=>s+p[0]*corners[(i+1)%4][1]-p[1]*corners[(i+1)%4][0],0))/2;
    if(area<1200||tail/area<.2||tail/area>.95)continue;
    const H=homography(corners);if(!H)continue;
    const grid=Array.from({length:6},(_,y)=>Array.from({length:6},(_,x)=>{
      let dark=0;for(const dy of [-.12,0,.12])for(const dx of [-.12,0,.12]){const [u,v]=project(H,(x+.5+dx)/6,(y+.5+dy)/6);const xx=Math.round(u),yy=Math.round(v);if(xx>=0&&yy>=0&&xx<w&&yy<h&&gray[yy*w+xx]<=threshold)dark++;}return dark>=5?1:0;
    }));
    const match=decodeGrid(grid);if(match)found.push({...match,corners,area});
  }return found.sort((a,b)=>b.area-a.area);
}
export function insideReticle(corners,w,h){const x=corners.reduce((s,p)=>s+p[0],0)/4,y=corners.reduce((s,p)=>s+p[1],0)/4;return Math.abs(x-w/2)<w*.23&&Math.abs(y-h/2)<h*.23;}
export class HoldGate{
  constructor(duration=2000){this.duration=duration;this.reset();}
  reset(){this.since=null;this.last=null;this.done=false;}
  update(valid,now){if(this.done)return 1;if(!valid){this.since=null;this.last=null;return 0;}if(this.last!==null&&now-this.last>350)this.since=null;if(this.since===null)this.since=now;this.last=now;const fraction=Math.max(0,Math.min(1,(now-this.since)/this.duration));this.done=fraction===1;return fraction;}
}
