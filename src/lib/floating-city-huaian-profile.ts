import type { FloatingCityProfile } from './floating-city-types';

// Art coordinates calibrated to the Huai'an cutout; the entire island stays rigid.
export const HUAIAN_FLOATING_PROFILE: FloatingCityProfile = {
  id: 'huaian', sourceWidth: 1672, sourceHeight: 941, palette: 'coast',
  layout: { artBottom: .98, desktopCoverage: .80 }, depthPlates: [],
  landmarks: [
    { id: 'zhenhuai-tower', label: '镇淮楼', u: .225, v: .445,
      bounds: { left: .092, top: .24, right: .37, bottom: .665 }, zoom: 1.85 },
    { id: 'hexia-old-town', label: '河下古镇', u: .55, v: .475,
      bounds: { left: .355, top: .245, right: .775, bottom: .705 }, zoom: 1.65 },
    { id: 'qingjiangpu-tower', label: '清江浦楼', u: .855, v: .18,
      bounds: { left: .78, top: .035, right: .94, bottom: .32 }, zoom: 1.8 },
  ],
};
