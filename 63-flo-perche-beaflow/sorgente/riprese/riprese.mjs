// Riprese del video 63 dal salone dimostrativo «Flo Parrucchieri» (database beaflow_video), tablet orizzontale.
//   node riprese.mjs notte      webapp, API a martedì 23:40: una cliente prenota mercoledì alle 10:30
//   node riprese.mjs riempi     API: gli appuntamenti di mercoledì inseriti dal titolare
//   node riprese.mjs mail       il promemoria arrivato al finto SMTP, aperto
//   node riprese.mjs agenda     dashboard, mercoledì mattina: agenda del giorno e pagina Oggi
// Scrive ../public/riprese/<scena>-N.jpg e ../src/riprese.json: {viewport, quadri: [{scena, img, tipo, box}]},
// box in px CSS del tablet. Ogni giro rifà solo le sue scene.
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';

const QUI = import.meta.dirname;
const REPO = process.env.BEAFLOW ?? `${process.env.HOME}/work/beaflow`;
const {chromium} = createRequire(`${REPO}/package.json`)('playwright');
const OUT = path.resolve(QUI, '../public/riprese');
const JSON_RIPRESE = path.resolve(QUI, '../src/riprese.json');
const SCRATCH = path.resolve(QUI, '../../.scratch');
const VIEWPORT = {width: 1180, height: 820};
const WEB = 'http://localhost:3001', DASH = 'http://localhost:3000', API = 'http://localhost:8090/api';
const TITOLARE = {email: 'flo.marchetti@beaflow.it', password: 'Forbici-Doro-2026!'};
const CLIENTE = {name: 'Chiara', surname: 'Rinaldi', email: 'chiara.rinaldi@posta-demo.it', phone: '333 412 7789'};

const sql = (q) => execFileSync('docker', ['exec', 'beaflow_postgres', 'psql', '-U', 'stylelist', '-d', 'beaflow_video', '-Atc', q], {encoding: 'utf8'}).trim();
const [SEDE, SLUG] = sql(`select id, slug from "BusinessLocation" limit 1`).split('|');

fs.mkdirSync(OUT, {recursive: true});
const salvati = fs.existsSync(JSON_RIPRESE) ? JSON.parse(fs.readFileSync(JSON_RIPRESE, 'utf8')).quadri : [];
const quadri = [], conta = {};

// ── gli stessi aiuti del 62 ──
let browser;
async function apri(ora, storageState) {
	const cache = `${process.env.HOME}/.cache/ms-playwright`;
	const CHROME = process.env.CHROME ?? fs.readdirSync(cache).filter((d) => d.startsWith('chromium-')).sort().map((d) => `${cache}/${d}/chrome-linux64/chrome`).at(-1);
	browser ??= await chromium.launch({executablePath: CHROME, args: ['--font-render-hinting=none']});
	const ctx = await browser.newContext({viewport: VIEWPORT, deviceScaleFactor: 2, hasTouch: true, locale: 'it-IT', timezoneId: 'Europe/Rome', colorScheme: 'light', reducedMotion: 'reduce', storageState});
	if (ora) await ctx.clock.install({time: new Date(ora)});
	await ctx.addInitScript(() => {
		const css = 'nextjs-portal{display:none!important} *{scroll-behavior:auto!important} ::-webkit-scrollbar{display:none}';
		document.addEventListener('DOMContentLoaded', () => { document.head.appendChild(document.createElement('style')).textContent = css; });
	});
	const page = await ctx.newPage();
	page.setDefaultTimeout(60000);
	return page;
}
async function calma(p, ms = 700) {
	await p.waitForLoadState('networkidle', {timeout: 20000}).catch(() => {});
	await p.evaluate(async () => {
		await document.fonts.ready;
		const dentro = [...document.images].filter((i) => { const r = i.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; });
		await Promise.all(dentro.map((i) => i.complete ? null : new Promise((ok) => { i.onload = i.onerror = ok; setTimeout(ok, 8000); })));
	});
	await p.waitForTimeout(ms);
}
async function riquadro(loc) {
	if (!loc || !(await loc.count())) return null;
	const b = await loc.boundingBox();
	return b && [b.x, b.y, b.width, b.height].map(Math.round);
}
async function foto(p, scena, tipo, loc = null) {
	const img = `${scena}-${(conta[scena] = (conta[scena] ?? 0) + 1)}.jpg`;
	const box = await riquadro(loc);
	await p.screenshot({path: path.join(OUT, img), type: 'jpeg', quality: 92});
	quadri.push({scena, img, tipo, box});
	console.log(img, tipo, JSON.stringify(box));
}
// porta l'elemento al centro dello schermo (senza fotogrammi di scorrimento: qui servono poche schermate)
const vai = async (p, loc) => { await loc.evaluate((el) => el.scrollIntoView({block: 'center'})); await p.waitForTimeout(400); };
async function tocca(p, scena, loc, {centra = true} = {}) {
	if (centra) await vai(p, loc);
	await foto(p, scena, 'tocco', loc);
	await loc.click();
	await calma(p);
}
const scrivi = async (p, campo, testo) => { await p.locator(`input[name=${campo}]`).fill(testo); };

