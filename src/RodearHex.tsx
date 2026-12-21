// «¿Cuántos países hacen falta para RODEAR a X?» — formato de hexágonos (1 HEX = 100 km de perímetro)
// con el look de nuestro motor: mapa plano con banderas, océano azul con olas, ojos, rótulos Lilita/Fredoka.
import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill, staticFile, useCurrentFrame, delayRender, continueRender} from 'remotion';
import MAPJ from './altos/map.json';
import TLJ from './hex/tl.json';

const M: any = MAPJ; const T: any = TLJ;
const W: number = T.vw || 1920, H: number = T.vh || 1080, FPS = 60, POR = H > W, CIRC: number = T.circ;
export const hexFrames = () => Math.round(T.dur * FPS);
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const eIO = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const eOut = (u: number) => 1 - Math.pow(1 - u, 3);
const back = (u: number, c1 = 1.9) => { u = clamp(u); const c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
const popT = (t: number, t0: number, d = 0.35) => clamp((t - t0) / d);
const hash = (s: string | number) => { s = String(s); let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 10000) / 10000; };
const fmtN = (v: number) => Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const fmt1 = (v: number) => v.toFixed(1).replace('.', ',');
const INK = '#0d2338', YEL = '#ffd23f', ORA = '#ff6b3d', GRN = '#7ee06b', RED = '#ff4d5a';
const NAME: Record<string, string> = T.names; const TN: string = T.tname; const TG: string = T.tgt; const PER: Record<string, number> = T.per;
const TKM: number = T.tkm, NS: number = T.ns, SLOTKM: number = T.slotkm, HR: number = T.R;

// ---------------- assets ----------------
const hold = delayRender('hex-assets');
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
type CT = {c: string; bb: number[]; A: Path2D; B: Path2D; col: string; f: number[]};
const CTS: CT[] = M.countries.map((c: any) => ({c: c.c, bb: c.bb, A: mkPath(c.A, 1), B: mkPath(c.B, 10), col: PAL[Math.floor(hash(c.c) * PAL.length)], f: c.f}));
const CMAP: Record<string, CT> = {}; for (const c of CTS) CMAP[c.c] = c;
const SEGS: any[] = T.segs; const LINES: any[] = T.lines; const OV: any[] = T.ov; const RUNS: any[] = T.runs; const BUB: any[] = T.bub; const LAPS: number[][] = T.laps;
const segAt = (t: number) => { for (const s of SEGS) if (t >= s.t0 && t < s.t1) return s; return null; };
const speakingAt = (t: number) => LINES.some((l) => t >= l.t0 && t < l.t1);
const CAM: any[] = T.cam;
const camAt = (t: number) => {
  if (t <= CAM[0][0]) return [CAM[0][1], CAM[0][2], CAM[0][3]];
  for (let i = 0; i < CAM.length - 1; i++) { const a = CAM[i], b = CAM[i + 1]; if (t >= a[0] && t < b[0]) { let u = (t - a[0]) / Math.max(1e-6, b[0] - a[0]); u = b[4] === 'lin' ? u : b[4] === 'out' ? eOut(u) : eIO(u); return [lerp(a[1], b[1], u), lerp(a[2], b[2], u), Math.exp(lerp(Math.log(a[3]), Math.log(b[3]), u))]; } }
  const l = CAM[CAM.length - 1]; return [l[1], l[2], l[3]];
};
const runAt = (t: number) => RUNS.find((r) => t >= r.t0 && t < r.t1) || null;
const slotXY = (s: number) => { const L = Math.min(LAPS.length - 1, Math.floor(s / NS)); const i = s % NS; return [LAPS[L][2 * i], LAPS[L][2 * i + 1]]; };
// cuántos km del anillo lleva puestos un run en t
const entryKm = (e: any, t: number) => { if (e.n === 0) return t >= e.t_conv + 0.6 ? e.km : 0; let k = 0; for (let i = 0; i < e.n; i++) if (t >= e.t_conv + 0.5 + i * e.dt + e.fly) k++; return k >= e.n ? e.km : e.km * k / e.n; };
const runKm = (r: any, t: number) => r.entries.reduce((a: number, e: any) => a + entryKm(e, t), 0);
const runHex = (r: any, t: number) => { let k = 0; for (const e of r.entries) for (let i = 0; i < e.n; i++) if (t >= e.t_conv + 0.5 + i * e.dt + e.fly) k++; return k; };
const curEntry = (r: any, t: number) => { let c = null; for (const e of r.entries) if (e.t_in <= t) c = e; return c; };

// hexágono con la bandera dentro (sprite cacheado)
const SPR: Record<string, HTMLCanvasElement> = {}; const SP = 96;
const hexPath = (x: CanvasRenderingContext2D, cx: number, cy: number, r: number) => { x.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } x.closePath(); };
const hexSprite = (iso: string) => { if (SPR[iso]) return SPR[iso]; const cv = document.createElement('canvas'); cv.width = SP; cv.height = SP; const x = cv.getContext('2d')!; const r = SP / 2 - 4;
  hexPath(x, SP / 2, SP / 2, r); x.save(); x.clip(); x.fillStyle = CMAP[iso] ? CMAP[iso].col : '#ddd'; x.fillRect(0, 0, SP, SP); const im = FLAG[iso]; if (im && im.width) { const kk = Math.max(SP / im.width, SP / im.height) * 1.02; x.drawImage(im, (SP - im.width * kk) / 2, (SP - im.height * kk) / 2, im.width * kk, im.height * kk); }
  const g = x.createLinearGradient(0, 0, 0, SP); g.addColorStop(0, 'rgba(255,255,255,0.28)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,0.18)'); x.fillStyle = g; x.fillRect(0, 0, SP, SP); x.restore();
  hexPath(x, SP / 2, SP / 2, r); x.lineWidth = 5; x.strokeStyle = INK; x.stroke(); SPR[iso] = cv; return cv; };

