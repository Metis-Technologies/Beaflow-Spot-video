import React from 'react';
import {Composition, registerRoot, Still} from 'remotion';
import orizzontale from './tempi-orizzontale.json';
import paginaOrizzontale from './tempi-pagina-orizzontale.json';
import pagina from './tempi-pagina.json';
import verticale from './tempi.json';
import {Forma, montaggio, Tempi} from './Video';

// id della composizione, tempi, forma del tablet; «-pagina» = finale sulla pagina pubblica del salone
const VIDEO: [string, unknown, Forma][] = [
	['verticale', verticale, 'verticale'],
	['orizzontale', orizzontale, 'orizzontale'],
	['verticale-pagina', pagina, 'verticale'],
	['orizzontale-pagina', paginaOrizzontale, 'orizzontale'],
];
const MONTAGGI = VIDEO.map(([id, tempi, forma]) => ({id, ...montaggio(tempi as Tempi, forma)}));

registerRoot(() => (
	<>
		{MONTAGGI.map(({id, Tutorial, Copertina, tempi}) => (
			<React.Fragment key={id}>
				<Composition id={id} component={Tutorial} width={1080} height={1920} fps={tempi.fps} durationInFrames={Math.round(tempi.durata * tempi.fps)} />
				<Still id={`copertina-${id}`} component={Copertina} width={1080} height={1920} />
			</React.Fragment>
		))}
	</>
));
