import type { CustomLayerInterface, Map as MapLibreMap } from 'maplibre-gl';
import { retryStaticAsset } from '@/lib/static-asset';

type EarthConnection = { saveData?: boolean; effectiveType?: string };
export function preferSmallEarthTextures(width: number, connection?: EarthConnection, tier?: string) {
  return width < 768 || tier === 'low' || connection?.saveData === true
    || ['slow-2g', '2g', '3g'].includes(connection?.effectiveType ?? '');
}
export function smallEarthAssets(width: number) {
  const connection = (navigator as Navigator & { connection?: EarthConnection }).connection;
  return preferSmallEarthTextures(width, connection, document.documentElement.dataset.tier);
}

/** View-space direction: the sun remains above-left while the planet turns. */
export const SUN_DIRECTION = [-.82, .42, .32] as const;
export const GLOBE_IDLE_DELAY = 3000;
export const GLOBE_INTERACTION_DELAY = 8000;
export const GLOBE_ROTATION_SPEED = .65;
export function sunlightStrength(zoom: number) {
  const amount = Math.max(0, Math.min(1, (zoom - 2.7) / 1.3));
  return 1 - amount * amount * (3 - 2 * amount);
}

const vertex = `#version 300 es
precision highp float;
uniform mat4 u_sphere_to_clip;
uniform mat4 u_projection;
out vec3 v_near;
out vec3 v_far;
flat out mat3 v_normal_to_view;
void main() {
  vec2 corner = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vec2 clip = corner * 2.0 - 1.0;
  mat4 clip_to_sphere = inverse(u_sphere_to_clip);
  vec4 near_point = clip_to_sphere * vec4(clip, -1.0, 1.0);
  vec4 far_point = clip_to_sphere * vec4(clip, 1.0, 1.0);
  v_near = near_point.xyz / near_point.w;
  v_far = far_point.xyz / far_point.w;
  // MapLibre's globe model/view uses a uniform sphere scale. Normalizing
  // this transform in the fragment shader removes that scale exactly.
  v_normal_to_view = mat3(inverse(u_projection) * u_sphere_to_clip);
  gl_Position = vec4(clip, 0.0, 1.0);
}`;
const fragment = `#version 300 es
precision highp float;
uniform vec3 u_sun;
uniform float u_strength;
uniform sampler2D u_lights;
uniform sampler2D u_clouds;
uniform sampler2D u_land;
uniform float u_time;
uniform float u_textures;
uniform float u_cloud_shift;
in vec3 v_near;
in vec3 v_far;
flat in mat3 v_normal_to_view;
out vec4 fragColor;
void main() {
  vec3 ray = normalize(v_far - v_near);
  float along = dot(v_near, ray);
  float discriminant = along * along - dot(v_near, v_near) + 1.0;
  if (discriminant <= 0.0) discard;
  float distance = -along - sqrt(discriminant);
  if (distance < 0.0) discard;
  vec3 surface = normalize(v_near + ray * distance);
  vec3 normal = normalize(v_normal_to_view * surface);
  // MapLibre's unit sphere: x = sin(lng)cos(lat), y = sin(lat), z = cos(lng)cos(lat).
  vec2 uv = vec2(atan(surface.x, surface.z) / 6.2831853 + .5, .5 - asin(clamp(surface.y, -1.0, 1.0)) / 3.1415927);
  float incidence = dot(normal, normalize(u_sun));
  float daylight = smoothstep(-.20, .26, incidence);
  float terminator = 1.0 - smoothstep(0.0, .28, abs(incidence));
  // A deeper night retains the NASA land texture; the broad terminator stays
  // smooth rather than becoming a sharp black mask across the continents.
  float shade = mix(.90, .0, daylight) + (1.0 - max(incidence, 0.0)) * .08 * daylight;
  // Continents stay faintly readable at night instead of sinking into black.
  float land = textureLod(u_land, uv, 1.5).r * u_textures;
  shade *= 1.0 - .2 * land * (1.0 - daylight);
  float alpha = min(.92, shade) * u_strength;
  vec3 tint = mix(vec3(.003, .008, .020), vec3(.13, .065, .032), terminator * .30);
  vec3 color = tint * alpha;
  // Subtle sunlight adds warmth only to the lit hemisphere, never a global
  // exposure lift that would wash the dark ocean into grey.
  float warmth = pow(max(incidence, 0.0), 1.5) * .065 * daylight * u_strength;
  color = vec3(.98, .86, .64) * warmth + color * (1.0 - warmth);
  alpha = warmth + alpha * (1.0 - warmth);
  // Drifting clouds: bright on the day side, faintly moonlit at night.
  float cloud = smoothstep(.28, .92, textureLod(u_clouds, vec2(uv.x + u_cloud_shift, uv.y), 1.0).r) * .5 * u_textures * u_strength;
  vec3 cloud_color = mix(vec3(.035, .045, .085), vec3(.93, .94, .97), daylight) * cloud;
  color = cloud_color + color * (1.0 - cloud);
  alpha = cloud + alpha * (1.0 - cloud);
  // A thin Fresnel edge complements MapLibre's external scattering. Both use
  // the same viewport sun, so dragging land cannot rotate the illuminated rim.
  vec3 toward_camera = normalize(v_normal_to_view * -ray);
  float fresnel = pow(1.0 - clamp(dot(normal, toward_camera), 0.0, 1.0), 5.0);
  float rim = fresnel * mix(.025, .18, smoothstep(-.20, .55, incidence)) * u_strength;
  vec3 rim_color = mix(vec3(.33, .61, .83), vec3(.62, .7, .95), smoothstep(.2, .9, incidence));
  color = rim_color * rim + color * (1.0 - rim);
  alpha = rim + alpha * (1.0 - rim);
  // City lights glow only on the night side, softened where clouds pass over.
  float night = 1.0 - smoothstep(-.16, .1, incidence);
  float city = textureLod(u_lights, uv, .2).r * night * (1.0 - cloud * 1.4) * u_textures * u_strength;
  // Each small patch of lights breathes on its own rhythm, like distant windows.
  vec2 cell = floor(uv * vec2(900.0, 450.0));
  float seed = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
  float twinkle = .58 + .42 * (.5 + .5 * sin(u_time * (.8 + seed * 2.6) + seed * 40.0));
  color += vec3(1.0, .72, .4) * city * 2.0 * twinkle;
  // Moonlit coastlines: a faint cool edge where land meets sea on the night side.
  float coast = clamp(abs(textureLod(u_land, uv, 1.2).r - textureLod(u_land, uv, 3.4).r) * 2.6, 0.0, 1.0);
  color += vec3(.32, .42, .66) * coast * .16 * night * u_textures * u_strength;
  fragColor = vec4(color, alpha);
}`;