// ── API come titolare ──
async function accedi() {
	const r = await fetch(`${API}/auth/login`, {method: 'POST', headers: {'content-type': 'application/json', origin: DASH}, body: JSON.stringify(TITOLARE)});
	if (!r.ok) throw new Error(`login ${r.status}`);
	const cookie = r.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
	return async (metodo, url, corpo) => {
		const x = await fetch(API + url, {method: metodo, headers: {'content-type': 'application/json', origin: DASH, cookie, 'x-business-location-id': SEDE}, body: corpo && JSON.stringify(corpo)});
		const t = await x.text();
		if (!x.ok) throw new Error(`${metodo} ${url}: ${x.status} ${t.slice(0, 600)}`);
		return JSON.parse(t);
	};
}

// ── la mail del promemoria, presa dal finto SMTP ──
function promemoria() {
	const dir = path.join(SCRATCH, 'mail');
	const dec = (t, x) => t.toUpperCase() === 'B' ? Buffer.from(x, 'base64').toString('utf8') : Buffer.from(x.replace(/_/g, ' ').replace(/=([0-9A-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16))), 'latin1').toString('utf8');
	for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.eml')).sort().reverse()) {
		const grezza = fs.readFileSync(path.join(dir, f), 'utf8');
		if (!grezza.match(/^To: .*$/m)?.[0].includes(CLIENTE.email)) continue;
		const sog = grezza.match(/^Subject: (.*(?:\r\n[ \t].*)*)/m)?.[1] ?? '';
		const oggetto = sog.replace(/\r\n[ \t]+/g, ' ').replace(/(\?=)\s+(?==\?)/g, '$1').replace(/=\?UTF-8\?([BQ])\?(.*?)\?=/gi, (_, t, x) => dec(t, x));
		if (!/promemoria|ricord/i.test(oggetto)) continue;
		const parte = grezza.split(/\r\n--[^\r\n]+/).find((p) => /content-type:\s*text\/html/i.test(p)) ?? grezza;
		const taglio = parte.indexOf('\r\n\r\n');
		let corpo = parte.slice(taglio + 4);
		const testa = parte.slice(0, taglio);
		if (/quoted-printable/i.test(testa)) corpo = Buffer.from(corpo.replace(/=\r\n/g, '').replace(/=([0-9A-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16))), 'latin1').toString('utf8');
		else if (/base64/i.test(testa)) corpo = Buffer.from(corpo, 'base64').toString('utf8');
		return {corpo, oggetto};
	}
	return null;
}

