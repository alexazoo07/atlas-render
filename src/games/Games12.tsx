import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame, Easing} from 'remotion';
import '@fontsource/lilita-one';
import TL from './timeline12.json';
import {Ball3 as Ball2, Mood3 as Mood} from './Ball3';

const D: any = TL;
export const GAMES9_FRAMES: number = D.frames;
const W = 1920, H = 1080, FPS = 60, ENVF = 30;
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
// ================================================================ V4 additions
type Gait = {stride: number; h: number; sway: number; lean: number; wig?: number; shape: 'hop' | 'square' | 'skip' | 'roll' | 'kanga'};
const GAIT: Record<string, Gait> = {
  stride: {stride: 1.7, h: 0.42, sway: 6, lean: 4, shape: 'hop'},
  sprint: {stride: 1.15, h: 0.2, sway: 4, lean: 10, shape: 'hop'},
  samba: {stride: 1.35, h: 0.34, sway: 15, lean: 0, wig: 0.2, shape: 'hop'},
  calm: {stride: 1.0, h: 0.12, sway: 3, lean: 2, shape: 'hop'},
  march: {stride: 1.05, h: 0.24, sway: 0, lean: 0, shape: 'square'},
  strut: {stride: 1.25, h: 0.3, sway: 10, lean: 3, shape: 'hop'},
  lazy: {stride: 0.95, h: 0.1, sway: 13, lean: 0, shape: 'hop'},
  bouncy: {stride: 1.45, h: 0.62, sway: 7, lean: 2, shape: 'hop'},
  skip: {stride: 1.4, h: 0.42, sway: 9, lean: 2, shape: 'skip'},
  tiptoe: {stride: 0.7, h: 0.13, sway: 2, lean: 0, shape: 'hop'},
  kangaroo: {stride: 2.8, h: 1.05, sway: 0, lean: 6, shape: 'kanga'},
  roll: {stride: 1.0, h: 0.0, sway: 0, lean: 0, shape: 'roll'},
};
// V5: one clean hop-walk for everybody, each ball with its own stride, hop height, sway and phase
const gaitOf = (c: string): Gait => {
  const hh = (k: number) => hash(c.charCodeAt(0) * 13 + c.charCodeAt(1) * 7 + k * 31);
  return {stride: 1.15 + hh(1) * 0.55, h: 0.2 + hh(2) * 0.2, sway: 3 + hh(3) * 5, lean: 3 + hh(4) * 4, shape: 'hop'};
};
const smooth = (u: number) => u * u * (3 - 2 * u);
type WalkInfo = {fr: number; v: number; dx: number; dy: number; stride: number};
const walkState = (c: string, p: any, k: any, u: number, dur: number) => {
  const G = gaitOf(c);
  const eased = k[5] === 'walkE';
  const e = eased ? smooth(u) : u;
  const vf = eased ? clamp(6 * u * (1 - u) / 1.5) : 1;
  const x = lerp(p[1], k[1], e), y = lerp(p[2], k[2], e), r = lerp(p[3], k[3], e);
  const segLen = Math.hypot(k[1] - p[1], k[2] - p[2]);
  const dist = (p[7] || 0) + segLen * e;
  const stride = Math.max(8, G.stride * r);
  const ph = dist / stride + hash(c.charCodeAt(0) * 7 + c.charCodeAt(1)) * 3;
  const fr = ph - Math.floor(ph);
  const v = segLen / Math.max(0.05, dur) * (eased ? 6 * u * (1 - u) : 1);
  const dir = Math.sign(k[1] - p[1]) || 1;
  let air = 0, rot = 0, sx = 1, sy = 1, wx = 0;
  if (G.shape === 'roll') {
    rot = dist / Math.max(10, r) * 57.3 * dir;
  } else {
    let hop = Math.sin(fr * Math.PI);
    if (G.shape === 'square') hop = Math.min(1, Math.sin(fr * Math.PI) * 1.8);
    if (G.shape === 'skip') hop = Math.floor(ph) % 2 ? Math.sin(fr * Math.PI) * 0.45 : Math.sin(fr * Math.PI);
    if (G.shape === 'kanga') hop = Math.pow(Math.sin(fr * Math.PI), 0.8);
    air = hop * G.h * r * vf;
    rot = (Math.sin(ph * Math.PI) * G.sway + G.lean * dir) * vf;
    if (G.wig) wx = Math.sin(ph * Math.PI * 0.5) * G.wig * r * vf;
    const land = fr < 0.12 || fr > 0.94;
    if (land && vf > 0.3) {sy = 0.88; sx = 1.1;} else {sy = 1 + 0.07 * hop * vf; sx = 1 / sy;}
  }
  return {x: x + wx, y, r, air, rot, sx, sy, walk: {fr, v, dx: k[1] - p[1], dy: k[2] - p[2], stride} as WalkInfo};
};

// dust puffs behind running balls
const Dust: React.FC<{s: any; col: string}> = ({s, col}) => {
  const w: WalkInfo | undefined = s.walk; if (!w || w.v < 60 || s.air > s.r * 0.4) return null;
  const tau = w.fr * w.stride / Math.max(1, w.v); if (tau > 0.45) return null;
  const L = Math.hypot(w.dx, w.dy) || 1; const back = w.fr * w.stride;
  const px = s.x - w.dx / L * back, py = s.y - w.dy / L * back;
  const k = tau / 0.45;
  return <g opacity={0.55 * (1 - k)}>{[-1, 1].map((i) => <ellipse key={i} cx={px + i * s.r * (0.3 + k * 0.5)} cy={py - s.r * 0.1 - k * s.r * 0.3} rx={s.r * (0.25 + k * 0.35)} ry={s.r * (0.16 + k * 0.2)} fill={col} />)}</g>;
};
const DUSTCOL: Record<string, string> = {hall: '#e6cf9a', stage: '#d8a868', gym: '#ecd29a', arena: '#5a4a48', glass2: '#d8c080', jelly: '#e8d29a', exterior: '#ecd29a', glass: '#9fb7c8', fieldrev: '#e8cf9a', field: '#e8cf9a', tiles: '#888', arena2: '#a08888', circus: '#e2c08a'};

// ---------------------------------------------------------------- instruction animations (blueprint style)
const Icon: React.FC<{c: string; x: number; y: number; r?: number; op?: number; x2?: boolean; ok?: boolean; sq?: number; rot?: number}> = ({c, x, y, r = 40, op = 1, x2, ok, sq = 1, rot = 0}) => (
  <g opacity={op} transform={`translate(${x} ${y}) rotate(${rot}) scale(${1 / Math.sqrt(sq)} ${sq})`}>
    <ellipse cx={0} cy={r * 1.02} rx={r * 0.8} ry={r * 0.18} fill="#000" opacity={0.25} />
    <image href={S2('balls/' + c.toLowerCase() + '.png')} x={-r} y={-r} width={r * 2} height={r * 2} />
    <circle cx={0} cy={0} r={r} fill="none" stroke="#fff" strokeWidth={3} />
    {x2 && <path d={`M${-r * 0.8} ${-r * 0.8} L${r * 0.8} ${r * 0.8} M${r * 0.8} ${-r * 0.8} L${-r * 0.8} ${r * 0.8}`} stroke="#ff3040" strokeWidth={r * 0.28} strokeLinecap="round" />}
    {ok && <path d={`M${-r * 0.6} 0 L${-r * 0.15} ${r * 0.5} L${r * 0.75} ${-r * 0.6}`} stroke="#5fe06a" strokeWidth={r * 0.28} strokeLinecap="round" strokeLinejoin="round" fill="none" />}
  </g>
);
const LINE = '#cfe6ff';
const Howto: React.FC<{t: number}> = ({t}) => {
  const h = (D.howto || []).find((q: any) => t >= q[0] - 0.5 && t < q[1] + 0.5); if (!h) return null;
  const [h0, h1, game, st] = h; const u = t - h0;
  let step = 0; st.forEach((s: number, i: number) => {if (t >= s) step = i;});
  const ls = t - st[step];               // time inside the current step
  const NAMES: Record<string, string> = {g1: 'THE TOTEM', g2: 'MUSICAL STUMPS', g3: 'COCONUT WAR', g4: 'ROPE BRIDGE', g5: 'TUG OF WAR', g6: 'FIRE ROPE'};
  const body: React.ReactNode[] = [];
  const cs = ['US', 'MX', 'BR', 'IN', 'GB', 'FR'];
  if (game === 'g1') {
    body.push(<line key="s" x1={360} y1={430} x2={360} y2={830} stroke={LINE} strokeWidth={6} strokeDasharray="14 10" />);
    body.push(<g key="f">{Array.from({length: 8}).map((_, i) => <rect key={i} x={1540 + (i % 2) * 22} y={430 + i * 50} width={22} height={50} fill={i % 2 ? '#fff' : '#111'} />)}</g>);
    const light = step === 1 ? 'red' : 'green';
    body.push(<g key="l"><rect x={1660} y={300} width={110} height={200} rx={24} fill="#0b1626" stroke={LINE} strokeWidth={4} /><circle cx={1715} cy={355} r={38} fill={light === 'red' ? '#ff3040' : '#33384a'} /><circle cx={1715} cy={445} r={38} fill={light === 'green' ? '#3cff7a' : '#33384a'} /></g>);
    const prog = step === 0 ? clamp(ls / 3) * 0.45 : step === 1 ? 0.45 : 0.45 + clamp(ls / 3) * 0.55;
    [0, 1, 2].forEach((i) => {
      const x = 420 + prog * 1080 * [1, 0.9, 0.8][i]; const y = 520 + i * 120; const wig = step === 1 && i === 1 && ls > 0.6 ? Math.sin(ls * 40) * 8 : 0;
      const dead = step >= 1 && i === 1 && ls > 1.6;
      if (step === 1 && i === 1 && ls > 1.1 && ls < 1.8) body.push(<line key="lz" x1={960} y1={-50} x2={x} y2={y} stroke="#ff3040" strokeWidth={8} />);
      body.push(<Icon key={i} c={cs[i]} x={x + wig} y={y} r={46} x2={dead || (step === 2 && i === 1)} op={step === 2 && i === 1 ? 0.4 : 1} ok={step === 2 && prog > 0.97 && i !== 1} />);
    });
    if (step === 2) body.push(<text key="tm" x={960} y={390} textAnchor="middle" fontFamily="Lilita One" fontSize={90} fill="#ffd23f">⏱ 0:{String(Math.max(0, 9 - Math.floor(ls * 3))).padStart(2, '0')}</text>);
  }
  if (game === 'g2') {
    const xs = [760, 960, 1160];
    xs.forEach((x, i) => body.push(<g key={'st' + i}><rect x={x - 45} y={640} width={90} height={22} rx={10} fill="#ff4d4d" stroke={LINE} strokeWidth={4} /><path d={`M${x - 35} 662 L${x - 45} 760 M${x + 35} 662 L${x + 45} 760 M${x} 662 L${x} 760`} stroke={LINE} strokeWidth={5} /></g>));
    const stop = step >= 1 && ls > 0.4;
    body.push(<text key="mn" x={960} y={440} textAnchor="middle" fontFamily="Lilita One" fontSize={110} fill={stop ? '#ff3040' : '#ffd23f'}>{stop ? '🔇' : '♪ ♫ ♪'}</text>);
    cs.slice(0, 4).forEach((c, i) => {
      const a = (step === 0 ? u : st[1] - h0) * 1.6 + i * Math.PI / 2;
      let x = 960 + Math.cos(a) * 380, y = 640 + Math.sin(a) * 150;
      if (stop && i < 3) {const k = clamp((ls - 0.4) / 0.4); x = lerp(x, xs[i], k); y = lerp(y, 600, k) - Math.sin(k * Math.PI) * 120;}
      body.push(<Icon key={c} c={c} x={x} y={y} r={44} x2={i === 3 && step === 2} />);
    });
  }
  if (game === 'g3') {
    body.push(<line key="cl" x1={960} y1={420} x2={960} y2={880} stroke="#ff3040" strokeWidth={8} />);
    const L = [['US', 640, 520], ['GB', 560, 680], ['IN', 700, 800]], Rr = [['MX', 1280, 520], ['BR', 1360, 680], ['PT', 1220, 800]];
    L.forEach(([c, x, y]: any) => body.push(<Icon key={c} c={c} x={x} y={y} r={44} />));
    const tgt = step === 0 ? 0 : step === 1 ? 1 : 2;
    const k = clamp((ls % 2.2) / 1.0);
    Rr.forEach(([c, x, y]: any, i: number) => {
      let yy = y, sq = 1;
      if (i === tgt && step === 0 && k > 0.6 && k < 1) yy = y - Math.sin((k - 0.6) / 0.4 * Math.PI) * 120;
      if (i === tgt && step === 1 && k > 0.6 && k < 1) sq = 0.55;
      body.push(<Icon key={c} c={c} x={x} y={yy} r={44} sq={sq} x2={i === 2 && step === 2 && k >= 1} />);
    });
    const [sx, sy] = [L[tgt][1] as number, L[tgt][2] as number]; const [ex, ey] = [Rr[tgt][1] as number, Rr[tgt][2] as number];
    if (k < 1) {const bx = lerp(sx, ex, k), by = lerp(sy - 60, ey - (step === 1 ? 70 : step === 0 ? 20 : 0), k) - Math.sin(k * Math.PI) * 120;
      body.push(<circle key="bl" cx={bx} cy={by} r={20} fill="#e63946" stroke="#fff" strokeWidth={3} />);}
    else if (step === 2) body.push(<text key="bk" x={ex} y={ey - 80} textAnchor="middle" fontFamily="Lilita One" fontSize={70} fill="#ffd23f">💥</text>);
  }
  if (game === 'g4') {
    const tiles = [[560, 760], [700, 680], [840, 600], [980, 520], [1120, 600], [1260, 680], [1400, 600]];
    const fake = 3;
    tiles.forEach(([x, y], i) => {const cr = step >= 1 && i === fake; body.push(<rect key={i} x={x - 55} y={y - 22} width={110} height={44} rx={8} fill={cr ? '#ff3040' : '#1d3a5a'} stroke={LINE} strokeWidth={4} opacity={cr && step === 2 ? 0.3 : 1} />);});
    const n = Math.max(0, step === 0 ? Math.min(tiles.length - 1, Math.floor(ls / 0.5)) : Math.min(fake, Math.floor(ls / 0.5)));
    const [x, y] = tiles[n]; const f = (ls / 0.5) % 1;
    const fall = step >= 1 && n === fake ? clamp((ls - fake * 0.5) / 0.8) : 0;
    body.push(<Icon key="h" c="GB" x={x} y={y - 50 - Math.sin(f * Math.PI) * 40 * (1 - fall) + fall * 300} r={40} op={1 - fall * 0.7} x2={fall > 0.5} />);
  }
  if (game === 'g5') {
    const d = step === 0 ? Math.sin(ls * 3) * 40 : -clamp(ls / 1.2) * 260;
    body.push(<rect key="j" x={760} y={760} width={400} height={90} rx={30} fill="#5fe06a" opacity={0.7} />);
    body.push(<line key="rp" x1={420 + d} y1={600} x2={1500 + d} y2={600} stroke="#e8b866" strokeWidth={12} />);
    ['US', 'MX', 'BR'].forEach((c, i) => body.push(<Icon key={c} c={c} x={480 + i * 110 + d} y={610} r={42} rot={-12} />));
    ['IN', 'GB', 'AU'].forEach((c, i) => {const fallk = step === 1 ? clamp((ls - 0.6 - i * 0.15) / 0.6) : 0; body.push(<Icon key={c} c={c} x={1220 + i * 110 + d - fallk * 200} y={610 + fallk * 200} r={42} rot={12} x2={fallk >= 1} />);});
  }
  if (game === 'g6') {
    const per = step === 0 ? 1.4 : 0.8; const ph = (u / per) * Math.PI * 2;
    const my = 640 + 160 * Math.cos(ph);
    body.push(<path key="rp" d={`M560 560 Q960 ${my * 2 - 600} 1360 560`} stroke="#ff3048" strokeWidth={10} fill="none" />);
    if (step >= 1) body.push(<path key="rp2" d={`M560 560 Q960 ${(640 + 160 * Math.cos(ph + Math.PI)) * 2 - 600} 1360 560`} stroke="#ff8a1e" strokeWidth={10} fill="none" />);
    ['US', 'MX', 'BR'].forEach((c, i) => {
      const bot = Math.cos(ph) > 0.7 || (step >= 1 && Math.cos(ph + Math.PI) > 0.7);
      const out = step === 2 && i === 2 && ls > 1; const win = step === 2 && i === 1 && ls > 1.5;
      body.push(<Icon key={c} c={c} x={800 + i * 160} y={720 - (bot && !out ? 70 : 0) + (out ? clamp(ls - 1) * 400 : 0)} r={42} x2={out} ok={win} op={out ? 0.6 : 1} />);
    });
    if (step === 2 && ls > 1.5) body.push(<text key="cr" x={960} y={560} textAnchor="middle" fontSize={90}>👑</text>);
  }
  const fadeA = clamp((t - h0 + 0.5) / 0.4) * clamp((h1 + 0.5 - t) / 0.4);
  return (
    <AbsoluteFill style={{background: '#0d1b30', opacity: fadeA}}>
      <AbsoluteFill style={{backgroundImage: 'linear-gradient(rgba(140,190,255,0.10) 2px, transparent 2px), linear-gradient(90deg, rgba(140,190,255,0.10) 2px, transparent 2px)', backgroundSize: '60px 60px'}} />
      <AbsoluteFill style={{backgroundImage: 'linear-gradient(rgba(140,190,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(140,190,255,0.05) 1px, transparent 1px)', backgroundSize: '15px 15px'}} />
      
      <div style={{position: 'absolute', right: 70, bottom: 60, display: 'flex', gap: 14}}>{st.map((_: number, i: number) => <div key={i} style={{width: 26, height: 26, borderRadius: 999, background: i <= step ? '#ffd23f' : 'rgba(255,255,255,0.2)', border: '3px solid #fff'}} />)}</div>
      <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0}}>{body}</svg>
      
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- dodgeballs
const r3 = (y: number) => 30 + (y - 620) * 0.075;
const dballAt = (b: any, t: number) => {
  let best: any = null, bestT = -1e9;
  for (const h of b.hold) if (t >= h[0] && t < (h[1] ?? 1e9) && h[0] > bestT) {best = {hold: h}; bestT = h[0];}
  for (const s of b.segs) if (t >= s[0] && t <= s[1] && s[0] > bestT) {best = {seg: s}; bestT = s[0];}
  if (!best) {
    const segs = b.segs.filter((s: any) => s[1] <= t); const holds = b.hold.filter((h: any) => h[1] != null && h[1] <= t);
    const ls = segs.length ? segs[segs.length - 1] : null; const lh = holds.length ? holds[holds.length - 1] : null;
    if (ls && (!lh || ls[1] >= lh[1])) return t - ls[1] > 2.2 ? null : {x: ls[5], y: ls[6], z: ls[7]};
    return null;
  }
  if (best.hold) {
    const p = ballState(best.hold[2], t); if (!p.vis) return null;
    const pose = X.g3.pose.find((q: any) => q[2] === best.hold[2] && q[3] === 'windup' && t >= q[0] && t < q[1]);
    const side = p.x < 960 ? 1 : -1;
    return {x: p.x - (pose ? side * p.r * 0.6 : 0), y: p.y + 2, z: p.r * 2.3 + p.air + Math.sin(t * 6) * 3 + (pose ? p.r * 0.2 : 0)};
  }
  const s = best.seg; const u = clamp((t - s[0]) / Math.max(0.01, s[1] - s[0]));
  return {x: lerp(s[2], s[5], u), y: lerp(s[3], s[6], u), z: lerp(s[4], s[7], u) + 4 * s[8] * u * (1 - u)};
};
const DBall: React.FC<{p: any; t: number; b: any}> = ({p, t, b}) => {
  const rb = r3(p.y) * 0.45;
  const prev = dballAt(b, t - 0.035);
  const fast = prev && Math.hypot(prev.x - p.x, (prev.y - prev.z) - (p.y - p.z)) > 18;
  return <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
    <ellipse cx={p.x} cy={p.y + 2} rx={rb * (1.1 - Math.min(0.5, p.z / 400))} ry={rb * 0.32} fill="#000" opacity={0.3 * (1 - Math.min(0.7, p.z / 400))} />
    {fast && prev && [0.35, 0.18].map((a, i) => {const q = dballAt(b, t - 0.035 * (i + 1)); return q ? <circle key={i} cx={q.x} cy={q.y - q.z - rb} r={rb * 0.92} fill="#b07a4a" opacity={a} /> : null;})}
    <g transform={`translate(${p.x} ${p.y - p.z - rb}) rotate(${(p.x + p.z) * 1.4})`}>
      <circle r={rb} fill="#7a4a24" stroke="#111" strokeWidth={3} />
      <path d={`M${-rb} 0 Q0 ${rb * 0.55} ${rb} 0`} fill="none" stroke="#4b2a12" strokeWidth={2.5} />
      <path d={`M0 ${-rb} Q${rb * 0.5} 0 0 ${rb}`} fill="none" stroke="#4b2a12" strokeWidth={2.5} />
      <ellipse cx={-rb * 0.35} cy={-rb * 0.4} rx={rb * 0.32} ry={rb * 0.2} fill="#fff" opacity={0.55} />
    </g>
  </svg>;
};
const fmtT = (s: number) => {if (s < 10) return `0:0${Math.max(0, s).toFixed(1)}`; const v = Math.ceil(s); return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`;};
const g1rem = (t: number) => {const g = X.g1; const [A, Bq] = g.slow; if (t < A) return g.total - (t - g.go); if (t < Bq) return 1 - (t - A) / (Bq - A); return 0;};

type BS = {x: number; y: number; r: number; rot: number; air: number; sx: number; sy: number; vis: boolean; ground: number; walk?: any};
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
  if (k[5] === 'walk' || k[5] === 'walkE') {const w = walkState(c, p, k, u, dur); return {...st, ...w, ground: w.y};}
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
  shy: 'blush', shock: 'shock', dead: 'dead', sleep: 'sleep', strain: 'strain', tired: 'tired', determined: 'determined', worried: 'worried', panic: 'panic', excited: 'excited', serious: 'serious'};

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
  const bx = clamp(x - bw / 2, 24, W - bw - 24); const by = clamp(y - bh - 30, 150, H - bh - 40);
  const s = pop(u * 6) * (1 - clamp((u - line.d - 0.15) / 0.15)); let k = 0;
  return (
    <div style={{position: 'absolute', left: bx, top: by, width: bw, transform: `scale(${s})`, transformOrigin: `${clamp(x - bx, 30, bw - 30)}px ${bh + 20}px`}}>
      <div style={{background: '#fff', border: '5px solid #111', borderRadius: 26, padding: '13px 26px', fontFamily: FONT, fontSize: fs, color: '#111', lineHeight: 1.12, boxShadow: '0 7px 0 rgba(0,0,0,0.35)'}}>
        {lines.map((l, i) => <div key={i} style={{whiteSpace: 'nowrap'}}>{l.map((wd, j) => {k++; return <span key={j} style={{color: '#111', opacity: k <= shown ? 1 : 0.6}}>{wd}{j < l.length - 1 ? ' ' : ''}</span>;})}</div>)}
      </div>
      <svg width={46} height={30} style={{position: 'absolute', left: clamp(x - bx - 23, 22, bw - 68), top: '100%', marginTop: -6}}><path d="M0 0 L23 28 L46 0 Z" fill="#fff" stroke="#111" strokeWidth={5} strokeLinejoin="round" /><rect x={3} y={0} width={40} height={6} fill="#fff" /></svg>
    </div>
  );
};
const Stroke: React.FC<{txt: string; size: number; fill?: string; sw?: number; shadow?: string}> = ({txt, size, fill = '#FFD23F', sw = 10, shadow = '#d62828'}) => (
  <div style={{fontFamily: FONT, fontSize: size, color: fill, WebkitTextStroke: `${sw}px #111`, paintOrder: 'stroke fill', textShadow: `0 ${size * 0.07}px 0 ${shadow}`, lineHeight: 1.02, whiteSpace: 'nowrap'}}>{txt}</div>
);

