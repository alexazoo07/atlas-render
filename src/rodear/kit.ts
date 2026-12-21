// Kit de "¿Cuántos países hacen falta para RODEAR a X?" (con narración Cartesia).
// Paradas de un país contra el objetivo, intentos de anillo completos, vecinos reales y HUD.
import { Video, type Mood, type Spec } from '../engine/builder';
import { C } from '../engine/theme';
import { BY_ID, nameOf } from '../engine/world';
import { FR } from '../engine/tour';
import { RDATA, type RSpec, type RArc } from './Pieces';

export const CATS = [
  { key: 'a', max: 90, color: C.teal, chip: 'menos de 90°', led: '-90°', label: 'Ni un abrazo', mood: 'sad' as Mood },
  { key: 'b', max: 180, color: C.orange, chip: '90°-180°', led: '90°+', label: 'Medio abrazo', mood: 'happy' as Mood },
  { key: 'c', max: 240, color: C.purple, chip: '180°-240°', led: '180°+', label: 'Gran abrazo', mood: 'proud' as Mood },
  { key: 'd', max: 361, color: C.no, chip: 'más de 240°', led: '240°+', label: 'Casi la engulle', mood: 'evil' as Mood },
];
export const catOf = (deg: number) => CATS.find((c) => deg < c.max)!;
export const fmtN = (x: number) => Math.round(x).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
type Box = [number, number, number, number];
const union = (...bs: number[][]): Box => [Math.min(...bs.map((b) => b[0])), Math.min(...bs.map((b) => b[1])), Math.max(...bs.map((b) => b[2])), Math.max(...bs.map((b) => b[3]))];
const grow = (b: Box, k: number): Box => { const w = b[2] - b[0], h = b[3] - b[1]; return [b[0] - w * k, b[1] - h * k, b[2] + w * k, b[3] + h * k]; };

