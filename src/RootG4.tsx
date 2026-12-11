import React from 'react';
import {Composition, Still} from 'remotion';
import {Thumb1, Thumb2, Thumb3} from './games/Thumbs';
import {ChildrensGames, GAMES_FRAMES} from './games/Games';
export const RootG4: React.FC = () => (
  <>
  <Still id="T1" component={Thumb1} width={1280} height={720} />
  <Still id="T2" component={Thumb2} width={1280} height={720} />
  <Still id="T3" component={Thumb3} width={1280} height={720} />
  <Composition id="Games" component={ChildrensGames} durationInFrames={GAMES_FRAMES} fps={30} width={1920} height={1080} />
  </>
);
