import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { Html, OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitImpl } from 'three-stdlib';
import * as THREE from 'three';
import type { MountainArenaId as ArenaId } from './model';
import { approachPath, canReturnByZoom, mountainArenas, OVERVIEW_EYE, OVERVIEW_TARGET, WELCOME_EYE, WELCOME_TARGET, qualityFraction, safeCameraPoint, smoothstep, stagePose,
  type CameraCommand, type MountainArena, type Phase, type Quality, type Vec3 } from './model';
import { makeAtmosphere, makeClouds, makeContours, makeDepthTerrain, makeMountainField, makeSurroundingMountains, makeTrail } from './geometry';
import { ArrivalMist } from './ArrivalMist';
import { KendoFilm } from './KendoFilm';
import { SumoFilm } from './SumoFilm';
import { MartialFilm } from './MartialFilm';
import { BoxingFilm } from './BoxingFilm';
import { isTrainingFilm, trainingFilmPose, trainingFilms } from './trainingFilm';
import {isDirectedFilm,isRitualShot,directorLens,parallaxEye,PARALLAX_DAMPING} from './cinemaRig';
import { particleTransition } from './transition';
import { createFieldMaterial } from './materials';

const WORLD_UP = new THREE.Vector3(0, 1, 0);

type Props = { command: CameraCommand; phase: Phase; arena: MountainArena | null; language: 'zh' | 'en'; quality: Quality; calm: boolean; sparring: boolean; suspended?: boolean; kendoShot?: number; kendoPaused?: boolean;
  filmShot: number; filmPaused: boolean; onFilmShotReady: (shot: number) => void; onFilmShotEnd: (shot: number) => void;
  onEnter: (id: ArenaId) => void; onHover: (id: ArenaId | null) => void; onArrive: (id: ArenaId) => void; onOverview: () => void;
  onProgress: (value: number) => void; onPullBack: () => void; onChapter: () => void; onEncounter: () => void; onReady: () => void; onError: (message: string) => void; onToggleSparring: () => void };
type Visual = { arrival: number; visibility: number; page: number; scatter: number; stage: number; activeStage: ArenaId | null; time: number; fightTime: number; pointer: THREE.Vector3; pointerInside: boolean; cinemaPointer: THREE.Vector2;
  ripple: THREE.Vector3; rippleAt: number; hovered: ArenaId | null; filmFrame: number; filmTime: number };
type VRef = MutableRefObject<Visual>;

