import React from 'react';
import {Img, staticFile} from 'remotion';

export type Mood3 = 'neutral' | 'happy' | 'sad' | 'angry' | 'scared' | 'shock' | 'sleep' | 'confused' | 'smug' | 'blush' | 'cry' | 'serious' | 'excited' | 'dead' | 'strain' | 'tired' | 'determined' | 'worried' | 'panic';

const MOODMAP: Record<string, Mood3> = {
  excited: 'excited', scared: 'scared', sad: 'sad', angry: 'angry', content: 'smug', sarcastic: 'smug', serious: 'serious',
  confused: 'confused', proud: 'smug', happy: 'happy', dramatic: 'serious', annoyed: 'angry', embarrassed: 'blush', calm: 'neutral',
};
const moodOf3 = (e?: string, f?: string): Mood3 => {
  if (f === 'cry') return 'cry';
  if (f === 'shock') return 'shock';
  if (f === 'sleep') return 'sleep';
  if (f === 'angry') return 'angry';
  if (f === 'blush') return 'blush';
  return (e && MOODMAP[e]) || 'neutral';
};

import {Acc3} from './Acc3';
export type Ball3Props = {
  c: string; r: number; t: number; mood: Mood3; talk?: number; look?: number; blink?: boolean; stone?: number; seed?: number;
  sweat?: boolean; noAcc?: boolean; lookUp?: number;
};

