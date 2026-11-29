import {
  BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Mesh, PlaneGeometry, ShaderMaterial,
} from 'three';
import { distantRidge, summitGrassHeight } from './entranceLandscape';
import { smoothstep } from './model';

const skyVertex = /* glsl */ `
  varying vec2 vScreen;
  void main() {
    vScreen = uv;
    gl_Position = vec4(position.xy, .9999, 1.0);
  }
`;

const skyFragment = /* glsl */ `
  uniform vec3 uForest;
  uniform vec3 uBeam;
  uniform vec3 uViolet;
  uniform vec3 uMauve;
  uniform vec3 uPeach;
  uniform vec3 uHorizon;
  uniform vec3 uGlow;
  uniform float uAspect;
  uniform float uTwilight;
  uniform float uLight;
  varying vec2 vScreen;
  float shaft(float origin, float slope, float spread) {
    float down = 1.0 - vScreen.y;
    float distanceFromRay = (vScreen.x - origin - down * slope) / (spread + down * .051);
    return exp(-2.8 * distanceFromRay * distanceFromRay)
      * (1.0 - smoothstep(.38, .94, down)) * smoothstep(0.0, .18, down);
  }
  void main() {
    float down = 1.0 - vScreen.y;
    float beams = max(shaft(.25, .46, .025), max(shaft(.32, .48, .015), shaft(.39, .43, .017) * .72));
    vec3 forest = mix(uForest, uBeam, beams * uLight);
    vec3 sunset = mix(uViolet, uMauve, smoothstep(0.0, .25, down));
    sunset = mix(sunset, uPeach, smoothstep(.24, .49, down));
    sunset = mix(sunset, uHorizon, smoothstep(.47, .61, down));
    vec2 distanceFromSun = (vScreen - vec2(.27, .472)) * vec2(uAspect, 1.0);
    float radialGlow = exp(-dot(distanceFromSun, distanceFromSun) * 49.0);
    sunset = mix(sunset, uGlow, radialGlow * .95);
    gl_FragColor = vec4(mix(forest, sunset, uTwilight), 1.0);
    #include <colorspace_fragment>
  }
`;

const landscapeVertex = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vWorld = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const slopeFragment = /* glsl */ `
  uniform vec3 uLeft;
  uniform vec3 uRight;
  uniform float uReveal;
  uniform float uGrass;
  varying vec3 vWorld;
  void main() {
    float blend = mix(smoothstep(-26.0, 30.0, vWorld.x),
      smoothstep(11.5, 15.3, vWorld.y), uGrass);
    gl_FragColor = vec4(mix(uLeft, uRight, blend), uReveal);
    #include <colorspace_fragment>
  }
`;

function slope(columns: number, rows: number, sample: (u: number, v: number) => number[], left: string, right: string, grass = false) {
  const positions: number[] = [], indices: number[] = [];
  for (let row = 0; row <= rows; row++) {
    for (let column = 0; column <= columns; column++) {
      positions.push(...sample(column / columns, row / rows));
      if (row === rows || column === columns) continue;
      const corner = row * (columns + 1) + column, next = corner + columns + 1;
      indices.push(corner, corner + 1, next, next, corner + 1, next + 1);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  const material = new ShaderMaterial({
    vertexShader: landscapeVertex, fragmentShader: slopeFragment, transparent: true,
    depthWrite: false, side: DoubleSide,
    uniforms: {
      uLeft: { value: new Color(left) }, uRight: { value: new Color(right) },
      uReveal: { value: 0 }, uGrass: { value: Number(grass) },
    },
  });
  return new Mesh(geometry, material);
}

function ridge(layer: number, z: number, left: string, right: string) {
  return slope(264, 1, (u, v) => {
    const x = (u - .5) * 395;
    const top = 9.4 + distantRidge(x, layer) * .57;
    return [x, v ? -55 : top, z - Math.cos(x * .036 + layer) * 7];
  }, left, right);
}

export function makeEntranceAtmosphere() {
  const creekInk = new Color('#121E18'), forestInk = new Color('#0C140D');
  const sky = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
    vertexShader: skyVertex, fragmentShader: skyFragment, depthTest: false, depthWrite: false,
    uniforms: {
      uForest: { value: creekInk.clone() }, uBeam: { value: new Color('#DCE8B8') },
      uViolet: { value: new Color('#585672') }, uMauve: { value: new Color('#7D6E82') },
      uPeach: { value: new Color('#E0A393') }, uHorizon: { value: new Color('#F7D79C') },
      uGlow: { value: new Color('#FFF6D6') }, uAspect: { value: 1.6 }, uTwilight: { value: 0 }, uLight: { value: .09 },
    },
  }));
  sky.frustumCulled = false;
  sky.renderOrder = -20;
  const far = ridge(3, -203, '#5C4334', '#647A86');
  const near = ridge(0, -139, '#3D2F28', '#4C606D');
  const grass = slope(116, 136, (u, v) => {
    const x = (u - .5) * 114, z = -75 - v * 66;
    return [x, summitGrassHeight(x, z) - .07, z];
  }, '#556522', '#6E7F2C', true);
  far.renderOrder = -14;
  near.renderOrder = -13;
  grass.renderOrder = -12;
  const land = [far, near, grass];
  return {
    objects: [sky, ...land],
    resize(aspect: number) { sky.material.uniforms.uAspect.value = aspect; },
    animate(progress: number, deepForest: number) {
      const twilight = smoothstep(.69, .87, progress);
      sky.material.uniforms.uForest.value.lerpColors(creekInk, forestInk, deepForest);
      sky.material.uniforms.uTwilight.value = twilight;
      sky.material.uniforms.uLight.value = .085 + .055 * deepForest;
      for (const object of land) {
        object.visible = twilight > 0;
        object.material.uniforms.uReveal.value = twilight;
      }
    },
    dispose() {
      for (const object of [sky, ...land]) {
        object.geometry.dispose();
        object.material.dispose();
      }
    },
  };
}
