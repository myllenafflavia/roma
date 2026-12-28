# Uso: python3 -I analisar.py palavras.json
# Leitura critica da transcricao: aponta o que provavelmente deve sair.
# Marca: palavras repetidas em sequencia (gagueira), muletas, frases repetidas (varias tomadas),
# pausas longas e tempo morto no comeco e no fim. Imprime um relatorio e grava analise.json.
import json, re, sys
W = json.load(open(sys.argv[1], encoding='utf-8'))
norm = lambda s: re.sub(r'[^\wÀ-ÿ]', '', s.lower())
MULETAS = {'é', 'hum', 'ah', 'eh', 'né', 'tipo', 'então', 'assim', 'aí', 'ééé', 'ahn', 'uhm'}
achados = {'repetidas': [], 'muletas': [], 'tomadas': [], 'pausas': []}
for i in range(1, len(W)):
    if norm(W[i][2]) and norm(W[i][2]) == norm(W[i - 1][2]) and len(norm(W[i][2])) > 1:
        achados['repetidas'].append({'t': W[i - 1][0], 'palavra': W[i][2], 'corte': [W[i - 1][0], W[i][0]]})
    if norm(W[i][2]) in MULETAS and norm(W[i][2]) not in ('então',):
        achados['muletas'].append({'t': W[i][0], 'palavra': W[i][2], 'corte': [W[i][0], W[i][1]]})
    gap = W[i][0] - W[i - 1][1]
    if gap > 0.55: achados['pausas'].append({'t': W[i - 1][1], 'dur': round(gap, 2)})
# frases repetidas: sequencia de 4 palavras que reaparece mais de 3 s depois = outra tomada do mesmo trecho
n = 4; vistos = {}
for i in range(len(W) - n + 1):
    chave = ' '.join(norm(w[2]) for w in W[i:i + n])
    if not chave.strip(): continue
    if chave in vistos and W[i][0] - vistos[chave] > 3:
        achados['tomadas'].append({'frase': ' '.join(w[2] for w in W[i:i + n]), 'primeira': round(vistos[chave], 1), 'repete_em': round(W[i][0], 1)})
    vistos.setdefault(chave, W[i][0])
ini, fim = W[0][0], W[-1][1]
print(f'fala de {ini:.1f}s a {fim:.1f}s ({len(W)} palavras)')
print(f'  tempo morto antes da primeira palavra: {ini:.1f}s' + ('  -> cortar' if ini > 0.6 else ''))
for k, tit in [('repetidas', 'Palavras repetidas em sequencia (cortar a primeira)'), ('muletas', 'Muletas (cortar se nao forem parte da graca)'),
               ('tomadas', 'Frases que se repetem (provavel outra tomada: ficar so com a melhor, em geral a ultima)'), ('pausas', 'Pausas acima de 0,55 s')]:
    print(f'\n{tit}: {len(achados[k])}')
    for a in achados[k][:25]: print('  ', a)
json.dump(achados, open('analise.json', 'w'), ensure_ascii=False, indent=1)
