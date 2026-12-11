import React, {useEffect, useState} from 'react';
import {AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame, delayRender, continueRender} from 'remotion';
import '@fontsource/inter/700.css';
import '@fontsource/inter/900.css';
import raw from './torneo3.json';
const FONT_CSS = `@font-face{font-family:'Anton';src:url(${staticFile('futbol/anton.woff2')}) format('woff2');font-weight:400;font-style:normal;}`;

const D = raw as any;
const FPS = 30;
const X0 = 100, X1 = 1600, Y0 = 220, Y1 = 960, YM = 590, GH = 72, R = 22, RB = 9;
const ANTON = 'Anton, Impact, sans-serif';
const INTER = 'Inter, Arial, sans-serif';
const NAME: Record<string, string> = D.names;
const AB: Record<string, string> = {ES: 'ESP', IT: 'ITA', BR: 'BRA', FR: 'FRA', NL: 'NED', AR: 'ARG', PT: 'POR', GB: 'ING'};
const KIT: Record<string, string> = {ES: '#e0102a', IT: '#1f6fd1', BR: '#ffd400', FR: '#1d2f8c', NL: '#ff7a00', AR: '#5fb2f0', PT: '#0a7a3a', GB: '#ffffff'};
const ALL = ['ES', 'IT', 'BR', 'FR', 'NL', 'AR', 'PT', 'GB'];
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const outBack = (u: number) => {const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);};
const ease = (u: number) => u * u * (3 - 2 * u);
const fu = (c: string) => staticFile(`futbol/flags/${c === 'GB' ? 'gb-eng' : c.toLowerCase()}.svg`);
const stroke = (w: number): React.CSSProperties => ({WebkitTextStroke: `${w}px #000`, paintOrder: 'stroke fill' as any});

