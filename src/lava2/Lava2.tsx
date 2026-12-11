import React from 'react';
import {AbsoluteFill, Img, OffthreadVideo, Sequence, staticFile, useCurrentFrame, Easing} from 'remotion';
import '@fontsource/lilita-one';
import TL from './timeline2.json';
import {Ball2, moodOf, Mood} from './Ball2';

const D: any = TL;
export const LAVA2_FRAMES: number = D.frames;
const W = 1920, H = 1080;
const FONT = '"Lilita One", sans-serif';
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (v: number) => Easing.inOut(Easing.cubic)(clamp(v));
const eout = (v: number) => Easing.out(Easing.cubic)(clamp(v));
const pop = (v: number) => Easing.out(Easing.back(2.0))(clamp(v));
const hash = (n: number) => {const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x);};
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const S2 = (p: string) => staticFile('lava2/' + p);
const HAS3D = false;

const sceneAt = (t: number) => {const S = D.scenes; for (let i = S.length - 1; i >= 0; i--) if (t >= S[i].t0) return S[i]; return S[0];};
const sceneEvents = (sc: any) => D.events.filter((e: any) => e.si === sc.i);
const linesOf = (sc: any) => D.lines.filter((l: any) => l.si === sc.i);
const stoneOf = (c: string) => D.stones.find((s: any) => s[0] === c);
const ROOF_T: number = D.scenes.find((s: any) => s.id === 'roof').t0;

// ---------- lava level ----------
const lavaAt = (sc: any, t: number) => {
  const ks = D.lava.filter((k: any) => k[2] === sc.i);
  let lv = 0;
  for (let i = 0; i < ks.length; i++) {
    const [tk, v] = ks[i];
    if (t < tk) break;
    const prev = i > 0 ? ks[i - 1][1] : 0;
    lv = prev + (v - prev) * ease((t - tk) / 1.8);
  }
  return lv;
};
const lavaFront = (sc: any, lv: number) => {
  const L = sc.cfg?.lava; if (!L) return -1;
  if (L.kind === 'left' || L.kind === 'tub') return (L.x0 + lv * 0.56) * W;
  if (L.kind === 'elev') return L.x0 * W; // spreads both ways
  return -1;
};

// ---------- people layout ----------
type P = {x: number; y: number; r: number; row: number; rot: number; sx: number; sy: number; hide?: boolean; sink?: number; on?: string};
const RF = 78, RB = 64;
const spot = (sc: any, name: string): [number, number] | null => {const s = sc.cfg?.spots?.[name]; return s ? [s[0] * W, s[1] * H] : null;};

const layout = (sc: any, t: number): Record<string, P> => {
  const cfg = sc.cfg || {};
  const out: Record<string, P> = {};
  const cast: string[] = sc.cast || [];
  if (!cast.length) return out;
  const lv = lavaAt(sc, t);
  const fr = lavaFront(sc, lv);
  const victims: string[] = sc.victims || [];
  const lines = linesOf(sc);
  const evs = sceneEvents(sc);
  if (sc.kind === 'room' || sc.kind === 'elevator') {
    const front = cfg.front, back = cfg.back;
    const others = cast.filter((c) => !victims.includes(c));
    const nF = Math.min(others.length, Math.ceil((others.length + victims.length) * 0.56) - victims.length);
    const fr2 = others.slice(0, Math.max(0, nF)), bk = others.slice(Math.max(0, nF));
    let L = front[1] * W;
    const L2 = cfg.lava?.kind === 'elev' ? -1 : fr;
    if (L2 > 0) L = Math.max(L, L2 + 90);
    const vSlots = victims.length;
    const x0 = Math.max(L, front[1] * W + 40 + vSlots * 175), x1 = front[2] * W;
    fr2.forEach((c, i) => {const k = fr2.length === 1 ? 0.5 : i / (fr2.length - 1); out[c] = {x: lerp(x0, x1, k), y: front[0] * H, r: RF, row: 1, rot: 0, sx: 1, sy: 1};});
    const bx0 = Math.max(back[1] * W, L2 > 0 ? L2 + 120 : 0), bx1 = back[2] * W;
    bk.forEach((c, i) => {const k = bk.length === 1 ? 0.5 : i / (bk.length - 1); out[c] = {x: lerp(Math.min(bx0, bx1 - 50), bx1, k), y: back[0] * H, r: RB, row: 0, rot: 0, sx: 1, sy: 1};});
    victims.forEach((c, i) => {out[c] = {x: front[1] * W + 40 + i * 175, y: front[0] * H, r: RF, row: 1, rot: 0, sx: 1, sy: 1};});
    if (cfg.lava?.kind === 'elev') { // spread both directions from elevator, push people away from x0
      const half = lv * 0.5 * W;
      for (const c of Object.keys(out)) {
        if (victims.includes(c)) continue;
        const p = out[c]; const d = p.x - cfg.lava.x0 * W;
        if (Math.abs(d) < half + 80) p.x = cfg.lava.x0 * W + Math.sign(d || 1) * (half + 80 + Math.abs(d) * 0.2);
      }
    }
    // walking to spots
    for (const l of lines) {
      if (!l.to || t < l.t) continue;
      const sp = spot(sc, l.to); if (!sp || !out[l.who]) continue;
      if (!['walk', 'lean', 'jump', 'sleep', 'point'].includes(l.a) && !victims.includes(l.who) && l.a !== 'walk') continue;
      if (l.a === 'point' || l.a === 'lean' && !victims.includes(l.who)) continue;
      const k = ease((t - l.t) / 1.1);
      const p = out[l.who]; const tx = sp[0], ty = Math.min(sp[1], (cfg.front?.[0] || 0.93) * H);
      p.x = lerp(p.x, tx, k); p.y = lerp(p.y, ty, k); if (ty < (cfg.front?.[0] || 1) * H - 20) {p.r = lerp(p.r, RB, k); p.row = 0;}
    }
    // sleeping (spain on lounger)
    for (const l of lines) if (l.a === 'sleep' && t >= l.t && out[l.who]) {const sp = spot(sc, 'LOUNGER'); if (sp) {const k = ease((t - l.t) / 1.0); const p = out[l.who]; p.x = lerp(p.x, sp[0], k); p.y = lerp(p.y, sp[1], k); p.rot = -78 * k; p.r = lerp(p.r, RB, k); p.row = 0;}}
    // australia surfing the flamingo
    const surf = evs.find((e: any) => e.k === 'prop' && e.name === 'flamingo');
    if (surf && t >= surf.t && out['AU']) {const u = clamp((t - surf.t) / 4.5); const p = out['AU']; p.x = lerp(0.30 * W, 0.76 * W, ease(u)); p.y = 0.705 * H; p.r = 46; p.row = 0; p.on = 'flamingo';
      if (u >= 1) {const k = ease((t - surf.t - 4.5) / 0.8); p.x = lerp(0.76 * W, 0.83 * W, k); p.y = lerp(0.705 * H, 0.875 * H, k); p.on = k < 0.5 ? 'flamingo' : undefined;}}
    // portugal into the chute
    const ch = evs.find((e: any) => e.k === 'prop' && e.name === 'chute');
    if (ch && t >= ch.t - 0.8 && out['PT']) {const k = ease((t - ch.t + 0.8) / 0.8); const sp = spot(sc, 'CHUTE')!; const p = out['PT']; p.x = lerp(p.x, sp[0], k); p.y = lerp(p.y, sp[1], k) - Math.sin(k * Math.PI) * 120; if (t > ch.t) p.hide = true;}
    // boarding the helicopter
    for (const e of evs.filter((e: any) => e.k === 'board')) {
      e.who.forEach((c: string, i: number) => {if (!out[c]) return; const k = ease((t - e.t - i * 0.18) / 0.7); if (k <= 0) return; const p = out[c];
        p.x = lerp(p.x, 0.545 * W, k); p.y = lerp(p.y, 0.73 * H, k) - Math.sin(k * Math.PI) * 140; p.sx = p.sy = 1 - 0.5 * k; if (k >= 1) p.hide = true;});
    }
    // victims sink when the lava reaches them
    for (const c of victims) {
      const p = out[c]; if (!p) continue;
      const st = stoneOf(c);
      let inL = 0;
      if (fr > 0 && p.x < fr - 10) inL = clamp((fr - p.x) / 160);
      if (cfg.lava?.kind === 'elev' && lv > 0.3) inL = clamp((lv - 0.3) * 2);
      if (cfg.lava?.kind === 'burst') inL = clamp((t - (D.lava.find((k: any) => k[2] === sc.i && k[1] > 0)?.[0] ?? 1e9)) / 0.6);
      p.sink = st && t > st[2] ? 0.22 : Math.min(inL, 0.35);
    }
    // everybody runs out to the right at the end of a room scene
    const outT = sc.t1 - 1.1;
    if (t > outT && sc.kind === 'room' && sc.id !== 'roof') {
      const k = eout((t - outT) / 1.0);
      for (const c of Object.keys(out)) {if (victims.includes(c)) continue; out[c].x += k * (W * 1.1 - out[c].x + hash(c.charCodeAt(0)) * 200);}
    }
  }
  for (const c of Object.keys(out)) {const p = out[c]; if (sc.kind === 'room' && !(t > sc.t1 - 1.1)) p.x = clamp(p.x, p.r * 1.1, W - p.r * 1.1);}
  if (sc.kind === 'climb') {
    const path: number[][] = cfg.path.map((p: number[]) => [p[0] * W, p[1] * H]);
    const segL = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i][0], p[1] - path[i][1]));
    const total = segL.reduce((a, b) => a + b, 0);
    const at = (d: number) => {d = clamp(d, 0, total); for (let i = 0; i < segL.length; i++) {if (d <= segL[i]) {const k = d / segL[i]; return [lerp(path[i][0], path[i + 1][0], k), lerp(path[i][1], path[i + 1][1], k)];} d -= segL[i];} return path[path.length - 1];};
    const opened = evs.find((e: any) => e.k === 'prop' && e.name === 'roofdoor' && e.st === 'open');
    const dur = sc.t1 - sc.t0;
    cast.forEach((c, i) => {
      const lead = total * clamp((t - sc.t0) / (dur * 0.78)) ;
      let d = Math.min(lead, total - 20) - i * 95;
      if (opened && t > opened.t) d += (t - opened.t) * 420;
      const [x, y] = at(Math.max(0, d));
      out[c] = {x, y, r: 62, row: 1, rot: 0, sx: 1, sy: 1, hide: d > total + 10};
    });
  }
  if (sc.kind === 'run' || sc.kind === 'cart') {
    const fy = (cfg.floor || 0.88) * H;
    const board = evs.find((e: any) => e.k === 'cart');
    cast.forEach((c, i) => {
      const n = cast.length; const k = i / Math.max(1, n - 1);
      let x = lerp(0.30 * W, 0.96 * W, k) + Math.sin(t * 1.3 + i) * 14;
      let y = fy - (i % 2) * 36; let r = i % 2 ? 62 : 70;
      const ent = clamp((t - sc.t0 - 0.2 - (n - i) * 0.03) / 0.9); x = lerp(-150, x, eout(ent));
      if (sc.kind === 'cart' && board && t > board.t) {
        const kb = ease((t - board.t - i * 0.03) / 0.6);
        const row = i % 2; const col = Math.floor(i / 2); const cols = Math.ceil(n / 2);
        const cx = 0.56 * W + (col - (cols - 1) / 2) * 92 + row * 40; const cy = 0.645 * H - row * 34;
        x = lerp(x, cx, kb); y = lerp(y, cy, kb) - Math.sin(kb * Math.PI) * 120; r = lerp(r, 52, kb);
      }
      out[c] = {x, y, r, row: i % 2 ? 0 : 1, rot: 0, sx: 1, sy: 1};
    });
  }
  return out;
};

