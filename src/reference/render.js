import {Drawing,clamp} from '../core/commands.js';
import {profiles,lightDefaults,validateOptions} from '../core/recipe.js';
import {lightVector,normalize,surfaceTone} from '../core/surfaces.js';
import {flowCross} from '../primitives/flow.js';
import {rng,deriveSeed} from '../core/random.js';
import {componentPath,bounds} from './geometry.js';
import {sampleTone} from './tones.js';
import {validateReferenceRecipe} from './recipe.js';
const settings={wood:[3.2,.75,.13],iron:[2.7,1.0,.09],cloth:[3.1,.82,.18],stone:[3.2,.8,.25],leather:[3.3,.7,.22],skin:[4.2,.46,.12],gold:[3.7,.64,.35],paper:[4.5,.45,.03]};
export function referenceTone(c,light){
 const [x0,y0,x1,y1]=bounds(c.points),cx=(x0+x1)/2,cy=(y0+y1)/2;
 const a=c.angle*Math.PI/180,cs=Math.cos(a),sn=Math.sin(a);
 const local=c.points.map(([x,y])=>[(x-cx)*cs+(y-cy)*sn,-(x-cx)*sn+(y-cy)*cs]);
 const [u0,v0,u1,v1]=bounds(local),uc=(u0+u1)/2,vc=(v0+v1)/2,ur=Math.max(1,(u1-u0)/2),vr=Math.max(1,(v1-v0)/2);
 return (x,y)=>{
  const u=((x-cx)*cs+(y-cy)*sn-uc)/ur,v=(-(x-cx)*sn+(y-cy)*cs-vc)/vr;
  const sign=c.surface==='concave'?-1:1,k=c.surface==='flat'?0:sign*c.depth*1.25;
  const nx=c.surface==='cylinder'?0:clamp(u,-1,1)*k,ny=clamp(v,-1,1)*k;
  const normal=normalize(nx*cs-ny*sn,nx*sn+ny*cs,1);
  return clamp(settings[c.material][2]+.83*surfaceTone(normal,light,{ambient:.14,reflectance:.86}));
 };
}
export function generateReferenceCommands(recipe,options={}){
 const r=validateReferenceRecipe(recipe),o=validateOptions(options),style={...profiles[r.style],...r.overrides};
 const d=new Drawing(),lod=Math.max(1,Math.pow(256/Math.min(o.width,o.height),.56)),light=lightVector(r.overrides.lightAngle??lightDefaults.lightAngle,r.overrides.lightElevation??lightDefaults.lightElevation);
 for(const c of r.components){
  const p=componentPath(c);
  if(o.view==='wireframe'){
   d.stroke(p,style.ink,1);continue;
  }
  if(c.inkOnly){d.stroke(p,style.ink,style.weight*1.35);continue;}
  d.fill(p,style.paper);
  const b=bounds(c.points),tone=referenceTone(c,light),[spacing,strength]=settings[c.material],env={style,seed:r.seed,lod};
  d.group(p,()=>{
   if(c.toneField){
    const random=rng(deriveSeed(r.seed,c.id+'-reference-tone')),step=Math.max(1.6,2.65*lod/Math.sqrt(style.density)),dots=[];
    for(let y=b[1];y<b[3];y+=step)for(let x=b[0];x<b[2];x+=step){
     const xx=x+random()*step,yy=y+random()*step;
     const u=(xx-b[0])/Math.max(1,b[2]-b[0]),v=(yy-b[1])/Math.max(1,b[3]-b[1]),source=sampleTone(c.toneField,u,v),delta=1/c.toneField.size;
     // Accent steep local tonal transitions without segmenting the image into color regions.
     const edge=Math.max(Math.abs(sampleTone(c.toneField,u+delta,v)-sampleTone(c.toneField,u-delta,v)),Math.abs(sampleTone(c.toneField,u,v+delta)-sampleTone(c.toneField,u,v-delta)));
     const t=clamp((Math.pow(source,.85)-.025)*style.contrast+Math.min(.16,edge*.35)+(c.surface==='flat'?0:(tone(xx,yy)-.5)*.25));
     const chance=random();
     if(t>0&&chance<Math.min(1,t*2.4))dots.push([xx,yy,step*(.10+.40*Math.sqrt(t))*clamp(style.weight/.85,.5,1.6)]);
    }
    d.dots(dots,style.ink);
    return;
   }
   if(c.material!=='gold')flowCross(d,env,c.id,b,tone,{angle:c.angle,spacing,strength,bend:c.surface==='flat'?0:(c.surface==='concave'?-1:1)*c.depth*8,threshold:0,fullTone:.95});
   // Stable stipples: point positions do not depend on light.
   if(['gold','stone','cloth','skin'].includes(c.material)){
    const random=rng(deriveSeed(r.seed,c.id+'-dots')),step=Math.max(2,spacing*lod),dots=[];
    for(let y=b[1];y<b[3];y+=step)for(let x=b[0];x<b[2];x+=step){
     const xx=x+random()*step,yy=y+random()*step,t=tone(xx,yy);
     dots.push([xx,yy,style.weight*(.15+(c.material==='gold'?1.05:.52)*t)*Math.max(1,lod*.6)]);
    }
    d.dots(dots,style.ink);
   }
  });
  d.stroke(p,style.ink,style.weight*1.35);
 }
 // Independent exterior strokes are drawn last, never filled or hatched.
 for(const points of r.contours??[])d.stroke(componentPath({points,holes:[]}),style.ink,o.view==='wireframe'?1:style.weight*1.6);
 return {commands:d.commands,markCount:d.markCount,recipe:r,options:o,style};
}
