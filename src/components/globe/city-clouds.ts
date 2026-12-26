/** Artistic sky limits for the bundled backdrops, deliberately above every landmark.
 * These stay in image coordinates: neither a camera move nor cloud drift can move
 * a building, mountain, or tree. Unknown artwork gets a conservative upper strip.
 */
const SKY_LIMITS: Record<string, readonly (readonly [number, number])[]> = {
  beijing: [[0,.46],[.34,.46],[.40,.39],[.57,.39],[.63,.45],[1,.45]],
  chengdu: [[0,.19],[.15,.26],[.28,.32],[.45,.29],[.65,.24],[.77,.27],[.87,.20],[1,.30]],
  'dream-city': [[0,.38],[.40,.43],[.75,.43],[1,.34]],
  guangzhou: [[0,.44],[.37,.43],[.46,.40],[.475,.075],[.525,.075],[.54,.37],[.64,.32],[.73,.30],[.79,.35],[1,.34]],
  hangzhou: [[0,.27],[.07,.43],[.20,.48],[.43,.53],[.61,.52],[.68,.51],[.78,.48],[.91,.47],[.95,.29],[1,.21]],
  kyoto: [[0,.36],[.40,.34],[.46,.21],[.55,.21],[.63,.31],[.76,.27],[1,.29]],
  london: [[0,.56],[.21,.56],[.24,.435],[.28,.435],[.31,.61],[.46,.61],[.53,.54],[.57,.52],[.60,.52],[.65,.57],[.68,.535],[.72,.535],[.75,.58],[.85,.54],[.88,.54],[.94,.53],[.97,.53],[1,.56]],
  'new-york': [[0,.30],[.12,.26],[.19,.25],[.28,.36],[.57,.32],[.65,.25],[.73,.25],[.82,.32],[1,.31]],
  paris: [[0,.39],[.39,.43],[.47,.22],[.55,.22],[.62,.43],[.91,.43],[1,.36]],
  'region-alpine': [[0,.38],[.14,.40],[.40,.45],[.59,.39],[.70,.43],[1,.42]],
  'region-arid': [[0,.48],[.18,.47],[.42,.54],[.61,.50],[1,.52]],
  'region-coast': [[0,.53],[.66,.53],[1,.45]],
  'region-polar': [[0,.43],[.13,.49],[.43,.52],[.66,.48],[.79,.44],[1,.46]],
  'region-temperate': [[0,.48],[.25,.53],[.78,.52],[1,.48]],
  'region-tropical': [[0,.25],[.06,.27],[.14,.43],[.25,.49],[.74,.49],[.91,.37],[1,.25]],
  'san-francisco': [[0,.60],[.03,.57],[.06,.56],[.11,.58],[.125,.545],[.155,.545],[.18,.595],[.33,.60],[.37,.57],[.40,.57],[.44,.61],[.52,.60],[.59,.53],[.62,.49],[.65,.49],[.70,.57],[.76,.62],[.83,.61],[.865,.565],[.895,.565],[.92,.615],[1,.615]],
  shanghai: [[0,.45],[.33,.43],[.39,.25],[.46,.25],[.53,.35],[.59,.30],[.67,.22],[.75,.22],[.83,.39],[1,.42]],
  shenzhen: [[0,.44],[.44,.44],[.54,.23],[.63,.23],[.70,.40],[1,.43]],
  singapore: [[0,.64],[.06,.63],[.075,.62],[.11,.62],[.20,.64],[.30,.65],[.34,.63],[.40,.62],[.43,.59],[.46,.59],[.475,.46],[.70,.46],[.71,.57],[.76,.55],[.80,.56],[.84,.52],[.87,.50],[.90,.50],[.93,.53],[.96,.52],[1,.52]],
  sydney: [[0,.59],[.05,.57],[.13,.56],[.16,.51],[.42,.51],[.46,.57],[.49,.56],[.54,.56],[.59,.615],[.64,.615],[.68,.65],[.74,.605],[.80,.605],[.87,.605],[.91,.63],[1,.66]],
  tokyo: [[0,.40],[.13,.42],[.38,.43],[.47,.34],[.56,.34],[.63,.44],[.88,.43],[1,.39]],
  'urban-modern': [[0,.66],[.09,.63],[.11,.615],[.13,.615],[.18,.65],[.30,.665],[.38,.635],[.40,.61],[.43,.61],[.48,.62],[.505,.57],[.535,.57],[.55,.51],[.585,.51],[.60,.57],[.615,.43],[.65,.43],[.665,.505],[.69,.505],[.71,.57],[.765,.57],[.785,.535],[.815,.535],[.84,.57],[.87,.58],[.93,.56],[.965,.56],[1,.62]],
  'urban-historic': [[0,.535],[.055,.535],[.07,.59],[.11,.565],[.135,.565],[.18,.595],[.28,.60],[.315,.58],[.34,.595],[.46,.62],[.555,.62],[.575,.59],[.59,.59],[.61,.55],[.635,.55],[.66,.615],[.68,.605],[.70,.605],[.75,.62],[.81,.62],[.89,.60],[.91,.60],[.95,.565],[1,.565]],
};

