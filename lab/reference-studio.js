import {EngravingEngine,defaultReferenceRecipe,referenceComponent,profiles} from '../src/engine.js';
import {referenceMaterials,validateReferenceRecipe} from '../src/reference/recipe.js';
import {toolsReference,goldReference} from '../src/reference/presets.js';
import {componentPath} from '../src/reference/geometry.js';
import {traceRaster} from '../src/reference/trace.js';
const $=id=>document.getElementById(id),engine=new EngravingEngine(),canvas=$('editor'),ctx=canvas.getContext('2d');
const raster=document.createElement('canvas');raster.width=raster.height=256;
let reference=null,recipe=validateReferenceRecipe(toolsReference()),selected=recipe.components[0]?.id??null,ringIndex=-1,vertex=-1,draft=null,drag=null,history=[],sequence=1,result=null,frame=0;
const clone=x=>JSON.parse(JSON.stringify(x)),current=()=>recipe.components.find(c=>c.id===selected),ring=()=>{const c=current();return c?(ringIndex<0?c.points:c.holes[ringIndex]):null;};
function status(s,error=false){$('status').textContent=s;$('status').classList.toggle('error',error);}
function remember(old=recipe){history.push(clone(old));if(history.length>24)history.shift();}
function apply(next,message='',select=selected,record=true){
 try{const v=validateReferenceRecipe(next);if(record)remember();recipe=v;selected=v.components.some(c=>c.id===select)?select:v.components.at(-1)?.id??null;ringIndex=-1;vertex=-1;draft=null;sync();draw();status(message);}
 catch(e){status(e.message,true);}
}
function mutate(fn,message=''){const next=clone(recipe);try{fn(next);apply(next,message);}catch(e){status(e.message,true);}}
function newId(){let id;do{id='part-'+sequence++;}while(recipe.components.some(c=>c.id===id));return id;}
function drawEditor(){
 ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,256,256);ctx.fillStyle='#f5efdf';ctx.fillRect(0,0,256,256);
 if(reference){ctx.globalAlpha=Number($('opacity').value)/100;ctx.drawImage(reference,0,0,256,256);ctx.globalAlpha=1;}
 for(const c of recipe.components){
  const active=c.id===selected,p=new Path2D(componentPath(c));
  ctx.fillStyle=active?'rgba(66,111,131,.18)':'rgba(74,83,58,.08)';ctx.fill(p);
  ctx.strokeStyle=active?'#356c82':'#777763';ctx.lineWidth=active?1.35:.75;ctx.stroke(p);
 }
 const ps=ring();
 if(ps)for(let i=0;i<ps.length;i++){const [x,y]=ps[i];ctx.fillStyle=i===vertex?'#bd674b':'#fffaf0';ctx.strokeStyle='#356c82';ctx.lineWidth=1;ctx.beginPath();ctx.arc(x,y,2.1,0,Math.PI*2);ctx.fill();ctx.stroke();}
 if(draft?.points.length){
  ctx.beginPath();draft.points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.strokeStyle='#b75c3f';ctx.lineWidth=1.4;ctx.stroke();
  for(const [x,y] of draft.points){ctx.fillStyle='#b75c3f';ctx.beginPath();ctx.arc(x,y,2,0,Math.PI*2);ctx.fill();}
 }
}
function draw(){
 drawEditor();
 try{
  result=engine.render(recipe,{width:Number($('resolution').value),background:$('background').value,view:$('view').value});
  result.canvas.setAttribute('aria-label','Generated engraving preview');$('result').replaceChildren(result.canvas);$('result').classList.toggle('transparent',$('background').value==='transparent');
  $('metrics').textContent=result.markCount+' marks · '+result.recipeBytes+' bytes · '+result.renderMs.toFixed(1)+' ms';
  $('recipe').value=JSON.stringify(recipe,null,2);
 }catch(e){status(e.message,true);}
}
function queue(){cancelAnimationFrame(frame);frame=requestAnimationFrame(draw);}
function sync(){
 $('component-list').replaceChildren(...recipe.components.map(c=>{
  const b=document.createElement('button'),s=document.createElement('span'),m=document.createElement('small');s.textContent=c.name;m.textContent=c.material;b.append(s,m);b.setAttribute('aria-pressed',String(c.id===selected));b.dataset.component=c.id;
  b.addEventListener('click',()=>{selected=c.id;ringIndex=-1;vertex=-1;draft=null;sync();drawEditor();});return b;
 }));
 $('component-count').textContent=recipe.components.length+' / 32';
 const c=current(),idx=recipe.components.indexOf(c);
 for(const id of ['component-name','material','surface','depth','angle','ring','apply-points','points','draw-hole','delete-component'])$(id).disabled=!c;
 $('move-down').disabled=idx<=0;$('move-up').disabled=idx<0||idx===recipe.components.length-1;
 $('ring').replaceChildren();
 if(c){
  $('component-name').value=c.name;$('material').value=c.material;$('surface').value=c.surface;$('depth').value=c.depth;$('angle').value=c.angle;
  $('depth').disabled=c.surface==='flat';$('depth-value').value=c.depth.toFixed(2);$('angle-value').value=c.angle+'°';
  for(let i=-1;i<c.holes.length;i++){const opt=document.createElement('option');opt.value=i;opt.textContent=i<0?'Outer outline':'Cutout '+(i+1);$('ring').append(opt);}
  $('ring').value=ringIndex;$('points').value=JSON.stringify(ring());
 }else{$('component-name').value='';$('points').value='';}
 $('delete-hole').disabled=!c||ringIndex<0;$('insert-vertex').disabled=!c||vertex<0||ring()?.length>=128;$('delete-vertex').disabled=!c||vertex<0||ring()?.length<=3;
 $('finish').disabled=!draft||draft.points.length<3;$('cancel').disabled=!draft;$('undo-point').disabled=!draft?.points.length;$('undo').disabled=!history.length;
 $('draw-component').disabled=!!draft||recipe.components.length>=32;$('draw-hole').disabled=!!draft||!c||c.holes.length>=8;
 $('editor-help').textContent=draft?'Click to add outline vertices. Finish closes the path.':'Select a component, then drag a vertex or edit its coordinate list.';
 $('trace-silhouette').disabled=!reference;$('trace-regions').disabled=!reference;
 $('style').value=recipe.style;
 for(const [id,,fallback] of controls){const v=recipe.overrides[id]??profiles[recipe.style][id]??fallback;$(id).value=v;$(id+'-value').value=id.startsWith('light')?v+'°':Number(v).toFixed(2);}
}
const controls=[['lightAngle','Light azimuth',-135,-180,180,5],['lightElevation','Light elevation',48,15,75,3],['density','Line density',1.15,.4,2,.05],['weight','Line weight',.85,.4,2,.05],['contrast','Contrast',1.1,.65,1.6,.05]];
for(const m of referenceMaterials){const opt=document.createElement('option');opt.value=m;opt.textContent=m[0].toUpperCase()+m.slice(1);$('material').append(opt);}
for(const [id,label,fallback,min,max,step] of controls){
 const l=document.createElement('label'),o=document.createElement('output'),inp=document.createElement('input');l.textContent=label;o.id=id+'-value';inp.type='range';Object.assign(inp,{id,min,max,step,value:fallback});l.append(o,inp);$('lighting').append(l);
 inp.addEventListener('input',()=>{$(id+'-value').value=id.startsWith('light')?inp.value+'°':Number(inp.value).toFixed(2);recipe.overrides[id]=Number(inp.value);queue();});
 inp.addEventListener('change',()=>{recipe=validateReferenceRecipe(recipe);});
}
function position(e){const b=canvas.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top].map((v,i)=>Math.round(Math.max(0,Math.min(256,v/(i?b.height:b.width)*256))*100)/100);}
canvas.addEventListener('pointerdown',e=>{
 const p=position(e);
 if(draft){if(draft.points.length<128){draft.points.push(p);sync();drawEditor();}return;}
 const ps=ring();if(!ps)return;
 const i=ps.findIndex(q=>Math.hypot(p[0]-q[0],p[1]-q[1])<5);
 if(i>=0){vertex=i;drag={old:clone(recipe),pointer:e.pointerId};canvas.setPointerCapture(e.pointerId);sync();drawEditor();}
 else{
  const hit=[...recipe.components].reverse().find(c=>ctx.isPointInPath(new Path2D(componentPath(c)),p[0]*2,p[1]*2));
  if(hit){selected=hit.id;ringIndex=-1;vertex=-1;sync();drawEditor();}
 }
});
canvas.addEventListener('pointermove',e=>{if(drag&&e.pointerId===drag.pointer){ring()[vertex]=position(e);drawEditor();}});
function endDrag(cancel=false){
 if(!drag)return;const old=drag.old;drag=null;
 if(cancel){recipe=old;sync();drawEditor();return;}
 try{recipe=validateReferenceRecipe(recipe);remember(old);sync();draw();status('Vertex updated.');}catch(e){recipe=old;sync();draw();status(e.message,true);}
}
canvas.addEventListener('pointerup',()=>endDrag());canvas.addEventListener('pointercancel',()=>endDrag(true));
$('draw-component').onclick=()=>{draft={kind:'component',points:[]};vertex=-1;sync();drawEditor();};
$('draw-hole').onclick=()=>{if(current()){draft={kind:'hole',points:[]};vertex=-1;sync();drawEditor();}};
$('undo-point').onclick=()=>{draft?.points.pop();sync();drawEditor();};
$('cancel').onclick=()=>{draft=null;sync();drawEditor();};
$('finish').onclick=()=>{
 if(!draft||draft.points.length<3)return;const p=clone(draft.points),next=clone(recipe);
 if(draft.kind==='component'){const id=newId();next.components.push(referenceComponent(id,'Component '+(next.components.length+1),p));apply(next,'Component added.',id);}
 else{next.components.find(c=>c.id===selected).holes.push(p);apply(next,'Cutout added.');}
};
$('insert-vertex').onclick=()=>{if(vertex<0)return;const i=vertex,j=ringIndex;mutate(r=>{const c=r.components.find(c=>c.id===selected),ps=j<0?c.points:c.holes[j],a=ps[i],b=ps[(i+1)%ps.length];ps.splice(i+1,0,[(a[0]+b[0])/2,(a[1]+b[1])/2]);},'Vertex inserted.');};
$('delete-vertex').onclick=()=>{if(vertex<0)return;const i=vertex,j=ringIndex;mutate(r=>{const c=r.components.find(c=>c.id===selected);(j<0?c.points:c.holes[j]).splice(i,1);},'Vertex deleted.');};
$('undo').onclick=()=>{if(history.length)apply(history.pop(),'Edit undone.',selected,false);};
$('ring').onchange=()=>{ringIndex=Number($('ring').value);vertex=-1;sync();drawEditor();};
$('apply-points').onclick=()=>{try{const p=JSON.parse($('points').value),j=ringIndex;mutate(r=>{const c=r.components.find(c=>c.id===selected);if(j<0)c.points=p;else c.holes[j]=p;},'Vertices applied.');}catch(e){status(e.message,true);}};
$('delete-hole').onclick=()=>{if(ringIndex>=0){const j=ringIndex;mutate(r=>r.components.find(c=>c.id===selected).holes.splice(j,1),'Cutout removed.');}};
$('delete-component').onclick=()=>mutate(r=>{r.components=r.components.filter(c=>c.id!==selected);},'Component removed.');
for(const [id,shift] of [['move-down',-1],['move-up',1]])$(id).onclick=()=>mutate(r=>{const i=r.components.findIndex(c=>c.id===selected),j=i+shift;if(j>=0&&j<r.components.length)[r.components[i],r.components[j]]=[r.components[j],r.components[i]];},'Layer order updated.');
for(const [id,key,numeric] of [['component-name','name',false],['material','material',false],['surface','surface',false],['depth','depth',true],['angle','angle',true]])$(id).onchange=()=>mutate(r=>{r.components.find(c=>c.id===selected)[key]=numeric?Number($(id).value):$(id).value;});
$('load-preset').onclick=()=>apply($('preset').value==='tools'?toolsReference():$('preset').value==='gold'?goldReference():defaultReferenceRecipe(),'Construction loaded.',null);
$('opacity').oninput=()=>{$('opacity-value').value=$('opacity').value+'%';drawEditor();};
$('style').onchange=()=>mutate(r=>{r.style=$('style').value;});
for(const id of ['resolution','view','background'])$(id).onchange=draw;
function sanitizedSvg(text){
 if(/<!DOCTYPE|<!ENTITY/i.test(text))throw Error('SVG declarations not supported.');
 const xml=new DOMParser().parseFromString(text,'image/svg+xml'),root=xml.documentElement;
 if(root.localName!=='svg'||xml.querySelector('parsererror'))throw Error('Invalid SVG.');
 const tags=new Set(['svg','g','path','rect','circle','ellipse','polygon','polyline','line','title','desc']);
 const attrs=new Set(['xmlns','viewBox','width','height','x','y','x1','y1','x2','y2','cx','cy','r','rx','ry','d','points','transform','fill','fill-rule','fill-opacity','stroke','stroke-width','stroke-linejoin','stroke-linecap','stroke-opacity','opacity','preserveAspectRatio']);
 for(const node of [root,...root.querySelectorAll('*')]){
  if(!tags.has(node.localName))throw Error('SVG must contain only basic shapes and groups.');
  for(const attr of [...node.attributes])if(!attrs.has(attr.name)||/url\s*\(|javascript:|https?:|data:/i.test(attr.value)&&attr.name!=='xmlns')node.removeAttribute(attr.name);
 }
 root.setAttribute('xmlns','http://www.w3.org/2000/svg');
 return new XMLSerializer().serializeToString(root);
}
$('reference-file').onchange=async()=>{
 const f=$('reference-file').files[0];if(!f)return;
 try{
  if(f.size>8*1024*1024)throw Error('Reference must be under 8 MB.');
  let blob=f;if(f.type==='image/svg+xml'||/\.svg$/i.test(f.name))blob=new Blob([sanitizedSvg(await f.text())],{type:'image/svg+xml'});
  else if(!/^image\/(png|jpeg|webp)$/.test(f.type))throw Error('Choose PNG, JPEG, WebP, or basic SVG.');
  const url=URL.createObjectURL(blob),im=new Image();
  try{im.src=url;await im.decode();if(!im.naturalWidth||!im.naturalHeight)throw Error('Image has no dimensions.');
   const rc=raster.getContext('2d',{willReadFrequently:true});rc.clearRect(0,0,256,256);rc.fillStyle='#fff';rc.fillRect(0,0,256,256);
   const scale=Math.min(240/im.naturalWidth,240/im.naturalHeight),w=im.naturalWidth*scale,h=im.naturalHeight*scale;
   rc.drawImage(im,(256-w)/2,(256-h)/2,w,h);reference=raster;
  }finally{URL.revokeObjectURL(url);}
  sync();drawEditor();status('Reference loaded locally. Trace or draw components over it.');
 }catch(e){status(e.message,true);}finally{$('reference-file').value='';}
};
function trace(mode){
 if(!reference)return;
 try{
  const data=raster.getContext('2d').getImageData(0,0,256,256).data,ps=traceRaster(data,256,256,{threshold:Number($('threshold').value),tolerance:Number($('simplify').value),mode});
  if(!ps.length)throw Error('No closed regions found. Adjust the threshold or trace manually.');
  const next=clone(recipe);next.components=ps.map((p,i)=>referenceComponent('trace-'+(i+1),'Traced region '+(i+1),p,{material:'iron'}));
  apply(next,ps.length+' editable regions traced.',next.components[0].id);
 }catch(e){status(e.message,true);}
}
$('trace-silhouette').onclick=()=>trace('silhouette');$('trace-regions').onclick=()=>trace('regions');
function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
$('export-png').onclick=()=>result?.canvas.toBlob(b=>{if(b)download(b,'reference-engraving.png');});
$('export-recipe').onclick=()=>download(new Blob([JSON.stringify(validateReferenceRecipe(recipe))],{type:'application/json'}),'reference-engraving.json');
$('apply-recipe').onclick=()=>{try{apply(JSON.parse($('recipe').value),'Recipe loaded.',null);}catch(e){status(e.message,true);}};
$('import-recipe').onchange=async()=>{try{const f=$('import-recipe').files[0];if(f){if(f.size>128*1024)throw Error('Recipe must be under 128 KB.');apply(JSON.parse(await f.text()),'Recipe loaded.',null);}}catch(e){status(e.message,true);}finally{$('import-recipe').value='';}};
$('copy-recipe').onclick=async()=>{try{await navigator.clipboard.writeText($('recipe').value);status('Recipe copied.');}catch{$('recipe').select();status('Select and copy the recipe manually.');}};
sync();draw();
