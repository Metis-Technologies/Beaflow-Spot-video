// Video 63 «Perché Beaflow»: hook con Flo in primo piano, tablet con le schermate vere, schermata Home disegnata qui,
// chiusura della serie. Tempi, labiale e schermate arrivano da tempi.json (suono.py): qui si decide solo cosa si vede.
import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {loadFont} from '@remotion/fonts';
import tempi from './tempi.json';
import {ANGOLO_RIPOSO, Flo, LUNGHEZZA_BRACCIO, Posa, SPALLA_LIBERA} from './Flo';

loadFont({family: 'Fraunces', url: staticFile('fonts/fraunces.woff2'), weight: '100 900'});
loadFont({family: 'Inter', url: staticFile('fonts/inter.woff2'), weight: '100 900'});

const NERO = '#171510', FONDO = '#f4efe9', ORO = '#c9b16c', OTTONE = '#775a18';
type Quadro = {scena: string; img: string; tipo: string; box: number[] | null; da: number; dura: number};
const Q = tempi.quadri as unknown as Quadro[];
const S = tempi.scene;
const scena = (id: string) => S.find((s) => s.id === id)!;

const morbido = Easing.bezier(0.65, 0, 0.25, 1);
const uscita = Easing.out(Easing.cubic);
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

// ── lo schermo del tablet nel quadro 1080×1920: il tablet sta fermo, si ingrandisce solo la schermata dentro ──
const {width: VW, height: VH} = tempi.viewport;
const SW = 1000, SX = (1080 - SW) / 2, SY = 380, K = SW / VW, SH = Math.round(VH * K);

// inquadratura di ogni schermata: [zoom, x, y] al centro (px CSS del tablet); due = si va dalla prima alla seconda
const INQUADRA: Record<string, number[][]> = {
	'notte-1': [[1.5, 392, 540], [1.55, 390, 548]],
	'notte-2': [[1.5, 390, 470], [1.55, 388, 462]],
	'notte-3': [[1.5, 390, 410], [1.55, 388, 418]],
	'notte-4': [[1.5, 590, 420], [1.62, 590, 410]],
	// sempre a destra della barra laterale (lì ci sono i nomi dei moduli a pagamento)
	'agenda-1': [[1.29, 723, 460], [1.9, 868, 556]],
	'mail-1': [[1.45, 590, 430], [1.6, 590, 440]],
	'reg-0007': [[1.35, 390, 430]], 'reg-0014': [[2, 885, 400]], 'reg-0025': [[2, 885, 345]], 'reg-0045': [[2, 885, 330]],
	'reg-0055': [[2, 885, 480]], 'reg-0057': [[1.5, 590, 430]], 'reg-0066': [[1.18, 590, 410]], 'reg-0078': [[1.35, 590, 410]],
	'reg-0089': [[1.35, 590, 430]], 'reg-0114': [[1.35, 460, 430]], 'reg-0127': [[1.35, 590, 420]],
	'reg-0151': [[1.5, 590, 470], [1.75, 590, 470]],
	'oggi-1': [[1.3, 718, 316], [1.36, 718, 330]],
};
// riquadro oro sulle schermate che non si «toccano» (px CSS)
const EVIDENZA: Record<string, number[]> = {'mail-1': [322, 458, 536, 204]};

// [zoom, px, py]: dove finisce, nello schermo (px video), l'angolo in alto a sinistra della schermata e quanto è grande
const ritaglio = (q: Quadro, t: number) => {
	const [a, b = a] = INQUADRA[q.img] ?? [[1, VW / 2, VH / 2]];
	const k = rampa(t, q.da + (q.img === 'agenda-1' ? 0.7 : 0), q.img === 'agenda-1' ? 0.9 : q.dura);
	const [z, cx, cy] = a.map((v, i) => mescola(v, b[i], k));
	const x = entro(cx - VW / z / 2, 0, VW - VW / z), y = entro(cy - VH / z / 2, 0, VH - VH / z);
	return [z, -x * K * z, -y * K * z];
};
// centro di un riquadro della schermata, in px del video
const alVideo = (q: Quadro, box: number[], t: number) => {
	const [z, px, py] = ritaglio(q, t);
	return [SX + px + (box[0] + box[2] / 2) * K * z, SY + py + (box[1] + box[3] / 2) * K * z];
};

