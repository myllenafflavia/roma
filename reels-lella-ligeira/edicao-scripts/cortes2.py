import json
W = json.load(open('palavras.json'))
for w in W:
    if w[2] == 'fazendo' and 41 < w[0] < 46: w[0], w[1] = 43.9, 44.5
    if w[2] == 'entrega' and 41 < w[0] < 46: w[0], w[1] = 44.5, 45.6
SEG = [(5.42,10.94),(14.58,18.36),(23.02,28.08),(33.90,37.60),(41.43,42.78),(43.83,47.36),(52.46,56.74),(59.42,62.06),(64.93,67.05),
       (76.54,80.13),(83.56,84.60),(87.66,90.44),(102.17,106.66),(127.75,131.49),(133.66,136.44),(139.50,142.28),(145.44,146.28),
       (150.75,153.55),(157.45,160.19),(163.30,167.22),(168.78,169.62)]
SIL = [tuple(map(float, l.split())) for l in open('silencios.txt') if len(l.split()) == 2]
PRE, POS = 0.04, 0.07
# trechos de fala: cada segmento menos os silêncios internos
trechos = []
for a, b in SEG:
    cur = a
    for s, e in SIL:
        if s > cur + 0.05 and e < b and s < b:
            trechos.append((cur, s)); cur = e
    trechos.append((cur, b))
trechos = [(a, b) for a, b in trechos if b - a > 0.12]
cortes, t = [], 0.0
for i, (a, b) in enumerate(trechos):
    a0, b0 = a - PRE, b + (0.6 if i == len(trechos) - 1 else POS)
    cortes.append({'src': round(a0, 3), 'dur': round(b0 - a0, 3), 'ini': round(t, 3)})
    t += b0 - a0
def mapa(x):
    best = None
    for c in cortes:
        if c['src'] <= x <= c['src'] + c['dur']: return c['ini'] + x - c['src']
        d = c['src'] - x if x < c['src'] else x - c['src'] - c['dur']
        if best is None or d < best[0]: best = (d, c['ini'] + (0 if x < c['src'] else c['dur'] - 0.05))
    return best[1]
palavras = []
for a, b in SEG:
    for s, e, txt in W:
        if a - 0.6 <= s < b and e > a:
            ns = mapa(max(s, a)); ne = max(ns + 0.12, mapa(min(e, b)))
            palavras.append([round(ns, 3), round(ne, 3), txt.replace('Roma', 'Romã')])
palavras.sort()
for i, p in enumerate(palavras):
    if p[2] == 'e' and i + 1 < len(palavras) and palavras[i + 1][2] == 'junto' and palavras[i - 1][2] == 'topou': p[2] = 'ir'
for i in range(len(palavras) - 1):  # monotônico
    palavras[i + 1][0] = max(palavras[i + 1][0], palavras[i][0] + 0.05)
json.dump({'cortes': cortes, 'palavras': palavras, 'duracao': round(t, 3)}, open('edicao.json', 'w'), ensure_ascii=False, indent=0)
print(round(t, 2), 'seg', len(cortes), 'cortes')
