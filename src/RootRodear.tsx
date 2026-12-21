import React from 'react';
import {Composition} from 'remotion';
import {Rodear, rodearFrames} from './Rodear';
import {RodearV, rodearVFrames} from './RodearV';
export const RootRodear: React.FC = () => (<>
  <Composition id="Rodear" component={Rodear} durationInFrames={rodearFrames()} fps={60} width={1920} height={1080} />
  <Composition id="RodearV" component={RodearV} durationInFrames={rodearVFrames()} fps={60} width={1080} height={1920} />
</>);
