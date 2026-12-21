import React from 'react';
import {Composition} from 'remotion';
import {Altos, altosFrames} from './Altos';
export const RootAltos: React.FC = () => (<>
  <Composition id="Altos" component={Altos} durationInFrames={altosFrames()} fps={60} width={1920} height={1080} />
</>);
