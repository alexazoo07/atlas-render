// Motor extra de los vídeos «¿Y si el AMARILLO / AZUL abandonara TODAS las banderas?» (archivos nuevos: no toca el motor común).
// - Tarjeta ANTES/AHORA con la bandera grande: las piezas del color se despegan y salen volando hacia el protagonista.
// - En el mapa, desde el veredicto, el país lleva su bandera SIN ese color.
// - Protagonista: gota de pintura con cara (drop_y / drop_b).
import React, { useEffect, useState } from 'react';
import { continueRender, delayRender, staticFile } from 'remotion';
import { FLAG_CACHE } from '../MapLayer';
import { OBJ } from '../objects';
import { LAY } from '../layout';
import { BODY, C, DISPLAY, stroke } from '../theme';
import { isolate, recolor, type Col } from './recolor';
import type { Spec } from '../builder';

const INK = C.ink;
export const COLX: Record<Col, { main: string; light: string; dark: string; name: string }> = {
  y: { main: '#FFD23F', light: '#FFF1A8', dark: '#E0A800', name: 'AMARILLO' },
  b: { main: '#2F6BFF', light: '#9CC1FF', dark: '#1A3FB0', name: 'AZUL' },
};

// ---------- protagonista: gota de pintura ----------
const drop = (c: { main: string; light: string; dark: string }) => (
  <g stroke={INK} strokeWidth={7} strokeLinejoin="round">
    <path d="M0,-104 C22,-70 86,-40 86,14 C86,64 48,96 0,96 C-48,96 -86,64 -86,14 C-86,-40 -22,-70 0,-104 Z" fill={c.main} />
    <path d="M-58,10 C-60,-14 -46,-34 -26,-52" stroke={c.light} strokeWidth={12} strokeLinecap="round" fill="none" />
    <path d="M60,40 C54,62 36,78 14,84" stroke={c.dark} strokeWidth={9} strokeLinecap="round" fill="none" />
  </g>
);
(OBJ as Record<string, React.ReactNode>).drop_y = drop(COLX.y);
(OBJ as Record<string, React.ReactNode>).drop_b = drop(COLX.b);

// ---------- datos en el spec ----------
export type Swap = { id: string; tc: number; until?: number; card?: { t0: number; t1: number; pct: string; big?: boolean } };
export type XData = { col: Col; swaps: Swap[] };
export const xOf = (spec: Spec) => (spec as unknown as { x?: XData }).x;