function CameraJourney({ command, phase, arena, visual, controls, calm, filmShot, filmPaused, onFilmShotReady, onFilmShotEnd, onArrive, onOverview, onProgress, onPullBack, onChapter, onEncounter }: Props & { visual: VRef; controls: MutableRefObject<OrbitImpl | null> }) {
  const { camera } = useThree();
  const savedOverview = useRef({ eye: new THREE.Vector3(...OVERVIEW_EYE), target: new THREE.Vector3(...OVERVIEW_TARGET) });
  const phaseRef = useRef(phase); phaseRef.current = phase;
  const callbacks = useRef({ onArrive, onOverview, onProgress, onPullBack, onChapter, onEncounter }); callbacks.current = { onArrive, onOverview, onProgress, onPullBack, onChapter, onEncounter };
  const animation = useRef<{ start: number; duration: number; curve: THREE.Curve<THREE.Vector3>; targetFrom: THREE.Vector3; targetTo: THREE.Vector3;
    kind: CameraCommand['kind']; arenaId?: ArenaId; pageFrom: number; stageSwapped?: boolean } | null>(null);
  const lens = useRef('');
  const directorPointer=useRef(new THREE.Vector2());
  const lastDirectorReport=useRef(0);
  const filmCut = useRef<{ fromEye: THREE.Vector3; fromTarget: THREE.Vector3; toEye: THREE.Vector3; toTarget: THREE.Vector3; elapsed: number; shot: number; fromFov?:number; toFov?:number } | null>(null);
  const now = useRef(0), lastReport = useRef(0), returnIssued = useRef(false);
  const calmRef = useRef(calm); calmRef.current = calm;
  useEffect(() => {
    const c = controls.current;
    if (!c) return;
    filmCut.current = null;
    const currentEye = camera.position.clone();
    const currentTarget = c.target.clone();
    // Discard residual orbit velocity so it cannot reappear at the end of a flight.
    const damping = c.enableDamping; c.enableDamping = false; c.update(); c.enableDamping = damping;
    camera.position.copy(currentEye); c.target.copy(currentTarget);
    returnIssued.current = false;
    if (command.kind === 'begin') {
      animation.current = { start: performance.now() / 1000, duration: calmRef.current ? .9 : 6.2,
        curve: new THREE.CatmullRomCurve3([currentEye, new THREE.Vector3(26, 92, 198), new THREE.Vector3(14, 68, 158), new THREE.Vector3(...OVERVIEW_EYE)]),
        targetFrom: currentTarget, targetTo: new THREE.Vector3(...OVERVIEW_TARGET), kind: 'begin', pageFrom: 0 };
    } else if (command.kind === 'chapter' || command.kind === 'encounter') {
      animation.current = { start: performance.now() / 1000, duration: calmRef.current ? .35 : 2.6,
        curve: new THREE.LineCurve3(currentEye, currentEye.clone()), targetFrom: currentTarget, targetTo: currentTarget.clone(),
        kind: command.kind, pageFrom: visual.current.page };
    } else if (command.kind === 'enter') {
      const targetArena = mountainArenas.find((a) => a.id === command.id);
      if (!targetArena) return;
      if (!animation.current && visual.current.stage < .02) savedOverview.current = { eye: currentEye.clone(), target: currentTarget.clone() };
      const pose = stagePose(targetArena);
      animation.current = { start: performance.now() / 1000, duration: calmRef.current ? .55 : 3.8,
        curve: new THREE.CatmullRomCurve3(approachPath(currentEye.toArray() as Vec3, targetArena).map((v) => new THREE.Vector3(...v))),
        targetFrom: currentTarget, targetTo: new THREE.Vector3(...pose.target), kind: 'enter', arenaId: targetArena.id,
        pageFrom: visual.current.page };
    } else if (command.kind === 'return' || command.kind === 'reset') {
      const destination = command.kind === 'reset' ? { eye: new THREE.Vector3(...OVERVIEW_EYE), target: new THREE.Vector3(...OVERVIEW_TARGET) } : savedOverview.current;
      if (command.sequence === 0) {
        camera.position.set(...WELCOME_EYE); c.target.set(...WELCOME_TARGET); c.update(); return;
      }
      const lift = new THREE.Vector3(currentEye.x * 1.18, Math.max(currentEye.y + 22, 58), currentEye.z * 1.18);
      animation.current = { start: performance.now() / 1000, duration: calmRef.current ? .45 : 3.2, curve: new THREE.CatmullRomCurve3([currentEye, lift, destination.eye.clone()]),
        targetFrom: currentTarget, targetTo: destination.target.clone(), kind: command.kind, pageFrom: visual.current.page };
    } else {
      const offset = currentEye.clone().sub(currentTarget);
      const stage = phaseRef.current === 'arena';
      const distance = THREE.MathUtils.clamp(offset.length() * (command.direction === 1 ? .82 : 1.22), stage ? 6.8 : 66, stage ? 22 : 215);
      const end = currentTarget.clone().add(offset.normalize().multiplyScalar(distance));
      animation.current = { start: performance.now() / 1000, duration: calmRef.current ? .1 : .4, curve: new THREE.LineCurve3(currentEye, end),
        targetFrom: currentTarget, targetTo: currentTarget.clone(), kind: 'zoom', pageFrom: visual.current.page };
    }
    c.enabled = false;
  }, [command, camera, controls, visual]);

  useFrame(({ size,gl }, delta) => {
    if (camera instanceof THREE.PerspectiveCamera && size.width && size.height) {
      const { activeStage: stage, filmFrame } = visual.current;
      const offset = stage === 'kendo' ? .095 : stage === 'sumo' ? (filmFrame === 0 ? .012 : .07) : stage === 'boxing' ? .058 : 0;
      const key = `${stage}/${isTrainingFilm(stage) ? filmFrame : ''}/${size.width}x${size.height}`;
      if (lens.current !== key) {
        lens.current = key;
        const aspect = size.width / size.height;
        const stageFov = stage && stage !== 'kendo' ? Math.min(82, 2 * Math.atan(Math.tan(22 * Math.PI / 180) / Math.min(1, aspect)) * 180 / Math.PI) : 44;
        camera.fov = isTrainingFilm(stage) ? trainingFilms[stage].lens(filmFrame, aspect) : stageFov;
        if (offset) camera.setViewOffset(size.width, size.height, 0, Math.round(size.height * offset), size.width, size.height);
        else camera.clearViewOffset();
        camera.updateProjectionMatrix();
      }
    }
    // Each command records a fresh monotonic start, including after the game releases the GPU.
    now.current = performance.now() / 1000;
    const c = controls.current;
    if (!c) return;
    const tween = animation.current;
    if (tween) {
      c.enabled = false;
      const t = Math.min(1, Math.max(0, (now.current - tween.start) / tween.duration));
      const ease = tween.kind === 'zoom' || tween.kind === 'begin' ? smoothstep(0, 1, t) : smoothstep(.37, .53, t);
      const raw = tween.curve.getPoint(ease);
      const isPage = tween.kind === 'chapter' || tween.kind === 'encounter';
      // The film stage has its own floor and the mountain is hidden during a chapter transition.
      const inFilm = (isPage && isTrainingFilm(visual.current.activeStage)) || (isTrainingFilm(tween.arenaId) && t >= .46);
      if (inFilm) camera.position.copy(raw);
      else camera.position.set(...safeCameraPoint(raw.toArray() as Vec3));
      c.target.lerpVectors(tween.targetFrom, tween.targetTo, ease);
      camera.lookAt(c.target);
      const morph = particleTransition(t, tween.pageFrom, tween.kind === 'chapter' ? 1 : 0, calmRef.current);
      if (tween.kind === 'begin') visual.current.arrival = t;
      visual.current.page = morph.page;
      visual.current.scatter = tween.kind === 'zoom' || tween.kind === 'begin' ? 0 : morph.scatter;
      visual.current.visibility = tween.kind === 'zoom' || tween.kind === 'begin' ? 1 : morph.visibility;
      if (t >= .46 && tween.kind === 'enter') {
        if (!tween.stageSwapped && isTrainingFilm(tween.arenaId)) {
          visual.current.filmFrame = 0;
          visual.current.filmTime = 0;
        }
        tween.stageSwapped = true;
        visual.current.activeStage = tween.arenaId!;
        visual.current.stage = 1;
      } else if (t >= .46 && tween.kind !== 'zoom' && !isPage) {
        visual.current.stage = 0;
        visual.current.activeStage = null;
      }
      if (now.current - lastReport.current > .08) { callbacks.current.onProgress(t); lastReport.current = now.current; }
      if (t >= 1) {
        animation.current = null; c.enabled = true; c.update(); callbacks.current.onProgress(1);
        visual.current.scatter = 0;
        if (tween.kind === 'chapter') callbacks.current.onChapter();
        else if (tween.kind === 'encounter') callbacks.current.onEncounter();
        else if (tween.kind === 'enter') callbacks.current.onArrive(tween.arenaId!);
        else if (tween.kind !== 'zoom') { visual.current.stage = 0; visual.current.activeStage = null; callbacks.current.onOverview(); }
      }
    } else if (phase === 'details' && arena && isTrainingFilm(arena.id) && visual.current.activeStage === arena.id) {
      const frame = visual.current;
      c.enabled = false;
      if (!filmCut.current && frame.filmFrame !== filmShot) {
        const pose = trainingFilmPose(arena, filmShot);
        filmCut.current = { shot: filmShot, elapsed: 0, fromEye: camera.position.clone(), fromTarget: c.target.clone(),
          toEye: new THREE.Vector3(...pose.eye), toTarget: new THREE.Vector3(...pose.target),
          ...(isDirectedFilm(arena.id)&&camera instanceof THREE.PerspectiveCamera?{fromFov:camera.fov,toFov:directorLens(arena.id,filmShot,size.width/size.height)}:{}) };
        if(isDirectedFilm(arena.id))directorPointer.current.set(0,0);
      }
      const cut = filmCut.current;
      if (cut) {
        cut.elapsed += Math.min(delta, .08);
        const t = Math.min(1, cut.elapsed / (calm ? .28 : 1.65));
        // Travel toward the next composition as the old shot disperses.
        const ease = smoothstep(.09, .81, t);
        camera.position.lerpVectors(cut.fromEye, cut.toEye, ease);
        c.target.lerpVectors(cut.fromTarget, cut.toTarget, ease);
        camera.lookAt(c.target);
        if(camera instanceof THREE.PerspectiveCamera&&cut.fromFov!==undefined&&cut.toFov!==undefined){camera.fov=THREE.MathUtils.lerp(cut.fromFov,cut.toFov,ease);camera.updateProjectionMatrix();}
        const morph = particleTransition(t, 0, 0, calm);
        frame.scatter = morph.scatter;
        frame.visibility = morph.visibility;
        if (t >= .46) { frame.filmFrame = cut.shot; frame.filmTime = 0; }
        if (t === 1) {
          filmCut.current = null;
          onFilmShotReady(cut.shot);
        }
      } else if (!document.hidden && (!filmPaused || (arena.id === 'boxing' && frame.filmFrame === 2))) {
        const previous = frame.filmTime;
        frame.filmTime += Math.min(delta, .25);
        const animatedCamera = !isDirectedFilm(arena.id) && frame.filmFrame === 0;
        if (animatedCamera && !calm) {
          const pose = trainingFilmPose(arena, frame.filmFrame, frame.filmTime);
          camera.position.set(...pose.eye);
          c.target.set(...pose.target);
          camera.lookAt(c.target);
        }
        const duration = trainingFilms[arena.id].shots[frame.filmFrame].duration / 1000;
        if (duration && previous < duration && frame.filmTime >= duration) onFilmShotEnd(frame.filmFrame);
      }
      if(!filmCut.current&&isDirectedFilm(arena.id)){
        const pose=trainingFilmPose(arena,frame.filmFrame,calm?0:frame.filmTime);
        const pointer=visual.current.pointerInside&&!calm?visual.current.cinemaPointer:new THREE.Vector2();
        directorPointer.current.lerp(pointer,PARALLAX_DAMPING);
        camera.position.set(...parallaxEye(pose.eye,pose.target,directorPointer.current.x,directorPointer.current.y,arena.elevation+.32));
        c.target.set(...pose.target);camera.lookAt(c.target);
        if(camera instanceof THREE.PerspectiveCamera){camera.fov=directorLens(arena.id,frame.filmFrame,size.width/size.height,calm?0:frame.filmTime);camera.updateProjectionMatrix();}
        if(import.meta.env.DEV&&now.current-lastDirectorReport.current>.15){
          gl.domElement.dataset.director=JSON.stringify({arena:arena.id,shot:frame.filmFrame,time:frame.filmTime,eye:camera.position.toArray(),target:c.target.toArray(),baseEye:pose.eye,parallax:directorPointer.current.toArray(),paused:filmPaused,ritual:isRitualShot(arena.id,frame.filmFrame)});
          lastDirectorReport.current=now.current;
        }
      }
    } else {
      if (phaseRef.current === 'overview') {
        c.target.x = THREE.MathUtils.clamp(c.target.x, -18, 18);
        c.target.z = THREE.MathUtils.clamp(c.target.z, -18, 18);
        const safe = safeCameraPoint(camera.position.toArray() as Vec3);
        camera.position.set(...safe);
      }
      if (canReturnByZoom(phaseRef.current, c.getDistance(), false) && !returnIssued.current) { returnIssued.current = true; callbacks.current.onPullBack(); }
    }
  }, -2);
  return <OrbitControls ref={controls} makeDefault target={phase === 'welcome' ? WELCOME_TARGET : OVERVIEW_TARGET} enablePan={phase === 'overview'}
    enabled={phase === 'overview' || phase === 'arena'} enableDamping dampingFactor={.075} rotateSpeed={.5} panSpeed={.5} zoomSpeed={.7}
    minDistance={phase === 'arena' ? 6.8 : phase === 'overview' ? 66 : .1} maxDistance={phase === 'arena' ? 22 : phase === 'overview' ? 230 : 600}
    minPolarAngle={phase === 'arena' ? .98 : phase === 'overview' ? .48 : 0} maxPolarAngle={arena?.id === 'kendo' ? Math.PI : phase === 'arena' ? 1.48 : phase === 'overview' ? 1.39 : Math.PI}
    minAzimuthAngle={phase === 'arena' && arena ? arena.angle - .6 : -Infinity} maxAzimuthAngle={phase === 'arena' && arena ? arena.angle + .6 : Infinity} />;
}

