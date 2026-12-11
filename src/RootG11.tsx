import React from 'react';
import {Composition} from 'remotion';
import {ChildrensGames11, GAMES9_FRAMES} from './games/Games11';
export const RootG11: React.FC = () => (
  <Composition id="Games11" component={ChildrensGames11} durationInFrames={GAMES9_FRAMES} fps={60} width={1920} height={1080} />
);
