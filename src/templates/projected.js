import {engraveBarrel} from './barrel-v4.js';
import {camera,revolution,ring,revolveMesh,visibleAt,extrusion,dot} from '../core/geometry.js';
import {pt,clamp} from '../core/commands.js';
import {rng} from '../core/random.js';
import {surfaceTone} from '../core/surfaces.js';
const tau=2*Math.PI;
const path=(points,close=false)=>points.length?'M '+points.map(p=>pt(...p)).join(' L ')+(close?' Z':''):'';
// Visible faces form a connected convex surface; stitch shared boundary vertices
// into closed paths rather than rasterizing hundreds of individual quads.
function outline(mesh){
 const next=new Map(mesh.edges),loops=[];
 while(next.size){const start=next.keys().next().value;let p=start,points=[];
  do{points.push(p);const q=next.get(p);next.delete(p);p=q;}while(p&&p!==start&&next.has(p));
  if(p!==start)return mesh.faces.map(f=>path(f,true)).join(' ');
  loops.push(path(points,true));
 }
 return loops.join(' ');
}
const samples=(lo,hi,n)=>Array.from({length:n+1},(_,i)=>lo+(hi-lo)*i/n);
function visibleStroke(d,s,cam,coords,color,width){
 let run=[],parts=[];
 for(const [z,a] of coords){
  if(visibleAt(s,cam,z,a))run.push(cam.project(s.point(z,a)));
  else {if(run.length>1)parts.push(path(run));run=[];}
 }
 if(run.length>1)parts.push(path(run));
 d.stroke(parts.join(' '),color,width,parts.length);
}
function band(s,lo,hi){
 return revolution({center:s.center,axis:s.axis,sections:[[lo,s.radius(lo)],...s.sections.filter(([z])=>z>lo&&z<hi),[hi,s.radius(hi)]]});
}
function drawSolid(d,s,cam,ctx,kind){
 const {style,lod,light,random,view,wear}=ctx,ink=style.ink,paper=style.paper,w=style.weight;
 const mesh=revolveMesh(s,cam),mask=outline(mesh),lo=s.sections[0][0],hi=s.sections.at(-1)[0],span=hi-lo;
 if(view==='wireframe'){
  for(const [z,r] of s.sections.filter((_,i)=>i%4===0||i===s.sections.length-1))d.stroke(path(ring(s,z,r).map(cam.project),true), '#8c8272',.55);
  for(let i=0;i<12;i++){const a=i*tau/12;d.stroke(path(s.sections.map(([z])=>cam.project(s.point(z,a)))),ink,.7);}
  for(const cap of mesh.caps)d.stroke(path(cap.points,true),ink,1.2);
  return;
 }
 if(ctx.templateVersion===4&&kind==='barrel'){engraveBarrel(d,s,cam,ctx,{outline,band});return;}
 if(mask){
  d.fill(mask,paper);
  d.group(mask,()=>{
   const n=Math.max(36,Math.round((kind==='log'?160:145)*style.density/lod));
   for(let i=0;i<n;i++){
    const a=(i+.22*random())*tau/n;
    const tone=surfaceTone(cam.normal(s.radial(a)),light);
    const chance=.15+.85*clamp(tone*style.contrast);
    if(random()>chance)continue;
    const from=kind==='study'?lo:lo+random()*span*.10;
    const to=kind==='study'?hi:hi-random()*span*.13;
    const wobble=(random()-.5)*.025*(.3+wear)*style.irregularity;
    visibleStroke(d,s,cam,samples(from,to,24).map((z,k)=>[z,a+Math.sin(k*.45+i)*wobble]),ink,w*(.43+tone*.6));
   }
   // Cross-contour hatching follows the same rings, and is concentrated in shadow.
   const rows=Math.max(10,Math.round((kind==='log'?25:42)*style.density/lod));
   for(let j=0;j<rows;j++){
    const z=lo+(j+.5)*span/rows;let coords=[];
    for(const a of samples(0,tau,96)){
     const tone=surfaceTone(cam.normal(s.radial(a)),light);
     if(tone*style.contrast>(kind==='log'?.82:.69)&&visibleAt(s,cam,z,a))coords.push([z,a]);
     else {if(coords.length>1)visibleStroke(d,s,cam,coords,ink,w*.48);coords=[];}
    }
    if(coords.length>1)visibleStroke(d,s,cam,coords,ink,w*.48);
   }
   if(kind==='barrel'){
    for(let i=0;i<24;i++)visibleStroke(d,s,cam,samples(lo,hi,32).map(z=>[z,i*tau/24]),ink,w*.85);
    for(const p of [.055,.27,.73,.945]){
     const a=lo+span*(p-.025),b=lo+span*(p+.025),m=revolveMesh(band(s,a,b),cam),bm=outline(m);
     d.fill(bm,ink);
     // Fine highlights on the iron hoops, also projected from their actual surface.
     for(let j=0;j<2;j++)visibleStroke(d,s,cam,samples(0,tau,96).map(t=>[a+(b-a)*(.25+j*.28),t]),paper,w*.55);
     d.stroke(bm,ink,w*.6);
    }
   }
  });
  // Only the outer boundary is inked; no interior mesh seams.
  d.stroke(mask,ink,w*1.38);
 }
 for(const cap of mesh.caps){
  const outer=path(cap.points,true);d.fill(outer,paper);
  d.group(outer,()=>{
   if(kind==='log'){
    for(let i=1;i<=Math.max(4,Math.round(10/lod));i++){
     const count=Math.max(4,Math.round(10/lod)),r=cap.radius*i/(count+1);
     const points=samples(0,tau,96).map(a=>cam.project(s.at(cap.z,r*(1+.022*Math.sin(3*a+i)),a)));
     d.stroke(path(points,true),ink,w*(.65+random()*.35));
    }
    for(let i=0;i<5;i++){const a=random()*tau;d.stroke(path([cam.project(s.at(cap.z,cap.radius*.77,a)),cam.project(s.at(cap.z,cap.radius*.99,a+.025))]),ink,w*.65);}
   }else{
    // Chords in the cap's own plane, not independent screen-space ellipses.
    const count=Math.max(8,Math.round((kind==='study'?18:30)*style.density/lod));
    for(let i=1;i<count;i++){
     const x=(2*i/count-1)*cap.radius,theta=Math.acos(x/cap.radius);
     const a=cam.project(s.at(cap.z,cap.radius,theta)),b=cam.project(s.at(cap.z,cap.radius,-theta));
     d.stroke(path([a,b]),ink,w*(i%Math.max(4,Math.round(count/6))===0?1.25:.42));
    }
    if(kind==='barrel')d.stroke(path(ring(s,cap.z,cap.radius*.94).map(cam.project),true),ink,w*1.2);
   }
  });
  d.stroke(outer,ink,w*1.6);
 }
}
export function projectedSolids(template,params){
 const {width,height,bulge}=params;
 if(template==='goods-pine_timber'){
  const r=25*height,length=156*width;
  // Three touching cylinders: two on the ground and one above their shared gap.
  return [[-r,-r*.58],[r,-r*.58],[0,Math.sqrt(3)*r-r*.58]].map(([y,z])=>
   revolution({axis:[1,0,0],center:[0,y,z],sections:[[-length/2,r],[length/2,r]]}));
 }
 const barrel=template==='barrel'||template==='goods-gateway_whiskey',h=(barrel?160:152)*height,r=(barrel?56:53)*width;
 const sections=barrel?samples(-h/2,h/2,20).map(z=>[z,r*(1+bulge*Math.cos(Math.PI*z/h))]):
  [[-h/2,r],[h/2,template==='cone'?0:r]];
 return [revolution({sections})];
}
function drawBox(d,cam,ctx){
 const {params,style,lod,light,view}=ctx,r=58*params.width,h=58*params.height;
 const faces=extrusion([[-r,-r],[r,-r],[r,r],[-r,r]],-h,h);
 for(const face of faces){
  const points=face.points.map(cam.project),p=path(points,true);
  if(view==='wireframe'){d.stroke(p,style.ink,.75);continue;}
  if(dot(face.normal,cam.forward)<=0)continue;
  d.fill(p,style.paper);
  const tone=surfaceTone(cam.normal(face.normal),light),count=Math.ceil((10+tone*55)*style.density/lod);
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  for(let i=1;i<count;i++){const t=i/count;d.stroke(path([mix(points[0],points[1],t),mix(points[3],points[2],t)]),style.ink,style.weight*(.35+tone*.48));}
  if(tone>.65)for(let i=1;i<count/2;i++){const t=i/(count/2);d.stroke(path([mix(points[0],points[3],t),mix(points[1],points[2],t)]),style.ink,style.weight*.45);}
  d.stroke(p,style.ink,style.weight*1.3);
 }
}
export function projected(d,ctx){
 const {template,params,overrides,seed}=ctx,cam=camera(overrides.cameraAzimuth??-125,overrides.cameraElevation??25);
 if(template==='cube'){drawBox(d,cam,ctx);return;}
 const kind=template==='goods-pine_timber'?'log':template==='barrel'||template==='goods-gateway_whiskey'?'barrel':'study';
 const solids=projectedSolids(template,params).sort((a,b)=>cam.depth(a.center)-cam.depth(b.center));
 for(const s of solids)drawSolid(d,s,cam,{...ctx,random:rng(seed+solids.indexOf(s)*101)},kind);
}
