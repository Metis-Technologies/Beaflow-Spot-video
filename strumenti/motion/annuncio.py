#!/usr/bin/env python3
"""Pagina di uno spot Motion dell'ossatura E «Annuncio» (cartello «Cerchiamo…»), 26/11.

  python3 strumenti/motion/annuncio.py <cartella-spot>

Unisce strumenti/motion/annuncio-base.html (cartello, titoli, chiusura, aiuti comuni) con
<spot>/sorgente/scena.html (solo ciò che è proprio dello spot) e i testi di <spot>/spot.json,
e scrive <spot>/sorgente/index.html (più assets/). scena.html è diviso da marcatori:
  <!--@ICONA--> svg dell'icona del cartello   <!--@CSS--> stili   <!--@S1--> … <!--@S4--> contenuti delle scene
  <!--@EXTRA--> elementi fuori dalle scene (oggetti che volano)   <!--@JS--> timeline e RENDER della scena
Nella JS ci sono già: tl, sceneOn, inUp/inLeft/inDepth/outUp/outRight, tap(), wave(), vola(), tuffo(), trema(),
screenOf(), centerIn(), CFG.dotFrom (la spunta da cui parte il punto d'oro), CFG.titoli, RENDER.push(f).
"""
import html, json, re, shutil, sys
from pathlib import Path

QUI = Path(__file__).resolve().parent


def titolo(righe):
    r = [html.escape(x) for x in righe]
    return "<br>".join(r[:-1] + [f'<span class="k">{r[-1]}</span>'])


def main():
    if len(sys.argv) < 2: sys.exit(__doc__)
    d = Path(sys.argv[1]).resolve(); s = json.loads((d / "spot.json").read_text(encoding="utf-8"))
    src = (d / "sorgente" / "scena.html").read_text(encoding="utf-8")
    parti = dict(re.findall(r"<!--@(\w+)-->\n?(.*?)(?=<!--@\w+-->|\Z)", src, re.S))
    sc = s["scene"]; card = sc[0]["schermo"]
    pagina = (QUI / "annuncio-base.html").read_text(encoding="utf-8")
    valori = {
        "NUMERO": str(s["numero"]), "TITOLO": html.escape(s["titolo"]), "VERSIONE": str(s.get("versione", 1)),
        "LABEL": html.escape(card[0].upper()), "C1": html.escape(card[1][:1].upper() + card[1][1:]), "C2": html.escape(card[2]),
        "T2": titolo(sc[1]["schermo"]), "T3": titolo(sc[2]["schermo"]), "T4": titolo(sc[3]["schermo"]),
    }
    for k in ("ICONA", "CSS", "S1", "S2", "S3", "S4", "EXTRA", "JS"): valori[k] = parti.get(k, "").rstrip()
    for k, v in valori.items(): pagina = pagina.replace("{{" + k + "}}", v)
    (d / "sorgente" / "index.html").write_text(pagina, encoding="utf-8")
    a = d / "sorgente" / "assets"; a.mkdir(exist_ok=True)
    for f in (QUI / "assets").iterdir(): shutil.copy(f, a / f.name)
    ids = re.findall(r'id="([^"]+)"', pagina); doppi = sorted({i for i in ids if ids.count(i) > 1 and "${" not in i})
    if doppi: sys.exit(f"ERRORE: id ripetuti nella pagina: {', '.join(doppi)}")
    print(f"ok {d.name}/sorgente/index.html")


if __name__ == "__main__":
    main()
