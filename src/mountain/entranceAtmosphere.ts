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
  uniform vec3 uSky;
  uniform vec3 uHorizon;
  uniform vec3 uGlow;
  uniform float uAspect;
  uniform float uClearing;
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
    float beams = max(shaft(.27, .43, .037), shaft(.36, .4, .027) * .72);
    vec2 sun = vec2(mix(.48, .34, uClearing), mix(.44, .55, uClearing));
    vec2 offset = (vScreen - sun) * vec2(uAspect, 1.0);
    float glow = exp(-dot(offset, offset) * mix(12.0, 4.0, uClearing));
    vec3 forest = mix(uForest, uBeam, .054 * smoothstep(.2, 1.0, down) + beams * uLight);
    vec3 sky = mix(uSky, uHorizon, smoothstep(.04, .69, down) * .73);
    sky = mix(sky, uGlow, glow * .69);
    vec3 air = mix(forest, uGlow, glow * uClearing * .24);
    gl_FragColor = vec4(mix(air, sky, uClearing), 1.0);
    #include <colorspace_fragment>
  }
`;

const landscapeVertex = /* glsl */ `
  attribute float aProfile;
  varying float vProfile;
  varying vec3 vWorld;
  void main() {
    vWorld = position;
    vProfile = aProfile;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const slopeFragment = /* glsl */ `
  uniform vec3 uLeft;
  uniform vec3 uRight;
  uniform float uReveal;
  uniform float uGrass;
  uniform vec3 uMist;
  varying float vProfile;
  varying vec3 vWorld;
  void main() {
    float blend = mix(smoothstep(-26.0, 30.0, vWorld.x),
      smoothstep(11.5, 15.3, vWorld.y), uGrass);
    vec3 color = mix(uLeft, uRight, blend);
    float volume = smoothstep(0.0, .044, vProfile);
    vec3 ridge = mix(color, uMist, .18 + .48 * smoothstep(.025, .23, vProfile));
    float grassEdge = smoothstep(74.0, 89.0, -vWorld.z);
    gl_FragColor = vec4(mix(ridge, color, uGrass), mix(volume, grassEdge, uGrass) * uReveal);
    #include <colorspace_fragment>
  }
`;

function slope(columns: number, rows: number, sample: (u: number, v: number) => number[], left: string, right: string, grass = false) {
  const positions: number[] = [], profiles: number[] = [], indices: number[] = [];
  for (let row = 0; row <= rows; row++) {
    for (let column = 0; column <= columns; column++) {
      positions.push(...sample(column / columns, row / rows));
      profiles.push(row / rows);
      if (row === rows || column === columns) continue;
      const corner = row * (columns + 1) + column, next = corner + columns + 1;
      indices.push(corner, corner + 1, next, next, corner + 1, next + 1);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('aProfile', new Float32BufferAttribute(profiles, 1));
  geometry.setIndex(indices);
  const material = new ShaderMaterial({
    vertexShader: landscapeVertex, fragmentShader: slopeFragment, transparent: true,
    depthWrite: false, side: DoubleSide,
    uniforms: {
      uLeft: { value: new Color(left) }, uRight: { value: new Color(right) },
      uMist: { value: new Color('#EFE7C7') },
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
  const creekInk = new Color('#465141'), forestInk = new Color('#3B4539');
  const sky = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
    vertexShader: skyVertex, fragmentShader: skyFragment, depthTest: false, depthWrite: false,
    uniforms: {
      uForest: { value: creekInk.clone() }, uBeam: { value: new Color('#E4DCB2') },
      uSky: { value: new Color('#FAF5DD') }, uHorizon: { value: new Color('#ECDDAD') },
      uGlow: { value: new Color('#FFFAE4') }, uAspect: { value: 1.6 }, uClearing: { value: 0 }, uLight: { value: .06 },
    },
  }));
  sky.frustumCulled = false;
  sky.renderOrder = -20;
  const far = ridge(3, -203, '#C8C5A5', '#BCC5AE');
  const near = ridge(0, -139, '#ADAF8D', '#ADB9A5');
  const grass = slope(116, 136, (u, v) => {
    const x = (u - .5) * 114, z = -75 - v * 66;
    return [x, summitGrassHeight(x, z) - .07, z];
  }, '#929E72', '#B9BE8E', true);
  far.renderOrder = -14;
  near.renderOrder = -13;
  grass.renderOrder = -12;
  const land = [far, near, grass];
  return {
    objects: [sky, ...land],
    resize(aspect: number) { sky.material.uniforms.uAspect.value = aspect; },
    animate(deepForest: number, clearingLight: number) {
      sky.material.uniforms.uForest.value.lerpColors(creekInk, forestInk, deepForest);
      sky.material.uniforms.uClearing.value = clearingLight;
      sky.material.uniforms.uLight.value = (.056 + .029 * deepForest) * (1 - clearingLight);
      const reveal = smoothstep(.38, .94, clearingLight);
      for (const object of land) {
        object.visible = reveal > 0;
        object.material.uniforms.uReveal.value = reveal;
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
