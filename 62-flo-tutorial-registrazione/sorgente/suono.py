#!/usr/bin/env python3
"""Tempi e suono del tutorial. Riusa le funzioni audio della serie (strumenti/motore/audio.py).

  python3 suono.py tempi [orizzontale] [pagina]   copione.json + src/riprese*.json + audio/ -> src/tempi*.json (tempi, labiale, eventi, righe vuote) e ../testi.md
  python3 suono.py mix [orizzontale] [pagina]     sorgente/muto-<forma>[-pagina].mp4 -> ../export/…mp4: voce, effetti, musica della serie (chiaro-brillante, -15,6 LUFS)
«pagina» = variante del finale (copione.json, «varianti»): da «Sei online» alla pagina pubblica del salone.
"""
import json, math, subprocess, sys
from pathlib import Path
import numpy as np
import soundfile as sf
from PIL import Image

QUI = Path(__file__).resolve().parent
SPOT = QUI.parent
REPO = SPOT.parent
sys.dont_write_bytecode = True
sys.path.insert(0, str(REPO / "strumenti" / "motore"))
import audio as A

FPS, SR = 30, A.SR
TMP = SPOT / ".scratch"
# durata minima di una schermata, per tipo (secondi)
BASE = {"vista": 0.75, "scorre": 0.07, "tocco": 0.50, "scrive": 0.15, "attesa": 0.5, "indica": 1.0, "lento": 1 / 30}
PRIMA, DOPO = 0.30, 0.35          # respiro prima e dopo la frase
SIGLA_MIN, STACCO = 3.4, 0.25
# forma del tablet (secondo argomento): suffisso dei file e versione del video consegnato
FORMA = "orizzontale" if "orizzontale" in sys.argv[2:] else "verticale"
VARIANTE = "pagina" if "pagina" in sys.argv[2:] else ""
SUFFISSO = ("-pagina" if VARIANTE else "") + ("-orizzontale" if FORMA == "orizzontale" else "")
VERSIONE = {"verticale": 2, "orizzontale": 3}[FORMA] if VARIANTE else {"verticale": 3, "orizzontale": 2}[FORMA]
CARTELLA = "riprese-orizzontale" if FORMA == "orizzontale" else "riprese"

def scene_del_copione():
    c = json.loads((QUI / "copione.json").read_text(encoding="utf-8"))
    scene = c["scene"]
    if not VARIANTE: return scene
    v = c["varianti"][VARIANTE]; i = [s["id"] for s in scene].index(v["al_posto_di"][0])
    resto = [s for s in scene if s["id"] not in v["al_posto_di"]]
    return resto[:i] + v["scene"] + resto[i:]

