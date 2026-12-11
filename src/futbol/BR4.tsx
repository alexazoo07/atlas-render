import React, {useEffect, useState} from 'react';
import {AbsoluteFill, Img, Sequence, staticFile, useCurrentFrame, delayRender, continueRender} from 'remotion';
import '@fontsource/inter/700.css';
import '@fontsource/inter/900.css';
import raw from './br4.json';
import geoRaw from './geo.json';

const D = raw as any;
const GEO = geoRaw as any[];
const FPS = 30;
const FONT_CSS = `@font-face{font-family:'Anton';src:url(${staticFile('futbol/anton.woff2')}) format('woff2');font-weight:400;font-style:normal;}`;
const ANTON = 'Anton, Impact, sans-serif';
const INTER = 'Inter, Arial, sans-serif';
const TEAMS: Record<string, {n: string; c: string; f: string}> = D.teams;
const nm = (c: string) => (TEAMS[c] ? TEAMS[c].n : c);
const fu = (c: string) => staticFile(`futbol/flags/${TEAMS[c] ? TEAMS[c].f : c.toLowerCase()}.svg`);
const col = (c: string) => (TEAMS[c] ? TEAMS[c].c : '#888');
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const outBack = (u: number) => {const c1 = 1.7, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);};
const ease = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const stroke = (w: number): React.CSSProperties => ({WebkitTextStroke: `${w}px #000`, paintOrder: 'stroke fill' as any});
const hex = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a: string, b: string, u: number) => {const A = hex(a), B = hex(b); return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * clamp(u))).join(',') + ')';};
const dark = (h: string, k = 0.45) => mix(h, '#000000', k);
const YEL = '#ffd23f', INK = '#0b1022';

const Flag: React.FC<{c: string; size: number; border?: number; style?: React.CSSProperties}> = ({c, size, border = 4, style}) => (
  <div style={{width: size, height: size, borderRadius: '50%', overflow: 'hidden', border: `${border}px solid white`, boxShadow: '0 6px 18px rgba(0,0,0,.5)', flexShrink: 0, background: '#222', ...style}}>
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
  return <div style={{position: 'absolute', bottom: 54, left: 150, right: 150, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', columnGap: 16,
    fontFamily: INTER, fontWeight: 900, fontSize: 54, lineHeight: 1.15, ...stroke(10), textShadow: '0 6px 0 #000'}}>
    {words.slice(0, k).map((w, i) => <span key={i} style={{display: 'inline-block', color: i === k - 1 ? YEL : 'white',
      transform: i === k - 1 ? `scale(${1 + 0.1 * clamp(1 - (prog - i))})` : undefined}}>{w}</span>)}
  </div>;
};

