/* Portal "Dinheiro público na cultura". Lê docs/data/transparencia.json (gerado por tools/indice_transparencia.py). */
(() => {
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const brl = (v) => 'R$ ' + Number(v || 0).toLocaleString('pt-BR', { maximumFractionDigits: 0 });
  const mi = (v) => (Math.abs(v) >= 1e9 ? 'R$ ' + (v / 1e9).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' bi' : Math.abs(v) >= 1e6 ? 'R$ ' + (v / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mi' : brl(v));
  const dt = (s) => (s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : '');
  const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const UFS = 'AC AL AM AP BA CE DF ES GO MA MG MS MT PA PB PE PI PR RJ RN RO RR RS SC SE SP TO'.split(' ');
  const POR_PAG = 50;
  let D = null, C = [], E = [];
  const st = {
    convenios: { q: '', uf: '', org: '', ano: '', sit: '', ord: 'valor', dir: -1, pag: 0 },
    emendas: { q: '', uf: '', ano: '', tipo: '', sub: '', ord: 'pago', dir: -1, pag: 0 },
  };

  /* UF de uma emenda vem do texto "CIDADE - UF" ou "NOME DO ESTADO (UF)" */
  const NOMES_UF = { ACRE: 'AC', ALAGOAS: 'AL', AMAZONAS: 'AM', AMAPA: 'AP', BAHIA: 'BA', CEARA: 'CE', 'DISTRITO FEDERAL': 'DF', 'ESPIRITO SANTO': 'ES', GOIAS: 'GO', MARANHAO: 'MA', 'MINAS GERAIS': 'MG', 'MATO GROSSO DO SUL': 'MS', 'MATO GROSSO': 'MT', PARA: 'PA', PARAIBA: 'PB', PERNAMBUCO: 'PE', PIAUI: 'PI', PARANA: 'PR', 'RIO DE JANEIRO': 'RJ', 'RIO GRANDE DO NORTE': 'RN', RONDONIA: 'RO', RORAIMA: 'RR', 'RIO GRANDE DO SUL': 'RS', 'SANTA CATARINA': 'SC', SERGIPE: 'SE', 'SAO PAULO': 'SP', TOCANTINS: 'TO' };
  function ufDe(loc) {
    const m = /-\s*([A-Z]{2})\s*$/.exec(loc || ''); if (m) return m[1];
    const n = norm(loc).toUpperCase().replace(/\s*\(UF\)\s*$/, '').trim();
    return NOMES_UF[n] || '';
  }

  async function carregar() {
    try {
      const r = await fetch('data/transparencia.json', { cache: 'no-cache' });
      if (!r.ok) throw new Error();
      D = await r.json();
    } catch (e) {
      $('#tp').innerHTML = '<div class="card"><p>Os dados ainda não foram publicados. Volte em alguns minutos.</p></div>'; return;
    }
    const ic = Object.fromEntries(D.colunas.c.map((k, i) => [k, i])), ie = Object.fromEntries(D.colunas.e.map((k, i) => [k, i]));
    C = D.c.map((r) => { const o = {}; for (const k in ic) o[k] = r[ic[k]]; o.ano = (o.inicio || '').slice(0, 4); o._b = norm([o.objeto, o.convenente, o.municipio, o.numero, o.cnpj].join(' ')); return o; });
    E = D.e.map((r) => { const o = {}; for (const k in ie) o[k] = r[ie[k]]; o.uf = ufDe(o.localidade); o._b = norm([o.autor, o.localidade, o.subfuncao, o.codigo].join(' ')); return o; });
    $('#tpAtual').textContent = `${C.length.toLocaleString('pt-BR')} convênios (atualizados em ${dt(D.gerado_convenios || D.gerado)}) e ${E.length.toLocaleString('pt-BR')} emendas (atualizadas em ${dt(D.gerado)}).`;
    rota();
  }

  /* ---------- convênios ---------- */
  function filtraC() {
    const f = st.convenios, q = norm(f.q);
    return C.filter((o) => (!q || o._b.includes(q)) && (!f.uf || o.uf === f.uf) && (!f.org || o.orgao === f.org) && (!f.ano || o.ano === f.ano) && (!f.sit || o.situacao === f.sit));
  }
  function vConvenios() {
    const f = st.convenios, l = ordena(filtraC(), f);
    const soma = (k) => l.reduce((a, o) => a + (o[k] || 0), 0);
    const anos = [...new Set(C.map((o) => o.ano).filter(Boolean))].sort().reverse();
    const sits = [...new Set(C.map((o) => o.situacao).filter(Boolean))].sort();
    const orgs = [...new Set(C.map((o) => o.orgao))];
    return kpis([[l.length.toLocaleString('pt-BR'), 'convênios'], [mi(soma('valor')), 'valor total pactuado'], [mi(soma('liberado')), 'já liberado pelo governo'], [mi(soma('contrapartida')), 'contrapartida de quem recebeu']])
      + `<form class="tp-filtros" data-v="convenios">${campo('q', 'Buscar', `<input id="f_q" type="search" value="${esc(f.q)}" placeholder="objeto, entidade, cidade ou CNPJ">`)}
      ${sel('uf', 'Estado', UFS, f.uf)}${sel('org', 'Órgão', orgs, f.org)}${sel('ano', 'Ano de início', anos, f.ano)}${sel('sit', 'Situação', sits, f.sit)}</form>`
      + tabela('convenios', l, [['convenente', 'Quem recebeu'], ['objeto', 'Para quê'], ['municipio', 'Cidade'], ['orgao', 'Órgão'], ['inicio', 'Início'], ['situacao', 'Situação'], ['valor', 'Valor'], ['liberado', 'Liberado']], (o) =>
        `<td data-l="Quem recebeu">${esc(o.convenente)}<div class="legenda">${esc(o.cnpj)} · ${esc(o.tipo)}</div></td><td data-l="Para quê" class="tp-objeto">${esc(o.objeto)}<div class="legenda">${esc(o.instrumento)} nº ${esc(o.numero)}</div></td><td data-l="Cidade">${esc(o.municipio)}/${esc(o.uf)}</td><td data-l="Órgão">${esc(o.orgao)}</td><td data-l="Início">${dt(o.inicio)}</td><td data-l="Situação">${esc(o.situacao)}</td><td data-l="Valor" class="num">${brl(o.valor)}</td><td data-l="Liberado" class="num">${brl(o.liberado)}</td>`);
  }

  /* ---------- emendas ---------- */
  function filtraE() {
    const f = st.emendas, q = norm(f.q);
    return E.filter((o) => (!q || o._b.includes(q)) && (!f.uf || o.uf === f.uf) && (!f.ano || String(o.ano) === f.ano) && (!f.tipo || o.tipo === f.tipo) && (!f.sub || o.subfuncao === f.sub));
  }
  function vEmendas() {
    const f = st.emendas, l = ordena(filtraE(), f);
    const soma = (k) => l.reduce((a, o) => a + (o[k] || 0), 0);
    const anos = [...new Set(E.map((o) => String(o.ano)))].sort().reverse();
    const tipos = [...new Set(E.map((o) => o.tipo).filter(Boolean))].sort();
    const subs = [...new Set(E.map((o) => o.subfuncao).filter(Boolean))].sort();
    return kpis([[l.length.toLocaleString('pt-BR'), 'emendas'], [mi(soma('empenhado')), 'empenhado (reservado)'], [mi(soma('liquidado')), 'liquidado (serviço entregue)'], [mi(soma('pago')), 'pago']])
      + `<form class="tp-filtros" data-v="emendas">${campo('q', 'Buscar', `<input id="f_q" type="search" value="${esc(f.q)}" placeholder="parlamentar ou localidade">`)}
      ${sel('uf', 'Estado', UFS, f.uf)}${sel('ano', 'Ano', anos, f.ano)}${sel('tipo', 'Tipo de emenda', tipos, f.tipo)}${sel('sub', 'Área', subs, f.sub)}</form>`
      + tabela('emendas', l, [['autor', 'Autor'], ['localidade', 'Destino'], ['subfuncao', 'Área'], ['ano', 'Ano'], ['empenhado', 'Empenhado'], ['pago', 'Pago']], (o) =>
        `<td data-l="Autor">${esc(o.autor)}<div class="legenda">${esc(o.tipo)}</div></td><td data-l="Destino">${esc(o.localidade)}</td><td data-l="Área">${esc(o.subfuncao)}</td><td data-l="Ano">${o.ano}</td><td data-l="Empenhado" class="num">${brl(o.empenhado)}</td><td data-l="Pago" class="num">${brl(o.pago)}</td>`);
  }

  /* ---------- por estado ---------- */
  function vEstados() {
    const t = Object.fromEntries(UFS.map((u) => [u, { c: 0, cv: 0, cl: 0, e: 0, ep: 0 }]));
    C.forEach((o) => { const x = t[o.uf]; if (x) { x.c++; x.cv += o.valor || 0; x.cl += o.liberado || 0; } });
    E.forEach((o) => { const x = t[o.uf]; if (x) { x.e++; x.ep += o.pago || 0; } });
    const nac = E.filter((o) => !o.uf);
    const linhas = UFS.map((u) => [u, t[u]]).sort((a, b) => (b[1].cl + b[1].ep) - (a[1].cl + a[1].ep));
    return `<p class="legenda">Soma de todos os anos disponíveis. Emendas com destino nacional ou em mais de um lugar (${nac.length.toLocaleString('pt-BR')}, ${mi(nac.reduce((a, o) => a + o.pago, 0))} pagos) não entram em nenhum estado.</p>
      <div class="tp-tabela"><table><thead><tr><th>Estado</th><th>Convênios</th><th>Valor liberado</th><th>Emendas</th><th>Emendas pagas</th><th>Total liberado + pago</th></tr></thead><tbody>${linhas.map(([u, x]) =>
        `<tr><td data-l="Estado"><a href="#/convenios" data-uf="${u}">${u}</a></td><td data-l="Convênios" class="num">${x.c.toLocaleString('pt-BR')}</td><td data-l="Valor liberado" class="num">${brl(x.cl)}</td><td data-l="Emendas" class="num">${x.e.toLocaleString('pt-BR')}</td><td data-l="Emendas pagas" class="num">${brl(x.ep)}</td><td data-l="Total" class="num"><b>${brl(x.cl + x.ep)}</b></td></tr>`).join('')}</tbody></table></div>`;
  }

  function vSobre() {
    return `<div class="tp-sobre"><h2>O que aparece aqui</h2>
      <p><b>Convênios</b> são acordos em que o Ministério da Cultura, ou uma entidade ligada a ele (Funarte, Iphan, Fundação Palmares, Ancine, Ibram, Biblioteca Nacional, Casa de Rui Barbosa), repassa dinheiro para uma prefeitura, um estado ou uma organização executar uma ação cultural. "Valor" é o total combinado; "liberado" é quanto o governo já transferiu; "contrapartida" é a parte que quem recebeu se comprometeu a pagar.</p>
      <p><b>Emendas parlamentares</b> são valores do orçamento federal que deputados e senadores destinam a um lugar ou ação. Aqui entram só as da função Cultura. "Empenhado" é o dinheiro reservado; "liquidado" significa que o serviço foi entregue; "pago" é o que saiu de fato.</p>
      <h2>O que não aparece</h2>
      <p>Patrocínios pela Lei Rouanet (estão na aba Projetos culturais da plataforma de captação), repasses fundo a fundo da Lei Paulo Gustavo e da PNAB para estados e municípios, e os editais que estados e prefeituras fazem com esse dinheiro. Esses repasses ficam em outros sistemas, e a API do Portal não os libera para consulta.</p>
      <h2>Fonte e atualização</h2>
      <p>Dados da API do <a href="https://portaldatransparencia.gov.br/" target="_blank" rel="noopener">Portal da Transparência</a>, da Controladoria-Geral da União, baixados em ${dt(D.gerado_convenios || D.gerado)} (convênios) e ${dt(D.gerado)} (emendas). As emendas dos dois últimos anos são atualizadas com mais frequência, porque os valores pagos mudam ao longo do ano. Emendas desde ${Math.min(...E.map((o) => o.ano))}. Valores em reais da época, sem correção pela inflação. Para conferir um registro, busque pelo número do convênio ou da emenda no Portal.</p></div>`;
  }

  /* ---------- peças ---------- */
  const kpis = (l) => `<div class="tp-kpis">${l.map(([v, t]) => `<div class="tp-kpi"><b>${v}</b><span>${t}</span></div>`).join('')}</div>`;
  const campo = (id, l, html) => `<div class="field"><label for="f_${id}">${l}</label>${html}</div>`;
  const sel = (id, l, ops, v) => campo(id, l, `<select id="f_${id}"><option value="">Todos</option>${ops.map((o) => `<option${String(o) === String(v) ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>`);
  function ordena(l, f) { const k = f.ord, d = f.dir; return l.sort((a, b) => { const x = a[k], y = b[k]; return (typeof x === 'number' ? x - y : String(x || '').localeCompare(String(y || ''), 'pt')) * d; }); }
  function tabela(v, l, cols, linha) {
    const f = st[v], tot = Math.max(1, Math.ceil(l.length / POR_PAG)); if (f.pag >= tot) f.pag = 0;
    const pg = l.slice(f.pag * POR_PAG, (f.pag + 1) * POR_PAG);
    return `<div class="tp-barra"><span class="legenda">${l.length ? `Mostrando ${f.pag * POR_PAG + 1} a ${f.pag * POR_PAG + pg.length} de ${l.length.toLocaleString('pt-BR')}` : 'Nenhum registro com esses filtros.'}</span><button class="mini sec" data-csv="${v}">Baixar CSV</button></div>
      <div class="tp-tabela"><table><thead><tr>${cols.map(([k, t]) => `<th aria-sort="${f.ord === k ? (f.dir > 0 ? 'ascending' : 'descending') : 'none'}"><button data-ord="${k}">${t} ${f.ord === k ? (f.dir > 0 ? '▲' : '▼') : ''}</button></th>`).join('')}</tr></thead><tbody>${pg.map((o) => `<tr>${linha(o)}</tr>`).join('')}</tbody></table></div>
      ${tot > 1 ? `<div class="tp-pag"><button class="mini sec" data-pag="-1" ${f.pag ? '' : 'disabled'}>Anterior</button><span class="legenda">Página ${f.pag + 1} de ${tot}</span><button class="mini sec" data-pag="1" ${f.pag < tot - 1 ? '' : 'disabled'}>Próxima</button></div>` : ''}`;
  }
  function csv(v) {
    const l = v === 'convenios' ? ordena(filtraC(), st.convenios) : ordena(filtraE(), st.emendas);
    const cols = D.colunas[v === 'convenios' ? 'c' : 'e'].concat(v === 'emendas' ? ['uf'] : []);
    const q = (x) => '"' + String(x ?? '').replace(/"/g, '""') + '"';
    const txt = '﻿' + [cols.join(';')].concat(l.map((o) => cols.map((k) => (typeof o[k] === 'number' ? String(o[k]).replace('.', ',') : q(o[k]))).join(';'))).join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/csv;charset=utf-8' })); a.download = `${v}_cultura_${D.gerado}.csv`; a.click();
  }

  let aba = 'convenios';
  function rota() {
    aba = (location.hash.replace('#/', '') || 'convenios').split('?')[0];
    if (!['convenios', 'emendas', 'estados', 'sobre'].includes(aba)) aba = 'convenios';
    document.querySelectorAll('.tp-nav a').forEach((a) => (a.dataset.aba === aba ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
    desenha();
  }
  function desenha() {
    if (!D) return;
    const foco = document.activeElement && document.activeElement.id, pos = foco === 'f_q' ? document.activeElement.selectionStart : null;
    $('#tp').innerHTML = { convenios: vConvenios, emendas: vEmendas, estados: vEstados, sobre: vSobre }[aba]();
    if (foco && document.getElementById(foco)) { const el = document.getElementById(foco); el.focus(); if (pos != null) el.setSelectionRange(pos, pos); }
  }
  let tq;
  document.addEventListener('input', (e) => { if (e.target.id === 'f_q') { clearTimeout(tq); tq = setTimeout(() => { st[aba].q = e.target.value; st[aba].pag = 0; desenha(); }, 250); } });
  document.addEventListener('change', (e) => { const id = e.target.id; if (id && id.startsWith('f_') && id !== 'f_q') { st[aba][id.slice(2)] = e.target.value; st[aba].pag = 0; desenha(); } });
  document.addEventListener('submit', (e) => { if (e.target.closest('.tp-filtros')) e.preventDefault(); });
  document.addEventListener('click', (e) => {
    const o = e.target.closest('[data-ord]'), p = e.target.closest('[data-pag]'), c = e.target.closest('[data-csv]'), u = e.target.closest('[data-uf]');
    if (o) { const f = st[aba], k = o.dataset.ord; f.dir = f.ord === k ? -f.dir : (['valor', 'liberado', 'pago', 'empenhado', 'ano', 'inicio'].includes(k) ? -1 : 1); f.ord = k; desenha(); }
    if (p) { st[aba].pag += Number(p.dataset.pag); desenha(); window.scrollTo({ top: $('#tp').offsetTop - 70, behavior: 'smooth' }); }
    if (c) csv(c.dataset.csv);
    if (u) { st.convenios.uf = u.dataset.uf; st.convenios.pag = 0; }
  });
  window.addEventListener('hashchange', rota);
  carregar();
})();
