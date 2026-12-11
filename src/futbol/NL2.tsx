// Battle royale de selecciones v5 — mapa estilo El Mapa Curioso + partidos coreografiados
import React, {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {AbsoluteFill, Img, Sequence, staticFile, useCurrentFrame, delayRender, continueRender} from 'remotion';
import raw from './nl2.json';
import G0 from '../mcd/geo.json';
import {drawFace} from '../mcd/McMap';

const D = raw as any;
const G = G0 as Record<string, {d: string; dm: string; bb: number[]; bm: number[]; c: number[]; r: number}>;
const FPS = 30, W = 1920, H = 1080;
const F1 = 'Lilita, sans-serif', F2 = 'Fredoka, sans-serif';
const ANTON = F1, INTER = F2;
const TEAMS: Record<string, {n: string; c: string; f: string}> = D.teams;
const nm = (c: string) => (TEAMS[c] ? TEAMS[c].n : c);
const fu = (c: string) => staticFile(`futbol/flags/${TEAMS[c] ? TEAMS[c].f : c.toLowerCase()}.svg`);
const col = (c: string) => (TEAMS[c] ? TEAMS[c].c : '#888');
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const outBack = (u: number) => {u = clamp(u); const c1 = 1.7, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);};
const ease = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const easeOut = (u: number) => 1 - Math.pow(1 - clamp(u), 3);
const stroke = (w: number, c = '#14213d'): React.CSSProperties => ({WebkitTextStroke: `${w}px ${c}`, paintOrder: 'stroke fill' as any});
const hex = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a: string, b: string, u: number) => {const A = hex(a), B = hex(b); return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * clamp(u))).join(',') + ')';};
const dark = (h: string, k = 0.45) => mix(h, '#000000', k);
const YEL = '#ffd23f', INK = '#14213d';
const PANEL: React.CSSProperties = {background: INK, border: '4px solid #fff', borderRadius: 22, boxShadow: '0 10px 0 rgba(0,0,0,0.3)'};

// ---------------- recursos ----------------
const PATHS: Record<string, Path2D> = {};
const FLAG: Record<string, HTMLCanvasElement> = {};
let READY = false;
if (typeof window !== 'undefined') {
  const h = delayRender('br7-assets', {timeoutInMilliseconds: 120000});
  for (const k of Object.keys(G)) PATHS[k] = new Path2D(G[k].d);
  const fonts = [
    new FontFace('Lilita', `url(${staticFile('lilita.woff2')})`).load(),
    new FontFace('Lilita', `url(${staticFile('lilita-ext.woff2')})`, {unicodeRange: 'U+0100-024F'}).load(),
    new FontFace('Fredoka', `url(${staticFile('fredoka600.woff2')})`, {weight: '600'}).load(),
    new FontFace('Fredoka', `url(${staticFile('fredoka700.woff2')})`, {weight: '700'}).load(),
  ].map(p => p.then(f => {(document as any).fonts.add(f);}).catch(() => null));
  const imgs = Object.keys(TEAMS).map(c => new Promise<void>(res => {
    const im = new Image();
    im.onload = () => {const cv = document.createElement('canvas'); cv.width = 480; cv.height = 360; cv.getContext('2d')!.drawImage(im, 0, 0, 480, 360); FLAG[c] = cv; res();};
    im.onerror = () => res();
    im.src = fu(c);
  }));
  Promise.all([...fonts, ...imgs]).then(() => {READY = true; continueRender(h);});
}
function drawFlagCover(ctx: CanvasRenderingContext2D, fl: HTMLCanvasElement, x0: number, y0: number, x1: number, y1: number) {
  const w = x1 - x0, h = y1 - y0; const A = Math.max(4 / 3 / 2, Math.min(4 / 3 * 2, w / h));
  let dw = w, dh = w / A;
  if (dh < h) {dh = h; dw = h * A;}
  ctx.drawImage(fl, x0 + (w - dw) / 2, y0 + (h - dh) / 2, dw, dh);
}

const Flag: React.FC<{c: string; size: number; border?: number; style?: React.CSSProperties}> = ({c, size, border = 4, style}) => (
  <div style={{width: size, height: size, borderRadius: '50%', overflow: 'hidden', border: `${border}px solid white`, boxShadow: '0 5px 0 rgba(0,0,0,.3)', flexShrink: 0, background: '#222', ...style}}>
    <Img src={fu(c)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
  </div>
);
const Trophy: React.FC<{size: number}> = ({size}) => (
  <svg width={size} height={size} viewBox="0 0 100 100" style={{filter: 'drop-shadow(0 8px 22px rgba(255,200,0,.65))'}}>
    <defs><linearGradient id="tg" x1="0" x2="1"><stop offset="0" stopColor="#ffe27a" /><stop offset=".5" stopColor="#f5b800" /><stop offset="1" stopColor="#c98a00" /></linearGradient></defs>
    <path d="M28 10 H72 V30 C72 50 62 60 50 62 C38 60 28 50 28 30 Z" fill="url(#tg)" />
    <path d="M28 16 H14 C14 34 22 40 30 41" fill="none" stroke="#f5b800" strokeWidth="5" />
    <path d="M72 16 H86 C86 34 78 40 70 41" fill="none" stroke="#f5b800" strokeWidth="5" />
    <rect x="45" y="61" width="10" height="14" fill="#d99c00" /><rect x="32" y="75" width="36" height="9" rx="2" fill="url(#tg)" /><rect x="26" y="84" width="48" height="9" rx="2" fill="#7a4d00" />
  </svg>
);

// ======================= SUBTÍTULOS =======================
const Captions: React.FC<{t: number}> = ({t}) => {
  const nc = (D.cap as any[]).find(c => t >= c.t && t <= c.t + c.d);
  if (!nc) return null;
  const words: string[] = nc.txt.split(' ');
  const prog = ((t - nc.t) / (nc.d * 0.88)) * words.length;
  const k = Math.min(words.length, Math.floor(prog) + 1);
  return <div style={{position: 'absolute', bottom: 50, left: 170, right: 170, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', columnGap: 14,
    fontFamily: F1, fontSize: 56, lineHeight: 1.12, ...stroke(12), textShadow: '0 6px 0 rgba(0,0,0,.35)'}}>
    {words.slice(0, k).map((w, i) => <span key={i} style={{display: 'inline-block', color: i === k - 1 ? YEL : 'white',
      transform: i === k - 1 ? `scale(${1 + 0.1 * clamp(1 - (prog - i))})` : undefined}}>{w}</span>)}
  </div>;
};

// ======================= MAPA =======================
type Ch = {t: number; w: string; from: string; ox: number; oy: number};
const KEYS = Object.keys(G);
const CH: Record<string, Ch[]> = {};
(() => {
  const own: Record<string, string> = {...D.own0};
  for (const k of KEYS) CH[k] = [];
  (D.events as any[]).forEach(e => {
    // origen de la onda: el territorio del ganador más cercano a cada país
    const mine = KEYS.filter(k => own[k] === e.w);
    KEYS.forEach(k => {
      if (own[k] !== e.l) return;
      let best = mine[0], bd = 1e18;
      for (const q of mine) {const d = (G[q].c[0] - G[k].c[0]) ** 2 + (G[q].c[1] - G[k].c[1]) ** 2; if (d < bd) {bd = d; best = q;}}
      const o = best ? G[best].c : G[k].c;
      const d = Math.sqrt(bd);
      CH[k].push({t: e.t + Math.min(0.45, d / 9000), w: e.w, from: e.l, ox: o[0], oy: o[1]}); own[k] = e.w;
    });
  });
})();
const ownerAt = (k: string, t: number) => {let o = D.own0[k], c: Ch | null = null; for (const x of CH[k]) {if (x.t <= t) {o = x.w; c = x;} else break;} return {o, c};};
const NT = Object.keys(TEAMS).length;
const aliveAt = (t: number) => (D.nAlive0 || NT) - (D.events as any[]).filter(e => e.t <= t).length;
const CAMK = D.cam as any[];
const camAt = (t: number) => {
  if (t <= CAMK[0].t) return CAMK[0];
  for (let i = 0; i < CAMK.length - 1; i++) {
    const a = CAMK[i], b = CAMK[i + 1];
    if (t >= a.t && t <= b.t) {
      const dur = Math.max(0.001, b.lin ? b.t - a.t : Math.min(1.2, b.t - a.t)); const u = b.lin ? clamp((t - a.t) / dur) : ease(clamp((t - (b.t - dur)) / dur));
      const z = Math.exp(Math.log(a.s) + (Math.log(b.s) - Math.log(a.s)) * u);
      return {x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, s: z};
    }
  }
  return CAMK[CAMK.length - 1];
};
const homeOf = (c: string) => (G[c] ? c : null);

const MapCanvas: React.FC<{t: number}> = ({t}) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const cv = ref.current; if (!cv || !READY) return;
    const ctx = cv.getContext('2d')!;
    const {x: cx, y: cy, s} = camAt(t);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const g = ctx.createRadialGradient(W / 2, H * 0.45, 100, W / 2, H / 2, 1250);
    g.addColorStop(0, '#2a8fd0'); g.addColorStop(0.6, '#1a6aa8'); g.addColorStop(1, '#0d3f73');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.setTransform(s, 0, 0, s, W / 2 - cx * s, H / 2 - cy * s);
    // césped segado sobre el océano + líneas de campo
    for (let x = -50, q = 0; x <= 5550; x += 300, q++) if (q % 2) {ctx.fillStyle = 'rgba(255,255,255,0.045)'; ctx.fillRect(x, -60, 300, 2820);}
    ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 6 / Math.max(0.5, s);
    ctx.strokeRect(60, 60, 5380, 2580);
    ctx.beginPath(); ctx.moveTo(2750, 60); ctx.lineTo(2750, 2640); ctx.stroke();
    ctx.beginPath(); ctx.arc(2750, 1350, 430, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(2750, 1350, 18, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fill();
    ctx.strokeRect(60, 750, 620, 1200); ctx.strokeRect(5440 - 620, 750, 620, 1200);
    ctx.strokeRect(60, 1050, 220, 600); ctx.strokeRect(5440 - 220, 1050, 220, 600);
    ctx.beginPath(); ctx.arc(680, 1350, 260, -0.95, 0.95); ctx.stroke(); ctx.beginPath(); ctx.arc(4820, 1350, 260, Math.PI - 0.95, Math.PI + 0.95); ctx.stroke();
    for (const [qx, qy, a0] of [[60, 60, 0], [5440, 60, Math.PI / 2], [5440, 2640, Math.PI], [60, 2640, -Math.PI / 2]] as number[][]) {ctx.beginPath(); ctx.arc(qx, qy, 70, a0, a0 + Math.PI / 2); ctx.stroke();}
    // sombra de la tierra
    ctx.save(); ctx.translate(2 / s, 4 / s); ctx.fillStyle = 'rgba(0,20,50,0.35)';
    for (const k of KEYS) ctx.fill(PATHS[k]);
    ctx.restore();
    // vista visible (para no dibujar lo que no se ve)
    const vx0 = cx - W / 2 / s, vx1 = cx + W / 2 / s, vy0 = cy - H / 2 / s, vy1 = cy + H / 2 / s;
    const flashes: string[] = [];
    for (const k of KEYS) {
      const bb = G[k].bb; if (bb[2] < vx0 || bb[0] > vx1 || bb[3] < vy0 || bb[1] > vy1) continue;
      const {o, c} = ownerAt(k, t); const p = PATHS[k];
      const u = c ? (t - c.t) / 0.5 : 9;
      const paint = (code: string) => {const fl = code ? FLAG[code] : null; if (fl) drawFlagCover(ctx, fl, bb[0], bb[1], bb[2], bb[3]); else {ctx.fillStyle = code ? col(code) : '#c9ced6'; ctx.fillRect(bb[0], bb[1], bb[2] - bb[0], bb[3] - bb[1]);}};
      ctx.save(); ctx.clip(p);
      if (u < 1 && c) {
        paint(c.from);
        const R = Math.hypot(Math.max(Math.abs(c.ox - bb[0]), Math.abs(bb[2] - c.ox)), Math.max(Math.abs(c.oy - bb[1]), Math.abs(bb[3] - c.oy))) * easeOut(u) * 1.02;
        ctx.beginPath(); ctx.arc(c.ox, c.oy, Math.max(0.01, R), 0, Math.PI * 2); ctx.clip();
        paint(o);
        flashes.push(k);
      } else paint(o);
      ctx.restore();
    }
    ctx.lineWidth = Math.max(0.35, 1.1 / s); ctx.strokeStyle = 'rgba(20,33,61,0.6)'; ctx.lineJoin = 'round';
    for (const k of KEYS) ctx.stroke(PATHS[k]);
    for (const k of flashes) {const {c} = ownerAt(k, t); const u = c ? (t - c.t) / 0.5 : 1; ctx.globalAlpha = clamp(1 - u); ctx.lineWidth = 3.5 / s; ctx.strokeStyle = '#fff'; ctx.stroke(PATHS[k]); ctx.globalAlpha = 1;}
    // duelos: borde blanco grueso, caras y etiquetas
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const toS = (x: number, y: number) => [W / 2 + (x - cx) * s, H / 2 + (y - cy) * s];
    for (const du of D.duels as any[]) {
      if (t < du.t0 || t > du.t1) continue;
      const a = clamp(Math.min((t - du.t0) / 0.25, (du.t1 - t) / 0.25));
      [du.A, du.B].forEach((c: string, j: number) => {
        const hk = homeOf(c); if (!hk) return;
        ctx.save(); ctx.setTransform(s, 0, 0, s, W / 2 - cx * s, H / 2 - cy * s);
        ctx.globalAlpha = a; ctx.lineWidth = 4 / s; ctx.strokeStyle = '#fff'; ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 14; ctx.stroke(PATHS[hk]); ctx.restore();
        const [sx, sy] = toS(G[hk].c[0], G[hk].c[1]);
        const pop = outBack((t - du.t0 - 0.1 * j) / 0.35); if (pop <= 0) return;
        const r = clamp(G[hk].r * s * 0.55, 40, 92) * pop; if (r < 9) return;
        let mood: any = 'angry';
        if (du.res && t >= du.res) mood = c === du.win ? 'happy' : 'sad';
        ctx.save(); ctx.globalAlpha = a;
        // bola con la bandera
        ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowOffsetY = 7; ctx.shadowBlur = 0; ctx.fillStyle = '#fff'; ctx.fill(); ctx.shadowColor = 'transparent';
        ctx.save(); ctx.beginPath(); ctx.arc(sx, sy, Math.max(1, r - 5), 0, Math.PI * 2); ctx.clip(); const fl = FLAG[c]; if (fl) ctx.drawImage(fl, sx - (r - 5) * 1.33, sy - (r - 5), (r - 5) * 2.66, (r - 5) * 2); ctx.restore();
        drawFace(ctx, sx, sy + r * 0.05, r * 0.62, mood, 0, t, j * 7 + 3);
        // etiqueta
        ctx.font = `${Math.round(30 * pop)}px Lilita`; const txt = nm(c).toUpperCase(); const tw = ctx.measureText(txt).width;
        const ly = sy + r + 30; ctx.fillStyle = INK; ctx.beginPath(); (ctx as any).roundRect(sx - tw / 2 - 16, ly - 26, tw + 32, 44, 14); ctx.fill();
        ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke(); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(txt, sx, ly + 7);
        ctx.restore();
      });
    }
  }, [t]);
  return <canvas ref={ref} width={W} height={H} style={{position: 'absolute', left: 0, top: 0}} />;
};

