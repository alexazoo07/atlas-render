// ¿Y si cada país fuera tan ALTO como su MONTAÑA más alta? — mismo look que Names (mapa plano, banderas, ojos), países extruidos hacia arriba.
import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill, staticFile, useCurrentFrame, delayRender, continueRender} from 'remotion';
import MAPJ from './altos/map.json';
import TLJ from './altos/tlv.json';
import EXJ from './altos/extra.json';

const M: any = MAPJ; const T: any = TLJ; const EX: any = EXJ;
const W: number = (TLJ as any).vw || 1920, H: number = (TLJ as any).vh || 1080, FPS = 60, POR = H > W, CIRC: number = T.circ, VK: number = T.vk;
export const altosVFrames = () => Math.round(T.dur * FPS);
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const eIO = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const eOut = (u: number) => 1 - Math.pow(1 - u, 3);
const back = (u: number, c1 = 1.9) => { u = clamp(u); const c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
const popT = (t: number, t0: number, d = 0.35) => clamp((t - t0) / d);
const hash = (s: string | number) => { s = String(s); let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 10000) / 10000; };
const UNIT: string = (TLJ as any).unit || 'm'; const HB: string = (TLJ as any).hook.big || 'NP', HS: string = (TLJ as any).hook.small || 'MV'; const REFV: any = (TLJ as any).ref || {km: 330, word: 'EIFFEL', iso: ''};
const fmtM = (v: number, dec = false) => (dec ? v.toFixed(1).replace('.', ',') : Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')) + ' ' + UNIT;

// ---------------- assets ----------------
const hold = delayRender('altos-assets');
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
const mkPath = (rings: number[][], q: number, idx?: number[] | null, not = false) => { const p = new Path2D(); rings.forEach((r, k) => { if (idx) { const has = idx.includes(k); if (has === not) return; } p.moveTo(r[0] / q, r[1] / q); for (let i = 2; i < r.length; i += 2) p.lineTo(r[i] / q, r[i + 1] / q); p.closePath(); }); return p; };
type CT = {c: string; bb: number[]; f: number[]; A: Path2D; B: Path2D; col: string; rA: number[][]; rB: number[][]; ent?: any; kA?: Path2D; kB?: Path2D; oA?: Path2D; oB?: Path2D};
const ENTS: any[] = T.ents; const EM: Record<string, any> = {}; for (const e of ENTS) EM[e.iso] = e;
const CTS: CT[] = M.countries.map((c0: any) => {
  const c = EX[c0.c] ? {...c0, ...EX[c0.c]} : c0; const e = EM[c.c];
  const o: CT = {c: c.c, bb: c.bb, f: c.f, A: mkPath(c.A, 1), B: mkPath(c.B, 10), col: PAL[Math.floor(hash(c.c) * PAL.length)], rA: c.A, rB: c.B, ent: e};
  if (e) { o.kA = mkPath(c.A, 1, e.keep); o.kB = mkPath(c.B, 10, e.keepB); o.oA = mkPath(c.A, 1, e.keep, true); o.oB = mkPath(c.B, 10, e.keepB, true); }
  return o;
});
const CMAP: Record<string, CT> = {}; for (const c of CTS) CMAP[c.c] = c;
const FACE: Record<string, number[]> = {NO: [860, -9050, 520], NL: [610, -6900, 90], US: [-10700, -4900, 1500], CA: [-12400, -8300, 1900], RU: [10000, -9300, 2700], CI: [-620, -840, 250], ES: [-406, -4782, 367], PT: [-879, -4905, 98], CL: [-7760, 4300, 260], AR: [-7000, 4300, 560]};
const FB: Record<string, number[]> = {CA: [-15700, -13000, -5850, -5100], NO: [100, -11400, 3750, -7900], NL: [350, -7150, 850, -6700], US: [-14200, -6600, -7400, -2800], RU: [3000, -12800, 20015, -5035], FR: [-700, -6400, 1000, -4800]};
const faceOf = (c: CT) => FACE[c.c] || c.f;
const boxOf = (c: CT) => FB[c.c] || (c.ent ? c.ent.mb : c.bb);
const shade = (hex: string, k: number) => { const n = parseInt(hex.slice(1), 16); const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255; const m = (v: number, t: number) => Math.round(clamp((v * k) * 0.88 + t * 0.12, 0, 255)); return `rgb(${m(r, 22)},${m(g, 64)},${m(b, 111)})`; };
const OCE = [32, 96, 159];
const mixRgb = (str: string, k: number) => { let r: number, g: number, b: number; if (str[0] === '#') { const n = parseInt(str.slice(1), 16); r = (n >> 16) & 255; g = (n >> 8) & 255; b = n & 255; } else { const m = str.match(/\d+/g)!.map(Number); r = m[0]; g = m[1]; b = m[2]; } return `rgb(${Math.round(OCE[0] + (r - OCE[0]) * k)},${Math.round(OCE[1] + (g - OCE[1]) * k)},${Math.round(OCE[2] + (b - OCE[2]) * k)})`; };
const wcOf = (c: CT): string[] => { const a = c as any; if (a.wc) return a.wc; let base = c.col;
  const im = FLAG[c.c]; if (im && im.width) { try { const cv = document.createElement('canvas'); cv.width = 12; cv.height = 8; const x = cv.getContext('2d')!; x.drawImage(im, 0, 0, 12, 8); const d = x.getImageData(0, 0, 12, 8).data; let r = 0, g = 0, b = 0, n = 0; for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 128) continue; r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; } if (n) { r /= n; g /= n; b /= n; const mx = Math.max(r, g, b, 1), k = Math.min(1, 210 / mx); base = '#' + [r, g, b].map((v) => Math.round(v * k).toString(16).padStart(2, '0')).join(''); } } catch (e) { /* ignore */ } }
  if (c.c === 'NP') base = '#6f9bff';
  a.wc = [shade(base, 0.88), shade(base, 0.8), shade(base, 0.72), shade(base, 0.64), shade(base, 0.56)]; return a.wc; };

// aristas frontales (cara sur) de los anillos mantenidos: para las paredes de la extrusion
type Ed = {n: number; x0: Float32Array; y0: Float32Array; x1: Float32Array; y1: Float32Array; sh: Uint8Array; fp: Path2D};
const EDC: Record<string, Ed> = {};
const getEd = (c: CT, lvl: number, idx: number[], tag = ''): Ed => {
  const key = c.c + lvl + tag; if (EDC[key]) return EDC[key];
  const rings = lvl ? c.rB : c.rA, q = lvl ? 10 : 1; const L: number[][] = [];
  for (const k of idx) { const r = rings[k]; if (!r) continue; const m = r.length / 2; let a = 0; for (let i = 0; i < m; i++) { const j = (i + 1) % m; a += r[2 * i] * r[2 * j + 1] - r[2 * j] * r[2 * i + 1]; }
    const sg = a >= 0 ? 1 : -1; const nxs: number[] = [], nys: number[] = [];
    for (let i = 0; i < m; i++) { const j = (i + 1) % m; const dx = (r[2 * j] - r[2 * i]) / q, dy = (r[2 * j + 1] - r[2 * i + 1]) / q; const ln = Math.hypot(dx, dy) || 1; nxs.push((sg > 0 ? dy : -dy) / ln); nys.push((sg > 0 ? -dx : dx) / ln); }
    const W5 = 4; for (let i = 0; i < m; i++) { const j = (i + 1) % m; const x0 = r[2 * i] / q, y0 = r[2 * i + 1] / q, x1 = r[2 * j] / q, y1 = r[2 * j + 1] / q; if (nys[i] <= 0) continue; let sm = 0; for (let w = -W5; w <= W5; w++) sm += nxs[(i + w + m * 3) % m]; sm /= (2 * W5 + 1); L.push([x0, y0, x1, y1, clamp(Math.round((sm + 1) * 2), 0, 4)]); } }
  L.sort((p, q2) => (p[1] + p[3]) - (q2[1] + q2[3]));
  const n = L.length, e: Ed = {n, x0: new Float32Array(n), y0: new Float32Array(n), x1: new Float32Array(n), y1: new Float32Array(n), sh: new Uint8Array(n), fp: new Path2D()};
  L.forEach((l, i) => { e.x0[i] = l[0]; e.y0[i] = l[1]; e.x1[i] = l[2]; e.y1[i] = l[3]; e.sh[i] = l[4]; e.fp.moveTo(l[0], l[1]); e.fp.lineTo(l[2], l[3]); });
  EDC[key] = e; return e;
};
// huella para el skyline: anillo mayor + los de >=15% de su area
const skIdx = (c: CT): number[] => { const ar = c.rA.map((r) => { const m = r.length / 2; let a = 0; for (let i = 0; i < m; i++) { const j = (i + 1) % m; a += r[2 * i] * r[2 * j + 1] - r[2 * j] * r[2 * i + 1]; } return Math.abs(a) / 2; }); const keep: number[] = c.ent.keep; let mx = 0; for (const k of keep) mx = Math.max(mx, ar[k]); return keep.filter((k) => ar[k] >= 0.15 * mx); };
const SKI: Record<string, {idx: number[]; bb: number[]; P: Path2D}> = {};
for (const e of ENTS) { const c = CMAP[e.iso]; const idx = skIdx(c); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const k of idx) { const r = c.rA[k]; for (let i = 0; i < r.length; i += 2) { x0 = Math.min(x0, r[i]); x1 = Math.max(x1, r[i]); y0 = Math.min(y0, r[i + 1]); y1 = Math.max(y1, r[i + 1]); } } SKI[e.iso] = {idx, bb: [x0, y0, x1, y1], P: mkPath(c.rA, 1, idx)}; }

