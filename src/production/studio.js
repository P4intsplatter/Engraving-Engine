import {commodityCatalog} from '../templates/commodities/catalog.js';
import {rasterTypes,rasterFormat,makeRequest,preparePixels,fitRect,exportPlan,makeZip,saveBatchAsset,batchFiles} from './core.js';
const $=id=>document.getElementById(id), enc=new TextEncoder();
const refPaths={canned_peaches:'references/canned_peaches.jpg',cornmeal:'references/cornmeal.png',hard_tack:'references/hard_tack.jpg',coffee_beans:'references/Coffee_beans.png',dried_beans:'references/dried_beans.png'};
const batch=new Map(),thumbs=new Map();
let saving=false;
let base,role,source=null,request=null,candidate=null,processed=null,epoch=0,sourceURL=null,rawURL=null;
function say(t){$('status').textContent=t;}
function updateButtons(){const direct=$('fidelity').value==='direct',valid=!!request&&!!source;
 $('provider').disabled=direct;$('model').disabled=direct;$('direction').disabled=direct;$('generationHelp').hidden=direct;$('directHelp').hidden=!direct;$('request').textContent=direct?'Use reference as candidate':'Prepare request';
 $('candidate').disabled=!valid||direct;$('pasteCandidate').disabled=!valid||direct;$('copySource').disabled=!source;$('copy').disabled=!valid||direct;$('packet').disabled=!valid;$('saveAsset').disabled=!processed||saving;$('saveAsset').textContent=batch.has($('asset').value)?'Replace saved asset':'Save to batch';$('export').disabled=!batch.size||saving;$('clearBatch').disabled=!batch.size||saving;}
function resetCandidate(){if(candidate)candidate.bitmap.close();candidate=processed=null;$('candidate').value='';$('raw').hidden=true;$('rawEmpty').hidden=false;if(rawURL){URL.revokeObjectURL(rawURL);rawURL=null}for(const id of ['small','output','dark','big']){let c=$(id);c.getContext('2d').clearRect(0,0,c.width,c.height)}$('processing').textContent='';updateButtons();}
function invalidate(){epoch++;request=null;$('prompt').textContent='';$('promptPanel').open=false;resetCandidate();}
const sha=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
function download(blob,name){let u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),10000)}
async function readImage(blob,name){if(blob.size>16*1024*1024)throw Error('Maximum input size is 16 MiB');let bytes=new Uint8Array(await blob.arrayBuffer()),ext=rasterFormat(bytes),image=new Blob([bytes],{type:rasterTypes[ext]});let bitmap=await createImageBitmap(image);if(bitmap.width*bitmap.height>16_000_000){bitmap.close();throw Error('Maximum decoded image size is 16 megapixels')}return {bytes,ext,image,bitmap,name,sha256:await sha(bytes)};}
function clearSource(){if(source){source.bitmap.close();source=null}if(sourceURL){URL.revokeObjectURL(sourceURL);sourceURL=null}$('sourcePreview').hidden=true;$('sourceEmpty').hidden=false;$('sourceName').textContent='';$('downloadSource').hidden=true;updateButtons();}
async function setSource(blob,name,path=null){invalidate();const expected=epoch;clearSource();try{let s=await readImage(blob,name);if(expected!==epoch){s.bitmap.close();return;}source={...s,path};sourceURL=URL.createObjectURL(s.image);$('sourcePreview').src=sourceURL;$('sourcePreview').hidden=false;$('sourceEmpty').hidden=true;$('sourceName').textContent=name;$('downloadSource').href=sourceURL;$('downloadSource').download=name;$('downloadSource').hidden=false;say('Reference ready.');updateButtons();}catch(e){say(e.message);}}
async function selectAsset(){invalidate();clearSource();$('source').value='';$('direction').value='';let path=refPaths[$('asset').value],t=epoch;if(!path){say('Paste or upload a subject reference.');return;}try{let r=await fetch(path);if(!r.ok)throw Error('Could not load reference');let blob=await r.blob();if(t===epoch)await setSource(blob,path.split('/').at(-1),path);}catch(e){if(t===epoch)say('Paste or upload a reference manually.');}}
function renderProcessed(){if(!candidate)return;processed=null;const b=candidate.bitmap;let cv=document.createElement('canvas');cv.width=b.width;cv.height=b.height;let ctx=cv.getContext('2d',{willReadFrequently:true});ctx.drawImage(b,0,0);const im=ctx.getImageData(0,0,cv.width,cv.height),result=preparePixels(im.data,cv.width,cv.height,{removeBackground:$('remove').checked,removeDebris:$('debris').checked});im.data.set(result.data);ctx.putImageData(im,0,0);
 for(const id of ['small','output','dark','big']){let c=$(id),t=c.getContext('2d');t.clearRect(0,0,c.width,c.height);t.imageSmoothingEnabled=true;t.imageSmoothingQuality='high';let r=fitRect(result.bounds,c.width,c.height,Math.max(1,Math.round(c.width*6/80)));t.drawImage(cv,result.bounds.x,result.bounds.y,result.bounds.width,result.bounds.height,r.x,r.y,r.width,r.height);}
 processed={treatment:result.treatment,warning:result.warning,removeBackground:$('remove').checked,removeDebris:$('debris').checked,debris:result.debris};$('processing').textContent=[result.treatment,result.debris.removedComponents?('Removed '+result.debris.removedComponents+' distant fragment(s), '+result.debris.removedPixels+' pixels'):null,result.warning].filter(Boolean).join('. ');updateButtons();say('Review the processed candidate, then save it to the batch.');}
