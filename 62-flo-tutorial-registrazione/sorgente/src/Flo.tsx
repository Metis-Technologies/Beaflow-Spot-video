// Flo: i pezzi di comune/personaggi/flo (stessa tela 1700×2040), mossi per rotazione attorno ai perni di flo.json.
import React from 'react';
import {Img, staticFile} from 'remotion';
import meta from '../public/flo/flo.json';

export type Posa = {
	x: number; // centro del corpo (px video)
	y: number; // cima della testa (px video)
	k: number; // px video per px di tela
	specchio: number; // 1 = com'è nel disegno, -1 = specchiato (sta a destra e indica verso sinistra)
	saluto: number; // rotazione dell'avambraccio che saluta (gradi)
	spalla: number; // rotazione di tutto il braccio che saluta
	braccio: number; // rotazione del braccio libero (gradi, 0 = a riposo)
	indica: boolean; // mano con l'indice
	testa: number;
	respiro: number; // 0..1
	bocca: number; // 0 chiusa … 3 aperta (originale)
	occhiChiusi: boolean;
	schiaccia: number; // salto: >0 si allunga, <0 si schiaccia
};

const [W, H] = meta.tela;
const P = meta.perni;
const {linea, pelle} = meta.colori;
// angolo (0 = su, orario) dalla spalla alla punta dell'indice nel disegno a riposo
export const ANGOLO_RIPOSO = (Math.atan2(meta.punta_indice[0] - P.spalla_libera[0], -(meta.punta_indice[1] - P.spalla_libera[1])) * 180) / Math.PI;
export const SPALLA_LIBERA = P.spalla_libera;
// dalla spalla alla punta dell'indice, in px di tela
export const LUNGHEZZA_BRACCIO = Math.hypot(meta.punta_indice[0] - P.spalla_libera[0], meta.punta_indice[1] - P.spalla_libera[1]);

const Pezzo: React.FC<{nome: string; perno?: number[]; gradi?: number}> = ({nome, perno, gradi = 0}) => (
	<Img
		src={staticFile(`flo/${nome}.png`)}
		style={{position: 'absolute', left: 0, top: 0, width: W, height: H, transformOrigin: perno ? `${perno[0]}px ${perno[1]}px` : undefined, rotate: `${gradi}deg`}}
	/>
);

const Viso: React.FC<{bocca: number; occhiChiusi: boolean}> = ({bocca, occhiChiusi}) => {
	const [bx, by] = meta.bocca;
	return (
		<svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{position: 'absolute', left: 0, top: 0}}>
			{bocca < 3 && (
				<>
					<ellipse cx={bx} cy={by + 12} rx={92} ry={46} fill={pelle} />
					{bocca === 0 ? (
						<path d={`M ${bx - 62} ${by - 8} Q ${bx} ${by + 40} ${bx + 62} ${by - 8}`} fill="none" stroke={linea} strokeWidth={12} strokeLinecap="round" />
					) : (
						<path
							d={`M ${bx - 62} ${by - 8} Q ${bx} ${by + 2} ${bx + 62} ${by - 8} Q ${bx} ${by + (bocca === 1 ? 42 : 74)} ${bx - 62} ${by - 8} Z`}
							fill="#4a2422" stroke={linea} strokeWidth={11} strokeLinejoin="round"
						/>
					)}
				</>
			)}
			{occhiChiusi &&
				meta.occhi.map(([x, y]) => (
					<g key={x}>
						<ellipse cx={x} cy={y} rx={meta.occhio_raggi[0] + 7} ry={meta.occhio_raggi[1] + 7} fill={pelle} />
						<path d={`M ${x - 28} ${y} Q ${x} ${y + 22} ${x + 28} ${y}`} fill="none" stroke={linea} strokeWidth={12} strokeLinecap="round" />
					</g>
				))}
		</svg>
	);
};

export const Flo: React.FC<Posa> = (p) => {
	const base = meta.fondo_corpo; // il corpo respira e salta ancorato in basso
	return (
		<div
			style={{
				position: 'absolute', width: W, height: H,
				left: p.x - meta.centro_x * p.k, top: p.y - meta.cima_testa * p.k,
				transformOrigin: '0 0', scale: `${p.k}`,
			}}
		>
			<div style={{position: 'absolute', width: W, height: H, transformOrigin: `${meta.centro_x}px ${base}px`, scale: `${p.specchio * (1 - p.schiaccia * 0.5)} ${1 + p.schiaccia + p.respiro * 0.008}`, filter: 'drop-shadow(0 18px 30px rgba(60,40,10,0.22))'}}>
				<div style={{position: 'absolute', translate: `0px ${-p.respiro * 6}px`}}>
					<div style={{position: 'absolute', width: W, height: H, transformOrigin: `${P.spalla_saluto[0]}px ${P.spalla_saluto[1]}px`, rotate: `${p.spalla}deg`}}>
						<Pezzo nome="braccio-saluto-mano" perno={P.gomito_saluto} gradi={p.saluto} />
						<Pezzo nome="braccio-saluto-spalla" />
					</div>
					<div style={{position: 'absolute', width: W, height: H, transformOrigin: `${P.collo[0]}px ${P.collo[1]}px`, rotate: `${p.testa}deg`}}>
						<Pezzo nome="testa" />
						<Viso bocca={p.bocca} occhiChiusi={p.occhiChiusi} />
					</div>
				</div>
				<Pezzo nome="corpo" />
				{/* il corpo continua sotto il taglio del disegno: quando Flo sta più in alto non resta sospeso */}
				<svg width={W} height={3200} viewBox={`0 0 ${W} 3200`} style={{position: 'absolute', left: 0, top: 0}}>
					<path d="M 401 1822 L 281 3200 H 1439 L 1319 1822 Z" fill="#fdfbf6" />
					<path d="M 400 1820 L 280 3200 M 1320 1820 L 1440 3200" stroke={linea} strokeWidth={10} />
					<path d="M 577.2 1814 L 480 3200 H 1240 L 1142.8 1814 Z" fill="#191814" />
				</svg>
				<div style={{position: 'absolute', translate: `0px ${-p.respiro * 4}px`}}>
					<Pezzo nome={p.indica ? 'braccio-punta' : 'braccio-libero'} perno={P.spalla_libera} gradi={p.braccio} />
				</div>
			</div>
		</div>
	);
};
