import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame, interpolate, Easing} from 'remotion';
import '@fontsource/lilita-one';
import TL from './timeline.json';

const D: any = TL;
const FONT = '"Lilita One", sans-serif';
const W = 1920, H = 1080;
export const LAVA_FRAMES: number = D.frames;
const GROUND = 862;
const BGMAP: Record<string, string> = {kitchen: 'buffet', corridor: 'stairs', lobby: 'buffet'};

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (v: number) => Easing.inOut(Easing.cubic)(clamp(v));
const pop = (v: number) => Easing.out(Easing.back(2.2))(clamp(v));
const hash = (n: number) => {const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x);};
const lc = (c: string) => c.toLowerCase();

const sceneAt = (t: number) => {
  const S = D.scenes;
  for (let i = S.length - 1; i >= 0; i--) if (t >= S[i].t0) return S[i];
  return S[0];
};

// lava level of scene at time t
const lavaAt = (sc: any, t: number) => {
  const ks = D.lava.filter((k: any) => k[2] === sc.i);
  let lv = 0;
  for (let i = 0; i < ks.length; i++) {
    const [tk, v] = ks[i];
    if (t < tk) break;
    const prev = i > 0 ? ks[i - 1][1] : 0;
    lv = prev + (v - prev) * ease((t - tk) / 1.6);
  }
  return lv;
};
const frontX = (lv: number) => -80 + lv * 1500;

const evIn = (k: string, t: number, win: number) => D.events.filter((e: any) => e.k === k && t >= e.t && t < e.t + win);

// ---------- countryball ----------
const Hat: React.FC<{c: string; r: number}> = ({c, r}) => {
  const s = r / 60;
  if (c === 'US') return (<g transform={`translate(0,${-r * 0.78}) scale(${s})`}>
    <ellipse cx={0} cy={8} rx={78} ry={16} fill="#8a5a2b" stroke="#111" strokeWidth={5} />
    <path d="M-40 8 Q-44 -40 -16 -44 Q0 -30 16 -44 Q44 -40 40 8 Z" fill="#9c6a35" stroke="#111" strokeWidth={5} />
    <rect x={-40} y={-6} width={80} height={10} fill="#4a2e14" /></g>);
  if (c === 'MX') return (<g transform={`translate(0,${-r * 0.8}) scale(${s})`}>
    <ellipse cx={0} cy={10} rx={92} ry={18} fill="#e9c46a" stroke="#111" strokeWidth={5} />
    <path d="M-34 10 Q-30 -52 0 -56 Q30 -52 34 10 Z" fill="#f4d58d" stroke="#111" strokeWidth={5} />
    <path d="M-30 -2 L30 -2" stroke="#c0392b" strokeWidth={8} /></g>);
  if (c === 'FR') return (<g transform={`translate(0,${-r * 0.86}) scale(${s})`}>
    <ellipse cx={0} cy={0} rx={52} ry={20} fill="#1d1d2b" stroke="#111" strokeWidth={5} />
    <rect x={-3} y={-30} width={6} height={14} fill="#1d1d2b" /></g>);
  if (c === 'GB') return (<g transform={`translate(0,${-r * 0.82}) scale(${s})`}>
    <ellipse cx={0} cy={6} rx={50} ry={12} fill="#1b1b1b" stroke="#111" strokeWidth={5} />
    <rect x={-32} y={-62} width={64} height={68} fill="#222" stroke="#111" strokeWidth={5} />
    <rect x={-32} y={-10} width={64} height={10} fill="#a3202b" /></g>);
  return null;
};

