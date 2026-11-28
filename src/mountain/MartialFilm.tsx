import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { Group, Vector3, type ShaderMaterial } from 'three';
import { Points, shades } from './filmPoints';
import { inkMaterial } from './inkMaterial';
import { martialBeat } from './inkMotion';
import { InkTrail, InkShadow, InkPlaque, type InkSample } from './InkEffects';
import { makeBoxingHaze } from './boxingGeometry';
import type { MartialFilmId } from './martialShots';
import { smoothstep, type Vec3 } from './model';
import { makeMartialEnvironment } from './martialEnvironment';

type Visual = { activeStage: string | null; filmFrame: number; filmTime: number; visibility: number; scatter: number };
const wood = shades(['#515345', '#69604b', '#8c7559', '#b09874']);
const skin = shades(['#6f624e', '#8f7b60', '#aa9473', '#c0ae8b']);
const robes = shades(['#625c43', '#80704e', '#9b845b', '#b29a74']);
const white = shades(['#64735c', '#88957b', '#a7b096', '#c4c9b3']);
const blue = shades(['#4c675e', '#688578', '#91a18b']);
const red = shades(['#7e5946', '#a17a5d', '#bd9b78']);
const up = new Vector3(0, 1, 0);

function Practitioner({ id, shot, at, facing = 0, role = 0, material, accentMaterial, visual, calm }: {
  id: MartialFilmId; shot: number; at: Vec3; facing?: number; role?: number;
  material: ShaderMaterial; accentMaterial: ShaderMaterial; visual: MutableRefObject<Visual>; calm: boolean;
}) {
  const root = useRef<Group>(null), chest = useRef<Group>(null), staff = useRef<Group>(null);
  const sample = useRef<InkSample>({tips:[],burst:false,time:0,scatter:0,visibility:0});
  const limbs = useRef<(Group | null)[]>([]);
  const geometry = useMemo(() => {
    const p = new Points(621 + role * 51);
    const robe = id === 'shaolin' ? robes : id === 'wingchun' && role === 0 ? wood : white;
    p.ellipsoid([0, .30, 0], [.29, .42, .17], 1900, robe, .17);
    p.ellipsoid([0, .92, 0], [.145, .19, .14], 800, skin, .14);
    p.box([0, .02, .01], [.5, .07, .31], 250, shades(['#121613']), .15);
    const accent = new Points(529 + role);
    accent.box([0, .57, .15], [.13, .17, .08], 230, blue, .16);
    if (id === 'taekwondo' && shot !== 0 && role !== 2) accent.ellipsoid([0, .39, .13], [.26, .32, .07], 270, role === 0 ? blue : red, .16);
    const segment = new Points(871);
    segment.limb([0, 0, 0], [0, 1, 0], .085, .065, 420, robe);
    const hand = new Points(457); hand.ellipsoid([0, 0, 0], [.06, .075, .065], 90, skin, .14);
    const pole = new Points(638); pole.limb([0, 0, 0], [0, 1, 0], .024, .022, 620, wood);
    return { accent: accent.geometry(), body: p.geometry(), limb: segment.geometry(), hand: hand.geometry(), staff: pole.geometry() };
  }, [id, shot, role]);
  useEffect(() => () => Object.values(geometry).forEach(g => g.dispose()), [geometry]);
  useFrame(() => {
    if (!root.current || !chest.current || visual.current.filmFrame !== shot || visual.current.activeStage !== id) return;
    const t = calm ? 0 : visual.current.filmTime;
    const beat = martialBeat(t, 3.6, role === 1 ? .12 : 0);
    const cycle = beat.phase * 4.6;
    const release = Math.max(beat.load, beat.extension);
    const pulse = beat.extension;
    const response = martialBeat(t, 3.6, .12).extension;
    const wave = beat.extension;
    const salute = shot === 2 && id !== 'taekwondo';
    root.current.position.set(at[0], at[1], at[2]);
    root.current.rotation.y = facing;
    chest.current.position.set(0, .90, 0);
    chest.current.rotation.set(0, 0, 0);
    const hands: Vec3[] = [[-.26, 1.28, .42], [.26, 1.45, .48]];
    const knees: Vec3[] = [[-.30, .44, .16], [.30, .44, -.12]];
    const feet: Vec3[] = [[-.43, .07, .27], [.43, .07, -.30]];

    if (id === 'shaolin' && shot < 2) {
      const guard = shot === 1 && role === 1;
      const strike = guard ? response : pulse;
      chest.current.position.y -= .11 * release;
      chest.current.rotation.y = (guard ? -.18 : .22) * strike;
      hands[0] = [-.30, 1.11 + (guard ? .43 : .06) * strike, .24 + .18 * strike];
      hands[1] = [.16, 1.30 + (guard ? .48 : -.07) * strike, .81 + .48 * strike];
      knees[0] = [-.35, .40 - .08 * release, .33 + .13 * strike];
      feet[0] = [-.47, .07, .47 + .12 * release];
      root.current.position.z += shot === 1 ? .16 * strike : 0;
    } else if (salute) {
      const gather = smoothstep(.2, 1.4, t);
      hands[0] = [-.23 + .19 * gather, 1.05 + .39 * gather, .28 + .20 * gather];
      hands[1] = [.23 - .19 * gather, 1.10 + .34 * gather, .30 + .20 * gather];
      feet[0] = [-.23, .07, .03]; feet[1] = [.23, .07, .03];
      knees[0] = [-.18, .46, .02]; knees[1] = [.18, .46, .02];
    } else if (id === 'wingchun') {
      const exchange = Math.max(0, wave);
      const reach = shot === 0 ? .17 : .43;
      hands[0] = [-.17, 1.36 + .13 * (1 - exchange), .43 + reach * exchange];
      hands[1] = [.19, 1.54 - .12 * exchange, .43 + reach * (1 - exchange)];
      chest.current.rotation.y = .12 * wave;
      chest.current.position.y -= .07 * beat.load - .025 * Math.max(0,beat.extension);
      chest.current.rotation.x = shot === 1 && role === 1 ? -.10 * exchange : 0;
      root.current.position.z += .10 * wave;
      feet[0] = [-.30, .07, .33]; feet[1] = [.30, .07, -.36];
    } else if (id === 'taekwondo' && shot === 0) {
      const bow = smoothstep(.5, 1.65, cycle) * (1 - smoothstep(2.25, 3.65, cycle));
      chest.current.rotation.x = .48 * bow;
      chest.current.position.y -= .035 * bow;
      feet[0] = [-.19, .07, 0]; feet[1] = [.19, .07, 0];
    } else if (id === 'taekwondo' && shot === 1) {
      hands[0] = [-.25, 1.49, .35]; hands[1] = [.28, 1.64, .4];
      if (role === 0) {
        const chamber = Math.max(beat.load, Math.max(0, beat.extension));
        const kick = Math.max(0, beat.extension);
        knees[1] = [.22, .48 + .93 * chamber, -.05 + .45 * chamber];
        feet[1] = [.26, .07 + 1.00 * chamber + .65 * kick, -.12 + .28 * chamber + 1.26 * kick];
        chest.current.rotation.x = -.17 * kick;
        root.current.rotation.y = facing - .55 * chamber + .85 * kick;
        chest.current.position.y += -.10 * beat.load + .035 * kick;
        hands[0] = [-.18, 1.49, .24]; hands[1] = [.22, 1.54, .28];
      } else {
        chest.current.rotation.x = -.24 * response;
        hands[0] = [-.23, 1.60, .51]; hands[1] = [.23, 1.66, .47];
        feet[1][2] -= .18 * response;
      }
    } else if (id === 'taekwondo' && shot === 2) {
      const lift = smoothstep(.3, 2.0, t);
      hands[0] = [-.29, 1.01, .05]; hands[1] = [.29, 1.01, .05];
      if (role === 1) hands[0] = [-.29 - .28 * lift, 1.01 + 1.18 * lift, .05];
      if (role === 2) hands[1] = [.29 + .59 * lift, 1.01 + 1.18 * lift, .05];
      feet[0] = [-.23, .07, .02]; feet[1] = [.23, .07, .02];
    }
    chest.current.updateMatrix();
    const bodyPoint = (point: Vec3): Vec3 => new Vector3(...point).applyMatrix4(chest.current!.matrix).toArray();
    if (id === 'taekwondo' && shot === 0) {
      hands[0] = bodyPoint([-.29, .11, .02]);
      hands[1] = bodyPoint([.29, .11, .02]);
    }
    if (staff.current) {
      const back = new Vector3(...hands[0]), front = new Vector3(...hands[1]);
      const axis = front.clone().sub(back).normalize();
      staff.current.position.copy(back.addScaledVector(axis, -.75));
      staff.current.scale.y = 2.85;
      staff.current.quaternion.setFromUnitVectors(up, axis);
    }
    const ends: Vec3[][] = [];
    for (let side = 0; side < 2; side++) {
      const s = side === 0 ? -1 : 1;
      const shoulder = bodyPoint([s * .23, .60, .015]);
      const h = hands[side];
      const elbow: Vec3 = [(shoulder[0] + h[0]) / 2 + s * .1, (shoulder[1] + h[1]) / 2 - .17, .23];
      ends.push([shoulder, elbow], [elbow, h], [bodyPoint([s * .16, 0, 0]), knees[side]], [knees[side], feet[side]]);
    }
    ends.forEach(([a, b], i) => {
      const node = limbs.current[i]; if (!node) return;
      const axis = new Vector3(...b).sub(new Vector3(...a));
      node.position.set(...a); node.scale.y = axis.length(); node.quaternion.setFromUnitVectors(up, axis.normalize());
    });
    hands.forEach((h, i) => limbs.current[8 + i]?.position.set(...h));
    const tip = id === 'taekwondo' && shot === 1 && role === 0 ? feet[1] : hands[1];
    const poleTip = id === 'shaolin' && shot < 2 ? new Vector3(...hands[1]).add(new Vector3(...hands[1]).sub(new Vector3(...hands[0])).normalize().multiplyScalar(1.0)) : new Vector3(...tip);
    sample.current = {tips:[new Vector3(...tip),poleTip],burst:beat.burst && shot < 2,time:t,scatter:visual.current.scatter,visibility:visual.current.visibility};
  }, -.1);
  return <group ref={root} position={at}>
    <InkShadow visual={visual}/><InkTrail sample={sample} color={role === 0 ? "#2D526B" : "#B84336"}/>
    <group ref={chest}>
      <points geometry={geometry.accent} material={accentMaterial} renderOrder={7}/>
      <points geometry={geometry.body} material={material} frustumCulled={false} renderOrder={5} />
    </group>
      {Array.from({ length: 8 }, (_, i) => <group key={i} ref={node => { limbs.current[i] = node; }}>
        <points geometry={geometry.limb} material={material} frustumCulled={false} renderOrder={5} />
      </group>)}
      {[0, 1].map(i => <group key={i} ref={node => { limbs.current[8 + i] = node; }}><points geometry={geometry.hand} material={material} renderOrder={6} /></group>)}
      {id === 'shaolin' && shot < 2 && <group ref={staff}><points geometry={geometry.staff} material={material} frustumCulled={false} renderOrder={6} /></group>}
  </group>;
}