const Smoke: React.FC<{t: number; x: number; y: number; s?: number; light?: boolean}> = ({t, x, y, s = 1, light}) => (
  <>{Array.from({length: 7}).map((_, i) => {const ph = (t * 0.12 + i / 7) % 1; const w = (120 + ph * 260) * s;
    return <image key={i} href={S3(`spr/steam_${i % 3 === 0 ? 2 : i % 3 === 1 ? 1 : 4}.png`)} x={x - w / 2 + ph * 80 * s} y={y - ph * 300 * s - w * 0.4} width={w} height={w * 0.75} opacity={(1 - ph) * 0.45} style={{filter: light ? 'none' : 'brightness(0.45) sepia(0.4)'}} />;})}</>
);

const TINT: Record<string, string> = {warm: 'sepia(0.06) saturate(1.05)', red: 'saturate(1.05)', night: 'brightness(0.86) saturate(1.05)', party: 'saturate(1.08)', none: ''};
const X: any = D.extra;
const SVG: React.FC<{children: React.ReactNode}> = ({children}) => <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>{children}</svg>;
const Poof: React.FC<{u: number; x: number; y: number; s: number}> = ({u, x, y, s}) => {
  if (u < 0 || u > 1.1) return null;
  return <>{[0, 1, 2, 3].map((i) => {const ph = clamp((u - i * 0.06) / 0.9); const w = s * (90 + ph * 150); const a = i * 1.7;
    return <image key={i} href={S3(`spr/steam_${[2, 1, 4, 0][i]}.png`)} x={x - w / 2 + Math.cos(a) * ph * 60 * s / 60} y={y - w * 0.4 - ph * 70 + Math.sin(a) * 20} width={w} height={w * 0.75} opacity={(1 - ph) * 0.95} />;})}</>;
};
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
const Sparks: React.FC<{u: number; x: number; y: number; n?: number; col?: string; s?: number}> = ({u, x, y, n = 18, col = '#ffe14d', s = 1}) => {
  if (u < 0 || u > 0.8) return null;
  return <>{Array.from({length: n}).map((_, i) => {const a = hash(i + 11) * Math.PI * 2; const v = (250 + hash(i + 2) * 500) * s; const px = x + Math.cos(a) * v * u, py = y + Math.sin(a) * v * u + 400 * u * u;
    return <line key={i} x1={px} y1={py} x2={px - Math.cos(a) * 22 * s} y2={py - Math.sin(a) * 22 * s} stroke={col} strokeWidth={5 * s} strokeLinecap="round" opacity={1 - u / 0.8} />;})}</>;
};
const Bolt: React.FC<{x1: number; y1: number; x2: number; y2: number; seed: number; w?: number; col?: string}> = ({x1, y1, x2, y2, seed, w = 6, col = '#9ff3ff'}) => {
  const n = 9; let d = `M${x1} ${y1}`;
  for (let i = 1; i < n; i++) {const k = i / n; d += ` L${lerp(x1, x2, k) + (hash(seed + i) - 0.5) * 40} ${lerp(y1, y2, k) + (hash(seed + i * 3) - 0.5) * 40}`;}
  d += ` L${x2} ${y2}`;
  return <><path d={d} stroke={col} strokeWidth={w * 2.4} fill="none" opacity={0.35} strokeLinejoin="round" /><path d={d} stroke="#fff" strokeWidth={w} fill="none" strokeLinejoin="round" /></>;
};
const last = <T,>(arr: T[], f: (a: T) => boolean): T | undefined => {let r: T | undefined; for (const a of arr) if (f(a)) r = a; return r;};
const outT = (c: string) => {const o = D.outs.find((x: any) => x[0] === c); return o ? o[1] : 1e9;};

// ---------------------------------------------------------------- per-game layers (drawn under the balls)
const Under: React.FC<{t: number; sc: any}> = ({t, sc}) => {
  const out: React.ReactNode[] = [];
  // trapdoors
  for (const f of D.fx) {
    if (f.si !== sc.i) continue; const u = t - f.t;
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
  }
  // hopscotch sinking / wobbling tiles
  if (sc.game === 'g4' && X.g4.sink) for (const s of X.g4.sink) {
    const u = t - s[0]; if (u < 0) continue; const p = GEO.hopscotch[s[1]];
    if (s[2] === 'wobble') {if (u < 1.2) out.push(<ellipse key={'wb' + s[0]} cx={p[0] + Math.sin(u * 60) * 5} cy={p[1]} rx={78} ry={30} fill="none" stroke="#ff3030" strokeWidth={6} opacity={1 - u / 1.2} />); continue;}
    if (u > 3.5) continue; const k = clamp(u / 0.6); const fade = 1 - clamp((u - 3) / 0.5);
    out.push(<g key={'sk' + s[0]} opacity={fade}>
      <ellipse cx={p[0]} cy={p[1] + 6} rx={74} ry={26} fill="#0b0710" opacity={0.85} />
      <rect x={p[0] - 62} y={p[1] - 20 + k * 260} width={124} height={38} rx={6} fill="#5a4a7a" stroke="#111" strokeWidth={4} transform={`rotate(${k * 25} ${p[0]} ${p[1] + k * 260})`} opacity={1 - k * 0.6} />
      <PitBalls t={t} t0={s[0] + 0.5} x={p[0]} y={p[1] + 40} s={0.9} />
    </g>);
  }
  if (sc.game === 'g4') {const G = X.g4.glass; const f0 = (a: any[]) => (a || []).filter((b: any) => b[0] >= sc.t0 - 0.05 && (!sc.t1 || b[0] < sc.t1)); out.push(<GlassBridge2 key="gb" t={t} g={{...G, breaks: f0(G.breaks), cracks: f0(G.cracks), lands: f0(G.lands)}} />);}
  // final: falling chunks of the platform
  if (sc.game === 'g6') for (const c of X.g6.chunks) {
    if (c[4] !== sc.bg) continue; const u = t - c[0]; if (u < 0 || u > 2.2) continue;
    const y = c[2] + 900 * u * u * 0.5 + 60 * u; const rot = u * 120 * (hash(c[0]) - 0.5); const w = c[3];
    const pts = Array.from({length: 7}).map((_, i) => {const a = i / 7 * Math.PI * 2; const rr = w * (0.38 + hash(c[0] * 10 + i) * 0.2); return `${c[1] + Math.cos(a) * rr},${y + Math.sin(a) * rr * 0.6}`;}).join(' ');
    out.push(<g key={'ch' + c[0]} transform={`rotate(${rot} ${c[1]} ${y})`}><polygon points={pts} fill="#2a2426" stroke="#111" strokeWidth={5} /><polygon points={pts} fill="none" stroke="#ff7a1a" strokeWidth={2} opacity={0.8} /><polygon points={pts} fill="#000" opacity={0.15} transform={`translate(0 ${w * 0.08})`} /></g>);
    if (u < 0.9) out.push(<g key={'chd' + c[0]}><Poof u={u} x={c[1]} y={c[2]} s={0.7} /></g>);
  }
  return <>{out}</>;
};

