// Genera le frasi mancanti con Higgsfield (Eleven v4, voce Harrison della serie) in ../../audio/<id>.mp3.
//   node voci.mjs [id…]      senza argomenti: solo le clip che non esistono; con id: rigenera quelle
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import fs from 'node:fs';
import path from 'node:path';

const run = promisify(execFile);
const QUI = import.meta.dirname;
const AUDIO = path.resolve(QUI, '../../audio');
const copione = JSON.parse(fs.readFileSync(path.resolve(QUI, '../copione.json'), 'utf8'));
// anche le frasi delle varianti: la clip si chiama «audio», se c'è, altrimenti come la scena
const scene = [...copione.scene, ...Object.values(copione.varianti ?? {}).flatMap((v) => v.scene ?? [])].map((s) => ({...s, id: s.audio ?? s.id}));
const chieste = process.argv.slice(2);

async function genera({id, voce}) {
	const dialogue = JSON.stringify([{text: voce, voice_type: 'preset', voice_id: '573e5163-59b3-4926-aab1-951ef2985f81'}]);
	const p = run('higgsfield', ['generate', 'create', 'elevenlabs_v4', '--dialogue', dialogue, '--wait', '--json'], {maxBuffer: 1e7, timeout: 180000});
	p.child.stdin.end();   // senza, la CLI aspetta il prompt da stdin e resta appesa
	const {stdout} = await p;
	const url = [JSON.parse(stdout)].flat()[0]?.result_url;   // non il primo .mp3: quello è l'anteprima della voce
	if (!url) throw new Error(`${id}: nessun mp3 nella risposta ${stdout.slice(0, 400)}`);
	const r = await fetch(url);
	if (!r.ok) throw new Error(`${id}: download ${r.status}`);
	fs.writeFileSync(path.join(AUDIO, `${id}.mp3`), Buffer.from(await r.arrayBuffer()));
	console.log('ok', id);
}

fs.mkdirSync(AUDIO, {recursive: true});
const da = scene.filter((s) => (chieste.length ? chieste.includes(s.id) : !fs.existsSync(path.join(AUDIO, `${s.id}.mp3`))));
for (let i = 0; i < da.length; i += 4) await Promise.all(da.slice(i, i + 4).map(genera));   // al massimo 4 alla volta
