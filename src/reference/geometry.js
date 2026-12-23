export const area=ps=>ps.reduce((a,p,i)=>{const q=ps[(i+1)%ps.length];return a+p[0]*q[1]-p[1]*q[0];},0)/2;
export const bounds=ps=>[Math.min(...ps.map(p=>p[0])),Math.min(...ps.map(p=>p[1])),Math.max(...ps.map(p=>p[0])),Math.max(...ps.map(p=>p[1]))];
const turn=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const on=(a,b,p)=>Math.abs(turn(a,b,p))<1e-7&&p[0]>=Math.min(a[0],b[0])-1e-7&&p[0]<=Math.max(a[0],b[0])+1e-7&&p[1]>=Math.min(a[1],b[1])-1e-7&&p[1]<=Math.max(a[1],b[1])+1e-7;
export function intersects(a,b,c,d){
 const x=turn(a,b,c),y=turn(a,b,d),z=turn(c,d,a),w=turn(c,d,b);
 return (x*y<0&&z*w<0)||on(a,b,c)||on(a,b,d)||on(c,d,a)||on(c,d,b);
}
export function simplePolygon(ps){
 if(Math.abs(area(ps))<2)return false;
 for(let i=0;i<ps.length;i++){
  const a=ps[i],b=ps[(i+1)%ps.length];if(Math.hypot(a[0]-b[0],a[1]-b[1])<.005)return false;
  for(let j=i+2;j<ps.length;j++){if(i===0&&j===ps.length-1)continue;if(intersects(a,b,ps[j],ps[(j+1)%ps.length]))return false;}
 }
 return true;
}
export function inside(p,ps){
 let yes=false;
 for(let i=0,j=ps.length-1;i<ps.length;j=i++){
  const a=ps[i],b=ps[j];if(on(a,b,p))return false;
  if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])yes=!yes;
 }return yes;
}
export function ringsIntersect(a,b){return a.some((p,i)=>b.some((q,j)=>intersects(p,a[(i+1)%a.length],q,b[(j+1)%b.length])));}
export const oriented=(ps,positive)=>((area(ps)>0)===positive?ps:[...ps].reverse());
export function componentPath(c){
 const path=ps=>'M '+ps.map(p=>p.join(' ')).join(' L ')+' Z';
 return [path(oriented(c.points,true)),...c.holes.map(h=>path(oriented(h,false)))].join(' ');
}
export const oval=(cx,cy,rx,ry,n=40)=>Array.from({length:n},(_,i)=>[cx+rx*Math.cos(i*2*Math.PI/n),cy+ry*Math.sin(i*2*Math.PI/n)]);

// One clamped translation for a selection, including all cutouts. Tone fields
// use local component coordinates, so they travel with their geometry.
export function translateComponents(components,dx,dy){
 if(!components.length)return [];
 const [x0,y0,x1,y1]=bounds(components.flatMap(c=>c.points));
 const round=v=>Math.round(v*100)/100;
 dx=round(Math.max(-x0,Math.min(256-x1,dx)));
 dy=round(Math.max(-y0,Math.min(256-y1,dy)));
 const shift=ps=>ps.map(([x,y])=>[round(x+dx),round(y+dy)]);
 return components.map(c=>({...c,points:shift(c.points),holes:c.holes.map(shift)}));
}
