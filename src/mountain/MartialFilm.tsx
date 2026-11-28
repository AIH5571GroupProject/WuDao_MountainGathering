import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { Group, Vector3, type ShaderMaterial } from 'three';
import { kendoPrintMaterial, asKendoCloud } from './kendoPrint';
import {ritualPose} from './ritual';
import {isRitualShot} from './cinemaRig';
import { StageAtmosphere } from './StageAtmosphere';
import {updateLimbSmear,type SmearHistory} from './limbSmear';
import { footLockedRoot } from './biomechanics';
import { makePractitioner } from './practitionerGeometry';
import { martialBeat } from './inkMotion';
import { InkTrail, InkShadow, type InkSample } from './InkEffects';
import { makeBoxingHaze } from './boxingGeometry';
import type { MartialFilmId } from './martialShots';
import { type Vec3 } from './model';
import { makeMartialEnvironment } from './martialEnvironment';

type Visual = { activeStage: string | null; filmFrame: number; filmTime: number; visibility: number; scatter: number };
const up = new Vector3(0, 1, 0);

function Practitioner({ id, shot, at, facing = 0, role = 0, material, accentMaterial, visual, calm }: {
  id: MartialFilmId; shot: number; at: Vec3; facing?: number; role?: number;
  material: ShaderMaterial; accentMaterial: ShaderMaterial; visual: MutableRefObject<Visual>; calm: boolean;
}) {
  const root = useRef<Group>(null), chest = useRef<Group>(null), staff = useRef<Group>(null);
  const sample = useRef<InkSample>({tips:[],burst:false,time:0,scatter:0,visibility:0});
  const moving=useMemo(()=>material.clone(),[material]),previous=useRef<SmearHistory>(null);
  useEffect(()=>()=>moving.dispose(),[moving]);
  const distal=id==='taekwondo'&&shot===1&&role===0?7:id==='wingchun'?1:5;
  const limbs = useRef<(Group | null)[]>([]);
  const geometry = useMemo(() => makePractitioner(id,role),[id,role]);
  useEffect(() => () => Object.values(geometry).forEach(g => g.dispose()), [geometry]);
  useFrame(() => {
    if (!root.current || !chest.current || visual.current.filmFrame !== shot || visual.current.activeStage !== id) return;
    const t = calm ? (isRitualShot(id,shot)?9:0) : visual.current.filmTime;
    const ceremony=ritualPose(id,shot,t,role);
    const beat = martialBeat(t, 3.6, role === 1 ? .12 : 0);
    const release = Math.max(beat.load, beat.extension);
    const pulse = beat.extension;
    const response = martialBeat(t, 3.6, .12).extension;
    const wave = beat.extension;
    const salute = shot === 2 && id !== 'taekwondo';
    root.current.position.set(at[0], at[1], at[2]);
    root.current.rotation.y = facing;
    chest.current.position.set(0, .90, 0);
    chest.current.rotation.set(0, 0, ceremony.active?.0012*Math.sin(t*.72):0);
    chest.current.scale.set(1,1+ceremony.breath,1);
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
      const gather = ceremony.gather;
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
      const bow = ceremony.bow;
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
      const lift = ceremony.lift;
      hands[0] = [-.29, 1.01, .05]; hands[1] = [.29, 1.01, .05];
      if (role === 1) hands[0] = [-.29 - .28 * lift, 1.01 + 1.18 * lift, .05];
      if (role === 2) hands[1] = [.29 + .59 * lift, 1.01 + 1.18 * lift, .05];
      feet[0] = [-.23, .07, .02]; feet[1] = [.23, .07, .02];
    }
    const straight = id === 'taekwondo' && (shot === 0 || shot === 2);
    if(straight){
      const width=shot===0?.19:.23;
      for(let i=0;i<2;i++){const x=(i===0?-1:1)*width;knees[i]=[x,.48,0];feet[i]=[x,.07,0];}
      chest.current.position.y=.90;
    }
    if(id==='taekwondo'&&shot===1&&role===0){
      root.current.position.copy(footLockedRoot(at,feet[0],facing,root.current.rotation.y));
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
      const shoulder = bodyPoint([s * .255, .75, .015]);
      const h = hands[side];
      const elbow: Vec3 = [(shoulder[0] + h[0]) / 2 + s * .1, (shoulder[1] + h[1]) / 2 - .17, .23];
      ends.push([shoulder, elbow], [elbow, h], [straight ? [s*(shot===0?.19:.23),.9,0] : bodyPoint([s * .16, 0, 0]), knees[side]], [knees[side], feet[side]]);
    }
    ends.forEach(([a, b], i) => {
      const node = limbs.current[i]; if (!node) return;
      const axis = new Vector3(...b).sub(new Vector3(...a));
      node.position.set(...a); node.scale.y = axis.length(); node.quaternion.setFromUnitVectors(up, axis.normalize());
    });
    hands.forEach((h, i) => limbs.current[8 + i]?.position.set(...h));
    feet.forEach((f, i) => limbs.current[10 + i]?.position.set(...f));
    const tip = id === 'taekwondo' && shot === 1 && role === 0 ? feet[1] : id==='wingchun'?hands[0]:hands[1];
    const poleTip = id === 'shaolin' && shot < 2 ? new Vector3(...hands[1]).add(new Vector3(...hands[1]).sub(new Vector3(...hands[0])).normalize().multiplyScalar(1.0)) : new Vector3(...tip);
    previous.current=updateLimbSmear(moving,material,previous.current,new Vector3(...tip),t,beat.burst&&!ceremony.active,limbs.current[distal]);
    sample.current = {tips:[new Vector3(...tip),poleTip],burst:beat.burst && shot < 2 && !ceremony.active,time:t,scatter:visual.current.scatter,visibility:visual.current.visibility};
  }, -.1);
  return <group ref={root} position={at}>
    <InkShadow visual={visual}/><InkTrail sample={sample} color="#788b73"/>
    <group ref={chest}>
      <points geometry={geometry.accent} material={accentMaterial} renderOrder={7}/>
      <points geometry={geometry.body} material={material} frustumCulled={false} renderOrder={5} />
    </group>
      {Array.from({ length: 8 }, (_, i) => <group key={i} ref={node => { limbs.current[i] = node; }}>
        <points geometry={i % 4 === 3 ? geometry.calf : i % 4 === 2 ? geometry.trouser : geometry.limb} material={i===distal?moving:material} frustumCulled={false} renderOrder={5} />
      </group>)}
      {[0, 1].map(i => <group key={i} ref={node => { limbs.current[8 + i] = node; }}><points geometry={geometry.hand} material={material} renderOrder={6} /></group>)}
      {[0, 1].map(i => <group key={'foot'+i} ref={node => { limbs.current[10 + i] = node; }}><points geometry={geometry.foot} material={material} renderOrder={6} /></group>)}
      {id === 'shaolin' && shot < 2 && <group ref={staff}><points geometry={geometry.staff} material={material} frustumCulled={false} renderOrder={6} /></group>}
  </group>;
}

