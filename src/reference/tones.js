// Compact, quantized luminance control fields, separate from geometry.
// The source raster is never embedded; runtime draws seeded ink marks.
import {traceRaster} from './trace.js';
import {bounds} from './geometry.js';
import {clamp} from '../core/commands.js';
const rgbaAt=(rgba,i)=>{const a=rgba[i*4+3]/255;return [0,1,2].map(k=>rgba[i*4+k]*a+255*(1-a));};
const luminance=([r,g,b])=>.2126*r+.7152*g+.0722*b;
export function validateToneField(f){
 if(!f||typeof f!=='object'||Array.isArray(f)||Object.keys(f).some(k=>!['size','values'].includes(k))||!Number.isInteger(f.size)||f.size<8||f.size>48||typeof f.values!=='string'||f.values.length!==f.size*f.size||!/^[0-9a-f]+$/.test(f.values))throw Error('Invalid reference tone field.');
 return {size:f.size,values:f.values};
}
export function captureToneField(rgba,w,h,points,size=40){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<8||h<8||w>256||h>256||rgba.length!==w*h*4||!Number.isInteger(size)||size<8||size>48)throw Error('Invalid tone capture input.');
 const [x0,y0,x1,y1]=bounds(points),values=[];
 // Average a small neighborhood around each control point, then quantize 0–15.
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const x=(x0+(x1-x0)*(i+.5)/size)*w/256,y=(y0+(y1-y0)*(j+.5)/size)*h/256;
  const dx=Math.max(.5,(x1-x0)*w/256/size*.32),dy=Math.max(.5,(y1-y0)*h/256/size*.32);
  let dark=0;
  for(const oy of [-dy,0,dy])for(const ox of [-dx,0,dx]){
   const px=Math.max(0,Math.min(w-1,Math.floor(x+ox))),py=Math.max(0,Math.min(h-1,Math.floor(y+oy)));
   dark+=1-luminance(rgbaAt(rgba,py*w+px))/255;
  }
  values.push(Math.round(clamp(dark/9)*15).toString(16));
 }
 return {size,values:values.join('')};
}
export function sampleTone(field,u,v){
 const n=field.size,x=clamp(u*n-.5,0,n-1),y=clamp(v*n-.5,0,n-1),i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j;
 const at=(ix,iy)=>parseInt(field.values[Math.min(n-1,iy)*n+Math.min(n-1,ix)],16)/15;
 return (at(i,j)*(1-a)+at(i+1,j)*a)*(1-b)+(at(i,j+1)*(1-a)+at(i+1,j+1)*a)*b;
}
export function traceShadedRaster(rgba,w,h,{sensitivity=14,tolerance=1.2,gapClose=2,detail=40}={}){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<8||h<8||w>256||h>256||rgba.length!==w*h*4||!Number.isFinite(sensitivity)||sensitivity<2||sensitivity>80||![24,40,48].includes(detail))throw Error('Invalid shaded trace settings.');
 const border=[];
 for(let x=0;x<w;x++){border.push(rgbaAt(rgba,x),rgbaAt(rgba,(h-1)*w+x));}
 for(let y=1;y<h-1;y++)border.push(rgbaAt(rgba,y*w),rgbaAt(rgba,y*w+w-1));
 const bg=[0,1,2].map(k=>{const a=border.map(p=>p[k]).sort((a,b)=>a-b);return a[Math.floor(a.length/2)];});
 const mask=new Uint8ClampedArray(w*h*4);
 for(let i=0;i<w*h;i++){
  const p=rgbaAt(rgba,i),delta=Math.max(...p.map((v,k)=>Math.abs(v-bg[k]))); // background distance, not tone grouping
  if(delta>=sensitivity)mask[i*4+3]=255;
 }
 const paths=traceRaster(mask,w,h,{mode:'silhouette',threshold:145,tolerance,gapClose,minArea:48}).slice(0,8);
 // Keep control storage bounded even for disconnected objects.
 const size=Math.min(detail,Math.floor(Math.sqrt(8192/Math.max(1,paths.length))));
 return paths.map(points=>({points,toneField:captureToneField(rgba,w,h,points,size)}));
}
