// G1 authoring only; no game runtime or paid provider dependencies.
export const rasterTypes = Object.freeze({png:'image/png',jpg:'image/jpeg',webp:'image/webp'});
export function safeId(id){if(typeof id!=='string'||! /^[a-z0-9][a-z0-9_-]{0,63}$/.test(id))throw Error('Invalid asset ID');return id;}
export function rasterFormat(b){
 if(b.length>=8&&[137,80,78,71,13,10,26,10].every((v,i)=>b[i]===v))return 'png';
 if(b.length>=3&&b[0]===255&&b[1]===216&&b[2]===255)return 'jpg';
 if(b.length>=12&&String.fromCharCode(...b.slice(0,4))==='RIFF'&&String.fromCharCode(...b.slice(8,12))==='WEBP')return 'webp';
 throw Error('Choose a PNG, JPEG or WebP image.');
}
export const providers=Object.freeze(['ChatGPT','Gemini','Other']);
const modeText={
 restore:'Restore the existing engraving without reinterpreting it: preserve the original composition, engraved marks, text and proportions. Repair only obvious scan/background defects. Do not add decorative details.',
 reinterpret:'Redraw the subject as an original engraving in the target style. Preserve recognizable identity and essential features, but reconstruct form and markmaking rather than tracing the source.',
 reimagine:'Maintain the subject identity and period plausibility; allow substantial changes in composition, pose, framing and details to improve recognition and artistic quality.'
};
const modeAliases={faithful:'restore',interpreted:'reinterpret',creative:'reimagine'};
export function makeRequest({id,name,base,role,fidelity='reinterpret',direction='',source,requestId,provider='ChatGPT',model=''}){
 safeId(id);const mode=Object.hasOwn(modeAliases,fidelity)?modeAliases[fidelity]:fidelity;
 if((mode!=='direct'&&!Object.hasOwn(modeText,mode))||!source||!requestId||role.parent.profileId!==base.profileId||role.parent.profileVersion!==base.profileVersion)throw Error('Invalid request or incompatible profile');
 if(mode!=='direct'&&!providers.includes(provider))throw Error('Choose a generation provider');
 const direct=mode==='direct',restore=mode==='restore';
 const prompt=direct?'':[
 restore?`Restore ONE existing engraving of ${name} (asset ID: ${id}). Treat the subject reference as the original artwork.`:`Create ONE engraving of ${name} (asset ID: ${id}). The subject reference defines what to draw; the separate style benchmark defines the desired visual language.`,
 modeText[mode],
 ...(restore?['Do not restyle, redraft, or homogenize the existing engraving. Apply the benchmark only to material explicitly requiring restoration.']: [...base.styleClauses,...role.styleClauses]),
 restore?'Maintain the original framing and enclosed light regions; do not crop or recompose the original artwork.':`Composition: ${role.framing.composition}. Aspect ratio: ${role.framing.aspectRatio}. Background: ${role.framing.background}. Preserve enclosed highlights and light regions.`,
 ...(restore?[]:['Avoid:',...base.excludeClauses,...role.excludeClauses]),direction.trim()?'Additional artistic direction: '+direction.trim():'',
 'Return a single high-resolution image; no contact sheet.'].filter(Boolean).join('\n\n');
 return {schemaVersion:1,requestId,assetId:id,assetName:name,provider:direct?'Source (no generation)':provider,model:direct?'':String(model).trim(),profile:{id:base.profileId,version:base.profileVersion},role:{id:role.profileId,version:role.profileVersion},fidelity:mode,direction:direct?'':direction,source,styleReferenceIds:direct?[]:role.styleReferenceIds,prompt};
}
// Remove only small alpha islands remote from a clear, dominant subject. Nearby
// components (spill, shadow, disconnected details) are always left alone.
export function cleanDetached(data,w,h){
 const n=w*h,seen=new Uint8Array(n),q=new Uint32Array(n),components=[];
 let total=0;
 function walk(seed,erase=false){
  let head=0,tail=0,x0=w,y0=h,x1=-1,y1=-1;
  const push=p=>{if(erase){if(!data[p*4+3])return;data[p*4+3]=0;}else{if(seen[p]||!data[p*4+3])return;seen[p]=1;}q[tail++]=p;};
  push(seed);
  while(head<tail){let p=q[head++],x=p%w,y=Math.floor(p/w);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if((dx||dy)&&x+dx>=0&&x+dx<w&&y+dy>=0&&y+dy<h)push(p+dy*w+dx);
  }
  return {seed,area:tail,x0,x1,y0,y1};
 }
 for(let p=0;p<n;p++)if(!seen[p]&&data[p*4+3]){let c=walk(p);total+=c.area;components.push(c);if(components.length>20000)return {removedComponents:0,removedPixels:0,warning:'Too many detached islands for safe automatic cleanup; retained for review.'};}
 if(components.length<2)return {removedComponents:0,removedPixels:0,warning:null};
 let primary=components.reduce((a,b)=>a.area>b.area?a:b);
 if(primary.area<total*.65)return {removedComponents:0,removedPixels:0,warning:'No clear dominant subject; detached fragments retained.'};
 const margin=Math.max(3,Math.round(Math.min(w,h)*.025)),limit=Math.min(1024,Math.max(8,Math.floor(primary.area*.002)));
 let removedComponents=0,removedPixels=0,retained=0;
 for(let c of components){if(c===primary)continue;
  const gapX=Math.max(0,c.x0-primary.x1-1,primary.x0-c.x1-1),gapY=Math.max(0,c.y0-primary.y1-1,primary.y0-c.y1-1);
  if(Math.max(gapX,gapY)<margin)continue;
  if(c.area>limit){retained++;continue;}
  const removed=walk(c.seed,true);removedPixels+=removed.area;removedComponents++;
 }
 return {removedComponents,removedPixels,warning:retained?`${retained} distant larger fragment(s) retained for review.`:null};
}
const luma=(r,g,b)=>Math.round(.2126*r+.7152*g+.0722*b);
// Preserve grayscale and actual alpha. Remove only connected near-white exterior on a
// uniformly light border; never erase enclosed whites automatically. Manual wand
// seeds opt into a single four-connected near-white region at source resolution.
export const WAND_LIMIT=64;
function wandFill(data,w,h,seeds){
 if(!Array.isArray(seeds)||seeds.length>WAND_LIMIT)throw Error('Invalid wand selections');
 if(!seeds.length)return [];
 const queue=new Uint32Array(w*h);
 return seeds.map(({x,y,threshold=244})=>{
  if(!Number.isInteger(x)||x<0||x>=w||!Number.isInteger(y)||y<0||y>=h||
     !Number.isInteger(threshold)||threshold<220||threshold>255)throw Error('Invalid wand seed or white tolerance');
  let head=0,tail=0;
  const push=p=>{
   const i=p*4;
   // Already-transparent pixels are barriers, not bridges into other regions.
   if(!data[i+3]||Math.min(data[i],data[i+1],data[i+2])<threshold||
      Math.max(data[i],data[i+1],data[i+2])-Math.min(data[i],data[i+1],data[i+2])>12)return;
   data[i+3]=0;queue[tail++]=p;
  };
  push(y*w+x);
  while(head<tail){let p=queue[head++],px=p%w,py=Math.floor(p/w);
   if(px>0)push(p-1);if(px<w-1)push(p+1);if(py>0)push(p-w);if(py<h-1)push(p+w);
  }
  return {x,y,threshold,removedPixels:tail};
 });
}
export function preparePixels(input,w,h,{removeBackground=true,removeDebris=true,wandSeeds=[]}={}){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w*h>16_000_000||input.length!==w*h*4)throw Error('Invalid image dimensions');
 const data=new Uint8ClampedArray(input),n=w*h,edge=[];
 for(let x=0;x<w;x++){edge.push(x);if(h>1)edge.push((h-1)*w+x)}
 for(let y=1;y<h-1;y++){edge.push(y*w);if(w>1)edge.push(y*w+w-1)}
 const nearWhite=p=>{let i=p*4;return data[i+3]===0||(Math.min(data[i],data[i+1],data[i+2])>=244&&Math.max(data[i],data[i+1],data[i+2])-Math.min(data[i],data[i+1],data[i+2])<=12)};
 const alreadyAlpha=edge.some(p=>data[p*4+3]===0);
 let treatment='retained backdrop',warning=null;
 if(removeBackground&&alreadyAlpha)treatment='preserved source transparency';
 else if(removeBackground&&edge.filter(nearWhite).length/edge.length>=.98){
  let seen=new Uint8Array(n),queue=new Uint32Array(n),head=0,tail=0;
  const push=p=>{if(!seen[p]&&nearWhite(p)){seen[p]=1;queue[tail++]=p;data[p*4+3]=0;}};
  edge.forEach(push);
  while(head<tail){let p=queue[head++],x=p%w,y=Math.floor(p/w);if(x>0)push(p-1);if(x<w-1)push(p+1);if(y>0)push(p-w);if(y<h-1)push(p+w);}
  treatment='removed connected near-white exterior';
 }else if(removeBackground)warning='Border is not uniformly light. Backdrop retained; consider regenerating on white or transparent background.';
 const wandRemovals=wandFill(data,w,h,wandSeeds);
 if(warning&&wandRemovals.some(r=>r.removedPixels))warning='Automatic exterior removal skipped (non-uniform border); selected white areas removed manually. Review remaining backdrop.';
 const debris=removeDebris&&data.some((v,i)=>i%4===3&&v===0)?cleanDetached(data,w,h):{removedComponents:0,removedPixels:0,warning:null};
 if(debris.warning)warning=[warning,debris.warning].filter(Boolean).join(' ');
 let x0=w,y0=h,x1=-1,y1=-1;
 for(let p=0;p<n;p++){let i=p*4,v=luma(data[i],data[i+1],data[i+2]);data[i]=data[i+1]=data[i+2]=v;if(data[i+3]){let x=p%w,y=Math.floor(p/w);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}}
 if(x1<0)throw Error('No visible foreground. Choose another result or retain its backdrop.');
 if(x0===0||y0===0||x1===w-1||y1===h-1)warning=warning||'Visible pixels touch the source edge. Review possible clipping or leftover backdrop.';
 return {data,bounds:{x:x0,y:y0,width:x1-x0+1,height:y1-y0+1},treatment,warning,debris,wandRemovals};
}
export function fitRect(bounds,w,h,padding=6){
 if(![bounds.width,bounds.height,w,h].every(v=>Number.isFinite(v)&&v>0)||!Number.isFinite(padding)||padding<0||padding*2>=Math.min(w,h))throw Error('Invalid framing');
 let s=Math.min((w-2*padding)/bounds.width,(h-2*padding)/bounds.height),width=Math.max(1,Math.round(bounds.width*s)),height=Math.max(1,Math.round(bounds.height*s));return {x:Math.floor((w-width)/2),y:Math.floor((h-height)/2),width,height};
}
export function exportPlan({request,approved,rightsNote,masterExt,masterSha,masterWidth,masterHeight,derivativeSha,treatment,warning,removeBackground,removeDebris,debris,wandRemovals=[]}){
 if(!approved)throw Error('Approval required');
 const note=typeof rightsNote==='string'?rightsNote.trim():'';
 const id=safeId(request.assetId);if(!rasterTypes[masterExt]||! /^[0-9a-f]{64}$/.test(masterSha)||! /^[0-9a-f]{64}$/.test(derivativeSha))throw Error('Invalid file identity');
 if(request.fidelity==='direct'&&request.source.sha256!==masterSha)throw Error('Direct-use master must match source bytes');
 return {schemaVersion:1,assetId:id,assetType:'commodity',status:'approved',request,provider:request.provider,model:request.model||'',sourceRights:note||null,sourceReview:note?'recorded note':'owner-vetted workflow; no per-asset rights note supplied',review:{approved:true,approvedAt:new Date().toISOString(),warning},master:{path:`assets/masters/${id}/${safeId(request.requestId)}.${masterExt}`,sha256:masterSha,width:masterWidth,height:masterHeight},derivative:{path:`assets/commodities/${id}.png`,sha256:derivativeSha,width:80,height:80,format:'png'},processing:{version:wandRemovals.length?'g1.3':'g1.1',grayscale:true,contrast:'unchanged',threshold:false,removeBackground,removeDebris,debris,treatment,padding:6,...(wandRemovals.length?{wand:{connectivity:4,selections:wandRemovals}}:{})}};
}
// One accepted revision per asset ID. Callers decide whether to replace an existing entry.
export function saveBatchAsset(batch,entry,{replace=false}={}){
 const id=safeId(entry.manifest.assetId);
 if(entry.manifest.status!=='approved'||!entry.manifest.review?.approved)throw Error('Approval required');
 if(batch.has(id)&&!replace)throw Error('Asset already saved; confirm replacement');
 batch.set(id,entry);
}
export function batchFiles(batch){
 if(!batch.size)throw Error('Save at least one asset');
 const encode=value=>new TextEncoder().encode(JSON.stringify(value,null,2)+'\n');
 const files=[],assets=[];
 for(const [id,{manifest,master,derivative}] of batch){
  safeId(id);
  if(manifest.assetId!==id||manifest.status!=='approved'||!manifest.review?.approved)throw Error('Invalid batch entry');
  const metadata='metadata/'+id+'/';
  files.push({path:manifest.master.path,data:master},{path:manifest.derivative.path,data:derivative},{path:metadata+'manifest.json',data:encode(manifest)},{path:metadata+'request.json',data:encode(manifest.request)});
  assets.push({assetId:id,manifest:metadata+'manifest.json',master:manifest.master.path,derivative:manifest.derivative.path});
 }
 files.push({path:'manifest.json',data:encode({schemaVersion:1,packageType:'engraving-studio-batch',assets})});
 return files;
}
// ZIP store (no compression): local-file headers and central directory, ASCII safe paths.
const crcTable=Uint32Array.from({length:256},(_,i)=>{for(let j=0;j<8;j++)i=i&1?0xedb88320^(i>>>1):i>>>1;return i>>>0});
export function crc32(data){let c=0xffffffff;for(let b of data)c=crcTable[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
export function makeZip(files){
 const names=new Set(),locals=[],central=[];let offset=0,size=0;
 const enc=new TextEncoder();
 const header=n=>{const b=new Uint8Array(n);return [b,new DataView(b.buffer)]};
 for(const {path,data} of files){
  if(!/^[a-zA-Z0-9_./-]+$/.test(path)||path.startsWith('/')||path.split('/').some(p=>!p||p==='.'||p==='..')||names.has(path)||!(data instanceof Uint8Array))throw Error('Invalid ZIP entry');
  names.add(path);const name=enc.encode(path),crc=crc32(data);let [l,a]=header(30);a.setUint32(0,0x04034b50,true);a.setUint16(4,20,true);a.setUint32(14,crc,true);a.setUint32(18,data.length,true);a.setUint32(22,data.length,true);a.setUint16(26,name.length,true);locals.push(l,name,data);
  let [c,v]=header(46);v.setUint32(0,0x02014b50,true);v.setUint16(4,20,true);v.setUint16(6,20,true);v.setUint32(16,crc,true);v.setUint32(20,data.length,true);v.setUint32(24,data.length,true);v.setUint16(28,name.length,true);v.setUint32(42,offset,true);central.push(c,name);size+=46+name.length;offset+=30+name.length+data.length;
 }
 let [e,ev]=header(22);ev.setUint32(0,0x06054b50,true);ev.setUint16(8,files.length,true);ev.setUint16(10,files.length,true);ev.setUint32(12,size,true);ev.setUint32(16,offset,true);
 return new Blob([...locals,...central,e],{type:'application/zip'});
}
