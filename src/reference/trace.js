// Bounded binary silhouette / enclosed-region tracing from a normalized
// raster. The original image stays in the editor; output is polygon vertices.
import {area,simplePolygon} from './geometry.js';
const neighbors=(i,w,h,fn)=>{
 const x=i%w,y=Math.floor(i/w);
 if(x)fn(i-1);if(x<w-1)fn(i+1);if(y)fn(i-w);if(y<h-1)fn(i+w);
};
function flood(mask,w,h,seeds){
 const seen=new Uint8Array(w*h),q=new Int32Array(w*h);let head=0,tail=0;
 for(const i of seeds)if(mask[i]&&!seen[i]){seen[i]=1;q[tail++]=i;}
 while(head<tail){const i=q[head++];neighbors(i,w,h,j=>{if(mask[j]&&!seen[j]){seen[j]=1;q[tail++]=j;}});}
 return seen;
}
function groups(mask,w,h,minArea){
 const seen=new Uint8Array(w*h),q=new Int32Array(w*h),out=[];
 for(let i=0;i<mask.length;i++){
  if(!mask[i]||seen[i])continue;
  let head=0,tail=0;seen[i]=1;q[tail++]=i;
  while(head<tail){const j=q[head++];neighbors(j,w,h,k=>{if(mask[k]&&!seen[k]){seen[k]=1;q[tail++]=k;}});}
  if(tail>=minArea)out.push(Array.from(q.subarray(0,tail)));
 }return out.sort((a,b)=>b.length-a.length);
}
function contours(pixels,w,h){
 const set=new Set(pixels),edges=new Map(),stride=w+1;
 const add=(a,b)=>{if(!edges.has(a))edges.set(a,[]);edges.get(a).push(b);};
 for(const i of pixels){
  const x=i%w,y=Math.floor(i/w),a=y*stride+x,b=a+1,c=b+stride,d=a+stride;
  if(y===0||!set.has(i-w))add(a,b);
  if(x===w-1||!set.has(i+1))add(b,c);
  if(y===h-1||!set.has(i+w))add(c,d);
  if(x===0||!set.has(i-1))add(d,a);
 }
 const xy=v=>[v%stride,Math.floor(v/stride)],loops=[];
 while(edges.size){
  const start=edges.keys().next().value;let at=start,prev=null,pts=[],guard=0;
  do{
   pts.push(xy(at));const choices=edges.get(at);if(!choices?.length)break;
   let ix=0;
   // At a diagonal contact prefer the right-hand boundary of this cell.
   if(choices.length>1&&prev!==null){
    const a=xy(prev),b=xy(at),dx=b[0]-a[0],dy=b[1]-a[1];
    let best=-Infinity;for(let k=0;k<choices.length;k++){const c=xy(choices[k]),ex=c[0]-b[0],ey=c[1]-b[1],score=dx*ey-dy*ex;if(score>best){best=score;ix=k;}}
   }
   const next=choices.splice(ix,1)[0];if(!choices.length)edges.delete(at);prev=at;at=next;
   if(++guard>w*h*4)break;
  }while(at!==start);
  if(at===start&&pts.length>=3)loops.push(pts);
 }return loops.sort((a,b)=>Math.abs(area(b))-Math.abs(area(a)));
}
const distance=(p,a,b)=>{
 const dx=b[0]-a[0],dy=b[1]-a[1],den=dx*dx+dy*dy,t=den?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/den)):0;
 return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy);
};
function simplifyOpen(ps,tol){
 if(ps.length<=2)return ps;
 let mx=0,k=0;for(let i=1;i<ps.length-1;i++){const d=distance(ps[i],ps[0],ps.at(-1));if(d>mx){mx=d;k=i;}}
 if(mx<=tol)return [ps[0],ps.at(-1)];
 return [...simplifyOpen(ps.slice(0,k+1),tol).slice(0,-1),...simplifyOpen(ps.slice(k),tol)];
}
function simplify(ps,tol){
 let k=1,max=0;for(let i=1;i<ps.length;i++){const d=Math.hypot(ps[i][0]-ps[0][0],ps[i][1]-ps[0][1]);if(d>max){max=d;k=i;}}
 return [...simplifyOpen(ps.slice(0,k+1),tol).slice(0,-1),...simplifyOpen([...ps.slice(k),ps[0]],tol).slice(0,-1)];
}
export function traceRaster(rgba,w,h,{threshold=145,tolerance=1.2,mode='silhouette',minArea=24,gapClose=0}={}){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<8||h<8||w>256||h>256||rgba.length!==w*h*4)throw Error('Trace raster must be 8–256 px.');
 if(!['silhouette','regions'].includes(mode)||!Number.isFinite(threshold)||threshold<0||threshold>255||!Number.isFinite(tolerance)||tolerance<.25||tolerance>8||!Number.isFinite(minArea)||minArea<4||!Number.isInteger(gapClose)||gapClose<0||gapClose>3)throw Error('Invalid trace settings.');
 const bright=new Uint8Array(w*h),border=[];
 for(let i=0;i<bright.length;i++){
  const k=i*4,alpha=rgba[k+3]/255,lum=(.2126*rgba[k]+.7152*rgba[k+1]+.0722*rgba[k+2])*alpha+255*(1-alpha);
  bright[i]=lum>=threshold?1:0;
  const x=i%w,y=Math.floor(i/w);if(!x||!y||x===w-1||y===h-1)border.push(i);
 }
 // Optional binary closing bridges small breaks in a dark outline before flooding.
 // Keep default tracing unchanged; use only for external-contour extraction.
 if(gapClose){
  const dilation=new Uint8Array(w*h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   let dark=false;
   for(let dy=-gapClose;dy<=gapClose&&!dark;dy++)for(let dx=-gapClose;dx<=gapClose;dx++){
    if(x+dx>=0&&x+dx<w&&y+dy>=0&&y+dy<h&&!bright[(y+dy)*w+x+dx]){dark=true;break;}
   }
   dilation[y*w+x]=dark?1:0;
  }
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   let dark=true;
   for(let dy=-gapClose;dy<=gapClose&&dark;dy++)for(let dx=-gapClose;dx<=gapClose;dx++){
    if(x+dx<0||x+dx>=w||y+dy<0||y+dy>=h||!dilation[(y+dy)*w+x+dx]){dark=false;break;}
   }
   bright[y*w+x]=dark?0:1;
  }
 }
 const outside=flood(bright,w,h,border),mask=new Uint8Array(w*h);
 for(let i=0;i<mask.length;i++)mask[i]=mode==='silhouette'?!outside[i]:bright[i]&&!outside[i];
 const result=[];
 for(const group of groups(mask,w,h,minArea).slice(0,24)){
  const loop=contours(group,w,h)[0];if(!loop)continue;
  for(let tol=tolerance;tol<=12;tol*=1.35){
   const p=simplify(loop,tol).map(([x,y])=>[Math.round(x/w*25600)/100,Math.round(y/h*25600)/100]);
   if(p.length>=3&&p.length<=128&&simplePolygon(p)){result.push(p);break;}
  }
 }
 return result;
}
