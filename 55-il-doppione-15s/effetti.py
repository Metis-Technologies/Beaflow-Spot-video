"""Effetti sonori dello spot 55 «Il doppione» (ossatura E, stile Motion): uno per ogni evento di sorgente/scena.html.
s = traccia degli effetti, a = strumenti/motore/audio.py."""


def effetti(s, a):
    put = a.put
    put(s, a.pop(784), 0.05, 0.08); put(s, a.tick(1400), 0.12, 0.05)                   # il cartello si appende
    for t in (0.6, 1.3): put(s, a.whoosh(0.25), t, 0.05)
    put(s, a.impact(), 2.17, 0.2); put(s, a.buzz(), 2.17, 0.08)                         # lo scontro
    put(s, a.riser(0.5), 2.35, 0.1); put(s, a.whoosh(0.5), 2.45, 0.1); put(s, a.impact(), 2.85, 0.14)   # la camera entra
    put(s, a.pop(784), 3.2, 0.08)
    put(s, a.buzz(), 3.55, 0.1); put(s, a.tick(500), 3.6, 0.08)
    put(s, a.shimmer(1046.5), 5.35, 0.06)
    put(s, a.riser(0.6), 5.5, 0.1); put(s, a.whoosh(0.6), 5.75, 0.08)
    put(s, a.pop(880), 6.35, 0.07); put(s, a.pop(940), 6.4, 0.07); put(s, a.pop(1000), 6.45, 0.07); put(s, a.pop(1060), 6.5, 0.07); put(s, a.pop(1120), 6.55, 0.07); put(s, a.pop(1180), 6.6, 0.07)
    put(s, a.click(), 6.95, 0.18); put(s, a.pop(988), 6.97, 0.06)
    put(s, a.buzz(), 6.97, 0.08)
    put(s, a.click(), 7.7, 0.18); put(s, a.pop(988), 7.72, 0.06)
    put(s, a.click(), 8.35, 0.18); put(s, a.pop(988), 8.37, 0.06)
    put(s, a.ding(1318.5), 8.42, 0.08)
    put(s, a.buzz(), 10.0, 0.08); put(s, a.tick(500), 10.02, 0.08)
    put(s, a.click(), 10.75, 0.18); put(s, a.pop(988), 10.77, 0.06)
    put(s, a.pop(1046), 11.15, 0.08)
    put(s, a.ding(1568), 11.6, 0.12)
    put(s, a.riser(0.5), 12.32, 0.12); put(s, a.impact(), 12.85, 0.34); put(s, a.shimmer(1318.5), 12.9, 0.1)
    put(s, a.click(), 13.6, 0.2)                                                        # «Inizia gratis»