function shader(gl: WebGL2RenderingContext, type: number, source: string) {
  const result = gl.createShader(type);
  if (!result) throw new Error('Sunlight shader unavailable');
  gl.shaderSource(result, source); gl.compileShader(result);
  if (!gl.getShaderParameter(result, gl.COMPILE_STATUS)) {
    const message = gl.getShaderInfoLog(result); gl.deleteShader(result);
    throw new Error(message || 'Sunlight shader unavailable');
  }
  return result;
}

/** A repeating, mipmapped texture: 1×1 black until the image decodes, so the globe never waits on it. */
function loadTexture(gl: WebGL2RenderingContext, url: string, onLoad: () => void, signal: AbortSignal) {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
  void retryStaticAsset(async () => {
    const image = new Image();
    image.decoding = 'async';
    image.src = url;
    await image.decode();
    return image;
  }, { signal }).then(image => {
    if (signal.aborted || !gl.isTexture(texture)) return;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.bindTexture(gl.TEXTURE_2D, null);
  }).catch(() => {
    // Keep this texture's neutral 1px fallback. Other layers can still light up.
  }).finally(() => { if (!signal.aborted && gl.isTexture(texture)) onLoad(); });
  gl.bindTexture(gl.TEXTURE_2D, null);
  return texture;
}

