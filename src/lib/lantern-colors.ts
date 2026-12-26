/** A small paper-dye palette. The flame stays warm regardless of paper colour. */
export const LANTERN_COLOR_IDS = ['amber', 'rose', 'sage', 'mist', 'lilac', 'christmas'] as const;
export type LanternColor = typeof LANTERN_COLOR_IDS[number];
export function normalizeLanternColor(value: unknown): LanternColor {
  return typeof value === 'string' && (LANTERN_COLOR_IDS as readonly string[]).includes(value) ? value as LanternColor : 'amber';
}
export const LANTERN_COLORS: Record<LanternColor, {
  label: string; swatch: string; paper: readonly [string, string, string, string];
  light: readonly [string, string, string, string]; shade: string; rib: string; halo: string;
  seasonal?: boolean;
}> = {
  amber: { label: '麦芽金', swatch: '#b99d76', paper: ['#8e7251','#c1a076','#d3ba90','#a08360'], light: ['#f3e4c2','#e4cd9e','#d2b17d','#bd9d72'], shade: '#59483a', rib: '#806b51', halo: '#cdb38c' },
  rose: { label: '烟粉', swatch: '#b58f91', paper: ['#806169','#af858b','#c8a4a3','#94737b'], light: ['#f1dfd1','#dfbfba','#c99fa0','#b78f94'], shade: '#564149', rib: '#806169', halo: '#c9ada6' },
  sage: { label: '鼠尾草', swatch: '#94a18f', paper: ['#627463','#8e9e85','#b5bea0','#75866f'], light: ['#ece5c8','#d4d6b4','#b4bf9e','#99a58a'], shade: '#414f43', rib: '#637561', halo: '#bec5a9' },
  mist: { label: '雾蓝', swatch: '#8d9eac', paper: ['#5e7186','#849aaa','#afbdc6','#73879b'], light: ['#e9e6d9','#c9d2d2','#a7bdc9','#8dabbc'], shade: '#3e4a5c', rib: '#61788c', halo: '#b5c2cb' },
  lilac: { label: '暮紫', swatch: '#a496b2', paper: ['#71627e','#9b88aa','#b9a9c3','#867492'], light: ['#ece1d8','#d6c6d6','#bca9c9','#a492b6'], shade: '#4d4059', rib: '#786489', halo: '#c1b4cc' },
  christmas: { label: '绯金雪灯', swatch: '#a83c42', paper: ['#722229','#a5363c','#cc665a','#822a32'], light: ['#fff0cb','#f5c690','#dd8365','#b64b48'], shade: '#48171e', rib: '#d6ab61', halo: '#e8a57a', seasonal: true },
};
