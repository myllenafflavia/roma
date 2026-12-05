#!/usr/bin/env python3
"""Gera o índice de empresas que a plataforma pesquisa, a partir da base de dados abertos de CNPJ da Receita Federal.

Uso:  python3 tools/gerar_indice_receita.py --mes 2026-11 --saida docs/data/receita --trabalho /caminho/temporario

O que entra no índice: matrizes com situação ativa, atividade principal (CNAE) em um dos setores de interesse
do projeto, porte "demais" com capital social de pelo menos R$ 100 mil (ou fundações privadas). O e-mail e o telefone do cadastro entram, mas e-mails que
parecem de escritório de contabilidade são descartados (muitos cadastros usam o do contador). A saída é um arquivo JSON por UF, para o site carregar só o estado escolhido.
Os zips baixados ficam em --trabalho (apague depois). Rode de novo todo mês, quando a Receita publica a base nova.
"""
import argparse, json, os, subprocess, sys, time, zipfile
from multiprocessing import Pool

URL = 'https://arquivos.receitafederal.gov.br/public.php/webdav/%s/%s'
TOKEN = 'YggdBLfdninEJX9'  # link público de compartilhamento da própria Receita (dadosabertos.rfb.gov.br)

# CNAEs de interesse: prefixos de 2 dígitos (divisão) e de 4 dígitos (grupo/classe).
P2 = {'35', '36', '49', '50', '51', '52', '53', '58', '59', '60', '61', '62', '63', '64', '65', '66', '85',
      '25', '26', '27', '28', '33', '71', '10', '11', '14'}
P4 = {'2910', '2920', '2930', '3091', '4511', '7711', '2211', '2212', '1921', '1922', '1931', '1932', '2945', '2949',
      '2950', '2721', '2722', '4530', '4731', '4681', '9311', '9312', '9313', '9319', '4763', '6462', '4711', '4712',
      '4713', '4772', '4781', '4782', '4783', '2063', '7311', '7312', '7319', '9430', '9499', '9001', '9002', '9003'}
NAT_FUNDACAO = '3069'
CAPITAL_MIN = 100000  # reais; descarta empresas minúsculas que declaram porte "demais"


def cnae_ok(c):
    return c[:2] in P2 or c[:4] in P4


def tamanho(nome, mes):
    r = subprocess.run(['curl', '-sI', '-L', '-u', TOKEN + ':', URL % (mes, nome)], capture_output=True, text=True)
    for l in r.stdout.splitlines():
        if l.lower().startswith('content-length:'):
            return int(l.split(':')[1])
    return 0


