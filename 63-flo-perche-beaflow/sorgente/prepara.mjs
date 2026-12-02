// Copia in public/ il materiale comune (Flo, logo, font): non si tiene doppio nel repository.
import fs from 'node:fs';
import path from 'node:path';

const QUI = import.meta.dirname;
const REPO = path.resolve(QUI, '../..');
const copia = (da, a) => { fs.mkdirSync(path.dirname(path.join(QUI, 'public', a)), {recursive: true}); fs.copyFileSync(path.join(REPO, da), path.join(QUI, 'public', a)); };
for (const f of ['braccio-saluto-mano.png', 'braccio-saluto-spalla.png', 'testa.png', 'corpo.png', 'braccio-libero.png', 'braccio-punta.png', 'flo.json']) copia(`comune/personaggi/flo/${f}`, `flo/${f}`);
copia('comune/logo/logo-positivo.svg', 'logo.svg');
for (const f of ['fraunces.woff2', 'inter.woff2']) copia(`51-prova-personaggio-20s/sorgente/assets/${f}`, `fonts/${f}`);
console.log('public/ pronta');
