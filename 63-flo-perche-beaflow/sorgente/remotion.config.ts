import fs from 'node:fs';
import {Config} from '@remotion/cli/config';

Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(95);
Config.setConcurrency(4);   // la macchina è condivisa
Config.setOverwriteOutput(true);
// browser già scaricato da Playwright, se c'è (altrimenti Remotion scarica il suo)
const cache = `${process.env.HOME}/.cache/ms-playwright`;
const guscio = fs.existsSync(cache) ? fs.readdirSync(cache).filter((d) => d.startsWith('chromium_headless_shell-')).sort().at(-1) : undefined;
const eseguibile = process.env.CHROME ?? (guscio && `${cache}/${guscio}/chrome-headless-shell-linux64/chrome-headless-shell`);
if (eseguibile && fs.existsSync(eseguibile)) Config.setBrowserExecutable(eseguibile);
