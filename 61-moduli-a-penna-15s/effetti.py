"""Effetti sonori dello spot 61 «Moduli a penna» (ossatura E, stile Motion): uno per ogni evento di sorgente/scena.html.
s = traccia degli effetti, a = strumenti/motore/audio.py."""


def effetti(s, a):
    put = a.put
    put(s, a.pop(784), 0.05, 0.08); put(s, a.tick(1400), 0.12, 0.05)                   # il cartello si appende
    for k in range(22): put(s, a.key(), 0.12 + k * 0.1, 0.03)                       # la penna scarabocchia
    put(s, a.riser(0.5), 2.35, 0.1); put(s, a.whoosh(0.5), 2.45, 0.1); put(s, a.impact(), 2.85, 0.14)   # la camera entra
    put(s, a.click(), 3.6, 0.18); put(s, a.pop(988), 3.62, 0.06)
    put(s, a.key(), 4.10, 0.04)
    put(s, a.key(), 4.16, 0.04)
    put(s, a.key(), 4.22, 0.04)
    put(s, a.key(), 4.29, 0.04)
    put(s, a.key(), 4.35, 0.04)
    put(s, a.key(), 4.41, 0.04)
    put(s, a.key(), 4.47, 0.04)
    put(s, a.key(), 4.54, 0.04)
    put(s, a.key(), 4.60, 0.04)
    put(s, a.key(), 4.66, 0.04)
    put(s, a.key(), 4.72, 0.04)
    put(s, a.key(), 4.79, 0.04)
    put(s, a.key(), 4.85, 0.04)
    put(s, a.key(), 4.91, 0.04)
    put(s, a.key(), 4.97, 0.04)
    put(s, a.key(), 5.05, 0.04)
    put(s, a.key(), 5.11, 0.04)
    put(s, a.key(), 5.17, 0.04)
    put(s, a.key(), 5.24, 0.04)
    put(s, a.key(), 5.30, 0.04)
    put(s, a.key(), 5.36, 0.04)
    put(s, a.key(), 5.42, 0.04)
    put(s, a.click(), 7.1, 0.18); put(s, a.pop(988), 7.12, 0.06)
    put(s, a.ding(1318.5), 7.15, 0.06)
    put(s, a.click(), 8.2, 0.18); put(s, a.pop(988), 8.22, 0.06)
    put(s, a.riser(0.6), 8.95, 0.1); put(s, a.whoosh(0.6), 9.20, 0.08)
    put(s, a.pop(880), 9.85, 0.07); put(s, a.pop(988), 10.7, 0.07)
    put(s, a.ding(1568), 11.3, 0.12)
    put(s, a.riser(0.5), 12.32, 0.12); put(s, a.impact(), 12.85, 0.34); put(s, a.shimmer(1318.5), 12.9, 0.1)
    put(s, a.click(), 13.6, 0.2)                                                        # «Inizia gratis»
