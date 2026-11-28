import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { Group, Vector3, type ShaderMaterial } from 'three';
import { Points, shades } from './filmPoints';
import { filmMaterial } from './filmMaterial';
import { makeBoxingHaze } from './boxingGeometry';
import type { MartialFilmId } from './martialShots';
import type { Vec3 } from './model';

type Visual = { activeStage: string | null; filmFrame: number; filmTime: number; visibility: number; scatter: number };
const wood = shades(['#515345', '#69604b', '#8c7559', '#b09874']);
const stone = shades(['#5e6456', '#808771', '#a5ab91', '#c1c4aa']);
const skin = shades(['#6f624e', '#8f7b60', '#aa9473', '#c0ae8b']);
const robes = shades(['#625c43', '#80704e', '#9b845b', '#b29a74']);
const white = shades(['#64735c', '#88957b', '#a7b096', '#c4c9b3']);
const blue = shades(['#4c675e', '#688578', '#91a18b']);
const red = shades(['#7e5946', '#a17a5d', '#bd9b78']);
const up = new Vector3(0, 1, 0);

function makeCourt(id: MartialFilmId, shot: number) {
  const p = new Points(4301 + shot * 107 + id.length * 31);
  for (let i = 0; i < 3800; i++) {
    p.point(p.range(-9, 9), p.range(-.02, .015), p.range(-10, 4), stone, .14);
  }
  if (id === 'shaolin') {
    p.box([0, 1.8, -4.8], [10, 3.5, .3], 1600, red, .18);
    p.box([0, 1.45, -4.5], [1.5, 2.8, .25], 500, wood, .17);
    for (const side of [-1, 1]) {
      for (const x of [1.6, 3.1, 4.5]) {
        p.limb([side * x, .05, -4.1], [side * x, 3.5, -4.1], .095, .085, 220, wood);
      }
      for (let i = 0; i < 8; i++) {
        const x = side * i * .7;
        p.limb([x, 3.4 + .7 * (1 - i / 8), -4.7], [x, 3.15 + .65 * (1 - i / 8), -3.1], .06, .06, 110, stone);
      }
      p.limb([side * 4.4, 0, -.8], [side * 4.6, 5.5, -.9], .19, .13, 540, wood);
      for (let i = 0; i < 300; i++) p.point(side * p.range(3.3, 6), p.range(3.2, 5.4), p.range(-3, 0), stone, .2);
    }
  } else if (id === 'wingchun') {
    for (const x of [-4.2, -2.5, 2.5, 4.2]) {
      p.box([x, 2, -4], [.16, 4.1, .3], 300, wood, .17);
      for (const y of [.7, 1.8, 3.1]) p.box([x, y, -4.15], [1.35, .08, .1], 90, wood, .14);
      p.box([x, 2.1, -4.3], [1.1, 2.8, .06], 180, white, .13);
    }
    p.box([0, 2.15, -4.4], [2, 4.2, .18], 500, wood, .16);
    p.box([0, 4.2, -4], [10, .17, .3], 350, wood, .17);
  } else {
    for (const x of [-6, -3, 0, 3, 6]) {
      p.box([x, 3.4, -6], [.1, 4, .1], 180, wood, .16);
      p.box([x, 3.4, -6.1], [2.6, 2.2, .02], 250, white, .13);
    }
    for (const z of [-3, 3]) p.limb([-4.8, .025, z], [4.8, .025, z], .03, .03, 500, red);
    for (const x of [-4.8, 4.8]) p.limb([x, .025, -3], [x, .025, 3], .03, .03, 300, blue);
  }
  return p.geometry();
}

