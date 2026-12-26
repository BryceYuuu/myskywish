import * as THREE from 'three';

export type Species = 'broadleaf' | 'willow' | 'blossom' | 'forest' | 'park';

function randomSequence(seed: number) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}

// One R8 atlas for the entire scene. Black is open space, lighter values
// describe both the silhouette and the amount of light reaching a leaf.
export function foliageAtlas() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const random = randomSequence(8734);
  function leaf(x:number, y:number, angle:number, length:number, width:number, light:number) {
    ctx.fillStyle = `rgb(${Math.floor(light * 255)},0,0)`;
    ctx.beginPath();
    ctx.ellipse(x, y, length, width, angle, 0, Math.PI*2);
    ctx.fill();
  }
  function twig(x:number, y:number, dx:number, dy:number, width:number) {
    ctx.strokeStyle = '#620000';
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x,y);
    ctx.lineTo(x+dx,y+dy);
    ctx.stroke();
  }
  for (let tile=0; tile<4; tile++) {
    ctx.save();
    ctx.translate((tile%2)*256, tile<2 ? 0 : 256);
    ctx.beginPath();
    ctx.rect(3,3,250,250);
    ctx.clip();
    if (tile<2) {
      // Radial sprays, with small illuminated leaflets at their outer ends.
      for (let j=0;j<34;j++) {
        const a=j*2.4+random()*.46;
        const r=(.46+.54*random())*104;
        const dx=r*Math.cos(a), dy=r*Math.sin(a);
        twig(128,137,dx,dy,1.65);
        const light=.36+.28*random();
        for (let i=0;i<23;i++) {
          const t=.24+.78*random(), side=(random()-.5)*42;
          const x=128+t*dx-side*Math.sin(a), y=137+t*dy+side*Math.cos(a);
          const size=(5+random()*7)*(tile ? .81 : 1);
          leaf(x,y,a+side*.07,size,size*(.32+.42*random()),light+.19*t+random()*.16);
        }
      }
    } else {
      // Crooked pendulous shoots, each carrying alternating lanceolate leaves.
      for (let j=0;j<12;j++) {
        const spread=(j/11-.5)*196;
        const length=114+random()*122-.42*Math.abs(spread);
        const phase=random()*6.28;
        let x=128+spread*.26, y=4;
        for (let i=1;i<=26;i++) {
          const t=i/26;
          const px=128+spread*(.26+.72*(1-Math.exp(-7*t)))+7*Math.sin(phase+t*6);
          const py=4+t*length;
          twig(x,y,px-x,py-y,1.9-t);
          const a=Math.PI*.5+(i%2?1:-1)*(.48+random()*.68);
          const size=5+random()*6;
          leaf(px+Math.cos(a)*size*.75,py+Math.sin(a)*size*.75,a,size,1.34+random()*1.17,.39+.56*random());
          x=px; y=py;
        }
      }
    }
    ctx.restore();
  }
  const pixels=ctx.getImageData(0,0,512,512).data;
  const shades=new Uint8Array(512*512);
  for(let i=0;i<shades.length;i++) shades[i]=pixels[4*i]*pixels[4*i+3]/255;
  const map=new THREE.DataTexture(shades,512,512,THREE.RedFormat);
  map.generateMipmaps=true;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.magFilter=THREE.LinearFilter;
  map.needsUpdate=true;
  return map;
}

const V = THREE.Vector3;
const up = new V(0,1,0);
function radial(angle:number, r:number, y=0) {
  return new V(Math.cos(angle)*r,y,Math.sin(angle)*r);
}

