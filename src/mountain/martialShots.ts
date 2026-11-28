import { filmWorldPoint } from './filmWorldPoint';
import type { MountainArena } from './model';

export const martialFilms = {
  shaolin: [
    { title: '寺前练棍', en: 'Temple practice', caption: '雾过寺门，棍阵沿院落中轴展开。', captionEn: 'Mist crosses the temple gate as the staff formation unfolds.', credit: '少林参考图 · 寺前棍阵', creditEn: 'Supplied reference · temple staff formation', duration: 7500 },
    { title: '师徒交手', en: 'Staff exchange', caption: '靠近檐下，看两根长棍在进退间相接。', captionEn: 'Beneath the eaves, two staffs meet in a measured exchange.', credit: '少林参考图 · 师徒棍法', creditEn: 'Supplied reference · staff exchange', duration: 7000 },
    { title: '抱拳收势', en: 'Closing salute', caption: '一拳一掌相合，先收势，再入少林。', captionEn: 'Fist and palm meet in salute before entering Shaolin.', credit: '少林参考图 · 抱拳礼', creditEn: 'Supplied reference · fist-and-palm salute', duration: 0 },
  ],
  wingchun: [
    { title: '起手', en: 'Opening stance', caption: '门厅两侧相向站定，双手守住中线。', captionEn: 'Two practitioners face each other, guarding the centreline.', credit: '咏春短片 0 · 门厅起手', creditEn: 'Supplied clip 0 · opening stance', duration: 6500 },
    { title: '拆招', en: 'Close exchange', caption: '镜头靠近，掌与拳在一臂之间往复。', captionEn: 'The camera closes in on a short-range exchange of palms and fists.', credit: '咏春短片 1 · 近身拆招', creditEn: 'Supplied clip 1 · close exchange', duration: 6500 },
    { title: '合掌', en: 'Gathering hands', caption: '双手在胸前归拢，让呼吸慢下来。', captionEn: 'Hands gather at the chest as the breathing settles.', credit: '咏春短片 2 · 合掌收势', creditEn: 'Supplied clip 2 · gathering hands', duration: 0 },
  ],
  taekwondo: [
    { title: '行礼', en: 'Bow', caption: '白色道服相向而立，鞠躬，起身。', captionEn: 'Two practitioners bow to each other, then rise.', credit: 'Artem Podrez / Pexels · 礼仪实拍', creditEn: 'Artem Podrez / Pexels · bowing reference', duration: 6000 },
    { title: '转身高踢', en: 'Turning kick', caption: '蓝方转身出腿，红方后仰，动作在空中展开。', captionEn: 'Blue turns into a high kick as Red leans away.', credit: '《Spin Kick》· 2004 · 预告参考', creditEn: 'Spin Kick · 2004 · trailer reference', duration: 6500 },
    { title: '举手', en: 'Decision', caption: '裁判居中举起红方的手，双方重新站定。', captionEn: 'The referee raises Red’s hand as both competitors stand together.', credit: '《Spin Kick》· 2004 · 预告参考', creditEn: 'Spin Kick · 2004 · trailer reference', duration: 0 },
  ],
};
export type MartialFilmId = keyof typeof martialFilms;

export function martialCameraPose(arena: MountainArena, shot: number, time = 0) {
  if(arena.id==='wingchun'&&shot===0){
    const t=Math.max(0,Math.min(1,time/5.8)),ease=t*t*(3-2*t);
    return {eye:filmWorldPoint(arena,[0,10-8.1*ease,10.5-3.7*ease]),target:filmWorldPoint(arena,[0,.8+.3*ease,-.4])};
  }
  const distance = [10.4, 6.8, 6.9][shot] ?? 10.4;
  const glide = Math.min(1, time / 6) * .65;
  return {
    eye: filmWorldPoint(arena, [0, shot === 0 ? 1.8 : 1.65, distance - glide]),
    target: filmWorldPoint(arena, [0, 1.1, -.4]),
  };
}
export function martialLens(_shot: number, aspect: number) {
  return Math.min(82, Math.max(43, 2 * Math.atan(Math.tan(Math.PI / 6) / aspect) * 180 / Math.PI));
}
