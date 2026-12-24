import test from 'node:test';import assert from 'node:assert/strict';import {preparePixels,fitRect,rasterFormat,makeRequest,exportPlan,makeZip,crc32,saveBatchAsset,batchFiles} from '../src/production/core.js';
const img=(w,h,fill=255)=>new Uint8ClampedArray(w*h*4).map((_,i)=>i%4===3?255:fill);
test('connected exterior removed; enclosed white survives',()=>{let b=img(9,9);for(let y=2;y<=6;y++)for(let x=2;x<=6;x++)if(x===2||x===6||y===2||y===6)b.fill(0,(y*9+x)*4,(y*9+x)*4+3);let r=preparePixels(b,9,9);assert.equal(r.data[3],0);assert.equal(r.data[(4*9+4)*4+3],255);assert.deepEqual(r.bounds,{x:2,y:2,width:5,height:5});assert.equal(b[3],255);});
test('nonwhite background retained and grayscale preserved',()=>{let r=preparePixels(img(6,6,190),6,6);assert.equal(r.data[0],190);assert.equal(r.data[3],255);assert.ok(r.warning);});
test('transparent source preserved without flood fill',()=>{let b=img(5,5);b[3]=0;let r=preparePixels(b,5,5);assert.equal(r.data[7],255);assert.equal(r.treatment,'preserved source transparency');});
test('blank white candidate rejected; manual retain works',()=>{assert.throws(()=>preparePixels(img(5,5),5,5),/No visible/);assert.equal(preparePixels(img(5,5),5,5,{removeBackground:false}).data[3],255);});
test('fit preserves aspect within padding',()=>assert.deepEqual(fitRect({width:50,height:100},80,80,6),{x:23,y:6,width:34,height:68}));
test('raster signatures reject text',()=>{assert.equal(rasterFormat(new Uint8Array([255,216,255])),'jpg');assert.throws(()=>rasterFormat(new TextEncoder().encode('<svg>')));});
const req=makeRequest({id:'canned_peaches',name:'Canned Peaches',base:{profileId:'b',profileVersion:'1',styleClauses:['BASE'],excludeClauses:['NO']},role:{profileId:'r',profileVersion:'1',parent:{profileId:'b',profileVersion:'1'},styleClauses:['ROLE'],excludeClauses:['NEVER'],framing:{composition:'single object',aspectRatio:'square',background:'white'},styleReferenceIds:['style']},source:{filename:'a.png'},requestId:'test-id'});
test('request combines parent and role and identity',()=>{assert.match(req.prompt,/BASE/);assert.match(req.prompt,/ROLE/);assert.equal(req.assetId,'canned_peaches');});
test('approval required; rights note optional; exact master and derivative paths',()=>{let p={request:req,masterExt:'png',masterSha:'a'.repeat(64),derivativeSha:'b'.repeat(64),rightsNote:'owner-created',masterWidth:100,masterHeight:100};assert.throws(()=>exportPlan({...p,approved:false}));assert.equal(exportPlan({...p,approved:true,rightsNote:''}).sourceRights,null);let m=exportPlan({...p,approved:true});assert.equal(m.derivative.path,'assets/commodities/canned_peaches.png');assert.equal(m.master.path,'assets/masters/canned_peaches/test-id.png');});
test('ZIP CRC, header and unsafe path checks',async()=>{const data=new TextEncoder().encode('123456789');assert.equal(crc32(data),0xcbf43926);assert.throws(()=>makeZip([{path:'../no',data}]));const b=new Uint8Array(await makeZip([{path:'manifest.json',data}]).arrayBuffer());let v=new DataView(b.buffer);assert.equal(v.getUint32(0,true),0x04034b50);assert.equal(v.getUint32(14,true),0xcbf43926);assert.equal(v.getUint32(b.length-22,true),0x06054b50);});