function guard(fn){return async(...a)=>{try{await fn(...a)}catch(e){say(e.message);updateButtons();}};}
$('asset').addEventListener('change',guard(selectAsset));$('source').addEventListener('change',guard(async()=>{const f=$('source').files[0];if(f)await setSource(f,f.name);}));
for(const id of ['fidelity','direction','provider','model'])$(id).addEventListener('input',()=>{invalidate();say('Prepare a new request for the changed direction.');});
async function installCandidate(blob,name){
 const t=++epoch;resetCandidate();let c=await readImage(blob,name);
 if(t!==epoch){c.bitmap.close();return;}
 candidate=c;rawURL=URL.createObjectURL(c.image);$('raw').src=rawURL;$('raw').hidden=false;$('rawEmpty').hidden=true;renderProcessed();
}
$('request').addEventListener('click',guard(async()=>{if(!source)throw Error('Choose a subject reference first.');invalidate();
 let item=commodityCatalog.find(x=>x.id===$('asset').value);
 request=makeRequest({id:item.id,name:item.name,base,role,fidelity:$('fidelity').value,direction:$('direction').value,provider:$('provider').value,model:$('model').value,source:{filename:source.name,path:source.path,sha256:source.sha256},requestId:crypto.randomUUID()});
 $('prompt').textContent=request.prompt;$('promptPanel').open=!!request.prompt;updateButtons();
 if(request.fidelity==='direct'){await installCandidate(source.image,source.name);}
 else say('Request ready. Generate using '+request.provider+'.');
}));
$('copy').addEventListener('click',guard(async()=>{await navigator.clipboard.writeText(request.prompt);say('Prompt copied.');}));$('packet').addEventListener('click',guard(()=>download(new Blob([JSON.stringify(request,null,2)],{type:'application/json'}),request.assetId+'-request.json')));
$('candidate').addEventListener('change',guard(async()=>{const f=$('candidate').files[0];if(!f||!request||request.fidelity==='direct')return;await installCandidate(f,f.name);}));
for(const id of ['remove','debris'])$(id).addEventListener('change',guard(()=>{processed=null;updateButtons();renderProcessed();}));
// Use a real clipboard image, never a copied URL or HTML. File upload remains a fallback.
const isCandidateReady=()=>request&&request.fidelity!=='direct'&&source;
async function importClipboard(blob,target){
 const t=epoch;const ext=rasterFormat(new Uint8Array(await blob.slice(0,12).arrayBuffer()));if(t!==epoch)throw Error('Selection changed. Paste again.');
 const name='clipboard-'+target+'.'+ext;
 if(target==='source'){ $('source').value='';await setSource(blob,name); }
 else{if(!isCandidateReady())throw Error('Prepare a generation request before pasting a candidate.');await installCandidate(blob,name);}
}
function pasteTarget(event){
 if(event.target.closest?.('#sourceZone,#pasteSource'))return 'source';
 if(event.target.closest?.('#candidateZone,#pasteCandidate'))return 'candidate';
 if(event.target.closest?.('input,textarea,select,[contenteditable="true"]'))return null;
 return isCandidateReady()?'candidate':'source';
}
document.addEventListener('paste',guard(async event=>{
 const target=pasteTarget(event);
 if(!target)return;
 const blob=Array.from(event.clipboardData?.items||[]).find(item=>item.kind==='file'&&item.type.startsWith('image/'))?.getAsFile()||Array.from(event.clipboardData?.files||[]).find(file=>file.type.startsWith('image/'));
 if(!blob)return;
 event.preventDefault();await importClipboard(blob,target);
}));
async function pasteButton(target){
 const zone=$(target==='source'?'sourceZone':'candidateZone');zone.focus();
 if(!navigator.clipboard?.read){say('Press Ctrl+V (Cmd+V on Mac) in the highlighted image area, or upload a file.');return;}
 const t=epoch;let items;
 try{items=await navigator.clipboard.read();}catch{say('Clipboard access unavailable. Press Ctrl+V (Cmd+V on Mac) in the highlighted area, or upload a file.');return;}
 const typeOrder=['image/png','image/jpeg','image/webp'];
 for(const item of items){const type=typeOrder.find(t=>item.types.includes(t));if(type){const blob=await item.getType(type);if(t!==epoch)throw Error('Selection changed. Paste again.');await importClipboard(blob,target);return;}}
 say('No supported image on the clipboard. Use Copy image in the generator, not Copy link.');
}
$('pasteSource').addEventListener('click',guard(()=>pasteButton('source')));
$('pasteCandidate').addEventListener('click',guard(()=>pasteButton('candidate')));
async function pngForClipboard(blob){
 if(blob.type==='image/png')return blob;
 const bitmap=await createImageBitmap(blob);
 try{const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;canvas.getContext('2d').drawImage(bitmap,0,0);return await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('Image conversion failed')),'image/png'));}finally{bitmap.close();}
}
async function copyImage(pngPromise){
 if(!navigator.clipboard?.write||typeof ClipboardItem==='undefined')throw Error('Image clipboard is not available; use the download link instead.');
 await navigator.clipboard.write([new ClipboardItem({'image/png':pngPromise})]);say('Image copied. Paste it into your generator.');
}
$('copySource').addEventListener('click',guard(()=>{if(source)return copyImage(pngForClipboard(source.image));}));
$('copyBenchmark').addEventListener('click',guard(()=>copyImage(fetch('benchmarks/g0/benchmark-01.png').then(r=>{if(!r.ok)throw Error('Benchmark unavailable');return r.blob();}).then(pngForClipboard))));

