import {EngravingEngine,defaultRecipe,templates,studyTemplates} from '../src/engine.js';
import {svg} from './diagnostic-svg.mjs';
import fs from 'node:fs/promises';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),sharp=require('sharp'),engine=new EngravingEngine();
const dir='benchmarks/sprint2';await fs.mkdir(dir,{recursive:true});
const stats=[];
function text(x,y,content,size=16,anchor='middle'){return `<text x="${x}" y="${y}" font-family="Georgia,serif" font-size="${size}" fill="#342e25" text-anchor="${anchor}">${content}</text>`;}
async function plate(r,size){const g=engine.generateCommands(r,{width:size});return sharp(svg(g)).png().toBuffer();}
async function sheet(name,w,h,items,labels){
 const layers=await Promise.all(items.map(async ({recipe,size,display,left,top})=>({input:await sharp(await plate(recipe,size)).resize(display,display).png().toBuffer(),left,top})));
 const label=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${labels}</svg>`);
 await sharp({create:{width:w,height:h,channels:4,background:'#f5efdf'}}).composite([...layers,{input:label,left:0,top:0}]).png().toFile(dir+'/'+name+'.png');
}
const items=[];let labels=text(24,29,'Sprint II — original and refined engraving',22,'start');
for(const [i,t] of templates.entries()){
 const top=65+i*275;
 labels+=text(24,top+126,t,20,'start');
 for(const [col,v] of [1,2].entries())items.push({recipe:defaultRecipe(t,'copperplate',18472,v),size:256,display:256,left:130+col*265,top});
 items.push({recipe:defaultRecipe(t),size:64,display:64,left:685,top:top+90},{recipe:defaultRecipe(t),size:128,display:128,left:805,top:top+63});
}
labels+=text(258,54,'Sprint I · v1')+text(523,54,'Sprint II · v2')+text(717,54,'64 px')+text(869,54,'128 px');
await sheet('comparison',960,1175,items,labels);
for(const t of templates){const r=defaultRecipe(t);await fs.writeFile(dir+'/'+t+'.png',await plate(r,512));for(const size of [64,128,256,512]){
 const o={width:size},g=engine.generateCommands(r,o),samples=[];
 for(let i=0;i<30;i++){const start=performance.now();engine.generateCommands(r,o);samples.push(performance.now()-start);}
 samples.sort((a,b)=>a-b);stats.push({template:t,size,marks:g.markCount,recipeBytes:Buffer.byteLength(JSON.stringify(g.recipe)),generationMedianMs:+samples[14].toFixed(2),generationP95Ms:+samples[28].toFixed(2)});
}}
const studies=[];let lab=text(24,29,'Surface &amp; material studies — identical light direction',22,'start');
for(const [i,t] of studyTemplates.filter(t=>t!=='tone-strip').entries()){const col=i%3,row=Math.floor(i/3),left=col*256+12,top=row*290+50;studies.push({recipe:defaultRecipe(t),size:256,display:244,left,top});lab+=text(left+122,top+263,t.replace('study-',''),17);}
await sheet('material-studies',792,930,studies,lab);
await fs.writeFile(dir+'/tone-strip.png',await plate(defaultRecipe('tone-strip'),512));
const lights=[];let l=text(24,29,'Directional lighting — azimuth changes, geometry preserved',22,'start');
for(const [row,t] of ['sphere','barrel','crate'].entries())for(const [col,a] of [-135,-45,45,135].entries()){
 const r=defaultRecipe(t);r.overrides.lightAngle=a;
 lights.push({recipe:r,size:256,display:224,left:col*228+10,top:row*250+52});
 l+=text(col*228+122,row*250+291,t+' · '+a+'°',15);
}
await sheet('lighting',932,811,lights,l);
await fs.writeFile(dir+'/metrics.json',JSON.stringify({environment:'Node '+process.version+'; generation only; 30 repeated samples; diagnostic rasterizer is Sharp/librsvg, not Canvas',stats},null,2)+'\n');
console.log(stats);
