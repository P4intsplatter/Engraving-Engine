import {EngravingEngine,commodityCatalog} from '../src/engine.js';
import {recipeForCommodity} from '../src/integration/goods-art.js';
import {svg} from './diagnostic-svg.mjs';
import {createRequire} from 'node:module';
import fs from 'node:fs/promises';
const sharp=createRequire(import.meta.url)('sharp'),e=new EngravingEngine();
const dir='benchmarks/sprint36';await fs.mkdir(dir,{recursive:true});
const width=1500,height=1320,cellW=300,cellH=320,items=[];let labels='<text x="15" y="26" font-size="22" font-family="Georgia" fill="#342e25">Commodity review · 256 / 128 / 80 / 40 px</text>';
const metrics=[];
for(const [i,item] of commodityCatalog.entries()){
 const r=recipeForCommodity(item.id),x=(i%5)*cellW,y=35+Math.floor(i/5)*cellH;
 const rows=[];
 for(const [size,dx,dy,display] of [[256,22,0,256],[128,10,182,94],[80,125,211,64],[40,238,228,40]]){
  const start=performance.now(),g=e.generateCommands(r,{width:size}),ms=performance.now()-start;
  rows.push({size,marks:g.markCount,generateMs:+ms.toFixed(2)});
  // Large specimens displayed at 180px in contact sheet; command generation at full native resolution.
  const dim=size===256?180:display;
  const png=await sharp(svg(g)).resize(dim,dim).png().toBuffer();
  items.push({input:png,left:x+(size===256?60:dx),top:y+dy});
 }
 labels+=`<text x="${x+150}" y="${y+294}" text-anchor="middle" font-size="16" font-family="Georgia" fill="#342e25">${item.name.replaceAll('&','&amp;')}</text><text x="${x+150}" y="${y+309}" text-anchor="middle" font-size="11" fill="#746c5d">${r.templateVersion===4?'v4 projected candidate':'v2 legacy fallback'}</text>`;
 metrics.push({id:item.id,version:r.templateVersion,recipeBytes:Buffer.byteLength(JSON.stringify(r)),rows});
}
const overlay=Buffer.from(`<svg width="${width}" height="${height}">${labels}</svg>`);
await sharp({create:{width,height,channels:3,background:'#f5efdf'}}).composite([...items,{input:overlay,left:0,top:0}]).webp({quality:83}).toFile(dir+'/commodity-review.webp');
await fs.writeFile(dir+'/generation-metrics.json',JSON.stringify({environment:'Node '+process.version+'; diagnostic command generation, one sample',metrics},null,2)+'\n');