// ── schermata Home del tablet: icone neutre senza marchi, e l'icona vera del gestionale ──
const GRIGLIA = {colonne: [140, 380, 620, 860], righe: [120, 308, 500], lato: 124};
const BEAFLOW = [1, 2]; // colonna e riga dell'icona del gestionale
const ICONA = [GRIGLIA.colonne[BEAFLOW[0]] - 62, GRIGLIA.righe[BEAFLOW[1]] - 62, GRIGLIA.lato, GRIGLIA.lato]; // px schermo
const TINTE = ['#8f8676', '#b5a78c', '#6d685e', '#a79c8a', '#c3b295', '#7d7466'];
const SEGNI = [
	<circle cx="62" cy="62" r="26" />,
	<path d="M36 44H88M36 62H88M36 80H70" />,
	<rect x="38" y="38" width="48" height="48" rx="8" />,
	<path d="M62 34L90 86H34Z" />,
	<path d="M40 84V62M62 84V40M84 84V52" />,
	<path d="M38 62a24 24 0 1 0 48 0a24 24 0 1 0-48 0M62 48V62L74 70" />,
];
const Home: React.FC = () => (
	<div style={{position: 'absolute', inset: 0, background: 'linear-gradient(160deg, #efe8dc, #d6c9b2 55%, #b9aa8f)'}}>
		{GRIGLIA.righe.flatMap((cy, r) => GRIGLIA.colonne.map((cx, c) => {
			if (c === BEAFLOW[0] && r === BEAFLOW[1]) return null;
			const n = r * 4 + c;
			return (
				<svg key={n} width={124} height={124} viewBox="0 0 124 124" style={{position: 'absolute', left: cx - 62, top: cy - 62}}>
					<rect width="124" height="124" rx="30" fill={TINTE[(n * 5) % TINTE.length]} />
					<g fill="none" stroke="rgba(255,252,245,0.85)" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round">{SEGNI[(n * 7) % SEGNI.length]}</g>
				</svg>
			);
		}))}
		<Img src={staticFile('icona.png')} style={{position: 'absolute', left: ICONA[0], top: ICONA[1], width: ICONA[2], height: ICONA[3], borderRadius: 30, boxShadow: '0 10px 24px rgba(40,25,0,0.35)'}} />
		<div style={{position: 'absolute', left: ICONA[0] - 60, width: ICONA[2] + 120, top: ICONA[1] + ICONA[3] + 10, textAlign: 'center', font: '600 36px Inter', color: NERO}}>Beaflow</div>
	</div>
);

// ── dove sta Flo: [x del centro, y della testa, scala, lato] (1 = a sinistra, disegno dritto; -1 = a destra, specchiato) ──
const GRANDE = [540, 835, 0.72, 1];
const SINISTRA = [232, 1285, 0.42, 1], DESTRA = [848, 1285, 0.42, -1];
const ANGOLO_TOCCO = 55;
// accanto all'icona: la punta dell'indice arriva sul suo fianco destro, lontano dall'etichetta
const alTocco = (() => {
	const k = 0.38, a = (ANGOLO_TOCCO * Math.PI) / 180, L = LUNGHEZZA_BRACCIO * k;
	const bx = SX + ICONA[0] + ICONA[2] - 4, by = SY + ICONA[1] + 80;
	const sx = bx + L * Math.sin(a), sy = by + L * Math.cos(a);
	return [sx + (SPALLA_LIBERA[0] - 860) * k, sy - (SPALLA_LIBERA[1] - 170) * k, k, -1];
})();
const apre = Q.find((q) => q.img === 'oggi-1')!.da;
const cambi = [
	{da: 0, v: GRANDE},
	{da: scena('notte').da - 0.15, v: SINISTRA},
	{da: scena('agenda').da, v: DESTRA},
	{da: scena('gratis').da, v: SINISTRA},
	{da: scena('app').da, v: alTocco},
	{da: apre + 0.35, v: DESTRA},
	{da: scena('chiusura').da - 0.15, v: [540, 1335, 0.4, 1]},
];
const posizione = pista(cambi, 0.65);