export function MartialFilm({ id, visual, calm }: { id: MartialFilmId; visual: MutableRefObject<Visual>; calm: boolean }) {
  const root = useRef<Group>(null), shots = useRef<(Group | null)[]>([]);
  const scenes = useMemo(() => [0, 1, 2].map(shot => ({ environment: makeMartialEnvironment(id, shot), haze: makeBoxingHaze(shot, true) })), [id]);
  const materials = useMemo(() => ({
    near: inkMaterial('background'), middle: inkMaterial('background'), far: inkMaterial('background'),
    actor: inkMaterial('actor'), red: inkMaterial('accent','#B84336'), blue: inkMaterial('accent','#2D526B'),
    fog: inkMaterial('mist'),
  }), [id]);
  useEffect(() => () => {
    scenes.forEach(s => { Object.values(s.environment).forEach(g => g.dispose()); s.haze.dispose(); });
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
      <InkPlaque visual={visual} text={id === 'shaolin' ? '松风院' : id === 'wingchun' ? '听竹坪' : '云石台'}/>
      <points geometry={scene.environment.far} material={materials.far} frustumCulled={false} renderOrder={1} />
      <points geometry={scene.environment.mid} material={materials.middle} frustumCulled={false} renderOrder={2} />
      <points geometry={scene.environment.near} material={materials.near} frustumCulled={false} renderOrder={8} />
      {Array.from({ length: count }, (_, role) => {
        const x = formation ? (role % 4 - 1.5) * 1.9 + Math.floor(role / 4) * .95 : count === 1 ? 0 : count === 3 ? [-1.45, 1.45, 0][role] : (role - .5) * 2.1;
        const z = formation ? -Math.floor(role / 4) * 2 : 0;
        const facing = count === 2 ? (role === 0 ? 1.12 : -1.12) : 0;
        return <Practitioner key={role} id={id} shot={shot} at={[x, 0, z]} role={role} facing={facing} material={materials.actor} accentMaterial={role === 0 ? materials.blue : materials.red} visual={visual} calm={calm} />;
      })}
      <points geometry={scene.haze} material={materials.fog} frustumCulled={false} renderOrder={9} />
    </group>;
  })}</group>;
}