// rope of the final (jump rope). returns [behind, front]
const ropePhase = (t: number) => {
  const segs = X.g6.rope; let s: any = null; for (const q of segs) if (t >= q[0] && t <= q[1] + 0.001) s = q;
  if (!s) return null; return {phi: s[3] + 2 * Math.PI * (t - s[0]) / s[2], ropes: s[4], bg: s[5], period: s[2]};
};
const RopeLayer: React.FC<{t: number; sc: any; front: boolean}> = ({t, sc, front}) => {
  if (sc.game !== 'g6') return null;
  const A = X.g6.arena[sc.bg]; if (!A) return null;
  const hw6 = X.howto?.g6; const on = (t >= X.g6.on - 0.6 && t < X.g6.off + 0.3) || (hw6 && t >= hw6.t0 && t < hw6.t1);
  const out: React.ReactNode[] = [];
  // emitters glow
  if (!front && on) for (const e of [A.emL, A.emR]) out.push(<circle key={'em' + e[0]} cx={e[0]} cy={e[1]} r={34 + 6 * Math.sin(t * 14)} fill="#ff7a1a" opacity={0.55} style={{filter: 'blur(8px)'}} />);
  const ph = ropePhase(t); if (!ph) return <>{out}</>;
  for (let k = 0; k < ph.ropes; k++) {
    const phi = ph.phi + k * Math.PI; const z = -Math.sin(phi);
    if ((z >= 0) !== front) continue;
    const my = A.rc[1] + A.rr * Math.cos(phi) + z * 18;
    const base = (s: number) => [lerp(A.emL[0], A.emR[0], s), lerp(A.emL[1], A.emR[1], s)];
    const mid = base(0.5); const dx = A.rc[0] - mid[0], dy = my - mid[1];
    let d = '';
    for (let i = 0; i <= 40; i++) {const s = i / 40; const b = base(s); const w = Math.pow(Math.sin(Math.PI * s), 0.55); d += `${i ? 'L' : 'M'}${b[0] + dx * w} ${b[1] + dy * w} `;}
    const col = k ? '#ffb020' : '#ff5a10';
    out.push(<g key={'rp' + k}><path d={d} stroke={col} strokeWidth={22} fill="none" opacity={0.35} style={{filter: 'blur(6px)'}} /><path d={d} stroke={col} strokeWidth={9} fill="none" strokeLinecap="round" /><path d={d} stroke="#fff3b0" strokeWidth={3} fill="none" strokeLinecap="round" /></g>);
  }
  return <>{out}</>;
};

// ---------------------------------------------------------------- props over the background
const GameProps: React.FC<{t: number; sc: any}> = ({t, sc}) => {
  const out: React.ReactNode[] = [];
  // host on the hall screen
  if (sc.bg === 'hall') {
    const [x0, y0, x1, y1] = GEO.screen?.hall || [784, 217, 1138, 420]; const w = x1 - x0, h = y1 - y0;
    const hl = D.lines.filter((l: any) => l.who === 'HOST' && t >= l.t - 0.45 && t < l.t + l.d + 1.6);
    const talking = D.lines.some((l: any) => l.who === 'HOST' && t >= l.t && t < l.t + l.d);
    if (hl.length) {
      const on0 = hl[0].t - 0.45; const u = t - on0; const off = hl[hl.length - 1].t + hl[hl.length - 1].d + 1.6 - t;
      const pw = clamp(u / 0.22) * clamp(off / 0.18); const stat = u < 0.35;
      out.push(<div key="scr" style={{position: 'absolute', left: x0, top: y0, width: w, height: h, overflow: 'hidden', borderRadius: 8, background: 'radial-gradient(#3a2470,#0b0818)', clipPath: `inset(${(1 - pw) * 49}% 0 ${(1 - pw) * 49}% 0)`}}>
        <Img src={SG('spr/host.png')} style={{position: 'absolute', left: w * 0.28, top: h * 0.08 + Math.sin(t * 2.2) * 1.2, height: h * 0.95, transform: `scale(${1 + 0.006 * Math.sin(t * 2.2) + (talking ? 0.004 * Math.sin(t * 11) : 0)})`, transformOrigin: '50% 100%'}} />
        {stat && <div style={{position: 'absolute', inset: 0, opacity: 0.85 * (1 - u / 0.35), backgroundImage: `repeating-linear-gradient(${(Math.floor(t * 60) % 7) * 20}deg, #fff 0 1px, #333 1px 3px)`}} />}
        <div style={{position: 'absolute', inset: 0, background: 'repeating-linear-gradient(0deg, rgba(255,255,255,0.06) 0 2px, transparent 2px 5px)'}} />
        <div style={{position: 'absolute', inset: 0, boxShadow: 'inset 0 0 40px rgba(120,80,255,0.5)'}} /></div>);
      out.push(<div key="scrglow" style={{position: 'absolute', left: x0 - 60, top: y0 - 40, width: w + 120, height: h + 120, borderRadius: 40, background: 'radial-gradient(rgba(150,110,255,0.35), transparent 70%)', opacity: pw, pointerEvents: 'none'}} />);
    }
  }
  // ---- G1 (camera at the finish): start line far away, light glow from behind the camera
  if (sc.game === 'g1') {
    const g = X.g1; const st = (last(g.light, (l: any) => t >= l[0]) as any)?.[1] || 'none';
    const sl = X.g1x.sline; out.push(<SVG key="sl"><path d={`M${sl[0]} ${sl[2]} L${sl[1]} ${sl[2]}`} stroke="#fff" strokeWidth={7} opacity={0.92} strokeLinecap="round" /><path d={`M${sl[0]} ${sl[2] + 5} L${sl[1]} ${sl[2] + 5}`} stroke="#000" strokeWidth={2} opacity={0.15} /></SVG>);
    {const EY = [[909, 248], [1006, 248]]; const red = st === 'red'; const shut = st === 'green' || st === 'none';
      out.push(<SVG key="tik">{EY.map((e, i) => <g key={i}>
        {red && <ellipse cx={e[0]} cy={e[1]} rx={70 + 6 * Math.sin(t * 12)} ry={44} fill="#ff2020" opacity={0.55} style={{filter: 'blur(14px)'}} />}
        {red && <ellipse cx={e[0]} cy={e[1]} rx={26} ry={13} fill="#fff2e0" opacity={0.9} />}
        {shut && <g><ellipse cx={e[0]} cy={e[1]} rx={33} ry={19} fill="#a0703f" stroke="#3a200c" strokeWidth={4} /><path d={`M${e[0] - 28} ${e[1] + 2} Q${e[0]} ${e[1] + 14} ${e[0] + 28} ${e[1] + 2}`} stroke="#3a200c" strokeWidth={4} fill="none" /><ellipse cx={e[0] - 6} cy={e[1] - 8} rx={16} ry={4} fill="#d8a46a" opacity={0.6} /></g>}
      </g>)}</SVG>);}
    if (st !== 'none') {const col = st === 'green' ? '60,255,120' : '255,40,40';
      out.push(<AbsoluteFill key="lg" style={{background: `radial-gradient(ellipse at 50% 120%, rgba(${col},${st === 'red' ? 0.32 : 0.18}) 0%, transparent 60%)`}} />);}
    for (const l of g.lock) {
      if (!l.charge || t < l.charge - 0.1 || t > l.hit + 0.3) continue;
      const k = clamp((t - l.charge) / (l.hit - l.charge));
      out.push(<AbsoluteFill key={'ch' + l.t0} style={{background: `radial-gradient(ellipse at 50% -10%, rgba(255,40,50,${0.25 + 0.45 * k}) 0%, transparent ${30 + 30 * k}%)`}} />);
    }
  }
  // ---- G3 frenzy: speed vignette
  if (sc.game === 'g3' && X.g3.storm && t > X.g3.storm[0] - 0.3 && t < X.g3.storm[1] + 0.5) {
    const k = clamp((t - X.g3.storm[0] + 0.3) / 0.3) * clamp((X.g3.storm[1] + 0.5 - t) / 0.5);
    out.push(<SVG key="frz">{Array.from({length: 26}).map((_, i) => {const a = i / 26 * Math.PI * 2 + hash(Math.floor(t * 20) + i) * 0.2; const r0 = 760, r1 = 1150;
      return <path key={i} d={`M${960 + Math.cos(a) * r0} ${540 + Math.sin(a) * r0 * 0.6} L${960 + Math.cos(a) * r1} ${540 + Math.sin(a) * r1 * 0.6}`} stroke="#fff" strokeWidth={5} opacity={0.18 * k} />;})}</SVG>);
  }
  // ---- G2 disco lights + spotlight
  if (sc.game === 'g2') {
    const disco = X.g2.disco.find((d: any) => t >= d[0] && t < (d[1] ?? 1e9));
    if (disco) out.push(<SVG key="dl">{[0, 1, 2, 3, 4, 5].map((i) => {const sx = 260 + i * 280; const a = Math.sin(t * (1.3 + i * 0.2) + i * 1.7) * 0.6; const ex = sx + Math.sin(a) * 700, ey = 640;
      const col = COLORS[(i + Math.floor(t * 2)) % COLORS.length];
      return <polygon key={i} points={`${sx - 12},40 ${sx + 12},40 ${ex + 150},${ey} ${ex - 150},${ey}`} fill={col} opacity={0.13} style={{mixBlendMode: 'screen'}} />;})}</SVG>);
    else if (t > X.g2.disco[0][0]) out.push(<AbsoluteFill key="dim" style={{background: 'rgba(0,0,20,0.28)'}} />);
    for (const s of X.g2.spot) {if (t < s[0] || t > s[1]) continue; const p = ballState(s[2], t); const k = clamp((t - s[0]) / 0.3) * (1 - clamp((t - s[1] + 0.4) / 0.4));
      out.push(<SVG key={'sp' + s[0]}><polygon points={`${p.x - 40},0 ${p.x + 40},0 ${p.x + 160},${p.y + 20} ${p.x - 160},${p.y + 20}`} fill="#fffbe0" opacity={0.3 * k} style={{mixBlendMode: 'screen'}} /><ellipse cx={p.x} cy={p.y + 6} rx={150} ry={34} fill="#fffbe0" opacity={0.35 * k} /></SVG>);}
  }
  // ---- G5 rope between the two teams
  if (sc.game === 'g5') {
    const hw = sc.kind === 'howto' && X.howto?.g5;
    const g = hw || X.g5; const a = g.ta.map((c: string) => ballState(c, t)), b = g.tb.map((c: string) => ballState(c, t));
    const inFall = hw ? hw.cut : outT('IN') - 0.85;
    if (t < inFall) {
      const pts = [...a.slice().reverse(), ...b].map((s: any) => [s.x, s.y - s.r * 0.9 - s.air]);
      const pv = hw ? null : (last(g.pull, (p: any) => t >= p[0]) as any); const vib = pv && t - pv[0] < pv[2] ? Math.sin(t * 70) * 3 : 0;
      const ax = pts[2][0], ay = pts[2][1], bx = pts[3][0], by = pts[3][1];
      const mx = (ax + bx) / 2, my = (ay + by) / 2 + 26 + vib;
      const d = `M${pts[0][0] - 40} ${pts[0][1]} L${pts[1][0]} ${pts[1][1]} L${ax} ${ay} Q${mx} ${my} ${bx} ${by} L${pts[4][0]} ${pts[4][1]} L${pts[5][0] + 40} ${pts[5][1]}`;
      out.push(<SVG key="rope"><path d={d} stroke="#111" strokeWidth={17} fill="none" strokeLinecap="round" strokeLinejoin="round" /><path d={d} stroke="#e8b866" strokeWidth={10} fill="none" strokeLinecap="round" strokeDasharray="14 7" strokeLinejoin="round" />
        <rect x={mx - 7} y={(ay + by) / 2 + 10} width={14} height={40} fill="#ff3030" stroke="#111" strokeWidth={4} /></SVG>);
    }
  }
  return <>{out}</>;
};

// ---------------------------------------------------------------- over the balls
const Over: React.FC<{t: number; sc: any}> = ({t, sc}) => {
  const out: React.ReactNode[] = [];
  for (const f of D.fx) {
    if (f.si !== sc.i) continue; const u = t - f.t;
    if (f.k === 'jellysplash' && u >= 0 && u < 1.2) {const s = eout(u / 0.3); out.push(<image key={'js' + f.t} href={SG('spr/watersplash.png')} x={f.x - 220 * s} y={f.y - 300 * s} width={440 * s} height={330 * s} opacity={1 - clamp((u - 0.8) / 0.4)} />);}
    if (f.k === 'boom' && u >= 0 && u < 2.2) {
      const p = ballState(f.who, f.t); const k = eout(u / 0.25);
      out.push(<g key={'bm' + f.t}><circle cx={p.x} cy={p.y - p.r} r={340 * k} fill="#fff6c8" opacity={0.85 * (1 - clamp(u / 0.5))} />
        <circle cx={p.x} cy={p.y - p.r} r={420 * eout(u / 0.6)} fill="none" stroke="#ffb347" strokeWidth={30 * (1 - clamp(u / 0.6))} opacity={0.8} />
        <Sparks u={u} x={p.x} y={p.y - p.r} n={26} col="#ff8a1e" s={1.6} /><Poof u={u * 0.9} x={p.x} y={p.y - p.r * 0.5} s={1.4} /><Confetti t={t} t0={f.t} x={p.x} y={p.y - p.r} n={50} spread={0.8} /></g>);
    }
    if (f.k === 'lavasplash' && u >= 0 && u < 1.4) {const k = eout(u / 0.35); const fade = 1 - clamp((u - 0.7) / 0.7);
      out.push(<g key={'ls' + f.t} opacity={fade}>{Array.from({length: 9}).map((_, i) => {const a = -Math.PI / 2 + (i - 4) * 0.28; const L = (90 + 90 * hash(i + f.t)) * k; const gy = 380 * u * u;
        return <circle key={i} cx={f.x + Math.cos(a) * L} cy={f.y + Math.sin(a) * L + gy} r={14 + 10 * hash(i)} fill={i % 2 ? '#ffd23f' : '#ff6a10'} stroke="#7a1a00" strokeWidth={3} />;})}
        <ellipse cx={f.x} cy={f.y} rx={120 * k} ry={30 * k} fill="#ffd23f" opacity={0.8} /><Sparks u={u} x={f.x} y={f.y - 20} n={22} col="#ffb020" s={1.3} /><Smoke t={t} x={f.x} y={f.y - 60 - 80 * u} s={0.9} /></g>);}
    if (f.k === 'poof' && u >= 0 && u < 1.2) out.push(<g key={'pf' + f.t}><Poof u={u} x={f.x} y={f.y} s={f.r / 50} /></g>);
  }
  if (sc.game === 'g3') for (const im of X.g3.impacts) {
    const u = t - im[0]; if (u < 0 || u > 0.7) continue; const s = pop(u / 0.15) * (1 - clamp((u - 0.5) / 0.2));
    const pts = Array.from({length: 16}).map((_, i) => {const a = i / 16 * Math.PI * 2; const rr = (i % 2 ? 50 : 95) * s; return `${im[1] + Math.cos(a) * rr},${im[2] + Math.sin(a) * rr}`;}).join(' ');
    out.push(<g key={'im' + im[0]}><polygon points={pts} fill="#ffd23f" stroke="#111" strokeWidth={5} /><Sparks u={u} x={im[1]} y={im[2]} n={14} col="#fff3a0" /></g>);
  }
  // G6 zaps
  if (sc.game === 'g6') for (const z of X.g6.zaps) {
    const u = t - z[0]; if (u < 0 || u > 0.7) continue; const p = ballState(z[1], z[0]); const graze = z[2] === 'graze';
    out.push(<g key={'zp' + z[0]} opacity={1 - u / 0.7}>{[0, 1, 2].map((i) => <Bolt key={i} x1={p.x - 120 + i * 120} y1={p.y + 10} x2={p.x + (hash(i + z[0]) - 0.5) * 60} y2={p.y - p.r * (graze ? 0.4 : 1.2)} seed={Math.floor(t * 20) + i * 7} col="#ffb020" />)}
      <Sparks u={u} x={p.x} y={p.y - 10} n={graze ? 10 : 22} col="#ffd23f" s={graze ? 0.8 : 1.3} />{!graze && <circle cx={p.x} cy={p.y - p.r} r={200 * eout(u / 0.3)} fill="#ffcf7a" opacity={0.5 * (1 - u / 0.7)} />}</g>);
  }
  return <>{out}</>;
};

