#!/usr/bin/env python3
"""Coleta e-mails institucionais publicados nos sites oficiais das empresas do índice da Receita.

Uso:  python3 tools/coletar_emails_sites.py --uf SP --limite 3000 --saida docs/data/sites

Como funciona: o domínio de cada empresa vem do e-mail do cadastro da Receita (domínios de provedores
gratuitos como gmail e hotmail são ignorados). O script abre a página inicial e as páginas de contato,
imprensa, patrocínio e sustentabilidade do próprio site, e guarda os e-mails que a empresa publica ali.

Cuidados: respeita o robots.txt; só guarda e-mail do mesmo domínio da empresa; só guarda caixas de função
(contato, imprensa, marketing, patrocínio, comunicação...), nunca e-mail de pessoa; descarta fiscal,
financeiro, jurídico e afins. Cada e-mail guarda a página de onde veio.
Precisa de acesso livre à internet (rode no seu computador ou na automação do GitHub). Só usa a biblioteca padrão.
"""
import argparse, concurrent.futures as cf, html, json, os, re, sys, time, urllib.parse, urllib.request, urllib.robotparser

UA = 'CaptacaoBot/1.0 (coleta de e-mails institucionais publicados)'
GRATIS = {'gmail.com', 'hotmail.com', 'outlook.com', 'yahoo.com', 'yahoo.com.br', 'uol.com.br', 'bol.com.br', 'terra.com.br', 'ig.com.br',
          'globo.com', 'live.com', 'icloud.com', 'msn.com', 'r7.com', 'oi.com.br', 'zipmail.com.br', 'globomail.com'}
LINKS = re.compile(r'contato|contact|fale|imprensa|press|patroc|sponsor|sustent|institucional|comunica|sobre|about|relacionamento|esporte', re.I)
# caixas de função aceitas (e-mail de pessoa fica de fora por causa da LGPD)
FUNCAO = re.compile(r'^(contato|contatos|atendimento|sac|imprensa|press|midia|comunicacao|comunicacoes|marketing|patrocinio|patrocinios|sponsor|sponsorship|'
                    r'relacionamento|institucional|sustentabilidade|esporte|esportes|eventos|faleconosco|fale\.conosco|ouvidoria|comercial|rp|brand|branding|'
                    r'info|informacoes|geral|projetos|cultura|responsabilidadesocial|social|assessoria|assessoriadeimprensa|relacoescomaimprensa)$', re.I)
PROIBIDO = ('fiscal', 'faturamento', 'juridico', 'financeiro', 'nfe', 'cobranca', 'rh', 'dp', 'folha', 'tributario', 'fornecedor', 'compras',
            'fatura', 'lgpd', 'privacidade', 'dpo', 'trabalheconosco', 'vagas', 'curriculo', 'recrutamento', 'abuse', 'webmaster', 'noreply', 'no-reply')
EMAIL = re.compile(r'[A-Za-z0-9._%+\-]+@[A-Za-z0-9\-]+(?:\.[A-Za-z0-9\-]+)+')
PRIO = [('patroc', 0), ('sponsor', 0), ('marketing', 1), ('esporte', 1), ('sustent', 1), ('imprensa', 2), ('press', 2), ('comunica', 2),
        ('midia', 2), ('relacionamento', 3), ('institucional', 3), ('contato', 4), ('atendimento', 5), ('sac', 6)]


def get(url, tempo=8, limite=600_000):
    req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept': 'text/html'})
    with urllib.request.urlopen(req, timeout=tempo) as r:
        if 'html' not in (r.headers.get('Content-Type') or 'html').lower():
            return '', r.geturl()
        return r.read(limite).decode('utf-8', 'replace'), r.geturl()


def permitido(base, url, cache):
    rp = cache.get(base)
    if rp is None:
        rp = urllib.robotparser.RobotFileParser()
        try:
            txt, _ = get(base + '/robots.txt', 5, 100_000)
            rp.parse(txt.splitlines())
        except Exception:
            rp.parse([])
        cache[base] = rp
    return rp.can_fetch(UA, url)


