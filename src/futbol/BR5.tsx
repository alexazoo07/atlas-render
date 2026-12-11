// Battle royale de selecciones v5 — mapa estilo El Mapa Curioso + partidos coreografiados
import React, {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {AbsoluteFill, Img, Sequence, staticFile, useCurrentFrame, delayRender, continueRender} from 'remotion';
import raw from './br5.json';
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
  const h = delayRender('br5-assets', {timeoutInMilliseconds: 120000});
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
const aliveAt = (t: number) => NT - (D.events as any[]).filter(e => e.t <= t).length;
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
    ctx.strokeStyle = 'rgba(255,255,255,0.07)'; ctx.lineWidth = 1.2 / s;
    for (let x = 0; x <= 5500; x += 228) {ctx.beginPath(); ctx.moveTo(x, -50); ctx.lineTo(x, 2700); ctx.stroke();}
    for (let y = 0; y <= 2700; y += 223) {ctx.beginPath(); ctx.moveTo(-50, y); ctx.lineTo(5520, y); ctx.stroke();}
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
      const paint = (code: string) => {const fl = FLAG[code]; if (fl) drawFlagCover(ctx, fl, bb[0], bb[1], bb[2], bb[3]); else {ctx.fillStyle = col(code); ctx.fillRect(bb[0], bb[1], bb[2] - bb[0], bb[3] - bb[1]);}};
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
  const big = cards.some(c => c.kind === 'grid' || c.kind === 'top16' || c.kind === 'champ');
  return <AbsoluteFill style={{background: '#1a6aa8', overflow: 'hidden'}}>
    <MapCanvas t={t} />
    {!big && <div style={{position: 'absolute', left: 36, top: 32, ...PANEL, padding: '10px 26px 12px', textAlign: 'center'}}>
      <div style={{fontFamily: F1, fontSize: 78, color: '#fff', lineHeight: 1, transform: `scale(${bump})`}}>{nAlive}</div>
      <div style={{fontFamily: F2, fontWeight: 700, fontSize: 20, color: YEL, letterSpacing: 2}}>SELECCIONES VIVAS</div>
    </div>}
    {tick && !big && <div style={{position: 'absolute', right: 30, top: 150, width: 500, display: 'flex', flexDirection: 'column', gap: 10}}>
      {(D.events as any[]).filter(e => e.show && e.t <= t && e.t >= tick[0] - 0.01).slice(-6).reverse().map((e, i) => {
        const u = clamp((t - e.t) / 0.16);
        return <div key={e.t + e.l} style={{display: 'flex', alignItems: 'center', gap: 12, background: i === 0 ? YEL : INK, border: '3px solid #fff', borderRadius: 18, padding: '7px 14px', boxShadow: '0 6px 0 rgba(0,0,0,.28)', transform: `translateX(${(1 - u) * 540}px)`, opacity: 1 - i * 0.12}}>
          <Flag c={e.w} size={44} border={2} />
          <div style={{fontFamily: F1, fontSize: 26, color: i === 0 ? INK : '#fff', flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>{nm(e.w)}</div>
          <div style={{fontFamily: F1, fontSize: 32, color: i === 0 ? INK : YEL}}>{e.sw}-{e.sl}</div>
          <div style={{fontFamily: F2, fontWeight: 700, fontSize: 22, color: i === 0 ? '#7a1020' : '#ff8a8a', flex: 1, textAlign: 'right', textDecoration: 'line-through', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>{nm(e.l)}</div>
          <Flag c={e.l} size={44} border={2} style={{filter: 'grayscale(1)'}} />
        </div>;
      })}
    </div>}
    {cards.map((c, i) => <MapCard key={i} c={c} t={t} />)}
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
        <div style={{fontFamily: F1, fontSize: 52, color: YEL}}>{c.sw}-{c.sl}</div>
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
const IP = 0, IH = 44, IB = 66, IC = 70, IM = 73, ISA = 74, ISB = 75, IPH = 76, ISL = 77;
const DORSAL = [1, 2, 4, 5, 3, 8, 6, 10, 7, 9, 11];
const SEATS = Array.from({length: 20}, (_, i) => ({x: 505 + (i % 10) * 77, y: i < 10 ? 82 : 148}));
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
const Token: React.FC<{c: string; i: number; head: number; carrier: boolean; kick: number; kang: number}> = ({c, i, head, carrier, kick, kang}) => {
  const gk = i % 11 === 0; const ring = gk ? '#ffb300' : col(c); const rd = dark(ring, 0.4);
  const light = ring.toLowerCase() === '#f2f2f2' || ring.toLowerCase() === '#ffffff';
  const kx = Math.cos(kang) * 4 * kick, ky = Math.sin(kang) * 4 * kick;
  return <g transform={`translate(${kx} ${ky})`}>
    {carrier && <circle r={R + 9} fill="none" stroke="rgba(255,255,255,.75)" strokeWidth={2.5} />}
    {kick > 0.02 && <circle r={R + 4 + 14 * (1 - kick)} fill="none" stroke="white" strokeWidth={3.5 * kick} opacity={kick} />}
    <circle r={R + 3} fill={ring} stroke={light ? '#7a7a7a' : rd} strokeWidth={2} />
    <image href={fu(c)} x={-(R - 3)} y={-(R - 3)} width={2 * (R - 3)} height={2 * (R - 3)} clipPath="url(#cpi)" preserveAspectRatio="xMidYMid slice" />
    <circle r={R - 3} fill="none" stroke="white" strokeWidth={2} />
    <path d={`M ${-R + 6} -4 A ${R - 6} ${R - 6} 0 0 1 4 ${-R + 6}`} fill="none" stroke="rgba(255,255,255,.45)" strokeWidth={3} strokeLinecap="round" />
    <g transform={`rotate(${head})`}><path d={`M ${R + 3} -5 L ${R + 10} 0 L ${R + 3} 5 Z`} fill={light ? '#333' : 'white'} /></g>
    <g transform={`translate(${R * 0.72} ${R * 0.72})`}>
      <circle r={8.5} fill={INK} stroke="white" strokeWidth={1.6} />
      <text y={4} textAnchor="middle" fontFamily={ANTON} fontSize={11} fill="white">{DORSAL[i % 11]}</text>
    </g>
  </g>;
};
const MatchScene: React.FC<{k: string; t0: number}> = ({k, t0}) => {
  const fr = useCurrentFrame(); const m = D.matches[k]; const FR = m.frames as number[][];
  const f = Math.min(fr, FR.length - 1); const F = FR[f]; const P = FR[Math.max(0, f - 1)];
  const t = f / FPS; const A = m.A, B = m.B; const team = (i: number) => (i < 11 ? A : B);
  const cx = F[IC], cy = F[IC + 1], cz = F[IC + 2] / 1000; const minute = F[IM], sA = F[ISA], sB = F[ISB], ph = F[IPH], slow = (F[ISL] % 1000) / 100;
  const goals = m.goals as any[]; const cutNear = false;
  const ff = F[ISL] >= 1000;
  let shx = 0, shy = 0;
  for (const g of goals) {const u = (f - g.f) / FPS; if (u >= 0 && u < 0.4) {const a = (1 - u / 0.4) * 7; shx += Math.sin(u * 90) * a; shy += Math.cos(u * 77) * a;}}
  const rip = [0, 0];
  for (const g of goals) {const u = (f - g.f) / FPS; if (u >= 0 && u < 1.2) {const s = g.side === 0 ? 1 : 0; rip[s] = Math.max(rip[s], Math.exp(-u * 3.2) * Math.cos(u * 17));}}
  const others = ['BR', 'AR', 'MX', 'ES', 'US', 'FR', 'DE', 'GB', 'UY', 'CO'].filter(c => c !== A && c !== B);
  const fans = [A, B, A, others[0], B, A, '', B, A, others[1], B, A, others[2], B, A, '', B, others[3], A, B];
  const danger = clamp(1 - (Math.min(Math.abs(F[IB] - X0), Math.abs(F[IB] - X1)) - 150) / 400);
  const atk = Math.abs(F[IB] - X1) < Math.abs(F[IB] - X0) ? A : B;
  const fanY = (c: string, i: number) => {
    let y = Math.sin(t * 2.2 + i * 1.7) * 2.5;
    if (ph === 1 && c === atk) y -= Math.abs(Math.sin(t * 7 + i)) * 7 * danger;
    for (const g of goals) {const u = (f - g.f) / FPS / 2.2; if (u >= 0 && u < 1) y -= Math.abs(Math.sin((f - g.f) / FPS * 11 + i)) * ((g.side === 0 ? A : B) === c ? 28 : 3) * (1 - u);}
    if (ph === 4 && c === m.win) y -= Math.abs(Math.sin(t * 10 + i)) * 24;
    return y;
  };
  const kickOf: Record<number, [number, number]> = {};
  for (const kk of m.kicks as any[]) {const d = f - kk[0]; if (d >= 0 && d < 8) kickOf[kk[1]] = [1 - d / 8, kk[2] * Math.PI / 180];}
  let carrier = -1, best = 1e9;
  for (let i = 0; i < 22; i++) {const d = Math.hypot(F[2 * i] - F[IB], F[2 * i + 1] - F[IB + 1]); if (d < best) {best = d; carrier = i;}}
  if (best > 36 || F[IB + 2] > 12 || ph !== 1) carrier = -1;
  const bz = F[IB + 2]; const hidden = bz < 0;
  const bsp = cutNear ? 0 : Math.hypot(F[IB] - P[IB], F[IB + 1] - P[IB + 1]) * FPS;
  const trail: JSX.Element[] = [];
  if (!hidden && bsp > 420 && !cutNear) for (let q = 1; q <= 5; q++) {
    const Q = FR[Math.max(0, f - q)]; if (Q[IB + 2] < 0) continue;
    trail.push(<circle key={q} cx={Q[IB]} cy={Q[IB + 1] - Math.max(0, Q[IB + 2]) * 0.5} r={RB * (1 - q * 0.12)} fill="white" opacity={0.28 * (1 - q / 6) * clamp((bsp - 420) / 400)} />);
  }
  const world = <svg width={1920} height={1080} style={{position: 'absolute'}}>
    <defs><clipPath id="cpi"><circle r={R - 3} /></clipPath><clipPath id="cpf"><circle r={19} /></clipPath>
      <pattern id="net" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="rgba(255,255,255,.08)" /><path d="M0 0 L8 8 M8 0 L0 8" stroke="rgba(255,255,255,.55)" strokeWidth="1" /></pattern></defs>
    <g transform={`translate(${960 + shx} ${540 + shy}) scale(${cz}) translate(${-cx} ${-cy})`}>
      <rect x={-900} y={-700} width={3600} height={2500} fill="#16261a" />
      <image href={staticFile('futbol/pitch3.jpg')} x={-200} y={-150} width={2100} height={1310} />
      <Goals rip={rip} />
      {[[X0, Y0], [X1, Y0], [X0, Y1], [X1, Y1]].map(([x, y], i) => <g key={'cf' + i} transform={`translate(${x} ${y})`}>
        <line x1={0} y1={0} x2={0} y2={-30} stroke="#fff" strokeWidth={2.5} /><path d={`M 0 -30 L ${16 + Math.sin(t * 6 + i) * 3} -24 L 0 -18 Z`} fill={YEL} stroke="#000" strokeWidth={0.8} /></g>)}
      {fans.map((c, i) => c ? <g key={i} transform={`translate(${SEATS[i].x} ${SEATS[i].y - 8 + fanY(c, i)})`}>
        <ellipse cx={0} cy={26 - fanY(c, i)} rx={16} ry={5} fill="rgba(0,0,0,.35)" />
        <image href={fu(c)} x={-19} y={-19} width={38} height={38} clipPath="url(#cpf)" preserveAspectRatio="xMidYMid slice" />
        <circle r={19} fill="none" stroke="white" strokeWidth={2.5} />
        <circle cx={-6} cy={-3} r={3.2} fill="white" /><circle cx={6} cy={-3} r={3.2} fill="white" /><circle cx={-6} cy={-3} r={1.6} fill="#111" /><circle cx={6} cy={-3} r={1.6} fill="#111" />
        {i % 3 === 0 && <g transform={`rotate(${Math.sin(t * 6 + i) * 16}) translate(14 -30)`}><line x1={0} y1={0} x2={0} y2={22} stroke="#ddd" strokeWidth={2} /><rect x={0} y={0} width={18} height={12} fill={col(c)} stroke="#000" strokeWidth={0.8} /></g>}
      </g> : null)}
      {Array.from({length: 22}).map((_, i) => <ellipse key={'s' + i} cx={F[2 * i] + 3} cy={F[2 * i + 1] + 6} rx={R + 2} ry={(R + 2) * 0.62} fill="rgba(0,0,0,.25)" />)}
      {Array.from({length: 22}).map((_, i) => {const kk = kickOf[i]; return <g key={i} transform={`translate(${F[2 * i]} ${F[2 * i + 1]})`}>
        <Token c={team(i)} i={i} head={F[IH + i]} carrier={i === carrier} kick={kk ? kk[0] : 0} kang={kk ? kk[1] : 0} /></g>;})}
      {trail}
      {!hidden && <>
        <ellipse cx={F[IB] + bz * 0.3} cy={F[IB + 1] + 4 + bz * 0.15} rx={RB * (1 - bz / 300)} ry={RB * 0.65 * (1 - bz / 300)} fill={`rgba(0,0,0,${Math.max(0.1, 0.35 - bz / 400)})`} />
        <g transform={`translate(${F[IB]} ${F[IB + 1] - bz * 0.5}) scale(${1 + Math.min(bz, 120) / 300}) rotate(${F[IB + 3]})`}>
          <circle r={RB} fill="white" stroke="#1a1a1a" strokeWidth={1.6} />
          <polygon points="0,-3.4 3.2,-1 2,2.8 -2,2.8 -3.2,-1" fill="#1a1a1a" />
          <path d="M 0 -3.4 L 0 -8.6 M 3.2 -1 L 8.2 -2.6 M 2 2.8 L 5 7 M -2 2.8 L -5 7 M -3.2 -1 L -8.2 -2.6" stroke="#1a1a1a" strokeWidth={1.1} />
        </g></>}
    </g>
  </svg>;
  const lastG = goals.filter(g => g.f <= f).pop(); const pop = lastG ? 1 + 0.35 * clamp(1 - (f - lastG.f) / 10) : 1;
  const clock = ph === 0 ? "0'" : minute > 90 ? `${minute}' PR` : `${minute}'`;
  const scoreboard = <div style={{position: 'absolute', left: 36, top: 30, display: 'flex', alignItems: 'stretch', borderRadius: 18, overflow: 'hidden', border: '4px solid #fff', boxShadow: '0 10px 0 rgba(0,0,0,.3)'}}>
    <div style={{display: 'flex', alignItems: 'center', gap: 12, background: INK, padding: '8px 16px'}}>
      <Flag c={A} size={44} border={2} /><div style={{fontFamily: ANTON, fontSize: 36, color: 'white'}}>{nm(A).slice(0, 3).toUpperCase()}</div>
      <div style={{fontFamily: ANTON, fontSize: 44, color: INK, background: YEL, borderRadius: 8, padding: '0 14px', margin: '0 4px', transform: `scale(${pop})`}}>{sA} - {sB}</div>
      <div style={{fontFamily: ANTON, fontSize: 36, color: 'white'}}>{nm(B).slice(0, 3).toUpperCase()}</div><Flag c={B} size={44} border={2} />
    </div>
    <div style={{fontFamily: ANTON, fontSize: 32, color: 'white', background: minute > 90 ? '#7b2cbf' : '#e63946', display: 'flex', alignItems: 'center', padding: '0 16px', minWidth: 90, justifyContent: 'center'}}>{clock}</div>
  </div>;
  const tag = <div style={{position: 'absolute', right: 36, top: 32, display: 'flex', gap: 10, alignItems: 'center'}}>
    {ff && ph === 1 && <div style={{fontFamily: ANTON, fontSize: 28, color: INK, background: '#fff', padding: '4px 12px', borderRadius: 12, border: '3px solid #fff'}}>▶▶</div>}
    <div style={{fontFamily: ANTON, fontSize: 30, color: YEL, background: INK, padding: '4px 18px', borderRadius: 14, letterSpacing: 1, border: '3px solid #fff', boxShadow: '0 6px 0 rgba(0,0,0,.3)'}}>{m.label}</div></div>;
  const mw = 300, mh = 150, ms = mw / 1500; const vw = 1920 / cz, vh = 1080 / cz;
  const minimap = ph >= 1 && ph <= 3 ? <div style={{position: 'absolute', right: 30, bottom: 30, width: mw + 12, height: mh + 12, background: 'rgba(11,16,34,.8)', borderRadius: 12, padding: 6, opacity: 1 - slow}}>
    <svg width={mw} height={mh}><rect x={0} y={0} width={mw} height={mh} fill="#2f7d3b" stroke="white" strokeWidth={1.5} />
      <line x1={mw / 2} y1={0} x2={mw / 2} y2={mh} stroke="white" strokeWidth={1} /><circle cx={mw / 2} cy={mh / 2} r={19} fill="none" stroke="white" strokeWidth={1} />
      <rect x={(cx - vw / 2 - X0) * ms} y={(cy - vh / 2 - Y0) * ms} width={vw * ms} height={vh * ms} fill="rgba(255,255,255,.12)" stroke="rgba(255,255,255,.7)" strokeWidth={1} />
      {Array.from({length: 22}).map((_, i) => <circle key={i} cx={(F[2 * i] - X0) * ms} cy={(F[2 * i + 1] - Y0) * ms} r={3.6} fill={i % 11 === 0 ? '#ffb300' : col(team(i))} stroke="#000" strokeWidth={0.8} />)}
      {!hidden && <circle cx={(F[IB] - X0) * ms} cy={(F[IB + 1] - Y0) * ms} r={3} fill="white" stroke="#000" strokeWidth={1} />}</svg></div> : null;
  let gol = null;
  for (const g of goals) {const u = (f - g.f) / FPS / 1.9; if (u >= 0 && u < 1) {
    const c = g.side === 0 ? A : B; const inn = outBack(clamp(u / 0.12)); const o = clamp((1 - u) * 6);
    gol = <><div style={{position: 'absolute', top: 300, left: 0, right: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 26, opacity: o, transform: `scale(${inn}) rotate(${-3 + 2 * Math.sin(u * 26)}deg)`}}>
      <Flag c={c} size={150} border={7} /><div style={{fontFamily: ANTON, fontSize: 210, color: YEL, ...stroke(16), textShadow: '0 12px 0 rgba(0,0,0,.35)'}}>¡GOOOL!</div></div>
      <div style={{position: 'absolute', left: 0, bottom: 150, display: 'flex', alignItems: 'stretch', transform: `translateX(${(1 - ease(clamp(u / 0.15))) * -900}px)`, opacity: o}}>
        <div style={{background: col(c), width: 26}} /><div style={{background: INK, padding: '12px 30px', display: 'flex', alignItems: 'center', gap: 18}}>
          <Flag c={c} size={60} border={3} /><div style={{fontFamily: ANTON, fontSize: 50, color: 'white'}}>GOL DE {nm(c).toUpperCase()}</div><div style={{fontFamily: ANTON, fontSize: 50, color: YEL}}>{g.m}'</div></div></div></>;
  }}
  // cartel de minuto al volver al centro y aviso de córner
  let mincard = null;
  if (ph === 3) {
    let s0 = f; while (s0 > 0 && FR[s0 - 1][IPH] === 3) s0--; let s1 = f; while (s1 < FR.length - 1 && FR[s1 + 1][IPH] === 3) s1++;
    const u = (f - s0) / Math.max(1, s1 - s0); const nx = FR[Math.min(FR.length - 1, s1 + 2)][IM];
    const a = clamp(Math.min((f - s0) / 5, (s1 - f) / 5)); const shown = Math.round(F[IM]); void nx; void u;
    mincard = <div style={{position: 'absolute', top: 400, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: a}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 18, background: INK, border: '4px solid #fff', borderRadius: 22, padding: '6px 30px', boxShadow: '0 10px 0 rgba(0,0,0,.3)', transform: `scale(${outBack(clamp((f - s0) / 8))})`}}>
        <div style={{fontFamily: ANTON, fontSize: 34, color: '#fff'}}>MINUTO</div>
        <div style={{fontFamily: ANTON, fontSize: 84, color: YEL, lineHeight: 1}}>{shown}'</div></div></div>;
  }
  let corner = null;
  for (const mk of (m.marks || []) as any[]) {if (mk[0] !== 'corner') continue; const u = (f - mk[1]) / FPS / 1.5; if (u >= 0 && u < 1)
    corner = <div style={{position: 'absolute', top: 150, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: clamp((1 - u) * 5)}}>
      <div style={{fontFamily: ANTON, fontSize: 70, color: INK, background: YEL, border: '4px solid #fff', borderRadius: 20, padding: '0 34px', boxShadow: '0 10px 0 rgba(0,0,0,.3)', transform: `scale(${outBack(clamp(u / 0.12))}) rotate(-3deg)`}}>¡CÓRNER!</div></div>;}
  let card = null;
  for (const c of m.cards as any[]) {const u = (f - c.f) / FPS / 1.9; if (u >= 0 && u < 1 && c.kind === 'et') card = <div style={{position: 'absolute', top: 360, left: 0, right: 0, textAlign: 'center', opacity: clamp((1 - u) * 5), transform: `scale(${outBack(clamp(u / 0.15))})`}}>
    <div style={{fontFamily: ANTON, fontSize: 160, color: YEL, ...stroke(8), textShadow: '0 10px 0 #000'}}>¡PRÓRROGA!</div>
    <div style={{display: 'inline-block', fontFamily: INTER, fontWeight: 900, fontSize: 40, color: INK, background: YEL, borderRadius: 12, padding: '4px 22px'}}>{nm(A).toUpperCase()} {sA} - {sB} {nm(B).toUpperCase()}</div></div>;}
  let post = null;
  if (ph === 4) {const t4 = (f - FR.findIndex(x => x[IPH] === 4)) / FPS; const u = outBack(clamp(t4 / 0.35)); const W = m.win;
    post = <div style={{position: 'absolute', top: 330, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `scale(${u})`}}>
      <div style={{fontFamily: ANTON, fontSize: 64, color: 'white', ...stroke(6)}}>FINAL</div>
      <div style={{display: 'flex', alignItems: 'center', gap: 30}}>
        <Flag c={A} size={120} border={6} style={{filter: W === A ? 'none' : 'grayscale(1) brightness(.7)'}} />
        <div style={{fontFamily: ANTON, fontSize: 150, color: YEL, ...stroke(8), textShadow: '0 10px 0 #000'}}>{sA} - {sB}</div>
        <Flag c={B} size={120} border={6} style={{filter: W === B ? 'none' : 'grayscale(1) brightness(.7)'}} /></div></div>;}
  let intro = null;
  if (ph === 0 && t < 1.8) {const u = outBack(clamp(t / 0.35)), o = clamp((1.8 - t) / 0.3);
    intro = <div style={{position: 'absolute', top: 150, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: o, transform: `scale(${u})`}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 18, background: 'rgba(11,16,34,.9)', borderRadius: 20, padding: '12px 26px', border: `3px solid ${YEL}`}}>
        <Flag c={A} size={70} border={3} /><div style={{fontFamily: ANTON, fontSize: 48, color: 'white'}}>{nm(A).toUpperCase()}</div>
        <div style={{fontFamily: ANTON, fontSize: 48, color: YEL}}>VS</div><div style={{fontFamily: ANTON, fontSize: 48, color: 'white'}}>{nm(B).toUpperCase()}</div><Flag c={B} size={70} border={3} /></div></div>;}
  const bars = slow > 0.02 ? <><div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 95 * slow, background: '#000'}} /><div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 95 * slow, background: '#000'}} /></> : null;
  return <AbsoluteFill style={{background: '#16261a', overflow: 'hidden'}}>
    {world}{bars}{ph !== 0 && scoreboard}{ph !== 0 && tag}{minimap}{intro}{gol}{card}{post}{mincard}{corner}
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

export const br5Frames = () => D.total as number;
export const BR5: React.FC = () => {
  const f = useCurrentFrame(); const t = f / FPS;
  return <AbsoluteFill style={{background: INK}}>
    {(D.scenes as any[]).map((s, i) => {
      let el: JSX.Element | null = null;
      if (s.kind === 'map') el = <MapScene t0={s.t0} />;
      else if (s.kind === 'match') el = <MatchScene k={s.key} t0={s.t0} />;
      else if (s.kind === 'bracket') el = <Bracket stage={s.stage} />;
      else if (s.kind === 'ask') el = <Ask />;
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