// ---------------------------------------------------------------- HUD
const fmt = (s: number) => {const v = Math.max(0, Math.ceil(s)); return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`;};
const HUD: React.FC<{t: number; sc: any}> = ({t, sc}) => {
  const outs = D.outs.filter((o: any) => t >= o[1] + 0.5).map((o: any) => o[0]);
  const box = {background: 'rgba(16,14,20,0.82)', border: '3px solid #2c2a33', borderRadius: 16, color: '#fff', fontFamily: FONT, boxShadow: '0 5px 0 rgba(0,0,0,0.35)'} as const;
  const extra: React.ReactNode[] = [];
  if (sc.game === 'g1') {
    const g = X.g1; const st = (last(g.light, (l: any) => t >= l[0]) as any)?.[1];
    if (t >= g.go - 0.2) {
      const rem = g1rem(t); const hot = rem < 10;
      extra.push(<div key="tm" style={{position: 'absolute', left: '50%', top: 84, transform: `translateX(-50%) scale(${hot ? 1.15 + 0.06 * Math.max(0, Math.sin(t * 12)) : 1})`, transformOrigin: '50% 0', ...box, padding: '2px 26px', fontSize: 62, color: hot ? '#ff4d4d' : '#fff', borderColor: hot ? '#ff4d4d' : '#2c2a33'}}>⏱ {fmtT(rem)}</div>);
    }
    extra.push(<div key="tl" style={{position: 'absolute', right: 34, top: 96, ...box, padding: 10, borderRadius: 22, display: 'flex', flexDirection: 'column', gap: 8}}>
      {['red', 'green'].map((c) => <div key={c} style={{width: 54, height: 54, borderRadius: 999, border: '4px solid #111', background: st === c ? (c === 'red' ? '#ff3030' : '#3cff7a') : '#3a3640', boxShadow: st === c ? `0 0 26px ${c === 'red' ? '#ff3030' : '#3cff7a'}` : 'none'}} />)}</div>);
  }
  if (sc.game === 'g3') {
    const rd = (last(X.g3.rounds, (r: any) => t >= r[0] - 0.2) as any);
    if (rd) extra.push(<div key="oc" style={{position: 'absolute', left: '50%', top: 84, transform: 'translateX(-50%)', ...box, padding: '2px 26px', fontSize: 48, whiteSpace: 'nowrap'}}>🥥 <span style={{color: '#ffd23f'}}>{rd[2]}</span>/2</div>);
  }
  if (sc.game === 'g4' && X.g4.timer && t >= X.g4.timer[0] - 0.2) {
    const sw = X.g4.slow; const lost = sw ? Math.max(0, Math.min(t, sw[1]) - sw[0]) * (2 / 3) : 0;
    const rem = Math.max(0, X.g4.timer[1] - (t - X.g4.timer[0] - lost)); const hot = rem < 10;
    extra.push(<div key="tm4" style={{position: 'absolute', left: '50%', top: 84, transform: `translateX(-50%) scale(${hot ? 1.15 + 0.06 * Math.max(0, Math.sin(t * 12)) : 1})`, transformOrigin: '50% 0', ...box, padding: '2px 26px', fontSize: 62, color: hot ? '#ff4d4d' : '#fff', borderColor: hot ? '#ff4d4d' : '#2c2a33'}}>⏱ {fmtT(rem)}</div>);
  }
  if (sc.game === 'g6' && t > X.g6.on - 0.5) {
    const n = X.g6.bottoms.filter((b: number) => b <= t).length;
    extra.push(<div key="jc" style={{position: 'absolute', left: '50%', top: 84, transform: 'translateX(-50%)', ...box, padding: '2px 26px', fontSize: 50}}>➰ <span style={{color: '#ffd23f'}}>{n}</span></div>);
  }
  return (
    <>
      <div style={{position: 'absolute', left: 30, top: 26, ...box, padding: '6px 22px', textAlign: 'center'}}>
        <div style={{fontSize: 22, color: '#cfd3dc'}}>🚁</div><div style={{fontSize: 46, lineHeight: 1, color: '#ffd23f'}}>1 💺</div></div>
      <div style={{position: 'absolute', right: 30, top: 26, ...box, padding: '8px 22px', fontSize: 40}}>👤 <span style={{color: '#ffd23f'}}>{16 - outs.length}</span>/16</div>
      <div style={{position: 'absolute', left: '50%', top: 22, transform: 'translateX(-50%)', ...box, padding: '5px 12px', display: 'flex', gap: 6, borderRadius: 999}}>
        {D.all.map((c: string) => {const o = D.outs.find((x: any) => x[0] === c); const k = o ? clamp((t - o[1] - 0.4) / 0.5) : 0;
          return <div key={c} style={{position: 'relative', width: 46, height: 46}}>
            <Img src={S2('balls/' + c.toLowerCase() + '.png')} style={{width: 46, height: 46, position: 'absolute', filter: k > 0 ? `grayscale(${k}) brightness(${1 - 0.55 * k})` : undefined, opacity: 1 - 0.35 * k}} />
            {k > 0 && <svg width={46} height={46} style={{position: 'absolute', left: 0, top: 0}}><path d="M9 9 L37 37 M37 9 L9 37" stroke="#111" strokeWidth={11} strokeLinecap="round" opacity={k} /><path d="M9 9 L37 37 M37 9 L9 37" stroke="#ff3030" strokeWidth={6} strokeLinecap="round" opacity={k} /></svg>}
          </div>;})}
      </div>
      {extra}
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
    if (e.k === 'game' && u < e.dur) out.push(<AbsoluteFill key={'g' + e.t} style={{alignItems: 'center', justifyContent: 'center', background: `rgba(10,8,20,${0.3 * fade(e.dur) * clamp(u / 0.2)})`}}>
      <div style={{transform: `scale(${pop(u / 0.35)})`, opacity: fade(e.dur), textAlign: 'center'}}>
        <div style={{display: 'inline-block', background: e.final ? '#ffd23f' : '#ff3d7a', color: e.final ? '#111' : '#fff', fontFamily: FONT, fontSize: 48, padding: '6px 30px', borderRadius: 999, border: '5px solid #111', transform: 'rotate(-3deg)'}}>{e.final ? '👑' : `${e.n}`}</div>
        <div style={{fontSize: 210, lineHeight: 1.15, filter: 'drop-shadow(0 8px 0 #111)'}}>{({1: '🗿', 2: '🪵', 3: '🥥', 4: '🦈', 5: '🪢', 6: '🔥'} as any)[e.n] || '🎮'}</div>
        
      </div></AbsoluteFill>);
    if (e.k === 'floor' && u < e.dur) {
      const y = u < 0.3 ? -150 + 150 * pop(u / 0.3) : u > e.dur - 0.3 ? -150 * ease((u - e.dur + 0.3) / 0.3) : 0;
      out.push(<div key={'f' + e.t} style={{position: 'absolute', left: '50%', top: 92 + y, transform: 'translateX(-50%)'}}>
        <div style={{background: 'repeating-linear-gradient(-45deg,#3cc8ff 0 24px,#111 24px 48px)', padding: 7, borderRadius: 14}}>
          <div style={{background: '#111', color: '#3cc8ff', fontFamily: FONT, fontSize: 44, padding: '4px 34px', borderRadius: 8, whiteSpace: 'nowrap'}}>🌙</div></div></div>);
    }
    if (e.k === 'stamp' && u < e.dur) out.push(<div key={'st' + e.t} style={{position: 'absolute', left: '50%', top: 150, transform: `translateX(-50%) scale(${lerp(2.2, 0.82, eout(u / 0.18))}) rotate(-4deg)`, opacity: fade(e.dur) * clamp(u / 0.1), textAlign: 'center'}}>
      <div style={{display: 'inline-flex', alignItems: 'center', gap: 16, border: '8px solid #ff2a2a', borderRadius: 16, padding: '6px 28px', background: 'rgba(255,255,255,0.92)'}}>
        <Img src={S2('balls/' + e.who.toLowerCase() + '.png')} style={{width: 70, filter: 'grayscale(1)'}} />
        <div style={{fontFamily: FONT, color: '#ff2a2a', fontSize: 84, lineHeight: 1}}>✖</div></div>
      {false && e.sub && <div style={{marginTop: 6, fontFamily: FONT, fontSize: 34, color: '#fff', WebkitTextStroke: '5px #111', paintOrder: 'stroke fill'}}>{e.sub}</div>}</div>);
    if (e.k === 'stamp3' && u < e.dur) out.push(<div key={'s3' + e.t} style={{position: 'absolute', left: '50%', top: 150, transform: `translateX(-50%) scale(${lerp(2.2, 0.85, eout(u / 0.18))}) rotate(-4deg)`, opacity: fade(e.dur)}}>
      <div style={{display: 'inline-flex', alignItems: 'center', gap: 12, border: '8px solid #ff2a2a', borderRadius: 16, padding: '6px 26px', background: 'rgba(255,255,255,0.92)'}}>
        {e.who.map((c: string) => <Img key={c} src={S2('balls/' + c.toLowerCase() + '.png')} style={{width: 64, filter: 'grayscale(1)'}} />)}
        <div style={{fontFamily: FONT, color: '#ff2a2a', fontSize: 84, lineHeight: 1, marginLeft: 8}}>✖</div></div></div>);
    if (e.k === 'count' && u < e.dur) out.push(<div key={'ct' + e.t} style={{position: 'absolute', left: '50%', top: '40%', transform: `translate(-50%,-50%) scale(${pop(u / 0.3)})`, opacity: fade(e.dur), textAlign: 'center'}}>
      <div style={{background: '#111', border: '6px solid #ffd23f', borderRadius: 26, padding: '10px 40px'}}><Stroke txt={`👤 ${e.n}`} size={120} /></div></div>);
    if (false && e.k === 'musicstop' && u < e.dur + 0.4) out.push(<div key={'ms' + e.t} style={{position: 'absolute', left: '50%', top: 200, transform: `translateX(-50%) scale(${pop(u / 0.2)})`, opacity: 1 - clamp((u - e.dur) / 0.4)}}><Stroke txt="🎵 MUSIC STOPS! JUMP!" size={96} /></div>);
    if (false && e.k === 'big' && u < 1.2) out.push(<div key={'b' + e.t} style={{position: 'absolute', left: '50%', top: '42%', transform: `translate(-50%,-50%) scale(${pop(u / 0.22) * (1 + 0.05 * u)}) rotate(-5deg)`, opacity: u > 0.9 ? 1 - (u - 0.9) / 0.3 : 1}}><Stroke txt={e.txt} size={e.txt.length > 14 ? 100 : 130} /></div>);
    if (e.k === 'confetti' && u < e.dur) out.push(<svg key="cf" width={W} height={H} style={{position: 'absolute', left: 0, top: 0}}><Confetti t={t} t0={e.t} x={W / 2} y={150} n={160} spread={1.4} /></svg>);
    if (e.k === 'hooktext' && u < e.dur) out.push(<div key={'h' + e.t} style={{position: 'absolute', left: 0, right: 0, bottom: 120, textAlign: 'center', transform: `scale(${pop(u / 0.2)})`, opacity: fade(e.dur)}}><div style={{display: 'inline-block'}}><Stroke txt={e.txt} size={110} /></div></div>);
    if (e.k === 'title') out.push(<AbsoluteFill key="title" style={{alignItems: 'center', justifyContent: 'center'}}>
      <div style={{transform: `scale(${pop(u / 0.3) * (1 + u * 0.03)})`, textAlign: 'center'}}><div style={{display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap', width: 1100}}>{D.all.map((c: string, i: number) => <Img key={c} src={S2('balls/' + c.toLowerCase() + '.png')} style={{width: 110, transform: `translateY(${Math.sin(u * 6 + i) * 8}px) scale(${pop((u - i * 0.03) / 0.3)})`}} />)}</div>
        <div style={{marginTop: 14, display: 'inline-block', background: '#111', color: '#fff', fontFamily: FONT, fontSize: 52, padding: '8px 30px', borderRadius: 999, border: '4px solid #ffd23f', opacity: clamp((u - 0.2) / 0.2)}}>🚁 1 💺</div></div></AbsoluteFill>);
    if (e.k === 'end') out.push(<AbsoluteFill key="end" style={{background: `rgba(10,8,14,${0.62 * clamp(u / 0.3)})`, alignItems: 'center', justifyContent: 'center'}}>
      <div style={{transform: `scale(${pop(u / 0.3)})`, textAlign: 'center'}}><div style={{display: 'flex', gap: 22, justifyContent: 'center'}}>{(D.extra.finalists || ['US', 'MX', 'BR']).map((c: string, i: number) => <Img key={c} src={S2('balls/' + c.toLowerCase() + '.png')} style={{width: 190, transform: `translateY(${Math.sin(u * 7 + i * 2) * 10}px)`}} />)}</div><Stroke txt="?" size={170} fill="#fff" />
        <div style={{marginTop: 18, display: 'inline-block', background: '#ffd23f', border: '5px solid #111', borderRadius: 999, padding: '8px 40px', fontFamily: FONT, fontSize: 50}}>💬 👇</div></div></AbsoluteFill>);
  }
  return <>{out}</>;
};

// ================================================================ V5 parts (spliced into Games8.tsx before the world)
// ---- grey instruction balls
const GhostBall: React.FC<{r: number; dark?: boolean; look: number; blink: boolean; m: string}> = ({r, dark, look, blink, m}) => {
  const id = dark ? 'ghD' : 'ghL';
  const scared = m === 'shock' || m === 'scared' || m === 'dead';
  return <svg width={r * 3} height={r * 3.2} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
    <defs><radialGradient id={id} cx="0.35" cy="0.3" r="0.8"><stop offset="0" stopColor={dark ? '#a4adba' : '#f1f3f6'} /><stop offset="0.65" stopColor={dark ? '#6b7482' : '#b9bfc8'} /><stop offset="1" stopColor={dark ? '#454c57' : '#8a919c'} /></radialGradient></defs>
    <g transform={`translate(${r * 1.5} ${r * 1.9})`}>
      <circle r={r} fill={`url(#${id})`} stroke="#22262c" strokeWidth={Math.max(2.5, r * 0.08)} />
      <path d={`M${-r * 0.62} ${r * 0.08} Q0 ${r * 0.3} ${r * 0.62} ${r * 0.08}`} fill="none" stroke={dark ? '#3a4049' : '#9aa1ab'} strokeWidth={r * 0.06} opacity={0.6} />
      {[-1, 1].map((sd) => <g key={sd} transform={`translate(${sd * r * 0.34 + look * r * 0.1} ${-r * 0.12})`}>
        <ellipse rx={r * 0.22} ry={blink ? r * 0.03 : r * (scared ? 0.3 : 0.26)} fill="#fff" stroke="#22262c" strokeWidth={Math.max(2, r * 0.06)} />
        {!blink && <circle cx={look * r * 0.07} cy={r * 0.02} r={r * (scared ? 0.07 : 0.1)} fill="#111" />}
      </g>)}
    </g>
  </svg>;
};

// ---- glass bridge
const GlassBridge: React.FC<{t: number; g: any}> = ({t, g}) => {
  const out: React.ReactNode[] = [];
  const brk = (col: number, lane: number) => g.breaks.find((b: any) => b[1] === col && b[2] === lane);
  // steel frame: two beams per lane from platform to platform
  [1, 0].forEach((lane) => {
    const y = g.ly[lane];
    out.push(<g key={'fr' + lane}>
      <path d={`M500 ${y + 10} L1430 ${y + 10}`} stroke="#1a1e26" strokeWidth={9} />
      <path d={`M500 ${y + 10} L1430 ${y + 10}`} stroke="#5b6574" strokeWidth={3} />
      {g.xs.map((x: number, i: number) => <path key={i} d={`M${x - g.w / 2 - 10} ${y + 8} L${x - g.w / 2 - 10} ${y + 24}`} stroke="#1a1e26" strokeWidth={6} />)}
    </g>);
    g.xs.forEach((x: number, col: number) => {
      const b = brk(col, lane); const u = b ? t - b[0] : -1;
      const hw = g.w / 2, d = g.d / 2 * (lane ? 0.85 : 1), sk = 10;
      const top = `M${x - hw + sk} ${y - d} L${x + hw + sk} ${y - d} L${x + hw - sk} ${y + d} L${x - hw - sk} ${y + d} Z`;
      if (u < 0) {
        const glint = (Math.sin(t * 1.3 + col * 1.7 + lane) + 1) / 2;
        out.push(<g key={'p' + lane + col}>
          <path d={`M${x - hw - sk} ${y + d} L${x + hw - sk} ${y + d} L${x + hw - sk} ${y + d + 9} L${x - hw - sk} ${y + d + 9} Z`} fill="#3f8fb0" opacity={0.85} stroke="#0e2633" strokeWidth={2.5} />
          <path d={top} fill="#9fe6ff" opacity={0.42} stroke="#e9fbff" strokeWidth={3} />
          <path d={`M${x - hw * 0.5 + sk} ${y - d + 3} L${x - hw * 0.1 + sk} ${y - d + 3} L${x - hw * 0.4 - sk} ${y + d - 3} L${x - hw * 0.8 - sk} ${y + d - 3} Z`} fill="#fff" opacity={0.25 + 0.35 * glint} />
        </g>);
      } else if (u < 1.6) {
        // shards falling + glitter
        for (let k = 0; k < 9; k++) {
          const sx = x + (hash(k + col * 9 + lane * 50) - 0.5) * g.w, vy = 200 + hash(k + 3) * 300, vx = (hash(k + 7) - 0.5) * 240;
          const px = sx + vx * u, py = y + vy * u + 900 * u * u; const rot = (hash(k + 11) - 0.5) * 900 * u;
          const s = 14 + hash(k + 5) * 22;
          out.push(<polygon key={'sh' + lane + col + k} points={`${px},${py - s} ${px + s * 0.8},${py + s * 0.3} ${px - s * 0.5},${py + s * 0.6}`} fill="#bff0ff" stroke="#e9fbff" strokeWidth={2} opacity={0.85 * (1 - u / 1.6)} transform={`rotate(${rot} ${px} ${py})`} />);
        }
        if (u < 0.35) out.push(<circle key={'fl' + lane + col} cx={x} cy={y} r={40 + 200 * u} fill="#e9fbff" opacity={0.6 * (1 - u / 0.35)} />);
      }
    });
  });
  return <>{out}</>;
};

// ---- laser from the camera (screen space): turret below the lens, aiming line, charge, blast
const LaserFX: React.FC<{t: number; sc: any; cx: number; cy: number; s: number}> = ({t, sc, cx, cy, s}) => {
  if (sc.game !== 'g1') return null;
  const toS = (x: number, y: number) => [(x - cx) * s + W / 2, (y - cy) * s + H / 2];
  const out: React.ReactNode[] = [];
  const evs: any[] = [...X.g1.lock.map((l: any) => ({...l, kind: 'lock'})), ...X.g1.scan.map((q: any) => ({...q, kind: 'scan'}))];
  for (const e of evs) {
    const tEnd = e.kind === 'lock' ? e.hit + 0.7 : e.t1;
    if (t < e.t0 - 0.35 || t > tEnd + 0.35) continue;
    const appear = eout((t - e.t0 + 0.35) / 0.35) * (1 - ease((t - tEnd) / 0.35));
    let tx: number, ty: number;
    if (e.kind === 'lock') {const p = ballState(e.who, Math.min(t, e.hit)); [tx, ty] = toS(p.x, p.y - p.r - p.air);}
    else {const p = ballState(e.who, t); const u = (t - e.t0) / (e.t1 - e.t0); const leave = clamp((u - 0.78) / 0.22);
      [tx, ty] = toS(p.x + Math.sin(t * 5) * p.r * 0.6 + leave * 900, p.y - p.r * (1 + 0.5 * Math.sin(t * 3.3)) - leave * 300);}
    const bx = W / 2, by = H + 30 - 150 * appear;                 // muzzle rises from below the lens
    const ang = Math.atan2(ty - by, tx - bx) * 180 / Math.PI + 90;
    const mx = bx + Math.sin(ang * Math.PI / 180) * 70, my = by - Math.cos(ang * Math.PI / 180) * 70;   // lens tip
    const charging = e.kind === 'lock' && t >= e.charge && t < e.hit; const ck = charging ? clamp((t - e.charge) / (e.hit - e.charge)) : 0;
    const firing = e.kind === 'lock' && t >= e.hit && t < e.hit + 0.4; const fk = firing ? 1 - (t - e.hit) / 0.4 : 0;
    const aiming = t >= e.t0 && (e.kind === 'scan' ? t < e.t1 : t < e.hit);
    // turret
    out.push(<g key={'tu' + e.t0} transform={`translate(${bx} ${by + 60}) scale(1.4) translate(${-bx} ${-by - 60}) rotate(${ang} ${bx} ${by + 60})`} opacity={appear}>
      <rect x={bx - 58} y={by + 40} width={116} height={80} rx={18} fill="#6b6255" stroke="#2a2520" strokeWidth={5} />
      <path d={`M${bx - 30} ${by + 50} L${bx - 22} ${by - 70} L${bx + 22} ${by - 70} L${bx + 30} ${by + 50} Z`} fill="#8a7f6e" stroke="#2a2520" strokeWidth={5} />
      <rect x={bx - 26} y={by - 20} width={52} height={10} fill="#ff2a3a" opacity={0.7 + 0.3 * Math.sin(t * 20)} />
      <circle cx={bx} cy={by - 70} r={17} fill="#ff2a3a" stroke="#0b0c10" strokeWidth={4} />
      <circle cx={bx} cy={by - 70} r={7} fill="#fff" opacity={0.9} />
    </g>);
    if (aiming || charging) {
      const w = 2 + ck * 7, jit = (hash(Math.floor(t * 60)) - 0.5) * 2;
      out.push(<g key={'am' + e.t0} opacity={appear}>
        <line x1={mx} y1={my} x2={tx + jit} y2={ty} stroke="#ff1f2f" strokeWidth={10 + ck * 30} opacity={0.18 + 0.2 * ck} style={{filter: 'blur(6px)'}} />
        <line x1={mx} y1={my} x2={tx + jit} y2={ty} stroke="#ff3045" strokeWidth={w} opacity={0.85} />
        <line x1={mx} y1={my} x2={tx + jit} y2={ty} stroke="#fff" strokeWidth={Math.max(1, w * 0.35)} opacity={0.8} strokeDasharray={ck > 0 ? undefined : '18 10'} strokeDashoffset={-t * 300} />
        {charging && Array.from({length: 10}).map((_, i) => {const ph = (t * 2.2 + i / 10) % 1; const a = hash(i + 3) * Math.PI * 2; const rr = 120 * (1 - ph);
          return <circle key={i} cx={mx + Math.cos(a) * rr} cy={my + Math.sin(a) * rr} r={4} fill="#ff8a9a" opacity={ph} />;})}
        <circle cx={mx} cy={my} r={18 + ck * 50} fill="#ff2a3a" opacity={0.35 + 0.4 * ck} style={{filter: 'blur(8px)'}} />
      </g>);
      // reticle
      const lock = e.kind === 'lock' ? eout((t - e.t0) / 0.45) : 0.6; const R0 = lerp(130, 62, lock) * (0.8 + 0.2 * s);
      out.push(<g key={'rt' + e.t0} transform={`translate(${tx} ${ty})`} opacity={appear}>
        <circle r={R0} fill="none" stroke="#ff1f2f" strokeWidth={4} strokeDasharray="28 16" transform={`rotate(${t * 160})`} />
        <circle r={R0 * 0.62} fill="none" stroke="#ff6b78" strokeWidth={3} strokeDasharray="10 10" transform={`rotate(${-t * 240})`} />
        {[0, 90, 180, 270].map((a) => <path key={a} d={`M${R0 + 10} 0 L${R0 + 34} 0`} stroke="#ff1f2f" strokeWidth={5} transform={`rotate(${a})`} />)}
        <circle r={9 + 4 * Math.sin(t * 30)} fill="#fff" stroke="#ff1f2f" strokeWidth={4} />
        {false && e.kind === 'lock' && lock > 0.95 && <text y={-R0 - 18} textAnchor="middle" fontFamily="Lilita One" fontSize={30} fill="#ff3045" stroke="#111" strokeWidth={5} paintOrder="stroke">LOCKED</text>}
      </g>);
    }
    if (firing) {
      out.push(<g key={'fi' + e.t0}>
        <line x1={mx} y1={my} x2={tx} y2={ty} stroke="#ff1f2f" strokeWidth={120 * fk} opacity={0.45} style={{filter: 'blur(14px)'}} />
        <line x1={mx} y1={my} x2={tx} y2={ty} stroke="#ff2a3a" strokeWidth={46 * fk} />
        <line x1={mx} y1={my} x2={tx} y2={ty} stroke="#ff8a9a" strokeWidth={24 * fk} />
        <line x1={mx} y1={my} x2={tx} y2={ty} stroke="#fff" strokeWidth={10 * fk} />
        {Array.from({length: 6}).map((_, i) => {const ph = ((t - e.hit) * 3 + i / 6) % 1; const px = lerp(mx, tx, ph), py = lerp(my, ty, ph);
          const a = Math.atan2(ty - my, tx - mx) * 180 / Math.PI; return <ellipse key={i} cx={px} cy={py} rx={10 * fk} ry={40 * fk} fill="none" stroke="#fff" strokeWidth={3} opacity={0.7} transform={`rotate(${a} ${px} ${py})`} />;})}
        <g transform={`translate(${mx} ${my})`} opacity={fk}><circle r={90} fill="#fff" opacity={0.6} style={{filter: 'blur(10px)'}} /><path d="M-260 0 L260 0 M0 -150 L0 150" stroke="#fff" strokeWidth={6} opacity={0.8} /></g>
      </g>);
    }
    if (e.kind === 'lock' && t >= e.hit && t < e.hit + 0.7) {
      const u = t - e.hit; const p = ballState(e.who, e.hit); const [hx, hy] = toS(p.x, p.y - p.r);
      out.push(<g key={'im' + e.t0}>
        <circle cx={hx} cy={hy} r={(80 + 160 * eout(u / 0.25)) * s} fill="#fff6c8" opacity={0.85 * (1 - clamp(u / 0.3))} />
        <circle cx={hx} cy={hy} r={(60 + 300 * eout(u / 0.55)) * s} fill="none" stroke="#ff4d4d" strokeWidth={20 * (1 - clamp(u / 0.55))} />
        <circle cx={hx} cy={hy} r={(40 + 200 * eout(u / 0.4)) * s} fill="none" stroke="#fff" strokeWidth={8 * (1 - clamp(u / 0.4))} />
        <Sparks u={u} x={hx} y={hy} n={26} col="#ff9a6b" s={1.3} />
      </g>);
    }
  }
  if (!out.length) return null;
  return <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible', pointerEvents: 'none'}}>{out}</svg>;
};

// ---- instruction overlay (screen space)
const HowtoOverlay: React.FC<{t: number}> = ({t}) => {
  const h = (D.howto || []).find((q: any) => t >= q[0] - 0.3 && t < q[1] + 0.3); if (!h) return null;
  const [h0, h1, game, st] = h;
  let step = 0; st.forEach((s: number, i: number) => {if (t >= s) step = i;});
  const NAMES: Record<string, string> = {g1: 'THE TOTEM', g2: 'MUSICAL STUMPS', g3: 'COCONUT WAR', g4: 'ROPE BRIDGE', g5: 'TUG OF WAR', g6: 'FIRE ROPE'};
  const k = clamp((t - h0) / 0.3) * clamp((h1 - t) / 0.3);
  const HX = X.howto || {};
  const extra: React.ReactNode[] = [];
  if (game === 'g1') {const st1 = (last(X.g1.light, (l: any) => t >= l[0]) as any)?.[1];
    extra.push(<div key="tl" style={{position: 'absolute', right: 40, top: 40, background: 'rgba(16,14,20,0.85)', border: '3px solid #8fc3ff', borderRadius: 22, padding: 10, display: 'flex', flexDirection: 'column', gap: 8}}>
      {['red', 'green'].map((c) => <div key={c} style={{width: 54, height: 54, borderRadius: 999, border: '4px solid #111', background: st1 === c ? (c === 'red' ? '#ff3030' : '#3cff7a') : '#3a3640', boxShadow: st1 === c ? `0 0 26px ${c === 'red' ? '#ff3030' : '#3cff7a'}` : 'none'}} />)}</div>);}
  const tmr = game === 'g4' && HX.g4 ? HX.g4.timer : null;
  if (tmr && t >= tmr[0]) extra.push(<div key="tm" style={{position: 'absolute', left: '50%', top: 40, transform: 'translateX(-50%)', background: 'rgba(16,14,20,0.85)', border: '3px solid #ff4d4d', borderRadius: 16, padding: '2px 26px', fontFamily: FONT, fontSize: 62, color: '#ff4d4d'}}>⏱ {fmtT(Math.max(0, tmr[1] - (t - tmr[0]) * 3))}</div>);
  const xmark = (who: string, t0: number) => {if (t < t0) return; const p = ballState(who, t); if (!p.vis) return;
    extra.push(<svg key={'x' + who} width={W} height={H} style={{position: 'absolute', left: 0, top: 0}}><g transform={`translate(${p.x} ${p.y - p.r})`} opacity={clamp((t - t0) / 0.2)}><path d={`M${-p.r} ${-p.r} L${p.r} ${p.r} M${p.r} ${-p.r} L${-p.r} ${p.r}`} stroke="#ff3040" strokeWidth={p.r * 0.32} strokeLinecap="round" /></g></svg>);};
  if (game === 'g2' && HX.g2?.loser) xmark(HX.g2.loser[0], HX.g2.loser[1]);
  return <AbsoluteFill style={{opacity: k, pointerEvents: 'none'}}>
    <AbsoluteFill style={{boxShadow: 'inset 0 0 0 10px rgba(143,195,255,0.55), inset 0 0 120px rgba(10,30,60,0.55)'}} />
    <div style={{position: 'absolute', left: 40, top: 36, background: '#8fc3ff', color: '#0d1b30', fontFamily: FONT, fontSize: 34, padding: '4px 20px', borderRadius: 10, letterSpacing: 3}}>📋</div>
    <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 230, background: 'linear-gradient(transparent, rgba(8,16,30,0.85))'}} />
    
    <div style={{position: 'absolute', right: 60, bottom: 44, display: 'flex', gap: 16, alignItems: 'center'}}>{st.map((_: number, i: number) => <div key={i} style={{width: i === step ? 64 : 44, height: i === step ? 64 : 44, borderRadius: 999, background: i < step ? '#5fe06a' : i === step ? '#ffd23f' : 'rgba(255,255,255,0.18)', border: '4px solid #111', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT, fontSize: i === step ? 40 : 28, color: '#111'}}>{i + 1}</div>)}</div>
    {extra}
  </AbsoluteFill>;
};

