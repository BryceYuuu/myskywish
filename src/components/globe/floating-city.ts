import { SKY_WORLD, clampSkyCamera, minimumSkyScale, type SkyCamera, type SkyViewport } from '@/lib/sky-spatial';
import type { LightingImages } from './scenery-lighting';
import { decodeSceneImage } from '@/lib/city-transition';
import { retryStaticAsset } from '@/lib/static-asset';
import { nightCloudTexture } from './city-clouds';
import { drawMoon, drawWisps } from './sky-wisps';
import { createFloatingDepthRenderer, boundedReliefLook, RELIEF_YAW, RELIEF_PITCH } from './floating-city-depth';
import type { FloatingCityProfile } from '@/lib/floating-city-types';
import { BEIJING_FLOATING_PROFILE, floatingSourceAspect } from '@/lib/floating-city-default';
import { floatingPalette } from './floating-city-palette';
import { createCityLifeRenderer } from './city-life';

/** The same world coordinates as the real wish that received hover or focus. */
export type FloatingCityResponse = { x: number; y: number; strength: number };
export type FloatingCityLook = { x: number; y: number; held?: boolean; active?: boolean };
export type FloatingCityLookRef = { readonly current: FloatingCityLook };
type Frame = {
  camera: SkyCamera; viewport: SkyViewport; time: number; delta: number; daylight: number;
  images: LightingImages; still: boolean; paused: boolean; response?: FloatingCityResponse;
  look?: FloatingCityLook; motionIntensity?: number;
};
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));
const mix = (a: number, b: number, amount: number) => a + (b - a) * amount;
const rgb = (night: readonly number[], day: readonly number[], amount: number) => `rgb(${night.map((v, i) => Math.round(mix(v, day[i], amount))).join(',')})`;

/** Composition is established in world space for the default framing. It never
 * chases a drag or changes size as the user zooms in. Portrait screens keep the
 * central landmarks large enough to read; desktop shows the whole archipelago. */
export function floatingIslandLayout(view: SkyViewport, profile:FloatingCityProfile=BEIJING_FLOATING_PROFILE) {
  const framingScale = minimumSkyScale(view) * 1.22;
  const framing = clampSkyCamera({ x: SKY_WORLD.width * .5, y: SKY_WORLD.height * .47, scale: framingScale }, view);
  const worldWidth=SKY_WORLD.width*(profile.layout?.worldWidth??.72),coverage=profile.layout?.desktopCoverage??.88;
  const width = view.width < 768 ? worldWidth : Math.min(worldWidth, view.width / framingScale * coverage);
  const height = width * floatingSourceAspect(profile);
  const bottom = framing.y + view.height * .38 / framingScale - 6 / framingScale;
  return { x: (SKY_WORLD.width - width) / 2, y: bottom - height * (profile.layout?.artBottom??.91), width, height, bottom };
}

/** Source-resolution-aware detail ceiling, shared by every input method. */
export function floatingDetailMaxScale(view: SkyViewport, profile:FloatingCityProfile=BEIJING_FLOATING_PROFILE) {
  const initialScale = minimumSkyScale(view) * 1.22;
  // Large displays already need a larger base framing. Source resolution limits
  // additional magnification, never the existing view or its first zoom gesture.
  return Math.max(initialScale, Math.min(initialScale * 2.4, profile.sourceWidth * 1.8 / floatingIslandLayout(view,profile).width));
}

/** Bounds follow visible building silhouettes, excluding sky and bridge gaps. */
export function floatingLandmarks(view: SkyViewport, profile:FloatingCityProfile=BEIJING_FLOATING_PROFILE) {
  const layout = floatingIslandLayout(view,profile),initialScale=minimumSkyScale(view)*1.22,cap=floatingDetailMaxScale(view,profile);
  return profile.landmarks.map(({id,label,u,v,bounds,zoom=2}) => ({ id,label,scale:Math.max(initialScale,Math.min(initialScale*zoom,cap)),x:layout.x+u*layout.width,y:layout.y+v*layout.height,
    bounds:{left:layout.x+bounds.left*layout.width,top:layout.y+bounds.top*layout.height,right:layout.x+bounds.right*layout.width,bottom:layout.y+bounds.bottom*layout.height} }));
}

