import {rng,deriveSeed} from '../core/random.js';
import {clamp,pt,round} from '../core/commands.js';
// Each hatch line follows a quadratic bend; tone controls local weight and whether a segment is present.
// Quantize widths and batch paths so dense hatching requires few Canvas draw calls.
export function hatch(d,env,id,bounds,tone,{angle=0,bend=0,spacing=3.5,strength=1,threshold=0.03,negative=false}={}){
  const {style,seed,lod}=env,random=rng(deriveSeed(seed,id));
  const [x0,y0,x1,y1]=bounds, cx=(x0+x1)/2,cy=(y0+y1)/2;
  const radius=Math.hypot(x1-x0,y1-y0)/2+10;
  const a=(angle+style.angle)*Math.PI/180, cs=Math.cos(a),sn=Math.sin(a);
  const step=Math.max(1.35,spacing/style.density*lod);
  const buckets=new Map();
  const pos=(u,v)=>[cx+u*cs-(v+bend*(u/radius)**2)*sn,cy+u*sn+(v+bend*(u/radius)**2)*cs];
  for(let v=-radius;v<radius;v+=step){
    const vv=v+(random()-.5)*style.irregularity*step*.65;
    const phase=random();
    const n=Math.ceil(2*radius/9);
    for(let i=0;i<n;i++){
      const u=-radius+i*2*radius/n, end=-radius+(i+1)*2*radius/n;
      const p=pos(u,vv), q=pos(end,vv), mid=pos((u+end)/2,vv);
      if(mid[0]<x0-14||mid[0]>x1+14||mid[1]<y0-14||mid[1]>y1+14)continue;
      let t=clamp(tone(mid[0],mid[1])*style.contrast);
      if(negative)t=1-t;
      if(t<=threshold)continue;
      const norm=clamp((t-threshold)/(1-threshold));
      if(norm<.12&&phase>.55+norm*3)continue;
      const width=Math.max(.15, Math.min(step*.76,style.weight*strength*(.17+norm*1.55)*(1+(random()-.5)*style.irregularity*.3)));
      const w=Math.max(.15,Math.round(width*12)/12);
      let entry=buckets.get(w);if(!entry)buckets.set(w,entry={segments:[],n:0});
      entry.segments.push('M '+pt(...p)+' Q '+pt(...mid)+' '+pt(...q));entry.n++;
    }
  }
  for(const [w,b] of buckets)d.stroke(b.segments.join(' '),negative?style.paper:style.ink,w,b.n);
}
export function crossHatch(d,env,id,bounds,tone,options={}){
  hatch(d,env,id+'-a',bounds,tone,options);
  hatch(d,env,id+'-b',bounds,tone,{...options,angle:(options.angle??0)+68,spacing:(options.spacing??3.5)*1.25,strength:(options.strength??1)*.7,threshold:.35});
}
export function stipple(d,env,id,bounds,tone,{density=.11,size=.65}={}){
  const {style,seed,lod}=env,random=rng(deriveSeed(seed,id));const [x0,y0,x1,y1]=bounds;
  const step=Math.max(2,Math.sqrt(1/(density*style.density))*lod);
  const points=[];
  for(let y=y0;y<y1;y+=step)for(let x=x0;x<x1;x+=step){
    const xx=x+random()*step,yy=y+random()*step,t=clamp(tone(xx,yy)*style.contrast);
    if(random()<t) points.push([round(xx),round(yy),round(Math.max(.15,size*style.weight*(.3+.7*t)*(.75+.5*random())))]);
  }
  d.dots(points,style.ink);
}
export function taperedStroke(d,env,points,width){
  for(let i=0;i<points.length-1;i++){const t=(i+.5)/(points.length-1); d.stroke('M '+pt(...points[i])+' L '+pt(...points[i+1]),env.style.ink,Math.max(.15,width*env.style.weight*Math.sin(Math.PI*t)));}
}
export function region(d,env,id,path,bounds,tone,options={}){
  d.fill(path,env.style.paper);
  d.group(path,()=>{
    (options.cross?crossHatch:hatch)(d,env,id,bounds,tone,options);
    if(options.dots)stipple(d,env,id+'-dots',bounds,tone,{density:.12,size:.65});
    if(options.detail) options.detail();
  });
  if(options.outline!==false)d.stroke(path,env.style.ink,(options.outlineWidth??1.1)*env.style.weight);
}
