import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame, Easing} from 'remotion';
import '@fontsource/lilita-one';
import TL from './timeline4.json';
import {Ball2, Mood} from '../lava2/Ball2';

const D: any = TL;
export const GAMES_FRAMES: number = D.frames;
const W = 1920, H = 1080, FPS = 30;
const FONT = '"Lilita One", sans-serif';
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (v: number) => Easing.inOut(Easing.cubic)(clamp(v));
const eout = (v: number) => Easing.out(Easing.cubic)(clamp(v));
const pop = (v: number) => Easing.out(Easing.back(2.0))(clamp(v));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const hash = (n: number) => {const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x);};
const S3 = (p: string) => staticFile('lava3/' + p);
const S2 = (p: string) => staticFile('lava2/' + p);
const SG = (p: string) => staticFile('games/' + p);
const GEO: any = D.geo || {};
const COLORS = ['#ff4d4d', '#ffd23f', '#3cc8ff', '#5fe06a', '#c86bff', '#ff8c1a', '#ff6bd6'];

const sceneAt = (t: number) => {let r = D.scenes[0]; for (const s of D.scenes) if (t >= s.t0) r = s; return r;};
const hookMap = (t: number): {tS: number; seg: any} | null => {
  for (const h of D.hook) if (t >= h[0] && t < h[1]) return {tS: h[2] === null ? -1 : h[2] + (t - h[0]) * h[3], seg: h};
  return null;
};
type BS = {x: number; y: number; r: number; rot: number; air: number; sx: number; sy: number; vis: boolean; ground: number};
const ballState = (c: string, t: number): BS => {
  const b = D.balls[c]; const ks = b.kf;
  let vis = false; for (const v of b.vis) {if (v[0] <= t) vis = !!v[1]; else break;}
  let i = 0; while (i < ks.length && ks[i][0] <= t) i++;
  const st: BS = {x: -500, y: H, r: 50, rot: 0, air: 0, sx: 1, sy: 1, vis, ground: H};
  if (!ks.length) return st;
  if (i === 0) {const k = ks[0]; return {...st, x: k[1], y: k[2], r: k[3], ground: k[2]};}
  const p = ks[i - 1];
  if (i >= ks.length) {
    // landed: squash right after an arc
    const land = t - p[0]; let sx = 1, sy = 1;
    if (p[5] === 'arc' && land < 0.18) {const q = Math.sin(land / 0.18 * Math.PI); sy = 1 - 0.22 * q; sx = 1 + 0.18 * q;}
    return {...st, x: p[1], y: p[2], r: p[3], rot: p[4], ground: p[2], sx, sy};
  }
  const k = ks[i]; const dur = Math.max(1e-6, k[0] - p[0]); const u = clamp((t - p[0]) / dur);
  let x = 0, y = 0, air = 0, rot = 0, sx = 1, sy = 1;
  const r = lerp(p[3], k[3], u);
  if (k[5] === 'cut') return {...st, x: p[1], y: p[2], r: p[3], rot: p[4], ground: p[2]};
  if (k[5] === 'arc') {
    x = lerp(p[1], k[1], u); y = lerp(p[2], k[2], u); air = 4 * k[6] * u * (1 - u);
    rot = lerp(p[4], k[4], u) + (k[4] === 0 ? Math.sin(u * Math.PI) * 18 * Math.sign(k[1] - p[1] || 1) : 0);
    const st2 = 1 + 0.16 * Math.sin(u * Math.PI); sy = st2; sx = 1 / Math.sqrt(st2);
    if (u < 0.08) {sy = 0.82; sx = 1.15;}
  } else if (k[5] === 'hop') {
    const e = u; x = lerp(p[1], k[1], e); y = lerp(p[2], k[2], e);
    const n = Math.max(1, k[6]); const ph = (u * n) % 1; air = Math.sin(ph * Math.PI) * (16 + r * 0.25);
    rot = Math.sign(k[1] - p[1]) * 7; sy = 1 + 0.08 * Math.sin(ph * Math.PI); sx = 1 / sy;
    if (ph < 0.12 || ph > 0.92) {sy = 0.9; sx = 1.08;}
  } else if (k[5] === 'steps') {
    const n = Math.max(1, k[6]); const fu = u * n; const step = Math.floor(fu); const ph = fu - step;
    const k0 = step / n, k1 = Math.min(1, (step + 1) / n);
    x = lerp(p[1], k[1], lerp(k0, k1, ph)); y = lerp(p[2], k[2], k1 * 1) ; const yPrev = lerp(p[2], k[2], k0);
    y = lerp(yPrev, y, clamp(ph * 1.6)); air = Math.sin(ph * Math.PI) * 14; rot = 6;
  } else if (k[5] === 'lin') {
    x = lerp(p[1], k[1], u); y = lerp(p[2], k[2], u);
  } else {
    const e = ease(u); x = lerp(p[1], k[1], e); y = lerp(p[2], k[2], e); rot = lerp(p[4], k[4], e);
  }
  return {x, y, r, rot, air, sx, sy, vis, ground: y};
};
const moodAt = (c: string, t: number): string => {let m = 'auto'; for (const v of D.balls[c].mood) {if (v[0] <= t) m = v[1]; else break;} return m;};
const MOODMAP: Record<string, Mood> = {happy: 'happy', proud: 'smug', scared: 'scared', sad: 'sad', angry: 'angry', neutral: 'neutral', smug: 'smug', confused: 'confused',
  shy: 'blush', shock: 'shock', dead: 'dead', sleep: 'sleep'};