export const Ball: React.FC<{c: string; r: number; look?: number; blink?: boolean; scared?: boolean; talk?: boolean; stone?: number; t: number; seed: number}> =
  ({c, r, look = 0, blink, scared, talk, stone = 0, t, seed}) => {
    const id = `b${c}${seed}`;
    const eyeR = r * 0.27, ey = -r * 0.12, ex = r * 0.3;
    const px = look * eyeR * 0.45;
    const open = blink ? 0.12 : talk ? 1.08 : 1;
    const gray = stone > 0;
    return (
      <svg width={r * 2.6} height={r * 2.8} viewBox={`${-r * 1.3} ${-r * 1.6} ${r * 2.6} ${r * 2.8}`} style={{overflow: 'visible'}}>
        <defs>
          <clipPath id={id}><circle cx={0} cy={0} r={r} /></clipPath>
          <radialGradient id={id + 'g'} cx="35%" cy="30%" r="75%">
            <stop offset="0%" stopColor="#fff" stopOpacity={0.35} /><stop offset="55%" stopColor="#fff" stopOpacity={0} /><stop offset="100%" stopColor="#000" stopOpacity={0.35} />
          </radialGradient>
        </defs>
        <ellipse cx={0} cy={r * 0.98} rx={r * 0.8} ry={r * 0.16} fill="#000" opacity={0.3} />
        <g clipPath={`url(#${id})`} style={{filter: gray ? `grayscale(${stone}) brightness(${1 + 0.1 * stone}) contrast(${1 - 0.1 * stone})` : undefined}}>
          <image href={staticFile(`lava/flags/${lc(c)}.svg`)} x={-r} y={-r} width={r * 2} height={r * 2} preserveAspectRatio="xMidYMid slice" />
          {gray && <rect x={-r} y={-r} width={2 * r} height={2 * r} fill="#b9b4ac" opacity={0.5 * stone} />}
          <circle cx={0} cy={0} r={r} fill={`url(#${id}g)`} />
          {gray && stone > 0.5 && <g stroke="#3b3936" strokeWidth={r * 0.05} fill="none" opacity={stone}>
            <path d={`M${-r * 0.6} ${-r * 0.7} L${-r * 0.3} ${-r * 0.2} L${-r * 0.5} ${r * 0.2} L${-r * 0.1} ${r * 0.7}`} />
            <path d={`M${r * 0.5} ${-r * 0.8} L${r * 0.3} ${-r * 0.3} L${r * 0.6} ${r * 0.1}`} />
          </g>}
        </g>
        <circle cx={0} cy={0} r={r} fill="none" stroke="#111" strokeWidth={Math.max(4, r * 0.07)} />
        {!gray && <Hat c={c} r={r} />}
        {gray && stone > 0.6 ? (
          <g stroke="#2b2a28" strokeWidth={r * 0.07} strokeLinecap="round" fill="none">
            <path d={`M${-ex - eyeR * 0.8} ${ey} Q${-ex} ${ey + eyeR * 0.6} ${-ex + eyeR * 0.8} ${ey}`} />
            <path d={`M${ex - eyeR * 0.8} ${ey} Q${ex} ${ey + eyeR * 0.6} ${ex + eyeR * 0.8} ${ey}`} />
          </g>
        ) : (
          [-1, 1].map((s) => (
            <g key={s} transform={`translate(${s * ex},${ey})`}>
              <ellipse cx={0} cy={0} rx={eyeR} ry={eyeR * 1.15 * open} fill="#fff" stroke="#111" strokeWidth={r * 0.06} />
              {!blink && <circle cx={px} cy={scared ? -eyeR * 0.15 : eyeR * 0.08} r={eyeR * (scared ? 0.32 : 0.42)} fill="#111" />}
            </g>
          ))
        )}
        {scared && !gray && <path d={`M${r * 0.85} ${-r * 0.55} q${r * 0.12} ${r * 0.22} 0 ${r * 0.3} q${-r * 0.12} ${-r * 0.08} 0 ${-r * 0.3}`} fill="#7fd3ff" stroke="#1d6fa3" strokeWidth={3} transform={`translate(0,${(t * 30 % 20) * r * 0.012})`} />}
      </svg>
    );
  };

