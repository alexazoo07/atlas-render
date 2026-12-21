// "¿Cuántos países hacen falta para RODEAR a X?" — mismo look que Altos (mapa plano con banderas, ojos, prismas).
// Las piezas vuelan a TAMAÑO REAL (forma original -> forma colocada, vértice a vértice) y tapan el horizonte del objetivo.
import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill, staticFile, useCurrentFrame, delayRender, continueRender} from 'remotion';
import MAPJ from './altos/map.json';
import TLJ from './rodear/tlv.json';

const M: any = MAPJ; const T: any = TLJ;
const W: number = T.vw || 1920, H: number = T.vh || 1080, FPS = 60, POR = H > W, CIRC: number = T.circ;
export const rodearVFrames = () => Math.round(T.dur * FPS);
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const eIO = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const eOut = (u: number) => 1 - Math.pow(1 - u, 3);
const back = (u: number, c1 = 1.9) => { u = clamp(u); const c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
const popT = (t: number, t0: number, d = 0.35) => clamp((t - t0) / d);
const hash = (s: string | number) => { s = String(s); let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 10000) / 10000; };
const fmtN = (v: number) => Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const INK = '#0d2338', YEL = '#ffd23f', ORA = '#ff6b3d', GRN = '#7ee06b';
const NAME: Record<string, string> = T.names; const TN: string = T.tname; const TG: string = T.tgt;

// ---------------- assets ----------------
const hold = delayRender('rodear-assets');
const FLAG: Record<string, HTMLImageElement> = {};
const loadImg = (src: string) => new Promise<HTMLImageElement>((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(im); im.src = src; });
const ISOS = new Set<string>(); for (const c of M.countries) ISOS.add(c.c);
Promise.all([
  new FontFace('Lilita', `url(${staticFile('lilita.woff2')})`).load().then((f) => document.fonts.add(f)),
  new FontFace('Fredoka', `url(${staticFile('fredoka700.woff2')})`, {weight: '700'}).load().then((f) => document.fonts.add(f)),
  ...[...ISOS].map((c) => loadImg(staticFile(`wflags/${c.toLowerCase()}.svg`)).then((im) => { FLAG[c] = im; })),
]).then(() => continueRender(hold)).catch(() => continueRender(hold));

// ---------------- geometria ----------------
const PAL = ['#e8d9a8', '#cfe2b0', '#f0c9a2', '#d8c6e6', '#bfe0d6', '#f3e2a4', '#e7bdb8', '#c9d8ee', '#dfe9b8', '#f1d3b3'];
const mkPath = (rings: number[][], q: number) => { const p = new Path2D(); rings.forEach((r) => { p.moveTo(r[0] / q, r[1] / q); for (let i = 2; i < r.length; i += 2) p.lineTo(r[i] / q, r[i + 1] / q); p.closePath(); }); return p; };
type CT = {c: string; bb: number[]; A: Path2D; B: Path2D; col: string};
const CTS: CT[] = M.countries.map((c: any) => ({c: c.c, bb: c.bb, A: mkPath(c.A, 1), B: mkPath(c.B, 10), col: PAL[Math.floor(hash(c.c) * PAL.length)]}));
const CMAP: Record<string, CT> = {}; for (const c of CTS) CMAP[c.c] = c;
const shade = (hex: string, k: number) => { const n = parseInt(hex.slice(1), 16); const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255; const m = (v: number, t: number) => Math.round(clamp((v * k) * 0.88 + t * 0.12, 0, 255)); return `rgb(${m(r, 22)},${m(g, 64)},${m(b, 111)})`; };
const WC: Record<string, string[]> = {};
const wcOf = (iso: string): string[] => { if (WC[iso]) return WC[iso]; let base = CMAP[iso] ? CMAP[iso].col : '#cccccc';
  const im = FLAG[iso]; if (im && im.width) { try { const cv = document.createElement('canvas'); cv.width = 12; cv.height = 8; const x = cv.getContext('2d')!; x.drawImage(im, 0, 0, 12, 8); const d = x.getImageData(0, 0, 12, 8).data; let r = 0, g = 0, b = 0, n = 0; for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 128) continue; r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; } if (n) { r /= n; g /= n; b /= n; const mx = Math.max(r, g, b, 1), k = Math.min(1, 210 / mx); base = '#' + [r, g, b].map((v) => Math.round(v * k).toString(16).padStart(2, '0')).join(''); } } catch (e) { /* */ } }
  WC[iso] = [shade(base, 0.88), shade(base, 0.8), shade(base, 0.72), shade(base, 0.64), shade(base, 0.56)]; return WC[iso]; };
