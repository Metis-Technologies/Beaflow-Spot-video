import React from 'react';
import {Composition, registerRoot} from 'remotion';
import tempi from './tempi.json';
import {Video} from './Video';

registerRoot(() => <Composition id="orizzontale" component={Video} width={1080} height={1920} fps={tempi.fps} durationInFrames={Math.round(tempi.durata * tempi.fps)} />);
