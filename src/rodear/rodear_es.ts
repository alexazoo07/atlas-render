// "¿Cuántos países hacen falta para RODEAR a ESPAÑA?" — con narración (Cartesia, voz del usuario, tal cual).
// Datos: tools/rodear/solve.mjs (buscador de anillos en proyección equivalente) → src/rodear/data_es.json.
// Superficies oficiales: Wikipedia, "List of countries and dependencies by area" (dic. 2026).
import { Video } from '../engine/builder';
import type { ThumbV } from '../engine/Thumb';
import { C } from '../engine/theme';
import { geoBox } from '../engine/world';
import { WORLD, FULL, FR } from '../engine/tour';
import { kit, CATS } from './kit';
import VO from './vo_rodear-es.json';

import { AREA_ES } from './areas';
export { AREA_ES };
const SLUG = 'rodear-es';
const v = new Video(SLUG, '¿Cuántos países hacen falta para RODEAR a ESPAÑA?').setFps(60);
const K = kit(v, 'es', SLUG, VO as Record<string, number>, AREA_ES, AREA_ES.ES);
const { D, S, reg, talk, stop, attempt, tbb, grow } = K;
const SPAIN = grow(tbb as [number, number, number, number], 0.9);
const IBERIA = geoBox(-14, 31, 9, 47);

// ================= GANCHO =================
v.hero(0.05, 9999, 'ES', { label: 'ESPAÑA', mood: 'wow' });
v.flag(0.05, ['ES'], 0.4);
v.cam(0, WORLD, { dur: 0, ...FULL });
{
  const { t, e } = talk(['h1', 'h2'], { box: IBERIA, mood: 'shocked' });
  v.title2(t + 0.1, t + 4.2, ['¿Cuántos países hacen falta', 'para *RODEAR*', 'a *ESPAÑA*?'], [C.white, C.gold, C.no]);
  K.ring(t + 1.0, e, []);
  // destellos de piezas candidatas
  ['s:RU', 's:CN', 's:NO', 's:IT'].forEach((k, i) => { const a = e - 4.2 + i * 0.9; K.R.pieces.push({ src: 'es', key: k, t0: a, fly0: a + 0.05, fly1: a + 0.7, t1: a + 0.85 }); v.s2(a, 'whoosh', 0.3); });
  K.cam(e - 4.4, grow(tbb as [number, number, number, number], 6), 1.4);
  reg('El reto');
}
// ================= REGLAS =================
{
  const { t, e } = talk(['r1', 'r2', 'r3', 'r4'], { box: IBERIA, mood: 'happy' });
  v.legend(t + 0.2, e - 0.2, 'LAS REGLAS', [
    { color: C.gold, label: '1', desc: 'Tamaño real: mover y girar, nunca encoger' },
    { color: C.orange, label: '2', desc: 'No se pueden pisar entre ellos' },
    { color: C.purple, label: '3', desc: 'Todos tienen que tocar a España' },
    { color: C.yes, label: '4', desc: 'Anillo cerrado: ni un hueco al mar' },
  ]);
  K.ring(e - K.d('r4') + 1.2, e + 0.2, []);
  reg('Las reglas');
}
const HUD0 = S.T;
// ================= VECINOS REALES =================
{
  const N = D.results.neighbors;
  const { t, e } = talk(['n1', 'n2', 'n3'], { box: geoBox(-12, 29, 8, 48), mood: 'wow' });
  const t2 = t + 0.35 + K.d('n1') + 0.15, t3 = t2 + K.d('n2') + 0.15;
  ['PT', 'FR', 'AD'].forEach((id, i) => { v.flag(t + 1.2 + i * 0.6, [id], 0.3); v.s2(t + 1.2 + i * 0.6, 'pop', 0.4); v.face(t + 1.3 + i * 0.6, e, id, 'happy', { scale: id === 'AD' ? 0.4 : 0.8 }); });
  v.flag(t2 + 0.4, ['MA'], 0.3); v.face(t2 + 0.5, e, 'MA', 'wow', { scale: 0.8 }); v.s2(t2 + 0.4, 'pop', 0.4);
  K.ring(t + 0.5, e, ['PT', 'FR', 'AD', 'MA'].map((id, i) => ({ t: id === 'MA' ? t2 + 0.6 : t + 1.3 + i * 0.6, a0: N.arcs[id][0], a1: N.arcs[id][1], color: C.yes })));
  v.big(t3 + 0.3, e - 0.2, '204°', 'de 360° tapados', C.yes);
  v.fill(e, ['PT', 'FR', 'AD', 'MA'], C.land, 0.4);
  K.vs.push({ t: t3 + 0.3, l: 204, r: 156 }); K.ledDeg.push({ t: t3 + 0.3, v: 204 });
  K.vs.push({ t: e, l: 0, r: 360 }); K.ledDeg.push({ t: e, v: 0 });
  reg('Sus vecinos reales');
}
// ================= UNO CONTRA UNO =================
{
  const { t, e } = talk(['s1'], { box: IBERIA, ribbon: ['UNO CONTRA UNO', '¿cuánto tapa cada país?', C.purple], mood: 'shocked' });
  v.s2(t + 0.1, 'riser', 0.35);
  void e;
}
const order1 = ['AD', 'LU', 'CH', 'BE', 'NL', 'IS', 'PT', 'PL', 'AT', 'DE', 'GR', 'FR', 'GB', 'UA', 'TR'];
const order2 = ['FI', 'IT', 'EG', 'SE', 'SA', 'LY', 'ZA', 'JP', 'DZ', 'MN', 'CO', 'CD', 'PE', 'NO', 'KZ'];
const order3 = ['AR', 'CL', 'CA', 'MX', 'AU', 'US', 'IN', 'BR', 'CN'];
for (const id of order1) stop(id, `${id}_a`, `${id}_b`);
reg('Uno contra uno: pequeños');
{
  const { t, e } = talk(['sub1'], { box: IBERIA, mood: 'happy' });
  v.subscribe(t + 0.2, e - 0.1);
}
for (const id of order2) stop(id, `${id}_a`, `${id}_b`);
reg('Uno contra uno: medianos');
for (const id of order3) stop(id, `${id}_a`, `${id}_b`);
stop('RU', 'RU_a', 'RU_b', { climax: true, hold: 0.6 });
reg('Uno contra uno: gigantes');
talk(['t1', 't2'], { box: IBERIA, ribbon: ['¡SOLO ES IMPOSIBLE!', 'récord: Rusia, 268°', C.no], mood: 'cry' });
// ================= ANILLOS =================
attempt('pequenos', 'p_i', 'p_o', { label: 'MENOS DE 100.000 KM²', color: C.teal, extraLines: ['p_m'] });
reg('Intento 1: pequeños');
attempt('europa', 'e_i', 'e_o', { label: 'EUROPA (SIN RUSIA)', color: C.orange, extraLines: ['e_m'] });
reg('Intento 2: Europa');
{ const { t, e } = talk(['sub2'], { box: IBERIA, mood: 'happy' }); v.subscribe(t + 0.1, e, true); }
attempt('sinrusia', 'x_i', 'x_o', { label: 'EL MUNDO SIN RUSIA', color: C.purple });
reg('Intento 3: sin Rusia');
attempt('todos', 'c_i', 'c_o', { label: '¡SIN LÍMITES!', color: C.no, climax: true, extraLines: ['c_m'] });
reg('El mínimo absoluto');
// ================= CIERRE =================
{
  const len = K.d('q1') + 0.9, t = K.blk(len), e = t + len;
  v.cam(t - 0.3, IBERIA, { dur: 1.2, ...FR, pad: 0 });
  K.say(t + 0.3, 'q1');
  v.outro(t, e - 0.05, '¿Con qué países rodearías tú a España?');
  v.heroMood(t + 0.2, 'happy');
}
export const RES_DUR = Math.ceil(S.T * 10) / 10;
const DUR = RES_DUR;
v.soundtrack(DUR, ['pixel_peeker_polka', 'life_of_riley', 'carefree', 'wallpaper'], 0.2);
K.hud(HUD0);
void CATS; void SPAIN;
export const rodearEs = v.end(DUR, 'Natural Earth · superficies: Wikipedia/ONU · cálculo propio');

