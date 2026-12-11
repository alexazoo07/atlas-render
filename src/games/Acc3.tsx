import React from 'react';

// Detailed national accessories. Drawn in a 60-unit ball space (ball radius 60, top of the ball at y=-60).
const K = '#111';
const SW = 4.5;
const Shine: React.FC<{d: string}> = ({d}) => <path d={d} fill="#fff" opacity={0.22} />;
const Shade: React.FC<{d: string}> = ({d}) => <path d={d} fill="#000" opacity={0.18} />;
const Star: React.FC<{x: number; y: number; r: number; fill?: string}> = ({x, y, r, fill = '#fff'}) => {
  let d = '';
  for (let i = 0; i < 10; i++) {const a = -Math.PI / 2 + i * Math.PI / 5; const rr = i % 2 ? r * 0.45 : r; d += `${i ? 'L' : 'M'}${x + Math.cos(a) * rr} ${y + Math.sin(a) * rr} `;}
  return <path d={d + 'Z'} fill={fill} />;
};
const Mustache: React.FC<{y?: number; w?: number; col?: string; curl?: boolean}> = ({y = 12, w = 1, col = '#2b1a10', curl}) => (
  <g transform={`translate(0 ${y}) scale(${w})`}>
    <path d={curl ? 'M0 -3 C-8 -10 -22 -8 -28 0 C-34 6 -40 2 -40 -6 C-36 4 -24 8 -14 6 C-8 5 -3 3 0 1 C3 3 8 5 14 6 C24 8 36 4 40 -6 C40 2 34 6 28 0 C22 -8 8 -10 0 -3 Z'
      : 'M0 -4 C-6 -10 -20 -10 -30 -2 C-34 2 -32 8 -26 8 C-18 8 -8 4 0 2 C8 4 18 8 26 8 C32 8 34 2 30 -2 C20 -10 6 -10 0 -4 Z'} fill={col} stroke={K} strokeWidth={2.5} strokeLinejoin="round" />
  </g>
);

