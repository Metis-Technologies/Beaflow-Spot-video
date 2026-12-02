"""Effetti sonori dello spot 59 «Una sola agenda» (ossatura E, stile Motion): uno per ogni evento di sorgente/scena.html.
s = traccia degli effetti, a = strumenti/motore/audio.py."""


def effetti(s, a):
    put = a.put
    put(s, a.pop(784), 0.05, 0.08); put(s, a.tick(1400), 0.12, 0.05)                   # il cartello si appende
    for t in (0.6, 1.3, 2.0): put(s, a.tick(900), t, 0.06)
    put(s, a.impact(), 2.4, 0.16)                                                       # le tre agende si schiacciano
    put(s, a.riser(0.5), 2.35, 0.1); put(s, a.whoosh(0.5), 2.45, 0.1); put(s, a.impact(), 2.85, 0.14)   # la camera entra
    put(s, a.pop(880), 3.1, 0.07); put(s, a.pop(940), 3.35, 0.07); put(s, a.pop(1000), 3.6, 0.07); put(s, a.pop(1060), 3.85, 0.07)
    put(s, a.whoosh(0.6), 4.9, 0.06)
    put(s, a.riser(0.6), 5.5, 0.1); put(s, a.whoosh(0.6), 5.75, 0.08)
    put(s, a.pop(880), 6.6, 0.07); put(s, a.pop(940), 7.05, 0.07); put(s, a.pop(1000), 7.5, 0.07)
    put(s, a.whoosh(0.5), 9.65, 0.06); put(s, a.pop(988), 10.2, 0.08)
    put(s, a.whoosh(0.5), 10.1, 0.06); put(s, a.pop(1046), 10.65, 0.08)
    put(s, a.whoosh(0.5), 10.55, 0.06); put(s, a.pop(1175), 11.1, 0.08)
    put(s, a.ding(1568), 11.5, 0.12)
    put(s, a.riser(0.5), 12.32, 0.12); put(s, a.impact(), 12.85, 0.34); put(s, a.shimmer(1318.5), 12.9, 0.1)
    put(s, a.click(), 13.6, 0.2)                                                        # «Inizia gratis»
