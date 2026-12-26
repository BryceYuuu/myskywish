/** Test-only observation of the actual city WebGL program. The calibration pass
 * reuses its program, buffers, uniforms and viewport, then restores both images
 * and redraws before the application's 2D compositor consumes this frame. */
export function installFloatingGpuAudit() {
  type GL = WebGLRenderingContext;
  type Call = (this: GL, ...args: unknown[]) => unknown;
  type Context = { program?: WebGLProgram; sources: Map<WebGLTexture, HTMLImageElement>; buffers: Map<WebGLBuffer, number[]> };
  const states = new WeakMap<GL, Context>();
  const state = (gl: GL) => { let value = states.get(gl); if (!value) { value = {sources:new Map(), buffers:new Map()}; states.set(gl,value); } return value; };
  const proto = WebGLRenderingContext.prototype as unknown as Record<string, Call>;
  const patch = (name:string, wrap:(original:Call)=>Call) => { proto[name] = wrap(proto[name]); };
  const audit = { request:false, result:null as unknown, error:null as string|null };
  (window as unknown as {__floatingGpuAudit:typeof audit}).__floatingGpuAudit=audit;
  patch('useProgram', original => function(...args) { state(this).program=args[0] as WebGLProgram; return original.apply(this,args); });
  patch('bufferData', original => function(...args) {
    const result=original.apply(this,args), target=args[0] as number;
    const buffer=this.getParameter(target===this.ARRAY_BUFFER?this.ARRAY_BUFFER_BINDING:this.ELEMENT_ARRAY_BUFFER_BINDING) as WebGLBuffer|null;
    if(buffer&&ArrayBuffer.isView(args[1])) state(this).buffers.set(buffer,Array.from(args[1] as unknown as ArrayLike<number>));
    return result;
  });
  patch('texImage2D', original => function(...args) {
    const result=original.apply(this,args), source=args.at(-1);
    if(source instanceof HTMLImageElement) { const texture=this.getParameter(this.TEXTURE_BINDING_2D) as WebGLTexture|null; if(texture)state(this).sources.set(texture,source); }
    return result;
  });
  const colors = [[255,0,0],[0,255,0],[0,0,255],[255,0,255]];
  const grid = (vertical:boolean) => {
    const canvas=document.createElement('canvas');canvas.width=1672;canvas.height=941;
    const context=canvas.getContext('2d')!;context.fillStyle='white';context.fillRect(0,0,canvas.width,canvas.height);
    colors.forEach((color,index)=>{context.fillStyle=`rgb(${color.join(',')})`;const t=(index+1)/5;
      if(vertical)context.fillRect(Math.round(t*canvas.width)-4,0,8,canvas.height);
      else context.fillRect(0,Math.round(t*canvas.height)-4,canvas.width,8);
    });return canvas;
  };
  const grids=[grid(true),grid(false)];
  function lines(pixels:Uint8Array,width:number,height:number,vertical:boolean) {
    return colors.map((color,index)=>{
      const points:{a:number;b:number}[]=[];
      const major=vertical?height:width,minor=vertical?width:height;
      for(let a=0;a<major;a++) { let sum=0,count=0;
        for(let b=0;b<minor;b++){const x=vertical?b:a,y=vertical?a:b,p=(y*width+x)*4;
          if(pixels[p+3]>240&&color.every((value,c)=>value===255?pixels[p+c]>220:pixels[p+c]<35)){sum+=b;count++;}
        }
        if(count)points.push({a,b:sum/count});
      }
      if(points.length<40)return {index,samples:points.length,max:Infinity,p95:Infinity};
      // Texture silhouette clips the line's end cap asymmetrically. Exclude only
      // its eight raster rows/columns; every interior pixel still tests bending.
      const interior=points.slice(8,-8),n=interior.length,ma=interior.reduce((v,p)=>v+p.a,0)/n,mb=interior.reduce((v,p)=>v+p.b,0)/n;
      const slope=interior.reduce((v,p)=>v+(p.a-ma)*(p.b-mb),0)/interior.reduce((v,p)=>v+(p.a-ma)**2,0);
      const residuals=interior.map(p=>Math.abs(p.b-mb-slope*(p.a-ma))/Math.hypot(1,slope)).sort((a,b)=>a-b);
      return {index,samples:n,max:residuals.at(-1)!,p95:residuals[Math.floor(n*.95)]};
    });
  }
  const rawTex=proto.texImage2D;
  patch('drawElements', original => function(...args) {
    const result=original.apply(this,args), current=state(this), program=current.program;
    if(!audit.request||!program||!this.getUniformLocation(program,'u_pose'))return result;
    audit.request=false;audit.error=null;
    const active=this.getParameter(this.ACTIVE_TEXTURE) as number;
    const bindings:{unit:number;texture:WebGLTexture;source:HTMLImageElement}[]=[];
    try {
      const shaderSources=(this.getAttachedShaders(program)??[]).map(shader=>this.getShaderSource(shader));
      const vertex=this.getParameter(this.ARRAY_BUFFER_BINDING) as WebGLBuffer,index=this.getParameter(this.ELEMENT_ARRAY_BUFFER_BINDING) as WebGLBuffer;
      for(let unit=0;unit<2;unit++){this.activeTexture(this.TEXTURE0+unit);const texture=this.getParameter(this.TEXTURE_BINDING_2D) as WebGLTexture,source=current.sources.get(texture);if(!source)throw new Error('Missing original image binding');bindings.push({unit,texture,source});}
      const width=this.drawingBufferWidth,height=this.drawingBufferHeight;
      const pixels=new Uint8Array(width*height*4);this.readPixels(0,0,width,height,this.RGBA,this.UNSIGNED_BYTE,pixels);
      const nontransparent=pixels.reduce((count,value,i)=>count+(i%4===3&&value>20?1:0),0);
      const calibration=grids.map((texture,axis)=>{
        for(const binding of bindings){this.activeTexture(this.TEXTURE0+binding.unit);this.bindTexture(this.TEXTURE_2D,binding.texture);rawTex.call(this,this.TEXTURE_2D,0,this.RGBA,this.RGBA,this.UNSIGNED_BYTE,texture);}
        this.clear(this.COLOR_BUFFER_BIT);original.apply(this,args);this.readPixels(0,0,width,height,this.RGBA,this.UNSIGNED_BYTE,pixels);
        return {axis:axis===0?'vertical':'horizontal',lines:lines(pixels,width,height,axis===0)};
      });
      audit.result={width,height,nontransparent,count:args[1],vertices:current.buffers.get(vertex),indices:current.buffers.get(index),shaderSources,
        uniforms:Object.fromEntries(['u_look','u_pose','u_view','u_daylight'].map(name=>{const value=this.getUniform(program,this.getUniformLocation(program,name)!);return [name,ArrayBuffer.isView(value)?Array.from(value as unknown as ArrayLike<number>):value];})),
        sources:bindings.map(({source})=>({src:source.currentSrc||source.src,width:source.naturalWidth,height:source.naturalHeight})),calibration};
    } catch(error) {audit.error=String(error);}
    finally {
      for(const binding of bindings){this.activeTexture(this.TEXTURE0+binding.unit);this.bindTexture(this.TEXTURE_2D,binding.texture);rawTex.call(this,this.TEXTURE_2D,0,this.RGBA,this.RGBA,this.UNSIGNED_BYTE,binding.source);}
      this.activeTexture(active);this.clear(this.COLOR_BUFFER_BIT);original.apply(this,args);
    }
    return result;
  });
}

export type FloatingGpuSample = {
  width:number;height:number;nontransparent:number;count:number;vertices:number[];indices:number[];shaderSources:string[];
  uniforms:Record<string,number[]|number>;sources:{src:string;width:number;height:number}[];
  calibration:{axis:string;lines:{index:number;samples:number;max:number;p95:number}[]}[];
};