export const Acc3: React.FC<{c: string; r: number; t?: number}> = ({c, r, t = 0}) => {
  const s = r / 60;
  const W = (el: React.ReactNode, rot = 0) => <g transform={`scale(${s}) rotate(${rot})`}>{el}</g>;
  const sway = Math.sin(t * 3) * 4;
  switch (c) {
    case 'US': // Uncle Sam top hat, stars & stripes
      return W(<g transform="translate(4 0) rotate(8)">
        <path d="M-30 -48 L-27 -122 L27 -122 L30 -48 Z" fill="#fff" stroke={K} strokeWidth={SW} />
        {[-21, -7, 7, 21].map((x) => <path key={x} d={`M${x - 4} -48 L${x - 3.6} -103 L${x + 3.6} -103 L${x + 4} -48 Z`} fill="#d62828" />)}
        <path d="M-28.4 -103 L28.4 -103 L28 -88 L-28 -88 Z" fill="#1d3a8a" stroke={K} strokeWidth={3} />
        {[-18, -6, 6, 18].map((x) => <Star key={x} x={x} y={-95.5} r={5} />)}
        <ellipse cx={0} cy={-122} rx={27} ry={6} fill="#f1f1f1" stroke={K} strokeWidth={SW} />
        <path d="M-30 -48 L-27 -122 L27 -122 L30 -48 Z" fill="none" stroke={K} strokeWidth={SW} />
        <Shade d="M16 -50 L18 -120 L27 -122 L30 -48 Z" />
        <ellipse cx={0} cy={-47} rx={52} ry={11} fill="#1d3a8a" stroke={K} strokeWidth={SW} />
        {[-38, -20, 0, 20, 38].map((x) => <Star key={x} x={x} y={-47} r={3.6} />)}
      </g>);
    case 'MX': // embroidered sombrero + moustache
      return <>{W(<g>
        <ellipse cx={0} cy={-42} rx={104} ry={24} fill="#e9b949" stroke={K} strokeWidth={SW} />
        <ellipse cx={0} cy={-42} rx={92} ry={18} fill="none" stroke="#c0392b" strokeWidth={5} />
        <ellipse cx={0} cy={-42} rx={92} ry={18} fill="none" stroke="#2a9d8f" strokeWidth={2.5} strokeDasharray="7 6" />
        <ellipse cx={0} cy={-42} rx={80} ry={14} fill="none" stroke="#c77d1a" strokeWidth={2} strokeDasharray="3 4" />
        {[-96, -60, 60, 96].map((x, i) => <g key={x} transform={`translate(${x} ${-34 + (i === 0 || i === 3 ? -2 : 10)}) rotate(${sway})`}><line x1={0} y1={0} x2={0} y2={10} stroke={K} strokeWidth={2} /><circle cx={0} cy={13} r={5} fill="#d62828" stroke={K} strokeWidth={2} /></g>)}
        <path d="M-38 -44 C-38 -92 -22 -116 0 -116 C22 -116 38 -92 38 -44 Z" fill="#f4d58d" stroke={K} strokeWidth={SW} />
        <Shade d="M14 -44 C20 -80 18 -104 6 -115 C26 -110 38 -90 38 -44 Z" />
        <path d="M-37 -56 L37 -56 L37 -46 L-37 -46 Z" fill="#c0392b" stroke={K} strokeWidth={3} />
        <path d="M-34 -51 L-28 -55 L-22 -47 L-16 -55 L-10 -47 L-4 -55 L2 -47 L8 -55 L14 -47 L20 -55 L26 -47 L32 -55" fill="none" stroke="#fff3b0" strokeWidth={2.5} />
        <path d="M-30 -66 Q0 -72 30 -66" fill="none" stroke="#2a9d8f" strokeWidth={3} />
        <circle cx={0} cy={-88} r={5} fill="#2a9d8f" stroke={K} strokeWidth={2} />
      </g>)}<g transform={`scale(${s})`}><Mustache y={12} w={0.95} col="#2b1a10" /></g></>;
    case 'BR': // carnival feather headdress
      return W(<g>
        {[-62, -42, -22, 0, 22, 42, 62].map((a, i) => <g key={a} transform={`rotate(${a + sway * 0.6} 0 -50)`}>
          <path d="M0 -50 C-14 -80 -12 -118 0 -134 C12 -118 14 -80 0 -50 Z" fill={['#2bb34a', '#ffd23f', '#1d6fd6', '#ff7a1a', '#1d6fd6', '#ffd23f', '#2bb34a'][i]} stroke={K} strokeWidth={3.5} />
          <path d="M0 -56 L0 -128" stroke={K} strokeWidth={1.8} opacity={0.6} />
          <ellipse cx={0} cy={-118} rx={4.5} ry={7} fill="#fff" opacity={0.75} /></g>)}
        <path d="M-46 -44 Q0 -62 46 -44 L44 -34 Q0 -52 -44 -34 Z" fill="#ffd23f" stroke={K} strokeWidth={SW} />
        {[-30, -15, 0, 15, 30].map((x, i) => <circle key={x} cx={x} cy={-45 + Math.abs(x) * 0.12} r={4.5} fill={['#2bb34a', '#1d6fd6', '#e63946', '#1d6fd6', '#2bb34a'][i]} stroke={K} strokeWidth={1.8} />)}
      </g>);
    case 'IN': // saffron turban with jewel and plume
      return W(<g>
        <path d="M-48 -40 C-56 -78 -34 -110 0 -112 C34 -110 56 -78 48 -40 C30 -50 -30 -50 -48 -40 Z" fill="#ff9f1c" stroke={K} strokeWidth={SW} />
        <path d="M-50 -52 C-24 -76 26 -84 52 -66" fill="none" stroke="#e07b00" strokeWidth={6} />
        <path d="M-46 -70 C-18 -92 22 -98 46 -84" fill="none" stroke="#e07b00" strokeWidth={6} />
        <path d="M-36 -92 C-12 -106 16 -108 32 -100" fill="none" stroke="#e07b00" strokeWidth={5} />
        <path d="M-50 -52 C-24 -76 26 -84 52 -66" fill="none" stroke={K} strokeWidth={1.6} />
        <path d="M-46 -70 C-18 -92 22 -98 46 -84" fill="none" stroke={K} strokeWidth={1.6} />
        <Shine d="M-38 -60 C-40 -84 -22 -100 -4 -104 C-24 -92 -32 -78 -30 -58 Z" />
        <path d="M0 -84 C-4 -104 6 -124 20 -132 C14 -118 10 -100 6 -84 Z" fill="#fff6e0" stroke={K} strokeWidth={2.5} />
        <ellipse cx={2} cy={-80} rx={9} ry={11} fill="#d62828" stroke="#ffd23f" strokeWidth={4} />
        <circle cx={-1} cy={-84} r={3} fill="#fff" opacity={0.8} />
        {[-6, 0, 6].map((x) => <circle key={x} cx={2 + x} cy={-64} r={2.6} fill="#fff" stroke={K} strokeWidth={1} />)}
      </g>);
    case 'GB': // royal guard bearskin with chin strap
      return W(<g>
        <path d="M-18 -50 L-48 -40 L-50 0 L-46 30" fill="none" stroke="#e9c46a" strokeWidth={4} />
        <path d="M-44 -40 C-56 -90 -40 -146 0 -150 C40 -146 56 -90 44 -40 C26 -48 -26 -48 -44 -40 Z" fill="#1b1b1f" stroke={K} strokeWidth={SW} />
        <path d="M-30 -60 C-36 -90 -26 -126 -8 -138" fill="none" stroke="#3a3a42" strokeWidth={4} strokeLinecap="round" />
        <path d="M-10 -56 C-14 -86 -8 -116 4 -132" fill="none" stroke="#3a3a42" strokeWidth={3} strokeLinecap="round" />
        <path d="M16 -58 C14 -90 20 -118 30 -128" fill="none" stroke="#3a3a42" strokeWidth={3} strokeLinecap="round" />
        <path d="M30 -46 L52 -44 L56 0 L52 28" fill="none" stroke="#e9c46a" strokeWidth={4} />
        <path d="M30 -46 L52 -44 L56 0 L52 28" fill="none" stroke={K} strokeWidth={1.2} />
      </g>);
    case 'FR': // beret + curled moustache + baguette
      return <>{W(<g>
        <g transform="translate(58 -6) rotate(-38)">
          <path d="M-12 -46 C-14 -10 -12 30 -6 50 C0 54 8 52 12 46 C14 20 14 -20 10 -48 C4 -56 -8 -56 -12 -46 Z" fill="#e0a458" stroke={K} strokeWidth={SW} />
          {[-28, -8, 12, 32].map((y) => <path key={y} d={`M-8 ${y} L8 ${y - 10}`} stroke="#9c6428" strokeWidth={4} strokeLinecap="round" />)}
          <Shine d="M-8 -40 C-10 -10 -8 20 -4 40 C-6 10 -6 -20 -4 -44 Z" />
        </g>
        <g transform="rotate(-12)">
          <path d="M-56 -44 C-58 -70 -20 -80 12 -74 C44 -68 62 -56 56 -46 C40 -38 -30 -36 -56 -44 Z" fill="#1d1d2b" stroke={K} strokeWidth={SW} />
          <Shine d="M-44 -52 C-40 -66 -10 -72 16 -68 C-6 -64 -30 -60 -44 -52 Z" />
          <path d="M2 -76 L4 -90" stroke={K} strokeWidth={6} strokeLinecap="round" />
        </g>
      </g>)}<g transform={`scale(${s})`}><Mustache y={11} w={0.9} col="#1d1410" curl /></g></>;
    case 'DE': // Bavarian alpine hat with gamsbart and edelweiss
      return W(<g transform="rotate(-6)">
        <path d="M-62 -40 C-50 -48 50 -50 64 -42 C66 -34 56 -30 44 -34 C20 -40 -20 -40 -46 -32 C-58 -30 -66 -34 -62 -40 Z" fill="#2f5d3a" stroke={K} strokeWidth={SW} />
        <path d="M-38 -42 C-40 -76 -24 -96 0 -96 C24 -96 40 -76 38 -42 C20 -48 -20 -48 -38 -42 Z" fill="#3c7a4a" stroke={K} strokeWidth={SW} />
        <path d="M-8 -94 C-4 -80 4 -80 8 -94" fill="none" stroke={K} strokeWidth={3} />
        <Shade d="M14 -46 C20 -66 18 -84 8 -95 C28 -92 40 -74 38 -42 Z" />
        <path d="M-38 -48 C-20 -54 20 -54 38 -48" fill="none" stroke="#c9a46a" strokeWidth={6} />
        <path d="M-38 -48 C-20 -54 20 -54 38 -48" fill="none" stroke="#7a5a2a" strokeWidth={2} strokeDasharray="4 3" />
        <g transform={`translate(28 -56) rotate(${18 + sway})`}>{Array.from({length: 9}).map((_, i) => <path key={i} d={`M0 0 Q${(i - 4) * 3} -22 ${(i - 4) * 5} -44`} stroke={i % 2 ? '#3b2b1f' : '#cfc2a8'} strokeWidth={3} fill="none" strokeLinecap="round" />)}</g>
        <g transform="translate(-20 -60)">{[0, 1, 2, 3, 4, 5].map((i) => <ellipse key={i} cx={0} cy={-7} rx={3.4} ry={7} fill="#fff" stroke={K} strokeWidth={1.5} transform={`rotate(${i * 60})`} />)}<circle r={3.4} fill="#ffd23f" stroke={K} strokeWidth={1.5} /></g>
      </g>);
    case 'ES': // matador montera
      return W(<g>
        <path d="M-50 -40 C-62 -56 -58 -84 -36 -86 C-24 -86 -14 -76 -8 -66 C-4 -76 4 -76 8 -66 C14 -76 24 -86 36 -86 C58 -84 62 -56 50 -40 C26 -50 -26 -50 -50 -40 Z" fill="#141418" stroke={K} strokeWidth={SW} />
        {Array.from({length: 26}).map((_, i) => <circle key={i} cx={-44 + (i % 13) * 7.3} cy={i < 13 ? -50 : -58 - Math.sin((i - 13) / 12 * Math.PI) * 18} r={2.4} fill="#e9c46a" />)}
        <circle cx={-44} cy={-80} r={11} fill="#141418" stroke={K} strokeWidth={3} />
        <circle cx={44} cy={-80} r={11} fill="#141418" stroke={K} strokeWidth={3} />
        <Shine d="M-40 -72 C-34 -82 -24 -82 -16 -72 C-24 -76 -32 -76 -40 -72 Z" />
        <g transform="translate(46 -44)">{[0, 1, 2, 3, 4].map((i) => <ellipse key={i} cx={0} cy={-6} rx={5} ry={7} fill="#d62828" stroke={K} strokeWidth={1.8} transform={`rotate(${i * 72})`} />)}<circle r={4} fill="#a4161a" /></g>
      </g>);
    case 'IT': // gondolier straw boater + moustache
      return <>{W(<g transform="rotate(-7)">
        <ellipse cx={0} cy={-44} rx={72} ry={14} fill="#f1d27a" stroke={K} strokeWidth={SW} />
        {Array.from({length: 7}).map((_, i) => <ellipse key={i} cx={0} cy={-44} rx={66 - i * 4} ry={12 - i * 0.6} fill="none" stroke="#c9a03f" strokeWidth={1.4} />)}
        <path d="M-40 -46 L-38 -80 C-20 -86 20 -86 38 -80 L40 -46 Z" fill="#f4dc8e" stroke={K} strokeWidth={SW} />
        {Array.from({length: 6}).map((_, i) => <path key={i} d={`M-39 ${-74 + i * 5} L39 ${-74 + i * 5}`} stroke="#c9a03f" strokeWidth={1.2} />)}
        <ellipse cx={0} cy={-81} rx={38} ry={6} fill="#f7e3a3" stroke={K} strokeWidth={3} />
        <path d="M-39.5 -60 L39.5 -60 L39.8 -50 L-39.8 -50 Z" fill="#d62828" stroke={K} strokeWidth={2.5} />
        <path d="M38 -58 C52 -56 58 -40 52 -30 L46 -34 C50 -42 46 -50 38 -52 Z" fill="#d62828" stroke={K} strokeWidth={2.5} />
        <path d="M40 -56 C56 -50 60 -34 60 -24 L54 -26 C54 -36 50 -46 40 -50 Z" fill="#2b9348" stroke={K} strokeWidth={2.5} />
      </g>)}<g transform={`scale(${s})`}><Mustache y={12} w={0.9} col="#2b1a10" curl /></g></>;
    case 'PT': // Barcelos rooster on top
      return W(<g transform="translate(0 -46)">
        <path d="M-30 0 C-40 -24 -30 -44 -6 -46 C4 -64 22 -66 26 -52 C30 -40 26 -30 20 -24 C34 -22 40 -8 30 0 Z" fill="#141418" stroke={K} strokeWidth={SW} />
        <path d="M-30 -6 C-52 -20 -56 -46 -40 -60 C-44 -40 -34 -26 -20 -18 Z" fill="#141418" stroke={K} strokeWidth={3.5} />
        <path d="M-38 -56 C-30 -50 -26 -40 -26 -30" fill="none" stroke="#2bb34a" strokeWidth={3} />
        <path d="M2 -60 C0 -72 8 -76 12 -70 C14 -80 22 -80 22 -70 C28 -74 32 -66 26 -60 Z" fill="#d62828" stroke={K} strokeWidth={2.5} />
        <path d="M26 -50 L38 -46 L26 -42 Z" fill="#ffd23f" stroke={K} strokeWidth={2} />
        <path d="M22 -40 C26 -34 22 -30 18 -34 Z" fill="#d62828" stroke={K} strokeWidth={1.8} />
        <circle cx={16} cy={-52} r={3.4} fill="#fff" /><circle cx={16.6} cy={-52} r={1.6} fill={K} />
        {[[-14, -24, '#d62828'], [0, -14, '#ffd23f'], [-4, -34, '#1d6fd6'], [10, -26, '#2bb34a']].map(([x, y, col], i) => <path key={i} d={`M${x} ${y} c-4 -6 -12 -2 -8 4 l8 8 l8 -8 c4 -6 -4 -10 -8 -4 z`} fill={col as string} stroke={K} strokeWidth={1.4} />)}
        <path d="M-10 0 L-12 8 M10 0 L12 8" stroke="#ffd23f" strokeWidth={4} strokeLinecap="round" />
      </g>);
    case 'AR': // gaucho boina + mate in hand
      return W(<g>
        <g transform="rotate(8)">
          <path d="M-52 -42 C-56 -62 -28 -74 2 -72 C32 -70 58 -60 52 -44 C30 -36 -30 -36 -52 -42 Z" fill="#1a1a1e" stroke={K} strokeWidth={SW} />
          <path d="M-50 -44 C-26 -38 26 -38 50 -46" fill="none" stroke="#6b4a2b" strokeWidth={5} />
          <Shine d="M-40 -56 C-30 -66 -6 -70 18 -68 C-4 -64 -24 -60 -40 -56 Z" />
        </g>
        <g transform="translate(62 18) rotate(10)">
          <path d="M-14 -10 C-20 4 -16 22 0 24 C16 22 20 4 14 -10 Z" fill="#8b5a2b" stroke={K} strokeWidth={SW} />
          <path d="M-15 -10 L15 -10 L13 -16 L-13 -16 Z" fill="#c0c0c8" stroke={K} strokeWidth={2.5} />
          <ellipse cx={0} cy={-13} rx={10} ry={3} fill="#5a8f3a" />
          <path d="M4 -14 L14 -40" stroke="#c0c0c8" strokeWidth={4} strokeLinecap="round" /><path d="M4 -14 L14 -40" stroke={K} strokeWidth={1} />
          <path d="M-10 4 Q0 10 10 4" fill="none" stroke="#5a3b1a" strokeWidth={2} />
        </g>
      </g>);
    case 'CL': // huaso chupalla (flat straw hat) with black band
      return W(<g transform="rotate(-5)">
        <ellipse cx={0} cy={-44} rx={84} ry={15} fill="#e7c77a" stroke={K} strokeWidth={SW} />
        {Array.from({length: 6}).map((_, i) => <ellipse key={i} cx={0} cy={-44} rx={78 - i * 6} ry={13 - i * 0.8} fill="none" stroke="#b8923f" strokeWidth={1.3} />)}
        <path d="M-36 -46 L-34 -74 L34 -74 L36 -46 Z" fill="#ecd08a" stroke={K} strokeWidth={SW} />
        <ellipse cx={0} cy={-74} rx={34} ry={7} fill="#f1d995" stroke={K} strokeWidth={3} />
        <path d="M-35.5 -58 L35.5 -58 L36 -48 L-36 -48 Z" fill="#141418" stroke={K} strokeWidth={2.5} />
        <path d="M-24 -53 L24 -53" stroke="#d62828" strokeWidth={2} />
        <Shade d="M18 -48 L20 -74 L34 -74 L36 -46 Z" />
      </g>);
    case 'CA': // Mountie campaign hat with maple leaf
      return W(<g>
        <ellipse cx={0} cy={-44} rx={80} ry={15} fill="#9c6b3c" stroke={K} strokeWidth={SW} />
        <ellipse cx={0} cy={-44} rx={72} ry={12} fill="none" stroke="#7a5230" strokeWidth={2} />
        <path d="M-36 -46 C-38 -70 -26 -92 -12 -100 L0 -86 L12 -100 C26 -92 38 -70 36 -46 C18 -52 -18 -52 -36 -46 Z" fill="#b07b45" stroke={K} strokeWidth={SW} />
        <path d="M-12 -100 L0 -86 L12 -100 M0 -86 L0 -60" fill="none" stroke="#7a5230" strokeWidth={3} />
        <Shade d="M14 -50 C18 -68 18 -84 12 -100 C28 -90 38 -70 36 -46 Z" />
        <path d="M-35 -54 C-18 -58 18 -58 35 -54 L35.5 -46 C18 -50 -18 -50 -35.5 -46 Z" fill="#3b2410" stroke={K} strokeWidth={2.2} />
        <path d="M0 -76 L3 -70 L8 -72 L6 -66 L11 -64 L6 -61 L7 -57 L2 -59 L0 -54 L-2 -59 L-7 -57 L-6 -61 L-11 -64 L-6 -66 L-8 -72 L-3 -70 Z" fill="#d62828" stroke={K} strokeWidth={1.6} />
      </g>);
    case 'AU': // bush hat with hanging corks
      return W(<g transform="rotate(4)">
        <path d="M-84 -40 C-70 -54 70 -54 84 -40 C80 -30 64 -34 50 -38 C20 -44 -20 -44 -50 -38 C-64 -34 -80 -30 -84 -40 Z" fill="#9a6a3a" stroke={K} strokeWidth={SW} />
        <path d="M-40 -44 C-42 -74 -24 -90 0 -90 C24 -90 42 -74 40 -44 C20 -50 -20 -50 -40 -44 Z" fill="#b8844c" stroke={K} strokeWidth={SW} />
        <path d="M-8 -88 C-4 -76 4 -76 8 -88" fill="none" stroke={K} strokeWidth={3} />
        <path d="M-40 -52 C-20 -58 20 -58 40 -52 L40 -44 C20 -50 -20 -50 -40 -44 Z" fill="#5a3b1a" stroke={K} strokeWidth={2.2} />
        <Shade d="M16 -50 C22 -66 18 -80 8 -90 C28 -86 42 -72 40 -44 Z" />
        {[-74, -50, -26, 0, 26, 50, 74].map((x, i) => {const sw2 = Math.sin(t * 6 + i) * 6; const y0 = -38 + Math.abs(x) * 0.05;
          return <g key={x}><line x1={x} y1={y0} x2={x + sw2} y2={y0 + 22} stroke={K} strokeWidth={1.6} /><rect x={x + sw2 - 4} y={y0 + 20} width={8} height={11} rx={2} fill="#c8975a" stroke={K} strokeWidth={1.8} /></g>;})}
      </g>);
    case 'IE': // leprechaun hat with buckle and shamrock
      return W(<g transform="rotate(-8)">
        <ellipse cx={0} cy={-44} rx={60} ry={12} fill="#1f7a3a" stroke={K} strokeWidth={SW} />
        <path d="M-32 -46 L-36 -106 L36 -106 L32 -46 Z" fill="#2b9348" stroke={K} strokeWidth={SW} />
        <ellipse cx={0} cy={-106} rx={36} ry={7} fill="#3aa35a" stroke={K} strokeWidth={3} />
        <Shade d="M18 -48 L20 -104 L36 -106 L32 -46 Z" />
        <path d="M-33.5 -66 L33.5 -66 L33 -54 L-33 -54 Z" fill="#141418" stroke={K} strokeWidth={2.5} />
        <rect x={-10} y={-68} width={20} height={16} rx={2} fill="none" stroke="#ffd23f" strokeWidth={4} />
        <g transform="translate(24 -78) scale(0.9)">{[0, 120, 240].map((a) => <circle key={a} cx={Math.cos((a - 90) * Math.PI / 180) * 6} cy={Math.sin((a - 90) * Math.PI / 180) * 6} r={6} fill="#5fd068" stroke={K} strokeWidth={1.6} />)}<path d="M0 4 Q2 12 -2 16" stroke="#2b9348" strokeWidth={2.5} fill="none" /></g>
      </g>);
    case 'ID': // black songkok with gold trim
      return W(<g transform="rotate(-4)">
        <path d="M-40 -44 L-38 -80 C-20 -86 20 -86 38 -80 L40 -44 C20 -50 -20 -50 -40 -44 Z" fill="#17171c" stroke={K} strokeWidth={SW} />
        <ellipse cx={0} cy={-80} rx={38} ry={7} fill="#232329" stroke={K} strokeWidth={3} />
        <Shine d="M-32 -50 L-31 -76 C-24 -78 -16 -79 -10 -79 L-14 -50 Z" />
        <path d="M-39.5 -52 C-20 -57 20 -57 39.5 -52" fill="none" stroke="#e9c46a" strokeWidth={4} />
        <path d="M-38 -76 C-20 -81 20 -81 38 -76" fill="none" stroke="#e9c46a" strokeWidth={2.5} />
        {[-28, -14, 0, 14, 28].map((x) => <path key={x} d={`M${x - 4} -64 L${x} -70 L${x + 4} -64 L${x} -58 Z`} fill="#e9c46a" />)}
      </g>);
    default: return null;
  }
};
