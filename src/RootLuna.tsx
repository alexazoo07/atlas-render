import React from 'react';
import {Composition} from 'remotion';
import {Luna, lunaFrames} from './Luna';
export const RootLuna: React.FC = () => (<Composition id="Luna" component={Luna} durationInFrames={lunaFrames()} fps={60} width={1920} height={1080} />);