// ---------- small FX helpers ----------
const Particles: React.FC<{n: number; t: number; x: number; y: number; w: number; h: number; color: string; up?: boolean; size?: number; speed?: number; seed?: number}> =
  ({n, t, x, y, w, h, color, up = true, size = 5, speed = 0.4, seed = 1}) => (
    <>{Array.from({length: n}).map((_, i) => {
      const ph = (t * speed * (0.6 + hash(i + seed) * 0.8) + hash(i * 3 + seed)) % 1;
      const px = x + hash(i * 7 + seed) * w + Math.sin(t * 2 + i) * 12;
      const py = up ? y + h - ph * h : y + ph * h;
      return <circle key={i} cx={px} cy={py} r={size * (0.5 + hash(i + 9 + seed))} fill={color} opacity={Math.sin(ph * Math.PI) * 0.9} />;
    })}</>
  );

const Smoke: React.FC<{t: number; x: number; y: number; s?: number; dark?: boolean}> = ({t, x, y, s = 1, dark = true}) => (
  <>{Array.from({length: 9}).map((_, i) => {
    const ph = (t * 0.12 + i / 9) % 1;
    return <circle key={i} cx={x + Math.sin(i * 1.7 + t * 0.4) * 30 * s + ph * 60 * s} cy={y - ph * 260 * s} r={(30 + ph * 90) * s}
      fill={dark ? '#3a3433' : '#e8e4e0'} opacity={(1 - ph) * (dark ? 0.35 : 0.28)} />;
  })}</>
);

const Steam: React.FC<{t: number; x: number; y: number; s?: number}> = ({t, x, y, s = 1}) => (
  <>{Array.from({length: 6}).map((_, i) => {
    const ph = (t * 0.25 + i / 6) % 1;
    return <ellipse key={i} cx={x + Math.sin(t * 1.5 + i) * 18 * s} cy={y - ph * 170 * s} rx={(18 + ph * 40) * s} ry={(14 + ph * 30) * s} fill="#fff" opacity={(1 - ph) * 0.35} />;
  })}</>
);

const Eruption: React.FC<{t: number; x: number; y: number; s: number}> = ({t, x, y, s}) => {
  const burst = (Math.sin(t * 0.9) + 1) / 2;
  return (
    <g>
      <circle cx={x} cy={y} r={70 * s * (0.8 + burst * 0.5)} fill="url(#erGlow)" opacity={0.75} />
      {Array.from({length: 16}).map((_, i) => {
        const per = 1.6 + hash(i) * 1.6; const ph = ((t + hash(i + 3) * per) % per) / per;
        const ang = -Math.PI / 2 + (hash(i + 7) - 0.5) * 1.6; const v = (260 + hash(i + 11) * 260) * s;
        const px = x + Math.cos(ang) * v * ph; const py = y + Math.sin(ang) * v * ph + 0.5 * 900 * s * ph * ph;
        return <g key={i} opacity={1 - ph * 0.6}>
          <circle cx={px} cy={py} r={(7 + hash(i + 5) * 8) * s} fill="#2b1a14" stroke="#ff8c1a" strokeWidth={3 * s} />
          <circle cx={px - Math.cos(ang) * 10 * s} cy={py - Math.sin(ang) * 10 * s + 6 * s} r={4 * s} fill="#ffcf5a" opacity={0.7} />
        </g>;
      })}
      {Array.from({length: 18}).map((_, i) => {
        const ph = (t * 0.7 + hash(i + 21)) % 1; const ang = -Math.PI / 2 + (hash(i + 22) - 0.5) * 0.9;
        return <circle key={'f' + i} cx={x + Math.cos(ang) * 140 * s * ph} cy={y + Math.sin(ang) * 200 * s * ph} r={(10 - ph * 8) * s} fill="#ffd25a" opacity={1 - ph} />;
      })}
      <Smoke t={t} x={x} y={y - 30 * s} s={1.4 * s} />
    </g>
  );
};

const Sparkle: React.FC<{t: number; x: number; y: number}> = ({t, x, y}) => (
  <>{Array.from({length: 6}).map((_, i) => {
    const ph = (t * 0.8 + hash(i + x) ) % 1; const px = x + (hash(i * 3 + x) - 0.5) * 160, py = y + (hash(i * 5 + y) - 0.3) * 110;
    const sz = 10 * Math.sin(ph * Math.PI);
    return <path key={i} d={`M${px} ${py - sz} L${px + sz * 0.25} ${py} L${px} ${py + sz} L${px - sz * 0.25} ${py} Z M${px - sz} ${py} L${px} ${py - sz * 0.25} L${px + sz} ${py} L${px} ${py + sz * 0.25} Z`} fill="#fff8d0" opacity={0.9} />;
  })}</>
);

// chocolate fountain: drip curtains on each tier edge + sheen
const Choco: React.FC<{t: number; x: number; y0: number; y1: number}> = ({t, x, y0, y1}) => {
  const X = x * W, top = y0 * H, bot = y1 * H;
  const tiers = [0, 1, 2, 3].map((i) => ({y: lerp(top, bot, i / 3) + 12, w: 30 + i * 26}));
  return (
    <g>
      {tiers.map((tr, i) => <g key={i}>
        {Array.from({length: 7 + i * 2}).map((_, j) => {
          const n = 7 + i * 2; const u = j / (n - 1); const px = X + (u - 0.5) * 2 * tr.w; const len = 16 + 10 * Math.sin(t * 3 + j * 1.3 + i);
          const ph = (t * 1.1 + hash(j + i * 10)) % 1;
          return <g key={j}><path d={`M${px} ${tr.y} q2 ${len * 0.5} 0 ${len}`} stroke="#4f2711" strokeWidth={6} strokeLinecap="round" fill="none" opacity={0.85} />
            <circle cx={px} cy={tr.y + len + ph * 22} r={3.5} fill="#5d2f15" opacity={1 - ph} /></g>;
        })}
        <path d={`M${X - tr.w} ${tr.y} Q${X} ${tr.y + 8} ${X + tr.w} ${tr.y}`} stroke="#c98b5a" strokeWidth={3} fill="none" opacity={0.35 + 0.3 * Math.sin(t * 4 + i)} />
      </g>)}
      <path d={`M${X} ${top - 40} L${X} ${top + 6}`} stroke="#5a2d14" strokeWidth={9} strokeDasharray="12 7" strokeDashoffset={-t * 70} strokeLinecap="round" opacity={0.9} />
    </g>
  );
};

// ---------- LAVA ----------
const LavaSurface: React.FC<{d: string; t: number; glow?: boolean}> = ({d, t, glow = true}) => (
  <g>
    <path d={d} fill="url(#lavaP1)" />
    <path d={d} fill="url(#lavaP2)" opacity={0.45} style={{mixBlendMode: 'screen'}} />
    <path d={d} fill="url(#lavaShade)" />
    {glow && <path d={d} fill="none" stroke="#ffd36b" strokeWidth={9} opacity={0.85} style={{filter: 'blur(3px)'}} />}
    <path d={d} fill="none" stroke="#5a1406" strokeWidth={4} />
  </g>
);

const Lava: React.FC<{sc: any; t: number; lv: number}> = ({sc, t, lv}) => {
  const L = sc.cfg?.lava; if (!L || lv <= 0.002) return null;
  const top = Math.min(sc.cfg.back?.[0] ?? 0.85, sc.cfg.front?.[0] ?? 0.9) - 0.05;
  const els: React.ReactNode[] = [];
  if (L.kind === 'left' || L.kind === 'tub') {
    const fx = lavaFront(sc, lv); const yt = top * H;
    const pts: string[] = [];
    for (let x = -40; x <= fx; x += 40) pts.push(`${x},${yt + Math.sin(x * 0.02 + t * 2.3) * 7 + (x / W) * 6}`);
    const edge: string[] = [];
    for (let y = yt; y <= H + 40; y += 24) edge.push(`${fx + Math.sin(y * 0.04 + t * 3) * 16 + (y - yt) * 0.32},${y}`);
    const d = `M-40 ${H + 40} L${pts.join(' L')} L${edge.join(' L')} L-40 ${H + 40} Z`;
    els.push(<LavaSurface key="s" d={d} t={t} />);
    // rolling wave at the front
    const wh = (H + 40 - yt) * 1.35;
    els.push(<image key="w" href={S2('spr/lavawave.png')} x={fx - wh * 1.55 + 120} y={H + 40 - wh} width={wh * 1.75} height={wh} preserveAspectRatio="xMaxYMax meet"
      transform={`translate(0,${Math.sin(t * 3) * 6})`} opacity={clamp(lv * 6)} />);
    if (L.kind === 'tub') els.push(<ellipse key="tub" cx={0.215 * W} cy={0.53 * H} rx={0.15 * W} ry={0.045 * H} fill="url(#lavaP1)" opacity={clamp(lv * 3)} />);
  }
  if (L.kind === 'burst') {
    const cx = L.x * W, cy = L.y * H; const rr = lv * 0.11 * W, ry = rr * 0.30;
    const pts: string[] = [];
    for (let a = 0; a < Math.PI * 2; a += 0.2) {const k = 1 + Math.sin(a * 5 + t * 3) * 0.06; pts.push(`${cx + Math.cos(a) * rr * k},${cy + Math.sin(a) * ry * k}`);}
    els.push(<g key="cr" stroke="#2a120a" strokeWidth={6} opacity={clamp(lv * 4)}>{Array.from({length: 9}).map((_, i) => {const a = i / 9 * Math.PI * 2; return <path key={i} d={`M${cx} ${cy} L${cx + Math.cos(a) * rr * 1.5} ${cy + Math.sin(a) * ry * 1.5}`} />;})}</g>);
    els.push(<LavaSurface key="s" d={`M${pts.join(' L')} Z`} t={t} />);
  }
  if (L.kind === 'elev') {
    const cx = L.x0 * W, yt = (top + 0.02) * H; const half = lv * 0.5 * W;
    els.push(<rect key="eg" x={0.63 * W} y={0.25 * H} width={0.17 * W} height={0.55 * H} fill="url(#lavaP1)" opacity={clamp(lv * 3)} />);
    const d = `M${cx - half} ${H + 40} L${cx - half + 30} ${yt} Q${cx} ${yt - 14 + Math.sin(t * 3) * 5} ${cx + half - 30} ${yt} L${cx + half} ${H + 40} Z`;
    els.push(<LavaSurface key="s" d={d} t={t} />);
  }
  if (L.kind === 'rise') {
    const yt = (1.04 - lv * 0.48) * H;
    const pts: string[] = [];
    for (let x = -40; x <= W + 40; x += 40) pts.push(`${x},${yt + Math.sin(x * 0.015 + t * 2) * 10}`);
    els.push(<LavaSurface key="s" d={`M-40 ${H + 40} L${pts.join(' L')} L${W + 40} ${H + 40} Z`} t={t} />);
  }
  return (
    <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
      {els}
      <Particles n={22} t={t} x={0} y={top * H - 260} w={Math.max(200, lavaFront(sc, lv) > 0 ? lavaFront(sc, lv) : W)} h={320} color="#ffb347" size={4} speed={0.5} seed={sc.i} />
    </svg>
  );
};

