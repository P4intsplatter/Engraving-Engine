// G1 authoring only; no game runtime or paid provider dependencies.
export const rasterTypes = Object.freeze({png:'image/png',jpg:'image/jpeg',webp:'image/webp'});
export function safeId(id){if(typeof id!=='string'||! /^[a-z0-9][a-z0-9_-]{0,63}$/.test(id))throw Error('Invalid asset ID');return id;}
export function rasterFormat(b){
 if(b.length>=8&&[137,80,78,71,13,10,26,10].every((v,i)=>b[i]===v))return 'png';
 if(b.length>=3&&b[0]===255&&b[1]===216&&b[2]===255)return 'jpg';
 if(b.length>=12&&String.fromCharCode(...b.slice(0,4))==='RIFF'&&String.fromCharCode(...b.slice(8,12))==='WEBP')return 'webp';
 throw Error('Choose a PNG, JPEG or WebP image.');
}
const fidelityText={faithful:'Preserve the reference silhouette, count, placement and proportions.',interpreted:'Keep its identity and composition, improving form and period-appropriate materials.',creative:'Maintain its identity; allow period-plausible changes in composition and detail.'};
export function makeRequest({id,name,base,role,fidelity='interpreted',direction='',source,requestId}){
 safeId(id);if(!fidelityText[fidelity]||!source||!requestId||role.parent.profileId!==base.profileId||role.parent.profileVersion!==base.profileVersion)throw Error('Invalid request or incompatible profile');
 const prompt=[`Create ONE original engraving of ${name} (asset ID: ${id}). The attached subject reference defines what to draw; the separate style benchmark defines how to draw it.`,...base.styleClauses,...role.styleClauses,fidelityText[fidelity],`Composition: ${role.framing.composition}. Aspect ratio: ${role.framing.aspectRatio}. Background: ${role.framing.background}. Preserve enclosed highlights and light regions.`,'Avoid:',...base.excludeClauses,...role.excludeClauses,direction.trim()?'Additional artistic direction: '+direction.trim():'','Return a single high-resolution image; no contact sheet.'].filter(Boolean).join('\n\n');
 return {schemaVersion:1,requestId,assetId:id,assetName:name,provider:'ChatGPT (manual)',profile:{id:base.profileId,version:base.profileVersion},role:{id:role.profileId,version:role.profileVersion},fidelity,direction,source,styleReferenceIds:role.styleReferenceIds,prompt};
}
const luma=(r,g,b)=>Math.round(.2126*r+.7152*g+.0722*b);
// Preserve grayscale and actual alpha. Remove only connected near-white exterior on a
// uniformly light border; never erase enclosed whites. Ambiguous scenes remain opaque.
export function preparePixels(input,w,h,{removeBackground=true}={}){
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
 let x0=w,y0=h,x1=-1,y1=-1;
 for(let p=0;p<n;p++){let i=p*4,v=luma(data[i],data[i+1],data[i+2]);data[i]=data[i+1]=data[i+2]=v;if(data[i+3]){let x=p%w,y=Math.floor(p/w);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}}
 if(x1<0)throw Error('No visible foreground. Choose another result or retain its backdrop.');
 if(x0===0||y0===0||x1===w-1||y1===h-1)warning=warning||'Visible pixels touch the source edge. Review possible clipping or leftover backdrop.';
 return {data,bounds:{x:x0,y:y0,width:x1-x0+1,height:y1-y0+1},treatment,warning};
}
export function fitRect(bounds,w,h,padding=6){
 if(![bounds.width,bounds.height,w,h].every(v=>Number.isFinite(v)&&v>0)||!Number.isFinite(padding)||padding<0||padding*2>=Math.min(w,h))throw Error('Invalid framing');
 let s=Math.min((w-2*padding)/bounds.width,(h-2*padding)/bounds.height),width=Math.max(1,Math.round(bounds.width*s)),height=Math.max(1,Math.round(bounds.height*s));return {x:Math.floor((w-width)/2),y:Math.floor((h-height)/2),width,height};
}
export function exportPlan({request,approved,rightsNote,masterExt,masterSha,masterWidth,masterHeight,derivativeSha,treatment,warning,removeBackground}){
 if(!approved||!rightsNote.trim())throw Error('Approval and source rights note required');
 const id=safeId(request.assetId);if(!rasterTypes[masterExt]||! /^[0-9a-f]{64}$/.test(masterSha)||! /^[0-9a-f]{64}$/.test(derivativeSha))throw Error('Invalid file identity');
 return {schemaVersion:1,assetId:id,assetType:'commodity',status:'approved',request,provider:request.provider,sourceRights: rightsNote.trim(),review:{approved:true,approvedAt:new Date().toISOString(),warning},master:{path:`assets/masters/${id}/${safeId(request.requestId)}.${masterExt}`,sha256:masterSha,width:masterWidth,height:masterHeight},derivative:{path:`assets/commodities/${id}.png`,sha256:derivativeSha,width:80,height:80,format:'png'},processing:{version:'g1.0',grayscale:true,contrast:'unchanged',threshold:false,removeBackground,treatment,padding:6}};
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
