import type { Color } from 'three';
import { Points, shades } from './filmPoints';
import type { MartialFilmId } from './martialShots';
import type { Vec3 } from './model';

const wood = shades(['#4d5844', '#6b6950', '#8c7c5c', '#ad9870']);
const stone = shades(['#68735e', '#8d967d', '#b2b9a0', '#cbd0b7']);
const redWall = shades(['#8c6e54', '#aa8866', '#bba383', '#c8b99c']);
const leaf = shades(['#667957', '#84956e', '#a3ae86', '#bac1a0']);
const glass = shades(['#929f83', '#b1bba0', '#cad0b9']);
const mat = shades(['#8b9b82', '#b0b79b', '#c9cdb2']);

function beam(p: Points, from: Vec3, to: Vec3, radius = .045, count = 200, palette = wood) {
  p.limb(from, to, radius, radius, count, palette);
}

function windowFrame(p: Points, x: number, y: number, z: number, w: number, h: number) {
  p.box([x, y, z - .04], [w, h, .025], 150, glass, .19);
  for (const side of [-1, 1]) {
    beam(p, [x + side * w / 2, y - h / 2, z], [x + side * w / 2, y + h / 2, z]);
    beam(p, [x - w / 2, y + side * h / 2, z], [x + w / 2, y + side * h / 2, z]);
  }
  beam(p, [x, y - h / 2, z], [x, y + h / 2, z], .026, 130);
  beam(p, [x - w / 2, y, z], [x + w / 2, y, z], .026, 130);
}

function ring(p: Points, center: Vec3, radius: number, palette: Color[], count = 240) {
  for (let i = 0; i < count; i++) {
    const angle = i / count * Math.PI * 2;
    p.point(center[0] + Math.cos(angle) * radius, center[1] + Math.sin(angle) * radius, center[2], palette, .20);
  }
}

function pine(p: Points, x: number, z: number, height: number, lean: number) {
  beam(p, [x, 0, z], [x + lean, height, z - .2], .15, 680);
  for (let i = 0; i < 5; i++) {
    const y = height * (.52 + i * .1), side = i % 2 ? -1 : 1;
    const end: Vec3 = [x + lean + side * (1.1 + i * .16), y + .23, z - .2 + i * .13];
    beam(p, [x + lean * y / height, y - .25, z], end, .055, 180);
    p.ellipsoid(end, [1.28, .38, .69], 340, leaf, .24);
  }
}

function temple(near: Points, mid: Points, far: Points, shot: number) {
  far.box([0, 2.15, -6.3], [14.5, 4, .18], 1900, redWall, .21);
  mid.box([0, 1.55, -6.04], [1.85, 2.9, .12], 620, wood, .2);
  for (const x of [-2.25, 2.25]) ring(mid, [x, 2.25, -6.01], .58, stone);
  for (const x of [-6.3, -4.3, -1.25, 1.25, 4.3, 6.3]) beam(mid, [x, .12, -5.95], [x, 3.85, -5.95], .10, 300);
  // The pitched roof reads as a surface, with separate tile ridges and upturned eaves.
  for (let i = -26; i <= 26; i++) {
    const x = i * .28;
    const lift = .25 * (Math.abs(x) / 7.3) ** 5;
    beam(mid, [x, 4.75, -6.75], [x, 3.72 + lift, -4.7], .027, 110, stone);
  }
  beam(mid, [-7.5, 3.98, -4.7], [7.5, 3.98, -4.7], .09, 680);
  beam(mid, [-7.1, 4.75, -6.75], [7.1, 4.75, -6.75], .08, 550);
  mid.box([0, 3.73, -5.85], [1.6, .43, .12], 220, wood, .18);
  for (const x of [-2.1, 2.1]) {
    beam(mid, [x, 3.6, -5.6], [x, 3.2, -5.6], .022, 70);
    mid.ellipsoid([x, 3.04, -5.6], [.19, .27, .19], 150, redWall, .23);
  }
  for (let i = 0; i < 4; i++) {
    mid.box([0, .10 + i * .07, -4.5 - i * .38], [5.5 - i * .1, .13, .45], 420, stone, .19);
  }
  for (const x of [-5.1, -3.7, 3.7, 5.1]) {
    const z = Math.abs(x) > 4 ? 2.2 : -2.8;
    pine(near, x, z, 5.8 + Math.abs(x) * .11, x > 0 ? -.25 : .2);
  }
  for (let x = -6.4; x <= 6.4; x += 1.6) beam(mid, [x, .015, -4.5], [x, .015, 5], .012, 150, stone);
  if (shot === 1) {
    // Short racks at the sides keep the foreground connected to the staff practice.
    for (const side of [-1, 1]) {
      beam(near, [side * 4.5, .2, .2], [side * 4.5, 2, .2], .07, 170);
      for (let n = 0; n < 4; n++) beam(near, [side * (4.05 + n * .22), .12, .1], [side * (4.05 + n * .22), 2.6, -.2], .025, 140);
    }
  }
}

