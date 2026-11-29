import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { Group, Object3D, ShaderMaterial, Vector3 } from 'three';
import { makeBoxingFigure, makeBoxingHaze, makeBoxingMist, makeBoxingSet, makeSpeedBag, speedBagPivot, type BoxingFigureKind } from './boxingGeometry';
import { kendoPrintMaterial, asKendoCloud } from './kendoPrint';
import {StageAtmosphere} from './StageAtmosphere';
import {updateLimbSmear,type SmearHistory} from './limbSmear';
import { pushUpPose } from './biomechanics';
import { martialBeat } from './inkMotion';
import { InkTrail, InkShadow, type InkSample } from './InkEffects';
import { smoothstep, type Vec3 } from './model';

type FilmVisual = { activeStage: string | null; filmFrame: number; filmTime: number; scatter: number; visibility: number };
const up = new Vector3(0, 1, 0);
const direction = new Vector3();

function placeSegment(part: Object3D, from: Vec3, to: Vec3) {
  part.position.set(...from);
  direction.set(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  part.scale.y = Math.max(.02, direction.length());
  part.quaternion.setFromUnitVectors(up, direction.normalize());
}

function Boxer({ kind, at, material, gloveMaterial = material, visual, calm, rotation = 0 }: {
  kind: BoxingFigureKind; at: Vec3; material: ShaderMaterial; gloveMaterial?: ShaderMaterial;
  visual: MutableRefObject<FilmVisual>; calm: boolean; rotation?: number;
}) {
  const actor = useRef<Group>(null), torso = useRef<Group>(null);
  const sample = useRef<InkSample>({tips:[],burst:false,time:0,scatter:0,visibility:0});
  const moving=useMemo(()=>material.clone(),[material]),previous=useRef<SmearHistory>(null);
  useEffect(()=>()=>moving.dispose(),[moving]);
  const joints = useRef<(Group | null)[]>([]);
  const geometry = useMemo(() => makeBoxingFigure(kind), [kind]);
  useEffect(() => () => Object.values(geometry).forEach(g => g.dispose()), [geometry]);
  const shadow = kind === 'coach' || kind === 'corner';

  useFrame(() => {
    const root = actor.current, chest = torso.current, parts = joints.current;
    if (!root?.parent?.visible || !visual.current.visibility || !chest) return;
    const t = calm ? 0 : visual.current.filmTime;
    const beat = martialBeat(t, kind === 'speed' ? 2.0 : 3.6);
    const pace = kind === 'hood' ? beat.extension : 0;
    const rocking = kind === 'speed' ? beat.extension : 0;
    root.position.set(at[0] + pace * .34, at[1] - Math.abs(pace) * .036, at[2] + pace * .06);
    root.rotation.y = rotation + pace * .18 + rocking * .045;
    chest.position.set(0, .032 * rocking, 0);
    chest.rotation.set(.05 * pace, 0, .04 * pace);
    chest.updateMatrix();

    const point = (x: number, y: number, z: number): Vec3 => new Vector3(x, y, z).applyMatrix4(chest.matrix).toArray();
    for (let i = 0; i < 2; i++) {
      const s = i === 0 ? -1 : 1, offset = i * 6;
      const shoulder = point(s * .225, .604, .025);
      const hip = point(s * .139, .006, -.018);
      const strike = shadow ? 0 : Math.max(0, martialBeat(t, kind === 'speed' ? 2.0 : 3.6, i * (kind === 'speed' ? 1 : 1.8)).extension);
      let elbow = point(s * (.25 - strike * .04), shadow ? .30 : .39 + .20 * strike, shadow ? .11 : .18 + .28 * strike);
      let hand = point(s * (.165 - strike * .056), shadow ? .26 : .70 + (kind === 'speed' ? .27 : .035) * strike, shadow ? .20 : .20 + .46 * strike);
      let knee = point(s * .177, -.42, .05 + s * pace * .11);
      let foot = point(s * .19, -.87, .07 + s * pace * .24);
      const [upperArm, lowerArm, palm, upperLeg, lowerLeg, shoe] = parts.slice(offset, offset + 6);
      if (!upperArm || !lowerArm || !palm || !upperLeg || !lowerLeg || !shoe) continue;
      placeSegment(upperArm, shoulder, elbow);
      placeSegment(lowerArm, elbow, hand);
      palm.position.set(...hand);
      if(i===0) sample.current={tips:[new Vector3(...hand)],burst:beat.burst&&!shadow,time:t,scatter:visual.current.scatter,visibility:visual.current.visibility};
      placeSegment(upperLeg, hip, knee);
      placeSegment(lowerLeg, knee, foot);
      shoe.position.set(...foot);
    }
    if(sample.current.tips[0])previous.current=updateLimbSmear(moving,material,previous.current,sample.current.tips[0],t,beat.burst&&!shadow,parts[1]);
  }, -.1);

  const limbParts = [geometry.arm, geometry.forearm, geometry.glove, geometry.thigh, geometry.calf, geometry.shoe];
  return <group ref={actor} position={at}>
    <group position={[0,-at[1],0]}><InkShadow visual={visual}/></group><InkTrail sample={sample}/>
    <group ref={torso}><points geometry={geometry.body} material={material} frustumCulled={false} renderOrder={shadow ? 4 : 6} /></group>
    {[...limbParts, ...limbParts].map((part, index) => <group key={index} ref={node => { joints.current[index] = node; }}>
      <points geometry={part} material={index===1||index===2?moving:part === geometry.glove ? gloveMaterial : material} frustumCulled={false} renderOrder={shadow ? 4 : 6} />
    </group>)}
  </group>;
}


function PushUpBoxer({material,visual,calm}:{material:ShaderMaterial;visual:MutableRefObject<FilmVisual>;calm:boolean}) {
 const torso=useRef<Group>(null),parts=useRef<(Group|null)[]>([]);
 const geometry=useMemo(()=>makeBoxingFigure('strength'),[]);
 useEffect(()=>()=>Object.values(geometry).forEach(g=>g.dispose()),[geometry]);
 useFrame(()=>{
  if(!torso.current||visual.current.activeStage!=='boxing'||visual.current.filmFrame!==2)return;
  const p=pushUpPose(calm?0:visual.current.filmTime);
  torso.current.position.copy(p.hip);torso.current.quaternion.copy(p.rotation);
  for(let i=0;i<2;i++){
   const [upper,lower,palm,thigh,calf,toe]=parts.current.slice(i*6,i*6+6);if(!upper||!lower||!palm||!thigh||!calf||!toe)continue;
   placeSegment(upper,p.shoulders[i].toArray(),p.elbows[i].toArray());placeSegment(lower,p.elbows[i].toArray(),p.hands[i].toArray());
   palm.position.copy(p.hands[i]);placeSegment(thigh,p.hips[i].toArray(),p.knees[i].toArray());placeSegment(calf,p.knees[i].toArray(),p.ankles[i].toArray());
   toe.position.copy(p.toes[i]);toe.quaternion.setFromUnitVectors(up,p.axis);
  }
 },-.1);
 const limbParts=[geometry.arm,geometry.forearm,geometry.glove,geometry.thigh,geometry.calf,geometry.shoe];
 return <group position={[-.18,0,.2]} rotation={[0,-.12,0]}><InkShadow visual={visual}/>
  <group ref={torso}><points geometry={geometry.body} material={material} renderOrder={6}/></group>
  {[...limbParts,...limbParts].map((g,i)=><group key={i} ref={node=>{parts.current[i]=node;}}><points geometry={g} material={material} renderOrder={7}/></group>)}
 </group>;
}

export function BoxingFilm({ visual, calm }: { visual: MutableRefObject<FilmVisual>; calm: boolean }) {
  const root = useRef<Group>(null), ring = useRef<Group>(null), gym = useRef<Group>(null), training = useRef<Group>(null), bag = useRef<Group>(null);
  const sets = useMemo(() => [0, 1, 2].map(shot => Object.fromEntries(Object.entries(makeBoxingSet(shot)).map(([key,g])=>[key,asKendoCloud(g,true)]))), []);
  const mist = useMemo(() => [0, 1, 2].map(shot => asKendoCloud(makeBoxingMist(shot),true)), []);
  const haze = useMemo(() => [0, 1, 2].map(shot => ({
    rear: asKendoCloud(makeBoxingHaze(shot, false),true),
    foreground: asKendoCloud(makeBoxingHaze(shot, true),true),
  })), []);
  const bagGeometry = useMemo(()=>asKendoCloud(makeSpeedBag(),true), []);
  const materials = useMemo(() => ({
    roomPixels: kendoPrintMaterial(9.6,.50,true), structurePixels: kendoPrintMaterial(9.6,.65,true),
    boxerPixels: kendoPrintMaterial(5.4), stancePixels: kendoPrintMaterial(5.4), coachPixels: kendoPrintMaterial(5.4,.85),
    actionPixels: kendoPrintMaterial(5.4), mistPixels: kendoPrintMaterial(9.6,.025,true),
    rearHaze: kendoPrintMaterial(9.6,.015,true), floorHaze: kendoPrintMaterial(9.6,.015,true),
  }), []);
  useEffect(() => () => {
    sets.forEach(set => Object.values(set).forEach(geo => geo.dispose()));
    mist.forEach(geo => geo.dispose());
    haze.forEach(layer => { layer.rear.dispose(); layer.foreground.dispose(); });
    bagGeometry.dispose();
    Object.values(materials).forEach(material => material.dispose());
  }, [sets, mist, haze, bagGeometry, materials]);
  const { roomPixels, structurePixels, boxerPixels, stancePixels, coachPixels, actionPixels, mistPixels, rearHaze } = materials;

  useFrame(({ gl, size }) => {
    const state = visual.current, active = state.activeStage === 'boxing' && state.visibility > .001;
    if (!root.current) return;
    root.current.visible = active;
    ring.current!.visible = active && state.filmFrame === 0;
    gym.current!.visible = active && state.filmFrame === 1;
    training.current!.visible = active && state.filmFrame === 2;
    if (!active) return;
    const t = calm ? 0 : state.filmTime;
    if (bag.current) {
      const pulse = smoothstep(.2, .70, t);
      bag.current.rotation.set(pulse * .13 * Math.sin(t * 8.4 + .38), 0, pulse * .29 * Math.sin(t * 8.4));
    }
    for (const material of Object.values(materials)) {
      material.uniforms.uViewport.value.set(size.width*gl.getPixelRatio(),size.height*gl.getPixelRatio()); material.uniforms.uDpr.value = gl.getPixelRatio();
      material.uniforms.uVisibility.value = state.visibility;
      material.uniforms.uScatter.value = state.scatter;
      material.uniforms.uTime.value = t;
    }
  }, -.5);

  return <group ref={root} visible={false}>
    <group ref={ring} visible={false}><StageAtmosphere id="boxing" shot={0} visual={visual}/>
      <points geometry={haze[0].rear} material={rearHaze} frustumCulled={false} renderOrder={1} />
      <points geometry={mist[0]} material={mistPixels} frustumCulled={false} renderOrder={1} />
      <points geometry={sets[0].room} material={roomPixels} frustumCulled={false} renderOrder={2} />
      <points geometry={sets[0].props} material={structurePixels} frustumCulled={false} renderOrder={3} />
      <Boxer kind="hood" at={[-1.35, .94, -.45]} rotation={1.15} material={boxerPixels} gloveMaterial={actionPixels} visual={visual} calm={calm} />


    </group>
    <group ref={gym} visible={false}><StageAtmosphere id="boxing" shot={1} visual={visual}/>
      <points geometry={haze[1].rear} material={rearHaze} frustumCulled={false} renderOrder={1} />
      <points geometry={mist[1]} material={mistPixels} frustumCulled={false} renderOrder={1} />
      <points geometry={sets[1].room} material={roomPixels} frustumCulled={false} renderOrder={2} />
      <points geometry={sets[1].props} material={structurePixels} frustumCulled={false} renderOrder={3} />
      <Boxer kind="speed" at={[-.74, .98, .23]} rotation={1.36} material={boxerPixels} gloveMaterial={actionPixels} visual={visual} calm={calm} />
      <Boxer kind="coach" at={[1.30, 1, -.55]} rotation={-.73} material={coachPixels} visual={visual} calm={calm} />
      <group ref={bag} position={speedBagPivot}><points geometry={bagGeometry} material={actionPixels} frustumCulled={false} renderOrder={7} /></group>

    </group>
    <group ref={training} visible={false}><StageAtmosphere id="boxing" shot={2} visual={visual}/>
      <points geometry={haze[2].rear} material={rearHaze} frustumCulled={false} renderOrder={1} />
      <points geometry={mist[2]} material={mistPixels} frustumCulled={false} renderOrder={1} />
      <points geometry={sets[2].room} material={roomPixels} frustumCulled={false} renderOrder={2} />
      <points geometry={sets[2].props} material={structurePixels} frustumCulled={false} renderOrder={3} />
      <Boxer kind="corner" at={[-2.04, .82, -1.8]} rotation={.55} material={coachPixels} visual={visual} calm={calm} />
      <PushUpBoxer material={stancePixels} visual={visual} calm={calm}/>

    </group>
  </group>;
}
