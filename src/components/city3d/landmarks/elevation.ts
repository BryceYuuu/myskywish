import type {DistrictModel, V} from './district-kit';

// Model.join writes consecutive triangle pairs. Work in the final site coordinates,
// after the builder has turned each house to follow its own street. Never infer new
// floor counts or move the existing footprint, arches, or the corners of a tower.
type Face = { a:number; b:number; c:number; d:number; width:number; height:number; score:number; kind:number };
const near = (a:number,b:number)=>Math.abs(a-b)<.001;
const shade=(rgb:number,t:number)=>(Math.round((rgb>>16)*t)<<16)|
  (Math.round(((rgb>>8)&255)*t)<<8)|Math.round((rgb&255)*t);

// Each opposing pair is one through-section of a moulding. The two ends
// share their vertices with the exterior, including the short drip return.
// Only the back seated inside the wall is left open.
type Section=[offset:number,projection:number,light:number][];
const coping:Section=[[-1,0,.61],[-.4,.46,.68],[-.24,.46,.57],[-.08,1,.93],[.55,1,1],[1,0,.78]];
const pressureCap:Section=[[-1,0,.64],[-.84,.68,.67],[-.62,1,1],[.62,1,.92],[.84,.68,.76],[1,0,.64]];
const rebate:Section=[[-1,0,.57],[-.71,.6,.64],[-.43,1,.88],[.43,1,1],[.71,.6,.67],[1,0,.57]];
const edge:Section=[[-1,0,.59],[-.34,1,.88],[.53,1,1],[1,0,.7]];
const stile:Section=[[-1,0,.64],[-.64,1,1],[.64,1,.91],[1,0,.64]];

function sweep(m:DistrictModel,profile:Section,color:number,depth:number,
    ends:(offset:number,projection:number)=>[V,V]){
  const a:number[]=[],b:number[]=[];
  for(const [s,d,t] of profile){
    const [p,q]=ends(s,d===0?-.001:d*depth),tint=shade(color,t);
    a.push(m.point(p,tint,0));
    b.push(m.point(q,tint,0));
  }
  m.join(b,a,false);
  // Fan from the inside corner of the rebate, so the concave return
  // cannot overlap the adjacent triangles at the end of a coping.
  for(let i=0;i<a.length;i++){
    if(i===1||i===2)continue;
    const j=(i+1)%a.length;
    m.ids.push(a[2],a[j],a[i],b[2],b[i],b[j]);
  }
}
function elevations(m:DistrictModel, dx:number,dz:number) {
  const {xyz:p,ink,ids}=m, faces:Face[]=[];
  for(let i=0;i+5<ids.length;i+=3){
    if(ids[i]!==ids[i+3] || ids[i+2]!==ids[i+4])continue;
    const kind=ink[4*ids[i]+3];
    if(![0,3,5,6,14,16,23,26].includes(kind))continue;
    let a=ids[i]*3,b=ids[i+1]*3,c=ids[i+2]*3,d=ids[i+5]*3;
    i+=3;
    // Start with the upward edge, including sweeps authored column by column.
    if(near(p[a+1],p[b+1]))[a,b,c,d]=[b,c,d,a];
    if(p[a+1]>p[b+1])[a,b,c,d]=[c,d,a,b];
    if(!near(p[a+1],p[d+1])||!near(p[b+1],p[c+1]))continue;
    const height=p[b+1]-p[a+1];
    const screen=kind===3||kind===23;
    const glazing=kind===16||kind===6;
    if(p[a+1]<-.12 || height<(screen?.15:glazing?.49:.38))continue;
    const x=p[d]-p[a],z=p[d+2]-p[a+2],width=Math.hypot(x,z);
    if(width<(screen?.117:glazing?.29:.42))continue;
    // Exclude steep roofs, twisted skins, tapering spires and overhanging decks.
    if(Math.hypot(p[c]-p[b]-x,p[c+2]-p[b+2]-z)>.09*width ||
      Math.hypot(p[b]-p[a],p[b+2]-p[a+2])>Math.min(.28*height,.23*width))continue;
    const orientation=(dx*z-dz*x)/width;
    const score=Math.sqrt(width*height)*(.94+.56*orientation)*(screen?1.7:kind===0?.56:1);
    faces.push({a,b,c,d,width,height,score,kind});
  }
  return faces.sort((a,b)=>b.score-a.score);
}