export function kit(v: Video, src: 'es' | 'co', slug: string, VO: Record<string, number>, AREA: Record<string, number>, TARGET_AREA: number, fr: { left: number; right: number; bottom: number; top: number } = FR, voDir?: string) {
  const D = RDATA[src];
  const spec = (v as unknown as { s: Spec & { rodear?: RSpec } }).s;
  spec.rodear = { pieces: [], rings: [] };
  const R = spec.rodear;
  const d = (k: string) => { if (VO[k] === undefined) throw new Error('falta la frase ' + k); return VO[k]; };
  const say = (t: number, k: string) => { v.vo(t, `vo/${voDir ?? slug}/${k}`, d(k)); return t + d(k); };
  const S = { T: 0, s: 0 };
  const blk = (len: number) => { const a = S.T; S.T += len; return a; };
  const reg = (name: string) => { v.region(S.s, S.T, name); S.s = S.T; };
  const tbb = D.tbb as Box;
  const cam = (t: number, b: Box, dur = 1.6, pad = 0.08) => v.cam(t, b, { dur, ...fr, pad });
  // HUD acumulado
  const vs: { t: number; l: number; r: number }[] = [{ t: 0, l: 0, r: 360 }];
  const ledDeg = [{ t: 0, v: 0 }], ledRec = [{ t: 0, v: 0 }], ledN = [{ t: 0, v: 0 }];
  const rows: { t: number; flag: string; name: string; pill: string; color: string }[] = [];
  let rec = 0;
  const seenCat: Record<string, string[]> = { a: [], b: [], c: [], d: [] };
  const ring = (t0: number, t1: number, arcs: RArc[]) => R.rings.push({ src, t0, t1, arcs });
  const ratio = (id: string) => { const a = AREA[id], r = TARGET_AREA / a; return r >= 1.05 ? `${nameOf(D.target)} es ${r >= 10 ? fmtN(r) : r.toFixed(1).replace('.', ',')} veces más grande` : r <= 0.95 ? `${(1 / r).toFixed(1).replace('.', ',')} veces más grande que ${nameOf(D.target)}` : `Casi igual que ${nameOf(D.target)}`; };
  const pieceAt = (key: string) => D.pieces[key];

  /** Parada: un país vuela a tamaño real, se pega al objetivo y se mide cuánto horizonte tapa. */
  function stop(id: string, a: string, b: string, o: { bubble?: string; extra?: string; climax?: boolean; hold?: number } = {}) {
    const key = `s:${id}`, P = pieceAt(key), deg = D.results[key].deg, K = catOf(deg);
    const roll = o.climax ? 2.4 : 1.4;
    const tc0 = 0.35 + d(a) + 0.2 + roll;
    const len = Math.max(tc0 + d(b) + 0.55 + (o.hold ?? 0), 6.2), t = blk(len), e = t + len, tc = t + tc0;
    const org = BY_ID[id]?.bb ? [BY_ID[id].bb[0][0], BY_ID[id].bb[0][1], BY_ID[id].bb[1][0], BY_ID[id].bb[1][1]] : tbb;
    const fly0 = t + 0.85, fly1 = Math.min(fly0 + 1.8, tc - 0.4);
    cam(t - 0.35, grow(union(org, tbb), 0.05), 1.3);
    cam(fly0 + 0.1, grow(union(P.bb, tbb), 0.04), Math.max(1.2, fly1 - fly0 - 0.1));
    R.pieces.push({ src, key, t0: t + 0.15, fly0, fly1, t1: e - 0.15 });
    v.s2(t + 0.2, 'pop', 0.45); v.s2(fly0, 'whoosh', 0.45); v.s2(fly1, 'pop', 0.55);
    v.fx(fly1 + 0.02, 'pulse', { at: P.cw as [number, number], color: '#FFFFFF' });
    v.face(fly1 + 0.05, tc + 0.1, id, 'wow', { scale: o.climax ? 1.2 : 0.9, at: P.cw as [number, number] });
    v.face(tc + 0.1, e - 0.1, id, K.mood, { scale: o.climax ? 1.2 : 0.9, at: P.cw as [number, number] });
    v.tag(fly1 + 0.05, e - 0.15, id, nameOf(id).toUpperCase(), P.cw as [number, number]);
    v.rope(fly1, e - 0.2, id, '#FFFFFF', P.cw as [number, number]);
    ring(t + 0.1, e - 0.1, [{ t: fly1 + 0.1, a0: P.arc[0], a1: P.arc[1], color: K.color }]);
    v.info(t + 0.4, e - 0.2, {
      flag: id, name: nameOf(id), tag: 'A TAMAÑO REAL', chip: `${deg}°`, chipColor: K.color, chipAt: tc, hideTitle: true,
      label: 'HORIZONTE TAPADO', labelColor: K.color, title: `${deg}° de 360°`,
      texts: [`Superficie: ${fmtN(AREA[id])} km²`, ratio(id), ...(o.extra ? [o.extra] : [])],
    });
    v.heroMood(t + 0.5, 'wow');
    if (o.bubble) v.bubble(fly1 + 0.4, tc - 0.2, 'hero', o.bubble, { side: 'right' });
    v.suspense(tc, o.climax ? 0.9 : 0.7, !o.climax);
    v.ribbon(tc, Math.min(e - 0.3, tc + (o.climax ? 5 : 3.6)), `¡${deg}°!`, K.color, `${Math.round((deg / 360) * 100)} % del horizonte`, '◔');
    v.heroMood(tc + 0.1, deg >= 240 ? 'terror' : deg >= 180 ? 'shocked' : 'happy');
    if (o.climax) { v.flash(tc, '#FFFFFF'); v.shake(tc + 0.05, 14); v.fx(tc + 0.1, 'confetti'); }
    say(t + 0.35, a); say(tc + 0.1, b);
    rows.push({ t: tc + 0.1, flag: id, name: nameOf(id), pill: `${deg}°`, color: K.color });
    vs.push({ t: tc, l: deg, r: 360 - deg });
    ledDeg.push({ t: tc, v: deg }); rec = Math.max(rec, deg); ledRec.push({ t: tc, v: rec });
    seenCat[K.key].push(id);
    return { t, e, tc };
  }

  /** Intento de anillo completo con las piezas de un "pool" del buscador. */
  function attempt(pool: string, intro: string, outro: string, o: { label: string; color: string; gap?: number; climax?: boolean; extraLines?: string[]; ribbon?: string } = { label: '', color: C.gold }) {
    const res = D.results[pool], keys = res.ids.map((_: string, i: number) => `${pool}:${i}`);
    const n = keys.length, gap = o.gap ?? Math.max(0.9, Math.min(2.2, 9 / n));
    const roll = o.climax ? 2.4 : 1.4;
    const extra = (o.extraLines ?? []).reduce((s, k) => s + d(k) + 0.15, 0);
    const flyEnd = 0.6 + n * gap + 1.6;
    const talk = 0.35 + d(intro) + 0.2 + extra;
    const tc0 = Math.max(flyEnd, talk) + 0.3 + roll;
    const len = tc0 + d(outro) + 1.0, t = blk(len), e = t + len, tc = t + tc0;
    const box = grow(union(tbb, ...keys.map((k: string) => pieceAt(k).bb)), 0.03);
    cam(t - 0.4, box, 1.7, 0.02);
    const arcs: RArc[] = [];
    let hz = new Uint8Array(720);
    keys.forEach((k: string, i: number) => {
      const P = pieceAt(k), f0 = t + 0.6 + i * gap, f1 = f0 + 1.5;
      R.pieces.push({ src, key: k, t0: f0 - 0.25, fly0: f0, fly1: f1, t1: e - 0.2 });
      v.s2(f0, 'whoosh', 0.35); v.s2(f1, 'pop', 0.5);
      v.fx(f1 + 0.02, 'pulse', { at: P.cw as [number, number], color: '#FFFFFF' });
      v.face(f1 + 0.05, e - 0.2, P.id, i % 3 === 0 ? 'happy' : i % 3 === 1 ? 'wow' : 'cool', { scale: n > 5 ? 0.6 : 0.85, at: P.cw as [number, number] });
      if (n <= 9) v.tag(f1 + 0.05, e - 0.2, P.id, nameOf(P.id).toUpperCase(), P.cw as [number, number]);
      arcs.push({ t: f1 + 0.05, a0: P.arc[0], a1: P.arc[1], color: o.color });
      for (let q = Math.ceil(P.arc[0] * 2); q <= Math.floor(P.arc[1] * 2); q++) hz[((q % 720) + 720) % 720] = 1;
      const deg = Math.round(hz.reduce((a, b) => a + b, 0) / 2);
      ledN.push({ t: f1, v: i + 1 }); ledDeg.push({ t: f1, v: deg });
      vs.push({ t: f1, l: deg, r: 360 - deg });
      rows.push({ t: f1 + 0.05, flag: P.id, name: nameOf(P.id), pill: `n.º ${i + 1}`, color: o.color });
    });
    ring(t + 0.2, e - 0.2, arcs);
    v.group(t + 0.4, tc - 0.2, o.label, res.ids.slice(0, 10).map((id: string) => ({ flag: id, name: nameOf(id), color: o.color })));
    let tt = say(t + 0.35, intro) + 0.15;
    for (const k of o.extraLines ?? []) tt = say(tt, k) + 0.15;
    v.heroMood(t + 0.6, 'worried');
    v.suspense(tc, o.climax ? 0.95 : 0.75, !o.climax);
    v.ribbon(tc, e - 0.3, o.ribbon ?? `¡${n} PAÍSES!`, o.color, res.closed ? '¡anillo cerrado!' : '¡pero no cierra!', '◎');
    const port = (spec.vw ?? 1920) < 1200;
    v.stamp(tc + 0.5, e - 0.4, res.closed ? '¡CERRADO!' : '¡HAY HUECOS!', { color: res.closed ? C.yes : C.no, x: port ? 560 : 1620, y: port ? 760 : 210, rot: -10, size: 70 });
    v.flash(tc, '#FFFFFF'); if (res.closed) v.fx(tc + 0.1, 'confetti'); else v.s2(tc + 0.1, 'error', 0.5); v.shake(tc + 0.05, o.climax ? 16 : 9);
    v.heroMood(tc + 0.1, !res.closed ? 'happy' : o.climax ? 'terror' : 'shocked');
    cam(tc + 0.9, grow(tbb, 2.6), 1.6, 0.02); // acercamiento: el objetivo encerrado
    say(tc + 0.2, outro);
    return { t, e, tc, n };
  }

  /** Bloque narrado genérico: cámara a una caja y cifra gigante opcional. */
  function talk(keys: string[], o: { box?: Box; big?: [string, string, string]; mood?: Mood; ribbon?: [string, string, string]; minLen?: number; bubble?: string } = {}) {
    const total = keys.reduce((s, k) => s + d(k) + 0.15, 0.35);
    const len = Math.max(o.minLen ?? 3, total + 0.4), t = blk(len), e = t + len;
    if (o.box) cam(t - 0.35, o.box, 1.6, 0.04);
    let tt = t + 0.35; for (const k of keys) tt = say(tt, k) + 0.15;
    if (o.big) v.big(t + 0.5, e - 0.3, o.big[0], o.big[1], o.big[2]);
    if (o.ribbon) v.ribbon(t + 0.3, e - 0.3, o.ribbon[0], o.ribbon[2], o.ribbon[1], '★');
    if (o.mood) v.heroMood(t + 0.3, o.mood);
    if (o.bubble) v.bubble(t + 0.8, e - 0.4, 'hero', o.bubble, { side: 'right' });
    return { t, e };
  }

  function hud(t0: number) {
    const DUR = spec.dur;
    v.versusBar({ t0, t1: DUR, left: 'TAPADO', right: 'MAR ABIERTO', lc: C.yes, rc: '#3D9BE9', steps: vs.map((x) => ({ ...x, t: Math.max(x.t, t0) })) });
    v.led({ t0, t1: DUR, cells: [{ label: 'GRADOS', color: C.gold, steps: ledDeg, digits: 3 }, { label: 'RÉCORD', color: C.no, steps: ledRec, digits: 3 }, { label: 'PAÍSES', color: C.yes, steps: ledN, digits: 2 }] });
    v.list(t0, DUR, rows.sort((a, b) => a.t - b.t), 6);
  }
  return { D, R, S, blk, reg, say, d, cam, stop, attempt, talk, hud, ring, tbb, union, grow, seenCat, rows, vs, ledDeg, ledRec, ledN, pieceAt };
}