export function MartialFilm({ id, visual, calm }: { id: MartialFilmId; visual: MutableRefObject<Visual>; calm: boolean }) {
  const root = useRef<Group>(null), shots = useRef<(Group | null)[]>([]);
  const scenes = useMemo(() => [0, 1, 2].map(shot => ({ environment: Object.fromEntries(Object.entries(makeMartialEnvironment(id, shot)).map(([key,g])=>[key,asKendoCloud(g,true)])), haze: asKendoCloud(makeBoxingHaze(shot, true),true) })), [id]);
  const materials = useMemo(() => ({
    near: kendoPrintMaterial(9.6,.65,true), middle: kendoPrintMaterial(9.6,.62,true), far: kendoPrintMaterial(9.6,.5,true),
    actor: kendoPrintMaterial(5.4), trim: kendoPrintMaterial(5.4), fog: kendoPrintMaterial(9.6,.015,true),
  }), [id]);
  useEffect(() => () => {
    scenes.forEach(s => { Object.values(s.environment).forEach(g => g.dispose()); s.haze.dispose(); });
    Object.values(materials).forEach(m => m.dispose());
  }, [scenes, materials]);
  useFrame(({ gl, size }) => {
    const v = visual.current;
    if (!root.current) return;
    root.current.visible = v.activeStage === id && v.visibility > .001;
    shots.current.forEach((s, i) => { if (s) s.visible = i === v.filmFrame; });
    if (!root.current.visible) return;
    materials.trim.uniforms.uWind.value=id==='taekwondo'&&!calm?.20:0;
    Object.values(materials).forEach(m => {
      m.uniforms.uViewport.value.set(size.width*gl.getPixelRatio(),size.height*gl.getPixelRatio()); m.uniforms.uDpr.value = gl.getPixelRatio(); m.uniforms.uTime.value = calm ? 0 : v.filmTime;
      m.uniforms.uVisibility.value = v.visibility; m.uniforms.uScatter.value = v.scatter;
    });
  }, -.5);
  return <group ref={root} visible={false}>{scenes.map((scene, shot) => {
    const formation = id === 'shaolin' && shot === 0;
    const count = formation ? 7 : shot === 2 && id === 'taekwondo' ? 3 : 2;
    return <group key={shot} ref={node => { shots.current[shot] = node; }}>
      <points geometry={scene.environment.far} material={materials.far} frustumCulled={false} renderOrder={1} />
      <points geometry={scene.environment.mid} material={materials.middle} frustumCulled={false} renderOrder={2} />
      <points geometry={scene.environment.near} material={materials.near} frustumCulled={false} renderOrder={8} />
      {Array.from({ length: count }, (_, role) => {
        const x = formation ? (role % 4 - 1.5) * 1.9 + Math.floor(role / 4) * .95 : count === 3 ? [-1.45, 1.45, 0][role] : (role - .5) * 2.1;
        const z = formation ? -Math.floor(role / 4) * 2 : 0;
        const facing = count === 2 ? (role === 0 ? 1.12 : -1.12) : 0;
        return <Practitioner key={role} id={id} shot={shot} at={[x, 0, z]} role={role} facing={facing} material={materials.actor} accentMaterial={materials.trim} visual={visual} calm={calm} />;
      })}
      <StageAtmosphere id={id} shot={shot} visual={visual}/>
      <points geometry={scene.haze} material={materials.fog} frustumCulled={false} renderOrder={9} />
    </group>;
  })}</group>;
}