// ---------- lava ----------
const LavaLayer: React.FC<{lv: number; t: number}> = ({lv, t}) => {
  if (lv <= 0.001) return null;
  const fx = frontX(lv);
  const top = GROUND - 30;
  const pts: string[] = [];
  for (let y = top; y <= H + 10; y += 20) {
    const w = Math.sin(y * 0.05 + t * 3) * 14 + Math.sin(y * 0.13 - t * 2) * 7;
    pts.push(`${fx + w + (y - top) * 0.25},${y}`);
  }
  const surf: string[] = [];
  for (let x = -60; x <= fx; x += 30) surf.push(`${x},${top + Math.sin(x * 0.03 + t * 2.4) * 6}`);
  const d = `M-60 ${H + 20} L${surf.join(' L')} L${pts.join(' L')} L-60 ${H + 20} Z`;
  return (
    <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0}}>
      <defs>
        <linearGradient id="lavg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe066" /><stop offset="0.12" stopColor="#ff9a1f" /><stop offset="0.5" stopColor="#f04a12" /><stop offset="1" stopColor="#a3180b" />
        </linearGradient>
        <radialGradient id="lglow" cx="0" cy="1" r="1"><stop offset="0" stopColor="#ff7a1a" stopOpacity={0.55} /><stop offset="1" stopColor="#ff3d00" stopOpacity={0} /></radialGradient>
      </defs>
      <rect x={-200} y={GROUND - 600} width={fx + 700} height={900} fill="url(#lglow)" />
      <path d={d} fill="url(#lavg)" stroke="#5a0d05" strokeWidth={6} />
      {Array.from({length: 18}).map((_, i) => {
        const bx = -40 + hash(i) * (fx + 40), by = top + 40 + hash(i + 9) * 160;
        const ph = (t * (0.6 + hash(i + 3)) + hash(i + 5)) % 1;
        if (bx > fx - 20) return null;
        return <circle key={i} cx={bx} cy={by} r={6 + 18 * ph} fill="none" stroke="#ffd24a" strokeWidth={4} opacity={1 - ph} />;
      })}
      {Array.from({length: 10}).map((_, i) => {
        const ph = (t * 0.5 + hash(i + 20)) % 1;
        const ex = -40 + hash(i + 30) * (fx + 20);
        return <circle key={'e' + i} cx={ex + Math.sin(t + i) * 20} cy={top - ph * 300} r={4} fill="#ffb347" opacity={(1 - ph) * 0.9} />;
      })}
    </svg>
  );
};

// ---------- text helpers ----------
const Stroke: React.FC<{txt: string; size: number; fill?: string; sw?: number; shadow?: string}> = ({txt, size, fill = '#FFD23F', sw = 10, shadow = '#d62828'}) => (
  <div style={{fontFamily: FONT, fontSize: size, color: fill, WebkitTextStroke: `${sw}px #111`, paintOrder: 'stroke fill', textShadow: `0 ${size * 0.07}px 0 ${shadow}`, lineHeight: 1, whiteSpace: 'nowrap'}}>{txt}</div>
);

const Bubble: React.FC<{x: number; y: number; txt: string; prog: number; tail?: boolean; color?: string}> = ({x, y, txt, prog, tail = true, color = '#fff'}) => {
  const words = txt.toUpperCase();
  const n = Math.ceil(words.length * clamp(prog));
  const shown = words.slice(0, n);
  const fs = words.length > 70 ? 30 : 34;
  const est = Math.min(620, Math.max(220, words.length * fs * 0.52 / Math.max(1, Math.ceil(words.length * fs * 0.52 / 620)) + 60));
  const bx = clamp(x - est / 2, 24, W - est - 24);
  const s = pop(prog * 6);
  return (
    <div style={{position: 'absolute', left: bx, bottom: H - y, width: est, transform: `scale(${s})`, transformOrigin: `${x - bx}px 100%`}}>
      <div style={{background: color, border: '5px solid #111', borderRadius: 26, padding: '16px 24px', fontFamily: FONT, fontSize: fs, color: '#111', lineHeight: 1.12, boxShadow: '0 8px 0 rgba(0,0,0,0.35)', minHeight: fs * 1.12}}>
        <span>{shown}</span><span style={{opacity: 0}}>{words.slice(n)}</span>
      </div>
      {tail && <svg width={50} height={30} style={{position: 'absolute', left: clamp(x - bx - 25, 20, est - 70), top: '100%', marginTop: -6}}>
        <path d="M0 0 L25 28 L50 0 Z" fill={color} stroke="#111" strokeWidth={5} strokeLinejoin="round" /><rect x={3} y={0} width={44} height={6} fill={color} /></svg>}
    </div>
  );
};

