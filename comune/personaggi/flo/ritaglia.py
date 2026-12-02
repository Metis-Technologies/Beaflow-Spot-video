#!/usr/bin/env python3
"""Scontorna Flo da ../flo.jpeg e lo divide in pezzi animabili, tutti sulla stessa tela (1700x2040).

  python3 ritaglia.py          (serve pillow)

Pezzi (da dietro a davanti): braccio-saluto-mano, braccio-saluto-spalla, testa, corpo, braccio-libero | braccio-punta.
La mano che indica viene da Higgsfield (mano-indice-higgsfield.png, Nano Banana 2 con flo.jpeg come riferimento).
flo.json: misure della tela, perni di rotazione, occhi, bocca e colori. bocca/occhi si ridisegnano sopra la testa.
"""
import json
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter

QUI = Path(__file__).resolve().parent
BG = (244, 239, 233)
LINEA, PELLE, BIANCO = (27, 21, 18, 255), (240, 190, 153, 255), (253, 251, 247, 255)
W, H = 1700, 2040

src = Image.open(QUI.parent / "flo.jpeg").convert("RGB").crop((150, 500, 1000, 1520)).resize((W, H), Image.LANCZOS)

def sagoma(im, bg, soglia):
    """Alpha: trasparente il fondo collegato al bordo (differenza dal beige sotto soglia)."""
    d = ImageChops.difference(im, Image.new("RGB", im.size, bg)).split()
    m = ImageChops.lighter(ImageChops.lighter(d[0], d[1]), d[2]).point(lambda v: 255 if v < soglia else 0)
    ImageDraw.floodfill(m, (0, 0), 128)
    a = m.point(lambda v: 0 if v == 128 else 255)
    return a.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(0.8))

alpha = sagoma(src, BG, 7)
# alone chiaro: nella fascia di bordo resta solo il contorno scuro (non in basso, dove la maglia finisce senza linea)
fascia = alpha.point(lambda v: 255 if v < 128 else 0).filter(ImageFilter.MaxFilter(11))
chiaro = src.convert("L").point(lambda v: 255 if v > 105 else 0)
via = ImageChops.multiply(fascia, chiaro); ImageDraw.Draw(via).rectangle([0, 1830, 1290, H], fill=0)
alpha = ImageChops.subtract(alpha, via.filter(ImageFilter.GaussianBlur(0.7)))
flo = src.convert("RGBA"); flo.putalpha(alpha)

def vuoto(): return Image.new("RGBA", (W, H), (0, 0, 0, 0))

def ritaglio(poligono, togli=()):
    """Pixel di Flo dentro il poligono, meno le capsule indicate (a, b, raggio)."""
    m = Image.new("L", (W, H), 0); ImageDraw.Draw(m).polygon(poligono, fill=255)
    for a, b, r in togli: capsula_maschera(ImageDraw.Draw(m), a, b, r, 0)
    p = flo.copy(); p.putalpha(ImageChops.multiply(alpha, m)); return p

def capsula_maschera(d, a, b, r, colore):
    d.line([a, b], fill=colore, width=2 * r)
    for x, y in (a, b): d.ellipse([x - r, y - r, x + r, y + r], fill=colore)

