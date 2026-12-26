import type { LightingImages } from './scenery-lighting';
import type { FloatingCityProfile } from '@/lib/floating-city-types';
import { BEIJING_FLOATING_PROFILE, floatingSourceAspect } from '@/lib/floating-city-default';

export type ReliefLook = { x: number; y: number };
export type ReliefPose = { x: number; y: number; width: number; height: number };
export type FloatingDepthDiagnostics = Readonly<{model:'rigid-plane'|'flat';revision:string;vertexCount:number;indexCount:number}>;
const FLAT_DIAGNOSTICS:FloatingDepthDiagnostics=Object.freeze({model:'flat',revision:'',vertexCount:0,indexCount:0});
const FOCAL = 3;
export const RELIEF_YAW = .055;
export const RELIEF_PITCH = .022;
export const FLOATING_CITY_PLANE_DEPTH = .18;
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

export function boundedReliefLook(look?: ReliefLook): ReliefLook {
  return { x: Number.isFinite(look?.x) ? clamp(look!.x,-1,1) : 0, y: Number.isFinite(look?.y) ? clamp(look!.y,-1,1) : 0 };
}

/** Match the GPU's rigid image plane. A single projective transform preserves
 * straight buildings at every viewing angle; clouds supply independent depth. */
export function projectFloatingRelief(u: number, v: number, input: ReliefLook, profile:FloatingCityProfile=BEIJING_FLOATING_PROFILE) {
  const look = boundedReliefLook(input), yaw = look.x * RELIEF_YAW, pitch = look.y * RELIEF_PITCH;
  const aspect=floatingSourceAspect(profile);
  const z = FLOATING_CITY_PLANE_DEPTH, x = (u-.5) * (FOCAL-z) / FOCAL, y = (v-.5) * aspect * (FOCAL-z) / FOCAL;
  const rx = Math.cos(yaw)*x + Math.sin(yaw)*z;
  const rz = -Math.sin(yaw)*x + Math.cos(yaw)*z;
  const ry = Math.cos(pitch)*y - Math.sin(pitch)*rz;
  const zz = Math.sin(pitch)*y + Math.cos(pitch)*rz;
  return { u: .5 + rx*FOCAL/(FOCAL-zz), v: .5 + ry*FOCAL/(FOCAL-zz)/aspect };
}

/** One rigid quad for the entire city. Local depth patches bend towers when
 * their feathered borders cross the same building, so they are never applied. */
export function createFloatingDepthMesh() {
  const z=FLOATING_CITY_PLANE_DEPTH;
  return {
    vertices:new Float32Array([0,0,z,1,0,z,0,1,z,1,1,z]),
    indices:new Uint16Array([0,2,1,1,2,3]),
  };
}

const VERTEX = `
attribute vec3 a_surface;
uniform vec2 u_look;
uniform vec2 u_view;
uniform vec4 u_pose;
varying vec2 v_uv;
void main(){
  const float focal=${FOCAL.toFixed(1)};
  float aspect=u_pose.w/u_pose.z;
  float yaw=u_look.x*${RELIEF_YAW}, pitch=u_look.y*${RELIEF_PITCH};
  float z=a_surface.z;
  vec2 neutral=(a_surface.xy-.5)*vec2(1.0,aspect)*(focal-z)/focal;
  float rx=cos(yaw)*neutral.x+sin(yaw)*z;
  float rz=-sin(yaw)*neutral.x+cos(yaw)*z;
  float ry=cos(pitch)*neutral.y-sin(pitch)*rz;
  float zz=sin(pitch)*neutral.y+cos(pitch)*rz;
  float w=(focal-zz)/focal;
  vec2 pixel=u_pose.xy+u_pose.zw*.5+vec2(rx,ry)/w*u_pose.z;
  vec2 ndc=pixel/u_view*2.0-1.0;
  gl_Position=vec4(ndc.x*w,-ndc.y*w,0.0,w);
  v_uv=a_surface.xy;
}`;
const FRAGMENT = `
precision mediump float;
uniform sampler2D u_night;
uniform sampler2D u_day;
uniform float u_daylight;
varying vec2 v_uv;
void main(){gl_FragColor=mix(texture2D(u_night,v_uv),texture2D(u_day,v_uv),u_daylight);}`;

/** One private, viewport-sized render target per visit. Images upload only when
 * their decoded identity changes. There are no GPU readbacks or per-frame meshes.
 * A lost or unavailable context immediately falls back to the original 2D art. */
