import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import '@fontsource/lilita-one';
import {Ball2, Mood} from '../lava2/Ball2';
const FONT = '"Lilita One", sans-serif';
const SG = (p: string) => staticFile('games/' + p);
const T3: React.FC<{txt: string; size: number; fill?: string; sh?: string; rot?: number}> = ({txt, size, fill = '#FFD23F', sh = '#d62828', rot = 0}) => (
  <div style={{fontFamily: FONT, fontSize: size, color: fill, WebkitTextStroke: `${size * 0.11}px #111`, paintOrder: 'stroke fill', textShadow: `0 ${size * 0.08}px 0 ${sh}, 0 ${size * 0.14}px 18px rgba(0,0,0,0.6)`, lineHeight: 0.95, whiteSpace: 'nowrap', transform: `rotate(${rot}deg)`}}>{txt}</div>
);
const B: React.FC<{c: string; x: number; y: number; r: number; m: Mood; rot?: number; glow?: string; sweat?: boolean}> = ({c, x, y, r, m, rot = 0, glow, sweat}) => (
  <div style={{position: 'absolute', left: x - r * 1.5, top: y - r * 2.9, width: r * 3, height: r * 3.2, transform: `rotate(${rot}deg)`, filter: glow ? `drop-shadow(0 0 18px ${glow}) drop-shadow(0 6px 0 rgba(0,0,0,0.5))` : 'drop-shadow(0 6px 0 rgba(0,0,0,0.5))'}}>
    <Ball2 c={c} r={r} t={0.3} mood={m} look={0} blink={false} seed={3} sweat={sweat} />
  </div>
);
const Bg: React.FC<{n: string; f?: string}> = ({n, f}) => <Img src={SG('bg/' + n + '.jpg')} style={{position: 'absolute', width: 1280, height: 720, objectFit: 'cover', filter: f || 'saturate(1.15) contrast(1.05)'}} />;
const Vig = () => <AbsoluteFill style={{background: 'radial-gradient(ellipse at center, transparent 45%, rgba(0,0,0,0.55) 100%)'}} />;
const Hole: React.FC<{x: number; y: number; w: number}> = ({x, y, w}) => (
  <svg width={1280} height={720} style={{position: 'absolute'}}><ellipse cx={x} cy={y} rx={w} ry={w * 0.3} fill="#0b0710" stroke="#111" strokeWidth={6} />
    {Array.from({length: 14}).map((_, i) => <circle key={i} cx={x - w * 0.7 + (i * 37) % (w * 1.4)} cy={y - 6 - (i % 3) * 8} r={12} fill={['#ff4d4d', '#ffd23f', '#3cc8ff', '#5fe06a', '#c86bff'][i % 5]} stroke="#111" strokeWidth={3} />)}</svg>
);

export const Thumb1: React.FC = () => (
  <AbsoluteFill style={{background: '#000', overflow: 'hidden'}}>
    <Bg n="arena" />
    <Vig />
    <svg width={1280} height={720} style={{position: 'absolute'}}><path d="M150 235 Q640 760 1110 240" stroke="#ff2848" strokeWidth={30} fill="none" opacity={0.4} style={{filter: 'blur(8px)'}} /><path d="M150 235 Q640 760 1110 240" stroke="#ff2848" strokeWidth={12} fill="none" /><path d="M150 235 Q640 760 1110 240" stroke="#fff" strokeWidth={4} fill="none" /></svg>
    <B c="US" x={330} y={610} r={110} m="scared" rot={-8} sweat />
    <B c="MX" x={640} y={590} r={125} m="angry" glow="#ffd23f" />
    <B c="BR" x={950} y={610} r={110} m="shock" rot={8} />
    <div style={{position: 'absolute', top: 28, width: '100%', display: 'flex', justifyContent: 'center'}}><T3 txt="$1,000,000,000" size={120} /></div>
    <div style={{position: 'absolute', top: 175, width: '100%', display: 'flex', justifyContent: 'center'}}><T3 txt="LAST ONE WINS" size={70} fill="#fff" sh="#5a1a8a" rot={-3} /></div>
  </AbsoluteFill>
);
export const Thumb2: React.FC = () => (
  <AbsoluteFill style={{background: '#000', overflow: 'hidden'}}>
    <Bg n="field" f="saturate(1.1) contrast(1.05)" />
    <AbsoluteFill style={{boxShadow: 'inset 0 0 160px rgba(255,0,0,0.55)'}} />
    <svg width={1280} height={720} style={{position: 'absolute'}}><circle cx={640} cy={248} r={80} fill="#ff2020" opacity={0.5} style={{filter: 'blur(20px)'}} /></svg>
    <B c="GB" x={240} y={690} r={115} m="scared" sweat />
    <B c="BR" x={470} y={700} r={105} m="shock" />
    <svg width={1280} height={720} style={{position: 'absolute'}}><line x1={-20} y1={-20} x2={800} y2={610} stroke="#ff1f2f" strokeWidth={6} /><circle cx={800} cy={610} r={26} fill="#ff1f2f" opacity={0.5} /><circle cx={800} cy={610} r={9} fill="#fff" stroke="#ff1f2f" strokeWidth={5} /></svg>
    <div style={{filter: 'drop-shadow(5px 0 0 #ff1f2f) drop-shadow(-5px 0 0 #ff1f2f) drop-shadow(0 5px 0 #ff1f2f) drop-shadow(0 -5px 0 #ff1f2f) drop-shadow(0 0 16px #ff1f2f)'}}><B c="FR" x={800} y={705} r={100} m="scared" /></div>
    <B c="MX" x={1060} y={690} r={115} m="scared" sweat />
    <div style={{position: 'absolute', top: 30, left: 40}}><T3 txt="DON'T" size={150} fill="#ff4d4d" sh="#111" rot={-5} /></div>
    <div style={{position: 'absolute', top: 30, right: 40}}><T3 txt="MOVE!" size={150} fill="#fff" sh="#d62828" rot={5} /></div>
  </AbsoluteFill>
);
export const Thumb3: React.FC = () => (
  <AbsoluteFill style={{background: '#000', overflow: 'hidden'}}>
    <Bg n="stage" />
    <Vig />
    <Img src={SG('spr/stool.png')} style={{position: 'absolute', left: 560, top: 400, width: 160}} />
    <B c="DE" x={640} y={440} r={100} m="smug" glow="#5fe06a" />
    <B c="ES" x={250} y={690} r={130} m="angry" />
    <B c="PT" x={1030} y={690} r={130} m="cry" />
    <div style={{position: 'absolute', top: 24, width: '100%', display: 'flex', justifyContent: 'center'}}><T3 txt="16 COUNTRIES" size={110} /></div>
    <div style={{position: 'absolute', top: 140, width: '100%', display: 'flex', justifyContent: 'center'}}><T3 txt="1 STOOL LEFT" size={120} fill="#ff6bd6" sh="#5a1a8a" rot={-3} /></div>
  </AbsoluteFill>
);