// ---------- main ----------
export const LavaHotel: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / D.fps;
  const sc = sceneAt(t);
  const st = t - sc.t0;
  const scDur = sc.t1 - sc.t0;
  let lv = lavaAt(sc, t);

  // helicopter fly-away in last scene
  const heliEv = sc.bg === 'helipad' ? D.events.find((e: any) => e.k === 'big' && e.txt.startsWith('VRRR')) : null;
  const flying = heliEv && t > heliEv.t + 1.2;
  const bgName = flying ? 'exterior' : (BGMAP[sc.bg] && !HAS[sc.bg] ? BGMAP[sc.bg] : sc.bg);
  if (flying) lv = 0;

  // members
  const statuesHere = D.statues.filter((s: any) => s[1] === sc.i && t >= s[2]);
  const deadNow = new Set(D.statues.filter((s: any) => t >= s[2]).map((s: any) => s[0]));
  const members: string[] = [...sc.victims.filter((v: string) => sc.alive.includes(v)), ...sc.alive.filter((c: string) => !sc.victims.includes(c))];
  const n = members.length;
  const fx = frontX(lv);
  const nv = sc.victims.length;
  const layout = (c: string, tt: number) => {
    const lvv = lavaAt(sc, tt);
    const fxx = frontX(lvv);
    const vi = sc.victims.indexOf(c);
    if (vi >= 0) {
      const dt = D.statues.find((s: any) => s[0] === c);
      const tt2 = dt && tt > dt[2] ? dt[2] : tt;
      const f2 = frontX(lavaAt(sc, tt2));
      return Math.max(190 + vi * 120, f2 - 10 + vi * 120);
    }
    const left = Math.max(190 + nv * 130, fxx + 140 + (nv ? 60 : 0));
    const right = W - 90;
    const others = members.filter((m) => !sc.victims.includes(m));
    const i = others.indexOf(c);
    const m = others.length;
    const sp = Math.min(150, (right - left) / Math.max(1, m - 1));
    return left + i * sp + Math.max(0, (right - left) - sp * (m - 1)) / 2;
  };
  const spacing = Math.min(150, (W - 200 - Math.max(0, fx)) / Math.max(1, n - 1));
  const R = clamp(spacing * 0.46, 38, 62);

  // current line
  const cur = D.lines.find((l: any) => t >= l.t && t < l.t + l.d + 0.12);
  const curIdx = cur ? D.lines.indexOf(cur) : -1;
  const lastLine = [...D.lines].reverse().find((l: any) => l.t <= t);
  const speakerX = (l: any) => (l && members.includes(l.who) ? layout(l.who, l.t) : W / 2);
  // camera
  const prevLine = lastLine ? D.lines[D.lines.indexOf(lastLine) - 1] : null;
  const camT = (l: any) => (l && members.includes(l.who) && l.si === sc.i ? {s: 1.09, x: speakerX(l)} : {s: 1.03, x: W / 2});
  const a = prevLine && prevLine.si === sc.i ? camT(prevLine) : {s: 1.03, x: W / 2};
  const b = lastLine && lastLine.si === sc.i ? camT(lastLine) : a;
  const k = lastLine ? ease((t - lastLine.t) / 0.6) : 1;
  let camS = a.s + (b.s - a.s) * k, camX = a.x + (b.x - a.x) * k;
  camX = W / 2 + (camX - W / 2) * 0.35;
  // quake
  const qk = evIn('quake', t, 0.9).length + evIn('big', t, 0.4).filter((e: any) => /BOOM|BAM|VRRR|CRACK/.test(e.txt)).length;
  const shx = qk ? Math.sin(t * 90) * 14 : 0, shy = qk ? Math.cos(t * 77) * 10 : 0;
  // transition in
  const tin = sc.i > 0 ? clamp(st / 0.45) : 1;
  const slide = (1 - ease(tin)) * 300;
  const worldTf = `translate(${shx + slide}px,${shy}px) scale(${camS}) translateX(${(W / 2 - camX) * 0.25}px)`;

  const enterEv = D.events.find((e: any) => e.k === 'enter' && e.t >= sc.t0 && e.t < sc.t1);
  const enterT = enterEv ? enterEv.t : sc.t0;

  return (
    <AbsoluteFill style={{background: '#000', overflow: 'hidden', fontFamily: FONT}}>
      <AbsoluteFill style={{transform: worldTf, transformOrigin: `${camX}px ${GROUND - 200}px`, opacity: tin < 1 ? 0.3 + 0.7 * tin : 1}}>
        <Img src={staticFile(`lava/bg/${bgName}.jpg`)} style={{width: W, height: H, transform: `scale(${1.02 + 0.02 * Math.sin(st * 0.15)})`}} />
        {/* lava glow tint */}
        {lv > 0 && <AbsoluteFill style={{background: `radial-gradient(ellipse at 0% 100%, rgba(255,90,0,${0.35 * lv + 0.1}) 0%, rgba(255,60,0,0) 60%)`}} />}
        {/* statues (behind lava edge) */}
        {!flying && <LavaLayer lv={lv} t={t} />}
        {!flying && statuesHere.map((s: any) => {
          const x = layout(s[0], s[2]);
          const p = clamp((t - s[2]) / 0.8);
          return <div key={s[0]}>
            <div style={{position: 'absolute', left: x - R * 1.3, top: GROUND - R * 1.6, width: R * 2.6, height: R * 1.95, overflow: 'hidden'}}>
              <div style={{transform: `translateY(${p * R * 0.42}px)`}}><Ball c={s[0]} r={R} t={t} seed={1} stone={p} /></div></div>
            <div style={{position: 'absolute', left: x - R * 1.15, top: GROUND + R * 0.22, width: R * 2.3, height: R * 0.32, borderRadius: '50%', background: 'radial-gradient(ellipse, #ffe066 0%, #ff8a1a 45%, #e0400f 100%)', border: '4px solid #5a0d05', opacity: p}} />
          </div>;
        })}
        {/* alive balls */}
        {!flying && members.map((c, i) => {
          if (deadNow.has(c)) return null;
          let x = layout(c, t);
          const ent = t - enterT - i * 0.05;
          if (sc.i > 0) x -= (1 - Easing.out(Easing.cubic)(clamp(ent / 0.7))) * 1500;
          const talking = cur && cur.who === c;
          const hop = talking ? Math.abs(Math.sin((t - cur.t) * 9)) * 16 : Math.abs(Math.sin(t * 2.2 + i)) * 3;
          const enterHop = ent < 0.7 && sc.i > 0 ? Math.abs(Math.sin(ent * 14)) * 30 : 0;
          const lookTo = cur ? Math.sign(speakerX(cur) - x) : 0;
          const blink = ((t + hash(i) * 4) % 3.7) < 0.12;
          const scared = lv > 0.2 || (cur && /!/.test(cur.txt) && Math.abs(speakerX(cur) - x) < 300);
          // heli boarding
          let y = GROUND - R * 1.6 - hop - enterHop;
          let sc2 = 1;
          if (heliEv && t > heliEv.t - 0.2) {const p = ease((t - heliEv.t + 0.2 - i * 0.04) / 1.0); x = x + (1460 - x) * p; y = y + (700 - y) * p; sc2 = 1 - 0.7 * p;}
          return (<div key={c} style={{position: 'absolute', left: x - R * 1.3, top: y, transform: `scale(${sc2}) scaleY(${talking ? 1 + Math.sin((t - cur.t) * 18) * 0.03 : 1})`, transformOrigin: '50% 80%'}}>
            <Ball c={c} r={R} look={c === cur?.who ? 0 : lookTo} blink={blink} scared={!!scared} talk={!!talking} t={t} seed={0} />
          </div>);
        })}
        {flying && <Heli t={t - heliEv.t - 1.2} alive={sc.alive} />}
      </AbsoluteFill>

      {/* speech */}
      {cur && cur.who !== 'NARR' && cur.who !== 'PILOT' && (() => {
        let x = layout(cur.who, t), y = GROUND - R * 1.6 - 18;
        if (flying) {const hp = heliPos(t - heliEv.t - 1.2); x = hp.x; y = Math.max(330, hp.y - 110);}
        x = W / 2 + (x - W / 2) * camS + (W / 2 - camX) * 0.25 * camS;
        return <Bubble x={x} y={y} txt={cur.txt} prog={(t - cur.t) / (cur.d * 0.82)} />;
      })()}
      {cur && cur.who === 'NARR' && (
        <div style={{position: 'absolute', left: 260, right: 260, top: 150, textAlign: 'center'}}>
          <div style={{display: 'inline-block', background: 'rgba(15,12,10,0.82)', border: '4px solid #ffb347', borderRadius: 22, padding: '18px 34px', color: '#fff', fontSize: 44, lineHeight: 1.15}}>
            {cur.txt.toUpperCase().slice(0, Math.ceil(cur.txt.length * clamp((t - cur.t) / (cur.d * 0.85))))}
          </div>
        </div>)}
      {cur && cur.who === 'PILOT' && (
        <div style={{position: 'absolute', right: 60, top: 190, width: 620, transform: `scale(${pop((t - cur.t) * 5)})`, transformOrigin: '100% 0'}}>
          <div style={{background: '#1f2a36', border: '5px solid #ffd23f', borderRadius: 22, padding: '14px 22px', color: '#fff', boxShadow: '0 8px 0 rgba(0,0,0,0.4)'}}>
            <div style={{fontSize: 26, color: '#ffd23f'}}>📻 RESCUE PILOT</div>
            <div style={{fontSize: 36, lineHeight: 1.12}}>{cur.txt.toUpperCase()}</div>
          </div>
        </div>)}

      <HUD t={t} sc={sc} deadNow={deadNow} />
      <Overlays t={t} />
    </AbsoluteFill>
  );
};

