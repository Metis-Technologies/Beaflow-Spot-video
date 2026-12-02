"""Effetti sonori dello spot 60 «Il commercialista» (ossatura E, stile Motion): uno per ogni evento di sorgente/scena.html.
s = traccia degli effetti, a = strumenti/motore/audio.py."""


def effetti(s, a):
    put = a.put
    put(s, a.pop(784), 0.05, 0.08); put(s, a.tick(1400), 0.12, 0.05)                   # il cartello si appende
    for t in (0.6, 1.3, 2.0): put(s, a.whoosh(0.3), t, 0.06)                       # i fogli volano
    put(s, a.riser(0.5), 2.35, 0.1); put(s, a.whoosh(0.5), 2.45, 0.1); put(s, a.impact(), 2.85, 0.14)   # la camera entra
    put(s, a.tick(1000), 3.10, 0.03)
    put(s, a.tick(1025), 3.17, 0.03)
    put(s, a.tick(1050), 3.24, 0.03)
    put(s, a.tick(1075), 3.31, 0.03)
    put(s, a.tick(1100), 3.38, 0.03)
    put(s, a.tick(1125), 3.45, 0.03)
    put(s, a.tick(1150), 3.52, 0.03)
    put(s, a.tick(1175), 3.59, 0.03)
    put(s, a.tick(1200), 3.66, 0.03)
    put(s, a.tick(1225), 3.73, 0.03)
    put(s, a.tick(1250), 3.80, 0.03)
    put(s, a.tick(1275), 3.87, 0.03)
    put(s, a.tick(1300), 3.94, 0.03)
    put(s, a.tick(1325), 4.01, 0.03)
    put(s, a.tick(1350), 4.08, 0.03)
    put(s, a.tick(1375), 4.15, 0.03)
    put(s, a.tick(1400), 4.22, 0.03)
    put(s, a.tick(1425), 4.29, 0.03)
    put(s, a.coin(), 4.5, 0.08)
    put(s, a.riser(0.6), 5.5, 0.1); put(s, a.whoosh(0.6), 5.75, 0.08)
    put(s, a.pop(880), 6.2, 0.07); put(s, a.pop(940), 6.55, 0.07); put(s, a.pop(1000), 6.9, 0.07)
    put(s, a.whoosh(0.6), 6.9, 0.05)
    put(s, a.pop(880), 9.7, 0.07); put(s, a.pop(940), 9.8, 0.07); put(s, a.pop(1000), 9.9, 0.07)
    put(s, a.click(), 10.5, 0.18); put(s, a.pop(988), 10.52, 0.06)
    put(s, a.whoosh(0.4), 10.75, 0.06); put(s, a.pop(1175), 11.0, 0.07)
    put(s, a.ding(1568), 11.4, 0.12)
    put(s, a.riser(0.5), 12.32, 0.12); put(s, a.impact(), 12.85, 0.34); put(s, a.shimmer(1318.5), 12.9, 0.1)
    put(s, a.click(), 13.6, 0.2)                                                        # «Inizia gratis»
