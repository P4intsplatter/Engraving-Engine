// Geometry is inherited from version 3; only the engraving process changes.
import {revolveMesh,ring,mul,dot} from '../core/geometry.js';
import {clamp,pt} from '../core/commands.js';
import {smooth} from '../core/surfaces.js';
import {ribbon} from '../primitives/flow.js';
import {surfaceField,surfaceRibbons,toneAt,sample,TAU,projectedPitch} from '../primitives/surface-engraving.js';
const path=(points,close=false)=>points.length?'M '+points.map(p=>pt(...p)).join(' L ')+(close?' Z':''):'';
export function engraveBarrel(d,s,cam,ctx,{outline,band}){
 const {style,lod,light}=ctx,ink=style.ink,paper=style.paper,w=style.weight;
 const mesh=revolveMesh(s,cam),mask=outline(mesh),lo=s.sections[0][0],hi=s.sections.at(-1)[0],span=hi-lo;
 const tone=(z,a)=>toneAt(s,cam,light,z,a,style.contrast);
 const scale=Math.max(1,lod*.64),field=surfaceField(s,ctx);
 const limit=(z,a,step,width,fraction)=>Math.min(width,Math.max(.045,projectedPitch(s,cam,z,a,step)*fraction));
 if(mask){
  d.fill(mask,paper);
  d.group(mask,()=>{
   // Every meridian spans the entire wood surface. Lighting changes widths,
   // never the RNG stream or endpoints; hoops cover beneath their edges.
   surfaceRibbons(d,s,cam,field.primary,ink,(z,a,m)=>limit(z,a,TAU/field.primary.length,w*scale*m.variation*(.13+.76*tone(z,a)**1.3),.76));
   surfaceRibbons(d,s,cam,field.cross,ink,(z,a,m)=>w*scale*m.variation*.48*smooth(.36,.94,tone(z,a)));
   surfaceRibbons(d,s,cam,field.grain,ink,(z,a,m)=>w*scale*.68*m.variation*(.25+.75*tone(z,a))*Math.sin(Math.PI*clamp((z-m.uv[0][0])/(m.uv.at(-1)[0]-m.uv[0][0]))));
   surfaceRibbons(d,s,cam,field.seams,ink,(z,a)=>w*scale*(.4+.39*tone(z,a)));
   // Hoops use a continuous base with fine, light-dependent ink hatching,
   // not unconditional white strokes cutting through solid black.
   for(const p of [.055,.27,.73,.945]){
    const a=lo+span*(p-.025),b=lo+span*(p+.025),bm=outline(revolveMesh(band(s,a,b),cam));
    if(!bm)continue;
    d.fill(bm,paper);
    d.group(bm,()=>{
     const count=Math.max(48,Math.round(142*style.density/lod));
     const marks=Array.from({length:count},(_,i)=>({uv:sample(a,b,6).map(z=>[z,i*TAU/count])}));
     surfaceRibbons(d,s,cam,marks,ink,(z,t)=>limit(z,t,TAU/count,w*scale*(.42+.95*tone(z,t)),.88));
     const borders=[.15,.85].map(f=>({uv:sample(0,TAU,112).map(t=>[a+(b-a)*f,t])}));
     surfaceRibbons(d,s,cam,borders,ink,(z,t)=>w*scale*(.42+.48*tone(z,t)));
    });
    d.stroke(bm,ink,w*.95);
   }
  });
  d.stroke(mask,ink,w*1.38);
 }
 // Cap has a physically distinct normal. The board joints remain fixed;
 // a fine, continuous hatch responds to cap illumination independently.
 for(const cap of mesh.caps){
  const outer=path(cap.points,true),normal=cam.normal(mul(s.axis,cap.z===lo?-1:1));
  const cosine=dot(normal,light),t=clamp((.88-.83*.5*(cosine+Math.sqrt(cosine*cosine+.035)))*style.contrast);
  d.fill(outer,paper);
  d.group(outer,()=>{
   const count=Math.max(8,Math.round(47*style.density/lod));
   for(let i=1;i<count;i++){
    const x=(2*i/count-1)*cap.radius,theta=Math.acos(x/cap.radius),points=[cam.project(s.at(cap.z,cap.radius,theta)),cam.project(s.at(cap.z,cap.radius,-theta))];
    d.stroke(path(points),ink,w*scale*(.12+.69*t));
   }
   for(let i=1;i<6;i++){
    const theta=Math.acos(2*i/6-1);
    d.stroke(path([cam.project(s.at(cap.z,cap.radius,theta)),cam.project(s.at(cap.z,cap.radius,-theta))]),ink,w*(.78+.32*t));
   }
   // Secondary lines taper toward the rim; shadows develop gradually.
   const crossCount=Math.max(6,Math.round(30*style.density/lod));
   for(let i=1;i<crossCount;i++){
    const y=(2*i/crossCount-1)*cap.radius,theta=Math.acos(y/cap.radius);
    const a=cam.project(s.at(cap.z,cap.radius,Math.PI/2+theta)),b=cam.project(s.at(cap.z,cap.radius,Math.PI/2-theta));
    const width=w*scale*.55*smooth(.4,.95,t);
    if(width>.002){const mid=a.map((v,j)=>(v+b[j])/2);d.fill(ribbon([a,mid,b],[0,width,0]),ink);d.markCount++;}
   }
   d.stroke(path(ring(s,cap.z,cap.radius*.94).map(cam.project),true),ink,w*1.15);
  });
  d.stroke(outer,ink,w*1.55);
 }
}