/** An analytic unit sphere in MapLibre's own projection, never a second canvas. */
/** `onTextures` fires once all layers have decoded or exhausted their retry. */
export function createGlobeSunlight(onState: (active: boolean) => void, onTextures?: () => void): CustomLayerInterface {
  let map: MapLibreMap;
  let program: WebGLProgram | null = null;
  let failed = false, active = false;
  const matrix = new Float32Array(16), projection = new Float32Array(16);
  let uniforms: { matrix: WebGLUniformLocation | null; projection: WebGLUniformLocation | null; sun: WebGLUniformLocation | null; strength: WebGLUniformLocation | null; lights: WebGLUniformLocation | null; clouds: WebGLUniformLocation | null; land: WebGLUniformLocation | null; time: WebGLUniformLocation | null; textures: WebGLUniformLocation | null; cloudShift: WebGLUniformLocation | null };
  let lights: WebGLTexture | null = null, clouds: WebGLTexture | null = null, land: WebGLTexture | null = null, loaded = 0, repaint = 0;
  // Clouds start drifting when the globe first looks final, so they sit exactly where the first-frame picture shows them.
  let driftStart = 0;
  let requests: AbortController | undefined;
  const state = (next: boolean) => { if (next !== active) { active = next; onState(next); } };
  const initialize = (gl: WebGL2RenderingContext) => {
    let vs: WebGLShader | null = null, fs: WebGLShader | null = null, pending: WebGLProgram | null = null;
    try {
      vs = shader(gl, gl.VERTEX_SHADER, vertex); fs = shader(gl, gl.FRAGMENT_SHADER, fragment);
      pending = gl.createProgram(); if (!pending) throw new Error('Sunlight program unavailable');
      gl.attachShader(pending, vs); gl.attachShader(pending, fs); gl.linkProgram(pending);
      if (!gl.getProgramParameter(pending, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pending) || 'Sunlight program unavailable');
      uniforms = { matrix: gl.getUniformLocation(pending, 'u_sphere_to_clip'), projection: gl.getUniformLocation(pending, 'u_projection'), sun: gl.getUniformLocation(pending, 'u_sun'), strength: gl.getUniformLocation(pending, 'u_strength'), lights: gl.getUniformLocation(pending, 'u_lights'), clouds: gl.getUniformLocation(pending, 'u_clouds'), land: gl.getUniformLocation(pending, 'u_land'), time: gl.getUniformLocation(pending, 'u_time'), textures: gl.getUniformLocation(pending, 'u_textures'), cloudShift: gl.getUniformLocation(pending, 'u_cloud_shift') };
      program = pending; pending = null;
      loaded = 0;
      const done = () => { loaded++; map?.triggerRepaint(); if (loaded === 3) { driftStart = performance.now(); onTextures?.(); } };
      requests?.abort();
      requests = new AbortController();
      const small = smallEarthAssets(map.getContainer().clientWidth);
      lights = loadTexture(gl, '/assets/earth-night-lights-2k.webp', done, requests.signal);
      clouds = loadTexture(gl, small ? '/assets/earth-clouds-1k.webp' : '/assets/earth-clouds-2k.webp', done, requests.signal);
      land = loadTexture(gl, '/assets/earth-land-mask.png', done, requests.signal);
    } finally {
      if (vs) gl.deleteShader(vs); if (fs) gl.deleteShader(fs);
      if (pending) gl.deleteProgram(pending);
    }
  };
  return {
    id: 'planet-sunlight', type: 'custom', renderingMode: '2d',
    onAdd(instance, gl) { map = instance; try { initialize(gl); } catch { failed = true; } },
    render(gl, options) {
      const strength = sunlightStrength(map.getZoom()) * options.defaultProjectionData.projectionTransition;
      // Projection is a persistent expression. Its evaluated transition is the
      // actual globe amount, including a user morph or the high-zoom flattening.
      if (failed || strength <= .001) { state(false); return; }
      // Defensively rebuild if the renderer supplies a restored GL context.
      if (!program || !gl.isProgram(program)) { try { initialize(gl); } catch { failed = true; state(false); return; } }
      gl.useProgram(program); gl.bindVertexArray(null);
      gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.disable(gl.STENCIL_TEST);
      gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      matrix.set(options.defaultProjectionData.mainMatrix); projection.set(options.projectionMatrix);
      gl.uniformMatrix4fv(uniforms.matrix, false, matrix); gl.uniformMatrix4fv(uniforms.projection, false, projection);
      gl.uniform3f(uniforms.sun, ...SUN_DIRECTION); gl.uniform1f(uniforms.strength, strength);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, lights); gl.uniform1i(uniforms.lights, 1);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, clouds); gl.uniform1i(uniforms.clouds, 2);
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, land); gl.uniform1i(uniforms.land, 3);
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform1f(uniforms.textures, loaded >= 3 ? 1 : 0);
      const still = document.documentElement.dataset.reducedMotion === 'true' || matchMedia('(prefers-reduced-motion: reduce)').matches;
      gl.uniform1f(uniforms.time, still ? 0 : performance.now() / 1000);
      // Keep the night lights twinkling at a gentle ~10 fps while the globe is otherwise at rest.
      if (!still && loaded >= 3 && !repaint && document.visibilityState === 'visible' && document.documentElement.dataset.tier !== 'low') repaint = window.setTimeout(() => { repaint = 0; map.triggerRepaint(); }, 100);
      // One slow lap of the cloud layer roughly every half hour of viewing.
      gl.uniform1f(uniforms.cloudShift, loaded >= 3 ? ((performance.now() - driftStart) / 1000 * .0006) % 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3); state(true);
    },
    onRemove(_map, gl) { requests?.abort(); if (program) gl.deleteProgram(program); if (lights) gl.deleteTexture(lights); if (clouds) gl.deleteTexture(clouds); if (land) gl.deleteTexture(land); clearTimeout(repaint); repaint = 0; program = lights = clouds = land = null; state(false); },
  };
}