function Field({ geometry, visual, layer = 'world', quality, calm, arenaId }: { geometry: THREE.BufferGeometry; visual: VRef; layer?: 'world' | 'stage'; quality: Quality; calm: boolean; arenaId?: ArenaId }) {
  const ref = useRef<THREE.Points>(null);
  const material = useMemo(() => createFieldMaterial(layer === 'world' ? .0024 : .009, layer === 'world' ? 1 : 0), [layer]);
  const opacity = useRef(layer === 'world' ? 1 : 0);
  const { gl } = useThree();
  useEffect(() => () => material.dispose(), [material]);
  useFrame(() => {
    const v = visual.current;
    const target = layer === 'world' ? 1 - v.stage : v.activeStage === arenaId ? v.stage : 0;
    opacity.current = target;
    const u = material.uniforms;
    u.uTime.value = calm ? 0 : v.time; u.uDpr.value = gl.getPixelRatio(); u.uVisibility.value = opacity.current * v.visibility;
    u.uAssembly.value = layer === 'world' ? 1 - v.stage * .8 : .15 + v.stage * .85;
    u.uScatter.value = calm ? 0 : v.scatter; u.uPage.value = layer === 'stage' ? v.page : 0;
    u.uScale.value = layer === 'world' ? 4.35 : 2.4;
    u.uMotion.value = calm ? 0 : 1;
    u.uPointer.value.copy(v.pointer); u.uRipple.value.copy(v.ripple); u.uRippleAge.value = v.time - v.rippleAt;
    if (v.hovered) {
      const a = mountainArenas.find((item) => item.id === v.hovered);
      u.uFocus.value.set(a?.x ?? 1e5, a?.elevation ?? 1e5, a?.z ?? 1e5); u.uHover.value = a ? 1 : 0;
    } else if (u.uHover.value !== 0) {
      u.uFocus.value.set(1e5, 1e5, 1e5); u.uHover.value = 0;
    }
    if (ref.current) ref.current.visible = opacity.current > .003;
  });
  // All fields share the current density setting, including the repeated stage backdrop.
  useEffect(() => { geometry.setDrawRange(0, Math.floor(geometry.getAttribute('position').count * qualityFraction(quality))); }, [geometry, quality]);
  return <points ref={ref} geometry={geometry} material={material} frustumCulled={false} renderOrder={2} />;
}

