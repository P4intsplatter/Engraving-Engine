// Surface normals use screen-space x/y (positive y is down) and positive z toward the viewer.
import {clamp} from './commands.js';
const rad=Math.PI/180;
export function lightVector(angle=-135,elevation=48){
  return [Math.cos(angle*rad)*Math.cos(elevation*rad),Math.sin(angle*rad)*Math.cos(elevation*rad),Math.sin(elevation*rad)];
}
export function normalize(x,y,z){const n=Math.hypot(x,y,z)||1;return [x/n,y/n,z/n];}
export function surfaceTone(n,light,{ambient=.08,reflectance=.90,curvature=0}={}){
  const l=clamp(n[0]*light[0]+n[1]*light[1]+n[2]*light[2]);
  return clamp(1-ambient-reflectance*l+curvature);
}
export function sphereNormal(x,y,cx,cy,rx,ry=rx){
  const nx=(x-cx)/rx,ny=(y-cy)/ry;
  return normalize(nx,ny,Math.sqrt(Math.max(0,1-nx*nx-ny*ny)));
}
export function cylinderNormal(x,cx,radius){const nx=clamp((x-cx)/radius,-1,1);return [nx,0,Math.sqrt(Math.max(0,1-nx*nx))];}
export function turnNormal(n,bendX,bendY){return normalize(n[0]+bendX,n[1]+bendY,n[2]);}
export const smooth=(lo,hi,x)=>{const t=clamp((x-lo)/(hi-lo));return t*t*(3-2*t);};