const PC: Record<string, any> = T.pieces; const ANIM: any[] = T.anim; const SEGS: any[] = T.segs; const LINES: any[] = T.lines; const OV: any[] = T.ov;
const segAt = (t: number) => { for (const s of SEGS) if (t >= s.t0 && t < s.t1) return s; return SEGS[SEGS.length - 1]; };
const speakingAt = (t: number) => LINES.some((l) => t >= l.t0 && t < l.t1);
const CAM: any[] = T.cam;
const camAt = (t: number) => {
  if (t <= CAM[0][0]) return [CAM[0][1], CAM[0][2], CAM[0][3]];
  for (let i = 0; i < CAM.length - 1; i++) { const a = CAM[i], b = CAM[i + 1]; if (t >= a[0] && t < b[0]) { let u = (t - a[0]) / Math.max(1e-6, b[0] - a[0]); u = b[4] === 'lin' ? u : b[4] === 'out' ? eOut(u) : eIO(u); return [lerp(a[1], b[1], u), lerp(a[2], b[2], u), Math.exp(lerp(Math.log(a[3]), Math.log(b[3]), u))]; } }
  const l = CAM[CAM.length - 1]; return [l[1], l[2], l[3]];
};
const ringArea = (r: number[]) => { let a = 0; const n = r.length / 2; for (let i = 0; i < n; i++) { const j = (i + 1) % n; a += r[2 * i] * r[2 * j + 1] - r[2 * j] * r[2 * i + 1]; } return a / 2; };
const ringBB = (r: number[]) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i < r.length; i += 2) { x0 = Math.min(x0, r[i]); x1 = Math.max(x1, r[i]); y0 = Math.min(y0, r[i + 1]); y1 = Math.max(y1, r[i + 1]); } return [x0, y0, x1, y1]; };