// ── braccio che indica: angolo verso il riquadro (0 = riposo) ──
const mira = (q: Quadro) => {
	if (q.img === 'home') return [ANGOLO_TOCCO - ANGOLO_RIPOSO];
	const box = EVIDENZA[q.img] ?? q.box;
	if (!box || (q.tipo !== 'tocco' && q.tipo !== 'indica')) return [0];
	const [x, y, k, lato] = cambi.reduce((u, c) => (c.da <= q.da ? c : u)).v;
	const [bx, by] = alVideo(q, box, q.da + q.dura);
	const sx = x + lato * (SPALLA_LIBERA[0] - 860) * k, sy = y + (SPALLA_LIBERA[1] - 170) * k;
	return [entro((Math.atan2(lato * (bx - sx), -(by - sy)) * 180) / Math.PI, 4, 26) - ANGOLO_RIPOSO]; // mai davanti al viso
};
const braccio = pista([{da: 0, v: [0]}, ...Q.map((q) => ({da: q.da, v: mira(q)})), {da: apre + 0.35, v: [0]}], 0.42);
const premuto = (q: Quadro) => q.da + q.dura - 0.35;
const salti = Q.filter((q) => q.img === 'home').map(premuto); // Flo si sporge solo quando tocca lui

const Sfondo: React.FC = () => (
	<AbsoluteFill style={{background: `radial-gradient(900px 900px at 50% 36%, #fbf8f3, ${FONDO} 65%, #ece3d3)`}}>
		<svg width={1080} height={1920}>
			{[[48, 48, 1, 1], [1032, 48, -1, 1], [48, 1872, 1, -1], [1032, 1872, -1, -1]].map(([x, y, a, b]) => (
				<path key={`${x}${y}`} d={`M ${x + 270 * a} ${y} H ${x} V ${y + 270 * b}`} fill="none" stroke="#c6a670" strokeWidth={4} />
			))}
		</svg>
	</AbsoluteFill>
);

const Cornice: React.FC<{y: number; children: React.ReactNode}> = ({y, children}) => (
	<>
		<div style={{position: 'absolute', left: SX - 18, top: y - 18, width: SW + 36, height: SH + 36, borderRadius: 50, background: NERO, boxShadow: '0 40px 80px rgba(60,40,10,0.28), inset 0 0 0 2px #4a4030'}} />
		<div style={{position: 'absolute', left: SX + SW / 2 - 5, top: y - 14, width: 10, height: 10, borderRadius: 5, background: '#3d3628'}} />
		<div style={{position: 'absolute', left: SX, top: y, width: SW, height: SH, borderRadius: 32, overflow: 'hidden', background: '#26221b'}}>{children}</div>
	</>
);

const Schermata: React.FC<{q: Quadro; t: number; opacity: number}> = ({q, t, opacity}) => {
	if (q.img === 'home') return <div style={{position: 'absolute', inset: 0, opacity}}><Home /></div>;
	const [z, px, py] = ritaglio(q, t);
	const box = EVIDENZA[q.img] ?? (q.tipo === 'tocco' || q.tipo === 'indica' ? q.box : null);
	// nell'agenda il riquadro compare quando la schermata si è fermata sull'appuntamento della notte
	const visto = q.img === 'agenda-1' ? rampa(t, q.da + 1.25, 0.3, uscita) : 1;
	const premi = premuto(q), k = rampa(t, premi, 0.35, uscita);
	return (
		<div style={{position: 'absolute', inset: 0, opacity}}>
			<div style={{position: 'absolute', left: 0, top: 0, width: SW, height: SH, transformOrigin: '0 0', translate: `${px}px ${py}px`, scale: `${z}`}}>
				<Img src={staticFile(`riprese/${q.img}.jpg`)} style={{position: 'absolute', width: SW, height: SH}} />
				{box && (
					<div style={{position: 'absolute', left: box[0] * K - 5, top: box[1] * K - 5, width: box[2] * K + 10, height: box[3] * K + 10, borderRadius: 12, border: `${5 / z}px solid #b08d2f`, boxShadow: `0 0 0 ${7 / z}px rgba(201,177,108,0.4)`, boxSizing: 'border-box', opacity: visto, scale: `${1.12 - 0.12 * visto}`}} />
				)}
				{q.tipo === 'tocco' && box && t >= premi && k < 1 && <Cerchio x={(box[0] + box[2] / 2) * K} y={(box[1] + box[3] / 2) * K} r={62 / z} k={k} />}
			</div>
		</div>
	);
};

