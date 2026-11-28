import { Color, ShaderMaterial } from 'three';
import { screenDispersal } from './materials';
export function inkMaterial(kind: 'actor' | 'background' | 'accent' | 'mist' = 'actor', accent = '#B84336') {
  const figure = kind === 'actor' || kind === 'accent';
  return new ShaderMaterial({ transparent: true, depthWrite: figure, vertexColors: true,
    uniforms: { uDpr:{value:1},uTime:{value:0},uScatter:{value:0},uVisibility:{value:0},
      uFigure:{value:Number(figure)},uAccent:{value:Number(kind === 'accent')},uMist:{value:Number(kind === 'mist')},
      uColor:{value:new Color(accent)}, uOpacity:{value:figure ? .96 : kind === 'mist' ? .018 : .30} },
    vertexShader: /* glsl */ `
      attribute vec2 aStyle;
      uniform float uDpr,uTime,uScatter,uFigure,uMist;
      varying vec3 vColor;
      ${screenDispersal}
      void main(){
        vec4 world=modelMatrix*vec4(position,1.);
        float jitter=uFigure>.5?.008:.004;
        world.xyz+=jitter*vec3(sin(aStyle.y*81.+uTime*.8),cos(aStyle.y*61.+uTime*.7),0.);
        vec4 mv=viewMatrix*world;
        gl_Position=disperseToEdges(projectionMatrix*mv,aStyle.y,uScatter);
        gl_PointSize=(uMist>.5?18.:uFigure>.5?clamp(aStyle.x*210./max(1.,-mv.z),1.5,3.2):clamp(aStyle.x*130./max(1.,-mv.z),1.,2.))*uDpr;
        vColor=color;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uVisibility,uFigure,uAccent,uMist,uOpacity;
      uniform vec3 uColor;
      varying vec3 vColor;
      void main(){
        float a=uOpacity*uVisibility;
        if(uMist>.5){float r=length(gl_PointCoord-.5)*2.;a*=exp(-4.*r*r)*(1.-smoothstep(.5,1.,r));}
        vec3 ink=mix(vec3(.011,.019,.013),vec3(.061,.095,.073),clamp(dot(vColor,vec3(.333))*2.,0.,1.));
        if(max(max(vColor.r,vColor.g),vColor.b)<.012)ink=vec3(.006,.008,.006);
        // Geometry colours only select print tones; background never inherits skin/robe contrast.
        vec3 tone=uFigure>.5?mix(ink,uColor,uAccent):vec3(.270,.314,.250);
        gl_FragColor=vec4(tone,a);
        #include <colorspace_fragment>
      }` });
}
