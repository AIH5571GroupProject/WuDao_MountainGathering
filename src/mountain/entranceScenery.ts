import { BufferGeometry, Color, Float32BufferAttribute, Points, ShaderMaterial, type FogExp2, type Vector3 } from 'three';
import { smoothstep } from './model';
import { creekCenter, creekWidth, entranceGround, meadowEdge, summitGrassHeight } from './entranceLandscape';

const vertex = /* glsl */ `
  attribute vec2 aSizeSeed;
  uniform float uTime;
  uniform float uPixelScale;
  uniform float uDrift;
  varying vec3 vTint;
  varying float vDepth;
  varying float vBreath;
  void main() {
    float seed = aSizeSeed.y;
    vec3 point = position;
    float phase = uTime * .82 + dot(point, vec3(.34, .14, .23)) + seed * 4.0;
    float breath = sin(phase);
    point.x += uDrift * sin(phase * .81);
    point.y += uDrift * (.6 * breath + .2 * cos(phase * .57));
    point.z += uDrift * .72 * cos(phase);
    vec4 view = modelViewMatrix * vec4(point, 1.0);
    vTint = color;
    vDepth = -view.z;
    vBreath = .98 + .02 * breath;
    gl_Position = projectionMatrix * view;
    gl_PointSize = clamp(aSizeSeed.x * (1.0 + breath * .045) * uPixelScale / max(vDepth, .1), 1.0, 128.0);
  }
`;

const fragment = /* glsl */ `
  uniform vec3 uFogColor;
  uniform float uFogDensity;
  uniform float uOpacity;
  uniform float uLight;
  uniform float uDepthFade;
  varying vec3 vTint;
  varying float vDepth;
  varying float vBreath;
  void main() {
    float radius = length(gl_PointCoord - .5);
    float edge = 1.0 - smoothstep(.45, .5, radius);
    if (edge <= 0.0) discard;
    float depth = vDepth * uFogDensity;
    float haze = (1.0 - exp(-depth * depth)) * uDepthFade;
    float nearFade = smoothstep(.38, 1.18, vDepth);
    vec3 tint = mix(vTint * uLight, uFogColor, haze);
    gl_FragColor = vec4(tint, edge * uOpacity * vBreath * nearFade);
    #include <colorspace_fragment>
  }
`;

type Range = (min: number, max: number) => number;
function seededRange(seed: number): Range {
  return (min, max) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return min + (max - min) * seed / 4294967296;
  };
}

const palette = (hex: string[]) => hex.map(value => new Color(value));
const canopyColors = palette(['#454F38', '#566447', '#657352', '#788467', '#899476']);
const bambooColors = palette(['#C1C3A8', '#ACB09A', '#979C86', '#7C846F']);
const mossColors = palette(['#59634A', '#6B7551', '#7B845A', '#8D956B', '#A3A97D']);
const creekColors = palette(['#526660', '#627971', '#748A80', '#8D9D90', '#ABB7A5']);
const grassColors = palette(['#869267', '#9BA575', '#B0B584', '#C4C898', '#DBD9A8']);
const sunlitGrass = palette(['#CBC89C', '#DFD7AC', '#E7DCAC', '#EEE4B9']);
const woodColors = palette(['#817660', '#9B8B70', '#AF9E7F']);
const treeColors = palette(['#829065', '#98A477', '#ACB685', '#C7CD9D', '#E0DDB0']);
const terracotta = new Color('#BEAA83');
const gold = new Color('#E9CF91');
const pick = (colors: Color[], random: Range) => colors[Math.floor(random(0, colors.length))];

class PointField {
  private readonly positions: number[] = [];
  private readonly tints: number[] = [];
  private readonly styles: number[] = [];

  add(x: number, y: number, z: number, size: number, seed: number, color: Color) {
    this.positions.push(x, y, z);
    this.tints.push(color.r, color.g, color.b);
    this.styles.push(size, seed);
  }

  build(fog: FogExp2, drift: number, depthFade = 1) {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('color', new Float32BufferAttribute(this.tints, 3));
    geometry.setAttribute('aSizeSeed', new Float32BufferAttribute(this.styles, 2));
    const material = new ShaderMaterial({
      vertexShader: vertex, fragmentShader: fragment, vertexColors: true, transparent: true, depthWrite: false,
      uniforms: {
        uTime: { value: 0 }, uPixelScale: { value: 1 }, uDrift: { value: drift }, uDepthFade: { value: depthFade },
        uFogColor: { value: fog.color }, uFogDensity: { value: fog.density }, uOpacity: { value: .97 },
        uLight: { value: 1 },
      },
    });
    const points = new Points(geometry, material);
    points.frustumCulled = false;
    return points;
  }
}

