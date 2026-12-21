// "¿Cuántos países hacen falta para RODEAR a COLOMBIA?" — con narración (Cartesia, voz del usuario, tal cual).
// Datos: tools/rodear/solve.mjs (buscador de anillos en proyección equivalente) → src/rodear/data_co.json.
// Superficies oficiales: Wikipedia, "List of countries and dependencies by area" (dic. 2026).
import { Video } from '../engine/builder';
import type { ThumbV } from '../engine/Thumb';
import { C } from '../engine/theme';
import { geoBox } from '../engine/world';
import { WORLD, FULL, FR } from '../engine/tour';
import { kit, CATS } from './kit';
import VO from './vo_rodear-co.json';

import { AREA_CO } from './areas';
const SLUG = 'rodear-co';
const v = new Video(SLUG, '¿Cuántos países hacen falta para RODEAR a COLOMBIA?').setFps(60);
const K = kit(v, 'co', SLUG, VO as Record<string, number>, AREA_CO, AREA_CO.CO);
const { D, S, reg, talk, stop, attempt, tbb, grow } = K;
const SPAIN = grow(tbb as [number, number, number, number], 0.9);
const IBERIA = geoBox(-86, -8, -62, 16);

// ================= GANCHO =================
v.hero(0.05, 9999, 'CO', { label: 'COLOMBIA', mood: 'wow' });
v.flag(0.05, ['CO'], 0.4);
v.cam(0, WORLD, { dur: 0, ...FULL });
{
  const { t, e } = talk(['h1', 'h2'], { box: IBERIA, mood: 'shocked' });
  v.title2(t + 0.1, t + 4.2, ['¿Cuántos países hacen falta', 'para *RODEAR*', 'a *COLOMBIA*?'], [C.white, C.gold, C.no]);
  K.ring(t + 1.0, e, []);
  // destellos de piezas candidatas
  ['s:CN', 's:BR', 's:CL', 's:MX'].forEach((k, i) => { const a = e - 4.2 + i * 0.9; K.R.pieces.push({ src: 'es', key: k, t0: a, fly0: a + 0.05, fly1: a + 0.7, t1: a + 0.85 }); v.s2(a, 'whoosh', 0.3); });
  K.cam(e - 4.4, grow(tbb as [number, number, number, number], 6), 1.4);
  reg('El reto');
}
// ================= REGLAS =================
{
  const { t, e } = talk(['r1', 'r2', 'r3', 'r4'], { box: IBERIA, mood: 'happy' });
  v.legend(t + 0.2, e - 0.2, 'LAS REGLAS', [
    { color: C.gold, label: '1', desc: 'Tamaño real: mover y girar, nunca encoger' },
    { color: C.orange, label: '2', desc: 'No se pueden pisar entre ellos' },
    { color: C.purple, label: '3', desc: 'Todos tienen que tocar a Colombia' },
    { color: C.yes, label: '4', desc: 'Anillo cerrado: ni un hueco al mar' },
  ]);
  K.ring(e - K.d('r4') + 1.2, e + 0.2, []);
  reg('Las reglas');
}
const HUD0 = S.T;
// ================= VECINOS REALES =================
{
  const N = D.results.neighbors;
  const { t, e } = talk(['n1', 'n2', 'n3'], { box: geoBox(-92, -18, -52, 16), mood: 'wow' });
  const t2 = t + 0.35 + K.d('n1') + 0.15, t3 = t2 + K.d('n2') + 0.15;
  const NB = ['VE', 'BR', 'PE', 'EC', 'PA'];
  NB.forEach((id, i) => { const ti = t2 + 0.1 + i * 0.5; v.flag(ti, [id], 0.3); v.s2(ti, 'pop', 0.4); v.face(ti + 0.1, e, id, 'happy', { scale: id === 'PA' ? 0.5 : 0.8 }); });
  K.ring(t + 0.5, e, NB.map((id, i) => ({ t: t2 + 0.2 + i * 0.5, a0: N.arcs[id][0], a1: N.arcs[id][1], color: C.yes })));
  v.big(t3 + 0.3, e - 0.2, '275°', 'de 360° tapados', C.yes);
  v.fill(e, NB, C.land, 0.4);
  K.vs.push({ t: t3 + 0.3, l: 275, r: 85 }); K.ledDeg.push({ t: t3 + 0.3, v: 275 });
  K.vs.push({ t: e, l: 0, r: 360 }); K.ledDeg.push({ t: e, v: 0 });
  reg('Sus vecinos reales');
}
// ================= UNO CONTRA UNO =================
{
  const { t, e } = talk(['s1'], { box: IBERIA, ribbon: ['UNO CONTRA UNO', '¿cuánto tapa cada país?', C.purple], mood: 'shocked' });
  v.s2(t + 0.1, 'riser', 0.35);
  void e;
}
const order1 = ['SV', 'EC', 'SR', 'GT', 'CR', 'NI', 'UY', 'PA', 'GY', 'PL', 'DE', 'FR', 'PY', 'ES', 'GB', 'UA', 'FI', 'CU', 'IT'];
const order2 = ['EG', 'TR', 'BO', 'SE', 'JP', 'VE', 'PE', 'SA', 'MN', 'DZ', 'NO', 'KZ', 'CD'];
const order3 = ['AR', 'MX', 'CL', 'CA', 'US', 'IN', 'AU', 'BR', 'RU'];
for (const id of order1) stop(id, `${id}_a`, `${id}_b`);
reg('Uno contra uno: pequeños');
{
  const { t, e } = talk(['sub1'], { box: IBERIA, mood: 'happy' });
  v.subscribe(t + 0.2, e - 0.1);
}
for (const id of order2) stop(id, `${id}_a`, `${id}_b`);
reg('Uno contra uno: medianos');
for (const id of order3) stop(id, `${id}_a`, `${id}_b`);
stop('CN', 'CN_a', 'CN_b', { climax: true, hold: 0.6 });
reg('Uno contra uno: gigantes');
talk(['t1', 't2'], { box: IBERIA, ribbon: ['¡SOLO ES IMPOSIBLE!', 'récord: China, 224°', C.no], mood: 'cry' });
// ================= ANILLOS =================
attempt('pequenos', 'p_i', 'p_o', { label: 'PAÍSES PEQUEÑOS', color: C.teal });
reg('Intento 1: pequeños');
attempt('latam', 'l_i', 'l_o', { label: 'LATINOAMÉRICA', color: C.orange });
reg('Intento 2: Latinoamérica');
{ const { t, e } = talk(['sub2'], { box: IBERIA, mood: 'happy' }); v.subscribe(t + 0.1, e, true); }
attempt('todos', 'c_i', 'c_o', { label: '¡SIN LÍMITES!', color: C.no, climax: true, extraLines: ['c_m'] });
reg('El mínimo absoluto');
// ================= CIERRE =================
{
  const len = K.d('q1') + 0.9, t = K.blk(len), e = t + len;
  v.cam(t - 0.3, IBERIA, { dur: 1.2, ...FR, pad: 0 });
  K.say(t + 0.3, 'q1');
  v.outro(t, e - 0.05, '¿Con qué países rodearías tú a Colombia?');
  v.heroMood(t + 0.2, 'happy');
}
export const RCO_DUR = Math.ceil(S.T * 10) / 10;
const DUR = RCO_DUR;
v.soundtrack(DUR, ['pixel_peeker_polka', 'life_of_riley', 'carefree', 'wallpaper'], 0.2);
K.hud(HUD0);
void CATS; void SPAIN;
export const rodearCo = v.end(DUR, 'Natural Earth · superficies: Wikipedia/ONU · cálculo propio');

