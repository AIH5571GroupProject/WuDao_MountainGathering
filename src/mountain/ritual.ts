import {smoothstep} from './model';
import {isRitualShot,type DirectedFilmId} from './cinemaRig';
export function ritualPose(id:DirectedFilmId,shot:number,time:number,role=0){
 const active=isRitualShot(id,shot),t=Math.max(0,time);
 const gather=smoothstep(id==='shaolin'?.7:.8,id==='shaolin'?5.6:6.3,t);
 const bow=id==='taekwondo'&&shot===0?smoothstep(.8,3.9,t)*(1-smoothstep(4.7,7.8,t)):0;
 const lift=smoothstep(.9,5.6,t);
 return {active,gather,bow,lift,breath:active?.004*Math.sin(t*.72+role*.55):0,settled:t>=8};
}