const Cerchio: React.FC<{x: number; y: number; r: number; k: number}> = ({x, y, r, k}) => {
	const d = r * (0.3 + 0.7 * k);
	return <div style={{position: 'absolute', left: x - d, top: y - d, width: 2 * d, height: 2 * d, borderRadius: d, border: `${r / 9}px solid ${ORO}`, background: 'rgba(201,177,108,0.35)', opacity: 1 - k, boxSizing: 'border-box'}} />;
};

const Tablet: React.FC<{t: number}> = ({t}) => {
	// dietro Flo, spento, durante l'hook; poi sale al suo posto e si accende; esce alla chiusura
	const sale = rampa(t, scena('notte').da - 0.3, 0.6);
	const esce = rampa(t, scena('chiusura').da - 0.15, 0.55);
	if (esce >= 1) return null;
	const y = mescola(1010, SY, sale) + esce * 1700;
	let i = 0;
	while (i + 1 < Q.length && Q[i + 1].da <= t) i++;
	const q = Q[i], prima = Q[i - 1];
	const acceso = rampa(t, scena('notte').da + 0.05, 0.3);
	const dissolvi = prima ? rampa(t, q.da, q.tipo === 'svelta' ? 0.1 : 0.14) : 1;
	// l'icona toccata si apre a tutto schermo
	const apertura = q.img === 'oggi-1' ? rampa(t, q.da, 0.5) : 1;
	const tocco = Q.find((c) => c.img === 'home')!;
	return (
		<Cornice y={y}>
			{acceso > 0 && (
				<div style={{position: 'absolute', inset: 0, opacity: acceso, background: '#fff'}}>
					{q.img === 'oggi-1' && apertura < 1 ? (
						<>
							<Home />
							<div style={{position: 'absolute', overflow: 'hidden', background: '#fff', left: ICONA[0] * (1 - apertura), top: ICONA[1] * (1 - apertura), width: mescola(ICONA[2], SW, apertura), height: mescola(ICONA[3], SH, apertura), borderRadius: 30 * (1 - apertura)}}>
								<div style={{position: 'absolute', left: 0, top: 0, width: SW, height: SH, transformOrigin: '0 0', scale: `${mescola(ICONA[2], SW, apertura) / SW} ${mescola(ICONA[3], SH, apertura) / SH}`}}>
									<Schermata q={q} t={t} opacity={1} />
								</div>
								<Img src={staticFile('icona.png')} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 1 - rampa(t, q.da, 0.25)}} />
							</div>
						</>
					) : (
						<>
							{prima && dissolvi < 1 && <Schermata q={prima} t={t} opacity={1} />}
							<Schermata q={q} t={t} opacity={dissolvi} />
						</>
					)}
					{t >= premuto(tocco) && t < premuto(tocco) + 0.45 && <Cerchio x={ICONA[0] + ICONA[2] / 2} y={ICONA[1] + ICONA[3] / 2} r={110} k={rampa(t, premuto(tocco), 0.45, uscita)} />}
				</div>
			)}
			{/* riflesso dello schermo spento */}
			<div style={{position: 'absolute', inset: 0, opacity: 1 - acceso, background: 'linear-gradient(118deg, transparent 38%, rgba(255,246,225,0.11) 38.5% 52%, transparent 52.5%)'}} />
		</Cornice>
	);
};

// ── l'hook: scritta grande in due battute, già piena al fotogramma 0 ──
const Hook: React.FC<{t: number}> = ({t}) => {
	const s = scena('hook') as ReturnType<typeof scena> & {battute: string[][]; battuta2: number};
	const via = rampa(t, s.a - 0.3, 0.3);
	if (via >= 1) return null;
	const due = rampa(t, s.battuta2, 0.35, Easing.out(Easing.back(1.5)));
	const su = rampa(t, s.battuta2 - 0.1, 0.4);
	const centro: React.CSSProperties = {position: 'absolute', left: 90, width: 900, textAlign: 'center', color: NERO, fontFamily: 'Fraunces', fontWeight: 700};
	const [a, b] = s.battute;
	return (
		<div style={{position: 'absolute', inset: 0, opacity: 1 - via, translate: `0px ${-via * 120}px`}}>
			<div style={{...centro, top: mescola(405, 296, su), fontSize: mescola(132, 64, su), lineHeight: 1.08, scale: `${1.05 - 0.05 * rampa(t, 0, 0.5, uscita)}`}}>
				{/* da grande su due righe a piccola su una */}
				{a.map((riga, i) => <React.Fragment key={riga}>{i > 0 && (su < 0.5 ? <br /> : ' ')}{riga}</React.Fragment>)}
			</div>
			{t >= s.battuta2 && (
				<div style={{...centro, top: 408, fontSize: 108, lineHeight: 1.08, opacity: Math.min(1, due * 1.6), scale: `${0.85 + 0.15 * due}`}}>
					{b.map((riga, i) => <div key={riga} style={{color: i === b.length - 1 ? OTTONE : NERO, whiteSpace: 'nowrap'}}>{riga}</div>)}
				</div>
			)}
		</div>
	);
};

