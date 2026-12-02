"""Effetti sonori dello spot 53 «Posti vuoti» (ossatura E, stile Motion): uno per ogni evento di sorgente/scena.html.
s = traccia degli effetti, a = strumenti/motore/audio.py."""


def effetti(s, a):
    put = a.put
    put(s, a.pop(784), 0.05, 0.08); put(s, a.tick(1400), 0.12, 0.05)                   # il cartello si appende
    for k, t in enumerate([0.6, 1.3, 2.0]): put(s, a.tick(700 + 80 * k), t, 0.06)     # i buchi lampeggiano
    put(s, a.riser(0.5), 2.35, 0.1); put(s, a.whoosh(0.5), 2.45, 0.1); put(s, a.impact(), 2.85, 0.14)   # la camera entra
    put(s, a.click(), 5.42, 0.18); put(s, a.pop(988), 5.44, 0.06)
    put(s, a.ding(1046.5), 5.46, 0.08)
    put(s, a.riser(0.6), 5.5, 0.1); put(s, a.whoosh(0.6), 5.75, 0.08)
    put(s, a.pop(880), 6.35, 0.07); put(s, a.pop(940), 6.4, 0.07); put(s, a.pop(1000), 6.45, 0.07); put(s, a.pop(1060), 6.5, 0.07); put(s, a.pop(1120), 6.55, 0.07); put(s, a.pop(1180), 6.6, 0.07)
    put(s, a.click(), 7.32, 0.18); put(s, a.pop(988), 7.34, 0.06)
    put(s, a.click(), 8.05, 0.18); put(s, a.pop(988), 8.07, 0.06)
    put(s, a.ding(1318.5), 8.12, 0.08)
    put(s, a.whoosh(0.5), 8.75, 0.07)
    put(s, a.whoosh(0.4), 9.50, 0.07); put(s, a.impact(), 9.86, 0.16)
    put(s, a.pop(880), 10.55, 0.07); put(s, a.pop(940), 10.95, 0.07)
    put(s, a.ding(1568), 11.5, 0.12)
    put(s, a.riser(0.5), 12.32, 0.12); put(s, a.impact(), 12.85, 0.34); put(s, a.shimmer(1318.5), 12.9, 0.1)
    put(s, a.click(), 13.6, 0.2)                                                        # «Inizia gratis»
