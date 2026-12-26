import type { FloatingCityProfile, FloatingPalette } from './floating-city-types';

// Coordinates calibrated to the 2026-10-15 artwork, not geographic measurements.
// New artwork uses the shared rigid plane; there is no local depth deformation.
type Landmark = readonly [string, string, number, number, readonly [number, number, number, number], number?];
const city = (id: string, palette: FloatingPalette, artBottom: number, landmarks: readonly Landmark[], desktopCoverage = .88): FloatingCityProfile => ({
  id, palette, sourceWidth: 1672, sourceHeight: 941,
  layout: { artBottom, desktopCoverage }, depthPlates: [],
  landmarks: landmarks.map(([id, label, u, v, [left, top, right, bottom], zoom = 2]) => ({
    id, label, u, v, bounds: { left, top, right, bottom }, zoom,
  })),
});

export const FLOATING_CITY_SEA_PROFILES: Record<string, FloatingCityProfile> = {
  taipei: city('taipei', 'coast', .978, [
    ['taipei-101', '台北101', .835, .285, [.807, .041, .863, .51], 1.7],
    ['memorial-hall', '中正纪念堂', .413, .406, [.315, .29, .505, .527]],
    ['longshan', '龙山寺', .208, .663, [.044, .492, .386, .802]],
  ], .84),
  'kuala-lumpur': city('kuala-lumpur', 'tropical', .975, [
    ['petronas', '双子塔', .427, .25, [.361, .019, .49, .499], 1.7],
    ['kl-tower', '吉隆坡塔', .833, .26, [.809, .05, .854, .473], 1.7],
    ['sultan-abdul-samad', '苏丹阿都沙末大厦', .221, .537, [.056, .376, .311, .66]],
  ], .80),
  hanoi: city('hanoi', 'tropical', .95, [
    ['turtle-tower', '龟塔', .293, .493, [.267, .433, .317, .546]],
    ['opera-house', '河内歌剧院', .557, .26, [.482, .121, .637, .365]],
    ['long-bien-bridge', '龙编桥', .842, .419, [.725, .275, .967, .567], 1.8],
  ]),
  jakarta: city('jakarta', 'tropical', .98, [
    ['monas', '国家纪念碑', .318, .24, [.248, .015, .389, .5], 1.8],
    ['istiqlal', '伊斯蒂克拉尔清真寺', .68, .405, [.576, .155, .809, .51], 1.8],
    ['fatahillah', '雅加达历史博物馆', .553, .688, [.427, .557, .74, .79]],
  ]),
  manila: city('manila', 'coast', .98, [
    ['manila-cathedral', '马尼拉大教堂', .235, .3, [.12, .012, .36, .465], 1.8],
    ['fort-santiago', '圣地亚哥堡', .815, .413, [.65, .266, .976, .58], 1.8],
    ['rizal-monument', '黎刹纪念碑', .525, .5, [.481, .343, .563, .63]],
  ]),
};