// ================================================================ V6 parts (spliced into Games9.tsx before the world)
// ---- glass bridge seen from a high angle: two lanes in perspective, steel frame, cables, cracks, shards
const VP = {x: 960, y: -400};
const toFar = (x: number, yNear: number, yFar: number) => VP.x + (x - VP.x) * (yFar - VP.y) / (yNear - VP.y);
const grAt = (y: number) => 24 + (y - 305) * (4 / 45);
const GlassBridge2: React.FC<{t: number; g: any}> = ({t, g}) => {
  if (!g || !g.lanes) return null;
  const out: React.ReactNode[] = [];
  const ev = (list: any[], col: number, lane: number) => (list || []).find((b: any) => b[1] === col && b[2] === lane);
  out.push(<defs key="defs">
    <linearGradient id="glG" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stopColor="#e0b07a" stopOpacity="1" /><stop offset="0.5" stopColor="#b98048" stopOpacity="1" /><stop offset="1" stopColor="#8a5a2e" stopOpacity="1" /></linearGradient>
    <linearGradient id="stG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d8b27a" /><stop offset="0.35" stopColor="#9c7240" /><stop offset="1" stopColor="#5a3c1c" /></linearGradient>
  </defs>);
  [1, 0].forEach((lane) => {
    const L = g.lanes[lane]; const y = L.y; const d = grAt(y) * 0.42;
    const yn = y + d, yf = y - d;
    const pw = (L.r - L.l) / 6 * 0.84;
    // cables to the ceiling truss
    [0, 3, 6].forEach((b) => {const bx = L.l + (L.r - L.l) * b / 6; out.push(<path key={'cb' + lane + b} d={`M${toFar(bx, yn, yf)} ${yf - 4} Q${bx + 20} ${(yf + 60) / 2} ${lerp(bx, 960, 0.15)} 40`} stroke="#3f6a1e" strokeWidth={5} fill="none" opacity={0.9} />);});
    // rails: far and near, anchored into the platforms
    const rail = (yy: number, k: string) => {const x0 = toFar(L.l - 40, yn, yy), x1 = toFar(L.r + 40, yn, yy);
      return <g key={k}><path d={`M${x0} ${yy} L${x1} ${yy}`} stroke="#0b0d12" strokeWidth={13} strokeLinecap="round" /><path d={`M${x0} ${yy} L${x1} ${yy}`} stroke="url(#stG)" strokeWidth={9} /><path d={`M${x0} ${yy - 3} L${x1} ${yy - 3}`} stroke="#c7d2e0" strokeWidth={1.6} opacity={0.6} /></g>;};
    out.push(rail(yf - 5, 'rf' + lane));
    // cross members between panels
    for (let b = 0; b <= 6; b++) {
      const bx = L.l + (L.r - L.l) * b / 6;
      out.push(<g key={'cm' + lane + b}><path d={`M${toFar(bx, yn, yf - 5)} ${yf - 5} L${bx} ${yn + 6}`} stroke="#0b0d12" strokeWidth={9} /><path d={`M${toFar(bx, yn, yf - 5)} ${yf - 5} L${bx} ${yn + 6}`} stroke="#8a6a3e" strokeWidth={5} />
        <circle cx={bx} cy={yn + 6} r={4} fill="#c7d2e0" stroke="#0b0d12" strokeWidth={2} /><circle cx={toFar(bx, yn, yf - 5)} cy={yf - 5} r={3} fill="#c7d2e0" stroke="#0b0d12" strokeWidth={2} /></g>);
    }
    L.xs.forEach((x: number, col: number) => {
      const br = ev(g.breaks, col, lane); const ub = br ? t - br[0] : -1;
      const ck = ev(g.cracks, col, lane);
      const land = (g.lands || []).filter((q: any) => q[1] === col && q[2] === lane && t >= q[0] && t < q[0] + 0.6).pop();
      const bounce = land ? Math.sin((t - land[0]) * 30) * 3 * Math.exp(-(t - land[0]) * 7) : 0;
      const xl = x - pw / 2, xr = x + pw / 2;
      const pts = [[xl, yn], [xr, yn], [toFar(xr, yn, yf), yf], [toFar(xl, yn, yf), yf]].map((p) => [p[0], p[1] + bounce]);
      const poly = pts.map((p) => p.join(',')).join(' ');
      if (ub < 0) {
        const lit = land ? 1 - (t - land[0]) / 0.6 : 0;
        out.push(<g key={'p' + lane + col}>
          <ellipse cx={x} cy={yn + 30} rx={pw * 0.55} ry={14} fill="#ffd28a" opacity={0.08 + 0.2 * lit} style={{filter: 'blur(10px)'}} />
          <polygon points={`${xl},${yn + bounce} ${xr},${yn + bounce} ${xr},${yn + 11 + bounce} ${xl},${yn + 11 + bounce}`} fill="#6b4320" stroke="#2a1708" strokeWidth={2.5} />
          <polygon points={poly} fill="url(#glG)" stroke="#2a1708" strokeWidth={5} />
          <polygon points={poly} fill="none" stroke="#f0cf9a" strokeWidth={2} opacity={0.7} />
          {(() => {const u = (t * 0.22 + col * 0.17 + lane * 0.31) % 1.4 - 0.2; const a = lerp(xl, xr, u), b = a + pw * 0.16;
            return <polygon points={`${a},${yn - 3 + bounce} ${b},${yn - 3 + bounce} ${toFar(b - pw * 0.1, yn, yf + 3)},${yf + 3 + bounce} ${toFar(a - pw * 0.1, yn, yf + 3)},${yf + 3 + bounce}`} fill="#5a3818" opacity={0.18} clipPath="none" />;})()}
          {lit > 0 && <polygon points={poly} fill="#ffe2a8" opacity={0.35 * lit} />}
          {ck && t >= ck[0] && <g opacity={clamp((t - ck[0]) / 0.12)} stroke="#fff" strokeWidth={2.4} fill="none" strokeLinecap="round">
            {Array.from({length: 7}).map((_, i) => {const a = (i / 7) * Math.PI * 2 + hash(col * 7 + i) * 0.6; const L1 = pw * (0.25 + 0.3 * hash(i + col)), L2 = L1 * 1.6;
              const k = clamp((t - ck[0]) / 0.25);
              return <path key={i} d={`M${x} ${y} L${x + Math.cos(a) * L1 * 0.5 * k} ${y + Math.sin(a) * L1 * 0.22 * k} L${x + Math.cos(a + 0.25) * L2 * 0.5 * k} ${y + Math.sin(a + 0.25) * L2 * 0.22 * k}`} />;})}
          </g>}
        </g>);
      } else if (ub < 1.8) {
        for (let k = 0; k < 14; k++) {
          const sx = x + (hash(k + col * 9 + lane * 50) - 0.5) * pw, sy = y + (hash(k + 4) - 0.5) * d * 1.6;
          const vx = (hash(k + 7) - 0.5) * 260, vy = 120 + hash(k + 3) * 260;
          const px = sx + vx * ub, py = sy + vy * ub + 1100 * ub * ub; const rot = (hash(k + 11) - 0.5) * 1100 * ub;
          const sz = (10 + hash(k + 5) * 20) * (1 - 0.35 * clamp(ub / 1.8));
          out.push(<polygon key={'sh' + lane + col + k} points={`${px},${py - sz} ${px + sz * 0.8},${py + sz * 0.3} ${px - sz * 0.5},${py + sz * 0.6}`} fill="#a8743f" stroke="#4a2c12" strokeWidth={1.8} opacity={0.9 * (1 - ub / 1.8)} transform={`rotate(${rot} ${px} ${py})`} />);
        }
        for (let k = 0; k < 10; k++) {const a = hash(k + col * 3 + lane) * Math.PI * 2, rr = 40 + 200 * eout(ub / 0.5);
          out.push(<circle key={'gl' + lane + col + k} cx={x + Math.cos(a) * rr} cy={y + Math.sin(a) * rr * 0.5 + 300 * ub * ub} r={2.5} fill="#fff" opacity={1 - ub / 1.2} />);}
        if (ub < 0.3) out.push(<ellipse key={'fl' + lane + col} cx={x} cy={y} rx={60 + 260 * ub} ry={30 + 120 * ub} fill="#e8c48e" opacity={0.5 * (1 - ub / 0.3)} />);
      }
    });
    out.push(rail(yn + 8, 'rn' + lane));
  });
  return <>{out}</>;
};

