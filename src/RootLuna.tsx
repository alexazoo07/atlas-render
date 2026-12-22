import React from 'react';
import {Composition} from 'remotion';
import {Luna, lunaFrames} from './Luna';
import {LunaV, lunaVFrames} from './LunaV';
export const RootLuna: React.FC = () => (<><Composition id="Luna" component={Luna} durationInFrames={lunaFrames()} fps={60} width={1920} height={1080} /><Composition id="LunaV" component={LunaV} durationInFrames={lunaVFrames()} fps={60} width={1080} height={1920} /></>);
