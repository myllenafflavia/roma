#!/usr/bin/env python3
"""Monta o índice de patrocínios pela Lei Rouanet (SALIC) das empresas da base.

Uso: python3 tools/indice_salic.py --cnpjs lista.txt --saida docs/data/salic.json [--desde 2019-01-01]

Para cada CNPJ, procura no SALIC todos os incentivadores com a mesma raiz (matriz e filiais),
conta as doações de cada um (a API lista da mais antiga para a mais nova, sem total) e baixa
as mais recentes. Guarda, por raiz de CNPJ: total doado, data da última doação e os projetos
patrocinados desde --desde, somados por PRONAC. Dados públicos do Ministério da Cultura.
"""
import argparse, concurrent.futures as cf, json, os, sys, time, urllib.parse, urllib.request

API = 'https://api.salic.cultura.gov.br/api/v1'


def get(caminho, tentativas=3):
    for i in range(tentativas):
        try:
            req = urllib.request.Request(API + caminho, headers={'Accept': 'application/json', 'User-Agent': 'captacao-indice/1.0'})
            with urllib.request.urlopen(req, timeout=90) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return None
            time.sleep(2 + 3 * i)
        except Exception:
            time.sleep(2 + 3 * i)
    return None


def doacoes(cnpj, pagina=1):
    d = get(f'/incentivadores/{cnpj}/doacoes?limit={pagina}&offset=0')
    return d


def tem(cnpj, off):
    d = get(f'/incentivadores/{cnpj}/doacoes?limit=1&offset={off}')
    return bool(d and d.get('_embedded', {}).get('doacoes'))


def contar(cnpj):
    """Número de doações por busca exponencial + binária (a API não informa o total)."""
    if not tem(cnpj, 0):
        return 0
    hi = 64
    while tem(cnpj, hi):
        hi *= 4
        if hi > 400000:
            break
    lo = hi // 4 if hi > 64 else 0
    while hi - lo > 1:
        m = (lo + hi) // 2
        if tem(cnpj, m):
            lo = m
        else:
            hi = m
    return lo + 1


def recentes(cnpj, n, quantas=100):
    off = max(0, n - quantas)
    d = get(f'/incentivadores/{cnpj}/doacoes?limit={quantas}&offset={off}')
    return (d or {}).get('_embedded', {}).get('doacoes', [])


def raiz(cnpj_raiz, desde):
    d = get(f'/incentivadores?cgccpf={cnpj_raiz}&limit=100')
    incs = [x for x in (d or {}).get('_embedded', {}).get('incentivadores', []) if x.get('cgccpf', '').startswith(cnpj_raiz) and len(x['cgccpf']) == 14]
    if not incs:
        return None
    total = sum(float(x.get('total_doado') or 0) for x in incs)
    projetos, ultima = {}, ''
    for x in sorted(incs, key=lambda x: -float(x.get('total_doado') or 0))[:6]:
        if float(x.get('total_doado') or 0) <= 0:
            continue
        n = contar(x['cgccpf'])
        for dv in recentes(x['cgccpf'], n):
            dt = dv.get('data_recibo') or ''
            ultima = max(ultima, dt)
            if dt < desde:
                continue
            p = projetos.setdefault(dv['PRONAC'], {'pronac': dv['PRONAC'], 'nome': (dv.get('nome_projeto') or '').strip(), 'valor': 0.0, 'data': ''})
            p['valor'] += float(dv.get('valor') or 0)
            p['data'] = max(p['data'], dt)
    lista = sorted(projetos.values(), key=lambda p: p['data'], reverse=True)[:25]
    return {'t': round(total, 2), 'u': ultima, 'n': len(incs), 'p': [[p['pronac'], p['nome'], round(p['valor'], 2), p['data']] for p in lista]}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--cnpjs', required=True)
    ap.add_argument('--saida', default='docs/data/salic.json')
    ap.add_argument('--desde', default='2019-01-01')
    ap.add_argument('--paralelo', type=int, default=8)
    a = ap.parse_args()
    raizes = sorted({''.join(ch for ch in l if ch.isdigit())[:8] for l in open(a.cnpjs) if len(''.join(ch for ch in l if ch.isdigit())) >= 8})
    atual = json.load(open(a.saida))['r'] if os.path.exists(a.saida) else {}
    feitas = set(atual) | set(json.load(open(a.saida)).get('sem', [])) if os.path.exists(a.saida) else set()
    sem = set(json.load(open(a.saida)).get('sem', [])) if os.path.exists(a.saida) else set()
    faltam = [r for r in raizes if r not in feitas]
    print(f'{len(raizes)} raízes, {len(faltam)} a consultar', flush=True)
    t0 = time.time()

    def salvar():
        json.dump({'gerado': time.strftime('%Y-%m-%d'), 'desde': a.desde, 'fonte': 'SALIC, Ministério da Cultura (api.salic.cultura.gov.br)', 'r': atual, 'sem': sorted(sem)},
                  open(a.saida, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))

    with cf.ThreadPoolExecutor(a.paralelo) as ex:
        futs = {ex.submit(raiz, r, a.desde): r for r in faltam}
        for i, f in enumerate(cf.as_completed(futs), 1):
            r = futs[f]
            try:
                v = f.result()
            except Exception as e:
                print('erro', r, e, flush=True); continue
            if v:
                atual[r] = v
            else:
                sem.add(r)
            if i % 20 == 0:
                salvar(); print(f'[{int(time.time() - t0)}s] {i}/{len(faltam)}, {len(atual)} com Rouanet', flush=True)
    salvar()
    print(f'pronto: {len(atual)} raízes com patrocínio pela Lei Rouanet', flush=True)


if __name__ == '__main__':
    sys.exit(main())