// ---------------- dibujo ----------------
const star = (x: CanvasRenderingContext2D, cx: number, cy: number, r: number, rot = 0) => { x.beginPath(); for (let i = 0; i < 8; i++) { const a = rot + i * Math.PI / 4, rr = i % 2 ? r * 0.28 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath(); x.fill(); };
const eyes = (ctx: CanvasRenderingContext2D, t: number, px: number, py: number, er: number, look: number[], speaking: boolean, shock: number, ph = 0, mood = 1) => {
  const blink = ((t + ph * 3.1) % 3.1) < 0.11 ? 0.15 : 1; const eh = er * (1.15 + 0.35 * shock) * blink;
  for (const sd of [-1, 1]) { const ex = px + sd * er * 1.25, ey = py - er * 0.25;
    ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2.2, er * 0.18); ctx.beginPath(); ctx.ellipse(ex, ey, er * (1 + 0.2 * shock), eh, 0, 0, 7); ctx.fill(); ctx.stroke();
    if (blink > 0.5) { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(ex + look[0] * er * 0.4, ey + look[1] * er * 0.45, er * (0.48 - 0.12 * shock), 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex + look[0] * er * 0.4 - er * 0.15, ey + look[1] * er * 0.45 - er * 0.18, er * 0.14, 0, 7); ctx.fill(); }
    if (mood < 0) { ctx.strokeStyle = INK; ctx.lineWidth = er * 0.22; ctx.beginPath(); ctx.moveTo(ex - er * 0.9, ey - er * (1.45 + sd * 0.25)); ctx.lineTo(ex + er * 0.9, ey - er * (1.45 - sd * 0.25)); ctx.stroke(); } }
  const my = py + er * 1.35; ctx.strokeStyle = INK; ctx.fillStyle = '#7a1f2b'; ctx.lineWidth = Math.max(2.2, er * 0.16);
  if (speaking || shock > 0.2) { const o = speaking ? 0.35 + 0.65 * Math.abs(Math.sin(t * 17)) : shock; ctx.beginPath(); ctx.ellipse(px, my, er * 0.55, er * (0.12 + 0.5 * o), 0, 0, 7); ctx.fill(); ctx.stroke(); }
  else if (mood > 0) { ctx.beginPath(); ctx.arc(px, my - er * 0.3, er * 0.6, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); }
  else { ctx.beginPath(); ctx.arc(px, my + er * 0.25, er * 0.5, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke(); }
};
// país "invitado": copia a tamaño real (corregida por latitud) colocada junto al objetivo
const guestState = (e: any, t: number, r: any) => { const a = eOut(clamp((t - e.t_in) / 0.45)); const end = r.entries[r.entries.length - 1] === e ? r.t1 - 0.3 : Math.max(e.land1 + 0.6, e.t_conv + 1.4);
  const fade = clamp((end + 0.35 - t) / 0.35); const conv = clamp((t - e.t_conv) / 0.6); return {a: a * fade, conv, vis: a * fade > 0.01}; };
const guestScreen = (e: any, s: number, tx: number, ty: number) => { const bb = e.bb; const cx = (bb[0] + bb[2]) / 2, cy = (bb[1] + bb[3]) / 2; const k = e.k; const sx = e.st[0] * s + tx, sy = e.st[1] * s + ty; const w = (bb[2] - bb[0]) * k * s, h = (bb[3] - bb[1]) * k * s; return {cx, cy, k, sx, sy, w, h}; };
const drawGuest = (ctx: CanvasRenderingContext2D, e: any, t: number, st: any, s: number, tx: number, ty: number, spk: boolean, lookAt: number[]) => {
  const g = guestScreen(e, s, tx, ty); const c = CMAP[e.iso]; const small = !c || Math.max(g.w, g.h) < 46; const pop = back(clamp((t - e.t_in) / 0.45), 1.4);
  ctx.save(); ctx.globalAlpha = st.a;
  if (small) { // medallón para los diminutos
    const r = 34 * pop * (1 - 0.35 * st.conv); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(g.sx, g.sy, r + 5, 0, 7); ctx.fill(); ctx.save(); ctx.beginPath(); ctx.arc(g.sx, g.sy, r, 0, 7); ctx.clip(); const im = FLAG[e.iso]; if (im && im.width) { const kk = Math.max(2 * r / im.width, 2 * r / im.height); ctx.drawImage(im, g.sx - im.width * kk / 2, g.sy - im.height * kk / 2, im.width * kk, im.height * kk); } ctx.restore(); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.beginPath(); ctx.arc(g.sx, g.sy, r + 5, 0, 7); ctx.stroke();
    eyes(ctx, t, g.sx, g.sy - r * 0.05, r * 0.24, lookAt, spk, 0, hash(e.iso), 1); ctx.restore(); return {...g, top: g.sy - r - 8, r}; }
  if (!c) { ctx.restore(); return g; } const sc = s * g.k * (0.6 + 0.4 * pop); const ox = g.sx - g.cx * sc, oy = g.sy - g.cy * sc;
  ctx.save(); ctx.beginPath(); ctx.rect(g.sx - g.w * 0.6 - 20, g.sy - g.h * 0.6 - 20, g.w * 1.2 + 40, g.h * 1.2 + 40); ctx.clip();
  ctx.setTransform(sc, 0, 0, sc, ox, oy); ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 0; ctx.fillStyle = 'rgba(4,18,42,0.3)'; ctx.translate(6 / sc, 9 / sc); ctx.fill(c.A); ctx.translate(-6 / sc, -9 / sc);
  ctx.fillStyle = c.col; ctx.fill(c.A); const im = FLAG[e.iso]; if (im && im.width) { ctx.save(); ctx.clip(c.A); ctx.setTransform(1, 0, 0, 1, 0, 0); const kk = Math.max(g.w / im.width, g.h / im.height); ctx.drawImage(im, g.sx - im.width * kk / 2, g.sy - im.height * kk / 2, im.width * kk, im.height * kk); ctx.restore(); }
  // se "vacía" mientras salen sus hexágonos
  if (st.conv > 0) { ctx.fillStyle = `rgba(8,24,48,${0.55 * st.conv})`; ctx.fill(c.A); }
  ctx.lineWidth = 4 / sc; ctx.strokeStyle = '#fff'; ctx.stroke(c.A); ctx.restore();
  const er = clamp(Math.sqrt(g.w * g.h) * 0.07, 9, 30); eyes(ctx, t, g.sx, g.sy, er, lookAt, spk, 0, hash(e.iso), 1); ctx.restore();
  return {...g, top: g.sy - g.h / 2 - 6, r: 0};
};

export const drawMap = (ctx: CanvasRenderingContext2D, t: number) => {
  const [cx, cy, cw] = camAt(t); const s = W / cw; const useA = cw > 9000; const seg = segAt(t); const spk = speakingAt(t);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2b7cc4'); g.addColorStop(1, '#17508f'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 0.07; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
  for (let i = 0; i < 14; i++) { const yy = ((i * 97 + t * 14) % (H + 40)) - 20; ctx.beginPath(); for (let xx = 0; xx <= W; xx += 40) ctx.lineTo(xx, yy + Math.sin(xx / 120 + t + i) * 6); ctx.stroke(); }
  ctx.globalAlpha = 1;
  const view = [cx - cw / 2, cy - (cw * H / W) / 2 - 1000, cx + cw / 2, cy + (cw * H / W) / 2 + 1000];
  const offs = [-CIRC, 0, CIRC];
  ctx.lineJoin = 'round';
  for (const o of offs) {
    if (view[2] < -CIRC / 2 + o || view[0] > CIRC / 2 + o) continue;
    const tx = W / 2 + (o - cx) * s, ty = H / 2 - cy * s;
    for (const c of CTS) {
      const b = c.bb; if (b[2] + o < view[0] || b[0] + o > view[2] || b[3] < view[1] || b[1] > view[3]) continue;
      const p = useA ? c.A : c.B; ctx.setTransform(s, 0, 0, s, tx, ty); ctx.fillStyle = c.col; ctx.fill(p);
      const im = FLAG[c.c]; if (im && im.width) { const x0 = b[0] * s + tx, y0 = b[1] * s + ty, w = (b[2] - b[0]) * s, h = (b[3] - b[1]) * s; const kk = Math.max(w / im.width, h / im.height); ctx.save(); ctx.clip(p); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = c.c === TG ? 1 : 0.93; ctx.drawImage(im, x0 + (w - im.width * kk) / 2, y0 + (h - im.height * kk) / 2, im.width * kk, im.height * kk); ctx.restore(); }
      ctx.setTransform(s, 0, 0, s, tx, ty); ctx.lineWidth = 1.3 / s; ctx.strokeStyle = 'rgba(20,35,55,0.55)'; ctx.stroke(p);
    }
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const tx = W / 2 - cx * s, ty = H / 2 - cy * s;
  // un velo suave sobre el resto del mundo para que destaquen el objetivo y los hexágonos
  if (t > 1.5) { ctx.fillStyle = `rgba(6,24,50,${0.22 * clamp((t - 1.5) / 1)})`; ctx.fillRect(0, 0, W, H); }
  // objetivo resaltado
  const TC = CMAP[TG]; ctx.save(); ctx.setTransform(s, 0, 0, s, tx, ty); ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fill(TC.A); ctx.lineWidth = 6 / s; ctx.strokeStyle = YEL; ctx.stroke(TC.A); ctx.restore();
  // ---- recorrido del contorno ----
  const TR: number[] = T.trace; const nT = TR.length / 2;
  if (seg && seg.type === 'trace') { const u = eIO(clamp((t - seg.t0) / (seg.t1 - seg.t0 - 0.6))); const m = Math.max(1, Math.floor(u * nT));
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); for (let i = 0; i <= m && i < nT; i++) { const x = TR[2 * i] * s + tx, y = TR[2 * i + 1] * s + ty; if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); } if (m >= nT) ctx.closePath();
    ctx.lineWidth = 16; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 9; ctx.strokeStyle = ORA; ctx.stroke();
    const k = Math.min(nT - 1, m); const hx = TR[2 * k] * s + tx, hy = TR[2 * k + 1] * s + ty; ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(hx, hy, 15, 0, 7); ctx.fill(); ctx.stroke();
    ctx.font = '44px Lilita'; ctx.textAlign = 'left'; ctx.lineWidth = 9; ctx.strokeStyle = INK; ctx.fillStyle = '#fff'; const txt = `${fmtN(TKM * u)} km`; ctx.strokeText(txt, hx + 24, hy - 18); ctx.fillText(txt, hx + 24, hy - 18); ctx.restore(); }
  // ---- huecos del anillo (primera vuelta) ----
  const run = runAt(t); const hexR = HR * s;
  const ghostA = seg && seg.type === 'ghost' ? 1 : (t >= T.hud0 && run ? 0.85 : t >= T.hud0 ? 0.6 : 0);
  if (ghostA > 0) { const n0 = seg && seg.type === 'ghost' ? Math.floor(NS * clamp((t - seg.t0) / Math.max(0.5, (seg.t1 - seg.t0) * 0.7))) : NS;
    ctx.save(); ctx.globalAlpha = ghostA; ctx.setLineDash([6, 5]); ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.fillStyle = 'rgba(13,35,56,0.35)';
    for (let i = 0; i < n0; i++) { const x = LAPS[0][2 * i] * s + tx, y = LAPS[0][2 * i + 1] * s + ty; hexPath(ctx, x, y, hexR * 0.9); ctx.fill(); ctx.stroke(); } ctx.setLineDash([]); ctx.restore();
    if (seg && seg.type === 'ghost') { const x = LAPS[0][0] * s + tx, y = LAPS[0][1] * s + ty; ctx.save(); ctx.font = '48px Lilita'; ctx.textAlign = 'center'; ctx.lineWidth = 10; ctx.strokeStyle = INK; ctx.fillStyle = YEL; const tt = `${n0} / ${NS}`; ctx.strokeText(tt, x, y - hexR - 26); ctx.fillText(tt, x, y - hexR - 26); ctx.restore(); } }
  // ---- invitados + hexágonos ----
  const TCs = [TC.f[0] * s + tx, TC.f[1] * s + ty];
  if (run) {
    const runA = clamp((run.t1 - t) / 0.45);
    const flying: any[] = [];
    // hexágonos ya colocados
    ctx.save(); ctx.globalAlpha = runA;
    for (const e of run.entries) { if (t < e.t_conv + 0.5) continue; const spr = hexSprite(e.iso);
      for (let i = 0; i < e.n; i++) { const t0 = e.t_conv + 0.5 + i * e.dt; if (t < t0) break; const u = clamp((t - t0) / e.fly); const [qx, qy] = slotXY(e.s0 + i); const X = qx * s + tx, Y = qy * s + ty;
        if (u >= 1) { const bump = 1 + 0.35 * Math.max(0, 1 - (t - t0 - e.fly) / 0.25); const r = hexR * bump; ctx.drawImage(spr, X - r * 1.02, Y - r * 1.02, r * 2.04, r * 2.04); }
        else flying.push([e, i, u, X, Y, spr]); } }
    ctx.restore();
    // invitados
    const guests: any[] = [];
    for (const e of run.entries) { const st = guestState(e, t, run); if (!st.vis) continue; const talking = BUB.some((b: any) => b.who === e.iso && t >= b.t0 && t < b.t1);
      const gs = drawGuest(ctx, e, t, st, s, tx, ty, talking, [clamp((TCs[0] - e.st[0] * s - tx) / 400, -1, 1), 0.1]); guests.push([e, gs, st]); }
    // hexágonos en vuelo (encima de todo)
    for (const [e, i, u, X, Y, spr] of flying) { const sx = e.sp[2 * i] * s + tx, sy = e.sp[2 * i + 1] * s + ty; const v = eIO(u); const lift = Math.sin(Math.PI * v) * Math.min(220, Math.hypot(X - sx, Y - sy) * 0.25);
      const x = lerp(sx, X, v), y = lerp(sy, Y, v) - lift; const r = hexR * (0.7 + 0.5 * Math.sin(Math.PI * v)); ctx.save(); ctx.globalAlpha = runA; ctx.translate(x, y); ctx.rotate((1 - v) * 3 * (hash(e.iso + i) - 0.5)); ctx.drawImage(spr as any, -r, -r, 2 * r, 2 * r); ctx.restore(); }
    // etiqueta con el nombre debajo de cada invitado
    for (const [e, gs, st] of guests) { ctx.save(); ctx.globalAlpha = st.a; ctx.font = '30px Lilita'; ctx.textAlign = 'center'; ctx.lineWidth = 8; ctx.strokeStyle = INK; ctx.fillStyle = '#fff'; const yb = gs.r ? gs.sy + gs.r + 40 : gs.sy + gs.h / 2 + 36; const nm = (NAME[e.iso] || e.iso).toUpperCase(); ctx.strokeText(nm, gs.sx, yb); ctx.fillText(nm, gs.sx, yb);
      ctx.font = '22px Fredoka'; ctx.lineWidth = 6; ctx.fillStyle = YEL; const sub = `${fmtN(e.km)} km = ${e.n ? e.n : fmt1(e.km / SLOTKM)} hex`; ctx.strokeText(sub, gs.sx, yb + 28); ctx.fillText(sub, gs.sx, yb + 28); ctx.restore(); }
  }
  // ---- ojos del objetivo ----
  { const er = clamp(TC.f[2] * s * 0.16, 12, 46); const ex = TCs[0], ey = TCs[1];
    let shock = 0; let mood = 1; for (const o of OV) if (o.k === 'res' && t >= o.t0 && t < o.t0 + 1.4) { if (o.ok) { shock = Math.max(shock, 1 - (t - o.t0) / 1.4); mood = -1; } }
    if (run && runKm(run, t) > TKM * 0.85) mood = -1;
    const look = run ? [0.7, 0] : [Math.sin(t * 0.9) * 0.5, Math.cos(t * 1.3) * 0.3]; const tbub = BUB.some((b: any) => b.who === TG && t >= b.t0 && t < b.t1);
    eyes(ctx, t, ex, ey, er, look, tbub || (!run && spk && t < T.hud0), shock, 0.3, mood);
    // sudor cuando está casi rodeado
    if (mood < 0) { ctx.save(); ctx.fillStyle = '#7fd3ff'; ctx.strokeStyle = INK; ctx.lineWidth = 3; const dy = ((t * 1.4) % 1) * er * 1.6; ctx.beginPath(); ctx.ellipse(ex + er * 2.9, ey - er * 1.2 + dy, er * 0.3, er * 0.45, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore(); }
    // JA JA
    for (const j of T.ja) { const u = (t - j) / 1.3; if (u < 0 || u > 1) continue; ctx.save(); ctx.globalAlpha = 1 - Math.max(0, u - 0.7) / 0.3; ctx.font = '64px Lilita'; ctx.textAlign = 'center'; ctx.lineWidth = 12; ctx.strokeStyle = INK; ctx.fillStyle = YEL;
      for (const [dx, dl] of [[-1, 0], [1, 0.15]]) { const v = back(clamp((u - dl) / 0.25)); if (v <= 0) continue; ctx.save(); ctx.translate(ex + dx * er * 3.2, ey - er * 3 - u * 40); ctx.scale(v, v); ctx.rotate(dx * 0.15); ctx.strokeText('JA', 0, 0); ctx.fillText('JA', 0, 0); ctx.restore(); } ctx.restore(); }
  }
  // lineas de velocidad
  const [ax, ay, aw] = camAt(t - 1 / 30); const spd = Math.abs(Math.log(cw / aw)) * 30 + Math.hypot(cx - ax, cy - ay) / cw * 30;
  if (spd > 0.8) { const k = clamp((spd - 0.8) / 2.5) * 0.3; ctx.strokeStyle = `rgba(255,255,255,${k})`; ctx.lineWidth = 3; for (let i = 0; i < 40; i++) { const an = hash('s' + i) * Math.PI * 2, r0 = 380 + hash('r' + i) * 300, l = 120 + hash('l' + i) * 260; ctx.beginPath(); ctx.moveTo(W / 2 + Math.cos(an) * r0, H / 2 + Math.sin(an) * r0); ctx.lineTo(W / 2 + Math.cos(an) * (r0 + l), H / 2 + Math.sin(an) * (r0 + l)); ctx.stroke(); } }
};

// ---------------- overlays DOM ----------------
const stroke = (w: number, c = INK) => ({WebkitTextStroke: `${w}px ${c}`, paintOrder: 'stroke fill'} as any);
const FlagBox: React.FC<{c: string; h: number}> = ({c, h}) => (<img src={staticFile(`wflags/${c.toLowerCase()}.svg`)} style={{height: h, width: h * 1.5, objectFit: 'cover', borderRadius: Math.max(3, h * 0.14), border: `${h > 30 ? 3 : 2}px solid ${INK}`, boxShadow: '0 3px 0 rgba(0,0,0,0.3)', flex: 'none'}} />);
const card = {background: 'rgba(255,255,255,0.97)', border: `4px solid ${INK}`, borderRadius: 16, boxShadow: '0 6px 0 rgba(0,0,0,0.3)'} as React.CSSProperties;
const lastBanner = (t: number) => { let b: any = null; for (const o of OV) if (o.k === 'banner' && o.t0 <= t) b = o; return b; };
const camScreen = (t: number, x: number, y: number) => { const [cx, cy, cw] = camAt(t); const s = W / cw; return [(x - cx) * s + W / 2, (y - cy) * s + H / 2, s]; };

const Hud: React.FC<{t: number}> = ({t}) => {
  if (t < T.hud0) return null; const a = clamp((t - T.hud0) / 0.5); const run = runAt(t); const seg = segAt(t); if (seg && seg.type === 'close') return null;
  const km = run ? runKm(run, t) : 0; const p = km / TKM * 100; const hx = run ? runHex(run, t) : 0; const done = p >= 100;
  const pTxt = p >= 200 ? `${fmt1(p / 100)} vueltas` : p >= 100 && p >= 110 ? `${fmt1(p / 100)} vueltas` : `${p >= 10 || p === 0 ? Math.floor(p) : fmt1(p)} %`;
  const b = lastBanner(t); const e = run ? curEntry(run, t) : null;
  const used = run ? run.entries.filter((x: any) => x.t_in <= t) : [];
  const out: React.ReactNode[] = [];
  // progreso (arriba derecha)
  out.push(<div key="pg" style={{position: 'absolute', right: POR ? (W - 520) / 2 : 22, top: POR ? 235 : 18, width: POR ? 520 : 380, ...card, padding: '10px 16px 12px', opacity: a, background: done ? '#eaffe4' : card.background}}>
    <div style={{fontFamily: 'Fredoka', fontSize: 19, color: INK, letterSpacing: 1}}>RODEANDO A {TN.toUpperCase()}</div>
    <div style={{fontFamily: 'Lilita', fontSize: 58, color: done ? '#1c9b3a' : INK, lineHeight: 1}}>{pTxt}</div>
    <div style={{marginTop: 6, height: 16, background: '#dfe6ee', border: `3px solid ${INK}`, borderRadius: 9, overflow: 'hidden'}}><div style={{width: `${Math.min(100, p)}%`, height: '100%', background: done ? `linear-gradient(90deg, ${GRN}, #2fbf55)` : `linear-gradient(90deg, ${YEL}, ${ORA})`}} /></div>
    <div style={{fontFamily: 'Fredoka', fontSize: 18, color: '#476079', marginTop: 4}}>{hx} / {NS} hex · {fmtN(km)} km</div></div>);
  // sección (arriba izquierda)
  if (b && !POR) out.push(<div key="sec" style={{position: 'absolute', left: 22, top: 18, display: 'flex', alignItems: 'center', gap: 10, ...card, padding: '6px 14px', opacity: a}}>
    <div style={{fontFamily: 'Lilita', fontSize: 22, color: '#fff', background: '#21b0a0', borderRadius: 8, padding: '0 10px'}}>{b.part}</div>
    <div style={{fontFamily: 'Lilita', fontSize: 26, color: INK, whiteSpace: 'nowrap'}}>{b.title}</div></div>);
  // dato del país (bajo la sección)
  if (e && !POR) { const ea = clamp((t - e.t_in - 0.3) / 0.3); const pc = e.km / TKM * 100;
    out.push(<div key={'d' + e.iso + e.t_in} style={{position: 'absolute', left: 22, top: 84, width: 380, ...card, padding: '10px 14px', opacity: a * ea, transform: `translateX(${(1 - ea) * -40}px)`}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 10}}><FlagBox c={e.iso} h={30} /><div style={{fontFamily: 'Fredoka', fontSize: 17, color: '#476079'}}>DATO · <span style={{color: INK}}>{(NAME[e.iso] || '').toUpperCase()}</span></div></div>
      <div style={{fontFamily: 'Fredoka', fontSize: 22, color: INK, marginTop: 6, lineHeight: 1.2}}>Su perímetro: <span style={{color: '#e2572e'}}>{fmtN(e.km)} km</span></div>
      <div style={{fontFamily: 'Fredoka', fontSize: 20, color: INK, lineHeight: 1.25}}>{e.km < 42.2 ? '= menos de 1 maratón' : `= ${fmtN(e.km / 42.195)} maratones seguidos`}</div>
      <div style={{fontFamily: 'Fredoka', fontSize: 20, color: '#1c9b3a', lineHeight: 1.25}}>{pc >= 100 ? `Rodea a ${TN} ${fmt1(pc / 100)} veces` : `Cubre el ${pc >= 10 ? Math.round(pc) : fmt1(pc)} % del anillo`}</div></div>); }
  // regla (abajo izquierda)
  out.push(<div key="rl" style={{position: 'absolute', left: POR ? 200 : 22, bottom: POR ? 300 : 20, display: 'flex', alignItems: 'center', gap: 12, ...card, padding: '8px 16px', opacity: a}}>
    <svg width="40" height="40" viewBox="-22 -22 44 44"><polygon points="0,-19 16.5,-9.5 16.5,9.5 0,19 -16.5,9.5 -16.5,-9.5" fill={YEL} stroke={INK} strokeWidth="4" /></svg>
    <div><div style={{fontFamily: 'Lilita', fontSize: 26, color: INK, lineHeight: 1}}>1 HEX = 100 km de perímetro</div><div style={{fontFamily: 'Fredoka', fontSize: 17, color: '#21a08f'}}>{TN}: {fmtN(TKM)} km = {NS} hex por vuelta</div></div></div>);
  // países usados (abajo derecha)
  if (run && !POR) out.push(<div key="us" style={{position: 'absolute', right: 22, bottom: 20, maxWidth: 560, ...card, padding: '8px 14px', opacity: a}}>
    <div style={{fontFamily: 'Lilita', fontSize: 24, color: INK}}>PAÍSES USADOS: <span style={{color: '#e2572e'}}>{used.length}</span></div>
    <div style={{display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 4, justifyContent: 'flex-end'}}>{used.slice(-14).map((x: any) => <FlagBox key={x.iso + x.t_in} c={x.iso} h={22} />)}</div></div>);
  // candado: el único que da más de 12 vueltas
  if (T.lock.t0 && t >= T.lock.t0) { const open = T.lock.open && t >= T.lock.open; const la = clamp((t - T.lock.t0) / 0.4);
    out.push(<div key="lk" style={{position: 'absolute', left: 22, top: e ? 330 : 84, width: 190, background: INK, border: `4px solid ${YEL}`, borderRadius: 16, padding: '8px 10px 10px', textAlign: 'center', boxShadow: '0 6px 0 rgba(0,0,0,0.3)', opacity: a * la}}>
      <div style={{fontFamily: 'Lilita', fontSize: 17, color: YEL, lineHeight: 1.1}}>EL ÚNICO QUE DA<br />+{T.lockn || 12} VUELTAS</div>
      <div style={{marginTop: 6, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 10}}>{open ? <FlagBox c="CA" h={44} /> : <><span style={{fontSize: 40}}>🔒</span><span style={{fontFamily: 'Lilita', fontSize: 50, color: '#fff'}}>?</span></>}</div></div>); }
  return <>{out}</>;
};

