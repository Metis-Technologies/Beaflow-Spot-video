#!/usr/bin/env python3
"""Tempi e suono del video 63. Riusa le funzioni audio della serie (strumenti/motore/audio.py).

  python3 suono.py tempi   copione.json + src/riprese.json + audio/ -> src/tempi.json (tempi, labiale, schermate) e ../testi.md
  python3 suono.py mix     sorgente/muto.mp4 -> ../export/…mp4: voce, effetti, musica della serie (chiaro-brillante, -15,6 LUFS)
"""
import json, subprocess, sys
from pathlib import Path
import numpy as np
import soundfile as sf

QUI = Path(__file__).resolve().parent
SPOT = QUI.parent
REPO = SPOT.parent
sys.dont_write_bytecode = True
sys.path.insert(0, str(REPO / "strumenti" / "motore"))
import audio as A

FPS, SR = 30, A.SR
TMP = SPOT / ".scratch"
VERSIONE = 1
# durata di ogni scena (secondi); le prime sono quelle della voce più un respiro, vedi tempi()
DURATA = {"notte": 5.2, "agenda": 6.2, "gratis": 6.2, "app": 5.8}
VOCE_DA = {"hook": 0.05}          # le altre frasi partono 0,35 s dopo il cambio di scena
# le schermate di ogni scena: [file, tipo, secondi]. «tocco» = alla fine Flo (o la cliente) preme il riquadro.
# reg-NNNN = le schermate della registrazione del video 62 (stesso numero), accelerate.
REG = ["0007", "0014", "0025", "0045", "0055", "0057", "0066", "0078", "0089", "0114", "0127"]
SCHERMATE = {
    "notte": [["notte-1", "tocco", 1.15], ["notte-2", "tocco", 1.15], ["notte-3", "tocco", 1.15], ["notte-4", "vista", 1.75]],
    "agenda": [["agenda-1", "indica", 3.5], ["mail-1", "indica", 2.7]],
    "gratis": [[f"reg-{n}", "svelta", 0.42] for n in REG] + [["reg-0151", "vista", 6.2 - 0.42 * len(REG)]],
    "app": [["home", "tocco", 2.2], ["oggi-1", "vista", 3.6]],
}

def clip(nome):
    f = REPO / "comune" / "voce" / "chiusura.mp3" if nome == "chiusura" else SPOT / "audio" / f"{nome}.mp3"
    x = A.decode(f, TMP, f"atempo={A.TEMPO}")
    nz = np.where(np.abs(x) > 0.004)[0]; x = x[max(nz[0] - 480, 0): nz[-1] + 2400]
    return A.trim_pauses(x)

def pausa(x, dopo=0.6):
    """Secondi dall'inizio della clip alla ripresa dopo la prima pausa che viene dopo «dopo» (la virgola dell'hook)."""
    n = SR // 100
    forte = np.array([np.sqrt(np.mean(x[i:i + n] ** 2)) for i in range(0, len(x) - n, n)]) > 0.012
    i = int(dopo * 100)
    while forte[i:i + 8].any(): i += 1
    while not forte[i]: i += 1
    return i / 100

def arrotonda(t): return round(t * FPS) / FPS

