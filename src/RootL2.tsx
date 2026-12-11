import React from 'react';
import {AbsoluteFill, Composition} from 'remotion';
import {LavaHotel2, LAVA2_FRAMES} from './lava2/Lava2';
const QHD: React.FC = () => (
  <AbsoluteFill style={{background: '#000', overflow: 'hidden'}}>
    <div style={{position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, transform: 'scale(1.3333333)', transformOrigin: '0 0'}}><LavaHotel2 /></div>
  </AbsoluteFill>
);
export const RootL2: React.FC = () => (
  <>
    <Composition id="LavaV2" component={LavaHotel2} durationInFrames={LAVA2_FRAMES} fps={30} width={1920} height={1080} />
    <Composition id="LavaV2Q" component={QHD} durationInFrames={LAVA2_FRAMES} fps={30} width={2560} height={1440} />
  </>
);
