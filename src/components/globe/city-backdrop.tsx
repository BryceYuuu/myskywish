'use client';
import { useEffect, useRef, useState } from 'react';
import type { CityScene } from '@/lib/city-scenes';
import type { PlaceEnvironment } from '@/lib/place-environment';
import { SCENE_THEME_OVERLAYS } from '@/lib/scene-presentation';
import { SKY_WORLD, type SkyCamera, type SkyViewport } from '@/lib/sky-spatial';
import { canRenderLighting, clampDaylight, prepareSceneLighting, type LightingImages } from './scenery-lighting';
import { daySkyTexture, nightCloudTexture, skyMask } from './city-clouds';
import { drawWisps } from './sky-wisps';
import { createFloatingCityRenderer, floatingIslandPose, floatingSkyGradient, type FloatingCityResponse, type FloatingCityLookRef } from './floating-city';
import { floatingProfileFor } from '@/lib/floating-city-default';
import { createFrameCadence } from '@/lib/frame-cadence';

export type LightingStatus = 'loading' | 'ready' | 'error';
type Props = {
  scene: CityScene; still: boolean; paused?: boolean; camera: SkyCamera; viewport: SkyViewport;
  daylight?: number; environment?: PlaceEnvironment; lightingRetryKey?: number; response?: FloatingCityResponse;
  lookRef?: FloatingCityLookRef;
  onLightingStatus?: (status: LightingStatus) => void;
  onReady?: () => void; onError?: (error: Error) => void;
};

function randomSequence(seed: number) {
  return () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
}

