import React from 'react';
import {Composition} from 'remotion';
import {ChildrensGames7, GAMES7_FRAMES} from './games/Games7';
export const RootG7: React.FC = () => (
  <Composition id="Games7" component={ChildrensGames7} durationInFrames={GAMES7_FRAMES} fps={60} width={1920} height={1080} />
);
