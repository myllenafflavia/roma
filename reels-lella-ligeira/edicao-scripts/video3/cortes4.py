import json, glob, subprocess, re
P = json.load(open('palavras.json')); FILES = sorted(P)
PRE, POS = 0.05, 0.08
cortes, palavras, t = [], [], 0.0
for fi, f in enumerate(FILES):
    W = P[f]
    out = subprocess.run(['ffmpeg', '-hide_banner', '-i', f, '-af', 'silencedetect=noise=-33dB:d=0.18', '-f', 'null', '-'], capture_output=True, text=True).stderr
    v = [float(x) for x in re.findall(r'silence_(?:start|end): ([\d.]+)', out)]
    sil = list(zip(v[0::2], v[1::2]))
    a, b = W[0][0], W[-1][1]
    tre, cur = [], a
    for s, e in sil:
        if s > cur + 0.05 and e < b: tre.append((cur, s)); cur = e
    tre.append((cur, b))
    tre = [(x, y) for x, y in tre if y - x > 0.12]
    loc = []
    for k, (x, y) in enumerate(tre):
        x0, y0 = max(0, x - PRE), y + (0.5 if fi == len(FILES) - 1 and k == len(tre) - 1 else POS)
        loc.append({'arq': fi, 'src': round(x0, 3), 'dur': round(y0 - x0, 3), 'ini': round(t, 3)}); t += y0 - x0
    def mapa(xx):
        best = None
        for c in loc:
            if c['src'] <= xx <= c['src'] + c['dur']: return c['ini'] + xx - c['src']
            d = abs(xx - c['src']) if xx < c['src'] else xx - c['src'] - c['dur']
            v2 = c['ini'] if xx < c['src'] else c['ini'] + c['dur'] - 0.05
            if best is None or d < best[0]: best = (d, v2)
        return best[1]
    for s, e, w in W:
        ns = mapa(s); palavras.append([round(ns, 3), round(max(ns + 0.12, mapa(e)), 3), w])
    cortes += loc
m = []
for p in palavras:
    if m and (p[2].startswith('.') or p[2].startswith('-')): m[-1][2] += p[2]; m[-1][1] = p[1]
    else: m.append(p)
palavras = m
FIX = {'Lela': 'Lella', 'Roma': 'Romã', 'Bio.': 'bio.', 'pilota': 'pilota'}
for p in palavras:
    for k, v in FIX.items(): p[2] = p[2].replace(k, v)
    if 'romant' in p[2].lower(): p[2] = 'romaatomica@gmail.com'
    if p[2].startswith('contato.'): p[2] = 'contato@romaatomica.com.br'
palavras.sort()
for i in range(len(palavras) - 1): palavras[i + 1][0] = max(palavras[i + 1][0], palavras[i][0] + 0.05)
json.dump({'arquivos': FILES, 'cortes': cortes, 'palavras': palavras, 'duracao': round(t, 3)}, open('edicao.json', 'w'), ensure_ascii=False, indent=0)
print(round(t, 2), 's', len(cortes), 'cortes')
print(' '.join(p[2] for p in palavras if not re.match(r'^[\w\-À-ú,.?!]+$', p[2])))
