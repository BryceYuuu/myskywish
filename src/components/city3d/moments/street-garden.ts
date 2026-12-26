import type {DistrictModel as M,V} from '../landmarks/district-kit';

// Five vertices per blade. The raised midrib catches sky light differently
// on either side. The two wind materials are anchored below the pot's lip.
export function blade(m:M,start:V,a:number,length:number,rise:number,w:number,c:number){
  const [x,y,z]=start,s=Math.sin(a),b=Math.cos(a);
  const vertex=(u:number,v:number,h:number)=>m.point([x+s*u+b*v,y+h,z+b*u-s*v],c,23);
  const root=vertex(0,0,0),l=vertex(length*.44,-w,rise*.64),r=vertex(length*.53,w,rise*.7);
  const ridge=vertex(length*.58,0,rise*.57+w*.96),tip=vertex(length,0,rise);
  m.ids.push(root,l,ridge,root,ridge,r,l,tip,ridge,ridge,tip,r);
}
export function flower(m:M,x:number,y:number,z:number,r:number,c:number,angle:number){
  // A cupped edge, alternately projecting and notched, around a warm centre.
  const middle=m.point([x,y,z],0xffba53,24);
  for(let i=0;i<10;i++){
    const a=angle+i*Math.PI/5;
    const d=i%2?r*.48:r;
    m.point([x+Math.cos(a)*d,y+(.4-.45*Math.sin(a))*d,z+Math.sin(a)*d],c,24);
    m.ids.push(middle,middle+i+1,middle+(i+1)%10+1);
  }
}
export function spray(m:M,x:number,z:number,c:number,h:number,accent:number,count:number,bamboo=false){
  for(let i=0;i<count;i++){
    const a=i*2.4+x*.8,dx=Math.sin(a),dz=Math.cos(a);
    const radius=.058+.059*Math.sin(i*1.71)**2;
    const y=Math.max(.176,h*(.82+.17*Math.cos(i*3.9)));
    const top:V=[x+dx*radius,y,z+dz*radius];
    const green=i%2?0x3a7352:0x688947;
    m.beam([x,.115,z],top,bamboo?.006:.004,green,23,.0028);
    for(const sign of [-1,1]){
      const k=sign>0?.48:.73;
      blade(m,[x+dx*radius*k,.115+(y-.115)*k,z+dz*radius*k],a+sign*1.36,
        bamboo?.139:.085,bamboo?.037*sign:.043,bamboo?.018:.027,sign>0?green:0x719858);
    }
    if(bamboo)blade(m,top,a,.084,.074,.017,c);
    else flower(m,...top,.032+.01*(i%2),i%3?c:accent,a);
  }
}


// Mark only the attachment row as rigid. A palm's leaves hang from
// a high crown, so the potted plant height mask cannot anchor them.
export function frond(m:M,rows:V[][],c:number){
  const start=m.ink.length;
  m.surface(rows,c,30,false);
  for(let i=0;i<rows[0].length;i++)m.ink[start+i*4+3]=29;
}