/** Pointer look never changes the shared camera or wish positions. Explicit
 * camera movement also supplies a small bounded viewpoint shift on touch. */
export function floatingLookTarget(camera: SkyCamera, view: SkyViewport, pointer?: FloatingCityLook, automatic = true, profile:FloatingCityProfile=BEIJING_FLOATING_PROFILE) {
  const input = automatic ? boundedReliefLook(pointer) : {x:0,y:0};
  const framing = clampSkyCamera({x:SKY_WORLD.width*.5,y:SKY_WORLD.height*.47,scale:minimumSkyScale(view)*1.22},view);
  const layout=floatingIslandLayout(view,profile);
  return boundedReliefLook({x:input.x+clamp((camera.x-framing.x)/layout.width*1.4,-.45,.45),
    y:input.y+clamp((camera.y-framing.y)/layout.height*.8,-.30,.30)});
}

/** Independent island motion is measured in CSS pixels, never amplified by zoom. */
export function floatingIslandPose(camera: SkyCamera, view: SkyViewport, time: number, profile:FloatingCityProfile=BEIJING_FLOATING_PROFILE) {
  const float = Math.sin(time * .23) * 3.7 + Math.sin(time * .11 + .8) * 1.6;
  const layout = floatingIslandLayout(view,profile);
  return {
    x: (layout.x - camera.x) * camera.scale + view.width / 2,
    y: (layout.y - camera.y) * camera.scale + view.height / 2 + float,
    width: layout.width * camera.scale,
    height: layout.height * camera.scale,
    float,
  };
}

/** Depth affects camera translation, not the shape of the transparent landmark. */
export function floatingLayerPoint(x: number, y: number, depth: number, camera: SkyCamera, view: SkyViewport) {
  return {
    x: (x - SKY_WORLD.width / 2 - (camera.x - SKY_WORLD.width / 2) * depth) * camera.scale + view.width / 2,
    y: (y - SKY_WORLD.height / 2 - (camera.y - SKY_WORLD.height / 2) * depth) * camera.scale + view.height / 2,
  };
}

export function validFloatingResponse(response?: FloatingCityResponse): FloatingCityResponse | undefined {
  if (!response || ![response.x, response.y, response.strength].every(Number.isFinite)) return;
  return { x: clamp(response.x, 0, SKY_WORLD.width), y: clamp(response.y, 0, SKY_WORLD.height), strength: clamp(response.strength, 0, 1) };
}

export function floatingSkyGradient(daylight: number, profile:FloatingCityProfile=BEIJING_FLOATING_PROFILE) {
  const amount = clamp(daylight, 0, 1);
  const palette=floatingPalette(profile.palette);
  return `linear-gradient(180deg,${rgb(palette.night[0],palette.day[0],amount)},${rgb(palette.night[1],palette.day[1],amount)} 58%,${rgb(palette.night[2],palette.day[2],amount)})`;
}

function colorCloud(source: HTMLCanvasElement, top: string, lower: string) {
  const image = document.createElement('canvas'); image.width = source.width; image.height = source.height;
  const context = image.getContext('2d');
  if (!context) return source;
  context.drawImage(source, 0, 0); context.drawImage(source, 0, 0); context.drawImage(source, 0, 0);
  context.globalCompositeOperation = 'source-in';
  const light = context.createLinearGradient(0, 0, 0, image.height);
  light.addColorStop(0, top); light.addColorStop(1, lower);
  context.fillStyle = light; context.fillRect(0, 0, image.width, image.height);
  return image;
}

