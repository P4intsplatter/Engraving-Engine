import {validateRecipe,validateOptions,profiles,defaultRecipe,templates,studyTemplates,lightDefaults,projectedTemplates,shadedTemplates,geometryDefaults,latestVersion} from './core/recipe.js';
import {assemblyTemplates,drawCommodityAssembly} from './templates/commodities/projected-catalog.js';
import {validateReferenceRecipe} from './reference/recipe.js';
import {generateReferenceCommands} from './reference/render.js';
import {projected} from './templates/projected.js';
import {Drawing} from './core/commands.js';
import {objects} from './templates/objects.js';
import {objects as refinedObjects} from './templates/objects-v2.js';
import {studies} from './templates/studies.js';
import {commodityArt} from './templates/commodities/index.js';
export {commodityCatalog,commodityTemplates} from './templates/commodities/catalog.js';
import {lightVector} from './core/surfaces.js';
import {renderCanvas} from './renderers/canvas.js';
export {defaultRecipe,profiles,templates,studyTemplates,lightDefaults,projectedTemplates,shadedTemplates,geometryDefaults,latestVersion,validateRecipe};
export {defaultReferenceRecipe,referenceComponent,validateReferenceRecipe} from './reference/recipe.js';
export const ENGINE_VERSION='0.3.10-alpha.1';
export class EngravingEngine {
  validateRecipe(recipe){return recipe?.schemaVersion===2?validateReferenceRecipe(recipe):validateRecipe(recipe); }
  generateCommands(recipe,options={}){
    if(recipe?.schemaVersion===2)return generateReferenceCommands(recipe,options);
    const r=validateRecipe(recipe),o=validateOptions(options);
    const style={...profiles[r.style],...r.overrides};
    // Keep fine copperplate marks readable at the host's 40px icon size. Legacy templates remain untouched.
    if(Object.hasOwn(commodityArt,r.template)){const size=Math.min(o.width,o.height);style.weight*=Math.min(1.9,Math.max(1,Math.sqrt(144/size)));}
    const d=new Drawing();
    const lod=Math.max(1,Math.pow(256/Math.min(o.width,o.height),.56));
    // Keep the picture inside the plate at all supported scale variants.
    if(o.view==='wireframe'&&r.templateVersion<3)throw new Error('Wireframe requires projected geometry version 3 or newer.');
    const sx=r.templateVersion>=3?1:r.params.width,sy=r.templateVersion>=3?1:r.params.height;
    d.group(null,()=>{d.transform(128*(1-sx),128*(1-sy),sx,sy);
      const template=r.templateVersion===1?objects[r.template]:(refinedObjects[r.template]??studies[r.template]??commodityArt[r.template]);
      const light=lightVector(r.overrides.lightAngle??lightDefaults.lightAngle,r.overrides.lightElevation??lightDefaults.lightElevation);
      if(r.templateVersion>=3){
       const ctx={style,seed:r.seed,lod,wear:r.params.wear,light,template:r.template,params:r.params,overrides:r.overrides,view:o.view,templateVersion:r.templateVersion};
       if(r.templateVersion===4&&assemblyTemplates.includes(r.template))drawCommodityAssembly(d,ctx);
       else projected(d,ctx);
      }
      else template(d,{style,seed:r.seed,lod,wear:r.params.wear,light});
    });
    return {commands:d.commands,markCount:d.markCount,recipe:r,options:o,style};
  }
  render(recipe,options={}){
    const start=performance.now();const g=this.generateCommands(recipe,options);
    const generated=performance.now();const canvas=renderCanvas(g.commands,g.options,g.style);
    const end=performance.now();
    return {canvas,width:g.options.width,height:g.options.height,renderMs:end-start,generationMs:generated-start,drawingMs:end-generated,markCount:g.markCount,commandCount:g.commands.length,recipeBytes:new TextEncoder().encode(JSON.stringify(g.recipe)).length,cacheHit:false};
  }
}
