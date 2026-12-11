import React from 'react';
import {Composition} from 'remotion';
import {ChildrensGames10, GAMES9_FRAMES} from './games/Games10';
export const RootG10: React.FC = () => (
  <Composition id="Games10" component={ChildrensGames10} durationInFrames={GAMES9_FRAMES} fps={60} width={1920} height={1080} />
);
