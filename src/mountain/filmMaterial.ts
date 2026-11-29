import { Color, ShaderMaterial } from 'three';
import { screenDispersal } from './materials';

const vertex = /* glsl */ `
attribute vec2 aStyle;
uniform float uDpr;
uniform float uScatter;
uniform float uTime;
uniform float uSpread;
uniform float uDrift;
uniform float uSoft;
uniform float uRadiusScale;
uniform float uPixelFloor;
uniform float uPixelDensity;
varying vec3 vColor;
varying float vDepth;
varying float vDensity;
varying float vFocus;
${screenDispersal}
void main() {
  vec4 world = modelMatrix * vec4(position, 1.);
  float seed = aStyle.y * 73.3;
  float phase = uTime * .87;
  float cloud = sin(dot(world.xyz, vec3(1.7, 3.4, 1.2)) + phase)
    + .61 * sin(dot(world.xyz, vec3(3.1, -1.1, 2.4)) - phase * .82);
  // Keep the gaps attached to the model as it moves.
  float cluster = sin(dot(position, vec3(10.1, 16.2, 9.3)) + 1.4)
    + .55 * sin(dot(position, vec3(-12.3, 8.1, 16.3)));
  float coverage = mix(.32, 1.28, smoothstep(-.65, .65, cluster));
  if (uSoft < .5 && aStyle.y > uPixelDensity * coverage) {
    gl_Position = vec4(2., 2., 2., 1.);
    gl_PointSize = 1.;
    return;
  }
  float loose = pow(aStyle.y, 1.8);
  float wave = phase + dot(world.xyz, vec3(.85, .34, .62)) + aStyle.y * 1.4;
  vec3 offset = vec3(sin(seed * 1.89), cos(seed * 1.32) * .82, sin(seed * 2.17) * .65);
  world.xyz += uSpread * (.31 + .79 * loose) * offset;
  world.xyz += uDrift * (.35 + .90 * loose) * vec3(sin(wave), .7 * cos(wave * .82), .54 * sin(wave + 1.6));
  vec4 mv = viewMatrix * world;
  vec4 clip = projectionMatrix * mv;
  gl_Position = disperseToEdges(clip, aStyle.y, uScatter);
  float size = aStyle.x * 166. * uRadiusScale / max(1., -mv.z);
  gl_PointSize = uSoft > .5
    ? clamp(size, 14., 100.) * uDpr
    : max(uPixelFloor * uDpr, floor(clamp(size, 1., 3.) * uDpr + .5));
  vec2 gaze = clip.xy / max(.01, clip.w) - vec2(-.13, -.07);
  vFocus = exp(-dot(gaze * vec2(1.25, 1.65), gaze * vec2(1.25, 1.65)));
  float breath = 1. + .22 * sin(wave + .85) * (.42 + .58 * loose);
  vDensity = (.56 + .32 * smoothstep(-1.4, 1.5, cloud)) * (1. - loose * .40) * breath;
  vColor = color;
  vDepth = -mv.z;
}`;

const fragment = /* glsl */ `
uniform float uOpacity;
uniform float uVisibility;
uniform float uClarity;
uniform float uSoft;
uniform vec3 uMist;
varying vec3 vColor;
varying float vDepth;
varying float vDensity;
varying float vFocus;
void main() {
  float fog = smoothstep(4.5, 21., vDepth);
  float clarity = uClarity * mix((.76 + .24 * vFocus) * (1. - fog * .27), 1., uSoft);
  float alpha = .84 * (1. - fog * .52);
  if (uSoft > .5) {
    vec2 center = gl_PointCoord * 2. - 1.;
    float distance2 = dot(center, center);
    alpha = exp(-3.2 * distance2) * (1. - smoothstep(.35, 1., distance2));
  }
  vec3 color = mix(uMist, vColor, clarity);
  gl_FragColor = vec4(color, uOpacity * uVisibility * alpha * vDensity);
  #include <colorspace_fragment>
}`;

export function filmMaterial({ opacity, clarity, spread, radius, pixelDensity = 1, drift = .045, soft = false, pixelFloor = 1 }: {
  opacity: number; clarity: number; spread: number; radius: number; pixelDensity?: number; drift?: number; soft?: boolean; pixelFloor?: number;
}) {
  return new ShaderMaterial({
    vertexShader: vertex, fragmentShader: fragment, transparent: true, depthWrite: false, vertexColors: true,
    uniforms: {
      uDpr: { value: 1 }, uScatter: { value: 0 }, uVisibility: { value: 0 }, uTime: { value: 0 },
      uOpacity: { value: soft ? opacity * .45 : opacity * 1.18 }, uClarity: { value: clarity }, uSpread: { value: spread },
      uDrift: { value: drift }, uSoft: { value: Number(soft) }, uPixelFloor: { value: pixelFloor },
      uRadiusScale: { value: radius }, uPixelDensity: { value: pixelDensity }, uMist: { value: new Color('#f2f0e4') },
    },
  });
}

