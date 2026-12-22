// Sprint 3.6: rigid commodity assemblies and stable material hatching.
import {camera,revolution,ring,revolveMesh,dot,visibleAt} from '../../core/geometry.js';
import {prism,stone,facePoint} from '../../core/assembly.js';
import {clamp,pt} from '../../core/commands.js';
import {smooth} from '../../core/surfaces.js';
import {rng,deriveSeed} from '../../core/random.js';
import {ribbon} from '../../primitives/flow.js';
import {surfaceRibbons,sample,TAU} from '../../primitives/surface-engraving.js';
const ids=['hard_tack','canned_peaches','iron_ore','copper_ingots','silver_bullion','pine_timber','cedar_shingles','wagon_spokes','redwood_planks','canvas_bolt','denim_bolts','wool_blankets','bituminous_coal'];
export const assemblyTemplates=Object.freeze(ids.map(id=>'goods-'+id));
const path=(p,close=false)=>p.length?'M '+p.map(v=>pt(...v)).join(' L ')+(close?' Z':''):'';
const outline=mesh=>{
 const next=new Map(mesh.edges),loops=[];
 while(next.size){const start=next.keys().next().value;let p=start,points=[];
  do{points.push(p);const q=next.get(p);next.delete(p);p=q;}while(p&&p!==start&&next.has(p));
  if(p!==start)return mesh.faces.map(f=>path(f,true)).join(' ');
  loops.push(path(points,true));
 }
 return loops.join(' ');
};
const materialSettings={
 wood:[.13,.82,1.0,.30],tin:[.22,.85,.85,.55],copper:[.26,.76,1,.55],silver:[.08,.6,.9,.40],
 canvas:[.18,.67,1.12,.64],denim:[.43,.51,1.2,1.03],wool:[.22,.66,1.12,.66],
 biscuit:[.13,.58,.9,.36],iron:[.27,.64,.95,.53],coal:[.58,.4,1.2,.70]
};
const materialTone=(n,light,contrast,material)=>{
 const [base,range]=materialSettings[material],c=dot(n,light),diff=.5*(c+Math.sqrt(c*c+.035));
 return clamp((base+range*(1-diff))*contrast);
};
const length=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
export function commodityAssembly(template,params,seed=18472){
 const id=template.slice(6),w=params.width,h=params.height,items=[];
 const box=(name,x,y,z,l,b,t,mat,extra={})=>{const p=prism({id:name,center:[x*w,y*w,z*h],length:l*w,width:b*w,height:t*h,material:mat,...extra});if(extra.stack!==undefined)p.stack=extra.stack;items.push(p);};
 const cylinder=(name,x,y,z,l,r,axis,mat,detail='')=>{
  const axial=axis[2]?h:w,radial=axis[2]?w:h;
  const solid=revolution({center:[x*w,y*w,z*h],axis,sections:[[-l*axial/2,r*radial],[l*axial/2,r*radial]]});
  items.push({kind:'round',id:name,center:solid.center,solid,material:mat,detail});
 };
 if(id==='hard_tack'){
  for(let i=0;i<3;i++)box('biscuit'+i,(i-1)*12,(i-1)*5,-13+i*13,120,98,12,'biscuit',{angle:(i-1)*.08,detail:'perforations',stack:i});
 }else if(id==='canned_peaches'){
  cylinder('tin-a',-29,-24,0,108,31,[0,0,1],'tin','peach');
  cylinder('tin-b',27,20,-7,94,29,[0,0,1],'tin','peach');
 }else if(id==='copper_ingots'||id==='silver_bullion'){
  const copper=id==='copper_ingots',count=copper?3:2,t=copper?22:35;
  for(let i=0;i<count;i++)box('ingot'+i,(i-(count-1)/2)*19,(i-(count-1)/2)*4,(i-(count-1)/2)*t,130,61,t,copper?'copper':'silver',{taper:.86,detail:'stamp',stack:i});
 }else if(id==='pine_timber'){
  const r=25;
  for(const [i,[y,z]] of [[-r,-r*.58],[r,-r*.58],[0,Math.sqrt(3)*r-r*.58]].entries())
   // Scale the whole log cross-section consistently; width modifies length.
   cylinder('log'+i,0,y*h/w,z,156,r,[1,0,0],'wood','rings');
 }else if(id==='cedar_shingles'||id==='redwood_planks'){
  const shingle=id==='cedar_shingles',n=shingle?6:4,t=shingle?9:15;
  for(let i=0;i<n;i++)box('board'+i,(i-(n-1)/2)*(shingle?4:6),(i-(n-1)/2)*3,(i-(n-1)/2)*t,shingle?112:159,shingle?71:63,t,'wood',{tip:shingle?.88:1,stack:i});
 }else if(id==='wagon_spokes'){
  for(let i=0;i<5;i++)box('spoke'+i,(i%2)*5,(i-2)*25,(i%2)*6,164,16,18,'wood',{tip:.48,angle:-.12,tilt:.95});
 }else if(id==='canvas_bolt'||id==='denim_bolts'){
  const denim=id==='denim_bolts',r=denim?28:32,n=denim?3:2;
  box('cloth-tail',0,-r*1.7,-r*1.55-2,denim?130:148,57,4,denim?'denim':'canvas',{detail:'fold',stack:-1});
  for(let i=0;i<n;i++){
   const [y,z]=i===2?[0,Math.sqrt(3)*r-r*.55]:[(i===0?-1:1)*r,-r*.55];
   cylinder('bolt'+i,0,y*h/w,z,denim?132:150,r,[1,0,0],denim?'denim':'canvas','fabric');
  }
 }else if(id==='wool_blankets'){
  for(let i=0;i<3;i++)box('fold'+i,(i-1)*6,(i-1)*4,(i-1)*25,140,92,25,i===1?'denim':'wool',{detail:'fold',stack:i,taper:.97});
 }else if(id==='iron_ore'||id==='bituminous_coal'){
  const material=id==='iron_ore'?'iron':'coal',r=rng(deriveSeed(seed,id+'-shape'));
  for(const [i,[x,y,z,rx,ry,rz]] of [[-42,-27,-16,35,29,27],[32,-29,-15,35,29,32],[-28,35,-16,32,28,25],[38,35,-15,34,29,28],[-6,0,23,37,34,31]].entries()){
   items.push(stone({id:'rock'+i,center:[x*w,y*w,z*h],rx:rx*w,ry:ry*w,rz:rz*h,random:r,material}));
  }
 }
 return items;
}
function engraveFace(d,face,cam,e,part){
 const p=face.points.map(cam.project),mask=path(p,true),{style,lod,light}=e,ink=style.ink,w=style.weight;
 if(e.view==='wireframe'){d.stroke(mask,ink,.65);return;}
 if(dot(face.normal,cam.forward)<=1e-8)return;
 d.fill(mask,style.paper);
 const tone=materialTone(cam.normal(face.normal),light,style.contrast,part.material);
 const settings=materialSettings[part.material],random=rng(deriveSeed(e.seed,part.id+':face:'+face.index));
 const quad=face.points.length===4;
 const A=length(p[0],p[1]),B=length(p[0],p.at(-1)),swap=quad&&B>A;
 const point=(u,v)=>cam.project(facePoint(face.points,swap?v:u,swap?u:v));
 const count=Math.max(3,Math.round(Math.min(A,B)*style.density*settings[2]/(2.25*lod)));
 const inkWidth=w*Math.max(1,lod*.65)*(.12+.83*tone);
 d.group(mask,()=>{
  for(let i=0;i<count;i++){
   const v=(i+.5+(random()-.5)*.25*style.irregularity)/count,phase=random()*TAU;
   const pp=sample(0,1,part.material==='wood'?12:3).map(u=>point(u,clamp(v+(part.material==='wood'?Math.sin(u*7+phase)*.003*e.wear*style.irregularity:0))));
   const width=Math.min(inkWidth*(.82+random()*.36),Math.min(A,B)/count*.78);
   d.fill(ribbon(pp,pp.map(()=>width)),ink);d.markCount++;
  }
  const cross=Math.max(3,Math.round(Math.max(A,B)*style.density/(3.1*lod)));
  const cw=w*Math.max(1,lod*.6)*settings[3]*smooth(.35,.91,tone);
  if(cw>.003)for(let i=0;i<cross;i++){
   const u=(i+.5)/cross,pp=[point(u,0),point(u,.5),point(u,1)];
   d.fill(ribbon(pp,[cw*.78,cw,cw*.78]),ink);d.markCount++;
  }
  // Surface-local details only on the top face, never on a screen-space sticker.
  if(face.index===1&&quad&&part.detail==='perforations')for(let y=1;y<=3;y++)for(let x=1;x<=4;x++){
   const u=x/5,v=y/4,pp=sample(0,TAU,20).map(a=>point(u+.019*Math.cos(a),v+.023*Math.sin(a)));
   d.fill(path(pp,true),ink);d.markCount++;
  }
  if(face.index===1&&quad&&part.detail==='stamp'){
   const mark=[[.37,.40],[.63,.40],[.63,.60],[.37,.60],[.37,.40]].map(([u,v])=>point(u,v));
   d.stroke(path(mark),ink,w*.9);
   d.stroke(path([[.43,.50],[.57,.50]].map(([u,v])=>point(u,v))),ink,w*.85);
  }
  if(part.detail==='fold'&&face.index>=2)for(const v of [.17,.32,.83])d.stroke(path(sample(0,1,14).map(u=>point(u,clamp(v+.022*Math.sin(u*7))))),ink,w*.85);
  if(part.material==='iron'||part.material==='coal'){
   const n=Math.max(1,Math.round(A*B/Math.max(48,80*lod)));
   for(let i=0;i<n;i++){const p=point(random(),random());d.dots([[p[0],p[1],w*(.24+.27*tone)]],ink);}
  }
 });
 d.stroke(mask,ink,w*(part.material==='iron'||part.material==='coal'?.65:1.3));
}
// Constant-radius forms need far fewer samples than a bulging barrel.
// A deterministic field is sized by the physical circumference and length.
function roundField(s,e,id,material){
 const lo=s.sections[0][0],hi=s.sections.at(-1)[0],r=s.sections[0][1];
 const n=Math.max(22,Math.round(TAU*r*e.style.density/(2.5*e.lod)));
 const rows=Math.max(6,Math.round((hi-lo)*e.style.density*(material==='denim'?1.35:1)/(4.2*e.lod)));
 const primary=[],cross=[];
 for(let i=0;i<n;i++){
  const random=rng(deriveSeed(e.seed,id+':line:'+i)),a=(i+(random()-.5)*.30*e.style.irregularity)*TAU/n,phase=random()*TAU;
  primary.push({variation:.8+random()*.4,uv:sample(lo,hi,12).map((z,j)=>[z,a+.007*(.35+e.wear)*e.style.irregularity*Math.sin(j*.6+phase)])});
 }
 for(let i=0;i<rows;i++)cross.push({variation:1,uv:sample(0,TAU,64).map(a=>[lo+(hi-lo)*(i+.5)/rows,a])});
 return {primary,cross};
}
function engraveRound(d,part,cam,e){
 const s=part.solid,{style,lod,light}=e,ink=style.ink,w=style.weight,mesh=revolveMesh(s,cam),mask=outline(mesh),lo=s.sections[0][0],hi=s.sections.at(-1)[0],span=hi-lo;
 if(e.view==='wireframe'){
  for(const z of [lo,hi])d.stroke(path(ring(s,z).map(cam.project),true),ink,.65);
  for(let i=0;i<12;i++)d.stroke(path([lo,hi].map(z=>cam.project(s.point(z,i*TAU/12)))),ink,.65);
  return;
 }
 const tone=(z,a)=>materialTone(cam.normal(s.radial(a)),light,style.contrast,part.material);
 const field=roundField(s,e,part.id,part.material),origin=cam.project(s.center),axis=cam.project(s.center.map((x,i)=>x+s.axis[i]));
 const dx=axis[0]-origin[0],dy=axis[1]-origin[1],axisLen=Math.hypot(dx,dy);
 const pitch=(z,a)=>{
  const r=s.sections[0][1],step=TAU/field.primary.length,p=cam.project(s.at(z,r,a-step/2)),q=cam.project(s.at(z,r,a+step/2));
  return axisLen?Math.abs((q[0]-p[0])*dy-(q[1]-p[1])*dx)/axisLen:Math.hypot(q[0]-p[0],q[1]-p[1]);
 };
 if(mask){
  d.fill(mask,style.paper);
  d.group(mask,()=>{
   surfaceRibbons(d,s,cam,field.primary,ink,(z,a,m)=>Math.min(w*(.13+.76*tone(z,a))*m.variation*Math.max(1,lod*.65),Math.max(.045,pitch(z,a)*.78)));
   surfaceRibbons(d,s,cam,field.cross,ink,(z,a,m)=>w*Math.max(1,lod*.6)*materialSettings[part.material][3]*smooth(.32,.91,tone(z,a))*m.variation);
   if(part.detail==='peach'){
    // The label curves with the cylinder and remains attached as the camera moves.
    const a=-125*Math.PI/180,half=1.03,z0=lo+span*.23,z1=lo+span*.78;
    // Restrict to a visible section of the label to avoid painting its backside.
    const visible=sample(a-half,a+half,72).filter(t=>visibleAt(s,cam,(z0+z1)/2,t));
    if(visible.length>1){
     const l=visible[0],r=visible.at(-1),poly=path([...sample(l,r,36).map(t=>cam.project(s.point(z0,t))),...sample(r,l,36).map(t=>cam.project(s.point(z1,t)))],true);
     d.fill(poly,style.paper);d.stroke(poly,ink,w*.85);
     const peach=sample(0,TAU,40).map(t=>[lo+span*(.50+.12*Math.sin(t)),a+.36*Math.cos(t)]);
     surfaceRibbons(d,s,cam,[{uv:peach}],ink,()=>w*1.15);
     surfaceRibbons(d,s,cam,[{uv:[[lo+span*.59,a],[lo+span*.70,a+.12],[lo+span*.66,a+.36],[lo+span*.62,a]]}],ink,()=>w*.85);
    }
    for(const f of [.035,.965])surfaceRibbons(d,s,cam,[{uv:sample(0,TAU,96).map(a=>[lo+span*f,a])}],ink,()=>w*1.05);
   }
  });
  d.stroke(mask,ink,w*1.35);
 }
 for(const cap of mesh.caps){
  const p=path(cap.points,true);d.fill(p,style.paper);
  const capTone=materialTone(cam.normal(s.axis.map(x=>cap.z===lo?-x:x)),light,style.contrast,part.material);
  d.group(p,()=>{
   const n=part.detail==='rings'?Math.max(4,Math.round(9/lod)):part.detail==='fabric'?Math.max(4,Math.round(13/lod)):2;
   for(let i=1;i<=n;i++){
    const r=cap.radius*(part.detail==='peach'?(i===1?.94:.83):i/(n+1));
    const points=sample(0,TAU,96).map(a=>cam.project(s.at(cap.z,r*(part.detail==='rings'?1+.025*Math.sin(a*3+i):1),a)));
    d.stroke(path(points,true),ink,w*(part.detail==='fabric'?.75:.90));
   }
   if(part.detail==='peach'||part.detail==='fabric'||part.detail==='rings'){
    const count=Math.max(7,Math.round((part.detail==='peach'?23:15)*style.density/lod));
    for(let i=1;i<count;i++){
     const theta=Math.acos(2*i/count-1);
     d.stroke(path([cam.project(s.at(cap.z,cap.radius,theta)),cam.project(s.at(cap.z,cap.radius,-theta)) ]),ink,w*(.06+.38*capTone));
    }
   }
   if(part.detail==='fabric')d.stroke(path(ring(s,cap.z,cap.radius*.17).map(cam.project),true),ink,w*1.3);
  });d.stroke(p,ink,w*1.4);
 }
}
export function assemblyCamera(items,base){
 const points=items.flatMap(p=>p.kind==='mesh'?p.vertices:p.solid.sections.flatMap(([z,r])=>ring(p.solid,z,r)));
 const projected=points.map(base.project),xs=projected.map(p=>p[0]),ys=projected.map(p=>p[1]);
 const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
 const scale=Math.min(1.18,232/Math.max(x1-x0,y1-y0)),cx=(x0+x1)/2,cy=(y0+y1)/2;
 return {...base,project:p=>{const [x,y]=base.project(p);return [128+(x-cx)*scale,128+(y-cy)*scale];}};
}
export function assemblyOrder(items,cam){
 return [...items].sort((a,b)=>a.stack!==undefined&&b.stack!==undefined?a.stack-b.stack:a.stack!==undefined?-1:b.stack!==undefined?1:cam.depth(a.center)-cam.depth(b.center));
}
export function drawCommodityAssembly(d,e){
 const items=commodityAssembly(e.template,e.params,e.seed);
 const cam=assemblyCamera(items,camera(e.overrides.cameraAzimuth??-125,e.overrides.cameraElevation??25));
 const ordered=assemblyOrder(items,cam);
 for(const part of ordered){
  if(part.kind==='round')engraveRound(d,part,cam,e);
  else for(const face of part.faces)engraveFace(d,face,cam,e,part);
 }
}
