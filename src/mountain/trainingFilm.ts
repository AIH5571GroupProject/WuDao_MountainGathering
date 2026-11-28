import { boxingCameraPose, boxingLens, boxingShots } from './boxingShots';
import { sumoCameraPose, sumoLens, sumoShots } from './sumoShots';
import {directorLens} from './cinemaRig';
import type { MountainArena } from './model';
import { martialCameraPose, martialFilms } from './martialShots';

export type TrainingFilmId = 'sumo' | 'boxing' | 'shaolin' | 'wingchun' | 'taekwondo';

export function isTrainingFilm(id: string | null | undefined): id is TrainingFilmId {
  return id === 'sumo' || id === 'boxing' || id === 'shaolin' || id === 'wingchun' || id === 'taekwondo';
}

export const trainingFilms = {
  sumo: { shots: sumoShots, pose: sumoCameraPose, lens: sumoLens },
  boxing: { shots: boxingShots, pose: boxingCameraPose, lens: boxingLens },
  shaolin: { shots: martialFilms.shaolin, pose: martialCameraPose, lens: (shot:number,aspect:number)=>directorLens('shaolin',shot,aspect) },
  wingchun: { shots: martialFilms.wingchun, pose: martialCameraPose, lens: (shot:number,aspect:number)=>directorLens('wingchun',shot,aspect) },
  taekwondo: { shots: martialFilms.taekwondo, pose: martialCameraPose, lens: (shot:number,aspect:number)=>directorLens('taekwondo',shot,aspect) },
};

export function trainingFilmPose(arena: MountainArena, shot: number, time = 0) {
  if (!isTrainingFilm(arena.id)) throw new Error('Unknown training film');
  return trainingFilms[arena.id].pose(arena, shot, time);
}