function renderBatch(){
 const list=$('batchList');list.replaceChildren();
 for(const u of thumbs.values())URL.revokeObjectURL(u);thumbs.clear();
 for(const [id,entry] of batch){
  const li=document.createElement('li'),img=document.createElement('img'),name=document.createElement('span'),remove=document.createElement('button');
  const u=URL.createObjectURL(new Blob([entry.derivative],{type:'image/png'}));thumbs.set(id,u);img.src=u;img.alt='';
  name.textContent=entry.manifest.request.assetName;remove.type='button';remove.className='secondary';remove.textContent='Remove';remove.setAttribute('aria-label','Remove '+name.textContent);
  remove.addEventListener('click',()=>{if(confirm('Remove '+name.textContent+' from this batch?')){batch.delete(id);renderBatch();say('Removed from batch.');}});
  li.append(img,name,remove);list.append(li);
 }
 $('batchCount').textContent='('+batch.size+')';$('batchEmpty').hidden=!!batch.size;updateButtons();
}
window.addEventListener('beforeunload',event=>{if(batch.size||saving){event.preventDefault();event.returnValue='';}});
$('saveAsset').addEventListener('click',guard(async()=>{
 if(!request||!processed||!candidate||saving)throw Error('Review a candidate first.');
 const t=epoch,req=request,master=candidate,settings=processed,replace=batch.has(req.assetId);
 if(replace&&!confirm('Replace the saved '+req.assetName+' with this candidate?'))return;
 saving=true;updateButtons();
 try{
  const png=await new Promise((resolve,reject)=>$('output').toBlob(b=>b?resolve(b):reject(Error('PNG export failed')),'image/png')),bytes=new Uint8Array(await png.arrayBuffer()),hash=await sha(bytes);
  if(t!==epoch||req!==request||master!==candidate||settings!==processed)throw Error('Candidate changed while saving; review it again.');
  const manifest=exportPlan({request:req,approved:true,masterExt:master.ext,masterSha:master.sha256,masterWidth:master.bitmap.width,masterHeight:master.bitmap.height,derivativeSha:hash,...settings});
  saveBatchAsset(batch,{manifest,master:master.bytes,derivative:bytes},{replace});renderBatch();say(req.assetName+' saved. Select the next commodity or download the batch.');
 }finally{saving=false;updateButtons();}
}));
$('export').addEventListener('click',guard(()=>{
 const archive=makeZip(batchFiles(batch));download(archive,'engraving-batch-'+new Date().toISOString().slice(0,10)+'.zip');say('Batch download requested. Keep it before clearing the session.');
}));
$('clearBatch').addEventListener('click',()=>{if(batch.size&&confirm('Clear all saved assets from this tab? Make sure you downloaded the batch first.')){batch.clear();renderBatch();say('Batch cleared.');}});
try{[base,role]=await Promise.all(['profiles/d2d-1870s.json','profiles/commodity-inventory-v1.1.json'].map(async path=>{let r=await fetch(path);if(!r.ok)throw Error('Could not load profile');return r.json()}));for(let item of commodityCatalog){let o=document.createElement('option');o.value=item.id;o.textContent=item.name;$('asset').append(o);}$('asset').value='canned_peaches';await selectAsset();}catch(e){say(e.message);$('request').disabled=true;}
