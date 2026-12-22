// Sprint 2: draw closed, variable-width ink ribbons rather than overlapping constant-width segments.
// A mark's position is independent of tone; tone determines taper and ink width.
// Coordinates are sampled in design space and serialized to portable path commands.
import {rng,deriveSeed} from '../core/random.js';
import {clamp,pt,round} from '../core/commands.js';
import {smooth} from '../core/surfaces.js';
const rad=Math.PI/180;
export function ribbon(points,widths){
  if(points.length<2)return '';
  const left=[],right=[];
  for(let i=0;i<points.length;i++){
    const p=points[i],a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)];
    const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1,r=widths[i]/2;
    left.push(pt(p[0]-dy/len*r,p[1]+dx/len*r));
    right.push(pt(p[0]+dy/len*r,p[1]-dx/len*r));
  }
  return 'M '+left.join(' L ')+' L '+right.reverse().join(' L ')+' Z';
}
export function flowHatch(d,e,id,bounds,tone,opts={}){
  const {style,seed,lod}=e,random=rng(deriveSeed(seed,id));
  const [x0,y0,x1,y1]=bounds,cx=(x0+x1)/2,cy=(y0+y1)/2;
  const a=((opts.angle??0)+style.angle)*rad,cs=Math.cos(a),sn=Math.sin(a);
  const spacing=Math.max(1.65,(opts.spacing??3.2)*lod/style.density);
  const radius=Math.hypot(x1-x0,y1-y0)/2+8;
  const n=Math.ceil(2*radius/(4.5*Math.max(1,lod*.8))),paths=[];
  let count=0;
  for(let v=-radius;v<=radius;v+=spacing){
    const drift=(random()-.5)*spacing*style.irregularity*.8;
    const phase=random()*Math.PI*2,variation=1+(random()-.5)*style.irregularity*.35;
    const points=[],widths=[];
    for(let i=0;i<=n;i++){
      const u=-radius+i*2*radius/n;
      let vv=v+drift+(opts.bend??0)*(u/radius)**2+Math.sin(u*.067+phase)*style.irregularity*.75;
      let p=[cx+u*cs-vv*sn,cy+u*sn+vv*cs];
      if(opts.warp)p=opts.warp(p[0],p[1],v,u,radius);
      // Keep a margin beyond the clip so the renderer, rather than the generator, trims the edges.
      if(p[0]<x0-7||p[0]>x1+7||p[1]<y0-7||p[1]>y1+7){points.push(p);widths.push(0);continue;}
      let t=clamp(tone(...p)*style.contrast);
      if(opts.negative)t=1-t;
      const cutoff=opts.threshold??.045;
      let f=smooth(cutoff,opts.fullTone??.94,t);
      // Eliminate broad white gaps in midtones while preserving truly blank highlights.
      const w=Math.min(spacing*.84,style.weight*(opts.strength??1)*variation*(.05+1.55*f)*Math.max(1,lod*.62));
      points.push(p);widths.push(f<.007?0:w*smooth(0,.1,f));
    }
    // Only contiguous nonzero regions are drawn. Include neighboring zero-width points for tapered caps.
    for(let i=0;i<=n;){
      if(widths[i]<=0){i++;continue;}
      let start=i;while(i<=n&&widths[i]>0)i++;
      let end=i-1;start=Math.max(0,start-1);end=Math.min(n,end+1);
      if(end>start){const path=ribbon(points.slice(start,end+1),widths.slice(start,end+1));if(path){paths.push(path);count++;}}
    }
  }
  if(paths.length){d.fill(paths.join(' '),opts.negative?style.paper:style.ink);d.markCount+=count;}
}
export function flowCross(d,e,id,bounds,tone,opts={}){
  flowHatch(d,e,id+'-primary',bounds,tone,opts);
  flowHatch(d,e,id+'-cross',bounds,tone,{...opts,angle:(opts.angle??0)+66,spacing:(opts.spacing??3.2)*1.33,strength:(opts.strength??1)*.78,threshold:.43,fullTone:1,bend:-(opts.bend??0)*.48,warp:opts.crossWarp??opts.warp});
}
export function fineStipple(d,e,id,bounds,tone,{spacing=3.4,size=.65,threshold=.08}={}){
  const [x0,y0,x1,y1]=bounds,random=rng(deriveSeed(e.seed,id)),points=[];
  const step=Math.max(1.4,spacing*e.lod/Math.sqrt(e.style.density));
  for(let y=y0;y<y1;y+=step)for(let x=x0;x<x1;x+=step){
    const xx=x+random()*step,yy=y+random()*step,t=clamp(tone(xx,yy)*e.style.contrast);
    if(random()<smooth(threshold,.95,t)){
      const rr=size*e.style.weight*(.35+.65*t)*(.7+.6*random())*Math.max(1,e.lod*.56);
      points.push([round(xx),round(yy),round(Math.max(.16,rr))]);
    }
  }
  d.dots(points,e.style.ink);
}
export function tapered(d,e,points,width){
  const widths=points.map((_,i)=>width*e.style.weight*Math.sin(Math.PI*i/(points.length-1)));
  const p=ribbon(points,widths);
  if(p){d.fill(p,e.style.ink);d.markCount++;}
}
