import test from 'node:test';
import assert from 'node:assert/strict';
import {EngravingEngine,defaultRecipe,templates,profiles} from '../src/engine.js';
import {deriveSeed,rng} from '../src/core/random.js';
const e=new EngravingEngine();
test('seed derivation and random stream repeat; components differ',()=>{const a=rng(deriveSeed(42,'wood')),b=rng(deriveSeed(42,'wood')),c=rng(deriveSeed(42,'iron'));assert.deepEqual(Array.from({length:20},a),Array.from({length:20},b));assert.notEqual(c(),rng(deriveSeed(42,'wood'))());});
for(const template of templates){
 test(template+' deterministic, nonempty, balanced clips and finite data',()=>{const r=defaultRecipe(template);const a=e.generateCommands(r),b=e.generateCommands(JSON.parse(JSON.stringify(r)));assert.deepEqual(a,b);assert.ok(a.markCount>100);let balance=0;for(const cmd of a.commands){if(cmd.op==='save')balance++;if(cmd.op==='restore')balance--;assert.ok(balance>=0);assert.ok(!JSON.stringify(cmd).includes('NaN'));assert.ok(!JSON.stringify(cmd).includes('Infinity'));}assert.equal(balance,0);assert.notDeepEqual(a.commands,e.generateCommands({...r,seed:r.seed+1}).commands);assert.ok(e.generateCommands(r,{width:64}).markCount<a.markCount);});
}
test('styles alter marks and retain template',()=>{for(const style of Object.keys(profiles))assert.ok(e.generateCommands(defaultRecipe('barrel',style)).markCount>100);const a=e.generateCommands(defaultRecipe('barrel'));const b=e.generateCommands(defaultRecipe('barrel','woodcut'));assert.notDeepEqual(a.commands,b.commands);});
test('invalid recipes and options rejected',()=>{const r=defaultRecipe();for(const bad of [null,{}, {...r,seed:-1},{...r,seed:1.5},{...r,style:'__proto__'},{...r,template:'toString'},{...r,schemaVersion:3},{...r,params:{width:1,height:1}},{...r,overrides:{density:9}},{...r,overrides:{hello:1}},{...r,params:{...r.params,width:NaN}}])assert.throws(()=>e.generateCommands(bad));for(const bad of [{width:0},{height:2048},{renderer:'svg'},{background:'foo'},{width:12.5}])assert.throws(()=>e.generateCommands(r,bad));});
test('recipe canonicalization and geometry controls',()=>{const r=defaultRecipe('crate');const r2={...r,params:{wear:r.params.wear,height:1,width:1}};assert.deepEqual(e.generateCommands(r).commands,e.generateCommands(r2).commands);assert.notDeepEqual(e.generateCommands(r).commands,e.generateCommands({...r,params:{...r.params,width:1.1}}).commands);});
test('Canvas adapter executes complete draw stream and reports diagnostics using test doubles',()=>{
 const actions=[];class Path{constructor(p){assert.equal(typeof p,'string');this.path=p;}}
 const ctx=new Proxy({}, {get:(o,k)=>o[k]??((...args)=>actions.push([k,...args])),set:(o,k,v)=>{o[k]=v;return true;}});
 globalThis.Path2D=Path;globalThis.document={createElement(name){assert.equal(name,'canvas');return {getContext(type){assert.equal(type,'2d');return ctx;}};}};
 try{
   for(const template of templates){
     actions.length=0;const r=e.render(defaultRecipe(template),{width:128,height:256,background:'transparent'});
     assert.equal(r.canvas.width,128);assert.equal(r.canvas.height,256);assert.ok(r.renderMs>=0);assert.ok(r.markCount>0);
     assert.ok(actions.some(a=>a[0]==='clip'));assert.ok(actions.some(a=>a[0]==='stroke'));assert.equal(actions.filter(a=>a[0]==='save').length,actions.filter(a=>a[0]==='restore').length);assert.ok(!actions.some(a=>a[0]==='fillRect'));
   }
 }finally{delete globalThis.document;delete globalThis.Path2D;}
});
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {studyTemplates} from '../src/engine.js';
import {lightVector,sphereNormal,surfaceTone} from '../src/core/surfaces.js';
test('all 24 Sprint 1 command hashes remain exactly compatible',()=>{
 const cases=JSON.parse(readFileSync(new URL('./sprint1-hashes.json',import.meta.url),'utf8'));
 for(const {recipe,size,hash} of cases){
  const actual=createHash('sha256').update(JSON.stringify(e.generateCommands(recipe,{width:size}).commands)).digest('hex');
  assert.equal(actual,hash,recipe.template+' '+recipe.style+' '+size);
 }
});
test('lighting rotates tonal response without moving the surface',()=>{
 const a=lightVector(-135,48),b=lightVector(-45,48),left=sphereNormal(60,118,125,118,89),right=sphereNormal(190,118,125,118,89);
 assert.ok(surfaceTone(left,a)<surfaceTone(right,a));
 assert.ok(surfaceTone(left,b)>surfaceTone(right,b));
 const r=defaultRecipe('sphere');
 const g=e.generateCommands(r),h=e.generateCommands({...r,overrides:{lightAngle:-45}});
 assert.notDeepEqual(g.commands,h.commands);
 assert.ok(g.commands.some(c=>c.op==='clip'&&c.path.includes('89')));
 assert.equal(g.commands.find(c=>c.op==='clip'&&c.path.includes('89')).path,h.commands.find(c=>c.op==='clip'&&c.path.includes('89')).path);
});
test('all surface/material studies render deterministic nonempty commands',()=>{
 for(const t of studyTemplates){
  const r=defaultRecipe(t),a=e.generateCommands(r,{width:128}),b=e.generateCommands(r,{width:128});
  assert.ok(a.markCount>0,t);assert.deepEqual(a.commands,b.commands,t);
  assert.throws(()=>e.generateCommands({...r,templateVersion:1}));
 }
});
test('version and lighting ranges enforced; old recipe cannot silently acquire new controls',()=>{
 const r=defaultRecipe('sphere');
 for(const overrides of [{lightAngle:181},{lightElevation:0},{lightAngle:NaN}])assert.throws(()=>e.generateCommands({...r,overrides}));
 assert.throws(()=>e.generateCommands({...r,templateVersion:1,overrides:{lightAngle:0}}));
 assert.throws(()=>e.generateCommands({...r,templateVersion:3}));
});