// camera
const camAt = (t: number) => {
  let cx = W / 2, cy = H / 2, s = 1;
  let prev = {x: W / 2, y: H / 2, s: 1};
  for (const c of D.cam) {
    if (c[0] > t) break;
    const k = ease((t - c[0]) / Math.max(0.01, c[4]));
    const from = {x: cx, y: cy, s};
    cx = lerp(from.x, c[1], k); cy = lerp(from.y, c[2], k); s = lerp(from.s, c[3], k);
    prev = from;
  }
  void prev;
  s = Math.max(1, s);
  cx = clamp(cx, W / 2 / s, W - W / 2 / s); cy = clamp(cy, H / 2 / s, H - H / 2 / s);
  return {cx, cy, s};
};

let _ctx: CanvasRenderingContext2D | null = null;
const measure = (s: string, fs: number) => {if (typeof document !== 'undefined') {if (!_ctx) _ctx = document.createElement('canvas').getContext('2d'); if (_ctx) {_ctx.font = `${fs}px "Lilita One"`; return _ctx.measureText(s).width;}} return s.length * fs * 0.5;};
const wrap = (txt: string, fs: number, maxW: number) => {const words = txt.split(' '); const lines: string[][] = [[]]; let w = 0;
  for (const wd of words) {const ww = measure(wd + ' ', fs); if (w + ww > maxW && lines[lines.length - 1].length) {lines.push([]); w = 0;} lines[lines.length - 1].push(wd); w += ww;} return lines;};
const Bubble: React.FC<{x: number; y: number; line: any; t: number}> = ({x, y, line, t}) => {
  const fs = 40; const txt = line.txt.toUpperCase(); const lines = wrap(txt, fs, 600);
  const bw = Math.max(...lines.map((l) => measure(l.join(' '), fs))) + 56; const bh = lines.length * fs * 1.12 + 30;
  const u = t - line.t; const nWords = txt.split(' ').length; const shown = Math.ceil(nWords * clamp(u / (line.d * 0.9)));
  const bx = clamp(x - bw / 2, 24, W - bw - 24); const by = clamp(y - bh - 30, 110, H - bh - 40);
  const s = pop(u * 6) * (1 - clamp((u - line.d - 0.15) / 0.15)); let k = 0;
  return (
    <div style={{position: 'absolute', left: bx, top: by, width: bw, transform: `scale(${s})`, transformOrigin: `${clamp(x - bx, 30, bw - 30)}px ${bh + 20}px`}}>
      <div style={{background: '#fff', border: '5px solid #111', borderRadius: 26, padding: '13px 26px', fontFamily: FONT, fontSize: fs, color: '#111', lineHeight: 1.12, boxShadow: '0 7px 0 rgba(0,0,0,0.35)'}}>
        {lines.map((l, i) => <div key={i} style={{whiteSpace: 'nowrap'}}>{l.map((wd, j) => {k++; return <span key={j} style={{color: k <= shown ? '#111' : '#9a9aa2'}}>{wd}{j < l.length - 1 ? ' ' : ''}</span>;})}</div>)}
      </div>
      <svg width={46} height={30} style={{position: 'absolute', left: clamp(x - bx - 23, 22, bw - 68), top: '100%', marginTop: -6}}><path d="M0 0 L23 28 L46 0 Z" fill="#fff" stroke="#111" strokeWidth={5} strokeLinejoin="round" /><rect x={3} y={0} width={40} height={6} fill="#fff" /></svg>
    </div>
  );
};
const Stroke: React.FC<{txt: string; size: number; fill?: string; sw?: number; shadow?: string}> = ({txt, size, fill = '#FFD23F', sw = 10, shadow = '#d62828'}) => (
  <div style={{fontFamily: FONT, fontSize: size, color: fill, WebkitTextStroke: `${sw}px #111`, paintOrder: 'stroke fill', textShadow: `0 ${size * 0.07}px 0 ${shadow}`, lineHeight: 1.02, whiteSpace: 'nowrap'}}>{txt}</div>
);

const Smoke: React.FC<{t: number; x: number; y: number; s?: number}> = ({t, x, y, s = 1}) => (
  <>{Array.from({length: 7}).map((_, i) => {const ph = (t * 0.12 + i / 7) % 1; const w = (120 + ph * 260) * s;
    return <image key={i} href={S3(`spr/steam_${i % 3 === 0 ? 2 : i % 3 === 1 ? 1 : 4}.png`)} x={x - w / 2 + ph * 80 * s} y={y - ph * 300 * s - w * 0.4} width={w} height={w * 0.75} opacity={(1 - ph) * 0.45} style={{filter: 'brightness(0.45) sepia(0.4)'}} />;})}</>
);

const TINT: Record<string, string> = {warm: 'sepia(0.06) saturate(1.05)', red: 'sepia(0.12) hue-rotate(-6deg)', night: 'brightness(0.86) saturate(1.05)', dusk: 'sepia(0.1) brightness(0.97)', cool: 'saturate(0.97)', party: 'saturate(1.08)', none: ''};

// ---------------------------------------------------------------- game visuals
const outAt = (c: string, t: number) => {const o = D.outs.find((x: any) => x[0] === c); const back = D.fx.find((f: any) => f.k === 'ballpit'); return o && t >= o[1] + 0.5 && !(back && t >= back.t);};
const Confetti: React.FC<{t: number; t0: number; x?: number; y?: number; n?: number; spread?: number}> = ({t, t0, x = W / 2, y = 200, n = 70, spread = 1}) => {
  const u = t - t0; if (u < 0 || u > 4) return null;
  return <>{Array.from({length: n}).map((_, i) => {const vx = (hash(i) - 0.5) * 1400 * spread, vy = -(400 + hash(i + 1) * 700); const px = x + vx * u * 0.6, py = y + vy * u + 900 * u * u * 0.5;
    if (py > H + 40) return null; return <rect key={i} x={px} y={py} width={14} height={8} fill={COLORS[i % COLORS.length]} transform={`rotate(${u * 600 * (hash(i + 3) - 0.5) + i * 30} ${px} ${py})`} opacity={1 - clamp((u - 3) / 1)} />;})}</>;
};
const PitBalls: React.FC<{t: number; t0: number; x: number; y: number; n?: number; s?: number}> = ({t, t0, x, y, n = 26, s = 1}) => {
  const u = t - t0; if (u < 0 || u > 1.6) return null;
  return <>{Array.from({length: n}).map((_, i) => {const vx = (hash(i + 5) - 0.5) * 520 * s, vy = -(380 + hash(i + 7) * 520) * s; const px = x + vx * u, py = y + vy * u + 1500 * u * u;
    if (py > y + 30) return null; return <circle key={i} cx={px} cy={py} r={9 * s + hash(i) * 6 * s} fill={COLORS[i % COLORS.length]} stroke="#111" strokeWidth={2.5} />;})}</>;
};

