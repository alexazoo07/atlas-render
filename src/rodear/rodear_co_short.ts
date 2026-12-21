// SHORT vertical (1080x1920, 9:16 nativo) de "¿Cuántos países hacen falta para RODEAR a COLOMBIA?"
import { Video } from '../engine/builder';
import { C } from '../engine/theme';
import { geoBox } from '../engine/world';
import { kit } from './kit';
import { AREA_CO } from './areas';
import VO from './vo_rodear-co-short.json';

const SLUG = 'rodear-co-short';
const FRS = { left: 0.04, right: 0.12, top: 0.34, bottom: 0.36 };
const v = new Video(SLUG, '¿Cuántos países hacen falta para RODEAR a COLOMBIA? (Short)').setFps(60).short();
const K = kit(v, 'co', SLUG, VO as Record<string, number>, AREA_CO, AREA_CO.CO, FRS);
v.hero(0.05, 999, 'CO', { x: 200, y: 520, size: 270, label: 'COLOMBIA', mood: 'shocked' });
v.flag(0.05, ['CO'], 0.3);
v.cam(0, geoBox(-84, -6, -64, 14), { dur: 0, ...FRS, pad: 0 });
{
  const { t, e } = K.talk(['sh1'], { box: geoBox(-84, -6, -64, 14), mood: 'shocked' });
  v.title2(t + 0.05, e, ['¿Cuántos países', 'para *RODEAR*', 'a *COLOMBIA*?'], [C.white, C.gold, C.no]);
  K.ring(t + 0.8, e + 0.3, []);
}
K.stop('CN', 'shCN_a', 'shCN_b');
K.attempt('todos', 'sh3', 'sh4', { label: '¡SOLO TRES!', color: C.no, climax: false, gap: 1.0 });
{
  const len = K.d('sh5') + 0.8, t = K.blk(len), e = t + len;
  K.say(t + 0.2, 'sh5');
  v.ribbon(t + 0.1, e - 0.1, '¡VÍDEO COMPLETO!', C.purple, 'en el canal', '▶');
  v.heroMood(t + 0.2, 'happy');
}
export const RCO_SHORT_DUR = Math.ceil(K.S.T * 10) / 10;
v.soundtrack(RCO_SHORT_DUR, ['pixel_peeker_polka'], 0.18);
v.versusBar({ t0: 0.5, t1: RCO_SHORT_DUR, left: 'TAPADO', right: 'MAR ABIERTO', lc: C.yes, rc: '#3D9BE9', steps: K.vs });
export const rodearCoShort = v.end(RCO_SHORT_DUR, 'Natural Earth · cálculo propio');
