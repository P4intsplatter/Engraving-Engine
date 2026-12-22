// Compares the exact same visual command streams encoded as 80px WebP vs shared source+recipes.
// Development-only: requires Sharp. Existing game SVG sizes are a separately sourced baseline.
import fs from 'node:fs/promises';
import path from 'node:path';
import {gzipSync} from 'node:zlib';
import {createRequire} from 'node:module';
import {EngravingEngine,commodityCatalog} from '../src/engine.js';
import {recipeForCommodity} from '../src/integration/goods-art.js';
import {svg} from './diagnostic-svg.mjs';
const require=createRequire(import.meta.url),sharp=require('sharp'),e=new EngravingEngine();
async function walk(dir){let files=[];for(const f of await fs.readdir(dir,{withFileTypes:true})){const p=path.join(dir,f.name);files.push(...(f.isDirectory()?await walk(p):[p]));}return files;}
const files=await walk('src'),source=Buffer.concat(await Promise.all(files.filter(f=>f.endsWith('.js')).map(f=>fs.readFile(f))));
const recipes=commodityCatalog.map(c=>recipeForCommodity(c.id));const recipeBytes=Buffer.byteLength(JSON.stringify(recipes));
let webpBytes=0;
for(const r of recipes)webpBytes+=(await sharp(svg(e.generateCommands(r,{width:80,background:'transparent'}))).webp({lossless:true}).toBuffer()).length;
const existing=JSON.parse(await fs.readFile('benchmarks/sprint3/existing-svg-sizes.json','utf8'));
const result={count:recipes.length,width:80,sourceBytes:source.length,recipeBytes,sourceAndRecipesBytes:source.length+recipeBytes,idealCombinedGzipBytes:gzipSync(Buffer.concat([source,Buffer.from(JSON.stringify(recipes))])).length,losslessWebpBytes:webpBytes,existingGameSvgBytes:existing.totalBytes,existingGameCommit:existing.commit,notes:'Full src/ includes legacy and study templates; JSON recipes explicitly counted although adapter derives them; WebP is exact diagnostic renderer output, not the same raster as browser Canvas; original SVG raw sizes are not equivalent visual-quality assets. Gzip assumes one combined transfer; no runtime caches or dev previews counted.'};
await fs.writeFile('benchmarks/sprint3/storage.json',JSON.stringify(result,null,2)+'\n');console.log(result);