const HAS: Record<string, boolean> = {exterior: true, buffet: true, casino: true, gym: true, helipad: true, karaoke: true, laundry: true, pool: true, stairs: true, kitchen: true, corridor: true, lobby: true};

const heliPos = (u: number) => {
  const p = clamp(u / 14);
  return {x: 1250 - 520 * p + Math.sin(u * 1.5) * 20, y: 560 - 140 * p + Math.sin(u * 2.3) * 12, s: 1 - 0.2 * p};
};
const Heli: React.FC<{t: number; alive: string[]}> = ({t, alive}) => {
  const {x, y, s} = heliPos(t);
  const blade = Math.sin(t * 60);
  return (
    <div style={{position: 'absolute', left: x - 230, top: y - 120, transform: `scale(${s}) rotate(-6deg)`}}>
      <svg width={460} height={240} viewBox="-230 -120 460 240">
        <rect x={-200 * Math.abs(blade)} y={-98} width={400 * Math.abs(blade)} height={10} rx={5} fill="#222" />
        <rect x={-6} y={-90} width={12} height={30} fill="#333" />
        <path d="M-150 -60 Q-160 40 -60 50 L110 50 Q170 40 170 -10 Q160 -60 80 -64 Z" fill="#e63946" stroke="#111" strokeWidth={6} />
        <path d="M110 -10 L220 -30 L225 -10 L120 10 Z" fill="#e63946" stroke="#111" strokeWidth={5} />
        <rect x={-130} y={-48} width={210} height={54} rx={16} fill="#bfe6ff" stroke="#111" strokeWidth={5} />
        <path d="M-100 60 L-120 85 M60 60 L80 85 M-140 85 L110 85" stroke="#111" strokeWidth={7} fill="none" />
      </svg>
      <div style={{position: 'absolute', left: 104, top: 78, display: 'flex', gap: 1}}>
        {alive.slice(0, 9).map((c) => <img key={c} src={staticFile(`lava/flags/${lc(c)}.svg`)} style={{width: 22, height: 22, borderRadius: 11, border: '2px solid #111'}} />)}
      </div>
    </div>
  );
};

