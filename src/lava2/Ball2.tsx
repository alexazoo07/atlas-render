import React from 'react';
import {Img, staticFile} from 'remotion';

export type Mood = 'neutral' | 'happy' | 'sad' | 'angry' | 'scared' | 'shock' | 'sleep' | 'confused' | 'smug' | 'blush' | 'cry' | 'serious' | 'excited' | 'dead';

const MOODMAP: Record<string, Mood> = {
  excited: 'excited', scared: 'scared', sad: 'sad', angry: 'angry', content: 'smug', sarcastic: 'smug', serious: 'serious',
  confused: 'confused', proud: 'smug', happy: 'happy', dramatic: 'serious', annoyed: 'angry', embarrassed: 'blush', calm: 'neutral',
};
export const moodOf = (e?: string, f?: string): Mood => {
  if (f === 'cry') return 'cry';
  if (f === 'shock') return 'shock';
  if (f === 'sleep') return 'sleep';
  if (f === 'angry') return 'angry';
  if (f === 'blush') return 'blush';
  return (e && MOODMAP[e]) || 'neutral';
};

// accessories drawn in ball space (r = radius)
const Acc: React.FC<{c: string; r: number}> = ({c, r}) => {
  const s = r / 60;
  const g = (y: number, el: React.ReactNode) => <g transform={`translate(0,${-r * y}) scale(${s})`}>{el}</g>;
  switch (c) {
    case 'US': return <image href={staticFile('lava2/spr/hat.png')} x={-r * 1.25} y={-r * 1.62} width={r * 2.5} height={r * 1.3} preserveAspectRatio="xMidYMid meet" />;
    case 'MX': return g(0.8, <>
      <ellipse cx={0} cy={10} rx={96} ry={19} fill="#e9c46a" stroke="#111" strokeWidth={5} />
      <path d="M-36 10 Q-32 -54 0 -58 Q32 -54 36 10 Z" fill="#f4d58d" stroke="#111" strokeWidth={5} />
      <path d="M-33 -4 L33 -4" stroke="#c0392b" strokeWidth={9} /><path d="M-33 -4 L33 -4" stroke="#2a9d8f" strokeWidth={3} strokeDasharray="6 6" /></>);
    case 'FR': return g(0.86, <><ellipse cx={4} cy={0} rx={56} ry={21} fill="#1d1d2b" stroke="#111" strokeWidth={5} /><rect x={-2} y={-32} width={7} height={16} fill="#1d1d2b" /></>);
    case 'GB': return g(0.82, <><ellipse cx={0} cy={6} rx={52} ry={12} fill="#1b1b1b" stroke="#111" strokeWidth={5} />
      <rect x={-33} y={-64} width={66} height={70} rx={4} fill="#262626" stroke="#111" strokeWidth={5} /><rect x={-33} y={-10} width={66} height={10} fill="#a3202b" /></>);
    case 'IE': return g(0.8, <><path d="M-58 8 Q-50 -34 6 -36 Q54 -32 60 2 Q70 8 74 14 L-58 14 Z" fill="#4a5d3f" stroke="#111" strokeWidth={5} />
      <path d="M-40 -10 L40 -12" stroke="#2f3d28" strokeWidth={3} /></>);
    case 'DE': return g(0.12, <><circle cx={-20} cy={0} r={15} fill="rgba(255,255,255,0.12)" stroke="#111" strokeWidth={5} /><circle cx={20} cy={0} r={15} fill="rgba(255,255,255,0.12)" stroke="#111" strokeWidth={5} /><path d="M-5 -2 L5 -2" stroke="#111" strokeWidth={5} /></>);
    case 'CA': return g(0.84, <><path d="M-50 10 Q-46 -48 0 -50 Q46 -48 50 10 Z" fill="#d62828" stroke="#111" strokeWidth={5} />
      <rect x={-52} y={0} width={104} height={14} rx={6} fill="#f1f1f1" stroke="#111" strokeWidth={4} /><circle cx={0} cy={-54} r={11} fill="#f1f1f1" stroke="#111" strokeWidth={4} /></>);
    case 'AU': return g(0.78, <><ellipse cx={0} cy={8} rx={86} ry={16} fill="#a0703c" stroke="#111" strokeWidth={5} />
      <path d="M-40 8 Q-38 -42 0 -44 Q38 -42 40 8 Z" fill="#b8844c" stroke="#111" strokeWidth={5} /><rect x={-40} y={-6} width={80} height={9} fill="#5a3b1a" /></>);
    case 'PT': return g(0.82, <><path d="M-46 8 Q-44 -30 0 -34 Q44 -30 46 8 Z" fill="#f5f5f5" stroke="#111" strokeWidth={5} />
      <rect x={-50} y={0} width={100} height={12} rx={5} fill="#13294b" stroke="#111" strokeWidth={4} /><circle cx={0} cy={-16} r={8} fill="#e9c46a" stroke="#111" strokeWidth={3} /></>);
    case 'CL': return g(0.84, <><path d="M-48 10 Q-46 -40 0 -44 Q46 -40 48 10 Z" fill="#f2c230" stroke="#111" strokeWidth={5} />
      <rect x={-54} y={2} width={108} height={12} rx={5} fill="#e0a800" stroke="#111" strokeWidth={4} /><circle cx={0} cy={-20} r={11} fill="#fff7c0" stroke="#111" strokeWidth={4} /></>);
    case 'IT': return g(0.84, <><path d="M-44 6 Q-60 -40 -20 -46 Q0 -70 22 -46 Q62 -40 44 6 Z" fill="#fff" stroke="#111" strokeWidth={5} /><rect x={-44} y={-4} width={88} height={14} fill="#fff" stroke="#111" strokeWidth={4} /></>);
    default: return null;
  }
};

export type BallProps = {
  c: string; r: number; t: number; mood: Mood; talk?: number; look?: number; blink?: boolean; stone?: number; seed?: number;
  sweat?: boolean; noAcc?: boolean; lookUp?: number;
};

export const Ball2: React.FC<BallProps> = ({c, r, t, mood, talk = 0, look = 0, blink, stone = 0, seed = 0, sweat, noAcc, lookUp = 0}) => {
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
      {!noAcc && stone < 0.5 && <Acc c={c} r={r} />}
      {!noAcc && stone >= 0.5 && <g style={{filter: 'grayscale(1) brightness(1.05)'}}><Acc c={c} r={r} /></g>}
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
      {/* extras */}
      {m === 'cry' && [-1, 1].map((s) => <path key={'t' + s} d={`M${s * ex} ${ey + eyeR} q${s * r * 0.04} ${r * 0.3} 0 ${r * 0.62}`} stroke="#7fd3ff" strokeWidth={r * 0.1} strokeLinecap="round" fill="none" opacity={0.9}
        strokeDasharray={`${r * 0.25} ${r * 0.12}`} strokeDashoffset={-t * r * 1.4} />)}
      {(sweat || m === 'scared') && stone < 0.3 && <path d={`M${r * 0.82} ${-r * 0.6} q${r * 0.13} ${r * 0.24} 0 ${r * 0.33} q${-r * 0.13} ${-r * 0.09} 0 ${-r * 0.33}`} fill="#8fdcff" stroke="#1d6fa3" strokeWidth={r * 0.03}
        transform={`translate(0,${((t * 1.3 + seed * 0.37) % 1) * r * 0.35})`} opacity={1 - ((t * 1.3 + seed * 0.37) % 1) * 0.6} />}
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