// ── distintivi in alto: l'ora di notte con la luna, i cinque minuti con il quadrante che si riempie ──
const Distintivo: React.FC<{t: number}> = ({t}) => {
	const s = S.find((s) => (s.id === 'notte' || s.id === 'gratis') && t >= s.da + 0.15 && t < s.a);
	if (!s) return null;
	const k = rampa(t, s.da + 0.15, 0.4, Easing.out(Easing.back(1.6)));
	const giro = rampa(t, s.da + 0.3, s.a - s.da - 1.4, Easing.linear);
	return (
		<div style={{position: 'absolute', top: 258, left: 0, width: 1080, display: 'flex', justifyContent: 'center', opacity: Math.min(1, k * 1.5) * (1 - rampa(t, s.a - 0.2, 0.2))}}>
			<div style={{display: 'flex', alignItems: 'center', gap: 18, background: NERO, color: FONDO, borderRadius: 52, padding: '14px 44px 14px 34px', font: '700 54px/1.35 Inter', fontVariantNumeric: 'tabular-nums', scale: `${0.8 + 0.2 * k}`, boxShadow: '0 10px 30px rgba(40,25,0,0.3)', whiteSpace: 'nowrap'}}>
				<svg width={58} height={58} viewBox="0 0 58 58">
					{s.id === 'notte' ? (
						<path d="M36 6a24 24 0 1 0 16 34A20 20 0 0 1 36 6Z" fill={ORO} />
					) : (
						<>
							<circle cx={29} cy={29} r={22} fill="none" stroke="#4a4232" strokeWidth={8} />
							<circle cx={29} cy={29} r={22} fill="none" stroke={ORO} strokeWidth={8} strokeDasharray={`${giro * 138.2} 138.2`} transform="rotate(-90 29 29)" />
						</>
					)}
				</svg>
				{s.id === 'notte' ? '23:40' : '5 minuti'}
			</div>
		</div>
	);
};

const Fumetto: React.FC<{t: number}> = ({t}) => {
	// il fumetto arriva quando Flo ha finito di spostarsi
	const s = S.find((s) => s.fumetto && t >= s.da + 0.45 && t < s.a - 0.05);
	if (!s) return null;
	const k = rampa(t, s.da + 0.45, 0.35, Easing.out(Easing.back(1.7)));
	const via = rampa(t, s.a - 0.2, 0.15);
	const [, , , lato] = cambi.reduce((u, c) => (c.da <= s.da + 0.45 ? c : u)).v;
	const coda: React.CSSProperties = lato === 1 ? {left: -14, bottom: 22} : {right: -14, bottom: 22};
	return (
		<div style={{position: 'absolute', left: lato === 1 ? 370 : 130, width: 580, bottom: 1920 - 1248, opacity: Math.min(1, k * 1.6) * (1 - via), scale: `${0.7 + 0.3 * k}`, transformOrigin: lato === 1 ? '0% 100%' : '100% 100%'}}>
			<div style={{position: 'absolute', width: 40, height: 40, background: '#fffdf9', border: `4px solid ${NERO}`, rotate: '45deg', ...coda}} />
			<div style={{position: 'relative', background: '#fffdf9', border: `4px solid ${NERO}`, borderRadius: 38, padding: '22px 34px', font: '650 42px/1.22 Inter', color: NERO, textAlign: 'center', textWrap: 'balance', boxShadow: '0 16px 40px rgba(50,30,0,0.28)'}}>
				{s.fumetto}
			</div>
			{/* copre il bordo della coda dentro il fumetto */}
			<div style={{position: 'absolute', width: 34, height: 34, background: '#fffdf9', rotate: '45deg', ...(lato === 1 ? {left: -3, bottom: 25} : {right: -3, bottom: 25})}} />
		</div>
	);
};

