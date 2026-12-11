import React, {useEffect, useState} from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame, Easing, delayRender, continueRender} from 'remotion';
import '@fontsource/lilita-one';
import TL from './timeline3.json';
import {Ball2, Mood} from '../lava2/Ball2';
import {LavaGL, useLavaGL} from './LavaGL';

const D: any = TL;
export const LAVA3_FRAMES: number = D.frames;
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
const ROOF_T: number = D.scenes.find((s: any) => s.id === 'roof').t0 + 0.5;

// ---------------------------------------------------------------- lava data (fetched once)
let LAVA: any[] | null = null;
const useLava = () => {
  const [ok, setOk] = useState(!!LAVA);
  const [h] = useState(() => (LAVA ? null : delayRender('lava')));
  useEffect(() => {
    if (LAVA) return;
    fetch(S3('lava.json')).then((r) => r.json()).then((j) => {LAVA = j; setOk(true); if (h !== null) continueRender(h);});
  }, []);
  return ok;
};

// ---------------------------------------------------------------- timeline helpers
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

// ---------------------------------------------------------------- lava drawing
const polyPath = (p: number[], dy = 0) => {let d = ''; for (let i = 0; i < p.length; i += 2) d += (i ? 'L' : 'M') + p[i] + ' ' + (p[i + 1] + dy); return d + 'Z';};
const LavaLayer: React.FC<{L: any; t: number; id: string}> = ({L, t, id}) => {
  const d = L.p.map((p: number[]) => polyPath(p)).join(' ');
  const dDown = L.p.map((p: number[]) => polyPath(p, L.th)).join(' ');
  const ox = L.o[0], oy = L.o[1];
  return (
    <g>
      <defs>
        <pattern id={id + 'a'} patternUnits="userSpaceOnUse" width={760} height={424} patternTransform={`translate(${ox * 0.6} ${oy * 0.6})`}><image href={S3('surface.jpg')} width={760} height={424} /></pattern>
        <pattern id={id + 'b'} patternUnits="userSpaceOnUse" width={620} height={346} patternTransform={`translate(${-ox * 0.35 + t * 9} ${oy * 0.3 + t * 4})`}><image href={S3('molten.jpg')} width={620} height={346} /></pattern>
        <clipPath id={id + 'c'}><path d={d} /></clipPath>
      </defs>
      {/* thickness / front face */}
      <path d={dDown} fill="#5a1606" />
      <path d={dDown} fill={`url(#${id}a)`} opacity={0.55} />
      {/* top surface */}
      <path d={d} fill="#e2560c" />
      <path d={d} fill={`url(#${id}b)`} opacity={0.85} />
      <path d={d} fill={`url(#${id}a)`} opacity={0.62 + 0.06 * Math.sin(t * 2.3)} style={{mixBlendMode: 'multiply'}} />
      <path d={d} fill={`url(#${id}b)`} opacity={0.22} style={{mixBlendMode: 'screen'}} />
      <g clipPath={`url(#${id}c)`}>
        <path d={d} fill="none" stroke="#ffd25a" strokeWidth={18} opacity={0.4} style={{filter: 'blur(7px)'}} />
      </g>
      <path d={d} fill="none" stroke="#2a0a02" strokeWidth={5} strokeLinejoin="round" />
      <path d={d} fill="none" stroke="#ffb53a" strokeWidth={2.5} strokeLinejoin="round" opacity={0.9} transform="translate(0,2)" />
    </g>
  );
};
const LavaParticles: React.FC<{L: any}> = ({L}) => (
  <>
    {L.b.map((b: number[], i: number) => {const w = 62 * b[2] * (b[3] === 2 ? 0.7 : 1); return <image key={'b' + i} href={S3(`spr/bubA_${b[3]}.png`)} x={b[0] - w / 2} y={b[1] - w * 0.8} width={w} height={w} preserveAspectRatio="xMidYMax meet" />;})}
    {L.d.map((d: number[], i: number) => {const w = 60 * d[2]; return <image key={'d' + i} href={S3(`spr/splashA_${4 + (i % 4)}.png`)} x={d[0] - w / 2} y={d[1] - w} width={w} height={w * 1.4} transform={`rotate(${d[3]} ${d[0]} ${d[1] - w / 2})`} />;})}
  </>
);
const LavaLight: React.FC<{layers: any[]}> = ({layers}) => (
  <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0, mixBlendMode: 'screen', pointerEvents: 'none'}}>
    <defs><radialGradient id="ll"><stop offset="0" stopColor="#ff8a1c" stopOpacity={0.26} /><stop offset="1" stopColor="#ff3d00" stopOpacity={0} /></radialGradient></defs>
    {layers.flatMap((L, j) => L.g.map((g: number[], i: number) => <circle key={j + '-' + i} cx={g[0]} cy={g[1] - 60} r={300} fill="url(#ll)" />))}
  </svg>
);

