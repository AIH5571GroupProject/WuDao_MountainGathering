import { BufferGeometry, Color, Float32BufferAttribute, Vector3 } from 'three';
import { randomSource } from './model';

const ink = new Color('#27392e');
const sage = new Color('#839276');
const paper = new Color('#e0e4d2');
type V = [number, number, number];

export class KendoCloud {
  private positions: number[] = [];
  private colors: number[] = [];
  private sizes: number[] = [];
  private seeds: number[] = [];
  private bends: number[] = [];
  readonly random: () => number;

  constructor(seed: number) { this.random = randomSource(seed); }

  dot(x: number, y: number, z: number, tone: number, size: number, bend = 0) {
    const col = ink.clone().lerp(sage, Math.min(tone * 1.7, 1)).lerp(paper, Math.max(0, tone * 1.8 - .8));
    this.positions.push(x, y, z);
    this.colors.push(col.r, col.g, col.b);
    this.sizes.push(size);
    this.seeds.push(this.random());
    this.bends.push(bend);
  }

  box(center: V, width: number, height: number, depth: number, count: number, tone: number) {
    const [x, y, z] = center, r = this.random;
    for (let i = 0; i < count; i++) {
      const face = r(), a = r() - .5, b = r() - .5;
      const px = face < .65 ? x + a * width : x + (face > .82 ? .5 : -.5) * width;
      const py = face < .49 || face > .65 ? y + b * height : y + height * .5;
      const pz = face < .49 ? z + depth * .5 : z + (face < .65 ? b : a) * depth;
      this.dot(px, py, pz, tone + (face < .49 ? .16 : .02) + r() * .09, .27 + r() * .24);
    }
    for (let i = 0; i < Math.max(24, count * .65); i++) {
      const s = r(), top = i % 2 ? .5 : -.5, side = i % 4 < 2 ? .5 : -.5;
      const edge = i % 3;
      this.dot(x + (edge === 0 ? (s - .5) : side) * width,
        y + (edge === 1 ? (s - .5) : top) * height,
        z + (edge === 2 ? (s - .5) : .502) * depth,
        Math.max(.05, tone - .12), .25 + r() * .16);
    }
  }

  tube(a: V, b: V, base: number, tip: number, count: number, tone: number, size = .24) {
    const start = new Vector3(...a), end = new Vector3(...b);
    const direction = end.clone().sub(start).normalize();
    const tangent = direction.clone().cross(Math.abs(direction.y) > .8 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0)).normalize();
    const bitangent = direction.clone().cross(tangent);
    const p = new Vector3(), r = this.random;
    for (let i = 0; i < count; i++) {
      const t = r(), angle = r() * Math.PI * 2, radius = base + (tip - base) * t;
      p.lerpVectors(start, end, t).addScaledVector(tangent, radius * Math.cos(angle)).addScaledVector(bitangent, radius * Math.sin(angle));
      this.dot(p.x, p.y, p.z, tone + r() * .18, size * (.65 + .8 * r()));
    }
  }

  ellipsoid(center:V, radii:V, count:number, tone:number, size=.15) {
    for(let i=0;i<count;i++) {
      const v=this.random()*2-1,a=this.random()*Math.PI*2,r=Math.sqrt(1-v*v),u=r*Math.cos(a),w=r*Math.sin(a);
      this.dot(center[0]+u*radii[0],center[1]+v*radii[1],center[2]+w*radii[2],tone+.07*v-.06*u+this.random()*.07,size*(.75+.4*this.random()));
    }
  }

  build(density = 1) {
    const g = new BufferGeometry();
    const selected=this.seeds.map((s,i)=>s<density?i:-1).filter(i=>i>=0);
    const pick=(values:number[],stride:number)=>selected.flatMap(i=>values.slice(i*stride,(i+1)*stride));
    g.setAttribute('position', new Float32BufferAttribute(pick(this.positions,3), 3));
    g.setAttribute('color', new Float32BufferAttribute(pick(this.colors,3), 3));
    g.setAttribute('aSize', new Float32BufferAttribute(pick(this.sizes,1), 1));
    g.setAttribute('aSeed', new Float32BufferAttribute(pick(this.seeds,1), 1));
    g.setAttribute('aBend', new Float32BufferAttribute(pick(this.bends,1), 1));
    return g;
  }
}
