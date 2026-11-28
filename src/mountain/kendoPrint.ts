import {Color, ShaderMaterial, Vector2, Vector3, Float32BufferAttribute, type BufferGeometry} from 'three';
import {screenDispersal} from './materials';
const vertex = /* glsl */ `
attribute float aSize;
attribute float aSeed;
attribute float aBend;
uniform float uTime;
uniform float uWind;
uniform float uScatter;
uniform float uDpr;
uniform float uLimit;
uniform float uBreath;
uniform vec3 uMotion;
varying vec3 vColor;
varying float vDepth;
varying float vStretch;
${screenDispersal}
void main() {
  vec3 p = position;
  p+=uBreath*vec3(sin(aSeed*81.+uTime*.73),.5*cos(aSeed*71.+uTime*.67),0.);
  p-=uMotion*aSeed*aSeed;
  float phase = uTime * 2.9 + p.z * .31 - p.x * .22;
  float gust = (.58 + .36 * sin(phase) + .13 * sin(phase * 2.4)) * uWind;
  p.x += gust * aBend;
  p.y -= abs(gust) * aBend * .17;
  if (aBend > 1.4) {
    p.x = mod(p.x + uTime * 4.8 + 32., 64.) - 32.;
    p.y += sin(uTime * 2. + aSeed * 62.) * .27;
  }
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  gl_Position = disperseToEdges(projectionMatrix * mv, aSeed, uScatter);
  gl_PointSize = clamp(aSize * 182. / max(1., -mv.z), 1.10, uLimit) * uDpr;
  vColor = color;
  vDepth = -mv.z;
  vStretch = aBend > 1.4 ? 2.5 : 1.;
}
`;
const fragment = /* glsl */ `
uniform vec3 uPaper;
uniform float uVisibility;
uniform float uOpacity;
uniform float uBackdrop;
uniform vec2 uViewport;
varying vec3 vColor;
varying float vDepth;
varying float vStretch;
void main() {
  vec2 uv = gl_PointCoord * 2. - 1.;
  uv.y = (uv.y + uv.x * .17 * (vStretch - 1.)) * vStretch;
  float d = length(uv);
  if (d >= 1.) discard;
  float feather = 1. - smoothstep(.22, 1., d);
  float fog = smoothstep(11., 73., vDepth);
  vec3 tone = mix(vColor, uPaper, fog * .88);
  vec2 stage = gl_FragCoord.xy / max(vec2(1.), uViewport);
  float centre = exp(-pow((stage.x-.5)*3.8,2.)-pow((stage.y-.49)*2.8,2.));
  float retreat = mix(1., 1.-centre*.92, uBackdrop);
  gl_FragColor = vec4(tone, feather * (.92 - fog * .32) * uVisibility * uOpacity * retreat);
  #include <colorspace_fragment>
}
`;

export function kendoPrintMaterial(limit = 5.4, opacity = 1, backdrop = false) {
  return new ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, vertexColors: true, transparent: true,
    depthWrite: false, uniforms: { uTime: { value: 0 }, uWind: { value: 0 }, uScatter: { value: 0 },
      uVisibility: { value: 0 }, uLimit: { value: limit }, uDpr: { value: 1 }, uBreath:{value:backdrop?0:.003},uMotion:{value:new Vector3()}, uPaper: { value: new Color('#e9ecdf') }, uOpacity:{value:opacity}, uBackdrop:{value:Number(backdrop)}, uViewport:{value:new Vector2(1500,960)} } });
}


// Adapt the older scene sampler without changing the approved Kendo data format.
export function asKendoCloud(g: BufferGeometry, backdrop = false) {
 const style=g.getAttribute('aStyle'), colors=g.getAttribute('color'), pos=g.getAttribute('position');
 const size=[],seed=[],bend=[];
 const ink=new Color('#27392e'),sage=new Color('#839276'),paper=new Color('#e0e4d2');
 for(let i=0;i<pos.count;i++){
  size.push((style?.getX(i)??.24)*(backdrop?1.3:.75));seed.push(style?.getY(i)??.5);bend.push(0);
  if(backdrop){const tone=.48+.25*(style?.getY(i)??.5);const c=ink.clone().lerp(sage,Math.min(tone*1.7,1)).lerp(paper,Math.max(0,tone*1.8-.8));colors.setXYZ(i,c.r,c.g,c.b);}
 }
 g.setAttribute('aSize',new Float32BufferAttribute(size,1));g.setAttribute('aSeed',new Float32BufferAttribute(seed,1));g.setAttribute('aBend',new Float32BufferAttribute(bend,1));return g;
}
