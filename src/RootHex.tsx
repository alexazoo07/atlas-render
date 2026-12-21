import React from 'react';
import {Composition} from 'remotion';
import {RodearHex, hexFrames} from './RodearHex';
export const RootHex: React.FC = () => (<>
  <Composition id="RodearHex" component={RodearHex} durationInFrames={hexFrames()} fps={60} width={1920} height={1080} />
</>);