def emails_da_pagina(texto, dominio):
    texto = html.unescape(urllib.parse.unquote(texto))
    achados = set()
    for m in EMAIL.findall(texto):
        e = m.lower().strip('.')
        local, _, dom = e.partition('@')
        if not (dom == dominio or dom.endswith('.' + dominio)):
            continue
        if e.endswith(('.png', '.jpg', '.jpeg', '.gif', '.svg', '.webp', '.css', '.js')):
            continue
        if any(t in local for t in PROIBIDO) or not FUNCAO.match(local):
            continue
        achados.add(e)
    return achados


def nota(e):
    for t, n in PRIO:
        if t in e.split('@')[0]:
            return n
    return 9


def coletar(dominio):
    """Devolve lista de [email, pagina]."""
    cache, vistas, achados, fila = {}, set(), {}, []
    base = None
    for host in ('https://www.' + dominio, 'https://' + dominio):
        try:
            txt, final = get(host + '/')
            base = '{0.scheme}://{0.netloc}'.format(urllib.parse.urlparse(final))
            break
        except Exception:
            continue
    if base is None:
        return []
    paginas = [(final, txt)]
    vistas.add(final)
    links = re.findall(r'href=["\']([^"\'#]+)["\']', txt, re.I)
    for l in links:
        u = urllib.parse.urljoin(final, html.unescape(l))
        p = urllib.parse.urlparse(u)
        if p.scheme in ('http', 'https') and (p.netloc == urllib.parse.urlparse(base).netloc) and LINKS.search(p.path) and u not in vistas and len(fila) < 5:
            vistas.add(u); fila.append(u)
    for u in fila:
        if not permitido(base, u, cache):
            continue
        try:
            t, f = get(u)
            paginas.append((f, t))
        except Exception:
            pass
    for pag, t in paginas:
        for e in emails_da_pagina(t, dominio):
            achados.setdefault(e, pag)
    return sorted(([e, p] for e, p in achados.items()), key=lambda x: nota(x[0]))[:4]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--uf', required=True)
    ap.add_argument('--indice', default='docs/data/receita')
    ap.add_argument('--saida', default='docs/data/sites')
    ap.add_argument('--limite', type=int, default=3000, help='quantas empresas, das de maior capital social')
    ap.add_argument('--paralelo', type=int, default=40)
    a = ap.parse_args()
    rows = json.load(open(os.path.join(a.indice, a.uf + '.json'), encoding='utf-8'))['m']
    rows.sort(key=lambda r: -r[5])
    por_dominio = {}
    for r in rows[:a.limite]:
        em = r[8] if len(r) > 8 else ''
        dom = em.split('@')[-1].lower() if '@' in em else ''
        if dom and dom not in GRATIS:
            por_dominio.setdefault(dom, []).append(r[0])
    print('%d empresas, %d domínios para visitar' % (min(a.limite, len(rows)), len(por_dominio)), flush=True)
    os.makedirs(a.saida, exist_ok=True)
    destino = os.path.join(a.saida, a.uf + '.json')
    atual = {}
    if os.path.exists(destino):
        atual = json.load(open(destino, encoding='utf-8')).get('e', {})
    t0, feitos, novos = time.time(), 0, 0
    with cf.ThreadPoolExecutor(a.paralelo) as ex:
        futs = {ex.submit(coletar, d): d for d in por_dominio}
        for f in cf.as_completed(futs):
            d = futs[f]; feitos += 1
            try:
                res = f.result()
            except Exception:
                res = []
            if res:
                for cnpj in por_dominio[d]:
                    atual[cnpj] = res
                novos += 1
            if feitos % 200 == 0:
                print('[%4ds] %d/%d domínios, %d com e-mail' % (time.time() - t0, feitos, len(por_dominio), novos), flush=True)
    with open(destino, 'w', encoding='utf-8') as f:
        json.dump({'coletado': time.strftime('%Y-%m-%d'), 'uf': a.uf, 'e': atual}, f, ensure_ascii=False, separators=(',', ':'))
    print('pronto: %d domínios com e-mail institucional, %d empresas' % (novos, len(atual)))


if __name__ == '__main__':
    sys.exit(main())
