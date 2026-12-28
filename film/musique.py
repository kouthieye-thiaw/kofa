#!/usr/bin/env python3
"""Musique et bruitages du film KOFA, entièrement synthétisés.
La musique se construit comme la page : une couche sonore de plus à chaque couche visuelle.
  /usr/bin/python3 musique.py     écrit out/musique.wav et complète les bruitages de timing.json
  puis : /usr/bin/python3 ~/.claude/skills/motion-design/scripts/son.py --musique out/musique.wav"""
import json, pathlib, wave
import numpy as np
D = pathlib.Path(__file__).parent; T = json.loads((D / 'timing.json').read_text()); B = {b['id']: b['t'] for b in T['beats']}
SR = 48000; N = round(T['duration'] * SR); R = np.random.default_rng(7); hz = lambda n: 440 * 2 ** ((n - 69) / 12); tps = lambda s: np.arange(int(s * SR)) / SR
seche, envoi, bus = np.zeros((N, 2)), np.zeros((N, 2)), np.zeros((N, 2))          # bus = ce qui respire avec la grosse caisse
def pose(x, t, g=1., pan=0., rev=0., dest=seche):
    i = round(t * SR); n = min(len(x), N - i)
    if n <= 0 or i < 0: return
    a = (pan + 1) * np.pi / 4; st = np.outer(x[:n] * g, [np.cos(a), np.sin(a)]) * 1.2; dest[i:i + n] += st
    if rev: envoi[i:i + n] += st * rev
def filtre(x, bas=0, haut=0):
    F, f = np.fft.rfft(x), np.fft.rfftfreq(len(x), 1 / SR)
    if bas: F *= (f > 0) / (1 + (bas / np.maximum(f, 1)) ** 4)
    if haut: F /= 1 + (f / haut) ** 4
    return np.fft.irfft(F, len(x))
scie = lambda f, t, ph=0.: 2 * ((f * t + ph) % 1) - 1
fin = lambda x, d=.02: np.concatenate([x[:-int(d * SR)], x[-int(d * SR):] * np.linspace(1, 0, int(d * SR))])

def caisse():
    t = tps(.42); return np.sin(2 * np.pi * np.cumsum(46 + 120 * np.exp(-t * 34)) / SR) * np.exp(-t * 8.5) + .25 * filtre(R.standard_normal(len(t)), 2000) * np.exp(-t * 220)
def clap():
    t = tps(.3); x = filtre(R.standard_normal(len(t)), 900, 6500); e = sum(np.exp(-np.maximum(t - d, 0) * 150) * (t >= d) for d in (0, .011, .022)) + 1.3 * np.exp(-np.maximum(t - .03, 0) * 20) * (t >= .03); return x * e * .3
def charley(ouvert=False):
    t = tps(.22 if ouvert else .06); return filtre(R.standard_normal(len(t)), 7500) * np.exp(-t * (18 if ouvert else 75)) * .5
def basse(n, d):
    t = tps(d); f = hz(n); return fin((np.sin(2 * np.pi * f * t) + .45 * filtre(scie(f, t), 0, 420)) * np.minimum(1, t / .006) * np.exp(-t * 1.8))
def nappe(ns, d, haut):
    t = tps(d + .5); e = np.minimum(1, t / .12) * np.clip((d + .5 - t) / .5, 0, 1); G = []
    for c in (-1, 1): G.append(filtre(sum(scie(hz(n) * (1 + c * k * .0022), t, R.random()) for n in ns for k in (1, 2.3)), 180, haut) * e / len(ns) / 2)
    return np.stack(G, 1)
def pince(n, d=.5, brille=1.):
    t = tps(d); f = hz(n); return fin(sum(np.sin(2 * np.pi * f * k * t) * brille ** k / k ** 1.25 * np.exp(-t * (6 + 3.4 * k)) for k in range(1, 8)) * np.minimum(1, t / .002))
def pose2(x, t, g, rev=0., dest=bus):
    i = round(t * SR); n = min(len(x), N - i)
    if n > 0: dest[i:i + n] += x[:n] * g; envoi[i:i + n] += x[:n] * g * rev
CAISSE, CLAP = caisse(), clap()