// ---------------------------------------------------------------- background ambience per room
const Smoke: React.FC<{t: number; x: number; y: number; s?: number}> = ({t, x, y, s = 1}) => (
  <>{Array.from({length: 7}).map((_, i) => {const ph = (t * 0.12 + i / 7) % 1; const w = (120 + ph * 260) * s;
    return <image key={i} href={S3(`spr/steam_${i % 3 === 0 ? 2 : i % 3 === 1 ? 1 : 4}.png`)} x={x - w / 2 + ph * 80 * s} y={y - ph * 300 * s - w * 0.4} width={w} height={w * 0.75} opacity={(1 - ph) * 0.45} style={{filter: 'brightness(0.45) sepia(0.4)'}} />;})}</>
);
const Erupt: React.FC<{t: number; x: number; y: number; s: number}> = ({t, x, y, s}) => (
  <g>
    {Array.from({length: 12}).map((_, i) => {const per = 1.4 + hash(i) * 1.4; const ph = ((t + hash(i + 3) * per) % per) / per;
      const ang = -Math.PI / 2 + (hash(i + 7) - 0.5) * 1.5; const v = (220 + hash(i + 11) * 220) * s;
      const px = x + Math.cos(ang) * v * ph, py = y + Math.sin(ang) * v * ph + 700 * s * ph * ph; const w = (26 + hash(i) * 24) * s;
      return <image key={i} href={S3(`spr/splashA_${4 + (i % 4)}.png`)} x={px - w / 2} y={py - w / 2} width={w} height={w * 1.3} opacity={1 - ph * 0.7} transform={`rotate(${ph * 300 + i * 40} ${px} ${py})`} />;})}
    <Smoke t={t} x={x} y={y - 20} s={1.1 * s} />
  </g>
);
const AMB: Record<string, (t: number) => React.ReactNode> = {
  lobby: (t) => <Smoke t={t} x={0.385 * W} y={0.27 * H} s={0.6} />,
  gym: (t) => <Erupt t={t} x={0.50 * W} y={0.32 * H} s={0.55} />,
  pool: (t) => <Erupt t={t} x={0.515 * W} y={0.23 * H} s={1.0} />,
  helipad: (t) => <Erupt t={t} x={0.63 * W} y={0.20 * H} s={1.0} />,
  casino: (t) => <Erupt t={t} x={0.71 * W} y={0.37 * H} s={0.45} />,
  buffet: (t) => <Erupt t={t} x={0.715 * W} y={0.35 * H} s={0.35} />,
  laundry: (t) => <circle cx={0.62 * W} cy={0.18 * H} r={230} fill="#ff2020" opacity={0.18 + 0.18 * Math.max(0, Math.sin(t * 5))} style={{mixBlendMode: 'screen'}} />,
  karaoke: (t) => <g style={{mixBlendMode: 'screen'}}>{[0.18, 0.33, 0.66, 0.84].map((x, j) => {const a = Math.sin(t * 0.8 + j * 1.7) * 22; return <path key={j} d={`M${x * W} ${0.1 * H} L${x * W - 150} ${0.98 * H} L${x * W + 150} ${0.98 * H} Z`} transform={`rotate(${a} ${x * W} ${0.1 * H})`} fill={['#ff4fd8', '#4ff0ff', '#fff04f', '#8f6bff'][j]} opacity={0.1} />;})}</g>,
  kitchen: (t) => <g>{[0, 1, 2].map((j) => <ellipse key={j} cx={1240 + (j - 1) * 60} cy={548 - Math.abs(Math.sin(t * 11 + j)) * 8} rx={18} ry={26 + Math.sin(t * 13 + j) * 6} fill={j === 1 ? '#ffe066' : '#ff7a1a'} opacity={0.6} />)}</g>,
};

// ---------------------------------------------------------------- death coating (lava -> crust -> stone)
const Coat: React.FC<{c: string; r: number; t: number; ts: number; slow: number}> = ({c, r, t, ts, slow}) => {
  const u = (t - ts) / slow;
  if (u < -0.4 || u > 1.6) return null;
  const climb = clamp((u + 0.4) / 0.5);           // lava climbs up the ball
  const cool = clamp((u - 0.15) / 0.55);          // molten -> crust
  const toStone = clamp((u - 0.7) / 0.45);         // crust fades away revealing stone
  const id = 'coat' + c;
  const top = r - climb * r * 2.25;
  const wave = Array.from({length: 13}).map((_, i) => {const x = -r * 1.1 + i * r * 2.2 / 12; return `L${x} ${top + Math.sin(i * 1.7 + t * 9) * r * 0.08}`;}).join(' ');
  return (
    <svg width={r * 3} height={r * 3.2} viewBox={`${-r * 1.5} ${-r * 1.9} ${r * 3} ${r * 3.2}`} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible', opacity: 1 - toStone}}>
      <defs>
        <clipPath id={id}><circle cx={0} cy={0} r={r * 1.02} /></clipPath>
        <clipPath id={id + 'w'}><path d={`M${-r * 1.2} ${r * 1.3} ${wave} L${r * 1.2} ${r * 1.3} Z`} /></clipPath>
      </defs>
      <g clipPath={`url(#${id})`}>
        <g clipPath={`url(#${id}w)`}>
          <image href={S3('molten.jpg')} x={-r * 1.6} y={-r * 1.2} width={r * 3.6} height={r * 2.4} opacity={1 - cool * 0.7} />
          <image href={S3('crust.jpg')} x={-r * 1.6} y={-r * 1.2} width={r * 3.6} height={r * 2.4} opacity={cool} />
          <circle cx={0} cy={0} r={r} fill="#ff9a2a" opacity={0.35 * (1 - cool)} style={{mixBlendMode: 'screen'}} />
        </g>
      </g>
      {climb < 1 && <path d={`M${-r * 1.05} ${top} ${wave}`} fill="none" stroke="#ffd25a" strokeWidth={r * 0.08} opacity={0.9} clipPath={`url(#${id})`} />}
      {cool < 0.6 && climb > 0.6 && [0, 1, 2].map((i) => <image key={i} href={S3(`spr/drips_${[0, 3, 4][i]}.png`)} x={(-0.7 + i * 0.5) * r} y={r * 0.2 + ((u * 2 + i * 0.3) % 1) * r * 0.5} width={r * 0.55} height={r * 0.7} opacity={1 - cool * 1.6} />)}
      <circle cx={0} cy={0} r={r * 1.02} fill="none" stroke="#111" strokeWidth={r * 0.06} opacity={climb} />
      {u > 0.5 && u < 1.6 && [0, 1, 2].map((i) => {const ph = clamp((u - 0.5 - i * 0.15) / 0.9); return <image key={'s' + i} href={S3(`spr/steam_${[0, 4, 1][i]}.png`)} x={(-0.9 + i * 0.6) * r} y={-r * 0.8 - ph * r * 1.6} width={r * 1.1 * (0.6 + ph)} height={r * 0.9 * (0.6 + ph)} opacity={(1 - ph) * 0.85} />;})}
    </svg>
  );
};

