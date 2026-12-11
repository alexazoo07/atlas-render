import React from 'react';
import {Composition} from 'remotion';
import {IslandGames12, GAMES9_FRAMES} from './games/Games12';
export const RootG12: React.FC = () => (
  <Composition id="Games12" component={IslandGames12} durationInFrames={GAMES9_FRAMES} fps={60} width={1920} height={1080} />
);
