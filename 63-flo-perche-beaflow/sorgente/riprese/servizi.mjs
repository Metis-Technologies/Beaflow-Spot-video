// Servizi finti per le riprese: SMTP locale (salva le mail in --mail) e proxy Redis che usa il db 7.
//   node servizi.mjs <cartella mail>     porte: SMTP 1030, Redis 6390 -> 127.0.0.1:6389 (beaflow_redis)
import net from 'node:net';
import fs from 'node:fs';
import path from 'node:path';

const MAIL = path.resolve(process.argv[2] ?? 'mail');
fs.mkdirSync(MAIL, {recursive: true});
let n = 0;

net.createServer((s) => {
	let buf = '', data = null;
	s.on('error', () => {});
	s.write('220 finto\r\n');
	s.on('data', (chunk) => {
		buf += chunk.toString('utf8');
		for (let i; (i = buf.indexOf('\r\n')) >= 0; ) {
			const line = buf.slice(0, i);
			buf = buf.slice(i + 2);
			if (data) {
				if (line === '.') {
					fs.writeFileSync(path.join(MAIL, `${Date.now()}-${++n}.eml`), data.join('\r\n'));
					data = null;
					s.write('250 ok\r\n');
				} else data.push(line.replace(/^\.\./, '.'));
			} else if (/^DATA/i.test(line)) { data = []; s.write('354 vai\r\n'); }
			else if (/^QUIT/i.test(line)) s.end('221 ciao\r\n');
			else s.write('250 ok\r\n');
		}
	});
}).listen(1030, '127.0.0.1');

net.createServer((client) => {
	const redis = net.connect(6389, '127.0.0.1');
	let ok = false;
	client.on('error', () => redis.destroy());
	redis.on('error', () => client.destroy());
	redis.write('*2\r\n$6\r\nSELECT\r\n$1\r\n7\r\n');
	redis.once('data', (d) => {
		const rest = d.subarray(d.indexOf('\n') + 1);   // toglie il +OK del SELECT
		if (rest.length) client.write(rest);
		ok = true;
		redis.pipe(client);
		client.pipe(redis);
	});
	client.on('close', () => redis.end());
}).listen(6390, '127.0.0.1');

console.log('servizi pronti: SMTP 1030, Redis 6390 (db 7), mail in', MAIL);