// A bevel has a bearing edge, shadow reveal, projecting nose and sloped return.
// Both ends follow the actual elevation, even on tapered or rotated walls.
export function detailElevations(m:DistrictModel, offset:V, yaw:number) {
  const [x,,z]=offset, length=Math.hypot(x,z)||1;
  const dx=(x*Math.cos(yaw)-z*Math.sin(yaw))/length;
  const dz=(z*Math.cos(yaw)+x*Math.sin(yaw))/length;
  const faces=elevations(m,dx,dz);
  const start=m.xyz.length/3, p=m.xyz;
  // Leave room for the holiday mesh in the same Uint16 index buffer.
  const budget=start>55000?800:start>34000?1120:1840;
  // Separate allowance so additional bevels never displace an existing
  // sill or mullion. Large sites keep the same vertex count.
  let reserve=start>55000?0:start>34000?224:672;
  let freeBase=budget;
  for(const {a,b,c,d,width:w,height:h,kind:k} of faces){
    if(freeBase<8)break;
    const nx=(p[d+2]-p[a+2])/w,nz=(p[a]-p[d])/w;
    const point=(u:number,v:number,out:number):V=>{
      const s=u/w,t=v/h;
      return [
        (1-s)*(p[a]+(p[b]-p[a])*t)+s*(p[d]+(p[c]-p[d])*t)+nx*out,
        p[a+1]+v,
        (1-s)*(p[a+2]+(p[b+2]-p[a+2])*t)+s*(p[d+2]+(p[c+2]-p[d+2])*t)+nz*out,
      ];
    };
    const profile=(vertical:boolean)=>{
      freeBase-=8;
      if(reserve<4)return vertical?stile:edge;
      reserve-=4;
      if(k===6||k===16)return pressureCap;
      return vertical||k===3||k===23?rebate:coping;
    };
    const course=(y:number,r:number,depth:number,color:number)=>{
      sweep(m,profile(false),color,depth,(s,o)=>[point(0,y+s*r,o),point(w,y+s*r,o)]);
    };
    const fin=(u:number,r:number,out:number,low:number,high:number,color:number)=>{
      sweep(m,profile(true),color,out,(s,o)=>[point(u+s*r,low,o),point(u+s*r,high,o)]);
    };
    if(k===3||k===23){
      // Transom, inset sash and paired jambs. Narrow panes keep a fine bronze sill.
      const r=Math.min(.022,h*.066,w*.055);
      const timber=k===23?0x875033:0x925730;
      course(h*.74,r*.66,r*1.05,timber);
      if(freeBase>=16&&w>.22){
        fin(r,r,r*1.24,0,h,timber);
        fin(w-r,r,r*1.24,0,h,timber);
      }
      if(w>.48&&freeBase>=8)course(h*.09,r,r*1.54,0xd5a467);
    }else if(k===16||k===6){
      // Projecting caps and vertical pressure plates break up the sky reflection.
      const r=Math.min(.064,w*.063,h*.048);
      course(h-r*1.06,r,r*1.42,0xacc1c8);
      const count=Math.min(8,Math.floor(w/1.08),Math.floor(freeBase/8));
      for(let j=0;j<count;j++)fin(w*(j+.5)/count,r*.47,r*1.32,0,h-2.06*r,0x8397a5);
      const belts=Math.min(5,Math.floor(h/3.25));
      if(freeBase>=belts*8)for(let j=1;j<=belts;j++)course(h*j/(belts+1),r*.77,r,0x536375);
    }else{
      const color=m.ink[a/3*4+1]<96?0xc79664:0xe4d2ae;
      const r=Math.min(.073,h*.069,w*.075);
      course(h-1.1*r,r,r*1.37,color);
      if(h>.89&&freeBase>=8)course(h-r*2.83,r*.39,r*.71,0x87654c);
      if(w>1.15&&h>.75&&freeBase>=24){
        course(r*1.21,r,r*.81,0x998875);
        for(const u of [r,w-r])fin(u,r*.87,r*.56,2.21*r,h-3.22*r,color);
      }
    }
  }
  return m.xyz.length/3-start;
}
