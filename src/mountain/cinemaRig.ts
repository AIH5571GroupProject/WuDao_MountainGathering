import {filmWorldPoint} from './filmWorldPoint';
import type {MountainArena,Vec3} from './model';

export type DirectedFilmId='shaolin'|'wingchun'|'taekwondo'|'boxing';
export const isDirectedFilm=(id:string|null|undefined):id is DirectedFilmId=>id==='shaolin'||id==='wingchun'||id==='taekwondo'||id==='boxing';
export type CameraRig={
  kind:'truck'|'arc'|'pull'|'push'|'descend'; seconds:number;
  eyeFrom:Vec3;eyeTo:Vec3;lookFrom:Vec3;lookTo:Vec3;arcDegrees:number;
  pitchFrom:number;pitchTo:number;fov:readonly[number,number];ritual:boolean;
};
const pitch=(eye:Vec3,look:Vec3)=>Math.atan2(look[1]-eye[1],Math.hypot(eye[0]-look[0],eye[2]-look[2]))*180/Math.PI;
const add=(a:Vec3,b:Vec3):Vec3=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const sub=(a:Vec3,b:Vec3):Vec3=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const lerp=(a:Vec3,b:Vec3,t:number):Vec3=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
function rig(kind:CameraRig['kind'],seconds:number,eyeFrom:Vec3,eyeTo:Vec3,lookFrom:Vec3,lookTo:Vec3,fov:readonly[number,number],ritual=false):CameraRig {
 return {kind,seconds,eyeFrom,eyeTo,lookFrom,lookTo,fov,ritual,arcDegrees:0,pitchFrom:pitch(eyeFrom,lookFrom),pitchTo:pitch(eyeTo,lookTo)};
}
function arc(seconds:number,eye:Vec3,look:Vec3,degrees:number,fov:readonly[number,number],push=1):CameraRig{
 const a=sub(eye,look),angle=degrees*Math.PI/180;
 const end=add(look,[(a[0]*Math.cos(angle)+a[2]*Math.sin(angle))*push,a[1]*push,(-a[0]*Math.sin(angle)+a[2]*Math.cos(angle))*push]);
 return {...rig('arc',seconds,eye,end,look,look,fov),arcDegrees:degrees};
}
/** Twelve independent director setups. Sumo/Kendo never pass through this module. */
export const cinemaRigs:Record<DirectedFilmId,readonly CameraRig[]>={
 shaolin:[
  rig('truck',14,[-4.2,2.15,13],[3,2,11],[-.5,1.1,-.9],[.3,1.15,-.8],[46,44]),
  arc(14,[-2,.95,7.6],[0,1.25,-.2],32,[46,44]),
  rig('pull',16,[0,1.05,7.2],[0,1.1,9.3],[0,1.2,-.15],[0,1.25,-.25],[46,47],true),
 ],
 wingchun:[
  rig('descend',12,[0,10,10.5],[0,2.2,7.5],[0,.8,-.4],[0,1.15,-.4],[48,44]),
  arc(14,[-2,1.75,6.7],[0,1.2,0],30,[46,45]),
  rig('push',14,[0,1.4,8.4],[0,1.15,7.6],[0,1.2,0],[0,1.35,0],[46,45],true),
 ],
 taekwondo:[
  rig('push',16,[0,1.25,10.5],[0,1.25,9.4],[0,1.12,0],[0,1.16,0],[46,44],true),
  arc(14,[-2.5,.85,7.5],[0,1.18,.15],35,[46,44]),
  rig('pull',16,[0,1,8.3],[0,1,10],[0,1.18,0],[0,1.6,-.1],[46,48],true),
 ],
 boxing:[
  rig('truck',16,[-3.4,1.4,11],[2.7,1.45,10.2],[-.7,1,-.4],[-.6,1.05,-.4],[46,45]),
  arc(14,[1.8,1.65,7.4],[.15,1.3,-.1],35,[46,44]),
  arc(16,[2.6,.20,6.2],[0,.35,0],-18,[46,44],.95),
 ],
};
export const isRitualShot=(id:DirectedFilmId,shot:number)=>cinemaRigs[id][shot]?.ritual??false;
export function sampleCinemaRig(id:DirectedFilmId,shot:number,time=0){
 const r=cinemaRigs[id][shot]??cinemaRigs[id][0];
 const t=Math.max(0,Math.min(1,time/r.seconds)),ease=(1-Math.cos(Math.PI*t))/2;
 const target=lerp(r.lookFrom,r.lookTo,ease);
 let eye:Vec3;
 if(r.kind==='arc'){
  const a=sub(r.eyeFrom,r.lookFrom),b=sub(r.eyeTo,r.lookTo);
  const yaw=Math.atan2(a[0],a[2])+r.arcDegrees*Math.PI/180*ease;
  const radius=Math.hypot(a[0],a[2])+(Math.hypot(b[0],b[2])-Math.hypot(a[0],a[2]))*ease;
  eye=add(target,[Math.sin(yaw)*radius,a[1]+(b[1]-a[1])*ease,Math.cos(yaw)*radius]);
 }else eye=lerp(r.eyeFrom,r.eyeTo,ease);
 // A settled page retains a tiny 16-second camera breath, without restarting or jumping.
 const rest=Math.max(0,time-r.seconds),fade=Math.min(1,rest/3);const breath=Math.sin(rest*Math.PI/8)*fade;
 eye[0]+=.025*breath;eye[1]+=.012*breath;
 return {eye,target,fov:r.fov[0]+(r.fov[1]-r.fov[0])*ease};
}
export function directedCameraPose(arena:MountainArena,shot:number,time=0){
 if(!isDirectedFilm(arena.id))throw new Error('Not a directed preparation chapter');
 const p=sampleCinemaRig(arena.id,shot,time);return {eye:filmWorldPoint(arena,p.eye),target:filmWorldPoint(arena,p.target)};
}
export function directorLens(id:DirectedFilmId,shot:number,aspect:number,time=0){
 const fov=sampleCinemaRig(id,shot,time).fov;
 return Math.min(82,Math.max(fov,2*Math.atan(Math.tan(29*Math.PI/180)/Math.max(.1,aspect))*180/Math.PI));
}
export const PARALLAX_YAW=4*Math.PI/180,PARALLAX_PITCH=3*Math.PI/180,PARALLAX_DAMPING=.04;
export function parallaxEye(eye:Vec3,target:Vec3,x:number,y:number,floor=-Infinity):Vec3{
 const offset=sub(eye,target),radius=Math.hypot(...offset);
 const yaw=Math.atan2(offset[0],offset[2])+Math.max(-1,Math.min(1,x))*PARALLAX_YAW;
 const angle=Math.atan2(offset[1],Math.hypot(offset[0],offset[2]))+Math.max(-1,Math.min(1,y))*PARALLAX_PITCH;
 const result=add(target,[Math.sin(yaw)*Math.cos(angle)*radius,Math.sin(angle)*radius,Math.cos(yaw)*Math.cos(angle)*radius]);
 result[1]=Math.max(floor,result[1]);return result;
}
