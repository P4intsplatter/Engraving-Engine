// Canonical repository paths for reviewed reference recipes. No network writes.
import {commodityCatalog} from '../templates/commodities/catalog.js';
import {validateReferenceRecipe} from './recipe.js';
const items=new Map(commodityCatalog.map(c=>[c.id,c]));
const legacyPaths=Object.freeze({salt_pork:'data/salt-pork.json',gold_dust:'data/placer-gold.json'});
export function commodityPath(id){
 if(!items.has(id))throw Error('Unknown commodity ID.');
 return 'data/'+id+'.json';
}
export function libraryFilename(recipe){
 const r=validateReferenceRecipe(recipe);
 if(r.commodityId)return commodityPath(r.commodityId).split('/').at(-1);
 return ((r.title??'reference-engraving').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'reference-engraving')+'.json';
}
export function latestLocalRecipe(saved,id){
 return [...saved].reverse().find(r=>(r.commodityId??'')===id)??null;
}
export function validateLibraryRecipe(id,value){
 if(!items.has(id))throw Error('Unknown commodity ID.');
 const r=validateReferenceRecipe(value);
 if(r.commodityId!==id)throw Error('Library file commodity does not match '+id+'.');
 if(!r.components.length&&!r.contours?.length)throw Error('Library path contains no geometry.');
 return r;
}
export async function loadLibraryRecipe(id,fetcher=fetch){
 let path=commodityPath(id),res=await fetcher(new URL('../../'+path,import.meta.url),{cache:'no-cache'});
 if(res.status===404&&legacyPaths[id]){path=legacyPaths[id];res=await fetcher(new URL('../../'+path,import.meta.url),{cache:'no-cache'});}
 if(res.status===404)return null;
 if(!res.ok)throw Error('Could not load '+path+' (HTTP '+res.status+').');
 return validateLibraryRecipe(id,await res.json());
}
