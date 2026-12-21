// Miniatura en el mismo estilo: un fotograma del mapa del vídeo + texto gigante a dos colores.
import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill} from 'remotion';
import {drawMap} from './RodearHex';
const INK = '#0d2338';
const st = (w: number) => ({WebkitTextStroke: `${w}px ${INK}`, paintOrder: 'stroke fill'} as any);
const Line: React.FC<{txt: string; fs: number; col: string}> = ({txt, fs, col}) => (<div style={{fontFamily: 'Lilita', fontSize: fs, lineHeight: 1, color: '#fff', ...st(fs * 0.16), textShadow: '0 12px 0 rgba(0,0,0,0.45)', whiteSpace: 'nowrap'}}>
  {txt.split('*').map((p, i) => <span key={i} style={{color: i % 2 ? col : '#fff'}}>{p}</span>)}</div>);
export const HexThumb: React.FC<{t: number; top: string; bottom: string; col: string; fs1: number; fs2: number; badge?: string}> = ({t, top, bottom, col, fs1, fs2, badge}) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current; if (!c) return; const x = c.getContext('2d'); if (x) drawMap(x, t); }, [t]);
  return (<AbsoluteFill>
    <canvas ref={ref} width={1920} height={1080} style={{position: 'absolute', inset: 0}} />
    <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 45%, rgba(4,14,32,0.55) 100%)'}} />
    <div style={{position: 'absolute', left: 0, right: 0, top: 26, display: 'flex', justifyContent: 'center', transform: 'rotate(-2deg)'}}><Line txt={top} fs={fs1} col={col} /></div>
    <div style={{position: 'absolute', left: 0, right: 0, bottom: 34, display: 'flex', justifyContent: 'center', transform: 'rotate(-2deg)'}}><Line txt={bottom} fs={fs2} col={col} /></div>
    {badge ? <div style={{position: 'absolute', right: 60, top: 300, transform: 'rotate(8deg)', fontFamily: 'Lilita', fontSize: 120, color: INK, background: col, border: `10px solid ${INK}`, borderRadius: 30, padding: '0 34px', boxShadow: '0 12px 0 rgba(0,0,0,0.4)'}}>{badge}</div> : null}
  </AbsoluteFill>);
};