const Finale: React.FC<{t: number}> = ({t}) => {
	const c = scena('chiusura').da;
	if (t < c) return null;
	const e = (d: number) => rampa(t, c + d, 0.45, uscita);
	const riga = (top: number, k: number, stile: React.CSSProperties, testo: string) => (
		<div style={{position: 'absolute', left: 130, width: 820, top, textAlign: 'center', opacity: k, translate: `0px ${(1 - k) * 30}px`, ...stile}}>{testo}</div>
	);
	return (
		<>
			<div style={{position: 'absolute', left: 160, top: 220, width: 760, height: 760, background: 'radial-gradient(closest-side, rgba(201,177,108,0.34), rgba(201,177,108,0))', opacity: e(0.1)}} />
			<Img src={staticFile('logo.svg')} style={{position: 'absolute', left: 168, top: 478, width: 744, opacity: 0.001 + e(0.2), scale: `${0.92 + 0.08 * e(0.2)}`}} />
			<div style={{position: 'absolute', top: 750, left: 540 - 198 * e(0.55), width: 396 * e(0.55), height: 4, background: ORO}} />
			<div style={{position: 'absolute', left: 280, top: 880, width: 520, height: 144, borderRadius: 72, background: '#111', color: '#fff', font: '600 50px Inter', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: e(0.7), translate: `0px ${(1 - e(0.7)) * 40}px`}}>Inizia gratis</div>
			{riga(1076, e(0.9), {font: '500 42px Inter', color: '#4a4234'}, 'Piano Free · 0 € per sempre')}
			{riga(1152, e(1.05), {font: '700 42px Inter', color: OTTONE}, 'beaflow.it')}
		</>
	);
};

export const Video: React.FC = () => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const t = frame / fps;

	const [x, y, k, specchio] = posizione(t);
	const cambio = cambi.reduce((u, c) => (c.da <= t ? c.da : u), 0);
	const volo = cambio > 0 ? Math.sin(Math.PI * rampa(t, cambio, 0.65, Easing.linear)) : 0; // salto da un posto all'altro
	const salto = salti.reduce((m, d) => (t >= d && t < d + 0.38 ? Math.sin((Math.PI * (t - d)) / 0.38) : m), 0);
	const [angolo] = braccio(t);
	const indica = angolo < -12;

	const hook = 1 - rampa(t, scena('hook').a - 0.3, 0.3);
	const saluta = rampa(t, scena('chiusura').da, 0.4);
	const onda = Math.sin(t * Math.PI * 2 * 2.1);

	const posa: Posa = {
		x, k,
		y: y - volo * 90 - salto * 30,
		specchio: specchio >= 0 ? 1 : -1,
		saluto: mescola(-106 + Math.sin(t * 1.7) * 3, onda * 15, saluta),
		spalla: mescola(-56 + Math.sin(t * 1.3) * 2, onda * 4, saluta),
		// nell'hook parla anche con la mano libera
		braccio: indica ? angolo + Math.sin(t * 5) * 1.2 : angolo + Math.sin(t * 1.9) * 1.5 + hook * Math.sin(t * 4.2) * 4,
		indica,
		testa: Math.sin(t * 1.15) * 1.8 + (indica ? 3 : 0) + salto * -3 + hook * Math.sin(t * 3.1) * 1.4,
		respiro: 0.5 + 0.5 * Math.sin((t * Math.PI * 2) / 2.7),
		bocca: tempi.bocca[frame] ?? 0,
		occhiChiusi: (frame + 40) % 103 < 4,
		schiaccia: salto * 0.04 + volo * 0.04,
	};

	return (
		<AbsoluteFill style={{overflow: 'hidden'}}>
			<Sfondo />
			<Tablet t={t} />
			<Hook t={t} />
			<Distintivo t={t} />
			<Finale t={t} />
			<Flo {...posa} />
			<Fumetto t={t} />
		</AbsoluteFill>
	);
};
