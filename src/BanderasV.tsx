// «¿Y si el AMARILLO / AZUL abandonara TODAS las banderas?» — mismo look que «¿Qué país es más largo?»:
// océano con olas, mapa PLANO con las banderas dentro de cada país, ojos, rótulos Lilita. El color sale volando de cada bandera.
import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill, staticFile, useCurrentFrame, delayRender, continueRender} from 'remotion';
import MAPJ from './altos/map.json';
import TLJ from './banderas/tlv.json';

const M: any = MAPJ; const T: any = TLJ;
const W: number = T.vw || 1920, H: number = T.vh || 1080, FPS = 60, POR = H > W, CIRC: number = T.circ;
export const banderasVFrames = () => Math.round(T.dur * FPS);
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const eIO = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const eOut = (u: number) => 1 - Math.pow(1 - u, 3);
const back = (u: number, c1 = 1.9) => { u = clamp(u); const c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
const popT = (t: number, t0: number, d = 0.35) => clamp((t - t0) / d);
const hash = (s: string | number) => { s = String(s); let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 10000) / 10000; };
const INK = '#0d2338', YEL = '#ffd23f';
const COL: string = T.col; const COLOR: string = T.color; const CN: string = T.colname; const CATC: Record<string, string> = T.catc;
const NAME: Record<string, string> = T.names;
const CATL: Record<string, [string, string]> = {det: ['UN DETALLE', 'Pierde solo un detalle (< 5 %)'], cam: ['CAMBIA MUCHO', 'Cambia muchísimo'], otro: ['¡OTRO PAÍS!', 'Se convierte en otro país'], des: ['¡CASI NADA!', 'Casi desaparece'], save: ['SE SALVA', 'Ni una gota']};

// ---------------- assets ----------------
const hold = delayRender('banderas-assets');
const FLAG: Record<string, HTMLImageElement> = {}, FLX: Record<string, HTMLImageElement> = {}, FLI: Record<string, HTMLImageElement> = {};
const loadImg = (src: string) => new Promise<HTMLImageElement>((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(im); im.src = src; });
const ISOS = new Set<string>(); for (const c of M.countries) ISOS.add(c.c);
Promise.all([
  new FontFace('Lilita', `url(${staticFile('lilita.woff2')})`).load().then((f) => document.fonts.add(f)),
  new FontFace('Fredoka', `url(${staticFile('fredoka700.woff2')})`, {weight: '700'}).load().then((f) => document.fonts.add(f)),
  ...[...ISOS].flatMap((c) => [
    loadImg(staticFile(`wflags/${c.toLowerCase()}.svg`)).then((im) => { FLAG[c] = im; }),
    loadImg(staticFile(`wflags_${COL}/${c.toLowerCase()}.svg`)).then((im) => { FLX[c] = im; }),
    loadImg(staticFile(`wflags_${COL}i/${c.toLowerCase()}.svg`)).then((im) => { FLI[c] = im; }),
  ]),
]).then(() => continueRender(hold)).catch(() => continueRender(hold));

// ---------------- geometría ----------------
const PAL = ['#e8d9a8', '#cfe2b0', '#f0c9a2', '#d8c6e6', '#bfe0d6', '#f3e2a4', '#e7bdb8', '#c9d8ee', '#dfe9b8', '#f1d3b3'];
const mkPath = (rings: number[][], q: number) => { const p = new Path2D(); rings.forEach((r) => { p.moveTo(r[0] / q, r[1] / q); for (let i = 2; i < r.length; i += 2) p.lineTo(r[i] / q, r[i + 1] / q); p.closePath(); }); return p; };
type CT = {c: string; bb: number[]; f: number[]; A: Path2D; B: Path2D; col: string};
const CTS: CT[] = M.countries.map((c: any) => ({c: c.c, bb: c.bb, f: c.f, A: mkPath(c.A, 1), B: mkPath(c.B, 10), col: PAL[Math.floor(hash(c.c) * PAL.length)]}));
const CMAP: Record<string, CT> = {}; for (const c of CTS) CMAP[c.c] = c;
const SEGS: any[] = T.segs; const LINES: any[] = T.lines; const OV: any[] = T.ov; const CAM: any[] = T.cam;
const segAt = (t: number) => { let r: any = null; for (const s of SEGS) if (t >= s.t0 && t < s.t1) r = s; return r || {type: 'none', t0: 0, t1: 0}; };
const speakingAt = (t: number) => LINES.some((l) => t >= l.t0 && t < l.t1);
const camAt = (t: number) => {
  if (t <= CAM[0][0]) return [CAM[0][1], CAM[0][2], CAM[0][3]];
  for (let i = 0; i < CAM.length - 1; i++) { const a = CAM[i], b = CAM[i + 1]; if (t >= a[0] && t < b[0]) { let u = (t - a[0]) / Math.max(1e-6, b[0] - a[0]); u = b[4] === 'lin' ? u : eIO(u); return [lerp(a[1], b[1], u), lerp(a[2], b[2], u), Math.exp(lerp(Math.log(a[3]), Math.log(b[3]), u))]; } }
  const l = CAM[CAM.length - 1]; return [l[1], l[2], l[3]];
};
// cambios de bandera por país
const SW: Record<string, any[]> = {}; for (const s of T.swaps) (SW[s.id] = SW[s.id] || []).push(s);
const swapK = (iso: string, t: number) => { let k = 0; for (const s of SW[iso] || []) { if (t < s.tc) continue; let v = clamp((t - s.tc) / 0.35); if (s.until !== undefined) v = Math.min(v, clamp((s.until + 0.35 - t) / 0.35)); k = Math.max(k, v); } return k; };
const flyOf = (iso: string, t: number) => { for (const s of SW[iso] || []) if (s.fly && t >= s.tc && t < s.tc + 1.4) return (t - s.tc) / 1.4; return -1; };
const FILL: Record<string, any> = {}; for (const f of T.fills) FILL[f.id] = f;
const FACES: any[] = T.faces;
const stepAt = (t: number) => { let s = T.steps[0]; for (const x of T.steps) if (x[0] <= t) s = x; return s; };