// ---------- HUD ----------
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const HUD: React.FC<{t: number; sc: any; deadNow: Set<string>}> = ({t, sc, deadNow}) => {
  const S = D.scenes;
  const tA = S[1].t0, tB = S[S.length - 1].t0;
  const rem = 900 * (1 - clamp((t - tA) / (tB - tA)));
  const aliveN = 16 - deadNow.size;
  const urgent = rem < 120;
  const box = {background: 'rgba(18,16,22,0.88)', border: '3px solid #2c2a33', borderRadius: 16, color: '#fff', boxShadow: '0 6px 0 rgba(0,0,0,0.35)'} as const;
  return (
    <>
      <div style={{position: 'absolute', left: 36, top: 28, ...box, padding: '10px 22px'}}>
        <div style={{fontSize: 40, color: '#ff8c1a', letterSpacing: 1}}>LAVA HOTEL</div>
      </div>
      <div style={{position: 'absolute', left: 36, top: 98, ...box, padding: '6px 22px', textAlign: 'center', minWidth: 196}}>
        <div style={{fontSize: 20, color: '#cfd3dc'}}>{rem > 0 ? 'HELICOPTER IN' : 'HELICOPTER'}</div>
        <div style={{fontSize: 52, color: urgent ? (Math.floor(t * 2) % 2 ? '#ff4d4d' : '#fff') : '#fff', lineHeight: 1}}>{rem > 0 ? fmt(rem) : 'LANDED'}</div>
      </div>
      <div style={{position: 'absolute', left: 40, top: 194, fontSize: 16, color: '#fff', opacity: 0.75, WebkitTextStroke: '3px #000', paintOrder: 'stroke fill'}}>FICTIONAL STORY · JUST FOR FUN</div>
      <div style={{position: 'absolute', right: 36, top: 28, ...box, padding: '10px 22px', width: 360, display: 'flex', justifyContent: 'space-between'}}>
        <span style={{fontSize: 36}}>SURVIVORS</span><span style={{fontSize: 36}}>{aliveN}/16</span>
      </div>
      <div style={{position: 'absolute', right: 36, top: 98, ...box, padding: '8px 22px', width: 360, display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
        <span style={{fontSize: 30, color: '#ff8c1a'}}>LAVA</span><span style={{fontSize: 26, color: '#ffd9b0'}}>{sc.floor ? sc.floor.split(' - ')[0] : 'BASEMENT'}</span>
      </div>
      <div style={{position: 'absolute', left: '50%', bottom: 22, transform: 'translateX(-50%)', ...box, padding: '10px 18px', display: 'flex', gap: 12}}>
        {D.all.map((c: string) => {
          const dead = deadNow.has(c);
          return <div key={c} style={{position: 'relative', width: 44, height: 44}}>
            <img src={staticFile(`lava/flags/${lc(c)}.svg`)} style={{width: 44, height: 44, borderRadius: 22, border: '3px solid #111', filter: dead ? 'grayscale(1) brightness(0.6)' : 'none'}} />
            {dead && <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 30, color: '#ddd', WebkitTextStroke: '3px #111', paintOrder: 'stroke fill'}}>🗿</div>}
          </div>;
        })}
      </div>
    </>
  );
};

