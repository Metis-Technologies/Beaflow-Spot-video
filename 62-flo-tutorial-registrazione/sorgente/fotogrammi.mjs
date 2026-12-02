// Fotogrammi di prova senza render completo:  node fotogrammi.mjs <verticale|orizzontale> 1.5 5.2 …  (secondi) -> ../.scratch/prova/<forma>-<t>.png
import path from 'node:path';
import fs from 'node:fs';
import {bundle} from '@remotion/bundler';
import {openBrowser, renderStill, selectComposition} from '@remotion/renderer';

const QUI = import.meta.dirname;
const OUT = path.resolve(QUI, '../.scratch/prova');
fs.mkdirSync(OUT, {recursive: true});
const cache = `${process.env.HOME}/.cache/ms-playwright`;
const guscio = fs.readdirSync(cache).filter((d) => d.startsWith('chromium_headless_shell-')).sort().at(-1);
const browserExecutable = process.env.CHROME ?? `${cache}/${guscio}/chrome-headless-shell-linux64/chrome-headless-shell`;

const serveUrl = await bundle({entryPoint: path.join(QUI, 'src/index.tsx')});
const puppeteerInstance = await openBrowser('chrome', {browserExecutable});
const [forma, ...secondi] = process.argv.slice(2);
const composition = await selectComposition({serveUrl, id: forma, puppeteerInstance});
for (const s of secondi.map(Number)) {
	await renderStill({serveUrl, composition, puppeteerInstance, frame: Math.min(composition.durationInFrames - 1, Math.round(s * composition.fps)), output: path.join(OUT, `${forma}-${s.toFixed(2).padStart(5, '0')}.png`)});
	console.log('ok', s);
}
await puppeteerInstance.close({silent: false});
fs.rmSync(serveUrl, {recursive: true, force: true});   // il pacchetto sta in /tmp (RAM)