const transparent=(w,h)=>new Uint8ClampedArray(w*h*4);
function rect(b,w,x0,y0,width,height,alpha=255){for(let y=y0;y<y0+height;y++)for(let x=x0;x<x0+width;x++)b[(y*w+x)*4+3]=alpha;}
test('remote tiny alpha fragments removed; nearby details and original bytes retained',()=>{
 const b=transparent(100,100);rect(b,100,20,20,50,50);rect(b,100,72,50,2,2);rect(b,100,4,4,2,2,70);
 const r=preparePixels(b,100,100);assert.equal(r.debris.removedComponents,1);assert.equal(r.debris.removedPixels,4);assert.equal(r.data[(4*100+4)*4+3],0);assert.equal(r.data[(50*100+72)*4+3],255);assert.equal(b[(4*100+4)*4+3],70);assert.equal(r.bounds.x,20);
});
test('large remote object retained and flagged',()=>{const b=transparent(100,100);rect(b,100,20,20,50,50);rect(b,100,4,4,8,8);const r=preparePixels(b,100,100);assert.equal(r.debris.removedComponents,0);assert.match(r.warning,/larger fragment/);assert.equal(r.data[(4*100+4)*4+3],255);});
test('balanced two-subject composition retained',()=>{const b=transparent(100,100);rect(b,100,5,20,25,50);rect(b,100,65,20,25,50);const r=preparePixels(b,100,100);assert.equal(r.debris.removedPixels,0);assert.match(r.warning,/No clear dominant/);});
test('cleanup can be disabled independently of background treatment',()=>{const b=transparent(100,100);rect(b,100,20,20,50,50);rect(b,100,4,4,1,1);const r=preparePixels(b,100,100,{removeDebris:false});assert.equal(r.debris.removedComponents,0);assert.equal(r.data[(4*100+4)*4+3],255);});
test('diagonally connected stroke pixels not treated as islands',()=>{const b=transparent(100,100);rect(b,100,20,20,50,50);for(let i=1;i<10;i++)rect(b,100,20-i,20-i,1,1);let r=preparePixels(b,100,100);assert.equal(r.debris.removedPixels,0);assert.equal(r.bounds.x,11);});
const args={id:'cornmeal',name:'Cornmeal',base:{profileId:'b',profileVersion:'1',styleClauses:['BASE'],excludeClauses:['NO']},role:{profileId:'r',profileVersion:'1',parent:{profileId:'b',profileVersion:'1'},styleClauses:['ROLE'],excludeClauses:['NEVER'],framing:{composition:'single object',aspectRatio:'square',background:'white'},styleReferenceIds:['style']},source:{filename:'ref.png'},requestId:'test-id'};
test('provider and model are provenance, not prompt styling',()=>{let a=makeRequest({...args,provider:'Gemini',model:'Nano Banana 3'}),b=makeRequest({...args,provider:'ChatGPT'});assert.equal(a.provider,'Gemini');assert.equal(a.model,'Nano Banana 3');assert.equal(a.prompt,b.prompt);assert.throws(()=>makeRequest({...args,provider:'unknown'}));});
test('restore avoids forced restyling, reinterpret redraws, reimagine permits composition change',()=>{let a=makeRequest({...args,fidelity:'restore'}),b=makeRequest({...args,fidelity:'reinterpret'}),c=makeRequest({...args,fidelity:'reimagine'});assert.match(a.prompt,/preserve the original composition/);assert.doesNotMatch(a.prompt,/BASE|ROLE/);assert.match(b.prompt,/Redraw/);assert.match(c.prompt,/substantial changes/);assert.throws(()=>makeRequest({...args,fidelity:'toString'}));});
test('direct reference carries no generation prompt or provider; approval still mandatory',()=>{let r=makeRequest({...args,fidelity:'direct',source:{filename:'ref.png',sha256:'a'.repeat(64)},provider:'Gemini',model:'X',direction:'discard'});assert.equal(r.prompt,'');assert.equal(r.provider,'Source (no generation)');assert.equal(r.model,'');assert.equal(r.direction,'');assert.deepEqual(r.styleReferenceIds,[]);let p={request:r,masterExt:'png',masterSha:'a'.repeat(64),derivativeSha:'b'.repeat(64),rightsNote:'owner-created',masterWidth:100,masterHeight:100};assert.throws(()=>exportPlan({...p,approved:false}));assert.equal(exportPlan({...p,approved:true}).provider,'Source (no generation)');assert.throws(()=>exportPlan({...p,approved:true,masterSha:'c'.repeat(64)}),/match source bytes/);});

