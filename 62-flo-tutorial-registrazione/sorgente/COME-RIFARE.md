# Rifare il video 62

Quattro montaggi: tablet `verticale` e `orizzontale`, ognuno con finale sulla dashboard o sulla pagina pubblica del salone (`-pagina`).
Differenze di inquadratura in `FORME` (`src/Video.tsx`); frasi in `copione.json` (`varianti.pagina` per il secondo finale).

Servono: Node, ffmpeg, Python con numpy, soundfile e pillow (`bash strumenti/prepara.sh`, o un venv), il repo beaflow
(`~/work/beaflow`, o `BEAFLOW=<percorso>`) e il suo container Postgres/Redis acceso.

## Solo montaggio (testi, tempi, movimenti)

```bash
cd sorgente && npm install
node riprese/voci.mjs                       # solo se cambia una frase (Higgsfield, ~0,25 crediti; passare l'id o il nome «audio»)
python3 suono.py tempi                      # + «orizzontale» e/o «pagina»: tempi, labiale, righe vuote, testi.md
node rendi.mjs verticale-pagina             # muto-<id>.mp4 e copertina (senza argomenti: tutti e quattro)
python3 suono.py mix pagina                 # export/…mp4: voce, effetti, musica della serie (+ «orizzontale»)
node fotogrammi.mjs verticale 5 20 58       # fotogrammi di prova senza render
```

`suono.py` non sovrascrive le versioni: il numero è in `VERSIONE`; le precedenti si spostano in `export/archivio/`.

## Rifare le riprese (le schermate sono in public/riprese*/, non servono per rimontare)

Database logico `beaflow_video` su `beaflow_postgres` (porta 5452). Se manca:

```bash
docker exec beaflow_postgres psql -U stylelist -d stylelist_dev -c "CREATE DATABASE beaflow_video"
# in beaflow/apps/server, con DATABASE_URL che punta a beaflow_video:
npx prisma migrate deploy && npx tsx scripts/upsert-subscription-plans.ts && npx prisma generate
```

Se beaflow è andato avanti: `prisma migrate deploy` (su beaflow_video), `prisma generate` e `nest build`.

Poi, ognuno in un suo terminale: `bash riprese/avvia.sh servizi|server|webapp|dashboard`
(API su 8090, SMTP finto 1030, Redis db 7 via 6390; niente chiavi esterne). I file caricati (logo) finiscono in
`beaflow/apps/server/storage/media`, ignorato da git: l'API li serve solo da lì. L'API conviene avviarla con
`FINTO_OGGI=2026-12-01T10:15:00+01:00` (dist già compilata, orologio a un martedì mattina: salone aperto). Poi:

```bash
bash riprese/azzera.sh && node riprese/riprese.mjs                  # tablet verticale
bash riprese/azzera.sh && node riprese/riprese.mjs --orizzontale    # tablet orizzontale (altra email)
node riprese/pagina.mjs && node riprese/pagina.mjs --orizzontale    # finale «pagina»: dopo i giri sopra, senza azzerare
```

`--senza-dashboard` ferma il giro a «Sei online»: per il finale «pagina» basta la webapp (la dashboard non si avvia). Le
riprese orizzontali in `public/riprese-orizzontale/` sono fatte così: finiscono a «Sei online», quindi il montaggio
`orizzontale` (finale dashboard) non si rimonta più senza rifarle senza l'opzione (`src/tempi-orizzontale.json` punta a
schermate che non ci sono più).

L'indirizzo si sceglie dai suggerimenti: le risposte di `/geo/autocomplete` e `/geo/place` le finge `riprese.mjs`. Il passo
svelto della scena «dati» sta in `RITMO` e nel campo `dura` dei quadri.

`riprese.mjs` svuota la sua cartella: dopo averlo rilanciato va rifatto anche `pagina.mjs`.
`pagina.mjs --esplora` salva solo la pagina pubblica intera in `.scratch/`.
Per avere solo un salone col logo senza toccare le riprese: `bash riprese/azzera.sh && node riprese/riprese.mjs --prova-logo`.

`next dev` della dashboard riscrive `apps/dashboard/AGENTS.md` nel repo beaflow: dopo, `git checkout -- apps/dashboard/AGENTS.md`.

Per togliere il database: `docker exec beaflow_postgres psql -U stylelist -d stylelist_dev -c "DROP DATABASE beaflow_video"`.
