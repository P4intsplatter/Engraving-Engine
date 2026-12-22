import {EngravingEngine,defaultRecipe,profiles,templates,studyTemplates,lightDefaults,commodityCatalog,commodityTemplates,projectedTemplates,shadedTemplates,geometryDefaults,latestVersion} from '../src/engine.js';
const $=id=>document.getElementById(id);
const engine=new EngravingEngine();
const names={sphere:'Shaded sphere',barrel:'Wooden barrel',crate:'Freight crate',sack:'Cloth sack',cube:'Cube study',cylinder:'Cylinder study',cone:'Cone study','tone-strip':'Five-tone proof',...Object.fromEntries(studyTemplates.filter(t=>t.startsWith('study-')).map(t=>[t,t.slice(6).replace(/^./,c=>c.toUpperCase())+' study']))};
Object.assign(names,Object.fromEntries(commodityCatalog.map(c=>[c.template,c.name])));
const controls=[
 ['cameraAzimuth','Camera azimuth',-180,180,5],['cameraElevation','Camera elevation',10,65,5],['bulge','Barrel bulge',0,.32,.01],['lightAngle','Light azimuth',-180,180,5],['lightElevation','Light elevation',15,75,3],['density','Line density',.4,2,.05],['weight','Line weight',.4,2,.05],['angle','Hatch angle',-45,45,5],['irregularity','Ink irregularity',0,1,.05],['contrast','Contrast',.65,1.6,.05],['width','Width',.8,1.2,.05],['height','Height',.8,1.2,.05],['wear','Wear (wood)',0,1,.05]
];
function switchTemplate(name,version=latestVersion(name),source=recipe){
 const next=defaultRecipe(name,source.style,source.seed,version);
 for(const k of Object.keys(next.params))if(Object.hasOwn(source.params,k))next.params[k]=source.params[k];
 for(const [k,v] of Object.entries(source.overrides)){
  if(k.startsWith('camera')&&version<3||k.startsWith('light')&&version===1)continue;
  next.overrides[k]=v;
 }
 return next;
}
let recipe=defaultRecipe(),result,scheduled=0,thumbKey='',thumbTimer;
for(const id of studyTemplates){const option=document.createElement('option');option.value=id;option.textContent=names[id];$('study').append(option);}
$('study').addEventListener('change',()=>{if(!$('study').value)return;recipe=switchTemplate($('study').value);sync();draw();});
for(const item of commodityCatalog){const option=document.createElement('option');option.value=item.template;option.textContent=item.name;$('commodity').append(option);}
$('commodity').addEventListener('change',()=>{if(!$('commodity').value)return;recipe=switchTemplate($('commodity').value);sync();draw();});
const thumbs=new Map();
for(const name of templates){const b=document.createElement('button');b.className='specimen';b.type='button';b.dataset.template=name;const span=document.createElement('span');span.textContent=names[name];b.append(span);b.addEventListener('click',()=>{recipe=switchTemplate(name);sync();draw();});$('specimens').append(b);thumbs.set(name,b);}
for(const [id,label,min,max,step] of controls){const row=document.createElement('label');row.innerHTML='<span class="slider-label"><span></span><output></output></span><input type="range">';row.querySelector('span span').textContent=label;const input=row.querySelector('input');Object.assign(input,{id,min,max,step});input.addEventListener('input',()=>{const n=Number(input.value);if(['width','height','wear','bulge'].includes(id))recipe.params[id]=n;else recipe.overrides[id]=n;row.querySelector('output').value=fmt(id,n);queue();});$('sliders').append(row);}
function fmt(id,n){return ['angle','lightAngle','lightElevation','cameraAzimuth','cameraElevation'].includes(id)?n+'°':n.toFixed(2);}
function status(message,error=false){$('status').textContent=message;$('status').classList.toggle('error',error);}
function sync(){ $('style').value=recipe.style;$('seed').value=recipe.seed;$('version').value=String(recipe.templateVersion);const v3=recipe.templateVersion>=3,versions=[...(templates.includes(recipe.template)?[1]:[]),2,...(projectedTemplates.includes(recipe.template)?[3]:[]),...(shadedTemplates.includes(recipe.template)?[4]:[])];for(const o of $('version').options)o.disabled=!versions.includes(Number(o.value));$('version').disabled=versions.length===1;$('view').disabled=!v3;if(!v3)$('view').value='engraving';for(const id of ['cameraAzimuth','cameraElevation'])$(id).disabled=!v3;$('bulge').disabled=!v3||!['barrel','goods-gateway_whiskey'].includes(recipe.template);$('angle').disabled=v3;$('commodity').value=commodityTemplates.includes(recipe.template)?recipe.template:'';$('study').value=studyTemplates.includes(recipe.template)?recipe.template:'';const effective={...profiles[recipe.style],...lightDefaults,...geometryDefaults,...recipe.overrides,...recipe.params};for(const [id] of controls){$(id).value=effective[id];$(id).parentElement.querySelector('output').value=fmt(id,effective[id]);}for(const id of ['lightAngle','lightElevation'])$(id).disabled=recipe.templateVersion===1||recipe.template==='tone-strip';$('wear').disabled=!['crate','barrel','study-wood','goods-gateway_whiskey','goods-pine_timber','goods-cedar_shingles','goods-redwood_planks','goods-wagon_spokes'].includes(recipe.template);$('recipe').value=JSON.stringify(recipe,null,2);}
function queue(){cancelAnimationFrame(scheduled);clearTimeout(thumbTimer);scheduled=requestAnimationFrame(()=>draw(false));thumbTimer=setTimeout(()=>refreshSpecimens(),200);}
function refreshSpecimens(){const background=$('background').value;const key=JSON.stringify([recipe.templateVersion,recipe.style,recipe.seed,recipe.params,recipe.overrides,background]);if(key===thumbKey)return;for(const [name,b] of thumbs){const c=engine.render(switchTemplate(name,name===recipe.template?recipe.templateVersion:latestVersion(name)),{width:128,height:128,background}).canvas;c.setAttribute('aria-hidden','true');b.querySelector('canvas')?.remove();b.prepend(c);}thumbKey=key;}
function draw(refreshThumbs=true){try{
  const n=Number($('resolution').value),background=$('background').value;
  result=engine.render(recipe,{width:n,height:n,background,view:$('view').value});
  const canvas=result.canvas;canvas.setAttribute('aria-label',names[recipe.template]+' procedural engraving');
  $('preview').classList.toggle('transparent',background==='transparent');$('preview').replaceChildren(canvas);
  $('plate-title').textContent=names[recipe.template];$('plate-meta').textContent='Seed '+recipe.seed+' · '+$('style').selectedOptions[0].textContent+' · v'+recipe.templateVersion;
  $('time').textContent=result.renderMs.toFixed(1)+' ms';$('marks').textContent=result.markCount.toLocaleString();$('bytes').textContent=result.recipeBytes+' B';$('dims').textContent=n+' × '+n;
  $('recipe').value=JSON.stringify(recipe,null,2);
  for(const [name,b] of thumbs)b.setAttribute('aria-pressed',String(name===recipe.template));
  if(refreshThumbs!==false)refreshSpecimens();
  status('');
}catch(e){status(e.message,true);}}
$('version').addEventListener('change',()=>{recipe=switchTemplate(recipe.template,Number($('version').value));sync();draw();});
$('style').addEventListener('change',()=>{recipe.style=$('style').value;recipe.overrides=Object.fromEntries(Object.entries(recipe.overrides).filter(([k])=>k.startsWith('light')||k.startsWith('camera')));sync();draw();});
$('seed').addEventListener('change',()=>{try{if(!$('seed').value.trim())throw new Error('Enter a seed.');recipe=engine.validateRecipe({...recipe,seed:Number($('seed').value)});sync();draw();}catch(e){status(e.message,true);}});
$('new-seed').addEventListener('click',()=>{recipe.seed=crypto.getRandomValues(new Uint32Array(1))[0];sync();draw();});
for(const id of ['resolution','background','view'])$(id).addEventListener('change',draw);
$('barrel-proof').addEventListener('click',()=>{
 recipe=defaultRecipe('barrel','copperplate',18472,4);
 recipe.params.bulge=.18;
 Object.assign(recipe.overrides,{cameraAzimuth:-105,cameraElevation:25,lightAngle:-110,lightElevation:30,density:1.85,weight:.95});
 $('resolution').value='256';$('view').value='engraving';$('background').value='paper';sync();draw();
});
$('reset').addEventListener('click',()=>{recipe=defaultRecipe(recipe.template,recipe.style,recipe.seed,recipe.templateVersion);sync();draw();});
function apply(text){try{recipe=engine.validateRecipe(JSON.parse(text));sync();draw();status('Recipe loaded.');}catch(e){status('Recipe rejected: '+e.message,true);}}
$('apply').addEventListener('click',()=>apply($('recipe').value));
$('import').addEventListener('change',async()=>{const f=$('import').files[0];if(f){if(f.size>65536)status('Recipe must be smaller than 64 KB.',true);else try{apply(await f.text());}catch(e){status(e.message,true);}}$('import').value='';});
function download(blob,name){const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
$('json').addEventListener('click',()=>download(new Blob([JSON.stringify(recipe,null,2)],{type:'application/json'}),recipe.template+'-'+recipe.seed+'.json'));
$('png').addEventListener('click',()=>{if(result)result.canvas.toBlob(blob=>{if(blob)download(blob,recipe.template+'-'+recipe.seed+'.png');else status('PNG export failed.',true);});});
$('copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('recipe').value);status('Recipe copied.');}catch{ $('recipe').focus();$('recipe').select();status('Select and copy the recipe manually.');}});
const requested=new URLSearchParams(location.search).get('commodity');
const requestedItem=commodityCatalog.find(item=>item.id===requested);
if(requestedItem)recipe=defaultRecipe(requestedItem.template,recipe.style,recipe.seed);
sync();draw();
