// Version 4: stable surface-coordinate paths, separately illuminated ink widths.
import {add,mul,unit,dot,visibleAt} from '../core/geometry.js';
import {clamp} from '../core/commands.js';
import {smooth} from '../core/surfaces.js';
import {ribbon} from './flow.js';
import {rng,deriveSeed} from '../core/random.js';
export const TAU=2*Math.PI;
export const sample=(lo,hi,n)=>Array.from({length:n+1},(_,i)=>lo+(hi-lo)*i/n);

// Smooth the geometric profile derivative across section joins, not across
// unrelated surfaces. Cylinder normals retain zero axial component.
export function revolvedNormal(s,z,a){
 const lo=s.sections[0][0],hi=s.sections.at(-1)[0],h=(hi-lo)/40;
 const x=Math.max(lo,z-h),y=Math.min(hi,z+h);
 return unit(add(s.radial(a),mul(s.axis,-(s.radius(y)-s.radius(x))/(y-x))));
}
export function toneAt(s,cam,light,z,a,contrast=1){
 const cosine=dot(cam.normal(revolvedNormal(s,z,a)),light);
 // Soft transition through the terminator, avoiding a hard crosshatch edge.
 const diffuse=.5*(cosine+Math.sqrt(cosine*cosine+.035));
 return clamp((.88-.83*diffuse)*contrast);
}
export function surfaceField(s,{style,seed,lod,wear}){
 const lo=s.sections[0][0],hi=s.sections.at(-1)[0],span=hi-lo;
 const n=Math.max(32,Math.round(142*style.density/lod));
 const nz=Math.max(20,Math.round(48/Math.sqrt(lod)));
 const primary=[],cross=[],seams=[],grain=[];
 for(let i=0;i<n;i++){
  const random=rng(deriveSeed(seed,'meridian:'+i));
  const a=(i+(random()-.5)*.42*style.irregularity)*TAU/n;
  const phase=random()*TAU,amp=TAU/n*(.22+wear*.25)*style.irregularity;
  primary.push({id:'meridian:'+i,variation:.74+random()*.52,uv:sample(lo,hi,nz).map(z=>[z,a+amp*Math.sin((z-lo)/span*8+phase)])});
 }
 const rows=Math.max(7,Math.round(39*style.density/lod));
 for(let i=0;i<rows;i++){
  const random=rng(deriveSeed(seed,'cross:'+i));
  const z=lo+(i+.5+(random()-.5)*.22*style.irregularity)/rows*span;
  cross.push({id:'cross:'+i,variation:.9+random()*.2,uv:sample(0,TAU,112).map(a=>[z,a])});
 }
 for(let i=0;i<24;i++)seams.push({id:'stave:'+i,variation:1,uv:sample(lo,hi,nz).map(z=>[z,i*TAU/24])});
 for(let i=0;i<Math.round(34/lod);i++){
  const r=rng(deriveSeed(seed,'grain:'+i)),a=r()*TAU,z=lo+r()*span*.88,len=span*(.06+r()*.16),phase=r()*TAU;
  grain.push({id:'grain:'+i,variation:.8+r()*.25,uv:sample(z,Math.min(hi,z+len),12).map((v,j)=>[v,a+.008*Math.sin(j*.55+phase)])});
 }
 return {primary,cross,seams,grain};
}
// Visible runs are clipped by geometry, not illumination. Interpolate the
// visibility crossing so sparsely sampled marks reach the true tangent.
export function projectedRuns(s,cam,uv){
 const runs=[];let run=[];
 const visible=p=>visibleAt(s,cam,...p);
 const boundary=(a,b)=>{
  let l=a,r=b;const state=visible(a);
  for(let i=0;i<12;i++){const m=[(l[0]+r[0])/2,(l[1]+r[1])/2];if(visible(m)===state)l=m;else r=m;}
  return [(l[0]+r[0])/2,(l[1]+r[1])/2];
 };
 for(let i=0;i<uv.length;i++){
  const p=uv[i],on=visible(p),prev=i?uv[i-1]:null,was=prev&&visible(prev);
  if(on){if(prev&&!was)run.push(boundary(prev,p));run.push(p);}
  else if(was){run.push(boundary(prev,p));if(run.length>1)runs.push(run);run=[];}
 }
 if(run.length>1)runs.push(run);
 return runs;
}
export function surfaceRibbons(d,s,cam,field,color,widthAt){
 const paths=[];let count=0;
 for(const mark of field)for(const run of projectedRuns(s,cam,mark.uv)){
  const points=run.map(([z,a])=>cam.project(s.point(z,a)));
  const widths=run.map(([z,a])=>Math.max(0,widthAt(z,a,mark)));
  // Zero-width regions remain at their fixed surface coordinates; the
  // ribbon tapers into them rather than switching whole strokes on/off.
  if(widths.some(w=>w>.002)){paths.push(ribbon(points,widths));count++;}
 }
 if(paths.length){d.fill(paths.join(' '),color);d.markCount+=count;}
}
// Approximate projected spacing perpendicular to a meridian. Ink width is
// limited against this pitch, preventing tightly projected lines from
// merging into a featureless black mass at a curved silhouette.
export function projectedPitch(s,cam,z,a,step){
 const lo=s.sections[0][0],hi=s.sections.at(-1)[0],h=(hi-lo)/200;
 const p=cam.project(s.point(z,a-step/2)),q=cam.project(s.point(z,a+step/2));
 const u=cam.project(s.point(Math.max(lo,z-h),a)),v=cam.project(s.point(Math.min(hi,z+h),a));
 const dx=v[0]-u[0],dy=v[1]-u[1],len=Math.hypot(dx,dy);
 return len?Math.abs((q[0]-p[0])*dy-(q[1]-p[1])*dx)/len:Math.hypot(q[0]-p[0],q[1]-p[1]);
}