export const Ball3: React.FC<Ball3Props> = ({c, r, t, mood, talk = 0, look = 0, blink, stone = 0, seed = 0, sweat, noAcc, lookUp = 0}) => {
  const lc = c.toLowerCase();
  const eyeR = r * 0.26, ey = -r * 0.16, ex = r * 0.31;
  const m = stone > 0.6 ? 'dead' : mood;
  const px = look * eyeR * 0.42, py = lookUp * eyeR * 0.35;
  // eye shape per mood
  let open = 1, pup = 0.42, lidA = 0, lidL = 0; // lid angle (deg) & lid level (0..1 covered)
  let brow = 0, browY = -0.62; // brow tilt (positive = angry inner-down)
  if (m === 'scared') {pup = 0.26; open = 1.15; brow = -18;}
  if (m === 'shock') {pup = 0.18; open = 1.25; brow = -22; browY = -0.8;}
  if (m === 'angry') {lidA = 18; lidL = 0.35; brow = 26;}
  if (m === 'smug') {lidL = 0.42; brow = -6;}
  if (m === 'sad' || m === 'cry') {lidA = -16; lidL = 0.28; brow = -24; pup = 0.4;}
  if (m === 'serious') {lidL = 0.22; brow = 10;}
  if (m === 'confused') {brow = 0;}
  if (m === 'excited') {open = 1.1; pup = 0.36; brow = -10;}
  if (m === 'blush') {lidL = 0.2;}
  if (m === 'strain') {lidL = 0.6; lidA = 14; brow = 30; pup = 0.36;}
  if (m === 'tired') {lidL = 0.55; lidA = -10; brow = -16; pup = 0.38; browY = -0.55;}
  if (m === 'determined') {lidL = 0.3; lidA = 10; brow = 20; pup = 0.4;}
  if (m === 'worried') {brow = -28; browY = -0.72; pup = 0.32; open = 1.08;}
  if (m === 'panic') {pup = 0.16; open = 1.3; brow = -26; browY = -0.85;}
  const closedHappy = m === 'happy' && talk < 0.15;
  const sleeping = m === 'sleep' || m === 'dead';
  const isBlink = blink && !sleeping;
  const mouthOpen = stone > 0.3 ? 0 : talk;
  return (
    <svg width={r * 3} height={r * 3.2} viewBox={`${-r * 1.5} ${-r * 1.9} ${r * 3} ${r * 3.2}`} style={{overflow: 'visible'}}>
      {/* body */}
      <image href={staticFile(`lava2/balls/${lc}.png`)} x={-r * 1.03} y={-r * 1.03} width={r * 2.06} height={r * 2.06} />
      {stone > 0 && <image href={staticFile(`lava2/balls/${lc}_stone.png`)} x={-r * 1.03} y={-r * 1.03} width={r * 2.06} height={r * 2.06} opacity={Math.min(1, stone * 1.2)}
        style={{clipPath: `inset(${(1 - Math.min(1, stone * 1.3)) * 100}% 0 0 0)`}} />}
      {stone > 0.5 && <g stroke="#3a3632" strokeWidth={r * 0.04} fill="none" strokeLinecap="round" opacity={Math.min(1, (stone - 0.5) * 3)}>
        <path d={`M${-r * 0.55} ${-r * 0.72} L${-r * 0.3} ${-r * 0.3} L${-r * 0.45} ${r * 0.05} L${-r * 0.12} ${r * 0.55}`} />
        <path d={`M${r * 0.48} ${-r * 0.78} L${r * 0.28} ${-r * 0.35} L${r * 0.55} ${r * 0.0}`} />
        <path d={`M${r * 0.05} ${r * 0.62} L${r * 0.22} ${r * 0.3}`} />
      </g>}
      {!noAcc && stone < 0.5 && <Acc3 c={c} r={r} t={t} />}
      {!noAcc && stone >= 0.5 && <g style={{filter: 'grayscale(1) brightness(1.05)'}}><Acc3 c={c} r={r} t={t} /></g>}
      {/* eyes */}
      {[-1, 1].map((s) => {
        const cx = s * ex;
        if (sleeping || isBlink) {
          return <path key={s} d={`M${cx - eyeR * 0.85} ${ey} Q${cx} ${ey + eyeR * (m === 'dead' ? 0.35 : 0.55)} ${cx + eyeR * 0.85} ${ey}`} fill="none" stroke={m === 'dead' ? '#2f2c29' : '#111'} strokeWidth={r * 0.07} strokeLinecap="round" />;
        }
        if (closedHappy) {
          return <path key={s} d={`M${cx - eyeR * 0.85} ${ey + eyeR * 0.25} Q${cx} ${ey - eyeR * 0.75} ${cx + eyeR * 0.85} ${ey + eyeR * 0.25}`} fill="none" stroke="#111" strokeWidth={r * 0.07} strokeLinecap="round" />;
        }
        const ry = eyeR * 1.15 * open;
        return (
          <g key={s}>
            <ellipse cx={cx} cy={ey} rx={eyeR * open} ry={ry} fill="#fff" stroke="#111" strokeWidth={r * 0.055} />
            <circle cx={cx + px} cy={ey + py + (m === 'sad' || m === 'cry' ? eyeR * 0.2 : 0)} r={eyeR * pup} fill="#111" />
            <circle cx={cx + px - eyeR * pup * 0.35} cy={ey + py - eyeR * pup * 0.4} r={eyeR * pup * 0.32} fill="#fff" />
            {lidL > 0 && <g transform={`rotate(${s * -lidA} ${cx} ${ey})`}>
              <clipPath id={`lid${c}${s}${seed}`}><ellipse cx={cx} cy={ey} rx={eyeR * open} ry={ry} /></clipPath>
              <rect x={cx - eyeR * 1.3} y={ey - ry * 1.2} width={eyeR * 2.6} height={ry * 2 * lidL + ry * 0.2} fill="#6d6d6d" clipPath={`url(#lid${c}${s}${seed})`} opacity={0.0} />
              <path d={`M${cx - eyeR * 1.05} ${ey - ry + ry * 2 * lidL} L${cx + eyeR * 1.05} ${ey - ry + ry * 2 * lidL}`} stroke="#111" strokeWidth={r * 0.065} strokeLinecap="round" />
            </g>}
          </g>
        );
      })}
      {/* lid fill (skin-less: dark translucent) */}
      {/* brows */}
      {!sleeping && m !== 'neutral' && m !== 'happy' && m !== 'blush' && [-1, 1].map((s) => (
        <path key={'b' + s} d={`M${s * ex - eyeR * 0.85} ${ey + eyeR * browY * 1.6} L${s * ex + eyeR * 0.85} ${ey + eyeR * browY * 1.6}`}
          transform={`rotate(${s * brow} ${s * ex} ${ey + eyeR * browY * 1.6})`} stroke="#111" strokeWidth={r * 0.075} strokeLinecap="round" />
      ))}
      {/* mouth */}
      {mouthOpen > 0.06 && stone < 0.3 && (() => {
        const w = r * (0.18 + 0.16 * mouthOpen) * (m === 'scared' || m === 'shock' ? 1.15 : 1);
        const h = r * (0.06 + 0.32 * mouthOpen);
        const my = r * 0.36;
        return <g>
          <path d={`M${-w} ${my} Q0 ${my - h * 0.25} ${w} ${my} Q${w * 0.9} ${my + h * 1.6} 0 ${my + h * 1.7} Q${-w * 0.9} ${my + h * 1.6} ${-w} ${my} Z`} fill="#5a1a1a" stroke="#111" strokeWidth={r * 0.05} strokeLinejoin="round" />
          <ellipse cx={0} cy={my + h * 1.15} rx={w * 0.55} ry={h * 0.45} fill="#e76f6f" />
        </g>;
      })()}
      {mouthOpen <= 0.06 && stone < 0.3 && (m === 'happy' || m === 'smug' || m === 'excited') && <path d={`M${-r * 0.16} ${r * 0.38} Q0 ${r * 0.52} ${r * 0.16} ${r * 0.38}`} fill="none" stroke="#111" strokeWidth={r * 0.06} strokeLinecap="round" />}
      {mouthOpen <= 0.06 && stone < 0.3 && (m === 'sad' || m === 'cry' || m === 'scared') && <path d={`M${-r * 0.14} ${r * 0.48} Q0 ${r * 0.36} ${r * 0.14} ${r * 0.48}`} fill="none" stroke="#111" strokeWidth={r * 0.06} strokeLinecap="round" />}
      {mouthOpen <= 0.06 && stone < 0.3 && m === 'shock' && <ellipse cx={0} cy={r * 0.45} rx={r * 0.09} ry={r * 0.12} fill="#5a1a1a" stroke="#111" strokeWidth={r * 0.05} />}
      {mouthOpen <= 0.06 && stone < 0.3 && m === 'strain' && <g>
        <rect x={-r * 0.24} y={r * 0.34} width={r * 0.48} height={r * 0.16} rx={r * 0.05} fill="#fff" stroke="#111" strokeWidth={r * 0.05} />
        {[-0.12, 0, 0.12].map((k) => <path key={k} d={`M${r * k} ${r * 0.34} L${r * k} ${r * 0.5}`} stroke="#111" strokeWidth={r * 0.025} />)}
        <path d={`M${-r * 0.24} ${r * 0.42} L${r * 0.24} ${r * 0.42}`} stroke="#111" strokeWidth={r * 0.025} /></g>}
      {mouthOpen <= 0.06 && stone < 0.3 && m === 'tired' && (() => {const o = 0.5 + 0.5 * Math.sin(t * 9 + seed); return <ellipse cx={0} cy={r * 0.44} rx={r * 0.13} ry={r * (0.06 + 0.07 * o)} fill="#5a1a1a" stroke="#111" strokeWidth={r * 0.05} />;})()}
      {mouthOpen <= 0.06 && stone < 0.3 && m === 'determined' && <path d={`M${-r * 0.14} ${r * 0.44} L${r * 0.14} ${r * 0.41}`} stroke="#111" strokeWidth={r * 0.06} strokeLinecap="round" />}
      {mouthOpen <= 0.06 && stone < 0.3 && m === 'worried' && <path d={`M${-r * 0.16} ${r * 0.46} q${r * 0.08} ${-r * 0.06} ${r * 0.16} 0 q${r * 0.08} ${r * 0.06} ${r * 0.16} 0`} fill="none" stroke="#111" strokeWidth={r * 0.055} strokeLinecap="round" />}
      {mouthOpen <= 0.06 && stone < 0.3 && m === 'panic' && <path d={`M${-r * 0.2} ${r * 0.36} Q0 ${r * 0.3} ${r * 0.2} ${r * 0.36} Q${r * 0.18} ${r * 0.66} 0 ${r * 0.68} Q${-r * 0.18} ${r * 0.66} ${-r * 0.2} ${r * 0.36} Z`} fill="#5a1a1a" stroke="#111" strokeWidth={r * 0.05} />}
      {/* extras */}
      {m === 'cry' && [-1, 1].map((s) => <path key={'t' + s} d={`M${s * ex} ${ey + eyeR} q${s * r * 0.04} ${r * 0.3} 0 ${r * 0.62}`} stroke="#7fd3ff" strokeWidth={r * 0.1} strokeLinecap="round" fill="none" opacity={0.9}
        strokeDasharray={`${r * 0.25} ${r * 0.12}`} strokeDashoffset={-t * r * 1.4} />)}
      {(sweat || m === 'scared' || m === 'strain' || m === 'tired' || m === 'worried' || m === 'panic') && stone < 0.3 && <path d={`M${r * 0.82} ${-r * 0.6} q${r * 0.13} ${r * 0.24} 0 ${r * 0.33} q${-r * 0.13} ${-r * 0.09} 0 ${-r * 0.33}`} fill="#8fdcff" stroke="#1d6fa3" strokeWidth={r * 0.03}
        transform={`translate(0,${((t * 1.3 + seed * 0.37) % 1) * r * 0.35})`} opacity={1 - ((t * 1.3 + seed * 0.37) % 1) * 0.6} />}
      {(m === 'strain' || m === 'tired') && stone < 0.3 && <path d={`M${-r * 0.86} ${-r * 0.45} q${-r * 0.11} ${r * 0.2} 0 ${r * 0.28} q${r * 0.11} ${-r * 0.08} 0 ${-r * 0.28}`} fill="#8fdcff" stroke="#1d6fa3" strokeWidth={r * 0.03} transform={`translate(0,${((t * 1.1 + seed * 0.61) % 1) * r * 0.3})`} opacity={1 - ((t * 1.1 + seed * 0.61) % 1) * 0.6} />}
      {m === 'strain' && stone < 0.3 && [-1, 1].map((s) => <ellipse key={'rc' + s} cx={s * r * 0.52} cy={r * 0.18} rx={r * 0.15} ry={r * 0.07} fill="#ff4040" opacity={0.35} />)}
      {m === 'blush' && [-1, 1].map((s) => <ellipse key={'bl' + s} cx={s * r * 0.5} cy={r * 0.15} rx={r * 0.17} ry={r * 0.08} fill="#ff6b8b" opacity={0.6} />)}
      {m === 'angry' && stone < 0.3 && <g transform={`translate(${r * 0.55},${-r * 0.75}) scale(${r / 60})`} stroke="#d62828" strokeWidth={5} fill="none" strokeLinecap="round">
        <path d="M-12 -4 Q-4 -4 -4 -12" /><path d="M12 -4 Q4 -4 4 -12" /><path d="M-12 4 Q-4 4 -4 12" /><path d="M12 4 Q4 4 4 12" /></g>}
      {m === 'sleep' && [0, 1, 2].map((i) => {
        const ph = (t * 0.6 + i / 3) % 1;
        return <text key={'z' + i} x={r * (0.6 + ph * 0.5)} y={-r * (0.8 + ph * 0.9)} fontSize={r * (0.3 + ph * 0.25)} fontFamily="Lilita One" fill="#fff" stroke="#111" strokeWidth={r * 0.03} opacity={1 - ph}>Z</text>;
      })}
      {m === 'confused' && stone < 0.3 && <text x={r * 0.65} y={-r * 0.85} fontSize={r * 0.6} fontFamily="Lilita One" fill="#ffd23f" stroke="#111" strokeWidth={r * 0.04}>?</text>}
    </svg>
  );
};