// ---------------------------------------------------------------- props & fx
const FX: React.FC<{t: number; sc: any}> = ({t, sc}) => {
  const out: React.ReactNode[] = [];
  for (const f of D.fx) {
    if (f.si !== sc.i) continue;
    const u = t - f.t; if (u < -1) continue;
    if (f.k === 'crack' && u >= 0) {
      const k = clamp(u / f.dur);
      out.push(<g key={'cr' + f.t}>{Array.from({length: 9}).map((_, i) => {const a = i / 9 * Math.PI * 2 + 0.3; const l = (90 + hash(i) * 160) * k;
        const x1 = f.x + Math.cos(a) * l * 0.5 + 10, y1 = f.y + Math.sin(a) * l * 0.18, x2 = f.x + Math.cos(a) * l, y2 = f.y + Math.sin(a) * l * 0.36;
        return <g key={i}><path d={`M${f.x} ${f.y} L${x1} ${y1} L${x2} ${y2}`} stroke="#2a1208" strokeWidth={7} fill="none" /><path d={`M${f.x} ${f.y} L${x1} ${y1} L${x2} ${y2}`} stroke="#ffb02a" strokeWidth={3} fill="none" opacity={0.6 + 0.4 * Math.sin(t * 20 + i)} /></g>;})}
        <ellipse cx={f.x} cy={f.y} rx={120 * k} ry={30 * k} fill="#ff7a1a" opacity={0.25 + 0.2 * Math.sin(t * 15)} style={{filter: 'blur(10px)'}} /></g>);
    }
    if (f.k === 'geyser' && u >= 0 && u < f.dur) {
      const grow = eout(u / 0.25) * (1 - ease((u - f.dur + 0.8) / 0.8)); const hh = f.h * grow; const w = hh * 579 / 567 * 0.75;
      out.push(<image key={'gy' + f.t} href={S3('spr/geyser.png')} x={f.x - w / 2 + Math.sin(t * 30) * 4} y={f.y - hh} width={w} height={hh} preserveAspectRatio="none" />);
      out.push(<g key={'gyd' + f.t}>{Array.from({length: 16}).map((_, i) => {const tt = u - hash(i) * 0.8; if (tt < 0) return null; const vx = (hash(i + 1) - 0.5) * 900, vy = -(700 + hash(i + 2) * 700);
        const x = f.x + vx * tt, y = f.y - hh * 0.8 + vy * tt + 1300 * tt * tt; if (y > f.y + 60) return null; const s = 30 + hash(i + 4) * 30;
        return <image key={i} href={S3(`spr/splashA_${4 + (i % 4)}.png`)} x={x - s / 2} y={y - s / 2} width={s} height={s * 1.3} transform={`rotate(${tt * 400 + i * 30} ${x} ${y})`} />;})}</g>);
    }
    if (f.k === 'splash' && u >= 0 && u < 0.9) {
      const k = u / 0.9; const w = 300 * f.size * (0.6 + 0.6 * eout(k)); const hgt = w * 0.9 * Math.sin(Math.min(1, k * 1.6) * Math.PI * 0.5) * (1 - k * 0.4);
      out.push(<image key={'sp' + f.t} href={S3('spr/splashA_1.png')} x={f.x - w / 2} y={f.y - hgt} width={w} height={hgt} preserveAspectRatio="none" opacity={1 - clamp((k - 0.7) / 0.3)} />);
    }
    if (f.k === 'doorburst' && u >= 0 && u < 2.5) out.push(<image key={'db' + f.t} href={S3('spr/front.png')} x={-500 + eout(u / 1.2) * 420} y={f.y - 40} width={560} height={292} opacity={1 - clamp((u - 1.8) / 0.7)} />);
    if (f.k === 'barspill' && u >= 0 && u < 3) out.push(<image key={'bs' + f.t} href={S3('spr/drips_5.png')} x={f.x - 120} y={f.y - 20 + eout(u) * 40} width={240} height={160} opacity={1 - clamp((u - 2.2) / 0.8)} />);
    if (f.k === 'fountainlava' && u >= 0) {
      // the chocolate fountain starts pouring lava: tiers glow, stream of molten texture, drops
      const k = clamp(u / 1.2);
      out.push(<g key={'fl' + f.t}>
        <defs><pattern id="flp" patternUnits="userSpaceOnUse" width={160} height={90} patternTransform={`translate(0 ${t * 160})`}><image href={S3('molten.jpg')} width={160} height={90} /></pattern></defs>
        {[[f.y0 + 20, 40], [f.y0 + 120, 62], [f.y0 + 200, 88]].map(([y, w], i) => <g key={i} opacity={clamp(k * 3 - i)}>
          <path d={`M${f.x - w} ${y} Q${f.x} ${y + 18} ${f.x + w} ${y} L${f.x + w + 10} ${y + 70} Q${f.x} ${y + 90} ${f.x - w - 10} ${y + 70} Z`} fill="url(#flp)" stroke="#5a1606" strokeWidth={3} />
          <path d={`M${f.x - w} ${y} Q${f.x} ${y + 18} ${f.x + w} ${y}`} stroke="#ffe27a" strokeWidth={6} fill="none" opacity={0.8} /></g>)}
        <circle cx={f.x} cy={f.y0 + 150} r={220} fill="#ff8a1c" opacity={0.25 * k} style={{mixBlendMode: 'screen', filter: 'blur(30px)'}} />
        {Array.from({length: 10}).map((_, i) => {const ph = (u * 1.3 + hash(i)) % 1; const x = f.x + (hash(i + 1) - 0.5) * 180; const y = f.y0 + 60 + ph * 260;
          return <image key={i} href={S3(`spr/splashA_${4 + (i % 4)}.png`)} x={x - 12} y={y} width={24} height={32} opacity={k * (1 - ph)} />;})}
      </g>);
    }
    if (f.k === 'rivercrack' && u >= 0 && u < 1.5) out.push(<rect key={'rc' + f.t} x={0} y={0} width={W} height={H} fill="#ff6a00" opacity={0.25 * (1 - u / 1.5)} style={{mixBlendMode: 'screen'}} />);
    if (f.k === 'lavawall' && u >= -0.2 && u < f.dur) {
      const k = clamp((u + 0.2) / 0.6); const w = 520, h = 300;
      out.push(<image key={'lw' + f.t} href={S3('spr/front.png')} x={f.x + 380 - k * 520} y={f.y - h * 0.75} width={w} height={h} transform={`scale(-1,1) translate(${-2 * (f.x + 380 - k * 520) - w},0)`} opacity={1 - clamp((u - f.dur + 0.4) / 0.4)} />);
    }
    if (f.k === 'chuteburst' && u >= 0 && u < f.dur) {
      const k = eout(u / 0.3);
      out.push(<g key={'cb' + f.t}><image href={S3('spr/splashA_2.png')} x={f.x - 260 - k * 120} y={f.y - 120} width={340 * k + 10} height={260 * k + 10} opacity={1 - clamp((u - 2) / 1)} />
        {Array.from({length: 14}).map((_, i) => {const tt = u - hash(i) * 0.5; if (tt < 0) return null; const x = f.x + (-500 - hash(i + 1) * 500) * tt, y = f.y + (-500 - hash(i + 2) * 400) * tt + 1400 * tt * tt; if (y > 1080) return null;
          return <image key={i} href={S3(`spr/splashA_${4 + (i % 4)}.png`)} x={x} y={y} width={34} height={44} transform={`rotate(${tt * 500} ${x} ${y})`} />;})}
        <Smoke t={t} x={f.x} y={f.y - 40} s={0.8} /></g>);
    }
    if (f.k === 'stepbreak' && u >= 0 && u < 2.5) {
      out.push(<g key={'stb' + f.t}>{Array.from({length: 10}).map((_, i) => {const x = f.x + (hash(i) - 0.5) * 70 + (hash(i + 3) - 0.5) * 200 * u; const y = f.y + 10 + 300 * u * u * (0.8 + hash(i + 1)) + 60 * u;
        const s = 10 + hash(i + 2) * 18; return <rect key={i} x={x} y={y} width={s} height={s * 0.7} fill="#7d7b78" stroke="#2c2b2a" strokeWidth={2} transform={`rotate(${u * 300 * (hash(i) - 0.5)} ${x} ${y})`} />;})}
        <Smoke t={t + 3} x={f.x} y={f.y} s={0.4} /></g>);
    }
    if (f.k === 'elevpour' && u >= -0.3) {
      const k = clamp((u + 0.3) / 0.5);
      out.push(<g key={'ep' + f.t}>
        <defs><pattern id="epp" patternUnits="userSpaceOnUse" width={300} height={170} patternTransform={`translate(0 ${t * 260})`}><image href={S3('surface.jpg')} width={300} height={170} /></pattern></defs>
        <rect x={f.x0 + 8} y={f.ytop + (f.ybot - f.ytop) * (1 - k)} width={f.x1 - f.x0 - 16} height={(f.ybot - f.ytop) * k} fill="url(#epp)" stroke="#2a0a02" strokeWidth={4} />
        <rect x={f.x0 + 8} y={f.ytop} width={f.x1 - f.x0 - 16} height={f.ybot - f.ytop} fill="#ff8a1c" opacity={0.25 * k} style={{mixBlendMode: 'screen'}} />
        {k > 0.5 && <image href={S3('spr/drips_5.png')} x={f.x0 - 10} y={f.ybot - 40} width={f.x1 - f.x0 + 20} height={110} />}
      </g>);
    }
    if (f.k === 'stovefire' && u >= 0 && u < f.dur) {
      const ext = D.fx.find((e: any) => e.k === 'extinguisher' && e.si === sc.i);
      const lvl = clamp(u / 0.3) * (ext && t > ext.t + 0.6 ? 1 - clamp((t - ext.t - 0.6) / 0.8) : 1);
      if (lvl > 0) out.push(<g key={'sf' + f.t}>{Array.from({length: 9}).map((_, j) => {const x = f.x + (j - 4) * 34; const hh = (130 + hash(j) * 140) * lvl * (0.8 + 0.3 * Math.sin(t * 13 + j));
        return <g key={j}><path d={`M${x - 28} ${f.y} Q${x - 32} ${f.y - hh * 0.6} ${x} ${f.y - hh} Q${x + 32} ${f.y - hh * 0.6} ${x + 28} ${f.y} Z`} fill="#ff6a00" stroke="#7a1d00" strokeWidth={4} />
          <path d={`M${x - 14} ${f.y} Q${x - 14} ${f.y - hh * 0.4} ${x} ${f.y - hh * 0.6} Q${x + 14} ${f.y - hh * 0.4} ${x + 14} ${f.y} Z`} fill="#ffe066" /></g>;})}
        <Smoke t={t} x={f.x} y={f.y - 160} s={0.7} /></g>);
    }
    if (f.k === 'extinguisher' && u >= 0 && u < f.dur) {
      const ca = ballState(f.who, t);
      out.push(<g key={'ex' + f.t}>{Array.from({length: 40}).map((_, j) => {const ph = (u * 1.6 + hash(j)) % 1; const x = lerp(ca.x + 30, f.x, ph); const y = lerp(ca.y - ca.r * 1.2, f.y - 40, ph) + (hash(j + 2) - 0.5) * 130 * ph;
        return <circle key={j} cx={x} cy={y} r={8 + ph * 30} fill="#f4f7ff" opacity={0.8 * (1 - ph * 0.5)} />;})}</g>);
    }
    if (f.k === 'dooropen' && u >= 0) {
      const k = ease(u / 0.6);
      out.push(<g key={'do' + f.t}><rect x={f.x0} y={f.y0} width={f.x1 - f.x0} height={f.y1 - f.y0} fill="#fff3c4" opacity={k} />
        <rect x={f.x0} y={f.y0} width={(f.x1 - f.x0) * (1 - k * 0.85)} height={f.y1 - f.y0} fill="#7a3a6a" stroke="#ff7bd8" strokeWidth={6} /></g>);
    }
  }
  return <>{out}</>;
};

