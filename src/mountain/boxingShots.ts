import type { MountainArena } from './model';
import {directedCameraPose,directorLens} from './cinemaRig';

export const boxingShots = [
  {
    title: '空击', en: 'Shadowboxing', caption: '隔着围绳，看一人在空拳台上缓缓移步。', captionEn: 'Beyond the ropes, a lone boxer moves across an empty ring.',
    credit: '《愤怒的公牛》 · 1980', creditEn: 'Raging Bull · 1980', duration: 16000,
    eye: [0, 1.52, 9.3], target: [0, 1.38, -.4],
  },
  {
    title: '找拍', en: 'Find the rhythm', caption: '拳馆一角，速度球在灯下往复，短促的回弹逐渐连成节拍。', captionEn: 'Under a gym light, the speed bag rebounds in a steady rhythm.',
    credit: '《百万美元宝贝》 · 2004', creditEn: 'Million Dollar Baby · 2004', duration: 16000,
    eye: [1.65, 1.85, 6.8], target: [.06, 1.40, -.6],
  },
  {
    title: '蓄势', en: 'Strength', caption: '镜头贴近帆布，拳手单臂下沉、撑起，反复练习。', captionEn: 'From canvas height, watch the boxer repeat one-arm push-ups.',
    credit: '《洛奇》 · 1976', creditEn: 'Rocky · 1976', duration: 0,
    eye: [1.15, .40, 5.9], target: [.03, .38, -.12],
  },
] as const;

export function boxingCameraPose(arena:MountainArena,shot:number,time=0){return directedCameraPose(arena,shot,time);}
export function boxingLens(shot:number,aspect:number){return directorLens('boxing',shot,aspect);}