# grille : 120 BPM, une mesure = 2 s. Fa# mineur lumineux : ré, la, mi, fa#m
ACC = [([62, 66, 69, 73], 38), ([61, 64, 69, 73], 45 - 12), ([64, 68, 71, 75], 40), ([61, 66, 69, 73], 42 - 12)]
acc = lambda t: ACC[int(t // 2) % 4]
dans = lambda t, a, b: B.get(a, a) - 1e-6 <= t < B.get(b, b) - 1e-6
coups = []
for q in range(int(T['duration'] * 8)):                                             # pas de croche pointée fine : 1/8 s
    t = q / 8; ns, ba = acc(t); noire, croche = q % 4 == 0, q % 2 == 0
    vide = dans(t, 'saut2', 'ferme') or dans(t, 13.75, 'pente1') or dans(t, 'saut4', 'O') or dans(t, 0, 'couche1') or t >= B['carte']
    plein = dans(t, 'face', 'langue') or dans(t, 'O', 'carte')
    if not vide:
        if noire and not dans(t, 'langue', 'en'): coups.append(t); pose(CAISSE, t, .95)
        if q % 8 == 4 and (dans(t, 'couche2', 'saut2') or plein or dans(t, 'en', 'saut4')): pose(CLAP, t, .8, rev=.25)
        if dans(t, 'couche5', 'saut2') or plein or dans(t, 'en', 'saut4'):
            pose(charley(q % 4 == 2), t, .34 if q % 4 == 2 else .16 + .06 * (q % 2 == 0), .25)
        if (dans(t, 'couche2', 'saut2') or plein or dans(t, 'langue', 'saut4')) and q % 8 in (0, 3, 6): pose(basse(ba + (12 if q % 16 == 14 else 0), .34), t, .62, dest=bus)
    if dans(t, 'couche4', 'saut2') or plein or dans(t, 'en', 'saut4'):
        n = (ns + [ns[0] + 12, ns[1] + 12])[[0, 2, 4, 1, 3, 5, 2, 4][q % 8]] + 12; pose(pince(n, .4, .92), t, .2, .5 * np.sin(q * 1.7), .45); pose(pince(n, .35, .8), t + .375, .075, -.5 * np.sin(q * 1.7), .4)
    elif croche and t < B['saut1']: n = ns[(q // 2) % 4] + 12; pose(pince(n, .6, .75 if t < B['relief'] else .95), t, .15 if t < B['relief'] else .24, .4 * np.sin(q), .6)
    elif croche and (dans(t, 13.75, 'pente1') or dans(t, 'langue', 'en')): pose(pince(ns[(q // 2) % 4] + 12, .6, .85), t, .2, .4 * np.sin(q), .6)
for m in range(int(T['duration'] // 2)):                                             # nappes, plus claires quand la page est ouverte
    t = m * 2.; ns, ba = acc(t); f = 700 if t < 2 else 2600 if t < 4 else 900 if t < B['couche3'] - 1 else 3200 if t < 26 else 1800 if t < 28 else 3400
    pose2(nappe(ns, 2, f), t, .30 if t >= 2 else .16, .35)
for a, b in (('saut1', 'couche1'), ('saut2', 'ferme'), ('saut3', 'pente1'), ('saut4', 'O')):   # montées de souffle avant chaque chute
    d = B[b] - B[a]; t = tps(d); x = R.standard_normal(len(t)); hf = filtre(x, 1500, 9000) * (t / d) ** 2.4 + filtre(x, 300, 1500) * (t / d) ** 1.4 * .5; pose(fin(hf, .01), B[a], .16, rev=.3)
    f = 180 * 2 ** (2.2 * t / d); pose(fin(np.sin(2 * np.pi * np.cumsum(f) / SR) * (t / d) ** 2, .01), B[a], .1, rev=.3)
for q, t in enumerate(np.arange(B['A'] - .0, B['O'], .0625)): pose(CLAP, t, .12 + .4 * (q / 8) ** 2, rev=.2)      # roulement avant le O
for i, n in enumerate((62, 66, 69, 74, 78, 81)): pose(pince(n + 12, 2.6, .9), B['logo'] + i * .0625, .26, -.5 + i * .2, .8)   # signature : arpège qui monte
pose2(nappe([50, 57, 62, 66, 69], 2.6, 1800), B['carte'], .5, .5); pose(basse(38, 2.6), B['logo'], .5)

t = tps(2.4); ri = np.stack([filtre(R.standard_normal(len(t)), 350, 6000) * np.exp(-t * 2.9) * (t > .012) for _ in 'GD'], 1); ri /= np.sqrt((ri ** 2).sum(0)); n = N + len(t)
rev = np.fft.irfft(np.fft.rfft(envoi, n, axis=0) * np.fft.rfft(ri, n, axis=0), n, axis=0)[:N] * .5
c = np.arange(N) / SR; pompe = np.ones(N)
for k in coups: s = c - k; w = (s >= 0) & (s < .5); pompe[w] = np.minimum(pompe[w], 1 - .62 * np.exp(-s[w] / .11))
x = seche + (bus + rev) * pompe[:, None]; x[-int(.9 * SR):] *= np.linspace(1, 0, int(.9 * SR))[:, None] ** 1.4; x = np.tanh(x / np.abs(x).max() * 1.9) * .8
(D / 'out').mkdir(exist_ok=True)
with wave.open(str(D / 'out/musique.wav'), 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype('<i2').tobytes())

# bruitages : un par geste visible
E = []; ev = lambda b, son, note=None, gain=.5, pan=0, len=None, dt=0: E.append({k: v for k, v in dict(t=round((B[b] if b in B else b) + dt, 4), son=son, nom=b if b in B else None, note=note, gain=gain, pan=pan, len=len).items() if v is not None})
ev('clic', 'clic', 92, .7, .2); ev('relief', 'impact', 33, .95); ev('relief', 'souffle', 66, .35, len=.45)
for i, (n, p) in enumerate(((62, -.2), (66, .3), (69, .4), (73, -.3), (78, .4))): ev(f'couche{i + 1}', 'impact', 38 + i * 2, .62, p); ev(f'couche{i + 1}', 'cloche', n + 12, .3, p, 1.2)
ev('ferme', 'impact', 29, 1.0); ev('ferme', 'souffle', 62, .4, len=.5); ev('accueil', 'souffle', 74, .3, len=.5, dt=.35)
for i, p in enumerate((.1, -.3, .1, -.4)): ev(f'pente{i + 1}', 'impact', 36 + 2 * (i % 2), .7, p)
for b, n in (('identite', 74), ('dev', 78), ('motion', 81), ('shop', 76), ('seo', 83)): ev(b, 'impact', 35, .72, .2); ev(b, 'souffle', 72, .28, len=.3, dt=.12); ev(b, 'cloche', n, .2, .3, 1.)
for i in range(14): ev(round(B['dev'] + .1 + i * .07, 3), 'clic', 88 + (i * 5) % 7, .16 + .05 * (i % 3 == 0), -.2 + .02 * i)
ev(round(B['shop'] + .5, 3), 'clic', 84, .5, .2); ev(round(B['shop'] + 1, 3), 'cloche', 88, .45, .6, .9); ev(round(B['seo'] + 1.0, 3), 'cloche', 90, .3, .2, .8)
ev('fr', 'impact', 40, .6, -.3); ev('en', 'clic', 90, .7); ev('en', 'souffle', 76, .35, .3, .35, .12)
for b, p in (('K', -.6), ('F', .2), ('A', .6)): ev(b, 'impact', 33, .9, p)
ev('O', 'impact', 26, 1.0); ev('O', 'cloche', 69, .4, -.1, 2.); ev('carte', 'souffle', 78, .3, len=.5, dt=.3); ev('logo', 'impact', 38, .5, -.3)
T['events'] = sorted(E, key=lambda e: e['t']); txt = json.dumps({k: v for k, v in T.items() if k not in ('beats', 'events')}, ensure_ascii=False)[:-1]
l = lambda L: '[\n' + ',\n'.join('    ' + json.dumps(e, ensure_ascii=False) for e in L) + '\n  ]'
(D / 'timing.json').write_text(txt + ',\n  "beats": ' + l(T['beats']) + ',\n  "events": ' + l(T['events']) + '\n}\n')
print('out/musique.wav', T['duration'], 's,', len(E), 'bruitages')