// ---------- banderas modificadas (data-URL) ----------
const XC: Record<string, { o: string; m: string; i: string }> = {};
const u = (s: string) => 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(s)));
export const useFlagsX = (ids: string[], col: Col | undefined) => {
  const key = col + ids.join(',');
  const [ready, setReady] = useState(!col || ids.every((i) => XC[col + i]));
  useEffect(() => {
    if (!col) return;
    const miss = ids.filter((i) => !XC[col + i]);
    if (!miss.length) return;
    const h = delayRender('flagsx');
    Promise.all(miss.map((id) => fetch(staticFile(`flags/${id.toLowerCase()}.svg`)).then((r) => (r.ok ? r.text() : '')).then((txt) => {
      XC[col + id] = txt ? { o: u(txt), m: u(recolor(txt, col)), i: u(isolate(txt, col)) } : { o: '', m: '', i: '' };
      if (txt && !FLAG_CACHE[id]) FLAG_CACHE[id] = XC[col + id].o;
    }).catch(() => { XC[col + id] = { o: '', m: '', i: '' }; }))).then(() => { setReady(true); continueRender(h); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return ready;
};
export const xFlag = (col: Col, id: string) => XC[col + id];

/** Banderas para el mapa en el instante t: las ya "reveladas" van sin el color. */
export const swapFlags = (flags: Record<string, string>, x: XData, t: number) => {
  const out: Record<string, string> = { ...flags };
  const on: Record<string, number> = {};
  for (const s of x.swaps) if (t >= s.tc && (s.until === undefined || t < s.until) && XC[x.col + s.id]?.m && s.tc >= (on[s.id] ?? -1)) { on[s.id] = s.tc; out[s.id] = XC[x.col + s.id].m; }
  return out;
};

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const easeOut = (v: number) => 1 - Math.pow(1 - clamp(v), 3);
const easeIn = (v: number) => Math.pow(clamp(v), 2);

/** Tarjeta ANTES / AHORA con la bandera grande y el color que se escapa. */
export const SwapCard: React.FC<{ s: Swap; col: Col; t: number; hero?: [number, number] }> = ({ s, col, t, hero }) => {
  const c = s.card!, f = XC[col + s.id];
  if (!f) return null;
  const P = LAY.portrait;
  const W = P ? 560 : 404, FW = W - 36, FH = FW * 0.75;
  const left = P ? LAY.w - 150 - W : LAY.w - 24 - W, top = P ? 250 : 112;
  const a = easeOut((t - c.t0) / 0.45) * clamp((c.t1 - t) / 0.3);
  const d = t - s.tc; // tiempo desde el veredicto
  const after = d >= 0;
  const tense = !after && d > -1.4 ? Math.sin(t * 48) * 1.6 * (1 + d / 1.4) : 0;
  // capa del color: se despega, sube y se desvanece
  const k = clamp(d / 1.0);
  const lift = after ? { transform: `translate(${-k * 60}px, ${-easeIn(k) * 190}px) scale(${1 + 0.18 * easeOut(d / 0.25) - 0.35 * k}) rotate(${-k * 14}deg)`, opacity: 1 - easeIn(clamp((d - 0.35) / 0.65)) } : { opacity: 0 };
  const glow = !after && d > -1.4 ? `drop-shadow(0 0 ${6 + 6 * Math.abs(Math.sin(t * 9))}px ${COLX[col].main})` : 'none';
  const badge = easeOut((d - 0.35) / 0.3);
  const bS = 1 + 0.35 * Math.exp(-(d - 0.35) * 8) * (d > 0.35 ? 1 : 0);
  // partículas hacia el protagonista
  const cx = left + W / 2, cy = top + 56 + FH / 2;
  const parts = after && d < 1.4 && hero ? Array.from({ length: 22 }, (_, i) => {
    const q = clamp((d - i * 0.025) / 0.95);
    if (q <= 0 || q >= 1) return null;
    const sx = cx + Math.cos(i * 2.39) * FW * 0.32, sy = cy + Math.sin(i * 1.7) * FH * 0.3;
    const mx = (sx + hero[0]) / 2 + Math.sin(i) * 160, my = Math.min(sy, hero[1]) - 120 - (i % 5) * 30;
    const e = easeIn(q), x = (1 - e) * (1 - e) * sx + 2 * (1 - e) * e * mx + e * e * hero[0], y = (1 - e) * (1 - e) * sy + 2 * (1 - e) * e * my + e * e * hero[1];
    const r = (P ? 20 : 16) * (1 - q * 0.6) * (0.6 + (i % 3) * 0.3);
    return <div key={i} style={{ position: 'absolute', left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: '50%', background: COLX[col].main, border: `3px solid ${INK}`, opacity: 1 - q * 0.3 }} />;
  }) : null;
  const label = after ? `SIN ${COLX[col].name}` : 'ANTES';
  return (
    <>
      <div style={{ position: 'absolute', left, top, width: W, transform: `translateX(${(1 - a) * (W + 60)}px)`, background: '#FFF8EA', border: `5px solid ${INK}`, borderRadius: 22, boxShadow: `0 7px 0 ${INK}`, padding: '10px 18px 18px' }}>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 8 }}>
          <span style={{ background: after ? C.no : INK, color: after ? '#fff' : COLX[col].main, fontFamily: DISPLAY, fontSize: P ? 38 : 30, padding: '2px 18px', borderRadius: 12, letterSpacing: 1, transform: `scale(${after ? 1 + 0.25 * Math.exp(-d * 10) : 1})`, textShadow: after ? stroke(2) : undefined }}>{label}</span>
        </div>
        <div style={{ position: 'relative', width: FW, height: FH, transform: `rotate(${tense * 0.4}deg) translateX(${tense}px)`, filter: glow }}>
          <div style={{ position: 'absolute', inset: 0, border: `4px solid ${INK}`, borderRadius: 6, overflow: 'hidden', background: '#fff' }}>
            <img src={after ? f.m : f.o} style={{ width: '100%', height: '100%', display: 'block' }} />
          </div>
          {after && <img src={f.i} style={{ position: 'absolute', left: 4, top: 4, width: FW - 8, height: FH - 8, ...lift }} />}
          {badge > 0 && (
            <div style={{ position: 'absolute', right: -22, bottom: -26, transform: `scale(${badge * bS}) rotate(-8deg)`, background: C.no, color: '#fff', border: `5px solid ${INK}`, borderRadius: 18, padding: '2px 14px', fontFamily: DISPLAY, fontSize: c.big ? (P ? 64 : 54) : P ? 50 : 42, textShadow: stroke(2.5), boxShadow: `0 5px 0 ${INK}`, whiteSpace: 'nowrap' }}>{c.pct}</div>
          )}
        </div>
        <div style={{ marginTop: 10, fontFamily: BODY, fontWeight: 900, fontSize: P ? 26 : 20, color: '#5E5868', textAlign: after ? 'left' : 'center' }}>{after ? 'de su bandera:' : `¿qué queda sin el ${COLX[col].name.toLowerCase()}?`}</div>
      </div>
      {parts}
    </>
  );
};
