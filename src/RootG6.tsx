import React from 'react';
import {AbsoluteFill, Composition} from 'remotion';
import {ChildrensGames6, GAMES6_FRAMES} from './games/Games6';
const HD: React.FC = () => (
  <AbsoluteFill style={{overflow: 'hidden'}}>
    <div style={{position: 'relative', flexShrink: 0, width: 1920, height: 1080, transform: 'scale(0.6666667)', transformOrigin: '0 0'}}><ChildrensGames6 /></div>
  </AbsoluteFill>
);
export const RootG6: React.FC = () => (
  <>
    <Composition id="Games6" component={ChildrensGames6} durationInFrames={GAMES6_FRAMES} fps={30} width={1920} height={1080} />
    <Composition id="Games6HD" component={HD} durationInFrames={GAMES6_FRAMES} fps={30} width={1280} height={720} />
  </>
);