import {commodityCatalog,commodityTemplates} from '../src/engine.js';
import {GoodsArt,recipeForCommodity,makeGoodsArtResolver} from '../src/integration/goods-art.js';
test('20 production goods map one-to-one to stable game IDs and generate deterministic art',()=>{
 assert.equal(commodityCatalog.length,20);assert.equal(new Set(commodityTemplates).size,20);
 const unique=new Set();
 for(const c of commodityCatalog){
  const r=recipeForCommodity(c.id),a=e.generateCommands(r,{width:40}),b=e.generateCommands(r,{width:40});
  assert.ok(a.markCount>30,c.id);assert.deepEqual(a.commands,b.commands,c.id);
  const hash=createHash('sha256').update(JSON.stringify(a.commands)).digest('hex');assert.ok(!unique.has(hash));unique.add(hash);
  assert.throws(()=>e.generateCommands({...r,templateVersion:1}));
  assert.ok(Buffer.byteLength(JSON.stringify(r))<1000);
 }
 assert.throws(()=>recipeForCommodity('__proto__'));
});
test('goods adapter caches by normalized recipe and size, evicts within entry and byte budgets, and falls back',()=>{
 let draws=0;
 const mock={validateRecipe:r=>e.validateRecipe(r),render(r,o){draws++;return {canvas:{toDataURL:()=>`data:image/png;base64,${r.template}:${o.width}:${draws}`},renderMs:1};}};
 const art=new GoodsArt({engine:mock,maxEntries:2,maxBytes:4000});
 const a=art.get('hard_tack');assert.equal(a.cacheHit,false);assert.equal(art.get('hard_tack').url,a.url);assert.equal(draws,1);
 assert.equal(art.get('hard_tack',{width:40}).cacheHit,false);
 art.get('cornmeal');assert.equal(art.cache.size,2);assert.equal(art.get('hard_tack').cacheHit,false);assert.ok(art.bytes<=art.maxBytes);
 const url=makeGoodsArtResolver({art,fallback:id=>'art/goods_'+id+'.svg'});
 assert.equal(url('trail_mules'),'art/goods_trail_mules.svg');assert.ok(url('coffee_beans').startsWith('data:image/png'));
 art.clear();assert.equal(art.bytes,0);
 const tiny=new GoodsArt({engine:mock,maxBytes:1});tiny.get('hard_tack');assert.equal(tiny.cache.size,0);
 const broken=new GoodsArt({engine:{...mock,render(){throw Error('Canvas failure');}}});
 assert.equal(makeGoodsArtResolver({art:broken,fallback:id=>'fallback:'+id})('hard_tack'),'fallback:hard_tack');
});

