// Miniaturas de los vídeos flagx: la miniatura estándar (fondo + foco) con banderas ANTES/DESPUÉS encima y el texto gigante arriba.
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { BigLine, Thumb, type ThumbV } from '../Thumb';
import { FaceSvg } from '../Face';
import type { Mood } from '../builder';
import { C, DISPLAY, stroke } from '../theme';
import { useFlagsX, xFlag } from './FlagX';
import type { Col } from './recolor';

const INK = C.ink;
export type XItem = { id: string; mode: 'o' | 'm'; x: number; y: number; w: number; rot?: number; badge?: string; mood?: Mood; label?: string; glow?: string };
export type ThumbXV = ThumbV & { fx: { col: Col; items: XItem[]; arrows?: [number, number, number, number][] } };

const Arrow: React.FC<{ a: [number, number, number, number] }> = ({ a: [x1, y1, x2, y2] }) => {
  const ang = Math.atan2(y2 - y1, x2 - x1), len = Math.hypot(x2 - x1, y2 - y1);
  return (
    <svg width={1280} height={720} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
      <g transform={`translate(${x1},${y1}) rotate(${(ang * 180) / Math.PI})`}>
        <path d={`M0,-22 L${len - 60},-22 L${len - 60},-52 L${len},0 L${len - 60},52 L${len - 60},22 L0,22 Z`} fill="#fff" stroke={INK} strokeWidth={9} strokeLinejoin="round" />
      </g>
    </svg>
  );
};

export const ThumbX: React.FC<{ cfg: ThumbXV }> = ({ cfg }) => {
  const ready = useFlagsX([...new Set(cfg.fx.items.map((i) => i.id))], cfg.fx.col);
  const base: ThumbV = { ...cfg, top: undefined, bottom: undefined };
  const acc = cfg.accent ?? '#FFD23F';
  return (
    <AbsoluteFill>
      <Thumb cfg={base} />
      {ready && (cfg.fx.arrows ?? []).map((a, i) => <Arrow key={i} a={a} />)}
      {ready && cfg.fx.items.map((it, i) => {
        const f = xFlag(cfg.fx.col, it.id); if (!f) return null;
        const h = it.w * 0.75;
        return (
          <div key={i} style={{ position: 'absolute', left: it.x - it.w / 2, top: it.y - h / 2, width: it.w, height: h, transform: `rotate(${it.rot ?? 0}deg)` }}>
            <div style={{ position: 'absolute', inset: -12, background: '#fff', border: `6px solid ${INK}`, borderRadius: 14, boxShadow: `0 10px 0 ${INK}${it.glow ? `, 0 0 50px 18px ${it.glow}` : ''}` }} />
            <img src={it.mode === 'o' ? f.o : f.m} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: `3px solid ${INK}` }} />
            {it.mood && <div style={{ position: 'absolute', left: it.w / 2 - h * 0.36, top: h * 0.14 }}><FaceSvg mood={it.mood} t={0.5 + i} size={h * 0.72} /></div>}
            {it.label && <div style={{ position: 'absolute', left: '50%', top: -h * 0.27 - 26, transform: 'translateX(-50%)', background: INK, color: '#fff', fontFamily: DISPLAY, fontSize: Math.max(30, it.w * 0.11), padding: '2px 16px', borderRadius: 12, border: '4px solid #fff', whiteSpace: 'nowrap' }}>{it.label}</div>}
            {it.badge && <div style={{ position: 'absolute', right: -40, bottom: -42, transform: 'rotate(-9deg)', background: C.no, color: '#fff', border: `6px solid ${INK}`, borderRadius: 20, padding: '0 18px', fontFamily: DISPLAY, fontSize: Math.max(48, it.w * 0.2), textShadow: stroke(3), boxShadow: `0 7px 0 ${INK}`, whiteSpace: 'nowrap' }}>{it.badge}</div>}
          </div>
        );
      })}
      {cfg.top && <BigLine text={cfg.top} accent={acc} size={96} y={70} maxW={1180} />}
      {cfg.bottom && <BigLine text={cfg.bottom} accent={acc} size={112} y={640} maxW={1180} rot={-1.5} />}
    </AbsoluteFill>
  );
};
