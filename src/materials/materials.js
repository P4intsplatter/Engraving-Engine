import {flowHatch,flowCross,fineStipple,tapered} from '../primitives/flow.js';
import {rng,deriveSeed} from '../core/random.js';
import {clamp,pt} from '../core/commands.js';
export const materialNames=['wood','iron','cloth','stone','leather','skin'];
const materialSettings={
  wood:{angle:85,spacing:3.1,bend:-10,strength:1.0},
  iron:{angle:79,spacing:2.25,bend:0,strength:1.3},
  cloth:{angle:72,spacing:3.55,bend:-23,strength:.93},
  stone:{angle:37,spacing:3.5,bend:3,strength:.96},
  leather:{angle:52,spacing:3.8,bend:-13,strength:.9},
  skin:{angle:67,spacing:4.6,bend:-22,strength:.46}
};
function grain(d,e,id,bounds,angle,tone,wear){
  const [x0,y0,x1,y1]=bounds,rng0=rng(deriveSeed(e.seed,id+'-grain'));
  const a=angle*Math.PI/180,cs=Math.cos(a),sn=Math.sin(a);
  const paths=[];
  for(let i=0;i<Math.round((x1-x0)*(y1-y0)/310*(.7+wear));i++){
    const x=x0+rng0()*(x1-x0),y=y0+rng0()*(y1-y0);
    const len=8+rng0()*27,bend=(rng0()-.5)*2.8;
    if(rng0()<.45+tone(x,y)*.4){
      paths.push('M '+pt(x,y)+' Q '+pt(x+cs*len*.45-sn*bend,y+sn*len*.45+cs*bend)+' '+pt(x+len*cs,y+len*sn));
    }
  }
  if(paths.length)d.stroke(paths.join(' '),e.style.ink,.44*e.style.weight,paths.length);
}
export function material(d,e,id,name,bounds,tone,options={}){
  const settings={...materialSettings[name],...options};
  const baseTone=tone;
  if(name==='stone')tone=(x,y)=>clamp(baseTone(x,y)+.12*Math.sin(x*.14+y*.24)*Math.cos(y*.18-x*.11)+.055);
  const {style}=e;
  if(name==='skin'){
    flowHatch(d,e,id,bounds,tone,{...settings,threshold:.32});
    fineStipple(d,e,id+'-skin',bounds,tone,{spacing:2.05,size:.76,threshold:.04});
  }else if(name==='iron'){
    // The dark bands carry narrow unmarked highlights; a second hatch is only present in deep shadow.
    flowCross(d,e,id,bounds,tone,{...settings,fullTone:.81,threshold:.06});
  }else{
    flowCross(d,e,id,bounds,tone,settings);
    if(name==='wood')grain(d,e,id,bounds,settings.angle,tone,e.wear);
    if(name==='cloth'){
      fineStipple(d,e,id+'-weave',bounds,(x,y)=>clamp(tone(x,y)*.78+.13),{spacing:2.5,size:.52,threshold:.03});
      if(e.lod<=1.45){
        const [x0,y0,x1,y1]=bounds,rand=rng(deriveSeed(e.seed,id+'-threads')),marks=[];
        for(let y=y0;y<y1;y+=5)for(let x=x0;x<x1;x+=5){
          if(rand()>.30+.45*tone(x,y))continue;
          const xx=x+rand()*2,yy=y+rand()*2;
          marks.push('M '+pt(xx,yy)+' l '+pt(1.8,.3)+' M '+pt(xx+2.4,yy+1.2)+' l '+pt(.3,1.8));
        }
        if(marks.length)d.stroke(marks.join(' '),style.ink,.36*style.weight,marks.length);
      }
      if(e.lod<=1.1)flowHatch(d,e,id+'-weft',bounds,tone,{...settings,angle:settings.angle+90,spacing:5.1,strength:.36,threshold:.28});
    }
    if(name==='leather'){
      fineStipple(d,e,id+'-pores',bounds,(x,y)=>clamp(.24+tone(x,y)*.76),{spacing:2.35,size:.79,threshold:.025});
      const [x0,y0,x1,y1]=bounds,r=rng(deriveSeed(e.seed,id+'-pebble')),marks=[];
      if(e.lod<=1.45)for(let y=y0;y<y1;y+=6)for(let x=x0;x<x1;x+=6){
        const xx=x+r()*4,yy=y+r()*4;
        if(r()<.30+.52*tone(xx,yy))marks.push('M '+pt(xx,yy)+' q '+pt(1.3,-1.6)+' '+pt(2.5,.3));
      }
      if(marks.length)d.stroke(marks.join(' '),style.ink,.42*style.weight,marks.length);
    }
    if(name==='stone'){
      fineStipple(d,e,id+'-grain',bounds,tone,{spacing:2.45,size:.85,threshold:.025});
      const [x0,y0,x1,y1]=bounds,r=rng(deriveSeed(e.seed,id+'-chips')),marks=[];
      for(let i=0;i<Math.round((x1-x0)*(y1-y0)/215);i++){const x=x0+r()*(x1-x0),y=y0+r()*(y1-y0);if(r()<.24+.7*tone(x,y)){const dx=2+r()*5;marks.push('M '+pt(x,y)+' l '+pt(dx,-dx*.6)+' l '+pt(dx*.4,dx*.9));}}
      if(marks.length)d.stroke(marks.join(' '),style.ink,.55*style.weight,marks.length);
    }
  }
  if(e.style.weight>1.35&&name!=='skin'){
    // Wider light incisions in deep ink for the woodcut profile.
    const dark=(x,y)=>1-clamp((tone(x,y)-.77)*2.9);
    flowHatch(d,e,id+'-cut',bounds,dark,{...settings,angle:settings.angle+19,spacing:7.5,strength:.65,threshold:.08,negative:true});
  }
}
export function surfaceRegion(d,e,id,path,bounds,tone,name,options={}){
  d.fill(path,e.style.paper);
  d.group(path,()=>{material(d,e,id,name,bounds,tone,options);if(options.detail)options.detail();});
  if(options.outline!==false)d.stroke(path,e.style.ink,(options.outlineWidth??1)*e.style.weight);
}
export {tapered};
