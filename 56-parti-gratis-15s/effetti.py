"""Effetti sonori dello spot 56 «Parti gratis» (ossatura E, stile Motion): uno per ogni evento di sorgente/scena.html.
s = traccia degli effetti, a = strumenti/motore/audio.py."""


def effetti(s, a):
    put = a.put
    put(s, a.pop(784), 0.05, 0.08); put(s, a.tick(1400), 0.12, 0.05)                   # il cartello si appende
    for t in (0.6, 1.3, 2.0): put(s, a.whoosh(0.3), t, 0.05); put(s, a.tick(1500), t + 0.15, 0.04)  # il cartellino oscilla
    put(s, a.riser(0.5), 2.35, 0.1); put(s, a.whoosh(0.5), 2.45, 0.1); put(s, a.impact(), 2.85, 0.14)   # la camera entra
    put(s, a.big_pop(), 3.15, 0.1)
    put(s, a.click(), 5.42, 0.18); put(s, a.pop(988), 5.44, 0.06)
    put(s, a.coin(), 5.5, 0.1)
    put(s, a.riser(0.6), 5.55, 0.1); put(s, a.whoosh(0.6), 5.80, 0.08)
    put(s, a.pop(880), 6.4, 0.07); put(s, a.pop(940), 6.95, 0.07); put(s, a.pop(1000), 7.5, 0.07)
    put(s, a.pop(880), 7.2, 0.07); put(s, a.pop(940), 7.38, 0.07)
    put(s, a.whoosh(0.4), 9.9, 0.06)
    put(s, a.pop(880), 10.2, 0.07); put(s, a.pop(1175), 10.75, 0.07)
    put(s, a.pop(988), 11.1, 0.07)
    put(s, a.ding(1568), 11.5, 0.12)
    put(s, a.riser(0.5), 12.32, 0.12); put(s, a.impact(), 12.85, 0.34); put(s, a.shimmer(1318.5), 12.9, 0.1)
    put(s, a.click(), 13.6, 0.2)                                                        # «Inizia gratis»
