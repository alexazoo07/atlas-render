import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Ball3} from './Ball3';
const L = ['US','MX','BR','IN','GB','FR','DE','ES','IT','PT','AR','CL','CA','AU','IE','ID'];
export const AccTest: React.FC = () => (
  <AbsoluteFill style={{background: '#7ab7e0'}}>
    {L.map((c, i) => <div key={c} style={{position: 'absolute', left: 60 + (i % 8) * 230, top: 120 + Math.floor(i / 8) * 470, width: 240, height: 256}}><Ball3 c={c} r={80} t={0.4} mood={i % 3 ? 'neutral' : 'happy'} talk={i % 4 === 1 ? 0.6 : 0} /></div>)}
  </AbsoluteFill>
);