// ---- living backgrounds (world space, right above the picture)
const BgFX: React.FC<{t: number; sc: any}> = ({t, sc}) => {
  const bg = sc.bg; const out: React.ReactNode[] = [];
  const motes = (n: number, x0: number, x1: number, y0: number, y1: number, col: string, sp = 1) => {
    for (let i = 0; i < n; i++) {const u = (hash(i * 3 + 1) + t * 0.02 * sp * (0.5 + hash(i))) % 1; const x = lerp(x0, x1, (hash(i * 7) + Math.sin(t * 0.3 + i) * 0.02 + 1) % 1);
      const y = lerp(y1, y0, u); out.push(<circle key={'m' + i} cx={x} cy={y} r={1.5 + 2 * hash(i + 9)} fill={col} opacity={0.25 + 0.4 * Math.abs(Math.sin(t * 1.5 + i))} />);}
  };
  const beams = (src: number[][], col: string, a: number, len: number, sw: number, sp = 0.5) => src.forEach((s, i) => {
    const ang = Math.sin(t * sp + i * 1.9) * sw + (s[2] || 0); const ex = s[0] + Math.sin(ang) * len, ey = s[1] + Math.cos(ang) * len;
    const px = Math.cos(ang) * len * 0.16, py = -Math.sin(ang) * len * 0.16;
    out.push(<polygon key={'b' + i} points={`${s[0] - 8},${s[1]} ${s[0] + 8},${s[1]} ${ex + px},${ey + py} ${ex - px},${ey - py}`} fill={col} opacity={a} style={{mixBlendMode: 'screen', filter: 'blur(6px)'}} />);});
  const embers = (n: number, x0: number, x1: number, y0: number, y1: number, sp = 1, col = '#ffb347') => {
    for (let i = 0; i < n; i++) {const ph = (t * sp * (0.25 + hash(i + 40) * 0.35) + hash(i + 41)) % 1; const x = lerp(x0, x1, hash(i + 42)) + Math.sin(t * 2 + i) * 14 * ph;
      out.push(<circle key={'e' + i} cx={x} cy={lerp(y1, y0, ph)} r={1.6 + 2.2 * hash(i + 43)} fill={col} opacity={Math.sin(ph * Math.PI) * 0.95} />);}
  };
  const glow = (x: number, y: number, rx: number, ry: number, col: string, a: number, k: string) => out.push(<ellipse key={'gw' + k} cx={x} cy={y} rx={rx} ry={ry} fill={col} opacity={a * (0.8 + 0.2 * Math.sin(t * 9 + x) * Math.sin(t * 5.3))} style={{filter: 'blur(30px)', mixBlendMode: 'screen'}} />);
  const fins = (list: number[][]) => list.forEach((f, i) => {const x = f[0] + Math.sin(t * f[3] + i * 2) * f[2]; const dir = Math.cos(t * f[3] + i * 2) > 0 ? 1 : -1; const s = f[4] || 1;
    out.push(<g key={'fin' + i} transform={`translate(${x} ${f[1]}) scale(${dir * s} ${s})`}><path d="M-26 0 Q-6 -8 4 -44 Q12 -14 26 0 Z" fill="#3c4a63" stroke="#111" strokeWidth={4} /><ellipse cx={0} cy={2} rx={42} ry={6} fill="#fff" opacity={0.35} /></g>);});
  if (bg === 'glass2') {
    for (let i = 0; i < 6; i++) {const x = 640 + ((hash(i) * 600 + t * (14 + i * 4)) % 660); const y = 880 + i * 30; out.push(<ellipse key={'fg' + i} cx={x} cy={y} rx={220} ry={30} fill="#e8fbff" opacity={0.07} style={{filter: 'blur(16px)'}} />);}
    beams([[900, -40, 0.12], [1060, -40, -0.05], [780, -40, 0.25]], '#f4ffd0', 0.07, 1000, 0.08, 0.3);
    motes(30, 620, 1320, 80, 860, '#f4ffd8', 0.8);
  }
  if (bg === 'hall') {glow(960, 600, 260, 170, '#ff9a3c', 0.22, 'f'); glow(80, 520, 60, 70, '#ffb14a', 0.18, 't1'); glow(1840, 520, 60, 70, '#ffb14a', 0.18, 't2'); embers(26, 880, 1050, 260, 640, 1.2);}
  if (bg === 'stage') {glow(960, 560, 300, 230, '#ff9a3c', 0.25, 'f'); embers(34, 860, 1070, 80, 700, 1.3);}
  if (bg === 'exterior') {embers(0, 0, 0, 0, 0); for (let i = 0; i < 5; i++) {const ph = (t * 0.12 + i / 5) % 1; out.push(<circle key={'sm' + i} cx={900 + 40 * ph + i * 6} cy={lerp(160, -60, ph)} r={30 + 60 * ph} fill="#2a2224" opacity={0.35 * (1 - ph)} style={{filter: 'blur(10px)'}} />);}}
  if (bg === 'fieldrev') {
    const u = (t * 0.015) % 1; out.push(<ellipse key="cs" cx={lerp(-400, 2300, u)} cy={820} rx={520} ry={90} fill="#000" opacity={0.06} style={{filter: 'blur(30px)'}} />);
    motes(26, 200, 1700, 500, 1000, '#fff6d8', 0.6);
  }
  if (bg === 'gym') {for (let i = 0; i < 8; i++) {const x = (hash(i) * 1920 + t * 30 * (0.5 + hash(i + 1))) % 1920; out.push(<path key={'wv' + i} d={`M${x} ${340 + i * 7} q 20 -6 40 0`} stroke="#fff" strokeWidth={3} fill="none" opacity={0.25 + 0.25 * Math.sin(t * 2 + i)} />);} motes(20, 200, 1700, 400, 1000, '#fff6d8', 0.4);}
  if (bg === 'jelly') {
    for (let i = 0; i < 18; i++) {const ph = (t * (0.3 + hash(i) * 0.3) + hash(i + 5)) % 1; const x = 640 + hash(i + 2) * 680; const y = 760 + hash(i + 6) * 230;
      out.push(<ellipse key={'rp' + i} cx={x} cy={y} rx={10 + 40 * ph} ry={3 + 9 * ph} fill="none" stroke="#e8ffff" strokeWidth={2.5} opacity={(1 - ph) * 0.6} />);}
    fins([[760, 800, 60, 0.7, 0.9], [1240, 810, 50, 0.9, 0.9], [1000, 900, 90, 0.5, 1.1]]);
  }
  if (bg === 'glass2') fins([[880, 930, 70, 0.8, 1.0], [1120, 960, 60, 0.6, 1.1], [980, 1030, 90, 0.45, 1.2]]);
  if (bg === 'arena') {
    const p2 = X.g6?.p2; const red = p2 ? clamp((t - p2) / 1.2) : 0;
    glow(960, 980, 900, 120, '#ff8a1e', 0.28 + 0.12 * red, 'l'); glow(150, 270, 90, 90, '#ffb14a', 0.3, 'p1'); glow(1770, 270, 90, 90, '#ffb14a', 0.3, 'p2');
    embers(60, 150, 1770, 40, 1000, 1.1 + red);
    for (let i = 0; i < 10; i++) {const ph = (t * 0.6 + hash(i + 70)) % 1; const x = 260 + hash(i + 71) * 1400; const y = 930 + hash(i + 72) * 90;
      out.push(<circle key={'bb' + i} cx={x} cy={y - 12 * ph} r={6 + 16 * ph} fill="#ffd23f" stroke="#c43a00" strokeWidth={3} opacity={ph < 0.85 ? 0.9 : (1 - ph) * 6} />);}
    if (red > 0) out.push(<rect key="rd" x={-200} y={-200} width={2400} height={1500} fill="#ff3010" opacity={0.22 * red} style={{mixBlendMode: 'multiply'}} />);
  }
  if (!out.length) return null;
  return <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible', pointerEvents: 'none'}}>{out}</svg>;
};