let cloudBank: Promise<HTMLImageElement> | undefined;
function loadCloudBank() {
  if (!cloudBank) {
    cloudBank = retryStaticAsset(() => decodeSceneImage('/assets/scenery/beijing-cloud-bank.webp', 'low'))
      .catch(error => { cloudBank = undefined; throw error; });
  }
  return cloudBank;
}

/** Multiply tint keeps the generated bank's local highlights and self-shadow.
 * Restore its original alpha after tinting so no rectangular plane is introduced. */
function cloudArtwork(source: HTMLImageElement, tint: string, mirror: boolean) {
  const image = document.createElement('canvas'); image.width = 960; image.height = Math.round(960 * source.naturalHeight / source.naturalWidth);
  const context = image.getContext('2d');
  if (!context) return image;
  const draw = () => { context.save(); if (mirror) { context.translate(image.width, 0); context.scale(-1, 1); } context.drawImage(source, 0, 0, image.width, image.height); context.restore(); };
  draw(); context.globalCompositeOperation = 'multiply'; context.fillStyle = tint; context.fillRect(0, 0, image.width, image.height);
  context.globalCompositeOperation = 'destination-in'; draw(); context.globalCompositeOperation = 'source-over';
  return image;
}

/** Textures and alpha compositors are allocated once per visit, never per frame. */
export function createFloatingCityRenderer(random: () => number, onTextureReady?: () => void, profile:FloatingCityProfile=BEIJING_FLOATING_PROFILE) {
  const relief = createFloatingDepthRenderer(onTextureReady,profile);
  const cityLife = createCityLifeRenderer(profile);
  const palette=floatingPalette(profile.palette);
  const cloudOffset = Array.from(profile.id).reduce((v,c)=>(v*31+c.charCodeAt(0))%997,0)/997;
  let look:FloatingCityLook={x:0,y:0};
  const forms = [nightCloudTexture(random), nightCloudTexture(random)];
  let clouds = forms.map(source => ({
    night: colorCloud(source, ...palette.proceduralNight),
    day: colorCloud(source, ...palette.proceduralDay),
    warm: colorCloud(source, '#fff0c4', '#d39164'),
  }));
  const proceduralClouds = clouds;
  const stars = Array.from({ length: 150 }, () => ({ x: random(), y: random() * .72, alpha: .12 + random() * .42, size: .35 + random() * .95, warm: random() < .18, twinkle: .6 + random() * 1.8 }));
  // Dreamy floating firefly/dust motes allocated once per visit (zero per-frame allocations).
  const motes = Array.from({ length: 18 }, () => ({
    x: .10 + random() * .80,
    y: .22 + random() * .70,
    depth: .82 + random() * .36,
    size: 1.0 + random() * 1.9,
    speed: .006 + random() * .011,
    sway: 14 + random() * 28,
    phase: random() * Math.PI * 2,
    pulse: .45 + random() * .95,
    warm: random() < .72,
  }));
  // 灯夜: a soft bloom of the lit night artwork, built once per image rather than per frame.
  const bloom = document.createElement('canvas');
  const bloomContext = bloom.getContext('2d');
  let bloomSource: HTMLImageElement | undefined;
  const prepareBloom = (image: HTMLImageElement | undefined) => {
    if (!bloomContext || !image || image === bloomSource || !image.naturalWidth) return;
    bloomSource = image;
    bloom.width = 520; bloom.height = Math.max(1, Math.round(520 * image.naturalHeight / image.naturalWidth));
    // Cube the image (multiply by itself twice) so only bright window light survives, then blur it.
    const bright = document.createElement('canvas'); bright.width = bloom.width; bright.height = bloom.height;
    const brightContext = bright.getContext('2d'); if (!brightContext) return;
    brightContext.drawImage(image, 0, 0, bright.width, bright.height);
    brightContext.globalCompositeOperation = 'multiply';
    brightContext.drawImage(image, 0, 0, bright.width, bright.height);
    brightContext.drawImage(image, 0, 0, bright.width, bright.height);
    brightContext.globalCompositeOperation = 'destination-in';
    brightContext.drawImage(image, 0, 0, bright.width, bright.height);
    bloomContext.clearRect(0, 0, bloom.width, bloom.height);
    bloomContext.filter = 'blur(6px) saturate(1.3)';
    bloomContext.drawImage(bright, 0, 0);
    bloomContext.filter = 'none';
  };
  const island = document.createElement('canvas');
  const islandContext = island.getContext('2d');
  const glow = document.createElement('canvas'); glow.width = 640; glow.height = 320;
  const glowContext = glow.getContext('2d');
  let blendedDaylight = -1, cachedNight: HTMLImageElement | undefined, cachedDay: HTMLImageElement | undefined;
  let response: FloatingCityResponse = { x: SKY_WORLD.width / 2, y: SKY_WORLD.height * .68, strength: 0 };
  let disposed = false, texture = 'procedural', cloudMix = 0, pendingClouds: typeof clouds | undefined;
  void loadCloudBank().then(source => {
    if (disposed) return;
    pendingClouds = [false, true].map(mirror => ({
      night: cloudArtwork(source, palette.cloudNight, mirror),
      day: cloudArtwork(source, palette.cloudDay, mirror),
      warm: cloudArtwork(source, palette.cloudWarm, mirror),
    }));
    onTextureReady?.();
  }).catch(() => { /* The cached procedural cloud sea already remains usable. */ });

  function artwork(images: LightingImages, daylight: number): CanvasImageSource | undefined {
    if (!images.night || daylight >= .9999) return images.day ?? images.night;
    if (!images.day || daylight <= .0001 || !islandContext) return images.night;
    if (cachedNight !== images.night || cachedDay !== images.day || Math.abs(blendedDaylight - daylight) > .0005) {
      const source = images.night;
      const size = Math.min(1, profile.sourceWidth / source.naturalWidth);
      const width = Math.max(1, Math.round(source.naturalWidth * size)), height = Math.max(1, Math.round(source.naturalHeight * size));
      if (island.width !== width || island.height !== height) { island.width = width; island.height = height; }
      islandContext.clearRect(0, 0, width, height);
      // Add premultiplied layers in isolation: normal source-over would dim
      // translucent edges and the city would briefly become transparent at dusk.
      islandContext.globalCompositeOperation = 'source-over'; islandContext.globalAlpha = 1 - daylight;
      islandContext.drawImage(images.night, 0, 0, width, height);
      islandContext.globalCompositeOperation = 'lighter'; islandContext.globalAlpha = daylight;
      islandContext.drawImage(images.day, 0, 0, width, height);
      islandContext.globalCompositeOperation = 'source-over'; islandContext.globalAlpha = 1;
      cachedNight = images.night; cachedDay = images.day; blendedDaylight = daylight;
    }
    return island;
  }

  return {
    dispose() { disposed = true; pendingClouds = undefined; relief.dispose(); },
    interacting(camera:SkyCamera,view:SkyViewport,pointer:FloatingCityLook|undefined,still:boolean,paused:boolean,intensity:number) {
      if(still||paused||pointer?.held)return false;
      const target=floatingLookTarget(camera,view,pointer,intensity>0,profile);
      return Math.abs(look.x-target.x)+Math.abs(look.y-target.y)>.003;
    },
    draw(context: CanvasRenderingContext2D, frame: Frame) {
      const { camera, viewport: view, time, daylight, images, still, paused, delta } = frame;
      const { width, height } = view, night = 1 - daylight;
      const incoming = validFloatingResponse(frame.response);
      if(!paused&&!frame.look?.held) {
        const target=floatingLookTarget(camera,view,frame.look,!still&&(frame.motionIntensity??1)>0,profile);
        const easing=still?1:1-Math.exp(-Math.max(0,delta)*7);
        look.x=mix(look.x,target.x,easing);look.y=mix(look.y,target.y,easing);
      }
      if (pendingClouds && !paused) { clouds = pendingClouds; pendingClouds = undefined; texture = 'blending'; }
      if(texture !== 'procedural' && !paused) {
        cloudMix=still?1:Math.min(1,cloudMix+Math.max(0,delta)/.8);
        if(cloudMix===1)texture='artwork';
      }
      if (!paused) {
        const easing = still ? 1 : 1 - Math.exp(-Math.max(0, delta) * 4.4);
        // First contact uses its actual anchor; subsequent focus changes drift gently.
        if (response.strength < .002 && incoming) { response.x = incoming.x; response.y = incoming.y; }
        response.x = mix(response.x, incoming?.x ?? response.x, easing);
        response.y = mix(response.y, incoming?.y ?? response.y, easing);
        response.strength = mix(response.strength, incoming?.strength ?? 0, easing);
        if (response.strength < .0001) response.strength = 0;
      }
      context.globalAlpha = 1; context.globalCompositeOperation = 'source-over';
      const sky = context.createLinearGradient(0, 0, 0, height);
      sky.addColorStop(0, rgb(palette.night[0], palette.day[0], daylight));
      sky.addColorStop(.58, rgb(palette.night[1], palette.day[1], daylight));
      sky.addColorStop(1, rgb(palette.night[2], palette.day[2], daylight));
      context.fillStyle = sky; context.fillRect(0, 0, width, height);
      // Broad, low-contrast atmosphere; it is scenery, never a wish marker.
      const sun = floatingLayerPoint(SKY_WORLD.width * .73, SKY_WORLD.height * .26, .15, camera, view);
      const twilight = Math.sin(clamp(daylight, 0, 1) * Math.PI);
      const haloSize = Math.max(width, height) * .82;
      const halo = context.createRadialGradient(sun.x, sun.y, 0, sun.x, sun.y, haloSize);
      halo.addColorStop(0, `rgba(${palette.sun.join(',')},${(.04 + daylight * .17 + twilight * .11)*(1+Math.sin(time*.13)*.045)})`); halo.addColorStop(1, `rgba(${palette.sun.join(',')},0)`);
      context.fillStyle = halo; context.fillRect(0, 0, width, height);
      // Golden/rose twilight wash during day <-> night transitions so mid-states glow instead of greying.
      if (twilight > .01) {
        const dusk = context.createLinearGradient(0, height * .28, 0, height);
        dusk.addColorStop(0, 'rgba(220,132,148,0)');
        dusk.addColorStop(.52, `rgba(228,136,126,${.14 * twilight})`);
        dusk.addColorStop(1, `rgba(255,176,112,${.28 * twilight})`);
        context.fillStyle = dusk; context.fillRect(0, 0, width, height);
      }
      if (daylight > .01) {
        const clear = context.createLinearGradient(0,0,0,height*.55);
        clear.addColorStop(0,`rgba(29,100,184,${daylight*.32})`);
        clear.addColorStop(1,'rgba(98,153,221,0)');
        context.fillStyle=clear;
        context.fillRect(0,0,width,height*.55);
      }
      if (night > .01) {
        // Dusk still lingers along the horizon after dark, warming the lowest sky.
        const horizon = context.createLinearGradient(0, height * .42, 0, height);
        horizon.addColorStop(0, `rgba(${palette.sun.join(',')},0)`);
        horizon.addColorStop(.62, `rgba(232,150,112,${.11 * night})`);
        horizon.addColorStop(1, `rgba(255,178,120,${.17 * night})`);
        context.fillStyle = horizon; context.fillRect(0, 0, width, height);
        for (const star of stars) {
          const point = floatingLayerPoint(star.x * SKY_WORLD.width, star.y * SKY_WORLD.height, .12, camera, view);
          const alpha = star.alpha * night * (.72 + .28 * Math.sin(time * .35 * star.twinkle + star.x * 19));
          context.fillStyle = star.warm ? `rgba(255,226,180,${alpha})` : `rgba(227,233,250,${alpha})`;
          context.beginPath(); context.arc(point.x, point.y, star.size, 0, Math.PI * 2); context.fill();
        }
        // Rare, delicate distant shooting star in the upper night sky (subtle, never busy).
        if (!still && night > .35) {
          const period = 19, localT = ((time + 6.5) % period + period) % period;
          if (localT < .88) {
            const idx = Math.floor((time + 6.5) / period);
            const prog = localT / .88;
            const env = Math.sin(prog * Math.PI);
            const sx = (.26 + ((Math.abs(Math.sin(idx * 12.9898)) * 43758.5453) % 1) * .48) * width;
            const sy = (.07 + ((Math.abs(Math.sin(idx * 78.233)) * 24634.6345) % 1) * .17) * height;
            const dx = width * .13, dy = height * .08;
            const hx = sx + dx * prog, hy = sy + dy * prog;
            const tx = hx - dx * .34, ty = hy - dy * .34;
            const trail = context.createLinearGradient(hx, hy, tx, ty);
            trail.addColorStop(0, `rgba(255,248,230,${.72 * env * night})`);
            trail.addColorStop(.45, `rgba(218,232,255,${.28 * env * night})`);
            trail.addColorStop(1, 'rgba(218,232,255,0)');
            context.strokeStyle = trail; context.lineWidth = 1.25; context.lineCap = 'round';
            context.beginPath(); context.moveTo(tx, ty); context.lineTo(hx, hy); context.stroke();
            context.fillStyle = `rgba(255,252,240,${.85 * env * night})`;
            context.beginPath(); context.arc(hx, hy, 1.35, 0, Math.PI * 2); context.fill();
          }
        }
      }
      const drift = (camera.x/SKY_WORLD.width-.5)*.076;
      if (night>.03) {
        const portrait = width<height;
        drawMoon(context,width*((portrait ? .55 : .615)-drift),height*(portrait ? .221 : .172),clamp(height*.021,6,15),night);
      }
      drawWisps(context,width,height,time,cloudOffset-drift,.099+.33*daylight);
      const cloudRects: Array<{ form: number; x: number; y: number; w: number; h: number; opacity: number }> = [];
      const layer = (depth: number, y: number, size: number, speed: number, alpha: number, foreground = false) => {
        const cycle = SKY_WORLD.width * 1.45;
        const drift = ((time * speed) % cycle + cycle) % cycle;
        // Four overlapping forms give the sea a continuous horizon without
        // translating any landmark pixels. Foreground occludes only lower rocks.
        for (let index = -2; index < 4; index++) {
          const form = (index + 4) % 2;
          const position = floatingLayerPoint(index * cycle / 2 + drift, y + (form ? 65 : -40), depth, camera, view);
          const w = size * camera.scale, h = w * .29;
          const x = position.x - w / 2, top = position.y - h / 2;
          if (x > width || x + w < 0 || top > height || top + h < 0) continue;
          const paint = (variant:'night'|'day', light:number) => {
            if(light<=.001)return;
            if(cloudMix<1){context.globalAlpha=alpha*light*(1-cloudMix);context.drawImage(proceduralClouds[form][variant],x,top,w,h);}
            if(cloudMix>0){context.globalAlpha=alpha*light*cloudMix;context.drawImage(clouds[form][variant],x,top,w,h);}
          };
          paint('night',night);paint('day',daylight);
          if (foreground) cloudRects.push({ form, x, y: top, w, h, opacity: alpha });
        }
        context.globalAlpha = 1;
      };
      const layout = floatingIslandLayout(view,profile);
      layer(.28, layout.y + layout.height * .65, 4000, 13, .60);
      layer(.65, layout.y + layout.height * .82, 3500, -19, .85);
      const pose = floatingIslandPose(camera, view, time,profile);
      // Soft ambient cloud-sea shadow beneath the floating rock island to ground its levitation height.
      context.save();
      context.translate(pose.x + pose.width * .5, pose.y + pose.height * .97 + pose.float * .25);
      context.scale(1, .22);
      const shadowR = pose.width * .44;
      const levitationShadow = context.createRadialGradient(0, 0, shadowR * .08, 0, 0, shadowR);
      levitationShadow.addColorStop(0, `rgba(5,12,26,${.28 * night + .13 * daylight})`);
      levitationShadow.addColorStop(.55, `rgba(10,20,38,${.12 * night + .05 * daylight})`);
      levitationShadow.addColorStop(1, 'rgba(10,20,38,0)');
      context.fillStyle = levitationShadow;
      context.beginPath(); context.arc(0, 0, shadowR, 0, Math.PI * 2); context.fill();
      context.restore();
      const depthRendered=relief.draw(context,images,daylight,pose,look,width,height);
      if(!depthRendered) {const image=artwork(images,daylight);if(image)context.drawImage(image,pose.x,pose.y,pose.width,pose.height);}
      if (night > .01) {
        // Window light blooms softly, and the island's glow warms the clouds beneath it.
        if (document.documentElement.dataset.tier !== 'low') prepareBloom(images.night);
        if (bloomSource) { context.globalCompositeOperation = 'lighter'; context.globalAlpha = .58 * night; context.drawImage(bloom, pose.x, pose.y, pose.width, pose.height); context.globalAlpha = 1; context.globalCompositeOperation = 'source-over'; }
        const glowX = pose.x + pose.width / 2, glowY = pose.y + pose.height * .78, glowR = pose.width * .62;
        const underglow = context.createRadialGradient(glowX, glowY, 0, glowX, glowY, glowR);
        underglow.addColorStop(0, `rgba(255,178,104,${.16 * night})`); underglow.addColorStop(.55, `rgba(240,140,90,${.06 * night})`); underglow.addColorStop(1, 'rgba(240,140,90,0)');
        context.fillStyle = underglow; context.fillRect(glowX - glowR, glowY - glowR, glowR * 2, glowR * 2);
      }
      const life=cityLife.draw(context,{pose,look,profile,projected:depthRendered,time,delta,daylight,frozen:still||paused,
        pointer:frame.look?.active&&!frame.look.held?{x:(frame.look.x+1)*width/2,y:(frame.look.y+1)*height/2}:undefined});
      // Delicate island-hugging mist wisps along the rocky underside to blend the cutout naturally into the clouds.
      for (let m = 0; m < 2; m++) {
        const driftX = Math.sin(time * (.11 + m * .04) + m * 2.4) * pose.width * .09;
        const mx = pose.x + pose.width * (.36 + m * .30) + driftX;
        const my = pose.y + pose.height * (.86 + m * .04);
        const mr = pose.width * (.28 + m * .06);
        context.save();
        context.translate(mx, my);
        context.scale(1, .24);
        const mist = context.createRadialGradient(0, 0, 0, 0, 0, mr);
        const mistColor = daylight > .5 ? '245,248,255' : '158,184,218';
        mist.addColorStop(0, `rgba(${mistColor},${.12 * daylight + .09 * night})`);
        mist.addColorStop(.6, `rgba(${mistColor},${.04 * daylight + .035 * night})`);
        mist.addColorStop(1, `rgba(${mistColor},0)`);
        context.fillStyle = mist;
        context.beginPath(); context.arc(0, 0, mr, 0, Math.PI * 2); context.fill();
        context.restore();
      }
      // Subtle floating firefly / sunlight dust motes around the island for dreamy atmospheric depth.
      if (document.documentElement.dataset.tier !== 'low') {
        for (const mote of motes) {
          const rise = ((mote.y - time * mote.speed) % .74 + .74) % .74 + .16;
          const worldX = mote.x * SKY_WORLD.width + Math.sin(time * .38 + mote.phase) * mote.sway;
          const worldY = rise * SKY_WORLD.height;
          const pt = floatingLayerPoint(worldX, worldY, mote.depth, camera, view);
          if (pt.x < -12 || pt.x > width + 12 || pt.y < -12 || pt.y > height + 12) continue;
          const edgeFade = Math.sin(clamp((rise - .16) / .74, 0, 1) * Math.PI);
          const breathe = .48 + .52 * Math.sin(time * mote.pulse + mote.phase);
          const alpha = edgeFade * breathe * (night * .62 + daylight * .28);
          if (alpha <= .02) continue;
          const r = mote.size * (1 + night * .35);
          const glowR = r * 4.2;
          const color = night >= .5 ? (mote.warm ? '255,222,158' : '214,230,255') : '255,250,236';
          const grad = context.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, glowR);
          grad.addColorStop(0, `rgba(${color},${alpha})`);
          grad.addColorStop(.35, `rgba(${color},${alpha * .38})`);
          grad.addColorStop(1, `rgba(${color},0)`);
          context.fillStyle = grad;
          context.beginPath(); context.arc(pt.x, pt.y, glowR, 0, Math.PI * 2); context.fill();
        }
      }
      layer(1.13, layout.bottom + SKY_WORLD.height * .085, 3800, 24, .91, true);
      layer(1.24, layout.bottom + SKY_WORLD.height * .20, 4200, -29, .88, true);

      if (response.strength > .002 && glowContext && cloudRects.length) {
        // The response colours cloud texture, with no ring, beam, or floating marker.
        const p = floatingLayerPoint(response.x, Math.max(response.y, layout.bottom - layout.height * .16), 1.13, camera, view);
        const zoom = camera.scale / minimumSkyScale(view);
        const radius = clamp(Math.min(width, height) * .46 * Math.sqrt(zoom), 170, 440);
        const left = p.x - radius, top = p.y - radius * .5, sx = glow.width / (radius * 2), sy = glow.height / radius;
        glowContext.setTransform(1, 0, 0, 1, 0, 0); glowContext.clearRect(0, 0, glow.width, glow.height);
        glowContext.globalCompositeOperation = 'source-over'; glowContext.globalAlpha = 1;
        for (const cloud of cloudRects) {
          if(cloudMix<1){glowContext.globalAlpha=cloud.opacity*(1-cloudMix);glowContext.drawImage(proceduralClouds[cloud.form].warm,(cloud.x-left)*sx,(cloud.y-top)*sy,cloud.w*sx,cloud.h*sy);}
          if(cloudMix>0){glowContext.globalAlpha=cloud.opacity*cloudMix;glowContext.drawImage(clouds[cloud.form].warm,(cloud.x-left)*sx,(cloud.y-top)*sy,cloud.w*sx,cloud.h*sy);}
        }
        glowContext.globalAlpha = 1; glowContext.globalCompositeOperation = 'destination-in';
        const mask = glowContext.createRadialGradient(320, 160, 0, 320, 160, 310);
        mask.addColorStop(0, 'rgba(255,255,255,.9)'); mask.addColorStop(.48, 'rgba(255,255,255,.55)'); mask.addColorStop(1, 'rgba(255,255,255,0)');
        glowContext.fillStyle = mask; glowContext.fillRect(0, 0, 640, 320);
        context.globalAlpha = response.strength * (.42 + night * .23);
        context.drawImage(glow, left, top, radius * 2, radius); context.globalAlpha = 1;
      }
      const depth=relief.diagnostics();
      return { float: pose.float, response: { ...response }, texture, cloudMix, look:{...look}, life,
        depthRenderer:depthRendered?'webgl':'flat',depthModel:depth.model,depthRevision:depth.revision,
        depthVertexCount:depth.vertexCount,depthIndexCount:depth.indexCount,yaw:look.x*RELIEF_YAW,pitch:look.y*RELIEF_PITCH };
    },
  };
}
