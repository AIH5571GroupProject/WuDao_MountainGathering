import {useEffect,useMemo,type MutableRefObject} from 'react';
import {useFrame} from '@react-three/fiber';
import {ShaderMaterial} from 'three';
import {KendoCloud} from './KendoCloud';
import {screenDispersal} from './materials';

type State={filmTime:number;visibility:number;scatter:number};
/** Fine airborne print dust: slow rise, seed-staggered wind, invisible wrap at top/bottom. */
export function RitualDust({visual}:{visual:MutableRefObject<State>}){
 const geometry=useMemo(()=>{const c=new KendoCloud(1179);for(let i=0;i<240;i++)c.dot((c.random()-.5)*8,c.random()*3.8,(c.random()-.5)*3,.57+c.random()*.14,.10+c.random()*.045);return c.build();},[]);
 const material=useMemo(()=>new ShaderMaterial({transparent:true,depthWrite:false,vertexColors:true,
  uniforms:{uTime:{value:0},uVisibility:{value:0},uScatter:{value:0},uDpr:{value:1}},
  vertexShader:`attribute float aSeed;uniform float uTime,uScatter,uDpr;varying vec3 vColor;varying float vLife;${screenDispersal}
  void main(){vec3 p=position;p.y=mod(p.y+uTime*.035,3.8);p.x+=.12*sin(uTime*.17+aSeed*12.);p.z+=.06*sin(uTime*.13+aSeed*9.);
  vLife=smoothstep(0.,.45,p.y)*(1.-smoothstep(3.2,3.8,p.y));vColor=color;vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=disperseToEdges(projectionMatrix*mv,aSeed,uScatter);gl_PointSize=clamp(14./max(1.,-mv.z),1.,2.5)*uDpr;}`,
  fragmentShader:`uniform float uVisibility;varying vec3 vColor;varying float vLife;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;gl_FragColor=vec4(vColor,(1.-smoothstep(.1,1.,r))*.30*vLife*uVisibility);\n#include <colorspace_fragment>\n}`}),[]);
 useEffect(()=>()=>{geometry.dispose();material.dispose();},[geometry,material]);
 useFrame(({gl})=>{material.uniforms.uTime.value=visual.current.filmTime;material.uniforms.uVisibility.value=visual.current.visibility;material.uniforms.uScatter.value=visual.current.scatter;material.uniforms.uDpr.value=gl.getPixelRatio();});
 return <points geometry={geometry} material={material} frustumCulled={false} renderOrder={9}/>;
}
