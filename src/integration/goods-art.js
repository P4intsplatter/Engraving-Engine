import {EngravingEngine,ENGINE_VERSION,defaultRecipe} from '../engine.js';
import {commodityCatalog} from '../templates/commodities/catalog.js';
import {deriveSeed} from '../core/random.js';
import {isDeferred} from './catalog-review.js';
import {validateOptions} from '../core/recipe.js';
const byId=new Map(commodityCatalog.map(x=>[x.id,x]));
export function recipeForCommodity(id,{style='copperplate',seed,templateVersion,params={},overrides={}}={}){
 const item=byId.get(id);
 if(!item)throw new Error('Unknown commodity ID: '+id);
 const r=defaultRecipe(item.template,style,seed??deriveSeed(18472,id),templateVersion);
 return {...r,params:{...r.params,...params},overrides};
}
// Bounded LRU of generated PNG data URLs. Entries count UTF-16 string storage approximately;
// browser image decode memory is outside this cache's accounting. No canvas instances retained.
export class GoodsArt {
 constructor({engine=new EngravingEngine(),maxBytes=2_000_000,maxEntries=64}={}){
  if(!Number.isSafeInteger(maxBytes)||maxBytes<0||!Number.isSafeInteger(maxEntries)||maxEntries<0)throw new Error('Invalid cache budget.');
  this.engine=engine;this.maxBytes=maxBytes;this.maxEntries=maxEntries;this.cache=new Map();this.bytes=0;
 }
 supports(id){return byId.has(id);}
 clear(){this.cache.clear();this.bytes=0;}
 get(id,{style='copperplate',seed,templateVersion,params,overrides,width=80,height=width,background='transparent'}={}){
  const recipe=this.engine.validateRecipe(recipeForCommodity(id,{style,seed,templateVersion,params,overrides}));
  const options=validateOptions({width,height,background});
  const key=JSON.stringify([ENGINE_VERSION,recipe,options]),start=performance.now();
  const old=this.cache.get(key);
  if(old){this.cache.delete(key);this.cache.set(key,old);return {url:old.url,cacheHit:true,lookupMs:performance.now()-start};}
  const r=this.engine.render(recipe,options),url=r.canvas.toDataURL('image/png');
  if(!url.startsWith('data:image/png;base64,'))throw new Error('PNG export unavailable.');
  const size=2*(url.length+key.length);
  if(this.maxEntries>0&&size<=this.maxBytes){
   while(this.cache.size>=this.maxEntries||this.bytes+size>this.maxBytes){const [k,v]=this.cache.entries().next().value;this.cache.delete(k);this.bytes-=v.size;}
   this.cache.set(key,{url,size});this.bytes+=size;
  }
  return {url,cacheHit:false,lookupMs:performance.now()-start,renderMs:r.renderMs};
 }
}
export function makeGoodsArtResolver({fallback,art=new GoodsArt(),style='copperplate',size=80,fallbackDeferred=false,...options}={}){
 if(typeof fallback!=='function')throw new Error('A fallback URL function is required.');
 return id=>{
  if(!art.supports(id)||(fallbackDeferred&&isDeferred(id)))return fallback(id);
  try{return art.get(id,{...options,style,width:size,height:size}).url;}
  catch{return fallback(id);}
 };
}
