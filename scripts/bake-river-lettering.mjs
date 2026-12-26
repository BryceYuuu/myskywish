/** Bake Ma Shan Zheng outlines into flat inlaid gold. No runtime font request.
 * Source https://github.com/google/fonts/tree/main/ofl/mashanzheng
 * OFL notice in src/components/fonts/MaShanZheng-OFL.txt.
 * NODE_PATH=<build tools>/node_modules node scripts/bake-river-lettering.mjs MaShanZheng-Regular.ttf
 * Uses opentype.js 1.3.4 at build time.
 */
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { ShapePath, ShapeUtils, Vector2 } from 'three';
const font=createRequire(import.meta.url)('opentype.js').loadSync(process.argv[2]);
if(!font.names.fullName.en.includes('Ma Shan Zheng'))throw Error('Expected Ma Shan Zheng');

const letters={};
const waterside=process.argv.includes('--waterside');
for(const char of (waterside?'东关街清名桥仓':'秦淮文德桥茶')){
  const path=font.charToGlyph(char).getPath(0,0,1000);
  const {x1,x2,y1,y2}=path.getBoundingBox();
  const x=t=>Math.round(t-(x1+x2)/2),y=t=>Math.round((y1+y2)/2-t);
  const s=new ShapePath();
  for(const c of path.commands){
    if(c.type==='M')s.moveTo(x(c.x),y(c.y));
    if(c.type==='L')s.lineTo(x(c.x),y(c.y));
    if(c.type==='Q')s.quadraticCurveTo(x(c.x1),y(c.y1),x(c.x),y(c.y));
    if(c.type==='Z')s.currentPath.closePath();
  }
  // Curves are seen at a few dozen pixels. Keep corners and remove samples
  // within 2/1000 em of the straight line between the two neighbouring points.
  function simplify(contour){
    const points=contour.map(v=>new Vector2(Math.round(v.x),Math.round(v.y)));
    if(points[0].equals(points.at(-1)))points.pop();
    for(let i=points.length-1;i>=0 && points.length>3;i--){
      const a=points[(i+1)%points.length],b=points[i],c=points[(i-1+points.length)%points.length];
      const ac=c.clone().sub(a),ab=b.clone().sub(a);
      if(Math.abs(ab.cross(ac))<2*ac.length() && ab.dot(ac)>=0 && ab.dot(ac)<=ac.lengthSq())points.splice(i,1);
    }
    return points;
  }
  const xy=[],indices=[];
  for(const shape of s.toShapes()){
    const {shape:outline,holes}=shape.extractPoints(2);
    const outer=simplify(outline),inner=holes.map(simplify);
    const faces=ShapeUtils.triangulateShape(outer,inner);
    for(const face of faces)for(const i of face)indices.push(i+xy.length/2);
    for(const p of [outer,...inner].flat())xy.push(p.x,p.y);
  }
  if(!indices.length || indices.some(i=>i>=xy.length/2))throw Error(char);
  letters[char]={xy,indices};
  console.log(char,xy.length/2,indices.length/3);
}
writeFileSync(waterside?'src/components/city3d/landmarks/waterside/glyphs.json':'src/components/city3d/nanjing/letters.json',JSON.stringify(letters)+'\n');
