import {EngravingEngine,defaultReferenceRecipe,referenceComponent,profiles,commodityCatalog} from '../src/engine.js';
import {referenceMaterials,validateReferenceRecipe} from '../src/reference/recipe.js';
import {componentPath,bounds,translateComponents} from '../src/reference/geometry.js';
import {commodityPath,libraryFilename,latestLocalRecipe,loadLibraryRecipe} from '../src/reference/library.js';
import {traceShadedRaster} from '../src/reference/tones.js';
import {traceRaster} from '../src/reference/trace.js';
const $=id=>document.getElementById(id),engine=new EngravingEngine(),canvas=$('editor'),ctx=canvas.getContext('2d');
const raster=document.createElement('canvas');raster.width=raster.height=256;
let reference=null,recipe=validateReferenceRecipe(defaultReferenceRecipe()),selected=recipe.components[0]?.id??null,ringIndex=-1,vertex=-1,draft=null,drag=null,history=[],sequence=1,result=null,frame=0;
let zoom=1,origin=[0,0],editorMode='vertices';
let batch=new Set(selected?[selected]:[]);
let baseline=JSON.stringify(recipe),source='New path',loading=false;
const storageKey='engraving-reference-constructions-v1';
const clone=x=>JSON.parse(JSON.stringify(x)),current=()=>recipe.components.find(c=>c.id===selected),ring=()=>{const c=current();return c?(ringIndex<0?c.points:c.holes[ringIndex]):null;};
function status(s,error=false){$('status').textContent=s;$('status').classList.toggle('error',error);}
function remember(old=recipe){history.push(clone(old));if(history.length>24)history.shift();}
function apply(next,message='',select=selected,record=true,reset=false){
 try{const v=validateReferenceRecipe(next);if(record)remember();recipe=v;selected=v.components.some(c=>c.id===select)?select:v.components.at(-1)?.id??null;
  batch=reset?new Set():new Set([...batch].filter(id=>v.components.some(c=>c.id===id)));
  if(selected&&!batch.has(selected)){batch=new Set([selected]);}
  ringIndex=-1;vertex=-1;draft=null;sync();draw();status(message);return true;}
 catch(e){status(e.message,true);return false;}
}
function mutate(fn,message=''){const next=clone(recipe);try{fn(next);apply(next,message);}catch(e){status(e.message,true);}}
function newId(){let id;do{id='part-'+sequence++;}while(recipe.components.some(c=>c.id===id));return id;}
function drawEditor(){
 ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,512,512);ctx.fillStyle='#f5efdf';ctx.fillRect(0,0,512,512);
 ctx.setTransform(2*zoom,0,0,2*zoom,-2*zoom*origin[0],-2*zoom*origin[1]);
 if(reference){ctx.globalAlpha=Number($('opacity').value)/100;ctx.drawImage(reference,0,0,256,256);ctx.globalAlpha=1;}
 for(const c of recipe.components){
  const active=batch.has(c.id),p=new Path2D(componentPath(c));
  ctx.fillStyle=active?'rgba(66,111,131,.18)':'rgba(74,83,58,.08)';if(!c.inkOnly)ctx.fill(p);
  ctx.strokeStyle=active?'#356c82':'#777763';ctx.lineWidth=(active?1.35:.75)/zoom;ctx.stroke(p);
 }
 for(const points of recipe.contours??[]){
  ctx.strokeStyle='#a16d38';ctx.lineWidth=1.5;ctx.setLineDash([4,2]);ctx.stroke(new Path2D(componentPath({points,holes:[]})));ctx.setLineDash([]);
 }
 const ps=batch.size===1&&editorMode==='vertices'?ring():null;
 if(ps)for(let i=0;i<ps.length;i++){const [x,y]=ps[i];ctx.fillStyle=i===vertex?'#bd674b':'#fffaf0';ctx.strokeStyle='#356c82';ctx.lineWidth=1/zoom;ctx.beginPath();ctx.arc(x,y,2.1/zoom,0,Math.PI*2);ctx.fill();ctx.stroke();}
 if(draft?.points.length){
  ctx.beginPath();draft.points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.strokeStyle='#b75c3f';ctx.lineWidth=1.4/zoom;ctx.stroke();
  for(const [x,y] of draft.points){ctx.fillStyle='#b75c3f';ctx.beginPath();ctx.arc(x,y,2/zoom,0,Math.PI*2);ctx.fill();}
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
  const row=document.createElement('div'),check=document.createElement('input'),b=document.createElement('button'),s=document.createElement('span'),m=document.createElement('small');
  row.className='component-row';check.type='checkbox';check.checked=batch.has(c.id);check.setAttribute('aria-label','Select '+c.name);check.dataset.selectComponent=c.id;
  check.addEventListener('change',()=>{
   if(check.checked){batch.add(c.id);selected=c.id;}else{batch.delete(c.id);if(selected===c.id)selected=[...batch].at(-1)??null;}
   ringIndex=-1;vertex=-1;draft=null;sync();drawEditor();
  });
  s.textContent=c.name;m.textContent=c.inkOnly?'outline':c.toneField?'stippling':c.material;b.append(s,m);b.setAttribute('aria-pressed',String(batch.has(c.id)));b.classList.toggle('primary',c.id===selected);b.dataset.component=c.id;
  b.addEventListener('click',()=>{selected=c.id;batch=new Set([c.id]);ringIndex=-1;vertex=-1;draft=null;sync();drawEditor();});
  row.append(check,b);return row;
 }));
 $('component-count').textContent=recipe.components.length+' / 32';
 $('selected-count').textContent=batch.size+' selected';
 $('select-all').disabled=!recipe.components.length||batch.size===recipe.components.length;
 $('clear-selection').disabled=!batch.size;
 const c=current(),idx=recipe.components.indexOf(c),single=!!c&&batch.size===1,parts=recipe.components.filter(c=>batch.has(c.id));
 $('batch-help').textContent=batch.size>1?'Editing '+batch.size+' selected components.':'';
 $('remove-tone').disabled=!parts.some(p=>p.toneField&&!p.inkOnly);
 $('layer-type').disabled=!parts.length;$('layer-type').value=parts.length&&parts.every(p=>!!p.inkOnly===!!parts[0].inkOnly)?(parts[0].inkOnly?'outline':'filled'):'';
 for(const id of ['component-name','depth','angle','ring','apply-points','points','draw-hole','delete-component'])$(id).disabled=!single;
 for(const id of ['material','surface'])$(id).disabled=!parts.length;
 $('move-down').disabled=!single||idx<=0;$('move-up').disabled=!single||idx===recipe.components.length-1;
 $('ring').replaceChildren();
 if(single){
  $('component-name').value=c.name;$('depth').value=c.depth;$('angle').value=c.angle;
  $('depth').disabled=c.surface==='flat';$('depth-value').value=c.depth.toFixed(2);$('angle-value').value=c.angle+'°';
  for(let i=-1;i<c.holes.length;i++){const opt=document.createElement('option');opt.value=i;opt.textContent=i<0?'Outer outline':'Cutout '+(i+1);$('ring').append(opt);}
  $('ring').value=ringIndex;$('points').value=JSON.stringify(ring());
 }else{$('component-name').value='';$('points').value='';$('depth-value').value='—';$('angle-value').value='—';}
 for(const key of ['material','surface'])$(key).value=parts.length&&parts.every(p=>p[key]===parts[0][key])?parts[0][key]:'';
 $('delete-hole').disabled=!single||ringIndex<0;$('insert-vertex').disabled=!single||vertex<0||ring()?.length>=128;$('delete-vertex').disabled=!single||vertex<0||ring()?.length<=3;
 $('finish').disabled=!draft||draft.points.length<3;$('cancel').disabled=!draft;$('undo-point').disabled=!draft?.points.length;$('undo').disabled=!history.length;
 $('draw-component').disabled=!!draft||recipe.components.length>=32;$('draw-hole').disabled=!!draft||!single||c.holes.length>=8;
 $('draw-component').classList.toggle('drawing-active',draft?.kind==='component');$('draw-hole').classList.toggle('drawing-active',draft?.kind==='hole');
 $('editor-help').classList.toggle('drawing-active',!!draft);
 $('editor-help').textContent=draft?(draft.kind==='hole'?'Drawing cutout':'Drawing component')+' · '+draft.points.length+' vertices. Click the canvas; Finish after 3 or more.':editorMode==='move'?'Drag a selected component or group to move it.':editorMode==='pan'?'Drag the view to inspect another area.':'Select a component, then drag a vertex or edit its coordinate list.';
 for(const [id,mode] of [['edit-points','vertices'],['move-object','move'],['pan-editor','pan']]){$(id).setAttribute('aria-pressed',String(editorMode===mode));$(id).disabled=!!draft||(mode==='pan'&&zoom===1);}
 $('zoom-editor').setAttribute('aria-pressed',String(zoom>1));canvas.dataset.mode=draft?'vertices':editorMode;
 $('trace-shaded').disabled=!reference;$('trace-silhouette').disabled=!reference;$('trace-regions').disabled=!reference;$('trace-contour').disabled=!reference;$('clear-contour').disabled=!(recipe.contours?.length);
 $('contour-info').textContent=(recipe.contours?.length??0)+' exterior paths';
 $('commodity-id').value=recipe.commodityId??'';
 $('commodity-source').textContent=JSON.stringify(recipe)===baseline?source:'Unsaved edits · '+commodityName(recipe.commodityId);
 $('load-repository').disabled=loading||!recipe.commodityId;$('commodity-id').disabled=loading;
 $('export-recipe').disabled=!(recipe.components.length||recipe.contours?.length);
 $('style').value=recipe.style;
 for(const [id,,fallback] of controls){const v=recipe.overrides[id]??profiles[recipe.style][id]??fallback;$(id).value=v;$(id+'-value').value=id.startsWith('light')?v+'°':Number(v).toFixed(2);}
}
const controls=[['lightAngle','Light azimuth',-135,-180,180,5],['lightElevation','Light elevation',48,15,75,3],['density','Line density',1.15,.4,2,.05],['weight','Line weight',.85,.4,2,.05],['contrast','Contrast',1.1,.65,1.6,.05]];
$('material').append(new Option('Mixed — choose a material',''));$('material').options[0].disabled=true;
for(const m of referenceMaterials){const opt=document.createElement('option');opt.value=m;opt.textContent=m[0].toUpperCase()+m.slice(1);$('material').append(opt);}
for(const [id,label,fallback,min,max,step] of controls){
 const l=document.createElement('label'),o=document.createElement('output'),inp=document.createElement('input');l.textContent=label;o.id=id+'-value';inp.type='range';Object.assign(inp,{id,min,max,step,value:fallback});l.append(o,inp);$('lighting').append(l);
 inp.addEventListener('input',()=>{$(id+'-value').value=id.startsWith('light')?inp.value+'°':Number(inp.value).toFixed(2);recipe.overrides[id]=Number(inp.value);queue();});
 inp.addEventListener('change',()=>{recipe=validateReferenceRecipe(recipe);});
}
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
function screenPoint(e){const b=canvas.getBoundingClientRect();return [(e.clientX-b.left)*256/b.width,(e.clientY-b.top)*256/b.height];}
function position(e){return screenPoint(e).map((v,i)=>Math.round(clamp(origin[i]+v/zoom,0,256)*100)/100);}
function setOrigin(p){origin=p.map(v=>clamp(v,0,256-256/zoom));}
function setMode(mode){if(drag||draft)return;editorMode=mode;vertex=-1;sync();drawEditor();}
$('edit-points').onclick=()=>setMode('vertices');
$('move-object').onclick=()=>setMode('move');
$('pan-editor').onclick=()=>setMode('pan');
$('zoom-editor').onclick=()=>{
 if(drag)return;
 if(zoom>1){zoom=1;origin=[0,0];if(editorMode==='pan')editorMode='vertices';}
 else{
  const parts=recipe.components.filter(c=>batch.has(c.id)),b=parts.length?bounds(parts.flatMap(c=>c.points)):[0,0,256,256];
  const center=vertex>=0&&ring()?.[vertex]?ring()[vertex]:[(b[0]+b[2])/2,(b[1]+b[3])/2];
  zoom=2.5;setOrigin(center.map(v=>v-128/zoom));
 }
 sync();drawEditor();
};
function capture(e,d){drag={...d,pointer:e.pointerId};canvas.setPointerCapture(e.pointerId);canvas.dataset.dragging='true';}
canvas.addEventListener('pointerdown',e=>{
 if(drag||e.button!==0)return;
 const p=position(e);
 if(draft){if(draft.points.length<128){draft.points.push(p);sync();drawEditor();}return;}
 if(editorMode==='pan'){capture(e,{kind:'pan',start:screenPoint(e),origin:[...origin]});return;}
 const ps=batch.size===1?ring():null;
 const i=editorMode==='vertices'&&ps?ps.findIndex(q=>Math.hypot(p[0]-q[0],p[1]-q[1])<5/zoom):-1;
 if(i>=0){vertex=i;capture(e,{kind:'vertex',old:clone(recipe)});sync();drawEditor();return;}
 const screen=screenPoint(e),hits=[...recipe.components].reverse().filter(c=>ctx.isPointInPath(new Path2D(componentPath(c)),screen[0]*2,screen[1]*2));
 const hit=editorMode==='move'?(hits.find(c=>batch.has(c.id))??hits[0]):hits[0];
 if(hit){
  if(editorMode!=='move'||!batch.has(hit.id)){selected=hit.id;batch=new Set([hit.id]);ringIndex=-1;}
  vertex=-1;
  if(editorMode==='move')capture(e,{kind:'move',old:clone(recipe),start:p,ids:new Set(batch)});
  sync();drawEditor();
 }
});
canvas.addEventListener('pointermove',e=>{
 if(!drag||e.pointerId!==drag.pointer)return;
 if(drag.kind==='pan'){const p=screenPoint(e);setOrigin(drag.origin.map((v,i)=>v-(p[i]-drag.start[i])/zoom));}
 else if(drag.kind==='vertex')ring()[vertex]=position(e);
 else{
  const p=position(e),moved=new Map(translateComponents(drag.old.components.filter(c=>drag.ids.has(c.id)),p[0]-drag.start[0],p[1]-drag.start[1]).map(c=>[c.id,c]));
  recipe.components=drag.old.components.map(c=>moved.get(c.id)??c);
 }
 drawEditor();
});
function endDrag(e,cancel=false){
 if(!drag||e.pointerId!==drag.pointer)return;
 const action=drag;drag=null;canvas.dataset.dragging='false';
 if(action.kind==='pan'){if(cancel)origin=action.origin;drawEditor();return;}
 const old=action.old;
 if(cancel){recipe=old;sync();drawEditor();return;}
 try{recipe=validateReferenceRecipe(recipe);if(JSON.stringify(recipe)!==JSON.stringify(old))remember(old);sync();draw();status(action.kind==='move'?'Selection moved.':'Vertex updated.');}catch(e){recipe=old;sync();draw();status(e.message,true);}
}
canvas.addEventListener('pointerup',e=>endDrag(e));canvas.addEventListener('pointercancel',e=>endDrag(e,true));
$('draw-component').onclick=()=>{editorMode='vertices';draft={kind:'component',points:[]};vertex=-1;sync();drawEditor();};
$('draw-hole').onclick=()=>{if(current()){editorMode='vertices';draft={kind:'hole',points:[]};vertex=-1;sync();drawEditor();}};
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
for(const [id,key,numeric] of [['component-name','name',false],['depth','depth',true],['angle','angle',true]])$(id).onchange=()=>mutate(r=>{r.components.find(c=>c.id===selected)[key]=numeric?Number($(id).value):$(id).value;});
for(const key of ['material','surface'])$(key).onchange=()=>{
 const value=$(key).value;if(!value)return;
 mutate(r=>{for(const c of r.components)if(batch.has(c.id))c[key]=value;},key+' set on '+batch.size+' component(s).');
};
$('layer-type').onchange=()=>mutate(r=>{for(const c of r.components)if(batch.has(c.id)){if($('layer-type').value==='outline')c.inkOnly=true;else delete c.inkOnly;}},'Layer type updated.');
$('select-all').onclick=()=>{batch=new Set(recipe.components.map(c=>c.id));selected=selected??recipe.components[0]?.id??null;ringIndex=-1;vertex=-1;draft=null;sync();drawEditor();};
$('clear-selection').onclick=()=>{batch.clear();selected=null;ringIndex=-1;vertex=-1;draft=null;sync();drawEditor();};
$('opacity').oninput=()=>{$('opacity-value').value=$('opacity').value+'%';drawEditor();};
$('tone-sensitivity').oninput=()=>{$('tone-sensitivity-value').value=$('tone-sensitivity').value;};
$('style').onchange=()=>mutate(r=>{r.style=$('style').value;});
for(const id of ['resolution','view','background'])$(id).onchange=draw;
function sanitizedSvg(text){
 if(/<!DOCTYPE|<!ENTITY/i.test(text))throw Error('SVG declarations not supported.');
 const xml=new DOMParser().parseFromString(text,'image/svg+xml'),root=xml.documentElement;
 if(root.localName!=='svg'||xml.querySelector('parsererror'))throw Error('Invalid SVG.');
 const tags=new Set(['svg','g','path','rect','circle','ellipse','polygon','polyline','line','title','desc','defs','linearGradient','radialGradient','stop']);
 const attrs=new Set(['xmlns','viewBox','width','height','x','y','x1','y1','x2','y2','cx','cy','r','rx','ry','d','points','transform','fill','fill-rule','fill-opacity','stroke','stroke-width','stroke-linejoin','stroke-linecap','stroke-opacity','opacity','preserveAspectRatio','id','gradientUnits','gradientTransform','offset','stop-color','stop-opacity','fx','fy','fr','spreadMethod']);
 for(const node of [root,...root.querySelectorAll('*')]){
  if(!tags.has(node.localName))throw Error('SVG must contain only basic shapes and groups.');
  for(const attr of [...node.attributes])if(!attrs.has(attr.name)||((/url\s*\(|javascript:|https?:|data:/i.test(attr.value)&&attr.name!=='xmlns')&&!(['fill','stroke'].includes(attr.name)&&/^url\(#[a-zA-Z0-9_.:-]+\)$/.test(attr.value))))node.removeAttribute(attr.name);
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
function traceId(prefix,i){return $('trace-action').value==='replace'||!recipe.components.length?prefix+'-'+(i+1):newId();}
function addTrace(parts,message){
 const next=clone(recipe);if($('trace-action').value==='replace'){next.components=[];delete next.contours;}
 next.components.push(...parts);apply(next,message,parts[0].id,true,true);
}
function trace(mode){
 if(!reference)return;
 try{
  const data=raster.getContext('2d').getImageData(0,0,256,256).data,ps=traceRaster(data,256,256,{threshold:Number($('threshold').value),tolerance:Number($('simplify').value),mode});
  if(!ps.length)throw Error('No closed regions found. Adjust the threshold or trace manually.');
  const outline=$('trace-action').value==='add'&&(recipe.components.length>0||recipe.contours?.length>0);
  addTrace(ps.map((p,i)=>referenceComponent(traceId('trace',i),(outline?'Outline ':'Traced region ')+(i+1),p,{material:'iron',...(outline?{inkOnly:true}:{})})),ps.length+' editable '+(outline?'outline layer(s)':'region(s)')+' traced.');
 }catch(e){status(e.message,true);}
}
$('trace-silhouette').onclick=()=>trace('silhouette');$('trace-regions').onclick=()=>trace('regions');
$('trace-contour').onclick=()=>{
 if(!reference)return;
 try{
  const data=raster.getContext('2d').getImageData(0,0,256,256).data;
  const contours=traceRaster(data,256,256,{threshold:Number($('threshold').value),tolerance:Number($('simplify').value),mode:'silhouette',gapClose:Number($('contour-gap').value)});
  if(!contours.length)throw Error('No outer outline found. Adjust threshold or gap closing.');
  mutate(r=>{r.contours=contours;},contours.length+' exterior outline(s) added; interior preserved.');
 }catch(e){status(e.message,true);}
};
$('clear-contour').onclick=()=>mutate(r=>{delete r.contours;},'Exterior outlines removed.');
for(const item of commodityCatalog)$('commodity-id').append(new Option(item.name,item.id));
const commodityName=id=>commodityCatalog.find(c=>c.id===id)?.name??'Custom artwork';
function savedRecipes(){
 const raw=JSON.parse(localStorage.getItem(storageKey)??'[]');
 if(!Array.isArray(raw))throw Error('Saved constructions are invalid. Export your current recipe before clearing storage.');
 return raw.map(validateReferenceRecipe);
}
const saveKey=r=>JSON.stringify([r.commodityId??'',r.title??'']);
function storeDraft(r){
 const saved=savedRecipes(),key=saveKey(r),i=saved.findIndex(x=>saveKey(x)===key);
 if(i>=0)saved.splice(i,1);else if(saved.length>=100)throw Error('At most 100 saved constructions.');
 saved.push(r);localStorage.setItem(storageKey,JSON.stringify(saved));baseline=JSON.stringify(r);source='Saved locally';$('commodity-source').textContent=source;
}
function canSwitch(){
 return JSON.stringify(recipe)===baseline||window.confirm('Open another construction? Current edits are not saved. Undo can restore the geometry, but not the reference image.');
}
function openConstruction(next,label,{clearReference=true}={}){
 if(clearReference)reference=null;
 zoom=1;origin=[0,0];editorMode='vertices';
 source=label;
 if(apply(next,label,null,true,true)){baseline=JSON.stringify(recipe);$('commodity-source').textContent=source;}
}
async function openCommodity(id,repositoryOnly=false){
 if(loading)return;
 if(!canSwitch()){$('commodity-id').value=recipe.commodityId??'';return;}
 loading=true;$('commodity-id').disabled=true;$('load-repository').disabled=true;
 $('commodity-source').textContent='Looking for '+commodityName(id)+'…';
 const before=JSON.stringify(recipe);
 try{
  if(!repositoryOnly){
   let local=null;try{local=latestLocalRecipe(savedRecipes(),id);}catch(e){status('Browser drafts unavailable: '+e.message,true);}
   if(local){openConstruction(local,'Saved locally');return;}
  }
  const published=id?await loadLibraryRecipe(id):null;
  if(JSON.stringify(recipe)!==before)throw Error('Construction changed while loading. Try again.');
  if(published){openConstruction(published,'Repository path');return;}
  if(repositoryOnly){status('No published recipe at '+commodityPath(id)+'. Current construction unchanged.',true);return;}
  const blank=defaultReferenceRecipe();if(id){blank.commodityId=id;blank.title=commodityName(id);}
  openConstruction(blank,'New path');
 }catch(e){status(e.message,true);}
 finally{loading=false;$('commodity-id').disabled=false;$('commodity-id').value=recipe.commodityId??'';$('load-repository').disabled=!recipe.commodityId;$('commodity-source').textContent=JSON.stringify(recipe)===baseline?source:'Unsaved edits · '+commodityName(recipe.commodityId);}
}
$('commodity-id').onchange=()=>openCommodity($('commodity-id').value);
$('load-repository').onclick=()=>openCommodity(recipe.commodityId,true);
$('new-construction').onclick=()=>{
 if(!canSwitch())return;
 const r=defaultReferenceRecipe();if(recipe.commodityId){r.commodityId=recipe.commodityId;r.title=commodityName(r.commodityId);}
 openConstruction(r,'New path');status('Current path cleared. Saved copies unchanged.');
};
$('trace-shaded').onclick=()=>{
 if(!reference)return;
 try{
  const data=raster.getContext('2d').getImageData(0,0,256,256).data;
  const parts=traceShadedRaster(data,256,256,{sensitivity:Number($('tone-sensitivity').value),detail:Number($('tone-detail').value),tolerance:Number($('simplify').value),gapClose:Number($('contour-gap').value)});
  if(!parts.length)throw Error('No object detected. Lower background tolerance.');
  addTrace(parts.map((p,i)=>referenceComponent(traceId('shade',i),'Shaded form '+(i+1),p.points,{material:'paper',surface:'flat',toneField:p.toneField})),parts.length+' shaded layer(s) traced.');
 }catch(e){status(e.message,true);}
};
$('remove-tone').onclick=()=>mutate(r=>{for(const c of r.components)if(batch.has(c.id))delete c.toneField;},'Material shading applied.');
function filename(ext){
 const slug=(recipe.title??recipe.commodityId??'reference-engraving').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'reference-engraving';
 return slug+'.'+ext;
}
function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
$('export-png').onclick=()=>result?.canvas.toBlob(b=>{if(b)download(b,filename('png'));});
$('export-recipe').onclick=()=>{
 try{
  const r=validateReferenceRecipe({...recipe,title:recipe.title??commodityName(recipe.commodityId)});if(!r.components.length&&!r.contours?.length)throw Error('Draw or load a construction before saving a path.');
  const name=libraryFilename(r);download(new Blob([JSON.stringify(r)],{type:'application/json'}),name);
  let note='';if(r.title)try{recipe=r;storeDraft(r);sync();draw();}catch(e){note=' Browser draft could not be saved: '+e.message;}
  status('Downloaded '+name+'.'+note,!!note);
 }catch(e){status(e.message,true);}
};
$('apply-recipe').onclick=()=>{try{apply(JSON.parse($('recipe').value),'Recipe loaded (unsaved edits).',null,true,true);}catch(e){status(e.message,true);}};
$('import-recipe').onchange=async()=>{try{const f=$('import-recipe').files[0];if(f){if(f.size>128*1024)throw Error('Recipe must be under 128 KB.');const raw=JSON.parse(await f.text());if(!raw.commodityId&&recipe.commodityId)raw.commodityId=recipe.commodityId;const incoming=validateReferenceRecipe(raw);if(canSwitch())openConstruction(incoming,'Imported recipe · '+commodityName(incoming.commodityId),{clearReference:incoming.commodityId!==recipe.commodityId});}}catch(e){status(e.message,true);}finally{$('import-recipe').value='';}};
$('copy-recipe').onclick=async()=>{try{await navigator.clipboard.writeText($('recipe').value);status('Recipe copied.');}catch{$('recipe').select();status('Select and copy the recipe manually.');}};
sync();draw();
