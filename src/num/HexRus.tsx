// "¿Cuántas veces cabe tu país dentro de Rusia?" — rondas llenando Rusia de hexágonos — 1920x1080, 30 fps
import React, {useLayoutEffect, useRef, useState} from 'react';
import {AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame} from 'remotion';
import D0 from './rus.json';
import HX0 from './rus_hex.json';
import G0 from '../mcd/geo.json';
import {drawFace} from '../mcd/McMap';
import {Icon} from './NumMap';

const D: any = D0; const HX: any = HX0;
const G = G0 as Record<string, {d: string; dm: string; bb: number[]; bm: number[]; c: number[]; r: number}>;
export const rusFrames = Math.round(D.dur * 30);
const W = 1920, H = 1080, INK = '#14213d';
const F1 = 'Lilita, sans-serif', F2 = 'Fredoka, sans-serif';
type Mood = 'curious' | 'happy' | 'sad' | 'angry';
const C: any[] = D.C; const R: any[] = D.R; const FIN: any = D.FIN;
const COL: Record<string, string> = {}, COLD: Record<string, string> = {}, CAT: Record<string, any> = {};
for (const k of D.cfg.cats) { COL[k.k] = k.col; COLD[k.k] = k.cold; CAT[k.k] = k; }
const K = D.cfg.cats.map((k: any) => k.k) as string[];
const XY: number[][] = HX.xy; const HR: number = HX.r; const NH = XY.length;
const EMPTY = '#f6efdc', EMPTYS = '#d9c9a3', RUS_BASE = '#efe5c8';

// ---------------- recursos ----------------
const PATHS: Record<string, Path2D> = {}; const PATHM: Record<string, Path2D> = {}; const FLAG: Record<string, HTMLCanvasElement> = {};
let ALLHEX: Path2D | null = null; let READY = false;
const hexPath = (p: Path2D, x: number, y: number, r: number) => { for (let k = 0; k < 6; k++) { const a = (Math.PI / 3) * k; const px = x + r * Math.cos(a), py = y + r * Math.sin(a); if (k === 0) p.moveTo(px, py); else p.lineTo(px, py); } p.closePath(); };
const RP: Record<string, Path2D> = {};
const rowPath = (key: string, a: number, b: number) => { if (RP[key]) return RP[key]; const p = new Path2D(); for (let i = a; i < b; i++) hexPath(p, XY[i][0], XY[i][1], HR * 1.02); RP[key] = p; return p; };
if (typeof window !== 'undefined') {
  const h = delayRender('rus-assets', {timeoutInMilliseconds: 120000});
  for (const k of Object.keys(G)) { PATHS[k] = new Path2D(G[k].d); PATHM[k] = new Path2D(G[k].dm || G[k].d); }
  ALLHEX = new Path2D(); for (const [x, y] of XY) hexPath(ALLHEX, x, y, HR * 0.9);
  const fonts = [
    new FontFace('Lilita', `url(${staticFile('lilita.woff2')})`).load(),
    new FontFace('Lilita', `url(${staticFile('lilita-ext.woff2')})`, {unicodeRange: 'U+0100-024F'}).load(),
    new FontFace('Fredoka', `url(${staticFile('fredoka600.woff2')})`, {weight: '600'}).load(),
    new FontFace('Fredoka', `url(${staticFile('fredoka700.woff2')})`, {weight: '700'}).load(),
  ].map((p) => p.then((f) => { (document as any).fonts.add(f); }).catch(() => null));
  const codes = new Set<string>(['RU']); for (const c of C) codes.add(c.c); for (const r of FIN.rows) codes.add(r.c); for (const c of D.cfg.balls) codes.add(c);
  const imgs = [...codes].map((c) => new Promise<void>((res) => {
    const im = new Image();
    im.onload = () => { const cv = document.createElement('canvas'); cv.width = 480; cv.height = 360; cv.getContext('2d')!.drawImage(im, 0, 0, 480, 360); FLAG[c] = cv; res(); };
    im.onerror = () => res(); im.src = staticFile(`wflags/${c.toLowerCase()}.svg`);
  }));
  Promise.all([...fonts, ...imgs]).then(() => { READY = true; continueRender(h); });
}

