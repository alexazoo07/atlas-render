import React from 'react';
import {Composition, Still} from 'remotion';
import {AccTest} from './games/AccTest';
import {Thumb1, Thumb2, Thumb3} from './games/Thumbs';
import {ChildrensGames5, GAMES5_FRAMES} from './games/Games5';
export const RootG5: React.FC = () => (
  <>
  <Still id="AccTest" component={AccTest} width={1920} height={1080} />
  <Still id="T1" component={Thumb1} width={1280} height={720} />
  <Still id="T2" component={Thumb2} width={1280} height={720} />
  <Still id="T3" component={Thumb3} width={1280} height={720} />
  <Composition id="Games5" component={ChildrensGames5} durationInFrames={GAMES5_FRAMES} fps={30} width={1920} height={1080} />
  </>
);