const GameFX: React.FC<{t: number; sc: any}> = ({t, sc}) => {
  const out: React.ReactNode[] = [];
  for (const f of D.fx) {
    if (f.si !== sc.i) continue;
    const u = t - f.t; if (u < -0.5) continue;
    if (f.k === 'trapdoor' && u >= 0 && u < 2.4) {
      const k = eout(u / 0.18) * (1 - ease((u - 1.6) / 0.5)); const w = f.r * 2.6, h = f.r * 0.8;
      out.push(<g key={'td' + f.t}>
        <ellipse cx={f.x} cy={f.y - 4} rx={w / 2 * k} ry={h / 2 * k} fill="#0b0710" stroke="#111" strokeWidth={4} />
        <ellipse cx={f.x} cy={f.y - 4} rx={w / 2 * k * 0.8} ry={h / 2 * k * 0.6} fill="url(#pitG)" opacity={0.8} />
        {k > 0.02 && <><ellipse cx={f.x - w / 2 * k - w * 0.18} cy={f.y - 4} rx={w * 0.2} ry={h * 0.32} fill="#6b4a2b" stroke="#111" strokeWidth={4} />
        <ellipse cx={f.x + w / 2 * k + w * 0.18} cy={f.y - 4} rx={w * 0.2} ry={h * 0.32} fill="#6b4a2b" stroke="#111" strokeWidth={4} /></>}
        <PitBalls t={t} t0={f.t + 0.8} x={f.x} y={f.y - 6} s={f.r / 55} />
      </g>);
    }
    if (f.k === 'jellysplash' && u >= 0 && u < 1.2) {const s = eout(u / 0.3); out.push(<image key={'js' + f.t} href={SG('spr/jellysplash.png')} x={f.x - 220 * s} y={f.y - 300 * s} width={440 * s} height={330 * s} opacity={1 - clamp((u - 0.8) / 0.4)} />);}
    if (f.k === 'boom' && u >= 0 && u < 2.2) {
      const p = ballState(f.who, f.t); const k = eout(u / 0.25);
      out.push(<g key={'bm' + f.t}><circle cx={p.x} cy={p.y - p.r} r={260 * k} fill="#fff6c8" opacity={0.85 * (1 - clamp(u / 0.5))} />
        <Smoke t={t + 3} x={p.x} y={p.y - p.r} s={0.9} /><Confetti t={t} t0={f.t} x={p.x} y={p.y - p.r} n={50} spread={0.7} /></g>);
    }
    if (f.k === 'fizzle' && u >= 0 && u < 2) {const p = ballState(f.who, f.t); out.push(<g key={'fz' + f.t}><Smoke t={t} x={p.x} y={p.y - p.r * 2} s={0.4} /></g>);}
    if (f.k === 'ballpit' && u >= 0 && u < f.dur) {
      out.push(<g key="bp">{Array.from({length: 120}).map((_, i) => {const tt = u - hash(i) * 1.4; if (tt < 0) return null; const x = hash(i + 3) * W; const vy = -(600 + hash(i + 4) * 700);
        const y = H + 40 + vy * tt + 1300 * tt * tt; if (y > H + 60) return null; return <circle key={i} cx={x + (hash(i + 8) - 0.5) * 200 * tt} cy={y} r={14 + hash(i) * 10} fill={COLORS[i % COLORS.length]} stroke="#111" strokeWidth={3} />;})}</g>);
    }
  }
  return <>{out}</>;
};

