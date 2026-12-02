// Riprese del tutorial: la registrazione vera di un salone in tablet, una schermata per passo.
//   bash azzera.sh && node riprese.mjs [--orizzontale] [--solo-dashboard]      (ambiente acceso con avvia.sh)
// --senza-dashboard: si ferma a «Sei online» (basta per il finale «pagina»): la dashboard non serve avviarla.
// --prova-logo: stessa iscrizione fino a «Sei online», con un'altra email, per avere un salone col logo; non tocca le riprese.
// Scrive ../public/riprese[-orizzontale]/NNNN.jpg e ../src/riprese[-orizzontale].json:
// [{scena, img, tipo, box, col, dura?}] («dura» = secondi a schermo, al posto di quelli del tipo in suono.py): box in px CSS del tablet, col = [x, larghezza] della colonna che lo contiene.
// tipo: vista (schermata da leggere) · scorre · tocco (sta per premere box) · scrive (digitazione in box) · attesa
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';

const QUI = import.meta.dirname;
const REPO = process.env.BEAFLOW ?? `${process.env.HOME}/work/beaflow`;
const {chromium} = createRequire(`${REPO}/package.json`)('playwright');
const ORIZZONTALE = process.argv.includes('--orizzontale');
const SUFFISSO = ORIZZONTALE ? '-orizzontale' : '';
const PROVA = process.argv.includes('--prova-logo');
const OUT = path.resolve(QUI, PROVA ? '../../.scratch/iscrizione' : `../public/riprese${SUFFISSO}`);
const MAIL = path.resolve(QUI, '../../.scratch/mail');
const WEB = 'http://localhost:3001';
export const VIEWPORT = ORIZZONTALE ? {width: 1180, height: 820} : {width: 820, height: 1180};

// dati inventati del salone (le email non escono: le riceve l'SMTP finto; i domini di esempio il server li scarta)
const D = {
	nome: 'Flo Marchetti', email: PROVA ? 'flo.logo@beaflow.it' : ORIZZONTALE ? 'flo.marchetti@beaflow.it' : 'flo@beaflow.it', telefono: '347 123 4567', password: 'Forbici-Doro-2026!',
	salone: 'Flo Parrucchieri', cerca: ['Corso Gar', 'ibaldi 24'], via: 'Corso Garibaldi', civico: '24', cap: '20121', citta: 'Milano', provincia: 'MI',
	telSalone: '02 1234 5678', emailSalone: 'flo@beaflow.it',
	descrizione: 'Taglio, colore e piega nel cuore di Milano. Prenoti online in un minuto.',
	collega: 'Giulia Ferri'
};

const SOLO = process.argv.includes('--solo-dashboard');
const SENZA_DASHBOARD = process.argv.includes('--senza-dashboard');
const JSON_RIPRESE = path.resolve(QUI, PROVA ? '../../.scratch/iscrizione.json' : `../src/riprese${SUFFISSO}.json`);
if (!SOLO) fs.rmSync(OUT, {recursive: true, force: true});
fs.mkdirSync(OUT, {recursive: true});
const quadri = SOLO ? JSON.parse(fs.readFileSync(JSON_RIPRESE, 'utf8')).quadri.filter((q) => q.scena !== 'dashboard') : [];
let n = SOLO ? Math.max(...quadri.map((q) => parseInt(q.img))) : 0;