function ceilingAt(profile: readonly (readonly [number, number])[], x: number) {
  for (let index = 1; index < profile.length; index++) {
    const [right, y] = profile[index], [left, prior] = profile[index - 1];
    if (x <= right) return prior + (y-prior)*(x-left)/(right-left);
  }
  return profile.at(-1)![1];
}

export function skyMask(scene: string, aspect: number) {
  const mask = document.createElement('canvas'); mask.width=1280; mask.height=Math.round(1280/aspect);
  const context=mask.getContext('2d');
  if (!context) return null;
  const profile=SKY_LIMITS[scene] ?? [[0,.20],[1,.20]];
  const limits=Array.from({length:mask.width},(_,x)=>ceilingAt(profile,x/(mask.width-1))*mask.height);
  const pixels=context.createImageData(mask.width,mask.height), feather=mask.height*.075;
  for(let x=0;x<mask.width;x++) for(let y=0;y<limits[x];y++) {
    const amount=Math.min(1,(limits[x]-y)/feather), index=(y*mask.width+x)*4;
    pixels.data[index]=pixels.data[index+1]=pixels.data[index+2]=255;
    pixels.data[index+3]=255*amount*amount*(3-2*amount);
  }
  context.putImageData(pixels,0,0);
  return {image:mask,limits};
}

/** Clean the sky once, so advected source pixels can never duplicate a landmark.
 * Short excluded spans are filled from the same row's valid sky, not generated
 * scene geometry. The fixed feathered mask hides those spans in the target.
 */
export function daySkyTexture(source: HTMLImageElement, mask: NonNullable<ReturnType<typeof skyMask>>) {
  const image=document.createElement('canvas'); image.width=mask.image.width; image.height=mask.image.height;
  const context=image.getContext('2d',{willReadFrequently:true});
  if(!context)return null;
  context.drawImage(source,0,0,image.width,image.height);
  const pixels=context.getImageData(0,0,image.width,image.height), {data}=pixels;
  const maxY=Math.ceil(Math.max(...mask.limits)), margin=4;
  for(let y=0;y<maxY;y++) {
    const row=y*image.width*4;
    let x=0;
    while(x<image.width) {
      if(y<mask.limits[x]-margin){x++;continue;}
      const start=x;
      while(x<image.width&&y>=mask.limits[x]-margin)x++;
      const left=start-1,right=x;
      for(let at=start;at<right;at++) for(let channel=0;channel<3;channel++) {
        const before=left>=0?data[row+left*4+channel]:right<image.width?data[row+right*4+channel]:data[Math.max(0,row-image.width*4)+at*4+channel];
        const after=right<image.width?data[row+right*4+channel]:before;
        data[row+at*4+channel]=before+(after-before)*(at-start+1)/(right-start+1);
      }
    }
  }
  context.putImageData(pixels,0,0);
  return image;
}

/** Cached, billowy night cloud detail. The baked moon and stars never advect. */
export function nightCloudTexture(random:()=>number) {
  const image=document.createElement('canvas');image.width=1024;image.height=256;
  const context=image.getContext('2d');if(!context)return image;
  const fieldWidth=65,fieldHeight=17,field=Array.from({length:fieldWidth*fieldHeight},()=>random());
  const noise=(x:number,y:number)=>{
    const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy);
    const sample=(dx:number,dy:number)=>field[((iy+dy)%fieldHeight)*fieldWidth+(ix+dx)%fieldWidth];
    return (sample(0,0)*(1-sx)+sample(1,0)*sx)*(1-sy)+(sample(0,1)*(1-sx)+sample(1,1)*sx)*sy;
  };
  const pixels=context.createImageData(image.width,image.height);
  for(let y=0;y<image.height;y++)for(let x=0;x<image.width;x++) {
    const nx=x/image.width,ny=y/image.height;
    const texture=noise(nx*8,ny*5)*.54+noise(nx*22,ny*13)*.29+noise(nx*58,ny*16)*.17;
    const center=.49+Math.sin(nx*8)*.11, envelope=Math.max(0,1-Math.pow(Math.abs(ny-center)/.43,2));
    const density=Math.min(1,Math.max(0,(texture-.29)*2.2))*envelope*envelope*Math.pow(Math.sin(nx*Math.PI),.7);
    const light=.66+texture*.30-ny*.12,index=(y*image.width+x)*4;
    pixels.data[index]=184*light;pixels.data[index+1]=205*light;pixels.data[index+2]=227*light;pixels.data[index+3]=density*225;
  }
  context.putImageData(pixels,0,0);return image;
}
