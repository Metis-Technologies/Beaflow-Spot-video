// Render dei video e delle copertine:  node rendi.mjs verticale orizzontale verticale-pagina orizzontale-pagina
// (senza argomenti: tutti). Scrive muto-<id>.mp4 (poi «suono.py mix») e la copertina in ../export/.
import {execFileSync} from 'node:child_process';

const tutti = ['verticale', 'orizzontale', 'verticale-pagina', 'orizzontale-pagina'];
const remotion = (...a) => execFileSync('npx', ['remotion', ...a], {stdio: 'inherit', cwd: import.meta.dirname});
await import('./prepara.mjs');
for (const id of process.argv.length > 2 ? process.argv.slice(2) : tutti) {
	remotion('render', 'src/index.tsx', id, `muto-${id}.mp4`, '--muted', '--crf=16');
	const [forma, variante] = id.split('-');
	remotion('still', 'src/index.tsx', `copertina-${id}`, `../export/copertina_tablet-${forma}${variante ? '_pagina-salone' : ''}.png`);
}
