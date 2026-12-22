import {EngravingEngine,commodityCatalog} from '../src/engine.js';
import {recipeForCommodity} from '../src/integration/goods-art.js';
import {svg} from './diagnostic-svg.mjs';
import {createRequire} from 'node:module';
import fs from 'node:fs/promises';
const require=createRequire(import.meta.url),sharp=require('sharp'),e=new EngravingEngine();
const dir='benchmarks/sprint3';await fs.mkdir(dir,{recursive:true});
const width=1220,height=1290,cols=5,cellW=240,cellH=306,items=[];let labels='<text x="22" y="29" font-family="Georgia" font-size="23" fill="#342e25">Dust to Dollars · Production commodity proofs</text>';
const metrics=[];
for(const [i,item] of commodityCatalog.entries()){
 const r=recipeForCommodity(item.id),col=i%cols,row=Math.floor(i/cols),x=10+col*cellW,y=45+row*cellH;
 const xml=svg(e.generateCommands(r,{width:256}));const plate=await sharp(xml).resize(210,210).png().toBuffer();
 items.push({input:plate,left:x+15,top:y});
 const small=await sharp(svg(e.generateCommands(r,{width:40}))).png().toBuffer();
 items.push({input:small,left:x+100,top:y+213});
 labels+=`<text x="${x+120}" y="${y+274}" text-anchor="middle" font-family="Georgia" font-size="16" fill="#342e25">${item.name.replaceAll('&','&amp;')}</text><text x="${x+120}" y="${y+292}" text-anchor="middle" font-family="sans-serif" font-size="10" fill="#746c5d">${item.category} · 40 px proof above</text>`;
 const samples=[];for(let j=0;j<10;j++){const t=performance.now();e.generateCommands(r,{width:80});samples.push(performance.now()-t);}samples.sort((a,b)=>a-b);
 metrics.push({id:item.id,recipeBytes:Buffer.byteLength(JSON.stringify(r)),generationMedianMs:+samples[4].toFixed(2),generationMaxMs:+samples[9].toFixed(2)});
}
const overlay=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${labels}</svg>`);
const base=sharp({create:{width,height,channels:4,background:'#f5efdf'}}).composite([...items,{input:overlay,left:0,top:0}]);
await base.clone().png().toFile(dir+'/commodity-sheet.png');await base.webp({quality:83}).toFile(dir+'/commodity-sheet.webp');
await fs.writeFile(dir+'/generation-metrics.json',JSON.stringify({environment:'Node '+process.version+'; 10 runs per commodity at 80px; command generation only',metrics},null,2)+'\n');
console.log(metrics);
