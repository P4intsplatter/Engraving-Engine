import {commodityCatalog} from '../templates/commodities/catalog.js';
import {profiles} from '../core/recipe.js';
import {validateToneField} from './tones.js';
import {simplePolygon,inside,ringsIntersect} from './geometry.js';
export const referenceMaterials=Object.freeze(['wood','iron','cloth','stone','leather','skin','gold','paper']);
export const referenceSurfaces=Object.freeze(['flat','convex','concave','cylinder']);
const rules={density:[.4,2],weight:[.4,2],contrast:[.65,1.6],irregularity:[0,1],lightAngle:[-180,180],lightElevation:[15,75]};
function object(o,keys,name){
 if(!o||typeof o!=='object'||Array.isArray(o)||Object.getPrototypeOf(o)!==Object.prototype)throw Error(name+' must be an object.');
 for(const k of Object.keys(o))if(!keys.includes(k))throw Error('Unknown '+name+' field: '+k);
}
function num(v,lo,hi,name){if(typeof v!=='number'||!Number.isFinite(v)||v<lo||v>hi)throw Error('Invalid '+name+' ('+lo+'–'+hi+').');return Math.round(v*100)/100;}
function ring(ps){
 if(!Array.isArray(ps)||ps.length<3||ps.length>128)throw Error('Each outline needs 3–128 points.');
 const out=ps.map(p=>{if(!Array.isArray(p)||p.length!==2)throw Error('Invalid outline vertex.');return p.map(v=>num(v,0,256,'coordinate'));});
 if(!simplePolygon(out))throw Error('Outline must be closed, non-self-intersecting and have area.');
 return out;
}
export function referenceComponent(id,name,points,opts={}){
 return {id,name,points,holes:[],material:'wood',surface:'flat',depth:.65,angle:0,...opts};
}
export function defaultReferenceRecipe(components=[]){
 return {schemaVersion:2,template:'reference',templateVersion:1,seed:18472,style:'copperplate',overrides:{},components};
}
export function validateReferenceRecipe(r){
 object(r,['schemaVersion','template','templateVersion','seed','style','overrides','components','title','commodityId','contours'],'reference recipe');
 if(r.schemaVersion!==2||r.template!=='reference'||r.templateVersion!==1)throw Error('Unsupported reference recipe version.');
 if(!Number.isInteger(r.seed)||r.seed<0||r.seed>4294967295)throw Error('Invalid seed.');
 if(typeof r.style!=='string'||!Object.hasOwn(profiles,r.style))throw Error('Unknown style.');
 object(r.overrides,Object.keys(rules),'overrides');
 const overrides={};for(const [k,v] of Object.entries(r.overrides))overrides[k]=num(v,...rules[k],k);
 if(!Array.isArray(r.components)||r.components.length>32)throw Error('At most 32 components allowed.');
 const ids=new Set();let vertexCount=0,toneCells=0;
 const components=r.components.map(c=>{
  object(c,['id','name','points','holes','material','surface','depth','angle','toneField','inkOnly'],'component');
  if(typeof c.id!=='string'||!/^[a-zA-Z0-9_-]{1,40}$/.test(c.id)||ids.has(c.id))throw Error('Invalid or duplicate component ID.');
  ids.add(c.id);if(typeof c.name!=='string'||!c.name.trim()||c.name.length>60)throw Error('Invalid component name.');
  if(!referenceMaterials.includes(c.material)||!referenceSurfaces.includes(c.surface))throw Error('Invalid material or surface.');
  const points=ring(c.points);
  if(!Array.isArray(c.holes)||c.holes.length>8)throw Error('At most 8 holes per component.');
  const holes=c.holes.map(ring);
  for(let i=0;i<holes.length;i++){
   const h=holes[i];if(!h.every(p=>inside(p,points))||ringsIntersect(h,points))throw Error('Cutout must lie strictly inside its component.');
   for(let j=0;j<i;j++)if(ringsIntersect(h,holes[j])||inside(h[0],holes[j])||inside(holes[j][0],h))throw Error('Cutouts must not overlap.');
  }
  vertexCount+=points.length+holes.reduce((n,h)=>n+h.length,0);
  if(Object.hasOwn(c,'inkOnly')&&typeof c.inkOnly!=='boolean')throw Error('Invalid outline layer flag.');
  const tone=Object.hasOwn(c,'toneField')?validateToneField(c.toneField):null;if(tone)toneCells+=tone.size*tone.size;
  return {id:c.id,name:c.name.trim(),points,holes,material:c.material,surface:c.surface,depth:num(c.depth,0,1,'depth'),angle:num(c.angle,-180,180,'angle'),...(tone?{toneField:tone}:{}),...(c.inkOnly?{inkOnly:true}:{})};
 });
 const extra={};
 if(Object.hasOwn(r,'title')){
  if(typeof r.title!=='string'||!r.title.trim()||r.title.length>80||/[\x00-\x1f]/.test(r.title))throw Error('Construction title must contain 1–80 printable characters.');
  extra.title=r.title.trim();
 }
 if(Object.hasOwn(r,'commodityId')){
  if(!commodityCatalog.some(c=>c.id===r.commodityId))throw Error('Unknown commodity ID.');
  extra.commodityId=r.commodityId;
 }
 if(Object.hasOwn(r,'contours')){
  if(!Array.isArray(r.contours)||r.contours.length>24)throw Error('At most 24 external contours allowed.');
  extra.contours=r.contours.map(ring);
  vertexCount+=extra.contours.reduce((n,p)=>n+p.length,0);
 }
 if(toneCells>8192)throw Error('At most 8192 tonal control points allowed.');
 if(vertexCount>2048)throw Error('At most 2048 total vertices allowed.');
 return {schemaVersion:2,template:'reference',templateVersion:1,seed:r.seed,style:r.style,overrides,components,...extra};
}
