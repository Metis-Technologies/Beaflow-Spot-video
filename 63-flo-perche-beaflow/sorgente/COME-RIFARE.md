# Rifare il video 63

Un solo montaggio (tablet orizzontale). Frasi e fumetti in `copione.json`; durate e schermate di ogni scena in cima a
`suono.py` (`DURATA`, `SCHERMATE`); inquadrature, posizioni di Flo e schermata Home in `src/Video.tsx`.

Servono: Node, ffmpeg, Python con numpy, soundfile e pillow (`bash strumenti/prepara.sh`, o un venv).

## Solo montaggio

```bash
cd sorgente && npm install
node riprese/voci.mjs [id…]         # solo se cambia una frase (Higgsfield, ~0,35 crediti a frase)
python3 suono.py tempi              # src/tempi.json (tempi, labiale) e testi.md
node fotogrammi.mjs orizzontale 0.3 5 12     # fotogrammi di prova in ../.scratch/prova/
node rendi.mjs                      # muto.mp4 e copertina
python3 suono.py mix                # export/…mp4; per una nuova versione alzare VERSIONE
```

Per provare un altro hook: riga `hook` di `copione.json` (voce e `battute`), `node riprese/voci.mjs hook`, poi come sopra.
La seconda battuta parte alla prima pausa della voce dopo 0,6 s.

## Rifare le riprese (le schermate sono in public/riprese/, non servono per rimontare)

Database `beaflow_video` su `beaflow_postgres`, con il salone Flo Parrucchieri registrato (lo crea il video 62) e la
conferma automatica accesa (Configurazione → Prenotazioni): senza, la prenotazione online nasce «in attesa» e il
promemoria non parte. **I giri `notte` e `riempi` creano appuntamenti nuovi**: per ripeterli vanno prima tolti quelli del
2 dicembre 2026, oppure si spostano le date in `riprese.mjs`.

Ognuno in un suo terminale: `bash riprese/avvia.sh servizi|server|webapp|dashboard`, un dev server alla volta.

```bash
# 1. API con FINTO_OGGI=2026-12-01T23:40:00+01:00, webapp
node riprese/riprese.mjs notte
node riprese/riprese.mjs riempi
# 2. API riavviata con FINTO_OGGI=2026-12-02T08:59:00+01:00: alle 09:00 il job manda i promemoria (circa un minuto)
node riprese/riprese.mjs mail
# 3. dashboard (webapp spenta)
node riprese/riprese.mjs agenda     # fa anche la schermata Oggi
```

Poi `git -C ~/work/beaflow checkout -- apps/dashboard/AGENTS.md`.

Le schermate `reg-*.jpg` della scena «gratis» sono copie di quelle del video 62
(`62-…/sorgente/public/riprese-orizzontale/`, stesso numero). `public/icona.png` è
`beaflow/apps/dashboard/public/icons/icon-512.png`.
