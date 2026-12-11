import React from 'react';
import {Composition} from 'remotion';
import {ChildrensGames9, GAMES9_FRAMES} from './games/Games9';
export const RootG9: React.FC = () => (
  <Composition id="Games9" component={ChildrensGames9} durationInFrames={GAMES9_FRAMES} fps={60} width={1920} height={1080} />
);
