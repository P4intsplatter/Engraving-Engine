import {ellipse,clamp} from '../core/commands.js';
import {sphereNormal,cylinderNormal,surfaceTone,normalize} from '../core/surfaces.js';
import {surfaceRegion,materialNames} from '../materials/materials.js';
import {flowCross,flowHatch} from '../primitives/flow.js';
const studyTone=(n,e,ambient=.16)=>surfaceTone(n,e.light,{ambient,reflectance:.9});
function castShadow(d,e){
 const path=ellipse(134,210,88,14);
 d.group(path,()=>flowHatch(d,e,'shadow',[44,196,222,224],(x,y)=>clamp(1-((x-134)/88)**2-((y-210)/14)**2)*.42,{angle:-15,spacing:3.3,strength:.7}));
}
function materialStudy(name){
 return (d,e)=>{
   castShadow(d,e);
   const body='M 49 59 C 49 31 207 31 207 59 L 207 191 C 207 224 49 224 49 191 Z';
   const b=[48,32,208,219];
   const tone=(x,y)=>{
     const n=cylinderNormal(x,128,79);
     let t=studyTone(n,e,.13);
     if(name==='iron')t=clamp(t+.21-.67*Math.exp(-((n[0]-e.light[0]*.65)**2)/.032));
     return t;
   };
   surfaceRegion(d,e,'material-'+name,body,b,tone,name,{angle:name==='wood'?90:75,warp:(x,y)=>[x,y+7*clamp(1-((x-128)/80)**2)],outlineWidth:.9});
   const top=ellipse(128,59,79,24);
   surfaceRegion(d,e,'material-top-'+name,top,[49,35,207,83],(x,y)=>studyTone(normalize(0,-.86,.5),e,.18)+.06*((y-59)/24),name,{angle:17,bend:0,outlineWidth:.9});
 }
}
function cube(d,e){
 castShadow(d,e);
 const faces=[
 ['M 39 77 L 122 114 L 122 218 L 39 180 Z',[39,77,122,218],normalize(-.55,.07,.83),25],
 ['M 122 114 L 220 69 L 220 172 L 122 218 Z',[122,69,220,218],normalize(.6,.07,.8),-26],
 ['M 39 77 L 137 31 L 220 69 L 122 114 Z',[39,31,220,114],normalize(0,-.85,.52),-22]
 ];
 for(const [i,[p,b,n,angle]] of faces.entries()){
  d.fill(p,e.style.paper);d.group(p,()=>flowCross(d,e,'cube-'+i,b,()=>studyTone(n,e,.12),{angle,spacing:3.0}));d.stroke(p,e.style.ink,.9*e.style.weight);
 }
}
function cylinder(d,e){
 castShadow(d,e);
 const side='M 57 57 L 199 57 L 199 191 C 199 222 57 222 57 191 Z', b=[57,57,199,215];
 const t=(x,y)=>studyTone(cylinderNormal(x,128,71),e,.13);
 d.fill(side,e.style.paper);d.group(side,()=>flowCross(d,e,'cylinder',b,t,{angle:87,spacing:2.9}));d.stroke(side,e.style.ink,.9*e.style.weight);
 const top=ellipse(128,57,71,22);d.fill(top,e.style.paper);d.group(top,()=>flowHatch(d,e,'cylinder-top',[57,35,199,79],()=>studyTone(normalize(0,-.86,.5),e,.18),{angle:-12,spacing:3.1}));d.stroke(top,e.style.ink,.9*e.style.weight);
}
function cone(d,e){
 castShadow(d,e);const path='M 128 27 L 43 188 C 43 225 213 225 213 188 Z',b=[43,27,213,216];
 const radius=y=>Math.max(3,85*(y-27)/(188-27));
 const t=(x,y)=>{const n=cylinderNormal(x,128,radius(y));return studyTone(normalize(n[0],-.43,n[2]),e,.13);};
 d.fill(path,e.style.paper);
 d.group(path,()=>flowCross(d,e,'cone',b,t,{angle:90,spacing:3.0,warp:(x,y)=>[128+(x-128)*Math.max(.06,clamp((y-27)/160)),y],crossWarp:(x,y)=>[x,y]}));
 d.stroke(path,e.style.ink,.9*e.style.weight);
}
function toneStrip(d,e){
 for(let i=0;i<5;i++){
  const x=25+i*42,p=`M ${x} 75 h 38 v 105 h -38 Z`;
  d.fill(p,e.style.paper);d.group(p,()=>flowCross(d,e,'tone-'+i,[x,75,x+38,180],()=>[0,.22,.43,.62,.96][i],{angle:64,spacing:2.8}));
  d.stroke(p,e.style.ink,.65*e.style.weight);
 }
}
export const studies={cube,cylinder,cone,'tone-strip':toneStrip,...Object.fromEntries(materialNames.map(name=>['study-'+name,materialStudy(name)]))};
