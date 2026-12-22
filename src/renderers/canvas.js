export function renderCanvas(commands,{width,height,background},style){
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const c=canvas.getContext('2d');if(!c)throw new Error('Canvas 2D unavailable.');
  if(background==='paper'){c.fillStyle=style.paper;c.fillRect(0,0,width,height);}
  const s=Math.min(width,height)/256;c.translate((width-256*s)/2,(height-256*s)/2);c.scale(s,s);
  c.lineCap='round';c.lineJoin='round';
  for(const cmd of commands){
    switch(cmd.op){
      case 'save':c.save();break;
      case 'restore':c.restore();break;
      case 'transform':c.translate(cmd.x,cmd.y);c.scale(cmd.sx,cmd.sy);break;
      case 'clip':c.clip(new Path2D(cmd.path));break;
      case 'fill':c.fillStyle=cmd.color;c.fill(new Path2D(cmd.path));break;
      case 'stroke':c.strokeStyle=cmd.color;c.lineWidth=cmd.width;c.stroke(new Path2D(cmd.path));break;
      case 'dots':c.fillStyle=cmd.color;c.beginPath();for(const [x,y,r] of cmd.points){c.moveTo(x+r,y);c.arc(x,y,r,0,Math.PI*2);}c.fill();break;
      default:throw new Error('Unknown drawing operation: '+cmd.op);
    }
  }
  return canvas;
}
