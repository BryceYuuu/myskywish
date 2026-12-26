// Editorial language of the original letter, independent of the visitor's locale.
// Cities in multilingual countries may override the default. Never choose by array position.
const byCountry: Readonly<Record<string,string>> = {
  ae:'ar', ar:'es', at:'de', au:'en', be:'fr', br:'pt-BR', ca:'en', ch:'de-CH',
  cl:'es', cn:'zh-CN', co:'es', cu:'es', cz:'cs', de:'de', dk:'da', eg:'ar',
  es:'es', fi:'fi', fr:'fr', gb:'en', gh:'en', gr:'el', hk:'zh-TW', hu:'hu',
  id:'id', ie:'en', in:'hi', is:'is', it:'it', jp:'ja', ke:'sw', kh:'km', kr:'ko',
  kz:'kk', lk:'si', ma:'ar', mm:'my', mn:'mn', mo:'zh-TW', mv:'dv', mx:'es',
  my:'ms', ng:'en', nl:'nl', no:'nb', np:'ne', nz:'en', pe:'es', ph:'fil',
  pl:'pl', pt:'pt-PT', qa:'ar', ru:'ru', se:'sv', sg:'en', th:'th', tr:'tr',
  tw:'zh-TW', us:'en', uz:'uz', vn:'vi', za:'en',
};
const exceptions: Readonly<Record<string,string>> = {
  'ca-montreal':'fr', 'es-barcelona':'ca', 'in-mumbai':'mr',
};

export function cityLanguage(city: string) {
  return exceptions[city] ?? byCountry[city.split('-')[0]];
}
