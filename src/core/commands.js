export const clamp=(n,min=0,max=1)=>Math.max(min,Math.min(max,n));
export const round=n=>Math.round(n*1000)/1000;
export const pt=(x,y)=>round(x)+' '+round(y);
export const ellipse=(x,y,rx,ry)=>`M ${pt(x-rx,y)} a ${rx} ${ry} 0 1 0 ${2*rx} 0 a ${rx} ${ry} 0 1 0 ${-2*rx} 0 Z`;
export class Drawing {
  constructor(){this.commands=[];this.markCount=0;}
  push(c){this.commands.push(c);}
  group(path,fn){this.push({op:'save'}); if(path)this.push({op:'clip',path});fn();this.push({op:'restore'});}
  fill(path,color){this.push({op:'fill',path,color});}
  stroke(path,color,width=0.8,count=1){if(!path||width<=0)return;this.push({op:'stroke',path,color,width:round(width)});this.markCount+=count;}
  dots(points,color){if(!points.length)return;this.push({op:'dots',points,color});this.markCount+=points.length;}
  transform(x,y,sx,sy){this.push({op:'transform',x,y,sx,sy});}
}
