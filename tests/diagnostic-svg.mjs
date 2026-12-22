// Optional diagnostic adapter, not part of runtime.
export function svg(g){
  const {width,height,background}=g.options;let out='',defs='',id=0,stack=[];
  for(const c of g.commands){
    if(c.op==='save'){out+='<g>';stack.push(1);}
    else if(c.op==='restore'){out+='</g>'.repeat(stack.pop());}
    else if(c.op==='transform'){out+=`<g transform="translate(${c.x} ${c.y}) scale(${c.sx} ${c.sy})">`;stack[stack.length-1]++;}
    else if(c.op==='clip'){const key='clip'+id++;defs+=`<clipPath id="${key}"><path d="${c.path}"/></clipPath>`;out+=`<g clip-path="url(#${key})">`;stack[stack.length-1]++;}
    else if(c.op==='fill')out+=`<path d="${c.path}" fill="${c.color}"/>`;
    else if(c.op==='stroke')out+=`<path d="${c.path}" fill="none" stroke="${c.color}" stroke-width="${c.width}" stroke-linecap="round" stroke-linejoin="round"/>`;
    else if(c.op==='dots')out+=`<g fill="${c.color}">${c.points.map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`;
  }
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 256 256"><defs>${defs}</defs>${background==='paper'?'<rect width="256" height="256" fill="'+g.style.paper+'"/>':''}${out}</svg>`);
}