function forestCanopy(fog: FogExp2) {
  const random = seededRange(9917);
  const leaves = new PointField();
  // Crowns occupy a volume overhead. The low edge stays above the silver trunks and the creek.
  for (let i = 0; i < 300; i++) {
    const z = random(-71, 20), x = random(-24, 24);
    const y = entranceGround(x, z) + random(4.3, 10.4);
    const radius = random(1.1, 3.2);
    for (let dab = 0; dab < 91; dab++) {
      const angle = random(0, Math.PI * 2), span = Math.sqrt(random(0, 1)) * radius;
      const size = .20 + random(0, 1) ** 1.7 * 1.04;
      leaves.add(x + Math.cos(angle) * span, y + Math.sin(angle) * span * .48 + random(-.3, .35),
        z + random(-1.5, 1.5), size, random(0, 1), pick(canopyColors, random));
    }
  }
  return leaves.build(fog, .10, .68);
}

function bambooStands(fog: FogExp2) {
  const random = seededRange(7913);
  const stems = new PointField();
  for (let i = 0; i < 182; i++) {
    const side = i % 2 ? 1 : -1;
    const z = random(-70, 15);
    const x = side * (2.15 + random(0, 1) ** 1.6 * 19);
    const ground = entranceGround(x, z) - .18;
    const height = random(6.5, 13.5), lean = random(-1.1, 1.25);
    const width = random(.12, .43);
    const dots = Math.ceil(height / (width * .25 + .037));
    const internode = random(.68, 1.08);
    const tone = Math.floor(random(0, bambooColors.length - 1));
    for (let dot = 0; dot < dots; dot++) {
      const t = dot / dots;
      const taper = width * (1 - t * .53);
      const ring = (height * t) % internode < .095;
      for (let lane = -1; lane <= 1; lane++) {
        const colorIndex = ring ? tone - 1 : tone + (lane === 1 ? 1 : 0) + Number(random(0, 1) > .94);
        stems.add(x + lean * t + taper * (lane * .26 + random(-.11, .11)),
          ground + t * height + random(-.14, .14) * taper, z + t * .36,
          taper * random(.47, .78), random(0, 1), bambooColors[Math.max(0, Math.min(3, colorIndex))]);
      }
    }
  }
  return stems.build(fog, .038, .93);
}

function entranceFloor(fog: FogExp2) {
  const random = seededRange(83093), groundPoints = new PointField(), stream = new PointField();
  for (let i = 0; i < 40500; i++) {
    const z = random(-88, 21), side = i % 2 ? 1 : -1;
    const x = creekCenter(z) + side * (creekWidth(z) + .08 + random(0, 1) ** 1.42 * 32);
    const ground = summitGrassHeight(x, z);
    const mound = Math.cos(z * .44 + x * .88) * Math.sin(x * .60 - z * .35) * .38;
    const y = ground + mound + random(-.68, .77) * random(.25, 1);
    const color = mossColors[Math.floor(random(0, 4) + (mound > .09 ? 1 : 0))];
    const size = .20 + random(0, 1) ** 1.8 * .65, seed = random(0, 1);
    if (seed >= meadowEdge(x, z)) groundPoints.add(x, y, z, size, seed, color);
  }
  for (let i = 0; i < 12800; i++) {
    const z = random(-69, 21), width = creekWidth(z);
    if (width < .08) continue;
    const cross = random(-1, 1);
    const x = creekCenter(z) + cross * width;
    const rhythm = Math.cos(z * 2.2 + cross * 3) * .085 + Math.sin(z * .39) * .08;
    const y = entranceGround(x, z) + .11 + rhythm + random(-.14, .14);
    const color = creekColors[Math.floor(random(0, 4) + (Math.abs(cross) < .65 ? 1 : 0))];
    stream.add(x, y, z, .13 + random(0, 1) ** 1.6 * .26, random(0, 1), color);
  }
  for (let i = 0; i < 28200; i++) {
    const z = random(-136, -64), x = random(-37, 38);
    const seed = random(0, 1);
    if (seed > meadowEdge(x, z)) continue;
    const y = summitGrassHeight(x, z) + random(.01, .52) * random(.33, 1);
    const size = .24 + random(0, 1) ** 1.4 * .73;
    const litPatch = Math.cos(x * .39 + z * .32) * Math.sin(x * .22 - z * .47);
    const color = pick(litPatch > .36 ? sunlitGrass : grassColors, random);
    groundPoints.add(x, y, z, size, seed, color);
  }
  const ground = groundPoints.build(fog, .09, .87);
  // The near bank should cover the far meadow wherever they overlap in perspective.
  ground.material.depthWrite = true;
  return { ground, stream: stream.build(fog, .13, .76) };
}