const GIRI = {
	async notte() {
		const p = await apri('2026-12-01T23:40:00+01:00');
		await p.goto(`${WEB}/it/business/${SLUG}`, {timeout: 180000}); await calma(p, 3000);
		const rifiuta = p.getByRole('button', {name: 'Rifiuta', exact: true});
		if (await rifiuta.isVisible().catch(() => false)) await rifiuta.click();
		await p.getByRole('button', {name: /Scegli i servizi/}).last().click(); await calma(p, 2500);
		await tocca(p, 'notte', p.getByRole('button', {name: 'Aggiungi Taglio e piega'}), {centra: false});
		await p.getByRole('button', {name: 'Scegli il professionista'}).click(); await calma(p);
		await p.getByText('Flo Marchetti').first().click();
		await p.getByRole('button', {name: 'Scegli data e ora'}).click(); await calma(p, 2500);
		await p.getByRole('button', {name: /Primo giorno libero/}).click(); await calma(p, 2500);
		const ora = p.getByRole('button', {name: '10:30', exact: true});
		await vai(p, ora);
		await foto(p, 'notte', 'tocco', ora);
		await ora.click(); await calma(p);
		await p.getByRole('button', {name: 'Inserisci i tuoi dati'}).click(); await calma(p, 2000);
		for (const [campo, testo] of Object.entries(CLIENTE)) await scrivi(p, campo, testo);
		await p.getByRole('button', {name: 'Vai al riepilogo'}).click(); await calma(p, 2000);
		await tocca(p, 'notte', p.getByRole('button', {name: 'Conferma prenotazione'}));
		await calma(p, 5000);
		await p.evaluate(() => scrollTo(0, 0)); await calma(p, 800);
		await foto(p, 'notte', 'vista', p.locator('main h1, h1').first());
	},

	async riempi() {
		const api = await accedi();
		const staff = sql(`select name, id from "Staff"`).split('\n').map((r) => r.split('|'));
		const di = Object.fromEntries(staff.map(([n, id]) => [n.split(' ')[0], id]));
		const servizi = Object.fromEntries(sql(`select title, id from "Services"`).split('\n').map((r) => r.split('|')));
		// Flo ha già alle 10:30 la prenotazione della notte (un'ora)
		const giornata = [
			['Flo', '09:00', 'Taglio donna', 'Martina Colombo'],
			['Giulia', '09:00', 'Colore radici', 'Elena Greco'],
			['Giulia', '10:30', 'Shampoo e piega', 'Sara Fontana'],
			['Flo', '11:45', 'Taglio uomo', 'Davide Moretti'],
			['Giulia', '11:30', 'Taglio e piega', 'Francesca Villa'],
			['Flo', '12:30', 'Colore radici', 'Alessia Conti'],
			['Giulia', '13:00', 'Taglio donna', 'Giorgia Serra'],
			['Flo', '14:15', 'Shampoo e piega', 'Valentina Riva'],
			['Giulia', '14:15', 'Taglio uomo', 'Luca Ferrara'],
			['Giulia', '15:00', 'Colore radici', 'Ilaria Neri'],
			['Flo', '15:30', 'Taglio e piega', 'Paola Brambilla'],
		];
		for (const [chi, ora, servizio, cliente] of giornata) {
			const email = `${cliente.toLowerCase().replace(' ', '.')}@posta-demo.it`;
			await api('POST', '/reservations', {date_start: `2026-12-02T${ora}:00.000`, customer_name: cliente, customer_email: email, services: [{service_id: servizi[servizio], quantity: 1}], staff_id: di[chi]});
			console.log('ok', chi, ora, servizio, cliente);
		}
	},

	async mail() {
		const m = promemoria();
		if (!m) throw new Error('promemoria non ancora arrivato');
		console.log('oggetto:', m.oggetto);
		const p = await apri();
		await p.setContent(`<!doctype html><meta charset="utf-8"><style>body{margin:0;font-family:Inter,system-ui,sans-serif;background:#fff;color:#1b1c19}
		header{padding:28px 32px 20px;border-bottom:1px solid #e6e1d8}small{color:#6b675f;font-size:15px}h1{font-size:25px;margin:14px 0 8px}iframe{border:0;width:100%;height:${VIEWPORT.height - 170}px}</style>
		<header><small>‹ Posta in arrivo</small><h1></h1><small>Beaflow · a ${CLIENTE.email} · adesso</small></header><iframe></iframe>`);
		await p.evaluate(({corpo, oggetto}) => { document.querySelector('h1').textContent = oggetto; document.querySelector('iframe').srcdoc = corpo; }, m);
		await calma(p, 2000);
		await foto(p, 'mail', 'vista', p.locator('h1'));
	},

	async agenda() {
		const p = await apri('2026-12-02T08:45:00+01:00');
		await p.goto(`${DASH}/it/login`, {timeout: 180000}); await calma(p, 5000);
		await p.locator('input[type=email]').first().fill(TITOLARE.email);
		await p.locator('input[type=password]').first().fill(TITOLARE.password);
		await p.locator('button[type=submit]').first().click();
		await p.waitForURL('**/dashboard**', {timeout: 180000}); await calma(p, 12000);
		const chiudi = p.getByRole('button', {name: /^(Salta|Chiudi|Non ora|Più tardi|Ho capito|Rifiuta)/}).first();
		if (await chiudi.isVisible().catch(() => false)) { await chiudi.click(); await calma(p); }
		await foto(p, 'oggi', 'vista');
		await p.goto(`${DASH}/it/dashboard/reservations`, {timeout: 180000}); await calma(p, 12000);
		await p.keyboard.press('Escape'); await calma(p);   // la finestra del piano Pro (moduli a pagamento): non si mostra
		await p.getByText('Calendario', {exact: true}).click(); await calma(p, 6000);
		await p.keyboard.press('Escape'); await calma(p);
		console.log(await p.locator('main button:visible').evaluateAll((b) => b.map((x) => x.innerText.replace(/\s+/g, ' ') || x.ariaLabel).join(' | ')));
		await p.locator('main button:visible').filter({hasText: /^\s*Tutti\s*$/}).click(); await calma(p, 5000);
		// la griglia in alto nello schermo: titolo del giorno e operatori, poi le ore
		const giorno = p.getByRole('button', {name: 'Giorno', exact: true});
		await giorno.evaluate((el) => el.scrollIntoView({block: 'start'})); await p.waitForTimeout(600);
		// il riquadro è tutta la scheda dell'appuntamento: dal nome si sale fino al blocco con lo stato
		const notte = p.getByText(/Chiara/).filter({visible: true}).first().locator('xpath=ancestor-or-self::*[@role="button" or self::button][1]');
		await foto(p, 'agenda', 'vista', notte);
		await p.context().storageState({path: path.join(SCRATCH, 'sessione.json')});
	},
};

const giro = process.argv[2];
if (!GIRI[giro]) throw new Error(`uso: node riprese.mjs ${Object.keys(GIRI).join('|')}`);
try {
	await GIRI[giro]();
} catch (e) {
	await browser?.contexts().at(-1)?.pages().at(-1)?.screenshot({path: path.join(SCRATCH, 'errore.png')}).catch(() => {});
	console.error('FERMO:', e.message.slice(0, 1500));
	process.exitCode = 1;
} finally {
	const rifatte = new Set(quadri.map((q) => q.scena));
	if (rifatte.size) fs.writeFileSync(JSON_RIPRESE, JSON.stringify({viewport: VIEWPORT, quadri: [...salvati.filter((q) => !rifatte.has(q.scena)), ...quadri]}, null, 1));
	await browser?.close();
}