function Hotspot({ arena, index, visual, language, phase, onEnter, onHover }: { arena: MountainArena; index: number; visual: VRef; language: 'zh' | 'en'; phase: Phase; onEnter: Props['onEnter']; onHover: Props['onHover'] }) {
  const ring = useRef<THREE.Mesh>(null), floor = useRef<THREE.Mesh>(null), label = useRef<HTMLDivElement>(null);
  const lastAlpha = useRef(-1), lastInteractive = useRef(false);
  useFrame(() => {
    const v = visual.current, hovered = v.hovered === arena.id;
    const baseVis = (1 - v.stage) * (1 - v.scatter) * v.visibility * smoothstep(.82, 1, v.arrival);
    if (ring.current) {
      ring.current.visible = baseVis > .005;
      if (ring.current.visible) {
        ring.current.scale.setScalar(hovered ? 1 + Math.sin(v.time * 2) * .035 : 1);
        (ring.current.material as THREE.MeshBasicMaterial).opacity = (hovered ? .85 : .28) * baseVis;
      }
    }
    if (floor.current) {
      floor.current.visible = baseVis > .005;
      if (floor.current.visible) (floor.current.material as THREE.MeshBasicMaterial).opacity = .22 * baseVis;
    }
    if (label.current) {
      const alpha = (1 - smoothstep(.05, .48, v.stage)) * (1 - v.scatter) * v.visibility * smoothstep(.82, 1, v.arrival);
      const interactive = phase === 'overview' && alpha > .8;
      if (Math.abs(alpha - lastAlpha.current) > .005) {
        lastAlpha.current = alpha;
        label.current.style.opacity = alpha.toFixed(3);
        label.current.style.visibility = alpha < .01 ? 'hidden' : 'visible';
      }
      if (interactive !== lastInteractive.current) {
        lastInteractive.current = interactive;
        label.current.style.pointerEvents = interactive ? 'auto' : 'none';
      }
    }
  });
  const enter = (event: ThreeEvent<MouseEvent>) => { if (event.delta > 5 || phase !== 'overview') return; event.stopPropagation(); onEnter(arena.id); };
  return <group position={[arena.x, arena.elevation + .13, arena.z]}>
    <mesh ref={floor} rotation={[-Math.PI / 2, 0, 0]} onClick={enter} onPointerOver={(e) => { if (phase !== 'overview') return; e.stopPropagation(); onHover(arena.id); }} onPointerOut={() => onHover(null)}>
      <circleGeometry args={[4.5, 48]} /><meshBasicMaterial color="#fdfcf5" transparent opacity={.22} depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
    <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} position={[0, .06, 0]}>
      <ringGeometry args={[4.15, 4.28, 60]} /><meshBasicMaterial color={visual.current.hovered === arena.id ? '#c23d2a' : '#737a6e'} transparent opacity={.28} depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
    <Html center position={[0, 4.4, 0]} zIndexRange={[14, 11]}>
      <div ref={label} className={`mountain-marker ${visual.current.hovered === arena.id ? 'hovered' : ''}`}>
        <button aria-label={language === 'zh' ? arena.cn : arena.en} onPointerEnter={() => onHover(arena.id)} onPointerLeave={() => onHover(null)}
          disabled={phase !== 'overview'} onClick={(e) => { e.stopPropagation(); onEnter(arena.id); }}>
          <small>0{index + 1}</small><span>{language === 'zh' ? arena.cn : arena.en}<em>· {language === 'zh' ? arena.place : arena.placeEn}</em></span>
        </button><i /><b aria-hidden="true" />
      </div>
    </Html>
  </group>;
}

