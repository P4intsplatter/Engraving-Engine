// Optional diagnostics, not shipped runtime: translates command streams to SVG
// and uses sharp/librsvg to rasterize for review when a browser is unavailable.
import {EngravingEngine,defaultRecipe,templates} from '../src/engine.js';
import fs from 'node:fs/promises';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const sharp=require('sharp');
const e=new EngravingEngine();
function svg(g){
  const {width,height,background}=g.options;let out='',defs='',id=0,stack=[];
  for(const c of g.commands){
    if(c.op==='save'){out+='<g>';stack.push(1);}
    else if(c.op==='restore'){out+='</g>'.repeat(stack.pop());}
    else if(c.op==='transform'){out+=`<g transform="translate(${c.x} ${c.y}) scale(${c.sx} ${c.sy})">`;stack[stack.length-1]++;}
    else if(c.op==='clip'){const key='clip'+id++;defs+=`<clipPath id="${key}"><path d="${c.path}"/></clipPath>`;out+=`<g clip-path="url(#${key})">`;stack[stack.length-1]++;}
    else if(c.op==='fill')out+=`<path d="${c.path}" fill="${c.color}"/>`;
    else if(c.op==='stroke')out+=`<path d="${c.path}" fill="none" stroke="${c.color}" stroke-width="${c.width}" stroke-linecap="round" stroke-linejoin="round"/>`;
    else if(c.op==='dots')out+=`<g fill="${c.color}">${c.points.map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`;
  }
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 256 256"><defs>${defs}</defs>${background==='paper'?'<rect width="256" height="256" fill="'+g.style.paper+'"/>':''}${out}</svg>`);
}
const stats=[],composite=[];const sizes=[64,128,256,512],W=1130,H=4*292+90;
for(const [row,template] of templates.entries()){
  for(const [col,size] of sizes.entries()){
    const r=defaultRecipe(template);const g=e.generateCommands(r,{width:size,height:size});
    const png=await sharp(svg(g)).png().toBuffer();const resized=await sharp(png).resize(Math.min(size,256),Math.min(size,256)).png().toBuffer();
    composite.push({input:resized,left:160+col*240+Math.floor((240-Math.min(size,256))/2),top:64+row*292+Math.floor((270-Math.min(size,256))/2)});
    const samples=[];for(let i=0;i<30;i++){const t=performance.now();e.generateCommands(r,{width:size,height:size});samples.push(performance.now()-t);}
    samples.sort((a,b)=>a-b);stats.push({template,size,marks:g.markCount,recipeBytes:Buffer.byteLength(JSON.stringify(g.recipe)),generationMedianMs:+samples[14].toFixed(2),generationP95Ms:+samples[28].toFixed(2)});
    if(size===512)await fs.writeFile('benchmarks/'+template+'.png',png);
  }
}
let labels='<text x="24" y="29" font-size="21" font-family="serif" fill="#342e25">Engraving Lab — Sprint I · copperplate</text>';
for(let i=0;i<4;i++){labels+=`<text x="${280+i*240}" y="51" font-size="16" font-family="sans-serif" fill="#342e25" text-anchor="middle">${sizes[i]} px${i===3?" (½ scale)":""}</text><text x="22" y="${200+i*292}" font-size="20" font-family="serif" fill="#342e25">${templates[i]}</text>`;}
const overlay=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${labels}</svg>`);
await sharp({create:{width:W,height:H,channels:4,background:'#f5efdf'}}).composite([...composite,{input:overlay,left:0,top:0}]).png().toFile('benchmarks/contact-sheet.png');
await fs.writeFile('benchmarks/metrics.json',JSON.stringify({environment:'Node '+process.version+'; generation only; 30 repeated runs per cell; raster audit via sharp/librsvg, not Canvas',stats},null,2));
console.log(stats);
