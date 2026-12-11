import React from 'react';
import {AbsoluteFill, Composition} from 'remotion';
import {LavaHotel3, LAVA3_FRAMES} from './lava3/Lava3';
const HD: React.FC = () => (
  <AbsoluteFill style={{background: '#000', overflow: 'hidden'}}>
    <div style={{position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, transform: 'scale(0.6666667)', transformOrigin: '0 0'}}><LavaHotel3 /></div>
  </AbsoluteFill>
);
export const RootL3: React.FC = () => (
  <>
    <Composition id="LavaV3" component={LavaHotel3} durationInFrames={LAVA3_FRAMES} fps={30} width={1920} height={1080} />
    <Composition id="LavaV3HD" component={HD} durationInFrames={LAVA3_FRAMES} fps={30} width={1280} height={720} />
  </>
);
