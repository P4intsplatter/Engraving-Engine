// Convex solid components. All planes, attachment locations and surface marks
// share physical coordinates; the assembly is projected only when rendered.
import {add,mul,cross,unit,dot} from './geometry.js';
export function convexFaces(vertices,indices){
 const center=vertices.reduce((a,p)=>add(a,mul(p,1/vertices.length)),[0,0,0]);
 return indices.map((ids,index)=>{
  let points=ids.map(i=>vertices[i]),normal=unit(cross(add(points[1],mul(points[0],-1)),add(points[2],mul(points[0],-1))));
  if(dot(normal,add(points[0],mul(center,-1)))<0){points=points.slice().reverse();normal=mul(normal,-1);}
  return {index,points,normal};
 });
}
export function prism({id,center=[0,0,0],length,width,height,taper=1,angle=0,tilt=0,material='wood',detail='',tip=1}){
 const c=Math.cos(angle),s=Math.sin(angle),ct=Math.cos(tilt),st=Math.sin(tilt),local=([x,y,z])=>{const xx=x*ct-z*st,zz=x*st+z*ct;return add(center,[xx*c-y*s,xx*s+y*c,zz]);};
 const l=length/2,w=width/2,h=height/2;
 const vertices=[[-l,-w,-h],[l,-w*tip,-h],[l,w*tip,-h],[-l,w,-h],[-l*taper,-w*taper,h],[l*taper,-w*taper*tip,h],[l*taper,w*taper*tip,h],[-l*taper,w*taper,h]].map(local);
 const faces=convexFaces(vertices,[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]]);
 return {kind:'mesh',id,center,vertices,faces,material,detail};
}
// Small convex hull of irregular, seeded stone vertices. The hull test
// excludes interior facets; unlike regular octahedra, every silhouette differs.
export function stone({id,center,rx,ry,rz,random,material}){
 const vertices=[];
 for(const z of [-.62,.08,.66])for(let i=0;i<5;i++){
  const a=i*Math.PI*2/5+(random()-.5)*.46;
  const r=(z===.08?1:.66)*(.77+random()*.3);
  vertices.push(add(center,[rx*r*Math.cos(a),ry*r*Math.sin(a),rz*(z+(random()-.5)*.21)]));
 }
 const indices=[];
 for(let i=0;i<vertices.length-2;i++)for(let j=i+1;j<vertices.length-1;j++)for(let k=j+1;k<vertices.length;k++){
  const n=cross(add(vertices[j],mul(vertices[i],-1)),add(vertices[k],mul(vertices[i],-1)));
  let pos=false,neg=false;
  for(let q=0;q<vertices.length;q++){if(q===i||q===j||q===k)continue;const x=dot(n,add(vertices[q],mul(vertices[i],-1)));if(x>1e-5)pos=true;if(x< -1e-5)neg=true;if(pos&&neg)break;}
  if(!(pos&&neg))indices.push([i,j,k]);
 }
 return {kind:'mesh',id,center,vertices,faces:convexFaces(vertices,indices),material};
}
export const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
export function facePoint(points,u,v){
 if(points.length===3)return mix(mix(points[0],points[1],u),points[2],v);
 return mix(mix(points[0],points[1],u),mix(points[3],points[2],u),v);
}
