/**
 * node --import tsx scripts/bake-qingjiangpu-glyphs.ts /path/to/LiyuShoushu.ttf
 * Build-time tool only, using @napi-rs/canvas as in bake-district-surfaces.ts.
 * Source https://github.com/InkPantherType/LiyuShoushu/releases/tag/v0.107
 * License and attribution in public/assets/city3d/qingjiangpu-OFL.txt.
 */
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {readFileSync,writeFileSync} from 'node:fs';

const {GlobalFonts,convertSVGTextToPath,Path2D}=createRequire(import.meta.url)('@napi-rs/canvas');
const font=readFileSync(process.argv[2]);
if(createHash('sha256').update(font).digest('hex')!=='16554439b7e95da1fc354ed7b2c1551e83e942c3c5afb2a2e883761c6037dc22')
  throw new Error('Expected LiyuShoushu.ttf v0.107');
GlobalFonts.register(font,'Qingjiangpu');
const paths:Record<string,string>={};
for(const letter of '清江浦楼'){
  const svg=convertSVGTextToPath(
    '<svg width="1000" height="1000" xmlns="http://www.w3.org/2000/svg">'+
    '<text x="0" y="855" font-family="Qingjiangpu" font-size="1000">'+letter+'</text></svg>',
  ).toString();
  const d=svg.match(/ d="([^"]+)"/)?.[1];
  if(!d || !/^[MQLZ0-9. -]+$/.test(d))throw new Error('Unexpected glyph '+letter);
  const [left,top,right,bottom]=new Path2D(d).computeTightBounds();
  // Preserve the original aspect ratio and optically centre each outline.
  const origin=[(left+right)/2,(top+bottom)/2];
  let i=0;
  paths[letter]=d.replace(/-?[\d.]+/g,(n:string)=>String(Math.round(500+Number(n)-origin[i++%2])));
}
writeFileSync('src/components/city3d/landmarks/qingjiangpu-glyphs.json',JSON.stringify(paths,null,2)+'\n');
