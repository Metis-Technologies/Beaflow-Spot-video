"""Effetti sonori dello spot 58 «Pianta di oggi» (ossatura E, stile Motion): uno per ogni evento di sorgente/scena.html.
s = traccia degli effetti, a = strumenti/motore/audio.py."""


def effetti(s, a):
    put = a.put
    put(s, a.pop(784), 0.05, 0.08); put(s, a.tick(1400), 0.12, 0.05)                   # il cartello si appende
    for t in (0.6, 1.3, 2.0): put(s, a.tick(1100), t, 0.06)                          # i foglietti
    put(s, a.riser(0.5), 2.35, 0.1); put(s, a.whoosh(0.5), 2.45, 0.1); put(s, a.impact(), 2.85, 0.14)   # la camera entra
    put(s, a.whoosh(0.6), 2.9, 0.08)
    put(s, a.pop(880), 3.2, 0.07); put(s, a.pop(940), 3.3200000000000003, 0.07); put(s, a.pop(1000), 3.4400000000000004, 0.07); put(s, a.pop(1060), 3.56, 0.07); put(s, a.pop(1120), 3.68, 0.07); put(s, a.pop(1180), 3.8000000000000003, 0.07); put(s, a.pop(1240), 3.92, 0.07); put(s, a.pop(1300), 4.04, 0.07)
    put(s, a.thud(), 6.6, 0.15); put(s, a.thud(), 7.0, 0.15); put(s, a.thud(), 7.4, 0.15)
    put(s, a.click(), 10.12, 0.18); put(s, a.pop(988), 10.14, 0.06)
    put(s, a.big_pop(), 10.4, 0.08)
    put(s, a.ding(1568), 11.3, 0.12)
    put(s, a.riser(0.5), 12.32, 0.12); put(s, a.impact(), 12.85, 0.34); put(s, a.shimmer(1318.5), 12.9, 0.1)
    put(s, a.click(), 13.6, 0.2)                                                        # «Inizia gratis»