const GameProps: React.FC<{t: number; sc: any}> = ({t, sc}) => {
  const out: React.ReactNode[] = [];
  // host on the hall / studio screen
  const scr = GEO.screen?.[sc.bg];
  if (scr) {
    const [x0, y0, x1, y1] = scr; const w = x1 - x0, h = y1 - y0;
    const talking = D.lines.some((l: any) => l.who === 'HOST' && t >= l.t && t < l.t + l.d);
    const on = t - sc.t0 > 0.3;
    if (on) out.push(<div key="scr" style={{position: 'absolute', left: x0, top: y0, width: w, height: h, overflow: 'hidden', borderRadius: 8, background: 'radial-gradient(#2a1a4a,#0b0818)'}}>
      <Img src={SG('spr/host.png')} style={{position: 'absolute', left: w * 0.12, top: h * 0.06 + (talking ? Math.sin(t * 18) * 3 : 0), height: h * 0.95}} />
      <div style={{position: 'absolute', inset: 0, background: 'repeating-linear-gradient(0deg, rgba(255,255,255,0.05) 0 2px, transparent 2px 5px)'}} />
    </div>);
  }
  // red light / green light robot
  if (sc.id === 'g1') {
    let st = 'none'; for (const l of D.light) if (t >= l[0]) st = l[1];
    const R = GEO.robot;
    if (R && st !== 'none') {
      const p = st === 'green' ? R.green : R.red; const col = st === 'green' ? '#3cff7a' : '#ff3030';
      out.push(<svg key="rl" width={W} height={H} style={{position: 'absolute', left: 0, top: 0}}>
        <circle cx={p[0]} cy={p[1]} r={70} fill={col} opacity={0.35 + 0.15 * Math.sin(t * 10)} style={{filter: 'blur(14px)'}} />
        <circle cx={p[0]} cy={p[1]} r={26} fill={col} opacity={0.75} />
        {R.eyes.map((e: number[], i: number) => <circle key={i} cx={e[0]} cy={e[1]} r={22} fill={st === 'red' ? '#ff2a2a' : '#fff'} opacity={st === 'red' ? 0.85 : 0} />)}
      </svg>);
      const last = [...D.light].reverse().find((l: any) => t >= l[0]); const u = t - last[0];
      if (u < 1.2) out.push(<div key="rlt" style={{position: 'absolute', left: '50%', top: 170, transform: `translateX(-50%) scale(${pop(u / 0.25)})`, opacity: 1 - clamp((u - 0.9) / 0.3)}}>
        <Stroke txt={st === 'green' ? 'GREEN LIGHT!' : 'RED LIGHT!'} size={110} fill={st === 'green' ? '#5fe06a' : '#ff4d4d'} shadow="#111" /></div>);
      if (st === 'red') out.push(<AbsoluteFill key="rlb" style={{boxShadow: 'inset 0 0 120px rgba(255,0,0,0.45)', pointerEvents: 'none'}} />);
    }
  }
  // musical chairs
  if (sc.id === 'g2') {
    const [CX, CY, RX, RY] = GEO.stagering;
    for (let ri = 0; ri < D.chairs.length; ri++) {
      const r = D.chairs[ri]; const from = ri === 0 ? sc.t0 + 2.5 : D.chairs[ri - 1].t1;
      if (t < from || t > r.t1) continue;
      const items: React.ReactNode[] = [];
      for (let k = 0; k < r.n; k++) {
        const a = k / r.n * Math.PI * 2 + 0.2; let x = CX + RX * 0.62 * Math.cos(a), y = CY + RY * 0.62 * Math.sin(a);
        if (r.run && k === r.n - 1) {const u = t - (r.t0 + 3.4); if (u > 0) {x += u * 700; y += Math.abs(Math.sin(u * 14)) * -18;}}
        const s = 0.16 + (y - (CY - RY)) / (2 * RY) * 0.05;
        items.push({x, y, s, k} as any);
      }
      (items as any[]).sort((a, b) => a.y - b.y).forEach((it: any) => out.push(<Img key={'ch' + r.t0 + it.k} src={SG('spr/chair.png')} style={{position: 'absolute', left: it.x - 446 * it.s / 2, top: it.y - 660 * it.s + 8, width: 446 * it.s}} />));
    }
  }
  // tug of war: rope triangle
  for (const p of D.props) {
    if (p.si !== sc.i) continue;
    if (p.k === 'rope3') {
      const c = p.plat; const pts = c.map((q: number[]) => [q[0], q[1] - 30]);
      let pv = [0, 0, 0]; if (p.pull) {let prev = p.pull[0]; for (const pk of p.pull) if (t >= pk[0]) prev = pk; const nxt = p.pull.find((pk: any) => pk[0] > t) || prev; const kk = nxt === prev ? 1 : ease((t - prev[0]) / (nxt[0] - prev[0])); pv = prev[1].map((v: number, j: number) => lerp(v, nxt[1][j], kk));}
      const gx = (pts[0][0] + pts[1][0] + pts[2][0]) / 3, gy = (pts[0][1] + pts[1][1] + pts[2][1]) / 3 + 20;
      const kx = gx + pv.reduce((a: number, v: number, j: number) => a + v * (pts[j][0] - gx), 0), ky = gy + pv.reduce((a: number, v: number, j: number) => a + v * (pts[j][1] - gy), 0);
      out.push(<svg key="rope" width={W} height={H} style={{position: 'absolute', left: 0, top: 0}}>
        {[0, 1, 2].map((a) => <g key={a}><path d={`M${pts[a][0]} ${pts[a][1]} L${kx} ${ky}`} stroke="#111" strokeWidth={17} fill="none" strokeLinecap="round" />
          <path d={`M${pts[a][0]} ${pts[a][1]} L${kx} ${ky}`} stroke="#f2c46b" strokeWidth={10} fill="none" strokeLinecap="round" strokeDasharray="14 8" /></g>)}
        <circle cx={kx} cy={ky} r={22} fill="#ff4d4d" stroke="#111" strokeWidth={5} />
      </svg>);
    }
    if (p.k === 'hostreveal') {
      const u = t - p.t0; if (u < -0.1 || u > 4.5) continue;
      const k = eout(u / 0.8); const fall = clamp((u - 1.8) / 0.8);
      out.push(<div key="hr" style={{position: 'absolute', left: 960 - 300, top: lerp(-600, 340, k) + fall * 700, width: 600, transform: `rotate(${fall * 40}deg)`, opacity: 1 - clamp((u - 3.6) / 0.6)}}>
        <Img src={SG('spr/host.png')} style={{width: 600}} /></div>);
      if (u > 1.6 && u < 3.2) out.push(<svg key="hrs" width={W} height={H} style={{position: 'absolute', left: 0, top: 0}}><Smoke t={t} x={960} y={900} s={1.1} /></svg>);
    }
  }
  // hot potato flights + timers
  if (sc.id === 'g3') {
    for (const pid of [1, 2]) {
      const th = D.pot.filter((q: any) => q[3] === pid); if (!th.length) continue;
      let cur: any = null; for (const q of th) if (t >= q[0]) cur = q;
      const booms = D.fx.filter((f: any) => (f.k === 'boom' || f.k === 'fizzle') && f.si === sc.i);
      if (!cur) continue;
      const lastT = th[th.length - 1][0] + 0.55 + 0.25; const gone = booms.some((b: any) => t >= b.t && Math.abs(b.t - lastT) < 0.6 && b.who === th[th.length - 1][2]);
      if (gone) continue;
      const a = ballState(cur[1], cur[0]), b = ballState(cur[2], cur[0] + 0.45); const u = clamp((t - cur[0]) / 0.45);
      const x = lerp(a.x, b.x, u), y = lerp(a.y - a.r * 2.2, b.y - b.r * 2.2, u) - Math.sin(u * Math.PI) * 160;
      out.push(<Img key={'pot' + pid} src={SG('spr/potato.png')} style={{position: 'absolute', left: x - 45, top: y - 66, width: 90, transform: `rotate(${u * 540}deg)`}} />);
      const tm = D.fx.find((f: any) => f.k === 'timer' && f.pid === pid && f.si === sc.i && t >= f.t && t < f.t + f.dur + 0.4);
      if (tm) {const rem = Math.max(0, tm.dur - (t - tm.t)); out.push(<div key={'tm' + pid} style={{position: 'absolute', left: x - 50, top: y - 150, width: 100, textAlign: 'center', fontFamily: FONT, fontSize: 46, color: rem < 1 ? '#ff3030' : '#fff', WebkitTextStroke: '6px #111', paintOrder: 'stroke fill'}}>{rem.toFixed(1)}</div>);}
    }
  }
  // hopscotch sinking tiles
  if (sc.id === 'g5') {
    for (const s of D.sink) {
      const u = t - s[0]; if (u < 0) continue; const p = GEO.hopscotch[s[1]]; const k = clamp(u / 0.6);
      out.push(<svg key={'sk' + s[0]} width={W} height={H} style={{position: 'absolute', left: 0, top: 0}}>
        <ellipse cx={p[0]} cy={p[1] + 6} rx={70} ry={24} fill="#0b0710" opacity={0.85} />
        <rect x={p[0] - 60} y={p[1] - 20 + k * 260} width={120} height={36} rx={6} fill="#5a4a7a" stroke="#111" strokeWidth={4} transform={`rotate(${k * 25} ${p[0]} ${p[1] + k * 260})`} opacity={1 - k * 0.6} />
        <PitBalls t={t} t0={s[0] + 0.5} x={p[0]} y={p[1] + 40} s={0.9} />
      </svg>);
    }
  }
  // rock paper scissors icons
  if (sc.id === 'g7') {
    for (const r of D.rps) {const u = t - r[0]; if (u < 0 || u > 1.1) continue;
      [['US', r[1]], ['IN', r[2]]].forEach(([c, h]: any) => {const p = ballState(c, t); out.push(<Img key={'rps' + c + r[0]} src={SG('spr/' + h + '.png')} style={{position: 'absolute', left: p.x - 70, top: p.y - p.r * 2 - 190 - (1 - pop(u / 0.2)) * 60, width: 140, transform: `scale(${pop(u / 0.2)})`}} />);});
    }
  }
  return <>{out}</>;
};

