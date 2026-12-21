import React from 'react';
import {Composition} from 'remotion';
import {Rodear, rodearFrames} from './Rodear';
export const RootRodear: React.FC = () => (<>
  <Composition id="Rodear" component={Rodear} durationInFrames={rodearFrames()} fps={60} width={1920} height={1080} />
</>);
