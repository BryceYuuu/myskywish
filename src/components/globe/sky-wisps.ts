import { SKY_FIELD_SIZE, skyField } from '../../lib/sky-field';

let sheet: HTMLCanvasElement | undefined;

/** A seamless strip, cached independently of the city's artwork and zoom.
 * Fine streaks bend around the same larger eddies as the 3D high clouds. */
function cloudStrip() {
  if (sheet) return sheet;
  const canvas = document.createElement('canvas');
  const w = canvas.width = 512, h = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const field = skyField(), n = SKY_FIELD_SIZE;
  const sample = (x: number, y: number) =>
    field[(Math.floor(x) & (n-1)) + (Math.floor(y) & (n-1))*n]/255;
  const image = ctx.createImageData(w, h);
  for (let y=0; y<h; y++) {
    const v = y/h, feather = Math.sin(Math.PI*v);
    for (let x=0; x<w; x++) {
      const u = x*n/w;
      const roll = sample(u, v*102);
      const tuft = sample(u*2, v*277+roll*22);
      const fibre = sample(u*4, v*683+roll*62+tuft*20);
      const density = .57*roll + .31*tuft + .12*fibre;
      const edge = Math.max(0,Math.min(1,(density-.474)*3.6));
      const i=(x+y*w)*4;
      image.data[i] = 201+tuft*68;
      image.data[i+1] = 216+tuft*49;
      image.data[i+2] = 243+tuft*19;
      image.data[i+3] = 240*edge*edge*(3-2*edge)*feather;
    }
  }
  ctx.putImageData(image,0,0);
  sheet = canvas;
  return canvas;
}

export function drawWisps(ctx:CanvasRenderingContext2D, width:number, height:number, time:number, offset:number, strength:number) {
  const strip = cloudStrip();
  if (!strip) return;
  const span = Math.max(width*1.31,height*1.48);
  const x = ((time*.0031 + offset) % 1 + 1) % 1;
  const left = (x-1)*span;
  const depth = Math.min(height*.68,span*.286);
  ctx.save();
  ctx.globalAlpha = strength;
  ctx.drawImage(strip,left,-depth*.18,span,depth);
  ctx.drawImage(strip,left+span,-depth*.18,span,depth);
  ctx.restore();
}

// A gibbous moon behind the wisps, with faint earthshine on its unlit limb.
export function drawMoon(ctx:CanvasRenderingContext2D,x:number,y:number,r:number,night:number) {
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(.39);
  ctx.globalAlpha = night*night;
  const halo = ctx.createRadialGradient(0,0,0,0,0,r*11);
  halo.addColorStop(0,'rgba(209,222,255,.39)');
  halo.addColorStop(.2,'rgba(189,210,255,.12)');
  halo.addColorStop(1,'rgba(148,183,242,0)');
  ctx.fillStyle=halo;
  ctx.fillRect(-r*11,-r*11,r*22,r*22);
  ctx.fillStyle='rgba(166,184,215,.28)';
  ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();
  const sunlit=ctx.createLinearGradient(-r,0,r*.5,0);
  sunlit.addColorStop(0,'#fff5da');
  sunlit.addColorStop(.73,'#eee9da');
  sunlit.addColorStop(1,'#abb8c8');
  ctx.fillStyle=sunlit;
  ctx.beginPath();ctx.arc(0,0,r,Math.PI*.5,Math.PI*1.5);
  ctx.ellipse(0,0,r*.49,r,0,-Math.PI*.5,Math.PI*.5);
  ctx.fill();ctx.restore();
}
