# Comune

Materiale condiviso da tutti gli spot.

- `musica/beaflow_musica_120bpm.mp3` — base musicale della serie (120 BPM). Gli script audio la leggono da qui.
- `logo/logo-positivo.svg`, `logo/logo-negativo.svg` — logo ufficiale Beaflow. Il render dei nuovi spot lo prende da qui: non va più copiato nella cartella di ogni spot.
- `voce/chiusura.mp3` — la frase di chiusura «Beaflow. Inizia gratis.» (voce Harrison), uguale per tutti gli spot: inizia a 12,9 s. I nuovi spot non hanno più la loro copia `line6.mp3`.
- `personaggi/flo.jpeg` — Flo, il parrucchiere illustrato. `personaggi/flo/` — i suoi pezzi scontornati (stessa tela 1700×2040) e `flo.json` con i perni, per muoverlo in altri video; si rigenerano con `python3 ritaglia.py`. La mano che indica viene da Higgsfield (Nano Banana 2). Esempio d'uso: `62-flo-tutorial-registrazione/sorgente/src/Flo.tsx`.
