import json
W = json.load(open('palavras.json'))
for w in W:
    if w[2] == 'fazendo' and 41 < w[0] < 46: w[0], w[1] = 43.9, 44.5
    if w[2] == 'entrega' and 41 < w[0] < 46: w[0], w[1] = 44.5, 45.6
SEG = [(5.42,10.94),(14.58,18.36),(23.02,28.08),(33.90,37.60),(41.43,42.78),(43.83,47.36),(52.46,56.74),(59.42,62.06),(64.93,67.05),
       (76.54,80.13),(83.56,84.60),(87.66,90.44),(102.17,106.66),(127.75,131.49),(133.66,136.44),(139.50,142.28),(145.44,146.28),
       (150.75,153.55),(157.45,160.19),(163.30,167.22),(168.78,169.62)]
PRE, POS = 0.12, 0.22
FIX = {'Roma': 'Romã', 'e junto': None}
cortes, palavras, t = [], [], 0.0
for i, (a, b) in enumerate(SEG):
    a0, b0 = a - PRE, b + (0.9 if i == len(SEG) - 1 else POS)
    cortes.append({'src': round(a0, 3), 'dur': round(b0 - a0, 3), 'ini': round(t, 3)})
    ws = [w for w in W if a - 0.6 <= w[0] < b and w[1] > a]
    for (s, e, txt) in ws:
        s = max(s, a); e = min(max(e, s + 0.12), b0)
        palavras.append([round(t + s - a0, 3), round(t + e - a0, 3), txt])
    t += b0 - a0
# correções de transcrição
for p in palavras:
    p[2] = p[2].replace('Roma', 'Romã')
for i, p in enumerate(palavras):
    if p[2] == 'e' and i + 1 < len(palavras) and palavras[i + 1][2] == 'junto' and palavras[i - 1][2] == 'topou':
        p[2] = 'ir'
json.dump({'cortes': cortes, 'palavras': palavras, 'duracao': round(t, 3)}, open('edicao.json', 'w'), ensure_ascii=False, indent=0)
print(round(t, 2), len(palavras))