// All trees of one species share a single indexed mesh. Only the centre
// and radius vary in the instance buffer. The root lies at local y = -1.
export function treeGeometry(locations:Float32Array, species:Species) {
  const random=randomSequence(643);
  const largeGrove=species==='broadleaf' && locations.length>300*4;
  const pos:number[]=[], normals:number[]=[], detail:number[]=[], indices:number[]=[];
  function vertex(p:THREE.Vector3, n:THREE.Vector3, u:number, v:number, flex:number) {
    pos.push(p.x,p.y,p.z);
    normals.push(n.x,n.y,n.z);
    detail.push(u,v,flex);
  }
  function connect(a:number,b:number,c:number,d:number) {
    indices.push(a,b,c,b,d,c);
  }
  // Taper along a polyline. Negative U separates wood from foliage.
  function limb(points:THREE.Vector3[], radii:number[], sides=4) {
    const axis=points.at(-1)!.clone().sub(points[0]).normalize();
    const cross=axis.clone().cross(Math.abs(axis.y)>.93?new V(1,0,0):up).normalize();
    const side=axis.clone().cross(cross);
    points.forEach((point,i)=>{
      const start=pos.length/3;
      for(let j=0;j<sides;j++) {
        const a=j*Math.PI*2/sides;
        const n=cross.clone().multiplyScalar(Math.cos(a)).addScaledVector(side,Math.sin(a));
        vertex(point.clone().addScaledVector(n,radii[i]),n,-1,0,0);
        const k=(j+1)%sides;
        if(i) connect(start+j-sides,start+k-sides,start+j,start+k);
      }
    });
  }
  // Fixed, oblique sprays give the crown volume even when viewed from overhead.
  function spray(center:THREE.Vector3, a:number, tilt:number, size:number) {
    const across=radial(a,size);
    const high=radial(a+Math.PI/2,size*Math.sin(tilt),size*Math.cos(tilt));
    const start=pos.length/3, tile=Math.floor(random()*2);
    for(const y of [1,-1]) for(const x of [-1,1]) {
      const edge=across.clone().multiplyScalar(x).addScaledVector(high,y);
      const p=center.clone().add(edge);
      // Light a bough as a volume, not four separate corners of a card.
      const n=p.clone().addScaledVector(edge,-.26);
      n.y+=.12;
      n.normalize();
      vertex(p,n,(tile+(x+1)/2)*.5,(1-y)*.25,.13);
    }
    if(species==='forest'||species==='park'||largeGrove) {
      connect(start,start+1,start+2,start+3);
    } else {
      // Lift the centre of each spray to avoid straight edges in grazing views.
      const middle=center.clone().addScaledVector(center.clone().normalize(),size*.35);
      vertex(middle,middle.clone().normalize(),tile*.5+.25,.25,.08);
      indices.push(start,start+1,start+4, start+1,start+3,start+4,
        start+3,start+2,start+4, start+2,start,start+4);
    }
  }
  function cascade(tip:THREE.Vector3,a:number) {
    const length=.68+random()*1.06, width=.16+.19*random();
    const tile=Math.floor(random()*2), twist=random()*1.8-.9;
    const offset=.14+.28*random();
    for (let i=0;i<=4;i++){
      const t=i*.25, start=pos.length/3;
      const center=tip.clone().add(radial(a,offset*(1-Math.exp(-6*t)),.08*Math.sin(t*5)-length*t));
      const across=radial(a+Math.PI*.5+twist+t*.72,width);
      for (const sign of [-1,1]){
        const p=center.clone().addScaledVector(across,sign);
        const n=p.clone().addScaledVector(across,sign);
        n.y=.6-t;
        vertex(p,n.normalize(),(tile+(sign+1)/2)*.5,.5+t*.5,t*t);
      }
      if(i)connect(start-2,start-1,start,start+1);
    }
  }

  if(species==='forest'){
    // The lake hills contain tens of thousands of trees.
    for(let j=0;j<4;j++){
      const a=j*2.4;
      spray(radial(a,.14,.12*j),a,j===3?1.38:.35*j,1.13-.047*j);
    }
  } else if(species==='park'){
    // Keep the parks light even at the city-wide limit of 950 trees.
    limb([new V(0,-1.06,0),new V(.08,.46,0)],[.11,.025],4);
    for(let j=0;j<8;j++){
      const a=2.4*j;
      spray(radial(a,.34,.04+.072*j),a,.23*(j%6),.8);
    }
  } else {
    const willow=species==='willow';
    const trunk=[new V(0,-1.06,0),new V(.054,-.73,.025),new V(-.025,-.38,.04),
      new V(-.12,.02,-.04),new V(-.09,.33,-.085),new V(.04,.66,0)];
    limb(trunk,[.139,.09,.078,.065,.045,.016],largeGrove?4:7);
    const arms=largeGrove?7:12;
    for(let i=0;i<arms;i++) {
      const a=i*2.4+.33*random(), t=i/(arms-1);
      const radius=(.57+random()*.26)*(1-.81*t*t);
      const base=trunk[2+Math.floor(t*2.98)];
      const tip=radial(a,radius,(willow ? .42 : .07)+t*(willow ? .59 : .79)+.17*random());
      const fork=base.clone().lerp(tip,.54).add(radial(a+.84,.114,willow ? .18 : -.06));
      if(largeGrove) limb([base,tip],[.048,.009],3);
      else limb([base,fork,tip],[.047,.029,.009]);
      const second=tip.clone().add(radial(a+1.82,.28,-.13));
      if(!largeGrove) limb([fork,second],[.023,.007],3);
      const size=willow ? .39 : largeGrove ? .62 : .52;
      spray(tip,a,.04,size);
      spray(second,a+1.58,-.41,size*.92);
      spray(tip.clone().lerp(second,.3),a+.63,1.35,size*1.18);
      if(willow){
        for(let j=0;j<4;j++)cascade(tip.clone().lerp(second,j/3),a+random()*1.68-.84);
      } else {
        spray(fork,a-.95,.74,size*.98);
      }
    }
  }
  const geometry=new THREE.InstancedBufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  geometry.setAttribute('leaf',new THREE.Float32BufferAttribute(detail,3));
  geometry.setAttribute('crown',new THREE.InstancedBufferAttribute(locations,4));
  geometry.setIndex(indices);
  geometry.instanceCount=locations.length/4;
  return geometry;
}