// Chromium già scaricato (la versione che il repo si aspetta può non esserci): CHROME=/percorso per sceglierne un altro
const cache = `${process.env.HOME}/.cache/ms-playwright`;
const CHROME = process.env.CHROME ?? fs.readdirSync(cache).filter((d) => d.startsWith('chromium-')).sort().map((d) => `${cache}/${d}/chrome-linux64/chrome`).at(-1);
const browser = await chromium.launch({executablePath: CHROME, args: ['--font-render-hinting=none']});
const OPZIONI = {viewport: VIEWPORT, deviceScaleFactor: 2, hasTouch: true, locale: 'it-IT', timezoneId: 'Europe/Rome', colorScheme: 'light', reducedMotion: 'reduce'};
const NASCONDI = () => {
	const css = 'nextjs-portal{display:none!important} *{scroll-behavior:auto!important} ::-webkit-scrollbar{display:none}';
	document.addEventListener('DOMContentLoaded', () => { document.head.appendChild(document.createElement('style')).textContent = css; });
};
const ctx = await browser.newContext(OPZIONI);
await ctx.addInitScript(NASCONDI);
// suggerimenti dell'indirizzo finti: in locale non ci sono le chiavi (avvia.sh le svuota)
const geo = (dati) => (rotta) => rotta.fulfill({json: dati, headers: {'access-control-allow-origin': WEB, 'access-control-allow-credentials': 'true'}});
await ctx.route('**/geo/autocomplete?*', geo({provider: 'google', suggestions: [
	{id: 'finto-1', label: `${D.via}, ${D.civico}`, secondary: `${D.citta} ${D.provincia}, Italia`},
	{id: 'finto-2', label: 'Corso Garibaldi, 24', secondary: 'Legnano MI, Italia'},
	{id: 'finto-3', label: 'Via Giuseppe Garibaldi, 24', secondary: 'Monza MB, Italia'}
]}));
await ctx.route('**/geo/place?*', geo({street: D.via, streetNumber: D.civico, postalCode: D.cap, city: D.citta, province: D.provincia, country: 'IT', formatted: `${D.via}, ${D.civico}, ${D.cap} ${D.citta} ${D.provincia}, Italia`}));
const page = await ctx.newPage();
page.setDefaultTimeout(60000);

async function calma(p = page, ms = 500) {
	await p.waitForLoadState('networkidle', {timeout: 20000}).catch(() => {});
	await p.evaluate(async () => {
		await document.fonts.ready;
		const dentro = [...document.images].filter((i) => { const r = i.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; });
		await Promise.all(dentro.map((i) => i.complete ? null : new Promise((ok) => { i.onload = i.onerror = ok; setTimeout(ok, 8000); })));
	});
	await p.waitForTimeout(ms);
}

// passi da fare svelti: secondi a schermo per tipo (il resto usa i tempi di suono.py)
const RITMO = {dati: {vista: 0.45, tocco: 0.3, scorre: 0.045}};

async function foto(scena, tipo, loc = null, p = page, dura = RITMO[scena]?.[tipo]) {
	const img = `${String(++n).padStart(4, '0')}.jpg`;
	let box = null, col = null;
	if (loc && (await loc.count()) > 0) {   // dopo il clic il pulsante può non esserci più
		const b = await loc.boundingBox();
		if (b) {
			box = [b.x, b.y, b.width, b.height].map(Math.round);
			// la colonna (contenitore max-w-*) serve al montaggio per ingrandire senza tagliare parole
			const c = await loc.evaluate((el) => {
				if (window !== window.top) return null;
				let n = el.parentElement;
				while (n && !/(^|\s)max-w-/.test(n.getAttribute('class') ?? '')) n = n.parentElement;
				if (!n) return null;
				const r = n.getBoundingClientRect(), s = getComputedStyle(n);
				const sx = parseFloat(s.paddingLeft), dx = parseFloat(s.paddingRight);
				return [r.x + sx, r.width - sx - dx];
			});
			if (c) col = c.map(Math.round);
		}
	}
	await p.screenshot({path: path.join(OUT, img), type: 'jpeg', quality: 92});
	quadri.push({scena, img, tipo, box, col, ...(dura ? {dura} : {})});
}

// porta l'elemento verso il centro-alto dello schermo, riprendendo lo scorrimento
async function vai(scena, loc, mira = 520, p = page) {
	await loc.waitFor();
	const dati = await loc.evaluate((el, mira) => {
		let s = el.parentElement;
		while (s && !(s.scrollHeight > s.clientHeight + 2 && /(auto|scroll)/.test(getComputedStyle(s).overflowY))) s = s.parentElement;
		const sc = s && s !== document.body && s !== document.documentElement ? s : document.scrollingElement;
		if (getComputedStyle(el).position === 'fixed' || el.closest('footer.sticky')) return null;
		const r = el.getBoundingClientRect();
		mira *= innerHeight / 1180;   // le mire sono pensate sul tablet verticale
		const max = sc.scrollHeight - sc.clientHeight;
		const arrivo = Math.max(0, Math.min(max, sc.scrollTop + r.top + r.height / 2 - mira));
		window.__sc = sc;
		return {da: sc.scrollTop, a: arrivo};
	}, mira);
	if (!dati || Math.abs(dati.a - dati.da) < 90) return;
	const passi = Math.min(10, Math.max(5, Math.round(Math.abs(dati.a - dati.da) / 90)));
	for (let i = 1; i <= passi; i++) {
		const k = i / passi, e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
		await p.evaluate((y) => { window.__sc.scrollTop = y; }, dati.da + (dati.a - dati.da) * e);
		await p.waitForTimeout(60);
		await foto(scena, 'scorre', null, p);
	}
}