// ---------------- dibujo ----------------
const star = (x: CanvasRenderingContext2D, cx: number, cy: number, r: number, rot = 0) => { x.beginPath(); for (let i = 0; i < 8; i++) { const a = rot + i * Math.PI / 4, rr = i % 2 ? r * 0.28 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath(); x.fill(); };
const eyes = (ctx: CanvasRenderingContext2D, t: number, px: number, py: number, er: number, look: number[], speaking: boolean, shock: number, ph = 0, happy = true) => {
  const blink = ((t + ph * 3.1) % 3.1) < 0.11 ? 0.15 : 1; const eh = er * (1.15 + 0.35 * shock) * blink;
  for (const sd of [-1, 1]) { const ex = px + sd * er * 1.25, ey = py - er * 0.25;
    ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2.2, er * 0.18); ctx.beginPath(); ctx.ellipse(ex, ey, er * (1 + 0.2 * shock), eh, 0, 0, 7); ctx.fill(); ctx.stroke();
    if (blink > 0.5) { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(ex + look[0] * er * 0.4, ey + look[1] * er * 0.45, er * (0.48 - 0.12 * shock), 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex + look[0] * er * 0.4 - er * 0.15, ey + look[1] * er * 0.45 - er * 0.18, er * 0.14, 0, 7); ctx.fill(); } }
  const my = py + er * 1.35; ctx.strokeStyle = INK; ctx.fillStyle = '#7a1f2b'; ctx.lineWidth = Math.max(2.2, er * 0.16);
  if (speaking || shock > 0.2) { const o = speaking ? 0.35 + 0.65 * Math.abs(Math.sin(t * 17)) : shock; ctx.beginPath(); ctx.ellipse(px, my, er * 0.55, er * (0.12 + 0.5 * o), 0, 0, 7); ctx.fill(); ctx.stroke(); }
  else if (happy) { ctx.beginPath(); ctx.arc(px, my - er * 0.3, er * 0.6, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); }
  else { ctx.beginPath(); ctx.arc(px, my + er * 0.25, er * 0.5, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke(); }
};
// prisma de un anillo en coordenadas de PANTALLA (pts), altura hp en px
const prismScreen = (ctx: CanvasRenderingContext2D, iso: string, pts: number[], hp: number, hl: string | null, alpha = 1) => {
  const n = pts.length / 2; if (n < 3) return; const wc = wcOf(iso); const sg = ringArea(pts) >= 0 ? 1 : -1;
  ctx.save(); ctx.globalAlpha = alpha; ctx.lineJoin = 'round';
  if (hp > 0.5) {
    const quads: number[][] = [];
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; const x0 = pts[2 * i], y0 = pts[2 * i + 1], x1 = pts[2 * j], y1 = pts[2 * j + 1]; const dx = x1 - x0, dy = y1 - y0; const ln = Math.hypot(dx, dy) || 1; const ny = (sg > 0 ? -dx : dx) / ln; const nx = (sg > 0 ? dy : -dy) / ln; if (ny <= 0) continue; quads.push([x0, y0, x1, y1, clamp(Math.round((nx + 1) * 2), 0, 4)]); }
    for (let b = 0; b < 5; b++) { const p = new Path2D(); let any = false; for (const q of quads) if (q[4] === b) { any = true; p.moveTo(q[0], q[1]); p.lineTo(q[2], q[3]); p.lineTo(q[2], q[3] - hp); p.lineTo(q[0], q[1] - hp); p.closePath(); } if (!any) continue; ctx.fillStyle = wc[b]; ctx.strokeStyle = wc[b]; ctx.lineWidth = 1.5; ctx.fill(p); ctx.stroke(p); }
  }
  const top = new Path2D(); top.moveTo(pts[0], pts[1] - hp); for (let i = 1; i < n; i++) top.lineTo(pts[2 * i], pts[2 * i + 1] - hp); top.closePath();
  ctx.fillStyle = CMAP[iso] ? CMAP[iso].col : '#ddd'; ctx.fill(top);
  const im = FLAG[iso]; if (im && im.width) { const b = ringBB(pts); const w = b[2] - b[0], h = b[3] - b[1]; const kk = Math.max(w / im.width, h / im.height); ctx.save(); ctx.clip(top); ctx.drawImage(im, b[0] + (w - im.width * kk) / 2, b[1] - hp + (h - im.height * kk) / 2, im.width * kk, im.height * kk); ctx.restore(); }
  ctx.lineWidth = hl ? 5 : 3; ctx.strokeStyle = hl || '#fff'; ctx.stroke(top);
  ctx.restore();
};
const toScreen = (r: number[], s: number, tx: number, ty: number, out?: number[]) => { const o = out || new Array(r.length); for (let i = 0; i < r.length; i += 2) { o[i] = r[i] * s + tx; o[i + 1] = r[i + 1] * s + ty; } return o; };
// estado de una pieza en t
const pieceState = (a: any, t: number) => {
  if (t < a.t0 || t > a.t1) return null; const p = PC[a.key]; const u = eIO(clamp((t - a.f0) / Math.max(0.05, a.f1 - a.f0)));
  const rise = eOut(clamp((t - a.t0) / Math.max(0.1, a.f0 - a.t0 + 0.2))); const fade = a.quick ? clamp((a.t1 - t) / 0.18) : clamp((a.t1 - t) / 0.3);
  return {p, u, rise, fade, flying: t >= a.f0 && t < a.f1, landed: t >= a.f1};
};
const arcPath = (ctx: CanvasRenderingContext2D, C: number[], a0: number, a1: number, s: number, tx: number, ty: number) => {
  let i0 = Math.round(a0 * 2), i1 = Math.round(a1 * 2); if (i1 < i0) i1 += 720; ctx.beginPath();
  for (let i = i0; i <= i1; i++) { const k = ((i % 720) + 720) % 720; const x = C[2 * k] * s + tx, y = C[2 * k + 1] * s + ty; if (i === i0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
};
const drawMap = (ctx: CanvasRenderingContext2D, t: number) => {
  const [cx, cy, cw] = camAt(t); const s = W / cw; const useA = cw > 9000; const seg = segAt(t); const spk = speakingAt(t);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2b7cc4'); g.addColorStop(1, '#17508f'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 0.07; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
  for (let i = 0; i < 14; i++) { const yy = ((i * 97 + t * 14) % (H + 40)) - 20; ctx.beginPath(); for (let xx = 0; xx <= W; xx += 40) ctx.lineTo(xx, yy + Math.sin(xx / 120 + t + i) * 6); ctx.stroke(); }
  ctx.globalAlpha = 1;
  const view = [cx - cw / 2, cy - (cw * H / W) / 2 - 3000, cx + cw / 2, cy + (cw * H / W) / 2];
  const offs = [-CIRC, 0, CIRC];
  const acts = ANIM.map((a) => ({a, st: pieceState(a, t)})).filter((x) => x.st);
  const away = new Set<string>(); for (const x of acts) if (t >= x.a.f0 && !x.a.quick) away.add(x.st!.p.id);
  // ---- mapa plano ----
  ctx.lineJoin = 'round';
  for (const o of offs) {
    if (view[2] < -CIRC / 2 + o || view[0] > CIRC / 2 + o) continue;
    const tx = W / 2 + (o - cx) * s, ty = H / 2 - cy * s;
    for (const c of CTS) {
      const b = c.bb; if (b[2] + o < view[0] || b[0] + o > view[2] || b[3] < view[1] || b[1] > view[3]) continue;
      const p = useA ? c.A : c.B; ctx.setTransform(s, 0, 0, s, tx, ty); ctx.fillStyle = c.col; ctx.fill(p);
      const im = FLAG[c.c]; if (im && im.width) { const x0 = b[0] * s + tx, y0 = b[1] * s + ty, w = (b[2] - b[0]) * s, h = (b[3] - b[1]) * s; const kk = Math.max(w / im.width, h / im.height); ctx.save(); ctx.clip(p); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 0.93; ctx.drawImage(im, x0 + (w - im.width * kk) / 2, y0 + (h - im.height * kk) / 2, im.width * kk, im.height * kk); ctx.restore(); }
      ctx.setTransform(s, 0, 0, s, tx, ty);
      if (away.has(c.c)) { ctx.fillStyle = 'rgba(8,24,48,0.62)'; ctx.fill(p); ctx.setLineDash([8 / s, 6 / s]); ctx.lineWidth = 2 / s; ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.stroke(p); ctx.setLineDash([]); }
      else { ctx.lineWidth = 1.3 / s; ctx.strokeStyle = 'rgba(20,35,55,0.55)'; ctx.stroke(p); }
    }
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  // oscurece el resto durante una parada o un intento
  const dk = seg.type === 'stop' || seg.type === 'attempt' ? 0.28 * clamp((t - seg.t0) / 0.4) * clamp((seg.t1 - t) / 0.3) + (seg.type === 'stop' ? 0 : 0) : 0;
  if (dk > 0.005) { ctx.fillStyle = `rgba(6,24,50,${dk})`; ctx.fillRect(0, 0, W, H); }
  const tx = W / 2 - cx * s, ty = H / 2 - cy * s;
  // ---- horizonte ----
  const R = T.rings.find((r: any) => t >= r.t0 && t < r.t1);
  if (R) { const a = clamp((t - R.t0) / 0.4) * clamp((R.t1 - t) / 0.3); const C = T.circle;
    ctx.save(); ctx.globalAlpha = a; ctx.setLineDash([14, 10]); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,0.85)'; arcPath(ctx, C, 0, 359.5, s, tx, ty); ctx.closePath(); ctx.stroke(); ctx.setLineDash([]);
    for (const ar of R.arcs) { const u = eOut(clamp((t - ar.t) / 0.7)); if (u <= 0) continue; const a1 = ar.a0 + (ar.a1 - ar.a0) * u; ctx.lineCap = 'round'; ctx.lineWidth = 22; ctx.strokeStyle = INK; arcPath(ctx, C, ar.a0, a1, s, tx, ty); ctx.stroke(); ctx.lineWidth = 14; ctx.strokeStyle = ar.c; arcPath(ctx, C, ar.a0, a1, s, tx, ty); ctx.stroke(); }
    ctx.restore(); }
  // ---- objetivo (torre) ----
  const hk = 0;
  const TP = toScreen(T.tring, s, tx, ty); prismScreen(ctx, TG, TP, hk, YEL);
  // vecinos reales que se levantan en su sitio
  if (seg.type === 'neigh') seg.ids.forEach((iso: string, i: number) => { const r = eOut(clamp((t - (seg.tt ? seg.tt[iso] : seg.t2 + 0.1 + i * 0.5)) / 0.5)) * clamp((seg.t1 - t) / 0.3); if (r <= 0) return; prismScreen(ctx, iso, toScreen(T.nbr[iso], s, tx, ty), hk * r, GRN); const bb = ringBB(T.nbr[iso]); const er = clamp(Math.sqrt((bb[2] - bb[0]) * (bb[3] - bb[1])) * s * 0.06, 8, 26); const c = [(bb[0] + bb[2]) / 2 * s + tx, (bb[1] + bb[3]) / 2 * s + ty - hk * r]; eyes(ctx, t, c[0], c[1], er, [0, 0], false, 0, hash(iso)); });
  // ---- piezas ----
  const draw = acts.map(({a, st}) => { const p = st!.p; const u = st!.u; const n = p.org.length; const pts = new Array(n);
    // desplazamiento a la copia del mundo mas cercana a la camara
    const cxw = lerp(p.co[0], p.cf[0], u); let best = 0, bd = 1e12; for (const o of offs) { const d = Math.abs(cxw + o - cx); if (d < bd) { bd = d; best = o; } }
    const lift = Math.sin(Math.PI * u) * (a.quick ? 0.04 : 0.07) * (H / 1080) * 1000;
    for (let i = 0; i < n; i += 2) { pts[i] = (lerp(p.org[i], p.fin[i], u) + best) * s + tx; pts[i + 1] = lerp(p.org[i + 1], p.fin[i + 1], u) * s + ty - lift; }
    const yb = ringBB(pts)[3]; return {a, st: st!, pts, yb, best, lift}; }).sort((x, y) => x.yb - y.yb);
  for (const d of draw) { const {a, st, pts} = d; const hp = hk * st.rise; const foc = seg.type === 'stop' && seg.key === a.key;
    // sombra durante el vuelo
    if (st.flying) { ctx.save(); ctx.globalAlpha = 0.25 * st.fade; ctx.fillStyle = '#04122a'; ctx.beginPath(); for (let i = 0; i < pts.length; i += 2) { const y = pts[i + 1] + d.lift; if (i === 0) ctx.moveTo(pts[i], y); else ctx.lineTo(pts[i], y); } ctx.closePath(); ctx.fill(); ctx.restore(); }
    prismScreen(ctx, st.p.id, pts, hp, foc && t >= a.tc ? a.col : (st.landed ? '#ffffff' : null), st.fade);
    // ojos
    const bb = ringBB(pts); const area = Math.abs(ringArea(pts)); const er = clamp(Math.sqrt(area) * 0.09, 7, foc ? 34 : 24);
    const cxp = lerp(st.p.co[0], st.p.cf[0], st.u); const cyp = lerp(st.p.co[1], st.p.cf[1], st.u); let ex = (cxp + d.best) * s + tx, ey = cyp * s + ty - d.lift - hp;
    if (ex < bb[0] || ex > bb[2]) ex = (bb[0] + bb[2]) / 2; if (er >= 7 && area > 500) { ctx.save(); ctx.globalAlpha = st.fade; const TCs = [T.tc[0] * s + tx, T.tc[1] * s + ty]; const shock = a.tc && t >= a.tc && t < a.tc + 0.8 ? 1 - (t - a.tc) / 0.8 : 0; eyes(ctx, t, ex, ey, er, [clamp((TCs[0] - ex) / 300, -1, 1), clamp((TCs[1] - ey) / 300, -1, 1) * 0.6], false, shock, hash(st.p.id), !a.deg || a.deg >= 90); ctx.restore(); }
    // estrellas al aterrizar
    const lu = (t - a.f1) / 0.6; if (lu > 0 && lu < 1 && !a.quick) { ctx.save(); ctx.globalAlpha = 1 - lu; ctx.fillStyle = '#fff'; const c = [(bb[0] + bb[2]) / 2, (bb[1] + bb[3]) / 2]; for (let k = 0; k < 8; k++) star(ctx, c[0] + Math.cos(k * 0.785) * (30 + eOut(lu) * 110), c[1] + Math.sin(k * 0.785) * (30 + eOut(lu) * 80), 12 * (1 - lu) + 3, k); ctx.restore(); }
  }
  // ojos del objetivo (encima de todo)
  { const er = clamp(Math.sqrt(Math.abs(ringArea(TP))) * 0.075, 10, 46); const ex = T.tc[0] * s + tx, ey = T.tc[1] * s + ty - hk; let shock = 0; for (const a of ANIM) if (a.tc && !a.quick && t >= a.tc && t < a.tc + 1.0) shock = Math.max(shock, (a.climax ? 1 : 0.6) * (1 - (t - a.tc) / 1.0));
    const focus = draw.find((d) => d.st.flying); const look = focus ? [clamp((ringBB(focus.pts)[0] + ringBB(focus.pts)[2]) / 2 - ex, -300, 300) / 300, clamp((ringBB(focus.pts)[1] + ringBB(focus.pts)[3]) / 2 - ey, -300, 300) / 300 * 0.6] : [Math.sin(t * 0.9) * 0.5, Math.cos(t * 1.3) * 0.3];
    if (ex > -100 && ex < W + 100) eyes(ctx, t, ex, ey, er, look, spk, shock, 0.3); }
  // lineas de velocidad
  const [ax, ay, aw] = camAt(t - 1 / 30); const spd = Math.abs(Math.log(cw / aw)) * 30 + Math.hypot(cx - ax, cy - ay) / cw * 30;
  if (spd > 0.8) { const k = clamp((spd - 0.8) / 2.5) * 0.3; ctx.strokeStyle = `rgba(255,255,255,${k})`; ctx.lineWidth = 3; for (let i = 0; i < 40; i++) { const an = hash('s' + i) * Math.PI * 2, r0 = 380 + hash('r' + i) * 300, l = 120 + hash('l' + i) * 260; ctx.beginPath(); ctx.moveTo(W / 2 + Math.cos(an) * r0, H / 2 + Math.sin(an) * r0); ctx.lineTo(W / 2 + Math.cos(an) * (r0 + l), H / 2 + Math.sin(an) * (r0 + l)); ctx.stroke(); } }
};

// ---------------- overlays DOM ----------------
const stroke = (w: number, c = INK) => ({WebkitTextStroke: `${w}px ${c}`, paintOrder: 'stroke fill'} as any);
const FlagBox: React.FC<{c: string; h: number}> = ({c, h}) => (<img src={staticFile(`wflags/${c.toLowerCase()}.svg`)} style={{height: h, width: h * 1.5, objectFit: 'cover', borderRadius: 6, border: `3px solid ${INK}`, boxShadow: '0 3px 0 rgba(0,0,0,0.3)'}} />);
const stepAt = (t: number) => { let s = T.steps[0]; for (const x of T.steps) if (x[0] <= t) s = x; return s; };
const TopBar: React.FC<{t: number}> = ({t}) => {
  if (t < T.hud0) return null; const seg = segAt(t); if (seg.type === 'close') return null; const a = clamp((t - T.hud0) / 0.4); const st = stepAt(t); const deg = st[1];
  const prev = T.steps[Math.max(0, T.steps.indexOf(st) - 1)]; const u = eOut(clamp((t - st[0]) / 0.7)); const shown = Math.round(lerp(prev[1], deg, u));
  return (<div style={{position: 'absolute', left: (W - 1060) / 2, top: POR ? 235 : 18, width: 1060, background: 'rgba(13,35,56,0.94)', border: `3px solid ${INK}`, borderRadius: 18, padding: '8px 22px 10px', boxShadow: '0 5px 0 rgba(0,0,0,0.3)', opacity: a}}>
    <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}><div style={{fontFamily: 'Lilita', fontSize: 30, color: '#fff', letterSpacing: 1, whiteSpace: 'nowrap'}}>¿CUÁNTOS PAÍSES PARA <span style={{color: YEL}}>RODEAR</span> A {TN.toUpperCase()}?</div><div style={{fontFamily: 'Fredoka', fontSize: 28, color: YEL, whiteSpace: 'nowrap'}}>{st[2] ? `${st[2]} PAÍSES · ` : ''}{shown}° / 360°</div></div>
    <div style={{marginTop: 6, height: 12, background: 'rgba(255,255,255,0.18)', borderRadius: 7, overflow: 'hidden'}}><div style={{width: `${(shown / 360) * 100}%`, height: '100%', background: `linear-gradient(90deg, ${YEL}, ${ORA})`}} /></div>
  </div>);
};
const SideList: React.FC<{t: number}> = ({t}) => {
  if (POR) return null; const seg = segAt(t); if (seg.type !== 'stop' && seg.type !== 'talk') return null; if (t < T.hud0) return null;
  const rows = T.rows.filter((r: any) => r.t <= t).slice().sort((x: any, y: any) => y.deg - x.deg).slice(0, 6); if (!rows.length) return null; const a = clamp((t - seg.t0) / 0.3) * clamp((seg.t1 - t) / 0.3 + 0.6);
  const cur = seg.type === 'stop' ? seg.iso : '';
  return (<div style={{position: 'absolute', right: 26, top: 110, width: 340, display: 'flex', flexDirection: 'column', gap: 7, opacity: clamp(a)}}>
    <div style={{fontFamily: 'Lilita', fontSize: 26, color: YEL, ...stroke(6), marginBottom: 2}}>🏆 MÁS HORIZONTE TAPADO</div>
    {rows.map((x: any, i: number) => (<div key={x.iso} style={{display: 'flex', alignItems: 'center', gap: 10, background: x.iso === cur ? 'rgba(255,255,255,0.96)' : 'rgba(13,35,56,0.82)', border: `3px solid ${x.iso === cur ? YEL : 'transparent'}`, borderRadius: 12, padding: '4px 10px'}}>
      <div style={{width: 26, fontFamily: 'Lilita', fontSize: 24, color: x.iso === cur ? INK : YEL}}>{i + 1}</div><FlagBox c={x.iso} h={24} /><div style={{flex: 1, fontFamily: 'Lilita', fontSize: 22, color: x.iso === cur ? INK : '#fff', whiteSpace: 'nowrap', overflow: 'hidden'}}>{NAME[x.iso]}</div>
      <div style={{fontFamily: 'Lilita', fontSize: 22, color: INK, background: x.col, borderRadius: 8, padding: '0 10px'}}>{x.deg}°</div></div>))}
  </div>);
};
const ratio = (iso: string) => { const a = T.area[iso], ta = T.area[TG]; if (!a || !ta) return ''; const r = ta / a; return r >= 1.05 ? `${TN} es ${r >= 10 ? fmtN(r) : r.toFixed(1).replace('.', ',')} veces más grande` : r <= 0.95 ? `${(1 / r).toFixed(1).replace('.', ',')} veces más grande que ${TN}` : `Casi igual que ${TN}`; };
const BottomBar: React.FC<{t: number}> = ({t}) => {
  const s = segAt(t); if (s.type !== 'stop') return null; const a = clamp((t - s.t0 - 0.3) / 0.3) * clamp((s.t1 - t) / 0.2); const rv = popT(t, s.tc, 0.3);
  return (<div style={{position: 'absolute', left: 28, bottom: POR ? 470 : 28, display: 'flex', alignItems: 'center', gap: 14, background: 'rgba(13,35,56,0.95)', border: `3px solid ${INK}`, borderRadius: 16, padding: '8px 18px 8px 12px', boxShadow: '0 5px 0 rgba(0,0,0,0.3)', opacity: a, transform: `translateY(${(1 - a) * 30}px)`}}>
    <FlagBox c={s.iso} h={44} />
    <div><div style={{fontFamily: 'Lilita', fontSize: 34, color: '#fff', lineHeight: 1}}>{NAME[s.iso].toUpperCase()} <span style={{fontSize: 22, color: YEL}}>A TAMAÑO REAL</span></div><div style={{fontFamily: 'Fredoka', fontSize: 18, color: '#bfe8ff', marginTop: 2}}>{s.area ? `${fmtN(s.area)} km² · ${ratio(s.iso)}` : ''}</div></div>
    <div style={{fontFamily: 'Lilita', fontSize: 34, color: INK, background: s.col, borderRadius: 10, padding: '2px 16px', transform: `scale(${back(rv)})`, opacity: rv}}>{s.deg}°</div>
  </div>);
};
// etiqueta grande sobre la pieza que acaba de llegar
const pieceScreen = (a: any, t: number) => { const [cx, cy, cw] = camAt(t); const s = W / cw; const p = PC[a.key]; const u = eIO(clamp((t - a.f0) / Math.max(0.05, a.f1 - a.f0))); const b = p.bf, bo = p.bo; const x0 = lerp(bo[0], b[0], u), x1 = lerp(bo[2], b[2], u), y0 = lerp(bo[1], b[1], u); let best = 0, bd = 1e12; for (const o of [-CIRC, 0, CIRC]) { const d = Math.abs((x0 + x1) / 2 + o - cx); if (d < bd) { bd = d; best = o; } } return [((x0 + x1) / 2 + best - cx) * s + W / 2, (y0 - cy) * s + H / 2]; };
const Labels: React.FC<{t: number}> = ({t}) => {
  const s = segAt(t); const out: React.ReactNode[] = [];
  if (s.type === 'stop') { const a = ANIM.find((x) => x.key === s.key && !x.quick && x.t0 >= s.t0 - 0.5); if (a && t >= a.f1) { const [px, py] = pieceScreen(a, t); const o = clamp((t - a.f1) / 0.25) * clamp((s.t1 - t) / 0.3); const got = t >= a.tc; const pop = got ? 1 + 0.15 * Math.max(0, 1 - (t - a.tc) / 0.35) : 1; const fs = got ? 104 : 52;
    out.push(<div key="pl" style={{position: 'absolute', left: clamp(px, 300, W - 420), top: clamp(py - (got ? 200 : 120), 120, H - 280), transform: `translateX(-50%) scale(${pop})`, transformOrigin: '50% 100%', opacity: o, textAlign: 'center', whiteSpace: 'nowrap'}}>
      <div style={{fontFamily: 'Lilita', fontSize: fs, color: got ? '#fff' : '#fff', lineHeight: 1, ...stroke(fs * 0.17), textShadow: '0 8px 0 rgba(0,0,0,0.35)'}}>{got ? `${a.deg}°` : NAME[s.iso].toUpperCase()}</div>
      {got ? <div style={{display: 'inline-block', marginTop: 4, fontFamily: 'Lilita', fontSize: 34, color: INK, background: a.col, border: `4px solid ${INK}`, borderRadius: 12, padding: '0 16px'}}>{Math.round(a.deg / 3.6)} % DEL HORIZONTE</div> : null}</div>); } }
  if (s.type === 'attempt') { for (const a of ANIM) { if (!a.key.startsWith(s.pool + ':') || t < a.f1 || t > a.t1) continue; const [px, py] = pieceScreen(a, t); const o = clamp((t - a.f1) / 0.25) * clamp((s.t1 - t) / 0.3); const iso = PC[a.key].id;
    out.push(<div key={a.key} style={{position: 'absolute', left: clamp(px, 90, W - 90), top: clamp(py - 46, 110, H - 80), transform: 'translateX(-50%)', opacity: o, display: 'flex', alignItems: 'center', gap: 8, background: 'rgba(13,35,56,0.92)', border: `3px solid ${s.col}`, borderRadius: 10, padding: '2px 10px'}}><FlagBox c={iso} h={20} /><div style={{fontFamily: 'Lilita', fontSize: 22, color: '#fff', whiteSpace: 'nowrap'}}>{NAME[iso].toUpperCase()}</div></div>); }
    const u = back(popT(t, s.tc, 0.4)); if (t >= s.tc) out.push(<div key="st" style={{position: 'absolute', left: POR ? W / 2 : W - 330, top: POR ? 700 : 190, transform: `translate(-50%,0) scale(${u}) rotate(-8deg)`, textAlign: 'center', opacity: clamp((s.t1 - t) / 0.3)}}>
      <div style={{fontFamily: 'Lilita', fontSize: 110, color: '#fff', lineHeight: 1, ...stroke(17), textShadow: '0 8px 0 rgba(0,0,0,0.35)'}}>¡{s.n} PAÍSES!</div>
      <div style={{display: 'inline-block', marginTop: 6, fontFamily: 'Lilita', fontSize: 44, color: INK, background: s.closed ? GRN : '#e63946', border: `5px solid ${INK}`, borderRadius: 14, padding: '0 22px'}}>{s.closed ? '¡ANILLO CERRADO!' : '¡HAY HUECOS!'}</div></div>);
    const ga = clamp((t - s.t0 - 0.4) / 0.3) * clamp((s.tc - t) / 0.3); if (ga > 0) out.push(<div key="gl" style={{position: 'absolute', left: 26, top: POR ? 360 : 110, opacity: ga, background: s.col, border: `4px solid ${INK}`, borderRadius: 14, padding: '0 20px', fontFamily: 'Lilita', fontSize: 40, color: '#fff', ...stroke(6), transform: 'rotate(-2deg)'}}>{s.label}</div>); }
  return <>{out}</>;
};
const Over: React.FC<{t: number}> = ({t}) => {
  const out: React.ReactNode[] = [];
  for (const o of OV) { if (t < o.t0 || t >= o.t1 + 0.15) continue; const u = back(popT(t, o.t0, 0.45)); const a = clamp((o.t1 + 0.15 - t) / 0.3);
    if (o.k === 'title') out.push(<div key="ti" style={{position: 'absolute', left: 0, right: 0, top: POR ? 260 : 40, display: 'flex', justifyContent: 'center', opacity: a}}><div style={{textAlign: 'center', transform: `scale(${u}) rotate(-1.5deg)`, fontFamily: 'Lilita', fontSize: POR ? 104 : 84, color: '#fff', lineHeight: 1.02, ...stroke(16), textShadow: '0 10px 0 rgba(0,0,0,0.35)'}}>{POR ? <>¿CUÁNTOS PAÍSES<br />HACEN FALTA</> : '¿CUÁNTOS PAÍSES HACEN FALTA'}<br />PARA <span style={{color: YEL}}>RODEAR</span>{POR ? <br /> : ' '}A <span style={{color: '#ff5a4f'}}>{TN.toUpperCase()}</span>?</div></div>);
    if (o.k === 'block') out.push(<div key={'b' + o.t0} style={{position: 'absolute', left: 0, right: 0, top: POR ? 520 : 200, display: 'flex', justifyContent: 'center', opacity: a}}><div style={{textAlign: 'center', transform: `scale(${u}) rotate(-2deg)`}}>
      <div style={{display: 'inline-block', fontFamily: 'Lilita', fontSize: 52, color: '#fff', background: '#e63946', border: `4px solid ${INK}`, borderRadius: 12, padding: '0 22px', marginBottom: 14}}>{o.sub}</div>
      <div style={{fontFamily: 'Lilita', fontSize: o.title.length > 18 ? 96 : 118, color: '#fff', lineHeight: 1.02, ...stroke(16), textShadow: '0 10px 0 rgba(0,0,0,0.35)', maxWidth: W - 120}}>{o.title}</div></div></div>);
    if (o.k === 'big') out.push(<div key={'g' + o.t0} style={{position: 'absolute', left: 0, right: 0, top: POR ? 1180 : 690, display: 'flex', justifyContent: 'center', opacity: a}}><div style={{textAlign: 'center', transform: `scale(${u}) rotate(-2deg)`}}>
      <div style={{fontFamily: 'Lilita', fontSize: o.big.length > 8 ? 92 : 140, color: '#fff', lineHeight: 1, ...stroke(18), textShadow: '0 10px 0 rgba(0,0,0,0.35)'}}>{o.big}</div>
      <div style={{display: 'inline-block', marginTop: 6, fontFamily: 'Lilita', fontSize: 40, color: INK, background: o.col, border: `5px solid ${INK}`, borderRadius: 14, padding: '0 20px'}}>{o.sub}</div></div></div>);
    if (o.k === 'rules') { const R = [['1', 'TAMAÑO REAL: mover y girar, nunca encoger', YEL], ['2', 'No se pueden pisar entre ellos', ORA], ['3', `Todos tienen que tocar a ${TN}`, '#b48cff'], ['4', 'Anillo cerrado: ni un hueco al mar', GRN]];
      out.push(<div key="ru" style={{position: 'absolute', left: POR ? 40 : 40, top: POR ? 1150 : 140, width: POR ? W - 80 : 760, opacity: a}}><div style={{background: 'rgba(13,35,56,0.95)', border: `4px solid ${INK}`, borderRadius: 20, padding: '12px 22px 18px', boxShadow: '0 6px 0 rgba(0,0,0,0.3)'}}>
        <div style={{fontFamily: 'Lilita', fontSize: 46, color: YEL, marginBottom: 6}}>📏 LAS REGLAS</div>
        {R.map((r, i) => { const v = back(popT(t, o.t0 + 0.3 + i * (o.t1 - o.t0 - 1) / 4, 0.35)); return (<div key={r[0]} style={{display: 'flex', alignItems: 'center', gap: 14, marginTop: 10, opacity: clamp(v), transform: `translateX(${(1 - clamp(v)) * 60}px)`}}>
          <div style={{width: 52, height: 52, borderRadius: 26, background: r[2], border: `4px solid ${INK}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Lilita', fontSize: 32, color: INK}}>{r[0]}</div>
          <div style={{fontFamily: 'Fredoka', fontSize: 30, color: '#fff'}}>{r[1]}</div></div>); })}
      </div></div>); }
    if (o.k === 'sub') out.push(<div key={'s' + o.t0} style={{position: 'absolute', left: 0, right: 0, top: POR ? 1250 : 820, display: 'flex', justifyContent: 'center', opacity: a}}><div style={{transform: `scale(${u})`, display: 'flex', alignItems: 'center', gap: 18, background: '#e62117', border: `5px solid ${INK}`, borderRadius: 18, padding: '10px 34px', fontFamily: 'Lilita', fontSize: 60, color: '#fff', ...stroke(5), boxShadow: '0 8px 0 rgba(0,0,0,0.35)'}}>▶ SUSCRÍBETE</div></div>);
    if (o.k === 'close') out.push(<div key="cl" style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: `rgba(8,20,40,${0.3 * clamp((t - o.t0) / 0.3)})`}}>
      <div style={{transform: `scale(${u}) rotate(-2deg)`, textAlign: 'center', fontFamily: 'Lilita', fontSize: POR ? 96 : 110, color: '#fff', lineHeight: 1.03, ...stroke(17), textShadow: '0 10px 0 rgba(0,0,0,0.35)'}}>¿CON QUÉ PAÍSES<br />RODEARÍAS TÚ A <span style={{color: YEL}}>{TN.toUpperCase()}</span>?</div></div>);
  }
  return <>{out}</>;
};

export const RodearV: React.FC = () => {
  const frame = useCurrentFrame(); const t = frame / FPS; const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current; if (!c) return; const x = c.getContext('2d'); if (!x) return; drawMap(x, t); }, [t]);
  return (<AbsoluteFill style={{background: '#17508f'}}>
    <canvas ref={ref} width={W} height={H} style={{position: 'absolute', inset: 0}} />
    <TopBar t={t} /><SideList t={t} /><BottomBar t={t} /><Labels t={t} /><Over t={t} />
  </AbsoluteFill>);
};
