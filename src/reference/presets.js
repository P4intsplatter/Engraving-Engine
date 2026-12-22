import {referenceComponent as part,defaultReferenceRecipe} from './recipe.js';
import {oval} from './geometry.js';
const transform=(points,angle,cx=128,cy=128)=>{
 const a=angle*Math.PI/180,cs=Math.cos(a),sn=Math.sin(a);
 return points.map(([x,y])=>[cx+x*cs-y*sn,cy+x*sn+y*cs]);
};
const component=(id,name,points,rotation,material,surface='cylinder',depth=.65,angle=90,holes=[])=>part(id,name,transform(points,rotation),{material,surface,depth,angle:angle+rotation,holes:holes.map(h=>transform(h,rotation))});
export function toolsReference(){
 // Original generic crossed hand tools, authored from physical components,
 // not copied from a reference image or retained raster.
 const shovel=38,pick=-43;
 return defaultReferenceRecipe([
  component('shovel-shaft','Shovel · wooden shaft',[[-5,-64],[5,-64],[5,68],[-5,68]],shovel,'wood'),
  component('shovel-grip','Shovel · D grip',[[-5,60],[5,60],[17,73],[18,87],[12,94],[-12,94],[-18,87],[-17,73]],shovel,'iron','convex',.65,90,[[[-4,72],[4,72],[10,79],[10,86],[-10,86],[-10,79]]]),
  component('shovel-blade','Shovel · spade blade',[[-5,-47],[-10,-59],[-28,-58],[-31,-77],[-28,-93],[-18,-108],[0,-117],[18,-108],[28,-93],[31,-77],[28,-58],[10,-59],[5,-47]],shovel,'iron','concave',.75),
  component('shovel-socket','Shovel · blade socket',[[-5,-53],[5,-53],[7,-79],[2,-95],[-2,-95],[-7,-79]],shovel,'iron','cylinder',.8),
  component('pick-handle','Pick · wooden handle',[[-7,-72],[7,-72],[6,103],[3,107],[-3,107],[-6,103]],pick,'wood'),
  component('pick-head','Pick · forged head',[[-92,-55],[-70,-73],[-48,-86],[-24,-91],[-12,-89],[-9,-82],[9,-82],[13,-88],[29,-89],[49,-80],[68,-67],[92,-42],[68,-54],[49,-60],[28,-64],[12,-66],[8,-73],[-8,-73],[-13,-67],[-29,-68],[-50,-65],[-72,-60]],pick,'iron','convex',.72,0),
  component('pick-eye','Pick · handle eye',[[-10,-88],[10,-88],[12,-70],[8,-65],[-8,-65],[-12,-70]],pick,'iron','convex',.58)
 ]);
}
export function goldReference(){
 const bowl=[[29,101],[38,131],[51,155],[73,177],[102,191],[128,194],[154,191],[183,177],[205,155],[218,131],[227,101]];
 const top=oval(128,101,99,48,64);
 return defaultReferenceRecipe([
  part('pan-wall','Pan · outer wall',[...bowl,...top.slice(32,64).reverse().filter(p=>Math.abs(p[1]-101)>1)],{material:'iron',surface:'convex',depth:.8,angle:83}),
  part('pan-rim','Pan · rolled lip',top,{material:'iron',surface:'convex',depth:.48,angle:10,holes:[oval(128,101,91,41,64)]}),
  part('pan-inner','Pan · concave basin',oval(128,101,91,41,64),{material:'iron',surface:'concave',depth:.9,angle:20}),
  part('gold-bed','Gold · settled particles',oval(128,113,29,12,32),{material:'gold',surface:'flat',depth:0,angle:0})
 ]);
}