import {camera,revolution,ring,dot,revolveMesh,extrusion} from '../src/core/geometry.js';
import {projectedSolids} from '../src/templates/projected.js';
const near=(a,b,epsilon=1e-8)=>assert.ok(Math.abs(a-b)<epsilon,a+' != '+b);
test('all ten Sprint 2/3 proof hashes remain exactly compatible',()=>{
 for(const {recipe,size,hash} of JSON.parse(readFileSync(new URL('./sprint3-hashes.json',import.meta.url),'utf8'))){
  assert.equal(createHash('sha256').update(JSON.stringify(e.generateCommands(recipe,{width:size}).commands)).digest('hex'),hash);
 }
});
test('parallel cylinder end rings are identical translations from the same model at multiple camera angles',()=>{
 const solid=revolution({axis:[1,0,0],sections:[[-70,24],[70,24]]});
 for(const az of [-180,-125,-45,0,45,125,180])for(const el of [10,25,65]){
  const cam=camera(az,el),front=ring(solid,-70).map(cam.project),back=ring(solid,70).map(cam.project);
  const delta=back[0].map((v,i)=>v-front[0][i]);
  for(let i=0;i<front.length;i++)for(let j=0;j<2;j++)near(back[i][j]-front[i][j],delta[j]);
  const mesh=revolveMesh(solid,cam);assert.ok(mesh.faces.length>0);assert.ok(mesh.caps.length<=1);
 }
});
test('barrel symmetric ring geometry, circular section, touching parallel logs',()=>{
 const barrel=projectedSolids('barrel',defaultRecipe('barrel').params)[0],cam=camera(-125,25);
 for(const z of [0,20,40,70]){
  near(barrel.radius(z),barrel.radius(-z));
  const a=ring(barrel,z).map(cam.project),b=ring(barrel,-z).map(cam.project);
  for(let i=0;i<a.length;i++)for(let j=0;j<2;j++)near(a[i][j]-b[i][j],a[0][j]-b[0][j]);
 }
 const logs=projectedSolids('goods-pine_timber',defaultRecipe('goods-pine_timber').params);
 for(let i=0;i<3;i++)for(let j=i+1;j<3;j++){
  near(dot(logs[i].axis,logs[j].axis),1);
  near(Math.hypot(...logs[i].center.map((v,k)=>v-logs[j].center[k])),2*logs[i].sections[0][1]);
 }
});
test('projected geometry controls, inspector, and versions remain deterministic and bounded',()=>{
 for(const t of ['barrel','goods-gateway_whiskey','goods-pine_timber','cylinder','cone']){
  const r=defaultRecipe(t);assert.equal(r.templateVersion,['barrel','goods-gateway_whiskey','goods-pine_timber'].includes(t)?4:3);
  const a=e.generateCommands(r,{width:80}),w=e.generateCommands(r,{width:80,view:'wireframe'});
  assert.ok(w.commands.some(c=>c.op==='stroke'));assert.ok(!w.commands.some(c=>c.op==='fill'));
  assert.notDeepEqual(a.commands,w.commands);
  for(const az of [-180,-125,-45,0,90,180])for(const el of [10,65]){
   const modified={...r,params:{...r.params,width:1.2,height:1.2,bulge:.32},overrides:{cameraAzimuth:az,cameraElevation:el}};
   const g=e.generateCommands(modified,{width:40});
   assert.ok(g.markCount>10,t);assert.ok(!/NaN|Infinity/.test(JSON.stringify(g.commands)));
   const c=camera(az,el);
   for(const s of projectedSolids(t,modified.params))for(const [z,radius] of s.sections)for(const p of ring(s,z,radius).map(c.project))assert.ok(p.every(x=>x>=2&&x<=254),t+' '+az+' '+el+' '+p);
  }
  assert.throws(()=>e.generateCommands({...r,overrides:{cameraElevation:80}}));
  assert.throws(()=>e.generateCommands({...r,params:{...r.params,bulge:1}}));
  const old=defaultRecipe(t,'copperplate',18472,2);
  assert.throws(()=>e.generateCommands({...old,overrides:{cameraAzimuth:0}}));
  assert.throws(()=>e.generateCommands(old,{view:'wireframe'}));
 }
 const r=defaultRecipe('barrel'),a=e.generateCommands(r),b=e.generateCommands({...r,overrides:{cameraAzimuth:40,cameraElevation:45}});
 assert.notDeepEqual(a.commands,b.commands);
 assert.notDeepEqual(a.commands,e.generateCommands({...r,params:{...r.params,bulge:0}}).commands);
});

