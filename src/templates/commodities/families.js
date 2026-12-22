import {ellipse,clamp,pt} from '../../core/commands.js';
import {rng,deriveSeed} from '../../core/random.js';
import {surfaceRegion} from '../../materials/materials.js';
import {flowHatch,fineStipple} from '../../primitives/flow.js';
import {surfaceTone,normalize,cylinderNormal,sphereNormal} from '../../core/surfaces.js';
import {objects} from '../objects-v2.js';
const sq=x=>x*x;
const ink=(d,e,p,w=1)=>d.stroke(p,e.style.ink,w*e.style.weight);
const paper=(d,e,p,w=.8)=>d.stroke(p,e.style.paper,w);
const light=(n,e,a=.14)=>surfaceTone(normalize(...n),e.light,{ambient:a,reflectance:.86});
function surface(d,e,id,p,b,n,mat,opts={}){
  const tone=typeof n==='function'?n:()=>light(n,e);
  surfaceRegion(d,e,id,p,b,tone,mat,{outlineWidth:1.35,...opts});
}
function simple(d,e,p,depth=.2,b=null){
  d.fill(p,e.style.paper);
  if(b)d.group(p,()=>flowHatch(d,e,'small-'+p,b,()=>depth,{angle:52,spacing:4.2,strength:1}));
  ink(d,e,p,1.25);
}
function shadow(d,e,x=130,y=213,rx=99,ry=13){
 const b=[x-rx,y-ry,x+rx,y+ry],p=ellipse(x,y,rx,ry);
 d.group(p,()=>flowHatch(d,e,'shadow',b,(a,c)=>clamp(1-sq((a-x)/rx)-sq((c-y)/ry))*.42,{angle:-12,spacing:3.8,strength:.7}));
}
function polygon(points){return 'M '+points.map(p=>pt(...p)).join(' L ')+' Z';}
function rivet(d,e,x,y,r=2){d.fill(ellipse(x,y,r,r),e.style.ink);}
function biscuit(d,e,id,x,y,w,h,skew=15){
 const top=polygon([[x,y],[x+w,y-skew],[x+w+12,y+h-skew],[x+12,y+h]]);
 const face=polygon([[x+12,y+h],[x+w+12,y+h-skew],[x+w+12,y+h-skew+9],[x+12,y+h+9]]);
 simple(d,e,face,.55,[x,y-20,x+w+13,y+h+12]);
 simple(d,e,top,.14,[x,y-skew,x+w+12,y+h]);
 for(let row=0;row<3;row++)for(let col=0;col<4;col++){
  const xx=x+12+col*(w-20)/3+row*3,yy=y+8+row*(h-16)/2-col*skew/3;rivet(d,e,xx,yy,2);
 }
}
export function hardTack(d,e){shadow(d,e);biscuit(d,e,'back',50,86,117,69,18);biscuit(d,e,'middle',64,114,117,69,18);biscuit(d,e,'front',52,147,117,56,18);}
function seedOval(d,e,x,y,rx,ry,bean){
 const p=ellipse(x,y,rx,ry);d.fill(p,e.style.paper);ink(d,e,p,1);
 if(bean==='coffee')ink(d,e,`M ${x-rx*.48} ${y-ry*.7} Q ${x+rx*.3} ${y} ${x-rx*.2} ${y+ry*.7}`,.9);
 else ink(d,e,`M ${x-rx*.45} ${y+ry*.4} q ${rx*.75} ${ry*.2} ${rx*1.1} ${-ry*.6}`,.65);
}
export function openSack(d,e,kind){
 shadow(d,e,128,213,96,12);
 const body='M 72 82 C 47 121 35 173 49 195 C 62 218 188 224 207 193 C 218 165 197 117 182 82 Z';
 surface(d,e,'sack-body',body,[39,79,215,220],(x,y)=>surfaceTone(sphereNormal(x,y,128,149,95,92),e.light,{ambient:.13,reflectance:.86}),'cloth',{angle:83,spacing:3.4,warp:(x,y)=>[128+(x-128)*(.78+.22*clamp((y-80)/110)),y]});
 const mouth=ellipse(127,82,55,23);
 surface(d,e,'rim',ellipse(127,82,62,31),[65,51,189,113],()=>.43,'cloth',{angle:73,spacing:3.7});
 d.fill(mouth,e.style.ink);
 const mound='M 74 82 Q 87 67 96 54 Q 124 37 149 53 Q 174 66 181 82 Q 128 116 74 82 Z';
 surface(d,e,'contents',mound,[73,43,181,111],(x,y)=>.2+.48*sq((x-106)/80)+.16*(y-43)/64,'stone',{angle:23,spacing:4.5,outlineWidth:.85});
 const r=rng(deriveSeed(e.seed,kind+'-seeds'));
 d.group(mound,()=>{
  if(kind==='cornmeal')fineStipple(d,e,'meal',[73,43,181,111],()=>.42,{spacing:3,size:.65,threshold:0});
  else for(let i=0;i<45;i++){const x=76+r()*102,y=51+r()*52;seedOval(d,e,x,y,kind==='coffee'?3.4:4.2,kind==='coffee'?4.5:2.8,kind);}
 });
 ink(d,e,'M 66 88 Q 124 126 190 88 M 70 113 Q 57 147 63 171 M 178 109 Q 192 148 189 174 M 53 194 Q 128 217 201 194',1.45);
 if(kind==='cornmeal'){
  const label='M 98 139 L 157 139 L 157 173 L 98 173 Z';simple(d,e,label);
  for(let i=0;i<5;i++)ink(d,e,`M 127 ${167-i*5} l -7 -5 M 127 ${167-i*5} l 7 -5`,.85);
  ink(d,e,'M 127 169 V141',1.4);
 }
 if(kind!=='cornmeal')for(let i=0;i<9;i++){const x=175+r()*55,y=197+r()*14;seedOval(d,e,x,y,kind==='coffee'?3.4:4,kind==='coffee'?4.2:2.7,kind);}
 if(kind==='coffee'){
   // A small roaster's scoop beside the sack, rather than a third identical sack silhouette.
   const handle='M 196 176 L 230 150 Q 238 148 237 156 L 207 185 Z';simple(d,e,handle,.34,[195,147,239,186]);
   const scoop='M 169 175 Q 187 157 207 175 L 211 192 Q 190 208 169 194 Z';surface(d,e,'scoop',scoop,[169,158,211,208],()=>.31,'wood',{angle:5,spacing:4});
   const opening=ellipse(189,176,18,9);simple(d,e,opening,.49,[171,167,207,185]);for(let i=0;i<5;i++)seedOval(d,e,176+r()*26,172+r()*8,3,4,'coffee');
 }
}
export function saltPork(d,e){
 shadow(d,e);
 const p='M 52 86 Q 86 70 159 83 L 205 120 L 196 185 Q 145 206 74 187 L 43 143 Z';
 surface(d,e,'cut',p,[42,73,207,204],(x,y)=>.24+.35*sq((x-105)/112)+.16*(y-73)/126,'skin',{angle:28,spacing:3.5});
 const face='M 52 86 L 97 113 Q 145 137 205 120 L 196 185 Q 145 206 74 187 L 43 143 Z';
 d.group(face,()=>{
  for(let i=0;i<3;i++){
    const y=118+i*23;
    const stripe=`M 35 ${y} Q 113 ${y+43} 215 ${y+5} L 215 ${y+14} Q 113 ${y+53} 35 ${y+11} Z`;
    d.fill(stripe,e.style.ink);paper(d,e,`M 36 ${y+4} Q 113 ${y+47} 214 ${y+9}`,1);
  }
 });ink(d,e,face,1.25);
 // Twine around salt-cured slab.
 for(const x of [86,149]){ink(d,e,`M ${x} 80 Q ${x-13} 127 ${x+9} 196`,2.4);paper(d,e,`M ${x} 80 Q ${x-12} 127 ${x+9} 196`,.7);}
}
function tin(d,e,id,x,y,w,h){
 const body=`M ${x} ${y} L ${x+w} ${y} L ${x+w} ${y+h} Q ${x+w/2} ${y+h+18} ${x} ${y+h} Z`;
 surface(d,e,id,body,[x,y,x+w,y+h+18],(a,b)=>clamp(.12+.76*sq((a-(x+w*.32))/w)+.1*(b-y)/h),'iron',{angle:85,spacing:3});
 surface(d,e,id+'-lid',ellipse(x+w/2,y,w/2,13),[x,y-13,x+w,y+13],()=>.25,'iron',{angle:20});
 const label=`M ${x+3} ${y+28} Q ${x+w/2} ${y+42} ${x+w-3} ${y+28} V ${y+h-18} Q ${x+w/2} ${y+h-2} ${x+3} ${y+h-18} Z`;
 simple(d,e,label,.12);
 const cx=x+w/2,cy=y+h*.59;simple(d,e,ellipse(cx,cy,14,15),.1);
 ink(d,e,`M ${cx} ${cy-14} q -10 -14 8 -18 q 12 2 -2 14 M ${cx} ${cy-10} q -4 9 0 25`,.9);
}
export function cannedPeaches(d,e){shadow(d,e);tin(d,e,'left',52,76,67,113);tin(d,e,'right',136,102,70,99);}
function rock(d,e,id,cx,cy,rx,ry,kind){
 const r=rng(deriveSeed(e.seed,id)),points=[];
 for(let i=0;i<7;i++){const a=(i/7)*Math.PI*2-.30;points.push([cx+Math.cos(a)*rx*(.83+r()*.16),cy+Math.sin(a)*ry*(.8+r()*.18)]);}
 const p=polygon(points),b=[cx-rx,cy-ry,cx+rx,cy+ry];
 const dark=kind==='coal'?0.65:.27;
 surface(d,e,id,p,b,(x,y)=>clamp(dark+.24*sq((x-cx+rx*.35)/rx)+.16*(y-cy)/ry),'stone',{angle:35,spacing:3.2,outlineWidth:1.4});
 const tip=points[2],side=points[5];d.group(p,()=>{
  const facet=polygon([tip,[cx-rx*.12,cy-ry*.18],side,[cx+rx*.42,cy+ry*.36]]);
  if(kind==='coal'){d.fill(facet,e.style.ink);paper(d,e,`M ${pt(...tip)} L ${pt(cx-rx*.12,cy-ry*.18)} L ${pt(...side)}`,1.1);}
  else {ink(d,e,facet,1.2);fineStipple(d,e,id+'-rust',b,()=>.28,{spacing:4,size:.7});}
 });
}
export function rocks(d,e,kind){
 shadow(d,e);
 const rand=rng(deriveSeed(e.seed,'pile-'+kind));
 const pile=[[86,123,47,36],[144,97,49,39],[190,140,40,32],[51,166,31,25],[112,178,56,36],[183,182,45,30]];
 for(let i=0;i<pile.length;i++){const [x,y,rx,ry]=pile[i];rock(d,e,kind+i,x+(rand()-.5)*10,y+(rand()-.5)*7,rx,ry,kind);}
}
function block(d,e,id,x,y,w,depth,h,mat='wood',variant=''){
 const rise=depth*.55;
 const a=[x,y],b=[x+w,y-rise*.36],c=[x+w+depth,y+rise*.64],q=[x+depth,y+rise];
 const top=polygon([a,b,c,q]),front=polygon([q,c,[c[0],c[1]+h],[q[0],q[1]+h]]),side=polygon([a,q,[q[0],q[1]+h],[a[0],a[1]+h]]);
 const bounds=[x,y-rise,x+w+depth,y+rise+h];
 if(mat==='wood'||mat==='cloth'){
  surface(d,e,id+'-front',front,bounds,()=>.36,mat,{angle:-6,spacing:4});
  surface(d,e,id+'-end',side,bounds,()=>.60,mat,{angle:32,spacing:3.8});
  surface(d,e,id+'-top',top,bounds,()=>variant==='denim'?.48:.18,mat,{angle:-6,spacing:4});
 }else{
  simple(d,e,front,variant==='silver'?.30:.48,bounds);simple(d,e,side,.62,bounds);simple(d,e,top,.11,bounds);
  paper(d,e,`M ${pt(q[0]+2,q[1]+1.5)} L ${pt(c[0]-2,c[1]+1.5)}`,1.2);
 }
}
export function ingots(d,e,kind){
 shadow(d,e);
 if(kind==='copper'){
  for(let i=0;i<3;i++)block(d,e,'ingot'+i,45+17*i,155-29*i,113,43,17,'iron','copper');
 }else{
  block(d,e,'silver-back',75,116,110,42,26,'iron','silver');
  block(d,e,'silver-front',43,155,114,46,30,'iron','silver');
  ink(d,e,'M 110 177 l 32 -4 M 116 181 l 20 -2',1.1);
 }
}
export function goldDust(d,e){
 shadow(d,e);
 const pan='M 53 130 Q 58 194 128 203 Q 198 195 207 130 Z';
 surface(d,e,'pan',pan,[53,130,207,205],(x,y)=>.25+.62*sq((x-102)/99),'iron',{angle:69,spacing:3});
 surface(d,e,'lip',ellipse(130,130,79,39),[51,91,209,169],()=>.44,'iron',{angle:18});
 const inner=ellipse(130,132,68,29);simple(d,e,inner,.32,[62,103,198,161]);
 const bed=ellipse(129,137,42,16);d.group(bed,()=>fineStipple(d,e,'gold',[87,121,171,153],()=>.92,{spacing:2.6,size:1.04,threshold:0}));ink(d,e,bed,.65);
 const r=rng(deriveSeed(e.seed,'nuggets'));for(let i=0;i<9;i++){const x=95+r()*68,y=132+r()*11;d.fill(polygon([[x-2,y],[x,y-4],[x+4,y-1],[x+3,y+3]]),e.style.ink);}
}
function log(d,e,id,x,y,w,h){
 const body=`M ${x} ${y-h/2} L ${x+w} ${y-h/2-28} Q ${x+w+27} ${y-h/2-22} ${x+w+26} ${y+h/2-28} L ${x} ${y+h/2} Z`;
 surface(d,e,id,body,[x,y-h/2-28,x+w+27,y+h/2],(a,b)=>.3+.45*clamp((b-y+h/2)/h),'wood',{angle:-15,spacing:3.5});
 const end=ellipse(x,y,h*.38,h/2);surface(d,e,id+'end',end,[x-h*.38,y-h/2,x+h*.38,y+h/2],()=>.16,'wood',{angle:70,spacing:4.2});
 for(let i=1;i<=4;i++)ink(d,e,ellipse(x,y,h*.38*i/5,h*.5*i/5),.7);
}
export function timber(d,e){shadow(d,e);log(d,e,'back',68,148,122,50);log(d,e,'right',89,181,112,46);log(d,e,'front',59,153,118,55);log(d,e,'top',87,107,112,51);}
export function planks(d,e,kind){
 shadow(d,e);
 const isShingle=kind==='shingle';
 for(let i=0;i<(isShingle?6:4);i++){
  const x=isShingle?66+i*6:37+i*9,y=isShingle?162-i*14:161-i*20;
  block(d,e,kind+i,x,y,isShingle?94:142,isShingle?42:38,isShingle?9:12);
 }
 // Bound pallet straps or shingle bundle bands.
 const a=isShingle?111:92,b=isShingle?146:155,top=isShingle?89:98;
 for(const x of [a,b]){ink(d,e,`M ${x} ${top} l 34 20 v ${isShingle?77:81}`,2.1);paper(d,e,`M ${x} ${top} l 34 20 v ${isShingle?77:81}`,.45);}
}
export function spokes(d,e){
 shadow(d,e);
 for(let i=0;i<6;i++){
  const x=49+i*19,y=185+i%2*8;
  const p=polygon([[x,y],[x+11,y+5],[x+77,y-136],[x+68,y-140],[x+59,y-124],[x+61,y-120]]);
  surface(d,e,'spoke-'+i,p,[x,y-142,x+80,y+5],()=>.28+.04*i,'wood',{angle:-59,spacing:4.8});
 }
 ink(d,e,'M 79 144 Q 142 166 199 146 M 77 151 Q 141 173 197 152',2);
}
function roll(d,e,id,x,y,length,r,denim=false){
 const body=`M ${x} ${y-r} L ${x+length} ${y-r-35} C ${x+length+39} ${y-r-31} ${x+length+39} ${y+r-39} ${x+length} ${y+r-35} L ${x} ${y+r} Z`;
 surface(d,e,id,body,[x,y-r-40,x+length+39,y+r],(a,b)=>clamp((denim?.37:.16)+.48*sq((b-y+18)/r)),'cloth',{angle:-17,spacing:3.8});
 const end=ellipse(x,y,r*.58,r);surface(d,e,id+'-end',end,[x-r*.58,y-r,x+r*.58,y+r],()=>denim?.45:.22,'cloth',{angle:65,spacing:4});
 for(let i=1;i<=4;i++)ink(d,e,ellipse(x,y,r*.58*i/5,r*i/5),.85);
 if(denim)ink(d,e,`M ${x+16} ${y+r-12} L ${x+length+9} ${y+r-42}`,1.8);
}
export function fabric(d,e,kind){
 shadow(d,e);roll(d,e,'rear',85,115,103,38,kind==='denim');
 const tail='M 105 154 Q 151 146 187 146 L 222 182 Q 213 216 137 219 L 102 184 Z';
 surface(d,e,'drape',tail,[102,146,222,219],(x,y)=>kind==='denim'?.49:.22+.26*sq((x-151)/70),'cloth',{angle:16,spacing:4});
 ink(d,e,'M 139 215 Q 176 200 222 182 M 139 215 Q 156 191 159 179',1.2);
 roll(d,e,'front',kind==='denim'?68:61,157,110,39,kind==='denim');
 if(kind==='denim')roll(d,e,'top',100,85,80,28,true);
}
export function blankets(d,e){
 shadow(d,e);
 for(let i=0;i<3;i++){
  const x=53+8*i,y=157-i*29;
  block(d,e,'fold'+i,x,y,121,38,22,'cloth',i===1?'denim':'');
  for(let j=0;j<8;j++){const xx=x+41+j*14;ink(d,e,`M ${xx} ${y+44-j*1.6} l 0 5`,.85);}
 }
 ink(d,e,'M 89 94 l 35 20 M 97 91 l 35 20 M 155 85 l 35 20',2.0);
}
export function toolsArt(d,e){
 shadow(d,e);
 const shaft='M 138 53 Q 141 45 147 48 L 194 181 Q 199 193 188 197 Z';
 surface(d,e,'shovel-shaft',shaft,[138,44,199,199],()=>.28,'wood',{angle:70});
 const shovel='M 172 176 Q 195 162 218 172 L 221 207 Q 199 229 176 212 Z';
 surface(d,e,'blade',shovel,[172,162,221,225],(x,y)=>.22+.55*sq((x-190)/32),'iron',{angle:67,spacing:2.9});
 ink(d,e,'M 195 174 L 203 211 M 137 51 q -8 -19 8 -22 q 16 6 8 25',1.6);
 const handle='M 91 61 L 108 56 L 55 209 Q 48 218 43 208 Z';
 surface(d,e,'pick-handle',handle,[43,55,109,219],()=>.27,'wood',{angle:-68});
 const head='M 28 92 Q 61 39 111 41 Q 154 45 180 79 Q 138 57 108 61 Q 62 62 28 92 Z';
 surface(d,e,'pick-head',head,[28,39,180,92],(x,y)=>.28+.50*sq((x-89)/98),'iron',{angle:21,spacing:2.8});rivet(d,e,104,52,2.5);
}
export function whiskey(d,e){
 objects.barrel(d,e);
 // Distinct cooperage stamp on a front stave; geometry only, no font dependency.
 const label='M 98 119 Q 125 123 153 116 L 153 155 Q 125 164 98 158 Z';
 simple(d,e,label,.1);
 ink(d,e,'M 106 132 L 113 149 L 125 132 L 137 149 L 145 130',2);
}