// ---------- background animations ----------
const BgFX: React.FC<{sc: any; t: number}> = ({sc, t}) => {
  const anims: any[] = sc.cfg?.anims || [];
  const evs = sceneEvents(sc);
  const els: React.ReactNode[] = [];
  anims.forEach((a, i) => {
    const [k] = a;
    if (k === 'smoke') els.push(<Smoke key={i} t={t} x={a[1] * W} y={a[2] * H} s={a[3]} dark={false} />);
    if (k === 'glow') els.push(<circle key={i} cx={a[1] * W} cy={a[2] * H} r={a[3] * W * (1 + 0.25 * Math.sin(t * 2.2))} fill="url(#erGlow)" opacity={0.8} />);
    if (k === 'sparkle') els.push(<Sparkle key={i} t={t} x={a[1] * W} y={a[2] * H} />);
    if (k === 'erupt') els.push(<Eruption key={i} t={t} x={a[1] * W} y={a[2] * H} s={a[3]} />);
    if (k === 'choco') els.push(<Choco key={i} t={t} x={a[1]} y0={a[2]} y1={a[3]} />);
    if (k === 'steam') els.push(<Steam key={i} t={t + i} x={a[1] * W} y={a[2] * H} />);
    if (k === 'flame') els.push(<g key={i}>{[0, 1, 2].map((j) => <ellipse key={j} cx={a[1] * W + (j - 1) * 14} cy={a[2] * H - 10 - Math.abs(Math.sin(t * 12 + j)) * 8} rx={9} ry={18 + Math.sin(t * 15 + j) * 5} fill={j === 1 ? '#ffe066' : '#ff7a1a'} opacity={0.85} />)}</g>);
    if (k === 'redlight') els.push(<circle key={i} cx={a[1] * W} cy={a[2] * H} r={260} fill="url(#redG)" opacity={0.45 + 0.4 * Math.max(0, Math.sin(t * 5))} />);
    if (k === 'alarm') els.push(<circle key={i} cx={a[1] * W} cy={a[2] * H} r={200} fill="url(#redG)" opacity={Math.floor(t * 2) % 2 ? 0.7 : 0.15} />);
    if (k === 'disco') els.push(<g key={i}>{Array.from({length: 26}).map((_, j) => {const ang = j / 26 * Math.PI * 2 + t * 0.6; const rr = 200 + hash(j) * 700; return <circle key={j} cx={a[1] * W + Math.cos(ang) * rr} cy={a[2] * H + 150 + Math.sin(ang) * rr * 0.45} r={6 + hash(j + 3) * 6} fill={['#ff6bd6', '#6bf0ff', '#fff36b', '#ffffff'][j % 4]} opacity={0.55} />;})}<Sparkle t={t} x={a[1] * W} y={a[2] * H} /></g>);
    if (k === 'spots') els.push(<g key={i} style={{mixBlendMode: 'screen'}}>{[0.18, 0.33, 0.66, 0.84].map((x, j) => {const ang = Math.sin(t * 0.8 + j * 1.7) * 25; return <path key={j} d={`M${x * W} ${0.08 * H} L${x * W - 140} ${0.95 * H} L${x * W + 140} ${0.95 * H} Z`} transform={`rotate(${ang} ${x * W} ${0.08 * H})`} fill={['#ff4fd8', '#4ff0ff', '#fff04f', '#8f6bff'][j]} opacity={0.13} />;})}</g>);
    if (k === 'signb') els.push(<g key={i} transform={`translate(${a[1] * W},${a[2] * H})`}><rect x={-6} y={-38} width={74} height={70} rx={8} fill="#0e7a3a" stroke="#111" strokeWidth={5} /><rect x={-6} y={-38} width={74} height={70} rx={8} fill="#7dffb0" opacity={0.18 + 0.1 * Math.sin(t * 6)} />
      <text x={31} y={22} fontSize={58} fontFamily="Lilita One" fill="#e8fff0" textAnchor="middle">B</text></g>);
    if (k === 'slots') els.push(<g key={i}>{Array.from({length: 14}).map((_, j) => <circle key={j} cx={(a[1] + (a[2] - a[1]) * j / 13) * W} cy={a[3] * H - 260} r={6} fill={['#ffef5a', '#ff5a8a', '#5affd2'][(j + Math.floor(t * 6)) % 3]} opacity={0.9} />)}</g>);
    if (k === 'water') els.push(<g key={i} opacity={0.5}>{Array.from({length: 12}).map((_, j) => {const y = (a[2] + (a[4] - a[2]) * (j / 12)) * H; const x = (a[1] + hash(j) * (a[3] - a[1])) * W + Math.sin(t * 1.4 + j) * 30; return <path key={j} d={`M${x - 40} ${y} Q${x} ${y - 6} ${x + 40} ${y}`} stroke="#ffffff" strokeWidth={3} fill="none" />;})}</g>);
    if (k === 'exitlights') els.push(<g key={i}>{[[0.115, 0.07], [0.115, 0.38], [0.115, 0.68], [0.88, 0.07], [0.88, 0.38], [0.88, 0.68]].map(([x, y], j) => <circle key={j} cx={x * W} cy={y * H} r={60} fill="url(#greenG)" opacity={0.4 + 0.3 * Math.sin(t * 3 + j)} />)}</g>);
    if (k === 'sconce') els.push(<circle key={i} cx={a[1] * W} cy={a[2] * H} r={110} fill="url(#warmG)" opacity={0.5 + 0.15 * Math.sin(t * 7 + i)} />);
    if (k === 'tub') {const boil = evs.some((e: any) => e.k === 'prop' && e.name === 'tub' && t >= e.t) ? 1 : 0.35;
      els.push(<g key={i}>{Array.from({length: Math.round(20 * boil) + 6}).map((_, j) => {const ph = (t * (0.8 + boil) + hash(j)) % 1; const x = (a[1] + 0.03 + hash(j + 4) * (a[3] - a[1] - 0.06)) * W; const y = (a[2] + 0.02 + hash(j + 8) * (a[4] - a[2] - 0.03)) * H;
        return <circle key={j} cx={x} cy={y - ph * 14} r={4 + ph * 12 * boil} fill="none" stroke="#e8fbff" strokeWidth={3} opacity={1 - ph} />;})}</g>);}
    if (k === 'candles') els.push(<g key={i}>{[[0.065, 0.30], [0.25, 0.08], [0.43, 0.43], [0.59, 0.42], [0.1, 0.62]].map(([x, y], j) => <circle key={j} cx={x * W} cy={y * H} r={45} fill="url(#warmG)" opacity={0.5 + 0.25 * Math.sin(t * 9 + j * 2)} />)}</g>);
  });
  return (
    <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>{els}</svg>
  );
};