function Practitioner({ id, shot, at, facing = 0, role = 0, material, visual, calm }: {
  id: MartialFilmId; shot: number; at: Vec3; facing?: number; role?: number;
  material: ShaderMaterial; visual: MutableRefObject<Visual>; calm: boolean;
}) {
  const root = useRef<Group>(null), chest = useRef<Group>(null), staff = useRef<Group>(null);
  const limbs = useRef<(Group | null)[]>([]);
  const geometry = useMemo(() => {
    const p = new Points(621 + role * 51);
    const robe = id === 'shaolin' ? robes : id === 'wingchun' && role === 0 ? wood : white;
    p.ellipsoid([0, 1.19, 0], [.29, .42, .17], 840, robe, .17);
    p.ellipsoid([0, 1.82, 0], [.145, .19, .14], 350, skin, .14);
    p.box([0, .91, .01], [.5, .07, .31], 110, wood, .15);
    if (id === 'taekwondo' && shot !== 0 && role !== 2) p.ellipsoid([0, 1.29, .13], [.26, .32, .07], 270, role === 0 ? blue : red, .16);
    const segment = new Points(871);
    segment.limb([0, 0, 0], [0, 1, 0], .085, .065, 180, robe);
    const hand = new Points(457); hand.ellipsoid([0, 0, 0], [.06, .075, .065], 90, skin, .14);
    const pole = new Points(638); pole.limb([-1.3, 0, 0], [1.3, 0, 0], .024, .022, 480, wood);
    return { body: p.geometry(), limb: segment.geometry(), hand: hand.geometry(), staff: pole.geometry() };
  }, [id, shot, role]);
  useEffect(() => () => Object.values(geometry).forEach(g => g.dispose()), [geometry]);
  useFrame(() => {
    if (!root.current || !chest.current || visual.current.filmFrame !== shot || visual.current.activeStage !== id) return;
    const t = calm ? 0 : visual.current.filmTime;
    const wave = Math.sin(t * 1.6 + role * .6);
    root.current.position.set(...at);
    root.current.rotation.y = facing;
    const bow = id === 'taekwondo' && shot === 0 ? (1 - Math.cos(t * 1.3)) * .18 : 0;
    chest.current.rotation.x = bow;
    const hands: Vec3[] = [[-.28, 1.25, .55], [.28, 1.42, .5]];
    const knees: Vec3[] = [[-.25, .46, .1], [.25, .46, -.1]];
    const feet: Vec3[] = [[-.36, .07, .16], [.36, .07, -.2]];
    if (id === 'shaolin' && shot < 2) {
      hands[0] = [-.48, 1.15 + wave * .12, .35];
      hands[1] = [.35, 1.38 + wave * .13, .35];
      if (staff.current) { staff.current.position.set(0, 1.26 + wave * .12, .36); staff.current.rotation.z = .22 + wave * .16; }
    } else if (shot === 2 && id !== 'taekwondo') {
      hands[0] = [-.035, 1.43, .46]; hands[1] = [.035, 1.43, .49];
    } else if (id === 'wingchun') {
      hands[0] = [-.22, 1.33, .48 + .20 * wave];
      hands[1] = [.2, 1.55, .48 - .20 * wave];
    } else if (id === 'taekwondo' && shot === 1) {
      const kick = Math.max(0, Math.sin(t * 1.65));
      if (role === 0) {
        knees[1] = [.23, .5 + .78 * kick, .18 + .28 * kick];
        feet[1] = [.3, .08 + 1.5 * kick, .1 + 1.03 * kick];
        root.current.rotation.y = facing + .6 * kick;
      } else chest.current.rotation.x = -.32 * kick;
    } else if (id === 'taekwondo' && shot === 2) {
      if (role === 1) hands[0] = [-.32, 2.12, 0];
      if (role === 2) hands[1] = [.82, 2.1, 0];
    } else if (id === 'taekwondo') {
      hands[0] = [-.29, .93, .05]; hands[1] = [.29, .93, .05];
    }
    const ends: Vec3[][] = [];
    for (let side = 0; side < 2; side++) {
      const s = side === 0 ? -1 : 1;
      const shoulder: Vec3 = [s * .23, 1.5, .015];
      const h = hands[side];
      const elbow: Vec3 = [(shoulder[0] + h[0]) / 2 + s * .1, (shoulder[1] + h[1]) / 2 - .17, .23];
      ends.push([shoulder, elbow], [elbow, h], [[s * .16, .87, 0], knees[side]], [knees[side], feet[side]]);
    }
    ends.forEach(([a, b], i) => {
      const node = limbs.current[i]; if (!node) return;
      const axis = new Vector3(...b).sub(new Vector3(...a));
      node.position.set(...a); node.scale.y = axis.length(); node.quaternion.setFromUnitVectors(up, axis.normalize());
    });
    hands.forEach((h, i) => limbs.current[8 + i]?.position.set(...h));
  });
  return <group ref={root} position={at}>
    <group ref={chest}>
      <points geometry={geometry.body} material={material} frustumCulled={false} renderOrder={5} />
      {Array.from({ length: 8 }, (_, i) => <group key={i} ref={node => { limbs.current[i] = node; }}>
        <points geometry={geometry.limb} material={material} frustumCulled={false} renderOrder={5} />
      </group>)}
      {[0, 1].map(i => <group key={i} ref={node => { limbs.current[8 + i] = node; }}><points geometry={geometry.hand} material={material} renderOrder={6} /></group>)}
      {id === 'shaolin' && shot < 2 && <group ref={staff}><points geometry={geometry.staff} material={material} frustumCulled={false} renderOrder={6} /></group>}
    </group>
  </group>;
}