test('convex extrusion has six consistent planar faces and a renderable wireframe',()=>{
 const faces=extrusion([[-1,-1],[1,-1],[1,1],[-1,1]],-1,1);
 assert.equal(faces.length,6);
 for(const face of faces){near(dot(face.normal,face.normal),1);for(const p of face.points)near(dot(p,face.normal),1);}
 const r=defaultRecipe('cube');assert.equal(r.templateVersion,3);
 assert.ok(e.generateCommands(r).markCount>10);
 assert.equal(e.generateCommands(r,{view:'wireframe'}).markCount,6);
});

import {surfaceField,revolvedNormal,toneAt,projectedRuns} from '../src/primitives/surface-engraving.js';
test('14 version-3 command hashes are unchanged, including both reported light elevations',()=>{
 for(const {recipe,size,hash} of JSON.parse(readFileSync(new URL('./sprint35-hashes.json',import.meta.url),'utf8'))){
  assert.equal(createHash('sha256').update(JSON.stringify(e.generateCommands(recipe,{width:size}).commands)).digest('hex'),hash);
 }
});
test('barrel v4 keeps grain, stave joints, and projected construction invariant through a light sweep',()=>{
 const r=defaultRecipe('barrel'),s=projectedSolids('barrel',r.params)[0],cam=camera(-105,25);
 const style={...profiles.copperplate,density:1.85,weight:.95};
 const ctx={seed:r.seed,style,lod:1,wear:r.params.wear};
 const a=surfaceField(s,{...ctx,light:lightVector(-110,30)}),b=surfaceField(s,{...ctx,light:lightVector(-110,57)});
 assert.deepEqual(a,b);
 assert.notDeepEqual(a,surfaceField(s,{...ctx,seed:r.seed+1}));
 for(const mark of a.primary){near(mark.uv[0][0],s.sections[0][0]);near(mark.uv.at(-1)[0],s.sections.at(-1)[0]);}
 const recipes=[15,30,57,75].map(lightElevation=>({...r,overrides:{cameraAzimuth:-105,cameraElevation:25,lightAngle:-110,lightElevation,density:1.85,weight:.95}}));
 const renders=recipes.map(r=>e.generateCommands(r));
 const shape=g=>g.commands.filter(c=>c.op==='clip');
 for(const g of renders){assert.deepEqual(shape(g),shape(renders[0]));assert.ok(g.markCount>100);assert.ok(!/NaN|Infinity/.test(JSON.stringify(g.commands)));}
 assert.notDeepEqual(renders[1].commands,renders[2].commands);
 assert.deepEqual(e.generateCommands(recipes[1],{view:'wireframe'}).commands,e.generateCommands(recipes[2],{view:'wireframe'}).commands);
 const v3=defaultRecipe('barrel','copperplate',18472,3);assert.deepEqual(e.generateCommands(v3,{view:'wireframe'}).commands,e.generateCommands(r,{view:'wireframe'}).commands);
 assert.throws(()=>e.generateCommands(defaultRecipe('goods-cornmeal','copperplate',18472,4)));
});
test('revolved normals include axial slope and tone varies continuously with light',()=>{
 const s=projectedSolids('barrel',defaultRecipe('barrel').params)[0],cam=camera(-105,25),a=-1.8;
 assert.ok(dot(revolvedNormal(s,65,a),s.axis)>0.15);
 assert.ok(dot(revolvedNormal(s,-65,a),s.axis)<-.15);
 near(dot(revolvedNormal(s,0,a),s.axis),0);
 for(const z of [-75,0,75])for(const angle of [-2.8,-1.8,-.8]){
  let prev=toneAt(s,cam,lightVector(-110,15),z,angle);
  for(let el=18;el<=75;el+=3){const next=toneAt(s,cam,lightVector(-110,el),z,angle);assert.ok(Math.abs(next-prev)<.06);prev=next;}
 }
 const field=surfaceField(s,{seed:18472,style:profiles.copperplate,lod:1,wear:.2});
 assert.ok(field.primary.some(m=>projectedRuns(s,cam,m.uv).some(run=>run[0][0]===-80&&run.at(-1)[0]===80)));
});

