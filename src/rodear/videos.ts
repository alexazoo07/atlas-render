import type { Spec } from '../engine/builder';
import type { ThumbV } from '../engine/Thumb';
import { rodearEs, rodearEsThumbs } from './rodear_es';
import { rodearCo, rodearCoThumbs } from './rodear_co';
import { rodearEsShort } from './rodear_es_short';
import { rodearCoShort } from './rodear_co_short';
export const RVIDEOS: { spec: Spec; thumbs: ThumbV[] }[] = [
  { spec: rodearEs, thumbs: rodearEsThumbs },
  { spec: rodearCo, thumbs: rodearCoThumbs },
  { spec: rodearEsShort, thumbs: [] },
  { spec: rodearCoShort, thumbs: [] },
];
