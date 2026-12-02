// Sposta l'orologio del processo (solo per la ripresa della dashboard di un giorno di apertura): FINTO_OGGI=<data ISO>.
const Vera = Date;
const scarto = new Vera(process.env.FINTO_OGGI).getTime() - Vera.now();
global.Date = class extends Vera {
	constructor(...a) { if (a.length) super(...a); else super(Vera.now() + scarto); }
	static now() { return Vera.now() + scarto; }
};
