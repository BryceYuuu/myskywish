// One periodic, single-channel density field for both sky renderers. No image
// downloads, city-specific allocations or per-frame CPU noise generation.
export const SKY_FIELD_SIZE = 256;
let field: Uint8Array<ArrayBuffer> | undefined;

export function skyField() {
  if (field) return field;
  const n = SKY_FIELD_SIZE;
  const sum = new Float32Array(n*n);
  let seed = 9173;
  for (let cells=8, gain=1; cells<=n; cells*=2, gain*=.56) {
    const lattice = new Float32Array(cells*cells);
    for (let i=0; i<lattice.length; i++) {
      seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
      lattice[i] = seed/4294967296 - .5;
    }
    const mask=cells-1;
    const weights=new Float32Array(n);
    for(let i=0;i<n;i++){
      const f=(i*cells/n)%1;
      weights[i]=f*f*(3-2*f);
    }
    for (let y=0;y<n;y++) {
      const row=Math.floor(y*cells/n);
      const a=row*cells, b=((row+1)&mask)*cells;
      for(let x=0;x<n;x++){
        const l=Math.floor(x*cells/n), r=(l+1)&mask;
        const top=lattice[a+l]+(lattice[a+r]-lattice[a+l])*weights[x];
        const bottom=lattice[b+l]+(lattice[b+r]-lattice[b+l])*weights[x];
        sum[y*n+x]+=gain*(top+(bottom-top)*weights[y]);
      }
    }
  }
  field=new Uint8Array(n*n);
  for(let i=0;i<field.length;i++) field[i]=Math.max(0,Math.min(255,Math.round(128+sum[i]*152)));
  return field;
}