/** One camera and canvas survive every time-of-day change. Only decoded lighting layers blend. */
export default function CityBackdrop({ scene, still, paused = false, camera, viewport, daylight = 0, environment, lightingRetryKey = 0, response, lookRef, onLightingStatus, onReady, onError }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const callbacks = useRef({onReady,onError,onLightingStatus});
  callbacks.current = {onReady,onError,onLightingStatus};
  const floating = scene.presentation === 'floating-city' && !scene.customArtwork;
  const profile = floatingProfileFor(scene);
  const state = useRef({ camera, viewport, still, paused, daylight, environment, response, lookRef });
  const sources = useRef<LightingImages>({});
  const [initialReady, setInitialReady] = useState(false);
  const [fallback, setFallback] = useState<{night?:string;day?:string;mix:number}>({mix:0});
  const refresh = useRef<(() => void) | null>(null);
  const time = useRef(0);
  useEffect(() => {
    state.current = {camera,viewport,still,paused,daylight,environment,response,lookRef}; refresh.current?.();
  }, [camera, viewport, still, paused, daylight, environment, response, lookRef]);

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    sources.current = {}; setFallback({mix:0}); setInitialReady(false);
    let context: CanvasRenderingContext2D | null = null;
    try { context = element.getContext('2d', {alpha:false}); } catch { /* Decoded CSS image remains the fallback. */ }
    const buffer = document.createElement('canvas');
    let bufferContext: CanvasRenderingContext2D | null = null;
    try { bufferContext = buffer.getContext('2d', {alpha:false}); } catch { /* Same fallback if a second canvas is unavailable. */ }
    const cloudBuffer=document.createElement('canvas');
    let cloudContext:CanvasRenderingContext2D|null=null;
    try {cloudContext=cloudBuffer.getContext('2d');}catch{/* The decoded landscape remains available without the cloud buffer. */}
    const lightingSurface = element.closest<HTMLElement>('.city-transition-layer') ?? element.closest<HTMLElement>('.city-panorama');
    const random = randomSequence(state.current.environment?.seed ?? 73619);
    const floatingRenderer = floating ? createFloatingCityRenderer(random, () => refresh.current?.(),profile) : null;
    const clouds = floating ? [] : [nightCloudTexture(random), nightCloudTexture(random)];
    let sky:ReturnType<typeof skyMask>=null, dayPlate:HTMLCanvasElement|null=null, cachedDay:HTMLImageElement|undefined;
    const stars = Array.from({length: 64}, () => ({x:random()*SKY_WORLD.width,y:random()*SKY_WORLD.height*.45,r:.45+random()*1.2,phase:random()*Math.PI*2}));
    const breeze = .7 + random()*.6;
    const initialDaylight = clampDaylight(state.current.daylight);
    let frame = 0, stopped = false, ready = false, notified = false, lastFrame = 0, frameCount = 0, renderedDaylight = initialDaylight;
    const renderDue = createFrameCadence();
    const reveal = () => { if (!notified && !stopped) { notified = true; callbacks.current.onReady?.(); } };
    element.dataset.ready = 'false';
    element.dataset.presentation = floating ? 'floating-city' : 'panorama';
    element.dataset.depthProfile=floating?profile.id:'';
    element.dataset.depthModel='flat';element.dataset.depthRevision='';
    element.dataset.depthVertexCount='0';element.dataset.depthIndexCount='0';
    element.dataset.floatingPalette=floating?(profile.palette??'beijing'):'';
    element.dataset.lightingState = 'loading'; callbacks.current.onLightingStatus?.('loading');
    const publishLight = () => {
      element.dataset.daylightRendered=renderedDaylight.toFixed(4);
      lightingSurface?.style.setProperty('--rendered-daylight',renderedDaylight.toFixed(4));
    };
    const draw = (timestamp: number, force = false) => {
      frame = 0;
      const source = sources.current.night ?? sources.current.day;
      if (stopped || !ready || !source || !context || !bufferContext) return;
      if(!notified){element.style.visibility='';element.dataset.renderer='canvas';}
      const {camera: c, viewport: view, still: stillFrame, paused: suspended, daylight: requested, environment: env} = state.current;
      const frozen = stillFrame || suspended;
      const motionIntensity = scene.motionIntensity ?? 1;
      const interactive = floatingRenderer?.interacting(c,view,state.current.lookRef?.current,stillFrame,suspended,motionIntensity);
      // 24 fps cannot divide a 60 Hz display evenly: whole-frame skipping made
      // the old idle view effectively 20 fps. Keep desktop scenery at the display
      // cadence; phones use an even 30 fps while idle and 60 while exploring.
      const frameRate = interactive || floating && view.width >= 768 ? 60 : 30;
      if (!renderDue(timestamp, frameRate, force || frozen)) { frame = requestAnimationFrame(draw); return; }
      const delta = lastFrame ? Math.min((timestamp - lastFrame) / 1000, .1) : 0;
      lastFrame = timestamp;
      if (!frozen) time.current += delta * motionIntensity;
      // A missing day OR night image holds the already rendered light. Late image
      // completion while reading also cannot change the paused scene.
      const target = canRenderLighting(sources.current, requested) ? clampDaylight(requested) : renderedDaylight;
      renderedDaylight = suspended ? renderedDaylight : frozen ? target
        : renderedDaylight + (target-renderedDaylight)*(1-Math.exp(-delta*3));
      if (Math.abs(target-renderedDaylight)<.001) renderedDaylight=target;
      const daylightMix = renderedDaylight, nightMix = 1-daylightMix;
      const t = time.current, {width,height} = view;
      const ratio = Math.min(window.devicePixelRatio || 1, width < 768 ? 1.25 : 1.4);
      const pixelWidth = Math.ceil(width * ratio), pixelHeight = Math.ceil(height * ratio);
      if (element.width !== pixelWidth || element.height !== pixelHeight) {
        element.width = pixelWidth; element.height = pixelHeight;
      }
      // A scene/configuration can change while this visible canvas and viewport
      // stay mounted. New ordinary-panorama buffers still need their own sizing.
      if(!floating) {
        if(buffer.width!==pixelWidth||buffer.height!==pixelHeight){buffer.width=pixelWidth;buffer.height=pixelHeight;}
        if(cloudBuffer.width!==pixelWidth||cloudBuffer.height!==pixelHeight){cloudBuffer.width=pixelWidth;cloudBuffer.height=pixelHeight;}
      }
      if (floatingRenderer) {
        context.setTransform(ratio,0,0,ratio,0,0);
        const rendered = floatingRenderer.draw(context, {camera:c, viewport:view, time:t, delta, daylight:daylightMix,
          images:sources.current, still:frozen, paused:suspended, response:state.current.response,
          look:state.current.lookRef?.current,motionIntensity});
        element.dataset.depthRenderer=rendered.depthRenderer;
        element.dataset.depthModel=rendered.depthModel;
        element.dataset.depthRevision=rendered.depthRevision;
        element.dataset.depthVertexCount=String(rendered.depthVertexCount);element.dataset.depthIndexCount=String(rendered.depthIndexCount);
        element.dataset.lookX=rendered.look.x.toFixed(5);element.dataset.lookY=rendered.look.y.toFixed(5);
        element.dataset.depthYaw=rendered.yaw.toFixed(6);element.dataset.depthPitch=rendered.pitch.toFixed(6);
        element.dataset.depthFps=String(frameRate);
        element.dataset.floatOffset=rendered.float.toFixed(4);
        element.dataset.responseStrength=rendered.response.strength.toFixed(4);
        element.dataset.cityLife=rendered.life.kind;element.dataset.waterResponse=rendered.life.waterResponse.toFixed(4);
        element.dataset.responseX=state.current.response?.x.toFixed(3)??'';
        element.dataset.responseY=state.current.response?.y.toFixed(3)??'';
        element.dataset.cloudMode='layered-cloud-sea';element.dataset.cloudTime=t.toFixed(3);
        element.dataset.cloudTexture=rendered.texture;
        element.dataset.cloudArtworkMix=rendered.cloudMix.toFixed(4);
        element.dataset.cloudState=frozen?'paused':'running';element.dataset.frame=String(++frameCount);
        element.dataset.ready='true';publishLight();reveal();
        if(!frozen)frame=requestAnimationFrame(draw);
        return;
      }
      if(!sky)sky=skyMask(scene.customArtwork ? 'unmeasured-upload' : scene.id,source.width/source.height);
      if(!scene.customArtwork&&sky&&sources.current.day&&cachedDay!==sources.current.day){
        cachedDay=sources.current.day;dayPlate=daySkyTexture(cachedDay,sky);
      }
      const imageScale = Math.max(SKY_WORLD.width / source.width, SKY_WORLD.height / source.height);
      const imageWidth = source.width * imageScale, imageHeight = source.height * imageScale;
      const x = (SKY_WORLD.width / 2 - imageWidth / 2 - c.x) * c.scale + width / 2;
      const y = (SKY_WORLD.height / 2 - imageHeight / 2 - c.y) * c.scale + height / 2;
      bufferContext.setTransform(ratio,0,0,ratio,0,0);
      bufferContext.globalAlpha=1;
      // Uploaded PNG/WebP can contain transparency. Clear the previous camera
      // frame with an opaque sky before drawing, so alpha never leaves trails.
      const underlay=bufferContext.createLinearGradient(0,0,0,height);
      underlay.addColorStop(0,`hsl(216 28% ${12+daylightMix*45}%)`);
      underlay.addColorStop(1,`hsl(220 20% ${21+daylightMix*59}%)`);
      bufferContext.fillStyle=underlay;bufferContext.fillRect(0,0,width,height);
      bufferContext.drawImage(source,x,y,imageWidth*c.scale,imageHeight*c.scale);
      if (sources.current.night && sources.current.day && daylightMix > 0) {
        bufferContext.globalAlpha=daylightMix;
        bufferContext.drawImage(sources.current.day,x,y,imageWidth*c.scale,imageHeight*c.scale);
        bufferContext.globalAlpha=1;
      }
      context.setTransform(ratio,0,0,ratio,0,0);
      context.drawImage(buffer,0,0,buffer.width,buffer.height,0,0,width,height);
      const worldPoint = (worldX:number,worldY:number) => [(worldX-c.x)*c.scale+width/2,(worldY-c.y)*c.scale+height/2];
      // Moving reflected light is restricted to the artwork's water; desert sand never ripples.
      const waterY = Math.max(0,y + imageHeight*c.scale*scene.waterline);
      if (scene.waterline < 1) for (let row = waterY; row < height; row += 5) {
        const depth = (row-waterY)/Math.max(1,height-waterY);
        const shift = (Math.sin(row*.072+t*1.4*breeze)+Math.sin(row*.023-t*.76))*(.5+depth*2.6)*motionIntensity;
        const strip = Math.min(5,height-row);
        context.drawImage(buffer,0,row*ratio,buffer.width,strip*ratio,shift,row,width,strip);
      }
      // Only sky pixels advect. The feathered mask stays attached to the artwork,
      // keeping mountains, buildings and trees fixed while real daytime clouds pass.
      const drift=t*18*breeze;
      if(cloudContext&&sky) {
        const cloud=cloudContext,w=imageWidth*c.scale,h=imageHeight*c.scale;
        const resetCloud=()=>{cloud.setTransform(1,0,0,1,0,0);cloud.clearRect(0,0,pixelWidth,pixelHeight);cloud.setTransform(ratio,0,0,ratio,0,0);cloud.globalAlpha=1;cloud.globalCompositeOperation='source-over';};
        const paintCloud=(alpha:number)=>{
          cloud.globalAlpha=1;cloud.globalCompositeOperation='destination-in';cloud.drawImage(sky!.image,x,y,w,h);
          cloud.globalCompositeOperation='source-over';context!.globalAlpha=alpha;
          context!.drawImage(cloudBuffer,0,0,pixelWidth,pixelHeight,0,0,width,height);
        };
        if(dayPlate&&daylightMix>.001) {
          resetCloud();
          // Apply sunlight once, just as the main landscape does. Overlaying the
          // day plate on an already blended sky would turn dusk d into d*(2-d).
          cloud.drawImage(source,x,y,w,h);cloud.globalAlpha=daylightMix;
          const offset=(drift*c.scale)%(w*2),first=Math.floor((-x-offset)/w),last=Math.ceil((width-x-offset)/w);
          for(let tile=first;tile<=last;tile++) {
            const mirrored=Math.abs(tile)%2===1,left=x+offset+tile*w;
            cloud.save();cloud.translate(left+(mirrored?w:0),y);cloud.scale(mirrored?-1:1,1);
            cloud.drawImage(dayPlate,0,0,w,h);cloud.restore();
          }
          paintCloud(1);
        }
        if(nightMix>.001 || scene.customArtwork) {
          resetCloud();
          // Stars belong to the sky mask too. Composite them behind the clouds
          // so they can't drift across a tower or appear on a dark mountainside.
          if(nightMix>.02) for (const star of stars) {
            const [sx,sy]=worldPoint(star.x,star.y);
            cloud.fillStyle=`rgba(222,237,255,${.16+.19*(.5+.5*Math.sin(t*.5+star.phase))})`;
            cloud.beginPath();cloud.arc(sx,sy,star.r*Math.max(.7,c.scale),0,Math.PI*2);cloud.fill();
          }
          drawWisps(cloud,width,height,t*breeze,-c.x/SKY_WORLD.width,.084);
          for(let layer=0;layer<3;layer++) {
            const worldWidth=2100+layer*190,period=SKY_WORLD.width+worldWidth;
            const worldX=(SKY_WORLD.width*(.14+layer*.36)+t*(21-layer*3)*breeze+worldWidth/2)%period-worldWidth/2;
            const [sx,sy]=worldPoint(worldX,SKY_WORLD.height*(.13+layer*.13));
            const sw=worldWidth*c.scale,sh=(510+layer*65)*c.scale;
            cloud.globalAlpha=(.29+layer*.035)*(env?.kind==='arid'?.7:1);
            cloud.drawImage(clouds[layer%2],sx-sw/2,sy-sh/2,sw,sh);
          }
          paintCloud(scene.customArtwork ? .35 + nightMix*.65 : nightMix);
        }
      }
      context.globalAlpha=1;
      element.dataset.cloudMode=scene.customArtwork?'detached-clouds':dayPlate&&daylightMix>.001?'sky-advection':'night-clouds';
      element.dataset.cloudTime=t.toFixed(3);element.dataset.cloudDrift=drift.toFixed(3);
      element.dataset.cloudState=frozen?'paused':'running';
      if (daylightMix>.01) {
        // Sun haze subtly ebbs above the horizon rather than washing out typography.
        const [sx,sy]=worldPoint(SKY_WORLD.width*.73,SKY_WORLD.height*.19);
        const radius=950*c.scale, halo=context.createRadialGradient(sx,sy,0,sx,sy,radius);
        halo.addColorStop(0,`rgba(255,239,194,${daylightMix*(.065+.01*Math.sin(t*.2))})`);halo.addColorStop(1,'rgba(255,239,194,0)');
        context.fillStyle=halo;context.fillRect(sx-radius,sy-radius,radius*2,radius*2);
      }
      if (env?.kind==='polar' && nightMix>.02) {
        context.save(); context.globalCompositeOperation='screen';
        const [sx,sy]=worldPoint(SKY_WORLD.width*.5,SKY_WORLD.height*.26);
        context.translate(sx,sy);context.scale(1,.25);
        const radius=1800*c.scale, aurora=context.createRadialGradient(0,0,0,0,0,radius);
        aurora.addColorStop(0,`rgba(89,205,175,${nightMix*(.045+.02*Math.sin(t*.16))})`);aurora.addColorStop(.6,`rgba(133,122,237,${nightMix*.035})`);aurora.addColorStop(1,'rgba(133,122,237,0)');
        context.fillStyle=aurora;context.fillRect(-radius,-radius,radius*2,radius*2);context.restore();
      }
      element.dataset.frame=String(++frameCount);element.dataset.ready='true';
      publishLight();
      reveal();
      if (!frozen) frame=requestAnimationFrame(draw);
    };
    const paintFallback = () => {
      if (!ready || stopped) return;
      if (!state.current.paused && canRenderLighting(sources.current,state.current.daylight)) renderedDaylight=clampDaylight(state.current.daylight);
      setFallback({night:sources.current.night?scene.image:undefined,day:sources.current.day?scene.dayImage:undefined,mix:renderedDaylight});
      publishLight(); element.style.visibility='hidden';element.dataset.renderer='image';
      frame=requestAnimationFrame(()=>{element.dataset.ready='true';reveal();});
    };
    refresh.current=()=>{cancelAnimationFrame(frame);if(context&&bufferContext)draw(performance.now(),true);else paintFallback();};
    const request = new AbortController();
    void prepareSceneLighting(scene,initialDaylight,request.signal).then(images=>{
      if(stopped)return;
      sources.current=images;ready=true;refresh.current?.();setInitialReady(true);
      element.dataset.lightingState='ready';callbacks.current.onLightingStatus?.('ready');
    }).catch(error=>{if(!stopped)callbacks.current.onError?.(error instanceof Error?error:new Error('City image could not be loaded.'));});
    return()=>{stopped=true;request.abort();floatingRenderer?.dispose();cancelAnimationFrame(frame);refresh.current=null;};
  },[scene,floating,profile]);

  useEffect(()=>{
    if (!initialReady) return;
    const request = new AbortController();
    const report=(status:LightingStatus)=>{if(canvas.current)canvas.current.dataset.lightingState=status;callbacks.current.onLightingStatus?.(status);};
    if(canRenderLighting(sources.current,daylight)){report('ready');return;}
    report('loading');
    void prepareSceneLighting(scene,daylight,request.signal).then(images=>{
      if(request.signal.aborted)return;
      Object.assign(sources.current,images);refresh.current?.();report('ready');
    }).catch(()=>{if(!request.signal.aborted)report('error');});
    return()=>request.abort();
  },[scene,initialReady,daylight,lightingRetryKey]);

  const imageX=viewport.width/2-camera.x*camera.scale,imageY=viewport.height/2-camera.y*camera.scale;
  const imageStyle={width:SKY_WORLD.width,height:SKY_WORLD.height,transform:`translate(${imageX}px,${imageY}px) scale(${camera.scale})`};
  const fallbackPose = floatingIslandPose(camera,viewport,0,profile);
  const floatingImageStyle = {position:'absolute' as const,left:fallbackPose.x,top:fallbackPose.y,width:fallbackPose.width,height:fallbackPose.height,backgroundSize:'100% 100%',backgroundRepeat:'no-repeat'};
  const fallbackStyle = floating ? floatingImageStyle : imageStyle;
  return <div className="city-backdrop" aria-hidden="true" data-scenery={scene.id} data-custom-artwork={!!scene.customArtwork} data-theme={scene.theme??'original'} style={floating?{background:floatingSkyGradient(fallback.mix,profile)}:undefined}>
    {fallback.night&&<div className={floating?'floating-city-image':'city-panorama-image'} style={{...fallbackStyle,backgroundImage:`url(${fallback.night})`}}/>}
    {fallback.day&&<div className={floating?'floating-city-image':'city-panorama-image'} style={{...fallbackStyle,backgroundImage:`url(${fallback.day})`,opacity:fallback.night?fallback.mix:1}}/>}
    <canvas ref={canvas} className="city-living-image" style={{transition:'none'}} data-testid="city-backdrop" data-still={still}/>
    {scene.theme && scene.theme !== 'original' && <div data-testid="city-theme-overlay" style={{position:'absolute',inset:0,pointerEvents:'none',background:SCENE_THEME_OVERLAYS[scene.theme]}}/>}
    <div className="city-shade"/>
  </div>;
}