// ---------------- utilidades ----------------
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (t: number, t0: number, t1: number, a = 0, b = 1) => a + (b - a) * clamp((t - t0) / (t1 - t0));
const easeOut = (u: number) => 1 - Math.pow(1 - clamp(u), 3);
const easeIO = (u: number) => { u = clamp(u); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
const back = (u: number) => { u = clamp(u); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
const popT = (t: number, t0: number, dur = 0.35) => back((t - t0) / dur);
const lum = (h: string) => { const n = parseInt(h.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
const txtOn = (k: string) => (lum(COL[k] || '#000') > 0.62 ? INK : '#fff');
const pt = (n: number) => Math.round(n).toLocaleString('de-DE');
const talkAt = (t: number) => (D.talks as any[]).filter((x) => t >= x.t0 && t < x.t1);
const ampOf = (tk: any, t: number) => { const i = Math.floor((t - tk.t0) * 30); const ch = tk.e[i]; return ch ? +ch / 9 : 0; };
function drawFlagCover(ctx: CanvasRenderingContext2D, fl: HTMLCanvasElement, x0: number, y0: number, x1: number, y1: number) {
  const w = x1 - x0, h = y1 - y0; const A = Math.max(4 / 3 / 2, Math.min(4 / 3 * 2, w / h)); let dw = w, dh = w / A;
  if (dh < h) { dh = h; dw = h * A; } ctx.drawImage(fl, x0 + (w - dw) / 2, y0 + (h - dh) / 2, dw, dh);
}
function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

// ---------------- estado en el tiempo ----------------
const CX = 3990, CY = 300, SC = 0.82, SY = 560;
const cam = (t: number) => {
  // zoom suave en la intro; respiración mínima el resto
  const z = 0.62 + (SC - 0.62) * easeIO(lerp(t, 0.2, D.hex_t + 0.6));
  const fz = FIN.ans ? 1 + 0.04 * easeIO(lerp(t, FIN.ans - 0.3, FIN.ans + 1.2)) : 1;
  return [CX, CY + (1 - easeIO(lerp(t, 0.2, D.hex_t + 0.6))) * 60, z * fz];
};
const roundAt = (t: number) => { let k = -1; for (const r of R) if (t >= r.t0) k = r.k; return k; };
const curIdx = (t: number) => { let i = -1; for (let k = 0; k < C.length; k++) { if (C[k].t0 <= t) i = k; else break; } return i; };
// épocas: cada Rusia que se llena (ronda o Rusia nº2) y la final
type Ep = {t0: number; rows: any[]; fin?: boolean};
const EPS: Ep[] = [];
for (const r of R) {
  const rows = C.filter((c) => c.round === r.k);
  const russes = [...new Set(rows.map((c) => c.russ))] as number[];
  for (const n of russes) {
    const rr = rows.filter((c) => c.russ === n);
    EPS.push({t0: n === 1 ? r.t0 : rr.find((c) => c.drain)!.drain, rows: rr.filter((c) => c.fit)});
  }
}
EPS.push({t0: FIN.t0, rows: FIN.rows.map((x: any) => ({...x, ha: Math.ceil(x.h0 - 0.5), hb: Math.ceil(x.h1 - 0.5), fit: true, fin: true})), fin: true});
const epAt = (t: number) => { let e = -1; for (let i = 0; i < EPS.length; i++) if (t >= EPS[i].t0) e = i; return e; };
const filledPct = (t: number) => {
  const e = epAt(t); if (e < 0) return {pct: 0, n: 0};
  let h = 0, n = 0; for (const r of EPS[e].rows) if (t >= r.tl) { h = Math.max(h, r.h1); n++; }
  return {pct: (h * 10000) / 17098246 * 100, n};
};

// ---------------- mapa ----------------
const MapCanvas: React.FC<{t: number; f: number}> = ({t, f}) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const cv = ref.current; if (!cv || !READY || !ALLHEX) return;
    const ctx = cv.getContext('2d')!;
    const [cx, cy, s] = cam(t);
    const toS = (x: number, y: number) => [W / 2 + (x - cx) * s, SY + (y - cy) * s];
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const g = ctx.createRadialGradient(W / 2, H * 0.45, 100, W / 2, H / 2, 1250);
    g.addColorStop(0, '#2a8fd0'); g.addColorStop(0.6, '#1a6aa8'); g.addColorStop(1, '#0d3f73');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.setTransform(s, 0, 0, s, W / 2 - cx * s, SY - cy * s);
    ctx.strokeStyle = 'rgba(255,255,255,0.07)'; ctx.lineWidth = 1.2 / s;
    for (let x = 0; x <= 5500; x += 228) { ctx.beginPath(); ctx.moveTo(x, -400); ctx.lineTo(x, 2700); ctx.stroke(); }
    for (let y = -400; y <= 2700; y += 223) { ctx.beginPath(); ctx.moveTo(-50, y); ctx.lineTo(5520, y); ctx.stroke(); }
    // mundo: países decididos con su color
    const decided: Record<string, string> = {};
    for (const c of C) if (t >= c.td) decided[c.c] = c.st;
    ctx.save(); ctx.translate(2 / s, 4 / s); ctx.fillStyle = 'rgba(0,20,50,0.35)'; for (const k in PATHS) ctx.fill(PATHS[k]); ctx.restore();
    for (const k in PATHS) { if (k === 'RU') continue; const st = decided[k]; ctx.fillStyle = st ? COL[st] : k[0] === '_' ? '#c9ced6' : '#e6e9ee'; ctx.fill(PATHS[k]); }
    ctx.lineWidth = Math.max(0.35, 1.1 / s); ctx.strokeStyle = 'rgba(40,55,80,0.55)'; ctx.lineJoin = 'round';
    for (const k in PATHS) if (k !== 'RU') ctx.stroke(PATHS[k]);
    // Rusia vacía: base + hexágonos
    ctx.fillStyle = RUS_BASE; ctx.fill(PATHS.RU);
    ctx.fillStyle = EMPTY; ctx.fill(ALLHEX); ctx.lineWidth = 1.1 / s; ctx.strokeStyle = EMPTYS; ctx.stroke(ALLHEX);
    // hexágonos llenos
    const e = epAt(t);
    const drawEp = (ep: Ep, alpha: number, shrink: number) => {
      for (const r of ep.rows) {
        if (t < r.tl) continue;
        const n = r.hb - r.ha;
        if (n <= 0) {
          // país diminuto: puntito con bandera
          const [x, y] = XY[Math.min(r.ha, NH - 1)]; const u = popT(t, r.tl, 0.3) * shrink; if (u <= 0) continue;
          const rr = HR * 0.75 * u;
          ctx.save(); ctx.globalAlpha = alpha; ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
          ctx.clip(); const fl = FLAG[r.c]; if (fl) ctx.drawImage(fl, x - rr * 1.34, y - rr, rr * 2.68, rr * 2); ctx.restore();
          continue;
        }
        const dur = r.fin ? 0.25 : Math.min(0.55, 0.12 + n * 0.0012);
        const prog = clamp((t - r.tl) / dur);
        const vis = Math.min(n, Math.ceil(prog * n));
        if (vis <= 0) continue;
        const done = prog >= 1 && shrink >= 1;
        let p: Path2D;
        if (done) p = rowPath(r.c + (r.fin ? 'f' : '') + r.ha, r.ha, r.hb);
        else { p = new Path2D(); for (let i = r.ha; i < r.ha + vis; i++) { const age = clamp((t - r.tl - ((i - r.ha) / n) * dur) / 0.18); hexPath(p, XY[i][0], XY[i][1], HR * 1.02 * Math.min(back(age), 1.15) * shrink); } }
        ctx.save(); ctx.globalAlpha = alpha; ctx.clip(p);
        let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
        for (let i = r.ha; i < r.hb; i++) { const [x, y] = XY[i]; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
        ctx.fillStyle = '#fff'; ctx.fillRect(x0 - 20, y0 - 20, x1 - x0 + 40, y1 - y0 + 40);
        const fl = FLAG[r.c]; if (fl) drawFlagCover(ctx, fl, x0 - HR, y0 - HR, x1 + HR, y1 + HR);
        ctx.restore();
      }
    };
    if (e >= 0) {
      const ep = EPS[e];
      // la época anterior se vacía al empezar la nueva
      if (e > 0 && t < ep.t0 + 0.6) { const u = lerp(t, ep.t0, ep.t0 + 0.6); drawEp(EPS[e - 1], 1 - u, 1 - 0.6 * u); }
      drawEp(ep, 1, 1);
    }
    // textura de hexágonos encima + borde de Rusia
    ctx.lineWidth = 1.4 / s; ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.stroke(ALLHEX);
    ctx.lineWidth = 3 / s; ctx.strokeStyle = INK; ctx.stroke(PATHS.RU);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // cara de Rusia
    {
      const [fx, fy] = toS(4520, 300);
      const tk = talkAt(t).find((x) => x.who === 'RU'); const open = tk ? ampOf(tk, t) : 0;
      const i = curIdx(t); const cur = i >= 0 ? C[i] : null;
      let mood: Mood = 'happy';
      if (t < D.hex_t) mood = 'curious';
      if (cur && !cur.fit && t >= cur.td && t < cur.t1) mood = 'angry';
      if (FIN.es && t >= FIN.es.td && t < FIN.es.t1) mood = 'angry';
      // se esconde mientras un país que no cabe flota encima (si no, se juntan dos caras)
      let hide = 0;
      const nf = (a: number, b: number) => Math.min(clamp((t - a) / 0.25), clamp((b - t) / 0.25));
      if (cur && !cur.fit && t < FIN.t0) hide = Math.max(hide, nf(cur.t0 + 0.2, cur.t1));
      if (FIN.es) hide = Math.max(hide, nf(FIN.es.t0 + 0.2, FIN.es.t1));
      if (hide < 1) { ctx.save(); ctx.globalAlpha = 1 - hide; ctx.shadowColor = 'rgba(0,0,0,0.3)'; ctx.shadowBlur = 10;
        drawFace(ctx, fx, fy, 54 * (s / SC) * (1 - 0.5 * hide), mood, open, t, 11); ctx.restore(); }
    }
    // país que entra volando
    const flying = (c: any, kind: 'row' | 'es') => {
      const t0 = c.t0, land = kind === 'row' && c.fit ? c.tl : c.t0 + 0.5;
      const end = kind === 'row' ? (c.fit ? c.tl + 0.45 : c.t1) : c.t1;
      if (t < t0 || t > end) return;
      const g2 = G[c.c]; const [tx, ty] = toS(c.tx, c.ty);
      // origen: su sitio real si se ve, si no desde fuera de la pantalla
      let [ox, oy] = g2 ? toS(g2.c[0], g2.c[1]) : [tx, ty - 600];
      if (ox < -100 || ox > W + 100 || oy < -100 || oy > H + 100 || Math.hypot(ox - tx, oy - ty) < 40) {
        const dx = (g2 ? g2.c[0] : 2000) - c.tx, dy = (g2 ? g2.c[1] : 1500) - c.ty; const L = Math.hypot(dx, dy) || 1;
        ox = tx + (dx / L) * 1300; oy = ty + (dy / L) * 900;
      }
      const u = easeIO((t - t0) / (land - t0));
      let x = ox + (tx - ox) * u, y = oy + (ty - oy) * u - Math.sin(u * Math.PI) * 120;
      let a = clamp((t - t0) / 0.12);
      if (kind === 'row' && c.fit) a *= 1 - lerp(t, c.tl + 0.1, c.tl + 0.45);
      // no cabe: tiembla y se va
      let sh = 0, tint = 0;
      if (!c.fit || kind === 'es') {
        if (t >= c.td) { const q = t - c.td; sh = q < 0.5 ? Math.sin(q * 70) * 14 * (1 - q / 0.5) : 0; tint = clamp(q / 0.15) * 0.45; }
        const out = c.t1 - 0.45; if (t > out) { const q = easeIO((t - out) / 0.45); y -= q * 700; a *= 1 - q; }
      }
      x += sh;
      const kk = c.k * s; const bm = g2 ? g2.bm : null;
      const small = !g2 || !c.shape || !bm || Math.max(bm[2] - bm[0], bm[3] - bm[1]) * kk < 70;
      ctx.save(); ctx.globalAlpha = a;
      if (small) {
        const rr = 44; ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 6;
        ctx.beginPath(); ctx.arc(x, y, rr + 5, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.shadowColor = 'transparent';
        ctx.save(); ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.clip(); const fl = FLAG[c.c]; if (fl) ctx.drawImage(fl, x - rr * 1.34, y - rr, rr * 2.68, rr * 2); ctx.restore();
        drawFace(ctx, x, y + 3, rr * 0.6, tint ? 'angry' : 'happy', 0, t, 7);
      } else {
        const p = PATHM[c.c];
        ctx.save(); ctx.translate(x, y); ctx.scale(kk, kk); ctx.translate(-(bm![0] + bm![2]) / 2, -(bm![1] + bm![3]) / 2);
        ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 8;
        ctx.fillStyle = '#fff'; ctx.fill(p); ctx.shadowColor = 'transparent';
        ctx.save(); ctx.clip(p); const fl = FLAG[c.c]; if (fl) drawFlagCover(ctx, fl, bm![0], bm![1], bm![2], bm![3]);
        if (tint) { ctx.fillStyle = `rgba(238,70,70,${tint})`; ctx.fillRect(bm![0], bm![1], bm![2] - bm![0], bm![3] - bm![1]); }
        ctx.restore(); ctx.lineWidth = 3.5 / kk; ctx.strokeStyle = '#fff'; ctx.stroke(p);
        ctx.restore();
        const fr = clamp(Math.min(bm![2] - bm![0], bm![3] - bm![1]) * kk * 0.22, 26, 60);
        const tk = talkAt(t).find((z) => z.who === c.c); const open = tk ? ampOf(tk, t) : 0;
        drawFace(ctx, x, y, fr, tint ? 'angry' : 'happy', open, t, 3);
      }
      ctx.restore();
    };
    const i = curIdx(t);
    if (i >= 0 && t < FIN.t0) flying(C[i], 'row');
    if (FIN.es) flying({...FIN.es, fit: false}, 'es');
    // final: banderitas que caen (solo efecto)
    if (t >= FIN.t0) for (const r of FIN.rows) {
      const q = (t - (r.tl - 0.35)) / 0.35; if (q < 0 || q > 1) continue;
      const i0 = Math.min(Math.ceil(r.h0 - 0.5), NH - 1); const [tx, ty] = toS(XY[i0][0], XY[i0][1]);
      const y = ty - (1 - easeOut(q)) * 260; const rr = 16;
      ctx.save(); ctx.globalAlpha = 1 - clamp((q - 0.8) / 0.2); ctx.beginPath(); ctx.arc(tx, y, rr, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.clip();
      const fl = FLAG[r.c]; if (fl) ctx.drawImage(fl, tx - rr * 1.34, y - rr, rr * 2.68, rr * 2); ctx.restore();
    }
  }, [f, t]);
  return <canvas ref={ref} width={W} height={H} style={{position: 'absolute', inset: 0}} />;
};

// ---------------- HUD ----------------
const Flag: React.FC<{c: string; w: number; round?: boolean; style?: React.CSSProperties}> = ({c, w, round, style}) => (
  <img src={staticFile(`wflags/${c.toLowerCase()}.svg`)} style={{width: w, height: round ? w : w * 0.75, objectFit: 'cover', borderRadius: round ? '50%' : 6, border: `3px solid ${INK}`, flexShrink: 0, ...style}} />
);
const counts = (t: number) => { const n: Record<string, number> = {}; const last: Record<string, number> = {}; for (const k of K) { n[k] = 0; last[k] = -9; } for (const c of C) if (t >= c.td) { n[c.st]++; last[c.st] = c.td; } return {n, last}; };

const HUD: React.FC<{t: number}> = ({t}) => {
  const show = easeOut(lerp(t, D.intro_end - 0.2, D.intro_end + 0.5)) * (1 - easeOut(lerp(t, FIN.ans - 0.2, FIN.ans + 0.3)));
  if (show <= 0) return null;
  const {n, last} = counts(t); const done = Object.values(n).reduce((a, b) => a + b, 0);
  const i = curIdx(t); const cur = i >= 0 && t < FIN.t0 ? C[i] : null;
  const rk = roundAt(t); const isFin = t >= FIN.t0;
  const {pct, n: nin} = filledPct(t);
  const russ = cur ? cur.russ : 1;
  const left = 26 + K.length * 122 + 8;
  const shownPct = isFin && t >= FIN.es.td ? FIN.pct : pct;
  return (
    <>
      {/* título + progreso */}
      <div style={{position: 'absolute', top: 22 - (1 - show) * 140, left: 960 - 430, width: 860, height: 88, background: INK, borderRadius: 26, border: '4px solid #fff', boxShadow: '0 10px 0 rgba(0,0,0,0.3)', display: 'flex', alignItems: 'center', padding: '0 20px', gap: 14}}>
        <Icon k={D.cfg.icon} s={60} />
        <div style={{flex: 1}}>
          <div style={{display: 'flex', justifyContent: 'space-between', fontFamily: F1, color: '#fff', fontSize: 25, letterSpacing: 1}}>
            <span>{D.cfg.title}</span><span style={{color: '#ffd23f'}}>{done} / {C.length}</span>
          </div>
          <div style={{marginTop: 8, height: 20, borderRadius: 10, background: '#3a4766', overflow: 'hidden', display: 'flex', border: '2px solid #0b1328'}}>
            {K.map((k) => <div key={k} style={{width: `${(n[k] / C.length) * 100}%`, background: COL[k]}} />)}
          </div>
        </div>
      </div>
      {/* ronda */}
      {(rk >= 0 || isFin) && (
        <div style={{position: 'absolute', top: 132 - (1 - show) * 260, left: 26, display: 'flex', alignItems: 'center', gap: 10, background: INK, border: '4px solid #fff', borderRadius: 18, padding: '8px 16px 8px 8px', boxShadow: '0 6px 0 rgba(0,0,0,0.3)'}}>
          <span style={{fontFamily: F1, fontSize: 24, color: INK, background: '#ffd23f', borderRadius: 11, padding: '3px 12px'}}>{isFin ? 'RONDA FINAL' : `RONDA ${rk + 1}`}</span>
          <span style={{fontFamily: F1, fontSize: 24, color: '#fff'}}>{isFin ? 'TODOS A LA VEZ' : R[rk].name}</span>
        </div>
      )}
      {/* dentro de Rusia */}
      <div style={{position: 'absolute', top: 22 - (1 - show) * 300, right: 26, width: 330, background: INK, border: '4px solid #fff', borderRadius: 22, padding: '12px 18px', boxShadow: '0 10px 0 rgba(0,0,0,0.3)'}}>
        <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
          <div style={{display: 'flex', alignItems: 'center', gap: 8}}>
            <Flag c="RU" w={40} style={{border: '2px solid #fff'}} />
            <span style={{fontFamily: F1, fontSize: 24, color: '#fff', lineHeight: 1}}>DENTRO DE<br />RUSIA{russ > 1 && !isFin ? <span style={{color: '#ee4646'}}> Nº 2</span> : null}</span>
          </div>
          <span style={{fontFamily: F1, fontSize: 64, color: '#ffd23f', lineHeight: 1}}>{nin}</span>
        </div>
        <div style={{marginTop: 10, height: 26, borderRadius: 13, background: '#3a4766', border: '2px solid #0b1328', overflow: 'hidden', position: 'relative'}}>
          <div style={{width: `${Math.min(100, shownPct)}%`, height: '100%', background: shownPct > 95 ? '#ee4646' : shownPct > 75 ? '#ff8c2e' : '#2fbf63'}} />
          <div style={{position: 'absolute', inset: 0, textAlign: 'center', fontFamily: F1, fontSize: 20, color: '#fff', lineHeight: '24px', WebkitTextStroke: `3px ${INK}`, paintOrder: 'stroke fill'} as any}>{shownPct.toFixed(1).replace('.', ',')} % LLENO</div>
        </div>
        <div style={{marginTop: 6, fontFamily: F2, fontWeight: 600, fontSize: 19, color: '#c7d2ea'}}>{pt(Math.max(0, 17098246 * (1 - shownPct / 100)))} km² libres · 1 HEX = 10.000 km²</div>
      </div>
      {/* contadores por categoría */}
      <div style={{position: 'absolute', left: 26 - (1 - show) * 800, bottom: 26, display: 'flex', gap: 10}}>
        {K.map((k) => {
          const p = 1 + 0.25 * (t - last[k] < 0.35 ? 1 - easeOut((t - last[k]) / 0.35) : 0);
          return (
            <div key={k} style={{width: 112, height: 120, background: INK, border: `5px solid ${COL[k]}`, borderRadius: 20, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', boxShadow: '0 8px 0 rgba(0,0,0,0.3)'}}>
              <div style={{fontFamily: F1, fontSize: 56, color: COL[k], lineHeight: 1, transform: `scale(${p})`}}>{n[k]}</div>
              <div style={{fontFamily: F1, fontSize: 18, color: '#fff', marginTop: 6, whiteSpace: 'nowrap'}}>{CAT[k].short}</div>
            </div>
          );
        })}
      </div>
      {/* siguen */}
      {cur && i + 1 < C.length && (
        <div style={{position: 'absolute', right: 26 + -(1 - show) * 500, bottom: 30, display: 'flex', alignItems: 'center', gap: 8, background: 'rgba(20,33,61,0.9)', border: '3px solid rgba(255,255,255,0.4)', borderRadius: 16, padding: '8px 12px'}}>
          <span style={{fontFamily: F1, fontSize: 20, color: '#c7d2ea'}}>SIGUEN</span>
          {C.slice(i + 1, i + 5).map((c) => <Flag key={c.c} c={c.c} w={52} style={{border: '2px solid #fff'}} />)}
        </div>
      )}
      {/* tarjeta del país */}
      {cur && t >= cur.td - 0.05 && (() => {
        const u = easeOut((t - cur.td) / 0.25) * (1 - lerp(t, cur.t1 - 0.05, cur.t1 + 0.15));
        const nf = !cur.fit;
        return (
          <div style={{position: 'absolute', left, bottom: 30 - (1 - u) * 60, opacity: u, width: 1470 - left - 30, background: INK, border: `5px solid ${nf ? '#ee4646' : COL[cur.st]}`, borderRadius: 24, padding: '10px 16px', display: 'flex', alignItems: 'center', gap: 14, boxShadow: '0 10px 0 rgba(0,0,0,0.3)'}}>
            <Flag c={cur.c} w={84} />
            <div style={{flex: 1, minWidth: 0}}>
              <div style={{fontFamily: F1, fontSize: cur.n.length > 22 ? 26 : 34, color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>{cur.n.toUpperCase()}</div>
              <div style={{fontFamily: F2, fontWeight: 600, fontSize: 22, color: '#c7d2ea', marginTop: 2, whiteSpace: 'nowrap'}}>{nf ? `cabe ${cur.v} · pero ya no entra` : cur.sub}</div>
            </div>
            <div style={{fontFamily: F1, fontSize: cur.v.length > 8 ? 34 : 44, color: nf ? '#fff' : txtOn(cur.st) === INK ? INK : '#fff', background: nf ? '#ee4646' : COL[cur.st], borderRadius: 16, padding: '4px 16px', transform: `scale(${popT(t, cur.td, 0.3)})`, whiteSpace: 'nowrap', border: `3px solid ${nf ? '#a51f1f' : COLD[cur.st]}`}}>{nf ? 'NO CABE' : cur.v}</div>
          </div>
        );
      })()}
    </>
  );
};

// ---------------- rótulos centrales ----------------
const Banner: React.FC<{t: number}> = ({t}) => {
  const r = R.find((x) => t >= x.t0 && t < x.t1);
  const isF = t >= FIN.t0 && t < FIN.t1;
  if (!r && !isF) return null;
  const t0 = r ? r.t0 : FIN.t0, t1 = r ? r.t1 : FIN.t1;
  const u = popT(t, t0 + 0.1, 0.4) * (1 - easeOut(lerp(t, t1 - 0.25, t1)));
  return (
    <AbsoluteFill style={{background: `rgba(8,20,48,${0.35 * clamp(u)})`}}>
      <div style={{position: 'absolute', left: 960 - 500, width: 1000, top: 400, textAlign: 'center', transform: `scale(${u})`}}>
        <div style={{display: 'inline-block', background: '#fff', border: `7px solid ${INK}`, borderRadius: 30, padding: '18px 50px', boxShadow: '0 12px 0 rgba(0,0,0,0.4)'}}>
          <div style={{fontFamily: F1, fontSize: 38, color: '#1a6aa8'}}>{r ? `RONDA ${r.k + 1}` : 'RONDA FINAL'}</div>
          <div style={{fontFamily: F1, fontSize: 78, color: INK, lineHeight: 1.05, maxWidth: 900}}>{r ? r.name : 'TODOS A LA VEZ'}</div>
          {!r && <div style={{fontFamily: F1, fontSize: 34, color: '#ee4646', marginTop: 6}}>DEL MÁS PEQUEÑO AL MÁS GRANDE</div>}
        </div>
      </div>
    </AbsoluteFill>
  );
};
const NoCabe: React.FC<{t: number}> = ({t}) => {
  const i = curIdx(t); let c: any = i >= 0 && t < FIN.t0 ? C[i] : null;
  if (!(c && !c.fit)) c = null;
  if (!c && FIN.es && t >= FIN.es.td && t < FIN.es.t1) c = {...FIN.es, n: 'España', fin: true};
  if (!c || t < c.td) return null;
  const u = popT(t, c.td, 0.35) * (1 - lerp(t, c.t1 - 0.3, c.t1));
  const name = (c.n || '').toUpperCase();
  return (
    <div style={{position: 'absolute', left: 960 - 450, width: 900, top: 640, textAlign: 'center', transform: `scale(${clamp(u, 0, 1.3)}) rotate(-3deg)`, opacity: clamp(u * 3)}}>
      <div style={{display: 'inline-block', background: '#fff', border: `7px solid ${INK}`, borderRadius: 26, padding: '12px 36px', boxShadow: '0 12px 0 rgba(0,0,0,0.4)'}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 16, justifyContent: 'center'}}>
          <Flag c={c.c} w={80} />
          <span style={{fontFamily: F1, fontSize: name.length > 9 ? 56 : 70, color: '#ee4646', lineHeight: 1, whiteSpace: 'nowrap'}}>{name} NO CABE</span>
        </div>
        <div style={{fontFamily: F1, fontSize: 34, color: INK, marginTop: 6}}>SOLO QUEDA UN {String(c.freep).replace('.', ',')} % LIBRE</div>
      </div>
    </div>
  );
};
const BigNum: React.FC<{t: number}> = ({t}) => {
  const i = curIdx(t); if (i < 0) return null; const c = C[i];
  if (!c.big || t < c.td + 0.25) return null;
  const t0 = c.td + 0.25, t1 = Math.min(c.t1 - 0.1, t0 + 2.8); if (t > t1 + 0.25) return null;
  const u = popT(t, t0, 0.4) * (1 - lerp(t, t1, t1 + 0.25));
  const sh = t - t0 < 0.3 ? Math.sin((t - t0) * 90) * 10 * (1 - (t - t0) / 0.3) : 0;
  return (
    <div style={{position: 'absolute', left: 960 - 450, width: 900, top: 300, display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `translateX(${sh}px) scale(${clamp(u, 0, 1.2)}) rotate(-4deg)`, opacity: clamp(u * 3)}}>
      <div style={{fontFamily: F1, fontSize: 150, lineHeight: 1, color: '#ffd23f', WebkitTextStroke: '10px #0b1328', paintOrder: 'stroke fill', textShadow: '0 12px 0 rgba(0,0,0,0.45)'} as any}>{c.big[0]}</div>
      <div style={{marginTop: 6, fontFamily: F1, fontSize: 56, color: '#fff', background: '#9b5de5', border: '5px solid #0b1328', borderRadius: 18, padding: '2px 30px', boxShadow: '0 8px 0 rgba(0,0,0,0.35)'}}>{c.big[1]}</div>
    </div>
  );
};
const Bubble: React.FC<{t: number}> = ({t}) => {
  const tk = talkAt(t).find((x) => x.who !== 'NARR'); if (!tk) return null;
  const [cx, cy, s] = cam(t);
  let ax: number, ay: number, fr = 60;
  if (tk.who === 'RU') { ax = 4520; ay = 300; fr = 56; }
  else if (tk.id === 'S_ESF') { ax = FIN.es.tx; ay = FIN.es.ty; }
  else { const c = C.find((x) => x.c === tk.who); if (!c) return null; ax = c.tx; ay = c.ty; }
  const sx = W / 2 + (ax - cx) * s, sy = SY + (ay - cy) * s;
  const words = tk.text.split(' ');
  const shown = Math.ceil(words.length * clamp((t - tk.t0) / ((tk.t1 - tk.t0) * 0.85) + 0.05));
  const u = popT(t, tk.t0, 0.3) * (1 - lerp(t, tk.t1, tk.t1 + 0.2));
  const bw = 540; const right = sx + fr + 40 + bw < 1880;
  const bx = right ? sx + fr + 20 : sx - fr - 20 - bw; const by = clamp(sy - fr - 190, 150, 560);
  return (
    <div style={{position: 'absolute', left: clamp(bx, 20, 1900 - bw), top: by, width: bw, transform: `scale(${clamp(u)})`, transformOrigin: right ? 'left bottom' : 'right bottom'}}>
      <div style={{background: '#fff', border: `5px solid ${INK}`, borderRadius: 28, padding: '16px 22px', boxShadow: '0 8px 0 rgba(0,0,0,0.3)', fontFamily: F2, fontWeight: 700, fontSize: 33, lineHeight: 1.18, color: INK}}>
        <span>{words.slice(0, shown).join(' ')}</span><span style={{opacity: 0}}> {words.slice(shown).join(' ')}</span>
      </div>
      <svg width="60" height="40" style={{position: 'absolute', bottom: -34, [right ? 'left' : 'right']: 30} as any}><path d={right ? 'M0 0 L18 36 L40 0 Z' : 'M20 0 L42 36 L60 0 Z'} fill="#fff" stroke={INK} strokeWidth="5" /></svg>
    </div>
  );
};

// ---------------- intro ----------------
const FaceSvg: React.FC<{size: number; mood: Mood; t: number}> = ({size, mood, t}) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current; if (!c) return; const x = c.getContext('2d')!; x.clearRect(0, 0, size, size); drawFace(x, size / 2, size * 0.52, size * 0.3, mood, 0, t, size + mood.length); }, [t, size, mood]);
  return <canvas ref={ref} width={size} height={size} style={{position: 'absolute', left: 0, top: 0}} />;
};
const Intro: React.FC<{t: number}> = ({t}) => {
  if (t > D.intro_end + 0.4) return null;
  const cfg = D.cfg;
  const tOut = easeOut(lerp(t, D.hex_t - 0.3, D.hex_t + 0.2));
  const info = popT(t, D.hex_t, 0.4) * (1 - easeOut(lerp(t, D.intro_end - 0.2, D.intro_end + 0.3)));
  const legOut = 1 - easeOut(lerp(t, D.ask_t - 0.2, D.ask_t + 0.2));
  const ask = popT(t, D.ask_t + 0.1, 0.4) * (1 - easeOut(lerp(t, D.intro_end - 0.2, D.intro_end + 0.3)));
  return (
    <AbsoluteFill>
      {tOut < 1 && (
        <AbsoluteFill style={{opacity: 1 - tOut, background: 'radial-gradient(ellipse at center, rgba(10,30,70,0.25), rgba(10,25,60,0.7))'}}>
          <div style={{position: 'absolute', top: 60, width: '100%', display: 'flex', justifyContent: 'center', gap: 38}}>
            {cfg.balls.map((c: string, k: number) => {
              const u = popT(t, 0.15 + k * 0.12, 0.4); const bob = Math.sin(t * 5 + k) * 8;
              return (
                <div key={c} style={{position: 'relative', transform: `translateY(${bob}px) scale(${u})`}}>
                  <Flag c={c} w={140} round style={{border: `6px solid ${INK}`, boxShadow: '0 10px 0 rgba(0,0,0,0.35)'}} />
                  <FaceSvg size={140} mood={cfg.ballMoods[k]} t={t} />
                </div>
              );
            })}
          </div>
          <div style={{position: 'absolute', top: 300, width: '100%', textAlign: 'center', transform: `scale(${popT(t, 0.3, 0.45)})`}}>
            <div style={{fontFamily: F1, fontSize: 104, color: '#fff', textShadow: `6px 6px 0 ${INK}`, WebkitTextStroke: `3px ${INK}`}}>{cfg.t1}</div>
            <div style={{fontFamily: F1, fontSize: 150, color: '#ffd23f', lineHeight: 1, textShadow: `8px 8px 0 ${INK}`, WebkitTextStroke: `5px #c8102e`}}>{cfg.t2}</div>
            <div style={{display: 'inline-flex', alignItems: 'center', gap: 14, marginTop: 22, fontFamily: F1, fontSize: 42, color: '#fff', background: INK, borderRadius: 18, padding: '8px 26px', border: '4px solid #fff'}}><Flag c="RU" w={56} style={{border: '2px solid #fff'}} />RUSIA · {cfg.badge}</div>
          </div>
        </AbsoluteFill>
      )}
      {info > 0 && (
        <div style={{position: 'absolute', top: 40, width: '100%', textAlign: 'center', transform: `scale(${clamp(info, 0, 1.2)})`}}>
          <div style={{display: 'inline-block', background: '#fff', border: `6px solid ${INK}`, borderRadius: 26, padding: '12px 34px', boxShadow: '0 10px 0 rgba(0,0,0,0.35)'}}>
            <div style={{display: 'flex', alignItems: 'center', gap: 14, justifyContent: 'center', fontFamily: F1, fontSize: 52, color: INK}}><Flag c="RU" w={66} />RUSIA · 17.098.246 km²</div>
            <div style={{fontFamily: F1, fontSize: 30, color: '#2fa35a'}}>1 HEXÁGONO = 10.000 km² · 1.710 HEXÁGONOS</div>
          </div>
        </div>
      )}
      <div style={{position: 'absolute', bottom: 60, width: '100%', display: 'flex', justifyContent: 'center', gap: 14, opacity: legOut}}>
        {D.cfg.cats.map((k: any, j: number) => (
          <div key={k.k} style={{transform: `scale(${popT(t, D.leg[j] ?? 99, 0.35)})`, fontFamily: F1, fontSize: 34, color: txtOn(k.k), background: k.col, border: `5px solid ${INK}`, borderRadius: 20, padding: '8px 20px', boxShadow: '0 8px 0 rgba(0,0,0,0.35)', whiteSpace: 'nowrap'}}>{k.label}</div>
        ))}
      </div>
      {ask > 0 && (
        <div style={{position: 'absolute', bottom: 70, width: '100%', textAlign: 'center', transform: `scale(${clamp(ask, 0, 1.2)}) rotate(-2deg)`}}>
          <div style={{display: 'inline-block', background: '#ffd23f', border: `6px solid ${INK}`, borderRadius: 26, padding: '14px 40px', boxShadow: '0 10px 0 rgba(0,0,0,0.35)'}}>
            <div style={{fontFamily: F1, fontSize: 64, color: INK}}>¿CUÁNTOS PAÍSES CABEN A LA VEZ?</div>
            <div style={{fontFamily: F1, fontSize: 32, color: INK}}>DEJA TU NÚMERO EN LOS COMENTARIOS · AL FINAL LO COMPROBAMOS</div>
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};

// ---------------- respuesta + cierre ----------------
const Answer: React.FC<{t: number}> = ({t}) => {
  if (t < FIN.ans) return null;
  const u = popT(t, FIN.ans, 0.45);
  const q = popT(t, D.out0 + 0.1, 0.4);
  return (
    <AbsoluteFill style={{background: `rgba(8,20,48,${0.45 * clamp(u)})`}}>
      <div style={{position: 'absolute', left: 960 - 520, width: 1040, top: 260, textAlign: 'center', transform: `scale(${u})`}}>
        <div style={{display: 'inline-block', background: '#fff', border: `8px solid ${INK}`, borderRadius: 36, padding: '22px 60px', boxShadow: '0 14px 0 rgba(0,0,0,0.4)'}}>
          <div style={{fontFamily: F1, fontSize: 42, color: '#1a6aa8'}}>LA RESPUESTA</div>
          <div style={{fontFamily: F1, fontSize: 190, color: '#2fbf63', lineHeight: 1, WebkitTextStroke: `6px ${INK}`, paintOrder: 'stroke fill', textShadow: `0 10px 0 ${INK}`} as any}>{FIN.n} PAÍSES</div>
          <div style={{display: 'flex', alignItems: 'center', gap: 14, justifyContent: 'center', fontFamily: F1, fontSize: 50, color: INK, marginTop: 8}}>CABEN A LA VEZ DENTRO DE RUSIA <Flag c="RU" w={70} /></div>
        </div>
      </div>
      {t >= D.out0 && (
        <div style={{position: 'absolute', top: 820, width: '100%', textAlign: 'center', transform: `scale(${q}) rotate(${Math.sin(t * 6) * 1.5}deg)`}}>
          <span style={{fontFamily: F1, fontSize: 62, color: INK, background: '#ffd23f', border: `6px solid ${INK}`, borderRadius: 30, padding: '14px 40px', boxShadow: '0 10px 0 rgba(0,0,0,0.35)'}}>{D.cfg.ask}</span>
        </div>
      )}
    </AbsoluteFill>
  );
};

export const HexRus: React.FC = () => {
  const f = useCurrentFrame(); const t = f / 30;
  const [, force] = useState(0);
  useLayoutEffect(() => { if (!READY) { const id = setInterval(() => { if (READY) { force((x) => x + 1); clearInterval(id); } }, 50); return () => clearInterval(id); } }, []);
  return (
    <AbsoluteFill style={{background: '#0d3f73', overflow: 'hidden'}}>
      <MapCanvas t={t} f={f} />
      <Intro t={t} />
      <HUD t={t} />
      <Banner t={t} />
      <NoCabe t={t} />
      <BigNum t={t} />
      <Bubble t={t} />
      <Answer t={t} />
    </AbsoluteFill>
  );
};

// ================= MINIATURAS (2560x1440) =================
const TBall: React.FC<{c: string; size: number; mood: Mood; ring?: string}> = ({c, size, mood, ring = '#fff'}) => (
  <div style={{position: 'relative', width: size, height: size}}>
    <Flag c={c} w={size} round style={{border: `${size * 0.06}px solid ${INK}`, boxShadow: `0 0 0 ${size * 0.04}px ${ring}, 0 ${size * 0.08}px 0 rgba(0,0,0,0.45)`}} />
    <FaceSvg size={size} mood={mood} t={0.6} />
  </div>
);
const Big: React.FC<{children: any; size: number; color?: string; stroke?: string}> = ({children, size, color = '#fff', stroke = INK}) => (
  <div style={{fontFamily: F1, fontSize: size, color, lineHeight: 0.95, WebkitTextStroke: `${size * 0.075}px ${stroke}`, paintOrder: 'stroke fill', textShadow: `0 ${size * 0.08}px 0 ${stroke}`, whiteSpace: 'nowrap'} as any}>{children}</div>
);
export const RusThumb: React.FC<{n: number}> = ({n}) => {
  const tt = n === 1 ? C.find((c) => c.c === 'CA').td + 0.4 : FIN.ans - 0.25;
  const [, force] = useState(0);
  useLayoutEffect(() => { if (!READY) { const id = setInterval(() => { if (READY) { force((x) => x + 1); clearInterval(id); } }, 50); return () => clearInterval(id); } }, []);
  return (
    <AbsoluteFill style={{background: '#0d3f73', overflow: 'hidden'}}>
      <div style={{position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, transform: `scale(${4 / 3})`, transformOrigin: '0 0'}}>
        <div style={{position: 'absolute', inset: 0, transform: 'scale(1.18) translate(-40px, 40px)', transformOrigin: '50% 50%'}}><MapCanvas t={tt} f={Math.round(tt * 30)} /></div>
        <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(8,20,48,0.75) 0%, rgba(8,20,48,0) 34%, rgba(8,20,48,0) 70%, rgba(8,20,48,0.6) 100%)'}} />
        {n === 0 && (<>
          <div style={{position: 'absolute', top: 40, width: '100%', textAlign: 'center'}}><Big size={120}>¿CUÁNTOS PAÍSES</Big><Big size={120} color="#ffd23f">CABEN EN RUSIA?</Big></div>
          <div style={{position: 'absolute', left: 60, bottom: 50, transform: 'rotate(-5deg)'}}><Big size={260} color="#2fbf63">¿?</Big></div>
          <div style={{position: 'absolute', right: 70, bottom: 60, display: 'flex', alignItems: 'center', gap: 20}}>
            <TBall c="ES" size={210} mood="sad" ring="#ee4646" />
            <div style={{fontFamily: F1, fontSize: 64, color: '#fff', background: '#ee4646', border: `7px solid ${INK}`, borderRadius: 22, padding: '6px 26px', transform: 'rotate(4deg)'}}>NO CABE</div>
          </div>
        </>)}
        {n === 1 && (<>
          <div style={{position: 'absolute', top: 40, width: '100%', textAlign: 'center'}}><Big size={130}>¿TU PAÍS CABE</Big><Big size={130} color="#ffd23f">EN RUSIA?</Big></div>
          <div style={{position: 'absolute', left: 70, bottom: 60, display: 'flex', alignItems: 'center', gap: 20}}>
            <TBall c="US" size={190} mood="happy" ring="#2fbf63" /><Big size={110} color="#2fbf63">×1,8</Big>
          </div>
          <div style={{position: 'absolute', right: 70, bottom: 60, display: 'flex', alignItems: 'center', gap: 20}}>
            <div style={{fontFamily: F1, fontSize: 70, color: '#fff', background: '#ee4646', border: `7px solid ${INK}`, borderRadius: 22, padding: '6px 26px', transform: 'rotate(-4deg)'}}>NO CABE</div>
            <TBall c="CA" size={190} mood="angry" ring="#ee4646" />
          </div>
        </>)}
        {n === 2 && (<>
          <div style={{position: 'absolute', top: 60, width: '100%', textAlign: 'center'}}><Big size={110}>¿CUÁNTAS VECES CABE EL VATICANO?</Big></div>
          <div style={{position: 'absolute', top: 360, width: '100%', textAlign: 'center', transform: 'rotate(-4deg)'}}><Big size={250} color="#ffd23f">38.859.650</Big></div>
          <div style={{position: 'absolute', left: 80, bottom: 60}}><TBall c="VA" size={220} mood="happy" ring="#9b5de5" /></div>
          <div style={{position: 'absolute', right: 80, bottom: 70}}><TBall c="RU" size={220} mood="curious" ring="#ffd23f" /></div>
        </>)}
      </div>
    </AbsoluteFill>
  );
};