async function scrivi(scena, loc, testo, pezzi = 6) {
	await vai(scena, loc);
	await foto(scena, 'tocco', loc);
	await loc.click();
	await loc.press('Control+a');   // non fill(''): nei campi numero resterebbe lo zero davanti
	const passo = Math.max(1, Math.ceil(testo.length / pezzi));
	for (let i = 0; i < testo.length; i += passo) {
		await loc.pressSequentially(testo.slice(i, i + passo));
		await page.waitForTimeout(40);
		await foto(scena, 'scrive', loc);
	}
}

async function tocca(scena, loc, {dopo = true, mira} = {}) {
	await vai(scena, loc, mira);
	await foto(scena, 'tocco', loc);
	await loc.click();
	await calma(page, 400);
	if (dopo) await foto(scena, 'vista', loc);
}

// la dashboard si guarda di martedì mattina (le riprese girano quando capita): sessione salvata e orologio del browser spostato
async function dashboard() {
	const c = await browser.newContext({...OPZIONI, storageState: path.resolve(QUI, '../../.scratch/sessione.json')});
	await c.clock.install({time: new Date(process.env.OGGI ?? '2026-12-01T10:15:00+01:00')});
	await c.addInitScript(NASCONDI);
	const p = await c.newPage();
	await p.goto('http://localhost:3000/it/dashboard', {timeout: 180000}); await calma(p, 12000);
	if (/login/.test(p.url())) {   // con l'orologio spostato la sessione salvata può risultare scaduta
		await p.locator('input[type=email]').first().fill(D.email); await p.locator('input[type=password]').first().fill(D.password);
		await p.locator('button[type=submit]').first().click(); await p.waitForURL('**/dashboard**', {timeout: 120000}); await calma(p, 12000);
	}
	await foto('dashboard', 'attesa', null, p);
	const chiudi = p.getByRole('button', {name: /^(Salta|Chiudi|Non ora|Più tardi|Ho capito)/}).first();
	if (await chiudi.isVisible().catch(() => false)) { await chiudi.click(); await calma(p, 600); }
	await calma(p, 2000);
	await foto('dashboard', 'vista', null, p);
	await c.close();
}

const bottone = (nome) => page.getByRole('button', {name: nome, exact: true});
const continua = () => page.locator('footer button').filter({hasText: 'Continua'});