import {assemblyTemplates,commodityAssembly,assemblyCamera,assemblyOrder} from '../src/templates/commodities/projected-catalog.js';
import {catalogReview} from '../src/integration/catalog-review.js';
test('46 pre-migration catalog command hashes remain exactly compatible',()=>{
 for(const {recipe,size,hash} of JSON.parse(readFileSync(new URL('./sprint35-catalog-hashes.json',import.meta.url),'utf8'))){
  assert.equal(createHash('sha256').update(JSON.stringify(e.generateCommands(recipe,{width:size}).commands)).digest('hex'),hash,recipe.template+' v'+recipe.templateVersion+' '+size);
 }
});
test('every commodity has an explicit candidate or deferred disposition, with optional host fallback',()=>{
 assert.equal(catalogReview.length,20);
 assert.equal(catalogReview.filter(x=>x.status==='candidate').length,14);
 assert.equal(catalogReview.filter(x=>x.status==='deferred').length,6);
 const art={supports:()=>true,get(id){return {url:'generated:'+id};}},resolve=makeGoodsArtResolver({art,fallback:id=>'old:'+id,fallbackDeferred:true});
 for(const c of catalogReview){
  assert.equal(defaultRecipe(c.template).templateVersion,c.version);
  assert.equal(resolve(c.id),(c.status==='deferred'?'old:':'generated:')+c.id);
 }
});
test('projected commodity assemblies fit the plate and use convex faces with outward normals',()=>{
 for(const t of assemblyTemplates){
  const r=defaultRecipe(t);assert.equal(r.templateVersion,4);
  const items=commodityAssembly(t,{...r.params,width:1.2,height:1.2},r.seed);
  assert.ok(items.length>1,t);
  for(const part of items)if(part.kind==='mesh')for(const face of part.faces){
   near(dot(face.normal,face.normal),1);
   const plane=dot(face.normal,face.points[0]);
   for(const p of part.vertices)assert.ok(dot(face.normal,p)<=plane+1e-6,t+' '+part.id+' nonconvex');
  }
  for(const az of [-180,-125,-45,0,90,180])for(const el of [10,65]){
   const c=assemblyCamera(items,camera(az,el));
   for(const item of items){
    const points=item.kind==='mesh'?item.vertices:item.solid.sections.flatMap(([z,r])=>ring(item.solid,z,r));
    for(const p of points)assert.ok(c.project(p).every(x=>x>=11.99&&x<=244.01),t);
   }
   const stacks=assemblyOrder(items,c).filter(x=>x.stack!==undefined);
   assert.deepEqual(stacks.map(x=>x.stack),stacks.map(x=>x.stack).sort((a,b)=>a-b));
  }
 }
});
test('new commodity versions retain stable construction under lighting and expose editable camera',()=>{
 for(const t of assemblyTemplates){
  const r=defaultRecipe(t),a=e.generateCommands(r,{width:80}),b=e.generateCommands({...r,overrides:{lightAngle:35,lightElevation:27}},{width:80});
  assert.ok(a.markCount>20,t);assert.notDeepEqual(a.commands,b.commands,t);
  const clips=x=>x.commands.filter(c=>c.op==='clip');
  assert.deepEqual(clips(a),clips(b),t);
  const w=e.generateCommands(r,{width:80,view:'wireframe'});
  assert.ok(w.markCount>1);assert.ok(!w.commands.some(c=>c.op==='fill'));
  const changed=e.generateCommands({...r,overrides:{cameraAzimuth:20,cameraElevation:55}},{width:80,view:'wireframe'});
  assert.notDeepEqual(w.commands,changed.commands,t);
  assert.deepEqual(a.commands,e.generateCommands(JSON.parse(JSON.stringify(r)),{width:80}).commands);
 }
});