// ---------------- camara ----------------
const CAM: any[] = T.cam;
const camAt = (t: number) => {
  if (t <= CAM[0][0]) return [CAM[0][1], CAM[0][2], CAM[0][3]];
  for (let i = 0; i < CAM.length - 1; i++) {
    const a = CAM[i], b = CAM[i + 1];
    if (t >= a[0] && t < b[0]) { let u = (t - a[0]) / Math.max(1e-6, b[0] - a[0]); u = b[4] === 'lin' ? u : b[4] === 'out' ? eOut(u) : eIO(u); return [lerp(a[1], b[1], u), lerp(a[2], b[2], u), Math.exp(lerp(Math.log(a[3]), Math.log(b[3]), u))]; }
  }
  const l = CAM[CAM.length - 1]; return [l[1], l[2], l[3]];
};
const SEGS: any[] = T.segs; const LINES: any[] = T.lines;
const segAt = (t: number) => { for (const s of SEGS) if (t >= s.t0 && t < s.t1) return s; return SEGS[SEGS.length - 1]; };
const riseOf = (e: any, t: number) => { const u = clamp((t - e.t0) / e.rd); if (u <= 0) return 0; return back(eIO(u), 0.75); };
const speakingAt = (t: number) => { for (const l of LINES) if (l.who !== 'N' && t >= l.t0 && t < l.t1) return l; return null; };
const hkSeg = SEGS[0];
const PREVC = new Map<any, string>(); { let last = ''; for (const sg of SEGS) { PREVC.set(sg, last); if (sg.type === 'country') last = sg.iso; if (sg.type === 'block') last = ''; } }

