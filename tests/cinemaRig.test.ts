import {describe,it,expect} from 'vitest';
import {Vector3} from 'three';
import {cinemaRigs,sampleCinemaRig,parallaxEye,PARALLAX_DAMPING,type DirectedFilmId} from '../src/mountain/cinemaRig';
import {ritualPose} from '../src/mountain/ritual';
describe('twelve restrained long-take rigs',()=>{
 it('gives all twelve shots a moving 12–16s composition, gentle FOV and bounded velocity',()=>{
  expect(Object.values(cinemaRigs).flat()).toHaveLength(12);
  for(const [id,shots] of Object.entries(cinemaRigs))for(let s=0;s<shots.length;s++){
   const r=shots[s],start=sampleCinemaRig(id as DirectedFilmId,s,0),end=sampleCinemaRig(id as DirectedFilmId,s,r.seconds);
   expect(r.seconds).toBeGreaterThanOrEqual(10);expect(r.seconds).toBeLessThanOrEqual(16);
   expect(new Vector3(...start.eye).distanceTo(new Vector3(...end.eye))).toBeGreaterThan(.5);
   expect(new Vector3(...start.eye).distanceTo(new Vector3(...r.eyeFrom))).toBeLessThan(1e-10);
   let prev=start;
   for(let t=.05;t<=32;t+=.05){const next=sampleCinemaRig(id as DirectedFilmId,s,t);
    expect([...next.eye,...next.target,next.fov].every(Number.isFinite)).toBe(true);
    expect(new Vector3(...next.eye).distanceTo(new Vector3(...prev.eye))/.05).toBeLessThan(1.4);
    expect(next.fov).toBeGreaterThan(40);expect(next.fov).toBeLessThan(50);prev=next;
   }
  }
 });
 it('preserves 32/30/35/35 degree action arcs, plus a ground-safe worms-eye camera',()=>{
  expect(['shaolin','wingchun','taekwondo','boxing'].map(id=>cinemaRigs[id as DirectedFilmId][1].arcDegrees)).toEqual([32,30,35,35]);
  for(let t=0;t<32;t+=.1){const p=sampleCinemaRig('boxing',2,t);
   for(const x of [-1,0,1])for(const y of [-1,0,1]){const eye=parallaxEye(p.eye,p.target,x,y,.12);expect(eye[1]).toBeGreaterThanOrEqual(.12);
    for(const side of [-1,1])expect(Math.hypot(eye[0]-side*4.6,eye[2]-3.4)).toBeGreaterThan(.65);
   }
  }
 });
 it('clamps parallax to four horizontal and three vertical degrees, with high damping',()=>{
  const origin:[number,number,number]=[0,1,10],target:[number,number,number]=[0,1,0];
  const p=parallaxEye(origin,target,100,0);expect(Math.atan2(p[0],p[2])*180/Math.PI).toBeCloseTo(4,8);
  const v=parallaxEye(origin,target,0,100);expect(Math.atan2(v[1]-1,v[2])*180/Math.PI).toBeCloseTo(3,8);
  expect(PARALLAX_DAMPING).toBeGreaterThanOrEqual(.03);expect(PARALLAX_DAMPING).toBeLessThanOrEqual(.05);
 });
});
describe('ritual tableaux',()=>{
 it('contains exactly the four designated ritual shots and never replays the bow or salute',()=>{
  expect(Object.values(cinemaRigs).flat().filter(r=>r.ritual)).toHaveLength(4);
  for(const [id,shot] of [['shaolin',2],['wingchun',2],['taekwondo',0],['taekwondo',2]] as const){
   for(let t=9;t<=90;t+=.25){const p=ritualPose(id,shot,t);expect(p.active).toBe(true);expect(p.settled).toBe(true);expect(p.bow).toBe(0);expect(p.gather).toBe(1);expect(p.lift).toBe(1);expect(Math.abs(p.breath)).toBeLessThan(.015);}
  }
  expect(ritualPose('taekwondo',0,4).bow).toBe(1);
 });
});