function summitTree(fog: FogExp2) {
  const random = seededRange(86439);
  const branches = new PointField(), leaves = new PointField();
  const x = 5.15, z = -105, y = summitGrassHeight(x, z) - .10;
  const branch = (from: number[], to: number[], thickness: number, length: number) => {
    for (let i = 0; i <= length; i++) {
      const t = i / length, bend = t * (.72 + .28 * t);
      const size = thickness * (1 - t * .56);
      const centerX = x + from[0] + (to[0] - from[0]) * bend;
      const centerY = y + from[1] + (to[1] - from[1]) * t;
      const centerZ = z + from[2] + (to[2] - from[2]) * t;
      for (let lane = -1; lane <= 1; lane++) {
        branches.add(centerX + (lane * .25 + random(-.13, .13)) * size, centerY + random(-.18, .18) * size,
          centerZ + random(-.29, .29) * size, size * random(.38, .65), random(0, 1),
          woodColors[Math.max(0, lane + 1 - Number(random(0, 1) > .65))]);
      }
    }
  };
  branch([0, 0, 0], [1.42, 4.08, -.25], .72, 45);
  branch([.67, 2.1, -.12], [-.91, 5.7, -.8], .47, 34);
  branch([1.13, 3.25, -.2], [3.28, 6.1, -.9], .52, 34);
  const crowns = [[-2.62, 5.84, -.7], [-1.08, 6.66, -1.7], [.62, 6.38, -.8], [2.83, 7.13, -1.5], [4.38, 6.21, -1.18]];
  crowns.forEach((crown, index) => {
    branch(index < 2 ? [-.38, 4.82, -.58] : [2.09, 5.0, -.47], crown, random(.18, .35), 28);
    for (let i = 0; i < 390; i++) {
      const angle = random(0, Math.PI * 2), span = Math.sqrt(random(0, 1));
      const tint = i < 39 ? terracotta : pick(treeColors, random);
      const radius = tint === terracotta ? span * .79 : span;
      leaves.add(x + crown[0] + Math.cos(angle) * radius * 1.82, y + crown[1] + Math.sin(angle) * radius * 1.08,
        z + crown[2] + random(-1.18, 1.18), .17 + random(0, 1) ** 1.55 * .78, random(0, 1), tint);
    }
  });
  return { branches: branches.build(fog, .018, .12), crown: leaves.build(fog, .08, .12) };
}

function fireflies(fog: FogExp2) {
  const field = new PointField(), random = seededRange(5859);
  for (let i = 0; i < 22; i++) {
    field.add(random(-5.0, 5.0), random(-2.6, 2.6), random(-15, -7),
      random(.039, .076), random(0, 1), gold);
  }
  return field.build(fog, .53, .04);
}

export function makeEntranceScenery(fog: FogExp2) {
  const leaves = forestCanopy(fog), stems = bambooStands(fog);
  const { ground, stream } = entranceFloor(fog);
  const { branches, crown } = summitTree(fog);
  const glow = fireflies(fog);
  const forest = [stems, leaves], summitTreeParts = [branches, crown];
  const particles = [ground, stream, ...forest, ...summitTreeParts, glow];
  particles.forEach((object, index) => { object.renderOrder = index + 1; });
  return {
    objects: particles,
    resize(pixelScale: number) {
      for (const object of particles) object.material.uniforms.uPixelScale.value = pixelScale;
    },
    animate(time: number, progress: number, deepForest: number, clearingLight: number, cameraPosition: Vector3) {
      const forestWeight = 1 - smoothstep(.75, .85, progress);
      const treeWeight = smoothstep(.84, .95, progress);
      const light = 1 - deepForest * .09 + clearingLight * .08;
      for (const object of particles) {
        object.material.uniforms.uTime.value = time;
        object.material.uniforms.uFogDensity.value = fog.density;
      }
      ground.material.uniforms.uLight.value = light;
      stream.material.uniforms.uLight.value = light;
      for (const object of forest) {
        object.visible = forestWeight > 0;
        object.material.uniforms.uOpacity.value = .97 * forestWeight;
        object.material.uniforms.uLight.value = light;
      }
      for (const object of summitTreeParts) {
        object.visible = treeWeight > 0;
        object.material.uniforms.uOpacity.value = .97 * treeWeight;
      }
      const fireflyWeight = smoothstep(.34, .48, progress) * (1 - smoothstep(.66, .77, progress));
      glow.visible = fireflyWeight > 0;
      glow.position.copy(cameraPosition);
      glow.material.uniforms.uOpacity.value = .96 * fireflyWeight;
    },
    dispose() {
      for (const object of particles) {
        object.geometry.dispose();
        object.material.dispose();
      }
    },
  };
}