// ---------- props ----------
const Props: React.FC<{sc: any; t: number; pos: Record<string, P>}> = ({sc, t, pos}) => {
  const evs = sceneEvents(sc).filter((e: any) => e.k === 'prop' || e.k === 'heli' || e.k === 'elev' || e.k === 'seats');
  const last = (name: string) => {let r: any = null; for (const e of evs) if (e.name === name && t >= e.t) r = e; return r;};
  const els: React.ReactNode[] = [];
  const props: string[] = sc.cfg?.props || [];
  if (props.includes('weights')) {
    const p = last('weights'); const k = p ? ease((t - p.t) / 0.7) : 0;
    els.push(<Img key="wt" src={S2('spr/weights.png')} style={{position: 'absolute', left: 0.845 * W + k * 260, top: 0.60 * H + k * 40, width: 0.12 * W, transform: `rotate(${k * 25}deg)`, opacity: 1 - k * 0.3}} />);
  }
  if (props.includes('roulette')) {
    const p = evs.find((e: any) => e.name === 'roulette' && e.st === 'spin'); const r = last('roulette');
    if (p && t >= p.t && t < p.t + 7) {
      const u = t - p.t; const ang = 1400 * (1 - Math.exp(-u * 0.55)); const s = pop(u * 3) * (u > 6.5 ? 1 - (u - 6.5) * 2 : 1);
      els.push(<div key="rl" style={{position: 'absolute', left: W * 0.62, top: H * 0.16, width: 360, height: 360, transform: `scale(${s})`}}>
        <div style={{position: 'absolute', inset: -14, borderRadius: '50%', background: '#111', boxShadow: '0 0 40px rgba(255,200,80,0.6)'}} />
        <Img src={S2('spr/roulette.png')} style={{width: 360, height: 360, transform: `rotate(${ang}deg)`}} />
        <div style={{position: 'absolute', left: 168 + Math.cos(-ang / 40) * 125, top: 168 + Math.sin(-ang / 40) * 125, width: 24, height: 24, borderRadius: 12, background: '#fff', border: '3px solid #111'}} />
        {r?.st === 'red' && <div style={{position: 'absolute', left: 0, right: 0, top: 380, textAlign: 'center', fontFamily: FONT, fontSize: 64, color: '#ff3b3b', WebkitTextStroke: '6px #111', paintOrder: 'stroke fill'}}>RED!</div>}
      </div>);
    }
  }
  if (props.includes('mate')) {
    const p = last('mate'); const ar = pos['AR'];
    if (p && ar && !ar.hide) {const u = t - p.t; els.push(<Img key="mt" src={S2('spr/mate.png')} style={{position: 'absolute', left: ar.x + ar.r * 0.6, top: ar.y - ar.r * 2.4 - Math.sin(u * 4) * 8, width: ar.r * 1.2, filter: 'drop-shadow(0 0 12px #fff6a0)'}} />);}
  }
  if (props.includes('flamingo')) {
    const au = pos['AU']; const p = last('flamingo');
    const fx = au && au.on === 'flamingo' ? au.x : (p ? -999 : 0.30 * W); const fy = au && au.on === 'flamingo' ? au.y + 20 : 0.735 * H;
    if (fx > -500) els.push(<Img key="fl" src={S2('spr/flamingo.png')} style={{position: 'absolute', left: fx - 75, top: fy - 70 + Math.sin(t * 3) * 4, width: 150, zIndex: 0}} />);
  }
  if (props.includes('fire')) {
    const on = last('fire'); const ex = evs.find((e: any) => e.name === 'extinguisher');
    const lvl = on && on.st === 'on' ? clamp((t - on.t) / 0.4) : on && on.st === 'off' ? 1 - clamp((t - on.t) / 0.8) : 0;
    if (lvl > 0) els.push(<svg key="fi" width={W} height={H} style={{position: 'absolute', left: 0, top: 0}}>
      {Array.from({length: 9}).map((_, j) => {const x = 0.56 * W + (j - 4) * 32; const hh = (120 + hash(j) * 120) * lvl * (0.8 + 0.3 * Math.sin(t * 13 + j)); return <g key={j}>
        <path d={`M${x - 26} ${0.50 * H} Q${x - 30} ${0.50 * H - hh * 0.6} ${x} ${0.50 * H - hh} Q${x + 30} ${0.50 * H - hh * 0.6} ${x + 26} ${0.50 * H} Z`} fill="#ff6a00" stroke="#7a1d00" strokeWidth={4} />
        <path d={`M${x - 14} ${0.50 * H} Q${x - 14} ${0.50 * H - hh * 0.4} ${x} ${0.50 * H - hh * 0.6} Q${x + 14} ${0.50 * H - hh * 0.4} ${x + 14} ${0.50 * H} Z`} fill="#ffe066" /></g>;})}
      <Smoke t={t} x={0.56 * W} y={0.38 * H} s={0.9} />
    </svg>);
    if (ex && t >= ex.t && t < ex.t + 2.2 && pos['CA']) {const ca = pos['CA']; els.push(<svg key="sp" width={W} height={H} style={{position: 'absolute', left: 0, top: 0}}>
      {Array.from({length: 40}).map((_, j) => {const ph = ((t - ex.t) * 1.6 + hash(j)) % 1; const x = lerp(ca.x - 30, 0.56 * W, ph); const y = lerp(ca.y - ca.r, 0.46 * H, ph) + (hash(j + 2) - 0.5) * 120 * ph; return <circle key={j} cx={x} cy={y} r={8 + ph * 26} fill="#f4f7ff" opacity={0.75 * (1 - ph * 0.5)} />;})}
    </svg>);}
  }
  if (props.includes('chute')) {
    const st = stoneOf('PT');
    if (st && t > st[2]) {const k = pop((t - st[2]) / 0.5); els.push(<div key="pt" style={{position: 'absolute', left: 0.835 * W - 70, top: 0.62 * H - 100 * k, transform: `scale(${k}) rotate(-12deg)`}}><Ball2 c="PT" r={58} t={t} mood="dead" stone={1} /></div>);}
  }
  if (props.includes('door')) {
    const sc2 = last('screen'); const open = evs.find((e: any) => e.name === 'screen' && e.st === 100);
    const k = open && t > open.t + 0.4 ? ease((t - open.t - 0.4) / 0.6) : 0;
    els.push(<div key="dr" style={{position: 'absolute', left: 0.712 * W, top: 0.37 * H, width: 0.068 * W, height: 0.30 * H, background: k > 0 ? 'radial-gradient(#fff6c8,#ffb347)' : 'transparent'}}>
      <Img src={S2('spr/door.png')} style={{width: '100%', height: '100%', transformOrigin: '0% 50%', transform: `perspective(600px) rotateY(${-k * 75}deg)`}} /></div>);
  }
  if (props.includes('elevlava')) {/* handled by lava kind */}
  if (props.includes('popcorn')) {
    const p = last('popcorn');
    if (p && t >= p.t && t < p.t + 6) {const u = t - p.t; els.push(<svg key="pc" width={W} height={H} style={{position: 'absolute', left: 0, top: 0}}>
      {Array.from({length: 70}).map((_, j) => {const tt = u - hash(j) * 2.5; if (tt < 0) return null; const vx = (hash(j + 1) - 0.7) * 520, vy = -(360 + hash(j + 2) * 420);
        const x = 0.905 * W + vx * tt, y = 0.50 * H + vy * tt + 600 * tt * tt; if (y > 0.95 * H) return null;
        return <g key={j}><circle cx={x} cy={y} r={11} fill="#fff7d6" stroke="#c9a44a" strokeWidth={2} /><circle cx={x + 6} cy={y - 4} r={7} fill="#fffbe9" /></g>;})}
    </svg>);}
  }
  if (props.includes('window')) {
    const p = last('window');
    if (p && t >= p.t) {const k = clamp((t - p.t) / 0.25); els.push(<svg key="wc" width={W} height={H} style={{position: 'absolute', left: 0, top: 0}}>
      {Array.from({length: 10}).map((_, j) => {const a = j / 10 * Math.PI * 2 + 0.3; const cx = 0.47 * W, cy = 0.26 * H; const l = (160 + hash(j) * 220) * k;
        return <path key={j} d={`M${cx} ${cy} L${cx + Math.cos(a) * l * 0.5 + 12} ${cy + Math.sin(a) * l * 0.5} L${cx + Math.cos(a) * l} ${cy + Math.sin(a) * l}`} stroke="#eaf6ff" strokeWidth={4} fill="none" opacity={0.9} />;})}
      <circle cx={0.47 * W} cy={0.26 * H} r={18} fill="#2b1a14" stroke="#ff8c1a" strokeWidth={4} />
    </svg>);}
  }
  if (props.includes('roofdoor')) {
    const p = last('roofdoor'); const st = p?.st;
    const shake = st === 'locked' && t - p.t < 1.2 ? Math.sin(t * 60) * 5 : st === 'bash' && t - p.t < 0.6 ? Math.sin(t * 70) * 12 : 0;
    const k = st === 'open' ? ease((t - p.t) / 0.5) : 0;
    els.push(<div key="rd" style={{position: 'absolute', left: 0.865 * W + shake, top: 0.075 * H, width: 0.062 * W, height: 0.26 * H, background: k > 0 ? 'radial-gradient(#ffe1a8,#ff7a1a)' : 'transparent', boxShadow: k > 0 ? '0 0 60px #ffb347' : 'none'}}>
      <Img src={S2('spr/door.png')} style={{width: '100%', height: '100%', transformOrigin: '0% 50%', transform: `perspective(600px) rotateY(${-k * 80}deg)`}} /></div>);
  }
  if (props.includes('heli')) {
    const land = evs.find((e: any) => e.k === 'heli');
    if (land && t >= land.t) {
      const u = t - land.t; const k = eout(u / 2.4); const hw = 0.48 * W;
      const x = 0.52 * W - hw / 2, y = lerp(-0.6 * H, 0.80 * H - hw * 0.5, k) + Math.sin(t * 2.4) * 4;
      els.push(<div key="hl" style={{position: 'absolute', left: x, top: y, width: hw}}>
        <Img src={S2('spr/heli.png')} style={{width: hw}} />
        <svg width={hw} height={60} style={{position: 'absolute', left: 0, top: -6}}><ellipse cx={hw * 0.42} cy={28} rx={hw * 0.42} ry={9} fill="#cfd6de" opacity={0.55} /><ellipse cx={hw * 0.42} cy={28} rx={hw * 0.42 * Math.abs(Math.sin(t * 40))} ry={6} fill="#333" opacity={0.6} /></svg>
      </div>);
      const thr = evs.find((e: any) => e.name === 'backpack');
      if (thr && t >= thr.t && t < thr.t + 3 && pos['US']) {const us = pos['US']; ['burger', 'rocket', 'hat', 'backpack', 'burger', 'rocket'].forEach((nm, j) => {const tt = t - thr.t - j * 0.18; if (tt < 0) return;
        const x2 = us.x + (-260 - j * 70) * tt, y2 = us.y - 120 + (-700 + 1100 * tt) * tt; els.push(<Img key={'th' + j} src={S2('spr/' + nm + '.png')} style={{position: 'absolute', left: x2 - 50, top: y2 - 50, width: 100, transform: `rotate(${tt * 540}deg)`}} />);});}
    }
  }
  return <>{els}</>;
};