// ---- the laser jump rope, as a real 3D rope turning around the axis between the two towers
const Rope3D: React.FC<{t: number; sc: any; front: boolean}> = ({t, sc, front}) => {
  if (sc.game !== 'g6') return null;
  const A = X.g6.arena[sc.bg]; if (!A) return null;
  const hw6 = X.howto?.g6; const on = (t >= X.g6.on - 0.6 && t < X.g6.off + 0.3) || (hw6 && t >= hw6.t0 && t < hw6.t1);
  const out: React.ReactNode[] = [];
  const p2 = X.g6.p2; const red = p2 && sc.kind !== 'howto' ? clamp((t - p2) / 1.0) : 0;
  const f = Math.floor(t * 60);
  if (!front && on) for (const e of [A.emL, A.emR]) {
    out.push(<circle key={'em' + e[0]} cx={e[0]} cy={e[1]} r={38 + 8 * Math.sin(t * 14)} fill={red ? '#ff4010' : '#ff7a1a'} opacity={0.5} style={{filter: 'blur(9px)'}} />);
    for (let k = 0; k < 3; k++) {let d = `M${e[0]} ${e[1]}`; let a = hash(f * 3 + k + e[0]) * Math.PI * 2; let x = e[0], y = e[1];
      for (let j = 0; j < 5; j++) {a += (hash(f + j * 7 + k) - 0.5) * 1.4; x += Math.cos(a) * 16; y += Math.sin(a) * 16; d += ` L${x} ${y}`;}
      out.push(<path key={'arc' + e[0] + k} d={d} stroke={red > 0.5 ? '#ffe0a0' : '#ffd27a'} strokeWidth={2.2} fill="none" opacity={0.85} />);}
  }
  const ph = ropePhase(t);
  const draw = (phi: number, k: number, op = 1, key = '') => {
    const z = -Math.sin(phi);
    if ((z >= 0) !== front) return;
    const pts: number[][] = [];
    for (let i = 0; i <= 48; i++) {const s = i / 48; const w = Math.sin(Math.PI * s);
      const bx = lerp(A.emL[0], A.emR[0], s), by = lerp(A.emL[1], A.emR[1], s);
      const tx = lerp(bx, A.rc[0], w * 0.0), ty = lerp(by, A.rc[1], w);
      const jit = (hash(f + i * 13 + k) - 0.5) * 3;
      pts.push([tx, ty + A.rr * Math.cos(phi) * w + z * 26 * w + jit]);}
    const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
    const col = k ? '#ffb020' : (red > 0.5 ? '#ff3a10' : '#ff6a10');
    const th = 1 + 0.3 * z;
    out.push(<g key={'rp' + k + '_' + key} opacity={op}>
      <path d={d} stroke={col} strokeWidth={30 * th} fill="none" opacity={0.3} style={{filter: 'blur(8px)'}} />
      <path d={d} stroke={col} strokeWidth={11 * th} fill="none" strokeLinecap="round" />
      <path d={d} stroke="#fff3b0" strokeWidth={3.5 * th} fill="none" strokeLinecap="round" />
    </g>);
  };
  if (ph) {
    const sp = 1.3 / Math.max(0.4, ph.period || 1.3);
    for (let k = 0; k < ph.ropes; k++) {draw(ph.phi + k * Math.PI - 0.26 * sp, k, 0.1, 'g2'); draw(ph.phi + k * Math.PI - 0.13 * sp, k, 0.22, 'g1'); draw(ph.phi + k * Math.PI, k, 1, 'm');}
    if (p2 && ph.ropes === 1 && t >= p2 && sc.kind !== 'howto') draw(ph.phi + Math.PI, 1, 0.3 + 0.4 * Math.abs(Math.sin(t * 40)), 'new');
  }
  return <>{out}</>;
};

// ---- rim bites: the platform edge breaks away
const RimBites: React.FC<{t: number; sc: any}> = ({t, sc}) => {
  if (sc.game !== 'g6' || !X.g6.rim) return null;
  const A = X.g6.arena[sc.bg]; if (!A) return null;
  const [cx, cy, rx, ry] = A.plat;
  return <>{X.g6.rim.filter((b: any) => t >= b[0]).map((b: any, i: number) => {
    const k = eout(clamp((t - b[0]) / 0.35)); let a = b[1] * Math.PI / 180; if (Math.sin(a) < 0.2) a = Math.max(0.35, Math.min(Math.PI - 0.35, -a));
    const px = cx + Math.cos(a) * rx, py = cy + Math.sin(a) * ry + 26;
    const R = 70 * k, Ry = 26 * k; let d = '';
    for (let j = 0; j <= 14; j++) {const u = Math.PI * j / 14 + a + Math.PI / 2; const rr = 0.75 + 0.35 * hash(i * 31 + j); d += `${j ? 'L' : 'M'}${px + Math.cos(u) * R * rr} ${py + Math.sin(u) * Ry * rr} `;}
    return <g key={'rb' + i}><path d={d + 'Z'} fill="#ff6a10" stroke="#3a0a00" strokeWidth={4} opacity={0.95} /><path d={d} fill="none" stroke="#ffd23f" strokeWidth={3} opacity={0.9} /></g>;})}</>;
};

const R0j = (r: number) => r * 0.35;
// ---------------------------------------------------------------- world
const SILH = 'drop-shadow(4px 0 0 #ff1f2f) drop-shadow(-4px 0 0 #ff1f2f) drop-shadow(0 4px 0 #ff1f2f) drop-shadow(0 -4px 0 #ff1f2f) drop-shadow(0 0 14px #ff1f2f)';
const World: React.FC<{t: number; sc: any}> = ({t, sc}) => {
  const cur = D.lines.filter((l: any) => t >= l.t && t < l.t + l.d && l.si === sc.i);
  const speaking: Record<string, any> = {}; for (const l of cur) speaking[l.who] = l;
  const lead = cur.find((l: any) => l.lead && D.balls[l.who]);
  const leadPos = lead ? ballState(lead.who, t) : null;
  type It = {y: number; node: React.ReactNode};
  const items: It[] = [];
  const HXw = X.howto || {};
  const darkG: string[] = sc.game === 'g3' ? (HXw.g3?.teamB || []) : sc.game === 'g5' ? (HXw.g5?.tb || []) : [];
  // stools active now (game or instructions): [x, y, scale, key]
  const stoolsNow: any[] = [];
  if (sc.game === 'g2') {
    for (const r of X.g2.stools) {if (t < r.t0 || (r.t1 && t > r.t1)) continue; r.pos.forEach((p: any, k: number) => stoolsNow.push({p, k, r}));}
    if (HXw.g2 && t >= HXw.g2.t0 - 0.5 && t < HXw.g2.t1) HXw.g2.stools.forEach((p: any, k: number) => stoolsNow.push({p, k, r: null}));
  }
  if (!sc.noballs) [...D.all, ...(D.ghosts || [])].forEach((c: string, i: number) => {
    const s = ballState(c, t); if (!s.vis || s.x < -300 || s.x > W + 300) return;
    let m = moodAt(c, t); if (m === 'auto') m = 'neutral';
    const line = speaking[c];
    const fi = line ? Math.floor((t - line.t) * ENVF) : -1; const talk = line && fi >= 0 && fi < line.env.length ? line.env[fi] : 0;
    const look = leadPos && lead.who !== c ? clamp((leadPos.x - s.x) / 300, -1, 1) : (hash(i + Math.floor(t / 3)) - 0.5);
    const blink = ((t + hash(i) * 4) % 3.7) < 0.11;
    const breathe = Math.sin(t * 2.6 + i * 1.3) * 0.025;
    let sx = s.sx * (1 - breathe * 0.6), sy = s.sy * (1 + breathe), dy = -s.air, rot = s.rot, dx = 0;
    if (line) {dy -= talk * 10; sy *= 1 + talk * 0.05;}
    if ((m === 'scared' || m === 'shock') && !line && s.air === 0) dx += Math.sin(t * 50 + i) * 1.6;
    if (m === 'happy' && !line && s.air === 0) dy -= Math.abs(Math.sin(t * 6 + i)) * 6;
    for (const sp of D.fx) if ((sp.k === 'spin' || sp.k === 'dance') && sp.si === sc.i && sp.who.includes(c) && t >= sp.t && t < sp.t + sp.dur) {const u = (t - sp.t) / sp.dur; rot += sp.k === 'spin' ? u * 360 : Math.sin(u * Math.PI * 8) * 25;}
    if (sc.game === 'g3') for (const q of [...X.g3.pose, ...((X.howto?.g3?.pose) || [])]) {
      if (q[2] !== c || t < q[0] || t >= q[1]) continue; const u = (t - q[0]) / (q[1] - q[0]); const side = s.x < 960 ? 1 : -1;
      if (q[3] === 'windup') {rot -= 20 * side * u; dx -= 10 * side * u; sy *= 1 - 0.1 * u; sx *= 1 + 0.08 * u;}
      if (q[3] === 'throw') {rot += 24 * side * Math.sin(u * Math.PI); dx += 14 * side * Math.sin(u * Math.PI);}
      if (q[3] === 'duck') {const k = Math.sin(Math.min(1, u * 1.6) * Math.PI / 2) * (u > 0.75 ? 1 - (u - 0.75) / 0.25 : 1); sy *= 1 - 0.45 * k; sx *= 1 + 0.28 * k;}
      if (q[3] === 'catch') {sy *= 1 - 0.12 * Math.sin(u * Math.PI); dx -= 10 * side * Math.sin(u * Math.PI);}
    }
    if (sc.game === 'g1') for (const wb of X.g1.wobble) if (wb[1] === c && t >= wb[0] && t < wb[0] + 0.9) {const u = t - wb[0]; rot += Math.sin(u * 28) * 12 * Math.exp(-u * 4);}
    if (s.air === 0 || true) for (const q of (X.react || [])) {if (q[2] !== c || t < q[0] || t >= q[1]) continue; const u = (t - q[0]) / (q[1] - q[0]); const sp = 0.8 + 0.5 * hash(i * 13 + 5);
      if (q[3] === 'shake') {dx += Math.sin((t - q[0]) * 52 * sp + i) * 4.5 * (1 - u); rot += Math.sin((t - q[0]) * 38 * sp) * 4 * (1 - u);}
      if (q[3] === 'jolt') {const e = Math.sin(Math.min(1, u * 1.2) * Math.PI); dy -= e * R0j(s.r) * sp; sy *= 1 + 0.08 * e; sx *= 1 - 0.06 * e; rot += (hash(i) - 0.5) * 16 * e;}
      if (q[3] === 'hop' || q[3] === 'cheer') {const n = q[3] === 'cheer' ? 1 + Math.round(hash(i + 3) * 2) : 1; const ph = (u * n) % 1; const e = Math.sin(ph * Math.PI);
        dy -= e * s.r * (0.45 + 0.35 * hash(i + 7)); const land = ph < 0.12 || ph > 0.9 ? 1 : 0; sy *= 1 - 0.08 * land + 0.06 * e; sx *= 1 + 0.08 * land - 0.04 * e; rot += Math.sin(u * Math.PI * n * 2) * 8 * sp;}
    }
    let seatedLand = 0; let sortY = s.y;
    if (sc.game === 'g2') for (const q of stoolsNow) {const top = q.p[1] - (X.g2.h - 4) * q.p[2]; if (Math.abs(s.x - q.p[0]) < 40 && s.y < top + 16 && s.y > top - 60) {seatedLand = 1; sortY = q.p[1] + 0.5; break;}}
    if (sc.game === 'g2') {const o = D.outs.find((x: any) => x[0] === c); if (o) {const kf = D.balls[c].kf; let la = -1; for (const k of kf) if (k[5] === 'arc' && k[0] < o[1] && k[0] > o[1] - 12) la = Math.max(la, k[0]); const ta = la > 0 ? Math.min(o[1] - 3, la - 0.6) : o[1] - 3; if (t > ta) sortY = 99999;}}
    let filter: string | undefined;
    if (sc.game === 'g1') {
      const lk = X.g1.lock.find((l: any) => l.who === c && t >= l.t0 - 0.05);
      if (lk && t < lk.hit) filter = SILH;
      if (lk && t >= lk.hit) {const k = clamp((t - lk.hit - 0.3) / 0.8); filter = `grayscale(${k}) brightness(${1 - 0.3 * k})`;}
    }
    const boom = D.fx.find((f: any) => f.k === 'boom' && f.who === c && t >= f.t);
    if (boom) filter = 'brightness(0.35) saturate(0.4)';
    // trapdoor: clip under the rim
    const td = D.fx.find((f: any) => f.k === 'trapdoor' && f.si === sc.i && f.who === c && t >= f.t - 0.05);
    const R = s.r; let clip: string | undefined;
    if (td) {const L0 = s.x - R * 1.5, T0 = s.y - R * 2.9; const hx = td.x - L0, hy = td.y - 4 - T0, rx = td.r * 1.3, ry = td.r * 0.4;
      clip = `path('M -3000 -3000 H 3000 V ${hy} H ${hx + rx} A ${rx} ${ry} 0 0 1 ${hx - rx} ${hy} H -3000 Z')`;}
    if (s.walk) items.push({y: s.y - 1, node: <svg key={'d' + c} width={W} height={H} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}><Dust s={s} col={DUSTCOL[sc.bg] || '#ccc'} /></svg>});
    const ghost = c[0] === 'Z';
    items.push({y: sortY, node: (
      <div key={c} style={{position: 'absolute', left: s.x - R * 1.5, top: s.y - R * 2.9, width: R * 3, height: R * 3.2, clipPath: clip}}>
        {!seatedLand && <div style={{position: 'absolute', left: R * 0.75, top: R * 2.72, width: R * 1.5, height: R * 0.3, borderRadius: '50%', background: 'rgba(0,0,0,0.33)', filter: 'blur(3px)', transform: `scale(${1 - clamp(s.air / (R * 3)) * 0.5})`}} />}
        <div style={{position: 'absolute', left: 0, top: 0, width: R * 3, height: R * 3.2, transform: `translate(${dx}px,${dy}px) rotate(${rot}deg) scale(${sx},${sy})`, transformOrigin: '50% 90%', filter}}>
          {ghost ? <GhostBall r={R} dark={darkG.includes(c)} look={look} blink={blink} m={m} /> : <Ball2 c={c} r={R} t={t} mood={(MOODMAP[m] || 'neutral') as Mood} talk={talk} look={look} blink={blink} stone={0} seed={i} />}
        </div>
      </div>)});
  });
  // musical stools (ring), sorted with the balls by their base
  if (sc.game === 'g2') {
    const g = X.g2;
    for (const q of stoolsNow) {
      const [x0, y0, sc_] = q.p; const h = g.h * sc_, w = h * 395 / 611;
      let x = x0, y = y0, rot = 0;
      if (q.r && q.r.run && q.k === q.r.run.i && t > q.r.run.t) {const u = t - q.r.run.t; x += u * 950; y -= Math.abs(Math.sin(u * 16)) * 16 * sc_; rot = Math.sin(u * 16) * 8;}
      if (x > W + 200) continue;
      if (q.r) for (const se of g.seats) if (se[2] === q.k && Math.abs(g.stools.indexOf(q.r) - se[1]) < 0.5 && t >= se[0] && t < se[0] + 0.9) {const u = t - se[0]; rot += Math.sin(u * 26) * 7 * Math.exp(-u * 5);}
      items.push({y: y0, node: <div key={'st' + (q.r ? q.r.t0 : 'h') + q.k} style={{position: 'absolute', left: x - w / 2, top: y - h, width: w, height: h + 8}}>
        <div style={{position: 'absolute', left: -w * 0.1, top: h - 6, width: w * 1.2, height: 14 * sc_, borderRadius: '50%', background: 'rgba(0,0,0,0.35)', filter: 'blur(3px)'}} />
        <Img src={SG('spr/stump.png')} style={{position: 'absolute', left: 0, top: 0, width: w, height: h, transform: `rotate(${rot}deg)`, transformOrigin: '50% 100%'}} /></div>});
    }
  }
  if (sc.game === 'g3') [...X.g3.balls, ...((X.howto?.g3?.balls) || [])].forEach((b: any) => {const p = dballAt(b, t); if (p) items.push({y: p.y + 0.5, node: <DBall key={'db' + b.id} p={p} t={t} b={b} />});});
  items.sort((a, b) => a.y - b.y);
  if (sc.bg === 'howto') return null;
  return (
    <>
      <Img src={SG('bgi/' + sc.bg + '.jpg')} style={{position: 'absolute', left: 0, top: 0, width: W, height: H}} />
      <BgFX t={t} sc={sc} />
      <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
        <RimBites t={t} sc={sc} />
        <defs><radialGradient id="pitG"><stop offset="0" stopColor="#ff6bd6" /><stop offset="0.5" stopColor="#3cc8ff" /><stop offset="1" stopColor="#0b0710" /></radialGradient></defs>
        <Under t={t} sc={sc} />
        <Rope3D t={t} sc={sc} front={false} />
      </svg>
      <GameProps t={t} sc={sc} />
      {items.map((it) => it.node)}
      <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
        <Rope3D t={t} sc={sc} front={true} />
        <Over t={t} sc={sc} />
      </svg>
    </>
  );
};

