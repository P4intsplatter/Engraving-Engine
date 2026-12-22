import {assemblyTemplates} from '../templates/commodities/projected-catalog.js';
import {commodityTemplates} from '../templates/commodities/catalog.js';
export const templates = ['sphere','barrel','crate','sack'];
export const studyTemplates = ['cube','cylinder','cone','study-wood','study-iron','study-cloth','study-stone','study-leather','study-skin','tone-strip'];
export const projectedTemplates=['barrel','cube','cylinder','cone','goods-gateway_whiskey','goods-pine_timber'];
export const geometryDefaults=Object.freeze({cameraAzimuth:-125,cameraElevation:25,bulge:.17});
export const shadedTemplates=['barrel','goods-gateway_whiskey',...assemblyTemplates];
export const latestVersion=t=>shadedTemplates.includes(t)?4:projectedTemplates.includes(t)?3:2;
export const lightDefaults=Object.freeze({lightAngle:-135,lightElevation:48});
export const profiles = Object.freeze({
  copperplate: Object.freeze({ink:'#342e25',paper:'#f5efdf',density:1.15,weight:0.85,angle:0,irregularity:0.25,contrast:1.1}),
  newspaper: Object.freeze({ink:'#2e2a23',paper:'#eee6d2',density:0.9,weight:1.18,angle:0,irregularity:0.35,contrast:1.3}),
  woodcut: Object.freeze({ink:'#302a22',paper:'#f4ebd8',density:0.65,weight:1.75,angle:0,irregularity:0.5,contrast:1.55})
});
const rules = {density:[0.4,2],weight:[0.4,2],angle:[-45,45],irregularity:[0,1],contrast:[0.65,1.6]};
const lightingRules={lightAngle:[-180,180],lightElevation:[15,75]};
const paramRules = {width:[0.8,1.2],height:[0.8,1.2],wear:[0,1]};
function plain(v) { return !!v && typeof v==='object' && !Array.isArray(v) && (Object.getPrototypeOf(v)===Object.prototype || Object.getPrototypeOf(v)===null); }
function checkKeys(o,allowed,label) {
  if(!plain(o)) throw new Error(label+' must be an object.');
  for(const k of Object.keys(o)) if(!allowed.includes(k)) throw new Error('Unknown '+label+' field: '+k);
}
function number(v,min,max,label) {
  if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max) throw new Error(label+' must be between '+min+' and '+max+'.');
  return v;
}
export function defaultRecipe(template='barrel',style='copperplate',seed=18472,templateVersion=latestVersion(template)) {
  return {schemaVersion:1,template,templateVersion,seed,style,params:{width:1,height:1,wear:0.2,...(templateVersion>=3?{bulge:geometryDefaults.bulge}:{})},overrides:{}};
}
export function validateRecipe(r) {
  checkKeys(r,['schemaVersion','template','templateVersion','seed','style','params','overrides'],'recipe');
  if(r.schemaVersion!==1||![1,2,3,4].includes(r.templateVersion)) throw new Error('Unsupported recipe or template version.');
  if(r.templateVersion===4?!shadedTemplates.includes(r.template):r.templateVersion===3?!projectedTemplates.includes(r.template):!templates.includes(r.template)&&!(r.templateVersion===2&&(studyTemplates.includes(r.template)||commodityTemplates.includes(r.template)))) throw new Error('Unknown template: '+r.template);
  if(typeof r.style!=='string'||!Object.hasOwn(profiles,r.style)) throw new Error('Unknown style: '+r.style);
  if(!Number.isSafeInteger(r.seed)||r.seed<0||r.seed>4294967295) throw new Error('Seed must be an integer from 0 to 4294967295.');
  const activeRules=r.templateVersion===1?rules:{...rules,...lightingRules,...(r.templateVersion>=3?{cameraAzimuth:[-180,180],cameraElevation:[10,65]}:{})};
  const activeParams=r.templateVersion>=3?{...paramRules,bulge:[0,.32]}:paramRules;
  checkKeys(r.params,Object.keys(activeParams),'params'); checkKeys(r.overrides??{}, Object.keys(activeRules),'overrides');
  const params={},overrides={};
  for(const [k,b] of Object.entries(activeParams)) params[k]=number(r.params[k],...b,'params.'+k);
  for(const [k,b] of Object.entries(activeRules)) if(Object.hasOwn(r.overrides??{},k)) overrides[k]=number(r.overrides[k],...b,'overrides.'+k);
  return {schemaVersion:1,template:r.template,templateVersion:r.templateVersion,seed:r.seed,style:r.style,params,overrides};
}
export function validateOptions(o={}) {
  checkKeys(o,['width','height','renderer','background','view'],'options');
  const width=o.width??256,height=o.height??width,renderer=o.renderer??'canvas',background=o.background??'paper',view=o.view??'engraving';
  for(const n of [width,height]) if(!Number.isInteger(n)||n<32||n>1024) throw new Error('Dimensions must be integers from 32 to 1024.');
  if(renderer!=='canvas') throw new Error('Only Canvas is supported in this sprint.');
  if(!['paper','transparent'].includes(background)) throw new Error('Background must be paper or transparent.');
  if(!['engraving','wireframe'].includes(view))throw new Error('Unknown geometry view.');
  return {width,height,renderer,background,view};
}
