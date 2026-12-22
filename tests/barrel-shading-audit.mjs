// Reproduce the user's comparison with only light elevation changed.
import {EngravingEngine,defaultRecipe} from '../src/engine.js';
import {svg} from './diagnostic-svg.mjs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),sharp=require('sharp'),engine=new EngravingEngine();
const size=320,images=[],angles=[15,30,57,75];
for(let row=0;row<2;row++)for(let col=0;col<angles.length;col++){
 const r=defaultRecipe('barrel','copperplate',18472,row+3);
 Object.assign(r.params,{bulge:.18});
 r.overrides={cameraAzimuth:-105,cameraElevation:25,lightAngle:-110,lightElevation:angles[col],density:1.85,weight:.95};
 const data=await sharp(svg(engine.generateCommands(r,{width:size}))).png().toBuffer();
 images.push({input:data,left:col*size,top:row*(size+28)+28});
 const label=Buffer.from(`<svg width="${size}" height="28"><text x="160" y="20" font-size="15" text-anchor="middle" fill="#342e25">v${row+3} · Light elevation ${angles[col]}°</text></svg>`);
 images.push({input:label,left:col*size,top:row*(size+28)});
}
await sharp({create:{width:size*angles.length,height:2*(size+28),channels:3,background:'#f5efdf'}}).composite(images).webp({quality:85}).toFile('benchmarks/barrel-shading.webp');
