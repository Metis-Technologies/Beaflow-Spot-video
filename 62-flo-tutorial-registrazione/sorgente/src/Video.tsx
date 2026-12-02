// Tutorial 62: tablet con le schermate vere (riprese.mjs), Flo che le indica, fumetti, chiusura della serie.
// Tempi, labiale ed eventi arrivano da tempi*.json (suono.py): qui si decide solo cosa si vede.
// Un montaggio per orientamento del tablet; le differenze stanno tutte in FORME.
import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {loadFont} from '@remotion/fonts';
import type tempiVerticale from './tempi.json';
import {ANGOLO_RIPOSO, Flo, LUNGHEZZA_BRACCIO, Posa, SPALLA_LIBERA} from './Flo';

loadFont({family: 'Fraunces', url: staticFile('fonts/fraunces.woff2'), weight: '100 900'});
loadFont({family: 'Inter', url: staticFile('fonts/inter.woff2'), weight: '100 900'});

const NERO = '#171510', FONDO = '#f4efe9', ORO = '#c9b16c', OTTONE = '#775a18';
export type Tempi = typeof tempiVerticale;
type Tratto = [number, number, string];
type Quadro = {scena: string; img: string; tipo: string; box: number[] | null; col?: number[] | null; inquadra?: number[]; scoperta?: boolean; righe: Tratto[][]; da: number};
type Scena = Tempi['scene'][number] & {chiusura_da?: number};
export type Forma = 'verticale' | 'orizzontale';

const FORME = {
	verticale: {
		cartella: 'riprese', sw: 660, sy: 352, angoloMax: 42,
		fumetto: {largo: 504, dentro: 446, fondo: 1240},
		panoramiche: {dashboard: [1.38, 410, 330]} as Record<string, number[]>, // [zoom, x, y] in px del tablet
		colonne: {} as Record<string, number[]>,
		successo: {z: 1.55, y: 860},
		copertina: {tablet: [600, 890, 400], flo: [385, 1050, 0.54]},
	},
	orizzontale: {
		cartella: 'riprese-orizzontale', sw: 1000, sy: 385, angoloMax: 26,
		fumetto: {largo: 450, dentro: 500, fondo: 1248},
		panoramiche: {dashboard: [1.39, 720, 360]} as Record<string, number[]>, // dashboard senza la barra laterale
		// invito: il testo a sinistra della foto; tipo: le tessere stanno bene intere (ingrandite tagliavano il logo)
		colonne: {invito: [32, 420], tipo: [0, 1180]} as Record<string, number[]>,
		successo: {z: 1.75, y: 880},
		copertina: {tablet: [320, 890, 700], flo: [345, 1240, 0.46]},
	},
};

const morbido = Easing.bezier(0.65, 0, 0.25, 1);
const rampa = (t: number, da: number, dur: number, ease = morbido) => interpolate(t, [da, da + dur], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease});
const mescola = (a: number, b: number, k: number) => a + (b - a) * k;
const entro = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

// valore che a ogni istante «da» scivola verso il nuovo bersaglio, partendo da dov'era
function pista(punti: {da: number; v: number[]}[], dur: number) {
	const partenze: number[][] = [];
	punti.forEach((p, i) => {
		if (i === 0) return partenze.push(p.v);
		const prima = punti[i - 1], k = rampa(p.da, prima.da, dur);
		partenze.push(prima.v.map((x, j) => mescola(partenze[i - 1][j], x, k)));
	});
	return (t: number) => {
		let i = 0;
		while (i + 1 < punti.length && punti[i + 1].da <= t) i++;
		const k = rampa(t, punti[i].da, dur);
		return punti[i].v.map((x, j) => mescola(partenze[i][j], x, k));
	};
}

const ATTIVO = new Set(['tocco', 'scrive']);
const EVIDENTE = new Set(['tocco', 'scrive', 'indica']); // col riquadro oro
const BORDO_VELO = 340; // sopra questa riga del quadro sta il velo del titoletto