import {defaultReferenceRecipe,referenceComponent,validateReferenceRecipe} from '../src/engine.js';
import {toolsReference,goldReference} from '../src/reference/presets.js';
import {referenceTone} from '../src/reference/render.js';
import {traceRaster} from '../src/reference/trace.js';
import {area} from '../src/reference/geometry.js';
const boxPoints=[[20,20],[160,20],[160,160],[20,160]];
test('reference recipes are compact, deterministic, image-free and retain geometry under lighting',()=>{
 for(const r of [toolsReference(),goldReference()]){
  const a=e.generateCommands(r),b=e.generateCommands({...r,overrides:{lightAngle:35,lightElevation:30}});
  assert.deepEqual(a,e.generateCommands(JSON.parse(JSON.stringify(r))));
  assert.ok(a.markCount>100);assert.notDeepEqual(a.commands,b.commands);
  for(const op of ['clip','stroke'])assert.deepEqual(a.commands.filter(c=>c.op===op),b.commands.filter(c=>c.op===op));
  const w=e.generateCommands(r,{view:'wireframe'});
  assert.equal(w.markCount,r.components.length);
  assert.ok(w.commands.every(c=>c.op==='stroke'));
  assert.ok(JSON.stringify(a.recipe).length<10000);
 }
});
test('reference validates strict polygons, cutouts, IDs, materials and limits',()=>{
 const c=referenceComponent('a','Component',boxPoints),r=defaultReferenceRecipe([c]);
 assert.deepEqual(e.validateRecipe(r),r);
 assert.doesNotThrow(()=>validateReferenceRecipe({...r,components:[{...c,holes:[[[40,40],[80,40],[80,80],[40,80]]]}]}));
 for(const bad of [{...r,style:['copperplate']},{...r,source:'data:image/png;base64,abc'},{...r,components:[c,c]},
  {...r,components:[{...c,points:[[20,20],[160,160],[160,20],[20,160]]}]},
  {...r,components:[{...c,holes:[[[0,0],[50,0],[50,50]]]}]},
  {...r,components:[{...c,material:'unknown'}]},{...r,components:[{...c,depth:2}]},
  {...r,components:[{...c,points:Array.from({length:129},()=>[0,0])}]}])assert.throws(()=>e.validateRecipe(bad));
});
test('convex and concave relief reverse the lighting response; flat treatment is uniform',()=>{
 const c=referenceComponent('a','Component',boxPoints,{surface:'convex',depth:1}),l=lightVector(0,30);
 const a=referenceTone(c,l),b=referenceTone({...c,surface:'concave'},l),flat=referenceTone({...c,surface:'flat'},l);
 assert.ok((a(40,90)-a(140,90))*(b(40,90)-b(140,90))<0);
 assert.equal(flat(40,90),flat(140,90));
});
test('reference trace separates closed regions, fills silhouettes, and ignores transparent background',()=>{
 const w=64,h=64,pixels=new Uint8ClampedArray(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const a=x>=4&&x<=28&&y>=8&&y<=32&&(x<=5||x>=27||y<=9||y>=31);
  const b=x>=36&&x<=54&&y>=12&&y<=40&&(x<=37||x>=53||y<=13||y>=39);
  if(a||b)pixels[(y*w+x)*4+3]=255;
 }
 const silhouettes=traceRaster(pixels,w,h),regions=traceRaster(pixels,w,h,{mode:'regions'});
 assert.equal(silhouettes.length,2);assert.equal(regions.length,2);
 assert.ok(Math.abs(area(silhouettes[0]))>Math.abs(area(regions[0])));
 for(const p of [...silhouettes,...regions])assert.doesNotThrow(()=>validateReferenceRecipe(defaultReferenceRecipe([referenceComponent('a','Trace',p)])));
 assert.deepEqual(traceRaster(new Uint8ClampedArray(w*h*4),w,h),[]);
});

