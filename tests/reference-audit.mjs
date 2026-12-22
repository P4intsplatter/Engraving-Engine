import {EngravingEngine} from '../src/engine.js';
import {toolsReference,goldReference} from '../src/reference/presets.js';
import {svg} from './diagnostic-svg.mjs';
import {createRequire} from 'node:module';
const sharp=createRequire(import.meta.url)('sharp'),e=new EngravingEngine(),size=320,images=[];
for(const [row,recipe] of [toolsReference(),goldReference()].entries())for(const [col,view] of ['wireframe','engraving'].entries()){
 const data=await sharp(svg(e.generateCommands(recipe,{width:size,view}))).png().toBuffer();
 images.push({input:data,left:col*size,top:row*size});
}
await sharp({create:{width:size*2,height:size*2,channels:3,background:'#f5efdf'}}).composite(images).webp({quality:85}).toFile('benchmarks/reference-studio.webp');