function hall(near: Points, mid: Points, far: Points, shot: number) {
  far.box([0, 2.4, -6.3], [14, 4.8, .12], 1500, redWall, .18);
  for (const x of [-5.5, -3.3, 3.3, 5.5]) windowFrame(mid, x, 2.65, -6.05, 1.65, 3.7);
  if (shot === 0) {
    // A symmetrical double door, lit transom and lattice panels establish the entrance.
    for (const x of [-.77, .77]) {
      mid.box([x, 1.8, -5.9], [1.42, 3.55, .12], 460, wood, .22);
      windowFrame(mid, x, 2.15, -5.77, 1.12, 2.5);
      ring(mid, [x * .26, 1.5, -5.65], .095, wood, 100);
      for (let i = -3; i <= 3; i++) beam(mid, [x + i * .15, .95, -5.70], [x + i * .15, 2.95, -5.70], .013, 95);
    }
    windowFrame(mid, 0, 4.15, -5.9, 3.1, .65);
    mid.box([0, .04, -2.4], [4.5, .06, 3.5], 600, stone, .17);
  } else if (shot === 1) {
    // A wing-chun wooden dummy stays at the side, outside the clear sparring stage.
    beam(mid,[-3.8,.15,-2.4],[-3.8,1.9,-2.4],.16,850);
    beam(mid,[-3.8,1.5,-2.4],[-3.2,1.48,-1.95],.045,220);
    beam(mid,[-3.8,1.28,-2.4],[-4.3,1.28,-1.98],.045,220);
    beam(mid,[-3.8,.88,-2.4],[-3.23,.88,-1.93],.045,220);
    beam(mid,[-3.8,.65,-2.4],[-3.55,.16,-1.9],.06,260);
    // The exchange takes place in a furnished practice room, with a window wall on the left.
    for (const z of [-4, -.8, 2.4]) {
      for (const y of [1.2, 2.5, 3.8]) {
        beam(near, [-5.4, y, z - 1.15], [-5.4, y, z + 1.15], .035, 120);
      }
      beam(near, [-5.4, .1, z], [-5.4, 4.6, z], .055, 230);
    }
    for (let row = 0; row < 8; row++) {
      const y = .3 + row * .48;
      for (let col = -5; col <= 5; col++) {
        const x = col * 1.12 + (row % 2) * .56;
        beam(far, [x, y, -6], [x + .95, y, -6], .018, 42, stone);
      }
    }
    mid.box([2.7, .88, -3.25], [2.2, .13, .9], 350, wood, .2);
    for (const x of [1.8, 3.6]) for (const z of [-3.55, -2.95]) beam(mid, [x, 0, z], [x, .82, z], .05, 100);
    for (const x of [1.55, 3.8]) {
      mid.box([x, .53, -4.2], [.6, .12, .6], 120, wood, .2);
      windowFrame(mid, x, 1.02, -4.4, .55, .86);
    }
    mid.ellipsoid([3.1, 1.2, -3.3], [.19, .26, .19], 150, stone, .18);
  } else {
    // High gallery rails, paired columns and suspended lamps frame the closing salute.
    for (const z of [-4.7, -.5, 3.2]) for (const side of [-1, 1]) {
      beam(near, [side * 4.45, 0, z], [side * 4.45, 5.8, z], .16, 500);
      near.box([side * 4.45, .18, z], [.52, .34, .52], 170, stone, .2);
    }
    for (const y of [3.5, 4.4]) beam(mid, [-6.6, y, -5.7], [6.6, y, -5.7], .075, 450);
    for (let x = -6.4; x <= 6.4; x += .45) beam(mid, [x, 3.5, -5.7], [x, 4.4, -5.7], .025, 80);
    for (const x of [-3.3, 3.3]) {
      beam(near, [x, 5.5, -.5], [x, 4.15, -.5], .018, 90);
      near.ellipsoid([x, 3.95, -.5], [.42, .38, .42], 240, glass, .22);
      ring(near, [x, 3.95, -.08], .42, wood);
    }
  }
  for (const side of [-1, 1]) {
    beam(near, [side * 4.65, .03, 3.4], [side * 4.65, 5.3, 3.4], .17, 580);
    beam(mid, [side * 5.4, 4.9, -6], [side * 5.4, 4.9, 3.5], .1, 400);
  }
  for (let x = -6; x <= 6; x += .65) beam(mid, [x, .01, -6], [x, .01, 4], .009, 100);
}