def capsula(a, b, r=76, bordo=12, dentro=BIANCO):
    """Manica come nell'originale: capsula con contorno, disegnata a 3x per i bordi morbidi."""
    k = 3
    im = Image.new("RGBA", (W * k, H * k), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    A, B = (a[0] * k, a[1] * k), (b[0] * k, b[1] * k)
    capsula_maschera(d, A, B, r * k, LINEA); capsula_maschera(d, A, B, (r - bordo) * k, dentro)
    return im.resize((W, H), Image.LANCZOS)

def sopra(*strati):
    out = vuoto()
    for s in strati: out.alpha_composite(s)
    return out

# ── corpo: metà sinistra (pulita) specchiata ──
sx = ritaglio([(862, 975), (800, 1014), (760, 988), (700, 1008), (640, 1055), (585, 1118), (540, 1190), (500, 1290),
               (460, 1420), (428, 1560), (406, 1700), (390, 1845), (862, 1845)])
sx = sx.crop((0, 0, 861, H))
corpo = vuoto(); corpo.alpha_composite(sx, (0, 0)); corpo.alpha_composite(sx.transpose(Image.FLIP_LEFT_RIGHT), (860, 0))
# lo scollo: il poligono si ferma alla curva del colletto, la linea si ridisegna intera
d = ImageDraw.Draw(corpo)
d.polygon([(760, 990), (800, 1018), (860, 1030), (920, 1018), (960, 990), (940, 1060), (780, 1060)], fill=BIANCO)
colletto = flo.crop((752, 972, 968, 1042)); mc = Image.new("L", colletto.size, 0)
ImageDraw.Draw(mc).line([(8, 18), (30, 34), (58, 48), (108, 56), (158, 48), (186, 34), (208, 18)], fill=255, width=22, joint="curve")
colletto.putalpha(ImageChops.multiply(colletto.getchannel("A"), mc)); corpo.alpha_composite(colletto, (752, 972))
v = flo.crop((730, 990, 990, 1175)); mv = Image.new("L", v.size, 0)
ImageDraw.Draw(mv).line([(16, 8), (130, 163), (244, 8)], fill=255, width=26, joint="curve")
v.putalpha(ImageChops.multiply(v.getchannel("A"), mv)); corpo.alpha_composite(v, (730, 990))
# le bretelle passano sopra lo scollo
for a, b in (((743, 1008), (673, 1285)), ((977, 1008), (1047, 1285))):
    ImageDraw.Draw(corpo).line([a, b], fill=(198, 166, 112, 255), width=19)
    for x, y in (a, b): ImageDraw.Draw(corpo).ellipse([x - 9, y - 9, x + 9, y + 9], fill=(198, 166, 112, 255))

# ── testa e collo (il collo continua dietro la maglia) ──
collo = vuoto(); d = ImageDraw.Draw(collo)
d.rectangle([768, 900, 950, 1075], fill=LINEA); d.rectangle([779, 900, 939, 1075], fill=PELLE)
testa = sopra(collo, ritaglio([(520, 140), (1200, 140), (1200, 660), (1090, 800), (960, 880), (958, 982), (920, 1014),
                                (860, 1027), (800, 1014), (762, 982), (762, 880), (640, 800), (520, 660)]))

# ── braccio che saluta: spalla (capsula) e avambraccio + mano ──
SPALLA_S, GOMITO_S = (704, 1096), (358, 897)
gomito = vuoto(); d = ImageDraw.Draw(gomito); d.ellipse([GOMITO_S[0] - 52, GOMITO_S[1] - 52, GOMITO_S[0] + 52, GOMITO_S[1] + 52], fill=PELLE)
mano_saluto = sopra(gomito, ritaglio([(170, 260), (470, 260), (470, 520), (420, 760), (430, 900), (350, 960), (270, 940), (215, 860), (215, 560), (170, 420)],
                                     togli=[(GOMITO_S, SPALLA_S, 77)]))
spalla_saluto = capsula(GOMITO_S, SPALLA_S)

# ── braccio libero ──
SPALLA_L, GOMITO_L = (1127, 1060), (1266, 1338)
avambraccio_poli = [(1180, 1300), (1350, 1300), (1392, 1450), (1428, 1640), (1440, 1700), (1330, 1730), (1296, 1700), (1222, 1400)]
mano_poli = [(1296, 1688), (1440, 1688), (1515, 1830), (1500, 1880), (1450, 1950), (1325, 1950), (1250, 1850), (1250, 1815), (1292, 1760)]
avambraccio = ritaglio(avambraccio_poli, togli=[(SPALLA_L, GOMITO_L, 77)])
braccio_libero = sopra(avambraccio, ritaglio(mano_poli), capsula(SPALLA_L, GOMITO_L))

# ── mano che indica (Higgsfield): scontorno, pelle di Flo, contorno più spesso, orientata lungo il braccio ──
h = Image.open(QUI / "mano-indice-higgsfield.png").convert("RGB")
ha = sagoma(h, h.getpixel((5, 5)), 14)
scuro = h.convert("L").point(lambda v: 255 if v < 110 else 0)
pelle = Image.composite(Image.new("RGB", h.size, PELLE[:3]), h, ImageChops.multiply(ha.point(lambda v: 255 if v > 200 else 0), ImageChops.invert(scuro)))
pelle.paste(LINEA[:3], mask=scuro.filter(ImageFilter.MaxFilter(11)).filter(ImageFilter.GaussianBlur(1)))
hr = pelle.convert("RGBA"); hr.putalpha(ImageChops.lighter(ha, scuro.filter(ImageFilter.MaxFilter(11))))
hr = hr.crop((300, 105, 725, 760))                                  # senza il disco del polso
hr = hr.resize((round(hr.width * 0.5), round(hr.height * 0.5)), Image.LANCZOS)
POLSO_H = ((523 - 300) * 0.5, (760 - 105) * 0.5)                    # centro del polso nel ritaglio
# asse del braccio: dal gomito al polso dell'originale; la mano (disegnata verso l'alto) si ruota per puntare in fuori
import math
POLSO = (1360, 1700)
asse = (POLSO[0] - GOMITO_L[0], POLSO[1] - GOMITO_L[1])
ang = math.degrees(math.atan2(asse[0], -asse[1]))                   # 0 = su, orario positivo
grande = Image.new("RGBA", (900, 900), (0, 0, 0, 0))
grande.alpha_composite(hr, (round(450 - POLSO_H[0]), round(450 - POLSO_H[1])))
grande = grande.rotate(-ang, resample=Image.BICUBIC, center=(450, 450))
n = math.hypot(*asse); u = (asse[0] / n, asse[1] / n)
innesto = (round(POLSO[0] - u[0] * 25), round(POLSO[1] - u[1] * 25))
strato_mano = vuoto(); strato_mano.paste(grande, (innesto[0] - 450, innesto[1] - 450), grande)
braccio_punta = sopra(avambraccio, strato_mano, capsula(SPALLA_L, GOMITO_L))
# punta dell'indice, per sapere dove arriva il dito
pa = braccio_punta.getchannel("A").point(lambda v: 255 if v > 128 else 0)
punta = max(((x, y) for y in range(1700, H, 2) for x in range(1200, W, 2) if pa.getpixel((x, y))),
            key=lambda p: (p[0] - SPALLA_L[0]) * u[0] + (p[1] - SPALLA_L[1]) * u[1])

pezzi = {"braccio-saluto-mano": mano_saluto, "braccio-saluto-spalla": spalla_saluto, "testa": testa, "corpo": corpo,
         "braccio-libero": braccio_libero, "braccio-punta": braccio_punta}
for nome, im in pezzi.items(): im.save(QUI / f"{nome}.png", optimize=True)
intero = sopra(mano_saluto, spalla_saluto, testa, corpo, braccio_libero); intero.save(QUI / "flo-intero.png", optimize=True)

(QUI / "flo.json").write_text(json.dumps({
    "tela": [W, H], "cima_testa": 170, "fondo_corpo": 1842, "centro_x": 860,
    "perni": {"collo": [860, 990], "spalla_saluto": SPALLA_S, "gomito_saluto": GOMITO_S, "spalla_libera": SPALLA_L},
    "punta_indice": punta,
    "occhi": [[751, 532], [941, 532]], "occhio_raggi": [29, 37], "bocca": [860, 742],
    "colori": {"linea": "#1b1512", "pelle": "#f0be99", "oro": "#c6a670", "fondo": "#f4efe9"}
}, indent=2) + "\n", encoding="utf-8")

# anteprima: intero e posa che indica, su un fondo scuro per vedere i bordi
ant = Image.new("RGB", (W * 3, H), (90, 110, 130))
ant.paste(intero, (0, 0), intero)
posa = sopra(mano_saluto, spalla_saluto, testa, corpo, braccio_punta.rotate(150, resample=Image.BICUBIC, center=SPALLA_L))
ant.paste(posa, (W, 0), posa)
ant.paste(corpo, (W * 2, 0), corpo); ant.paste(braccio_punta, (W * 2, 0), braccio_punta)
ant.resize((W * 3 // 3, H // 3), Image.LANCZOS).save(QUI / "anteprima.png")
print("ok: pezzi in", QUI, "· punta indice", punta, "· asse mano", round(ang, 1))
