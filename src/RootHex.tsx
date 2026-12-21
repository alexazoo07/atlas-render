import React from 'react';
import {Composition} from 'remotion';
import {RodearHex, hexFrames} from './RodearHex';
import {RodearHexV, hexVFrames} from './RodearHexV';
import {HexThumb} from './HexThumb';
export const RootHex: React.FC = () => (<>
  <Composition id="RodearHex" component={RodearHex} durationInFrames={hexFrames()} fps={60} width={1920} height={1080} />
  <Composition id="RodearHexV" component={RodearHexV} durationInFrames={hexVFrames()} fps={60} width={1080} height={1920} />
  <Composition id="HexThumb" component={HexThumb as any} durationInFrames={1} fps={60} width={1920} height={1080} defaultProps={{t: 1, top: '', bottom: '', col: '#ffd23f', fs1: 150, fs2: 150}} />
</>);