// ---------------- dibujo ----------------
const INK = '#0d2338', YEL = '#ffd23f', ORA = '#ff6b3d';
const star = (x: CanvasRenderingContext2D, cx: number, cy: number, r: number, rot = 0) => { x.beginPath(); for (let i = 0; i < 8; i++) { const a = rot + i * Math.PI / 4, rr = i % 2 ? r * 0.28 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath(); x.fill(); };
const mountain = (ctx: CanvasRenderingContext2D, x: number, y: number, z: number, snow: boolean) => {
  if (UNIT === 'km') return;
  ctx.save(); ctx.translate(x, y); ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(2, z * 0.09); ctx.strokeStyle = INK;
  ctx.fillStyle = '#56627f'; ctx.beginPath(); ctx.moveTo(-z * 1.3, 0); ctx.lineTo(-z * 0.55, -z * 0.95); ctx.lineTo(-z * 0.1, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#6c7a9c'; ctx.beginPath(); ctx.moveTo(-z * 0.95, 0); ctx.lineTo(0, -z * 1.75); ctx.lineTo(z * 0.95, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  if (snow) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(0, -z * 1.75); ctx.lineTo(-z * 0.36, -z * 1.04); ctx.lineTo(-z * 0.14, -z * 1.14); ctx.lineTo(0, -z * 0.98); ctx.lineTo(z * 0.17, -z * 1.14); ctx.lineTo(z * 0.36, -z * 1.04); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  ctx.restore();
};
const eyes = (ctx: CanvasRenderingContext2D, t: number, px: number, py: number, er: number, look: number[], speaking: boolean, shock: number, ph = 0) => {
  const blink = ((t + ph * 3.1) % 3.1) < 0.11 ? 0.15 : 1; const eh = er * (1.15 + 0.35 * shock) * blink;
  for (const sd of [-1, 1]) { const ex = px + sd * er * 1.25, ey = py - er * 0.25;
    ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2.2, er * 0.18); ctx.beginPath(); ctx.ellipse(ex, ey, er * (1 + 0.2 * shock), eh, 0, 0, 7); ctx.fill(); ctx.stroke();
    if (blink > 0.5) { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(ex + look[0] * er * 0.4, ey + look[1] * er * 0.45, er * (0.48 - 0.12 * shock), 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex + look[0] * er * 0.4 - er * 0.15, ey + look[1] * er * 0.45 - er * 0.18, er * 0.14, 0, 7); ctx.fill(); } }
  const my = py + er * 1.35; ctx.strokeStyle = INK; ctx.fillStyle = '#7a1f2b'; ctx.lineWidth = Math.max(2.2, er * 0.16);
  if (speaking || shock > 0.2) { const o = speaking ? 0.35 + 0.65 * Math.abs(Math.sin(t * 17)) : shock; ctx.beginPath(); ctx.ellipse(px, my, er * 0.55, er * (0.12 + 0.5 * o), 0, 0, 7); ctx.fill(); ctx.stroke(); }
  else { ctx.beginPath(); ctx.arc(px, my - er * 0.3, er * 0.6, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); }
};
// bandera dentro de un trazado (en km) con transformacion (s,tx,ty)
const flagFill = (ctx: CanvasRenderingContext2D, c: CT, path: Path2D, s: number, tx: number, ty: number, alpha: number, bxo?: number[]) => {
  const im = FLAG[c.c]; if (!im || !im.width) return; const b = bxo || boxOf(c);
  const x0 = b[0] * s + tx, y0 = b[1] * s + ty, x1 = b[2] * s + tx, y1 = b[3] * s + ty; const w = x1 - x0, h = y1 - y0, kk = Math.max(w / im.width, h / im.height);
  ctx.save(); ctx.setTransform(s, 0, 0, s, tx, ty); ctx.clip(path); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = alpha;
  ctx.drawImage(im, x0 + (w - im.width * kk) / 2, y0 + (h - im.height * kk) / 2, im.width * kk, im.height * kk); ctx.restore();
};
// prisma: s,tx,ty = transformacion mundo->pantalla; hk = altura en unidades de mundo
const drawPrism = (ctx: CanvasRenderingContext2D, c: CT, lvl: number, s: number, tx: number, ty: number, hk: number, hMeters: number, hl: boolean, kpm: number, idxOv?: number[], P?: Path2D, tag = '', ga = 1) => {
  const e = c.ent; const idx = idxOv || (lvl ? e.keepB : e.keep); const kp = P || (lvl ? c.kB! : c.kA!); const ed = getEd(c, lvl, idx, tag); const wc0: string[] = wcOf(c); const dim = ga < 0.999; const wc: string[] = dim ? wc0.map((q) => mixRgb(q, ga)) : wc0;
  ctx.setTransform(s, 0, 0, s, tx, ty); ctx.lineJoin = 'round'; ctx.fillStyle = wc[3]; ctx.fill(kp);
  if (hk > 0.0001) {
    for (let b = 0; b < 5; b++) { const p = new Path2D(); let any = false; for (let i = 0; i < ed.n; i++) if (ed.sh[i] === b) { any = true; p.moveTo(ed.x0[i], ed.y0[i]); p.lineTo(ed.x1[i], ed.y1[i]); p.lineTo(ed.x1[i], ed.y1[i] - hk); p.lineTo(ed.x0[i], ed.y0[i] - hk); p.closePath(); } if (!any) continue; ctx.fillStyle = wc[b]; ctx.strokeStyle = wc[b]; ctx.lineWidth = 1.5 / s; ctx.fill(p); ctx.stroke(p); }
    // lineas de contorno cada 1000 m (o 100 m si es bajito): sirven de regla en la propia pared
    const step = hMeters >= 2500 ? 1000 : hMeters >= 500 ? 250 : hMeters >= 40 ? 50 : 0;
    if (step) { ctx.lineWidth = 1.2 / s; ctx.strokeStyle = 'rgba(255,255,255,0.22)'; for (let m = step; m < hMeters; m += step) { ctx.setTransform(s, 0, 0, s, tx, ty - m * kpm * s); ctx.stroke(ed.fp); } }
  }
  ctx.setTransform(s, 0, 0, s, tx, ty - hk * s); ctx.fillStyle = dim ? mixRgb(c.col, ga) : c.col; ctx.fill(kp); flagFill(ctx, c, kp, s, tx, ty - hk * s, ga);
  ctx.setTransform(s, 0, 0, s, tx, ty - hk * s); ctx.lineWidth = (hl ? 6 : 3.4) / s; ctx.strokeStyle = hl ? YEL : (dim ? mixRgb('#ffffff', Math.max(ga, 0.5)) : '#fff'); ctx.stroke(kp);
};

const drawMap = (ctx: CanvasRenderingContext2D, t: number) => {
  const [cx, cy, cw] = camAt(t); const s = W / cw; const useA = cw > 9000; const lvl = useA ? 0 : 1;
  const seg = segAt(t); const focus = seg.type === 'country' ? EM[seg.iso] : null; const sp = speakingAt(t);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2b7cc4'); g.addColorStop(1, '#17508f'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 0.07; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
  for (let i = 0; i < 14; i++) { const yy = ((i * 97 + t * 14) % (H + 40)) - 20; ctx.beginPath(); for (let xx = 0; xx <= W; xx += 40) ctx.lineTo(xx, yy + Math.sin(xx / 120 + t + i) * 6); ctx.stroke(); }
  ctx.globalAlpha = 1;
  const view = [cx - cw / 2, cy - (cw * H / W) / 2 - 7000 * VK, cx + cw / 2, cy + (cw * H / W) / 2];
  const offs = [-CIRC, 0, CIRC]; const hlSet = new Set<string>(); const dl = T.duels.find((d: any) => t >= d.t0 && t < d.t1); if (dl) { hlSet.add(dl.a); hlSet.add(dl.b); }
  if (seg.type === 'hook') { hlSet.add(HB); }
  // visibilidad de torres: solo las del bloque actual; en un pais, las demas se hunden (nada de laminas fantasma)
  const vfOf = (e: any) => { const r = riseOf(e, t); if (r <= 0) return 0; let f = 1;
    if (seg.type === 'hook') f = e.blk === undefined ? 1 : 0;
    else if (seg.blk !== undefined) { if (e.blk !== seg.blk) f = seg.type === 'block' && (e.blk === seg.blk - 1 || (e.blk === undefined && seg.blk === 0)) ? 1 - eIO(clamp((t - seg.t0) / 0.7)) : 0; else { const pc = PREVC.get(seg); if (seg.type === 'country') f = e.iso === seg.iso ? 1 : e.iso === pc ? 1 - eIO(clamp((t - seg.t0) / 0.35)) : 0; else if (seg.type === 'duel') f = e.iso === pc ? 1 : 0; else if (seg.type === 'rank') f = e.iso === pc ? 1 : eOut(clamp((t - seg.t0) / 0.8)); } }
    return r * f; };
  ctx.lineJoin = 'round';
  // ---- pasada plana ----
  for (const o of offs) {
    if (view[2] < -CIRC / 2 + o || view[0] > CIRC / 2 + o) continue;
    const tx = W / 2 + (o - cx) * s, ty = H / 2 - cy * s;
    for (const c of CTS) {
      const b = c.bb; if (b[2] + o < view[0] || b[0] + o > view[2] || b[3] < view[1] || b[1] > view[3]) continue;
      const e = c.ent; const r = e ? vfOf(e) : 0;
      const p = e && r > 0.004 ? (useA ? c.oA! : c.oB!) : (useA ? c.A : c.B);
      ctx.setTransform(s, 0, 0, s, tx, ty); ctx.fillStyle = c.col; ctx.fill(p); flagFill(ctx, c, p, s, tx, ty, 0.93, FB[c.c] || c.bb);
      ctx.setTransform(s, 0, 0, s, tx, ty); ctx.lineWidth = 1.3 / s; ctx.strokeStyle = 'rgba(20,35,55,0.55)'; ctx.stroke(p);
    }
  }
  // ---- prismas (norte primero) ----
  const fe = focus;
  // oscurece el resto del mapa para que la torre protagonista destaque
  { const pvS = SEGS[SEGS.indexOf(seg) - 1]; const dk = fe ? 0.3 * (pvS && pvS.type === 'country' ? 1 : clamp((t - seg.t0) / 0.4)) : seg.type === 'hook' ? 0.3 * (1 - clamp((t - seg.pb) / 0.8)) : 0; if (dk > 0.005) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = `rgba(6,24,50,${dk})`; ctx.fillRect(0, 0, W, H); } }
  const up = ENTS.filter((e) => e.t0 <= t + 0.001 && vfOf(e) > 0.004).sort((a, b) => (a.mb[3] + (a === fe ? 1e7 : 0)) - (b.mb[3] + (b === fe ? 1e7 : 0))); const fk = fe ? faceOf(CMAP[fe.iso]) : null;
  for (const o of offs) {
    if (view[2] < -CIRC / 2 + o || view[0] > CIRC / 2 + o) continue;
    const tx0 = W / 2 + (o - cx) * s, ty = H / 2 - cy * s;
    for (const e of up) {
      const c = CMAP[e.iso]; const r = vfOf(e); const hk = e.h * VK * r; const bx0 = (e.mb[0] + o), bx1 = (e.mb[2] + o);
      if (bx1 < view[0] || bx0 > view[2] || e.mb[3] < view[1] || e.mb[1] - hk > view[3]) continue;
      const u = clamp((t - e.t0) / e.rd); const shake = u > 0 && u < 1 ? Math.sin(t * 58 + hash(e.iso) * 6) * 2.4 * (1 - u) : 0; const tx = tx0 + shake;
      const ga = 1; drawPrism(ctx, c, lvl, s, tx, ty, hk, e.h * r, hlSet.has(e.iso), VK, undefined, undefined, '', ga);
      if (e.ln) { const pu = eOut(clamp((t - e.t0 + 0.6) / 1.1)); if (pu > 0) { const [p0, p1] = e.ln; const ax = p0[0] * s + tx, ay = (p0[1] - hk) * s + ty, bx = p1[0] * s + tx, by = (p1[1] - hk) * s + ty; const qx = lerp(ax, bx, pu), qy = lerp(ay, by, pu); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.lineCap = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(qx, qy); ctx.stroke(); ctx.setLineDash([22, 14]); ctx.strokeStyle = YEL; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(qx, qy); ctx.stroke(); ctx.setLineDash([]); for (const [qq, vv] of [[[ax, ay], 1], [[qx, qy], pu >= 1 ? 1 : 0]] as any) { if (!vv) continue; ctx.fillStyle = '#e63946'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(qq[0], qq[1], 11, 0, 7); ctx.fill(); ctx.stroke(); } } }
      // polvo en la base durante la subida
      if (u > 0 && u < 1.25) { ctx.setTransform(1, 0, 0, 1, 0, 0); const ed = getEd(c, lvl, lvl ? e.keepB : e.keep); for (let i = 0; i < 14 && ed.n > 0; i++) { const k = Math.floor(hash(e.iso + 'd' + i) * ed.n); const ph = clamp((u * 1.25 - hash('p' + e.iso + i) * 0.5) / 0.6); if (ph <= 0 || ph >= 1) continue; const px = ed.x0[k] * s + tx, py = ed.y0[k] * s + ty - ph * 18; ctx.globalAlpha = 0.6 * (1 - ph); ctx.fillStyle = '#f4f1e8'; ctx.beginPath(); ctx.arc(px, py, 4 + ph * 14, 0, 7); ctx.fill(); } ctx.globalAlpha = 1; }
      // cima con nieve
      const px = (e.pk[0] + o) * s + tx, py = (e.pk[1] - hk) * s + ty; ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (px > -80 && px < W + 80 && py > -80 && py < H + 80 && r > 0.02) { ctx.globalAlpha = Math.max(ga, 0.7); mountain(ctx, px, py + 2, clamp(s * 150, 9, 46) * Math.min(1, r * 4), e.snow); ctx.globalAlpha = 1; }
      if (e === fe && r > 0.98 && t > e.t0 + e.rd && ga > 0.9) { ctx.fillStyle = '#fff'; for (let q = 0; q < 3; q++) { const ph = (t * 1.3 + q * 0.37) % 1; star(ctx, px + (q - 1) * clamp(s * 150, 9, 46) * 1.1, py - clamp(s * 150, 9, 46) * (1.2 + 0.5 * (q % 2)) - ph * 8, 3 + 9 * Math.sin(ph * Math.PI), t * 2 + q); } }
      // ojos en la cara
      const ff = faceOf(c); const R = ff[2] * s; const er = clamp(R * 0.2, e === fe || (sp && sp.who === e.iso) ? 9 : 7, 52);
      if (r > 0.5 && R > 14) { const ex = (ff[0] + o) * s + tx, ey = (ff[1] - hk) * s + ty; if (ex > -60 && ex < W + 60 && ey > -60 && ey < H + 60) { const spk = !!(sp && sp.who === e.iso); const look = fk && e !== fe ? [clamp(((fk[0] + o) * s + tx - ex) / 300, -1, 1), 0.2] : [Math.sin(t * 0.9 + hash(e.iso) * 6) * 0.6, Math.cos(t * 1.3 + hash(e.iso) * 5) * 0.3]; ctx.globalAlpha = Math.max(ga, 0.75); eyes(ctx, t, ex, ey, er, look, spk, e === fe ? Math.max(0, 1 - (t - e.t0 - e.rd) / 0.7) * (t > e.t0 + e.rd ? 1 : 0) : 0  , hash(e.iso)); ctx.globalAlpha = 1; } }
    }
    // vecinos planos que reaccionan (ojos)
    if (fe) for (const j of fe.neigh.slice(0, 2)) { const nc = CMAP[j]; if (!nc || (nc.ent && vfOf(nc.ent) > 0.5)) continue; const nf = faceOf(nc); const nx = (nf[0] + o) * s + tx0, ny = (nf[1]) * s + ty; if (nx < 70 || nx > W - 400 || ny < 140 || ny > H - 150) continue;
      { const fpx = (fe.pk[0] + o) * s + tx0, fpy = (fe.pk[1] - fe.h * VK * riseOf(fe, t)) * s + ty; if (Math.abs(nx - fpx) < 340 && ny > fpy - 280 && ny < fpy + 90) continue; if (nx < 780 && ny > H - 230) continue; } const er = clamp(nf[2] * s * 0.22, 8, 40); const tl = t - fe.t0; const sh = tl > 0 ? clamp(1 - (tl - 0.4) / 1.0) : 0; const jit = tl > 0 && tl < 1.4 ? Math.sin(t * 45) * 3 * (1 - tl / 1.4) : 0; ctx.setTransform(1, 0, 0, 1, jit, 0); eyes(ctx, t, nx, ny, er, [clamp((((fk![0] + o) * s + tx0) - nx) / 300, -1, 1), 0.1], !!(sp && sp.who === j), Math.max(sh, 0), hash(j)); ctx.setTransform(1, 0, 0, 1, 0, 0); }
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  // ---- pila de torres Eiffel junto al pais en foco ----
  const efoc = focus || (seg.type === 'hook' && t < seg.whip[0] + 0.35 ? EM[HB] : null); const eEnd = seg.type === 'hook' ? seg.whip[0] + 0.3 : seg.t1;
  if (efoc) { const e = efoc; const e0 = e.t0 + e.rd + 0.15; if (t >= e0 && t < eEnd + 0.1) {
    const eh = Math.max(3, EF * VK * s); const ew = Math.max(11, eh * 0.9); const n = e.h >= EF ? Math.min(16, Math.ceil(e.h / EF)) : 1; const fa = clamp((eEnd - t) / 0.3);
    let bx = (e.mb[2] - cx) * s + W / 2 + 26 + ew * 0.5; if (bx > W - 420) bx = (e.mb[0] - cx) * s + W / 2 - 26 - ew * 0.5; bx = clamp(bx, 160, W - 430); const by = (e.mb[3] - cy) * s + H / 2;
    let topY = by; for (let i = 0; i < n; i++) { const u = back(popT(t, e0 + i * 0.09, 0.28)); if (u <= 0) continue; const frac = e.h >= EF && i === n - 1 ? (e.h / EF - (n - 1)) : 1; const hh = eh * Math.min(1, Math.max(0.2, frac)) * u; eiffel(ctx, bx, by - i * eh, hh, ew * Math.min(1, u), fa); topY = Math.min(topY, by - i * eh - hh); }
    const cu = back(popT(t, e0 + n * 0.09 + 0.05, 0.3)); if (cu > 0) { const txt = Math.abs(e.h / EF - 1) < 0.1 ? `≈ 1 × ${REFV.word}` : e.h >= EF ? `= ${(e.h / EF).toFixed(1).replace('.', ',')} × ${REFV.word}` : `${REFV.word} ES ${Math.round(EF / e.h * 10) / 10 > 9.5 ? Math.round(EF / e.h) : (EF / e.h).toFixed(1).replace('.', ',')}× MÁS LARGA`; ctx.save(); ctx.globalAlpha = fa; ctx.translate(bx + ew * 0.8, clamp(topY - 8, 130, H - 90)); ctx.scale(cu, cu); ctx.font = '30px Lilita'; ctx.textAlign = 'left'; ctx.lineWidth = 8; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.strokeText(txt, 0, 0); ctx.fillStyle = '#ffe9a8'; ctx.fillText(txt, 0, 0); ctx.restore(); }
  } }
  // ---- regla de altura (metros) respecto a la base del pais en foco ----
  const rE = focus || (seg.type === 'hook' ? EM[HB] : null);
  if (rE) {
    const a = clamp((t - (seg.t0 + 0.3)) / 0.4) * clamp((seg.type === 'hook' ? seg.whip[0] + 0.2 - t : seg.t1 - t) / 0.3); const yS = (rE.mb[3] - cy) * s + H / 2; const stepM = [1, 2, 5, 10, 20, 50, 100, 250, 500, 1000, 2000].find((q) => q * VK * s >= 62) || 2000;
    ctx.save(); ctx.globalAlpha = 0.9 * a; ctx.font = '24px Fredoka'; ctx.textAlign = 'left'; ctx.lineJoin = 'round';
    for (let m = 0; m <= rE.h + stepM; m += stepM) { const yy = yS - m * VK * s; if (yy < 105 || yy > H - 20) continue; ctx.setLineDash([16, 12]); ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(130, yy); ctx.lineTo(W - 30, yy); ctx.stroke(); ctx.setLineDash([]);
      const lab = fmtM(m, stepM < 5); ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.strokeText(lab, 22, yy + 8); ctx.fillStyle = '#fff'; ctx.fillText(lab, 22, yy + 8); }
    ctx.restore();
  }
  // ---- Maldivas: POP comico + torre Eiffel gigante al lado ----
  if (seg.type === 'hook') { const mv = EM[HS], tr = mv.t0 + mv.rd; const fm = FACE[HS] || CMAP[HS].f; const mx = (fm[0] - cx) * s + W / 2, my = (fm[1] - cy) * s + H / 2;
    const u = (t - tr) / 0.8; if (u > 0 && u < 1) { ctx.save(); ctx.globalAlpha = 1 - u; ctx.strokeStyle = '#fff'; ctx.lineWidth = 16 * (1 - u) + 3; ctx.beginPath(); ctx.arc(mx, my, 40 + eOut(u) * 300, 0, 7); ctx.stroke(); ctx.strokeStyle = YEL; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(mx, my, 20 + eOut(u) * 210, 0, 7); ctx.stroke(); ctx.fillStyle = YEL; for (let k = 0; k < 10; k++) star(ctx, mx + Math.cos(k * 0.628 + 0.2) * (60 + eOut(u) * 330), my + Math.sin(k * 0.628 + 0.2) * (60 + eOut(u) * 330), 16 * (1 - u) + 4, k); ctx.restore(); }
    const ga2 = back(popT(t, tr + 0.35, 0.35)) * clamp((seg.pb + 0.1 - t) / 0.3); if (ga2 > 0.01) { const ex = mx - 430, eb = my + 150; ctx.save(); ctx.globalAlpha = clamp(ga2); ctx.font = '44px Lilita'; ctx.textAlign = 'center'; ctx.lineJoin = 'round'; const tx2 = (TLJ as any).hook.pop || ''; ctx.lineWidth = 10; ctx.strokeStyle = INK; ctx.strokeText(tx2, clamp(mx, 520, W - 520), clamp(my + 230, 200, H - 120)); ctx.fillStyle = '#ffe9a8'; ctx.fillText(tx2, clamp(mx, 520, W - 520), clamp(my + 230, 200, H - 120)); ctx.restore(); } }
  // lineas de velocidad en movimientos rapidos de camara
  const [ax, ay, aw] = camAt(t - 1 / 30); const spd = Math.abs(Math.log(cw / aw)) * 30 + Math.hypot(cx - ax, cy - ay) / cw * 30;
  if (spd > 0.8) { const k = clamp((spd - 0.8) / 2.5) * 0.3; ctx.strokeStyle = `rgba(255,255,255,${k})`; ctx.lineWidth = 3; for (let i = 0; i < 40; i++) { const an = hash('s' + i) * Math.PI * 2, r0 = 380 + hash('r' + i) * 300, l = 120 + hash('l' + i) * 260; ctx.beginPath(); ctx.moveTo(W / 2 + Math.cos(an) * r0, H / 2 + Math.sin(an) * r0); ctx.lineTo(W / 2 + Math.cos(an) * (r0 + l), H / 2 + Math.sin(an) * (r0 + l)); ctx.stroke(); } }
};

// ---------------- comparacion con torres Eiffel (330 m) ----------------
const EF: number = REFV.km;
const eiffel = (ctx: CanvasRenderingContext2D, x: number, yb: number, h: number, w: number, a: number) => {
  if (REFV.iso && CMAP[REFV.iso]) { const c = CMAP[REFV.iso]; const sk = SKI[REFV.iso] || null; const idx = c.ent ? c.ent.keep : [0]; const P = c.ent ? c.kA! : c.A; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const k of idx) { const r = c.rA[k]; for (let i = 0; i < r.length; i += 2) { x0 = Math.min(x0, r[i]); x1 = Math.max(x1, r[i]); y0 = Math.min(y0, r[i + 1]); y1 = Math.max(y1, r[i + 1]); } } const sc = Math.min(w / (x1 - x0), h / (y1 - y0)); const tx = x - (x0 + x1) / 2 * sc, ty = yb - y1 * sc; ctx.save(); ctx.globalAlpha = a; ctx.setTransform(sc, 0, 0, sc, tx, ty); ctx.fillStyle = '#f4c542'; ctx.fill(P); ctx.restore(); ctx.save(); ctx.globalAlpha = a; flagFill(ctx, c, P, sc, tx, ty, a, [x0, y0, x1, y1]); ctx.restore(); ctx.save(); ctx.globalAlpha = a; ctx.setTransform(sc, 0, 0, sc, tx, ty); ctx.lineWidth = 2.4 / sc; ctx.strokeStyle = INK; ctx.stroke(P); ctx.restore(); void sk; return; }
  ctx.save(); ctx.globalAlpha = a; ctx.lineJoin = 'round'; ctx.fillStyle = '#f0cf86'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.8, h * 0.05);
  ctx.beginPath(); ctx.moveTo(x - w / 2, yb); ctx.quadraticCurveTo(x - w * 0.14, yb - h * 0.4, x - w * 0.05, yb - h * 0.82); ctx.lineTo(x, yb - h); ctx.lineTo(x + w * 0.05, yb - h * 0.82); ctx.quadraticCurveTo(x + w * 0.14, yb - h * 0.4, x + w / 2, yb); ctx.lineTo(x + w * 0.32, yb); ctx.quadraticCurveTo(x, yb - h * 0.24, x - w * 0.32, yb); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#b8803a'; ctx.fillRect(x - w * 0.2, yb - h * 0.34, w * 0.4, Math.max(1.5, h * 0.045)); ctx.fillRect(x - w * 0.11, yb - h * 0.62, w * 0.22, Math.max(1.2, h * 0.035)); ctx.restore();
};
const eifSolo = (e: any) => e.h < EF;

