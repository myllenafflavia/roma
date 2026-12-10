#!/usr/bin/env python3
"""Baixa do Portal da Transparência (CGU) os dados públicos da cultura usados no portal "Dinheiro público na cultura".

Uso: python3 tools/indice_transparencia.py --saida docs/data/transparencia.json

Precisa da chave gratuita da API (https://portaldatransparencia.gov.br/api-de-dados/cadastrar-email) no cabeçalho
chave-api-dados. Neste projeto ela é injetada pela rede do ambiente; fora dele, defina PORTAL_CHAVE.

Modos:
  (padrão)  baixa tudo: emendas desde --desde e todos os convênios (leva cerca de 1 hora; o Portal limita as consultas).
  --rapido  mantém os convênios do arquivo atual e atualiza só as emendas dos dois últimos anos (poucos minutos).
            A API não permite buscar só os convênios novos: o filtro de data dela usa a data em que o Portal
            reprocessou o registro, e isso acontece com todos todo mês. Rode o modo completo uma vez por mês.

Conjuntos:
  c: convênios e parcerias firmados pelo Ministério da Cultura e entidades vinculadas
  e: emendas parlamentares da função Cultura (código 13), por ano
"""
import argparse, json, os, sys, time, urllib.parse, urllib.request

API = 'https://api.portaldatransparencia.gov.br/api-de-dados'
ORGAOS = {'42000': 'MinC', '20412': 'Funarte', '20408': 'Palmares', '20411': 'Iphan', '20203': 'Ancine',
          '20403': 'Casa de Rui Barbosa', '20404': 'Biblioteca Nacional', '42207': 'Ibram'}


def get(caminho, params):
    url = API + caminho + '?' + urllib.parse.urlencode(params)
    h = {'Accept': 'application/json', 'User-Agent': 'transparencia-cultura/1.0'}
    if os.environ.get('PORTAL_CHAVE'):
        h['chave-api-dados'] = os.environ['PORTAL_CHAVE']
    for i in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=h), timeout=90) as r:
                time.sleep(0.75)  # o Portal limita as requisições por minuto
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503, 504):
                time.sleep(10 * (i + 1)); continue
            raise
        except Exception:
            time.sleep(5 * (i + 1))
    raise RuntimeError('sem resposta: ' + url)


def num(v):
    if isinstance(v, (int, float)):
        return float(v)
    try:
        return float(str(v).replace('.', '').replace(',', '.'))
    except ValueError:
        return 0.0


def paginas(caminho, params):
    p = 1
    while True:
        d = get(caminho, dict(params, pagina=p))
        if not d:
            return
        yield from d
        p += 1


def convenios():
    out = []
    for cod, sigla in ORGAOS.items():
        n0 = len(out)
        for x in paginas('/convenios', {'codigoOrgao': cod}):
            cv, mun, dim = x.get('convenente') or {}, x.get('municipioConvenente') or {}, x.get('dimConvenio') or {}
            uf = (mun.get('uf') or {})
            # na API, "nome" traz a sigla da UF e "sigla" traz o nome por extenso
            out.append([sigla, dim.get('numero') or '', (dim.get('objeto') or '').strip(), x.get('situacao') or '',
                        (cv.get('nome') or '').strip(), cv.get('cnpjFormatado') or '', cv.get('tipo') or '',
                        (mun.get('nomeIBGE') or '').title(), uf.get('nome') or '', x.get('dataInicioVigencia') or '',
                        x.get('dataFinalVigencia') or '', round(num(x.get('valor')), 2), round(num(x.get('valorLiberado')), 2),
                        round(num(x.get('valorContrapartida')), 2), ((x.get('tipoInstrumento') or {}).get('descricao') or ''), dim.get('codigo') or ''])
        print(f'convênios {sigla}: {len(out) - n0}', flush=True)
    return out


def emendas(anos):
    out = []
    for ano in anos:
        n0 = len(out)
        for x in paginas('/emendas', {'ano': ano, 'codigoFuncao': 13}):
            out.append([x.get('codigoEmenda') or '', x.get('ano'), x.get('tipoEmenda') or '', (x.get('nomeAutor') or x.get('autor') or '').strip(),
                        x.get('localidadeDoGasto') or '', x.get('subfuncao') or '', round(num(x.get('valorEmpenhado')), 2),
                        round(num(x.get('valorLiquidado')), 2), round(num(x.get('valorPago')), 2)])
        print(f'emendas {ano}: {len(out) - n0}', flush=True)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--saida', default='docs/data/transparencia.json')
    ap.add_argument('--desde', type=int, default=2015)
    ap.add_argument('--rapido', action='store_true', help='atualiza só as emendas dos dois últimos anos')
    a = ap.parse_args()
    hoje = int(time.strftime('%Y'))
    colunas = {'c': ['orgao', 'numero', 'objeto', 'situacao', 'convenente', 'cnpj', 'tipo', 'municipio', 'uf', 'inicio', 'fim', 'valor', 'liberado', 'contrapartida', 'instrumento', 'codigo'],
               'e': ['codigo', 'ano', 'tipo', 'autor', 'localidade', 'subfuncao', 'empenhado', 'liquidado', 'pago']}
    if a.rapido:
        atual = json.load(open(a.saida, encoding='utf-8'))
        anos = [hoje - 1, hoje]
        e = [x for x in atual['e'] if x[1] not in anos] + emendas(anos)
        c, gerado_c = atual['c'], atual.get('gerado_convenios', atual['gerado'])
    else:
        e, c, gerado_c = emendas(list(range(a.desde, hoje + 1))), convenios(), time.strftime('%Y-%m-%d')
    dados = {'gerado': time.strftime('%Y-%m-%d'), 'gerado_convenios': gerado_c,
             'fonte': 'Portal da Transparência, Controladoria-Geral da União (api.portaldatransparencia.gov.br)',
             'colunas': colunas, 'e': sorted(e, key=lambda x: (x[1], x[0])), 'c': c}
    json.dump(dados, open(a.saida, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(f"pronto: {len(dados['c'])} convênios, {len(dados['e'])} emendas", flush=True)


if __name__ == '__main__':
    sys.exit(main())