const MapScene: React.FC<{t0: number}> = ({t0}) => {
  const f = useCurrentFrame(); const t = t0 + f / FPS;
  const nAlive = aliveAt(t);
  const lastE = (D.events as any[]).filter(e => e.t <= t).pop();
  const bump = lastE ? 1 + 0.16 * clamp(1 - (t - lastE.t) / 0.15) : 1;
  const tick = (D.tick as number[][]).find(w => t >= w[0] && t <= w[1] + 1.2);
  const cards = (D.cards as any[]).filter(c => t >= c.t && t < c.t + c.d);
  const big = cards.some(c => c.kind === 'grid' || c.kind === 'top16' || c.kind === 'champ' || c.kind === 'title' || c.kind === 'talk' || c.kind === 'mres' || c.kind === 'mnews' || c.kind === 'mtable');
  const beams = [0, 1].map(s => {const ang = (s ? -1 : 1) * (18 + 10 * Math.sin(t * 0.6 + s * 2));
    return <div key={'bm' + s} style={{position: 'absolute', top: -120, [s ? 'right' : 'left']: 80, width: 260, height: 1500, transformOrigin: '50% 0', transform: `rotate(${ang}deg)`,
      background: 'linear-gradient(180deg, rgba(255,250,220,.22) 0%, rgba(255,250,220,0) 85%)', filter: 'blur(6px)'}} />;});
  const crowd = <svg width={1920} height={90} style={{position: 'absolute', left: 0, bottom: 0}}>
    {Array.from({length: 74}).map((_, i) => {const x = i * 26 + (i % 2) * 9, hb = Math.abs(Math.sin(t * 3 + i * 1.7)) * (lastE && t - lastE.t < 0.8 ? 9 : 2);
      return <g key={i}><circle cx={x} cy={58 - hb + (i % 3) * 6} r={13} fill="#0c1a33" /><rect x={x - 15} y={66 - hb + (i % 3) * 6} width={30} height={40} rx={10} fill="#0c1a33" />
        {(i * 7 + Math.floor(t * 4)) % 23 === 0 && <circle cx={x + 6} cy={46 - hb} r={4} fill="#fff" opacity={0.9} />}</g>;})}</svg>;
  return <AbsoluteFill style={{background: '#1a6aa8', overflow: 'hidden'}}>
    <MapCanvas t={t} />
    {beams}{crowd}
    {!big && !D.liga && <div style={{position: 'absolute', left: 36, top: 32, ...PANEL, padding: '10px 26px 12px', textAlign: 'center'}}>
      <div style={{fontFamily: F1, fontSize: 78, color: '#fff', lineHeight: 1, transform: `scale(${bump})`}}>{nAlive}</div>
      <div style={{fontFamily: F2, fontWeight: 700, fontSize: 20, color: YEL, letterSpacing: 2}}>SELECCIONES VIVAS</div>
    </div>}
    {tick && !big && <div style={{position: 'absolute', right: 30, top: 150, width: 500, display: 'flex', flexDirection: 'column', gap: 10}}>
      {(D.events as any[]).filter(e => e.show && e.t <= t && e.t >= tick[0] - 0.01).slice(-6).reverse().map((e, i) => {
        const u = clamp((t - e.t) / 0.16);
        return <div key={e.t + e.l} style={{display: 'flex', alignItems: 'center', gap: 12, background: i === 0 ? YEL : INK, border: '3px solid #fff', borderRadius: 18, padding: '7px 14px', boxShadow: '0 6px 0 rgba(0,0,0,.28)', transform: `translateX(${(1 - u) * 540}px)`, opacity: 1 - i * 0.12}}>
          <Flag c={e.w} size={44} border={2} />
          <div style={{fontFamily: F1, fontSize: 26, color: i === 0 ? INK : '#fff', flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>{nm(e.w)}</div>
          <div style={{fontFamily: F1, fontSize: 32, color: i === 0 ? INK : YEL}}>{e.sw}-{e.sl}{e.p ? 'p' : ''}</div>
          <div style={{fontFamily: F2, fontWeight: 700, fontSize: 22, color: i === 0 ? '#7a1020' : '#ff8a8a', flex: 1, textAlign: 'right', textDecoration: 'line-through', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>{nm(e.l)}</div>
          <Flag c={e.l} size={44} border={2} style={{filter: 'grayscale(1)'}} />
        </div>;
      })}
    </div>}
    {cards.map((c, i) => D.liga && ['mres', 'mnews', 'mtable', 'trip'].includes(c.kind) ? <LigaMap key={i} c={c} t={t} /> : D.liga && c.kind === 'talk' ? <TalkCard key={i} c={c} t={t} /> : D.liga && ['drop', 'title', 'team'].includes(c.kind) ? <LigaCard key={i} c={c} t={t} /> : <MapCard key={i} c={c} t={t} />)}
  </AbsoluteFill>;
};

const toSAt = (t: number) => {const {x: cx, y: cy, s} = camAt(t); return (x: number, y: number) => [W / 2 + (x - cx) * s, H / 2 + (y - cy) * s];};
const LigaCard: React.FC<{c: any; t: number}> = ({c, t}) => {
  const lt = t - c.t; const inn = outBack(clamp(lt / 0.35)); const o = clamp((c.d - lt) / 0.3);
  if (c.kind === 'drop') {
    const toS = toSAt(t);
    return <AbsoluteFill>{(c.pts as any[]).map((p: any, i: number) => {const u = clamp((lt - p.at) / 0.45); if (u <= 0) return null;
      const [x, y] = toS(p.x, p.y); const yy = y - (1 - easeOut(u)) * 700; const sq = u > 0.85 ? 1 - 0.25 * Math.sin((u - 0.85) / 0.15 * Math.PI) : 1;
      return <div key={i} style={{position: 'absolute', left: x - 34, top: yy - 34, transform: `scale(${1.12 - 0.12 * sq}, ${sq})`, opacity: o}}><Flag c={p.c} size={68} border={4} /></div>;})}</AbsoluteFill>;
  }
  if (c.kind === 'title') {
    return <AbsoluteFill style={{background: `rgba(6,18,40,${0.55 * o})`, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: o}}>
      <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `scale(${inn})`}}>
        <img src={staticFile('hw/icons/trophy-cup.svg')} style={{width: 150, filter: 'drop-shadow(0 0 30px rgba(255,210,63,.9)) sepia(1) saturate(6) hue-rotate(5deg) brightness(1.15)'}} />
        <div style={{fontFamily: F1, fontSize: 120, color: '#fff', ...stroke(14), lineHeight: 1}}>LIGA DE NACIONES</div>
        <div style={{fontFamily: F1, fontSize: 96, color: YEL, ...stroke(14), lineHeight: 1.05}}>LATINOAMÉRICA</div>
        <div style={{display: 'flex', gap: 8, marginTop: 22}}>{(c.teams as string[]).map((q, i) => <div key={q} style={{transform: `translateY(${(1 - outBack(clamp((lt - 0.3 - i * 0.04) / 0.3))) * 60}px)`}}><Flag c={q} size={58} border={3} /></div>)}</div>
        <div style={{...PANEL, fontFamily: F1, fontSize: 40, color: '#fff', marginTop: 20, padding: '2px 30px'}}>16 SELECCIONES · 1 CORONA</div></div></AbsoluteFill>;
  }
  if (c.kind === 'team') {
    const toS = toSAt(t); const [px, py] = toS(c.x, c.y); const lvl = c.lvl as number;
    return <AbsoluteFill style={{opacity: o}}>
      <div style={{position: 'absolute', left: px - 70, top: py - 70, width: 140, height: 140, borderRadius: 70, border: `6px solid ${YEL}`, transform: `scale(${0.8 + 0.25 * Math.sin(t * 6)})`, opacity: 0.8}} />
      <div style={{position: 'absolute', right: 60, top: 150, width: 640, ...PANEL, padding: '22px 30px', transform: `translateX(${(1 - inn) * 700}px)`}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 24}}>
          <Flag c={c.c} size={130} border={6} />
          <div><div style={{fontFamily: F2, fontWeight: 700, fontSize: 24, color: '#9fb4dd'}}>{c.n} / 16</div>
            <div style={{fontFamily: F1, fontSize: nm(c.c).length > 10 ? 54 : 68, color: '#fff', lineHeight: 1}}>{nm(c.c).toUpperCase()}</div>
            <div style={{fontFamily: F1, fontSize: 34, color: YEL}}>{c.nick}</div></div></div>
        <div style={{marginTop: 18, display: 'flex', alignItems: 'center', gap: 14, background: 'rgba(255,210,63,.16)', border: `3px solid ${YEL}`, borderRadius: 16, padding: '8px 16px'}}>
          <div style={{fontSize: 40}}>⭐</div><div><div style={{fontFamily: F2, fontWeight: 700, fontSize: 20, color: YEL}}>ESTRELLA</div>
          <div style={{fontFamily: F1, fontSize: 40, color: '#fff'}}>{String(c.star).toUpperCase()}</div></div></div>
        <div style={{marginTop: 14, fontFamily: F2, fontWeight: 700, fontSize: 28, color: '#fff'}}>{c.fact}</div>
        <div style={{marginTop: 14, display: 'flex', alignItems: 'center', gap: 10}}>
          <div style={{fontFamily: F2, fontWeight: 700, fontSize: 22, color: '#9fb4dd', width: 90}}>NIVEL</div>
          {[0, 1, 2, 3, 4].map(k => <div key={k} style={{width: 74, height: 20, borderRadius: 10, background: k < lvl ? (lvl >= 5 ? YEL : '#2fbf63') : 'rgba(255,255,255,.15)', border: '2px solid #fff', transform: `scaleX(${clamp((lt - 0.3 - k * 0.08) / 0.2)})`}} />)}</div>
      </div></AbsoluteFill>;
  }
  return null;
};
const RulesScene: React.FC<{steps: any[]}> = ({steps}) => {
  const f = useCurrentFrame(); const t = f / FPS;
  const cur = [...steps].reverse().find((s: any) => t >= s.t) || steps[0]; const lt = Math.max(0, t - cur.t); const u = outBack(clamp(lt / 0.35));
  const TT = D.liga.teams as string[];
  let body: JSX.Element | null = null;
  if (cur.k === 'rr') {
    const R = 330, cx = 960, cy = 590; const pos = TT.map((_, i) => [cx + Math.cos(i / 16 * Math.PI * 2 - Math.PI / 2) * R, cy + Math.sin(i / 16 * Math.PI * 2 - Math.PI / 2) * R]);
    const hi = Math.floor(lt / 0.5) % 16; const nl = clamp(lt / 1.2) * 15;
    body = <>
      <svg width={1920} height={1080} style={{position: 'absolute'}}>{pos.map((p, j) => j === hi ? null : (j - hi + 16) % 16 <= nl + 0.5 ? <line key={j} x1={pos[hi][0]} y1={pos[hi][1]} x2={p[0]} y2={p[1]} stroke={YEL} strokeWidth={4} opacity={0.75} /> : null)}</svg>
      {TT.map((c, i) => <div key={c} style={{position: 'absolute', left: pos[i][0] - 40, top: pos[i][1] - 40, transform: `scale(${i === hi ? 1.3 : 1})`}}><Flag c={c} size={80} border={4} /></div>)}
      <div style={{position: 'absolute', left: cx - 260, top: cy - 70, width: 520, textAlign: 'center'}}>
        <div style={{fontFamily: F1, fontSize: 64, color: '#fff', ...stroke(10), lineHeight: 1}}>TODOS CONTRA TODOS</div>
        <div style={{fontFamily: F1, fontSize: 40, color: YEL, ...stroke(8), marginTop: 8}}>15 JORNADAS · 120 PARTIDOS</div></div></>;
  } else if (cur.k === 'pts') {
    const P = [['GANAR', 3, '#2fbf63'], ['EMPATAR', 1, '#f0a020'], ['PERDER', 0, '#e63946']] as any[];
    body = <div style={{position: 'absolute', top: 300, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 60}}>
      {P.map(([lab, n, col_], i) => {const v = outBack(clamp((lt - i * 0.35) / 0.35));
        return <div key={lab} style={{width: 400, height: 460, ...PANEL, background: col_, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', transform: `scale(${v})`}}>
          <div style={{fontFamily: F1, fontSize: 230, color: '#fff', ...stroke(14), lineHeight: 1}}>{n}</div>
          <div style={{fontFamily: F1, fontSize: 44, color: '#fff', ...stroke(8)}}>{n === 1 ? 'PUNTO' : 'PUNTOS'}</div>
          <div style={{fontFamily: F1, fontSize: 56, color: INK, background: '#fff', borderRadius: 14, padding: '0 20px', marginTop: 14}}>{lab}</div></div>;})}</div>;
  } else if (cur.k === 'ff') {
    const rows = TT.slice(0, 8);
    body = <div style={{position: 'absolute', top: 210, left: 0, right: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 70}}>
      <div style={{width: 560, ...PANEL, padding: '14px 18px'}}>
        <div style={{fontFamily: F1, fontSize: 34, color: YEL, marginBottom: 6}}>LA TABLA</div>
        {rows.map((c, i) => <div key={c} style={{display: 'flex', alignItems: 'center', gap: 12, height: 64, padding: '0 12px', borderRadius: 12, marginBottom: 6, background: i < 4 ? `rgba(255,210,63,${0.25 + 0.2 * Math.sin(t * 5)})` : 'rgba(255,255,255,.06)', border: i < 4 ? `3px solid ${YEL}` : '3px solid transparent'}}>
          <div style={{fontFamily: F1, fontSize: 36, color: '#fff', width: 40}}>{i + 1}</div><div style={{width: 46, height: 46, borderRadius: 23, background: 'rgba(255,255,255,.25)'}} />
          <div style={{flex: 1, height: 18, borderRadius: 9, background: 'rgba(255,255,255,.18)'}} /></div>)}
        <div style={{fontFamily: F1, fontSize: 30, color: '#cfe0ff', textAlign: 'center'}}>…</div></div>
      <div style={{fontFamily: F1, fontSize: 110, color: YEL, transform: `translateX(${Math.sin(t * 6) * 10}px)`}}>➜</div>
      <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `scale(${outBack(clamp((lt - 0.6) / 0.4))})`}}>
        <img src={staticFile('hw/icons/trophy-cup.svg')} style={{width: 170, filter: 'drop-shadow(0 0 26px rgba(255,210,63,.9)) sepia(1) saturate(6) hue-rotate(5deg) brightness(1.15)'}} />
        <div style={{fontFamily: F1, fontSize: 96, color: YEL, ...stroke(12), lineHeight: 1}}>FINAL FOUR</div>
        <div style={{...PANEL, fontFamily: F1, fontSize: 36, color: '#fff', padding: '6px 24px', marginTop: 16}}>1º vs 4º · 2º vs 3º</div>
        <div style={{...PANEL, fontFamily: F1, fontSize: 36, color: YEL, padding: '6px 24px', marginTop: 12}}>Y LA GRAN FINAL</div></div></div>;
  } else if (cur.k === 'ep') {
    body = <div style={{position: 'absolute', top: 330, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `scale(${u})`}}>
      <div style={{display: 'flex', gap: 40, alignItems: 'center'}}>
        <div style={{...PANEL, fontFamily: F1, fontSize: 90, color: '#fff', padding: '10px 40px'}}>▶ 1 VÍDEO</div>
        <div style={{fontFamily: F1, fontSize: 90, color: YEL}}>=</div>
        <div style={{...PANEL, fontFamily: F1, fontSize: 90, color: YEL, padding: '10px 40px'}}>1 JORNADA</div></div>
      <div style={{fontFamily: F2, fontWeight: 700, fontSize: 40, color: '#fff', ...stroke(6), marginTop: 30}}>8 partidos · la tabla al final de cada episodio</div></div>;
  }
  return <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 40%, #1f4f8f 0%, #0d2a55 60%, #061733 100%)', overflow: 'hidden'}}>
    {Array.from({length: 7}).map((_, k) => <div key={k} style={{position: 'absolute', left: k * 300 - 60, top: -220, width: 160, height: 1500, transformOrigin: '50% 0', transform: `rotate(${(k % 2 ? -1 : 1) * (12 + 6 * Math.sin(t * 0.8 + k))}deg)`, background: 'linear-gradient(180deg, rgba(255,255,255,.10), rgba(255,255,255,0) 70%)', filter: 'blur(10px)'}} />)}
    <div style={{position: 'absolute', top: 60, left: 0, right: 0, textAlign: 'center', fontFamily: F1, fontSize: 64, color: '#fff', ...stroke(10)}}>{cur.title}</div>
    <div style={{position: 'absolute', top: 140, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 14}}>{steps.map((s: any, i: number) => <div key={i} style={{width: 60, height: 10, borderRadius: 5, background: s === cur ? YEL : 'rgba(255,255,255,.3)'}} />)}</div>
    {body}
  </AbsoluteFill>;
};
const Fixture: React.FC<{j: number; games: any[]; done?: boolean}> = ({j, games, done}) => {
  const f = useCurrentFrame(); const t = f / FPS;
  return <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 35%, #1f4f8f 0%, #0d2a55 60%, #061733 100%)'}}>
    <div style={{position: 'absolute', top: 40, left: 0, right: 0, textAlign: 'center', transform: `scale(${outBack(clamp(t / 0.3))})`}}>
      <div style={{fontFamily: F2, fontWeight: 700, fontSize: 30, color: '#9fb4dd', letterSpacing: 6}}>LIGA DE NACIONES · LATINOAMÉRICA</div>
      <div style={{fontFamily: F1, fontSize: 96, color: YEL, ...stroke(12), lineHeight: 1}}>JORNADA {j}</div></div>
    <div style={{position: 'absolute', top: 210, left: 0, right: 0, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '18px 40px', padding: '0 110px'}}>
      {games.map((g: any, i: number) => {const v = outBack(clamp((t - 0.25 - i * 0.12) / 0.3));
        return <div key={i} style={{display: 'flex', alignItems: 'center', gap: 14, ...PANEL, padding: '14px 20px', transform: `translateX(${(1 - v) * (i % 2 ? 500 : -500)}px)`, opacity: clamp(v * 2)}}>
          <Flag c={g.A} size={70} border={4} /><div style={{flex: 1, fontFamily: F1, fontSize: nm(g.A).length > 10 ? 30 : 36, color: '#fff'}}>{nm(g.A).toUpperCase()}</div>
          <div style={{fontFamily: F1, fontSize: 40, color: INK, background: YEL, borderRadius: 12, padding: '0 14px', border: '3px solid #fff'}}>{done ? `${g.sA}-${g.sB}` : 'VS'}</div>
          <div style={{flex: 1, textAlign: 'right', fontFamily: F1, fontSize: nm(g.B).length > 10 ? 30 : 36, color: '#fff'}}>{nm(g.B).toUpperCase()}</div><Flag c={g.B} size={70} border={4} /></div>;})}</div>
  </AbsoluteFill>;
};
const LeagueTable: React.FC<{rows: any[]; prev: string[]; title: string}> = ({rows, prev, title}) => {
  const f = useCurrentFrame(); const t = f / FPS; const mv = ease(clamp((t - 0.6) / 0.9));
  const RH = 46, top0 = 172;
  return <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 35%, #1f4f8f 0%, #0d2a55 60%, #061733 100%)'}}>
    <div style={{position: 'absolute', top: 36, left: 0, right: 0, textAlign: 'center'}}>
      <div style={{fontFamily: F1, fontSize: 72, color: '#fff', ...stroke(10), lineHeight: 1}}>{title}</div></div>
    <div style={{position: 'absolute', left: 360, top: 128, width: 1200, display: 'flex', fontFamily: F2, fontWeight: 700, fontSize: 24, color: '#9fb4dd'}}>
      <div style={{width: 70}}>#</div><div style={{flex: 1}}>SELECCIÓN</div>{['PJ', 'G', 'E', 'P', 'DG'].map(h => <div key={h} style={{width: 80, textAlign: 'center'}}>{h}</div>)}<div style={{width: 100, textAlign: 'center', color: YEL}}>PTS</div></div>
    <div style={{position: 'absolute', left: 340, top: top0 - 6, width: 1240, height: RH * 4 + 6, borderRadius: 16, border: `4px solid ${YEL}`, background: 'rgba(255,210,63,.12)'}} />
    <div style={{position: 'absolute', left: 1600, top: top0 + RH * 2 - 30, fontFamily: F1, fontSize: 34, color: YEL, transform: 'rotate(90deg)', transformOrigin: '0 0'}}>FINAL FOUR</div>
    {rows.map((r: any, i: number) => {const pi = Math.max(0, prev.indexOf(r.c)); const y = top0 + (pi + (i - pi) * mv) * RH; const ap = outBack(clamp((t - i * 0.03) / 0.3)); const dg = r.gf - r.gc;
      return <div key={r.c} style={{position: 'absolute', left: 360, top: y, width: 1200, height: RH - 6, display: 'flex', alignItems: 'center', fontFamily: F1, fontSize: 30, color: '#fff', background: i < 4 ? 'rgba(20,33,61,.85)' : 'rgba(20,33,61,.7)', borderRadius: 12, transform: `scaleY(${ap})`}}>
        <div style={{width: 70, paddingLeft: 14, color: i < 4 ? YEL : '#fff'}}>{i + 1}</div>
        <div style={{flex: 1, display: 'flex', alignItems: 'center', gap: 12}}><Flag c={r.c} size={36} border={2} />{nm(r.c).toUpperCase()}</div>
        {[r.pj, r.g, r.e, r.p].map((v: number, k: number) => <div key={k} style={{width: 80, textAlign: 'center', color: '#cfe0ff'}}>{v}</div>)}
        <div style={{width: 80, textAlign: 'center', color: dg > 0 ? '#7ee08f' : dg < 0 ? '#ff8a8a' : '#cfe0ff'}}>{(dg > 0 ? '+' : '') + dg}</div>
        <div style={{width: 100, textAlign: 'center', color: YEL, fontSize: 36}}>{r.pts}</div></div>;})}
  </AbsoluteFill>;
};

const Ball: React.FC<{c: string; size: number; open: number; t: number; mood?: string}> = ({c, size, open, t, mood}) => {
  const r = size / 2; const blink = ((t + c.charCodeAt(0) * 0.37) % 3.1) < 0.12;
  return <div style={{position: 'relative', width: size, height: size}}>
    <Flag c={c} size={size} border={6} />
    <svg width={size} height={size} style={{position: 'absolute', left: 0, top: 0}}>
      {[-1, 1].map(sx => <g key={sx}><ellipse cx={r + sx * r * 0.32} cy={r * 0.82} rx={r * 0.17} ry={blink ? 2 : r * 0.21} fill="#fff" stroke={INK} strokeWidth={4} />
        {!blink && <circle cx={r + sx * r * 0.32 + Math.sin(t * 1.3) * 3} cy={r * 0.85} r={r * 0.08} fill={INK} />}</g>)}
      <ellipse cx={r} cy={r * 1.38} rx={r * 0.2} ry={2 + open * r * 0.17} fill="#5a1a1a" stroke={INK} strokeWidth={4} />
    </svg></div>;
};
const TalkCard: React.FC<{c: any; t: number}> = ({c, t}) => {
  const lt = t - c.t; const o = clamp(Math.min(lt / 0.3, (c.d - lt) / 0.3)); const toS = toSAt(t);
  const pos = [0, 1].map(k => {const [x, y] = toS(c.x[k], c.y[k]); return [Math.max(220, Math.min(1700, x)), Math.max(c.net ? 440 : 330, Math.min(760, y))];});
  if (Math.abs(pos[0][0] - pos[1][0]) < 520) {const mid = (pos[0][0] + pos[1][0]) / 2; pos[0][0] = mid - 300; pos[1][0] = mid + 300;}
  return <AbsoluteFill style={{opacity: o, background: 'rgba(5,15,35,.25)'}}>
    {c.net && <div style={{position: 'absolute', top: 30, left: 0, right: 0, display: 'flex', justifyContent: 'center', transform: `scale(${outBack(clamp(lt / 0.35))})`}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 14, background: '#075e54', border: '4px solid #fff', borderRadius: 20, padding: '6px 28px', boxShadow: '0 6px 0 rgba(0,0,0,.3)'}}>
        <span style={{fontSize: 46}}>📱</span><span style={{fontFamily: F1, fontSize: 46, color: '#fff'}}>PIQUE EN REDES</span>
        <Flag c={c.A} size={46} border={3} /><span style={{fontFamily: F1, fontSize: 36, color: YEL}}>VS</span><Flag c={c.B} size={46} border={3} /></div></div>}
    {[c.A, c.B].map((q: string, k: number) => {
      const b = (c.bub as any[]).filter(x => x.c === q && t >= c.t + (x.t - c.t) && t < x.t + x.d + 0.6).slice(-1)[0];
      const speaking = b && !c.net && t < b.t + b.d; const open = speaking ? 0.3 + 0.7 * Math.abs(Math.sin(t * 14 + k)) : 0.15;
      const pop = outBack(clamp((lt - k * 0.15) / 0.35)); const [x, y] = pos[k];
      return <React.Fragment key={q}>
        <div style={{position: 'absolute', left: x - 90, top: y - 90 + (speaking ? -Math.abs(Math.sin(t * 7)) * 8 : 0), transform: `scale(${pop})`}}><Ball c={q} size={180} open={open} t={t} /></div>
        <div style={{position: 'absolute', left: x - 120, top: y + 98, width: 240, textAlign: 'center', fontFamily: F1, fontSize: 34, color: '#fff', ...stroke(8)}}>{nm(q).toUpperCase()}</div>
        {b && <div style={{position: 'absolute', left: Math.max(30, Math.min(1890 - 560, x - 280)), top: y - 300, width: 560, transform: `scale(${outBack(clamp((t - b.t) / 0.25))})`, transformOrigin: '50% 100%'}}>
          <div style={{background: '#fff', border: `5px solid ${INK}`, borderRadius: 26, padding: '16px 22px', fontFamily: F2, fontWeight: 700, fontSize: 34, color: INK, lineHeight: 1.15, boxShadow: '0 8px 0 rgba(0,0,0,.3)'}}>{b.txt}</div>
          <div style={{width: 0, height: 0, marginLeft: Math.max(40, Math.min(500, x - Math.max(30, Math.min(1890 - 560, x - 280)) - 20)), borderLeft: '22px solid transparent', borderRight: '22px solid transparent', borderTop: `30px solid ${INK}`}} /></div>}
      </React.Fragment>;})}
  </AbsoluteFill>;
};

