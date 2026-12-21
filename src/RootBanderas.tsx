import React from 'react';
import {Composition} from 'remotion';
import {Banderas, banderasFrames} from './Banderas';
import {BanderasV, banderasVFrames} from './BanderasV';
export const RootBanderas: React.FC = () => (<>
  <Composition id="Banderas" component={Banderas} durationInFrames={banderasFrames()} fps={60} width={1920} height={1080} />
  <Composition id="BanderasV" component={BanderasV} durationInFrames={banderasVFrames()} fps={60} width={1080} height={1920} />
</>);