const Flag: React.FC<{c: string; size: number; border?: number; style?: React.CSSProperties}> = ({c, size, border = 4, style}) => (
  <div style={{width: size, height: size, borderRadius: '50%', overflow: 'hidden', border: `${border}px solid ${KIT[c] === '#ffffff' ? '#ddd' : 'white'}`,
    boxShadow: '0 8px 22px rgba(0,0,0,.5)', flexShrink: 0, background: '#222', ...style}}>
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

// ======================= CAMPO =======================
const SEATS = Array.from({length: 20}, (_, i) => ({x: 505 + (i % 10) * 77, y: i < 10 ? 82 : 148}));
const Goals: React.FC<{rip?: number[]}> = ({rip = [0, 0]}) => {
  const goal = (gx: number, s: number, r: number) => {
    const back = gx - s * 34; const bulge = -s * r * 16;
    return <g>
      <path d={`M ${gx} ${YM - GH} L ${back} ${YM - GH + 4} Q ${back + bulge} ${YM} ${back} ${YM + GH - 4} L ${gx} ${YM + GH} Z`} fill="url(#net)" stroke="#e8e8e8" strokeWidth={3} />
      <line x1={gx} y1={YM - GH} x2={gx} y2={YM + GH} stroke="rgba(255,255,255,.9)" strokeWidth={3} />
      <circle cx={gx} cy={YM - GH} r={6.5} fill="white" stroke="#888" strokeWidth={1.5} />
      <circle cx={gx} cy={YM + GH} r={6.5} fill="white" stroke="#888" strokeWidth={1.5} />
    </g>;
  };
  return <g>{goal(X0, 1, rip[0])}{goal(X1, -1, rip[1])}</g>;
};
const Pitch: React.FC<{rip?: number[]}> = ({rip}) => <g>
  <defs><pattern id="net" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="rgba(255,255,255,.08)" /><path d="M0 0 L8 8 M8 0 L0 8" stroke="rgba(255,255,255,.55)" strokeWidth="1" /></pattern></defs>
  <rect x={-900} y={-700} width={3600} height={2500} fill="#16261a" />
  <image href={staticFile('futbol/pitch3.jpg')} x={-200} y={-150} width={2100} height={1310} />
  <Goals rip={rip} />
</g>;
const StaticPitch: React.FC<{dim?: number; blur?: number}> = ({dim = 0.55, blur = 3}) => (
  <AbsoluteFill>
    <svg width={1920} height={1080} style={{filter: `blur(${blur}px)`}}>
      <g transform={`translate(960 540) scale(1.08) translate(-850 -560)`}><Pitch /></g>
    </svg>
    <AbsoluteFill style={{background: `rgba(6,10,24,${dim})`}} />
  </AbsoluteFill>
);

// ======================= SUBTÍTULOS Y BOCADILLOS =======================
const Captions: React.FC<{t: number}> = ({t}) => {
  const nc = (D.cap as any[]).find(c => t >= c.t && t <= c.t + c.d && c.txt.indexOf('¿Y tú?') < 0);
  if (!nc) return null;
  const words: string[] = nc.txt.split(' ');
  const prog = ((t - nc.t) / (nc.d * 0.9)) * words.length;
  const k = Math.min(words.length, Math.floor(prog) + 1);
  return <div style={{position: 'absolute', bottom: 56, left: 140, right: 140, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', columnGap: 18,
    fontFamily: INTER, fontWeight: 900, fontSize: 56, lineHeight: 1.15, ...stroke(10), textShadow: '0 6px 0 #000'}}>
    {words.slice(0, k).map((w, i) => <span key={i} style={{display: 'inline-block', color: i === k - 1 ? '#ffd23f' : 'white',
      transform: i === k - 1 ? `scale(${1 + 0.12 * clamp(1 - (prog - i))})` : undefined}}>{w}</span>)}
  </div>;
};
const Bubble: React.FC<{b: any; x: number; y: number; t: number}> = ({b, x, y, t}) => {
  const u = outBack(clamp((t - b.t + 0.05) / 0.22));
  const bx = clamp(x - 50, 30, 1920 - 680), by = clamp(y, 140, 800);
  return <div style={{position: 'absolute', left: bx, top: by, transform: `scale(${u})`, transformOrigin: 'bottom left'}}>
    <div style={{display: 'flex', alignItems: 'center', gap: 16, background: 'white', borderRadius: 26, padding: '12px 26px 12px 12px', boxShadow: '0 10px 30px rgba(0,0,0,.5)', maxWidth: 680}}>
      <Flag c={b.team} size={70} border={0} />
      <div><div style={{fontFamily: INTER, fontWeight: 900, fontSize: 38, color: '#0a0f1f', lineHeight: 1.1}}>{b.txt}</div>
        {b.sub && <div style={{fontFamily: INTER, fontWeight: 700, fontSize: 27, color: '#5a6178', fontStyle: 'italic', marginTop: 3}}>{b.sub}</div>}</div>
    </div>
    <div style={{width: 0, height: 0, marginLeft: 44, borderLeft: '16px solid transparent', borderRight: '16px solid transparent', borderTop: '24px solid white'}} />
  </div>;
};

// ======================= APERTURA =======================
const Open: React.FC<{nf: number}> = ({nf}) => {
  const f = useCurrentFrame(); const t = f / FPS;
  return <AbsoluteFill>
    <StaticPitch dim={0.6} />
    <div style={{position: 'absolute', top: 120, left: 0, right: 0, textAlign: 'center', transform: `scale(${outBack(clamp(t / 0.5))})`}}>
      <div style={{fontFamily: ANTON, fontSize: 170, color: '#ffd23f', ...stroke(9), textShadow: '0 12px 0 #000', lineHeight: 1}}>MINI MUNDIAL</div>
      <div style={{fontFamily: INTER, fontWeight: 900, fontSize: 44, color: 'white', letterSpacing: 6, marginTop: 10, ...stroke(6)}}>8 SELECCIONES · 1 CAMPEÓN</div>
    </div>
    <div style={{position: 'absolute', left: 960 - 120, top: 540, transform: `scale(${outBack(clamp((t - 0.6) / 0.5))}) translateY(${Math.sin(t * 3) * 8}px)`}}><Trophy size={240} /></div>
    {ALL.map((c, i) => {
      const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
      const u = outBack(clamp((t - 0.25 - i * 0.12) / 0.45));
      const x = 960 + Math.cos(a) * 520 * (0.5 + 0.5 * u) - 65, y = 660 + Math.sin(a) * 225 * (0.5 + 0.5 * u) - 65;
      return <div key={c} style={{position: 'absolute', left: x, top: y + Math.sin(t * 5 + i) * 6, transform: `scale(${u})`, opacity: clamp(u * 2)}}><Flag c={c} size={130} border={6} /></div>;
    })}
  </AbsoluteFill>;
};

// ======================= PRESENTACIÓN =======================
const Pres: React.FC<{sc: any; idx: number; t0: number}> = ({sc, idx, t0}) => {
  const f = useCurrentFrame(); const t = f / FPS; const c = sc.team;
  const labels = ['ATAQUE', 'DEFENSA', 'VELOCIDAD', 'PORTERO'];
  const fu_ = outBack(clamp(t / 0.4));
  const bubbles = (D.bub as any[]).filter(b => b.scene === 'pres' && b.team === c && t0 + t >= b.t - 0.05 && t0 + t <= b.t + b.d);
  return <AbsoluteFill>
    <StaticPitch dim={0.5} />
    <AbsoluteFill style={{background: `linear-gradient(110deg, ${KIT[c]}cc 0%, ${KIT[c]}55 38%, rgba(6,10,24,0) 70%)`}} />
    <div style={{position: 'absolute', left: 150, top: 250, transform: `translateX(${(1 - fu_) * -500}px) rotate(${(1 - fu_) * -140}deg) translateY(${Math.sin(t * 4) * 8}px)`}}>
      <Flag c={c} size={380} border={10} />
    </div>
    <div style={{position: 'absolute', left: 640, top: 210, transform: `translateX(${(1 - outBack(clamp((t - 0.12) / 0.4))) * 900}px)`}}>
      <div style={{fontFamily: INTER, fontWeight: 900, fontSize: 30, color: '#ffd23f', letterSpacing: 5, ...stroke(5)}}>SELECCIÓN {idx + 1} / 8</div>
      <div style={{fontFamily: ANTON, fontSize: 150, color: 'white', lineHeight: 1.0, ...stroke(8), textShadow: '0 10px 0 #000'}}>{NAME[c].toUpperCase()}</div>
      <div style={{marginTop: 18, display: 'flex', flexDirection: 'column', gap: 14}}>
        {labels.map((l, k) => {
          const u = ease(clamp((t - 0.35 - k * 0.1) / 0.5)); const v = sc.stats[k];
          return <div key={l} style={{display: 'flex', alignItems: 'center', gap: 18}}>
            <div style={{fontFamily: INTER, fontWeight: 900, fontSize: 28, color: 'white', width: 200, ...stroke(5)}}>{l}</div>
            <div style={{width: 560, height: 30, borderRadius: 15, background: 'rgba(0,0,0,.55)', border: '3px solid rgba(255,255,255,.7)', overflow: 'hidden'}}>
              <div style={{width: `${v * u}%`, height: '100%', background: v >= 92 ? '#2fd36b' : v >= 87 ? '#ffd23f' : '#ff8c2e'}} />
            </div>
            <div style={{fontFamily: ANTON, fontSize: 40, color: 'white', width: 70, ...stroke(5)}}>{Math.round(v * u)}</div>
          </div>;
        })}
      </div>
    </div>
    {bubbles.map(b => <Bubble key={b.t} b={b} x={170} y={730} t={t0 + t} />)}
  </AbsoluteFill>;
};

// ======================= CUADRO =======================
const M = D.matches as any[];
const SLOT_W = 270, SLOT_H = 78;
const POS = {
  qf: [[[70, 170], [70, 262]], [[70, 650], [70, 742]], [[1580, 170], [1580, 262]], [[1580, 650], [1580, 742]]],
  sf: [[[420, 360], [420, 560]], [[1230, 360], [1230, 560]]],
  f: [[825, 430], [825, 530]],
};
const Slot: React.FC<{c?: string; x: number; y: number; score?: number | null; win?: boolean; lose?: boolean; glow?: number}> = ({c, x, y, score, win, lose, glow = 0}) => (
  <div style={{position: 'absolute', left: x, top: y, width: SLOT_W, height: SLOT_H, borderRadius: 16, background: win ? '#ffd23f' : 'rgba(11,16,34,.92)',
    border: `3px solid ${win ? '#fff' : 'rgba(255,255,255,.35)'}`, display: 'flex', alignItems: 'center', gap: 12, padding: '0 14px', opacity: lose ? 0.4 : 1,
    boxShadow: glow ? `0 0 ${30 * glow}px rgba(255,210,63,${glow})` : '0 6px 18px rgba(0,0,0,.4)'}}>
    {c ? <><Flag c={c} size={54} border={2} /><div style={{fontFamily: ANTON, fontSize: 36, color: win ? '#0b1022' : 'white', flex: 1}}>{(c === 'NL' ? 'P. BAJOS' : NAME[c].toUpperCase())}</div>
      {score != null && <div style={{fontFamily: ANTON, fontSize: 40, color: win ? '#0b1022' : '#ffd23f'}}>{score}</div>}</> :
      <div style={{fontFamily: ANTON, fontSize: 34, color: 'rgba(255,255,255,.35)', flex: 1, textAlign: 'center'}}>?</div>}
  </div>
);
const Bracket: React.FC<{stage: number}> = ({stage}) => {
  const f = useCurrentFrame(); const t = f / FPS;
  const title = ['CUARTOS DE FINAL', 'SEMIFINALES', 'LA GRAN FINAL'][stage];
  const qfPlayed = stage >= 1, sfPlayed = stage >= 2;
  const adv = ease(clamp((t - 0.5) / 0.6));
  const lines: JSX.Element[] = [];
  const conn = (x1: number, y1: number, x2: number, y2: number, k: string, hot: boolean) => {
    const mx = (x1 + x2) / 2;
    lines.push(<path key={k} d={`M ${x1} ${y1} H ${mx} V ${y2} H ${x2}`} fill="none" stroke={hot ? '#ffd23f' : 'rgba(255,255,255,.35)'} strokeWidth={hot ? 6 : 4} />);
  };
  POS.qf.forEach((pair, q) => {
    const left = q < 2; const sf = POS.sf[left ? 0 : 1][q % 2];
    pair.forEach(([x, y]) => conn(left ? x + SLOT_W : x, y + SLOT_H / 2, left ? sf[0] : sf[0] + SLOT_W, sf[1] + SLOT_H / 2, `q${q}${y}`, qfPlayed));
  });
  POS.sf.forEach((pair, s) => pair.forEach(([x, y]) => conn(s === 0 ? x + SLOT_W : x, y + SLOT_H / 2, s === 0 ? POS.f[0][0] : POS.f[0][0] + SLOT_W, POS.f[s][1] + SLOT_H / 2, `s${s}${y}`, sfPlayed)));
  const slots: JSX.Element[] = [];
  M.slice(0, 4).forEach((m, q) => [m.A, m.B].forEach((c, k) => {
    const [x, y] = POS.qf[q][k];
    const u = outBack(clamp((t - 0.1 - q * 0.08) / 0.35));
    slots.push(<div key={`qf${q}${k}`} style={{transform: `scale(${u})`}}><Slot c={c} x={x} y={y} score={qfPlayed ? m.score[k] : null} win={qfPlayed && m.win === c} lose={qfPlayed && m.win !== c} /></div>);
  }));
  M.slice(4, 6).forEach((m, s) => [m.A, m.B].forEach((c, k) => {
    const [x, y] = POS.sf[s][k];
    const q = s * 2 + k; const [qx, qy] = POS.qf[q][M[q].win === M[q].A ? 0 : 1];
    if (!qfPlayed) {slots.push(<Slot key={`sf${s}${k}`} x={x} y={y} />); return;}
    const a = stage === 1 ? adv : 1;
    const px = qx + (x - qx) * a, py = qy + (y - qy) * a;
    slots.push(<Slot key={`sf${s}${k}`} c={c} x={px} y={py} score={sfPlayed ? m.score[k] : null} win={sfPlayed && m.win === c} lose={sfPlayed && m.win !== c} glow={stage === 1 ? Math.sin(Math.PI * a) : 0} />);
  }));
  const fm = M[6];
  [fm.A, fm.B].forEach((c, k) => {
    const [x, y] = POS.f[k];
    if (!sfPlayed) {slots.push(<Slot key={`f${k}`} x={x} y={y} />); return;}
    const s = k; const sm = M[4 + s]; const [sx, sy] = POS.sf[s][sm.win === sm.A ? 0 : 1];
    const px = sx + (x - sx) * adv, py = sy + (y - sy) * adv;
    slots.push(<Slot key={`f${k}`} c={c} x={px} y={py} glow={Math.sin(Math.PI * adv)} />);
  });
  return <AbsoluteFill>
    <StaticPitch dim={0.68} blur={5} />
    <div style={{position: 'absolute', top: 34, left: 0, right: 0, textAlign: 'center', fontFamily: ANTON, fontSize: 96, color: '#ffd23f', ...stroke(7), textShadow: '0 8px 0 #000',
      transform: `scale(${outBack(clamp(t / 0.35))})`}}>{title}</div>
    <div style={{position: 'absolute', left: 960 - 85, top: 180, transform: `translateY(${Math.sin(t * 3) * 6}px)`}}><Trophy size={170} /></div>
    <svg width={1920} height={1080} style={{position: 'absolute'}}>{lines}</svg>
    {slots}
  </AbsoluteFill>;
};

// ======================= PARTIDO =======================
// índices de cada fotograma
const IP = 0, IH = 44, IG = 66, IB = 88, IC = 92, IM = 95, ISA = 96, ISB = 97, IPH = 98, ISL = 99;
const KITB: Record<string, string> = {ES: '#e0102a', IT: '#1f6fd1', BR: '#ffd400', FR: '#1d2f8c', NL: '#ff7a00', AR: '#5fb2f0', PT: '#0a7a3a', GB: '#c8102e'};
const MatchScene: React.FC<{mi: number; t0: number}> = ({mi, t0}) => {
  const fr = useCurrentFrame(); const m = M[mi]; const FR = m.frames as number[][];
  const f = Math.min(fr, FR.length - 1); const F = FR[f]; const P = FR[Math.max(0, f - 1)];
  const t = f / FPS; const T = t0 + t;
  const A = m.A, B = m.B; const team = (i: number) => (i < 11 ? A : B);
  const cx = F[IC], cy = F[IC + 1], cz = F[IC + 2] / 1000;
  const minute = F[IM], sA = F[ISA], sB = F[ISB], ph = F[IPH], slow = F[ISL] / 100;
  const goals = m.goals as any[]; const cuts = m.cuts as number[];
  const cutNear = cuts.some(c => Math.abs(f - c) <= 1);
  // temblor al marcar (tras la cámara lenta)
  let shx = 0, shy = 0;
  for (const g of goals) {const u = (f - g.f) / FPS; if (u >= 0 && u < 0.45) {const a = (1 - u / 0.45) * 9; shx += Math.sin(u * 90) * a; shy += Math.cos(u * 77) * a;}}
  const toS = (x: number, y: number) => [(x - cx) * cz + 960 + shx, (y - cy) * cz + 540 + shy];
  // red: ondulación al entrar el gol
  const rip = [0, 0];
  for (const g of goals) {const u = (f - g.f) / FPS; if (u >= 0 && u < 1.2) {const side = g.side === 0 ? 1 : 0; rip[side] = Math.max(rip[side], Math.exp(-u * 3.2) * Math.cos(u * 17));}}
  // grada
  const others = ALL.filter(c => c !== A && c !== B);
  const fans = [A, B, A, others[mi % 6], B, A, '', B, A, others[(mi + 2) % 6], B, A, others[(mi + 4) % 6], B, A, '', B, others[(mi + 1) % 6], A, B];
  const danger = clamp(1 - (Math.min(Math.abs(F[IB] - X0), Math.abs(F[IB] - X1)) - 150) / 400);
  const atkSide = Math.abs(F[IB] - X1) < Math.abs(F[IB] - X0) ? A : B;
  const fanY = (code: string, i: number) => {
    let y = Math.sin(t * 2.2 + i * 1.7) * 2.5;
    if (ph === 1 && code === atkSide) y -= Math.abs(Math.sin(t * 7 + i)) * 7 * danger;
    for (const g of goals) {const u = (f - g.f) / FPS / 2.2; if (u >= 0 && u < 1) {const sc = (g.side === 0 ? A : B) === code; y -= Math.abs(Math.sin((f - g.f) / FPS * 11 + i)) * (sc ? 28 : 3) * (1 - u);}}
    if (ph === 4 && code === m.win) y -= Math.abs(Math.sin(t * 10 + i)) * 24;
    return y;
  };
  const sad = (code: string) => ph === 4 && code !== m.win;
  // golpeos: preparación (6 fotogramas antes) + golpe (7 después)
  const lunge: Record<number, [number, number]> = {};
  for (const k of m.kicks as any[]) {
    const d = f - k[0]; if (d < -6 || d > 7) continue;
    const a = k[2] * Math.PI / 180; const pw = 0.6 + 0.6 * k[3];
    const amp = d < 0 ? -4 * pw * (1 - Math.abs(d + 3) / 3) : 10 * pw * (1 - d / 7);
    lunge[k[1]] = [Math.cos(a) * amp, Math.sin(a) * amp];
  }
  // portador
  let carrier = -1, best = 1e9;
  for (let i = 0; i < 22; i++) {const d = Math.hypot(F[2 * i] - F[IB], F[2 * i + 1] - F[IB + 1]); if (d < best) {best = d; carrier = i;}}
  if (best > 36 || F[IB + 2] > 12 || ph !== 1) carrier = -1;
  const bz = F[IB + 2]; const hidden = bz < 0;
  const bvx = (F[IB] - P[IB]) * FPS, bvy = (F[IB + 1] - P[IB + 1]) * FPS, bsp = cutNear ? 0 : Math.hypot(bvx, bvy);
  // aplastamiento al botar
  let squash = 0;
  for (const b of m.bounces as any[]) {const d = f - b[0]; if (d >= 0 && d < 4) squash = Math.max(squash, (1 - d / 4) * Math.min(1, b[1] * 1.4));}
  const trail: JSX.Element[] = [];
  if (!hidden && bsp > 480 && !cutNear) for (let k = 1; k <= 6; k++) {
    const Q = FR[Math.max(0, f - k)]; if (Q[IB + 2] < 0) continue;
    trail.push(<circle key={k} cx={Q[IB]} cy={Q[IB + 1] - Math.max(0, Q[IB + 2]) * 0.6} r={RB * (1 - k * 0.1)} fill="white" opacity={0.3 * (1 - k / 7) * clamp((bsp - 480) / 400)} />);
  }
  const impacts = (m.kicks as any[]).filter(k => k[3] >= 0.65 && f - k[0] >= 0 && f - k[0] < 7).map(k => {
    const u = (f - k[0]) / 7; const Q = FR[k[0]];
    return <circle key={'im' + k[0]} cx={Q[IB]} cy={Q[IB + 1]} r={10 + 30 * u} fill="none" stroke="white" strokeWidth={4 * (1 - u)} opacity={0.85 * (1 - u)} />;
  });
  const bodies = Array.from({length: 22}).map((_, i) => {
    const L = lunge[i] || [0, 0];
    const x = F[2 * i] + L[0], y = F[2 * i + 1] + L[1], gk = i % 11 === 0;
    const vx = cutNear ? 0 : (F[2 * i] - P[2 * i]) * FPS, vy = cutNear ? 0 : (F[2 * i + 1] - P[2 * i + 1]) * FPS, sp = Math.hypot(vx, vy);
    const head = F[IH + i]; const gait = F[IG + i];
    const dive = gk && sp > 300;
    const st = Math.min(dive ? 0.34 : 0.13, sp / (dive ? 1000 : 1800));
    const ang = Math.atan2(vy, vx) * 180 / Math.PI;
    const bob = sp > 40 ? Math.sin(gait / 34 * Math.PI * 2) * Math.min(1, sp / 220) : 0;
    const c = team(i); const ring = gk ? '#ffb300' : KITB[c];
    const s_ = sad(c);
    return <g key={i} transform={`translate(${x} ${y + bob * 1.6}) ${s_ ? 'scale(.92)' : ''}`} opacity={s_ ? 0.85 : 1}>
      {i === carrier && <circle r={R + 9} fill="none" stroke="#ffffff" strokeWidth={3} opacity={0.85} strokeDasharray="6 5" transform={`rotate(${t * 120})`} />}
      <g transform={`rotate(${ang}) scale(${1 + st + Math.abs(bob) * 0.025} ${1 - st * 0.55 - Math.abs(bob) * 0.02}) rotate(${-ang}) ${dive ? `rotate(${Math.sin(t * 9) * 8})` : ''}`}>
        <image href={fu(c)} x={-R} y={-R} width={2 * R} height={2 * R} clipPath="url(#cp)" preserveAspectRatio="xMidYMid slice" style={{filter: s_ ? 'grayscale(.6)' : undefined}} />
        <circle r={R + 1} fill="none" stroke={ring} strokeWidth={5} />
        <circle r={R - 2} fill="none" stroke="rgba(255,255,255,.8)" strokeWidth={1.5} />
      </g>
      <g transform={`rotate(${head})`}><path d={`M ${R + 4} -5 L ${R + 11} 0 L ${R + 4} 5 Z`} fill={ring} stroke="#000" strokeWidth={1} opacity={0.9} /></g>
      {lunge[i] && Math.hypot(L[0], L[1]) > 3 && <circle r={R + 4} fill="none" stroke="white" strokeWidth={3} opacity={0.55 * Math.hypot(L[0], L[1]) / 10} />}
    </g>;
  });
  const world = (
    <svg width={1920} height={1080} style={{position: 'absolute'}}>
      <defs><clipPath id="cp"><circle r={R} /></clipPath><clipPath id="cpf"><circle r={19} /></clipPath></defs>
      <g transform={`translate(${960 + shx} ${540 + shy}) scale(${cz}) translate(${-cx} ${-cy})`}>
        <Pitch rip={rip} />
        {fans.map((c, i) => c ? <g key={i} transform={`translate(${SEATS[i].x} ${SEATS[i].y - 8 + fanY(c, i)})`}>
          <ellipse cx={0} cy={26 - fanY(c, i)} rx={16} ry={5} fill="rgba(0,0,0,.35)" />
          <image href={fu(c)} x={-19} y={-19} width={38} height={38} clipPath="url(#cpf)" preserveAspectRatio="xMidYMid slice" />
          <circle r={19} fill="none" stroke="white" strokeWidth={2.5} />
          <circle cx={-6} cy={sad(c) ? -1 : -3} r={3.2} fill="white" /><circle cx={6} cy={sad(c) ? -1 : -3} r={3.2} fill="white" />
          <circle cx={-6} cy={sad(c) ? 0 : -3} r={1.6} fill="#111" /><circle cx={6} cy={sad(c) ? 0 : -3} r={1.6} fill="#111" />
          {sad(c) && <path d="M -6 9 Q 0 4 6 9" stroke="#111" strokeWidth={2} fill="none" />}
          {i % 3 === 0 && <g transform={`rotate(${Math.sin(t * 6 + i) * 18}) translate(14 -30)`}><line x1={0} y1={0} x2={0} y2={22} stroke="#ddd" strokeWidth={2} />
            <rect x={0} y={0} width={18} height={12} fill={KITB[c] || '#fff'} stroke="#000" strokeWidth={0.8} /></g>}
        </g> : null)}
        {Array.from({length: 22}).map((_, i) => <ellipse key={'s' + i} cx={F[2 * i] + 4} cy={F[2 * i + 1] + 8} rx={R} ry={R * 0.75} fill="rgba(0,0,0,.26)" />)}
        {impacts}
        {bodies}
        {trail}
        {!hidden && <>
          <ellipse cx={F[IB] + bz * 0.35} cy={F[IB + 1] + 4 + bz * 0.18} rx={RB * (1 - bz / 260)} ry={RB * 0.7 * (1 - bz / 260)} fill={`rgba(0,0,0,${Math.max(0.08, 0.35 - bz / 380)})`} />
          <g transform={`translate(${F[IB]} ${F[IB + 1] - bz * 0.55}) scale(${(1 + Math.min(bz, 140) / 160) * (1 + squash * 0.25)} ${(1 + Math.min(bz, 140) / 160) * (1 - squash * 0.22)}) rotate(${F[IB + 3]})`}>
            <circle r={RB} fill="white" stroke="#222" strokeWidth={1.5} />
            <polygon points="0,-3.4 3.2,-1 2,2.8 -2,2.8 -3.2,-1" fill="#222" />
            <circle cx={-5} cy={4} r={1.6} fill="#222" /><circle cx={5} cy={4} r={1.6} fill="#222" />
          </g></>}
      </g>
    </svg>
  );
  // marcador con número animado
  const lastG = goals.filter(g => g.f <= f).pop();
  const pop = lastG ? 1 + 0.35 * clamp(1 - (f - lastG.f) / 10) : 1;
  const clock = ph === 0 ? "0'" : minute > 90 ? `${minute}' PR` : `${minute}'`;
  const scoreboard = <div style={{position: 'absolute', left: 36, top: 30, display: 'flex', alignItems: 'stretch', borderRadius: 14, overflow: 'hidden', boxShadow: '0 8px 24px rgba(0,0,0,.5)'}}>
    <div style={{display: 'flex', alignItems: 'center', gap: 12, background: '#0b1022', padding: '8px 16px'}}>
      <Flag c={A} size={44} border={2} />
      <div style={{fontFamily: ANTON, fontSize: 38, color: 'white'}}>{AB[A]}</div>
      <div style={{fontFamily: ANTON, fontSize: 44, color: '#0b1022', background: '#ffd23f', borderRadius: 8, padding: '0 14px', margin: '0 4px', transform: `scale(${pop})`}}>{sA} - {sB}</div>
      <div style={{fontFamily: ANTON, fontSize: 38, color: 'white'}}>{AB[B]}</div>
      <Flag c={B} size={44} border={2} />
    </div>
    <div style={{fontFamily: INTER, fontWeight: 900, fontSize: 28, color: 'white', background: minute > 90 ? '#7b2cbf' : '#d4202c', display: 'flex', alignItems: 'center', padding: '0 16px', minWidth: 90, justifyContent: 'center'}}>{clock}</div>
  </div>;
  const tag = <div style={{position: 'absolute', right: 36, top: 36, fontFamily: ANTON, fontSize: 30, color: '#ffd23f', background: 'rgba(11,16,34,.88)', padding: '6px 18px', borderRadius: 12, letterSpacing: 2}}>{m.label}</div>;
  const mw = 300, mh = 150, ms = mw / 1500; const vw = 1920 / cz, vh = 1080 / cz;
  const minimap = ph >= 1 && ph <= 3 ? <div style={{position: 'absolute', right: 30, bottom: 30, width: mw + 12, height: mh + 12, background: 'rgba(11,16,34,.8)', borderRadius: 12, padding: 6, opacity: 1 - slow}}>
    <svg width={mw} height={mh}>
      <rect x={0} y={0} width={mw} height={mh} fill="#2f7d3b" stroke="white" strokeWidth={1.5} />
      <line x1={mw / 2} y1={0} x2={mw / 2} y2={mh} stroke="white" strokeWidth={1} /><circle cx={mw / 2} cy={mh / 2} r={19} fill="none" stroke="white" strokeWidth={1} />
      <rect x={(cx - vw / 2 - X0) * ms} y={(cy - vh / 2 - Y0) * ms} width={vw * ms} height={vh * ms} fill="rgba(255,255,255,.12)" stroke="rgba(255,255,255,.7)" strokeWidth={1} />
      {Array.from({length: 22}).map((_, i) => <circle key={i} cx={(F[2 * i] - X0) * ms} cy={(F[2 * i + 1] - Y0) * ms} r={3.6} fill={i % 11 === 0 ? '#ffb300' : KITB[team(i)]} stroke="#000" strokeWidth={0.8} />)}
      {!hidden && <circle cx={(F[IB] - X0) * ms} cy={(F[IB + 1] - Y0) * ms} r={3} fill="white" stroke="#000" strokeWidth={1} />}
    </svg></div> : null;
  // presentación (corta, para que se vea la salida al campo)
  let intro = null;
  if (ph === 0 && t < 2.7) {
    const u = outBack(clamp(t / 0.4)), o = clamp((2.7 - t) / 0.3);
    intro = <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: `rgba(5,8,20,${0.4 * o})`, opacity: o}}>
      <div style={{fontFamily: INTER, fontWeight: 900, fontSize: 36, color: '#ffd23f', letterSpacing: 5, transform: `scale(${u})`, ...stroke(5)}}>{m.label}</div>
      <div style={{display: 'flex', alignItems: 'center', gap: 60, marginTop: 14, transform: `scale(${u})`}}>
        {[A, B].map((c, k) => <React.Fragment key={c}>{k === 1 && <div style={{fontFamily: ANTON, fontSize: 130, color: '#ffd23f', ...stroke(7)}}>VS</div>}
          <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10}}><Flag c={c} size={200} border={8} />
            <div style={{fontFamily: ANTON, fontSize: 72, color: 'white', ...stroke(6)}}>{NAME[c].toUpperCase()}</div></div></React.Fragment>)}
      </div></div>;
  }
  // gráfico de gol estilo retransmisión
  let gol = null;
  for (const g of goals) {
    const u = (f - g.f) / FPS / 1.9;
    if (u >= 0 && u < 1) {
      const c = g.side === 0 ? A : B; const inn = outBack(clamp(u / 0.12)); const o = clamp((1 - u) * 6);
      gol = <>
        <div style={{position: 'absolute', top: 300, left: 0, right: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 26, opacity: o,
          transform: `scale(${inn}) rotate(${-4 + 3 * Math.sin(u * 26)}deg)`}}>
          <Flag c={c} size={150} border={7} />
          <div style={{fontFamily: ANTON, fontSize: 210, color: '#ffd23f', ...stroke(9), textShadow: '0 10px 0 #000'}}>¡GOOOL!</div>
        </div>
        <div style={{position: 'absolute', left: 0, bottom: 150, display: 'flex', alignItems: 'stretch', transform: `translateX(${(1 - ease(clamp(u / 0.15))) * -900}px)`, opacity: o}}>
          <div style={{background: KITB[c], width: 26}} />
          <div style={{background: '#0b1022', padding: '12px 30px', display: 'flex', alignItems: 'center', gap: 18}}>
            <Flag c={c} size={60} border={3} />
            <div style={{fontFamily: ANTON, fontSize: 52, color: 'white'}}>GOL DE {NAME[c].toUpperCase()}</div>
            <div style={{fontFamily: ANTON, fontSize: 52, color: '#ffd23f'}}>{g.m}'</div>
            {g.own && <div style={{fontFamily: INTER, fontWeight: 900, fontSize: 26, color: '#ff8c8c'}}>EN PROPIA</div>}
          </div>
        </div>
      </>;
    }
  }
  // cortinilla tras el gol (tapa la vuelta a las posiciones)
  let wipe = null;
  for (const c of cuts) {
    const d = f - c; if (d < -10 || d > 10) continue;
    const u = (d + 10) / 20;
    const g = goals.filter(gg => gg.f <= c).pop(); const col = g ? KITB[g.side === 0 ? A : B] : '#7b2cbf';
    const flagc = g ? (g.side === 0 ? A : B) : null;
    const x = -2600 + u * 5200;
    wipe = <div style={{position: 'absolute', inset: 0, overflow: 'hidden'}}>
      <div style={{position: 'absolute', top: -300, left: x - 400, width: 900, height: 1700, background: col, transform: 'skewX(-18deg)'}} />
      <div style={{position: 'absolute', top: -300, left: x + 380, width: 260, height: 1700, background: '#ffd23f', transform: 'skewX(-18deg)'}} />
      <div style={{position: 'absolute', top: -300, left: x + 560, width: 900, height: 1700, background: '#0b1022', transform: 'skewX(-18deg)'}} />
      {flagc && <div style={{position: 'absolute', top: 390, left: x + 700, transform: `rotate(${u * 720}deg)`}}><Flag c={flagc} size={300} border={10} /></div>}
    </div>;
  }
  // prórroga
  let card = null;
  for (const c of m.cards as any[]) {
    const u = (f - c.f) / FPS / 1.9;
    if (u >= 0 && u < 1 && c.kind === 'et') card = <div style={{position: 'absolute', top: 360, left: 0, right: 0, textAlign: 'center', opacity: clamp((1 - u) * 5), transform: `scale(${outBack(clamp(u / 0.15))})`}}>
      <div style={{fontFamily: ANTON, fontSize: 160, color: '#ffd23f', ...stroke(8), textShadow: '0 10px 0 #000'}}>¡PRÓRROGA!</div>
      <div style={{display: 'inline-block', fontFamily: INTER, fontWeight: 900, fontSize: 40, color: '#0b1022', background: '#ffd23f', borderRadius: 12, padding: '4px 22px'}}>{NAME[A].toUpperCase()} {sA} - {sB} {NAME[B].toUpperCase()}</div>
    </div>;
  }
  let post = null;
  if (ph === 4) {
    const t4 = (f - FR.findIndex(x => x[IPH] === 4)) / FPS; const u = outBack(clamp(t4 / 0.35));
    const W = m.win; const next = m.stage === 'qf' ? '¡A SEMIFINALES!' : m.stage === 'sf' ? '¡A LA FINAL!' : '¡CAMPEÓN!';
    post = <div style={{position: 'absolute', top: 330, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `scale(${u})`}}>
      <div style={{fontFamily: ANTON, fontSize: 70, color: 'white', ...stroke(6)}}>FINAL</div>
      <div style={{display: 'flex', alignItems: 'center', gap: 30}}>
        <Flag c={A} size={120} border={6} style={{filter: W === A ? 'none' : 'grayscale(1) brightness(.7)'}} />
        <div style={{fontFamily: ANTON, fontSize: 150, color: '#ffd23f', ...stroke(8), textShadow: '0 10px 0 #000'}}>{sA} - {sB}</div>
        <Flag c={B} size={120} border={6} style={{filter: W === B ? 'none' : 'grayscale(1) brightness(.7)'}} />
      </div>
      <div style={{fontFamily: INTER, fontWeight: 900, fontSize: 42, color: '#0b1022', background: '#ffd23f', borderRadius: 12, padding: '4px 24px', marginTop: 8}}>{NAME[W].toUpperCase()} {next}</div>
    </div>;
  }
  const postF = FR.findIndex(x => x[IPH] === 4);
  const bubbles = (D.bub as any[]).filter(b => b.scene === mi && T >= b.t - 0.05 && T <= b.t + b.d).map(b => {
    const bf = Math.round((b.t - t0) * FPS);
    if (bf < 4.5 * FPS) return <Bubble key={b.t} b={b} x={team(b.pl) === A ? 330 : 1010} y={790} t={T} />;
    if (postF > 0 && bf >= postF) return <Bubble key={b.t} b={b} x={team(b.pl) === A ? 200 : 1150} y={800} t={T} />;
    const [x, y] = toS(F[2 * b.pl], F[2 * b.pl + 1]);
    return <Bubble key={b.t} b={b} x={x} y={y - 160 - R * cz} t={T} />;
  });
  const bars = slow > 0.02 ? <>
    <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 95 * slow, background: '#000'}} />
    <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 95 * slow, background: '#000'}} />
    <AbsoluteFill style={{background: `radial-gradient(ellipse at center, rgba(0,0,0,0) 50%, rgba(0,0,0,${0.45 * slow}) 100%)`}} /></> : null;
  return <AbsoluteFill style={{background: '#16261a', overflow: 'hidden'}}>
    {world}{bars}
    {ph !== 0 && scoreboard}{ph !== 0 && tag}{minimap}
    {intro}{gol}{card}{post}{bubbles}{wipe}
  </AbsoluteFill>;
};

