import {directedCameraPose,directorLens} from './cinemaRig';
import type { MountainArena } from './model';

export const martialFilms = {
  shaolin: [
    { title: '寺前練棍', en: 'Temple practice', caption: '霧過寺門，棍陣沿院落中軸展開。', captionEn: 'Mist crosses the temple gate as the staff formation unfolds.', credit: '少林參考圖 · 寺前棍陣', creditEn: 'Supplied reference · temple staff formation', duration: 16000 },
    { title: '師徒交手', en: 'Staff exchange', caption: '靠近簷下，看兩根長棍在進退間相接。', captionEn: 'Beneath the eaves, two staffs meet in a measured exchange.', credit: '少林參考圖 · 師徒棍法', creditEn: 'Supplied reference · staff exchange', duration: 16000 },
    { title: '抱拳收勢', en: 'Closing salute', caption: '一拳一掌相合，先收勢，再入少林。', captionEn: 'Fist and palm meet in salute before entering Shaolin.', credit: '少林參考圖 · 抱拳禮', creditEn: 'Supplied reference · fist-and-palm salute', duration: 0 },
  ],
  wingchun: [
    { title: '起手', en: 'Opening stance', caption: '門廳兩側相向站定，雙手守住中線。', captionEn: 'Two practitioners face each other, guarding the centreline.', credit: '詠春短片 0 · 門廳起手', creditEn: 'Supplied clip 0 · opening stance', duration: 16000 },
    { title: '拆招', en: 'Close exchange', caption: '鏡頭靠近，掌與拳在一臂之間往復。', captionEn: 'The camera closes in on a short-range exchange of palms and fists.', credit: '詠春短片 1 · 近身拆招', creditEn: 'Supplied clip 1 · close exchange', duration: 16000 },
    { title: '合掌', en: 'Gathering hands', caption: '雙手在胸前歸攏，讓呼吸慢下來。', captionEn: 'Hands gather at the chest as the breathing settles.', credit: '詠春短片 2 · 合掌收勢', creditEn: 'Supplied clip 2 · gathering hands', duration: 0 },
  ],
  taekwondo: [
    { title: '行禮', en: 'Bow', caption: '白色道服相向而立，鞠躬，起身。', captionEn: 'Two practitioners bow to each other, then rise.', credit: 'Artem Podrez / Pexels · 禮儀實拍', creditEn: 'Artem Podrez / Pexels · bowing reference', duration: 0 },
    { title: '轉身高踢', en: 'Turning kick', caption: '藍方轉身出腿，紅方後仰，動作在空中展開。', captionEn: 'Blue turns into a high kick as Red leans away.', credit: '《Spin Kick》· 2004 · 預告參考', creditEn: 'Spin Kick · 2004 · trailer reference', duration: 16000 },
    { title: '舉手', en: 'Decision', caption: '裁判居中舉起紅方的手，雙方重新站定。', captionEn: 'The referee raises Red’s hand as both competitors stand together.', credit: '《Spin Kick》· 2004 · 預告參考', creditEn: 'Spin Kick · 2004 · trailer reference', duration: 0 },
  ],
};
export type MartialFilmId = keyof typeof martialFilms;

export function martialCameraPose(arena: MountainArena, shot: number, time = 0) {return directedCameraPose(arena,shot,time);}
export function martialLens(shot:number,aspect:number){return directorLens('shaolin',shot,aspect);}