// Lo schermo ingrandito che passa sotto il titoletto si copre fino alla prima riga vuota: le scritte si vedono
// intere o non si vedono. Torna i riquadri (px del tablet) da dipingere col colore di quel punto.
function copriFinoAlVuoto(righe: Tratto[][], daY: number, xDa: number, xA: number, larghezza: number) {
	if (daY <= 0.5) return [];
	const passo = larghezza / righe.length;
	const viste = righe.map((_, i) => i).filter((i) => (i + 1) * passo > xDa && i * passo < xA);
	const tratto = (i: number, y: number) => righe[i].find(([a, b]) => a <= y && y <= b);
	for (let y = Math.ceil(daY); y < daY + 190; y++) {
		if (!viste.every((i) => tratto(i, y) && tratto(i, y + 2))) continue;
		return righe.map((r, i) => ({x: i * passo, h: y + 1, colore: (tratto(i, y) ?? r.find(([, b]) => b >= y) ?? r.at(-1))?.[2] ?? '#fff', w: passo}));
	}
	return []; // una foto o un blocco alto: resta il bordo del velo
}
// dove sta Flo: 1 = a sinistra, disegno dritto; -1 = a destra, specchiato
const LATO: Record<string, 1 | -1> = {invito: -1, account: 1, mail: -1, tipo: 1, dati: 1, orari: -1, servizi: 1, staff: -1, lancio: 1, successo: 1, dashboard: -1, pagina: -1};

const Sfondo: React.FC = () => (
	<AbsoluteFill style={{background: `radial-gradient(900px 900px at 50% 36%, #fbf8f3, ${FONDO} 65%, #ece3d3)`}}>
		<svg width={1080} height={1920}>
			{[[48, 48, 1, 1], [1032, 48, -1, 1], [48, 1872, 1, -1], [1032, 1872, -1, -1]].map(([x, y, a, b]) => (
				<path key={`${x}${y}`} d={`M ${x + 270 * a} ${y} H ${x} V ${y + 270 * b}`} fill="none" stroke="#c6a670" strokeWidth={4} />
			))}
		</svg>
	</AbsoluteFill>
);

const Cornice: React.FC<{x: number; y: number; w: number; h: number; children: React.ReactNode}> = ({x, y, w, h, children}) => (
	<>
		<div style={{position: 'absolute', left: x - 18, top: y - 18, width: w + 36, height: h + 36, borderRadius: 50, background: NERO, boxShadow: '0 40px 80px rgba(60,40,10,0.28), inset 0 0 0 2px #4a4030'}} />
		<div style={{position: 'absolute', left: x + w / 2 - 5, top: y - 14, width: 10, height: 10, borderRadius: 5, background: '#3d3628'}} />
		<div style={{position: 'absolute', left: x, top: y, width: w, height: h, borderRadius: 32, overflow: 'hidden', background: '#fff'}}>{children}</div>
	</>
);

