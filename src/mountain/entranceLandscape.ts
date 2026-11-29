import { smoothstep } from './model';

const ridgeProfile = [
  [18, -.52], [0, -.47], [-14, -.09], [-26, .35], [-36, 1.32], [-50, 3.78],
  [-63, 8.06], [-79, 12.05], [-93, 14.05], [-103, 13.55], [-112, 10.8], [-127, 4.2],
];

function trailHeight(z: number) {
  for (let i = 1; i < ridgeProfile.length; i++) {
    const [far, low] = ridgeProfile[i];
    if (z < far) continue;
    const [near, high] = ridgeProfile[i - 1];
    return low + (high - low) * Math.min(1, (z - far) / (near - far));
  }
  return 4.2;
}

export const creekCenter = (z: number) => .70 * Math.sin(z * .115) + .24 * Math.sin(z * .29);
export const creekWidth = (z: number) => (1.26 + .34 * Math.sin(z * .22) + .23 * Math.cos(z * .53))
  * smoothstep(-71, -53, z);
export const meadowEdge = (x: number, z: number) => smoothstep(64, 89, -z + Math.sin(x * .28) * 2.8);

// This height describes where point clouds form, including the gaps between their layers.
export function entranceGround(x: number, z: number) {
  const edge = Math.abs(x - creekCenter(z));
  const creek = smoothstep(-71, -53, z);
  const clearing = smoothstep(-57, -88, z);
  const bank = smoothstep(.75, 6.7, edge) * (1.2 + .48 * Math.sin(z * .19) + .3 * Math.sin(x * .51 - z * .29));
  const ripples = Math.sin(x * 1.02 + z * .24) * Math.cos(z * .79 - x * .17) * .20
    + .09 * Math.sin(x * 2.2 + z * 1.3);
  const channel = (1 - smoothstep(creekWidth(z) * .72, creekWidth(z) + .65, edge)) * creek * .29;
  return trailHeight(z) + bank * (1 - clearing * .68) + ripples * (.28 + .72 * smoothstep(0, 2.4, edge))
    - channel + clearing * .28 * Math.sin(x * .34 + z * .27);
}

export function distantRidge(x: number, layer: number) {
  return 7.6 + layer * 1.42 + 4.9 * Math.cos(x * .048 + layer * 1.37)
    + 2.7 * Math.sin(x * .101 - layer * 1.83) + 1.3 * Math.sin(x * .233 + layer)
    + .36 * Math.cos(x * .44 + 1.23);
}

export function summitGrassHeight(x: number, z: number) {
  const arch = .74 * Math.exp(-(((x - 3.6) / 12) ** 2));
  return entranceGround(x, z) + arch * smoothstep(-81, -96, z);
}