export function createFloatingDepthRenderer(onChange?: () => void, _profile:FloatingCityProfile=BEIJING_FLOATING_PROFILE) {
  const canvas=document.createElement('canvas');
  let gl:WebGLRenderingContext|null=null;
  try {gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:true,depth:false,stencil:false,preserveDrawingBuffer:false});} catch { /* Flat artwork remains usable. */ }
  type Resources={program:WebGLProgram;vertex:WebGLBuffer;index:WebGLBuffer;textures:WebGLTexture[];count:number;attribute:number;look:WebGLUniformLocation|null;view:WebGLUniformLocation|null;pose:WebGLUniformLocation|null;daylight:WebGLUniformLocation|null;limit:number;diagnostics:FloatingDepthDiagnostics};
  let resources:Resources|undefined, lost=false, disposed=false, drewSuccessfully=false;
  let uploadedNight:HTMLImageElement|undefined, uploadedDay:HTMLImageElement|undefined;

  function release() {
    if(gl&&resources&&!lost) {
      gl.deleteProgram(resources.program);gl.deleteBuffer(resources.vertex);gl.deleteBuffer(resources.index);
      resources.textures.forEach(texture=>gl!.deleteTexture(texture));
    }
    resources=undefined;uploadedNight=undefined;uploadedDay=undefined;drewSuccessfully=false;
  }
  function initialize() {
    if(!gl||disposed||lost)return;
    let vs:WebGLShader|null=null,fs:WebGLShader|null=null,program:WebGLProgram|null=null;
    let vertex:WebGLBuffer|null=null,index:WebGLBuffer|null=null;
    const textures:WebGLTexture[]=[];
    try {
      const shader=(type:number,source:string)=>{
        const handle=gl!.createShader(type);if(!handle)throw new Error('Shader allocation');
        gl!.shaderSource(handle,source);gl!.compileShader(handle);
        if(!gl!.getShaderParameter(handle,gl!.COMPILE_STATUS)){gl!.deleteShader(handle);throw new Error('Shader compile');}return handle;
      };
      vs=shader(gl.VERTEX_SHADER,VERTEX);fs=shader(gl.FRAGMENT_SHADER,FRAGMENT);
      program=gl.createProgram();if(!program)throw new Error('Program allocation');
      gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error('Program link');
      vertex=gl.createBuffer();index=gl.createBuffer();if(!vertex||!index)throw new Error('Buffer allocation');
      const mesh=createFloatingDepthMesh();
      gl.bindBuffer(gl.ARRAY_BUFFER,vertex);gl.bufferData(gl.ARRAY_BUFFER,mesh.vertices,gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.STATIC_DRAW);
      for(let i=0;i<2;i++) {
        const texture=gl.createTexture();if(!texture)throw new Error('Texture allocation');textures.push(texture);
        gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,texture);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      }
      gl.useProgram(program);gl.uniform1i(gl.getUniformLocation(program,'u_night'),0);gl.uniform1i(gl.getUniformLocation(program,'u_day'),1);
      resources={program,vertex,index,textures,count:mesh.indices.length,attribute:gl.getAttribLocation(program,'a_surface'),
        look:gl.getUniformLocation(program,'u_look'),view:gl.getUniformLocation(program,'u_view'),pose:gl.getUniformLocation(program,'u_pose'),daylight:gl.getUniformLocation(program,'u_daylight'),
        limit:Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE),gl.getParameter(gl.MAX_RENDERBUFFER_SIZE)),
        diagnostics:Object.freeze({model:'rigid-plane',revision:'rigid-plane-v1',vertexCount:mesh.vertices.length/3,indexCount:mesh.indices.length})};
    } catch {
      if(program)gl.deleteProgram(program);if(vertex)gl.deleteBuffer(vertex);if(index)gl.deleteBuffer(index);
      textures.forEach(texture=>gl!.deleteTexture(texture));resources=undefined;
    } finally {if(vs)gl.deleteShader(vs);if(fs)gl.deleteShader(fs);}
  }
  const contextLost=(event:Event)=>{event.preventDefault();lost=true;release();onChange?.();};
  const contextRestored=()=>{lost=false;initialize();onChange?.();};
  canvas.addEventListener('webglcontextlost',contextLost);canvas.addEventListener('webglcontextrestored',contextRestored);
  initialize();
  return {
    // Describe the resources that actually drew this frame, not the importing module.
    diagnostics():FloatingDepthDiagnostics {return drewSuccessfully&&resources&&!lost&&!disposed?resources.diagnostics:FLAT_DIAGNOSTICS;},
    draw(context:CanvasRenderingContext2D,images:LightingImages,daylight:number,pose:ReliefPose,look:ReliefLook,width:number,height:number) {
      drewSuccessfully=false;
      if(!gl||!resources||lost||disposed)return false;
      const night=images.night??images.day,day=images.day??images.night;if(!night||!day)return false;
      try {
        const ratio=Math.min(context.canvas.width/width,resources.limit/width,resources.limit/height);
        const w=Math.max(1,Math.ceil(width*ratio)),h=Math.max(1,Math.ceil(height*ratio));
        if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
        gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
        gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);
        gl.useProgram(resources.program);gl.bindBuffer(gl.ARRAY_BUFFER,resources.vertex);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,resources.index);
        gl.enableVertexAttribArray(resources.attribute);gl.vertexAttribPointer(resources.attribute,3,gl.FLOAT,false,12,0);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,1);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,0);
        if(uploadedNight!==night){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,resources.textures[0]);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,night);uploadedNight=night;}
        if(uploadedDay!==day){gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,resources.textures[1]);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,day);uploadedDay=day;}
        gl.uniform2f(resources.look,look.x,look.y);gl.uniform2f(resources.view,width,height);
        gl.uniform4f(resources.pose,pose.x,pose.y,pose.width,pose.height);gl.uniform1f(resources.daylight,daylight);
        gl.drawElements(gl.TRIANGLES,resources.count,gl.UNSIGNED_SHORT,0);
        context.drawImage(canvas,0,0,w,h,0,0,width,height);
        drewSuccessfully=!lost&&!disposed&&!!resources;
        return drewSuccessfully;
      } catch {release();return false;}
    },
    dispose() {
      if(disposed)return;disposed=true;release();
      canvas.removeEventListener('webglcontextlost',contextLost);canvas.removeEventListener('webglcontextrestored',contextRestored);
      // This private context is unrelated to the live MapLibre canvas.
      gl?.getExtension('WEBGL_lose_context')?.loseContext();canvas.width=1;canvas.height=1;gl=null;
    },
  };
}