const Bubbles: React.FC<{t: number}> = ({t}) => {
  const out: React.ReactNode[] = []; const run = runAt(t);
  for (const b of BUB) { if (t < b.t0 || t >= b.t1) continue; const u = back(popT(t, b.t0, 0.3)); const a = clamp((b.t1 - t) / 0.2); let x = W / 2, y = H / 2;
    if (b.who === TG) { const c = CMAP[TG]; const [sx, sy, s] = camScreen(t, c.f[0], c.f[1]); x = sx; y = sy - c.f[2] * s * 0.45 - 60; }
    else { const e = run ? run.entries.find((q: any) => q.iso === b.who) : null; if (!e) continue; const [cx, cy, cw] = camAt(t); const s = W / cw; const gx = (e.st[0] - cx) * s + W / 2, gy = (e.st[1] - cy) * s + H / 2; const hh = (e.bb[3] - e.bb[1]) * e.k * s; x = gx; y = gy - Math.max(50, hh / 2) - 30; }
    x = clamp(x, POR ? 220 : 260, W - (POR ? 220 : 260)); y = clamp(y, POR ? 420 : 200, H - 200);
    out.push(<div key={b.t0 + b.who} style={{position: 'absolute', left: x, top: y, transform: `translate(-50%,-100%) scale(${u})`, transformOrigin: '50% 100%', opacity: a}}>
      <div style={{...card, borderRadius: 18, padding: '10px 18px', fontFamily: 'Fredoka', fontSize: 28, color: INK, whiteSpace: 'nowrap'}}>{b.text}</div>
      <div style={{width: 0, height: 0, margin: '0 auto', borderLeft: '14px solid transparent', borderRight: '14px solid transparent', borderTop: `18px solid ${INK}`}} /></div>); }
  return <>{out}</>;
};