// ======================= CAMPEÓN Y PREGUNTA =======================
const Champ: React.FC<{team: string; t0: number}> = ({team, t0}) => {
  const f = useCurrentFrame(); const t = f / FPS;
  const conf = Array.from({length: 90}, (_, i) => {
    const x = (i * 211) % 1920, sp = 180 + (i * 37) % 220, y = ((t * sp + i * 97) % 1250) - 120, r = (i * 53) % 360 + t * 200;
    const cols = [KIT[team], '#ffd23f', '#ffffff', '#2fd36b'];
    return <rect key={i} x={x + Math.sin(t * 3 + i) * 30} y={y} width={14} height={8} fill={cols[i % 4]} transform={`rotate(${r} ${x} ${y})`} />;
  });
  const bubbles = (D.bub as any[]).filter(b => b.scene === 'champ' && t0 + t >= b.t - 0.05 && t0 + t <= b.t + b.d);
  return <AbsoluteFill>
    <StaticPitch dim={0.55} />
    <AbsoluteFill style={{background: `radial-gradient(circle at 50% 45%, ${KIT[team]}88, rgba(0,0,0,0) 60%)`}} />
    <svg width={1920} height={1080} style={{position: 'absolute'}}>{conf}</svg>
    <div style={{position: 'absolute', top: 110, left: 0, right: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 30, transform: `scale(${outBack(clamp(t / 0.5))})`}}>
      <Trophy size={260} /><div style={{transform: `translateY(${-Math.abs(Math.sin(t * 5)) * 30}px)`}}><Flag c={team} size={280} border={10} /></div><Trophy size={260} />
    </div>
    <div style={{position: 'absolute', top: 470, left: 0, right: 0, textAlign: 'center', transform: `scale(${outBack(clamp((t - 0.25) / 0.4))})`}}>
      <div style={{fontFamily: ANTON, fontSize: 190, color: 'white', ...stroke(10), textShadow: '0 12px 0 #000', lineHeight: 1}}>¡{NAME[team].toUpperCase()}!</div>
      <div style={{fontFamily: ANTON, fontSize: 84, color: '#ffd23f', ...stroke(6)}}>CAMPEÓN DEL MINI MUNDIAL</div>
    </div>
    {bubbles.map(b => <Bubble key={b.t} b={b} x={1150} y={140} t={t0 + t} />)}
  </AbsoluteFill>;
};
const Ask: React.FC = () => {
  const f = useCurrentFrame(); const t = f / FPS; const u = outBack(clamp(t / 0.3));
  return <AbsoluteFill>
    <StaticPitch dim={0.75} />
    <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
      <div style={{transform: `scale(${u})`, textAlign: 'center'}}>
        <div style={{fontFamily: ANTON, fontSize: 130, color: '#ffd23f', ...stroke(7), lineHeight: 1.05}}>¿QUIÉN LO GANARÍA</div>
        <div style={{fontFamily: ANTON, fontSize: 130, color: 'white', ...stroke(7), lineHeight: 1.05}}>DE VERDAD?</div>
        <div style={{fontFamily: INTER, fontWeight: 900, fontSize: 44, color: 'white', marginTop: 26}}>Te leo en comentarios ↓</div>
      </div></div>
  </AbsoluteFill>;
};

