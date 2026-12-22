import {ellipse,clamp,pt} from '../core/commands.js';
import {rng,deriveSeed} from '../core/random.js';
import {flowHatch,flowCross,fineStipple,tapered} from '../primitives/flow.js';
import {surfaceRegion,material} from '../materials/materials.js';
import {sphereNormal,cylinderNormal,surfaceTone,normalize,turnNormal} from '../core/surfaces.js';
const hatch=flowHatch,stipple=fineStipple,taperedStroke=tapered;
function region(d,e,id,path,bounds,tone,options={}) {
  const type=id.startsWith('band-')?'iron': ['cloth','neck','tie','patch'].includes(id)?'cloth':'wood';
  surfaceRegion(d,e,id,path,bounds,tone,type,options);
}
const sq=n=>n*n;
const ink=(d,e,path,w=.8)=>d.stroke(path,e.style.ink,w*e.style.weight);
const light=(d,e,path,w=.8)=>d.stroke(path,e.style.paper,w);
function shadow(d,e,bounds=[34,203,222,228]){
  const [x0,y0,x1,y1]=bounds;const cx=(x0+x1)/2-e.light[0]*12, cy=(y0+y1)/2,rx=(x1-x0)/2,ry=(y1-y0)/2;
  const tone=(x,y)=>Math.max(0,1-sq((x-cx)/rx)-sq((y-cy)/ry))*.52;
  d.group(ellipse(cx,cy,rx,ry),()=>{hatch(d,e,'ground',[cx-rx,cy-ry,cx+rx,cy+ry],tone,{angle:-13,spacing:3.1,strength:.65});stipple(d,e,'ground-dots',[cx-rx,cy-ry,cx+rx,cy+ry],tone,{spacing:4.1,size:.45});});
}
function sphere(d,e){
  shadow(d,e,[32,201,235,229]);
  const p=ellipse(125,118,89,89),b=[35,29,215,208];
  const tone=(x,y)=>surfaceTone(sphereNormal(x,y,125,118,89),e.light,{ambient:.09,reflectance:.94,curvature:-.025});
  // Meridional curvature: vertical marks bow away from the central axis.
  const warp=(x,y)=>{const dy=(y-118)/89;return [125+(x-125)*(1-.28*clamp(dy*dy)),y];};
  d.fill(p,e.style.paper);
  d.group(p,()=>{
    flowCross(d,e,'sphere',b,tone,{angle:78,spacing:2.8,bend:-8,warp,strength:.96,threshold:.06});
    fineStipple(d,e,'sphere-dots',b,tone,{spacing:3.5,size:.53,threshold:.14});
  });
  d.stroke(p,e.style.ink,.65*e.style.weight);
}
function barrel(d,e){
  shadow(d,e,[31,204,224,228]);
  const body='M 72 48 C 57 76 49 121 54 154 C 57 179 64 195 76 207 Q 128 228 180 207 C 194 191 200 162 202 139 C 205 99 194 67 184 48 Z';
  const b=[49,45,205,219];const tone=(x,y)=>surfaceTone(cylinderNormal(x,128,77),e.light,{ambient:.18,reflectance:.82,curvature:.105*sq((y-125)/98)});
  const random=rng(deriveSeed(e.seed,'wood-knot'));
  region(d,e,'body',body,b,tone,{angle:90,bend:0,spacing:3.3,warp:(x,y)=>[128+(x-128)*(1-.23*clamp(sq((y-126)/86))),y],detail:()=>{
    for(let i=0;i<11;i++){
      const x=71+i*11.4,m=x+(i-5)*4.0;
      const rnd=rng(deriveSeed(e.seed,'stave-'+i));
      ink(d,e,`M ${x} 48 Q ${m} 123 ${x+4} 210`,i%3===0?1.15:.75);
      light(d,e,`M ${x+1.5} 51 Q ${m+1.5} 123 ${x+5.5} 209`,.55);
      for(let j=0;j<2+Math.round(e.wear*6);j++){
        const y=58+rnd()*118,dx=(rnd()-.5)*5;
        ink(d,e,`M ${x+dx+4} ${y} q ${(i-5)*.8+dx} 12 ${dx*.6} ${19+rnd()*16}`,.45+rnd()*.25);
      }
    }
    const knotX=91+random()*20,knotY=119+random()*42;
    ink(d,e,ellipse(knotX,knotY,1.6,4.6),.7);
    for(let i=1;i<=3;i++) {
      ink(d,e,`M ${knotX} ${knotY-8-4*i} q ${-3*i} ${8+4*i} 0 ${16+8*i} M ${knotX+1} ${knotY-8-4*i} q ${3*i} ${8+4*i} 0 ${16+8*i}`,.45);
    }
  }});
  for(const [y,left,right] of [[66,64,192],[94,56,200],[173,58,197],[197,68,188]]){
    const top=`M ${left} ${y} Q 128 ${y+17} ${right} ${y}`;
    const band=top+` L ${right-1} ${y+8} Q 128 ${y+26} ${left+1} ${y+8} Z`;
    region(d,e,'band-'+y,band,[left,y,right,y+25],(x,yy)=>{const nx=cylinderNormal(x,128,77);const lit=surfaceTone(nx,e.light,{ambient:.025,reflectance:.76});const spec=Math.exp(-sq((nx[0]-e.light[0]*.65)/.19));return clamp(lit+.25-.63*spec+.18*(yy-y)/25);},{angle:76,spacing:1.8,strength:1.25,cross:true,outlineWidth:1.1});
    light(d,e,`M ${left+4} ${y+2} Q 128 ${y+19} ${right-3} ${y+2}`,.7);
    for(const x of [left+11,right-13]){const t=(x-left)/(right-left),yy=y+17*2*t*(1-t)+4;d.fill(ellipse(x,yy,1.6,1.6),e.style.ink);light(d,e,`M ${x-.5} ${yy-.7} l .7 -.2`,.65);}
  }
  const rim=ellipse(128,48,57,19);
  region(d,e,'rim',rim,[70,28,186,68],(x,y)=>clamp(surfaceTone(normalize(0,-.48,.87),e.light,{ambient:.1,reflectance:.72})+.14*(y-29)/40),{angle:35,spacing:2.3,cross:true,outlineWidth:1.25});
  const lid=ellipse(128,47,50,14);
  region(d,e,'lid',lid,[78,32,178,62],(x,y)=>clamp(surfaceTone(normalize(0,-.86,.5),e.light,{ambient:.22,reflectance:.91})+.10*(y-32)/30),{angle:18,spacing:2.8,detail:()=>{
    for(let x=85;x<180;x+=15)ink(d,e,`M ${x-7} 30 L ${x+25} 64`,.85);
    ink(d,e,ellipse(145,45,3.2,2),.9);
  }});
  ink(d,e,'M 72 59 Q 128 82 184 59',1);
}
function crate(d,e){
  shadow(d,e,[18,198,242,229]);
  const front='M 34 83 L 124 122 L 124 215 L 34 176 Z';
  const side='M 124 122 L 221 74 L 221 167 L 124 215 Z';
  const top='M 34 83 L 127 39 L 221 74 L 124 122 Z';
  
  function face(id,path,bounds,tone,angle){
    const r=rng(deriveSeed(e.seed,'crate-grain-'+id));
    region(d,e,id,path,bounds,tone,{angle,spacing:3.4,detail:()=>{
      const [x0,y0,x1,y1]=bounds, slope=Math.tan(angle*Math.PI/180);
      for(let j=0;j<12+Math.round(e.wear*35);j++){const x=x0+r()*(x1-x0),y=y0+r()*(y1-y0),len=9+r()*38;ink(d,e,`M ${x} ${y} q ${len*.45} ${len*.45*slope+(r()-.5)*4} ${len} ${len*slope}`,.34+r()*.24);}
    }});
  }
  face('front',front,[34,82,124,215],(x,y)=>surfaceTone(normalize(-.54,.14,.83),e.light,{ambient:.16,reflectance:.87,curvature:.10*(y-82)/133}),23);
  face('side',side,[124,74,221,215],(x,y)=>surfaceTone(normalize(.76,.16,.63),e.light,{ambient:.11,reflectance:.84,curvature:.12*(y-74)/141}),-27);
  face('top',top,[34,39,221,122],(x,y)=>surfaceTone(normalize(0,-.86,.48),e.light,{ambient:.22,reflectance:.91,curvature:.05*(x-34)/187}),22);
  for(let i=1;i<5;i++){
    const off=i*18.6; ink(d,e,`M 34 ${83+off} l 90 39`,.9);light(d,e,`M 34 ${84+off} l 90 39`,.7);
    ink(d,e,`M 124 ${122+off} l 97 -48`,.85);light(d,e,`M 124 ${123+off} l 97 -48`,.5);
    const t=i/5;ink(d,e,`M ${34+93*t} ${83-44*t} L ${124+97*t} ${122-48*t}`,.8);
  }
  function brace(id,p,b,tone,angle){region(d,e,id,p,b,tone,{angle,spacing:3.2,outlineWidth:1});}
  brace('leftbatten','M 34 83 L 45 88 L 45 181 L 34 176 Z',[34,83,45,181],()=>.35,90);
  brace('middlebatten','M 112 117 L 124 122 L 124 215 L 112 210 Z',[112,117,124,215],()=>.33,90);
  brace('rightbatten','M 209 80 L 221 74 L 221 167 L 209 173 Z',[209,74,221,173],()=>.57,90);
  brace('front-diagonal','M 45 165 L 112 127 L 112 139 L 45 177 Z',[45,127,112,177],()=>.3,-30);
  brace('side-diagonal','M 124 197 L 209 85 L 209 98 L 124 209 Z',[124,85,209,209],()=>.54,-53);
  for(const [x,y] of [[39,94],[39,171],[118,128],[118,204],[215,87],[215,158],[51,169],[106,136],[130,199],[202,102]]){
    d.fill(ellipse(x,y,1.5,1.5),e.style.ink);light(d,e,`M ${x-.5} ${y-.7} l .6 -.25`,.55);
  }
  ink(d,e,'M 34 83 L 124 122 L 221 74',1.35);
}
function sack(d,e){
  shadow(d,e,[30,204,225,229]);
  const body='M 103 65 C 94 82 71 96 55 117 C 38 139 35 174 44 198 C 55 220 96 224 129 220 C 160 225 201 212 208 190 C 219 165 199 128 181 109 C 165 92 149 82 146 65 Z';
  const folds=[ [79,108,15,.32],[160,143,16,.25],[187,167,13,.38],[65,180,14,.28] ];
  const tone=(x,y)=>{
    let dx=0;
    for(const [fx,fy,s,k] of folds){const q=(x-fx)/s;dx+=k*2.7*q*Math.exp(-q*q-sq((y-fy)/48));}
    return surfaceTone(turnNormal(sphereNormal(x,y,125,157,88,88),dx,0),e.light,{ambient:.15,reflectance:.87,curvature:.04});
  };
  region(d,e,'cloth',body,[35,64,213,225],tone,{angle:82,bend:-15,spacing:3.55,warp:(x,y)=>[128+(x-128)*(.65+.35*clamp((y-65)/110)),y],outlineWidth:.95,detail:()=>{
    const paths=[
      [[103,69],[96,86],[86,104],[82,122],[84,141]],
      [[110,68],[109,89],[105,104],[99,122]],
      [[141,69],[149,93],[161,113],[166,133],[161,152]],
      [[149,81],[171,111],[184,141],[189,164],[184,183]],
      [[45,175],[58,190],[77,202],[105,206]],
      [[209,178],[193,197],[173,205],[145,210]],
      [[57,140],[52,159],[55,177],[66,190]]
    ];
    for(const p of paths)taperedStroke(d,e,p,.85);
    ink(d,e,'M 49 196 Q 76 218 128 215 Q 181 218 203 194',.7);
    for(let i=0;i<18;i++){const x=62+i*7.3,y=210+4*Math.sin(i/17*Math.PI);ink(d,e,`M ${x} ${y} l 1 -3`,.6);}
    // Worn, understated fabric label: no text or fonts required.
    const patch='M 97 147 Q 124 144 151 147 L 154 174 Q 126 176 97 173 Z';
    region(d,e,'patch',patch,[96,144,155,177],()=>.11,{angle:-24,spacing:3.6,outlineWidth:.55});
    for(let i=0;i<8;i++){ink(d,e,`M ${100+i*7} 148 l 0 2 M ${100+i*7} 172 l 0 -2`,.5);}
    ink(d,e,'M 116 167 Q 123 150 126 167 M 126 167 Q 132 150 137 167 M 126 167 V 153',1);
  }});
  const neck='M 103 68 Q 97 53 94 39 Q 103 43 111 33 Q 121 41 129 33 Q 140 44 154 34 Q 151 52 146 68 Q 125 76 103 68 Z';
  region(d,e,'neck',neck,[93,32,155,75],(x,y)=>.19+.35*(y-32)/43+.3*sq((x-124)/32),{angle:80,bend:12,spacing:2.8,cross:true});
  for(const x of [102,111,121,130,140,147])ink(d,e,`M ${x} 41 Q ${125+(x-125)*.45} 60 ${125+(x-125)*.7} 69`,.8);
  const tie='M 100 63 Q 124 69 149 62 L 149 69 Q 124 77 101 70 Z';
  region(d,e,'tie',tie,[100,61,150,77],()=>.63,{angle:-35,spacing:1.9,outlineWidth:1});
  ink(d,e,'M 148 65 C 170 46 177 69 153 70 C 177 70 171 91 151 71 M 151 71 Q 160 89 169 94 M 151 71 Q 150 87 142 96',1.7);
  light(d,e,'M 149 65 C 169 49 174 69 154 70',.55);
}
export const objects={sphere,barrel,crate,sack};
