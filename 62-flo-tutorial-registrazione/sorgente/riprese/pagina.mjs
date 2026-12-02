// Variante del finale: da «Sei online» si tocca «Vedi la tua pagina» e si guarda la pagina pubblica del salone.
//   node pagina.mjs [--orizzontale] [--esplora]     (webapp, API e servizi accesi; il salone deve essere nel database)
// Riusa le riprese del giro completo fino a «Sei online» e scrive src/riprese-pagina[-orizzontale].json,
// con le schermate nuove (p0001.jpg…) nella stessa cartella public/riprese[-orizzontale].
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';

const QUI = import.meta.dirname;
const REPO = process.env.BEAFLOW ?? `${process.env.HOME}/work/beaflow`;
const {chromium} = createRequire(`${REPO}/package.json`)('playwright');
const ORIZZONTALE = process.argv.includes('--orizzontale');
const SUFFISSO = ORIZZONTALE ? '-orizzontale' : '';
const OUT = path.resolve(QUI, `../public/riprese${SUFFISSO}`);
const VIEWPORT = ORIZZONTALE ? {width: 1180, height: 820} : {width: 820, height: 1180};
const WEB = 'http://localhost:3001';

const sql = (q) => execFileSync('docker', ['exec', 'beaflow_postgres', 'psql', '-U', 'stylelist', '-d', 'beaflow_video', '-Atc', q], {encoding: 'utf8'}).trim();
// il titolare del salone iscritto dall'ultimo giro completo, e l'indirizzo pubblico del salone
const [email, slug] = sql(`select u.email, coalesce(bl.slug, t.slug) from "UserTenant" ut join "User" u on u.id=ut.user_id join "Tenant" t on t.id=ut.tenant_id join "BusinessLocation" bl on bl.tenant_id=t.id where u.email like 'flo%' limit 1`).split('|');

const cache = `${process.env.HOME}/.cache/ms-playwright`;
const CHROME = process.env.CHROME ?? fs.readdirSync(cache).filter((d) => d.startsWith('chromium-')).sort().map((d) => `${cache}/${d}/chrome-linux64/chrome`).at(-1);
const browser = await chromium.launch({executablePath: CHROME, args: ['--font-render-hinting=none']});
const ctx = await browser.newContext({viewport: VIEWPORT, deviceScaleFactor: 2, hasTouch: true, locale: 'it-IT', timezoneId: 'Europe/Rome', colorScheme: 'light', reducedMotion: 'reduce'});
await ctx.clock.install({time: new Date('2026-12-01T10:20:00+01:00')});   // martedì mattina, come l'API (FINTO_OGGI)
await ctx.addInitScript(() => {
	const css = 'nextjs-portal{display:none!important} *{scroll-behavior:auto!important} ::-webkit-scrollbar{display:none}';
	document.addEventListener('DOMContentLoaded', () => { document.head.appendChild(document.createElement('style')).textContent = css; });
});
const page = await ctx.newPage();
page.setDefaultTimeout(60000);

async function calma(ms = 800) {
	await page.waitForLoadState('networkidle', {timeout: 20000}).catch(() => {});
	await page.evaluate(async () => {
		await document.fonts.ready;
		await Promise.all([...document.images].map((i) => i.complete ? null : new Promise((ok) => { i.onload = i.onerror = ok; setTimeout(ok, 8000); })));
	});
	await page.waitForTimeout(ms);
}

try {
	await page.goto(`${WEB}/it/login`, {timeout: 180000}); await calma(1500);
	const rifiuta = page.getByRole('button', {name: 'Rifiuta', exact: true});
	if (await rifiuta.isVisible().catch(() => false)) await rifiuta.click();
	await page.locator('input[type=email], input[name=email]').first().fill(email);
	await page.locator('input[type=password]').first().fill('Forbici-Doro-2026!');
	await page.locator('form button[type=submit]').first().click();
	await page.waitForURL((u) => !u.pathname.includes('/login'), {timeout: 90000}); await calma(1000);

	await page.goto(`${WEB}/it/business/${slug}`, {timeout: 180000}); await calma(2500);
	// le immagini sotto la piega si caricano solo passandoci: un giro fino in fondo e ritorno
	const alta = await page.evaluate(async () => {
		for (let y = 0; y < document.scrollingElement.scrollHeight; y += 400) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); }
		scrollTo(0, 0); return document.scrollingElement.scrollHeight;
	});
	await calma(1500);

	if (process.argv.includes('--esplora')) {
		await page.screenshot({path: path.resolve(QUI, `../../.scratch/pagina${SUFFISSO}.png`), fullPage: true, scale: 'css'});
		console.log(page.url(), 'altezza', alta);
		console.log((await page.locator('main h1, main h2, main h3, main button, main a').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return `${e.tagName} ${Math.round(r.x)},${Math.round(r.y + scrollY)} ${Math.round(r.width)}x${Math.round(r.height)} ${e.innerText.replace(/\s+/g, ' ').slice(0, 50)}`; }))).join('\n'));
	} else {
		await riprendi();
	}
} catch (e) {
	await page.screenshot({path: path.resolve(QUI, '../../.scratch/errore.png')}).catch(() => {});
	console.error('FERMO a', page.url(), '\n', e.message.slice(0, 1500));
	process.exitCode = 1;
} finally {
	await browser.close();
}

