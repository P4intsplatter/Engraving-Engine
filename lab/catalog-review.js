import {catalogReview} from '../src/integration/catalog-review.js';
import {GoodsArt} from '../src/integration/goods-art.js';
const $=id=>document.getElementById(id),art=new GoodsArt({maxBytes:4_000_000,maxEntries:80});
function plate(item,version,size,label){
 const figure=document.createElement('figure'),img=document.createElement('img'),caption=document.createElement('figcaption');
 img.width=size;img.height=size;img.alt=item.name+' '+label;img.src=art.get(item.id,{templateVersion:version,width:size,background:'paper'}).url;
 caption.textContent=label;figure.append(img,caption);return figure;
}
function render(){
 const size=Number($('review-size').value),filter=$('review-filter').value,items=catalogReview.filter(c=>filter==='all'||c.status===filter);
 const cards=items.map(item=>{
  const card=document.createElement('article');card.className='review-card';
  const title=document.createElement('div');title.className='review-title';
  const h=document.createElement('h2');h.textContent=item.name;
  const a=document.createElement('a');a.textContent='Inspect in lab';a.href='procedural-lab.html?commodity='+encodeURIComponent(item.id);title.append(h,a);
  const plates=document.createElement('div');plates.className='plates';
  plates.append(plate(item,2,size,'Legacy v2'));
  if(item.version!==2)plates.append(plate(item,item.version,size,'Projected v'+item.version));
  const status=document.createElement('small');status.className='status '+item.status;status.textContent=(item.status==='deferred'?'Deferred — ':'Candidate — ')+item.reason;
  card.append(title,plates,status);return card;
 });
 $('review-grid').replaceChildren(...cards);
 $('review-summary').textContent=items.length+' shown · '+catalogReview.filter(c=>c.status==='candidate').length+' projected candidates · '+catalogReview.filter(c=>c.status==='deferred').length+' deferred';
}
$('review-size').addEventListener('change',render);$('review-filter').addEventListener('change',render);render();