function ultimaMail() {
	for (const f of fs.readdirSync(MAIL).filter((f) => f.endsWith('.eml')).sort().reverse()) {
		const grezza = fs.readFileSync(path.join(MAIL, f), 'utf8');
		const parte = grezza.split(/\r\n--[^\r\n]+/).find((p) => /content-type:\s*text\/html/i.test(p)) ?? grezza;
		const taglio = parte.indexOf('\r\n\r\n');
		const testa = parte.slice(0, taglio);
		let corpo = parte.slice(taglio + 4);
		if (/quoted-printable/i.test(testa)) corpo = Buffer.from(corpo.replace(/=\r\n/g, '').replace(/=([0-9A-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16))), 'latin1').toString('utf8');
		else if (/base64/i.test(testa)) corpo = Buffer.from(corpo, 'base64').toString('utf8');
		const link = corpo.match(/href="([^"]*verify-email[^"]*)"/)?.[1]?.replace(/&amp;/g, '&').replace(/&#x3D;/g, '=');
		if (!link) continue;
		const sog = grezza.match(/^Subject: (.*(?:\r\n[ \t].*)*)/m)?.[1] ?? '';
		const oggetto = sog.replace(/\r\n[ \t]+/g, ' ').replace(/=\?UTF-8\?([BQ])\?(.*?)\?=\s*/gi, (_, t, x) => t.toUpperCase() === 'B' ? Buffer.from(x, 'base64').toString('utf8') : Buffer.from(x.replace(/_/g, ' ').replace(/=([0-9A-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16))), 'latin1').toString('utf8'));
		return {corpo, link, oggetto};
	}
	return null;
}

try {
	if (SOLO) await dashboard();
	else {
	// scalda le pagine (prima compilazione di next dev) e rifiuta i cookie fuori ripresa
	for (const u of ['/it/for-business', '/it/onboarding']) { await page.goto(WEB + u, {timeout: 180000}); await calma(page, 1500); }
	const rifiuta = bottone('Rifiuta');
	if (await rifiuta.isVisible().catch(() => false)) await rifiuta.click();

	// ── invito
	await page.goto(`${WEB}/it/for-business`); await calma(page, 2500);
	await foto('invito', 'vista');
	const invito = page.locator('main a[href*="/onboarding"]').filter({visible: true}).first();
	await vai('invito', invito, 640);
	await foto('invito', 'tocco', invito);
	await invito.click(); await page.waitForURL('**/onboarding**'); await page.locator('#fullName').waitFor(); await calma(page, 900);

	// ── account
	await foto('account', 'vista');
	await scrivi('account', page.locator('#fullName'), D.nome, 5);
	await scrivi('account', page.locator('#email'), D.email, 5);
	await scrivi('account', page.locator('input[type=tel]').first(), D.telefono, 4);
	await scrivi('account', page.locator('input[name=password]'), D.password, 4);
	await scrivi('account', page.locator('input[name=confirmPassword]'), D.password, 3);
	const crea = page.locator('form button[type=submit]');
	await vai('account', crea, 760);
	await foto('account', 'tocco', crea);
	await crea.click();
	await page.getByText('Parrucchiere', {exact: true}).first().waitFor(); await calma(page, 900);

	// ── mail di conferma
	let mail = null;
	for (let i = 0; i < 60 && !(mail = ultimaMail()); i++) await page.waitForTimeout(500);
	if (!mail) throw new Error('mail di conferma non arrivata');
	const posta = await ctx.newPage();
	await posta.setContent(`<!doctype html><meta charset="utf-8"><style>body{margin:0;font-family:Inter,system-ui,sans-serif;background:#fff;color:#1b1c19}
	header{padding:28px 32px 20px;border-bottom:1px solid #e6e1d8}small{color:#6b675f;font-size:15px}h1{font-size:25px;margin:14px 0 8px}iframe{border:0;width:100%;height:${VIEWPORT.height - 170}px}</style>
	<header><small>‹ Posta in arrivo</small><h1></h1><small>Beaflow · a ${D.email} · adesso</small></header><iframe></iframe>`);
	await posta.evaluate(({corpo, oggetto}) => { document.querySelector('h1').textContent = oggetto; document.querySelector('iframe').srcdoc = corpo; }, mail);
	await calma(posta, 1500);
	await foto('mail', 'vista', null, posta);
	const cta = posta.frameLocator('iframe').locator('a[href*="verify-email"]').first();
	await cta.waitFor();
	await vai('mail', cta, 700, posta).catch(() => {});
	await foto('mail', 'tocco', cta, posta);
	await posta.goto(mail.link, {timeout: 180000}); await calma(posta, 3500);
	await foto('mail', 'vista', null, posta);
	await posta.close();
	await page.bringToFront();

	// ── 1 · tipo di attività
	await page.reload(); await page.getByText('Parrucchiere', {exact: true}).first().waitFor(); await calma(page, 1500);
	await foto('tipo', 'vista');
	await tocca('tipo', page.getByRole('button', {name: /^Parrucchiere/}).or(page.getByRole('radio', {name: /^Parrucchiere/})).first(), {mira: 480});
	await tocca('tipo', continua(), {dopo: false});

	// ── 2 · dati del salone
	await page.locator('#business-name').waitFor(); await calma(page);
	await foto('dati', 'vista');
	await scrivi('dati', page.locator('#business-name'), D.salone, 2);
	const logo = path.resolve(QUI, '../public/logo-salone.png');
	if (fs.existsSync(logo)) {
		const carica = page.getByRole('button', {name: /Clicca per caricare/});
		await vai('dati', carica);
		await foto('dati', 'tocco', carica);
		await page.locator('input[type=file]').setInputFiles(logo); await calma(page, 500);
		await foto('dati', 'vista', page.locator('img.object-cover').first());
	}
	// indirizzo: poche lettere, l'elenco dei suggerimenti, un tocco sul primo e i campi si compilano da soli
	const cerca = page.getByRole('combobox', {name: /indirizzo/i}).or(page.getByPlaceholder(/Cerca il tuo indirizzo/)).first();
	await vai('dati', cerca);
	await foto('dati', 'tocco', cerca);
	await cerca.click();
	for (const pezzo of D.cerca) {
		await cerca.pressSequentially(pezzo);
		await page.waitForTimeout(40);
		await foto('dati', 'scrive', cerca, page, 0.25);
	}
	const primo = page.getByRole('option').first();
	await primo.waitFor(); await calma(page, 500);
	const elenco = page.getByRole('listbox').locator('xpath=..');
	await foto('dati', 'vista', elenco, page, 0.9);
	await foto('dati', 'tocco', primo, page, 0.55);
	await primo.click();
	const campo = (nome) => page.getByLabel(nome, {exact: true});
	await campo('Via').waitFor(); await calma(page, 500);
	for (const [nome, atteso] of [['Via', D.via], ['Civico', D.civico], ['CAP', D.cap], ['Città', D.citta], ['Provincia', D.provincia]]) {
		const letto = await campo(nome).inputValue();
		if (letto !== atteso) throw new Error(`${nome}: «${letto}», atteso «${atteso}»`);
	}
	await foto('dati', 'vista', campo('Via').locator('xpath=../..'), page, 0.8);
	await scrivi('dati', page.locator('input[type=tel]').first(), D.telSalone, 1);
	await scrivi('dati', page.locator('#contact-email'), D.emailSalone, 1);
	await scrivi('dati', page.locator('#description'), D.descrizione, 2);
	await tocca('dati', continua(), {dopo: false});

	// ── 3 · orari
	await page.locator('#availability-preset').waitFor(); await calma(page);
	await foto('orari', 'vista');
	const lun = bottone('Lunedì');
	await vai('orari', lun);
	if ((await lun.getAttribute('aria-pressed')) === 'true') await tocca('orari', lun);
	await foto('orari', 'vista', page.getByRole('group', {name: /Giorni/}).first());
	await tocca('orari', continua(), {dopo: false});

	// ── 4 · servizi: due prezzi corretti
	await page.locator('input[id^="service-price-"]').first().waitFor(); await calma(page, 900);
	await foto('servizi', 'vista');
	const prezzi = page.locator('input[id^="service-price-"]');
	for (const [i, valore] of [[0, '38'], [1, '55']]) {
		if ((await prezzi.count()) > i) await scrivi('servizi', prezzi.nth(i), valore, 2);
	}
	await tocca('servizi', continua(), {dopo: false});

	// ── 5 · squadra
	await page.locator('input[id^="staff-name-"]').first().waitFor(); await calma(page);
	await foto('staff', 'vista', page.locator('input[id^="staff-name-"]').first());
	await tocca('staff', page.getByRole('button', {name: 'Aggiungi operatore'}));
	await scrivi('staff', page.locator('input[id^="staff-name-"]').nth(1), D.collega, 5);
	await foto('staff', 'vista', page.locator('section[aria-label="' + D.collega + '"]'));

	// ── termini e pubblicazione
	const spunta = page.locator('#terms');
	await tocca('lancio', spunta, {mira: 700});
	const apri = bottone('Apri le prenotazioni');
	await foto('lancio', 'tocco', apri);
	await apri.click();
	const dash = page.getByRole('link', {name: /Vai alla dashboard/});
	await dash.waitFor({timeout: 90000}); await calma(page, 2000);
	fs.writeFileSync(path.resolve(QUI, '../../.scratch/sessione.json'), JSON.stringify(await ctx.storageState()));

	// ── successo → dashboard
	await page.locator('input[readonly]').evaluate((i) => { i.value = i.value.replace(location.origin, 'https://beaflow.it'); });
	await foto('successo', 'vista');
	if (!PROVA) {
	await vai('successo', dash, 720);
	await foto('successo', 'tocco', dash);
	if (!SENZA_DASHBOARD) {   // il quadro «tocco» qui sopra serve comunque a pagina.mjs per il riquadro
		await dash.click();
		await page.waitForURL('**:3000/**', {timeout: 180000}); await calma(page, 6000);
		await dashboard();
		console.log('url finale', page.url());
	}
	}
	}
} catch (e) {
	await page.screenshot({path: path.resolve(QUI, '../../.scratch/errore.png')}).catch(() => {});
	console.error('FERMO a', page.url(), '\n', e.message.slice(0, 1500));
	process.exitCode = 1;
} finally {
	fs.mkdirSync(path.resolve(QUI, '../src'), {recursive: true});
	fs.writeFileSync(JSON_RIPRESE, JSON.stringify({viewport: VIEWPORT, quadri}, null, 1));
	console.log(`${quadri.length} schermate; scene: ${[...new Set(quadri.map((q) => q.scena))].join(', ')}`);
	await browser.close();
}