// ---------------------------------------------------------------- HUD
const HUD: React.FC<{t: number}> = ({t}) => {
  const outs = D.outs.filter((o: any) => t >= o[1] + 0.5).map((o: any) => o[0]);
  const back = D.fx.find((f: any) => f.k === 'ballpit'); const resurrect = back && t >= back.t + 0.5;
  const box = {background: 'rgba(16,14,20,0.82)', border: '3px solid #2c2a33', borderRadius: 16, color: '#fff', fontFamily: FONT, boxShadow: '0 5px 0 rgba(0,0,0,0.35)'} as const;
  return (
    <>
      <div style={{position: 'absolute', left: 30, top: 26, ...box, padding: '6px 22px', textAlign: 'center'}}>
        <div style={{fontSize: 22, color: '#cfd3dc'}}>💰 PRIZE</div><div style={{fontSize: 46, lineHeight: 1, color: '#ffd23f'}}>$1,000,000,000</div></div>
      <div style={{position: 'absolute', right: 30, top: 26, ...box, padding: '8px 22px', fontSize: 40}}>PLAYERS <span style={{color: '#ffd23f'}}>{resurrect ? 17 : 17 - outs.length}</span>/17</div>
      <div style={{position: 'absolute', left: '50%', top: 22, transform: 'translateX(-50%)', ...box, padding: '5px 12px', display: 'flex', gap: 6, borderRadius: 999}}>
        {D.all.filter((c: string) => c !== 'SM').map((c: string) => {const o = D.outs.find((x: any) => x[0] === c); const k = o && !resurrect ? clamp((t - o[1] - 0.4) / 0.5) : 0;
          return <div key={c} style={{position: 'relative', width: 40, height: 40}}>
            <Img src={S2('balls/' + c.toLowerCase() + '.png')} style={{width: 40, height: 40, position: 'absolute', filter: k > 0 ? `grayscale(${k}) brightness(${1 - 0.4 * k})` : undefined}} />
            {k > 0 && <svg width={40} height={40} style={{position: 'absolute', left: 0, top: 0, transform: `scale(${1 + 0.4 * Math.sin(k * Math.PI)})`}}><path d="M8 8 L32 32 M32 8 L8 32" stroke="#ff3030" strokeWidth={6} strokeLinecap="round" opacity={k} /></svg>}
          </div>;})}
      </div>
    </>
  );
};