// ---------------- dibujo ----------------
const star = (x: CanvasRenderingContext2D, cx: number, cy: number, r: number, rot = 0) => { x.beginPath(); for (let i = 0; i < 8; i++) { const a = rot + i * Math.PI / 4, rr = i % 2 ? r * 0.28 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath(); x.fill(); };
const eyes = (ctx: CanvasRenderingContext2D, t: number, px: number, py: number, er: number, look: number[], speaking: boolean, shock: number, ph = 0, happy = true, tear = 0) => {
  const blink = ((t + ph * 3.1) % 3.1) < 0.11 ? 0.15 : 1; const eh = er * (1.15 + 0.35 * shock) * blink;
  for (const sd of [-1, 1]) { const ex = px + sd * er * 1.25, ey = py - er * 0.25;
    ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2.2, er * 0.18); ctx.beginPath(); ctx.ellipse(ex, ey, er * (1 + 0.2 * shock), eh, 0, 0, 7); ctx.fill(); ctx.stroke();
    if (blink > 0.5) { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(ex + look[0] * er * 0.4, ey + look[1] * er * 0.45, er * (0.48 - 0.12 * shock), 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex + look[0] * er * 0.4 - er * 0.15, ey + look[1] * er * 0.45 - er * 0.18, er * 0.14, 0, 7); ctx.fill(); }
    if (tear > 0) { const ty = ey + eh + ((t * 1.4 + sd * 0.3) % 1) * er * 1.6; ctx.globalAlpha = tear; ctx.fillStyle = '#7fd3ff'; ctx.beginPath(); ctx.ellipse(ex + sd * er * 0.5, ty, er * 0.22, er * 0.32, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1; } }
  const my = py + er * 1.35; ctx.strokeStyle = INK; ctx.fillStyle = '#7a1f2b'; ctx.lineWidth = Math.max(2.2, er * 0.16);
  if (speaking || shock > 0.2) { const o = speaking ? 0.35 + 0.65 * Math.abs(Math.sin(t * 17)) : shock; ctx.beginPath(); ctx.ellipse(px, my, er * 0.55, er * (0.12 + 0.5 * o), 0, 0, 7); ctx.fill(); ctx.stroke(); }
  else if (happy) { ctx.beginPath(); ctx.arc(px, my - er * 0.3, er * 0.6, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); }
  else { ctx.beginPath(); ctx.arc(px, my + er * 0.25, er * 0.5, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke(); }
};
// bandera dentro de una forma (en pantalla): original, sin color (k), y la capa del color que sale volando
const drawFlagIn = (ctx: CanvasRenderingContext2D, iso: string, clip: () => void, box: number[], k: number, alpha = 0.93) => {
  const im = FLAG[iso]; if (!im || !im.width) return; const w = box[2] - box[0], h = box[3] - box[1]; const kk = Math.max(w / im.width, h / im.height);
  const x = box[0] + (w - im.width * kk) / 2, y = box[1] + (h - im.height * kk) / 2, ww = im.width * kk, hh = im.height * kk;
  ctx.save(); clip(); ctx.globalAlpha = alpha; ctx.drawImage(im, x, y, ww, hh);
  const ix = FLX[iso]; if (k > 0 && ix && ix.width) { ctx.globalAlpha = alpha * k; ctx.drawImage(ix, x, y, ww, hh); }
  ctx.restore();
  return [x, y, ww, hh];
};
const drawFly = (ctx: CanvasRenderingContext2D, iso: string, clip: () => void, r: number[], u: number, lift: number) => {
  const il = FLI[iso]; if (!il || !il.width || u < 0) return; const e = eOut(u);
  ctx.save(); ctx.globalAlpha = (1 - u) * 0.95; ctx.translate(0, -lift * e); const cx = r[0] + r[2] / 2, cy = r[1] + r[3] / 2; const sc = 1 + 0.25 * e; ctx.translate(cx, cy); ctx.rotate((hash(iso) - 0.5) * 0.5 * e); ctx.scale(sc, sc); ctx.translate(-cx, -cy);
  clip(); ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 12; ctx.drawImage(il, r[0], r[1], r[2], r[3]); ctx.restore();
  ctx.save(); ctx.globalAlpha = (1 - u); ctx.fillStyle = COLOR; for (let i = 0; i < 7; i++) { const a = hash(iso + i) * 6.28; star(ctx, r[0] + r[2] / 2 + Math.cos(a) * (r[2] * 0.3 + e * 90), r[1] + r[3] / 2 - lift * e + Math.sin(a) * (r[3] * 0.3 + e * 60), 9 * (1 - u) + 3, i); } ctx.restore();
};
const drop = (ctx: CanvasRenderingContext2D, t: number, x: number, y: number, r: number, spk: boolean) => {
  const by = Math.sin(t * 2.4) * 6; ctx.save(); ctx.translate(x, y + by);
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(0, r * 1.05 - by, r * 0.8, r * 0.18, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.moveTo(0, -r * 1.55); ctx.bezierCurveTo(r * 0.35, -r * 0.9, r, -r * 0.35, r, r * 0.15); ctx.arc(0, r * 0.15, r, 0, Math.PI); ctx.bezierCurveTo(-r, -r * 0.35, -r * 0.35, -r * 0.9, 0, -r * 1.55); ctx.closePath();
  ctx.fillStyle = COLOR; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.ellipse(-r * 0.45, -r * 0.2, r * 0.14, r * 0.3, 0.4, 0, 7); ctx.fill();
  ctx.restore(); eyes(ctx, t, x, y + by + r * 0.05, r * 0.24, [Math.sin(t * 0.8) * 0.5, 0.2], spk, 0, 0.7, true);
};
const drawMap = (ctx: CanvasRenderingContext2D, t: number) => {
  const [cx, cy, cw] = camAt(t); const s = W / cw; const useA = cw > 9000; const seg = segAt(t);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2b7cc4'); g.addColorStop(1, '#17508f'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 0.07; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
  for (let i = 0; i < 14; i++) { const yy = ((i * 97 + t * 14) % (H + 40)) - 20; ctx.beginPath(); for (let xx = 0; xx <= W; xx += 40) ctx.lineTo(xx, yy + Math.sin(xx / 120 + t + i) * 6); ctx.stroke(); }
  ctx.globalAlpha = 1;
  const view = [cx - cw / 2, cy - (cw * H / W) / 2, cx + cw / 2, cy + (cw * H / W) / 2];
  const offs = [-CIRC, 0, CIRC];
  const focus = new Set<string>(seg.type === 'stop' ? seg.ids : []);
  const flies: any[] = [];
  const scr: Record<string, number[]> = {};
  ctx.lineJoin = 'round';
  const drawC = (c: CT, o: number, hl: boolean) => {
    const tx = W / 2 + (o - cx) * s, ty = H / 2 - cy * s; const b = c.bb; const p = useA ? c.A : c.B;
    ctx.setTransform(s, 0, 0, s, tx, ty); ctx.fillStyle = c.col; ctx.fill(p);
    const box = [b[0] * s + tx, b[1] * s + ty, b[2] * s + tx, b[3] * s + ty];
    const clip = () => { ctx.setTransform(s, 0, 0, s, tx, ty); ctx.clip(p); ctx.setTransform(1, 0, 0, 1, 0, 0); };
    const k = swapK(c.c, t); const r = drawFlagIn(ctx, c.c, clip, box, k);
    ctx.setTransform(s, 0, 0, s, tx, ty);
    const F = FILL[c.c]; if (F && t >= F.t) { ctx.globalAlpha = 0.86 * clamp((t - F.t) / 0.4); ctx.fillStyle = F.col; ctx.fill(p); ctx.globalAlpha = 1; }
    ctx.lineWidth = (hl ? 4.5 : 1.3) / s; ctx.strokeStyle = hl ? '#fff' : 'rgba(20,35,55,0.55)'; ctx.stroke(p);
    const u = flyOf(c.c, t); if (u >= 0 && r) flies.push({iso: c.c, clip, r, u, lift: clamp((box[3] - box[1]) * 0.7, 40, 220)});
    scr[c.c] = [c.f[0] * s + tx, c.f[1] * s + ty, c.f[2] * s];
  };
  for (const o of offs) {
    if (view[2] < -CIRC / 2 + o || view[0] > CIRC / 2 + o) continue;
    for (const c of CTS) { const b = c.bb; if (b[2] + o < view[0] || b[0] + o > view[2] || b[3] < view[1] || b[1] > view[3]) continue; if (focus.has(c.c)) continue; drawC(c, o, false); }
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  // oscurece el resto en una parada
  const dk = seg.type === 'stop' ? 0.42 * clamp((t - seg.t0) / 0.4) * clamp((seg.t1 - t) / 0.35) : 0;
  if (dk > 0.005) { ctx.fillStyle = `rgba(6,24,50,${dk})`; ctx.fillRect(0, 0, W, H); }
  for (const iso of focus) { const c = CMAP[iso]; if (!c) continue; let best = 0, bd = 1e12; for (const o of offs) { const dd = Math.abs(c.f[0] + o - cx); if (dd < bd) { bd = dd; best = o; } } drawC(c, best, true); }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  // medallón para países diminutos en una parada
  if (seg.type === 'stop') seg.ids.forEach((iso: string, i: number) => { const p = scr[iso]; if (!p || p[2] > 26) return; const a = clamp((t - seg.t0 - 0.3) / 0.3) * clamp((seg.t1 - t) / 0.3); const R = POR ? 120 : 92; const mx0 = clamp(p[0] + (i - (seg.ids.length - 1) / 2) * 30, R + 20, W - R - 20), my0 = clamp(p[1] - R - 50, R + 140, H - R - 20);
    ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(mx0, my0 + R); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p[0], p[1], 7, 0, 7); ctx.fill();
    const clip = () => { ctx.beginPath(); ctx.arc(mx0, my0, R, 0, 7); ctx.clip(); }; const box = [mx0 - R * 1.5, my0 - R, mx0 + R * 1.5, my0 + R];
    const r = drawFlagIn(ctx, iso, clip, box, swapK(iso, t), 1); ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.beginPath(); ctx.arc(mx0, my0, R, 0, 7); ctx.stroke(); ctx.lineWidth = 4; ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.arc(mx0, my0, R + 5, 0, 7); ctx.stroke(); ctx.restore();
    const u = flyOf(iso, t); if (u >= 0 && r) flies.push({iso, clip, r, u, lift: 160}); scr[iso] = [mx0, my0 + R * 0.1, R * 1.6]; });
  // el color sale volando
  for (const f of flies) drawFly(ctx, f.iso, f.clip, f.r, f.u, f.lift);
  // ojos
  for (const fc of FACES) { if (t < fc.t0 || t > fc.t1) continue; const p = scr[fc.iso]; if (!p) continue; const a = clamp((t - fc.t0) / 0.3) * clamp((fc.t1 - t) / 0.3); if (a <= 0) continue;
    const er = clamp(p[2] * 0.22, 7, (POR ? 40 : 34)) * fc.sc; if (p[2] < 6 && !focus.has(fc.iso)) continue; if (p[0] < -50 || p[0] > W + 50 || p[1] < -50 || p[1] > H + 50) continue;
    const sws = SW[fc.iso] || []; const tc = sws.length ? sws[sws.length - 1].tc : 1e9; const after = t >= tc; const shock = after && t < tc + 0.9 ? 1 - (t - tc) / 0.9 : 0;
    const sad = after && fc.mood !== 'save' && fc.mood !== 'det'; const roll = seg.type === 'stop' && focus.has(fc.iso) && t > tc - (seg.roll || 1.4) && t < tc;
    ctx.save(); ctx.globalAlpha = a; eyes(ctx, t, p[0], p[1], er, roll ? [Math.sin(t * 9) * 0.8, -0.3] : [Math.sin(t * 0.9 + hash(fc.iso) * 6) * 0.5, Math.cos(t * 1.3) * 0.3], false, roll ? 0.6 : shock, hash(fc.iso), !sad, sad && fc.mood === 'des' && t > tc + 0.9 ? 0.9 : 0); ctx.restore(); }
  // la gota (el color que se va)
  if (seg.type !== 'close') { const r = POR ? 70 : 62; drop(ctx, t, POR ? W - 120 : W - 110, POR ? H - 420 : H - 120, r, T.bub.some((b: any) => t >= b.t0 && t < b.t1)); }
  // líneas de velocidad
  const [ax, ay, aw] = camAt(t - 1 / 30); const spd = Math.abs(Math.log(cw / aw)) * 30 + Math.hypot(cx - ax, cy - ay) / cw * 30;
  if (spd > 0.8) { const k = clamp((spd - 0.8) / 2.5) * 0.3; ctx.strokeStyle = `rgba(255,255,255,${k})`; ctx.lineWidth = 3; for (let i = 0; i < 40; i++) { const an = hash('s' + i) * Math.PI * 2, r0 = 380 + hash('r' + i) * 300, l = 120 + hash('l' + i) * 260; ctx.beginPath(); ctx.moveTo(W / 2 + Math.cos(an) * r0, H / 2 + Math.sin(an) * r0); ctx.lineTo(W / 2 + Math.cos(an) * (r0 + l), H / 2 + Math.sin(an) * (r0 + l)); ctx.stroke(); } }
};

// ---------------- overlays DOM ----------------
const stroke = (w: number, c = INK) => ({WebkitTextStroke: `${w}px ${c}`, paintOrder: 'stroke fill'} as any);
const FlagImg: React.FC<{c: string; h: number; k?: number; b?: number}> = ({c, h, k = 0, b = 3}) => (<div style={{position: 'relative', height: h, width: h * 1.5, borderRadius: Math.max(4, h * 0.08), border: `${b}px solid ${INK}`, overflow: 'hidden', boxShadow: '0 3px 0 rgba(0,0,0,0.3)', background: '#fff', flexShrink: 0}}>
  <img src={staticFile(`wflags/${c.toLowerCase()}.svg`)} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover'}} />
  {k > 0 ? <img src={staticFile(`wflags_${COL}/${c.toLowerCase()}.svg`)} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: k}} /> : null}</div>);
const Pill: React.FC<{text: string; col: string; fs: number}> = ({text, col, fs}) => (<div style={{display: 'inline-block', fontFamily: 'Lilita', fontSize: fs, color: INK, background: col, border: `${Math.max(3, fs * 0.1)}px solid ${INK}`, borderRadius: fs * 0.3, padding: `0 ${fs * 0.4}px`, whiteSpace: 'nowrap'}}>{text}</div>);
const TopBar: React.FC<{t: number}> = ({t}) => {
  if (t < T.hud0) return null; const seg = segAt(t); if (seg.type === 'close') return null; const a = clamp((t - T.hud0) / 0.4); const st = stepAt(t);
  const prev = T.steps[Math.max(0, T.steps.indexOf(st) - 1)]; const u = eOut(clamp((t - st[0]) / 0.6)); const lost = Math.round(lerp(prev[1], st[1], u)), sav = Math.round(lerp(prev[2], st[2], u));
  const bw = POR ? 1000 : 1440;
  return (<div style={{position: 'absolute', left: POR ? (W - bw) / 2 : 28, top: POR ? 235 : 18, width: bw, background: 'rgba(13,35,56,0.94)', border: `3px solid ${INK}`, borderRadius: 18, padding: '8px 22px 10px', boxShadow: '0 5px 0 rgba(0,0,0,0.3)', opacity: a}}>
    <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}><div style={{fontFamily: 'Lilita', fontSize: POR ? 30 : 30, color: '#fff', letterSpacing: 1, whiteSpace: 'nowrap'}}>¿Y SI EL <span style={{color: COLOR}}>{CN}</span> ABANDONARA {POR ? '' : 'TODAS '}LAS BANDERAS?</div>
      <div style={{fontFamily: 'Fredoka', fontSize: 26, color: COLOR, whiteSpace: 'nowrap'}}>{lost} SIN {CN}{T.short ? '' : <span style={{color: '#cfd6e0'}}> · {sav} SE SALVAN</span>}</div></div>
    <div style={{marginTop: 6, height: 12, background: 'rgba(255,255,255,0.16)', borderRadius: 7, overflow: 'hidden', display: 'flex'}}><div style={{width: `${(lost / 195) * 100}%`, height: '100%', background: COLOR}} /><div style={{width: `${(sav / 195) * 100}%`, height: '100%', background: '#aeb6c2'}} /></div>
    {T.short ? null : <div style={{display: 'flex', gap: 10, marginTop: 7}}>{(['det', 'cam', 'otro', 'des'] as const).map((c, i) => { const v = Math.round(lerp(prev[3 + i], st[3 + i], u)); const bump = st[3 + i] !== prev[3 + i] ? 1 + 0.25 * Math.max(0, 1 - (t - st[0]) / 0.4) : 1;
      return (<div key={c} style={{display: 'flex', alignItems: 'center', gap: 6, background: 'rgba(255,255,255,0.08)', borderRadius: 9, padding: '1px 10px', transform: `scale(${bump})`}}><div style={{width: 14, height: 14, borderRadius: 7, background: CATC[c], border: `2px solid ${INK}`}} /><div style={{fontFamily: 'Lilita', fontSize: 19, color: '#fff', whiteSpace: 'nowrap'}}>{CATL[c][0].replace(/[¡!]/g, '')}</div><div style={{fontFamily: 'Lilita', fontSize: 21, color: CATC[c]}}>{v}</div></div>); })}</div>}
  </div>);
};
const SideList: React.FC<{t: number}> = ({t}) => {
  if (POR || t < T.hud0 + 1.5) return null; const seg = segAt(t); if (!['stop', 'rest', 'section'].includes(seg.type)) return null;
  const rows = T.rows.filter((r: any) => r.t <= t).slice(-6).reverse(); if (!rows.length) return null; const a = clamp((t - seg.t0) / 0.3) * clamp((seg.t1 - t) / 0.3 + 0.6);
  return (<div style={{position: 'absolute', right: 26, top: 150, width: 340, display: 'flex', flexDirection: 'column', gap: 7, opacity: clamp(a)}}>
    <div style={{fontFamily: 'Lilita', fontSize: 26, color: COLOR, ...stroke(6), marginBottom: 2}}>🎨 ÚLTIMAS BANDERAS</div>
    {rows.map((x: any, i: number) => { const ap = eOut(clamp((t - x.t) / 0.35)); return (<div key={x.id + x.t} style={{display: 'flex', alignItems: 'center', gap: 10, background: i === 0 ? 'rgba(255,255,255,0.96)' : 'rgba(13,35,56,0.82)', border: `3px solid ${i === 0 ? x.col : 'transparent'}`, borderRadius: 12, padding: '4px 10px', transform: `translateX(${(1 - ap) * 80}px)`, opacity: ap}}>
      <FlagImg c={x.id} h={24} k={x.pill === 'SE SALVA' ? 0 : 1} b={2} /><div style={{flex: 1, fontFamily: 'Lilita', fontSize: 22, color: i === 0 ? INK : '#fff', whiteSpace: 'nowrap', overflow: 'hidden'}}>{NAME[x.id]}</div>
      <div style={{fontFamily: 'Lilita', fontSize: 20, color: INK, background: x.col, borderRadius: 8, padding: '0 8px', whiteSpace: 'nowrap'}}>{x.pill}</div></div>); })}
  </div>);
};
// ficha de la parada: bandera antes → después
const StopCard: React.FC<{t: number}> = ({t}) => {
  const s = segAt(t); if (s.type !== 'stop') return null; const a = clamp((t - s.t0 - 0.3) / 0.3) * clamp((s.t1 - t) / 0.25); const got = t >= s.tc; const rv = popT(t, s.tc, 0.3); const k = clamp((t - s.tc) / 0.35);
  const main = s.ids[0]; const fh = POR ? 150 : (s.ids.length > 1 ? 92 : 120); const shake = !got && t > s.tc - s.roll ? Math.sin(t * 40) * 3 : 0;
  return (<div style={{position: 'absolute', left: POR ? 40 : 28, right: POR ? 40 : undefined, bottom: POR ? 300 : 28, display: 'flex', alignItems: 'center', gap: 20, background: 'rgba(13,35,56,0.95)', border: `4px solid ${got ? CATC[s.cat] : INK}`, borderRadius: 20, padding: '14px 24px', boxShadow: '0 6px 0 rgba(0,0,0,0.3)', opacity: a, transform: `translateY(${(1 - a) * 40}px)`, maxWidth: POR ? undefined : 1150}}>
    <div style={{display: 'flex', flexDirection: 'column', gap: 8}}>{s.ids.slice(0, 3).map((iso: string, i: number) => (<div key={iso} style={{display: 'flex', alignItems: 'center', gap: 12}}>
      <FlagImg c={iso} h={fh / (s.ids.length > 2 ? 1.6 : 1)} b={4} /><div style={{fontFamily: 'Lilita', fontSize: fh * 0.42, color: got ? COLOR : '#fff', transform: `translateX(${shake}px)`}}>➜</div>
      <div style={{transform: `scale(${got ? back(clamp((t - s.tc - i * 0.25) / 0.4)) : 1}) rotate(${shake}deg)`}}><FlagImg c={iso} h={fh / (s.ids.length > 2 ? 1.6 : 1)} k={clamp((t - s.tc - i * 0.25) / 0.35)} b={4} /></div></div>))}</div>
    <div style={{display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0}}>
      <div style={{fontFamily: 'Lilita', fontSize: POR ? 50 : (s.name.length > 22 ? 36 : 46), color: '#fff', lineHeight: 1, whiteSpace: 'nowrap'}}>{s.name.toUpperCase()}</div>
      <div style={{display: 'flex', gap: 10, alignItems: 'center', minHeight: 44}}>{got ? <><div style={{transform: `scale(${back(rv)})`, opacity: rv}}><Pill text={'PIERDE ' + s.pcts.join(' · ')} col={COLOR} fs={POR ? 40 : 34} /></div><div style={{transform: `scale(${back(popT(t, s.tc + 0.2, 0.3))})`, opacity: popT(t, s.tc + 0.2, 0.3)}}><Pill text={CATL[s.cat][0]} col={CATC[s.cat]} fs={POR ? 34 : 28} /></div></> : <div style={{fontFamily: 'Lilita', fontSize: 34, color: '#9fb4c9'}}>¿CUÁNTO PIERDE?</div>}</div>
      {s.texts.map((x: string, i: number) => { const v = clamp((t - s.t0 - 0.7 - i * 0.5) / 0.3); return <div key={i} style={{fontFamily: 'Fredoka', fontSize: POR ? 30 : 24, color: '#d6ecff', opacity: v, whiteSpace: 'nowrap'}}>{x}</div>; })}
    </div></div>);
};
const Ribbon: React.FC<{t: number}> = ({t}) => {
  const s = segAt(t); if (s.type !== 'stop' || t < s.tc) return null; const u = back(popT(t, s.tc + 0.05, 0.4)); const a = clamp((s.t1 - t) / 0.3) * clamp((t - s.tc) / 0.15); const big = s.climax ? 1.25 : 1;
  return (<div style={{position: 'absolute', left: 0, right: POR ? 0 : 380, top: POR ? 470 : 150, display: 'flex', justifyContent: 'center', opacity: a}}><div style={{textAlign: 'center', transform: `scale(${u * big}) rotate(-2deg)`}}>
    <div style={{fontFamily: 'Lilita', fontSize: POR ? 96 : (s.rib[0].length > 18 ? 76 : 92), color: '#fff', lineHeight: 1, ...stroke(16), textShadow: '0 8px 0 rgba(0,0,0,0.35)', maxWidth: POR ? W - 60 : 1300}}>{s.rib[0]}</div>
    <div style={{marginTop: 6}}><Pill text={s.rib[1].toUpperCase()} col={CATC[s.cat]} fs={POR ? 44 : 38} /></div></div></div>);
};
const RestCard: React.FC<{t: number}> = ({t}) => {
  const s = segAt(t); if (s.type !== 'rest') return null; const a = clamp((t - s.t0 - 0.3) / 0.3) * clamp((s.t1 - t) / 0.25);
  return (<div style={{position: 'absolute', left: POR ? 40 : 28, right: POR ? 40 : undefined, bottom: POR ? 300 : 28, width: POR ? undefined : 1150, background: 'rgba(13,35,56,0.95)', border: `4px solid ${s.save ? '#aeb6c2' : COLOR}`, borderRadius: 20, padding: '12px 22px 14px', boxShadow: '0 6px 0 rgba(0,0,0,0.3)', opacity: a, transform: `translateY(${(1 - a) * 40}px)`}}>
    <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}><div style={{fontFamily: 'Lilita', fontSize: POR ? 42 : 40, color: s.save ? '#fff' : COLOR, whiteSpace: 'nowrap'}}>{s.title}</div><Pill text={`${s.ids.length} BANDERAS`} col={s.save ? '#aeb6c2' : COLOR} fs={30} /></div>
    <div style={{display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 10}}>{s.items.slice(0, POR ? 8 : 12).map((x: any, i: number) => { const ti = s.t0 + 0.5 + i * Math.min(0.12, 2.4 / s.ids.length); const ap = back(popT(t, ti, 0.3)); const k = s.save ? 0 : clamp((t - ti - 1.1) / 0.35);
      return (<div key={x.id} style={{display: 'flex', alignItems: 'center', gap: 6, background: 'rgba(255,255,255,0.08)', borderRadius: 10, padding: '4px 8px', transform: `scale(${ap})`, opacity: clamp(ap)}}><FlagImg c={x.id} h={POR ? 40 : 34} k={k} b={2} /><div style={{fontFamily: 'Lilita', fontSize: POR ? 26 : 22, color: s.save ? '#7ee06b' : '#fff'}}>{s.save ? '✓' : x.pill}</div></div>); })}</div></div>);
};
const Bubble: React.FC<{t: number}> = ({t}) => {
  const b = T.bub.find((x: any) => t >= x.t0 && t < x.t1 + 0.2); if (!b || segAt(t).type === 'close') return null; const u = back(popT(t, b.t0, 0.35)); const a = clamp((b.t1 + 0.2 - t) / 0.25);
  return (<div style={{position: 'absolute', right: POR ? 60 : 200, bottom: POR ? 520 : 170, transform: `scale(${u})`, transformOrigin: '100% 100%', opacity: a, background: '#fff', border: `4px solid ${INK}`, borderRadius: 22, padding: '10px 22px', fontFamily: 'Lilita', fontSize: POR ? 44 : 38, color: INK, boxShadow: '0 6px 0 rgba(0,0,0,0.3)', whiteSpace: 'nowrap', maxWidth: W - 100}}>{b.text}</div>);
};
const titleLine = (fs: number) => (<div style={{textAlign: 'center', fontFamily: 'Lilita', fontSize: fs, color: '#fff', lineHeight: 1.02, ...stroke(fs * 0.17), textShadow: '0 10px 0 rgba(0,0,0,0.35)'}}>¿Y SI EL <span style={{color: COLOR}}>{CN}</span><br /><span style={{color: COLOR}}>ABANDONARA</span><br /><span style={{color: '#ff5a4f'}}>TODAS</span> LAS BANDERAS?</div>);
const Over: React.FC<{t: number}> = ({t}) => {
  const out: React.ReactNode[] = [];
  for (const o of OV) { if (t < o.t0 || t >= o.t1 + 0.15) continue; const u = back(popT(t, o.t0, 0.45)); const a = clamp((o.t1 + 0.15 - t) / 0.3);
    if (o.k === 'title') out.push(<div key="ti" style={{position: 'absolute', left: 0, right: 0, top: POR ? 300 : 120, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18, opacity: a}}><div style={{transform: `scale(${u}) rotate(-1.5deg)`}}>{titleLine(POR ? 104 : 96)}</div>
      <div style={{display: 'flex', gap: 14}}>{o.chips.map((c: string, i: number) => <div key={c} style={{transform: `scale(${back(popT(t, o.t0 + 0.4 + i * 0.2, 0.3))})`}}><Pill text={c} col={i ? '#b48cff' : '#2ec4b6'} fs={36} /></div>)}</div></div>);
    if (o.k === 'block') out.push(<div key={'b' + o.t0} style={{position: 'absolute', left: 0, right: 0, top: POR ? 600 : 300, display: 'flex', justifyContent: 'center', opacity: a}}><div style={{textAlign: 'center', transform: `scale(${u}) rotate(-2deg)`}}>
      <div style={{fontFamily: 'Lilita', fontSize: POR ? 96 : (o.title.length > 18 ? 96 : 120), color: '#fff', lineHeight: 1.02, ...stroke(16), textShadow: '0 10px 0 rgba(0,0,0,0.35)', maxWidth: W - 120}}>{o.title}</div>
      <div style={{marginTop: 10}}><Pill text={o.sub.toUpperCase()} col={o.col} fs={46} /></div></div></div>);
    if (o.k === 'big' || o.k === 'rule') out.push(<div key={'g' + o.t0} style={{position: 'absolute', left: 0, right: 0, top: POR ? 1100 : (o.k === 'rule' ? 170 : 600), display: 'flex', justifyContent: 'center', opacity: a}}><div style={{textAlign: 'center', transform: `scale(${u}) rotate(-2deg)`}}>
      <div style={{fontFamily: 'Lilita', fontSize: o.big.length > 10 ? (POR ? 92 : 110) : 150, color: o.k === 'rule' ? COLOR : '#fff', lineHeight: 1, ...stroke(18), textShadow: '0 10px 0 rgba(0,0,0,0.35)'}}>{o.big}</div>
      <div style={{marginTop: 8}}><Pill text={o.sub} col={o.k === 'rule' ? '#fff' : o.col} fs={42} /></div></div></div>);
    if (o.k === 'legend') out.push(<div key="lg" style={{position: 'absolute', left: POR ? 40 : 40, top: POR ? 1050 : 170, width: POR ? W - 80 : 820, opacity: a}}><div style={{background: 'rgba(13,35,56,0.95)', border: `4px solid ${INK}`, borderRadius: 20, padding: '12px 22px 18px', boxShadow: '0 6px 0 rgba(0,0,0,0.3)'}}>
      <div style={{fontFamily: 'Lilita', fontSize: 46, color: COLOR, marginBottom: 6}}>🎨 4 GRUPOS</div>
      {(['det', 'cam', 'otro', 'des'] as const).map((c, i) => { const v = back(popT(t, o.t0 + 0.3 + i * (o.t1 - o.t0 - 1) / 4, 0.35)); return (<div key={c} style={{display: 'flex', alignItems: 'center', gap: 14, marginTop: 10, opacity: clamp(v), transform: `translateX(${(1 - clamp(v)) * 60}px)`}}>
        <Pill text={CATL[c][0]} col={CATC[c]} fs={32} /><div style={{fontFamily: 'Fredoka', fontSize: 30, color: '#fff'}}>{CATL[c][1]}</div></div>); })}</div></div>);
    if (o.k === 'legendmap') out.push(<div key="lm" style={{position: 'absolute', left: 28, bottom: POR ? 300 : 28, display: 'flex', gap: 14, opacity: a * clamp((t - o.t0) / 0.4)}}><Pill text={`PIERDEN EL ${CN}`} col={COLOR} fs={36} /><Pill text="SE SALVAN" col="#aeb6c2" fs={36} /></div>);
    if (o.k === 'sub') out.push(<div key={'s' + o.t0} style={{position: 'absolute', left: 0, right: 0, top: POR ? 1250 : 420, display: 'flex', justifyContent: 'center', opacity: a}}><div style={{transform: `scale(${u})`, display: 'flex', alignItems: 'center', gap: 18, background: '#e62117', border: `5px solid ${INK}`, borderRadius: 18, padding: '10px 34px', fontFamily: 'Lilita', fontSize: 60, color: '#fff', ...stroke(5), boxShadow: '0 8px 0 rgba(0,0,0,0.35)'}}>▶ SUSCRÍBETE</div></div>);
    if (o.k === 'results') out.push(<div key="rs" style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: `rgba(8,20,40,${0.45 * clamp((t - o.t0) / 0.3)})`, opacity: a}}><div style={{transform: `scale(${u})`, background: 'rgba(13,35,56,0.97)', border: `5px solid ${INK}`, borderRadius: 24, padding: '18px 26px 22px', boxShadow: '0 8px 0 rgba(0,0,0,0.35)', width: POR ? W - 60 : 1760}}>
      <div style={{fontFamily: 'Lilita', fontSize: 64, color: '#fff', textAlign: 'center', ...stroke(8)}}>EL MUNDO <span style={{color: COLOR}}>{o.title}</span></div>
      <div style={{display: 'grid', gridTemplateColumns: POR ? '1fr 1fr' : '1fr 1fr 1fr 1fr', gap: 18, marginTop: 12}}>{o.cols.map((c: any, i: number) => (<div key={c.cat} style={{background: 'rgba(255,255,255,0.06)', borderRadius: 16, padding: 12, opacity: clamp((t - o.t0 - 0.4 - i * 0.6) / 0.3)}}>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8}}><Pill text={CATL[c.cat][0]} col={CATC[c.cat]} fs={28} /><div style={{fontFamily: 'Lilita', fontSize: 40, color: CATC[c.cat]}}>{c.n}</div></div>
        <div style={{display: 'flex', flexWrap: 'wrap', gap: 6}}>{c.ids.slice(0, POR ? 12 : 24).map((id: string) => <FlagImg key={id} c={id} h={POR ? 40 : 34} k={1} b={2} />)}</div></div>))}</div>
      <div style={{fontFamily: 'Fredoka', fontSize: 32, color: '#d6ecff', textAlign: 'center', marginTop: 12}}>{o.foot}</div></div></div>);
    if (o.k === 'close') out.push(<div key="cl" style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: `rgba(8,20,40,${0.35 * clamp((t - o.t0) / 0.3)})`}}>
      <div style={{transform: `scale(${u}) rotate(-2deg)`, textAlign: 'center', fontFamily: 'Lilita', fontSize: POR ? 92 : 104, color: '#fff', lineHeight: 1.05, ...stroke(17), textShadow: '0 10px 0 rgba(0,0,0,0.35)', maxWidth: W - 160}}>{o.text.toUpperCase()}</div></div>);
  }
  return <>{out}</>;
};

export const BanderasV: React.FC = () => {
  const frame = useCurrentFrame(); const t = frame / FPS; const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current; if (!c) return; const x = c.getContext('2d'); if (!x) return; drawMap(x, t); }, [t]);
  return (<AbsoluteFill style={{background: '#17508f'}}>
    <canvas ref={ref} width={W} height={H} style={{position: 'absolute', inset: 0}} />
    <TopBar t={t} /><SideList t={t} /><StopCard t={t} /><RestCard t={t} /><Ribbon t={t} /><Bubble t={t} /><Over t={t} />
  </AbsoluteFill>);
};
void speakingAt;