function dojang(near: Points, mid: Points, far: Points, shot: number) {
  const arena = shot > 0;
  const edge = arena ? 4.8 : 4.2;
  for (const z of [-3, 3]) beam(mid, [-edge, .03, z], [edge, .03, z], .04, 700, redWall);
  for (const x of [-edge, edge]) beam(mid, [x, .03, -3], [x, .03, 3], .04, 420, wood);
  for (let i = 0; i < 1800; i++) {
    const x = mid.range(-edge, edge), z = mid.range(-3, 3);
    mid.point(x, .016, z, Math.abs(x) > edge - .7 || Math.abs(z) > 2.3 ? redWall : mat, .19);
  }
  if (!arena) {
    for (const z of [-5, -2.2, .6, 3.4]) {
      for (const y of [1.4, 2.8, 4.2]) beam(near, [-5.4, y, z - 1.25], [-5.4, y, z + 1.25], .04, 180);
      beam(near, [-5.4, .15, z], [-5.4, 5.6, z], .065, 290);
    }
    for (const x of [-4.5, -1.5, 1.5, 4.5]) windowFrame(mid, x, 3.5, -6.3, 2.45, 3.2);
    far.box([0, .72, -6.5], [14, 1.35, .08], 1100, wood, .19);
    for (const x of [-6, 6]) beam(near, [x, .02, 2], [x, 6.3, 2], .12, 460);
  } else {
    beam(mid, [-7,3.45,-6.7], [7,3.45,-6.7], .045, 700);
    beam(mid, [-7,3.45,-6.7], [0,4.35,-6.7], .04, 450);
    beam(mid, [0,4.35,-6.7], [7,3.45,-6.7], .04, 450);
    for(const x of [-6,6]) beam(mid,[x,0,-6.7],[x,3.45,-6.7],.09,400);
    for (let row = 0; row < 5; row++) {
      const y = .25 + row * .58, z = -5 - row * .75;
      far.box([0, y, z], [18, .18, .62], 750, stone, .18);
      beam(mid, [-8.8, y + .12, z + .32], [8.8, y + .12, z + .32], .035, 620, wood);
      for (let col = 0; col < 23; col++) {
        const x = (col - 11) * .72 + (row % 2) * .23;
        const audience = col % 3 ? wood : leaf;
        far.ellipsoid([x, y + .39, z], [.10, .13, .09], 18, audience, .18);
        far.box([x, y + .16, z], [.25, .29, .16], 20, audience, .18);
      }
    }
    for (const x of [-6.1, 6.1]) {
      beam(near, [x, 0, -.6], [x, 5.6, -.6], .10, 400);
      beam(mid, [x, 4.25, -5], [-x, 4.25, -5], .055, 650);
      beam(mid, [x, 4.25, -5], [0, 4.95, -5], .045, 330);
      beam(mid, [x, .15, -4.5], [x, 2.9, -8.1], .035, 260);
    }
    mid.box([0, 4.7, -7.9], [2.7, 1.05, .13], 400, wood, .18);
    for (const x of [-.62, .62]) windowFrame(mid, x, 4.7, -7.8, .76, .58);
    for (const x of [-4.8, 4.8]) for (const z of [-3, 3]) near.box([x, .12, z], [.20, .22, .20], 120, redWall, .20);
  }
}

export function makeMartialEnvironment(id: MartialFilmId, shot: number) {
  const seed = 4301 + shot * 107 + id.length * 31;
  const near = new Points(seed), mid = new Points(seed + 41), far = new Points(seed + 83);
  if (id === 'shaolin') temple(near, mid, far, shot);
  if (id === 'wingchun') hall(near, mid, far, shot);
  if (id === 'taekwondo') dojang(near, mid, far, shot);
  return { near: near.geometry(), mid: mid.geometry(), far: far.geometry() };
}