// ---------------- skyline final (todos ordenados) ----------------
const G = 905, PXM = 0.07, SPC = 150;
const SKO: string[] = T.sky.order; const SKN = SKO.length;
const skyCam = (t: number) => { const u = clamp((t - T.sky.s0) / (T.sky.s1 - T.sky.s0)); const p = lerp(u, eIO(u), 0.5); return lerp(560, (SKN - 1.5) * SPC - 230, p); };
const rankOf = (i: number) => { const h = EM[SKO[i]].h; let r = 1; for (const q of SKO) if (EM[q].h > h) r++; return r; };
const wrapName = (ctx: CanvasRenderingContext2D, name: string, wmax: number): string[] => { const w = name.toUpperCase().split(' '); if (ctx.measureText(name.toUpperCase()).width <= wmax || w.length < 2) return [name.toUpperCase()]; let best = [name.toUpperCase()]; for (let k = 1; k < w.length; k++) { const a = w.slice(0, k).join(' '), b = w.slice(k).join(' '); best = [a, b]; if (Math.max(ctx.measureText(a).width, ctx.measureText(b).width) <= wmax) break; } return best; };
const drawSky = (ctx: CanvasRenderingContext2D, t: number, alpha: number) => {
  if (alpha <= 0) return; const camX = skyCam(t); ctx.save(); ctx.globalAlpha = alpha; ctx.setTransform(1, 0, 0, 1, 0, 0);
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2b7cc4'); g.addColorStop(1, '#17508f'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = alpha * 0.07; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; for (let i = 0; i < 14; i++) { const yy = ((i * 97 + t * 14) % (H + 40)) - 20; ctx.beginPath(); for (let xx = 0; xx <= W; xx += 40) ctx.lineTo(xx, yy + Math.sin(xx / 120 + t + i) * 6); ctx.stroke(); }
  ctx.globalAlpha = alpha;
  // regla
  ctx.font = '24px Fredoka'; ctx.lineJoin = 'round';
  for (let m = 1000; m <= 9000; m += 1000) { const yy = G - m * PXM; ctx.setLineDash([16, 12]); ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(W, yy); ctx.stroke(); }
  ctx.setLineDash([]);
  ctx.textAlign = 'left'; ctx.font = '22px Fredoka'; for (let m = 1000; m <= 9000; m += 1000) { const yy = G - m * PXM; const lab = fmtM(m); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.strokeText(lab, 12, yy - 6); ctx.fillStyle = '#fff'; ctx.fillText(lab, 12, yy - 6); }
  // suelo
  ctx.fillStyle = '#e9dcb0'; ctx.fillRect(0, G, W, H - G); ctx.fillStyle = INK; ctx.fillRect(0, G - 2, W, 5);
  const t0s = T.sky.t0;
  for (let i = 0; i < SKN; i++) {
    const e = EM[SKO[i]]; const c = CMAP[e.iso]; const X = W / 2 + i * SPC - camX; if (X < -120 || X > W + 120) continue;
    const gI = back(clamp((W + 40 - X) / 360)) * back(clamp((t - t0s - 0.5 - i * 0.05) / 0.6)); if (gI <= 0) continue;
    const sk = SKI[e.iso]; const bw = sk.bb[2] - sk.bb[0], bh = sk.bb[3] - sk.bb[1]; const sc = Math.min(130 / bw, 130 / bh);
    const tx = X - ((sk.bb[0] + sk.bb[2]) / 2) * sc, ty = G - sk.bb[3] * sc; const hpx = e.h * PXM * gI; const depth = bh * sc;
    drawPrism(ctx, c, 0, sc, tx, ty, hpx / sc, e.h * gI, false, PXM / sc, sk.idx, sk.P, 's');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const topY = G - depth - hpx; const fw = bw * sc;
    if (e.snow && gI > 0.3) mountain(ctx, X, topY + 3, clamp(fw * 0.11, 5, 12), true);
    else if (gI > 0.3) mountain(ctx, X, topY + 3, clamp(fw * 0.11, 5, 12), false);
    if (fw >= 20) eyes(ctx, t, X, G - depth * 0.5 - hpx, clamp(fw * 0.1, 4.5, 12), [Math.sin(t + i) * 0.5, 0.1], false, 0, hash(e.iso));
    // etiqueta
    const la = clamp(gI * 2);
    ctx.globalAlpha = alpha * la; ctx.textAlign = 'center'; ctx.font = '19px Lilita'; const nl = wrapName(ctx, e.name, 142); const ly = clamp(topY - 14, 168, G - 120);
    ctx.font = '31px Lilita'; ctx.lineWidth = 7; ctx.strokeStyle = INK; const hs = fmtM(e.h * (e.h >= 1000 ? 1 : 1), e.h !== Math.round(e.h)); ctx.strokeText(hs, X, ly); ctx.fillStyle = YEL; ctx.fillText(hs, X, ly);
    ctx.font = '19px Lilita'; nl.slice().reverse().forEach((ln, k) => { const yy = ly - 38 - k * 22; ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.strokeText(ln, X, yy); ctx.fillStyle = '#fff'; ctx.fillText(ln, X, yy); });
    const im = FLAG[e.iso]; if (im && im.width) { const fy = ly - 38 - nl.length * 22 - 22; ctx.drawImage(im, X - 21, fy, 42, 28); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.strokeRect(X - 21, fy, 42, 28); }
    ctx.globalAlpha = alpha;
    // rank en el suelo
    ctx.font = '34px Lilita'; ctx.fillStyle = INK; ctx.fillText('#' + rankOf(i), X, G + 48); if (UNIT !== 'km') { ctx.font = '16px Fredoka'; ctx.fillStyle = '#6d5a2c'; wrapName(ctx, e.mount, 140).forEach((ln, k) => ctx.fillText(ln, X, G + 80 + k * 18)); }
  }
  ctx.restore();
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 1.05); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(0,10,25,${0.42 * alpha})`); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
};

// ---------------- overlays DOM ----------------
const stroke = (w: number, c = INK) => ({WebkitTextStroke: `${w}px ${c}`, paintOrder: 'stroke fill'} as any);
const FlagBox: React.FC<{c: string; h: number}> = ({c, h}) => (<img src={staticFile(`wflags/${c.toLowerCase()}.svg`)} style={{height: h, width: h * 1.5, objectFit: 'cover', borderRadius: 6, border: `3px solid ${INK}`, boxShadow: '0 3px 0 rgba(0,0,0,0.3)'}} />);
const nRisen = (t: number) => ENTS.filter((e) => t >= e.t0 + 0.5 * e.rd).length;
const TopBar: React.FC<{t: number}> = ({t}) => {
  const s = segAt(t); if (!['country', 'rank', 'block', 'duel'].includes(s.type)) return null; const a = s.type === 'duel' ? 1 - clamp((t - s.t0) / 0.3) : clamp((t - s.t0) / 0.3); if (a <= 0) return null; const n = nRisen(t), tot = T.total;
  return (<div style={{position: 'absolute', left: (W - 800) / 2, top: POR ? 235 : 18, width: 800, background: 'rgba(13,35,56,0.94)', border: `3px solid ${INK}`, borderRadius: 18, padding: '8px 22px 10px', boxShadow: '0 5px 0 rgba(0,0,0,0.3)', opacity: a}}>
    <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}><div style={{fontFamily: 'Lilita', fontSize: 30, color: '#fff', letterSpacing: 1}}>¿QUÉ PAÍS ES MÁS <span style={{color: YEL}}>LARGO</span>?</div><div style={{fontFamily: 'Fredoka', fontSize: 28, color: YEL}}>{n} / {tot}</div></div>
    <div style={{marginTop: 6, height: 12, background: 'rgba(255,255,255,0.18)', borderRadius: 7, overflow: 'hidden'}}><div style={{width: `${(n / tot) * 100}%`, height: '100%', background: `linear-gradient(90deg, ${YEL}, ${ORA})`}} /></div>
  </div>);
};
const SideList: React.FC<{t: number}> = ({t}) => {
  if (POR) return null;
  let s = segAt(t); let a = clamp((t - s.t0) / 0.3); if (s.type === 'duel') { const pv = SEGS[SEGS.indexOf(s) - 1]; a = 1 - clamp((t - s.t0) / 0.3); s = pv; } if (s.type !== 'country' || a <= 0) return null; const idx = ENTS.findIndex((e) => e.iso === s.iso); const next = ENTS.slice(idx, Math.min(idx + 6, T.total - 2));
  return (<div style={{position: 'absolute', right: 26, top: 110, width: 330, display: 'flex', flexDirection: 'column', gap: 7, opacity: a}}>
    {next.map((x: any, i: number) => (<div key={x.iso} style={{display: 'flex', alignItems: 'center', gap: 10, background: i === 0 ? 'rgba(255,255,255,0.96)' : 'rgba(13,35,56,0.78)', border: `3px solid ${i === 0 ? YEL : 'transparent'}`, borderRadius: 12, padding: '4px 10px', opacity: 1 - i * 0.13}}>
      <FlagBox c={x.iso} h={i === 0 ? 30 : 24} /><div style={{fontFamily: 'Lilita', fontSize: i === 0 ? 27 : 21, color: i === 0 ? INK : '#fff', whiteSpace: 'nowrap'}}>{x.name}</div></div>))}
  </div>);
};
const BottomBar: React.FC<{t: number}> = ({t}) => {
  const s = segAt(t); if (s.type !== 'country') return null; const e = EM[s.iso]; const a = clamp((t - s.t0 - 0.3) / 0.3) * clamp((s.t1 - t) / 0.2); const rv = popT(t, e.t0 + e.rd * 0.9, 0.3);
  return (<div style={{position: 'absolute', left: 28, bottom: POR ? 470 : 28, display: 'flex', alignItems: 'center', gap: 14, background: 'rgba(13,35,56,0.95)', border: `3px solid ${INK}`, borderRadius: 16, padding: '8px 18px 8px 12px', boxShadow: '0 5px 0 rgba(0,0,0,0.3)', opacity: a, transform: `translateY(${(1 - a) * 30}px)`}}>
    <FlagBox c={e.iso} h={44} />
    <div><div style={{fontFamily: 'Lilita', fontSize: 34, color: '#fff', lineHeight: 1}}>{e.name.toUpperCase()}{e.terr ? ' (TERRITORIO)' : ''}</div><div style={{fontFamily: 'Fredoka', fontSize: 18, color: '#bfe8ff', marginTop: 2}}>{e.mount}</div></div>
    <div style={{fontFamily: 'Lilita', fontSize: 34, color: INK, background: YEL, borderRadius: 10, padding: '2px 16px', transform: `scale(${back(rv)})`, opacity: rv, minWidth: rv > 0 ? undefined : 0}}>{e.hs}</div>
  </div>);
};
// etiqueta de altura sobre la cima (cuenta hacia arriba mientras sube)
const PeakLabel: React.FC<{t: number; e: any; o?: number; big?: boolean; start?: number; end?: number; from?: number; minTop?: number}> = ({t, e, o = 0, big = true, start, end, from, minTop = 100}) => {
  const r = riseOf(e, t); if (r <= 0) return null; const [cx, cy, cw] = camAt(t); const s = W / cw; const hk = e.h * VK * r;
  let best = 0, bd = 1e12; for (const oo of [-CIRC, 0, CIRC]) { const d = Math.abs((e.pk[0] + oo - cx) * s); if (d < bd) { bd = d; best = oo; } }
  const px = (e.pk[0] + best - cx) * s + W / 2, py = (e.pk[1] - hk - cy) * s + H / 2;
  const a = clamp((t - e.t0) / 0.25) * (end !== undefined ? clamp((end - t) / 0.3) : 1) * (from !== undefined ? clamp((t - from) / 0.3) : 1); const cur = e.h * clamp(r, 0, 1); const done = t > e.t0 + e.rd;
  const pop = done ? 1 + 0.12 * Math.max(0, 1 - (t - e.t0 - e.rd) / 0.35) : 1;
  const dec = e.h !== Math.round(e.h); const fs = big ? 96 : 58; const left = clamp(px, 260, W - 380); const top = clamp(py - fs * 1.95, minTop, H - 250);
  return (<div style={{position: 'absolute', left, top, transform: `translateX(-50%) scale(${pop})`, transformOrigin: '50% 100%', opacity: a, textAlign: 'center', whiteSpace: 'nowrap'}}>
    <div style={{fontFamily: 'Lilita', fontSize: fs, color: '#fff', lineHeight: 1, ...stroke(fs * 0.17), textShadow: '0 8px 0 rgba(0,0,0,0.35)'}}>{dec ? (done ? e.hs : fmtM(cur, true)) : fmtM(cur)}</div>
    <div style={{display: 'inline-block', marginTop: 4, fontFamily: 'Lilita', fontSize: big ? 36 : 26, color: INK, background: YEL, border: `4px solid ${INK}`, borderRadius: 12, padding: '0 16px'}}>{e.mount.toUpperCase()}</div>
  </div>);
};
const Labels: React.FC<{t: number}> = ({t}) => {
  const s = segAt(t); if (s.type === 'block' && s.blk === 0 && t < s.t0 + 0.4) return <><PeakLabel t={t} e={EM[HB]} end={s.t0 + 0.3} minTop={215} /><PeakLabel t={t} e={EM[HS]} end={s.t0 + 0.3} minTop={215} /></>; if (s.type === 'country') { const e = EM[s.iso]; return <PeakLabel t={t} e={e} end={s.t1} />; }
  if (s.type === 'hook') { const w0 = s.whip[0], pb = s.pb; return <>{t < w0 + 0.25 ? <PeakLabel t={t} e={EM[HB]} end={w0 + 0.25} /> : t >= pb ? <PeakLabel t={t} e={EM[HB]} from={pb} minTop={215} /> : null}{t >= EM[HS].t0 ? <PeakLabel t={t} e={EM[HS]} minTop={t >= pb ? 215 : 100} /> : null}</>; }
  return null;
};
const Bubbles: React.FC<{t: number}> = ({t}) => {
  const out: React.ReactNode[] = []; const [cx, cy, cw] = camAt(t); const s = W / cw;
  for (const l of LINES) {
    if (l.who === 'N' || t < l.t0 - 0.05 || t >= l.t1 + 0.4) continue; const c = CMAP[l.who]; if (!c) continue; const f = faceOf(c); const e = EM[l.who];
    const DD = /_d[AB]$/.test(l.id) ? duelAt(t) : null; const hk = e ? e.h * VK * riseOf(e, t) : 0; let best = 0, bd = 1e12; for (const oo of [-CIRC, 0, CIRC]) { const d = Math.abs((f[0] + oo - cx) * s); if (d < bd) { bd = d; best = oo; } }
    let px = (f[0] + best - cx) * s + W / 2 + (l.id === 'HK_cmv' ? 380 : 0), py = (f[1] - hk - cy) * s + H / 2; let R = f[2] * s; let er = clamp(R * 0.2, 9, 52);
    if (DD) { const it = DD.items.find((q: any) => q.e.iso === l.who); if (it) { px = it.X; py = DD.G - it.depth * 0.5 - it.e.h * DD.pxm - 40; er = 14; } }
    const u = back(popT(t, l.t0, 0.25)) * clamp((l.t1 + 0.4 - t) / 0.25); const bw = Math.min(520, 150 + l.text.length * 14);
    const left = clamp(px - bw / 2, 36, W - bw - 360); const top = clamp(py + er * 2.4 + 28, 150, H - 330);
    out.push(<div key={l.id} style={{position: 'absolute', left, top, width: bw, transform: `scale(${u})`, transformOrigin: `${clamp(px - left, 20, bw - 20)}px 0%`}}>
      <div style={{position: 'absolute', left: clamp(px - left - 14, 16, bw - 44), top: -22, width: 0, height: 0, borderLeft: '14px solid transparent', borderRight: '14px solid transparent', borderBottom: `24px solid ${INK}`}} />
      <div style={{position: 'absolute', left: clamp(px - left - 10, 20, bw - 40), top: -14, width: 0, height: 0, borderLeft: '10px solid transparent', borderRight: '10px solid transparent', borderBottom: '18px solid #fff', zIndex: 2}} />
      <div style={{background: '#fff', border: `4px solid ${INK}`, borderRadius: 22, padding: '10px 16px 12px', boxShadow: '0 6px 0 rgba(0,0,0,0.3)', display: 'flex', alignItems: 'flex-start', gap: 12, position: 'relative', zIndex: 1}}>
        <FlagBox c={l.who} h={26} /><div style={{fontFamily: 'Fredoka', fontSize: 30, color: INK, lineHeight: 1.12}}>{l.text}</div></div>
    </div>);
  }
  return <>{out}</>;
};
const BlockOv: React.FC<{t: number}> = ({t}) => {
  const b = T.blocks.find((x: any) => t >= x.t0 && t < x.t1 + 0.1); if (!b) return null; const u = back(popT(t, b.t0 + 0.3, 0.45)); const o = clamp((b.t1 + 0.1 - t) / 0.3);
  return (<div style={{position: 'absolute', left: 0, right: 0, top: 200, display: 'flex', justifyContent: 'center', opacity: o}}><div style={{textAlign: 'center', transform: `scale(${u}) rotate(-2deg)`}}>
    <div style={{display: 'inline-block', fontFamily: 'Lilita', fontSize: 52, color: '#fff', background: '#e63946', border: `4px solid ${INK}`, borderRadius: 12, padding: '0 22px', marginBottom: 14}}>{b.sub}</div>
    <div style={{fontFamily: 'Lilita', fontSize: b.title.length > 24 ? 92 : 118, color: '#fff', lineHeight: 1.02, ...stroke(16), textShadow: '0 10px 0 rgba(0,0,0,0.35)', maxWidth: 1700}}>{b.title}</div></div></div>);
};
const DL: any[] = T.duels.map((d: any) => { const A = EM[d.a], B = EM[d.b]; const hmax = Math.max(A.h, B.h); const pxm = Math.min(0.1, 390 / hmax); const G2 = 925; const items = [[A, W * 0.3], [B, W * 0.7]].map(([e, X]: any) => { const sk = SKI[e.iso]; const bw = sk.bb[2] - sk.bb[0], bh = sk.bb[3] - sk.bb[1]; const sc = Math.min(300 / bw, 200 / bh); return {e, X, sc, tx: X - ((sk.bb[0] + sk.bb[2]) / 2) * sc, ty: G2 - sk.bb[3] * sc, depth: bh * sc, fw: bw * sc}; }); return {d, pxm, G: G2, items}; });
const duelAt = (t: number) => DL.find((x) => t >= x.d.t0 && t < x.d.t1 + 0.1) || null;
const duelA = (x: any, t: number) => eIO(clamp((t - x.d.t0) / 0.5)) * eIO(clamp((x.d.t1 + 0.1 - t) / 0.5));
const duelG = (x: any, t: number) => back(eIO(clamp((t - x.d.reveal) / 1.8)), 0.75);
const drawDuel = (ctx: CanvasRenderingContext2D, t: number) => {
  const D = duelAt(t); if (!D) return; const a = duelA(D, t); if (a <= 0) return; const d = D.d; const gg = duelG(D, t); const sp = speakingAt(t);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = a;
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2b7cc4'); g.addColorStop(1, '#17508f'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = a * 0.07; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; for (let i = 0; i < 14; i++) { const yy = ((i * 97 + t * 14) % (H + 40)) - 20; ctx.beginPath(); for (let xx = 0; xx <= W; xx += 40) ctx.lineTo(xx, yy + Math.sin(xx / 120 + t + i) * 6); ctx.stroke(); }
  ctx.globalAlpha = a; ctx.lineJoin = 'round'; const step = D.pxm * 1000 >= 40 ? 1000 : 500;
  for (let m = step; m <= 9000; m += step) { const yy = D.G - m * D.pxm; if (yy < 120) break; ctx.setLineDash([16, 12]); ctx.strokeStyle = 'rgba(255,255,255,0.38)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(W, yy); ctx.stroke(); }
  ctx.setLineDash([]); ctx.fillStyle = '#e9dcb0'; ctx.fillRect(0, D.G, W, H - D.G); ctx.fillStyle = INK; ctx.fillRect(0, D.G - 2, W, 5);
  const done = t > d.reveal + 1.8; const A = D.items[0].e, B = D.items[1].e; const win = A.h === B.h ? null : A.h > B.h ? A : B;
  for (const it of D.items) {
    const e = it.e; const c = CMAP[e.iso]; const hpx = e.h * D.pxm * gg;
    drawPrism(ctx, c, 0, it.sc, it.tx, it.ty, hpx / it.sc, e.h * gg, done && win && win.iso === e.iso, D.pxm / it.sc, SKI[e.iso].idx, SKI[e.iso].P, 's'); ctx.setTransform(1, 0, 0, 1, 0, 0);
    const topY = D.G - it.depth - hpx; mountain(ctx, it.X, topY + 3, clamp(it.fw * 0.08, 8, 22), e.snow);
    const spk = !!(sp && sp.who === e.iso); eyes(ctx, t, it.X, D.G - it.depth * 0.5 - hpx, clamp(it.fw * 0.1, 8, 24), [Math.sin(t * 0.9 + hash(e.iso) * 6) * 0.6, 0.1], spk, 0, hash(e.iso));
    // linea de comparacion en la cima
    if (gg > 0.9) { const yy = D.G - hpx; ctx.setLineDash([18, 12]); ctx.strokeStyle = win && win.iso === e.iso && done ? YEL : 'rgba(255,255,255,0.85)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(it.X < W / 2 ? it.X : W / 2 - 40, yy); ctx.lineTo(it.X < W / 2 ? W / 2 + 40 : it.X, yy); ctx.stroke(); ctx.setLineDash([]); }
  }
  ctx.restore();
};
const DuelOv: React.FC<{t: number}> = ({t}) => {
  const D = duelAt(t); if (!D) return null; const d = D.d; const a = duelA(D, t); const gg = duelG(D, t); const done = t > d.reveal + 1.8; const A = D.items[0].e, B = D.items[1].e; const diff = Math.abs(A.h - B.h); const win = A.h === B.h ? null : A.h > B.h ? A : B; const pr = back(popT(t, d.reveal + 1.9, 0.35));
  return (<div style={{position: 'absolute', inset: 0, opacity: a}}>
    <div style={{position: 'absolute', left: 26, top: 20, background: '#e63946', border: `4px solid ${INK}`, borderRadius: 14, padding: '0 20px', fontFamily: 'Lilita', fontSize: 44, color: '#fff', transform: 'rotate(-2deg)'}}>⚔ DUELO</div>
    {D.items.map((it: any) => { const e = it.e; const hpx = e.h * D.pxm * gg; const top = clamp(D.G - it.depth - hpx - 40, 150, 700); const dec = e.h !== Math.round(e.h);
      return (<div key={e.iso}>
        <div style={{position: 'absolute', left: it.X, top: top - 140, transform: 'translateX(-50%)', textAlign: 'center', whiteSpace: 'nowrap'}}>
          <div style={{fontFamily: 'Lilita', fontSize: 84, color: '#fff', lineHeight: 1, ...stroke(14), textShadow: '0 8px 0 rgba(0,0,0,0.35)'}}>{fmtM(e.h * clamp(gg, 0, 1), dec)}</div>
          <div style={{display: 'inline-block', marginTop: 4, fontFamily: 'Lilita', fontSize: 32, color: INK, background: YEL, border: `4px solid ${INK}`, borderRadius: 12, padding: '0 14px'}}>{e.mount.toUpperCase()}</div></div>
        <div style={{position: 'absolute', left: it.X, top: D.G + 14, transform: 'translateX(-50%)', display: 'flex', alignItems: 'center', gap: 14}}><FlagBox c={e.iso} h={50} /><div style={{fontFamily: 'Lilita', fontSize: 52, color: INK}}>{e.name.toUpperCase()}</div></div>
      </div>); })}
    {!done ? <div style={{position: 'absolute', left: W / 2, top: 420, transform: `translate(-50%,-50%) rotate(${Math.sin(t * 6) * 4}deg)`, width: 120, height: 120, borderRadius: 60, background: '#e63946', border: `6px solid ${INK}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Lilita', fontSize: 62, color: '#fff'}}>VS</div> : null}
    {done ? (<div style={{position: 'absolute', left: 0, right: 0, top: UNIT === 'km' ? 640 : 300, display: 'flex', justifyContent: 'center', transform: `scale(${pr})`}}><div style={{fontFamily: 'Lilita', fontSize: 46, width: 440, color: INK, background: win ? '#7ee06b' : YEL, border: `5px solid ${INK}`, borderRadius: 16, padding: '0 30px', textAlign: 'center'}}>{win ? `${win.name.toUpperCase()} GANA POR ${fmtM(diff).replace(' ', '\u00a0')}` : '¡EMPATE!'}</div></div>) : null}
  </div>);
};
const RankOv: React.FC<{t: number}> = ({t}) => {
  const r = T.ranks.find((x: any) => t >= x.t0 && t < x.t1 + 0.1); if (!r) return null; const o = clamp((t - r.t0 - 0.2) / 0.3) * clamp((r.t1 + 0.1 - t) / 0.3); const mx = r.items[0].h;
  return (<div style={{position: 'absolute', right: 30, top: 120, width: 760, opacity: o}}>
    <div style={{background: 'rgba(13,35,56,0.94)', border: `4px solid ${INK}`, borderRadius: 20, padding: '12px 20px 16px', boxShadow: '0 6px 0 rgba(0,0,0,0.3)'}}>
      <div style={{fontFamily: 'Lilita', fontSize: 42, color: YEL, marginBottom: 8}}>🏆 {r.title}</div>
      {r.items.map((it: any, i: number) => { const u = back(popT(t, r.t0 + 0.5 + i * 0.4, 0.35)); return (<div key={it.iso} style={{display: 'flex', alignItems: 'center', gap: 12, marginTop: 8, opacity: clamp(u), transform: `translateX(${(1 - clamp(u)) * 60}px)`}}>
        <div style={{width: 46, fontFamily: 'Lilita', fontSize: 38, color: i === 0 ? YEL : '#fff'}}>{i + 1}</div><FlagBox c={it.iso} h={34} />
        <div style={{width: 290, fontFamily: 'Lilita', fontSize: 26, color: '#fff', whiteSpace: 'nowrap'}}>{it.name}</div>
        <div style={{flex: 1, height: 30, background: 'rgba(255,255,255,0.14)', borderRadius: 9, overflow: 'hidden'}}><div style={{width: `${(it.h / mx) * 100 * eIO(clamp((t - r.t0 - 0.6 - i * 0.4) / 0.8))}%`, height: '100%', background: i === 0 ? `linear-gradient(90deg, ${YEL}, ${ORA})` : 'linear-gradient(90deg,#7fd1ff,#2b8fe0)'}} /></div>
        <div style={{width: 120, textAlign: 'right', fontFamily: 'Lilita', fontSize: 28, color: YEL}}>{it.hs}</div></div>); })}
    </div></div>);
};
const HookOv: React.FC<{t: number}> = ({t}) => {
  const h = T.hook; const pb = hkSeg.pb; const te = h.t1; if (t < pb || t >= te + 0.05) return null; const u = back(popT(t, pb + 0.05, 0.45)); const o = clamp((te + 0.05 - t) / 0.2);
  return (<div style={{position: 'absolute', left: 0, right: 0, top: POR ? 250 : 26, display: 'flex', justifyContent: 'center', opacity: o}}><div style={{textAlign: 'center', transform: `scale(${u}) rotate(-1.5deg)`, fontFamily: 'Lilita', fontSize: POR ? 96 : 76, color: '#fff', lineHeight: 1.02, ...stroke(16), textShadow: '0 10px 0 rgba(0,0,0,0.35)'}}>¿QUÉ PAÍS ES<br />MÁS <span style={{color: YEL}}>LARGO</span>?</div></div>);
};
const SkyOv: React.FC<{t: number}> = ({t}) => {
  const s = T.sky; if (t < s.t0 + 1.0 || t >= T.close.t0 + 3.1) return null; const a = clamp((t - s.t0 - 1.0) / 0.4);
  return (<div style={{position: 'absolute', left: 26, top: 20, opacity: a, background: 'rgba(13,35,56,0.94)', border: `3px solid ${INK}`, borderRadius: 16, padding: '6px 18px', boxShadow: '0 5px 0 rgba(0,0,0,0.3)', fontFamily: 'Lilita', fontSize: 30, color: '#fff'}}>TODOS LOS PAÍSES, DE MENOR A <span style={{color: YEL}}>MAYOR</span></div>);
};
const CloseOv: React.FC<{t: number}> = ({t}) => {
  const c = T.close; if (t < c.t0 - 0.05) return null; const u = back(popT(t, c.t0, 0.35));
  return (<div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: `rgba(8,20,40,${0.3 * clamp((t - c.t0) / 0.3)})`}}>
    <div style={{transform: `scale(${u}) rotate(-2deg)`, textAlign: 'center', fontFamily: 'Lilita', fontSize: 120, color: '#fff', lineHeight: 1.03, ...stroke(17), textShadow: '0 10px 0 rgba(0,0,0,0.35)'}}>¿CUÁL TE<br /><span style={{color: YEL}}>SORPRENDIÓ</span> MÁS?</div></div>);
};

export const AltosV: React.FC = () => {
  const frame = useCurrentFrame(); const t = frame / FPS; const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current; if (!c) return; const x = c.getContext('2d'); if (!x) return; const a = clamp((t - T.sky.t0 - 0.2) / 1.1); if (a < 1) drawMap(x, t); if (a > 0) drawSky(x, t, a); drawDuel(x, t); }, [t]);
  return (<AbsoluteFill style={{background: '#17508f'}}>
    <canvas ref={ref} width={W} height={H} style={{position: 'absolute', inset: 0}} />
    <TopBar t={t} /><SideList t={t} /><BottomBar t={t} /><Labels t={t} /><Bubbles t={t} /><BlockOv t={t} /><DuelOv t={t} /><RankOv t={t} /><HookOv t={t} /><SkyOv t={t} /><CloseOv t={t} />
  </AbsoluteFill>);
};
