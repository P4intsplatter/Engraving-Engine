// Orthographic world space: Z is up; camera depth increases toward the observer.
const rad=Math.PI/180;
export const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
export const add=(a,b)=>a.map((x,i)=>x+b[i]);
export const mul=(a,s)=>a.map(x=>x*s);
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const unit=a=>mul(a,1/Math.hypot(...a));
export function camera(azimuth=-125,elevation=25){
 const a=azimuth*rad,e=elevation*rad,forward=[Math.cos(a)*Math.cos(e),Math.sin(a)*Math.cos(e),Math.sin(e)];
 const right=[-Math.sin(a),Math.cos(a),0],up=cross(forward,right);
 return {forward,right,up,project:p=>[128+dot(p,right),128-dot(p,up)],depth:p=>dot(p,forward),
  normal:n=>[dot(n,right),-dot(n,up),dot(n,forward)]};
}
// All end faces, bands, grain, and edges are sampled from this single surface.
export function revolution({center=[0,0,0],axis=[0,0,1],sections}){
 axis=unit(axis);const u=unit(cross(Math.abs(axis[2])>.9?[0,1,0]:[0,0,1],axis)),v=cross(axis,u);
 const radial=a=>add(mul(u,Math.cos(a)),mul(v,Math.sin(a)));
 const at=(z,r,a)=>add(add(center,mul(axis,z)),mul(radial(a),r));
 const radius=z=>{
  let i=sections.findIndex(s=>s[0]>=z);i=Math.max(1,i<0?sections.length-1:i)-1;
  const [z0,r0]=sections[i],[z1,r1]=sections[i+1];return r0+(r1-r0)*(z-z0)/(z1-z0);
 };
 return {center,axis,sections,radial,at,radius,point:(z,a)=>at(z,radius(z),a)};
}
export const ring=(solid,z,r=solid.radius(z),n=96)=>Array.from({length:n},(_,i)=>solid.at(z,r,i*2*Math.PI/n));
export function visibleInterval(solid,cam,slope=0){
 const a=dot(solid.radial(0),cam.forward),b=dot(solid.radial(Math.PI/2),cam.forward),m=Math.hypot(a,b);
 const threshold=slope*dot(solid.axis,cam.forward),mid=Math.atan2(b,a);
 if(m<1e-9)return threshold<0?[mid-Math.PI,mid+Math.PI]:null;
 if(threshold>=m)return null;
 const half=threshold<=-m?Math.PI:Math.acos(threshold/m);
 return [mid-half,mid+half];
}
export function visibleAt(solid,cam,z,a){
 const ss=solid.sections;let i=ss.findIndex(s=>s[0]>=z);i=Math.max(1,i<0?ss.length-1:i);
 const slope=(ss[i][1]-ss[i-1][1])/(ss[i][0]-ss[i-1][0]);
 return dot(solid.radial(a),cam.forward)>slope*dot(solid.axis,cam.forward);
}
// Returns projected cap/side geometry with exact shared sampled ring endpoints.
export function revolveMesh(solid,cam,n=96){
 const ss=solid.sections,vertices=ss.map(([z,r])=>ring(solid,z,r,n).map(cam.project));
 const faces=[],edges=new Map();
 function face(ids){
  const points=ids.map(([j,i])=>vertices[j][i]);faces.push(points);
  for(let k=0;k<ids.length;k++){const a=ids[k].join(':'),b=ids[(k+1)%ids.length].join(':'),key=[a,b].sort().join('/');
   if(edges.has(key))edges.delete(key);else edges.set(key,[points[k],points[(k+1)%ids.length]]);}
 }
 for(let j=0;j<ss.length-1;j++){
  const slope=(ss[j+1][1]-ss[j][1])/(ss[j+1][0]-ss[j][0]);
  for(let i=0;i<n;i++){
   const a=(i+.5)*2*Math.PI/n;
   if(dot(solid.radial(a),cam.forward)<=slope*dot(solid.axis,cam.forward))continue;
   const k=(i+1)%n;face([[j,i],[j,k],[j+1,k],[j+1,i]]);
  }
 }
 const caps=[];
 for(const j of [0,ss.length-1])if(dot(solid.axis,cam.forward)*(j===0?-1:1)>1e-8&&ss[j][1]>0) caps.push({z:ss[j][0],radius:ss[j][1],points:vertices[j]});
 return {faces,edges:[...edges.values()],caps,vertices};
}
// Convex polygon extruded along world Z. Input polygon is CCW as viewed from above.
export function extrusion(polygon,z0,z1){
 const bottom=polygon.map(([x,y])=>[x,y,z0]),top=polygon.map(([x,y])=>[x,y,z1]);
 const faces=[bottom.slice().reverse(),top];
 for(let i=0;i<polygon.length;i++){const j=(i+1)%polygon.length;faces.push([bottom[i],bottom[j],top[j],top[i]]);}
 return faces.map(points=>({points,normal:unit(cross(add(points[1],mul(points[0],-1)),add(points[2],mul(points[0],-1))))}));
}