test('named commodity metadata survives roundtrip without altering drawing commands',()=>{
 const r=toolsReference(),named={...r,title:'Salt Pork — slab',commodityId:'salt_pork'};
 assert.deepEqual(e.validateRecipe(JSON.parse(JSON.stringify(named))).title,named.title);
 assert.deepEqual(e.generateCommands(named).commands,e.generateCommands(r).commands);
 assert.throws(()=>e.validateRecipe({...named,commodityId:'unknown'}));
 assert.throws(()=>e.validateRecipe({...named,title:' '}));
});
test('outer contour is an independent final stroke, never a fill or hatch',()=>{
 const r=defaultReferenceRecipe([referenceComponent('a','Interior',[[50,50],[140,50],[140,140],[50,140]])]);
 const plain=e.generateCommands(r),outlined=e.generateCommands({...r,contours:[boxPoints]});
 assert.deepEqual(outlined.commands.slice(0,-1),plain.commands);
 assert.equal(outlined.commands.at(-1).op,'stroke');
 assert.match(outlined.commands.at(-1).path,/ Z$/);
 assert.deepEqual(e.generateCommands({...r,components:[],contours:[boxPoints]}).commands.map(c=>c.op),['stroke']);
 assert.deepEqual(e.generateCommands({...r,contours:[boxPoints],overrides:{lightElevation:75}}).commands.at(-1),outlined.commands.at(-1));
 assert.throws(()=>e.validateRecipe({...r,contours:[[[10,10],[20,20],[10,20],[20,10]]]}));
});
test('gap closing restores one exterior contour around a broken outline',()=>{
 const w=64,h=64,rgba=new Uint8ClampedArray(w*h*4);
 for(let y=10;y<=52;y++)for(let x=10;x<=52;x++){
  if((x<=11||x>=51||y<=11||y>=51)&&!(x>=30&&x<=31&&y<=11))rgba[4*(y*w+x)+3]=255;
 }
 const open=traceRaster(rgba,w,h,{gapClose:0}),closed=traceRaster(rgba,w,h,{gapClose:1});
 assert.equal(closed.length,1);
 assert.ok(Math.abs(area(closed[0]))>25000);
 assert.ok(!open.length||Math.abs(area(open[0]))<Math.abs(area(closed[0]))*.5);
 assert.throws(()=>traceRaster(rgba,w,h,{gapClose:4}));
});

import {commodityPath,libraryFilename,latestLocalRecipe,validateLibraryRecipe,loadLibraryRecipe} from '../src/reference/library.js';
test('reference library uses stable commodity filenames and latest local drafts',()=>{
 const base={...toolsReference(),commodityId:'salt_pork',title:'Salt Pork slab'},second={...base,title:'Salt Pork second'};
 assert.equal(commodityPath('salt_pork'),'data/salt_pork.json');
 assert.equal(libraryFilename(base),'salt_pork.json');
 assert.equal(latestLocalRecipe([base,second],'salt_pork'),second);
 assert.equal(latestLocalRecipe([base],'gold_dust'),null);
 assert.throws(()=>commodityPath('../private'));
 assert.throws(()=>validateLibraryRecipe('gold_dust',base));
 assert.throws(()=>validateLibraryRecipe('salt_pork',{...base,components:[]}));
});
test('repository path lookup distinguishes missing file from failed or invalid path',async()=>{
 const r={...toolsReference(),commodityId:'salt_pork',title:'Salt pork'};
 assert.deepEqual(await loadLibraryRecipe('salt_pork',async url=>{assert.ok(url.pathname.endsWith('/data/salt_pork.json'));return {ok:true,status:200,json:async()=>r};}),validateReferenceRecipe(r));
 assert.equal(await loadLibraryRecipe('salt_pork',async()=>({status:404})),null);
 await assert.rejects(loadLibraryRecipe('salt_pork',async()=>({ok:false,status:503})));
 await assert.rejects(loadLibraryRecipe('salt_pork',async()=>({ok:true,status:200,json:async()=>({...r,commodityId:'gold_dust'})})));
});