const relax = (pts: number[][], w: number, h: number, it = 60) => {
  const p = pts.map(q => [q[0], q[1]]);
  for (let k = 0; k < it; k++) for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) {
    const dx = p[j][0] - p[i][0], dy = p[j][1] - p[i][1];
    if (Math.abs(dx) < w && Math.abs(dy) < h) {
      const py = (h - Math.abs(dy)) / 2 + 0.5, sy = dy >= 0 ? 1 : -1; p[i][1] -= sy * py; p[j][1] += sy * py;
      if (Math.abs(dy) < 4) {p[i][0] -= 6; p[j][0] += 6;}
    }
  }
  return p.map(q => [Math.max(w / 2 + 20, Math.min(W - w / 2 - 20, q[0])), Math.max(h / 2 + 140, Math.min(H - h / 2 - 70, q[1]))]);
};
const LigaMap: React.FC<{c: any; t: number}> = ({c, t}) => {
  const lt = t - c.t; const o = clamp(Math.min(lt / 0.3, (c.d - lt) / 0.3)); const toS = toSAt(t); const TM = D.teams as any;
  if (c.kind === 'trip') {
    const [ax, ay] = toS(c.a[0], c.a[1]), [bx, by] = toS(c.b[0], c.b[1]);
    const mx = (ax + bx) / 2, my = Math.min(ay, by) - 120 - Math.abs(ax - bx) * 0.15;
    const u = ease(clamp((lt - 0.15) / 1.3)); const q = (v: number, a: number, m: number, b: number) => (1 - v) * (1 - v) * a + 2 * (1 - v) * v * m + v * v * b;
    const px = q(u, ax, mx, bx), py = q(u, ay, my, by);
    const path = Array.from({length: 31}).map((_, i) => {const v = i / 30 * u; return `${i ? 'L' : 'M'}${q(v, ax, mx, bx).toFixed(1)},${q(v, ay, my, by).toFixed(1)}`;}).join(' ');
    const arr = clamp((lt - 1.45) / 0.4);
    return <AbsoluteFill style={{opacity: o}}>
      <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0}}>
        <path d={path} fill="none" stroke="#fff" strokeWidth={7} strokeDasharray="18 14" strokeLinecap="round" opacity={0.9} />
        {arr > 0 && <circle cx={bx} cy={by} r={30 + 70 * arr} fill="none" stroke={YEL} strokeWidth={8} opacity={1 - arr} />}</svg>
      <div style={{position: 'absolute', left: px - 36, top: py - 36 - Math.abs(Math.sin(u * Math.PI)) * 10, transform: `rotate(${u * 360}deg)`}}><Flag c={c.A} size={72} border={4} /></div>
      <div style={{position: 'absolute', top: 182, left: 0, right: 0, display: 'flex', justifyContent: 'center', transform: `scale(${outBack(clamp(lt / 0.35))})`}}>
        <div style={{...PANEL, display: 'flex', alignItems: 'center', gap: 14, padding: '6px 24px', fontFamily: F1, fontSize: 36, color: '#fff'}}>
          <span>✈️</span><Flag c={c.A} size={44} border={3} /><span>{nm(c.A).toUpperCase()}</span><span style={{color: YEL}}>VIAJA A</span><span>{nm(c.B).toUpperCase()}</span><Flag c={c.B} size={44} border={3} /></div></div>
    </AbsoluteFill>;
  }
  if (c.kind === 'mres') {
    const raw = (c.games as any[]).map(g => {const a = toS(g.a[0], g.a[1]), b = toS(g.b[0], g.b[1]); return {a, b, m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]};});
    const pos = relax(raw.map(r => r.m), 270, 74);
    const hb = lt >= c.tbig && lt < c.ttop + 0.3;
    return <AbsoluteFill style={{opacity: o}}>
      <div style={{position: 'absolute', top: 26, left: 0, right: 0, textAlign: 'center', transform: `scale(${outBack(clamp(lt / 0.3))})`}}>
        <div style={{display: 'inline-block', ...PANEL, padding: '4px 30px'}}>
          <div style={{fontFamily: F1, fontSize: 28, color: INK, background: YEL, borderRadius: 8, padding: '0 14px', display: 'inline-block'}}>⏪ EN EL EPISODIO ANTERIOR</div>
          <div style={{fontFamily: F1, fontSize: 56, color: '#fff', lineHeight: 1.05}}>JORNADA {c.j}</div></div></div>
      <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0}}>
        {raw.map((r, i) => {const v = clamp((lt - 0.3 - i * 0.12) / 0.3); if (v <= 0) return null;
          return <g key={i} opacity={0.75 * v * (hb && i !== c.big ? 0.15 : 1)}>{[r.a, r.b].map((p, k) => <g key={k}><line x1={pos[i][0]} y1={pos[i][1]} x2={p[0]} y2={p[1]} stroke="#fff" strokeWidth={3} strokeDasharray="8 6" />
            <circle cx={p[0]} cy={p[1]} r={7} fill="#fff" stroke={INK} strokeWidth={3} /></g>)}</g>;})}</svg>
      {(c.games as any[]).map((g: any, i: number) => {const v = outBack(clamp((lt - 0.3 - i * 0.12) / 0.3)); if (v <= 0) return null;
        const wA = g.sA > g.sB, wB = g.sB > g.sA; const isB = i === c.big && hb; const dim = hb && !isB ? 0.15 : 1; const pul = isB ? 1.25 + 0.06 * Math.sin(t * 9) : 1;
        return <div key={i} style={{position: 'absolute', left: pos[i][0] - 125, top: pos[i][1] - 32, width: 250, height: 64, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6,
          ...PANEL, borderRadius: 16, padding: '0 10px', borderColor: isB ? YEL : '#fff', transform: `scale(${v * pul})`, opacity: dim, zIndex: isB ? 5 : 1, boxShadow: isB ? '0 0 40px rgba(255,210,63,.9)' : PANEL.boxShadow}}>
          <Flag c={g.A} size={46} border={3} style={{filter: wB ? 'grayscale(.85) brightness(.75)' : 'none'}} />
          <div style={{fontFamily: F1, fontSize: 22, color: '#fff'}}>{TM[g.A].code}</div>
          <div style={{fontFamily: F1, fontSize: 32, color: INK, background: YEL, borderRadius: 8, padding: '0 8px'}}>{g.sA}-{g.sB}</div>
          <div style={{fontFamily: F1, fontSize: 22, color: '#fff'}}>{TM[g.B].code}</div>
          <Flag c={g.B} size={46} border={3} style={{filter: wA ? 'grayscale(.85) brightness(.75)' : 'none'}} /></div>;})}
      {lt >= c.ttop - 0.1 && <div style={{position: 'absolute', left: 36, top: 190, width: 470, ...PANEL, padding: '12px 16px', transform: `translateX(${(1 - outBack(clamp((lt - c.ttop + 0.1) / 0.35))) * -600}px)`}}>
        <div style={{fontFamily: F1, fontSize: 30, color: YEL, marginBottom: 6}}>ARRIBA DE LA TABLA</div>
        {(c.top as any[]).map((r: any, i: number) => <div key={r.c} style={{display: 'flex', alignItems: 'center', gap: 10, height: 56, marginBottom: 5, padding: '0 10px', borderRadius: 12, background: i < 4 ? 'rgba(255,210,63,.18)' : 'rgba(255,255,255,.05)', border: i < 4 ? `3px solid ${YEL}` : '3px solid transparent'}}>
          <div style={{width: 30, fontFamily: F1, fontSize: 30, color: i < 4 ? YEL : '#fff'}}>{i + 1}</div><Flag c={r.c} size={40} border={3} />
          <div style={{flex: 1, fontFamily: F1, fontSize: 28, color: '#fff'}}>{nm(r.c).toUpperCase()}</div><div style={{fontFamily: F1, fontSize: 34, color: YEL}}>{r.pts}</div></div>)}</div>}
    </AbsoluteFill>;
  }
  if (c.kind === 'mnews') {
    const at = c.at as number[]; let k = -1; at.forEach((a, i) => {if (lt >= a - 0.1) k = i;});
    const n = k >= 0 ? c.items[k] : null; const ln = k >= 0 ? lt - at[k] + 0.1 : 0;
    const p = n ? toS(n.p[0], n.p[1]) : [0, 0];
    return <AbsoluteFill style={{opacity: o}}>
      <div style={{position: 'absolute', top: 30, left: 0, right: 0, height: 96, background: '#e63946', display: 'flex', alignItems: 'center', gap: 24, padding: '0 50px', boxShadow: '0 8px 0 rgba(0,0,0,.25)', transform: `translateX(${(1 - easeOut(clamp(lt / 0.35))) * -1920}px)`}}>
        <div style={{fontFamily: F1, fontSize: 56, color: '#fff', ...stroke(8)}}>📺 NOTICIERO DE LA LIGA</div>
        <div style={{fontFamily: F1, fontSize: 34, color: YEL}}>ANTES DE LA JORNADA {c.j}</div>
        <div style={{marginLeft: 'auto', fontFamily: F1, fontSize: 36, color: '#fff', background: INK, borderRadius: 12, padding: '0 16px', opacity: Math.sin(t * 5) > 0 ? 1 : 0.6}}>● EN VIVO</div></div>
      {n && <>
        {[0, 1].map(r => {const u = ((ln * 0.9 + r * 0.5) % 1); return <div key={r} style={{position: 'absolute', left: p[0] - 60 - 120 * u, top: p[1] - 60 - 120 * u, width: 120 + 240 * u, height: 120 + 240 * u, borderRadius: '50%', border: `8px solid ${k === 0 ? YEL : n.tag === 'CRISIS' ? '#ff5a5a' : '#fff'}`, opacity: 1 - u}} />;})}
        <div style={{position: 'absolute', left: p[0] - 44, top: p[1] - 44 - Math.abs(Math.sin(ln * 4)) * 12, transform: `scale(${outBack(clamp(ln / 0.3))})`}}><Flag c={n.c} size={88} border={5} /></div>
        <div style={{position: 'absolute', left: 0, right: 0, bottom: 110, display: 'flex', justifyContent: 'center'}}>
          <div style={{display: 'flex', alignItems: 'center', gap: 24, ...PANEL, padding: '14px 34px', borderColor: k === 0 ? YEL : '#fff', transform: `translateY(${(1 - outBack(clamp(ln / 0.35))) * 300}px)`}}>
            <div style={{fontSize: 70}}>{n.icon}</div><Flag c={n.c} size={96} border={5} />
            <div><div style={{display: 'inline-block', fontFamily: F1, fontSize: 28, color: INK, background: YEL, borderRadius: 8, padding: '0 12px'}}>{n.tag}</div>
              <div style={{fontFamily: F1, fontSize: 50, color: '#fff', lineHeight: 1.05}}>{n.txt}</div></div></div></div></>}
      <div style={{position: 'absolute', bottom: 0, left: 0, right: 0, height: 56, background: YEL, display: 'flex', alignItems: 'center', overflow: 'hidden'}}>
        <div style={{whiteSpace: 'nowrap', fontFamily: F1, fontSize: 30, color: INK, transform: `translateX(${1920 - lt * 260}px)`}}>LIGA DE NACIONES · LATINOAMÉRICA · JORNADA {c.j} · 16 SELECCIONES · 1 CORONA · FINAL FOUR PARA LOS 4 PRIMEROS ·</div></div>
    </AbsoluteFill>;
  }
  if (c.kind === 'mtable') {
    const rows = c.rows as any[]; const N = rows.length; const prev = c.prev as string[];
    const raw = rows.map(r => toS(r.p[0], r.p[1])); const pos = relax(raw, 62, 62);
    const ap = (i: number) => 0.3 + (N - 1 - i) * 0.11;
    return <AbsoluteFill style={{opacity: o}}>
      <div style={{position: 'absolute', top: 26, left: 560, right: 0, textAlign: 'center'}}>
        <div style={{display: 'inline-block', fontFamily: F1, fontSize: 64, color: '#fff', ...stroke(10), transform: `scale(${outBack(clamp(lt / 0.3))})`}}>{c.title}</div></div>
      <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0}}>
        {rows.map((r, i) => {const v = clamp((lt - ap(i)) / 0.25); if (v <= 0 || Math.hypot(pos[i][0] - raw[i][0], pos[i][1] - raw[i][1]) < 8) return null;
          return <line key={i} x1={pos[i][0]} y1={pos[i][1]} x2={raw[i][0]} y2={raw[i][1]} stroke="#fff" strokeWidth={3} opacity={0.7 * v} />;})}</svg>
      {rows.map((r, i) => {const v = outBack(clamp((lt - ap(i)) / 0.3)); if (v <= 0) return null;
        const gold = i < 4, last = i === N - 1; const bg = gold ? YEL : last ? '#e63946' : '#fff'; const fg = gold ? INK : last ? '#fff' : INK;
        const pul = gold && lt > ap(0) + 0.4 ? 1 + 0.08 * Math.sin(t * 6 + i) : 1;
        return <React.Fragment key={r.c}>
          {gold && lt > ap(0) + 0.4 && <div style={{position: 'absolute', left: raw[i][0] - 50, top: raw[i][1] - 50, width: 100, height: 100, borderRadius: 50, border: `6px solid ${YEL}`, boxShadow: '0 0 30px rgba(255,210,63,.9)', transform: `scale(${pul})`}} />}
          <div style={{position: 'absolute', left: pos[i][0] - 29, top: pos[i][1] - 29, width: 58, height: 58, borderRadius: 29, background: bg, border: `4px solid ${INK}`, display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontFamily: F1, fontSize: 30, color: fg, transform: `scale(${v * pul})`, boxShadow: '0 5px 0 rgba(0,0,0,.3)'}}>{i + 1}</div></React.Fragment>;})}
      <div style={{position: 'absolute', left: 30, top: 26, width: 500, ...PANEL, padding: '10px 14px', transform: `translateX(${(1 - outBack(clamp(lt / 0.4))) * -600}px)`}}>
        {rows.map((r, i) => {const v = clamp((lt - ap(i)) / 0.25); const pi = prev.indexOf(r.c); const dlt = pi < 0 ? 0 : pi - i;
          return <div key={r.c} style={{display: 'flex', alignItems: 'center', gap: 8, height: 52, marginBottom: 2, padding: '0 8px', borderRadius: 10, opacity: 0.25 + 0.75 * v,
            background: i < 4 ? 'rgba(255,210,63,.2)' : i === N - 1 ? 'rgba(230,57,70,.25)' : 'transparent', border: i < 4 ? `2px solid ${YEL}` : '2px solid transparent'}}>
            <div style={{width: 30, fontFamily: F1, fontSize: 26, color: i < 4 ? YEL : '#fff'}}>{i + 1}</div><Flag c={r.c} size={36} border={2} />
            <div style={{flex: 1, fontFamily: F1, fontSize: 24, color: '#fff', whiteSpace: 'nowrap'}}>{nm(r.c).toUpperCase()}</div>
            <div style={{width: 40, fontFamily: F1, fontSize: 22, textAlign: 'center', color: dlt > 0 ? '#7ee08f' : dlt < 0 ? '#ff8a8a' : '#8aa0c8'}}>{dlt > 0 ? `▲${dlt}` : dlt < 0 ? `▼${-dlt}` : '='}</div>
            <div style={{width: 46, textAlign: 'right', fontFamily: F1, fontSize: 30, color: YEL}}>{r.pts}</div></div>;})}
        <div style={{fontFamily: F1, fontSize: 22, color: YEL, textAlign: 'center', marginTop: 4}}>🏆 TOP 4 → FINAL FOUR</div></div>
    </AbsoluteFill>;
  }
  return null;
};
const Recap: React.FC<{j: number; games: any[]; top: any[]}> = ({j, games, top}) => {
  const f = useCurrentFrame(); const t = f / FPS;
  return <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 35%, #1f4f8f 0%, #0d2a55 60%, #061733 100%)'}}>
    <div style={{position: 'absolute', top: 36, left: 0, right: 0, textAlign: 'center', transform: `scale(${outBack(clamp(t / 0.3))})`}}>
      <div style={{display: 'inline-block', fontFamily: F1, fontSize: 30, color: INK, background: YEL, borderRadius: 10, padding: '2px 18px'}}>⏪ EN EL EPISODIO ANTERIOR</div>
      <div style={{fontFamily: F1, fontSize: 80, color: '#fff', ...stroke(12), lineHeight: 1.05}}>JORNADA {j}</div></div>
    <div style={{position: 'absolute', left: 90, top: 210, width: 980, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14}}>
      {games.map((g: any, i: number) => {const v = outBack(clamp((t - 0.2 - i * 0.08) / 0.3)); const wA = g.sA > g.sB, wB = g.sB > g.sA;
        return <div key={i} style={{display: 'flex', alignItems: 'center', gap: 10, ...PANEL, borderRadius: 16, padding: '10px 14px', transform: `scale(${v})`}}>
          <Flag c={g.A} size={52} border={3} style={{filter: wB ? 'grayscale(.8) brightness(.8)' : 'none'}} /><div style={{flex: 1, fontFamily: F1, fontSize: 26, color: '#fff'}}>{(D.teams as any)[g.A].code}</div>
          <div style={{fontFamily: F1, fontSize: 36, color: INK, background: YEL, borderRadius: 10, padding: '0 12px'}}>{g.sA}-{g.sB}</div>
          <div style={{flex: 1, textAlign: 'right', fontFamily: F1, fontSize: 26, color: '#fff'}}>{(D.teams as any)[g.B].code}</div><Flag c={g.B} size={52} border={3} style={{filter: wA ? 'grayscale(.8) brightness(.8)' : 'none'}} /></div>;})}</div>
    <div style={{position: 'absolute', right: 90, top: 210, width: 660, ...PANEL, padding: '14px 20px', transform: `translateX(${(1 - outBack(clamp((t - 0.8) / 0.35))) * 800}px)`}}>
      <div style={{fontFamily: F1, fontSize: 34, color: YEL, marginBottom: 8}}>ARRIBA DE LA TABLA</div>
      {top.map((r: any, i: number) => <div key={r.c} style={{display: 'flex', alignItems: 'center', gap: 12, height: 62, marginBottom: 6, padding: '0 12px', borderRadius: 12, background: i < 4 ? 'rgba(255,210,63,.18)' : 'rgba(255,255,255,.05)', border: i < 4 ? `3px solid ${YEL}` : '3px solid transparent'}}>
        <div style={{width: 34, fontFamily: F1, fontSize: 32, color: i < 4 ? YEL : '#fff'}}>{i + 1}</div><Flag c={r.c} size={44} border={3} />
        <div style={{flex: 1, fontFamily: F1, fontSize: 32, color: '#fff'}}>{nm(r.c).toUpperCase()}</div><div style={{fontFamily: F1, fontSize: 38, color: YEL}}>{r.pts}</div></div>)}</div>
  </AbsoluteFill>;
};
const News: React.FC<{j: number; items: any[]; at: number[]}> = ({j, items, at}) => {
  const f = useCurrentFrame(); const t = f / FPS;
  return <AbsoluteFill style={{background: 'linear-gradient(180deg, #0b1a33 0%, #132c55 100%)', overflow: 'hidden'}}>
    <div style={{position: 'absolute', top: 40, left: 0, right: 0, height: 110, background: '#e63946', display: 'flex', alignItems: 'center', gap: 24, padding: '0 60px', transform: `translateX(${(1 - easeOut(clamp(t / 0.35))) * -1920}px)`}}>
      <div style={{fontFamily: F1, fontSize: 64, color: '#fff', ...stroke(8)}}>📺 NOTICIERO DE LA LIGA</div>
      <div style={{marginLeft: 'auto', fontFamily: F1, fontSize: 40, color: '#fff', background: INK, borderRadius: 12, padding: '0 18px', opacity: Math.sin(t * 5) > 0 ? 1 : 0.6}}>● EN VIVO</div></div>
    <div style={{position: 'absolute', top: 210, left: 120, right: 120, display: 'flex', flexDirection: 'column', gap: 26}}>
      {items.map((n: any, i: number) => {const v = outBack(clamp((t - at[i]) / 0.35)); if (t < at[i]) return null;
        return <div key={i} style={{display: 'flex', alignItems: 'center', gap: 28, ...PANEL, padding: '18px 30px', transform: `translateX(${(1 - v) * 1400}px)`, borderColor: i === 0 ? YEL : '#fff'}}>
          <div style={{fontSize: 80}}>{n.icon}</div><Flag c={n.c} size={120} border={5} />
          <div><div style={{display: 'inline-block', fontFamily: F1, fontSize: 30, color: INK, background: YEL, borderRadius: 8, padding: '0 12px'}}>{n.tag}</div>
            <div style={{fontFamily: F1, fontSize: 56, color: '#fff', lineHeight: 1.05}}>{n.txt}</div></div></div>;})}</div>
    <div style={{position: 'absolute', bottom: 0, left: 0, right: 0, height: 60, background: YEL, display: 'flex', alignItems: 'center', overflow: 'hidden'}}>
      <div style={{whiteSpace: 'nowrap', fontFamily: F1, fontSize: 32, color: INK, transform: `translateX(${1920 - t * 260}px)`}}>LIGA DE NACIONES · LATINOAMÉRICA · JORNADA {j} · 16 SELECCIONES · 1 CORONA · FINAL FOUR PARA LOS 4 PRIMEROS ·</div></div>
  </AbsoluteFill>;
};
const Chat: React.FC<{A: string; B: string; msgs: any[]; at: number[]}> = ({A, B, msgs, at}) => {
  const f = useCurrentFrame(); const t = f / FPS;
  return <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 40%, #2a1f55 0%, #120d2e 70%)', alignItems: 'center', justifyContent: 'center'}}>
    <div style={{position: 'absolute', left: 140, top: 380, transform: 'rotate(-8deg)'}}><Ball c={A} size={200} open={0.15} t={t} /></div>
    <div style={{position: 'absolute', right: 140, top: 380, transform: 'rotate(8deg)'}}><Ball c={B} size={200} open={0.15} t={t} /></div>
    <div style={{width: 760, height: 960, borderRadius: 60, background: '#0b0b12', border: '10px solid #2b2b3a', padding: 26, transform: `translateY(${(1 - outBack(clamp(t / 0.4))) * 900}px)`}}>
      <div style={{height: '100%', borderRadius: 38, background: '#ece5dd', overflow: 'hidden', display: 'flex', flexDirection: 'column'}}>
        <div style={{height: 110, background: '#075e54', display: 'flex', alignItems: 'center', gap: 14, padding: '0 24px'}}>
          <Flag c={A} size={56} border={3} /><Flag c={B} size={56} border={3} />
          <div style={{fontFamily: F1, fontSize: 34, color: '#fff'}}>{(D.teams as any)[A].code} vs {(D.teams as any)[B].code} 🔥</div></div>
        <div style={{flex: 1, padding: 22, display: 'flex', flexDirection: 'column', gap: 18}}>
          {msgs.map((m: any, i: number) => {const st = at[i]; if (t < st - 0.55) return null; const typing = t < st; const left = m.c === A; const v = outBack(clamp((t - st) / 0.25));
            return <div key={i} style={{display: 'flex', flexDirection: left ? 'row' : 'row-reverse', alignItems: 'flex-end', gap: 10}}>
              <Flag c={m.c} size={52} border={3} />
              <div style={{maxWidth: 500, background: left ? '#fff' : '#dcf8c6', borderRadius: 22, padding: '14px 20px', boxShadow: '0 3px 0 rgba(0,0,0,.15)', transform: `scale(${typing ? 1 : v})`, transformOrigin: left ? '0 100%' : '100% 100%'}}>
                {typing ? <div style={{fontFamily: F1, fontSize: 40, color: '#888', letterSpacing: 6}}>{'•'.repeat(1 + Math.floor(t * 6) % 3)}</div> :
                  <><div style={{fontFamily: F1, fontSize: 24, color: col(m.c)}}>{nm(m.c)}</div><div style={{fontFamily: F2, fontWeight: 700, fontSize: 36, color: '#111', lineHeight: 1.15}}>{m.txt}</div></>}</div></div>;})}</div></div></div>
  </AbsoluteFill>;
};
const MapCard: React.FC<{c: any; t: number}> = ({c, t}) => {
  const lt = t - c.t; const inn = outBack(clamp(lt / 0.35)); const o = clamp((c.d - lt) / 0.3);
  if (c.kind === 'vs') return <div style={{position: 'absolute', top: 40, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: o, transform: `scale(${inn})`}}>
    <div style={{...PANEL, display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '10px 34px 14px'}}>
      <div style={{fontFamily: F2, fontWeight: 700, fontSize: 26, color: YEL, letterSpacing: 4}}>{c.label}</div>
      <div style={{display: 'flex', alignItems: 'center', gap: 26, marginTop: 4}}>
        <Flag c={c.A} size={84} border={4} /><div style={{fontFamily: F1, fontSize: 52, color: '#fff'}}>{nm(c.A).toUpperCase()}</div>
        <div style={{fontFamily: F1, fontSize: 60, color: INK, background: YEL, borderRadius: 16, padding: '0 16px', border: '3px solid #fff'}}>VS</div>
        <div style={{fontFamily: F1, fontSize: 52, color: '#fff'}}>{nm(c.B).toUpperCase()}</div><Flag c={c.B} size={84} border={4} />
      </div></div></div>;
  if (c.kind === 'stamp') {
    const u = outBack(clamp(lt / 0.25));
    return <div style={{position: 'absolute', top: 70, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: o}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 22, ...PANEL, padding: '10px 26px', transform: `scale(${0.6 + 0.4 * u})`}}>
        <Flag c={c.A} size={80} border={4} />
        <div style={{fontFamily: F1, fontSize: 52, color: YEL}}>{c.sw}-{c.sl}{c.p ? ' (pen.)' : ''}</div>
        <Flag c={c.B} size={80} border={4} style={{filter: 'grayscale(1) brightness(.8)'}} />
        <div style={{fontFamily: F1, fontSize: 64, color: '#fff', background: '#e63946', border: '4px solid #fff', borderRadius: 14, padding: '0 18px', transform: `rotate(-6deg) scale(${1.8 - 0.8 * u})`}}>ELIMINADA</div>
      </div></div>;
  }
  if (c.kind === 'grid' || c.kind === 'top16') {
    const list: string[] = c.kind === 'grid' ? c.teams : c.teams16;
    const cols = c.kind === 'grid' ? 16 : 8; const sz = c.kind === 'grid' ? 86 : 150;
    const groups = c.kind === 'top16' ? [['LATINOAMÉRICA', 0, 8], ['EUROPA', 8, 14], ['NORTEAMÉRICA', 14, 16]] : null;
    return <AbsoluteFill style={{background: `rgba(10,30,60,${0.72 * o})`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', opacity: o}}>
      <div style={{...PANEL, fontFamily: F1, fontSize: 80, color: YEL, padding: '4px 40px', transform: `scale(${inn})`}}>{c.kind === 'grid' ? c.title : 'LOS 16 MEJORES'}</div>
      {groups ? <div style={{display: 'flex', flexDirection: 'column', gap: 16, marginTop: 22}}>
        {groups.map(([g, a, b]: any) => <div key={g} style={{display: 'flex', alignItems: 'center', gap: 18}}>
          <div style={{fontFamily: F1, fontSize: 34, color: '#fff', width: 320, textAlign: 'right', ...stroke(8)}}>{g}</div>
          {list.slice(a, b).map((x, i) => {const u = outBack(clamp((lt - 0.2 - (a + i) * 0.06) / 0.3)); return <div key={x} style={{transform: `scale(${u})`, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
            <Flag c={x} size={118} border={5} /><div style={{fontFamily: F1, fontSize: 22, color: '#fff', marginTop: 4, ...stroke(6)}}>{nm(x).toUpperCase()}</div></div>;})}
        </div>)}
      </div> :
        <div style={{display: 'grid', gridTemplateColumns: `repeat(${cols}, ${sz}px)`, gap: 14, marginTop: 24}}>
          {list.map((x, i) => {const u = outBack(clamp((lt - 0.15 - i * 0.025) / 0.3)); return <div key={x} style={{transform: `scale(${u})`}}><Flag c={x} size={sz} border={4} /></div>;})}
        </div>}
    </AbsoluteFill>;
  }
  if (c.kind === 'champ') {
    const conf = Array.from({length: 90}, (_, i) => {
      const x = (i * 211) % 1920, sp = 200 + (i * 37) % 220, y = ((lt * sp + i * 97) % 1250) - 120, r = (i * 53) % 360 + lt * 200;
      return <rect key={i} x={x + Math.sin(lt * 3 + i) * 30} y={y} width={14} height={8} fill={[col(c.A), YEL, '#ffffff', '#5fb2f0'][i % 4]} transform={`rotate(${r} ${x} ${y})`} />;
    });
    return <AbsoluteFill style={{opacity: o}}>
      <svg width={1920} height={1080} style={{position: 'absolute'}}>{conf}</svg>
      <div style={{position: 'absolute', top: 130, left: 0, right: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 30, transform: `scale(${inn})`}}>
        <Trophy size={230} /><div style={{transform: `translateY(${-Math.abs(Math.sin(lt * 5)) * 26}px)`}}><Flag c={c.A} size={250} border={10} /></div><Trophy size={230} />
      </div>
      <div style={{position: 'absolute', top: 470, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `scale(${outBack(clamp((lt - 0.2) / 0.4))})`}}>
        <div style={{fontFamily: F1, fontSize: 170, color: '#fff', ...stroke(14), textShadow: '0 12px 0 rgba(0,0,0,.3)', lineHeight: 1}}>¡{nm(c.A).toUpperCase()}!</div>
        <div style={{...PANEL, fontFamily: F1, fontSize: 64, color: YEL, padding: '2px 34px', marginTop: 10}}>CAMPEONA DEL MUNDO</div>
      </div>
    </AbsoluteFill>;
  }
  return null;
};

// ======================= INTRO: sombras pasándose el balón =======================
const IntroShadows: React.FC<{t0: number}> = ({t0}) => {
  const f = useCurrentFrame(); const t = t0 + f / FPS; const I = D.intro as any;
  const {x: cx, y: cy, s} = camAt(t);
  const toS = (x: number, y: number) => [W / 2 + (x - cx) * s, H / 2 + (y - cy) * s];
  const stops = I.stops as any[];
  const els: JSX.Element[] = [];
  let ball: [number, number, number] | null = null;
  const spots: JSX.Element[] = [];
  stops.forEach((st: any, i: number) => {
    if (t < st.appear) return;
    const [sx, sy] = toS(st.x, st.y); const pop = outBack(clamp((t - st.appear) / 0.35));
    const active = t < st.kick + 0.25;
    const fade = active ? 1 : clamp(1 - (t - st.kick - 0.25) / 0.6);
    const cc = col(st.c); const nm_ = String(st.label).split(' · ')[0]; const stars = parseInt(String(st.label).split(' · ')[1] || '0');
    if (fade > 0) spots.push(<circle key={'sp' + i} cx={sx} cy={sy} r={230 * pop} fill={`url(#spot${i})`} opacity={fade * (0.75 + 0.25 * Math.sin(t * 5))} />);
    // pierna: dos toques suaves y la patada final
    let leg = 0;
    if (t >= st.arrive && t < st.kick) {const u = (t - st.arrive) / Math.max(0.01, st.kick - st.arrive); leg = Math.max(0, Math.sin(u * Math.PI * 2 * 2)) * 28;}
    if (t >= st.kick - 0.12 && t < st.kick + 0.18) {const u = (t - st.kick + 0.12) / 0.3; leg = Math.sin(u * Math.PI) * 75;}
    const sc = 2.2 * pop; const bob = Math.sin(t * 7 + i) * 3;
    if (fade > 0) els.push(<g key={'s' + i} transform={`translate(${sx} ${sy + bob}) scale(${sc})`} opacity={fade}>
      <ellipse cx={0} cy={46} rx={34} ry={9} fill="rgba(0,0,0,.5)" />
      <g stroke={cc} strokeWidth={4} strokeLinecap="round" fill="none" opacity={0.95}>
        <line x1={-6} y1={8} x2={-14} y2={44} />
        <line x1={6} y1={8} x2={6 + Math.sin(leg * Math.PI / 180) * 38} y2={8 + Math.cos(leg * Math.PI / 180) * 36} />
      </g>
      <g stroke="#05070d" strokeWidth={10} strokeLinecap="round" fill="none">
        <line x1={-6} y1={8} x2={-14} y2={44} />
        <line x1={6} y1={8} x2={6 + Math.sin(leg * Math.PI / 180) * 38} y2={8 + Math.cos(leg * Math.PI / 180) * 36} />
        <line x1={-12} y1={-26} x2={-30} y2={-2 - leg * 0.15} /><line x1={12} y1={-26} x2={30} y2={-8 + leg * 0.1} />
      </g>
      <path d="M -15 -34 Q 0 -40 15 -34 L 11 10 L -11 10 Z" fill="#05070d" stroke={cc} strokeWidth={3} />
      <circle cx={0} cy={-50} r={13} fill="#05070d" stroke={cc} strokeWidth={3} />
      <g transform="translate(0 -96)" opacity={pop}>
        <rect x={-118} y={-26} width={236} height={50} rx={16} fill={INK} stroke="#fff" strokeWidth={3} />
        <circle cx={-90} cy={-1} r={17} fill="#fff" /><image href={fu(st.c)} x={-105} y={-16} width={30} height={30} clipPath="url(#cpf2)" preserveAspectRatio="xMidYMid slice" />
        <text x={14} y={-3} textAnchor="middle" fontFamily={F1} fontSize={24} fill="#fff">{nm_}</text>
        <text x={14} y={18} textAnchor="middle" fontSize={15} fill={YEL}>{'★'.repeat(stars)}</text></g>
    </g>);
    // dos toques: el balón sube del pie y vuelve
    if (t >= st.arrive && t < st.kick) {
      const u = (t - st.arrive) / Math.max(0.01, st.kick - st.arrive); const z = Math.abs(Math.sin(u * Math.PI * 2)) * 62 * sc;
      ball = [sx + 22 * sc, sy + 30 * sc - z, z];
    }
    const nx = stops[i + 1];
    if (nx && t >= st.kick && t < nx.arrive) {
      const u = (t - st.kick) / (nx.arrive - st.kick); const e = ease(u);
      const [ax, ay] = toS(st.x, st.y); const [bx2, by2] = toS(nx.x, nx.y);
      const h = Math.sin(u * Math.PI) * Math.min(300, Math.hypot(bx2 - ax, by2 - ay) * 0.5);
      ball = [ax + 22 + (bx2 - ax) * e, ay + 30 + (by2 - ay) * e - h, h];
    }
  });
  if (!ball && stops.length) {const last = stops[stops.length - 1]; if (t >= last.kick) {const [lx, ly] = toS(last.x, last.y); ball = [lx + 22, ly + 30 - (t - last.kick) * 1100, 260];}}
  const trail: JSX.Element[] = [];
  if (ball && ball[2] > 20) for (let q = 1; q <= 5; q++) trail.push(<circle key={'tr' + q} cx={ball[0] - 0} cy={ball[1] + q * 0} r={12 - q * 1.6} fill="#fff" opacity={0} />);
  const ttl = (I.title as any[])[0]; const tu = ttl ? (t - ttl.t) : -1;
  return <AbsoluteFill>
    <MapCanvas t={t} />
    <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 30%, rgba(0,10,30,.7) 100%)'}} />
    <svg width={W} height={H} style={{position: 'absolute'}}>
      <defs><radialGradient id="shg" cx="35%" cy="30%"><stop offset="0" stopColor="rgba(255,255,255,.25)" /><stop offset="1" stopColor="rgba(255,255,255,0)" /></radialGradient>
        <clipPath id="cpf2"><circle cx={-90} cy={-1} r={15} /></clipPath>
        {stops.map((st: any, i: number) => <radialGradient key={i} id={`spot${i}`}><stop offset="0" stopColor="rgba(255,244,200,.55)" /><stop offset=".45" stopColor={col(st.c) + '55'} /><stop offset="1" stopColor="rgba(0,0,0,0)" /></radialGradient>)}</defs>
      {spots}{els}{trail}
      {ball && <g transform={`translate(${ball[0]} ${ball[1]})`}>
        <ellipse cx={0} cy={ball[2] * 0.6 + 14} rx={14} ry={5} fill="rgba(0,0,0,.35)" />
        <g transform={`rotate(${t * 720}) scale(${1 + ball[2] / 400})`}><circle r={14} fill="#fff" stroke="#111" strokeWidth={2} /><polygon points="0,-5 4.8,-1.5 3,4.2 -3,4.2 -4.8,-1.5" fill="#111" /></g></g>}
    </svg>
    {ttl && tu >= 0 && tu < ttl.d && <>
      {Object.keys(TEAMS).filter(c => (D as any).teams[c] && (D as any).teams[c].sq).map((c, k) => {const a = k * 2.4 + 0.3; const r = 120 + tu * (520 + (k % 5) * 60); const op = clamp(1.4 - tu / ttl.d * 1.4);
        return <div key={c} style={{position: 'absolute', left: W / 2 + Math.cos(a) * r - 26, top: H / 2 + Math.sin(a) * r * 0.62 - 26, opacity: op, transform: `rotate(${tu * 200 * (k % 2 ? 1 : -1)}deg)`}}><Flag c={c} size={52} border={3} /></div>;})}
      <div style={{position: 'absolute', top: 360, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: clamp(Math.min(tu * 6, (ttl.d - tu) * 6)), transform: `scale(${outBack(clamp(tu * 3))})`}}>
        <div style={{fontFamily: F1, fontSize: 150, color: YEL, ...stroke(16), lineHeight: 1}}>EL MUNDIAL</div>
        <div style={{fontFamily: F1, fontSize: 150, color: '#fff', ...stroke(16), lineHeight: 1}}>MÁS LOCO</div>
        <div style={{...PANEL, fontFamily: F1, fontSize: 44, color: '#fff', marginTop: 18, padding: '2px 30px'}}>32 SELECCIONES · 1 COPA</div></div></>}
  </AbsoluteFill>;
};

// ======================= TABLAS DE GRUPO =======================
const TROW = 92;
const GroupTable: React.FC<{g: string; mode: string; note?: string}> = ({g, mode, note}) => {
  const f = useCurrentFrame(); const t = f / FPS; const S = D.stand[g];
  const rows0 = S.md2 as any[]; const rows1 = S.md3 as any[];
  const post = mode === 'post'; const u = post ? ease(clamp((t - 0.5) / 0.8)) : 0;
  const rows = post ? rows1 : rows0;
  const pos0: Record<string, number> = {}; rows0.forEach((r, i) => pos0[r.c] = i);
  const pos1: Record<string, number> = {}; rows1.forEach((r, i) => pos1[r.c] = i);
  const show = (c: string) => post ? rows1.find(r => r.c === c) : rows0.find(r => r.c === c);
  const cols = ['PJ', 'G', 'E', 'P', 'DG', 'PTS'];
  const enter = outBack(clamp(t / 0.35));
  return <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 40%, #1f5f9e 0%, #123a66 55%, #0a1f3d 100%)', overflow: 'hidden'}}>
    <svg width={W} height={H} style={{position: 'absolute', opacity: 0.12}}>
      <rect x={160} y={110} width={1600} height={860} fill="none" stroke="#fff" strokeWidth={4} /><line x1={960} y1={110} x2={960} y2={970} stroke="#fff" strokeWidth={4} /><circle cx={960} cy={540} r={140} fill="none" stroke="#fff" strokeWidth={4} /></svg>
    {[0, 1].map(s => <div key={s} style={{position: 'absolute', top: -150, [s ? 'right' : 'left']: 120, width: 300, height: 1500, transformOrigin: '50% 0', transform: `rotate(${(s ? -1 : 1) * (16 + 8 * Math.sin(t * 0.8 + s))}deg)`, background: 'linear-gradient(180deg, rgba(255,250,220,.18) 0%, rgba(255,250,220,0) 80%)', filter: 'blur(8px)'}} />)}
    <div style={{position: 'absolute', top: 60, left: 0, right: 0, display: 'flex', justifyContent: 'center', transform: `scale(${enter})`}}>
      <div style={{...PANEL, fontFamily: F1, fontSize: 76, color: YEL, padding: '0 44px'}}>GRUPO {g}</div></div>
    <div style={{position: 'absolute', top: 190, left: 0, right: 0, textAlign: 'center', fontFamily: F2, fontWeight: 700, fontSize: 30, color: '#fff', ...stroke(6)}}>{post ? 'CLASIFICACIÓN FINAL' : 'ASÍ LLEGAN A LA ÚLTIMA JORNADA'}</div>
    <div style={{position: 'absolute', left: 360, top: 260, width: 1200}}>
      <div style={{display: 'flex', height: 50, alignItems: 'center', fontFamily: F1, fontSize: 30, color: '#9fc3ff'}}>
        <div style={{width: 640}} />{cols.map(c => <div key={c} style={{width: 92, textAlign: 'center'}}>{c}</div>)}</div>
      {(rows0 as any[]).map((r0: any) => {
        const c = r0.c; const p = pos0[c] + (pos1[c] - pos0[c]) * u; const r = show(c)!;
        const final = post && t > 1.4; const q = pos1[c] < 2; const out = post ? !q : (r0.pts + 3 < ([...rows0] as any[]).map((x: any) => x.pts).sort((x: number, y: number) => y - x)[1]);
        const fall = out && final ? 1 : 0; const ru = outBack(clamp((t - 0.15 - rows0.indexOf(r0) * 0.08) / 0.3));
        const zone = (post ? pos1[c] : pos0[c]) < 2;
        return <div key={c} style={{position: 'absolute', top: 50 + p * TROW, left: 0, width: 1200, height: TROW - 12, display: 'flex', alignItems: 'center',
          background: zone ? 'linear-gradient(90deg, rgba(47,191,99,.35), rgba(20,33,61,.92) 40%)' : 'rgba(20,33,61,.92)', border: '3px solid rgba(255,255,255,.9)', borderRadius: 18,
          transform: `scale(${ru})`, boxShadow: '0 8px 0 rgba(0,0,0,.3)', filter: fall ? 'grayscale(.8) brightness(.75)' : 'none'}}>
          <div style={{width: 70, textAlign: 'center', fontFamily: F1, fontSize: 44, color: zone ? '#7dffb0' : '#fff'}}>{Math.round(p) + 1}</div>
          <Flag c={c} size={62} border={3} />
          <div style={{width: 488, paddingLeft: 18, fontFamily: F1, fontSize: 42, color: '#fff'}}>{nm(c).toUpperCase()}</div>
          {[r.pj, r.g, r.e, r.p, (r.gf - r.gc > 0 ? '+' : '') + (r.gf - r.gc), r.pts].map((v: any, i: number) => <div key={i} style={{width: 92, textAlign: 'center', fontFamily: F1, fontSize: i === 5 ? 46 : 36, color: i === 5 ? YEL : '#fff'}}>{v}</div>)}
          {final && <div style={{position: 'absolute', right: -150, fontFamily: F1, fontSize: 40, color: '#fff', background: q ? '#2fbf63' : '#e63946', border: '4px solid #fff', borderRadius: 14, padding: '0 16px',
            transform: `scale(${outBack(clamp((t - 1.4 - pos1[c] * 0.12) / 0.25))}) rotate(-4deg)`}}>{q ? '✓ PASA' : '✗ FUERA'}</div>}
          {!post && out && t > 0.8 && <div style={{position: 'absolute', right: -170, fontFamily: F1, fontSize: 32, color: '#fff', background: '#e63946', border: '4px solid #fff', borderRadius: 14, padding: '0 14px', transform: 'rotate(-4deg)'}}>ELIMINADO</div>}
        </div>;
      })}
    </div>
    {note && <div style={{position: 'absolute', bottom: 150, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: clamp((t - 0.6) / 0.3)}}>
      <div style={{fontFamily: F1, fontSize: 44, color: INK, background: YEL, border: '4px solid #fff', borderRadius: 16, padding: '2px 28px', boxShadow: '0 8px 0 rgba(0,0,0,.3)', transform: `scale(${1 + 0.03 * Math.sin(t * 6)})`}}>{note}</div></div>}
  </AbsoluteFill>;
};

// ======================= CUADRO TIPO MUNDIAL =======================
const Bracket7: React.FC<{stage: number}> = ({stage}) => {
  const f = useCurrentFrame(); const t = f / FPS; const BRK = D.bracket7;
  const slot = (c: string | null, x: number, y: number, win: boolean, lose: boolean, key: string, d = 0) => {
    const u = outBack(clamp((t - d) / 0.3));
    return <div key={key} style={{position: 'absolute', left: x, top: y, width: 230, height: 54, display: 'flex', alignItems: 'center', gap: 10, padding: '0 10px', borderRadius: 14,
      background: win ? YEL : INK, border: '3px solid #fff', boxShadow: '0 6px 0 rgba(0,0,0,.3)', transform: `scale(${u})`, opacity: lose ? 0.45 : 1}}>
      {c ? <><Flag c={c} size={38} border={2} /><div style={{fontFamily: F1, fontSize: 24, color: win ? INK : '#fff', whiteSpace: 'nowrap', overflow: 'hidden'}}>{nm(c).toUpperCase()}</div></> :
        <div style={{fontFamily: F1, fontSize: 26, color: 'rgba(255,255,255,.5)', width: '100%', textAlign: 'center'}}>?</div>}</div>;
  };
  const rounds = ['r16', 'qf', 'sf', 'f'] as const;
  const els: JSX.Element[] = []; const lines: JSX.Element[] = [];
  const ys = (r: number, n: number) => Array.from({length: n}, (_, i) => 130 + (i + 0.5) * (880 / n) - 27);
  rounds.forEach((rd, ri) => {
    const pairs = BRK[rd] as any[]; const n = pairs.length;
    pairs.forEach((p: any, i: number) => {
      const left = rd === 'f' ? null : i < n / 2; const k = rd === 'f' ? 0 : (left ? i : i - n / 2);
      const per = rd === 'f' ? 1 : n / 2; const yy = ys(ri, per * 2);
      const x = rd === 'f' ? 845 : left ? 40 + ri * 250 : 1650 - ri * 250;
      const shown = ri <= stage;
      [0, 1].forEach(j => {
        const c = shown ? p.t[j] : null; const done = ri < stage || (stage >= 4);
        const w = done && p.w === c; const l = done && p.w && p.w !== c;
        const y = rd === 'f' ? 420 + j * 120 : yy[k * 2 + j];
        els.push(slot(c, x, y, w, !!l, `${rd}${i}${j}`, ri === stage ? 0.1 + (i * 2 + j) * 0.04 : 0));
      });
    });
  });
  const champ = stage >= 4 ? BRK.champ : null;
  return <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, #2a8fd0 0%, #1a6aa8 55%, #0d3f73 100%)'}}>
    {lines}
    <div style={{position: 'absolute', top: 24, left: 0, right: 0, display: 'flex', justifyContent: 'center', transform: `scale(${outBack(clamp(t / 0.35))})`}}>
      <div style={{...PANEL, fontFamily: F1, fontSize: 64, color: YEL, padding: '0 36px'}}>{['OCTAVOS DE FINAL', 'CUARTOS DE FINAL', 'SEMIFINALES', 'LA GRAN FINAL', 'CAMPEÓN'][stage]}</div></div>
    <div style={{position: 'absolute', left: 860, top: 250, transform: `scale(${1 + 0.04 * Math.sin(t * 3)})`}}><Trophy size={200} /></div>
    {els}
    {champ && <div style={{position: 'absolute', left: 760, top: 700, display: 'flex', alignItems: 'center', gap: 12}}><Flag c={champ} size={80} border={5} /><div style={{fontFamily: F1, fontSize: 52, color: '#fff', ...stroke(8)}}>{nm(champ).toUpperCase()}</div></div>}
  </AbsoluteFill>;
};
// ======================= CUADRO =======================
const BR_ = D.bracket;
const SW = 250, SH = 66;
const Slot: React.FC<{c?: string; x: number; y: number; score?: number | null; win?: boolean; lose?: boolean; glow?: number}> = ({c, x, y, score, win, lose, glow = 0}) => (
  <div style={{position: 'absolute', left: x, top: y, width: SW, height: SH, borderRadius: 14, background: win ? YEL : INK,
    border: `3px solid ${win ? '#fff' : 'rgba(255,255,255,.35)'}`, display: 'flex', alignItems: 'center', gap: 10, padding: '0 12px', opacity: lose ? 0.4 : 1,
    boxShadow: glow ? `0 0 ${30 * glow}px rgba(255,210,63,${glow})` : '0 6px 18px rgba(0,0,0,.4)'}}>
    {c ? <><Flag c={c} size={46} border={2} /><div style={{fontFamily: ANTON, fontSize: 28, color: win ? INK : 'white', flex: 1, whiteSpace: 'nowrap', overflow: 'hidden'}}>{nm(c).toUpperCase()}</div>
      {score != null && <div style={{fontFamily: ANTON, fontSize: 34, color: win ? INK : YEL}}>{score}</div>}</> :
      <div style={{fontFamily: ANTON, fontSize: 30, color: 'rgba(255,255,255,.35)', flex: 1, textAlign: 'center'}}>?</div>}
  </div>
);
const Bracket: React.FC<{stage: number}> = ({stage}) => {
  const f = useCurrentFrame(); const t = f / FPS;
  const title = ['OCTAVOS DE FINAL', 'CUARTOS DE FINAL', 'SEMIFINALES', 'LA GRAN FINAL'][stage];
  // columnas: octavos (x 40 / 1630), cuartos (330 / 1340), semis (620 / 1050), final (835)
  const colX = [[40, 1630], [330, 1340], [620, 1050]];
  const ys16 = [150, 230, 340, 420, 560, 640, 750, 830];
  const rounds = ['r16', 'qf', 'sf'];
  const slots: JSX.Element[] = [];
  const lines: JSX.Element[] = [];
  const adv = ease(clamp((t - 0.4) / 0.6));
  const ysFor = (r: number) => {let ys = ys16; for (let k = 0; k < r; k++) {const n: number[] = []; for (let i = 0; i < ys.length; i += 2) n.push((ys[i] + ys[i + 1]) / 2); ys = n;} return ys;};
  for (let r = 0; r < 3; r++) {
    const pairs = BR_[rounds[r]] as string[][]; const keys = BR_.keys[rounds[r]] as string[];
    const half = pairs.length / 2;
    pairs.forEach((p, mi) => {
      const side = mi < half ? 0 : 1; const local = mi % half;
      const ys = ysFor(r); const y0 = ys[local * 2], y1 = ys[local * 2 + 1];
      const x = colX[r][side];
      const shown = stage >= r; const played = stage > r;
      p.forEach((c, k) => {
        const y = k === 0 ? y0 : y1;
        if (!shown) {slots.push(<Slot key={`${r}${mi}${k}`} x={x} y={y} />); return;}
        let px = x, py = y, glow = 0;
        if (stage === r && r > 0) {
          // llega desde la ronda anterior
          const pr = rounds[r - 1]; const ppairs = BR_[pr] as string[][]; const pk = BR_.keys[pr] as string[];
          const pi = ppairs.findIndex(pp => pp.includes(c)); const ph = ppairs.length / 2; const ps = pi < ph ? 0 : 1; const pl = pi % ph;
          const pys = ysFor(r - 1); const py0 = pys[pl * 2 + (ppairs[pi][0] === c ? 0 : 1)];
          px = colX[r - 1][ps] + (x - colX[r - 1][ps]) * adv; py = py0 + (y - py0) * adv; glow = Math.sin(Math.PI * adv);
        }
        const key = keys[mi]; const win = played && BR_.win[key] === c; const lose = played && BR_.win[key] !== c;
        const sc = played ? BR_.score[key][k] : null;
        slots.push(<Slot key={`${r}${mi}${k}`} c={c} x={px} y={py} score={sc} win={win} lose={lose} glow={glow} />);
      });
      const hot = played; const cx2 = side === 0 ? x + SW : x; const nx = r < 2 ? colX[r + 1][side] + (side === 0 ? 0 : SW) : (side === 0 ? 835 : 835 + SW);
      const ny = r < 2 ? (ysFor(r + 1)[Math.floor(local / 2) * 2 + (local % 2)] + SH / 2) : (side === 0 ? 470 + SH / 2 : 560 + SH / 2);
      [y0, y1].forEach((yy, k) => lines.push(<path key={`l${r}${mi}${k}`} d={`M ${cx2} ${yy + SH / 2} H ${(cx2 + nx) / 2} V ${ny} H ${nx}`} fill="none" stroke={hot ? YEL : 'rgba(255,255,255,.3)'} strokeWidth={hot ? 5 : 3} />));
    });
  }
  // final
  ['AR', 'ES'].forEach((c, k) => {
    const y = k === 0 ? 470 : 560;
    if (stage < 3) {slots.push(<Slot key={`f${k}`} x={835} y={y} />); return;}
    const pk = BR_.keys.sf[k]; const pys = [ (ysFor(2)[0]), (ysFor(2)[1]) ];
    const sp = (BR_.sf as string[][])[k]; const py0 = pys[sp[0] === c ? 0 : 1]; const sx = colX[2][k];
    slots.push(<Slot key={`f${k}`} c={c} x={sx + (835 - sx) * adv} y={py0 + (y - py0) * adv} glow={Math.sin(Math.PI * adv)} />);
  });
  return <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, #2a8fd0 0%, #1a6aa8 55%, #0d3f73 100%)'}}>
    <div style={{position: 'absolute', top: 24, left: 0, right: 0, display: 'flex', justifyContent: 'center', transform: `scale(${outBack(clamp(t / 0.35))})`}}><div style={{...PANEL, fontFamily: ANTON, fontSize: 74, color: YEL, padding: '0 36px'}}>{title}</div></div>
    <div style={{position: 'absolute', left: 960 - 80, top: 290, transform: `translateY(${Math.sin(t * 3) * 6}px)`}}><Trophy size={160} /></div>
    <svg width={1920} height={1080} style={{position: 'absolute'}}>{lines}</svg>
    {slots}
  </AbsoluteFill>;
};

// ======================= PARTIDO =======================
const X0 = 100, X1 = 1600, Y0 = 220, Y1 = 960, YM = 590, GH = 72, R = 22, RB = 9;
const IP = 0, IH = 44, IB = 66, IC = 70, IM = 73, ISA = 74, ISB = 75, IPH = 76, ISL = 77, ICUT = 78, IDN = 79, ICAR = 80;
const DORSAL = [1, 2, 4, 5, 3, 8, 6, 10, 7, 9, 11];
const SEATS = Array.from({length: 66}, (_, i) => ({x: 140 + (i % 22) * 68 + (Math.floor(i / 22) % 2 ? 34 : 0), y: 40 + Math.floor(i / 22) * 58}));
const rnd = (s: number) => {const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x);};
const Goals: React.FC<{rip: number[]}> = ({rip}) => {
  const goal = (gx: number, s: number, r: number) => {
    const back = gx - s * 34; const bulge = -s * r * 16;
    return <g>
      <path d={`M ${gx} ${YM - GH} L ${back} ${YM - GH + 4} Q ${back + bulge} ${YM} ${back} ${YM + GH - 4} L ${gx} ${YM + GH} Z`} fill="url(#net)" stroke="#e8e8e8" strokeWidth={3} />
      <line x1={gx} y1={YM - GH} x2={gx} y2={YM + GH} stroke="rgba(255,255,255,.9)" strokeWidth={3} />
      <circle cx={gx} cy={YM - GH} r={6.5} fill="white" stroke="#888" strokeWidth={1.5} /><circle cx={gx} cy={YM + GH} r={6.5} fill="white" stroke="#888" strokeWidth={1.5} />
    </g>;
  };
  return <g>{goal(X0, 1, rip[0])}{goal(X1, -1, rip[1])}</g>;
};
// cara sencilla en SVG (entrenadores y aficionados)
const Face: React.FC<{r: number; mood: string; t: number}> = ({r, mood, t}) => {
  const e = r * 0.28, ey = -r * 0.12, er = r * 0.13;
  const blink = (Math.floor(t * 1.3) % 5 === 0 && (t * 1.3) % 1 < 0.12) ? 0.15 : 1;
  const mouth = mood === 'happy' ? <path d={`M ${-r * 0.32} ${r * 0.18} Q 0 ${r * 0.62} ${r * 0.32} ${r * 0.18} Z`} fill="#3a0d0d" stroke="#111" strokeWidth={r * 0.05} />
    : mood === 'sad' ? <path d={`M ${-r * 0.28} ${r * 0.42} Q 0 ${r * 0.12} ${r * 0.28} ${r * 0.42}`} fill="none" stroke="#111" strokeWidth={r * 0.08} strokeLinecap="round" />
    : mood === 'shout' || mood === 'angry' ? <ellipse cx={0} cy={r * 0.32} rx={r * 0.2} ry={r * (0.16 + 0.08 * Math.abs(Math.sin(t * 14)))} fill="#3a0d0d" stroke="#111" strokeWidth={r * 0.05} />
    : <path d={`M ${-r * 0.22} ${r * 0.3} L ${r * 0.22} ${r * 0.3}`} stroke="#111" strokeWidth={r * 0.08} strokeLinecap="round" />;
  return <g>
    {[-1, 1].map(s => <g key={s}><ellipse cx={s * e} cy={ey} rx={er * 1.25} ry={er * 1.25 * blink} fill="white" stroke="#111" strokeWidth={r * 0.04} />
      <circle cx={s * e + (mood === 'sad' ? 0 : r * 0.03)} cy={ey + (mood === 'sad' ? r * 0.05 : 0)} r={er * 0.6 * blink} fill="#111" />
      {(mood === 'angry' || mood === 'shout') && <line x1={s * e - s * er * 1.4} y1={ey - er * 2.1} x2={s * e + s * er * 0.6} y2={ey - er * 1.3} stroke="#111" strokeWidth={r * 0.08} strokeLinecap="round" />}
      {mood === 'sad' && <line x1={s * e - s * er * 1.2} y1={ey - er * 1.4} x2={s * e + s * er * 0.8} y2={ey - er * 2.0} stroke="#111" strokeWidth={r * 0.07} strokeLinecap="round" />}
    </g>)}
    {mouth}
    {mood === 'sad' && <path d={`M ${r * 0.42} ${-r * 0.05} q ${r * 0.08} ${r * 0.16} 0 ${r * 0.2} q ${-r * 0.08} ${-r * 0.04} 0 ${-r * 0.2}`} fill="#7fd0ff" />}
  </g>;
};
const Token: React.FC<{c: string; i: number; head: number; carrier: boolean; kick: number; kang: number; dorsal: number; down: boolean; booked: string; fresh: number; t: number; lose: boolean; star?: boolean}> =
  ({c, i, head, carrier, kick, kang, dorsal, down, booked, fresh, t, lose, star}) => {
  const gk = i % 11 === 0; const ring = gk ? '#ffb300' : col(c); const rd = dark(ring, 0.4);
  const light = ring.toLowerCase() === '#f2f2f2' || ring.toLowerCase() === '#ffffff';
  const kx = Math.cos(kang) * 4 * kick, ky = Math.sin(kang) * 4 * kick;
  const body = <>
    {star && <g><circle r={R + 15 + 2 * Math.sin(t * 6)} fill="rgba(255,210,63,.28)" /><circle r={R + 10} fill="none" stroke="#ffd23f" strokeWidth={3} strokeDasharray="6 7" transform={`rotate(${t * 90})`} />
      {[0, 1, 2].map(q => {const a = t * 2.2 + q * 2.09; return <path key={q} transform={`translate(${Math.cos(a) * (R + 13)} ${Math.sin(a) * (R + 13)}) scale(.55)`} d="M0 -9 L2.6 -2.6 L9 0 L2.6 2.6 L0 9 L-2.6 2.6 L-9 0 L-2.6 -2.6 Z" fill="#fff6c2" />;})}</g>}
    {carrier && <circle r={R + 9} fill="none" stroke="rgba(255,255,255,.75)" strokeWidth={2.5} />}
    {fresh > 0 && <circle r={R + 8 + 4 * Math.sin(t * 9)} fill="none" stroke="#3ddc84" strokeWidth={3} opacity={fresh} />}
    {kick > 0.02 && <circle r={R + 4 + 14 * (1 - kick)} fill="none" stroke="white" strokeWidth={3.5 * kick} opacity={kick} />}
    <circle r={R + 3} fill={ring} stroke={light ? '#7a7a7a' : rd} strokeWidth={2} />
    <image href={fu(c)} x={-(R - 3)} y={-(R - 3)} width={2 * (R - 3)} height={2 * (R - 3)} clipPath="url(#cpi)" preserveAspectRatio="xMidYMid slice" style={lose ? {filter: 'grayscale(.8) brightness(.8)'} : undefined} />
    <circle r={R - 3} fill="none" stroke="white" strokeWidth={2} />
    <path d={`M ${-R + 6} -4 A ${R - 6} ${R - 6} 0 0 1 4 ${-R + 6}`} fill="none" stroke="rgba(255,255,255,.45)" strokeWidth={3} strokeLinecap="round" />
    {!down && <g transform={`rotate(${head})`}><path d={`M ${R + 3} -5 L ${R + 10} 0 L ${R + 3} 5 Z`} fill={light ? '#333' : 'white'} /></g>}
    <g transform={`translate(${R * 0.72} ${R * 0.72})`}>
      <circle r={8.5} fill={INK} stroke="white" strokeWidth={1.6} />
      <text y={4} textAnchor="middle" fontFamily={ANTON} fontSize={11} fill="white">{dorsal}</text>
    </g>
    {booked && <rect x={-R * 0.95} y={-R * 1.05} width={9} height={12} rx={1.5} fill={booked === 'r' ? '#e63946' : '#ffd23f'} stroke="#111" strokeWidth={1} transform={`rotate(-12 ${-R * 0.9} ${-R})`} />}
  </>;
  if (down) return <g>
    <g transform="scale(1 0.62) rotate(80)" opacity={0.95}>{body}</g>
    {[0, 1, 2].map(q => {const a = t * 5 + q * 2.1; return <text key={q} x={Math.cos(a) * 20} y={-26 + Math.sin(a) * 6} fontSize={14} textAnchor="middle">⭐</text>;})}
  </g>;
  return <g transform={`translate(${kx} ${ky})`}>{body}</g>;
};
// entrenador en la banda: traje + cabeza con bandera y cara
const Coach: React.FC<{c: string; mood: string; t: number; jump: number}> = ({c, mood, t, jump}) => {
  const arms = mood === 'happy' ? -1 : mood === 'shout' ? Math.sin(t * 12) : mood === 'sad' ? 0.6 : 0.2;
  return <g transform={`translate(0 ${-jump})`}>
    <ellipse cx={0} cy={44 + jump} rx={26} ry={8} fill="rgba(0,0,0,.35)" />
    <path d="M -24 40 Q -26 6 0 4 Q 26 6 24 40 Z" fill="#1d2433" stroke="#0b0f18" strokeWidth={2} />
    <path d="M -5 6 L 0 26 L 5 6 Z" fill="#fff" /><path d="M -2 8 L 0 22 L 2 8 Z" fill={col(c)} />
    {[-1, 1].map(s => {const up = s === 1 ? arms : (mood === 'happy' ? -1 : mood === 'sad' ? 0.6 : 0.1);
      const ex = s * 30, ey = up < 0 ? -30 : up > 0.5 ? -22 : 20 - 30 * up; return <line key={s} x1={s * 20} y1={14} x2={ex} y2={ey} stroke="#1d2433" strokeWidth={9} strokeLinecap="round" />;})}
    <g transform="translate(0 -20)">
      <circle r={24} fill="#fff" />
      <image href={fu(c)} x={-21} y={-21} width={42} height={42} clipPath="url(#cpc)" preserveAspectRatio="xMidYMid slice" />
      <circle r={21} fill="none" stroke="#fff" strokeWidth={2.5} />
      <Face r={21} mood={mood} t={t} />
    </g>
  </g>;
};

const MatchScene: React.FC<{k: string; t0: number}> = ({k, t0}) => {
  const fr = useCurrentFrame(); const m = D.matches[k]; const FR = m.frames as number[][];
  const f = Math.min(fr, FR.length - 1); const F = FR[f]; const P = FR[Math.max(0, f - 1)];
  const t = f / FPS; const A = m.A, B = m.B; const team = (i: number) => (i < 11 ? A : B);
  const minute = F[IM], sA = F[ISA], sB = F[ISB], ph = F[IPH], slow = F[ISL] / 100;
  const goals = (m.goals as any[]); const realGoals = goals.filter(g => !g.nul);
  const big = m.phase === 'sf' || m.phase === 'f';
  const firstPost = FR.findIndex(x => x[IPH] === 4);
  const winSide = m.win === A ? 0 : 1;
  // ---- estado derivado ----
  const subbed = (i: number) => (m.subs as any[]).some((s: any) => s.i === i && s.f <= f);
  const pname = (i: number) => {const sq = i < 11 ? m.sqA : m.sqB; return subbed(i) || !sq ? '#' + dorsalOf(i) : sq[i % 11];};
  const isStar = (i: number) => {const st = i < 11 ? m.starA : m.starB; return st !== undefined && !subbed(i) && st === i % 11;};
  const dorsalOf = (i: number) => {let d = DORSAL[i % 11]; for (const s of m.subs as any[]) if (s.i === i && s.f <= f) d = s.inn; return d;};
  const freshOf = (i: number) => {for (const s of m.subs as any[]) if (s.i === i && f >= s.f) {const nextG = realGoals.find(g => g.f > s.f); const end = nextG ? nextG.f + 60 : s.f + 400; if (f < end) return 0.9;} return 0;};
  const bookedOf = (i: number) => {let b = ''; for (const x of m.fouls as any[]) if (x.by === i && x.f + 40 <= f) b = x.kind === 'r' ? 'r' : (x.kind === 'y' ? 'y' : b); return b;};
  const isDown = (i: number) => ((F[IDN] >> i) & 1) === 1;
  // ---- salida al campo (túnel) ----
  const walk = (i: number, x: number, y: number): [number, number] => {
    if (ph !== 0) return [x, y];
    const d = (i % 11) * 0.07 + (i >= 11 ? 0.035 : 0); const u = ease(clamp((t - 0.25 - d) / 1.25));
    const tx = 850 + (i >= 11 ? 26 : -26), ty = Y1 + 90;
    return [tx + (x - tx) * u, ty + (y - ty) * u];
  };
  let shx = 0, shy = 0;
  for (const g of realGoals) {const u = (f - g.f) / FPS; if (u >= 0 && u < 0.4) {const a = (1 - u / 0.4) * 7; shx += Math.sin(u * 90) * a; shy += Math.cos(u * 77) * a;}}
  const tense = big && ph === 1 && minute >= 78;
  if (tense) {shx += Math.sin(t * 31) * 1.2; shy += Math.cos(t * 27) * 1.2;}
  const rip = [0, 0];
  for (const g of goals) {const u = (f - g.f) / FPS; if (u >= 0 && u < 1.2) {const s = g.side === 0 ? 1 : 0; rip[s] = Math.max(rip[s], Math.exp(-u * 3.2) * Math.cos(u * 17));}}
  for (const p of (m.pens || []) as any[]) {const u = (f - (p.kf ?? p.f)) / FPS - 0.2; if (p.ok && u >= 0 && u < 1.2) rip[1] = Math.max(rip[1], Math.exp(-u * 3.2) * Math.cos(u * 17));}
  const others = ['BR', 'AR', 'MX', 'ES', 'US', 'FR', 'DE', 'GB', 'UY', 'CO'].filter(c => c !== A && c !== B);
  const fans = SEATS.map((s_, i) => s_.x < 850 ? A : B); void others;
  const danger = clamp(1 - (Math.min(Math.abs(F[IB] - X0), Math.abs(F[IB] - X1)) - 150) / 400);
  const atk = Math.abs(F[IB] - X1) < Math.abs(F[IB] - X0) ? A : B;
  const wavePos = big && (ph === 1 || ph === 3) ? ((t % 9) / 2.2) : -9;
  const fanY = (c: string, i: number) => {
    let y = Math.sin(t * 2.2 + i * 1.7) * 2.5;
    if (ph === 1 && c === atk) y -= Math.abs(Math.sin(t * 7 + i)) * 7 * danger;
    const wx = (SEATS[i].x - 440) / 900; const wd = Math.abs(wx - wavePos); if (wd < 0.12) y -= 26 * (1 - wd / 0.12);
    for (const g of realGoals) {const u = (f - g.f) / FPS / 2.2; if (u >= 0 && u < 1) y -= Math.abs(Math.sin((f - g.f) / FPS * 11 + i)) * ((g.side === 0 ? A : B) === c ? 28 : 3) * (1 - u);}
    if (ph === 4 && c === m.win) y -= Math.abs(Math.sin(t * 10 + i)) * 24;
    return y;
  };
  // bengalas: humo del color del equipo que marca
  const flares: JSX.Element[] = [];
  for (const g of realGoals) {const u = (f - g.f) / FPS; if (u < 0 || u > 3.2) continue; const c = g.side === 0 ? A : B;
    SEATS.forEach((s, i) => {if (fans[i] !== c || i % 3 !== 0) return;
      for (let q = 0; q < 7; q++) {const a = (u * 0.9 + q * 0.14) % 1; const x = s.x + Math.sin(q * 3 + i + u * 2) * 18 * a; const y = s.y - 20 - a * 120;
        flares.push(<circle key={`fl${g.f}-${i}-${q}`} cx={x} cy={y} r={10 + a * 26} fill={col(c)} opacity={0.32 * (1 - a) * clamp((3.2 - u) / 0.8)} />);}
      flares.push(<circle key={`fs${g.f}-${i}`} cx={s.x + 14} cy={s.y - 24} r={5 + Math.sin(u * 40 + i) * 2} fill="#ffdf7a" opacity={clamp((3 - u) / 0.6)} />);
    });}
  const kickOf: Record<number, [number, number]> = {};
  for (const kk of m.kicks as any[]) {const d = f - kk[0]; if (d >= 0 && d < 8) kickOf[kk[1]] = [1 - d / 8, kk[2] * Math.PI / 180];}
  const carrier = ph === 1 && F[IB + 2] <= 12 ? F[ICAR] : -1;
  const lose = (i: number) => ph === 4 && (i < 11 ? 0 : 1) !== winSide;
  const hop = (i: number) => ph === 4 && (i < 11 ? 0 : 1) === winSide ? Math.abs(Math.sin(t * 9 + i * 1.3)) * 16 : 0;
  // ---- entrenadores ----
  const coachMood = (side: number) => {
    const c = side === 0 ? A : B;
    if (ph === 4) return c === m.win ? 'happy' : 'sad';
    const lg = goals.filter(g => g.f <= f && f - g.f < 110).pop();
    if (lg) return lg.nul ? ((lg.side === side) ? 'angry' : 'happy') : (lg.side === side ? 'happy' : 'sad');
    const fo = (m.fouls as any[]).find(x => f >= x.f && f - x.f < 70); if (fo) return Math.floor(fo.by / 11) === side ? 'angry' : 'shout';
    if (ph === 1 && danger > 0.6) return atk === c ? 'shout' : 'angry';
    return 'idle';
  };
  const coachJump = (side: number) => coachMood(side) === 'happy' ? Math.abs(Math.sin(t * 9 + side)) * 18 : 0;
  const bx = F[IB];
  const coachX = [760 + clamp((bx - 850) * 0.12, -90, 90) + Math.sin(t * 0.7) * 10, 940 + clamp((bx - 850) * 0.12, -90, 90) + Math.sin(t * 0.8 + 1) * 10];
  const world = (FF: number[], camx: number, camy: number, cz: number, ox = 0, oy = 0, replay = false) => {
    const bz = FF[IB + 2]; const hidden = bz < 0;
    const PF = replay ? FF : P;
    const bsp = Math.hypot(FF[IB] - PF[IB], FF[IB + 1] - PF[IB + 1]) * FPS;
    const trail: JSX.Element[] = [];
    if (!replay && !hidden && bsp > 420 && !F[ICUT]) for (let q = 1; q <= 5; q++) {
      const Q = FR[Math.max(0, f - q)]; if (Q[IB + 2] < 0 || Q[ICUT]) break;
      trail.push(<circle key={q} cx={Q[IB]} cy={Q[IB + 1] - Math.max(0, Q[IB + 2]) * 0.5} r={RB * (1 - q * 0.12)} fill="white" opacity={0.28 * (1 - q / 6) * clamp((bsp - 420) / 400)} />);
    }
    const pos = (i: number): [number, number] => replay ? [FF[2 * i], FF[2 * i + 1]] : walk(i, FF[2 * i], FF[2 * i + 1]);
    return <g transform={`translate(${960 + ox} ${540 + oy}) scale(${cz}) translate(${-camx} ${-camy})`}>
      <rect x={-900} y={-700} width={3600} height={2500} fill="#16261a" />
      <image href={staticFile('futbol/pitch_nl.jpg')} x={-200} y={-150} width={2100} height={1310} />
      {m.wx === 'snow' && <rect x={X0 - 60} y={Y0 - 40} width={X1 - X0 + 120} height={Y1 - Y0 + 80} fill="rgba(255,255,255,.42)" />}
      {m.wx === 'rain' && <rect x={X0 - 60} y={Y0 - 40} width={X1 - X0 + 120} height={Y1 - Y0 + 80} fill="url(#wet)" />}
      <Goals rip={replay ? [0, 0] : rip} />
      {[[X0, Y0], [X1, Y0], [X0, Y1], [X1, Y1]].map(([x, y], i) => <g key={'cf' + i} transform={`translate(${x} ${y})`}>
        <line x1={0} y1={0} x2={0} y2={-30} stroke="#fff" strokeWidth={2.5} /><path d={`M 0 -30 L ${16 + Math.sin(t * 6 + i) * 3} -24 L 0 -18 Z`} fill={YEL} stroke="#000" strokeWidth={0.8} /></g>)}
      {!replay && <g opacity={0.55}><rect x={X0} y={8} width={750} height={176} rx={18} fill={col(A)} /><rect x={850} y={8} width={750} height={176} rx={18} fill={col(B)} /><rect x={X0} y={8} width={1500} height={176} rx={18} fill="url(#standShade)" /></g>}
      {!replay && fans.map((c, i) => c ? <g key={i} transform={`translate(${SEATS[i].x} ${SEATS[i].y - 8 + fanY(c, i)})`}>
        <ellipse cx={0} cy={26 - fanY(c, i)} rx={16} ry={5} fill="rgba(0,0,0,.35)" />
        <image href={fu(c)} x={-19} y={-19} width={38} height={38} clipPath="url(#cpf)" preserveAspectRatio="xMidYMid slice" />
        <circle r={19} fill="none" stroke="white" strokeWidth={2.5} />
        <circle cx={-6} cy={-3} r={3.2} fill="white" /><circle cx={6} cy={-3} r={3.2} fill="white" /><circle cx={-6} cy={-3} r={1.6} fill="#111" /><circle cx={6} cy={-3} r={1.6} fill="#111" />
        {i % 3 === 0 && <g transform={`rotate(${Math.sin(t * 6 + i) * 16}) translate(14 -30)`}><line x1={0} y1={0} x2={0} y2={22} stroke="#ddd" strokeWidth={2} /><rect x={0} y={0} width={18} height={12} fill={col(c)} stroke="#000" strokeWidth={0.8} /></g>}
      </g> : null)}
      {!replay && flares}
      {/* banquillos */}
      {!replay && [0, 1].map(s => <g key={'co' + s}>
        <rect x={(s === 0 ? 650 : 900) - 40} y={Y1 + 34} width={150} height={20} rx={6} fill="rgba(0,0,0,.35)" />
        <g transform={`translate(${coachX[s]} ${Y1 + 62})`}><Coach c={s === 0 ? A : B} mood={coachMood(s)} t={t + s} jump={coachJump(s)} /></g></g>)}
      {Array.from({length: 22}).map((_, i) => {const [x, y] = pos(i); return x < -5000 ? null : <ellipse key={'s' + i} cx={x + 3} cy={y + 6} rx={R + 2} ry={(R + 2) * 0.62} fill="rgba(0,0,0,.25)" />;})}
      {Array.from({length: 22}).map((_, i) => {
        const [x, y] = pos(i);
        if (x < -5000) {
          // expulsado: se desvanece donde estaba
          const pf = FR.slice(Math.max(0, f - 40), f).reverse().find(q => q[2 * i] > -5000);
          if (!pf || replay) return null; const back = f - FR.lastIndexOf(pf, f); const o = clamp(1 - back / 40);
          return <g key={i} transform={`translate(${pf[2 * i]} ${pf[2 * i + 1] + back * 1.5})`} opacity={o}><Token c={team(i)} i={i} head={90} carrier={false} kick={0} kang={0} dorsal={dorsalOf(i)} down={false} booked="r" fresh={0} t={t} lose={true} /></g>;
        }
        const kk = replay ? undefined : kickOf[i];
        const dv = replay ? null : (m.dives as any[]).find((d: any) => d[1] === i && f >= d[0] && f - d[0] < 22);
        if (dv) {const u = (f - dv[0]) / 22; const st = Math.sin(Math.min(1, u * 1.6) * Math.PI / 2) * (1 - Math.max(0, u - 0.7) / 0.3 * 0.6);
          return <g key={i} transform={`translate(${x} ${y}) rotate(${dv[2]}) scale(${1 + 0.45 * st} ${1 - 0.3 * st}) rotate(${-dv[2]})`}>
            <Token c={team(i)} i={i} head={dv[2]} carrier={false} kick={0} kang={0} dorsal={dorsalOf(i)} down={false} booked={bookedOf(i)} fresh={0} t={t} lose={false} star={isStar(i)} /></g>;}
        return <g key={i} transform={`translate(${x} ${y - (replay ? 0 : hop(i))})`}>
          <Token c={team(i)} i={i} head={FF[IH + i]} carrier={!replay && i === carrier} kick={kk ? kk[0] : 0} kang={kk ? kk[1] : 0} dorsal={dorsalOf(i)} star={isStar(i)}
            down={((FF[IDN] >> i) & 1) === 1} booked={bookedOf(i)} fresh={replay ? 0 : freshOf(i)} t={t} lose={!replay && lose(i)} /></g>;})}
      {trail}
      {!replay && (m.impacts as any[]).filter((d: any) => f >= d[0] && f - d[0] < 12).map((d: any) => {const u = (f - d[0]) / 12;
        return <g key={'im' + d[0]} transform={`translate(${d[1]} ${d[2]})`} opacity={1 - u}>
          <circle r={14 + 40 * u} fill="none" stroke="#fff" strokeWidth={5 * (1 - u)} />
          {Array.from({length: 8}).map((_, q) => {const a = q * Math.PI / 4; return <line key={q} x1={Math.cos(a) * (10 + 20 * u)} y1={Math.sin(a) * (10 + 20 * u)} x2={Math.cos(a) * (22 + 34 * u)} y2={Math.sin(a) * (22 + 34 * u)} stroke={YEL} strokeWidth={5} strokeLinecap="round" />;})}</g>;})}
      {!replay && ((m.ext && m.ext[f]) || []).map((e: any, q: number) => e[2] === 'medic' ?
        <g key={'md' + q} transform={`translate(${e[0]} ${e[1]})`}><ellipse cx={3} cy={8} rx={21} ry={12} fill="rgba(0,0,0,.25)" /><circle r={19} fill="#fff" stroke="#c22" strokeWidth={3} />
          <path d="M -8 0 h16 M 0 -8 v16" stroke="#e63946" strokeWidth={6} strokeLinecap="round" /></g> :
        <g key={'st' + q} transform={`translate(${e[0]} ${e[1]})`}><rect x={-40} y={-13} width={80} height={26} rx={6} fill="#f4f4f4" stroke="#c22" strokeWidth={3} />
          {e[2] === 'stretcher_full' && (() => {const inj = (m.fouls as any[]).filter((x: any) => x.kind === 'inj' && x.f <= f).pop(); const c = inj ? team(inj.on) : A;
            return <g transform="rotate(90) scale(0.62 1)"><circle r={R} fill={col(c)} /><image href={fu(c)} x={-(R - 3)} y={-(R - 3)} width={2 * (R - 3)} height={2 * (R - 3)} clipPath="url(#cpi)" preserveAspectRatio="xMidYMid slice" /></g>;})()}
        </g>)}
      {!hidden && <>
        <ellipse cx={FF[IB] + bz * 0.3} cy={FF[IB + 1] + 4 + bz * 0.15} rx={RB * (1 - bz / 300)} ry={RB * 0.65 * (1 - bz / 300)} fill={`rgba(0,0,0,${Math.max(0.1, 0.35 - bz / 400)})`} />
        <g transform={`translate(${FF[IB]} ${FF[IB + 1] - bz * 0.5}) scale(${1 + Math.min(bz, 120) / 300}) rotate(${FF[IB + 3]})`}>
          <circle r={RB} fill={m.wx === 'snow' ? '#ff8a1f' : 'white'} stroke="#1a1a1a" strokeWidth={1.6} />
          <polygon points="0,-3.4 3.2,-1 2,2.8 -2,2.8 -3.2,-1" fill="#1a1a1a" />
          <path d="M 0 -3.4 L 0 -8.6 M 3.2 -1 L 8.2 -2.6 M 2 2.8 L 5 7 M -2 2.8 L -5 7 M -3.2 -1 L -8.2 -2.6" stroke="#1a1a1a" strokeWidth={1.1} />
        </g></>}
    </g>;
  };
  const defs = <defs><linearGradient id="standShade" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="rgba(0,0,0,.55)" /><stop offset="1" stopColor="rgba(0,0,0,.05)" /></linearGradient><clipPath id="cpi"><circle r={R - 3} /></clipPath><clipPath id="cpf"><circle r={19} /></clipPath><clipPath id="cpc"><circle r={21} /></clipPath>
    <pattern id="net" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="rgba(255,255,255,.08)" /><path d="M0 0 L8 8 M8 0 L0 8" stroke="rgba(255,255,255,.55)" strokeWidth="1" /></pattern>
    <linearGradient id="wet" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="rgba(40,70,110,.35)" /><stop offset=".5" stopColor="rgba(160,200,255,.12)" /><stop offset="1" stopColor="rgba(40,70,110,.35)" /></linearGradient></defs>;
  // ---- VAR: repetición con la línea ----
  const vr = (m.var as any[]).find(v => ph === 5 && v.f_pass < f);
  let mainCam = [F[IC], F[IC + 1], F[IC + 2] / 1000];
  let worldFrame = F; let replayMode = false; let varUI = null;
  if (vr) {
    let s0 = f; while (s0 > 0 && FR[s0 - 1][IPH] === 5) s0--; const vt = (f - s0) / FPS; const vd = 4.2 / 0.95;
    replayMode = vt > 0.55 && vt < vd - 0.2;
    const ru = clamp((vt - 0.55) / 1.6); const rf = Math.round(vr.f_pass - 36 + 36 * ease(ru)); worldFrame = FR[Math.max(0, rf)];
    mainCam = [clamp((vr.line + vr.atk) / 2, -200 + 960 / 2.2, 1900 - 960 / 2.2), clamp(worldFrame[2 * vr.pl + 1], -150 + 540 / 2.2, 1160 - 540 / 2.2), 2.2];
    const lineOn = clamp((vt - 2.2) / 0.3), stamp = clamp((vt - 2.8) / 0.2);
    const toX = (x: number) => 960 + (x - mainCam[0]) * mainCam[2];
    varUI = <>
      <div style={{position: 'absolute', inset: 0, background: replayMode ? 'rgba(10,20,60,.18)' : 'rgba(10,20,60,.35)'}} />
      {replayMode && <svg width={1920} height={1080} style={{position: 'absolute'}}>
        <line x1={toX(vr.line)} y1={0} x2={toX(vr.line)} y2={1080 * lineOn} stroke="#3db7ff" strokeWidth={6} />
        <line x1={toX(vr.atk)} y1={1080} x2={toX(vr.atk)} y2={1080 * (1 - lineOn)} stroke="#ff3b3b" strokeWidth={6} />
        {lineOn > 0.99 && <rect x={Math.min(toX(vr.line), toX(vr.atk))} y={0} width={Math.abs(toX(vr.atk) - toX(vr.line))} height={1080} fill="rgba(255,59,59,.18)" />}
      </svg>}
      <div style={{position: 'absolute', top: 30, right: 36, display: 'flex', alignItems: 'center', gap: 12, background: '#0a1440', border: '4px solid #fff', borderRadius: 16, padding: '6px 20px', boxShadow: '0 8px 0 rgba(0,0,0,.3)'}}>
        <div style={{width: 18, height: 18, borderRadius: 9, background: '#ff3b3b', opacity: Math.sin(t * 8) > 0 ? 1 : 0.3}} />
        <div style={{fontFamily: ANTON, fontSize: 40, color: '#fff'}}>REVISIÓN VAR</div></div>
      {replayMode && <div style={{position: 'absolute', top: 30, left: 36, fontFamily: ANTON, fontSize: 34, color: '#fff', background: 'rgba(0,0,0,.5)', borderRadius: 12, padding: '4px 16px'}}>REPETICIÓN</div>}
      {stamp > 0 && <div style={{position: 'absolute', top: 380, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `scale(${outBack(stamp)}) rotate(-5deg)`}}>
        <div style={{fontFamily: ANTON, fontSize: 120, color: '#fff', background: '#e63946', border: '6px solid #fff', borderRadius: 18, padding: '0 34px', boxShadow: '0 12px 0 rgba(0,0,0,.3)'}}>GOL ANULADO</div>
        <div style={{fontFamily: ANTON, fontSize: 52, color: INK, background: YEL, border: '4px solid #fff', borderRadius: 14, padding: '0 22px', marginTop: 12}}>FUERA DE JUEGO</div></div>}
    </>;
  }
  const cz = mainCam[2];
  const svgWorld = <svg width={1920} height={1080} style={{position: 'absolute'}}>{defs}{world(replayMode ? worldFrame : F, mainCam[0], mainCam[1], cz, shx, shy, replayMode)}</svg>;
  // ---- clima y luz (pantalla) ----
  const weather: JSX.Element[] = [];
  if (m.wx === 'rain') {
    const drops = Array.from({length: 130}, (_, i) => {const x = (rnd(i) * 2200 + t * 380) % 2200 - 140; const y = (rnd(i + 99) * 1180 + t * (1300 + rnd(i + 7) * 500)) % 1180 - 50;
      return <line key={i} x1={x} y1={y} x2={x - 9} y2={y + 34} stroke="rgba(210,225,255,.45)" strokeWidth={1.6} />;});
    weather.push(<div key="rt" style={{position: 'absolute', inset: 0, background: 'rgba(30,50,90,.22)'}} />, <svg key="rd" width={1920} height={1080} style={{position: 'absolute'}}>{drops}</svg>);
  }
  if (m.wx === 'snow') {
    const fl = Array.from({length: 220}, (_, i) => {const x = (rnd(i) * 2000 + Math.sin(t * 0.8 + i) * 40) % 2000; const y = (rnd(i + 50) * 1150 + t * (70 + rnd(i + 3) * 90)) % 1150 - 30;
      return <circle key={i} cx={x} cy={y} r={2 + rnd(i + 9) * 4} fill="rgba(255,255,255,.9)" />;});
    weather.push(<div key="st" style={{position: 'absolute', inset: 0, background: 'rgba(225,235,255,.22)'}} />, <svg key="sf" width={1920} height={1080} style={{position: 'absolute'}}>{fl}</svg>);
  }
  if (m.wx === 'fog') {
    weather.push(<div key="fg" style={{position: 'absolute', inset: 0, background: `radial-gradient(ellipse at ${50 + 20 * Math.sin(t * 0.25)}% 45%, rgba(235,238,242,.18) 0%, rgba(225,230,236,.55) 55%, rgba(215,222,230,.78) 100%)`}} />);
    weather.push(<div key="fg2" style={{position: 'absolute', inset: 0, background: `linear-gradient(90deg, rgba(240,242,245,0) ${(t * 6) % 100 - 30}%, rgba(240,242,245,.35) ${(t * 6) % 100}%, rgba(240,242,245,0) ${(t * 6) % 100 + 30}%)`}} />);
  }
  if (m.night) weather.push(<div key="nt" style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 45%, rgba(0,5,25,.55) 100%)'}} />,
    ...[[0, 0], [1, 0]].map(([s], q) => <div key={'fl' + q} style={{position: 'absolute', top: -200, [s ? 'right' : 'left']: -200, width: 700, height: 700, borderRadius: 350, background: 'radial-gradient(circle, rgba(255,250,220,.35) 0%, rgba(255,250,220,0) 70%)'}} />));
  if (tense) {const pulse = Math.pow(Math.abs(Math.sin(t * Math.PI * 1.25)), 6);
    weather.push(<div key="hb" style={{position: 'absolute', inset: 0, background: `radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 50%, rgba(200,0,20,${0.18 + 0.3 * pulse}) 100%)`}} />);}
  // ---- HUD ----
  const lastG = realGoals.filter(g => g.f <= f).pop(); const pop = lastG ? 1 + 0.35 * clamp(1 - (f - lastG.f) / 10) : 1;
  const clock = ph === 0 || ph === 8 ? "0'" : minute > 90 ? `${minute}' PR` : `${minute}'`;
  const pens = (m.pens || []) as any[];
  const scoreboard = <div style={{position: 'absolute', left: 36, top: 30, display: 'flex', alignItems: 'stretch', borderRadius: 18, overflow: 'hidden', border: '4px solid #fff', boxShadow: '0 10px 0 rgba(0,0,0,.3)', transform: tense ? `translate(${Math.sin(t * 40) * 1.5}px, 0)` : undefined}}>
    <div style={{display: 'flex', alignItems: 'center', gap: 12, background: INK, padding: '8px 16px'}}>
      <Flag c={A} size={44} border={2} /><div style={{fontFamily: ANTON, fontSize: 36, color: 'white'}}>{(D.teams as any)[A].code || nm(A).slice(0, 3).toUpperCase()}</div>
      <div style={{fontFamily: ANTON, fontSize: 44, color: INK, background: YEL, borderRadius: 8, padding: '0 14px', margin: '0 4px', transform: `scale(${pop})`}}>{sA} - {sB}</div>
      <div style={{fontFamily: ANTON, fontSize: 36, color: 'white'}}>{(D.teams as any)[B].code || nm(B).slice(0, 3).toUpperCase()}</div><Flag c={B} size={44} border={2} />
    </div>
    <div style={{fontFamily: ANTON, fontSize: 32, color: 'white', background: ph === 6 ? '#0a7a3a' : minute > 90 ? '#7b2cbf' : '#e63946', display: 'flex', alignItems: 'center', padding: '0 16px', minWidth: 90, justifyContent: 'center'}}>{ph === 6 ? 'PENALTIS' : clock}</div>
  </div>;
  const wxBadge = m.wx === 'fog' ? '🌫 NIEBLA DE ALTURA' : m.wx === 'rain' ? '🌧 LLUVIA' : m.wx === 'snow' ? '❄ NIEVE' : m.night ? '🌙 NOCHE' : '';
  const tag = <div style={{position: 'absolute', right: 36, top: 32, display: 'flex', gap: 10, alignItems: 'center'}}>
    {wxBadge && <div style={{fontFamily: ANTON, fontSize: 26, color: INK, background: '#fff', padding: '4px 14px', borderRadius: 12, border: '3px solid #fff'}}>{wxBadge}</div>}
    <div style={{fontFamily: ANTON, fontSize: 30, color: tense ? '#fff' : YEL, background: tense ? `rgba(230,57,70,${0.75 + 0.25 * Math.sin(t * 8)})` : INK, padding: '4px 18px', borderRadius: 14, letterSpacing: 1, border: '3px solid #fff', boxShadow: '0 6px 0 rgba(0,0,0,.3)'}}>{m.label}</div></div>;
  const mw = 300, mh = 150, ms = mw / 1500; const vw = 1920 / cz, vh = 1080 / cz;
  const minimap = (ph >= 1 && ph <= 3) || ph === 7 ? <div style={{position: 'absolute', right: 30, bottom: 30, width: mw + 12, height: mh + 12, background: 'rgba(11,16,34,.8)', borderRadius: 12, padding: 6, opacity: 1 - slow}}>
    <svg width={mw} height={mh}><rect x={0} y={0} width={mw} height={mh} fill="#2f7d3b" stroke="white" strokeWidth={1.5} />
      <line x1={mw / 2} y1={0} x2={mw / 2} y2={mh} stroke="white" strokeWidth={1} /><circle cx={mw / 2} cy={mh / 2} r={19} fill="none" stroke="white" strokeWidth={1} />
      <rect x={(mainCam[0] - vw / 2 - X0) * ms} y={(mainCam[1] - vh / 2 - Y0) * ms} width={vw * ms} height={vh * ms} fill="rgba(255,255,255,.12)" stroke="rgba(255,255,255,.7)" strokeWidth={1} />
      {Array.from({length: 22}).map((_, i) => F[2 * i] < -5000 ? null : <circle key={i} cx={(F[2 * i] - X0) * ms} cy={(F[2 * i + 1] - Y0) * ms} r={3.6} fill={i % 11 === 0 ? '#ffb300' : col(team(i))} stroke="#000" strokeWidth={0.8} />)}
      {F[IB + 2] >= 0 && <circle cx={(F[IB] - X0) * ms} cy={(F[IB + 1] - Y0) * ms} r={3} fill="white" stroke="#000" strokeWidth={1} />}</svg></div> : null;
  // gol
  let gol = null;
  for (const g of goals) {const u = (f - g.f) / FPS / (g.nul ? 1.1 : 1.35); if (u >= 0 && u < 1) {
    const c = g.side === 0 ? A : B; const inn = outBack(clamp(u / 0.12)); const o = clamp((1 - u) * 6);
    gol = <><div style={{position: 'absolute', top: 300, left: 0, right: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 26, opacity: o, transform: `scale(${inn}) rotate(${-3 + 2 * Math.sin(u * 26)}deg)`}}>
      <Flag c={c} size={110} border={6} /><div style={{fontFamily: ANTON, fontSize: 150, color: YEL, ...stroke(14), textShadow: '0 10px 0 rgba(0,0,0,.35)'}}>¡GOOOL!</div></div>
      {!g.nul && <div style={{position: 'absolute', left: 0, bottom: 150, display: 'flex', alignItems: 'stretch', transform: `translateX(${(1 - ease(clamp(u / 0.15))) * -900}px)`, opacity: clamp(Math.min(o, (f - g.f) / FPS / 0.1))}}>
        <div style={{background: col(c), width: 26}} /><div style={{background: INK, padding: '12px 30px', display: 'flex', alignItems: 'center', gap: 18}}>
          <Flag c={c} size={60} border={3} /><div style={{fontFamily: ANTON, fontSize: 50, color: 'white'}}>GOL DE {pname(g.pl).toUpperCase()}</div><div style={{fontFamily: ANTON, fontSize: 50, color: YEL}}>{g.m}'</div>
          <div style={{fontFamily: ANTON, fontSize: 34, color: INK, background: '#fff', borderRadius: 10, padding: '0 12px'}}>#{dorsalOf(g.pl)}</div></div></div>}</>;
  }}
  // cámara del míster tras un gol
  let pip = null;
  for (const g of (false ? realGoals : [])) {const u = (f - g.f) / FPS; if (u > 0.5 && u < 2.6) {
    const s = g.side; const a = clamp(Math.min((u - 0.5) / 0.2, (2.6 - u) / 0.2));
    pip = <div style={{position: 'absolute', left: 40, bottom: 260, opacity: a, transform: `scale(${0.8 + 0.2 * a})`}}>
      <div style={{width: 230, height: 230, borderRadius: 115, border: '6px solid #fff', overflow: 'hidden', background: `radial-gradient(circle, ${col(s === 0 ? A : B)} 0%, ${INK} 85%)`, boxShadow: '0 10px 0 rgba(0,0,0,.3)'}}>
        <svg width={230} height={230}><defs><clipPath id="cpp"><circle r={70} /></clipPath></defs><g transform={`translate(115 ${150 - Math.abs(Math.sin(u * 9)) * 14})`} >
          <path d="M -80 120 Q -80 40 0 34 Q 80 40 80 120 Z" fill="#1d2433" />
          <g transform="translate(0 -30)"><circle r={74} fill="#fff" /><image href={fu(s === 0 ? A : B)} x={-70} y={-70} width={140} height={140} clipPath="url(#cpp)" preserveAspectRatio="xMidYMid slice" /><Face r={70} mood="happy" t={t} /></g></g></svg></div>
      <div style={{position: 'absolute', left: 0, right: 0, bottom: -18, display: 'flex', justifyContent: 'center'}}><div style={{fontFamily: ANTON, fontSize: 26, color: INK, background: YEL, borderRadius: 10, padding: '0 14px', border: '3px solid #fff'}}>EL MÍSTER</div></div>
    </div>;
  }}
  // minuto (vuelta al centro): fundido corto + cartel
  let mincard = null, fade = 0;
  if (ph === 3) {
    let s0 = f; while (s0 > 0 && FR[s0 - 1][IPH] === 3) s0--; let s1 = f; while (s1 < FR.length - 1 && FR[s1 + 1][IPH] === 3) s1++;
    const cutF = FR.slice(s0, s1 + 1).findIndex(x => x[ICUT] === 1) + s0;
    fade = clamp(1 - Math.abs(f - cutF) / 5);
    const a = clamp(Math.min((f - s0) / 5, (s1 - f) / 5));
    mincard = <div style={{position: 'absolute', top: 400, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: a}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 18, background: INK, border: '4px solid #fff', borderRadius: 22, padding: '6px 30px', boxShadow: '0 10px 0 rgba(0,0,0,.3)', transform: `scale(${outBack(clamp((f - s0) / 8))})`}}>
        <div style={{fontFamily: ANTON, fontSize: 34, color: '#fff'}}>MINUTO</div>
        <div style={{fontFamily: ANTON, fontSize: 84, color: YEL, lineHeight: 1}}>{Math.round(F[IM])}'</div></div></div>;
  }
  if ((m.cards as any[]).some((c: any) => f - c.f >= -10 && f - c.f < 1.9 * FPS)) mincard = null;   // no tapar ¡PRÓRROGA! / ¡PENALTIS!
  if (ph === 6 && F[ICUT]) fade = 1;
  for (let q = 1; q <= 4; q++) if (ph === 6 && FR[Math.max(0, f - q)][ICUT]) fade = Math.max(fade, 1 - q / 5);
  for (let q = 1; q <= 4; q++) if (ph === 6 && FR[Math.min(FR.length - 1, f + q)][ICUT]) fade = Math.max(fade, 1 - q / 5);
  // córner, falta, tarjeta, lesión, cambio
  const pill = (txt: string, bg: string, fg: string, u: number, top = 150) => <div style={{position: 'absolute', top, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: clamp((1 - u) * 5)}}>
    <div style={{fontFamily: ANTON, fontSize: 70, color: fg, background: bg, border: '4px solid #fff', borderRadius: 20, padding: '0 34px', boxShadow: '0 10px 0 rgba(0,0,0,.3)', transform: `scale(${outBack(clamp(u / 0.12))}) rotate(-3deg)`}}>{txt}</div></div>;
  const banners: JSX.Element[] = [];
  for (const mk of (m.marks || []) as any[]) {if (mk[0] !== 'corner') continue; const u = (f - mk[1]) / FPS / 1.5; if (u >= 0 && u < 1) banners.push(<React.Fragment key={'c' + mk[1]}>{pill('¡CÓRNER!', YEL, INK, u)}</React.Fragment>);}
  for (const x of m.fouls as any[]) {
    const u0 = (f - x.f) / FPS; if (u0 < 0 || u0 > 2.6) continue;
    if (u0 < 0.9) banners.push(<React.Fragment key={'fo' + x.f}>{pill('¡FALTA!', '#fff', INK, u0 / 0.9)}</React.Fragment>);
    const c = team(x.by); const cu = (u0 - 0.6) / 1.9;
    if (x.kind !== 'inj' && cu >= 0 && cu < 1) {
      const red = x.kind === 'r';
      banners.push(<div key={'cd' + x.f} style={{position: 'absolute', top: 345, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: clamp((1 - cu) * 6)}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 22, ...PANEL, padding: '12px 30px', transform: `scale(${outBack(clamp(cu / 0.1))})`}}>
          <div style={{width: 80, height: 112, borderRadius: 10, background: red ? '#e63946' : '#ffd23f', border: '4px solid #fff', transform: `rotate(${-10 + 6 * Math.sin(cu * 20)}deg)`, boxShadow: '0 6px 0 rgba(0,0,0,.3)'}} />
          <div><div style={{fontFamily: ANTON, fontSize: 64, color: red ? '#ff6b6b' : YEL, lineHeight: 1}}>{red ? '¡ROJA DIRECTA!' : 'AMARILLA'}</div>
            <div style={{display: 'flex', alignItems: 'center', gap: 12, marginTop: 6}}><Flag c={c} size={46} border={3} /><div style={{fontFamily: ANTON, fontSize: 36, color: '#fff'}}>{pname(x.by).toUpperCase()} · {(D.teams as any)[c].code || nm(c)}</div></div>
            {red && <div style={{fontFamily: F2, fontWeight: 700, fontSize: 26, color: '#fff', marginTop: 4}}>Se queda con 10</div>}</div></div></div>);
    }
    if (x.kind === 'inj') {
      const iu = (u0 - 0.5) / 2.0;
      if (iu >= 0 && iu < 1) banners.push(<React.Fragment key={'in' + x.f}>{pill('✚ LESIÓN', '#e63946', '#fff', iu, 300)}</React.Fragment>);
    }
  }
  // camilla sobre el césped (lesión)
  const stretcher: JSX.Element[] = [];
  for (const x of (false ? m.fouls : []) as any[]) {if (x.kind !== 'inj') continue; const u = (f - x.f) / FPS; if (u < 0.4 || u > 2.6) continue;
    const vic = FR[Math.min(FR.length - 1, x.f + 2)]; const px = vic[2 * x.on], py = vic[2 * x.on + 1];
    const k2 = clamp((u - 0.4) / 1.0); const sx = px, sy = Y1 + 60 + (py - 20 - (Y1 + 60)) * ease(k2);
    stretcher.push(<g key={'st' + x.f} transform={`translate(${sx} ${sy})`}><rect x={-34} y={-10} width={68} height={20} rx={4} fill="#fff" stroke="#c22" strokeWidth={3} />
      <path d="M -5 -6 h10 M 0 -11 v10" stroke="#e63946" strokeWidth={4} transform="translate(0 6)" />
      {[-46, 46].map(dx => <g key={dx} transform={`translate(${dx} 0)`}><circle r={13} fill="#fff" stroke="#e63946" strokeWidth={3} /><path d="M -5 0 h10 M 0 -5 v10" stroke="#e63946" strokeWidth={3} /></g>)}</g>);}
  const stretcherSvg = stretcher.length ? <svg width={1920} height={1080} style={{position: 'absolute'}}><g transform={`translate(${960 + shx} ${540 + shy}) scale(${cz}) translate(${-mainCam[0]} ${-mainCam[1]})`}>{stretcher}</g></svg> : null;
  for (const s of m.subs as any[]) {const u = (f - s.f) / FPS / 2.4; if (u < 0 || u >= 1) continue; const c = team(s.i);
    banners.push(<div key={'sb' + s.f} style={{position: 'absolute', top: 170, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: clamp((1 - u) * 6)}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 18, ...PANEL, padding: '10px 28px', transform: `scale(${outBack(clamp(u / 0.1))})`}}>
        <Flag c={c} size={56} border={3} /><div style={{fontFamily: ANTON, fontSize: 46, color: '#fff'}}>CAMBIO</div>
        <div style={{fontFamily: ANTON, fontSize: 46, color: '#ff6b6b'}}>▼ {s.out}</div><div style={{fontFamily: ANTON, fontSize: 46, color: '#3ddc84'}}>▲ {s.inn}</div></div></div>);}
  for (const x of (m.fk || []) as any[]) {const u = (f - x.f) / FPS / 1.6; if (u >= 0 && u < 1) banners.push(<React.Fragment key={'fk' + x.f}>{pill('¡FALTA PELIGROSA!', '#fff', INK, u, 150)}</React.Fragment>);}
  for (const x of (m.pk || []) as any[]) {const u = (f - x.f) / FPS / 1.8; if (u >= 0 && u < 1) banners.push(<React.Fragment key={'pk' + x.f}>{pill('¡PENALTI!', '#e63946', '#fff', u, 150)}</React.Fragment>);}
  for (const mk of (m.marks || []) as any[]) {
    const txt = mk[0] === 'save' ? '¡PARADÓN!' : mk[0] === 'parry' ? '¡LA SACA!' : mk[0] === 'pk_save' ? '¡PARA EL PENALTI!' : null; if (!txt) continue;
    const u = (f - mk[1]) / FPS / 1.3; if (u >= 0 && u < 1) banners.push(<React.Fragment key={'sv' + mk[1]}>{pill(txt, '#2fbf63', '#fff', u, 150)}</React.Fragment>);}
  let live = null;
  if (m.live && ph !== 0) {
    const L = m.live; const base: Record<string, any> = {};
    for (const r of L.md2 as any[]) base[r.c] = {...r};
    const addRes = (a: string, b: string, x: number, y: number) => {for (const [c, gf, gc] of [[a, x, y], [b, y, x]] as any) {const r = base[c]; r.gf += gf; r.gc += gc; r.pts += gf > gc ? 3 : gf === gc ? 1 : 0;}};
    addRes(A, B, sA, sB); if (L.other) addRes(L.other.A, L.other.B, L.other.sA, L.other.sB);
    const rows = Object.values(base).sort((p: any, q: any) => q.pts - p.pts || (q.gf - q.gc) - (p.gf - p.gc) || q.gf - p.gf) as any[];
    live = <div style={{position: 'absolute', right: 30, top: 100, width: 330, background: 'rgba(20,33,61,.92)', border: '3px solid #fff', borderRadius: 16, padding: '8px 12px', boxShadow: '0 6px 0 rgba(0,0,0,.3)'}}>
      <div style={{display: 'flex', justifyContent: 'space-between', fontFamily: ANTON, fontSize: 22, color: YEL}}><span>GRUPO {L.g} · EN DIRECTO</span><span style={{color: '#ff5c5c', opacity: Math.sin(t * 6) > 0 ? 1 : 0.3}}>●</span></div>
      {rows.map((r: any, i: number) => <div key={r.c} style={{display: 'flex', alignItems: 'center', gap: 8, marginTop: 5, padding: '2px 6px', borderRadius: 8, background: i < 2 ? 'rgba(47,191,99,.35)' : 'transparent',
        outline: r.c === A || r.c === B ? '2px solid rgba(255,255,255,.6)' : 'none'}}>
        <div style={{width: 18, fontFamily: ANTON, fontSize: 22, color: '#fff'}}>{i + 1}</div><Flag c={r.c} size={28} border={2} />
        <div style={{flex: 1, fontFamily: ANTON, fontSize: 22, color: '#fff'}}>{nm(r.c).slice(0, 12).toUpperCase()}</div>
        <div style={{width: 40, textAlign: 'right', fontFamily: ANTON, fontSize: 22, color: '#cfe0ff'}}>{(r.gf - r.gc > 0 ? '+' : '') + (r.gf - r.gc)}</div>
        <div style={{width: 40, textAlign: 'right', fontFamily: ANTON, fontSize: 26, color: YEL}}>{r.pts}</div></div>)}
      {L.other ? <div style={{fontFamily: F2, fontWeight: 700, fontSize: 16, color: '#cfe0ff', marginTop: 4}}>{nm(L.other.A)} {L.other.sA}-{L.other.sB} {nm(L.other.B)} (final)</div> :
        <div style={{fontFamily: F2, fontWeight: 700, fontSize: 16, color: '#cfe0ff', marginTop: 4}}>{nm(L.next.A)} - {nm(L.next.B)}: se juega después</div>}
    </div>;
  }
  if (m.tick && ph !== 0) {
    const TK = m.tick as any[];
    live = <div style={{position: 'absolute', right: 30, top: 100, width: 360, background: 'rgba(20,33,61,.92)', border: '3px solid #fff', borderRadius: 16, padding: '8px 12px', boxShadow: '0 6px 0 rgba(0,0,0,.3)'}}>
      <div style={{display: 'flex', justifyContent: 'space-between', fontFamily: ANTON, fontSize: 22, color: YEL}}><span>JORNADA {m.j} · RESULTADOS</span><span style={{color: '#ff5c5c', opacity: Math.sin(t * 6) > 0 ? 1 : 0.3}}>●</span></div>
      {TK.map((g: any, i: number) => {const cur = g.A === A && g.B === B; const a_ = cur ? sA : g.sA, b_ = cur ? sB : g.sB; const pend = !cur && g.sA === undefined;
        return <div key={i} style={{display: 'flex', alignItems: 'center', gap: 6, marginTop: 4, padding: '1px 6px', borderRadius: 8, background: cur ? 'rgba(255,210,63,.28)' : 'transparent', opacity: pend ? 0.45 : 1}}>
          <Flag c={g.A} size={24} border={2} /><div style={{flex: 1, fontFamily: ANTON, fontSize: 19, color: '#fff'}}>{((D.teams as any)[g.A].code || g.A)}</div>
          <div style={{width: 64, textAlign: 'center', fontFamily: ANTON, fontSize: 21, color: cur ? YEL : '#fff'}}>{pend ? '-' : `${a_}-${b_}`}</div>
          <div style={{flex: 1, textAlign: 'right', fontFamily: ANTON, fontSize: 19, color: '#fff'}}>{((D.teams as any)[g.B].code || g.B)}</div><Flag c={g.B} size={24} border={2} /></div>;})}
    </div>;
  }
  // prórroga / penaltis
  for (const c of m.cards as any[]) {const u = (f - c.f) / FPS / 1.9; if (u < 0 || u >= 1) continue;
    banners.push(<div key={'k' + c.f} style={{position: 'absolute', top: 360, left: 0, right: 0, textAlign: 'center', opacity: clamp((1 - u) * 5), transform: `scale(${outBack(clamp(u / 0.15))})`}}>
      <div style={{fontFamily: ANTON, fontSize: 160, color: YEL, ...stroke(14), textShadow: '0 10px 0 rgba(0,0,0,.35)'}}>{c.kind === 'et' ? '¡PRÓRROGA!' : '¡PENALTIS!'}</div>
      <div style={{display: 'inline-block', fontFamily: ANTON, fontSize: 40, color: INK, background: YEL, borderRadius: 12, padding: '4px 22px', border: '3px solid #fff'}}>{nm(A).toUpperCase()} {sA} - {sB} {nm(B).toUpperCase()}</div></div>);}
  let penHud = null;
  if (ph === 6 || (ph === 4 && pens.length)) {
    const done = pens.filter(p => (p.kf ?? p.f) + 7 <= f);
    const row = (side: number) => {const arr = pens.filter(p => p.side === side); const n = Math.max(5, arr.length);
      return <div style={{display: 'flex', alignItems: 'center', gap: 10}}><Flag c={side === 0 ? A : B} size={44} border={2} />
        {Array.from({length: n}).map((_, q) => {const p = arr[q]; const sh = p && (p.kf ?? p.f) + 7 <= f;
          return <div key={q} style={{width: 34, height: 34, borderRadius: 17, border: '3px solid #fff', background: !sh ? 'rgba(255,255,255,.15)' : p.ok ? '#2fbf63' : '#e63946', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: ANTON, fontSize: 22, color: '#fff'}}>{sh ? (p.ok ? '✓' : '✕') : ''}</div>;})}</div>;};
    penHud = <div style={{position: 'absolute', top: 120, left: 0, right: 0, display: 'flex', justifyContent: 'center'}}>
      <div style={{...PANEL, padding: '12px 24px', display: 'flex', flexDirection: 'column', gap: 10}}>{row(0)}{row(1)}</div></div>;
    const last = done[done.length - 1];
    {const pk_ = (m.pens as any[]).filter((p: any) => (p.kf ?? p.f) + 7 <= f).slice(-1)[0]; const u_ = pk_ ? (f - (pk_.kf ?? pk_.f) - 7) / FPS : 9;
    if (pk_ && u_ < 1.3 && ph === 6) banners.push(<React.Fragment key={'pr' + pk_.f}>{pill(pk_.ok ? '¡GOL!' : pk_.how === 'wide' ? '¡FUERA!' : '¡PARADA!', pk_.ok ? '#2fbf63' : '#e63946', '#fff', u_ / 1.3, 330)}</React.Fragment>);}
  }
  // final del partido
  let post = null; let confetti = null;
  if (ph === 4) {const t4 = (f - firstPost) / FPS; const u = outBack(clamp(t4 / 0.35)); const Wn = m.win; const pr = m.pen_res;
    post = <div style={{position: 'absolute', top: 320, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `scale(${u})`}}>
      <div style={{fontFamily: ANTON, fontSize: 64, color: 'white', ...stroke(10)}}>FINAL DEL PARTIDO</div>
      <div style={{display: 'flex', alignItems: 'center', gap: 30}}>
        <Flag c={A} size={120} border={6} style={{filter: !Wn || Wn === A ? 'none' : 'grayscale(1) brightness(.7)'}} />
        <div style={{fontFamily: ANTON, fontSize: 150, color: YEL, ...stroke(14), textShadow: '0 10px 0 rgba(0,0,0,.35)'}}>{sA} - {sB}</div>
        <Flag c={B} size={120} border={6} style={{filter: !Wn || Wn === B ? 'none' : 'grayscale(1) brightness(.7)'}} /></div>
      {pr && <div style={{fontFamily: ANTON, fontSize: 44, color: INK, background: YEL, borderRadius: 12, padding: '0 20px', border: '3px solid #fff'}}>PENALTIS {pr[0]} - {pr[1]}</div>}
      <div style={{fontFamily: ANTON, fontSize: 46, color: '#fff', background: Wn ? col(Wn) : '#6b7a99', border: '4px solid #fff', borderRadius: 14, padding: '0 22px', marginTop: 10, ...stroke(6)}}>{Wn ? `¡GANA ${nm(Wn).toUpperCase()}!` : '¡EMPATE!'}</div></div>;
    const conf = Array.from({length: 70}, (_, i) => {const x = (i * 271) % 1920 + Math.sin(t4 * 3 + i) * 30, y = ((t4 * (220 + (i * 37) % 200) + i * 53) % 1200) - 120;
      return <rect key={i} x={x} y={y} width={13} height={8} fill={[Wn ? col(Wn) : '#9fb4dd', YEL, '#fff'][i % 3]} transform={`rotate(${i * 40 + t4 * 200} ${x} ${y})`} />;});
    confetti = <svg width={1920} height={1080} style={{position: 'absolute'}}>{conf}</svg>;
  }
  // salida al campo / himnos
  let intro = null;
  if (ph === 0) {const u = outBack(clamp((t - 0.2) / 0.35)), o = clamp((2.35 - t) / 0.3);
    intro = <div style={{position: 'absolute', top: 120, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: o, transform: `scale(${u})`}}>
      <div style={{fontFamily: ANTON, fontSize: 30, color: YEL, letterSpacing: 4, ...stroke(6)}}>{m.label}</div>
      <div style={{display: 'flex', alignItems: 'center', gap: 18, ...PANEL, padding: '12px 26px'}}>
        <Flag c={A} size={74} border={3} /><div style={{fontFamily: ANTON, fontSize: 54, color: 'white'}}>{nm(A).toUpperCase()}</div>
        <div style={{fontFamily: ANTON, fontSize: 54, color: INK, background: YEL, borderRadius: 12, padding: '0 12px', border: '3px solid #fff'}}>VS</div><div style={{fontFamily: ANTON, fontSize: 54, color: 'white'}}>{nm(B).toUpperCase()}</div><Flag c={B} size={74} border={3} /></div>
      <div style={{fontFamily: F2, fontWeight: 700, fontSize: 28, color: '#fff', marginTop: 10, ...stroke(6)}}>Salen los jugadores...</div></div>;}
  if (ph === 8) {const s0 = FR.findIndex(x => x[IPH] === 8); const lt = (f - s0) / FPS; const n8 = FR.filter(x => x[IPH] === 8).length / FPS; const c = lt < n8 / 2 ? A : B; const lu = (lt % (n8 / 2)) / (n8 / 2);
    intro = <div style={{position: 'absolute', top: 90, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: clamp(Math.min(lu / 0.06, (1 - lu) / 0.06))}}>
      <div style={{fontFamily: ANTON, fontSize: 34, color: '#fff', ...stroke(8), letterSpacing: 3}}>HIMNO NACIONAL</div>
      <div style={{display: 'flex', alignItems: 'center', gap: 22, ...PANEL, padding: '10px 30px', marginTop: 6}}>
        <div style={{transform: `rotate(${Math.sin(t * 2.5) * 4}deg) skewY(${Math.sin(t * 3) * 3}deg)`}}><Flag c={c} size={96} border={5} /></div>
        <div style={{fontFamily: ANTON, fontSize: 70, color: '#fff'}}>{nm(c).toUpperCase()}</div><div style={{fontSize: 54}}>🎺</div></div></div>;}
  const bars = slow > 0.02 ? <><div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 95 * slow, background: '#000'}} /><div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 95 * slow, background: '#000'}} /></> : null;
  return <AbsoluteFill style={{background: '#16261a', overflow: 'hidden'}}>
    {svgWorld}{stretcherSvg}{weather}{confetti}{bars}
    {ph !== 0 && ph !== 8 && !replayMode && scoreboard}{ph !== 0 && ph !== 8 && !vr && tag}{!replayMode && minimap}{penHud}{intro}{gol}{pip}{banners}{post}{mincard}{varUI}{!replayMode && ph !== 4 && live}
    {fade > 0 && <AbsoluteFill style={{background: '#fff', opacity: fade * 0.9}} />}
  </AbsoluteFill>;
};