const approvedEntry=(id='canned_peaches')=>{
 const request={...req,assetId:id};
 const manifest=exportPlan({request,approved:true,masterExt:'png',masterSha:'a'.repeat(64),derivativeSha:'b'.repeat(64),masterWidth:100,masterHeight:100});
 return {manifest,master:new Uint8Array([1,2,3]),derivative:new Uint8Array([4,5,6])};
};
test('batch preserves two asset identities with unique paths and metadata',async()=>{
 const batch=new Map();saveBatchAsset(batch,approvedEntry());saveBatchAsset(batch,approvedEntry('cornmeal'));
 const files=batchFiles(batch);assert.equal(files.length,9);assert.equal(new Set(files.map(f=>f.path)).size,9);
 const index=JSON.parse(new TextDecoder().decode(files.find(f=>f.path==='manifest.json').data));
 assert.deepEqual(index.assets.map(a=>a.assetId),['canned_peaches','cornmeal']);
 assert.equal(index.assets[1].manifest,'metadata/cornmeal/manifest.json');assert.ok((await makeZip(files).arrayBuffer()).byteLength>0);
});
test('batch replacement requires confirmation and preserves unique item; empty cannot export',()=>{
 const batch=new Map();const e=approvedEntry();saveBatchAsset(batch,e);
 assert.throws(()=>saveBatchAsset(batch,approvedEntry()),/confirm replacement/);
 const revised=approvedEntry();saveBatchAsset(batch,revised,{replace:true});assert.equal(batch.size,1);assert.equal(batch.get('canned_peaches'),revised);
 batch.clear();assert.throws(()=>batchFiles(batch),/Save at least one/);
});
test('unapproved items cannot enter batch',()=>{const e=approvedEntry();e.manifest.review.approved=false;assert.throws(()=>saveBatchAsset(new Map(),e),/Approval required/);});

import {productionCatalog} from '../src/production/catalog.js';
import {commodityCatalog} from '../src/templates/commodities/catalog.js';
test('production catalog matches 42 goods without expanding procedural recipes',()=>{const ids=new Set(productionCatalog.map(x=>x.id));assert.equal(ids.size,42);assert.equal(productionCatalog.length,42);assert.equal(commodityCatalog.length,20);for(const item of commodityCatalog)assert.ok(ids.has(item.id));assert.deepEqual(productionCatalog.filter(x=>x.category==='livestock').map(x=>x.id),['trail_mules','draft_oxen','range_cattle','breeding_horses']);});

import {referencePaths} from '../src/production/catalog.js';
import {readFileSync,readdirSync} from 'node:fs';
test('mapped references are real case-sensitive raster paths for production IDs',()=>{
 const known=new Set(productionCatalog.map(x=>x.id));
 const dir=new URL('../references/',import.meta.url);
 const names=new Set(readdirSync(dir));
 assert.deepEqual(Object.keys(referencePaths).sort(),[
  'breeding_horses','canned_peaches','coffee_beans','cornmeal','draft_oxen',
  'dried_beans','dried_salmon','hard_tack','range_cattle',
 ]);
 assert.equal(referencePaths.trail_mules,undefined);
 for(const [id,path] of Object.entries(referencePaths)){
  assert.ok(known.has(id),id);
  assert.match(path,/^references\/[^/]+\.(png|jpg|webp)$/);
  const name=path.split('/').at(-1);
  assert.ok(names.has(name),path);
  assert.equal(rasterFormat(readFileSync(new URL(name,dir))),name.split('.').at(-1));
 }
});

