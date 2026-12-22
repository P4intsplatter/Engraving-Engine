import test from 'node:test';
import assert from 'node:assert/strict';
import {EngravingEngine,defaultRecipe,templates,profiles} from '../src/engine.js';
import {deriveSeed,rng} from '../src/core/random.js';
const e=new EngravingEngine();
test('seed derivation and random stream repeat; components differ',()=>{const a=rng(deriveSeed(42,'wood')),b=rng(deriveSeed(42,'wood')),c=rng(deriveSeed(42,'iron'));assert.deepEqual(Array.from({length:20},a),Array.from({length:20},b));assert.notEqual(c(),rng(deriveSeed(42,'wood'))());});
for(const template of templates){
 test(template+' deterministic, nonempty, balanced clips and finite data',()=>{const r=defaultRecipe(template);const a=e.generateCommands(r),b=e.generateCommands(JSON.parse(JSON.stringify(r)));assert.deepEqual(a,b);assert.ok(a.markCount>100);let balance=0;for(const cmd of a.commands){if(cmd.op==='save')balance++;if(cmd.op==='restore')balance--;assert.ok(balance>=0);assert.ok(!JSON.stringify(cmd).includes('NaN'));assert.ok(!JSON.stringify(cmd).includes('Infinity'));}assert.equal(balance,0);assert.notDeepEqual(a.commands,e.generateCommands({...r,seed:r.seed+1}).commands);assert.ok(e.generateCommands(r,{width:64}).markCount<a.markCount);});
}
test('styles alter marks and retain template',()=>{for(const style of Object.keys(profiles))assert.ok(e.generateCommands(defaultRecipe('barrel',style)).markCount>100);const a=e.generateCommands(defaultRecipe('barrel'));const b=e.generateCommands(defaultRecipe('barrel','woodcut'));assert.notDeepEqual(a.commands,b.commands);});
test('invalid recipes and options rejected',()=>{const r=defaultRecipe();for(const bad of [null,{}, {...r,seed:-1},{...r,seed:1.5},{...r,style:'__proto__'},{...r,template:'toString'},{...r,schemaVersion:3},{...r,params:{width:1,height:1}},{...r,overrides:{density:9}},{...r,overrides:{hello:1}},{...r,params:{...r.params,width:NaN}}])assert.throws(()=>e.generateCommands(bad));for(const bad of [{width:0},{height:2048},{renderer:'svg'},{background:'foo'},{width:12.5}])assert.throws(()=>e.generateCommands(r,bad));});
test('recipe canonicalization and geometry controls',()=>{const r=defaultRecipe('crate');const r2={...r,params:{wear:r.params.wear,height:1,width:1}};assert.deepEqual(e.generateCommands(r).commands,e.generateCommands(r2).commands);assert.notDeepEqual(e.generateCommands(r).commands,e.generateCommands({...r,params:{...r.params,width:1.1}}).commands);});
test('Canvas adapter executes complete draw stream and reports diagnostics using test doubles',()=>{
 const actions=[];class Path{constructor(p){assert.equal(typeof p,'string');this.path=p;}}
 const ctx=new Proxy({}, {get:(o,k)=>o[k]??((...args)=>actions.push([k,...args])),set:(o,k,v)=>{o[k]=v;return true;}});
 globalThis.Path2D=Path;globalThis.document={createElement(name){assert.equal(name,'canvas');return {getContext(type){assert.equal(type,'2d');return ctx;}};}};
 try{
   for(const template of templates){
     actions.length=0;const r=e.render(defaultRecipe(template),{width:128,height:256,background:'transparent'});
     assert.equal(r.canvas.width,128);assert.equal(r.canvas.height,256);assert.ok(r.renderMs>=0);assert.ok(r.markCount>0);
     assert.ok(actions.some(a=>a[0]==='clip'));assert.ok(actions.some(a=>a[0]==='stroke'));assert.equal(actions.filter(a=>a[0]==='save').length,actions.filter(a=>a[0]==='restore').length);assert.ok(!actions.some(a=>a[0]==='fillRect'));
   }
 }finally{delete globalThis.document;delete globalThis.Path2D;}
});