const Props: React.FC<{t: number; sc: any}> = ({t, sc}) => {
  const out: React.ReactNode[] = [];
  for (const p of D.props) {
    if (p.si !== sc.i) continue;
    if (p.k === 'mate') {
      const g = D.fx.find((f: any) => f.k === 'grabmate' && f.si === sc.i);
      if (g && t > g.t) {const a = ballState('AR', t); out.push(<Img key="mate" src={S2('spr/mate.png')} style={{position: 'absolute', left: a.x + a.r * 0.4, top: a.y - a.r * 2.6 - a.air, width: a.r * 1.1, transform: 'rotate(12deg)'}} />);}
      else out.push(<Img key="mate" src={S2('spr/mate.png')} style={{position: 'absolute', left: p.x - 30, top: p.y - 80, width: 60}} />);
    }
    if (p.k === 'float' && t > p.t0) {
      const a = ballState(p.who, t);
      out.push(<Img key="float" src={S2('spr/flamingo.png')} style={{position: 'absolute', left: a.x - 95, top: a.y - 95 + Math.sin(t * 2.5) * 4, width: 190}} />);
    }
    if (p.k === 'heli') {
      const u = t - p.t_land; if (u < 0) continue;
      const hw = 0.48 * W; const k = eout(u / p.land);
      let x = 0.52 * W - hw / 2, y = lerp(-0.6 * H, 0.80 * H - hw * 0.5, k) + Math.sin(t * 2.4) * 4, rot = 0, sc2 = 1;
      if (p.t_off && t > p.t_off) {const v = ease((t - p.t_off) / 3.2); y -= v * 1.1 * H; x += v * 0.5 * W; rot = -8 * v; sc2 = 1 - 0.3 * v;}
      out.push(<div key="heli" style={{position: 'absolute', left: x, top: y, width: hw, transform: `rotate(${rot}deg) scale(${sc2})`}}>
        <Img src={S2('spr/heli.png')} style={{width: hw}} />
        <svg width={hw} height={60} style={{position: 'absolute', left: 0, top: -6}}><ellipse cx={hw * 0.42} cy={28} rx={hw * 0.42} ry={9} fill="#cfd6de" opacity={0.55} /><ellipse cx={hw * 0.42} cy={28} rx={hw * 0.42 * Math.abs(Math.sin(t * 40))} ry={6} fill="#333" opacity={0.6} /></svg>
      </div>);
      // rotor wash dust
      out.push(<svg key="wash" width={W} height={H} style={{position: 'absolute', left: 0, top: 0}}>{Array.from({length: 16}).map((_, i) => {const ph = (t * 1.2 + hash(i)) % 1; const dir = i % 2 ? 1 : -1;
        return <ellipse key={i} cx={1000 + dir * (80 + ph * 600)} cy={900 + hash(i + 3) * 80} rx={40 + ph * 70} ry={14 + ph * 20} fill="#c9c0b4" opacity={0.25 * (1 - ph) * k} />;})}</svg>);
    }
    if (p.k === 'karaoke') {
      let sc0 = 0, ts = p.t0; for (const s of p.score) if (t >= s[0]) {sc0 = s[1]; ts = s[0];}
      const shown = Math.round(lerp(0, sc0, ease((t - ts) / 1.0)));
      out.push(<div key="kar" style={{position: 'absolute', left: 372, top: 312, width: 410, height: 296, background: 'linear-gradient(#1b1240,#3b1a6b)', borderRadius: 6, fontFamily: FONT, color: '#fff', textAlign: 'center', paddingTop: 24}}>
        <div style={{fontSize: 44, color: '#ffd23f'}}>{sc0 >= 100 ? 'DOOR UNLOCKED!' : 'SCORE 100 TO OPEN'}</div>
        <div style={{fontSize: 30, marginTop: 8}}>♪ LAVA, LAVA, GO AWAY ♪</div>
        <div style={{margin: '18px auto 0', width: '80%', height: 30, border: '4px solid #fff', borderRadius: 10, overflow: 'hidden'}}><div style={{width: `${shown}%`, height: '100%', background: sc0 >= 100 ? '#3cff7a' : '#ff4fd8'}} /></div>
        <div style={{fontSize: 58, marginTop: 6}}>{shown}/100</div></div>);
    }
  }
  return <>{out}</>;
};

