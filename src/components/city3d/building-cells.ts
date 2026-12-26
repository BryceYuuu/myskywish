import { Box3, Frustum, Matrix4, Sphere, type BufferGeometry, type Camera, type Vector2 } from 'three';
import { districtOpening, districts } from './districts';
import { westLakeView } from './hangzhou-views';

// Index offsets and a conservative local bounding box. A 16x16 grid is fine
// enough for the narrow portrait lens, without a mesh or a draw per cell.
const stride = 7;
const groups = 4;

class Block {
  readonly indices: number[] = [];
  left=Infinity; right=-Infinity; back=Infinity; front=-Infinity; low=Infinity; high=-Infinity;
}

/** The worker buckets the indices while extruding. Each existing fog prefix
 * remains complete. Tall walls retain their source order in every band for
 * the capped river reflection pass. The vertex buffers never move. */
export class BuildingCells {
  private readonly bands: Block[][];
  private readonly scale: number;

  constructor(bands: number, radius: number) {
    this.bands = Array.from({length: bands}, () => []);
    this.scale = 8 / radius;
  }

  indices(band: number, ring: readonly Vector2[], base: number, top: number, height: number) {
    const x=Math.min(15,Math.max(0,Math.floor(8+ring[0].x*this.scale)));
    const z=Math.min(15,Math.max(0,Math.floor(8+ring[0].y*this.scale)));
    const slot=height>=48 ? 0 : 1+x+z*16;
    const b=this.bands[band][slot] ??= new Block();
    b.low=Math.min(b.low,base); b.high=Math.max(b.high,top);
    for(const p of ring){
      b.left=Math.min(b.left,p.x); b.right=Math.max(b.right,p.x);
      b.back=Math.min(b.back,p.y); b.front=Math.max(b.front,p.y);
    }
    return b.indices;
  }

  pack(rangeEnds: Uint32Array, cityId?: string) {
    // The most common portrait view sees a narrow slice of each ring. Keep
    // those indices contiguous across adjacent rings. This only affects the
    // packing order; culling always uses the actual camera and complete box.
    const site = districts[cityId ?? ''];
    const shot = site ? districtOpening(site, .46) : cityId==='cn-hangzhou' ? westLakeView(.46) : null;
    const [x,,z] = shot?.target ?? [0,0,0], [px,,pz] = shot?.position ?? [0,0,1];
    const distance = (b: Block) =>
      Math.abs((b.left+b.right-2*x)*(pz-z)-(b.front+b.back-2*z)*(px-x));
    let length=0, count=0;
    for(const band of this.bands)for(const b of band)if(b?.indices.length){
      length+=b.indices.length; count++;
    }
    const index=new Uint32Array(length),cells=new Float32Array(count*stride);
    let offset=0, k=0;
    this.bands.forEach((band,i)=>{
      const ordered=band.filter(b=>b.indices.length);
      ordered.sort(i%2 ? (a,b)=>distance(b)-distance(a) : (a,b)=>distance(a)-distance(b));
      for(const b of ordered){
        index.set(b.indices,offset);
        offset+=b.indices.length;
        // Use the same precision as the position attributes.
        cells[k++]=offset;
        cells[k++]=b.left; cells[k++]=b.low; cells[k++]=b.back;
        cells[k++]=b.right; cells[k++]=b.high; cells[k++]=b.front;
      }
      rangeEnds[i]=offset;
    });
    return {cells,index};
  }
}

export function attachCells(g: BufferGeometry, cells: Float32Array) {
  g.userData.cells=cells;
  for(let i=0;i<groups;i++)g.addGroup(0,i===0 ? g.index!.count : 0,0);
  // Reuse the worker's exact bounds instead of scanning up to a million
  // vertices twice on the main thread. Keep the same depth sort centre.
  const extent=new Box3();
  for(let k=0;k<cells.length;k+=stride){
    extent.min.min(bounds.min.fromArray(cells,k+1));
    extent.max.max(bounds.max.fromArray(cells,k+4));
  }
  g.boundingSphere=extent.getBoundingSphere(new Sphere());
}

const bounds=new Box3(), planes=new Frustum(), clip=new Matrix4();
const starts=new Uint32Array(groups-1), sizes=new Uint32Array(groups-1);

/** Keep at most three interior gaps. A smaller gap costs only extra geometry
 * outside the view, never a missing facade. No per-frame allocation, index
 * rewrite or additional GPU buffers. Shadow cameras use the full prefix. */
export function updateBuildingGroups(g: BufferGeometry, camera: Camera | null, end: number) {
  const cells:Float32Array=g.userData.cells;
  let first=-1,last=0,gaps=0;
  if(camera){
    clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    planes.setFromProjectionMatrix(clip);
    for(let k=0,start=0; k<cells.length&&start<end; start=cells[k],k+=stride){
      bounds.min.fromArray(cells,k+1);
      bounds.max.fromArray(cells,k+4);
      bounds.expandByScalar(.05); // Safety margin for GPU rounding at grazing angles.
      if(!planes.intersectsBox(bounds))continue;
      if(first<0)first=start;
      else if(start>last){
        const size=start-last;
        let at=gaps;
        if(gaps===sizes.length){
          at=0;
          for(let i=1;i<gaps;i++)if(sizes[i]<sizes[at])at=i;
        }
        if(at===gaps||size>sizes[at]){
          if(at===gaps)gaps++;
          // Gaps arrive in order; keep them ordered after replacing one.
          for(let i=at;i<gaps-1;i++){starts[i]=starts[i+1];sizes[i]=sizes[i+1]}
          starts[gaps-1]=last; sizes[gaps-1]=size;
        }
      }
      last=cells[k];
    }
  } else {first=0;last=end}
  let cursor=Math.max(0,first);
  for(let i=0;i<g.groups.length;i++){
    const group=g.groups[i];
    group.start=cursor;
    group.count=(i<gaps ? starts[i] : last)-cursor;
    cursor=i<gaps ? starts[i]+sizes[i] : last;
  }
}
