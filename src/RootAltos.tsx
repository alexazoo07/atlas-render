import React from 'react';
import {Composition} from 'remotion';
import {Altos, altosFrames} from './Altos';
import {AltosV, altosVFrames} from './AltosV';
export const RootAltos: React.FC = () => (<>
  <Composition id="Altos" component={Altos} durationInFrames={altosFrames()} fps={60} width={1920} height={1080} />
  <Composition id="AltosV" component={AltosV} durationInFrames={altosVFrames()} fps={60} width={1080} height={1920} />
</>);
