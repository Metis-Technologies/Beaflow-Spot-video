// Render:  node rendi.mjs   ->  muto.mp4 (poi «suono.py mix») e la copertina in ../export/.
// La copertina è il fotogramma dell'hook con Flo e tutta la scritta (sui reel è la prima cosa che si vede).
import {execFileSync} from 'node:child_process';
import tempi from './src/tempi.json' with {type: 'json'};

const remotion = (...a) => execFileSync('npx', ['remotion', ...a], {stdio: 'inherit', cwd: import.meta.dirname});
await import('./prepara.mjs');
remotion('render', 'src/index.tsx', 'orizzontale', 'muto.mp4', '--muted', '--crf=16');
let frame = Math.round((tempi.scene[0].battuta2 + 0.9) * tempi.fps);
while ((frame + 40) % 103 < 4 || tempi.bocca[frame] < 1) frame++;   // occhi aperti (stessa regola di Video.tsx) e mentre parla
remotion('still', 'src/index.tsx', 'orizzontale', '../export/copertina_tablet-orizzontale.png', `--frame=${frame}`);