async function riprendi() {
	const base = JSON.parse(fs.readFileSync(path.resolve(QUI, `../src/riprese${SUFFISSO}.json`), 'utf8'));
	const vista = base.quadri.find((q) => q.scena === 'successo' && q.tipo === 'vista');
	const [x, y, w, h] = base.quadri.find((q) => q.scena === 'successo' && q.tipo === 'tocco').box;
	const vedi = [x, y + h + 16, w, h];   // «Vedi la tua pagina» sta sotto «Vai alla dashboard» (grid gap-4)
	const quadri = [
		...base.quadri.filter((q) => !['successo', 'dashboard'].includes(q.scena)),
		vista, {scena: 'successo', img: vista.img, tipo: 'tocco', box: vedi, col: [x, w]},
	];
	let n = 0;
	const foto = async (tipo, loc, inquadra) => {
		const img = `p${String(++n).padStart(4, '0')}.jpg`;
		let box = null;
		if (loc && (await loc.count()) > 0) {
			const b = await loc.boundingBox();
			if (b && b.y < VIEWPORT.height && b.y + b.height > 0) box = [b.x, b.y, b.width, b.height].map(Math.round);
		}
		await page.screenshot({path: path.join(OUT, img), type: 'jpeg', quality: 92});
		quadri.push({scena: 'pagina', img, tipo, box, col: null, ...(inquadra ? {inquadra} : {})});
	};
	// scorrimento lento: un fotogramma del video per ogni scatto
	const scorri = async (a, scatti = 34) => {
		const da = await page.evaluate(() => scrollY);
		for (let i = 1; i <= scatti; i++) {
			const k = i / scatti, e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
			await page.evaluate((v) => scrollTo(0, v), da + (a - da) * e);
			await page.waitForTimeout(40);
			await foto('lento', null);
		}
		await calma(500);
	};
	// dove si ferma lo scorrimento: il titolo della sezione a questa altezza dello schermo
	const fino = async (loc) => {
		const r = await loc.evaluate((el) => el.getBoundingClientRect().y + scrollY);
		return Math.max(0, Math.min(await page.evaluate(() => document.scrollingElement.scrollHeight - innerHeight), r - (ORIZZONTALE ? 110 : 480)));
	};
	// come il montaggio inquadra ogni tappa: [zoom, x, y del tablet, y del quadro video]. In verticale cambia poco
	// (la barra di prenotazione sta in basso); in orizzontale si stringe su nome e poi su orari e squadra.
	const TAPPE = ORIZZONTALE
		? [[1.9, 316, 265, 350], [1.09, 590, 410, 715], [1.75, 340, 330, 715]]
		: [[1.22, 410, 265, 345], [1.12, 410, 1150, 960], [1.22, 410, 1150, 1050]];   // la seconda tiene il pulsante sopra il fumetto
	const prenota = () => page.locator('main').getByRole('button', {name: /^(Scegli i servizi|Prenota)/}).filter({visible: true}).last();
	const titolo = (re) => page.locator('main').getByRole('heading', {name: re}).filter({visible: true}).first();

	await foto('indica', page.locator('main h1').first(), TAPPE[0]);
	const nome = quadri.at(-1);
	nome.scoperta = true;   // la prima tappa parte dal logo: lì il montaggio non copre fino alla riga vuota
	if (ORIZZONTALE) nome.box = [40, nome.box[1], 486, nome.box[3]];   // il riquadro stretto sul nome, non su tutta la colonna
	await scorri(await fino(titolo(/Servizi/i)));
	await foto('indica', prenota(), TAPPE[1]);
	await scorri(await fino(titolo(/Orari/i)));
	await foto('indica', titolo(/Orari/i), TAPPE[2]);
	fs.writeFileSync(path.resolve(QUI, `../src/riprese-pagina${SUFFISSO}.json`), JSON.stringify({viewport: base.viewport, quadri}, null, 1));
	console.log(`${n} schermate della pagina ${slug} · riquadri:`, quadri.filter((q) => q.tipo === 'indica').map((q) => JSON.stringify(q.box)).join(' '));
}
