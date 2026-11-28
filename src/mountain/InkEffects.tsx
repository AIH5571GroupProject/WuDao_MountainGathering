import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { BufferGeometry, Color, Float32BufferAttribute, ShaderMaterial, Vector3, CanvasTexture, Mesh, SRGBColorSpace } from 'three';
import { screenDispersal } from './materials';
export type InkSample = { tips: Vector3[]; burst: boolean; time: number; scatter: number; visibility: number };
/** History is measured in scene time, so pause, cuts and reduced motion cannot emit false strikes. */
export function InkTrail({ sample, color = '#788b73' }: { sample: MutableRefObject<InkSample>; color?: string }) {
  const history=useRef<{p:Vector3[];t:number}[]>([]), last=useRef(-1), wasBurst=useRef(false), emitted=useRef(-10);
  const data=useMemo(()=>{const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(new Float32Array(120*3),3));g.setAttribute('aLife',new Float32BufferAttribute(new Float32Array(120),1));return g;},[]);
  const material=useMemo(()=>new ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uColor:{value:new Color(color)},uScatter:{value:0},uVisibility:{value:0}},
    vertexShader:`attribute float aLife; varying float vLife; uniform float uScatter; ${screenDispersal} void main(){vLife=aLife;gl_Position=disperseToEdges(projectionMatrix*modelViewMatrix*vec4(position,1.),fract(float(gl_VertexID)*.617),uScatter);gl_PointSize=1.+1.6*aLife;}`.replace('fract(float(gl_VertexID)*.617)','fract(position.x*13.17+position.y*7.13)'),
    fragmentShader:`uniform vec3 uColor;uniform float uVisibility;varying float vLife;void main(){if(vLife<.001||length(gl_PointCoord-.5)>.5)discard;gl_FragColor=vec4(uColor,.24*vLife*uVisibility);#include <colorspace_fragment>}`.replace(';#include',';\n#include'),
  }),[color]);
  useEffect(()=>()=>{data.dispose();material.dispose();},[data,material]);
  useFrame(()=>{
    const s=sample.current,dt=s.time-last.current;
    if(dt===0)return;
    if(dt<0||dt>.3||s.scatter>.05||!s.visibility){history.current=[];emitted.current=-10;wasBurst.current=false;}
    const previous=history.current[0];
    const speed=previous&&dt>0?Math.max(...s.tips.map((p,i)=>p.distanceTo(previous.p[i]??p)/dt)):0;
    history.current.unshift({p:s.tips.map(p=>p.clone()),t:s.time});history.current.length=Math.min(10,history.current.length);
    const pos=data.getAttribute('position'),life=data.getAttribute('aLife');let n=0;
    const active=s.burst&&speed>1.4;
    if(active)emitted.current=s.time;
    const fade=Math.max(0,Math.min(1,1-(s.time-emitted.current)/.18));
    for(let h=1;h<history.current.length;h++)for(let tip=0;tip<s.tips.length;tip++){
      const a=history.current[h-1].p[tip],b=history.current[h].p[tip];if(!a||!b)continue;
      for(let j=0;j<4&&n<110;j++,n++){const p=a.clone().lerp(b,j/4);pos.setXYZ(n,p.x,p.y,p.z);life.setX(n,fade*(1-h/10));}
    }
    if(!s.burst&&wasBurst.current&&s.tips[0])for(let k=0;k<8;k++,n++){const p=s.tips[0];pos.setXYZ(n,p.x+Math.sin(k*13)*.07,p.y+Math.cos(k*7)*.07,p.z);life.setX(n,.7);}
    for(;n<120;n++)life.setX(n,0);
    pos.needsUpdate=life.needsUpdate=true;material.uniforms.uScatter.value=s.scatter;material.uniforms.uVisibility.value=s.visibility;
    wasBurst.current=s.burst;last.current=s.time;
  });
  return <points geometry={data} material={material} frustumCulled={false} renderOrder={10}/>;
}
type VisibilityRef = MutableRefObject<{visibility:number;scatter:number}>;
export function InkShadow({ x=0,z=0,visual }:{x?:number;z?:number;visual?:VisibilityRef}) {
  const ref=useRef<Mesh>(null);
  useFrame(()=>{if(ref.current&&visual)(ref.current.material as ShaderMaterial).uniforms.uAlpha.value=.13*visual.current.visibility*(1-visual.current.scatter);});
  return <mesh ref={ref} position={[x,.025,z]} rotation={[-Math.PI/2,0,0]} scale={[.65,.28,1]} renderOrder={0}><circleGeometry args={[1,32]}/><shaderMaterial transparent depthWrite={false} uniforms={{uAlpha:{value:.13}}} vertexShader={'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'} fragmentShader={'varying vec2 vUv;uniform float uAlpha;void main(){float d=length(vUv-.5)*2.;gl_FragColor=vec4(.08,.12,.09,uAlpha*exp(-4.*d*d)*(1.-smoothstep(.4,1.,d)));}'}/></mesh>;
}
export function InkPlaque({text,at=[0,3.4,-5.7],visual}:{text:string;at?:[number,number,number];visual?:VisibilityRef}) {
  const ref=useRef<Mesh>(null);
  useFrame(()=>{if(ref.current)ref.current.visible=!visual||visual.current.visibility>.9&&visual.current.scatter<.05;});
  const map=useMemo(()=>{const c=document.createElement('canvas');c.width=512;c.height=128;const ctx=c.getContext('2d')!;ctx.fillStyle='#EBEEDF';ctx.fillRect(0,0,512,128);ctx.strokeStyle='#b2b9a7';ctx.strokeRect(3,3,506,122);ctx.fillStyle='#8E9889';ctx.font='54px serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,256,67);return new CanvasTexture(c);},[text]);
  map.colorSpace=SRGBColorSpace;
  useEffect(()=>()=>map.dispose(),[map]);
  return <mesh ref={ref} position={at}><planeGeometry args={[1.9,.475]}/><meshBasicMaterial map={map} transparent opacity={.8} depthWrite={false}/></mesh>;
}