export function montaggio(tempi: Tempi, forma: Forma) {
	const F = FORME[forma], orizzontale = forma === 'orizzontale';
	// orizzontale, passo «Attività»: la tessera scorre sotto l'intestazione fissa, il riquadro si ferma al suo bordo
	const Q = (tempi.quadri as unknown as Quadro[]).map((q) =>
		orizzontale && q.scena === 'tipo' && q.box && q.box[1] < 240 ? {...q, box: [q.box[0], 240, q.box[2], q.box[3] - (240 - q.box[1])]} : q);
	const S = tempi.scene as Scena[];
	const scena = (id: string) => S.find((s) => s.id === id)!;
	const {width: VW, height: VH} = tempi.viewport;

	// schermo del tablet nel quadro 1080×1920 (a zoom 1)
	const SW = F.sw, K = SW / VW, SH = Math.round(VH * K), SX = (1080 - SW) / 2, SY = F.sy;
	const video = (cx: number, cy: number, [z, tx, ty]: number[]) => [z * (SX + cx * K) + tx, z * (SY + cy * K) + ty];

	// ── inquadratura: [zoom, tx, ty, fine] che porta il campo attivo al centro-alto; fine = dove sfuma (orizzontale) ──
	const tasto = Q.find((q) => q.scena === 'successo' && q.tipo === 'tocco')!.box!; // il pulsante che Flo preme: dashboard o pagina
	const FINE = 1085; // sotto stanno fumetto e Flo
	const su = (z: number, cx: number, cy: number, y: number) => [z, 540 - z * (SX + cx * K), y - z * (SY + cy * K), FINE];
	const intero = [1, 0, 0, 1900];
	const CON_PIEDE = new Set(['dati', 'orari', 'servizi', 'staff', 'lancio']); // passi con la barra «Continua» fissa

	const bersaglio = (q: Quadro, i: number): number[] => {
		// nella variante il pulsante premuto è quello sotto: la schermata resta dov'è, cambia solo il bersaglio
		const giu = Q.some((c) => c.scena === 'pagina') ? 64 * K * F.successo.z : 0;
		if (q.scena === 'successo') return su(F.successo.z, tasto[0] + tasto[2] / 2, tasto[1] + tasto[3] / 2, F.successo.y + giu);
		// pagina pubblica: ogni tappa ha la sua inquadratura (pagina.mjs); scorrendo si va verso quella della tappa dopo
		if (q.scena === 'pagina') {
			const [z, cx, cy, y] = (q.inquadra ?? Q.find((c, n) => n > i && c.inquadra)!.inquadra)!;
			return su(z, cx, cy, y);
		}
		const p = F.panoramiche[q.scena];
		// in orizzontale la dashboard è una panoramica fin da subito
		if (p && (orizzontale || q.tipo === 'vista')) return su(p[0], p[1], p[2], 730);
		// in orizzontale, scorrendo si resta ingranditi sulla colonna del campo che sta arrivando
		if (orizzontale && q.tipo === 'scorre') {
			const j = Q.findIndex((c, n) => n > i && c.box);
			if (j > 0 && Q[j].scena === q.scena) return bersaglio(Q[j], j);
		}
		if (!q.box || !(ATTIVO.has(q.tipo) || q.tipo === 'vista')) return intero;
		const [x, y, w, h] = q.box;
		const cx = x + w / 2, cy = y + h / 2;
		const piede = y + h > VH - 130;

		if (!orizzontale) {
			// mai più largo del quadro: lo zoom non taglia parole ai lati
			const z = Math.max(1.12, Math.min(piede ? 1.35 : 1.6, 860 / (w * K), 480 / (h * K)));
			// il fondo del tablet può salire fino a 900: così anche i pulsanti in basso stanno sopra il fumetto
			const ty = Math.max(900 - z * (SY + SH), Math.min(SY - z * SY + 40, 730 - z * (SY + cy * K)));
			return [z, 540 * (1 - z), ty, 1900];
		}

		// orizzontale: si inquadra tutta la colonna che contiene il campo (nessuna parola a metà)
		let [a, b] = F.colonne[q.scena] ?? (q.col ? [q.col[0], q.col[0] + q.col[1]] : [cx - Math.max(w / 2 + 60, 320), cx + Math.max(w / 2 + 60, 320)]);
		if (piede && !F.colonne[q.scena]) {
			// pulsanti in basso: dalla colonna del contenuto di quel passo fino al pulsante
			const sinistre = Q.filter((c) => c.scena === q.scena && c.col && c.box && c.box[1] + c.box[3] <= VH - 130).map((c) => c.col![0]);
			[a, b] = [sinistre.length ? Math.min(...sinistre) : (VW - 704) / 2, x + w];
		}
		[a, b] = [Math.max(0, Math.min(a, x) - 18), Math.min(VW, Math.max(b, x + w) + 18)];
		const z = entro(1060 / ((b - a) * K), 1, 2.6);
		const tx = entro(540 - z * (SX + ((a + b) / 2) * K), 1060 - z * (SX + SW), 20 - z * SX);
		const ty = Math.max(1050 - z * (SY + SH), Math.min(SY - z * SY + 20, 715 - z * (SY + cy * K)));
		// se non si preme la barra in basso, sfuma prima di lei: niente pulsanti tagliati a metà
		const barra = CON_PIEDE.has(q.scena) && !piede ? ty + z * (SY + (VH - 100) * K) : FINE;
		return [z, z * SW <= 1040 ? 540 * (1 - z) : tx, ty, z < 1.1 ? 1900 : Math.min(FINE, barra)];
	};
	const scorrevole = pista(Q.map((q, i) => ({da: q.da, v: bersaglio(q, i)})), 0.5);
	// la pagina pubblica si apre già inquadrata, senza carrellata che taglia le scritte
	const apertura = Q.findIndex((q) => q.scena === 'pagina');
	const inquadra = (t: number) => (apertura >= 0 && t >= Q[apertura].da && t < Q[apertura].da + 0.5 ? bersaglio(Q[apertura], apertura) : scorrevole(t));

	// ── dove sta Flo, passo per passo ──
	const ANGOLO_SUCCESSO = 25;
	const POSTO = (id: string, t: number): number[] => {
		if (id === 'sigla') return [540, 830, 0.65, 1];
		if (id === 'saluto') return t < scena('saluto').chiusura_da! - 0.3 ? [540, 790, 0.67, 1] : [540, 1335, 0.4, 1];
		if (id === 'successo') {
			// Flo si mette (un po' più piccolo, dal lato opposto al fumetto) dove l'indice arriva sul bordo sinistro di
			// «Vai alla dashboard», a sinistra della scritta «Vedi la tua pagina» che sta sotto
			const k = 0.37, q = bersaglio(Q.find((c) => c.scena === 'successo')!, 0);
			const [bx, by] = video(tasto[0] + tasto[2] / 2, tasto[1] + tasto[3], q);
			const a = (ANGOLO_SUCCESSO * Math.PI) / 180, L = LUNGHEZZA_BRACCIO * k;
			const sx = bx - 180 - L * Math.sin(a), sy = by + 2 + L * Math.cos(a);
			return [sx - (SPALLA_LIBERA[0] - 860) * k, sy - (SPALLA_LIBERA[1] - 170) * k, k, 1];
		}
		const lato = LATO[id] ?? 1;
		return [lato === 1 ? 232 : 848, 1285, 0.42, lato];
	};
	const cambi = [...S.map((s) => ({da: s.da, v: POSTO(s.id, s.da)})), {da: scena('saluto').chiusura_da! - 0.3, v: POSTO('saluto', 1e9)}];
	const posizione = pista(cambi, 0.65);

	// ── braccio che indica: angolo verso il campo (0 = riposo) ──
	const mira = (q: Quadro, i: number): number[] => {
		if (q.scena === 'successo') return [ANGOLO_SUCCESSO - ANGOLO_RIPOSO];
		if (!q.box || (!ATTIVO.has(q.tipo) && q.tipo !== 'indica' && !(q.tipo === 'vista' && ['staff', 'orari', 'dati'].includes(q.scena)))) return [0];
		const [x, y, k, lato] = POSTO(q.scena, q.da);
		const [bx, by] = video(q.box[0] + q.box[2] / 2, q.box[1] + q.box[3] / 2, bersaglio(q, i));
		const sx = x + lato * (SPALLA_LIBERA[0] - 860) * k, sy = y + (SPALLA_LIBERA[1] - 170) * k;
		const ang = (Math.atan2(lato * (bx - sx), -(by - sy)) * 180) / Math.PI;
		return [entro(ang, 4, F.angoloMax) - ANGOLO_RIPOSO]; // mai davanti al viso, mai sopra il fumetto
	};
	// al saluto il braccio che indica torna giù, qualunque sia stata l'ultima schermata
	const braccio = pista([...Q.map((q, i) => ({da: q.da, v: mira(q, i)})), {da: scena('saluto').da, v: [0]}], 0.42);
	const tocchi = Q.filter((q, i) => q.tipo === 'tocco' && Q[i + 1]?.tipo !== 'scrive').map((q) => q.da + 0.22);

	const Tablet: React.FC<{t: number}> = ({t}) => {
		let i = -1;
		while (i + 1 < Q.length && Q[i + 1].da <= t) i++;
		const entra = rampa(t, scena('invito').da - 0.35, 0.7);
		const esce = rampa(t, scena('saluto').da - 0.1, 0.55);
		if (entra <= 0 || esce >= 1) return null;
		const q = Q[Math.max(0, i)], prima = Q[i - 1];
		const nuovaPagina = prima && (prima.scena !== q.scena || (prima.tipo === 'tocco' && q.tipo !== 'scrive'));
		const dissolvi = nuovaPagina ? rampa(t, q.da, 0.22) : 1;
		const [z, tx, ty, fine] = inquadra(t);
		const attivo = q.box && EVIDENTE.has(q.tipo) ? q.box : null;
		const foto = (img: string, opacity = 1) => <Img src={staticFile(`${F.cartella}/${img}`)} style={{position: 'absolute', width: SW, height: SH, opacity}} />;
		const daY = entra === 1 && esce === 0 && !q.scoperta ? ((BORDO_VELO - ty) / z - SY) / K : 0;
		const coperte = copriFinoAlVuoto(q.righe, daY, (-tx / z - SX) / K, ((1080 - tx) / z - SX) / K, VW);
		// in orizzontale lo schermo ingrandito sfuma sopra il fumetto: Flo resta sotto il tablet
		const maschera = orizzontale && esce === 0 && entra === 1 ? `linear-gradient(#000 ${fine - 50}px, transparent ${fine}px)` : undefined;
		return (
			<div style={{position: 'absolute', inset: 0, maskImage: maschera}}>
				<div style={{position: 'absolute', inset: 0, transformOrigin: '0 0', translate: `${tx}px ${ty}px`, scale: `${z}`}}>
					<div style={{position: 'absolute', inset: 0, translate: `0px ${(1 - entra) * 1500 + esce * 1600}px`}}>
						<Cornice x={SX} y={SY} w={SW} h={SH}>
							{dissolvi < 1 && foto(prima.img)}
							{foto(q.img, dissolvi)}
							{coperte.map((c) => <div key={c.x} style={{position: 'absolute', left: c.x * K - 0.5, top: 0, width: c.w * K + 1, height: c.h * K, background: c.colore}} />)}
							{attivo && (
								<div style={{position: 'absolute', left: attivo[0] * K - 6, top: attivo[1] * K - 6, width: attivo[2] * K + 12, height: attivo[3] * K + 12, borderRadius: 14, border: `3px solid ${ORO}`, boxShadow: `0 0 0 4px rgba(201,177,108,0.28)`, boxSizing: 'border-box'}} />
							)}
							{Q.map((c, j) => {
								if (c.tipo !== 'tocco' || !c.box || t < c.da + 0.2 || t > c.da + 0.75) return null;
								const k = rampa(t, c.da + 0.2, 0.5, Easing.out(Easing.cubic));
								const forte = Q[j + 1]?.tipo !== 'scrive';
								const r = (forte ? 62 : 34) * (0.3 + 0.7 * k);
								// sui campi il tocco è a sinistra, dove si comincia a scrivere
								const cx = (c.box[0] + (forte ? c.box[2] / 2 : Math.min(40, c.box[2] / 2))) * K, cy = (c.box[1] + c.box[3] / 2) * K;
								return <div key={c.img} style={{position: 'absolute', left: cx - r, top: cy - r, width: 2 * r, height: 2 * r, borderRadius: r, border: `${forte ? 7 : 4}px solid ${ORO}`, background: 'rgba(201,177,108,0.3)', opacity: 1 - k, boxSizing: 'border-box'}} />;
							})}
						</Cornice>
					</div>
				</div>
			</div>
		);
	};

	// il tablet ingrandito sfuma sotto il titoletto, invece di finirci dietro a metà di una riga
	const Velo: React.FC<{t: number}> = ({t}) => (
		<div style={{position: 'absolute', left: 0, top: 0, width: 1080, height: BORDO_VELO + 6, background: `linear-gradient(${FONDO} 0 ${BORDO_VELO - 2}px, rgba(244,239,233,0))`, opacity: rampa(t, scena('invito').da, 0.4) * (1 - rampa(t, scena('saluto').da - 0.1, 0.4))}}>
			<svg width={1080} height={BORDO_VELO + 6}>
				{[[48, 1], [1032, -1]].map(([x, a]) => <path key={x} d={`M ${x + 270 * a} 48 H ${x} V 318`} fill="none" stroke="#c6a670" strokeWidth={4} />)}
			</svg>
		</div>
	);

	const Tappa: React.FC<{t: number}> = ({t}) => {
		const s = S.find((s) => t >= s.da && t < s.a);
		if (!s?.tappa) return null;
		const k = rampa(t, s.da, 0.35, Easing.out(Easing.back(1.4)));
		const indice = S.indexOf(s), avanti = (indice - 1 + rampa(t, s.da, 0.5)) / (S.length - 2);
		return (
			<div style={{position: 'absolute', top: 252, left: 0, width: 1080, display: 'flex', justifyContent: 'center'}}>
				<div style={{position: 'relative', overflow: 'hidden', background: NERO, color: FONDO, borderRadius: 40, padding: '17px 40px 21px', font: '600 34px Inter', opacity: Math.min(1, k * 1.5), scale: `${0.85 + 0.15 * k}`, boxShadow: '0 10px 30px rgba(40,25,0,0.3)', whiteSpace: 'nowrap'}}>
					{s.tappa}
					<div style={{position: 'absolute', left: 0, bottom: 0, height: 6, width: `${avanti * 100}%`, background: ORO}} />
				</div>
			</div>
		);
	};

	const Fumetto: React.FC<{t: number}> = ({t}) => {
		// il fumetto arriva quando Flo ha finito di spostarsi
		const inizio = (s: Scena) => (s.id === 'sigla' ? s.voce_da - 0.2 : s.da + 0.5);
		const s = S.find((s) => t >= inizio(s) && t < s.a - 0.05);
		if (!s || s.id === 'saluto') return null;
		const k = rampa(t, inizio(s), 0.35, Easing.out(Easing.back(1.7)));
		const via = rampa(t, s.a - 0.2, 0.15);
		const grande = s.id === 'sigla';
		const lato = LATO[s.id] ?? 1;
		const {largo, dentro, fondo} = F.fumetto;
		const posto: React.CSSProperties = grande ? {left: 160, width: 760, bottom: 1920 - 790} : {left: lato === 1 ? dentro : 130, width: largo, bottom: 1920 - fondo};
		const coda: React.CSSProperties = grande ? {left: 356, bottom: -20} : lato === 1 ? {left: -14, bottom: 22} : {right: -14, bottom: 22};
		return (
			<div style={{position: 'absolute', ...posto, opacity: Math.min(1, k * 1.6) * (1 - via), scale: `${0.7 + 0.3 * k}`, transformOrigin: grande ? '50% 100%' : lato === 1 ? '0% 100%' : '100% 100%'}}>
				<div style={{position: 'absolute', width: 40, height: 40, background: '#fffdf9', border: `4px solid ${NERO}`, rotate: '45deg', ...coda}} />
				<div style={{position: 'relative', background: '#fffdf9', border: `4px solid ${NERO}`, borderRadius: 38, padding: '24px 30px', font: `650 ${grande ? 52 : 44}px/1.22 Inter`, color: NERO, textAlign: 'center', textWrap: 'balance', boxShadow: '0 16px 40px rgba(50,30,0,0.28)'}}>
					{s.fumetto}
				</div>
				{/* copre il bordo della coda dentro il fumetto */}
				<div style={{position: 'absolute', width: 34, height: 34, background: '#fffdf9', rotate: '45deg', ...coda, ...(grande ? {bottom: -9, left: 359} : lato === 1 ? {left: -3, bottom: 25} : {right: -3, bottom: 25})}} />
			</div>
		);
	};

	const Sigla: React.FC<{t: number}> = ({t}) => {
		const fine = scena('sigla').a;
		const via = rampa(t, fine - 0.45, 0.45);
		if (via >= 1) return null;
		const a = rampa(t, 0, 0.5, Easing.out(Easing.cubic)), b = rampa(t, 0.2, 0.5, Easing.out(Easing.cubic));
		return (
			<div style={{position: 'absolute', inset: 0, translate: `0px ${-via * 260}px`, opacity: 1 - via, textAlign: 'center'}}>
				<Img src={staticFile('logo.svg')} style={{position: 'absolute', left: 270, top: 262, width: 540, opacity: 0.001 + a, scale: `${0.9 + 0.1 * a}`}} />
				<div style={{position: 'absolute', left: 130, width: 820, top: 440, font: '600 78px/1.08 Fraunces', color: NERO, opacity: b, translate: `0px ${(1 - b) * 40}px`}}>
					Registra il tuo salone
				</div>
			</div>
		);
	};

	const Finale: React.FC<{t: number}> = ({t}) => {
		const s = scena('saluto');
		if (t < s.da) return null;
		const c = s.chiusura_da! - 0.3;
		const ciao = rampa(t, s.voce_da - 0.1, 0.4, Easing.out(Easing.back(1.6))) * (1 - rampa(t, c - 0.15, 0.3));
		const e = (d: number) => rampa(t, c + d, 0.45, Easing.out(Easing.cubic));
		const riga = (top: number, k: number, stile: React.CSSProperties, testo: string) => (
			<div style={{position: 'absolute', left: 130, width: 820, top, textAlign: 'center', opacity: k, translate: `0px ${(1 - k) * 30}px`, ...stile}}>{testo}</div>
		);
		return (
			<>
				{riga(470, ciao, {font: '650 118px Fraunces', color: NERO}, 'Ciao da Flo!')}
				<div style={{position: 'absolute', left: 160, top: 220, width: 760, height: 760, background: 'radial-gradient(closest-side, rgba(201,177,108,0.34), rgba(201,177,108,0))', opacity: e(0.1)}} />
				<Img src={staticFile('logo.svg')} style={{position: 'absolute', left: 168, top: 478, width: 744, opacity: 0.001 + e(0.2), scale: `${0.92 + 0.08 * e(0.2)}`}} />
				<div style={{position: 'absolute', top: 750, left: 540 - 198 * e(0.55), width: 396 * e(0.55), height: 4, background: ORO}} />
				<div style={{position: 'absolute', left: 280, top: 880, width: 520, height: 144, borderRadius: 72, background: '#111', color: '#fff', font: '600 50px Inter', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: e(0.7), translate: `0px ${(1 - e(0.7)) * 40}px`}}>Inizia gratis</div>
				{riga(1076, e(0.9), {font: '500 42px Inter', color: '#4a4234'}, 'Piano Free · 0 € per sempre')}
				{riga(1152, e(1.05), {font: '700 42px Inter', color: OTTONE}, 'beaflow.it')}
			</>
		);
	};

	const Tutorial: React.FC = () => {
		const frame = useCurrentFrame();
		const {fps} = useVideoConfig();
		const t = frame / fps;

		const [x, y, k, specchio] = posizione(t);
		const cambio = cambi.reduce((u, c) => (c.da <= t ? c.da : u), 0);
		const volo = cambio > 0 ? Math.sin(Math.PI * rampa(t, cambio, 0.65, Easing.linear)) : 0; // salto da un posto all'altro
		const salto = tocchi.reduce((m, d) => (t >= d && t < d + 0.38 ? Math.sin((Math.PI * (t - d)) / 0.38) : m), 0);
		const [angolo] = braccio(t);
		const indica = angolo < -12;

		const festa = (id: string) => rampa(t, scena(id).da, 0.4) * (1 - rampa(t, scena(id).a - 0.3, 0.3));
		const saluta = Math.max(festa('sigla'), t >= scena('saluto').da ? rampa(t, scena('saluto').da, 0.4) : 0, t < 0.4 ? 1 : 0);
		const onda = Math.sin(t * Math.PI * 2 * 2.1);

		const posa: Posa = {
			x, k,
			y: y - volo * 90 - salto * 38,
			specchio: specchio >= 0 ? 1 : -1,
			saluto: mescola(-106 + Math.sin(t * 1.7) * 3, onda * 15, saluta),
			spalla: mescola(-56 + Math.sin(t * 1.3) * 2, onda * 4, saluta),
			braccio: indica ? angolo + Math.sin(t * 5) * 1.6 : angolo + Math.sin(t * 1.9) * 1.5,
			indica,
			testa: Math.sin(t * 1.15) * 1.8 + (indica ? 3 : 0) + salto * -3,
			respiro: 0.5 + 0.5 * Math.sin((t * Math.PI * 2) / 2.7),
			bocca: tempi.bocca[frame] ?? 0,
			occhiChiusi: (frame + 40) % 103 < 4,
			schiaccia: salto * 0.05 + volo * 0.04,
		};

		return (
			<AbsoluteFill style={{overflow: 'hidden'}}>
				<Sfondo />
				<Tablet t={t} />
				<Velo t={t} />
				<Tappa t={t} />
				<Sigla t={t} />
				<Finale t={t} />
				<Flo {...posa} />
				<Fumetto t={t} />
			</AbsoluteFill>
		);
	};

	// copertina del Reel: tutto il testo nel ritaglio 4:5 della griglia (y 285–1635) e sopra 1248
	const Copertina: React.FC = () => {
		const [tx, ty, tw] = F.copertina.tablet, [fx, fy, fk] = F.copertina.flo;
		const th = Math.round((tw * VH) / VW);
		const dash = Q.filter((q) => q.scena === 'dashboard').at(-1) ?? Q.find((q) => q.scena === 'pagina')!; // lo schermo in copertina
		return (
			<AbsoluteFill style={{overflow: 'hidden'}}>
				<Sfondo />
				<Img src={staticFile('logo.svg')} style={{position: 'absolute', left: 290, top: 300, width: 500}} />
				<div style={{position: 'absolute', left: 130, width: 820, top: 470, textAlign: 'center', font: '650 104px/1.04 Fraunces', color: NERO, textWrap: 'balance'}}>Registra il tuo salone</div>
				<div style={{position: 'absolute', left: 0, width: 1080, top: 730, display: 'flex', justifyContent: 'center'}}>
					<div style={{background: NERO, color: FONDO, borderRadius: 50, padding: '18px 46px', font: '600 42px Inter'}}>Passo per passo con Flo</div>
				</div>
				<Cornice x={tx} y={ty} w={tw} h={th}>
					<Img src={staticFile(`${F.cartella}/${dash.img}`)} style={{position: 'absolute', width: tw, height: th}} />
				</Cornice>
				<Flo x={fx} y={fy} k={fk} specchio={1} saluto={-4} spalla={0} braccio={0} indica={false} testa={2} respiro={0} bocca={3} occhiChiusi={false} schiaccia={0} />
			</AbsoluteFill>
		);
	};

	return {Tutorial, Copertina, tempi};
}