def righe_vuote(img, largo_css):
    """Per 12 strisce verticali dello schermo: [inizio, fine, colore] dei tratti senza testo (px CSS). Il montaggio
    taglia lo schermo ingrandito solo lì, così nessuna riga di testo resta a metà sotto il titoletto."""
    im = Image.open(QUI / "public" / CARTELLA / img).convert("RGB")
    a = np.asarray(im.resize((largo_css, im.height * largo_css // im.width), Image.BILINEAR), dtype=np.int16)
    lum = a.sum(axis=2) // 3
    out = []
    for k in range(12):
        x0, x1 = k * largo_css // 12, (k + 1) * largo_css // 12
        salti = (np.abs(np.diff(lum[:, x0:x1], axis=1)) > 22).sum(axis=1)
        vuota = salti <= 2                                   # al più un bordo sottile: niente lettere
        colori = np.median(a[:, x0:x1], axis=1).astype(int)
        tratti, y, H = [], 0, len(vuota)
        while y < H:
            if not vuota[y]: y += 1; continue
            z = y
            while z + 1 < H and vuota[z + 1] and np.abs(colori[z + 1] - colori[y]).max() <= 6: z += 1
            if z - y >= 2: tratti.append([y, z, "#%02x%02x%02x" % tuple(colori[(y + z) // 2])])
            y = z + 1
        out.append(tratti)
    return out

def clip(nome):
    f = REPO / "comune" / "voce" / "chiusura.mp3" if nome == "chiusura" else SPOT / "audio" / f"{nome}.mp3"
    x = A.decode(f, TMP, f"atempo={A.TEMPO}")
    nz = np.where(np.abs(x) > 0.004)[0]; x = x[max(nz[0] - 480, 0): nz[-1] + 2400]
    return A.trim_pauses(x)

def arrotonda(t): return round(t * FPS) / FPS

def tempi():
    copione = scene_del_copione()
    riprese = json.loads((QUI / "src" / f"riprese{SUFFISSO}.json").read_text(encoding="utf-8"))
    t, scene, quadri = 0.0, [], []
    for s in copione:
        miei = [q for q in riprese["quadri"] if q["scena"] == s["id"]]
        voce = clip(s.get("audio", s["id"])); dv = len(voce) / SR
        durate = [q.get("dura", BASE[q["tipo"]]) for q in miei]
        if miei: durate[-1] += 0.25                                   # l'ultima si vede prima del cambio
        serve = sum(durate)
        minimo = PRIMA + dv + DOPO
        if s["id"] == "sigla": minimo = max(minimo, SIGLA_MIN)
        chiusura = None
        if s["id"] == "saluto":
            c = clip("chiusura"); chiusura = arrotonda(t + PRIMA + dv + 0.55)
            minimo = (chiusura - t) + len(c) / SR + 1.4
        extra = max(0.0, minimo - serve)
        lente = [i for i, q in enumerate(miei) if q["tipo"] in ("vista", "tocco", "indica")]
        for i in lente: durate[i] += extra / len(lente)
        fine = arrotonda(t + max(serve, minimo))
        k = t
        for q, d in zip(miei, durate):
            quadri.append({**q, "da": round(k, 3)}); k += d
        scene.append({**s, "da": round(t, 3), "a": round(fine, 3), "voce_da": round(t + PRIMA, 3), "voce_dura": round(dv, 3), **({"chiusura_da": round(chiusura, 3)} if chiusura else {})})
        t = fine
    durata = arrotonda(t)
    viste = {}
    for q in quadri:
        if q["img"] not in viste: viste[q["img"]] = righe_vuote(q["img"], riprese["viewport"]["width"])
        q["righe"] = viste[q["img"]]
    # labiale: 0..3 per fotogramma dal volume della voce
    v = voce_intera(scene, durata)
    passo = SR // FPS
    rms = np.array([np.sqrt(np.mean(v[i:i + passo] ** 2)) for i in range(0, len(v), passo)])
    su = np.percentile(rms[rms > 0.01], 85)
    bocca = [0 if r < 0.012 else int(min(3, 1 + r / su * 2)) for r in rms]
    out = {"fps": FPS, "durata": durata, "viewport": riprese["viewport"], "scene": scene, "quadri": quadri, "bocca": bocca}
    (QUI / "src" / f"tempi{SUFFISSO}.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    if FORMA == "verticale" and not VARIANTE: testi(out)             # testi.md segue il montaggio verticale
    print(f"durata {durata:.1f} s · {len(quadri)} schermate")
    for s in scene: print(f"  {s['id']:10s} {s['da']:6.2f} -> {s['a']:6.2f}   voce {s['voce_dura']:.2f} s")

def testi(o):
    r = [f"# 62 · Flo registra il suo salone ({round(o['durata'])} s)", "",
         "Tutorial in Remotion (non è uno spot 3D). Voce Harrison (Eleven v4), musica della serie. Generato da `sorgente/suono.py tempi`: le frasi si cambiano in `sorgente/copione.json`.", "",
         "| Tempo | Passo | Fumetto | Voce |", "|---|---|---|---|"]
    for s in o["scene"]:
        r.append(f"| {s['da']:.1f}–{s['a']:.1f} s | {s['tappa'] or '—'} | {s['fumetto']} | {s['voce']} |")
    c = o["scene"][-1]["chiusura_da"]
    r += [f"| {c:.1f} s | Chiusura | logo, filo oro, Inizia gratis, Piano Free · 0 € per sempre, beaflow.it | Beaflow. Inizia gratis. |", "",
          "Dati del salone inventati: Flo Parrucchieri, Corso Garibaldi 24, 20121 Milano (nei montaggi ripresi prima: Via Garibaldi 24), flo@beaflow.it. Riprese dall'app vera in locale (database `beaflow_video`).", "",
          "Due montaggi con lo stesso copione: tablet verticale (tempi qui sopra) e tablet orizzontale (tempi in `sorgente/src/tempi-orizzontale.json`).", ""]
    v = json.loads((QUI / "copione.json").read_text(encoding="utf-8"))["varianti"]["pagina"]
    r += ["## Variante «pagina del salone»", "", f"Al posto di {', '.join(v['al_posto_di'])}; poi lo stesso saluto e la stessa chiusura.", "", "| Passo | Fumetto | Voce |", "|---|---|---|"]
    r += [f"| {s['tappa']} | {s['fumetto']} | {s['voce']} |" for s in v["scene"]] + [""]
    (SPOT / "testi.md").write_text("\n".join(r), encoding="utf-8")

def voce_intera(scene, durata):
    v = np.zeros(int(durata * SR))
    for s in scene:
        A.put(v, clip(s.get("audio", s["id"])), s["voce_da"], 1.0)
        if "chiusura_da" in s: A.put(v, clip("chiusura"), s["chiusura_da"], 1.0)
    return v * (0.80 / np.abs(v).max())

def effetti(o):
    s = np.zeros(int(o["durata"] * SR)); put = A.put
    put(s, A.shimmer(1046.5), 0.15, 0.06); put(s, A.whoosh(0.35), 0.05, 0.05)
    prima = None
    for k, q in enumerate(o["quadri"]):
        dopo = o["quadri"][k + 1]["tipo"] if k + 1 < len(o["quadri"]) else None
        if q["tipo"] == "scrive": put(s, A.key(), q["da"], 0.10); put(s, A.key(), q["da"] + 0.07, 0.07)
        elif q["tipo"] == "tocco": put(s, A.click(), q["da"] + 0.22, 0.14 if dopo != "scrive" else 0.07)
        elif q["tipo"] in ("scorre", "lento") and prima != q["tipo"]: put(s, A.whoosh(0.35 if q["tipo"] == "scorre" else 0.8), q["da"], 0.04)
        prima = q["tipo"]
    for sc in o["scene"][1:]: put(s, A.pop(784), sc["da"] + 0.05, 0.06)
    per = {sc["id"]: sc for sc in o["scene"]}
    put(s, A.ding(1318.5), per["successo"]["da"] + 0.1, 0.10); put(s, A.shimmer(1318.5), per["successo"]["da"] + 0.25, 0.06)
    put(s, A.riser(0.5), per["saluto"]["chiusura_da"] - 0.55, 0.08); put(s, A.impact(), per["saluto"]["chiusura_da"] - 0.03, 0.18)
    return s

def mix():
    o = json.loads((QUI / "src" / f"tempi{SUFFISSO}.json").read_text(encoding="utf-8"))
    durata = o["durata"]; A.DUR = durata
    voce, fx = voce_intera(o["scene"], durata), effetti(o)
    _, P = A.profilo_audio(); p = A.presenza(voce)
    voce = A.voce_chiara(voce, P["voce_filtri"], TMP)
    giu = lambda db: 10 ** (-db * p / 20)
    m = A.decode(REPO / "comune" / "musica" / "beaflow_musica_120bpm.mp3", TMP)
    bpm, fase = A.tempo_and_phase(m)
    if 117 <= bpm <= 123 and fase > 0.02: m = m[int(fase * SR):]
    m = A.allunga_musica(m, durata)
    mus = np.zeros(len(voce)); n = min(len(m), len(mus)); mus[:n] = m[:n]
    mus *= P.get("musica_picco", 0.24) / np.abs(mus).max()
    f = int(1.2 * SR); mus[-f:] *= np.linspace(1, 0, f) ** 1.5; mus[: int(0.05 * SR)] *= np.linspace(0, 1, int(0.05 * SR))
    mus *= giu(P.get("musica_sotto_voce_db", 0)); fx *= giu(P.get("effetti_sotto_voce_db", 0))
    print(f"voce sopra musica ed effetti, mentre parla: {A.rapporto(voce, 0.8 * fx + mus, p):+.1f} dB")
    tot = voce + 0.8 * fx + mus
    if np.abs(tot).max() > 0.97: tot *= 0.97 / np.abs(tot).max()
    tot = A.alla_serie(tot, TMP, "tutorial")
    # il volume della serie con i picchi della voce: quello che manca lo si guadagna con un limitatore
    manca = json.loads((REPO / "strumenti" / "riferimento.json").read_text(encoding="utf-8"))["lufs_serie"] - A.lufs(tot, TMP)
    filtro = ["-af", f"volume={manca * 1.15:.2f}dB,alimiter=limit=0.93:attack=4:release=60:level=false"] if manca > 0.4 else []
    wav = TMP / "mix.wav"; sf.write(wav, np.stack([tot, tot], axis=1), SR)
    (SPOT / "export").mkdir(exist_ok=True)
    dst = SPOT / "export" / f"beaflow_62-flo-tutorial-registrazione_{round(durata)}s_tablet-{FORMA}{'_pagina-salone' if VARIANTE else ''}_v{VERSIONE}.mp4"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(QUI / f"muto-{FORMA}{'-pagina' if VARIANTE else ''}.mp4"), "-i", str(wav), "-map", "0:v", "-map", "1:a",
                    "-vf", "scale=in_range=pc:out_range=tv,format=yuv420p", "-c:v", "libx264", "-preset", "slow", "-crf", "21", "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
                    *filtro, "-c:a", "aac", "-b:a", "192k", "-ar", str(SR), "-t", f"{durata}", "-movflags", "+faststart", str(dst)], check=True)
    wav.unlink()
    err = subprocess.run(["ffmpeg", "-nostats", "-i", str(dst), "-vn", "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr.split("Summary:")[-1]
    print(f"ok {dst}  {dst.stat().st_size / 1e6:.1f} MB\n{err.strip()}")

if __name__ == "__main__":
    TMP.mkdir(exist_ok=True)
    {"tempi": tempi, "mix": mix}[sys.argv[1]]()
