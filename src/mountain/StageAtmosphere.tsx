import {useEffect,useMemo,type MutableRefObject} from 'react';
import {useFrame} from '@react-three/fiber';
import {Color,ShaderMaterial} from 'three';
import {KendoCloud} from './KendoCloud';
import {kendoPrintMaterial} from './kendoPrint';
import {screenDispersal} from './materials';
import {isRitualShot} from './cinemaRig';
import {RitualDust} from './RitualDust';

type StageVisual={activeStage:string|null;filmTime:number;filmFrame:number;visibility:number;scatter:number};
type StageId='shaolin'|'wingchun'|'taekwondo'|'boxing';
function nearFrame(id:StageId,shot:number){
 const c=new KendoCloud(1812),beam=(a:[number,number,number],b:[number,number,number],r=.07,count=190)=>c.tube(a,b,r,r,count,.19,.36);
 if(id==='shaolin'){
  for(const side of [-1,1]){
   c.box([side*5.2,2.1,3.5],.35,4.5,.42,180,.16);
   c.box([side*5.7,1.8,3.2],.8,3.8,.20,150,.25);
   beam([side*5.4,4.7,3.2],[side*3.4,3.7,2.7],.08);
   for(let i=0;i<180;i++){const t=c.random();c.dot(side*(5.4-t*2),4.6-t*.9+c.random()*.4,3+c.random()*.5,.26+c.random()*.25,.4+c.random()*.35);}
  }
  beam([-5.5,4.4,3.5],[5.5,4.4,3.5],.10);
 }else if(id==='wingchun'){
  if(shot===0){
   for(const x of [-4.5,4.5])beam([x,7.8,3.4],[x,7.8,7],.15,550);
   for(const z of [6.1,6.8])beam([-5.6,7.8,z],[5.6,7.8,z],.15,700);
  }else beam([-5.6,2.55,2.4],[5.6,2.55,2.4],.12);
  for(const side of [-1,1])for(let i=0;i<4;i++)beam([side*(5.2+i*.22),.2,3.4],[side*(5.2+i*.22),4.4,3.4],.025);
 }else if(id==='taekwondo'){
  for(const side of [-1,1]){
   beam([side*5,.1,3.4],[side*5,5.3,3.4],.10);
   for(const y of [1.3,2.7,4.1])beam([side*5,y,-1.2],[side*5,y,4.5],.065);
   for(const z of [0,2.2,4.4])beam([side*5,.2,z],[side*5,5,z],.055);
  }
 }else{
  for(const side of [-1,1]){
   c.box([side*4.6,1.1,3.4],.26,2.25,.3,190,.22);
   for(const y of [.55,1.1,1.65])beam([side*6.2,y,4.1],[side*3.8,y,2.3],.047);
  }
 }
 return c.build();
}
export function StageAtmosphere({id,shot,visual}:{id:StageId;shot:number;visual:MutableRefObject<StageVisual>}){
 const foreground=useMemo(()=>nearFrame(id,shot),[id,shot]);
 const mist=useMemo(()=>{const c=new KendoCloud(1901);for(let i=0;i<170;i++)c.dot((c.random()-.5)*16,.15+c.random()*2.1,.8+c.random()*2,.8,3+c.random()*3);return c.build();},[]);
 const frame=useMemo(()=>kendoPrintMaterial(13,id==='wingchun'?.52:.38,!(id==='wingchun'&&shot===0)),[id,shot]);
 const veil=useMemo(()=>new ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uTime:{value:0},uVisibility:{value:0},uScatter:{value:0},uDpr:{value:1},uPaper:{value:new Color('#e9ecdf')}},
 vertexShader:`attribute float aSeed;uniform float uTime,uScatter,uDpr;varying float vSeed;${screenDispersal}void main(){vec3 p=position;p.x+=.3*sin(uTime*.19+aSeed*6.);p.y+=.035*sin(uTime*.24+aSeed*11.);gl_Position=disperseToEdges(projectionMatrix*modelViewMatrix*vec4(p,1.),aSeed,uScatter);gl_PointSize=(38.+35.*aSeed)*uDpr;vSeed=aSeed;}`,
 fragmentShader:`uniform vec3 uPaper;uniform float uVisibility;varying float vSeed;void main(){float r=length(gl_PointCoord-.5)*2.;float a=exp(-4.*r*r)*(1.-smoothstep(.5,1.,r))*.021*uVisibility;gl_FragColor=vec4(uPaper,a);\n#include <colorspace_fragment>\n}`}),[]);
 useEffect(()=>()=>{foreground.dispose();mist.dispose();frame.dispose();veil.dispose();},[foreground,mist,frame,veil]);
 useFrame(({gl,size})=>{const v=visual.current;if(v.activeStage!==id||v.filmFrame!==shot)return;for(const m of [frame,veil]){m.uniforms.uTime.value=v.filmTime;m.uniforms.uVisibility.value=v.visibility;m.uniforms.uScatter.value=v.scatter;m.uniforms.uDpr.value=gl.getPixelRatio();}frame.uniforms.uViewport.value.set(size.width*gl.getPixelRatio(),size.height*gl.getPixelRatio());});
 return <><points geometry={foreground} material={frame} frustumCulled={false} renderOrder={8}/><points geometry={mist} material={veil} frustumCulled={false} renderOrder={9}/>{isRitualShot(id,shot)&&<RitualDust visual={visual}/>}</>;
}