export function MartialFilm({ id, visual, calm }: { id: MartialFilmId; visual: MutableRefObject<Visual>; calm: boolean }) {
  const root = useRef<Group>(null), shots = useRef<(Group | null)[]>([]);
  const scenes = useMemo(() => [0, 1, 2].map(shot => ({ court: makeCourt(id, shot), haze: makeBoxingHaze(shot, true) })), [id]);
  const materials = useMemo(() => ({
    scenery: filmMaterial({ opacity: .73, clarity: .88, spread: .08, radius: .66, pixelDensity: .53, pixelFloor: 1 }),
    actor: filmMaterial({ opacity: .86, clarity: .92, spread: .13, radius: .64, pixelDensity: .52, drift: .07 }),
    fog: filmMaterial({ opacity: .095, clarity: .80, spread: .18, radius: 1.2, drift: .24, soft: true }),
  }), []);
  useEffect(() => () => {
    scenes.forEach(s => { s.court.dispose(); s.haze.dispose(); });
    Object.values(materials).forEach(m => m.dispose());
  }, [scenes, materials]);
  useFrame(({ gl }) => {
    const v = visual.current;
    if (!root.current) return;
    root.current.visible = v.activeStage === id && v.visibility > .001;
    shots.current.forEach((s, i) => { if (s) s.visible = i === v.filmFrame; });
    if (!root.current.visible) return;
    Object.values(materials).forEach(m => {
      m.uniforms.uDpr.value = gl.getPixelRatio(); m.uniforms.uTime.value = calm ? 0 : v.filmTime;
      m.uniforms.uVisibility.value = v.visibility; m.uniforms.uScatter.value = v.scatter;
    });
  }, -.5);
  return <group ref={root} visible={false}>{scenes.map((scene, shot) => {
    const formation = id === 'shaolin' && shot === 0;
    const count = formation ? 7 : shot === 2 ? (id === 'taekwondo' ? 3 : 1) : 2;
    return <group key={shot} ref={node => { shots.current[shot] = node; }}>
      <points geometry={scene.court} material={materials.scenery} frustumCulled={false} renderOrder={2} />
      {Array.from({ length: count }, (_, role) => {
        const x = formation ? (role % 4 - 1.5) * 1.9 : count === 1 ? 0 : count === 3 ? [-1.45, 1.45, 0][role] : (role - .5) * 2.1;
        const z = formation ? -Math.floor(role / 4) * 2 : 0;
        const facing = count === 2 ? (role === 0 ? .85 : -.85) : 0;
        return <Practitioner key={role} id={id} shot={shot} at={[x, 0, z]} role={role} facing={facing} material={materials.actor} visual={visual} calm={calm} />;
      })}
      <points geometry={scene.haze} material={materials.fog} frustumCulled={false} renderOrder={9} />
    </group>;
  })}</group>;
}