// ---------- people rendering ----------
const People: React.FC<{sc: any; t: number; pos: Record<string, P>; cur: any; tint: string}> = ({sc, t, pos, cur, tint}) => {
  const lines = linesOf(sc);
  const lv = lavaAt(sc, t);
  const recentDeath = D.stones.find((s: any) => s[1] === sc.i && t >= s[2] && t < s[2] + 4);
  const codes = Object.keys(pos).sort((a, b) => pos[a].row - pos[b].row || pos[a].y - pos[b].y);
  const filt: Record<string, string> = {warm: 'sepia(0.10) saturate(1.05)', red: 'sepia(0.15) hue-rotate(-8deg) saturate(1.1)', night: 'brightness(0.86) contrast(1.05)', dusk: 'sepia(0.12) brightness(0.96)',
    cool: 'saturate(0.95) brightness(0.98)', redlight: 'sepia(0.1) brightness(0.95)', party: 'saturate(1.1)', dark: 'brightness(0.92)'};
  return (
    <>{codes.map((c, i) => {
      const p = pos[c]; if (p.hide) return null;
      const st = stoneOf(c); const stoneP = st && st[1] === sc.i ? clamp((t - st[2]) / 0.9) : 0;
      const myLine = cur && cur.who === c ? cur : null;
      const lastMine = [...lines].reverse().find((l: any) => l.who === c && l.t <= t);
      const act = lastMine && t - lastMine.t < Math.max(1.6, lastMine.d) ? lastMine.a : '';
      // mood
      let mood: Mood = 'neutral';
      if (myLine) mood = moodOf(myLine.e, myLine.f);
      else if (stoneP > 0) mood = 'shock';
      else if (recentDeath) mood = hash(i) > 0.5 ? 'shock' : 'sad';
      else if (lastMine && lastMine.f === 'sleep') mood = 'sleep';
      else if (lv > 0.12 || p.sink) mood = 'scared';
      else if (lastMine && t - lastMine.t < lastMine.d + 2.5) mood = moodOf(lastMine.e, lastMine.f);
      if (lastMine && lastMine.f === 'sleep' && !myLine) mood = 'sleep';
      if (lastMine && lastMine.a === 'sleep') mood = myLine ? moodOf(myLine.e, myLine.f) : 'sleep';
      const fi = myLine ? Math.floor((t - myLine.t) * 30) : -1;
      const talk = myLine && fi >= 0 && fi < myLine.env.length ? myLine.env[fi] : 0;
      // motion
      let dx = 0, dy = 0, rot = p.rot, sx = p.sx, sy = p.sy;
      const breathe = Math.sin(t * 2.4 + i) * 0.02; sy *= 1 + breathe; sx *= 1 - breathe * 0.6;
      if (myLine) {dy -= talk * 10; sy *= 1 + talk * 0.05; sx *= 1 - talk * 0.03;}
      const u = lastMine ? t - lastMine.t : 99;
      if (act === 'jump' || act === 'cheer') {const k = (u % 0.7) / 0.7; dy -= Math.sin(k * Math.PI) * p.r * (act === 'cheer' ? 0.9 : 1.1); if (k > 0.85) {sy *= 0.85; sx *= 1.12;}}
      if (act === 'tremble' || mood === 'scared' && !myLine) dx += Math.sin(t * 55 + i) * (act === 'tremble' ? 4 : 1.6);
      if (act === 'point' || act === 'lean') {const tg = lastMine.to && spot(sc, lastMine.to); const dir = tg ? Math.sign(tg[0] - p.x) : 1; rot += dir * 14 * ease(u / 0.3); dx += dir * 10 * ease(u / 0.3);}
      if (act === 'shrug' || act === 'nod') dy -= Math.abs(Math.sin(u * 9)) * 9 * (u < 1 ? 1 : 0);
      if (act === 'proud' || act === 'flex') {sx *= 1 + 0.07 * Math.sin(Math.min(u, 1) * Math.PI); sy *= 1 + 0.07 * Math.sin(Math.min(u, 1) * Math.PI);}
      if (act === 'gesture') rot += Math.sin(u * 14) * 10;
      if (act === 'dance' || act === 'sing') {rot += Math.sin(t * 6) * 12; dy -= Math.abs(Math.sin(t * 6)) * 14;}
      if (act === 'duck') {sy *= 0.78; sx *= 1.15;}
      if (act === 'push') {rot += 16; dx += Math.sin(Math.min(u, 0.8) * Math.PI * 2.5) * 16;}
      if (act === 'sparkle') dy -= Math.abs(Math.sin(u * 7)) * 8 * (u < 1.2 ? 1 : 0);
      if (act === 'run' && sc.kind === 'room') {dy -= Math.abs(Math.sin(t * 11 + i)) * 16; rot += 6;}
      if (sc.kind === 'run' || sc.kind === 'cart' && !(pos[c].y < 0.7 * H)) {dy -= Math.abs(Math.sin(t * 10 + i * 0.7)) * 24; rot += 8 + Math.sin(t * 10 + i) * 4;}
      if (sc.kind === 'climb') {dy -= Math.abs(Math.sin(t * 9 + i * 0.8)) * 18; rot += 5;}
      if (sc.kind === 'cart' && pos[c].y < 0.7 * H) {dy -= Math.abs(Math.sin(t * 14 + i)) * 5;}
      if (stoneP > 0) {dx = 0; rot = p.rot; dy = 0; sx = sy = 1;}
      const sink = (p.sink || 0) * p.r * 0.55;
      const blink = ((t + hash(i) * 4) % 3.9) < 0.11;
      const look = cur && pos[cur.who] && cur.who !== c ? clamp((pos[cur.who].x - p.x) / 300, -1, 1) : 0;
      const R = p.r;
      const shadowW = R * 1.5;
      const showName = lines.find((l: any) => l.who === c && l.first && t >= l.t && t < l.t + 2.6);
      return (
        <div key={c} style={{position: 'absolute', left: p.x - R * 1.5, top: p.y - R * 2.6 + sink, width: R * 3, height: R * 3.2, filter: `${filt[tint] || ''} ${p.row === 0 ? 'brightness(0.94)' : ''}`}}>
          <div style={{position: 'absolute', left: R * 1.5 - shadowW / 2, top: R * 2.52 - sink, width: shadowW, height: R * 0.28, borderRadius: '50%', background: 'rgba(0,0,0,0.32)', filter: 'blur(3px)', transform: `scale(${1 + dy / 200})`}} />
          {p.on === 'flamingo' && null}
          <div style={{position: 'absolute', left: 0, top: 0, width: R * 3, height: R * 3.2, transform: `translate(${dx}px,${dy}px) rotate(${rot}deg) scale(${sx},${sy})`, transformOrigin: '50% 82%',
            clipPath: sink > 0 ? `inset(0 0 ${Math.min(R * 1.2, sink + R * 0.55)}px 0)` : undefined}}>
            <Ball2 c={c} r={R} t={t} mood={mood} talk={talk} look={look} blink={blink} stone={stoneP} seed={i} />
          </div>
          {sink > 0 && <div style={{position: 'absolute', left: R * 0.35, top: R * 2.6 - sink - R * 0.62, width: R * 2.3, height: R * 0.42, borderRadius: '50%', background: 'radial-gradient(#ffe48a,#ff7a1a 55%,#b3260b)', border: '4px solid #5a1406', boxShadow: '0 0 30px #ff8c1a'}} />}
          {showName && <div style={{position: 'absolute', left: '50%', top: R * 2.68, transform: `translateX(-50%) scale(${pop((t - showName.t) * 4)})`, background: '#111', color: '#fff', fontFamily: FONT, fontSize: 22, padding: '2px 12px', borderRadius: 999, whiteSpace: 'nowrap', border: '2px solid #ffd23f', opacity: 1 - clamp((t - showName.t - 2.2) / 0.4)}}>{D.names[c].toUpperCase()}</div>}
        </div>
      );
    })}</>
  );
};

// ---------- moving scenes ----------
const Scroller: React.FC<{bg: string; t: number; speed: number}> = ({bg, t, speed}) => {
  const off = (t * speed) % (2 * W);
  return <>{[0, 1, 2].map((j) => <Img key={j} src={S2('bg/' + bg + '.jpg')} style={{position: 'absolute', left: j * W - off, top: 0, width: W, height: H, transform: j % 2 ? 'scaleX(-1)' : undefined}} />)}</>;
};

const SpeedLines: React.FC<{t: number}> = ({t}) => (
  <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0}}>
    {Array.from({length: 14}).map((_, i) => {const y = hash(i) * H * 0.9; const x = W - ((t * (1400 + hash(i + 1) * 900) + hash(i + 2) * W) % (W + 600)); return <rect key={i} x={x} y={y} width={180 + hash(i + 3) * 220} height={3} fill="#fff" opacity={0.25} />;})}
  </svg>
);

const ChaseWave: React.FC<{t: number; fy: number}> = ({t, fy}) => {
  const h = H * 0.75; const x = -h * 0.9 + 140 + Math.sin(t * 0.9) * 50;
  return <>
    <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0}}><LavaSurface d={`M-40 ${H + 40} L-40 ${fy - 40} L${x + h * 0.95} ${fy - 30} L${x + h * 1.2} ${H + 40} Z`} t={t} /></svg>
    <Img src={S2('spr/lavawave.png')} style={{position: 'absolute', left: x, top: fy + 60 - h, height: h, transform: `translateY(${Math.sin(t * 4) * 8}px)`}} />
  </>;
};

// ---------- text ----------
const Stroke: React.FC<{txt: string; size: number; fill?: string; sw?: number; shadow?: string}> = ({txt, size, fill = '#FFD23F', sw = 10, shadow = '#d62828'}) => (
  <div style={{fontFamily: FONT, fontSize: size, color: fill, WebkitTextStroke: `${sw}px #111`, paintOrder: 'stroke fill', textShadow: `0 ${size * 0.07}px 0 ${shadow}`, lineHeight: 1, whiteSpace: 'nowrap'}}>{txt}</div>
);

let _ctx: CanvasRenderingContext2D | null = null;
const measure = (s: string, fs: number) => {
  if (typeof document !== 'undefined') {if (!_ctx) _ctx = document.createElement('canvas').getContext('2d'); if (_ctx) {_ctx.font = `${fs}px "Lilita One"`; return _ctx.measureText(s).width;}}
  return s.length * fs * 0.5;
};
const wrap = (txt: string, fs: number, maxW: number) => {
  const words = txt.split(' '); const lines: string[][] = [[]]; let w = 0;
  for (const wd of words) {const ww = measure(wd + ' ', fs); if (w + ww > maxW && lines[lines.length - 1].length) {lines.push([]); w = 0;} lines[lines.length - 1].push(wd); w += ww;}
  return lines;
};

const Bubble: React.FC<{x: number; y: number; line: any; t: number; color?: string; tailUp?: boolean}> = ({x, y, line, t, color = '#fff', tailUp}) => {
  const fs = 36; const txt = line.txt.toUpperCase();
  const lines = wrap(txt, fs, 560);
  const bw = Math.max(...lines.map((l) => measure(l.join(' '), fs))) + 52;
  const bh = lines.length * fs * 1.12 + 30;
  // word reveal: whisper words if available, else linear
  const nWords = txt.split(' ').length; let shown = nWords;
  const u = t - line.t;
  if (line.words && line.words.length) {shown = Math.min(nWords, Math.round(line.words.filter((w: any) => w[0] <= u + 0.05).length * nWords / line.words.length) + 1);} else shown = Math.ceil(nWords * clamp(u / (line.d * 0.85)));
  const bx = clamp(x - bw / 2, 30, W - bw - 30); const by = clamp(y - bh - 26, 150, H - bh - 60);
  const s = pop(u * 6);
  let k = 0;
  return (
    <div style={{position: 'absolute', left: bx, top: by, width: bw, transform: `scale(${s})`, transformOrigin: `${x - bx}px ${bh + 20}px`}}>
      <div style={{background: color, border: '5px solid #111', borderRadius: 24, padding: '13px 24px', fontFamily: FONT, fontSize: fs, color: '#111', lineHeight: 1.12, boxShadow: '0 7px 0 rgba(0,0,0,0.35)'}}>
        {lines.map((l, i) => <div key={i} style={{whiteSpace: 'nowrap'}}>{l.map((wd, j) => {k++; return <span key={j} style={{color: k <= shown ? '#111' : '#9a9aa2'}}>{wd}{j < l.length - 1 ? ' ' : ''}</span>;})}</div>)}
      </div>
      <svg width={46} height={28} style={{position: 'absolute', left: clamp(x - bx - 23, 22, bw - 68), top: '100%', marginTop: -6}}>
        <path d="M0 0 L23 26 L46 0 Z" fill={color} stroke="#111" strokeWidth={5} strokeLinejoin="round" /><rect x={3} y={0} width={40} height={6} fill={color} /></svg>
    </div>
  );
};