// ---------------------------------------------------------------- overlays
const Overlays: React.FC<{t: number; inHook: boolean}> = ({t, inHook}) => {
  const out: React.ReactNode[] = [];
  for (const e of D.ov) {
    const u = t - e.t; if (u < 0) continue;
    if (inHook !== (e.k === 'hooktext' || e.k === 'title')) continue;
    const fade = (dur: number) => (u > dur - 0.3 ? 1 - (u - dur + 0.3) / 0.3 : 1);
    if (e.k === 'game' && u < e.dur) out.push(<AbsoluteFill key={'g' + e.t} style={{alignItems: 'center', justifyContent: 'center', background: `rgba(10,8,20,${0.55 * fade(e.dur) * clamp(u / 0.2)})`}}>
      <div style={{transform: `scale(${pop(u / 0.35)})`, opacity: fade(e.dur), textAlign: 'center'}}>
        <div style={{display: 'inline-block', background: '#ff3d7a', color: '#fff', fontFamily: FONT, fontSize: 48, padding: '6px 30px', borderRadius: 999, border: '5px solid #111', transform: 'rotate(-3deg)'}}>GAME {e.n}</div>
        <Stroke txt={e.txt} size={e.txt.length > 18 ? 112 : 140} />
        <div style={{marginTop: 14, display: 'inline-block', background: '#111', color: '#ffd23f', fontFamily: FONT, fontSize: 46, padding: '6px 30px', borderRadius: 14, border: '4px solid #ffd23f', opacity: clamp((u - 0.5) / 0.3)}}>TWIST: {e.twist}</div>
      </div></AbsoluteFill>);
    if (e.k === 'floor' && u < e.dur) {
      const y = u < 0.3 ? -150 + 150 * pop(u / 0.3) : u > e.dur - 0.3 ? -150 * ease((u - e.dur + 0.3) / 0.3) : 0;
      out.push(<div key={'f' + e.t} style={{position: 'absolute', left: '50%', top: 92 + y, transform: 'translateX(-50%)'}}>
        <div style={{background: 'repeating-linear-gradient(-45deg,#3cc8ff 0 24px,#111 24px 48px)', padding: 7, borderRadius: 14}}>
          <div style={{background: '#111', color: '#3cc8ff', fontFamily: FONT, fontSize: 44, padding: '4px 34px', borderRadius: 8, whiteSpace: 'nowrap'}}>🌙 {e.txt}</div></div></div>);
    }
    if (e.k === 'stamp' && u < e.dur) {
      out.push(<div key={'st' + e.t} style={{position: 'absolute', left: '50%', top: 100, transform: `translateX(-50%) scale(${lerp(2.2, 0.82, eout(u / 0.18))}) rotate(-4deg)`, opacity: fade(e.dur) * clamp(u / 0.1), textAlign: 'center'}}>
        <div style={{display: 'inline-flex', alignItems: 'center', gap: 16, border: '8px solid #ff2a2a', borderRadius: 16, padding: '6px 28px', background: 'rgba(255,255,255,0.92)'}}>
          <Img src={S2('balls/' + e.who.toLowerCase() + '.png')} style={{width: 70, filter: 'grayscale(1)'}} />
          <div style={{fontFamily: FONT, color: '#ff2a2a', fontSize: 72, letterSpacing: 4}}>ELIMINATED</div></div>
        {e.sub && <div style={{marginTop: 6, fontFamily: FONT, fontSize: 32, color: '#fff', WebkitTextStroke: '5px #111', paintOrder: 'stroke fill'}}>{e.sub}</div>}</div>);
    }
    if (e.k === 'musicstop' && u < e.dur + 0.4) out.push(<div key={'ms' + e.t} style={{position: 'absolute', left: '50%', top: 200, transform: `translateX(-50%) scale(${pop(u / 0.2)})`, opacity: 1 - clamp((u - e.dur) / 0.4)}}><Stroke txt="🎵 MUSIC STOPS! SIT!" size={96} /></div>);
    if (e.k === 'big' && u < 1.1) out.push(<div key={'b' + e.t} style={{position: 'absolute', left: '50%', top: '42%', transform: `translate(-50%,-50%) scale(${pop(u / 0.22) * (1 + 0.05 * u)}) rotate(-5deg)`, opacity: u > 0.85 ? 1 - (u - 0.85) / 0.25 : 1}}><Stroke txt={e.txt} size={e.txt.length > 14 ? 100 : 130} /></div>);
    if (e.k === 'seat') continue;
    if (e.k === 'confetti' && u < e.dur) out.push(<svg key="cf" width={W} height={H} style={{position: 'absolute', left: 0, top: 0}}><Confetti t={t} t0={e.t} x={W / 2} y={150} n={140} spread={1.4} /></svg>);
    if (e.k === 'hooktext' && u < e.dur) out.push(<div key={'h' + e.t} style={{position: 'absolute', left: 0, right: 0, bottom: 120, textAlign: 'center', transform: `scale(${pop(u / 0.25)})`, opacity: fade(e.dur)}}><div style={{display: 'inline-block'}}><Stroke txt={e.txt} size={100} /></div></div>);
    if (e.k === 'title' && u < e.dur + 99) out.push(<AbsoluteFill key="title" style={{alignItems: 'center', justifyContent: 'center'}}>
      <div style={{transform: `scale(${pop(u / 0.35) * (1 + u * 0.03)})`, textAlign: 'center'}}><Stroke txt="CHILDREN'S GAMES" size={170} sw={14} fill="#ff6bd6" shadow="#5a1a8a" />
        <div style={{marginTop: 14, display: 'inline-block', background: '#111', color: '#fff', fontFamily: FONT, fontSize: 52, padding: '8px 30px', borderRadius: 999, border: '4px solid #ffd23f', opacity: clamp((u - 0.4) / 0.3)}}>17 COUNTRIES · 1 BILLION $</div></div></AbsoluteFill>);
    if (e.k === 'end') out.push(<AbsoluteFill key="end" style={{background: `rgba(10,8,14,${0.62 * clamp(u / 0.3)})`, alignItems: 'center', justifyContent: 'center'}}>
      <div style={{transform: `scale(${pop(u / 0.3)})`, textAlign: 'center'}}><Stroke txt="WHO SHOULD HOST" size={96} /><Stroke txt="THE NEXT GAMES?" size={112} fill="#fff" />
        <div style={{marginTop: 18, display: 'inline-block', background: '#ffd23f', border: '5px solid #111', borderRadius: 999, padding: '8px 40px', fontFamily: FONT, fontSize: 50}}>💬 COMMENT NOW!</div></div></AbsoluteFill>);
  }
  return <>{out}</>;
};