// ======================= MAPA =======================
type Ch = {t: number; w: string; from: string};
const CH: Ch[][] = GEO.map(() => []);
(() => {
  const own = (D.own0 as string[]).slice();
  (D.events as any[]).forEach(e => {
    const hc = GEO.reduce((b: any, g: any, k: number) => (own[k] === e.w && (!b || g.area > b.area) ? g : b), null);
    own.forEach((o, k) => {
      if (o !== e.l) return;
      const d = hc ? Math.hypot(GEO[k].c[0] - hc.c[0], GEO[k].c[1] - hc.c[1]) : 0;
      CH[k].push({t: e.t + Math.min(0.5, d / 2600), w: e.w, from: e.l}); own[k] = e.w;
    });
  });
})();
const ownerAt = (k: number, t: number) => {let o = (D.own0 as string[])[k], ct = -9, from = o; for (const c of CH[k]) {if (c.t <= t) {from = o; o = c.w; ct = c.t;} else break;} return {o, ct, from};};
const NT = Object.keys(TEAMS).length;
const aliveAt = (t: number) => NT - (D.events as any[]).filter(e => e.t <= t).length;
const CAMK = D.cam as any[];
const camAt = (t: number) => {
  if (t <= CAMK[0].t) return CAMK[0];
  for (let i = 0; i < CAMK.length - 1; i++) {
    const a = CAMK[i], b = CAMK[i + 1];
    if (t >= a.t && t <= b.t) {
      const dur = Math.max(0.001, b.s ? b.t - a.t : Math.min(1.1, b.t - a.t)); const u = b.s ? clamp((t - a.t) / dur) : ease(clamp((t - a.t) / dur));
      const z = Math.exp(Math.log(a.z) + (Math.log(b.z) - Math.log(a.z)) * u);
      return {x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, z};
    }
  }
  return CAMK[CAMK.length - 1];
};
const MapScene: React.FC<{t0: number}> = ({t0}) => {
  const f = useCurrentFrame(); const t = t0 + f / FPS;
  const cam = camAt(t);
  const toS = (p: number[]) => [(p[0] - cam.x) * cam.z + 960, (p[1] - cam.y) * cam.z + 540];
  const owners = GEO.map((_, k) => ownerAt(k, t));
  const area: Record<string, number> = {}, big: Record<string, number> = {};
  owners.forEach(({o}, k) => {area[o] = (area[o] || 0) + GEO[k].area; if (big[o] === undefined || GEO[k].area > GEO[big[o]].area) big[o] = k;});
  const top = Object.keys(area).sort((a, b) => area[b] - area[a]).slice(0, cam.z > 1.6 ? 6 : 12);
  const nAlive = aliveAt(t);
  const lastE = (D.events as any[]).filter(e => e.t <= t).pop();
  const bump = lastE ? 1 + 0.16 * clamp(1 - (t - lastE.t) / 0.15) : 1;
  const tick = (D.tick as number[][]).find(w => t >= w[0] && t <= w[1] + 1.2);
  const cards = (D.cards as any[]).filter(c => t >= c.t && t < c.t + c.d);
  return <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, #16305e 0%, #0c1b36 60%, #060d1d 100%)', overflow: 'hidden'}}>
    <svg width={1920} height={1080} style={{position: 'absolute'}}>
      <g transform={`translate(960 540) scale(${cam.z}) translate(${-cam.x} ${-cam.y})`}>
        {GEO.map((g, k) => {
          const {o, ct, from} = owners[k]; let fill = col(o);
          const u = (t - ct) / 0.5;
          if (u >= 0 && u < 1) fill = u < 0.22 ? mix(col(from), '#ffffff', u / 0.22) : mix('#ffffff', col(o), (u - 0.22) / 0.78);
          return <path key={k} d={g.d} fill={fill} stroke={dark(col(o))} strokeWidth={0.7 / cam.z} strokeLinejoin="round" />;
        })}
      </g>
    </svg>
    <AbsoluteFill style={{background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,.45) 100%)'}} />
    {top.map(c => {const [x, y] = toS(GEO[big[c]].c); const r = clamp(18 + Math.sqrt(area[c]) * 0.3, 24, 64) * Math.min(1.7, Math.sqrt(cam.z));
      return <div key={c} style={{position: 'absolute', left: x - r / 2, top: y - r / 2}}><Flag c={c} size={r} border={3} /></div>;})}
    <div style={{position: 'absolute', left: 40, top: 34, background: 'rgba(8,12,26,.88)', border: `3px solid ${YEL}`, borderRadius: 22, padding: '10px 26px', textAlign: 'center'}}>
      <div style={{fontFamily: ANTON, fontSize: 80, color: 'white', lineHeight: 1, transform: `scale(${bump})`}}>{nAlive}</div>
      <div style={{fontFamily: INTER, fontWeight: 900, fontSize: 19, color: YEL, letterSpacing: 2}}>SELECCIONES VIVAS</div>
    </div>
    {tick && <div style={{position: 'absolute', right: 30, top: 150, width: 480, display: 'flex', flexDirection: 'column', gap: 10}}>
      {(D.events as any[]).filter(e => e.show && e.t <= t && e.t >= tick[0] - 0.01).slice(-6).reverse().map((e, i) => {
        const u = clamp((t - e.t) / 0.16);
        return <div key={e.t + e.l} style={{display: 'flex', alignItems: 'center', gap: 12, background: i === 0 ? 'rgba(255,210,63,.96)' : 'rgba(8,12,26,.88)', borderRadius: 16, padding: '8px 14px', transform: `translateX(${(1 - u) * 520}px)`, opacity: 1 - i * 0.12}}>
          <Flag c={e.w} size={44} border={2} />
          <div style={{fontFamily: INTER, fontWeight: 900, fontSize: 23, color: i === 0 ? INK : 'white', flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>{nm(e.w)}</div>
          <div style={{fontFamily: ANTON, fontSize: 32, color: i === 0 ? INK : YEL}}>{e.sw}-{e.sl}</div>
          <div style={{fontFamily: INTER, fontWeight: 700, fontSize: 21, color: i === 0 ? '#5a1010' : '#ff7070', flex: 1, textAlign: 'right', textDecoration: 'line-through', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>{nm(e.l)}</div>
          <Flag c={e.l} size={44} border={2} style={{filter: 'grayscale(1)'}} />
        </div>;
      })}
    </div>}
    {cards.map((c, i) => <MapCard key={i} c={c} t={t} toS={toS} />)}
  </AbsoluteFill>;
};
const MapCard: React.FC<{c: any; t: number; toS: (p: number[]) => number[]}> = ({c, t, toS}) => {
  const lt = t - c.t; const inn = outBack(clamp(lt / 0.35)); const o = clamp((c.d - lt) / 0.3);
  if (c.kind === 'vs') return <div style={{position: 'absolute', top: 150, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: o, transform: `scale(${inn})`}}>
    <div style={{fontFamily: INTER, fontWeight: 900, fontSize: 30, color: YEL, letterSpacing: 5, ...stroke(5)}}>{c.label}</div>
    <div style={{display: 'flex', alignItems: 'center', gap: 40, marginTop: 8}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 18}}><Flag c={c.A} size={130} border={6} /><div style={{fontFamily: ANTON, fontSize: 64, color: 'white', ...stroke(6)}}>{nm(c.A).toUpperCase()}</div></div>
      <div style={{fontFamily: ANTON, fontSize: 96, color: YEL, ...stroke(6)}}>VS</div>
      <div style={{display: 'flex', alignItems: 'center', gap: 18}}><div style={{fontFamily: ANTON, fontSize: 64, color: 'white', ...stroke(6)}}>{nm(c.B).toUpperCase()}</div><Flag c={c.B} size={130} border={6} /></div>
    </div></div>;
  if (c.kind === 'stamp') {
    const u = outBack(clamp(lt / 0.25));
    return <div style={{position: 'absolute', top: 360, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: o}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 26}}>
        <Flag c={c.B} size={170} border={7} style={{filter: 'grayscale(1) brightness(.75)'}} />
        <div style={{fontFamily: ANTON, fontSize: 110, color: '#ff2b2b', border: '9px solid #ff2b2b', padding: '0 22px', transform: `rotate(-10deg) scale(${1.9 - 0.9 * u})`, opacity: clamp(u * 2), background: 'rgba(0,0,0,.4)'}}>ELIMINADO</div>
      </div></div>;
  }
  if (c.kind === 'grid' || c.kind === 'top16') {
    const list: string[] = c.kind === 'grid' ? c.teams : ['AR', 'BR', 'MX', 'UY', 'CO', 'EC', 'PE', 'CL', 'ES', 'DE', 'FR', 'PT', 'GB', 'NL', 'US', 'CA'];
    const cols = c.kind === 'grid' ? 16 : 8; const sz = c.kind === 'grid' ? 88 : 150;
    const groups = c.kind === 'top16' ? [['LATINOAMÉRICA', 0, 8], ['EUROPA', 8, 14], ['NORTEAMÉRICA', 14, 16]] : null;
    return <AbsoluteFill style={{background: `rgba(5,8,20,${0.82 * o})`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', opacity: o}}>
      <div style={{fontFamily: ANTON, fontSize: 96, color: YEL, ...stroke(7), transform: `scale(${inn})`}}>{c.kind === 'grid' ? c.title : 'LOS 16 MEJORES'}</div>
      {groups ? <div style={{display: 'flex', flexDirection: 'column', gap: 18, marginTop: 10}}>
        {groups.map(([g, a, b]: any, gi) => <div key={g} style={{display: 'flex', alignItems: 'center', gap: 18}}>
          <div style={{fontFamily: INTER, fontWeight: 900, fontSize: 30, color: 'white', width: 300, textAlign: 'right'}}>{g}</div>
          {list.slice(a, b).map((x, i) => {const u = outBack(clamp((lt - 0.2 - (a + i) * 0.06) / 0.3)); return <div key={x} style={{transform: `scale(${u})`, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
            <Flag c={x} size={120} border={5} /><div style={{fontFamily: INTER, fontWeight: 900, fontSize: 20, color: 'white', marginTop: 4}}>{nm(x).toUpperCase()}</div></div>;})}
        </div>)}
      </div> :
        <div style={{display: 'grid', gridTemplateColumns: `repeat(${cols}, ${sz}px)`, gap: 14, marginTop: 20}}>
          {list.map((x, i) => {const u = outBack(clamp((lt - 0.15 - i * 0.025) / 0.3)); return <div key={x} style={{transform: `scale(${u})`}}><Flag c={x} size={sz} border={4} /></div>;})}
        </div>}
    </AbsoluteFill>;
  }
  if (c.kind === 'champ') {
    const conf = Array.from({length: 80}, (_, i) => {
      const x = (i * 211) % 1920, sp = 200 + (i * 37) % 220, y = ((lt * sp + i * 97) % 1250) - 120, r = (i * 53) % 360 + lt * 200;
      return <rect key={i} x={x + Math.sin(lt * 3 + i) * 30} y={y} width={14} height={8} fill={[col(c.A), YEL, '#ffffff', '#5fb2f0'][i % 4]} transform={`rotate(${r} ${x} ${y})`} />;
    });
    return <AbsoluteFill style={{opacity: o}}>
      <svg width={1920} height={1080} style={{position: 'absolute'}}>{conf}</svg>
      <div style={{position: 'absolute', top: 150, left: 0, right: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 30, transform: `scale(${inn})`}}>
        <Trophy size={230} /><div style={{transform: `translateY(${-Math.abs(Math.sin(lt * 5)) * 26}px)`}}><Flag c={c.A} size={250} border={10} /></div><Trophy size={230} />
      </div>
      <div style={{position: 'absolute', top: 470, left: 0, right: 0, textAlign: 'center', transform: `scale(${outBack(clamp((lt - 0.2) / 0.4))})`}}>
        <div style={{fontFamily: ANTON, fontSize: 170, color: 'white', ...stroke(10), textShadow: '0 12px 0 #000', lineHeight: 1}}>¡{nm(c.A).toUpperCase()}!</div>
        <div style={{fontFamily: ANTON, fontSize: 76, color: YEL, ...stroke(6)}}>CAMPEONA DEL MUNDO</div>
      </div>
    </AbsoluteFill>;
  }
  return null;
};

// ======================= CUADRO =======================
const BR_ = D.bracket;
const SW = 250, SH = 66;
const Slot: React.FC<{c?: string; x: number; y: number; score?: number | null; win?: boolean; lose?: boolean; glow?: number}> = ({c, x, y, score, win, lose, glow = 0}) => (
  <div style={{position: 'absolute', left: x, top: y, width: SW, height: SH, borderRadius: 14, background: win ? YEL : 'rgba(11,16,34,.94)',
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
  return <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 40%, #1b2f5c 0%, #0b1022 70%)'}}>
    <div style={{position: 'absolute', top: 26, left: 0, right: 0, textAlign: 'center', fontFamily: ANTON, fontSize: 84, color: YEL, ...stroke(6), transform: `scale(${outBack(clamp(t / 0.35))})`}}>{title}</div>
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
  const cx = F[IC], cy = F[IC + 1], cz = F[IC + 2] / 1000; const minute = F[IM], sA = F[ISA], sB = F[ISB], ph = F[IPH], slow = F[ISL] / 100;
  const goals = m.goals as any[]; const cuts = m.cuts as number[];
  const cutNear = cuts.some(c => Math.abs(f - c) <= 1);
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
  const scoreboard = <div style={{position: 'absolute', left: 36, top: 30, display: 'flex', alignItems: 'stretch', borderRadius: 14, overflow: 'hidden', boxShadow: '0 8px 24px rgba(0,0,0,.5)'}}>
    <div style={{display: 'flex', alignItems: 'center', gap: 12, background: INK, padding: '8px 16px'}}>
      <Flag c={A} size={44} border={2} /><div style={{fontFamily: ANTON, fontSize: 36, color: 'white'}}>{nm(A).slice(0, 3).toUpperCase()}</div>
      <div style={{fontFamily: ANTON, fontSize: 44, color: INK, background: YEL, borderRadius: 8, padding: '0 14px', margin: '0 4px', transform: `scale(${pop})`}}>{sA} - {sB}</div>
      <div style={{fontFamily: ANTON, fontSize: 36, color: 'white'}}>{nm(B).slice(0, 3).toUpperCase()}</div><Flag c={B} size={44} border={2} />
    </div>
    <div style={{fontFamily: INTER, fontWeight: 900, fontSize: 28, color: 'white', background: minute > 90 ? '#7b2cbf' : '#d4202c', display: 'flex', alignItems: 'center', padding: '0 16px', minWidth: 90, justifyContent: 'center'}}>{clock}</div>
  </div>;
  const tag = <div style={{position: 'absolute', right: 36, top: 36, fontFamily: ANTON, fontSize: 30, color: YEL, background: 'rgba(11,16,34,.88)', padding: '6px 18px', borderRadius: 12, letterSpacing: 2}}>{m.label}{m.kind !== 'fast' ? ' · ⚡' : ''}</div>;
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
      <Flag c={c} size={150} border={7} /><div style={{fontFamily: ANTON, fontSize: 210, color: YEL, ...stroke(9), textShadow: '0 10px 0 #000'}}>¡GOOOL!</div></div>
      <div style={{position: 'absolute', left: 0, bottom: 150, display: 'flex', alignItems: 'stretch', transform: `translateX(${(1 - ease(clamp(u / 0.15))) * -900}px)`, opacity: o}}>
        <div style={{background: col(c), width: 26}} /><div style={{background: INK, padding: '12px 30px', display: 'flex', alignItems: 'center', gap: 18}}>
          <Flag c={c} size={60} border={3} /><div style={{fontFamily: ANTON, fontSize: 50, color: 'white'}}>GOL DE {nm(c).toUpperCase()}</div><div style={{fontFamily: ANTON, fontSize: 50, color: YEL}}>{g.m}'</div></div></div></>;
  }}
  let wipe = null;
  for (const c of cuts) {const d = f - c; if (d < -10 || d > 10) continue;
    const u = (d + 10) / 20; const g = goals.filter(gg => gg.f <= c).pop(); const cc = g ? col(g.side === 0 ? A : B) : '#7b2cbf'; const fc = g ? (g.side === 0 ? A : B) : null; const x = -2600 + u * 5200;
    wipe = <div style={{position: 'absolute', inset: 0, overflow: 'hidden'}}>
      <div style={{position: 'absolute', top: -300, left: x - 400, width: 900, height: 1700, background: cc, transform: 'skewX(-18deg)'}} />
      <div style={{position: 'absolute', top: -300, left: x + 380, width: 260, height: 1700, background: YEL, transform: 'skewX(-18deg)'}} />
      <div style={{position: 'absolute', top: -300, left: x + 560, width: 900, height: 1700, background: INK, transform: 'skewX(-18deg)'}} />
      {fc && <div style={{position: 'absolute', top: 390, left: x + 700, transform: `rotate(${u * 720}deg)`}}><Flag c={fc} size={300} border={10} /></div>}</div>;
  }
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
    {world}{bars}{ph !== 0 && scoreboard}{ph !== 0 && tag}{minimap}{intro}{gol}{card}{post}{wipe}
  </AbsoluteFill>;
};

const Ask: React.FC = () => {
  const f = useCurrentFrame(); const t = f / FPS; const u = outBack(clamp(t / 0.3));
  return <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, #16305e 0%, #0b1022 70%)', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
    <div style={{transform: `scale(${u})`, textAlign: 'center'}}>
      <div style={{fontFamily: ANTON, fontSize: 130, color: YEL, ...stroke(7), lineHeight: 1.05}}>¿QUIÉN LO GANARÍA</div>
      <div style={{fontFamily: ANTON, fontSize: 130, color: 'white', ...stroke(7), lineHeight: 1.05}}>DE VERDAD?</div>
      <div style={{fontFamily: INTER, fontWeight: 900, fontSize: 44, color: 'white', marginTop: 26}}>Te leo en comentarios ↓</div></div>
  </AbsoluteFill>;
};

export const BR4: React.FC = () => {
  const [h] = useState(() => delayRender('fuentes'));
  useEffect(() => {Promise.all([document.fonts.load('40px Anton'), document.fonts.load('900 40px Inter'), document.fonts.load('700 40px Inter')]).then(() => continueRender(h)).catch(() => continueRender(h));}, [h]);
  const f = useCurrentFrame(); const t = f / FPS;
  return <AbsoluteFill style={{background: INK}}>
    <style>{FONT_CSS}</style>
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
      const prev = (D.scenes as any[])[k - 1]; if (k === 0 || (prev && prev.kind === s.kind && s.kind === 'map')) return null;
      const d = f - s.f0; if (d < -8 || d > 8) return null; const u = (d + 8) / 16; const x = -2400 + u * 4800;
      return <div key={'st' + k} style={{position: 'absolute', inset: 0, overflow: 'hidden'}}>
        <div style={{position: 'absolute', top: -300, left: x - 300, width: 700, height: 1700, background: YEL, transform: 'skewX(-18deg)'}} />
        <div style={{position: 'absolute', top: -300, left: x + 400, width: 900, height: 1700, background: INK, transform: 'skewX(-18deg)'}} /></div>;
    })}
  </AbsoluteFill>;
};
