// Production builds generate lossless map packs. A direct dev server can
// always read the original source maps, including unbuilt local edits.
export const cityPackVersion = process.env.NEXT_PUBLIC_CITY_PACK_VERSION || '';
export function cityMapUrl(id:string) {
  return '/assets/city3d/'+(cityPackVersion ? 'packed/'+id+'.bin?v='+cityPackVersion : id+'.json');
}

// Version only baked, public binaries. Unbuilt dev maps and user data must
// never inherit the production cache lifetime.
const terrainStamp = process.env.NEXT_PUBLIC_CITY_TERRAIN_VERSION || '';
const detailStamp = process.env.NEXT_PUBLIC_CITY_DETAIL_VERSION || '';
export const terrainSuffix = terrainStamp ? '?v=' + terrainStamp : '';
export const packedTerrainVersion = process.env.NEXT_PUBLIC_CITY_PACKED_TERRAIN || '';
export const cityTextureVersions: Record<string, string> = JSON.parse(process.env.NEXT_PUBLIC_CITY_TEXTURES || '{}');
export function cityTextureUrl(original: string) {
  const root = '/assets/city3d/';
  const name = original.slice(root.length).split('?')[0];
  const version = cityTextureVersions[name];
  return version ? root + 'packed/' + name + '?v=' + version : original;
}
export function cityTerrainUrl(id: string) {
  return packedTerrainVersion
    ? '/assets/city3d/packed/terrain/' + id + '.bin?v=' + packedTerrainVersion
    : cityAuxUrl(id + '-dem.bin');
}
export function cityAuxUrl(name: string) {
  const terrain = name.endsWith('-dem.bin');
  const detail = name === 'landmark-grain.bin' || /^lanes\/[a-z0-9-]+\.bin$/.test(name);
  const suffix = terrain ? terrainSuffix : detail && detailStamp ? '?v=' + detailStamp : '';
  return '/assets/city3d/' + name + suffix;
}
