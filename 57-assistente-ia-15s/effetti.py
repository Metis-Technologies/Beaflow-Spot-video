"""Effetti sonori dello spot 57 «Assistente IA» (ossatura E, stile Motion): uno per ogni evento di sorgente/scena.html.
s = traccia degli effetti, a = strumenti/motore/audio.py."""


def effetti(s, a):
    put = a.put
    put(s, a.pop(784), 0.05, 0.08); put(s, a.tick(1400), 0.12, 0.05)                   # il cartello si appende
    for k in range(30): put(s, a.key(), 0.3 + k * 0.0625, 0.05)                    # si cerca nel menu
    put(s, a.riser(0.5), 2.35, 0.1); put(s, a.whoosh(0.5), 2.45, 0.1); put(s, a.impact(), 2.85, 0.14)   # la camera entra
    put(s, a.key(), 3.10, 0.05)
    put(s, a.key(), 3.15, 0.05)
    put(s, a.key(), 3.20, 0.05)
    put(s, a.key(), 3.25, 0.05)
    put(s, a.key(), 3.30, 0.05)
    put(s, a.key(), 3.35, 0.05)
    put(s, a.key(), 3.40, 0.05)
    put(s, a.key(), 3.45, 0.05)
    put(s, a.key(), 3.50, 0.05)
    put(s, a.key(), 3.55, 0.05)
    put(s, a.key(), 3.60, 0.05)
    put(s, a.key(), 3.65, 0.05)
    put(s, a.key(), 3.70, 0.05)
    put(s, a.key(), 3.75, 0.05)
    put(s, a.key(), 3.80, 0.05)
    put(s, a.key(), 3.85, 0.05)
    put(s, a.key(), 3.90, 0.05)
    put(s, a.key(), 3.95, 0.05)
    put(s, a.key(), 4.00, 0.05)
    put(s, a.key(), 4.05, 0.05)
    put(s, a.key(), 4.10, 0.05)
    put(s, a.key(), 4.15, 0.05)
    put(s, a.key(), 4.20, 0.05)
    put(s, a.key(), 4.25, 0.05)
    put(s, a.key(), 4.30, 0.05)
    put(s, a.key(), 4.35, 0.05)
    put(s, a.key(), 4.40, 0.05)
    put(s, a.key(), 4.45, 0.05)
    put(s, a.key(), 4.50, 0.05)
    put(s, a.key(), 4.55, 0.05)
    put(s, a.pop(784), 3.05, 0.07)
    put(s, a.tick(900), 4.9, 0.05)
    put(s, a.riser(0.6), 5.5, 0.1); put(s, a.whoosh(0.6), 5.75, 0.08)
    put(s, a.pop(988), 6.35, 0.07)
    put(s, a.big_pop(), 7.2, 0.08)
    put(s, a.pop(880), 7.4, 0.07); put(s, a.pop(940), 7.52, 0.07); put(s, a.pop(1000), 7.64, 0.07); put(s, a.pop(1060), 7.76, 0.07)
    put(s, a.click(), 10.7, 0.18); put(s, a.pop(988), 10.72, 0.06)
    put(s, a.ding(1318.5), 11.0, 0.08)
    put(s, a.ding(1568), 11.35, 0.12)
    put(s, a.riser(0.5), 12.32, 0.12); put(s, a.impact(), 12.85, 0.34); put(s, a.shimmer(1318.5), 12.9, 0.1)
    put(s, a.click(), 13.6, 0.2)                                                        # «Inizia gratis»
