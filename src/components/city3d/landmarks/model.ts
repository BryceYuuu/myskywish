import * as THREE from 'three';
export type V = [number,number,number];
const tau=2*Math.PI;
type Ring = [y: number, radius: number, upturn?: number];
// One indexed mesh per site. RGB and the material selector share a four-byte attribute.
// Flat normals come from screen derivatives so adjacent facets can reuse corner vertices.
export class Model {
  xyz: number[] = [];
  ink: number[] = [];
  ids: number[] = [];
  point([x,y,z]: V, color: number, kind: number) {
    this.xyz.push(x,y,z);
    this.ink.push(color >> 16, (color >> 8) & 255, color & 255, kind);
    return this.xyz.length / 3 - 1;
  }
  join(a: number[], b: number[], wrap = true) {
    for (let i = 0; i < a.length - (wrap ? 0 : 1); i++) {
      const j = (i + 1) % a.length;
      this.ids.push(a[i], b[i], b[j], a[i], b[j], a[j]);
    }
  }
  surface(rows: V[][], color: number, kind = 0, wrap = true) {
    let prev: number[] | undefined;
    for (const row of rows) {
      const next = row.map(p => this.point(p, color, kind));
      if (prev) this.join(prev, next, wrap);
      prev = next;
    }
  }
  // Octagonal sections interpolate between corners. The tile hips turn up at the tips.
  lathe(x: number, z: number, rings: Ring[], color: number, kind = 0, sides = 8, subdivisions = 1) {
    this.surface(rings.map(([y, r, kick = 0]) => Array.from({length: sides * subdivisions}, (_, i): V => {
      const t = (i % subdivisions) / subdivisions;
      const a = tau * (Math.floor(i / subdivisions) + .5) / sides, b = a + tau / sides;
      return [x + r * ((1-t)*Math.cos(a) + t*Math.cos(b)), y + kick * Math.pow(2*t-1, 4),
        z + r * ((1-t)*Math.sin(a) + t*Math.sin(b))];
    })), color, kind);
  }
  beam(a: V, b: V, radius: number, color: number, kind = 0, end = radius) {
    const axis = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).normalize();
    const u = new THREE.Vector3(Math.abs(axis.y) > .9 ? 1 : 0, Math.abs(axis.y) > .9 ? 0 : 1, 0).cross(axis).normalize();
    const v = axis.clone().cross(u);
    const row = (p: V, r: number) => [-1,1,1,-1].map((s,i): V =>
      new THREE.Vector3(...p).addScaledVector(u,s*r).addScaledVector(v,i<2?-r:r).toArray());
    this.surface([row(a,radius),row(b,end)],color,kind);
  }
  orb(x: number, y: number, z: number, r: number, h: number, color: number, kind = 0, sides = 6, steps = 4) {
    this.lathe(x,z,Array.from({length:steps+1}, (_,i): Ring => {
      const a = Math.PI*i/steps;
      return [y-h*Math.cos(a),r*Math.sin(a)];
    }),color,kind,sides);
  }
  finish() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.xyz,3));
    g.setAttribute('ink',new THREE.Uint8BufferAttribute(this.ink,4));
    g.setIndex(this.ids);
    g.computeBoundingSphere();
    return g;
  }
}

