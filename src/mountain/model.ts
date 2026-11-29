import { arenaExperiences } from '../experiences/registry';
import type { ArenaId } from '../data';
import { isTrainingFilm, trainingFilmPose } from './trainingFilm';

export type MountainArenaId = ArenaId | 'kendo';
export type Phase = 'welcome' | 'arrival' | 'overview' | 'approach' | 'arena' | 'details' | 'returning' | 'opening' | 'closing' | 'game';
export type Quality = 'airy' | 'balanced' | 'full';
export type Vec3 = [number, number, number];
export type MountainArena = {
  id: MountainArenaId; cn: string; en: string; place: string; placeEn: string;
  x: number; z: number; elevation: number; angle: number; color: string;
  line: string; lineEn: string; invitation: string;
  media: { sceneUrl: string | null; actorUrl: string | null; filmUrl: string | null; ambientAudio: string | null; stageAudio: string | null };
};
export type CameraCommand = { sequence: number; kind: 'begin' | 'enter' | 'return' | 'zoom' | 'reset' | 'chapter' | 'encounter'; id?: MountainArenaId; direction?: number };

export function smoothstep(a: number, b: number, value: number) {
  const t = Math.max(0, Math.min(1, (value - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

// Distant layered Shan-Shui ranges stretching across all horizons for boundless immersion
export const OUTER_PEAKS = [
  [-132, -118, 66, 48], [12, -172, 92, 54], [142, -112, 76, 50],
  [-214, 18, 56, 62], [208, 16, 72, 58], [-134, 158, 49, 64],
  [136, 174, 56, 68], [-292, -195, 94, 70], [238, -268, 108, 82],
] as const;

export function outerHeight(x: number, z: number) {
  let h = -2.5;
  for (const [px, pz, height, width] of OUTER_PEAKS) {
    const distance = ((x - px) ** 2 + (z - pz) ** 2) / (width * width);
    h += height * Math.exp(-distance * 1.42);
  }
  return h + Math.sin(x * 0.029 + z * 0.018) * 2.8 + Math.cos(x * 0.014 - z * 0.022) * 1.8;
}

/**
 * S-curved central valley centerline x(z) matching Figma Page 3 Artboard 1 (`01 · 山海總圖`).
 */
export function valleyCenterX(z: number) {
  return 2 + Math.sin(z * 0.052 + 0.35) * 14 - smoothstep(-10, 58, z) * 5;
}

/**
 * Sculpted Shan-Shui heightfield matching Figma Artboard 1:
 *  - Towering pine-crested main peak right-of-center (x ≈ +9, z ≈ -24, height ≈ 56)
 *  - Rear misty horizon ranges behind the peak
 *  - Gentle rolling left bamboo slope (x ≈ -36..-12, z ≈ -6..+44)
 *  - Dramatic steeper dark-pine right mountain flank sweeping toward foreground-right (x ≈ +32..+72)
 *  - Luminous S-curved terraced valley basin carved cleanly through the center toward foreground
 */
export function rawHeight(x: number, z: number) {
  // 1. Towering central-right main peak + secondary shoulder peak
  const mainPeak = 55 * Math.exp(-(((x - 9) ** 2) / 560 + ((z + 24) ** 2) / 480));
  const rearShoulder = 24 * Math.exp(-(((x + 26) ** 2) / 760 + ((z + 32) ** 2) / 620));
  const farLeftRidge = 20 * Math.exp(-(((x + 56) ** 2) / 900 + ((z + 18) ** 2) / 860));

  // 2. Rolling left bamboo slope extending smoothly toward the left margin
  const leftSlope = 19 * Math.exp(-(((x + 38) ** 2) / 920 + ((z - 16) ** 2) / 1150));

  // 3. Dramatic steeper right pine ridge hugging the right & lower-right flank
  const rightRidgeUpper = 33 * Math.exp(-(((x - 50) ** 2) / 680 + ((z + 4) ** 2) / 920));
  const rightRidgeLower = 28 * Math.exp(-(((x - 46) ** 2) / 640 + ((z - 36) ** 2) / 840));

  // 4. Carve the luminous S-curved central valley basin between the left & right slopes
  const vx = valleyCenterX(z);
  const valleyDist = Math.abs(x - vx);
  const valleyMask = smoothstep(-24, 2, z) * (1 - smoothstep(82, 128, z));
  const valleyCarve = Math.exp(-(valleyDist * valleyDist) / 420) * valleyMask;

  // Delicate calligraphic terrain ripples (subtle contour undulation)
  const detail = Math.sin(x * 0.16 + z * 0.09) * Math.cos(z * 0.14 - x * 0.05) * 1.45;
  const terraceRipple = Math.sin((valleyDist * 0.55) + z * 0.06) * 0.35 * valleyCarve;

  const coreRaw = mainPeak + rearShoulder + farLeftRidge + leftSlope + rightRidgeUpper + rightRidgeLower + detail;
  const coreCarved = coreRaw * (1 - 0.62 * valleyCarve) + terraceRipple - 1.5;

  const outerBlend = smoothstep(66, 108, Math.hypot(x, z));
  return Math.max(-1.2, coreCarved) + outerHeight(x, z) * outerBlend;
}

const definitions = [
  { id: 'shaolin',   cn: '少林',   en: 'Shaolin',   place: '松風院', placeEn: 'Pinewind Court',     x: -18, z: -20, color: '#4a5a49', line: '拳從靜處起，山風替你記住每一招。', lineEn: 'A quiet stance. A mountain breeze. Every movement leaves an echo.', invitation: '先站穩，再聽山風。' },
  { id: 'wingchun',  cn: '詠春',   en: 'Wing Chun', place: '聽竹坪', placeEn: 'Listening Grove',    x: 8,   z: 10,  color: '#637560', line: '寸勁落在竹影間，前方留出一處空地。', lineEn: 'Short strikes meet long shadows in a clearing among the bamboo.', invitation: '一寸之間，自有天地。' },
  { id: 'taekwondo', cn: '跆拳道', en: 'Taekwondo', place: '雲石台', placeEn: 'Cloudstone Terrace', x: -16, z: 22,  color: '#737a6e', line: '一聲喝，驚起林梢幾片新葉。', lineEn: 'A sharp breath. A few new leaves rise above the grove.', invitation: '讓一聲呼吸，穿過雲霧。' },
  { id: 'boxing',    cn: '拳擊',   en: 'Boxing',    place: '回聲谷', placeEn: 'Echo Hollow',        x: 4,   z: 40,  color: '#5a6b59', line: '拳風繞過山坳，在竹海裡兜一圈再回來。', lineEn: 'A swift cross circles the hollow and returns as an echo.', invitation: '跟著腳步，找自己的節奏。' },
  { id: 'sumo',      cn: '相撲',   en: 'Sumo',      place: '大地席', placeEn: 'Earth Ring',         x: 34,  z: 26,  color: '#4e5b4c', line: '腳步一沉，整片山林都輕輕晃了一下。', lineEn: 'A grounded step. Even the mountain seems to sway.', invitation: '腳下是山，心中是定。' },
  { id: 'kendo',     cn: '劍道',   en: 'Kendo',     place: '御風台', placeEn: 'Windborne Terrace',  x: 38,  z: -16, color: '#384839', line: '御劍乘風，在竹影之間讀懂來勢。', lineEn: 'Ride the wind. Read the next move among the bamboo.', invitation: '循著劍意，進入御風。' },
] as const;

export const mountainArenas: MountainArena[] = definitions.map((a) => ({
  ...a,
  elevation: rawHeight(a.x, a.z),
  angle: Math.atan2(a.x, a.z),
  media: a.id === 'kendo' ? { sceneUrl: null, actorUrl: null, filmUrl: null, ambientAudio: null, stageAudio: null } : arenaExperiences[a.id].assets,
}));

export function terrainHeight(x: number, z: number) {
  let y = rawHeight(x, z);
  for (const arena of mountainArenas) {
    const distance = Math.hypot(x - arena.x, z - arena.z);
    const flat = 1 - smoothstep(4.1, 7, distance);
    y = y * (1 - flat) + arena.elevation * flat;
  }
  return y;
}

export function nearClearing(x: number, z: number, padding = 0) {
  return mountainArenas.some((a) => Math.hypot(x - a.x, z - a.z) < 4.7 + padding);
}

export function randomSource(seed: number) {
  let state = seed >>> 0;
  return () => { state = (Math.imul(1664525, state) + 1013904223) >>> 0; return state / 4294967296; };
}

// Arrival & Overview camera offset slightly left so the mountain rests harmoniously right-of-title (zero pin/copy overlap)
export const WELCOME_EYE: Vec3 = [22, 118, 248];
export const WELCOME_TARGET: Vec3 = [-8, 28, -32];
export const OVERVIEW_EYE: Vec3 = [-8, 48, 126];
export const OVERVIEW_TARGET: Vec3 = [-12, 18, -8];

export function stagePose(arena: MountainArena): { eye: Vec3; target: Vec3 } {
  if (isTrainingFilm(arena.id)) return trainingFilmPose(arena, 0);
  if (arena.id === 'kendo') {
    const y = arena.elevation + 3.1;
    return { eye: [arena.x, y, arena.z - 11.2], target: [arena.x, y, arena.z + 30] };
  }
  return {
    eye: [arena.x + Math.sin(arena.angle) * 8.4, arena.elevation + 3.6, arena.z + Math.cos(arena.angle) * 8.4],
    target: [arena.x, arena.elevation + 1.4, arena.z],
  };
}

export function safeCameraPoint(point: Vec3): Vec3 {
  return [point[0], Math.max(point[1], terrainHeight(point[0], point[2]) + 2.8), point[2]];
}

export function approachPath(start: Vec3, arena: MountainArena): Vec3[] {
  const end = stagePose(arena).eye;
  const outer: Vec3 = [arena.x + Math.sin(arena.angle) * 25, arena.elevation + 23, arena.z + Math.cos(arena.angle) * 25];
  return [
    start,
    safeCameraPoint([start[0] * 0.65 + outer[0] * 0.35, Math.max(start[1], outer[1]) + 9, start[2] * 0.65 + outer[2] * 0.35]),
    safeCameraPoint(outer),
    end,
  ];
}

export function qualityFraction(quality: Quality) { return quality === 'airy' ? 0.48 : quality === 'balanced' ? 0.73 : 1; }
export function canReturnByZoom(phase: Phase, distance: number, animating: boolean) { return phase === 'arena' && !animating && distance > 19.5; }

export type AudioIntent = { kind: 'near' | 'enter' | 'leave' | 'enabled'; arenaId?: MountainArenaId; enabled: boolean };
export function dispatchAudioIntent(detail: AudioIntent) {
  window.dispatchEvent(new CustomEvent<AudioIntent>('wudao:audio', { detail }));
}
