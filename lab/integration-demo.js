import {commodityCatalog} from '../src/engine.js';
import {GoodsArt,makeGoodsArtResolver} from '../src/integration/goods-art.js';
const art=new GoodsArt(),url=makeGoodsArtResolver({art,fallback:()=>''});
const grid=document.getElementById('goods');
function render(){
 const start=performance.now();
 grid.replaceChildren(...commodityCatalog.map(item=>{
  const row=document.createElement('div');row.className='good';
  const image=document.createElement('img');image.src=url(item.id);image.alt='';image.width=40;image.height=40;
  const text=document.createElement('span');text.textContent=item.name;const small=document.createElement('small');small.textContent=item.category;text.append(small);row.append(image,text);return row;
 }));
 document.getElementById('cache-report').textContent=`${commodityCatalog.length} goods · ${(performance.now()-start).toFixed(1)} ms · ${Math.round(art.bytes/1024)} KiB cached`;
}
document.getElementById('repaint').addEventListener('click',render);
render();