def tempi():
    copione = json.loads((QUI / "copione.json").read_text(encoding="utf-8"))["scene"]
    riprese = json.loads((QUI / "src" / "riprese.json").read_text(encoding="utf-8"))
    box = {q["img"][:-4]: q["box"] for q in riprese["quadri"]}
    t, scene, quadri = 0.0, [], []
    for s in copione:
        i = s["id"]
        voce = clip(i); dv = len(voce) / SR
        da_voce = VOCE_DA.get(i, 0.35)
        durata = dv + da_voce + 0.25 if i == "hook" else dv + da_voce + 2.9 if i == "chiusura" else DURATA[i]
        assert durata >= da_voce + dv + 0.2, f"{i}: la voce ({dv:.2f} s) non sta in {durata} s"
        fine = arrotonda(t + durata)
        nuova = {**s, "da": round(t, 3), "a": round(fine, 3), "voce_da": round(t + da_voce, 3), "voce_dura": round(dv, 3)}
        if i == "hook": nuova["battuta2"] = round(t + da_voce + pausa(voce) - 0.08, 3)
        scene.append(nuova)
        k = t
        for img, tipo, d in SCHERMATE.get(i, []):
            quadri.append({"scena": i, "img": img, "tipo": tipo, "box": box.get(img), "da": round(k, 3), "dura": round(d, 3)}); k += d
        if i in SCHERMATE: assert abs(k - t - durata) < 0.02, f"{i}: schermate {k - t:.2f} s, scena {durata} s"
        t = fine
    durata = arrotonda(t)
    # labiale: 0..3 per fotogramma dal volume della voce
    v = voce_intera(scene, durata)
    passo = SR // FPS
    rms = np.array([np.sqrt(np.mean(v[i:i + passo] ** 2)) for i in range(0, len(v), passo)])
    su = np.percentile(rms[rms > 0.01], 85)
    bocca = [0 if r < 0.012 else int(min(3, 1 + r / su * 2)) for r in rms]
    out = {"fps": FPS, "durata": durata, "viewport": riprese["viewport"], "scene": scene, "quadri": quadri, "bocca": bocca}
    (QUI / "src" / "tempi.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    testi(out)
    print(f"durata {durata:.1f} s · {len(quadri)} schermate")
    for s in scene: print(f"  {s['id']:10s} {s['da']:6.2f} -> {s['a']:6.2f}   voce {s['voce_da']:.2f} + {s['voce_dura']:.2f} s")

def testi(o):
    r = [f"# 63 · Perché Beaflow ({round(o['durata'])} s)", "",
         "Video 9:16 in Remotion con Flo, tablet in orizzontale. Voce Harrison (Eleven v4), musica della serie. Generato da `sorgente/suono.py tempi`: le frasi si cambiano in `sorgente/copione.json`.", "",
         "Hook usato (n. 1 di `social/hook-virali.md`): «Nessuno ne parla, ma il tuo salone perde clienti quando è chiuso.»", "",
         "| Tempo | Scena | Fumetto o scritta | Voce |", "|---|---|---|---|"]
    for s in o["scene"]:
        scritta = " / ".join(" ".join(b) for b in s["battute"]) if "battute" in s else s["fumetto"] or "logo, filo oro, Inizia gratis, Piano Free · 0 € per sempre, beaflow.it"
        r.append(f"| {s['da']:.1f}–{s['a']:.1f} s | {s['id']} | {scritta} | {s['voce'] or 'Beaflow. Inizia gratis.'} |")
    r += ["", f"Seconda battuta dell'hook a {o['scene'][0]['battuta2']:.1f} s. Distintivi: «23:40» con la luna (scena notte), «5 minuti» (scena gratis). Etichetta «Beaflow» sotto l'icona nella schermata Home.", "",
          "Dati dimostrativi inventati: salone Flo Parrucchieri (Corso Garibaldi 24, Milano), operatori Flo Marchetti e Giulia Ferri, cliente della notte Chiara Rinaldi, 11 appuntamenti di mercoledì 2 dicembre 2026. Schermate dall'app vera in locale (database `beaflow_video`).", ""]
    (SPOT / "testi.md").write_text("\n".join(r), encoding="utf-8")

def voce_intera(scene, durata):
    v = np.zeros(int(durata * SR))
    for s in scene: A.put(v, clip(s["id"]), s["voce_da"], 1.0)
    return v * (0.80 / np.abs(v).max())

def effetti(o):
    s = np.zeros(int(o["durata"] * SR)); put = A.put
    per = {sc["id"]: sc for sc in o["scene"]}
    put(s, A.whoosh(0.35), 0.02, 0.05); put(s, A.pop(784), per["hook"]["battuta2"], 0.07)
    for sc in o["scene"][1:-1]: put(s, A.whoosh(0.35), sc["da"] - 0.12, 0.05); put(s, A.pop(784), sc["da"] + 0.45, 0.05)
    for q in o["quadri"]:
        fine = q["da"] + q["dura"]
        if q["tipo"] == "tocco": put(s, A.click(), fine - 0.35, 0.14)
        elif q["tipo"] == "svelta": put(s, A.key(), q["da"], 0.06)
        # il «ding» della serie: conferma ricevuta, mail del promemoria, icona che si apre, «Sei online»
        if q["img"] in ("notte-4", "mail-1", "oggi-1", "reg-0151"): put(s, A.ding(1318.5), q["da"] + 0.08, 0.10)
    c = per["chiusura"]["da"]
    put(s, A.riser(0.5), c - 0.5, 0.08); put(s, A.impact(), c - 0.03, 0.18)
    return s

def mix():
    o = json.loads((QUI / "src" / "tempi.json").read_text(encoding="utf-8"))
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
    tot = A.alla_serie(tot, TMP, "video 63")
    # il volume della serie con i picchi della voce: quello che manca lo si guadagna con un limitatore
    manca = json.loads((REPO / "strumenti" / "riferimento.json").read_text(encoding="utf-8"))["lufs_serie"] - A.lufs(tot, TMP)
    filtro = ["-af", f"volume={manca * 1.15:.2f}dB,alimiter=limit=0.93:attack=4:release=60:level=false"] if manca > 0.4 else []
    wav = TMP / "mix.wav"; sf.write(wav, np.stack([tot, tot], axis=1), SR)
    (SPOT / "export").mkdir(exist_ok=True)
    dst = SPOT / "export" / f"beaflow_63-flo-perche-beaflow_{round(durata)}s_tablet-orizzontale_v{VERSIONE}.mp4"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(QUI / "muto.mp4"), "-i", str(wav), "-map", "0:v", "-map", "1:a",
                    "-vf", "scale=in_range=pc:out_range=tv,format=yuv420p", "-c:v", "libx264", "-preset", "slow", "-crf", "21", "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
                    *filtro, "-c:a", "aac", "-b:a", "192k", "-ar", str(SR), "-t", f"{durata}", "-movflags", "+faststart", str(dst)], check=True)
    wav.unlink()
    err = subprocess.run(["ffmpeg", "-nostats", "-i", str(dst), "-vn", "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr.split("Summary:")[-1]
    print(f"ok {dst}  {dst.stat().st_size / 1e6:.1f} MB\n{err.strip()}")

if __name__ == "__main__":
    TMP.mkdir(exist_ok=True)
    {"tempi": tempi, "mix": mix}[sys.argv[1]]()
