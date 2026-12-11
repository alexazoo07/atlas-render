import React from 'react';
import {Composition} from 'remotion';
import {ChildrensGames8, GAMES8_FRAMES} from './games/Games8';
export const RootG8: React.FC = () => (
  <Composition id="Games8" component={ChildrensGames8} durationInFrames={GAMES8_FRAMES} fps={60} width={1920} height={1080} />
);