// ---------- HUD ----------
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const HUD: React.FC<{t: number; sc: any}> = ({t, sc}) => {
  if (['title', 'stairs3d', 'takeoff3d', 'end'].includes(sc.id)) return null;
  const dead = D.stones.filter((s: any) => t >= s[2]);
  const deadSet = new Set(dead.map((s: any) => s[0]));
  const rem = ROOF_T - t;
  const hudLava = [...D.events].reverse().find((e: any) => e.k === 'hud' && e.t <= t)?.val || 'BASEMENT';
  const seatsEv = [...D.events].reverse().find((e: any) => e.k === 'seats' && e.t <= t && e.si === sc.i);
  const box = {background: 'rgba(16,14,20,0.86)', border: '3px solid #2c2a33', borderRadius: 16, color: '#fff', boxShadow: '0 6px 0 rgba(0,0,0,0.35)', fontFamily: FONT} as const;
  return (
    <>
      <div style={{position: 'absolute', left: 34, top: 26, ...box, padding: '8px 20px', fontSize: 38, color: '#ff8c1a'}}>LAVA HOTEL</div>
      <div style={{position: 'absolute', left: 34, top: 92, ...box, padding: '4px 20px', minWidth: 210, textAlign: 'center'}}>
        <div style={{fontSize: 19, color: '#cfd3dc'}}>{rem > 0 ? 'HELICOPTER LANDS IN' : 'HELICOPTER'}</div>
        <div style={{fontSize: 48, lineHeight: 1, color: rem < 60 && rem > 0 ? (Math.floor(t * 2) % 2 ? '#ff4d4d' : '#fff') : '#fff'}}>{rem > 0 ? fmt(rem) : 'ON THE ROOF'}</div>
      </div>
      <div style={{position: 'absolute', left: 38, top: 178, fontFamily: FONT, fontSize: 20, color: '#fff', WebkitTextStroke: '4px #000', paintOrder: 'stroke fill', opacity: 0.9}}>FICTIONAL STORY · JUST FOR FUN</div>
      <div style={{position: 'absolute', right: 34, top: 26, ...box, padding: '8px 20px', width: 330, display: 'flex', justifyContent: 'space-between', fontSize: 34}}><span>SURVIVORS</span><span>{17 - deadSet.size}/17</span></div>
      <div style={{position: 'absolute', right: 34, top: 92, ...box, padding: '6px 20px', width: 330, display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}><span style={{fontSize: 28, color: '#ff8c1a'}}>LAVA AT</span><span style={{fontSize: 24, color: '#ffd9b0'}}>{hudLava}</span></div>
      {seatsEv && <div style={{position: 'absolute', right: 34, top: 152, ...box, padding: '6px 20px', width: 330, display: 'flex', justifyContent: 'space-between', fontSize: 32, borderColor: '#ffd23f'}}><span>SEATS TAKEN</span><span>{seatsEv.n}/8</span></div>}
      <div style={{position: 'absolute', left: '50%', top: 22, transform: 'translateX(-50%)', ...box, padding: '5px 12px', display: 'flex', gap: 6, borderRadius: 999}}>
        {D.all.map((c: string) => {
          const st = stoneOf(c); const k = st ? clamp((t - st[2]) / 0.6) : 0;
          return <div key={c} style={{position: 'relative', width: 34, height: 34}}>
            <Img src={S2('balls/' + c.toLowerCase() + '.png')} style={{width: 34, height: 34, position: 'absolute'}} />
            {k > 0 && <Img src={S2('balls/' + c.toLowerCase() + '_stone.png')} style={{width: 34, height: 34, position: 'absolute', opacity: k, transform: `scale(${1 + 0.4 * Math.sin(k * Math.PI)})`}} />}
          </div>;
        })}
      </div>
    </>
  );
};

// ---------- overlays ----------
const Overlays: React.FC<{t: number; sc: any; pos: Record<string, P>; cur: any}> = ({t, sc, pos, cur}) => {
  const out: React.ReactNode[] = [];
  for (const e of D.events) {
    const u = t - e.t; if (u < 0) continue;
    if (e.k === 'floor' && u < e.dur) {
      const y = u < 0.35 ? -150 + 150 * pop(u / 0.35) : u > e.dur - 0.35 ? -150 * ease((u - e.dur + 0.35) / 0.35) : 0;
      out.push(<div key={'f' + e.t} style={{position: 'absolute', left: '50%', top: 84 + y, transform: 'translateX(-50%)'}}>
        <div style={{background: 'repeating-linear-gradient(-45deg,#ffd23f 0 24px,#111 24px 48px)', padding: 7, borderRadius: 14}}>
          <div style={{background: '#111', color: '#ffd23f', fontFamily: FONT, fontSize: 46, padding: '4px 34px', borderRadius: 8, whiteSpace: 'nowrap'}}>{e.txt}</div></div></div>);
    }
    if (e.k === 'banner' && u < e.dur) {
      const s = pop(u / 0.3), op = u > e.dur - 0.35 ? 1 - (u - e.dur + 0.35) / 0.35 : 1;
      out.push(<div key={'n' + e.t} style={{position: 'absolute', left: '50%', top: 86, transform: `translateX(-50%) scale(${s}) rotate(-1.5deg)`, opacity: op, textAlign: 'center'}}>
        <div style={{background: '#d62828', border: '6px solid #fff', borderRadius: 18, padding: '10px 40px', boxShadow: '0 10px 0 rgba(0,0,0,0.4)', fontFamily: FONT}}>
          <div style={{fontSize: 58, color: '#fff', whiteSpace: 'nowrap'}}>{e.txt}</div><div style={{fontSize: 30, color: '#ffe2e2'}}>{e.sub}</div></div></div>);
    }
    if (e.k === 'cta' && u < e.dur) {
      const s = pop(u / 0.3), op = u > e.dur - 0.35 ? 1 - (u - e.dur + 0.35) / 0.35 : 1;
      out.push(<div key={'c' + e.t} style={{position: 'absolute', left: '50%', top: 90, transform: `translateX(-50%) scale(${s})`, opacity: op}}>
        <div style={{background: '#ffd23f', border: '5px solid #111', borderRadius: 999, padding: '10px 32px', fontFamily: FONT, fontSize: 38, color: '#111', whiteSpace: 'nowrap', boxShadow: '0 6px 0 rgba(0,0,0,0.35)'}}>💬 {e.txt.toUpperCase()}</div></div>);
    }
    if (e.k === 'big' && u < 1.0) {
      const left = cur && pos[cur.who] ? pos[cur.who].x > W / 2 : hash(e.t) > 0.5;
      const x = (left ? 0.3 : 0.7) * W, y = 0.33 * H + hash(e.t + 1) * 60;
      const s = pop(u / 0.22) * (1 + 0.05 * u), op = u > 0.8 ? 1 - (u - 0.8) / 0.2 : 1;
      out.push(<div key={'b' + e.t} style={{position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) scale(${s}) rotate(${(hash(e.t + 2) - 0.5) * 14}deg)`, opacity: op}}>
        <Stroke txt={e.txt} size={e.txt.length > 14 ? 86 : 120} /></div>);
    }
    if (e.k === 'rules' && u < e.dur) {
      const s = pop(u / 0.35), op = u > e.dur - 0.4 ? 1 - (u - e.dur + 0.4) / 0.4 : 1;
      const R = ['LAVA TOUCHES YOU = YOU TURN TO STONE', 'THE LAVA RISES FLOOR BY FLOOR', 'HELICOPTER ON THE ROOF AT ' + fmt(ROOF_T), 'ONLY 8 SEATS'];
      out.push(<div key="rules" style={{position: 'absolute', left: '50%', top: 230, transform: `translateX(-50%) scale(${s}) rotate(1deg)`, opacity: op}}>
        <div style={{background: '#fff8e1', border: '6px solid #111', borderRadius: 20, padding: '18px 36px', width: 920, boxShadow: '0 12px 0 rgba(0,0,0,0.4)', fontFamily: FONT}}>
          <div style={{fontSize: 52, color: '#d62828', textAlign: 'center'}}>🌋 HOTEL RULES</div>
          {R.map((r, i) => <div key={i} style={{fontSize: 38, color: '#111', opacity: clamp((u - 0.4 - i * 1.6) / 0.3), marginTop: 6}}>{i + 1}. {r}</div>)}
        </div></div>);
    }
    if (e.k === 'stone' && u < 0.45 && e.react) out.push(<AbsoluteFill key={'s' + e.t} style={{background: '#fff', opacity: 0.45 * (1 - u / 0.45)}} />);
    if (e.k === 'elev' && sc.id === 'elevator') {/* drawn in elevator display */}
    if (e.k === 'title' && u < e.dur) {
      const s = pop(u / 0.35);
      out.push(<AbsoluteFill key="title" style={{alignItems: 'center', justifyContent: 'center'}}>
        <div style={{transform: `scale(${s * (1 + u * 0.03)})`, textAlign: 'center'}}>
          <Stroke txt="LAVA HOTEL" size={210} sw={16} />
          <div style={{marginTop: 18, display: 'inline-block', background: '#111', color: '#fff', fontFamily: FONT, fontSize: 46, padding: '8px 30px', borderRadius: 999, border: '4px solid #ff8c1a', opacity: clamp((u - 0.5) / 0.3)}}>17 COUNTRIES · 1 RULE · 8 SEATS</div>
        </div></AbsoluteFill>);
    }
    if (e.k === 'end') {
      const s = pop(u / 0.3);
      const statues = D.stones.map((x: any) => x[0]);
      out.push(<AbsoluteFill key="end" style={{background: `rgba(10,8,14,${0.6 * clamp(u / 0.3)})`, alignItems: 'center', justifyContent: 'center'}}>
        <div style={{transform: `scale(${s})`, textAlign: 'center'}}>
          <Stroke txt="WHICH STATUE DO WE SAVE" size={86} /><Stroke txt="IN PART 2?" size={108} fill="#fff" />
          <div style={{display: 'flex', gap: 10, justifyContent: 'center', marginTop: 24}}>
            {statues.map((c: string, i: number) => <div key={c} style={{transform: `scale(${pop((u - 0.2 - i * 0.05) / 0.3)})`}}><Ball2 c={c} r={50} t={t} mood="dead" stone={0.5} seed={i} /></div>)}
          </div>
          <div style={{marginTop: 10, display: 'inline-block', background: '#ffd23f', border: '5px solid #111', borderRadius: 999, padding: '8px 40px', fontFamily: FONT, fontSize: 46}}>💬 COMMENT NOW!</div>
        </div></AbsoluteFill>);
    }
  }
  return <>{out}</>;
};


// ---------- 2D cinematic replacements for the 3D shots ----------
const STAIRS = [[0.40, 0.63], [0.725, 0.335], [0.90, 0.335]].map(([x, y]) => [x * W, y * H]);
const onPath = (d: number) => { // d in px along STAIRS
  const a = STAIRS[0], b = STAIRS[1], c = STAIRS[2]; const l1 = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (d <= l1) {const k = d / l1; return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];}
  const k = clamp((d - l1) / Math.hypot(c[0] - b[0], c[1] - b[1])); return [lerp(b[0], c[0], k), lerp(b[1], c[1], k)];
};
const PATHLEN = Math.hypot(STAIRS[1][0] - STAIRS[0][0], STAIRS[1][1] - STAIRS[0][1]) + Math.hypot(STAIRS[2][0] - STAIRS[1][0], 0);
const RiseLava: React.FC<{t: number; yt: number}> = ({t, yt}) => {
  const pts: string[] = [];
  for (let x = -40; x <= W + 40; x += 40) pts.push(`${x},${yt + Math.sin(x * 0.015 + t * 2) * 10}`);
  return <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
    <LavaSurface d={`M-40 ${H + 60} L${pts.join(' L')} L${W + 40} ${H + 60} Z`} t={t} />
    <Particles n={30} t={t} x={0} y={yt - 300} w={W} h={320} color="#ffb347" size={4} speed={0.5} seed={3} /></svg>;
};
const FallShot: React.FC<{sc: any; t: number}> = ({sc, t}) => {
  const u = t - sc.t0; const st = stoneOf('CL'); const ts = st ? st[2] - sc.t0 : 7.5; const tf = ts - 1.2;
  const cast: string[] = (sc.cast || []).filter((c: string) => c !== 'CL');
  const order = [...cast, 'CL'];
  const lv = 0.5 + 0.13 * ease(u / 10); const yt = (1.04 - lv * 0.48) * H;
  // camera: wide, then crash zoom on Chile
  const [cx0, cy0] = onPath(40 + Math.min(u, tf) * 30);
  const z = ease((u - tf + 0.3) / 0.5) * (1 - ease((u - ts - 1.6) / 0.6));
  let camS = 1.12 + 0.03 * u, camX = W * 0.6, camY = H * 0.5;
  camS = lerp(camS, 1.55, z); camX = lerp(camX, cx0, z); camY = lerp(camY, cy0 - 60, z);
  camX = clamp(camX, W / 2 / camS, W - W / 2 / camS); camY = clamp(camY, H / 2 / camS, H - H / 2 / camS);
  const shake = u > tf && u < tf + 1.6 ? Math.sin(u * 70) * 6 : 0;
  return (
    <AbsoluteFill style={{transform: `translate(${W / 2 - camX * camS + shake}px, ${H / 2 - camY * camS}px) scale(${camS})`, transformOrigin: '0 0'}}>
      <Img src={S2('bg/stairs.jpg')} style={{position: 'absolute', width: W, height: H}} />
      <AbsoluteFill style={{background: 'linear-gradient(transparent 40%, rgba(255,90,0,0.25))'}} />
      {order.map((c, i) => {
        const r = 56; const d = 40 + u * 30 + (order.length - 1 - i) * 95; if (d > PATHLEN + 30) return null;
        let [x, y] = onPath(Math.max(0, d)); let rot = 6, dy = -Math.abs(Math.sin(u * 9 + i)) * 16, mood: Mood = 'scared';
        let stone = 0;
        if (c === 'CL') {
          if (u > tf) { // trip and tumble down
            const k = clamp((u - tf) / 1.3); const [x0, y0] = onPath(40 + tf * 30);
            x = lerp(x0, STAIRS[0][0] - 40, ease(k)); y = lerp(y0, yt - 20, ease(k)); dy = -Math.abs(Math.sin(k * Math.PI * 3)) * 60 * (1 - k); rot = -k * 720; mood = 'shock';
          }
          if (u > ts) {stone = clamp((u - ts) / 1.2); rot = -720; dy = 0; mood = 'dead';}
          if (u > tf - 0.6 && u < tf) mood = 'happy';
        }
        if (u > ts && c !== 'CL') mood = 'sad';
        const cur = D.lines.find((l: any) => l.who === c && u + sc.t0 >= l.t && u + sc.t0 < l.t + l.d);
        const fi = cur ? Math.floor((u + sc.t0 - cur.t) * 30) : -1; const talk = cur && fi < cur.env.length ? cur.env[fi] : 0;
        return <div key={c} style={{position: 'absolute', left: x - r * 1.5, top: y - r * 2.6 + dy, width: r * 3, height: r * 3.2, transform: `rotate(${rot}deg)`, transformOrigin: '50% 72%'}}>
          <Ball2 c={c} r={r} t={t} mood={cur ? moodOf(cur.e, cur.f) : mood} talk={talk} stone={stone} seed={i} /></div>;
      })}
      {u > ts && u < ts + 1.5 && (() => {const [x, y] = [STAIRS[0][0] - 40, yt - 20]; const k = (u - ts) / 1.5;
        return <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0}}>{Array.from({length: 18}).map((_, j) => {const a = j / 18 * Math.PI * 2; return <circle key={j} cx={x + Math.cos(a) * 140 * k} cy={y - 60 + Math.sin(a) * 70 * k} r={14 * (1 - k) + 4} fill="#bdb6ad" opacity={1 - k} />;})}</svg>;})()}
      <RiseLava t={t} yt={yt} />
    </AbsoluteFill>
  );
};
const TakeoffShot: React.FC<{sc: any; t: number}> = ({sc, t}) => {
  const u = t - sc.t0; const dur = sc.t1 - sc.t0;
  const lv = 0.35 + 0.35 * ease(u / dur); const yt = (1.04 - lv * 0.48) * H;
  const hw = 0.48 * W; const k = ease((u - 0.8) / (dur - 1.5));
  const hx = lerp(0.52 * W, 1.35 * W, Math.pow(k, 1.6)), hy = lerp(0.80 * H - hw * 0.5, -0.45 * H, k) + Math.sin(u * 2.5) * 6;
  const hs = lerp(1, 0.45, k); const tilt = -8 * ease((u - 1.5) / 1.5);
  const camS = 1.06 + 0.04 * u; const pan = -k * 120;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{transform: `translate(${pan}px, ${k * 60}px) scale(${camS})`, transformOrigin: '50% 60%'}}>
        <Img src={S2('bg/helipad.jpg')} style={{position: 'absolute', width: W, height: H}} />
        <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}><Eruption t={t} x={0.62 * W} y={0.22 * H} s={0.9} /></svg>
        <div style={{position: 'absolute', left: 0.17 * W - 90, top: 0.74 * H - 150}}><Ball2 c="NZ" r={60} t={t} mood="dead" stone={1} /></div>
        <RiseLava t={t} yt={yt} />
      </AbsoluteFill>
      <div style={{position: 'absolute', left: hx - hw * hs / 2, top: hy, width: hw * hs, transform: `rotate(${tilt}deg)`}}>
        <Img src={S2('spr/heli.png')} style={{width: '100%'}} />
        <svg width={hw * hs} height={60} style={{position: 'absolute', left: 0, top: -6}}><ellipse cx={hw * hs * 0.42} cy={28} rx={hw * hs * 0.42} ry={9 * hs} fill="#cfd6de" opacity={0.55} /><ellipse cx={hw * hs * 0.42} cy={28} rx={hw * hs * 0.42 * Math.abs(Math.sin(t * 40))} ry={6 * hs} fill="#333" opacity={0.6} /></svg>
      </div>
      <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0}}>{Array.from({length: 24}).map((_, j) => {const ph = (u * 1.5 + hash(j)) % 1; const x = hx + (hash(j + 2) - 0.5) * hw * hs; return <path key={j} d={`M${x} ${hy + hw * hs * 0.55 + ph * 220} l${(hash(j) - 0.5) * 60} 40`} stroke="#fff" strokeWidth={3} opacity={0.35 * (1 - ph) * (1 - k)} />;})}</svg>
    </AbsoluteFill>
  );
};

// ---------- main ----------
export const LavaHotel2: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / D.fps;
  const sc = sceneAt(t);
  const st = t - sc.t0;
  const lv = lavaAt(sc, t);
  const pos = layout(sc, t);
  const cur = D.lines.find((l: any) => t >= l.t && t < l.t + l.d && !l.grp) || D.lines.find((l: any) => t >= l.t && t < l.t + l.d);
  const evs = sceneEvents(sc);
  // camera
  let camS = 1 + 0.025 * clamp(st / 40), camX = W / 2, camY = H * 0.55;
  const punch = linesOf(sc).filter((l: any) => l.c === '1' && pos[l.who]);
  for (const l of punch) {
    const a = ease((t - l.t + 0.2) / 0.5) * (1 - ease((t - l.t - l.d - 0.6) / 0.5));
    if (a > 0) {camS = lerp(camS, 1.12, a); camX = lerp(camX, pos[l.who].x, a); camY = lerp(camY, pos[l.who].y - 140, a);}
  }
  const death = D.stones.find((s: any) => s[1] === sc.i && t > s[2] - 0.4 && t < s[2] + 2.4);
  if (death && pos[death[0]] && sc.kind !== '3d') {const a = ease((t - death[2] + 0.4) / 0.4) * (1 - ease((t - death[2] - 1.9) / 0.5)); camS = lerp(camS, 1.16, a); camX = lerp(camX, pos[death[0]].x, a); camY = lerp(camY, pos[death[0]].y - 130, a);}
  camX = clamp(camX, W / 2 / camS, W - W / 2 / camS); camY = clamp(camY, H / 2 / camS, H - H / 2 / camS);
  const quake = evs.filter((e: any) => (e.k === 'quake' && t - e.t < 0.9 && t >= e.t) || (e.k === 'big' && t >= e.t && t - e.t < 0.45 && /BOOM|BAM|KRAK|CRACK|SCREE/.test(e.txt))).length;
  const shx = quake ? Math.sin(t * 90) * 12 : 0, shy = quake ? Math.cos(t * 77) * 9 : 0;
  // transitions
  const tin = clamp(st / 0.4), tout = clamp((sc.t1 - t) / 0.35);
  let trX = 0, trBlur = 0, trOp = 1;
  if (sc.trans === 'whip' || sc.trans === 'run') {trX = (1 - eout(tin)) * 520; trBlur = (1 - tin) * 14;}
  if (sc.i < D.scenes.length - 1) {const nx = D.scenes[sc.i + 1]; if (nx.trans === 'whip' || nx.trans === 'run') {trX -= (1 - tout) * 520; trBlur += (1 - tout) * 14;}}
  const flashA = sc.trans === 'flash' ? 1 - tin : 0; const lavaFlash = sc.trans === 'lavaflash' ? 1 - tin : 0;
  const fadeIn = sc.trans === 'fade' ? 1 - tin : 0;
  const world = `translate(${W / 2 - camX * camS + shx + trX}px, ${H / 2 - camY * camS + shy}px) scale(${camS})`;
  const tint = sc.cfg?.tint || 'none';
  const grade = sc.i >= 15 ? 'rgba(40,20,60,0.10)' : sc.i >= 6 ? 'rgba(120,20,0,0.06)' : 'rgba(0,0,0,0)';
  const narr = cur && (cur.who === 'NARR' || cur.who === 'NEWS') ? cur : null;
  const pilot = cur && cur.who === 'PILOT' ? cur : null;

  let worldContent: React.ReactNode = null;
  if (sc.kind === '3d' && !HAS3D) {
    worldContent = sc.clip === 'S1' ? <FallShot sc={sc} t={t} /> : <TakeoffShot sc={sc} t={t} />;
  } else if (sc.kind === '3d') {
    worldContent = <Sequence from={Math.round(sc.clip_t0 * D.fps)} layout="none"><OffthreadVideo src={S2('3d/' + sc.clip + '.mp4')} style={{width: W, height: H}} muted /></Sequence>;
  } else if (sc.kind === 'run' || sc.kind === 'cart') {
    const fy = (sc.cfg?.floor || 0.88) * H;
    worldContent = <>
      <Scroller bg={sc.bg} t={st} speed={sc.kind === 'cart' ? 1500 : 900} />
      <SpeedLines t={t} />
      {sc.kind === 'cart' && <Img src={S2('spr/cart.png')} style={{position: 'absolute', left: 0.56 * W - 0.25 * W, top: fy - 0.24 * W * 0.62 + Math.abs(Math.sin(t * 14)) * 3, width: 0.50 * W}} />}
      <People sc={sc} t={t} pos={pos} cur={cur} tint={tint} />
      <ChaseWave t={t} fy={fy} />
    </>;
  } else {
    const bgName = sc.kind === 'end' ? 'exterior' : sc.bg;
    worldContent = <>
      <Img src={S2('bg/' + bgName + '.jpg')} style={{position: 'absolute', left: 0, top: 0, width: W, height: H}} />
      <BgFX sc={sc} t={t} />
      {sc.id === 'elevator' && (() => {const n = [...evs].reverse().find((e: any) => e.k === 'elev' && e.t <= t)?.n ?? 3; const flick = evs.some((e: any) => e.k === 'quake' && t > e.t) && Math.floor(t * 7) % 3 === 0;
        return <><div style={{position: 'absolute', left: 0.39 * W, top: 0.16 * H, width: 0.22 * W, height: 0.07 * H, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT, fontSize: 58, color: '#ff5a3a', textShadow: '0 0 18px #ff3a1a'}}>▲ {n}</div>
          {flick && <AbsoluteFill style={{background: 'rgba(0,0,0,0.45)'}} />}</>;})()}
      {sc.id === 'karaoke' && (() => {const p = [...evs].reverse().find((e: any) => e.k === 'prop' && e.name === 'screen' && e.t <= t); if (!p) return null; const score = typeof p.st === 'number' ? p.st : 0;
        return <div style={{position: 'absolute', left: 0.19 * W + 10, top: 0.25 * H + 10, width: 0.22 * W - 20, height: 0.30 * H - 20, background: 'linear-gradient(#1b1240,#3b1a6b)', borderRadius: 8, fontFamily: FONT, color: '#fff', textAlign: 'center', paddingTop: 20}}>
          <div style={{fontSize: 40, color: '#ffd23f'}}>{score >= 100 ? 'DOOR UNLOCKED!' : 'SING TO OPEN'}</div>
          <div style={{fontSize: 28, marginTop: 8}}>♪ LAVA, LAVA, GO AWAY ♪</div>
          <div style={{margin: '18px auto 0', width: '80%', height: 30, border: '4px solid #fff', borderRadius: 10, overflow: 'hidden'}}><div style={{width: `${lerp(0, score, ease((t - p.t) / 1.2))}%`, height: '100%', background: score >= 100 ? '#3cff7a' : '#ff4fd8'}} /></div>
          <div style={{fontSize: 52, marginTop: 6}}>{Math.round(lerp(0, score, ease((t - p.t) / 1.2)))}/100</div></div>;})()}
      {sc.id === 'cinema' && (() => {const p = evs.find((e: any) => e.k === 'prop' && e.name === 'news'); const on = p && t >= p.t;
        return <div style={{position: 'absolute', left: 0.35 * W + 6, top: 0.23 * H + 6, width: 0.30 * W - 12, height: 0.27 * H - 12, overflow: 'hidden', borderRadius: 4, background: on ? '#0d1a33' : 'rgba(255,255,255,0.0)', opacity: on ? 1 : 0}}>
          {on && <><div style={{position: 'absolute', left: 0, right: 0, top: 0, height: '62%', background: 'linear-gradient(#ff7a1a,#5a1406)'}} />
            <svg width="100%" height="62%" viewBox="0 0 100 60" preserveAspectRatio="none" style={{position: 'absolute', top: 0}}><path d="M10 60 L45 18 L55 18 L90 60 Z" fill="#2b1a14" /><circle cx={50} cy={16} r={6 + Math.sin(t * 5) * 1.5} fill="#ffd25a" /></svg>
            <div style={{position: 'absolute', left: 0, right: 0, top: '62%', height: '20%', background: '#d62828', color: '#fff', fontFamily: FONT, fontSize: 34, display: 'flex', alignItems: 'center', paddingLeft: 14}}>BREAKING NEWS</div>
            <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: '18%', background: '#111', color: '#ffd23f', fontFamily: FONT, fontSize: 26, whiteSpace: 'nowrap', display: 'flex', alignItems: 'center'}}>
              <span style={{transform: `translateX(${600 - ((t - p.t) * 160) % 1600}px)`}}>VOLCANO ERUPTS NEXT TO LUXURY HOTEL • GUESTS: GO TO THE ROOF • HELICOPTER HAS 8 SEATS •</span></div></>}
        </div>;})()}
      <Props sc={sc} t={t} pos={pos} />
      {sc.kind !== 'climb' && <Lava sc={sc} t={t} lv={lv} />}
      {sc.kind === 'climb' && <Lava sc={sc} t={t} lv={lv} />}
      <People sc={sc} t={t} pos={pos} cur={cur} tint={tint} />
      {(sc.cfg?.tint === 'night' || lv > 0.1) && <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0}}><Particles n={26} t={t} x={0} y={0} w={W} h={H} color="#ffb347" size={3} speed={0.18} up seed={7} /></svg>}
    </>;
  }

  return (
    <AbsoluteFill style={{background: '#000', overflow: 'hidden', fontFamily: FONT}}>
      <svg width={0} height={0} style={{position: 'absolute'}}>
        <defs>
          <pattern id="lavaP1" patternUnits="userSpaceOnUse" width={688} height={384} patternTransform={`translate(${t * 22} ${t * 9})`}><image href={S2('tex/lava.jpg')} width={688} height={384} /></pattern>
          <pattern id="lavaP2" patternUnits="userSpaceOnUse" width={917} height={512} patternTransform={`translate(${-t * 31} ${t * 5}) rotate(12)`}><image href={S2('tex/lava.jpg')} width={917} height={512} /></pattern>
          <linearGradient id="lavaShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff2a8" stopOpacity={0.35} /><stop offset="0.25" stopColor="#ff8c1a" stopOpacity={0} /><stop offset="1" stopColor="#3a0800" stopOpacity={0.45} /></linearGradient>
          <radialGradient id="erGlow"><stop offset="0" stopColor="#ffe48a" stopOpacity={0.9} /><stop offset="0.4" stopColor="#ff7a1a" stopOpacity={0.5} /><stop offset="1" stopColor="#ff3d00" stopOpacity={0} /></radialGradient>
          <radialGradient id="redG"><stop offset="0" stopColor="#ff2a2a" stopOpacity={0.8} /><stop offset="1" stopColor="#ff0000" stopOpacity={0} /></radialGradient>
          <radialGradient id="greenG"><stop offset="0" stopColor="#5dff8f" stopOpacity={0.7} /><stop offset="1" stopColor="#00ff55" stopOpacity={0} /></radialGradient>
          <radialGradient id="warmG"><stop offset="0" stopColor="#ffd98a" stopOpacity={0.8} /><stop offset="1" stopColor="#ffb347" stopOpacity={0} /></radialGradient>
          <linearGradient id="chocoG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8a4b25" /><stop offset="1" stopColor="#4a2510" /></linearGradient>
        </defs>
      </svg>
      <AbsoluteFill style={{transform: world, transformOrigin: '0 0', filter: trBlur > 0.5 ? `blur(${trBlur}px)` : undefined, opacity: trOp}}>
        {worldContent}
        <AbsoluteFill style={{background: grade, pointerEvents: 'none'}} />
      </AbsoluteFill>
      {/* speech bubbles (screen space) */}
      {cur && !narr && !pilot && sc.kind !== '3d' && (() => {
        const lines = D.lines.filter((l: any) => t >= l.t && t < l.t + l.d && l.si === sc.i && !['NARR', 'NEWS', 'PILOT'].includes(l.who));
        const show = lines.length > 1 && lines[0].grp ? [lines[0]] : lines.slice(0, 1);
        return show.map((l: any) => {const p = pos[l.who]; if (!p || p.hide) return null; const sx = (p.x - camX) * camS + W / 2 + trX, sy = (p.y - p.r * 2.0 - camY) * camS + H / 2;
          return <Bubble key={l.t} x={sx} y={sy} line={l.grp ? {...l, txt: l.txt} : l} t={t} />;});
      })()}
      {cur && sc.kind === '3d' && !narr && (
        <div style={{position: 'absolute', left: '50%', bottom: 70, transform: `translateX(-50%) scale(${pop((t - cur.t) * 5)})`, display: 'flex', alignItems: 'center', gap: 14}}>
          <Img src={S2('balls/' + cur.who.toLowerCase() + '.png')} style={{width: 90}} />
          <div style={{background: '#fff', border: '5px solid #111', borderRadius: 22, padding: '10px 26px', fontFamily: FONT, fontSize: 40, maxWidth: 1100}}>{cur.txt.toUpperCase()}</div></div>
      )}
      {narr && (
        <div style={{position: 'absolute', left: 220, right: 220, top: narr.who === 'NEWS' ? 700 : 150, textAlign: 'center'}}>
          <div style={{display: 'inline-block', background: narr.who === 'NEWS' ? 'rgba(214,40,40,0.92)' : 'rgba(15,12,10,0.84)', border: '4px solid ' + (narr.who === 'NEWS' ? '#fff' : '#ffb347'), borderRadius: 20, padding: '14px 30px', color: '#fff', fontFamily: FONT, fontSize: 40, lineHeight: 1.15}}>
            {narr.who === 'NEWS' && <span style={{color: '#ffd23f'}}>📺 TV: </span>}{narr.txt.toUpperCase()}
          </div></div>
      )}
      {pilot && (
        <div style={{position: 'absolute', right: 40, top: 230, width: 600, transform: `scale(${pop((t - pilot.t) * 5)})`, transformOrigin: '100% 0'}}>
          <div style={{background: '#1f2a36', border: '5px solid #ffd23f', borderRadius: 22, padding: '12px 22px', color: '#fff', boxShadow: '0 8px 0 rgba(0,0,0,0.4)', fontFamily: FONT}}>
            <div style={{fontSize: 26, color: '#ffd23f'}}>📻 RESCUE PILOT</div><div style={{fontSize: 36, lineHeight: 1.12}}>{pilot.txt.toUpperCase()}</div></div></div>
      )}
      <HUD t={t} sc={sc} />
      <Overlays t={t} sc={sc} pos={pos} cur={cur} />
      {flashA > 0 && <AbsoluteFill style={{background: '#fff', opacity: flashA}} />}
      {lavaFlash > 0 && <AbsoluteFill style={{background: 'radial-gradient(#ffe48a,#ff5a00)', opacity: lavaFlash}} />}
      {fadeIn > 0 && <AbsoluteFill style={{background: '#000', opacity: fadeIn}} />}
    </AbsoluteFill>
  );
};
