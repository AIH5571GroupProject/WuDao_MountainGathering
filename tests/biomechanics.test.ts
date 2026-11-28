import {describe,it,expect} from 'vitest';
import {Vector3} from 'three';
import {footLockedRoot,pushUpPose} from '../src/mountain/biomechanics';
import {martialBeat} from '../src/mountain/inkMotion';
import {martialCameraPose} from '../src/mountain/martialShots';
import {mountainArenas} from '../src/mountain/model';
describe('world-space supports and articulated push-up',()=>{
 it('locks the support sole throughout chamber, rotation, kick and recovery',()=>{
  const anchor:[number,number,number]=[-.43,.07,.27],at:[number,number,number]=[-1.05,0,0],base=1.12;
  const initial=new Vector3(...anchor).applyAxisAngle(new Vector3(0,1,0),base).add(new Vector3(...at));
  for(let t=0;t<3.6;t+=.03){const b=martialBeat(t),chamber=Math.max(b.load,b.extension),yaw=base-.55*chamber+.85*Math.max(0,b.extension);
   const foot=new Vector3(...anchor).applyAxisAngle(new Vector3(0,1,0),yaw).add(footLockedRoot(at,anchor,base,yaw));expect(foot.distanceTo(initial)).toBeLessThan(1e-12);
  }
 });
 it('keeps both toes and the supporting palm fixed while the straight core rotates',()=>{
  const start=pushUpPose(0);let min=1,max=0;
  for(let t=0;t<6.4;t+=.027){const p=pushUpPose(t);min=Math.min(min,p.hip.y);max=Math.max(max,p.hip.y);
   expect(p.hands[1].distanceTo(start.hands[1])).toBe(0);
   p.toes.forEach((foot,i)=>expect(foot.distanceTo(start.toes[i])).toBe(0));
   expect(p.toes[0].distanceTo(p.toes[1])).toBeCloseTo(.54,10);
   expect(p.shoulders[1].distanceTo(p.elbows[1])).toBeCloseTo(.36,8);expect(p.elbows[1].distanceTo(p.hands[1])).toBeCloseTo(.36,8);
   expect(p.hip.clone().sub(new Vector3(-1,.055,0)).cross(p.axis).length()).toBeLessThan(1e-12);
   p.knees.forEach((k,i)=>expect(k.clone().sub(p.ankles[i]).cross(p.hips[i].clone().sub(p.ankles[i])).length()).toBeLessThan(1e-12));
   expect(p.hands[0].y).toBeGreaterThan(p.hip.y);
  }expect(max-min).toBeGreaterThan(.2);
 });
 it('holds the push-up lockout for 150 ms and moves the Wing Chun camera down and forward',()=>{
  expect(pushUpPose(.14).height).toBe(1);expect(pushUpPose(.17).height).toBeLessThan(1);
  const arena=mountainArenas.find(a=>a.id==='wingchun')!;
  const a=martialCameraPose(arena,0,0),b=martialCameraPose(arena,0,5.8);
  expect(a.eye[1]-b.eye[1]).toBeGreaterThan(6);expect(new Vector3(...a.eye).distanceTo(new Vector3(...a.target))).toBeGreaterThan(new Vector3(...b.eye).distanceTo(new Vector3(...b.target)));
 });
});
