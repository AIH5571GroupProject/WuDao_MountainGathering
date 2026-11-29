import { Matrix4, Quaternion, Vector3 } from 'three';
import { martialBeat } from './inkMotion';
import type { Vec3 } from './model';

export function footLockedRoot(at:Vec3, anchor:Vec3, baseYaw:number, yaw:number) {
  const base=new Vector3(...anchor).applyAxisAngle(new Vector3(0,1,0),baseYaw);
  const moving=new Vector3(...anchor).applyAxisAngle(new Vector3(0,1,0),yaw);
  return new Vector3(...at).add(base).sub(moving);
}

/** Analytic two-bone IK: elbow lies on the intersection circle of both arm spheres. */
export function solveElbow(shoulder:Vector3, hand:Vector3, pole:Vector3, upper=.36, lower=.36) {
  const axis=hand.clone().sub(shoulder),d=axis.length();axis.normalize();
  const along=(upper*upper-lower*lower+d*d)/(2*Math.max(.001,d));
  const bend=pole.clone().sub(axis.clone().multiplyScalar(pole.dot(axis))).normalize();
  return shoulder.clone().addScaledVector(axis,along).addScaledVector(bend,Math.sqrt(Math.max(0,upper*upper-along*along)));
}

export function pushUpPose(time:number) {
  const period=3.2,phase=(time%period)/period;
  // A short 150 ms lockout, controlled inhalation/descent, then an explosive press.
  const hold=.15/period;
  const smooth=(x:number)=>x*x*(3-2*x);
  let height:number;
  if(phase<hold)height=1;
  else if(phase<.72)height=1-smooth((phase-hold)/(.72-hold));
  else {const t=(phase-.72)/.28;height=t===0?0:1-2**(-10*t);}
  const angle=.14+.24*height,axis=new Vector3(Math.cos(angle),Math.sin(angle),0);
  const toe=new Vector3(-1,.055,0),hip=toe.clone().addScaledVector(axis,1.02);
  const basis=new Matrix4().makeBasis(new Vector3(0,0,-1),axis,new Vector3(Math.sin(angle),-Math.cos(angle),0));
  const rotation=new Quaternion().setFromRotationMatrix(basis);
  const point=(x:number,y:number,z:number)=>new Vector3(x,y,z).applyQuaternion(rotation).add(hip);
  const toes=[new Vector3(-1,.055,.27),new Vector3(-1,.055,-.27)];
  const ankles=toes.map(t=>t.clone().addScaledVector(axis,.14));
  const hips=[point(-.139,.006,-.018),point(.139,.006,-.018)];
  const knees=hips.map((h,i)=>h.clone().lerp(ankles[i],.52));
  const shoulders=[point(-.225,.604,.025),point(.225,.604,.025)];
  const palm=new Vector3(.47,.02,-.24);
  const hands=[point(-.12,.08,-.24),palm];
  const elbows=[point(-.32,.35,-.24),solveElbow(shoulders[1],palm,new Vector3(-1,0,-1))];
  return {hip,rotation,axis,toes,ankles,hips,knees,shoulders,hands,elbows,head:point(0,.885,.018),height,beat:martialBeat(time,period)};
}