const Over: React.FC<{t: number}> = ({t}) => {
  const out: React.ReactNode[] = [];
  for (const o of OV) { if (t < o.t0 || t >= o.t1 + 0.15) continue; const u = back(popT(t, o.t0, 0.45)); const a = clamp((o.t1 + 0.15 - t) / 0.3);
    if (o.k === 'title') out.push(<div key="ti" style={{position: 'absolute', left: 0, right: 0, top: POR ? 250 : 70, display: 'flex', justifyContent: 'center', opacity: a}}><div style={{textAlign: 'center', transform: `scale(${u}) rotate(-1.5deg)`, fontFamily: 'Lilita', fontSize: POR ? 96 : 92, color: '#fff', lineHeight: 1.02, ...stroke(16), textShadow: '0 10px 0 rgba(0,0,0,0.35)'}}>{POR ? <>¿CUÁNTOS PAÍSES<br />HACEN FALTA</> : '¿CUÁNTOS PAÍSES HACEN FALTA'}<br />PARA <span style={{color: YEL}}>RODEAR</span>{POR ? <br /> : ' '}A <span style={{color: RED}}>{TN.toUpperCase()}</span>?</div></div>);
    if (o.k === 'lockintro') out.push(<div key="li" style={{position: 'absolute', left: 0, right: 0, top: 640, display: 'flex', justifyContent: 'center', opacity: a}}><div style={{transform: `scale(${u}) rotate(-2deg)`, background: INK, border: `5px solid ${YEL}`, borderRadius: 22, padding: '14px 34px', textAlign: 'center', boxShadow: '0 8px 0 rgba(0,0,0,0.35)'}}>
      <div style={{fontFamily: 'Lilita', fontSize: 40, color: YEL}}>EL MISTERIO</div><div style={{fontFamily: 'Lilita', fontSize: 64, color: '#fff', lineHeight: 1.05}}>🔒 ¿QUIÉN LA RODEA +{T.lockn || 12} VECES?</div><div style={{fontFamily: 'Fredoka', fontSize: 30, color: '#bfe8ff'}}>Lo descubres al final</div></div></div>);
    if (o.k === 'step') out.push(<div key={'st' + o.n} style={{position: 'absolute', left: 0, right: 0, top: 40, display: 'flex', justifyContent: 'center', opacity: a}}><div style={{transform: `scale(${u})`, display: 'flex', alignItems: 'center', gap: 14, ...card, padding: '8px 24px'}}>
      <div style={{fontFamily: 'Lilita', fontSize: 34, color: '#fff', background: ORA, borderRadius: 10, padding: '0 14px'}}>PASO {o.n}</div><div style={{fontFamily: 'Lilita', fontSize: 40, color: INK, whiteSpace: 'nowrap'}}>{o.text.split('· ')[1]}</div></div></div>);
    if (o.k === 'hexcard') out.push(<div key="hc" style={{position: 'absolute', left: 0, right: 0, bottom: POR ? 330 : 60, display: 'flex', justifyContent: 'center', opacity: a}}><div style={{transform: `scale(${u})`, display: 'flex', alignItems: 'center', gap: 24, ...card, padding: '14px 30px'}}>
      <svg width="90" height="90" viewBox="-50 -50 100 100"><polygon points="0,-44 38,-22 38,22 0,44 -38,22 -38,-22" fill={YEL} stroke={INK} strokeWidth="7" /></svg>
      <div><div style={{fontFamily: 'Lilita', fontSize: 50, color: INK, lineHeight: 1}}>1 HEXÁGONO = 100 km</div><div style={{fontFamily: 'Fredoka', fontSize: 26, color: '#476079'}}>de costa o de frontera</div>
        <div style={{fontFamily: 'Lilita', fontSize: 36, color: '#e2572e', marginTop: 4}}>{fmtN(TKM)} km ÷ 100 = {NS} hexágonos</div></div></div></div>);
    if (o.k === 'banner') { const sl = (1 - u) * W; out.push(<div key={'bn' + o.t0} style={{position: 'absolute', left: -60, right: -60, top: 400, height: 210, transform: `translateX(${sl}px) rotate(-3deg)`, background: `repeating-linear-gradient(-45deg, #ff5a5f 0 40px, #ff7073 40px 80px)`, borderTop: `6px solid ${INK}`, borderBottom: `6px solid ${INK}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', opacity: a, boxShadow: '0 10px 0 rgba(0,0,0,0.25)'}}>
      <div style={{fontFamily: 'Lilita', fontSize: 40, color: YEL, ...stroke(8)}}>{o.part}</div>
      <div style={{fontFamily: 'Lilita', fontSize: o.title.length > 24 ? 84 : 100, color: '#fff', lineHeight: 1, ...stroke(14), textShadow: '0 8px 0 rgba(0,0,0,0.3)'}}>{o.title}</div></div>); }
    if (o.k === 'bet') out.push(<div key={'bt' + o.t0} style={{position: 'absolute', left: 0, right: 0, top: 150, display: 'flex', justifyContent: 'center', opacity: a}}><div style={{transform: `scale(${u}) rotate(-2deg)`, display: 'flex', alignItems: 'center', gap: 18, ...card, padding: '10px 26px'}}>
      <div style={{fontFamily: 'Lilita', fontSize: 44, color: INK}}>¿LO CONSIGUE SOLO?</div>
      <div style={{fontFamily: 'Lilita', fontSize: 40, color: '#fff', background: '#2fbf55', border: `4px solid ${INK}`, borderRadius: 12, padding: '0 18px'}}>SÍ</div>
      <div style={{fontFamily: 'Lilita', fontSize: 40, color: '#fff', background: RED, border: `4px solid ${INK}`, borderRadius: 12, padding: '0 18px'}}>NO</div></div></div>);
    if (o.k === 'res') out.push(<div key={'rs' + o.t0} style={{position: 'absolute', left: 0, right: 0, top: POR ? 1180 : 735, display: 'flex', justifyContent: 'center', opacity: a}}><div style={{textAlign: 'center', transform: `scale(${u}) rotate(-3deg)`}}>
      <div style={{fontFamily: 'Lilita', fontSize: o.sub ? 112 : 96, color: o.ok ? GRN : '#fff', lineHeight: 1, ...stroke(17), textShadow: '0 10px 0 rgba(0,0,0,0.35)', whiteSpace: 'nowrap'}}>{o.sub ? o.text : POR ? <>{(NAME[o.iso] || '').toUpperCase()}:<br />{o.text}</> : `${(NAME[o.iso] || '').toUpperCase()}: ${o.text}`}</div>
      {o.sub ? <div style={{display: 'inline-block', marginTop: 6, fontFamily: 'Lilita', fontSize: 38, color: INK, background: YEL, border: `5px solid ${INK}`, borderRadius: 14, padding: '0 20px'}}>{o.sub}</div> : null}</div></div>);
    if (o.k === 'sub') out.push(<div key={'s' + o.t0} style={{position: 'absolute', left: 0, right: 0, top: 780, display: 'flex', justifyContent: 'center', opacity: a}}><div style={{transform: `scale(${u})`, display: 'flex', alignItems: 'center', gap: 18, background: '#e62117', border: `5px solid ${INK}`, borderRadius: 18, padding: '10px 34px', fontFamily: 'Lilita', fontSize: 60, color: '#fff', ...stroke(5), boxShadow: '0 8px 0 rgba(0,0,0,0.35)'}}>▶ SUSCRÍBETE</div></div>);
    if (o.k === 'duelres') { const D = T.duel; out.push(<div key="dr" style={{position: 'absolute', left: 0, right: 0, top: 170, display: 'flex', justifyContent: 'center', opacity: a}}><div style={{transform: `scale(${u})`, ...card, padding: '16px 34px', textAlign: 'center'}}>
      <div style={{fontFamily: 'Lilita', fontSize: 62, color: '#1c9b3a'}}>¡GANA {D[0].team === 'NORTE' ? 'EL NORTE' : 'EL ' + D[0].team}!</div>
      <div style={{display: 'flex', gap: 40, justifyContent: 'center', marginTop: 8}}>{D.map((d: any, i: number) => (<div key={d.team} style={{opacity: i === 0 ? 1 : 0.65}}><div style={{fontFamily: 'Lilita', fontSize: 34, color: INK}}>{d.team}</div><div style={{fontFamily: 'Lilita', fontSize: 80, color: i === 0 ? '#1c9b3a' : RED, lineHeight: 1}}>{d.n}</div><div style={{fontFamily: 'Fredoka', fontSize: 22, color: '#476079'}}>{d.n === '✗' ? 'no llegan' : 'países'}</div></div>))}</div></div></div>); }
    if (o.k === 'flagwall') { const n = o.isos.length; const cols = Math.ceil(Math.sqrt(n * 2.2)); out.push(<div key="fw" style={{position: 'absolute', inset: 0, background: `rgba(8,20,40,${0.82 * clamp((t - o.t0) / 0.3)})`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', opacity: a}}>
      <div style={{fontFamily: 'Lilita', fontSize: 96, color: '#fff', ...stroke(14), marginBottom: 30, transform: `scale(${u})`}}>HACEN FALTA <span style={{color: YEL}}>{n}</span> PAÍSES</div>
      <div style={{display: 'grid', gridTemplateColumns: `repeat(${cols}, auto)`, gap: 12}}>{o.isos.map((c: string, i: number) => <div key={c} style={{opacity: clamp((t - o.t0 - i * 0.03) / 0.2), transform: `scale(${back(clamp((t - o.t0 - i * 0.03) / 0.3))})`}}><FlagBox c={c} h={56} /></div>)}</div></div>); }
    if (o.k === 'chips') out.push(<div key="ch" style={{position: 'absolute', left: 0, right: 0, top: 200, display: 'flex', justifyContent: 'center', gap: 30, opacity: a}}>{o.items.map((it: any, i: number) => { const v = back(popT(t, o.t0 + i * 1.2, 0.4)); return (<div key={it[0]} style={{transform: `scale(${v})`, display: 'flex', alignItems: 'center', gap: 16, ...card, padding: '10px 22px', position: 'relative'}}>
      <FlagBox c={it[0]} h={50} /><div><div style={{fontFamily: 'Lilita', fontSize: 40, color: INK}}>{(NAME[it[0]] || '').toUpperCase()}</div><div style={{fontFamily: 'Fredoka', fontSize: 26, color: '#476079'}}>{it[1]}</div></div>
      <div style={{position: 'absolute', right: -16, top: -18, fontFamily: 'Lilita', fontSize: 40, color: '#fff', background: RED, border: `4px solid ${INK}`, borderRadius: 30, width: 54, height: 54, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: clamp((t - o.t0 - i * 1.2 - 0.8) / 0.2)}}>✗</div></div>); })}</div>);
    if (o.k === 'summary') out.push(<div key="sm" style={{position: 'absolute', inset: 0, background: `rgba(8,20,40,${0.45 * clamp((t - o.t0) / 0.3)})`, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: a}}><div style={{transform: `scale(${u})`, ...card, width: 1100, padding: '20px 36px'}}>
      <div style={{fontFamily: 'Lilita', fontSize: 44, color: INK, marginBottom: 8, whiteSpace: 'nowrap'}}>¿CUÁNTOS PAÍSES PARA RODEAR A {TN.toUpperCase()}?</div>
      {o.rows.map((r: any, i: number) => (<div key={r[0]} style={{display: 'flex', alignItems: 'baseline', borderTop: '2px solid #dfe6ee', padding: '8px 0', opacity: clamp((t - o.t0 - 0.3 - i * 0.5) / 0.3)}}>
        <div style={{fontFamily: 'Lilita', fontSize: 36, color: INK, flex: 1}}>{r[0]} <span style={{fontFamily: 'Fredoka', fontSize: 26, color: '#476079'}}>({r[1]})</span></div><div style={{fontFamily: 'Lilita', fontSize: 42, color: '#1c9b3a'}}>{r[2]}</div></div>))}</div></div>);
    if (o.k === 'close') out.push(<div key="cl" style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: `rgba(8,20,40,${0.35 * clamp((t - o.t0) / 0.3)})`}}>
      <div style={{transform: `scale(${u}) rotate(-2deg)`, textAlign: 'center', fontFamily: 'Lilita', fontSize: 104, color: '#fff', lineHeight: 1.03, ...stroke(17), textShadow: '0 10px 0 rgba(0,0,0,0.35)'}}>¿A QUÉ PAÍS<br /><span style={{color: YEL}}>RODEAMOS</span> EN EL PRÓXIMO?</div></div>);
  }
  return <>{out}</>;
};

export const RodearHex: React.FC = () => {
  const frame = useCurrentFrame(); const t = frame / FPS; const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current; if (!c) return; const x = c.getContext('2d'); if (!x) return; drawMap(x, t); }, [t]);
  return (<AbsoluteFill style={{background: '#17508f'}}>
    <canvas ref={ref} width={W} height={H} style={{position: 'absolute', inset: 0}} />
    <Hud t={t} /><Bubbles t={t} /><Over t={t} />
  </AbsoluteFill>);
};