// ---------------------------------------------------------------- world
const World: React.FC<{t: number; sc: any}> = ({t, sc}) => {
  const balls: string[] = D.all;
  const cur = D.lines.filter((l: any) => t >= l.t && t < l.t + l.d && l.si === sc.i);
  const speaking: Record<string, any> = {}; for (const l of cur) speaking[l.who] = l;
  const lead = cur.find((l: any) => l.lead && D.balls[l.who]);
  const leadPos = lead ? ballState(lead.who, t) : null;
  const items = balls.map((c) => ({c, s: ballState(c, t)})).filter((o) => o.s.vis && o.s.x > -300 && o.s.x < W + 300).sort((a, b) => a.s.y - b.s.y);
  const teamOf = (c: string) => D.teams.findIndex((tm: string[]) => tm.includes(c));
  const rope = D.props.find((p: any) => p.k === 'rope3' && p.si === sc.i);
  const spin = D.fx.filter((f: any) => (f.k === 'spin' || f.k === 'dance') && f.si === sc.i && t >= f.t && t < f.t + f.dur);
  return (
    <>
      <Img src={SG('bg/' + sc.bg + '.jpg')} style={{position: 'absolute', left: 0, top: 0, width: W, height: H}} />
      <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
        <defs><radialGradient id="pitG"><stop offset="0" stopColor="#ff6bd6" /><stop offset="0.5" stopColor="#3cc8ff" /><stop offset="1" stopColor="#0b0710" /></radialGradient></defs>
        <GameFX t={t} sc={sc} />
      </svg>
      <GameProps t={t} sc={sc} />
      {items.map(({c, s}, i) => {
        let m = moodAt(c, t); if (m === 'auto') m = 'neutral';
        const line = speaking[c];
        const fi = line ? Math.floor((t - line.t) * FPS) : -1; const talk = line && fi >= 0 && fi < line.env.length ? line.env[fi] : 0;
        const look = leadPos && lead.who !== c ? clamp((leadPos.x - s.x) / 300, -1, 1) : (hash(i + Math.floor(t / 3)) - 0.5);
        const blink = ((t + hash(i) * 4) % 3.7) < 0.11;
        const breathe = Math.sin(t * 2.6 + i * 1.3) * 0.025;
        let sx = s.sx * (1 - breathe * 0.6), sy = s.sy * (1 + breathe), dy = -s.air, rot = s.rot, dx = 0;
        if (line) {dy -= talk * 10; sy *= 1 + talk * 0.05;}
        if ((m === 'scared' || m === 'shock') && !line) dx += Math.sin(t * 50 + i) * 1.6;
        if (m === 'happy' && !line && s.air === 0) dy -= Math.abs(Math.sin(t * 6 + i)) * 6;
        // tug of war: teams lean and slide with the pull
        if (rope && teamOf(c) >= 0 && rope.pull) {
          let pv = [0, 0, 0]; let prev = rope.pull[0];
          for (const pk of rope.pull) {if (t >= pk[0]) prev = pk;}
          const nxt = rope.pull.find((pk: any) => pk[0] > t) || prev; const k = nxt === prev ? 1 : ease((t - prev[0]) / (nxt[0] - prev[0]));
          pv = prev[1].map((v: number, j: number) => lerp(v, nxt[1][j], k));
          const ti = teamOf(c); const plat = rope.plat; const cx = (plat[0][0] + plat[1][0] + plat[2][0]) / 3, cy = (plat[0][1] + plat[1][1] + plat[2][1]) / 3;
          dx += (cx - plat[ti][0]) * -pv[ti] * 0.25; dy += (cy - plat[ti][1]) * -pv[ti] * 0.25;
          rot += Math.sign(plat[ti][0] - cx || 1) * 14 + Math.sin(t * 20 + i) * 2;
        }
        for (const sp of spin) if (sp.who.includes(c)) {const u = (t - sp.t) / sp.dur; rot += sp.k === 'spin' ? u * 360 : Math.sin(u * Math.PI * 8) * 25; if (sp.k === 'dance') dy -= Math.abs(Math.sin(u * Math.PI * 8)) * 25;}
        const R = s.r;
        const td = D.fx.find((f: any) => f.k === 'trapdoor' && f.si === sc.i && f.who === c && t >= f.t - 0.05);
        let clip: string | undefined;
        if (td) {const L0 = s.x - R * 1.5, T0 = s.y - R * 2.9; const hx = td.x - L0, hy = td.y - 4 - T0, rx = td.r * 1.3, ry = td.r * 0.4;
          clip = `path('M -3000 -3000 H 3000 V ${hy} H ${hx + rx} A ${rx} ${ry} 0 0 1 ${hx - rx} ${hy} H -3000 Z')`;}
        return (
          <div key={c} style={{position: 'absolute', left: s.x - R * 1.5, top: s.y - R * 2.9, width: R * 3, height: R * 3.2, clipPath: clip}}>
            <div style={{position: 'absolute', left: R * 0.75, top: R * 2.72, width: R * 1.5, height: R * 0.3, borderRadius: '50%', background: 'rgba(0,0,0,0.33)', filter: 'blur(3px)', transform: `scale(${1 - clamp(s.air / 300) * 0.5})`}} />
            <div style={{position: 'absolute', left: 0, top: 0, width: R * 3, height: R * 3.2, transform: `translate(${dx}px,${dy}px) rotate(${rot}deg) scale(${sx},${sy})`, transformOrigin: '50% 90%'}}>
              <Ball2 c={c} r={R} t={t} mood={(MOODMAP[m] || 'neutral') as Mood} talk={talk} look={look} blink={blink} stone={0} seed={i} />
            </div>
          </div>
        );
      })}
    </>
  );
};