// ---------- overlays ----------
const Overlays: React.FC<{t: number}> = ({t}) => {
  const out: React.ReactNode[] = [];
  for (const e of D.events) {
    const u = t - e.t;
    if (u < 0) continue;
    if (e.k === 'floor' && u < 2.6) {
      const y = u < 0.4 ? -140 + 140 * pop(u / 0.4) : u > 2.2 ? -140 * ease((u - 2.2) / 0.4) : 0;
      out.push(<div key={'f' + e.t} style={{position: 'absolute', left: '50%', top: 200 + y, transform: 'translateX(-50%)'}}>
        <div style={{background: 'repeating-linear-gradient(-45deg,#ffd23f 0 26px,#111 26px 52px)', padding: 8, borderRadius: 14}}>
          <div style={{background: '#111', color: '#ffd23f', fontSize: 50, padding: '6px 36px', borderRadius: 8, whiteSpace: 'nowrap'}}>{e.txt}</div></div></div>);
    }
    if (e.k === 'big' && u < 1.0) {
      const x = 560 + hash(e.t) * 800, y = 330 + hash(e.t + 1) * 180;
      const s = pop(u / 0.25) * (1 + 0.05 * u), op = u > 0.8 ? 1 - (u - 0.8) / 0.2 : 1;
      out.push(<div key={'b' + e.t} style={{position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) scale(${s}) rotate(${(hash(e.t + 2) - 0.5) * 16}deg)`, opacity: op}}>
        <Stroke txt={e.txt} size={e.txt.length > 14 ? 92 : 128} /></div>);
    }
    if (e.k === 'banner' && u < 3.0) {
      const s = pop(u / 0.3), op = u > 2.6 ? 1 - (u - 2.6) / 0.4 : 1;
      out.push(<div key={'n' + e.t} style={{position: 'absolute', left: '50%', top: 300, transform: `translateX(-50%) scale(${s}) rotate(-2deg)`, opacity: op, textAlign: 'center'}}>
        <div style={{background: '#d62828', border: '6px solid #fff', borderRadius: 18, padding: '14px 44px', boxShadow: '0 10px 0 rgba(0,0,0,0.4)'}}>
          <div style={{fontSize: 64, color: '#fff', whiteSpace: 'nowrap'}}>{e.txt}</div>
          <div style={{fontSize: 30, color: '#ffe2e2', maxWidth: 1300}}>{e.sub}</div></div></div>);
    }
    if (e.k === 'cta' && u < 4.0) {
      const s = pop(u / 0.3), op = u > 3.6 ? 1 - (u - 3.6) / 0.4 : 1;
      out.push(<div key={'c' + e.t} style={{position: 'absolute', left: '50%', top: 190, transform: `translateX(-50%) scale(${s})`, opacity: op}}>
        <div style={{background: '#ffd23f', border: '5px solid #111', borderRadius: 999, padding: '10px 34px', fontSize: 38, color: '#111', whiteSpace: 'nowrap', boxShadow: '0 6px 0 rgba(0,0,0,0.35)'}}>💬 {e.txt.toUpperCase()}</div></div>);
    }
    if (e.k === 'rules' && u < 9.5) {
      const s = pop(u / 0.35), op = u > 9.1 ? 1 - (u - 9.1) / 0.4 : 1;
      const R = ['LAVA TOUCHES YOU = YOU TURN TO STONE', 'THE LAVA ONLY GOES UP', 'HELICOPTER ON THE ROOF IN 15:00', 'NOT ENOUGH SEATS FOR EVERYONE'];
      out.push(<div key="rules" style={{position: 'absolute', left: '50%', top: 250, transform: `translateX(-50%) scale(${s}) rotate(1.5deg)`, opacity: op}}>
        <div style={{background: '#fff8e1', border: '6px solid #111', borderRadius: 20, padding: '22px 40px', width: 980, boxShadow: '0 12px 0 rgba(0,0,0,0.4)'}}>
          <div style={{fontSize: 56, color: '#d62828', textAlign: 'center'}}>🌋 HOTEL RULES</div>
          {R.map((r, i) => <div key={i} style={{fontSize: 40, color: '#111', opacity: clamp((u - 0.5 - i * 0.9) / 0.3), marginTop: 8}}>{i + 1}. {r}</div>)}
        </div></div>);
    }
    if (e.k === 'stone' && u < 0.5) {
      out.push(<AbsoluteFill key={'s' + e.t} style={{background: '#fff', opacity: 0.55 * (1 - u / 0.5)}} />);
    }
    if (e.k === 'end') {
      const s = pop(u / 0.3);
      const statues = D.statues.map((x: any) => x[0]);
      out.push(<AbsoluteFill key="end" style={{background: `rgba(10,8,14,${0.55 * clamp(u / 0.3)})`, alignItems: 'center', justifyContent: 'center'}}>
        <div style={{transform: `scale(${s})`, textAlign: 'center'}}>
          <Stroke txt="WHICH STATUE DO WE SAVE" size={88} />
          <Stroke txt="IN PART 2?" size={110} fill="#fff" />
          <div style={{display: 'flex', gap: 18, justifyContent: 'center', marginTop: 30}}>
            {statues.map((c: string, i: number) => <div key={c} style={{transform: `scale(${pop((u - 0.3 - i * 0.08) / 0.3)})`}}><Ball c={c} r={54} t={t} seed={3} stone={0.55} /></div>)}
          </div>
          <div style={{marginTop: 18, display: 'inline-block', background: '#ffd23f', border: '5px solid #111', borderRadius: 999, padding: '10px 40px', fontSize: 46}}>💬 COMMENT NOW!</div>
        </div></AbsoluteFill>);
    }
  }
  return <>{out}</>;
};