const Ask: React.FC = () => {
  const f = useCurrentFrame(); const t = f / FPS; const u = outBack(clamp(t / 0.3));
  return <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, #2a8fd0 0%, #1a6aa8 55%, #0d3f73 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
    <div style={{transform: `scale(${u})`, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
      <div style={{fontFamily: F1, fontSize: 124, color: '#fff', ...stroke(14), lineHeight: 1.05, textAlign: 'center'}}>{D.ask[0]}</div>
      <div style={{fontFamily: F1, fontSize: 124, color: YEL, ...stroke(14), lineHeight: 1.05, textAlign: 'center'}}>{D.ask[1]}</div>
      <div style={{...PANEL, fontFamily: F2, fontWeight: 700, fontSize: 42, color: '#fff', marginTop: 26, padding: '6px 30px'}}>Te leo en comentarios ↓</div></div>
  </AbsoluteFill>;
};


const Scorers: React.FC<{title: string; rows: any[]}> = ({title, rows}) => {
  const f = useCurrentFrame(); const t = f / FPS;
  return <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 35%, #3a2a05 0%, #1b1404 50%, #090600 100%)', overflow: 'hidden'}}>
    {[0, 1, 2, 3].map(k => <div key={k} style={{position: 'absolute', left: 200 + k * 460, top: -200, width: 220, height: 1500, transformOrigin: '50% 0', transform: `rotate(${(k % 2 ? -1 : 1) * (12 + 6 * Math.sin(t * 0.9 + k))}deg)`, background: 'linear-gradient(180deg, rgba(255,214,90,.20), rgba(255,214,90,0) 75%)', filter: 'blur(10px)'}} />)}
    <div style={{position: 'absolute', top: 50, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `scale(${outBack(clamp(t / 0.35))})`}}>
      <div style={{fontSize: 92, lineHeight: 1}}>👟</div>
      <div style={{fontFamily: F1, fontSize: 92, color: YEL, ...stroke(12), lineHeight: 1}}>BOTA DE ORO</div>
      <div style={{fontFamily: F2, fontWeight: 700, fontSize: 32, color: '#fff', ...stroke(6), marginTop: 6}}>{title}</div></div>
    <div style={{position: 'absolute', top: 330, left: 460, width: 1000}}>
      {rows.map((r: any, i: number) => {const u = outBack(clamp((t - 0.25 - i * 0.12) / 0.3)); const first = i === 0;
        return <div key={i} style={{display: 'flex', alignItems: 'center', height: 118, marginBottom: 14, transform: `translateX(${(1 - u) * 600}px)`, opacity: clamp(u * 2),
          background: first ? 'linear-gradient(90deg, rgba(255,210,63,.55), rgba(20,33,61,.95) 55%)' : 'rgba(20,33,61,.92)', border: `4px solid ${first ? YEL : '#fff'}`, borderRadius: 22, boxShadow: '0 8px 0 rgba(0,0,0,.35)'}}>
          <div style={{width: 100, textAlign: 'center', fontFamily: F1, fontSize: 58, color: first ? YEL : '#fff'}}>{i + 1}</div>
          <Flag c={r.c} size={76} border={4} />
          <div style={{flex: 1, paddingLeft: 26, fontFamily: F1, fontSize: 52, color: '#fff'}}>{String(r.n).toUpperCase()}</div>
          <div style={{width: 210, textAlign: 'center', fontFamily: F1, fontSize: 60, color: YEL}}>{r.g} <span style={{fontSize: 34, color: '#fff'}}>{r.g === 1 ? 'GOL' : 'GOLES'}</span></div></div>;})}
    </div>
  </AbsoluteFill>;
};

const Cine: React.FC = () => {
  const f = useCurrentFrame(); const t = f / FPS; const C = (D as any).cine; if (!C) return null;
  const actA = t >= C.showA && t < C.showB ? 1 : 0, actB = t >= C.showB && t < C.vs ? 1 : 0, both = t >= C.vs ? 1 : 0;
  const boomU = clamp((t - C.boom) / 0.6);
  const zoom = 1.02 + 0.06 * Math.sin(t * 0.25) + 0.05 * boomU;
  const shk = t > C.boom && t < C.boom + 0.5 ? Math.sin(t * 90) * 10 * (1 - (t - C.boom) / 0.5) : 0;
  const side = (c: string, rows: any[], times: number[], show: number, left: boolean, act: number) => {
    const u = outBack(clamp((t - show + 0.2) / 0.45)); const on = t >= show - 0.2;
    const dim = both ? 1 : act ? 1 : (on ? 0.35 : 0.12);
    return <div style={{position: 'absolute', top: 150, [left ? 'left' : 'right']: 70, width: 760, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: dim, transition: 'none'}}>
      <div style={{transform: `scale(${on ? u : 0.6})`, position: 'relative'}}>
        <div style={{position: 'absolute', inset: -40, borderRadius: '50%', background: `radial-gradient(circle, ${col(c)}aa 0%, rgba(0,0,0,0) 70%)`, filter: 'blur(6px)', opacity: 0.6 + 0.4 * Math.sin(t * 3)}} />
        <Flag c={c} size={260} border={8} /></div>
      <div style={{fontFamily: F1, fontSize: 86, color: '#fff', ...stroke(12), marginTop: 14}}>{nm(c).toUpperCase()}</div>
      <div style={{marginTop: 18, width: 640}}>
        {rows.map((r: any, i: number) => {const ru = outBack(clamp((t - (times[i] ?? 999)) / 0.35));
          return <div key={i} style={{display: 'flex', alignItems: 'center', height: 74, marginBottom: 10, opacity: clamp(ru * 2), transform: `translateX(${(1 - ru) * (left ? -300 : 300)}px)`,
            ...PANEL, borderRadius: 16, padding: '0 18px'}}>
            <div style={{width: 170, fontFamily: F1, fontSize: 30, color: YEL}}>{r.st}</div>
            <Flag c={r.riv} size={50} border={3} />
            <div style={{flex: 1, paddingLeft: 14, fontFamily: F1, fontSize: nm(r.riv).length > 9 ? 27 : 34, color: '#fff', whiteSpace: 'nowrap'}}>{nm(r.riv).toUpperCase()}</div>
            <div style={{fontFamily: F1, fontSize: 36, color: '#fff'}}>{r.s}</div></div>;})}
      </div></div>;
  };
  return <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 30%, #1d2b4f 0%, #0b1226 55%, #03050c 100%)', overflow: 'hidden'}}>
    <AbsoluteFill style={{transform: `translate(${shk}px, 0) scale(${zoom})`}}>
      {[0, 1, 2, 3, 4, 5].map(k => <div key={k} style={{position: 'absolute', left: 80 + k * 330, top: -250, width: 200, height: 1600, transformOrigin: '50% 0', transform: `rotate(${(k % 2 ? -1 : 1) * (10 + 7 * Math.sin(t * 0.7 + k))}deg)`, background: 'linear-gradient(180deg, rgba(220,235,255,.16), rgba(220,235,255,0) 75%)', filter: 'blur(12px)'}} />)}
      {Array.from({length: 40}, (_, k) => {const x = (k * 197) % 1920, y = 1080 - ((t * (30 + (k % 7) * 9) + k * 61) % 1180); return <div key={k} style={{position: 'absolute', left: x, top: y, width: 4 + (k % 3) * 2, height: 4 + (k % 3) * 2, borderRadius: '50%', background: 'rgba(255,230,150,.6)'}} />;})}
      {side(C.A, C.pathA, C.rowsA, C.showA, true, actA)}
      {side(C.B, C.pathB, C.rowsB, C.showB, false, actB)}
      <div style={{position: 'absolute', left: 960 - 140, top: 330 - 60 * both, width: 280, display: 'flex', justifyContent: 'center', opacity: 0.35 + 0.65 * both, transform: `scale(${1 + 0.25 * both})`}}>
        <img src={staticFile('hw/icons/trophy-cup.svg')} style={{width: 220, filter: `drop-shadow(0 0 ${30 + 20 * Math.sin(t * 4)}px rgba(255,210,63,.9)) sepia(1) saturate(6) hue-rotate(5deg) brightness(1.15)`}} /></div>
      {both > 0 && <div style={{position: 'absolute', left: 0, right: 0, top: 640, display: 'flex', justifyContent: 'center', transform: `scale(${outBack(clamp((t - C.vs) / 0.4)) * (1 + 0.15 * boomU)})`}}>
        <div style={{fontFamily: F1, fontSize: 150, color: YEL, ...stroke(16)}}>VS</div></div>}
      {t >= C.boom && <div style={{position: 'absolute', left: 0, right: 0, top: 830, display: 'flex', justifyContent: 'center', transform: `scale(${outBack(boomU)})`}}>
        <div style={{...PANEL, fontFamily: F1, fontSize: 70, color: '#fff', padding: '4px 40px'}}>LA GRAN FINAL</div></div>}
    </AbsoluteFill>
    {t < C.showA && <div style={{position: 'absolute', top: 60, left: 0, right: 0, textAlign: 'center', fontFamily: F1, fontSize: 64, color: '#fff', ...stroke(10), opacity: clamp(t / 0.5) * clamp((C.showA - t) / 0.3)}}>EL CAMINO A LA FINAL</div>}
    <AbsoluteFill style={{background: '#fff', opacity: t > C.boom ? clamp(1 - (t - C.boom) / 0.35) * 0.85 : 0}} />
    <AbsoluteFill style={{boxShadow: 'inset 0 0 260px rgba(0,0,0,.85)'}} />
  </AbsoluteFill>;
};

export const nlFrames = () => D.total as number;
export const NL2: React.FC = () => {
  const f = useCurrentFrame(); const t = f / FPS;
  return <AbsoluteFill style={{background: INK}}>
    {(D.scenes as any[]).map((s, i) => {
      let el: JSX.Element | null = null;
      if (s.kind === 'map') el = <MapScene t0={s.t0} />;
      else if (s.kind === 'match') el = <MatchScene k={s.key} t0={s.t0} />;
      else if (s.kind === 'bracket') el = <Bracket7 stage={s.stage} />;
      else if (s.kind === 'intro') el = <IntroShadows t0={s.t0} />;
      else if (s.kind === 'table') el = <GroupTable g={s.g} mode={s.mode} note={s.note} />;
      else if (s.kind === 'ask') el = <Ask />;
      else if (s.kind === 'scorers') el = <Scorers title={s.title} rows={s.rows} />;
      else if (s.kind === 'cine') el = <Cine />;
      else if (s.kind === 'rules') el = <RulesScene steps={s.steps} />;
      else if (s.kind === 'recap') el = <Recap j={s.j} games={s.games} top={s.top} />;
      else if (s.kind === 'news') el = <News j={s.j} items={s.items} at={s.at} />;
      else if (s.kind === 'chat') el = <Chat A={s.A} B={s.B} msgs={s.msgs} at={s.at} />;
      else if (s.kind === 'fixture') el = <Fixture j={s.j} games={s.games} done={s.done} />;
      else if (s.kind === 'ltable') el = <LeagueTable rows={s.rows} prev={s.prev} title={s.title} />;
      return <Sequence key={i} from={s.f0} durationInFrames={s.nf}>{el}</Sequence>;
    })}
    {(D.scenes as any[]).some(s => s.kind === 'ask' && f >= s.f0) ? null : <Captions t={t} />}
    {(D.scenes as any[]).map((s, k) => {
      if (k === 0) return null; const prev = (D.scenes as any[])[k - 1]; if (prev.kind === s.kind && s.kind === 'map') return null;
      // transición: fundido rápido con zoom (sin cortinillas)
      const d = f - s.f0; if (d < -6 || d > 6) return null; const a = 1 - Math.abs(d) / 6;
      return <AbsoluteFill key={'tr' + k} style={{background: '#fff', opacity: a * 0.85}} />;
    })}
  </AbsoluteFill>;
};