export const rodearEsThumbs: ThumbV[] = [
  { layout: 'hero', top: '¿CUÁNTOS PAÍSES', bottom: '*RODEAN A ESPAÑA?*', accent: '#FFD23F', bg: { kind: 'map', view: geoBox(-30, 25, 45, 62), flags: ["ES"], faces: [] }, hero: { kind: 'country', id: 'ES', mood: 'shocked', glow: '#FFD23F' }, x: 640, y: 380, size: 430, rays: true },
  { layout: 'number', top: '¡SOLO HACEN FALTA', big: '¿?', bigColor: '#FFD23F', accent: '#FF4B3E', bottom: '*PARA ENCERRAR ESPAÑA!*', bg: { kind: 'dark' }, hero: { kind: 'country', id: 'ES', mood: 'terror', glow: '#FF3B30' }, size: 380 },
  { layout: 'versus', top: '¿LA *ENCIERRA*?', accent: '#FFD23F', left: { hero: { kind: 'country', id: 'ES', mood: 'terror', glow: '#4BE07F' }, bg: { kind: 'sea' }, label: 'ESPAÑA', labelColor: '#4BE07F' }, right: { hero: { kind: 'country', id: 'RU', mood: 'evil', glow: '#FF3B30' }, bg: { kind: 'dark' }, label: '268°', labelColor: '#FF4B3E' }, size: 460 },
  { layout: 'grid', top: '¿QUIÉN RODEA', bottom: '*A ESPAÑA?*', accent: '#FFD23F', bg: { kind: 'sea' }, grid: { ids: ['RU', 'CN', 'US', 'BR', 'IN', 'ES'], moods: ['evil', 'cool', 'angry', 'happy', 'wow', 'terror'] } },
  { layout: 'hero', top: '¡RODEAR A ESPAÑA', bottom: '*SIN DEJAR MAR!*', accent: '#4BE07F', bg: { kind: 'dark' }, hero: { kind: 'country', id: 'RU', silhouette: true, mark: '¿268°?', glow: '#FF2D2D' }, x: 640, y: 370, size: 640, rays: false },
];
