// Diagnostic contact sheet input; optional sharp dependency, not runtime art.
import {EngravingEngine,defaultRecipe} from '../src/engine.js';
import {svg} from './diagnostic-svg.mjs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),sharp=require('sharp'),engine=new EngravingEngine();
const rows=['barrel','goods-pine_timber','cylinder','cone','cube'],images=[];
for(let i=0;i<rows.length;i++)for(let j=0;j<4;j++){
 const t=rows[i],r=defaultRecipe(t,'copperplate',18472,j===0?2:3);
 if(j===3)r.overrides={cameraAzimuth:-30,cameraElevation:45};
 const view=j===2?'wireframe':'engraving';
 const data=await sharp(svg(engine.generateCommands(r,{width:256,view}))).png().toBuffer();
 images.push({input:data,left:j*256,top:i*256});
}
await sharp({create:{width:1024,height:rows.length*256,channels:3,background:'#f5efdf'}}).composite(images).webp({quality:85}).toFile('benchmarks/sprint35-geometry.webp');