const wandAlpha=(data,w,x,y)=>data[(y*w+x)*4+3];
const wandSet=(data,w,x,y,v,alpha=255)=>data.set([v,v,v,alpha],(y*w+x)*4);
test('wand removes only the chosen enclosed region and preserves unrelated whites, gray ink and master',()=>{
 const w=13,h=9,b=img(w,h);
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++)wandSet(b,w,x,y,40);
 for(let y=3;y<6;y++)for(let x=3;x<6;x++)wandSet(b,w,x,y,250);
 for(let y=3;y<6;y++)for(let x=8;x<10;x++)wandSet(b,w,x,y,255);
 const before=b.slice(),seed={x:4,y:4,threshold:244};
 const normal=preparePixels(b,w,h),picked=preparePixels(b,w,h,{wandSeeds:[seed]});
 assert.equal(wandAlpha(normal.data,w,4,4),255);
 assert.equal(wandAlpha(picked.data,w,4,4),0);
 assert.equal(wandAlpha(picked.data,w,8,4),255);
 assert.equal(wandAlpha(picked.data,w,0,0),0);
 assert.equal(picked.data[(2*w+2)*4],40);
 assert.deepEqual(picked.wandRemovals,[{...seed,removedPixels:9}]);
 assert.deepEqual(b,before);
 assert.deepEqual(preparePixels(b,w,h,{wandSeeds:[]}).data,normal.data);
});
test('wand does not cross dark strokes, diagonal contact or pre-existing transparent channels',()=>{
 const b=img(7,7,30);
 wandSet(b,7,2,2,255);wandSet(b,7,3,3,255);
 wandSet(b,7,1,2,255,0);wandSet(b,7,0,2,255);
 const r=preparePixels(b,7,7,{removeBackground:false,removeDebris:false,wandSeeds:[{x:2,y:2}]});
 assert.equal(r.wandRemovals[0].removedPixels,1);
 assert.equal(wandAlpha(r.data,7,3,3),255);
 assert.equal(wandAlpha(r.data,7,0,2),255);
 assert.equal(wandAlpha(r.data,7,1,2),0);
});
test('wand handles off-white areas by explicit tolerance and multiple independent selections',()=>{
 const b=img(8,8,45);
 wandSet(b,8,1,1,235);wandSet(b,8,1,2,235);wandSet(b,8,5,5,250);
 const first={x:1,y:1,threshold:232},second={x:5,y:5,threshold:244};
 const rejected=preparePixels(b,8,8,{removeBackground:false,removeDebris:false,wandSeeds:[{x:1,y:1,threshold:244},{x:3,y:3,threshold:220}]});
 assert.deepEqual(rejected.wandRemovals.map(r=>r.removedPixels),[0,0]);
 const both=preparePixels(b,8,8,{removeBackground:false,removeDebris:false,wandSeeds:[first,second]});
 const undone=preparePixels(b,8,8,{removeBackground:false,removeDebris:false,wandSeeds:[first]});
 assert.deepEqual(both.wandRemovals.map(r=>r.removedPixels),[2,1]);
 assert.equal(wandAlpha(undone.data,8,5,5),255);
 assert.equal(wandAlpha(undone.data,8,1,2),0);
});
test('manual edge selection bypasses automatic light-border guard without thinning dark subject',()=>{
 const b=img(8,8);
 for(let x=0;x<5;x++)for(let y=1;y<8;y++)wandSet(b,8,x,y,10);
 const normal=preparePixels(b,8,8,{removeDebris:false});
 assert.match(normal.warning,/Border is not uniformly light/);
 const r=preparePixels(b,8,8,{removeDebris:false,wandSeeds:[{x:7,y:0}]});
 assert.equal(wandAlpha(r.data,8,7,7),0);
 assert.equal(wandAlpha(r.data,8,0,1),255);
 assert.deepEqual(r.bounds,{x:0,y:1,width:5,height:7});
 assert.match(r.warning,/selected white areas removed manually/);
});
test('wand refuses invalid seeds and cannot export an empty foreground',()=>{
 const b=img(5,5);
 assert.throws(()=>preparePixels(b,5,5,{removeBackground:false,wandSeeds:[{x:5,y:0}]}),/Invalid wand/);
 assert.throws(()=>preparePixels(b,5,5,{removeBackground:false,wandSeeds:[{x:1,y:1,threshold:100}]}),/Invalid wand/);
 assert.throws(()=>preparePixels(b,5,5,{removeBackground:false,wandSeeds:[{x:1,y:1}]}),/No visible foreground/);
});
test('wand manifest records replayable coordinates and tolerance without altering old manifest contract',()=>{
 const opts={request:req,approved:true,masterExt:'png',masterSha:'a'.repeat(64),derivativeSha:'b'.repeat(64),masterWidth:100,masterHeight:100};
 const old=exportPlan(opts);assert.equal(old.processing.version,'g1.1');assert.equal(old.processing.wand,undefined);
 const selections=[{x:10,y:12,threshold:244,removedPixels:45}];
 const m=exportPlan({...opts,wandRemovals:selections});
 assert.equal(m.processing.version,'g1.3');assert.deepEqual(m.processing.wand,{connectivity:4,selections});
 assert.equal(m.master.path,old.master.path);assert.equal(m.derivative.path,old.derivative.path);
});