export type RotationState = 'idle' | 'spinning' | 'paused';
/** Camera-only idle motion. The caller suppresses automatic move events in React. */
export function installGlobeRotation(map: MapLibreMap, controls: HTMLElement, options: {
  enabled: () => boolean;
  beforeMove: () => void;
  afterMove: () => void;
  onState: (state: RotationState) => void;
  onCamera: (lat: number, lng: number) => void;
}) {
  let disposed = false, timer: ReturnType<typeof setTimeout>, last = performance.now(), nextStart = last + GLOBE_IDLE_DELAY, lastCamera = 0;
  let priorEnabled = false, priorState: RotationState = 'paused';
  const pointers = new Set<number>();
  const state = (next: RotationState) => { if (priorState !== next) { priorState = next; options.onState(next); } };
  const interrupt = () => { nextStart = performance.now() + GLOBE_INTERACTION_DELAY; state('paused'); };
  const down = (event: PointerEvent) => { pointers.add(event.pointerId); interrupt(); };
  const up = (event: PointerEvent) => { if (pointers.delete(event.pointerId)) interrupt(); };
  const visibility = () => { pointers.clear(); interrupt(); };
  controls.addEventListener('pointerdown', down, { passive: true });
  controls.addEventListener('pointermove', interrupt, { passive: true });
  controls.addEventListener('wheel', interrupt, { passive: true });
  controls.addEventListener('keydown', interrupt);
  controls.addEventListener('focusin', interrupt);
  window.addEventListener('pointerup', up, { passive: true });
  window.addEventListener('pointercancel', up, { passive: true });
  document.addEventListener('visibilitychange', visibility);
  const frame = () => {
    if (disposed) return;
    const now = performance.now(), delta = Math.min(100, now - last); last = now;
    const enabled = options.enabled() && document.visibilityState === 'visible' && !map.isMoving();
    if (enabled && !priorEnabled) nextStart = Math.max(nextStart, now + GLOBE_IDLE_DELAY);
    priorEnabled = enabled;
    if (!enabled || pointers.size) state('paused');
    else if (now < nextStart) state('idle');
    else {
      const ramp = Math.min(1, (now - nextStart) / 2200);
      const point = map.getCenter();
      options.beforeMove();
      try { map.jumpTo({ center: [((point.lng + GLOBE_ROTATION_SPEED * ramp * delta / 1000 + 180) % 360 + 360) % 360 - 180, point.lat] }, { planetAutoRotate: true }); }
      finally { options.afterMove(); }
      state('spinning');
      if (now - lastCamera >= 250) { lastCamera = now; const position = map.getCenter(); options.onCamera(position.lat, position.lng); }
    }
    timer = setTimeout(frame, enabled && !pointers.size ? 33 : 160);
  };
  timer = setTimeout(frame, 160);
  return () => {
    disposed = true; clearTimeout(timer);
    controls.removeEventListener('pointerdown', down); controls.removeEventListener('pointermove', interrupt); controls.removeEventListener('wheel', interrupt); controls.removeEventListener('keydown', interrupt); controls.removeEventListener('focusin', interrupt);
    window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); document.removeEventListener('visibilitychange', visibility);
  };
}