const mountainPaper = new THREE.Color('#fdfcf5');
const boxingBackdrop = new THREE.Color('#fdfcf5');

function MountainScene(props: Props & { visual: VRef }) {
  const { visual, quality, calm, phase } = props;
  const controls = useRef<OrbitImpl | null>(null), depthMesh = useRef<THREE.Mesh>(null), contour = useRef<THREE.LineSegments>(null), trail = useRef<THREE.Line>(null);
  const surroundings = useMemo(makeSurroundingMountains, []);
  const mountain = useMemo(makeMountainField, []), depth = useMemo(makeDepthTerrain, []), contours = useMemo(makeContours, []), route = useMemo(makeTrail, []);
  const trailObject = useMemo(() => new THREE.Line(route, new THREE.LineBasicMaterial({ color: '#8a9373', transparent: true, opacity: .3, depthWrite: false })), [route]);
  const air = useMemo(() => makeAtmosphere(), []), clouds = useMemo(() => makeClouds(), []);
  const boxingShade = useRef(0);
  const lastRayPtr = useRef({ x: 99, y: 99 });
  const ray = useMemo(() => new THREE.Raycaster(), []), plane = useMemo(() => new THREE.Plane(), []), hit = useMemo(() => new THREE.Vector3(), []);
  useEffect(() => () => { [surroundings, mountain, depth, contours, route, air, clouds].forEach((g) => g.dispose()); }, [surroundings, mountain, depth, contours, route, air, clouds]);
  useEffect(() => () => trailObject.material.dispose(), [trailObject]);
  useFrame((state, delta) => {
    const v = visual.current;
    const backdrop = state.scene.background;
    boxingShade.current = THREE.MathUtils.damp(boxingShade.current, v.activeStage === 'boxing' ? 1 : 0, 9, delta);
    if (backdrop instanceof THREE.Color) backdrop.lerpColors(mountainPaper, boxingBackdrop, boxingShade.current);
    v.time += Math.min(delta, .05);
    if (props.sparring && !calm) v.fightTime += Math.min(delta, .05);
    const arena = mountainArenas.find((a) => a.id === v.activeStage);
    if (v.pointerInside && !v.stage) {
      if (Math.abs(state.pointer.x - lastRayPtr.current.x) + Math.abs(state.pointer.y - lastRayPtr.current.y) > .001) {
        lastRayPtr.current.x = state.pointer.x;
        lastRayPtr.current.y = state.pointer.y;
        plane.set(WORLD_UP, -(arena ? arena.elevation + 1.1 : 22));
        ray.setFromCamera(state.pointer, state.camera);
        if (ray.ray.intersectPlane(plane, hit)) v.pointer.copy(hit); else v.pointer.setScalar(1e5);
      }
    } else v.pointer.setScalar(1e5);
    if (depthMesh.current) {
      const m = depthMesh.current.material as THREE.MeshLambertMaterial;
      m.opacity = .075 * (1 - v.stage) * (1 - v.scatter) * v.visibility; m.depthWrite = v.stage < .65 && v.scatter < .1 && v.visibility > .95; depthMesh.current.visible = v.stage < .98;
    }
    if (contour.current) (contour.current.material as THREE.LineBasicMaterial).opacity = .14 * (1 - v.stage) * (1 - v.scatter) * v.visibility;
    if (trail.current) (trail.current.material as THREE.LineBasicMaterial).opacity = .2 * (1 - v.stage) * (1 - v.scatter) * v.visibility;
  }, -1);
  // Lazy-mount ONLY the active arena's 3D film (eliminates 5 idle film scenes & ~80% startup GPU memory!)
  const activeArena = props.arena;
  return <>
    <color attach="background" args={['#fdfcf5']} />
    <ambientLight intensity={1.6} color="#fdfcf5" /><directionalLight position={[-30, 80, 40]} intensity={1.25} color="#fffcf0" />
    <CameraJourney {...props} controls={controls} />
    <mesh ref={depthMesh} geometry={depth} renderOrder={0} onClick={(e) => { if (e.delta < 5) { visual.current.ripple.copy(e.point); visual.current.rippleAt = visual.current.time; } }}>
      <meshLambertMaterial color="#e8ece0" transparent opacity={.11} depthWrite side={THREE.DoubleSide} />
    </mesh>
    <ArrivalMist visual={visual} calm={calm} />
    <Field geometry={surroundings} visual={visual} quality={quality} calm={calm} />
    <Field geometry={mountain} visual={visual} quality={quality} calm={calm} />
    <Field geometry={air} visual={visual} quality={quality} calm={calm} />
    <Field geometry={clouds} visual={visual} quality={quality} calm={calm} />
    <lineSegments ref={contour} geometry={contours} renderOrder={1}><lineBasicMaterial color="#6e7c6a" transparent opacity={.16} depthWrite={false} /></lineSegments>
    <primitive ref={trail} object={trailObject} />
    {mountainArenas.map((arena, index) => <Hotspot key={arena.id} arena={arena} index={index} visual={visual} language={props.language} phase={phase} onEnter={props.onEnter} onHover={props.onHover} />)}
    {activeArena && <group key={`stage-${activeArena.id}`} position={[activeArena.x, activeArena.elevation + .2, activeArena.z]} rotation={[0, activeArena.id === 'kendo' ? Math.PI : activeArena.angle, 0]}>
      {activeArena.id === 'kendo' ? <KendoFilm visual={visual} shot={props.kendoShot ?? 0} paused={calm || !!props.kendoPaused} />
        : activeArena.id === 'sumo' ? <SumoFilm visual={visual} calm={calm} />
        : activeArena.id === 'boxing' ? <BoxingFilm visual={visual} calm={calm} />
        : <MartialFilm id={activeArena.id} visual={visual} calm={calm} />}
    </group>}
  </>;
}