def baixar(nome, mes, pasta, tentativas=6):
    dest = os.path.join(pasta, nome)
    if os.path.exists(dest + '.ok'):
        return dest
    tam = tamanho(nome, mes)
    if tam > 300 * 1024 * 1024:  # arquivos grandes: várias conexões ao mesmo tempo
        n = min(8, tam // (200 * 1024 * 1024) + 1); passo = tam // n + 1
        for t in range(tentativas):
            procs, partes = [], []
            for i in range(n):
                ini, fim = i * passo, min(tam - 1, (i + 1) * passo - 1); parte = '%s.p%d' % (dest, i); partes.append(parte)
                have = os.path.getsize(parte) if os.path.exists(parte) else 0
                if ini + have > fim:
                    continue
                procs.append(subprocess.Popen(['curl', '-s', '-f', '--max-time', '3000', '-u', TOKEN + ':', '-r', '%d-%d' % (ini + have, fim), URL % (mes, nome)], stdout=open(parte, 'ab')))
            if all(p.wait() == 0 for p in procs) and sum(os.path.getsize(x) for x in partes) == tam:
                with open(dest, 'wb') as out:
                    for x in partes:
                        out.write(open(x, 'rb').read()); os.remove(x)
                open(dest + '.ok', 'w').close()
                return dest
            time.sleep(3 * (t + 1))
        raise RuntimeError('falha ao baixar ' + nome)
    for t in range(tentativas):
        r = subprocess.run(['curl', '-s', '-f', '-C', '-', '--max-time', '1500', '-u', TOKEN + ':', '-o', dest, URL % (mes, nome)])
        if r.returncode == 0:
            open(dest + '.ok', 'w').close()
            return dest
        time.sleep(3 * (t + 1))
    raise RuntimeError('falha ao baixar ' + nome)


def linhas(zip_path):
    with zipfile.ZipFile(zip_path) as z:
        with z.open(z.namelist()[0]) as f:
            for b in f:
                t = b.decode('latin-1').rstrip('\r\n')
                yield t[1:-1].split('";"') if t.startswith('"') and t.endswith('"') else t.split('";"')


def ler_empresas(args):
    nome, mes, pasta = args
    z = baixar(nome, mes, pasta)
    out = {}
    for p in linhas(z):
        if len(p) < 6:
            continue
        basico, razao, nat, _q, cap, porte = p[0], p[1], p[2], p[3], p[4], p[5]
        try:
            capital = int(float(cap.replace(',', '.')))
        except ValueError:
            capital = 0
        if (porte == '05' and capital >= CAPITAL_MIN) or nat == NAT_FUNDACAO:
            out[basico] = (razao, nat, capital)
    return out


EMP = {}
MUN = {}


def email_ok(e):
    e = e.strip().lower()
    if '@' not in e or ' ' in e:
        return ''
    # cadastros feitos pelo escritório de contabilidade não levam a ninguém da empresa
    if any(t in e for t in ('contab', 'contador', 'contabil', 'assessoria', 'escritorio')):
        return ''
    # caixas de áreas que não decidem patrocínio
    local = e.split('@')[0]
    if any(t in local for t in ('fiscal', 'faturamento', 'juridico', 'financeiro', 'nfe', 'cobranca', 'rh', 'dp', 'folha', 'tributario', 'fornecedor', 'compras', 'fatura')):
        return ''
    return e


def fone(ddd, num):
    ddd, num = ddd.strip(), num.strip()
    return ('(%s) %s' % (ddd, num)) if ddd and num else ''


def ler_estab(args):
    nome, mes, pasta = args
    z = baixar(nome, mes, pasta)
    rows = []
    for p in linhas(z):
        if len(p) < 21 or p[3] != '1' or p[5] != '02':
            continue
        e = EMP.get(p[0])
        if e is None or not cnae_ok(p[11]):
            continue
        rows.append((p[0] + p[1] + p[2], e[0], p[4], p[11], p[19], MUN.get(p[20], ''), e[2], e[1], p[10], email_ok(p[27]) if len(p) > 27 else '', fone(p[21], p[22])))
    return rows


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--mes', required=True)
    ap.add_argument('--saida', required=True)
    ap.add_argument('--trabalho', required=True)
    ap.add_argument('--paralelo', type=int, default=6)
    a = ap.parse_args()
    os.makedirs(a.trabalho, exist_ok=True)
    os.makedirs(a.saida, exist_ok=True)
    t0 = time.time()

    def log(m):
        print('[%4ds] %s' % (time.time() - t0, m), flush=True)

    z = baixar('Municipios.zip', a.mes, a.trabalho)
    for p in linhas(z):
        MUN[p[0]] = p[1]
    z = baixar('Cnaes.zip', a.mes, a.trabalho)
    cnae = {p[0]: p[1] for p in linhas(z)}
    log('municípios %d, cnaes %d' % (len(MUN), len(cnae)))

    with Pool(a.paralelo) as pool:
        for i, d in enumerate(pool.imap_unordered(ler_empresas, [('Empresas%d.zip' % i, a.mes, a.trabalho) for i in range(10)])):
            EMP.update(d)
            log('Empresas: %d de 10, %d elegíveis' % (i + 1, len(EMP)))

    rows = []
    with Pool(a.paralelo) as pool:  # fork: cada processo enxerga EMP e MUN já carregados
        for i, r in enumerate(pool.imap_unordered(ler_estab, [('Estabelecimentos%d.zip' % i, a.mes, a.trabalho) for i in range(10)])):
            rows.extend(r)
            log('Estabelecimentos: %d de 10, %d empresas no índice' % (i + 1, len(rows)))

    por_uf = {}
    for r in rows:
        por_uf.setdefault(r[4], []).append([r[0], r[1], r[2], r[3], r[5], r[6], r[7], r[8], r[9], r[10]])
    contagem = {}
    for uf, lst in por_uf.items():
        if not uf or len(uf) != 2:
            continue
        lst.sort(key=lambda x: x[1])
        contagem[uf] = len(lst)
        with open(os.path.join(a.saida, uf + '.json'), 'w', encoding='utf-8') as f:
            json.dump({'mes': a.mes, 'uf': uf, 'campos': ['cnpj', 'razao', 'fantasia', 'cnae', 'municipio', 'capital', 'natureza', 'inicio', 'email', 'tel'], 'm': lst}, f, ensure_ascii=False, separators=(',', ':'))
    usados = {r[3] for r in rows}
    with open(os.path.join(a.saida, 'cnae.json'), 'w', encoding='utf-8') as f:
        json.dump({c: cnae.get(c, '') for c in sorted(usados)}, f, ensure_ascii=False, separators=(',', ':'))
    with open(os.path.join(a.saida, 'meta.json'), 'w', encoding='utf-8') as f:
        json.dump({'mes': a.mes, 'gerado': time.strftime('%Y-%m-%d'), 'total': sum(contagem.values()), 'ufs': contagem, 'fonte': 'Receita Federal do Brasil, Dados Abertos do CNPJ'}, f, ensure_ascii=False, separators=(',', ':'))
    log('pronto: %d empresas em %d UFs' % (sum(contagem.values()), len(contagem)))


if __name__ == '__main__':
    sys.exit(main())