// ======================= RAÍZ =======================
export const Torneo3: React.FC = () => {
  const [h] = useState(() => delayRender('fuentes'));
  useEffect(() => {
    Promise.all([document.fonts.load('40px Anton'), document.fonts.load('900 40px Inter'), document.fonts.load('700 40px Inter')])
      .then(() => continueRender(h)).catch(() => continueRender(h));
  }, [h]);
  const f = useCurrentFrame(); const t = f / FPS;
  let pi = 0;
  return <AbsoluteFill style={{background: '#0b1022'}}>
    <style>{FONT_CSS}</style>
    {(D.scenes as any[]).map((s, k) => {
      let el: JSX.Element | null = null;
      if (s.kind === 'open') el = <Open nf={s.nf} />;
      else if (s.kind === 'pres') {el = <Pres sc={s} idx={pi} t0={s.t0} />; pi++;}
      else if (s.kind === 'bracket') el = <Bracket stage={s.stage} />;
      else if (s.kind === 'match') el = <MatchScene mi={s.mi} t0={s.t0} />;
      else if (s.kind === 'champ') el = <Champ team={s.team} t0={s.t0} />;
      else if (s.kind === 'ask') el = <Ask />;
      return <Sequence key={k} from={s.f0} durationInFrames={s.nf}>{el}</Sequence>;
    })}
    <Captions t={t} />
    {(D.scenes as any[]).map((s, k) => {
      const d = f - s.f0; if (k === 0 || d < -8 || d > 8) return null;
      const u = (d + 8) / 16; const x = -2400 + u * 4800;
      return <div key={'st' + k} style={{position: 'absolute', inset: 0, overflow: 'hidden'}}>
        <div style={{position: 'absolute', top: -300, left: x - 300, width: 700, height: 1700, background: '#ffd23f', transform: 'skewX(-18deg)'}} />
        <div style={{position: 'absolute', top: -300, left: x + 400, width: 900, height: 1700, background: '#0b1022', transform: 'skewX(-18deg)'}} />
      </div>;
    })}
  </AbsoluteFill>;
};