export default function MountainWorld(props: Props) {
  const visual = useRef<Visual>({ arrival: props.phase === 'welcome' ? 0 : 1, visibility: 1, page: 0, scatter: 0, stage: 0, activeStage: null, time: 0, fightTime: .5, pointer: new THREE.Vector3(1e5, 1e5, 1e5), pointerInside: false, cinemaPointer: new THREE.Vector2(),
    ripple: new THREE.Vector3(), rippleAt: -100, hovered: null, filmFrame: 0, filmTime: 0 });
  const hovered = useRef<ArenaId | null>(null);
  const onHover = (id: ArenaId | null) => { visual.current.hovered = id; hovered.current = id; props.onHover(id); };
  const phase = useRef(props.phase); phase.current = props.phase;
  const wheelIntent = useRef(0);
  return <div className="mountain-canvas" onPointerMove={(event) => {
      visual.current.pointerInside = true;
      const r=event.currentTarget.getBoundingClientRect();
      visual.current.cinemaPointer.set(THREE.MathUtils.clamp((event.clientX-r.left)/r.width*2-1,-1,1),THREE.MathUtils.clamp(1-(event.clientY-r.top)/r.height*2,-1,1));
    }} onPointerLeave={() => { visual.current.pointerInside = false; onHover(null); }}
    onWheelCapture={(e) => {
      if (phase.current !== 'overview' || !hovered.current || e.deltaY > 0) { wheelIntent.current = 0; return; }
      wheelIntent.current += -e.deltaY;
      if (wheelIntent.current > 100) { props.onEnter(hovered.current); wheelIntent.current = 0; }
    }}>
    <Canvas frameloop={props.phase === 'game' || props.suspended ? 'never' : props.phase === 'welcome' ? 'demand' : 'always'} camera={{ position: WELCOME_EYE, fov: 44, near: .1, far: 1500 }} dpr={[1, 1.25]} gl={{ antialias: false, alpha: false, powerPreference: 'high-performance' }}
      fallback={<span>此瀏覽器無法顯示三維畫布 / Canvas unavailable</span>} onCreated={({ gl }) => {
        gl.setClearColor('#fdfcf5');
        gl.debug.onShaderError = (webgl, program, vertex, fragment) => props.onError([
          'Particle shader failed to compile', webgl.getShaderInfoLog(vertex), webgl.getShaderInfoLog(fragment), webgl.getProgramInfoLog(program),
        ].filter(Boolean).join('\n'));
        props.onReady();
      }}>
      <MountainScene {...props} onHover={onHover} visual={visual} />
    </Canvas>
  </div>;
}