// ---------------------------------------------------------------- main
export const ChildrensGames: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const hm = hookMap(t);
  const inHook = !!hm;
  const tS = hm ? hm.tS : t;
  const titleShot = hm && hm.tS < 0;
  const sc = titleShot ? D.scenes.find((s: any) => s.id === 'hook') : sceneAt(tS);
  let {cx, cy, s} = camAt(tS);
  if (hm && !titleShot) s *= 1.12 + 0.05 * (t - hm.seg[0]);
  const st = tS - sc.t0; const tin = clamp(st / 0.35); const tout = sc.t1 ? clamp((sc.t1 - tS) / 0.3) : 1;
  let trX = 0, trBlur = 0;
  if (!inHook && (sc.trans === 'whip' || sc.trans === 'run')) {trX = (1 - eout(tin)) * 560; trBlur = (1 - tin) * 16;}
  const nx = D.scenes[D.scenes.indexOf(sc) + 1];
  if (!inHook && nx && (nx.trans === 'whip' || nx.trans === 'run')) {trX -= (1 - tout) * 560; trBlur += (1 - tout) * 16;}
  const flash = (!inHook && sc.trans === 'flash' ? 1 - tin : 0) + (hm ? 1 - clamp((t - hm.seg[0]) / 0.18) : 0);
  const fadeIn = sc.trans === 'fade' ? 1 - tin : 0;
  const elim = D.outs.find((o: any) => tS > o[1] - 0.2 && tS < o[1] + 0.5);
  const amp = elim ? 6 : 0; const shx = amp ? Math.sin(tS * 90) * amp : 0, shy = amp ? Math.cos(tS * 77) * amp * 0.7 : 0;
  const world = `translate(${W / 2 - cx * s + shx + trX}px, ${H / 2 - cy * s + shy}px) scale(${s})`;
  const lines = D.lines.filter((l: any) => t >= l.t && t < l.t + l.d + 0.15);
  const narr = lines.find((l: any) => l.who === 'NARR');
  const hostL = lines.find((l: any) => l.who === 'HOST');
  const speech = inHook ? [] : lines.filter((l: any) => l.lead && D.balls[l.who] && l.si === sc.i).slice(0, 1);
  const vign = elim ? Math.sin(clamp((tS - elim[1] + 0.2) / 0.7) * Math.PI) : 0;
  return (
    <AbsoluteFill style={{background: '#000', overflow: 'hidden', fontFamily: FONT}}>
      <AbsoluteFill style={{transform: world, transformOrigin: '0 0', filter: `${TINT[sc.tint] || ''} ${trBlur > 0.5 ? `blur(${trBlur}px)` : ''}`}}>
        {titleShot ? <Img src={SG('bg/exterior.jpg')} style={{position: 'absolute', width: W, height: H, transform: `scale(${1.05 + 0.04 * (t - 6.2)})`}} /> : <World t={tS} sc={sc} />}
      </AbsoluteFill>
      {vign > 0 && <AbsoluteFill style={{background: `radial-gradient(ellipse at center, transparent 45%, rgba(0,0,0,${0.5 * vign}) 100%)`}} />}
      {inHook && !titleShot && <><div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 70, background: '#000'}} /><div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 70, background: '#000'}} /></>}
      {speech.map((l: any) => {const p = ballState(l.who, tS); const sx = (p.x - cx) * s + W / 2 + trX, sy = (p.y - p.r * 2.25 - p.air - cy) * s + H / 2; return <Bubble key={l.t} x={sx} y={sy} line={l} t={t} />;})}
      {narr && <div style={{position: 'absolute', left: 200, right: 200, top: inHook ? 90 : 150, textAlign: 'center'}}>
        <div style={{display: 'inline-block', background: 'rgba(15,12,10,0.86)', border: '4px solid #ffb347', borderRadius: 20, padding: '14px 30px', color: '#fff', fontFamily: FONT, fontSize: 42, lineHeight: 1.15}}>{narr.txt.toUpperCase()}</div></div>}
      {hostL && !inHook && <div style={{position: 'absolute', left: 260, right: 260, top: 150, textAlign: 'center', transform: `scale(${pop((t - hostL.t) * 5)})`}}>
        <div style={{display: 'inline-flex', alignItems: 'center', gap: 14, background: '#1b1240', border: '5px solid #ff6bd6', borderRadius: 22, padding: '10px 26px', color: '#fff', fontFamily: FONT, fontSize: 40, lineHeight: 1.12, boxShadow: '0 8px 0 rgba(0,0,0,0.4)'}}>
          <Img src={SG('spr/host.png')} style={{height: 70}} /><span>{hostL.txt.toUpperCase()}</span></div></div>}
      {!inHook && sc.kind !== 'end' && sc.id !== 'hall' && <HUD t={t} />}
      <Overlays t={t} inHook={inHook} />
      {flash > 0 && <AbsoluteFill style={{background: '#fff', opacity: clamp(flash)}} />}
      {fadeIn > 0 && <AbsoluteFill style={{background: '#000', opacity: fadeIn}} />}
    </AbsoluteFill>
  );
};