export const rodearCoThumbs: ThumbV[] = [
  { layout: 'hero', top: '¿CUÁNTOS PAÍSES', bottom: '*RODEAN A COLOMBIA?*', accent: '#FFD23F', bg: { kind: 'map', view: geoBox(-100, -25, -40, 20), flags: ["CO"], faces: [] }, hero: { kind: 'country', id: 'CO', mood: 'shocked', glow: '#FFD23F' }, x: 640, y: 380, size: 430, rays: true },
  { layout: 'number', top: '¡SOLO HACEN FALTA', big: '¿?', bigColor: '#FFD23F', accent: '#FF4B3E', bottom: '*PARA ENCERRAR COLOMBIA!*', bg: { kind: 'dark' }, hero: { kind: 'country', id: 'CO', mood: 'terror', glow: '#FF3B30' }, size: 380 },
  { layout: 'versus', top: '¿LA *ENCIERRA*?', accent: '#FFD23F', left: { hero: { kind: 'country', id: 'CO', mood: 'terror', glow: '#4BE07F' }, bg: { kind: 'sea' }, label: 'COLOMBIA', labelColor: '#4BE07F' }, right: { hero: { kind: 'country', id: 'CN', mood: 'evil', glow: '#FF3B30' }, bg: { kind: 'dark' }, label: '224°', labelColor: '#FF4B3E' }, size: 460 },
  { layout: 'grid', top: '¿QUIÉN RODEA', bottom: '*A COLOMBIA?*', accent: '#FFD23F', bg: { kind: 'sea' }, grid: { ids: ['RU', 'CN', 'US', 'BR', 'IN', 'CO'], moods: ['evil', 'cool', 'angry', 'happy', 'wow', 'terror'] } },
  { layout: 'hero', top: '¡RODEAR A COLOMBIA', bottom: '*SIN DEJAR MAR!*', accent: '#4BE07F', bg: { kind: 'dark' }, hero: { kind: 'country', id: 'CN', silhouette: true, mark: '¿224°?', glow: '#FF2D2D' }, x: 640, y: 370, size: 640, rays: false },
];
