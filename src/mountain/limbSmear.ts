import {ShaderMaterial,Vector3,type Object3D} from 'three';
export type SmearHistory={tip:Vector3;time:number}|null;
/** Distal limb only: stretch 0–4.5 cm in its own frame during a measured fast strike. */
export function updateLimbSmear(material:ShaderMaterial,source:ShaderMaterial,previous:SmearHistory,tip:Vector3,time:number,burst:boolean,joint:Object3D|null|undefined):SmearHistory {
 for(const key in source.uniforms)if(key!=='uMotion')material.uniforms[key].value=source.uniforms[key].value;
 const motion=material.uniforms.uMotion.value as Vector3;motion.set(0,0,0);
 if(previous&&joint){const dt=time-previous.time,delta=tip.clone().sub(previous.tip),speed=delta.length()/Math.max(.001,dt);
  if(burst&&dt>0&&dt<.15&&speed>1.4)motion.copy(delta.normalize().applyQuaternion(joint.quaternion.clone().invert())).multiplyScalar(Math.min(.045,speed*.002));
 }
 return {tip:tip.clone(),time};
}