import {traceShadedRaster,sampleTone} from '../src/reference/tones.js';
test('shaded trace treats pale label and gradient as one form and preserves tonal range',()=>{
 const w=100,h=100,rgba=new Uint8ClampedArray(w*h*4).fill(255);
 for(let y=10;y<90;y++)for(let x=25;x<75;x++){
  const k=(y*w+x)*4,v=x===25||x===74?160:y>=30&&y<70?253:Math.round(225-(x-25)*2.6);
  rgba[k]=v;rgba[k+1]=v;rgba[k+2]=v;
  if(y>=40&&y<60&&x>=40&&x<60){rgba[k]=200;rgba[k+1]=130;rgba[k+2]=60;}
 }
 const parts=traceShadedRaster(rgba,w,h,{sensitivity:10});
 assert.equal(parts.length,1);
 assert.ok(Math.abs(area(parts[0].points))>24000);
 const t=parts[0].toneField;
 assert.equal(t.values.length,1600);
 assert.ok(sampleTone(t,.85,.1)>sampleTone(t,.15,.1)+.15);
 assert.ok(sampleTone(t,.5,.5)>sampleTone(t,.2,.5)+.2);
 const r=defaultReferenceRecipe([referenceComponent('shade','Shaded artwork',parts[0].points,{toneField:t,material:'paper'})]);
 const a=e.generateCommands(r),b=e.generateCommands(JSON.parse(JSON.stringify(r)));
 assert.deepEqual(a.commands,b.commands);
 assert.ok(a.commands.some(c=>c.op==='dots'&&c.points.length>100));
 assert.ok(a.commands.filter(c=>c.op==='fill').length===1);
 assert.throws(()=>e.validateRecipe({...r,components:[{...r.components[0],toneField:{size:40,values:'bad'}}]}));
 assert.deepEqual(traceShadedRaster(new Uint8ClampedArray(w*h*4).fill(255),w,h),[]);
});

test('canonical lookup falls back to an existing legacy export filename',async()=>{
 const r={...toolsReference(),commodityId:'salt_pork',title:'Legacy pork'},calls=[];
 assert.deepEqual(await loadLibraryRecipe('salt_pork',async url=>{calls.push(url.pathname.split('/').at(-1));return calls.length===1?{status:404}:{ok:true,status:200,json:async()=>r};}),validateReferenceRecipe(r));
 assert.deepEqual(calls,['salt_pork.json','salt-pork.json']);
});

import {translateComponents} from '../src/reference/geometry.js';
test('ink-only overlay preserves underlying stippling and adds only a stroke',()=>{
 const tone={size:24,values:'8'.repeat(576)};
 const base=defaultReferenceRecipe([referenceComponent('base','Stipple',[[20,20],[220,20],[220,220],[20,220]],{toneField:tone})]);
 const outline=referenceComponent('ink','Detail',[[60,60],[180,60],[180,180],[60,180]],{inkOnly:true});
 const a=e.generateCommands(base),b=e.generateCommands({...base,components:[...base.components,outline]});
 assert.deepEqual(b.commands.slice(0,-1),a.commands);
 assert.equal(b.commands.at(-1).op,'stroke');
 assert.equal(b.recipe.components[1].inkOnly,true);
 assert.throws(()=>e.validateRecipe({...base,components:[{...outline,inkOnly:'true'}]}));
});
test('component translation moves cutouts and tone together and clamps group uniformly',()=>{
 const tone={size:24,values:'8'.repeat(576)};
 const a=referenceComponent('a','Pan',[[20,20],[100,20],[100,100],[20,100]],{holes:[[[40,40],[60,40],[60,60],[40,60]]],toneField:tone});
 const b=referenceComponent('b','Outline',[[180,150],[240,150],[240,200],[180,200]],{inkOnly:true});
 const moved=translateComponents([a,b],100,-100);
 assert.deepEqual(moved[0].points[0],[36,0]);
 assert.deepEqual(moved[0].holes[0][0],[56,20]);
 assert.deepEqual(moved[1].points[1],[256,130]);
 assert.deepEqual(moved[0].toneField,tone);
 assert.equal(moved[1].inkOnly,true);
 assert.deepEqual(a.points[0],[20,20]);
 assert.deepEqual(e.validateRecipe(defaultReferenceRecipe(moved)).components,moved);
});
