import type { ExpressionSpecification, LayerSpecification, Map as MapLibreMap, SourceSpecification, StyleSpecification } from 'maplibre-gl';
import { PROJECTION_EXPRESSION, PROJECTION_STATE_KEY } from './projection-transition';

export const WORLD_CENTER: [number, number] = [105, 22];
export const OVERVIEW_ZOOM = 2.7;
export const CITY_SELECTION_ZOOM = 11.5;
export const CITY_APPROACH_ZOOM = 12.7;
export const CITY_RETURN_ZOOM = 11.4;
export const CITY_REARM_ZOOM = 11.8;
// A small push on roomy desktops gives the globe about 9% more visible diameter.
// Keep the mobile silhouette and narrow-desktop title clearance unchanged.
export const worldZoom = (width: number) => width < 768 ? 1.28 : 2.1 + .15 * Math.max(0, Math.min(1, (width - 1024) / 256));
export function cameraPadding(width: number, zoom: number) {
  const amount = Math.max(0, Math.min(1, (3.2 - zoom) / (3.2 - worldZoom(width))));
  return width < 768 ? { top: 240 * amount, bottom: 70 * amount, left: 0, right: 0 } : { top: 0, bottom: 0, left: width * .38 * amount, right: 0 };
}

/** This entire first frame is local. Remote sources are added only afterwards. */
export function localEarthStyle(): StyleSpecification {
  return {
    version: 8,
    projection: { type: PROJECTION_EXPRESSION },
    state: { [PROJECTION_STATE_KEY]: { default: 1 } },
    sky: { 'sky-color': '#070c16', 'horizon-color': '#426a86', 'fog-color': '#081523', 'fog-ground-blend': 0, 'horizon-fog-blend': .15, 'sky-horizon-blend': .18, 'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, .27, 2.7, .23, 4, 0] },
    // drawAtmosphere negates the spherical light position: this matches the
    // custom sphere's fixed upper-left view-space SUN_DIRECTION.
    light: { anchor: 'viewport', position: [1.5, 243, 109.2] },
    sources: {
      'earth-surface': { type: 'raster', tiles: ['/assets/earth-tiles/{z}/{x}/{y}.webp'], tileSize: 512, minzoom: 0, maxzoom: 3, attribution: '<a href="https://visibleearth.nasa.gov/collection/1484/blue-marble" target="_blank" rel="noopener">NASA Blue Marble</a>' },
      'planet-countries': { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
      'planet-regions': { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
      'planet-selection': { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
      'planet-cities': { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
      'planet-wishes': { type: 'geojson', data: { type: 'FeatureCollection', features: [] }, cluster: true, clusterRadius: 35, clusterMaxZoom: 6, clusterProperties: { count: ['+', ['get', 'count']] } },
    },
    layers: [
      { id: 'earth-underlay', type: 'background', paint: { 'background-color': '#0b1c2a' } },
      { id: 'earth-surface', type: 'raster', source: 'earth-surface', paint: { 'raster-opacity': 1, 'raster-fade-duration': 180, 'raster-saturation': -.04 } },
      { id: 'planet-country-fill', source: 'planet-countries', type: 'fill', paint: { 'fill-color': '#203b4c', 'fill-opacity': .015 } },
      { id: 'planet-country-line', source: 'planet-countries', type: 'line', paint: { 'line-color': '#d0c6a5', 'line-opacity': ['interpolate', ['linear'], ['zoom'], 1, 0, 3, .22, 5, .2, 7, 0], 'line-width': .65 } },
      { id: 'planet-region-fill', source: 'planet-regions', type: 'fill', paint: { 'fill-color': '#adb4b1', 'fill-opacity': .025 } },
      { id: 'planet-region-line', source: 'planet-regions', type: 'line', paint: { 'line-color': '#cfbd95', 'line-opacity': ['interpolate', ['linear'], ['zoom'], 3, 0, 4.5, .45, 6, .18, 7, 0], 'line-width': .8 } },
      { id: 'planet-selection-fill', source: 'planet-selection', type: 'fill', paint: { 'fill-color': '#ecc991', 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 2, 0, 4, .04, 7, .015, 9, 0] } },
      { id: 'planet-selection-line', source: 'planet-selection', type: 'line', paint: { 'line-color': '#e6c68c', 'line-width': 1, 'line-opacity': ['interpolate', ['linear'], ['zoom'], 2, 0, 3, .55, 5, .55, 7, 0] } },
      { id: 'planet-city-dot', source: 'planet-cities', type: 'circle', minzoom: 4.5, paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 4, 2.6, 8, 4.3, 14, 5], 'circle-color': '#e8ce98', 'circle-stroke-color': '#102733', 'circle-stroke-width': 1.4 } },
      // 灯夜: a group of wishes reads as breathing warm mist around a small lantern core, not a counted dot.
      { id: 'planet-wish-halo', source: 'planet-wishes', type: 'circle', maxzoom: 8, paint: { 'circle-radius': ['interpolate', ['linear'], ['get', 'count'], 1, 24, 20, 42, 1000, 62], 'circle-color': '#ffb45c', 'circle-opacity': .3, 'circle-blur': 1 } },
      { id: 'planet-wish-glow', source: 'planet-wishes', type: 'circle', maxzoom: 8, paint: { 'circle-radius': ['interpolate', ['linear'], ['get', 'count'], 1, 8, 20, 14, 1000, 20], 'circle-color': '#ffd28a', 'circle-opacity': .58, 'circle-blur': .7 } },
      { id: 'planet-wish-dot', source: 'planet-wishes', type: 'circle', maxzoom: 8, paint: { 'circle-radius': ['interpolate', ['linear'], ['get', 'count'], 1, 3, 20, 4.6, 1000, 6], 'circle-color': '#ffe2a8', 'circle-opacity': .98, 'circle-stroke-color': '#ffc87266', 'circle-stroke-width': 1.5 } },
    ],
  };
}

const fade = (maximum = 1): ExpressionSpecification => ['interpolate', ['linear'], ['zoom'], 2.8, 0, 4.5, maximum * .75, 6, maximum];
const width70 = (value: unknown): unknown => {
  if (typeof value === 'number') return value * .7;
  if (Array.isArray(value) && value[0] === 'interpolate') return value.map((part, i) => i >= 4 && i % 2 === 0 ? ['*', part, .7] : part);
  if (Array.isArray(value) && value[0] === 'step') return value.map((part, i) => i >= 2 && i % 2 === 0 ? ['*', part, .7] : part);
  return value ?? .7;
};

/** Resolve metadata with a deadline; pending tiles must never gate local rendering. */
export async function fetchDetailStyle(signal: AbortSignal): Promise<StyleSpecification> {
  const response = await fetch('https://tiles.openfreemap.org/styles/dark', { signal });
  if (!response.ok) throw new Error('Detailed style unavailable');
  const style = await response.json() as StyleSpecification;
  const vector = style.sources.openmaptiles;
  if (!vector || vector.type !== 'vector') throw new Error('Detailed map source unavailable');
  if (vector.url) {
    const metadata = await fetch(vector.url, { signal });
    if (!metadata.ok) throw new Error('Detailed map metadata unavailable');
    const json = await metadata.json();
    if (!Array.isArray(json.tiles) || !json.tiles.length) throw new Error('Detailed map tiles unavailable');
    style.sources = { openmaptiles: { type: 'vector', tiles: json.tiles, minzoom: json.minzoom ?? 0, maxzoom: json.maxzoom ?? 14, attribution: json.attribution } };
  } else style.sources = { openmaptiles: vector };
  style.layers = style.layers.filter(layer => layer.type !== 'raster' && ('source' in layer ? layer.source === 'openmaptiles' : true)).map(layer => {
    const next = { ...layer, id: `detail-${layer.id}`, paint: { ...layer.paint } } as LayerSpecification;
    if (next.type === 'background') next.paint = { 'background-color': '#283d3f' };
    if (next.type === 'fill') next.paint = { ...next.paint, 'fill-color': /water/.test(layer.id) ? '#132b43' : /wood|forest/.test(layer.id) ? '#294d40' : /park|grass|landcover/.test(layer.id) ? '#526a49' : /building/.test(layer.id) ? '#6c6659' : '#595d4e', 'fill-opacity': fade(.86) };
    if (next.type === 'line') next.paint = { ...next.paint, 'line-color': /motorway|trunk/.test(layer.id) ? '#c9ab75' : /primary|secondary/.test(layer.id) ? '#a2a58b' : /water/.test(layer.id) ? '#355b72' : '#8c958a', 'line-width': width70(next.paint?.['line-width']) as ExpressionSpecification, 'line-opacity': ['interpolate', ['linear'], ['zoom'], 3, 0, 5, .28, 8, .42, 12, .76, 15, .9] };
    if (next.type === 'symbol') {
      next.minzoom = Math.max(next.minzoom ?? 0, /country/.test(layer.id) ? 3.3 : /state/.test(layer.id) ? 4.5 : /city/.test(layer.id) ? 5.5 : /town|village/.test(layer.id) ? 7 : /road|highway|transportation/.test(layer.id) ? 10 : 9);
      next.paint = { ...next.paint, 'text-color': '#d7e1e4', 'text-halo-color': '#102433', 'text-halo-width': 1.3, 'text-opacity': fade(), 'icon-opacity': fade(.8) };
    }
    return next;
  });
  return style;
}

export function addDetailStyle(map: MapLibreMap, style: StyleSpecification) {
  if (style.glyphs) map.setGlyphs(style.glyphs);
  if (typeof style.sprite === 'string') map.setSprite(style.sprite);
  for (const [id, source] of Object.entries(style.sources)) if (!map.getSource(id)) map.addSource(id, source as SourceSpecification);
  for (const layer of style.layers) if (!map.getLayer(layer.id)) map.addLayer(layer, layer.type === 'background' ? 'earth-surface' : 'planet-country-fill');
  map.addLayer({ id: 'planet-city-name', source: 'planet-cities', type: 'symbol', minzoom: 4.5, layout: { 'text-field': ['get', 'label'], 'text-font': ['Noto Sans Regular'], 'text-size': ['interpolate', ['linear'], ['zoom'], 4, 11, 9, 13], 'text-anchor': 'top', 'text-offset': [0, .55], 'text-padding': 12, 'symbol-sort-key': ['get', 'sortRank'] }, paint: { 'text-color': '#ecdbb8', 'text-halo-color': '#122a38', 'text-halo-width': 1.5 } });
  map.addSource('planet-terrain', { type: 'raster-dem', tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'], tileSize: 256, encoding: 'terrarium', maxzoom: 15, attribution: '<a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md" target="_blank" rel="noopener">Terrain: Mapzen &amp; data providers</a>' });
  const before = style.layers.find(layer => layer.type === 'line' || layer.type === 'symbol')?.id ?? 'planet-country-fill';
  map.addLayer({ id: 'planet-hillshade', source: 'planet-terrain', type: 'hillshade', minzoom: 4, paint: { 'hillshade-exaggeration': .25, 'hillshade-shadow-color': '#061827', 'hillshade-highlight-color': '#8f9da6', 'hillshade-accent-color': '#244656', 'hillshade-illumination-direction': 315 } }, before);
}

export function revealDetailSurface(map: MapLibreMap) {
  map.setPaintProperty('earth-surface', 'raster-opacity', ['interpolate', ['linear'], ['zoom'], 0, 1, 3.5, 1, 5, .5, 6.5, .22, 12, .12]);
}

export function restoreLocalSurface(map: MapLibreMap) {
  // A previous viewport being ready says nothing about tiles in the next one.
  // Restore the local ground whenever the current vector viewport is incomplete.
  map.setPaintProperty('earth-surface', 'raster-opacity', 1);
}