// ---------------------------------------------------------------- text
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

// ---------------------------------------------------------------- HUD
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const HUD: React.FC<{t: number}> = ({t}) => {
  const dead = D.stones.filter((s: any) => t >= s[1] + 0.6).map((s: any) => s[0]);
  const rem = ROOF_T - t;
  const box = {background: 'rgba(16,14,20,0.82)', border: '3px solid #2c2a33', borderRadius: 16, color: '#fff', fontFamily: FONT, boxShadow: '0 5px 0 rgba(0,0,0,0.35)'} as const;
  return (
    <>
      <div style={{position: 'absolute', left: 30, top: 26, ...box, padding: '6px 22px', textAlign: 'center'}}>
        <div style={{fontSize: 22, color: '#cfd3dc'}}>{rem > 0 ? '🚁 HELICOPTER IN' : '🚁 HELICOPTER'}</div>
        <div style={{fontSize: 52, lineHeight: 1, color: rem < 45 && rem > 0 && Math.floor(t * 2) % 2 ? '#ff4d4d' : '#fff'}}>{rem > 0 ? fmt(rem) : 'HERE!'}</div>
      </div>
      <div style={{position: 'absolute', right: 30, top: 26, ...box, padding: '8px 22px', fontSize: 40}}>ALIVE <span style={{color: '#ffd23f'}}>{17 - dead.length}</span>/17</div>
      <div style={{position: 'absolute', left: '50%', top: 22, transform: 'translateX(-50%)', ...box, padding: '5px 12px', display: 'flex', gap: 6, borderRadius: 999}}>
        {D.all.map((c: string) => {const st = D.stones.find((s: any) => s[0] === c); const k = st ? clamp((t - st[1] - 0.4) / 0.6) : 0;
          return <div key={c} style={{position: 'relative', width: 40, height: 40}}>
            <Img src={S2('balls/' + c.toLowerCase() + '.png')} style={{width: 40, height: 40, position: 'absolute'}} />
            {k > 0 && <Img src={S2('balls/' + c.toLowerCase() + '_stone.png')} style={{width: 40, height: 40, position: 'absolute', opacity: k, transform: `scale(${1 + 0.4 * Math.sin(k * Math.PI)})`}} />}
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
    if (e.k === 'floor' && u < e.dur) {
      const y = u < 0.3 ? -150 + 150 * pop(u / 0.3) : u > e.dur - 0.3 ? -150 * ease((u - e.dur + 0.3) / 0.3) : 0;
      out.push(<div key={'f' + e.t} style={{position: 'absolute', left: '50%', top: 92 + y, transform: 'translateX(-50%)'}}>
        <div style={{background: 'repeating-linear-gradient(-45deg,#ffd23f 0 24px,#111 24px 48px)', padding: 7, borderRadius: 14}}>
          <div style={{background: '#111', color: '#ffd23f', fontFamily: FONT, fontSize: 44, padding: '4px 34px', borderRadius: 8, whiteSpace: 'nowrap'}}>{e.txt}</div></div></div>);
    }
    if (e.k === 'banner' && u < e.dur) out.push(<div key={'n' + e.t} style={{position: 'absolute', left: '50%', bottom: 60, transform: `translateX(-50%) scale(${pop(u / 0.3)}) rotate(-1.5deg)`, opacity: fade(e.dur), textAlign: 'center'}}>
      <div style={{background: '#d62828', border: '6px solid #fff', borderRadius: 18, padding: '8px 40px', boxShadow: '0 10px 0 rgba(0,0,0,0.4)', fontFamily: FONT}}>
        <div style={{fontSize: 56, color: '#fff', whiteSpace: 'nowrap'}}>{e.txt}</div><div style={{fontSize: 30, color: '#ffe2e2'}}>{e.sub}</div></div></div>);
    if (e.k === 'big' && u < 1.1) out.push(<div key={'b' + e.t} style={{position: 'absolute', left: '50%', top: '34%', transform: `translate(-50%,-50%) scale(${pop(u / 0.22) * (1 + 0.05 * u)}) rotate(-6deg)`, opacity: u > 0.85 ? 1 - (u - 0.85) / 0.25 : 1}}><Stroke txt={e.txt} size={130} /></div>);
    if (e.k === 'rules' && u < e.dur) {
      const R = ['LAVA TOUCHES YOU = YOU TURN TO STONE', 'THE LAVA RISES FLOOR BY FLOOR', 'HELICOPTER ON THE ROOF · ONLY 8 SEATS'];
      out.push(<div key="rules" style={{position: 'absolute', left: '50%', top: 300, transform: `translateX(-50%) scale(${pop(u / 0.35)}) rotate(1deg)`, opacity: fade(e.dur)}}>
        <div style={{background: '#fff8e1', border: '6px solid #111', borderRadius: 20, padding: '16px 36px', width: 980, boxShadow: '0 12px 0 rgba(0,0,0,0.4)', fontFamily: FONT}}>
          <div style={{fontSize: 52, color: '#d62828', textAlign: 'center'}}>🌋 HOTEL RULES</div>
          {R.map((r, i) => <div key={i} style={{fontSize: 40, color: '#111', opacity: clamp((u - 0.4 - i * 1.0) / 0.3), marginTop: 6}}>{i + 1}. {r}</div>)}
        </div></div>);
    }
    if (e.k === 'seat') {
      const last = [...D.ov].reverse().find((o: any) => o.k === 'seat' && o.t <= t);
      if (last !== e || u > 6) continue;
      out.push(<div key="seat" style={{position: 'absolute', right: 30, top: 100, background: 'rgba(16,14,20,0.85)', border: '3px solid #ffd23f', borderRadius: 16, color: '#fff', fontFamily: FONT, fontSize: 40, padding: '6px 22px', transform: `scale(${1 + 0.15 * (1 - clamp(u / 0.25))})`}}>SEATS <span style={{color: '#ffd23f'}}>{e.n}</span>/8</div>);
    }
    if (e.k === 'hooktext' && u < e.dur) out.push(<div key={'h' + e.t} style={{position: 'absolute', left: 0, right: 0, bottom: 120, textAlign: 'center', transform: `scale(${pop(u / 0.25)})`, opacity: fade(e.dur)}}>
      <div style={{display: 'inline-block'}}><Stroke txt={e.txt} size={100} /></div></div>);
    if (e.k === 'title' && u < e.dur + 99) out.push(<AbsoluteFill key="title" style={{alignItems: 'center', justifyContent: 'center'}}>
      <div style={{transform: `scale(${pop(u / 0.35) * (1 + u * 0.03)})`, textAlign: 'center'}}><Stroke txt="LAVA HOTEL" size={230} sw={16} />
        <div style={{marginTop: 18, display: 'inline-block', background: '#111', color: '#fff', fontFamily: FONT, fontSize: 48, padding: '8px 30px', borderRadius: 999, border: '4px solid #ff8c1a', opacity: clamp((u - 0.4) / 0.3)}}>17 COUNTRIES · 8 SEATS</div></div></AbsoluteFill>);
    if (e.k === 'end') {
      const statues = D.stones.map((x: any) => x[0]);
      out.push(<AbsoluteFill key="end" style={{background: `rgba(10,8,14,${0.6 * clamp(u / 0.3)})`, alignItems: 'center', justifyContent: 'center'}}>
        <div style={{transform: `scale(${pop(u / 0.3)})`, textAlign: 'center'}}>
          <Stroke txt="WHICH STATUE DO WE SAVE" size={88} /><Stroke txt="IN PART 2?" size={112} fill="#fff" />
          <div style={{display: 'flex', gap: 10, justifyContent: 'center', marginTop: 24}}>
            {statues.map((c: string, i: number) => <div key={c} style={{transform: `scale(${pop((u - 0.2 - i * 0.05) / 0.3)})`}}><Ball2 c={c} r={52} t={t} mood="dead" stone={1} seed={i} /></div>)}
          </div>
          <div style={{marginTop: 10, display: 'inline-block', background: '#ffd23f', border: '5px solid #111', borderRadius: 999, padding: '8px 40px', fontFamily: FONT, fontSize: 48}}>💬 COMMENT NOW!</div>
        </div></AbsoluteFill>);
    }
  }
  return <>{out}</>;
};

// ---------------------------------------------------------------- world
const Scroller: React.FC<{bg: string; t: number; speed: number}> = ({bg, t, speed}) => {
  const off = (t * speed) % (2 * W);
  return <>{[0, 1, 2].map((j) => <Img key={j} src={S2('bg/' + bg + '.jpg')} style={{position: 'absolute', left: j * W - off, top: 0, width: W, height: H, transform: j % 2 ? 'scaleX(-1)' : undefined}} />)}</>;
};
const TINT: Record<string, string> = {warm: 'sepia(0.08) saturate(1.05)', red: 'sepia(0.12) hue-rotate(-6deg)', night: 'brightness(0.9)', dusk: 'sepia(0.1) brightness(0.97)', cool: 'saturate(0.97)', party: 'saturate(1.08)', none: ''};

const World: React.FC<{t: number; sc: any; layers: any[]; f: number}> = ({t, sc, layers, f}) => {
  const balls: string[] = D.all;
  const cur = D.lines.filter((l: any) => t >= l.t && t < l.t + l.d && l.si === sc.i);
  const speaking: Record<string, any> = {}; for (const l of cur) speaking[l.who] = l;
  const lead = cur.find((l: any) => l.lead && D.balls[l.who]);
  const leadPos = lead ? ballState(lead.who, t) : null;
  const nearLava = (x: number, y: number) => {let m = 1e9; for (const L of layers) for (const g of L.g) {const d = Math.hypot(g[0] - x, (g[1] - y) * 1.6); if (d < m) m = d;} return m;};
  const anyLava = layers.length > 0;
  const items = balls.map((c) => ({c, s: ballState(c, t)})).filter((o) => o.s.vis && o.s.x > -300 && o.s.x < W + 300).sort((a, b) => a.s.y - b.s.y);
  return (
    <>
      {sc.kind === 'run' ? <Scroller bg={sc.bg} t={t - sc.t0} speed={900} /> : <Img src={S2('bg/' + sc.bg + '.jpg')} style={{position: 'absolute', left: 0, top: 0, width: W, height: H}} />}
      <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>{AMB[sc.bg]?.(t)}</svg>
      <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
        <FX t={t} sc={sc} />
      </svg>
      {anyLava && <LavaLight layers={layers} />}
      {layers.length > 0 && <LavaGL f={f} t={t} flow={layers[0].fv || [0, 0]} />}
      <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
        {layers.map((L, i) => <LavaParticles key={'pp' + i} L={L} />)}
      </svg>
      <Props t={t} sc={sc} />
      {items.map(({c, s}, i) => {
        const b = D.balls[c]; const st = b.stone; const stoneP = st ? clamp((t - st[0] - 0.55 * st[1]) / (0.45 * st[1])) : 0;
        let m = moodAt(c, t);
        if (m === 'auto') m = anyLava && nearLava(s.x, s.y) < 700 ? 'scared' : 'neutral';
        const line = speaking[c];
        const fi = line ? Math.floor((t - line.t) * FPS) : -1; const talk = line && fi >= 0 && fi < line.env.length ? line.env[fi] : 0;
        const look = leadPos && lead.who !== c ? clamp((leadPos.x - s.x) / 300, -1, 1) : (hash(i + Math.floor(t / 3)) - 0.5);
        const blink = ((t + hash(i) * 4) % 3.7) < 0.11;
        const breathe = Math.sin(t * 2.6 + i * 1.3) * 0.025;
        let sx = s.sx * (1 - breathe * 0.6), sy = s.sy * (1 + breathe);
        let dy = -s.air, rot = s.rot, dx = 0;
        if (line) {dy -= talk * 10; sy *= 1 + talk * 0.05;}
        if ((m === 'scared' || m === 'shock') && !line && stoneP === 0) dx += Math.sin(t * 50 + i) * 1.8;
        if (m === 'happy' && !line && s.air === 0) dy -= Math.abs(Math.sin(t * 6 + i)) * 6;
        if (st && t > st[0]) {dx = 0; sx = sy = 1;}
        const R = s.r; const ld = nearLava(s.x, s.y);
        const glow = anyLava ? clamp(1 - ld / 520) : 0;
        const shadowY = s.ground ?? s.y;
        return (
          <div key={c} style={{position: 'absolute', left: s.x - R * 1.5, top: s.y - R * 2.9, width: R * 3, height: R * 3.2}}>
            <div style={{position: 'absolute', left: R * 0.75, top: R * 2.72 + (shadowY - s.y), width: R * 1.5, height: R * 0.3, borderRadius: '50%', background: 'rgba(0,0,0,0.33)', filter: 'blur(3px)', transform: `scale(${1 - clamp(s.air / 300) * 0.5})`}} />
            <div style={{position: 'absolute', left: 0, top: 0, width: R * 3, height: R * 3.2, transform: `translate(${dx}px,${dy}px) rotate(${rot}deg) scale(${sx},${sy})`, transformOrigin: '50% 90%',
              filter: glow > 0.05 ? `drop-shadow(0 ${R * 0.15}px ${R * 0.3}px rgba(255,120,20,${0.8 * glow}))` : undefined}}>
              <Ball2 c={c} r={R} t={t} mood={(MOODMAP[m] || 'neutral') as Mood} talk={talk} look={look} blink={blink} stone={stoneP} seed={i} />
              {st && <Coat c={c} r={R} t={t} ts={st[0]} slow={st[1]} />}
              {glow > 0.1 && stoneP < 0.5 && <div style={{position: 'absolute', left: R * 0.45, top: R * 0.85, width: R * 2.1, height: R * 2.1, borderRadius: '50%', background: `radial-gradient(circle at 50% 95%, rgba(255,150,40,${0.45 * glow}), transparent 60%)`, mixBlendMode: 'screen'}} />}
            </div>
          </div>
        );
      })}
    </>
  );
};

// ---------------------------------------------------------------- main
export const LavaHotel3: React.FC = () => {
  const f = useCurrentFrame();
  const ok = useLava();
  const ok2 = useLavaGL();
  const t = f / FPS;
  if (!ok || !ok2 || !LAVA) return null;
  const hm = hookMap(t);
  const inHook = !!hm;
  const tS = hm ? hm.tS : t;
  const titleShot = hm && hm.tS < 0;
  const sc = titleShot ? D.scenes.find((s: any) => s.id === 'hook') : sceneAt(tS);
  const fS = Math.max(0, Math.min(LAVA.length - 1, Math.round(tS * FPS)));
  const layers: any[] = (LAVA[fS] || []).filter((L: any) => L.si === sc.i);
  let {cx, cy, s} = camAt(tS);
  if (hm && !titleShot) {s *= 1.12 + 0.05 * (t - hm.seg[0]);}
  // shake
  const sh = D.ov.filter((o: any) => o.k === 'shake' && tS >= o.t && tS < o.t + o.dur);
  const stoneShake = D.stones.some((x: any) => tS > x[1] + 0.2 && tS < x[1] + 0.6);
  const amp = (sh.length ? sh[0].amp : 0) + (stoneShake ? 7 : 0);
  const shx = amp ? Math.sin(tS * 90) * amp : 0, shy = amp ? Math.cos(tS * 77) * amp * 0.7 : 0;
  // transitions
  const st = tS - sc.t0; const tin = clamp(st / 0.35); const tout = sc.t1 ? clamp((sc.t1 - tS) / 0.3) : 1;
  let trX = 0, trBlur = 0;
  if (!inHook && (sc.trans === 'whip' || sc.trans === 'run')) {trX = (1 - eout(tin)) * 560; trBlur = (1 - tin) * 16;}
  const nx = D.scenes[D.scenes.indexOf(sc) + 1];
  if (!inHook && nx && (nx.trans === 'whip' || nx.trans === 'run')) {trX -= (1 - tout) * 560; trBlur += (1 - tout) * 16;}
  const flash = (!inHook && sc.trans === 'flash' ? 1 - tin : 0) + (hm ? 1 - clamp((t - hm.seg[0]) / 0.18) : 0);
  const fadeIn = sc.trans === 'fade' ? 1 - tin : 0;
  const world = `translate(${W / 2 - cx * s + shx + trX}px, ${H / 2 - cy * s + shy}px) scale(${s})`;
  // dramatic vignette around deaths
  const dying = D.stones.find((x: any) => tS > x[1] - 0.5 && tS < x[1] + 1.6);
  const vign = dying ? Math.sin(clamp((tS - dying[1] + 0.5) / 2.1) * Math.PI) : 0;
  // speech
  const lines = D.lines.filter((l: any) => t >= l.t && t < l.t + l.d + 0.15);
  const narr = lines.find((l: any) => l.who === 'NARR');
  const pilot = lines.find((l: any) => l.who === 'PILOT');
  const speech = inHook ? [] : lines.filter((l: any) => l.lead && D.balls[l.who] && l.si === sc.i).slice(0, 1);

  return (
    <AbsoluteFill style={{background: '#000', overflow: 'hidden', fontFamily: FONT}}>
      <AbsoluteFill style={{transform: world, transformOrigin: '0 0', filter: `${TINT[sc.tint] || ''} ${trBlur > 0.5 ? `blur(${trBlur}px)` : ''} ${inHook && !titleShot ? 'saturate(1.15) contrast(1.06)' : ''}`}}>
        {titleShot ? <>
          <Img src={S2('bg/exterior.jpg')} style={{position: 'absolute', width: W, height: H, transform: `scale(${1.05 + 0.04 * (t - 6.6)})`}} />
          <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0}}><Erupt t={t} x={0.62 * W} y={0.2 * H} s={1.2} /></svg>
        </> : <World t={tS} sc={sc} layers={layers} f={fS} />}
      </AbsoluteFill>
      {vign > 0 && <AbsoluteFill style={{background: `radial-gradient(ellipse at center, transparent 45%, rgba(0,0,0,${0.55 * vign}) 100%)`, pointerEvents: 'none'}} />}
      {inHook && !titleShot && <><div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 70, background: '#000'}} /><div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 70, background: '#000'}} /></>}
      {speech.map((l: any) => {const p = ballState(l.who, tS); const sx = (p.x - cx) * s + W / 2 + trX, sy = (p.y - p.r * 2.25 - p.air - cy) * s + H / 2; return <Bubble key={l.t} x={sx} y={sy} line={l} t={t} />;})}
      {narr && <div style={{position: 'absolute', left: 200, right: 200, top: inHook ? 90 : 150, textAlign: 'center'}}>
        <div style={{display: 'inline-block', background: 'rgba(15,12,10,0.86)', border: '4px solid #ffb347', borderRadius: 20, padding: '14px 30px', color: '#fff', fontFamily: FONT, fontSize: 42, lineHeight: 1.15}}>{narr.txt.toUpperCase()}</div></div>}
      {pilot && <div style={{position: 'absolute', right: 40, top: 190, width: 620, transform: `scale(${pop((t - pilot.t) * 5)})`, transformOrigin: '100% 0'}}>
        <div style={{background: '#1f2a36', border: '5px solid #ffd23f', borderRadius: 22, padding: '12px 22px', color: '#fff', boxShadow: '0 8px 0 rgba(0,0,0,0.4)', fontFamily: FONT}}>
          <div style={{fontSize: 28, color: '#ffd23f'}}>📻 RESCUE PILOT</div><div style={{fontSize: 38, lineHeight: 1.12}}>{pilot.txt.toUpperCase()}</div></div></div>}
      {!inHook && sc.kind !== 'end' && <HUD t={t} />}
      <Overlays t={t} inHook={inHook} />
      {flash > 0 && <AbsoluteFill style={{background: '#fff', opacity: clamp(flash)}} />}
      {fadeIn > 0 && <AbsoluteFill style={{background: '#000', opacity: fadeIn}} />}
    </AbsoluteFill>
  );
};
