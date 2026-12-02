"""Effetti sonori dello spot 54 «Chi non arriva» (ossatura E, stile Motion): uno per ogni evento di sorgente/scena.html.
s = traccia degli effetti, a = strumenti/motore/audio.py."""


def effetti(s, a):
    put = a.put
    put(s, a.pop(784), 0.05, 0.08); put(s, a.tick(1400), 0.12, 0.05)                   # il cartello si appende
    for t in (0.6, 1.3, 2.0): put(s, a.tick(1200), t, 0.05); put(s, a.tick(900), t + 0.12, 0.03)   # l'orologio
    put(s, a.riser(0.5), 2.35, 0.1); put(s, a.whoosh(0.5), 2.45, 0.1); put(s, a.impact(), 2.85, 0.14)   # la camera entra
    put(s, a.ding(1046.5), 3.3, 0.04); put(s, a.buzz(), 3.3, 0.03)
    put(s, a.ding(1174.7), 4.3, 0.04); put(s, a.buzz(), 4.3, 0.03)
    put(s, a.click(), 5.42, 0.18); put(s, a.pop(988), 5.44, 0.06)
    put(s, a.riser(0.6), 5.5, 0.1); put(s, a.whoosh(0.6), 5.75, 0.08)
    put(s, a.click(), 7.0, 0.09); put(s, a.pop(988), 7.02, 0.06)
    put(s, a.click(), 8.0, 0.09); put(s, a.pop(988), 8.02, 0.06)
    put(s, a.coin(), 8.1, 0.05)
    put(s, a.whoosh(0.5), 8.75, 0.07)
    put(s, a.whoosh(0.4), 9.50, 0.07); put(s, a.impact(), 9.86, 0.16)
    put(s, a.tick(500), 10.35, 0.04)
    put(s, a.whoosh(0.5), 10.95, 0.04); put(s, a.ding(1318.5), 10.98, 0.035)
    put(s, a.pop(1046), 11.45, 0.08)
    put(s, a.ding(1568), 11.75, 0.12)
    put(s, a.riser(0.5), 12.32, 0.12); put(s, a.impact(), 12.85, 0.34); put(s, a.shimmer(1318.5), 12.9, 0.1)
    put(s, a.click(), 13.6, 0.2)                                                        # «Inizia gratis»