// ---------------------------------------------------------------- potato (screen space inside the world)
const Potato: React.FC<{t: number; sc: any}> = ({t, sc}) => {
  if (sc.game !== 'g3') return null;
  const g = X.g3; const tm = g.timers.find((w: any) => t >= w[0] && t < w[1] + 0.05); if (!tm) return null;
  const ev = g.pot.filter((p: any) => p[0] >= tm[0] - 0.01 && p[0] <= t); const cur = ev[ev.length - 1]; if (!cur) return null;
  const hb = ballState(cur[2], t); let x = hb.x, y = hb.y - hb.r * 2.15 - hb.air;
  const u = (t - cur[0]) / 0.25;
  if (cur[1] && u < 1) {const pb = ballState(cur[1], cur[0]); x = lerp(pb.x, x, u); y = lerp(pb.y - pb.r * 2.15, y, u) - Math.sin(u * Math.PI) * 90;}
  const rem = tm[1] - t; const s = 1 + (rem < 3 ? 0.12 * Math.abs(Math.sin(t * 14)) : 0);
  return <>
    <Img src={SG('spr/potato.png')} style={{position: 'absolute', left: x - 55, top: y - 70 + Math.sin(t * 9) * 4, width: 110, transform: `scale(${s}) rotate(${Math.sin(t * 7) * 10}deg)`}} />
    <div style={{position: 'absolute', left: x - 60, top: y - 140, width: 120, textAlign: 'center', fontFamily: FONT, fontSize: 52, color: rem < 3 ? '#ff3030' : '#fff', WebkitTextStroke: '7px #111', paintOrder: 'stroke fill'}}>{Math.max(0, rem).toFixed(1)}</div>
  </>;
};

// ---------------------------------------------------------------- transition wipe (covers the cut, never shows black)
const Wipe: React.FC<{u: number; t: number}> = ({u, t}) => {
  if (u <= 0 || u >= 1) return null;
  const k = Math.sin(u * Math.PI);
  return <AbsoluteFill style={{pointerEvents: 'none'}}>
    <AbsoluteFill style={{backdropFilter: `blur(${18 * k}px)`, WebkitBackdropFilter: `blur(${18 * k}px)`}} />
    <svg width={W} height={H} style={{position: 'absolute'}}>{Array.from({length: 22}).map((_, i) => {const y = hash(i * 7) * H; const L = 500 + hash(i + 2) * 900; const x = lerp(-L - 200, W + 200, clamp(u * 1.4 - hash(i + 5) * 0.4));
      return <rect key={i} x={x} y={y} width={L} height={3 + hash(i + 9) * 10} rx={6} fill={i % 4 === 0 ? '#ffd23f' : '#fff'} opacity={0.55 * k} />;})}</svg>
    <AbsoluteFill style={{background: `linear-gradient(100deg, transparent ${lerp(-40, 100, u)}%, rgba(255,255,255,${0.35 * k}) ${lerp(-20, 120, u)}%, transparent ${lerp(0, 140, u)}%)`}} />
  </AbsoluteFill>;
};

// ---------------------------------------------------------------- main
export const IslandGames12: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const hm = hookMap(t);
  const inHook = !!hm;
  const tS = hm ? hm.tS : t;
  const titleShot = hm && hm.tS < 0;
  const sc = titleShot ? D.scenes.find((s: any) => s.id === 'hook') : sceneAt(tS);
  let {cx, cy, s} = camAt(tS);
  if (hm && !titleShot) s *= 1.08 + 0.05 * (t - hm.seg[0]);
  const st = tS - sc.t0; const tin = clamp(st / 0.35); const tout = sc.t1 ? clamp((sc.t1 - tS) / 0.3) : 1;
  const trX = 0, trBlur = 0; void tout;
  const wipeAt = inHook ? null : D.scenes.find((q: any) => q.i >= 0 && q.trans !== 'cut' && q.trans !== 'none' && q.trans !== 'tv' && Math.abs(t - q.t0) < 0.5);
  const flash = (hm ? 0.45 * (1 - clamp((t - hm.seg[0]) / 0.12)) : 0) + (!inHook && sc.trans === 'flash' ? 0.6 * (1 - tin) : 0);
  const fadeIn = 0;
  const elim = D.outs.find((o: any) => tS > o[1] - 0.2 && tS < o[1] + 0.45);
  const boom = D.fx.find((q: any) => (q.k === 'boom' || (q.k === 'trapdoor')) && tS > q.t && tS < q.t + 0.4);
  const zap = sc.game === 'g6' ? X.g6.zaps.find((z: any) => tS > z[0] && tS < z[0] + 0.35) : null;
  const hit = sc.game === 'g1' ? X.g1.lock.find((l: any) => tS > l.hit && tS < l.hit + 0.4) : null;
  const quake = sc.game === 'g6' ? X.g6.chunks.find((c: any) => tS > c[0] - 0.1 && tS < c[0] + 0.5) : null;
  const amp = hit || boom ? 12 : zap ? 9 : elim ? 6 : quake ? 5 : 0;
  const shx = amp ? Math.sin(tS * 90) * amp : 0, shy = amp ? Math.cos(tS * 77) * amp * 0.7 : 0;
  if (!inHook && sc.trans === 'tv' && st < 0.6) {const k = 1 - Easing.out(Easing.cubic)(st / 0.6); s *= 1 + 0.35 * k;}
  const world = `translate(${W / 2 - cx * s + shx + trX}px, ${H / 2 - cy * s + shy}px) scale(${s})`;
  const lines = D.lines.filter((l: any) => t >= l.t && t < l.t + l.d + 0.15);
  const narr = lines.find((l: any) => l.who === 'NARR');
  const hostL = lines.find((l: any) => l.who === 'HOST');
  const speech = inHook ? [] : lines.filter((l: any) => l.lead && D.balls[l.who] && l.si === sc.i && !sc.noballs).slice(-1);
  const g1red = sc.game === 'g1' && ((last(X.g1.light, (l: any) => tS >= l[0]) as any)?.[1] === 'red') && tS >= X.g1.go;
  const red2 = sc.bg === 'arena2';
  const SW = sc.game === 'g1' ? X.g1.slow : sc.game === 'g4' ? X.g4.slow : null;
  const slow = SW && tS >= SW[0] && tS < SW[1] + 0.3;
  const slowK = slow ? clamp((tS - SW[0]) / 0.25) * clamp((SW[1] + 0.3 - tS) / 0.3) : 0;
  const glitch = D.fx.find((q: any) => q.k === 'glitch' && tS >= q.t && tS < q.t + q.dur);
  const gl = glitch ? 1 - (tS - glitch.t) / glitch.dur : 0;
  return (
    <AbsoluteFill style={{background: '#000', overflow: 'hidden', fontFamily: FONT}}>
      <AbsoluteFill style={{transform: world + (gl > 0 ? ` translateX(${(hash(f) - 0.5) * 30 * gl}px)` : ''), transformOrigin: '0 0', filter: `${TINT[sc.tint] || ''} ${sc.kind === 'howto' ? 'saturate(0.55) brightness(0.9)' : ''} ${trBlur > 0.5 ? `blur(${trBlur}px)` : ''} ${slowK > 0 ? `saturate(${1 - 0.45 * slowK}) contrast(${1 + 0.12 * slowK})` : ''}`}}>
        {titleShot ? <Img src={SG('bgi/exterior.jpg')} style={{position: 'absolute', width: W, height: H, transform: `scale(${1.05 + 0.04 * (t - 4.4)})`}} /> : <World t={tS} sc={sc} />}
      </AbsoluteFill>
      <LaserFX t={tS} sc={sc} cx={cx} cy={cy} s={s} />
      {sc.kind === 'howto' && !inHook && <HowtoOverlay t={tS} />}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at center, transparent 62%, rgba(0,0,0,0.28) 100%)', pointerEvents: 'none'}} />
      {slowK > 0 && <AbsoluteFill style={{opacity: slowK}}>
        <AbsoluteFill style={{background: 'radial-gradient(ellipse at 70% 60%, transparent 35%, rgba(0,0,0,0.55) 100%)'}} />
        <svg width={W} height={H} style={{position: 'absolute'}}>{Array.from({length: 26}).map((_, i) => {const a = hash(i) * Math.PI * 2; const r0 = 520 + hash(i + 3) * 300; const L = 120 + hash(i + 5) * 200; const ph = (tS * 0.6 + hash(i + 9)) % 1;
          const cx0 = 1340, cy0 = 640; return <line key={i} x1={cx0 + Math.cos(a) * (r0 + ph * 200)} y1={cy0 + Math.sin(a) * (r0 + ph * 200)} x2={cx0 + Math.cos(a) * (r0 + ph * 200 + L)} y2={cy0 + Math.sin(a) * (r0 + ph * 200 + L)} stroke="#fff" strokeWidth={3} opacity={0.35 * (1 - ph)} />;})}</svg>
      </AbsoluteFill>}
      {gl > 0 && <AbsoluteFill style={{pointerEvents: 'none'}}>{Array.from({length: 7}).map((_, i) => {const y = hash(f * 3 + i) * H; return <div key={i} style={{position: 'absolute', left: 0, right: 0, top: y, height: 8 + hash(f + i) * 40, background: ['#ff2e63', '#08d9d6', '#fff'][i % 3], opacity: 0.35 * gl, mixBlendMode: 'screen'}} />;})}</AbsoluteFill>}
      {(() => {if (sc.game !== 'g1' || tS < X.g1.go - 0.05) return null; const L: any = last(X.g1.light, (l: any) => tS >= l[0]); if (!L || L[1] === 'none') return null;
        const pk = 1 - clamp((tS - L[0]) / 0.5); const col = L[1] === 'red' ? '255,30,30' : '40,255,110'; const a = (L[1] === 'red' ? 0.42 : 0.32) + 0.3 * pk;
        return <AbsoluteFill style={{pointerEvents: 'none', boxShadow: `inset 0 0 ${70 + 50 * pk}px ${4 + 10 * pk}px rgba(${col},${a})`}} />;})()}
      {red2 && <AbsoluteFill style={{boxShadow: `inset 0 0 ${150 + 40 * Math.sin(tS * 5)}px rgba(255,0,0,0.45)`}} />}
      {elim && <AbsoluteFill style={{background: `radial-gradient(ellipse at center, transparent 45%, rgba(0,0,0,${0.45 * Math.sin(clamp((tS - elim[1] + 0.2) / 0.65) * Math.PI)}) 100%)`}} />}
      {inHook && !titleShot && <><div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 70, background: '#000'}} /><div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 70, background: '#000'}} /></>}
      {speech.map((l: any) => {const p = ballState(l.who, tS); const sx = (p.x - cx) * s + W / 2 + trX, sy = (p.y - p.r * 2.25 - p.air - cy) * s + H / 2; return <Bubble key={l.t} x={sx} y={sy} line={l} t={t} />;})}
      {false && narr && <div style={{position: 'absolute', left: 200, right: 200, top: inHook ? 90 : 150, textAlign: 'center'}}>
        <div style={{display: 'inline-block', background: 'rgba(15,12,10,0.86)', border: '4px solid #ffb347', borderRadius: 20, padding: '14px 30px', color: '#fff', fontFamily: FONT, fontSize: 42, lineHeight: 1.15}}>{narr.txt.toUpperCase()}</div></div>}
      {false && hostL && !inHook && <div style={{position: 'absolute', left: 260, right: 260, top: 168, textAlign: 'center', transform: `scale(${pop((t - hostL.t) * 5)})`}}>
        <div style={{display: 'inline-flex', alignItems: 'center', gap: 14, background: '#1b1240', border: '5px solid #ff6bd6', borderRadius: 22, padding: '10px 26px', color: '#fff', fontFamily: FONT, fontSize: 40, lineHeight: 1.12, boxShadow: '0 8px 0 rgba(0,0,0,0.4)'}}>
          <Img src={SG('spr/host.png')} style={{height: 70}} /><span>{hostL.txt.toUpperCase()}</span></div></div>}
      {!inHook && sc.kind !== 'end' && sc.kind !== 'howto' && sc.game !== 'intro' && !sc.noballs && <HUD t={t} sc={sc} />}

      <Overlays t={t} inHook={inHook} />
      {wipeAt && <Wipe u={(t - wipeAt.t0 + 0.45) / 0.9} t={t} />}
      {!inHook && sc.trans === 'tv' && st < 0.75 && (() => {const u = st / 0.75; const k = 1 - u;
        return <AbsoluteFill style={{pointerEvents: 'none'}}>
          <AbsoluteFill style={{background: `rgba(190,160,255,${0.75 * Math.pow(k, 3)})`}} />
          <AbsoluteFill style={{opacity: 0.8 * k, background: 'repeating-linear-gradient(0deg, rgba(255,255,255,0.16) 0 3px, transparent 3px 7px)'}} />
          <AbsoluteFill style={{boxShadow: `inset 0 0 ${200 * k}px ${60 * k}px rgba(20,8,50,${0.9 * k})`, borderRadius: `${80 * k}px`}} />
        </AbsoluteFill>;})()}
      {flash > 0 && <AbsoluteFill style={{background: '#fff', opacity: clamp(flash)}} />}
      {fadeIn > 0 && <AbsoluteFill style={{background: '#000', opacity: fadeIn}} />}
    </AbsoluteFill>
  );
};
