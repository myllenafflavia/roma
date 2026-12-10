/* Integração com o SALIC (Lei Rouanet, Ministério da Cultura).
   1) Índice pré-calculado (data/salic.json) com os patrocínios das empresas da base, por raiz de CNPJ.
   2) Consulta ao vivo na API pública para empresas fora do índice (lenta: a API leva segundos por chamada).
   3) Aba "Projetos culturais": busca projetos e mostra quem patrocinou cada um.
   O SALIC não publica e-mail de patrocinador; o contato do proponente serve só para pedir indicação. */
const SALIC_API = 'https://api.salic.cultura.gov.br/api/v1';
const SAL = { idx: null, carregando: null, areas: null, segmentos: null, busca: null, res: null, pat: {}, rodando: false };
const raizCnpj = (c) => String(c.cnpj || '').replace(/\D/g, '').slice(0, 8);
const linkPronac = (p) => `https://versalic.cultura.gov.br/#/projetos/${p}`;

async function salicGet(caminho, limite = 150000) {
  // A API do SALIC oscila muito (de 1 s a mais de 1 min). Espera até 2,5 min e só repete se a conexão cair.
  for (let i = 0; i < 2; i++) {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), limite);
    let r;
    try { r = await fetch(SALIC_API + caminho, { headers: { Accept: 'application/json' }, signal: ctl.signal }); }
    catch (e) { clearTimeout(t); if (e.name === 'AbortError') throw new Error('O SALIC está lento agora e não respondeu em 2 minutos e meio. Tente de novo daqui a pouco, ou com menos filtros.'); await new Promise((ok) => setTimeout(ok, 2000)); continue; }
    clearTimeout(t);
    if (r.status === 404) return null;
    if (r.status >= 500) throw new Error('O SALIC, do Ministério da Cultura, está fora do ar agora (erro ' + r.status + '). Não é problema da plataforma nem dos filtros: tente de novo mais tarde.');
    const txt = await r.text();
    try { return JSON.parse(txt); } catch (e) { throw new Error('O SALIC recusou essa combinação de filtros. Tente mudar ou tirar um dos filtros.'); }
  }
  throw new Error('Não consegui falar com o SALIC. Confira a internet e tente de novo.');
}

/* ---------- índice e aplicação nas fichas ---------- */
async function carregarIndiceSalic() {
  if (SAL.idx) return SAL.idx;
  if (!SAL.carregando) SAL.carregando = fetch('data/salic.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).catch(() => null).then((j) => (SAL.idx = j || { r: {}, sem: [] }));
  return SAL.carregando;
}
function aplicarSalic(c, v, em) {
  const antes = JSON.stringify([c.salic, (c.evidencias || []).filter((e) => e.origem === 'salic')]);
  c.salic = { total: v.t, ultima: v.u, cnpjs: v.n, projetos: v.p || [], em };
  const outras = (c.evidencias || []).filter((e) => e.origem !== 'salic');
  const novas = (v.p || []).slice(0, 5).map(([pr, nome, val, dt]) => ({ texto: `patrocinou o projeto cultural "${nome}" pela Lei Rouanet (PRONAC ${pr}, ${brl(val)})`, tipo: 'cultura', link: linkPronac(pr), data: dt, origem: 'salic' }));
  c.evidencias = outras.concat(novas);
  return antes !== JSON.stringify([c.salic, novas]);
}
async function aplicarIndiceTodas() {
  const idx = await carregarIndiceSalic(); if (!idx || !idx.gerado) return 0;
  let n = 0;
  S.companies.forEach((c) => { const v = idx.r[raizCnpj(c)]; if (v && (!c.salic || c.salic.em < idx.gerado || c.salic.fonte === undefined)) { if (aplicarSalic(c, v, idx.gerado)) n++; c.salic.fonte = 'indice'; } else if (!v && !c.salic && (idx.sem || []).includes(raizCnpj(c))) { c.salic = { total: 0, projetos: [], em: idx.gerado, fonte: 'indice' }; n++; } });
  if (n) { pontuarTodas(); save(); if (typeof rerender === 'function') rerender(); }
  return n;
}

/* ---------- consulta ao vivo (mesma lógica do tools/indice_salic.py) ---------- */
async function temDoacao(cnpj, off) { const d = await salicGet(`/incentivadores/${cnpj}/doacoes?limit=1&offset=${off}`); return !!(d && d._embedded && d._embedded.doacoes && d._embedded.doacoes.length); }
async function contarDoacoes(cnpj) {
  if (!(await temDoacao(cnpj, 0))) return 0;
  let hi = 64; while (hi < 400000 && (await temDoacao(cnpj, hi))) hi *= 4;
  let lo = hi > 64 ? hi / 4 : 0;
  while (hi - lo > 1) { const m = Math.floor((lo + hi) / 2); if (await temDoacao(cnpj, m)) lo = m; else hi = m; }
  return lo + 1;
}
async function consultarSalic(c, aviso) {
  const r = raizCnpj(c); if (r.length < 8) throw new Error('CNPJ inválido.');
  aviso && aviso('procurando no SALIC...');
  const d = await salicGet(`/incentivadores?cgccpf=${r}&limit=100`);
  const incs = ((d && d._embedded && d._embedded.incentivadores) || []).filter((x) => (x.cgccpf || '').startsWith(r) && x.cgccpf.length === 14);
  const desde = (SAL.idx && SAL.idx.desde) || '2019-01-01';
  if (!incs.length) { c.salic = { total: 0, projetos: [], em: HOJE, fonte: 'ao vivo' }; c.evidencias = (c.evidencias || []).filter((e) => e.origem !== 'salic'); return c.salic; }
  const proj = {}; let ultima = '';
  const top = incs.filter((x) => Number(x.total_doado) > 0).sort((a, b) => b.total_doado - a.total_doado).slice(0, 6);
  for (let i = 0; i < top.length; i++) {
    aviso && aviso(`lendo doações (${i + 1}/${top.length})...`);
    const n = await contarDoacoes(top[i].cgccpf);
    const dd = await salicGet(`/incentivadores/${top[i].cgccpf}/doacoes?limit=100&offset=${Math.max(0, n - 100)}`);
    ((dd && dd._embedded && dd._embedded.doacoes) || []).forEach((x) => {
      const dt = x.data_recibo || ''; if (dt > ultima) ultima = dt; if (dt < desde) return;
      const p = proj[x.PRONAC] || (proj[x.PRONAC] = [x.PRONAC, (x.nome_projeto || '').trim(), 0, '']);
      p[2] += Number(x.valor) || 0; if (dt > p[3]) p[3] = dt;
    });
  }
  const v = { t: incs.reduce((a, x) => a + (Number(x.total_doado) || 0), 0), u: ultima, n: incs.length, p: Object.values(proj).sort((a, b) => (a[3] < b[3] ? 1 : -1)).slice(0, 25) };
  aplicarSalic(c, v, HOJE); c.salic.fonte = 'ao vivo';
  return c.salic;
}
async function consultarSalicLote(ids) {
  if (SAL.rodando) { toast('Já há uma consulta ao SALIC em andamento.'); return; }
  SAL.rodando = true; let feitas = 0, com = 0, erro = 0; const fila = ids.slice();
  const prog = () => { const el = $('#salicProg'); const t = `SALIC: ${feitas}/${ids.length} consultadas, ${com} com Lei Rouanet${erro ? `, ${erro} sem resposta` : ''}`; if (el) el.textContent = t; else toast(t); };
  const trab = async () => { while (fila.length) { const c = byId(fila.shift()); if (!c) continue; try { const s = await consultarSalic(c); if (s.projetos.length || s.total) com++; } catch (e) { erro++; } feitas++; prog(); if (feitas % 5 === 0) { pontuarTodas(); save(); } } };
  modal(`<h3>Consultando o SALIC</h3><p class="legenda">A API do Ministério da Cultura é lenta: conte cerca de 1 minuto por empresa que tem patrocínios. Pode fechar esta janela e continuar trabalhando; o progresso aparece aqui embaixo e as fichas são atualizadas no fim.</p><p id="salicProg" role="status">SALIC: 0/${ids.length}</p><button class="sec" data-act="close">Continuar trabalhando</button>`);
  await Promise.all([trab(), trab(), trab()]);
  SAL.rodando = false; pontuarTodas(); save(); logChange(`Consultou ${ids.length} empresa(s) no SALIC: ${com} com patrocínio pela Lei Rouanet`);
  toast(`SALIC concluído: ${com} de ${ids.length} empresa(s) com patrocínio pela Lei Rouanet.`); rerender();
}

/* ---------- ficha da empresa ---------- */
function cardSalic(c) {
  const s = c.salic;
  const corpo = !s ? `<p class="legenda">Ainda não consultada no SALIC.</p>`
    : !s.total && !s.projetos.length ? `<p class="legenda">Nenhum patrocínio pela Lei Rouanet encontrado para este CNPJ (consulta de ${fmtD(s.em)}).</p>`
    : `<p><b>${brl(s.total)}</b> em patrocínios pela Lei Rouanet${s.cnpjs > 1 ? `, somando ${s.cnpjs} CNPJs da empresa (matriz e filiais)` : ''}. Último aporte: <b>${s.ultima ? fmtD(s.ultima) : 'sem data'}</b>.</p>
      ${s.projetos.length ? `<ul class="list">${s.projetos.slice(0, 8).map(([pr, nome, val, dt]) => `<li><div><a href="${linkPronac(pr)}" target="_blank" rel="noopener">${esc(nome)}</a><div class="legenda">PRONAC ${pr} · ${brl(val)} · ${fmtD(dt)}</div></div></li>`).join('')}</ul>${s.projetos.length > 8 ? `<p class="legenda">e mais ${s.projetos.length - 8} projeto(s).</p>` : ''}` : `<p class="legenda">Nenhum aporte desde ${fmtD((SAL.idx && SAL.idx.desde) || '2019-01-01')}.</p>`}
      <p class="legenda">Fonte: SALIC, Ministério da Cultura. Os 5 projetos mais recentes entram como evidências e contam no score.</p>`;
  return `<div class="card"><div class="row between"><h3>Lei Rouanet (SALIC)</h3>${cnpjValido(c.cnpj) ? `<button class="mini sec" data-act="salicUm" data-id="${c.id}">${s ? 'Atualizar' : 'Consultar'} no SALIC</button>` : ''}</div>${corpo}</div>`;
}

/* ---------- aba Projetos culturais ---------- */
function vCultura() {
  const b = SAL.busca || { nome: '', area: '1', segmento: '', UF: 'SP', ano: '', ordem: 'valor_captado:desc' };
  if (!SAL.areas) carregarListasSalic();
  const opt = (l, v, todos) => `<option value="">${todos}</option>` + (l || []).map((x) => `<option value="${x.codigo}"${x.codigo === v ? ' selected' : ''}>${esc(x.nome)}</option>`).join('');
  const segs = (SAL.segmentos || []).filter((s) => !b.area || String(s.codigo).startsWith(b.area));
  const UFS = 'AC AL AM AP BA CE DF ES GO MA MG MS MT PA PB PE PI PR RJ RN RO RR RS SC SE SP TO'.split(' ');
  const res = SAL.res;
  const lista = !res ? '<p class="legenda">Faça uma busca para ver projetos e quem os patrocinou.</p>'
    : res.erro ? `<div class="banner"><span>${esc(res.erro)}</span><button class="mini" data-act="salicBuscar">Tentar de novo</button></div>`
    : res.carregando ? '<p class="legenda" role="status">Buscando no SALIC... <span id="salicSeg">0</span> s. A API do Ministério da Cultura às vezes leva mais de 1 minuto.</p>'
    : !res.lista.length ? '<p class="legenda">Nenhum projeto com esses filtros. Tente tirar o ano ou o segmento.</p>'
    : `<p class="legenda">${res.total.toLocaleString('pt-BR')} projeto(s) no SALIC com esses filtros. Mostrando ${res.lista.length}.</p><ul class="list">${res.lista.map((p) => {
      const pat = SAL.pat[p.PRONAC];
      return `<li style="display:block"><div class="row between" style="align-items:flex-start"><div style="min-width:0;flex:1"><b><a href="${linkPronac(p.PRONAC)}" target="_blank" rel="noopener">${esc(p.nome)}</a></b><div class="legenda">PRONAC ${p.PRONAC} · ${esc(p.segmento || '')} · ${esc(p.municipio || '')}/${esc(p.UF || '')} · proponente: ${esc(p.proponente || '')}</div><div class="legenda">Captado: <b>${brl(p.valor_captado)}</b> de ${brl(p.valor_aprovado)} aprovado · ${p.data_inicio ? 'início ' + fmtD(p.data_inicio) : ''}</div></div>
        <button class="mini sec" data-act="salicPat" data-p="${p.PRONAC}">${pat ? 'Atualizar patrocinadores' : 'Ver patrocinadores'}</button></div>
        ${pat ? (pat.carregando ? '<p class="legenda">Buscando patrocinadores...</p>' : pat.erro ? `<p class="legenda">${esc(pat.erro)}</p>` : !pat.lista.length ? '<p class="legenda">Nenhum patrocinador registrado neste projeto.</p>'
          : `<ul class="list" style="margin-top:8px">${pat.lista.map((x) => { const na = S.companies.find((c) => raizCnpj(c) === String(x.cgccpf).slice(0, 8)); return `<li><div><b>${esc(tc(x.nome))}</b><div class="legenda">${x.tipo_pessoa === 'juridica' ? fmtCnpj(x.cgccpf) : 'pessoa física'} · ${esc(x.municipio || '')}/${esc(x.UF || '')} · aportou neste projeto: <b>${brl(x.total_doado)}</b></div></div>${na ? `<a href="#/empresa/${na.id}">Já está na base</a>` : x.tipo_pessoa === 'juridica' ? `<button class="mini" data-act="salicAdd" data-p="${p.PRONAC}" data-c="${x.cgccpf}">Adicionar à base</button>` : ''}</li>`; }).join('')}</ul>
            ${pat.lista.some((x) => x.tipo_pessoa === 'juridica' && !S.companies.some((c) => raizCnpj(c) === String(x.cgccpf).slice(0, 8))) ? `<button class="mini" data-act="salicAddTodos" data-p="${p.PRONAC}">Adicionar todos os patrocinadores à base</button>` : ''}`) : ''}</li>`;
    }).join('')}</ul>${res.lista.length < res.total ? '<button class="sec" data-act="salicMais">Mostrar mais</button>' : ''}`;
  return `<div class="page-head"><div><h1>Projetos culturais</h1><p class="muted">Projetos da Lei Rouanet no SALIC, com quem patrocinou e quanto. Ache quem já apoiou algo parecido com o seu projeto e traga para a base com um clique.</p></div></div>
  <div class="split"><details class="card filters" ${innerWidth > 900 ? 'open' : ''}><summary><h3>Filtros</h3></summary><form id="salicForm">
   <div class="field"><label for="sNome">Nome do projeto</label><input id="sNome" value="${esc(b.nome)}" placeholder="ex.: teatro, circo, escola"></div>
   <div class="field"><label for="sArea">Área</label><select id="sArea">${opt(SAL.areas, b.area, 'Todas as áreas')}</select></div>
   <div class="field"><label for="sSeg">Segmento</label><select id="sSeg">${opt(segs, b.segmento, 'Todos os segmentos')}</select></div>
   <div class="field"><label for="sUF">Estado do projeto</label><select id="sUF"><option value="">Todos</option>${UFS.map((u) => `<option${u === b.UF ? ' selected' : ''}>${u}</option>`).join('')}</select></div>
   <div class="field"><label for="sAno">Ano de aprovação do projeto</label><select id="sAno"><option value="">Qualquer ano</option>${[0, 1, 2, 3, 4, 5].map((i) => { const a = new Date().getFullYear() - i; return `<option value="${String(a).slice(2)}"${String(a).slice(2) === b.ano ? ' selected' : ''}>${a}</option>`; }).join('')}</select></div>
   <div class="field"><label for="sOrd">Ordenar por</label><select id="sOrd">${[['valor_captado:desc', 'Maior valor captado'], ['data_inicio:desc', 'Início mais recente'], ['valor_aprovado:desc', 'Maior valor aprovado']].map(([k, l]) => `<option value="${k}"${k === b.ordem ? ' selected' : ''}>${l}</option>`).join('')}</select></div>
   <button type="submit" style="width:100%">Buscar no SALIC</button></form>
   <p class="legenda" style="margin-top:12px">O SALIC não publica e-mail das empresas patrocinadoras. Depois de adicionar, use "Lote para pesquisa" para achar o canal de patrocínio.</p></details>
  <div class="card">${lista}</div></div>`;
}
async function carregarListasSalic() {
  if (SAL.areas) return; SAL.areas = [];
  try {
    const [a, s] = await Promise.all([salicGet('/projetos/areas'), salicGet('/projetos/segmentos')]);
    SAL.areas = (a && a._embedded.areas) || []; SAL.segmentos = (s && s._embedded.segmentos) || [];
    if (location.hash.startsWith('#/cultura')) rerender();
  } catch (e) { SAL.areas = null; }
}
async function salicBuscar(mais) {
  const b = SAL.busca; const off = mais && SAL.res && SAL.res.lista ? SAL.res.lista.length : 0;
  const q = new URLSearchParams({ limit: '20', offset: String(off), sort: b.ordem });
  if (b.nome) q.set('nome', b.nome); if (b.area) q.set('area', b.area); if (b.segmento) q.set('segmento', b.segmento); if (b.UF) q.set('UF', b.UF); if (b.ano) q.set('ano_projeto', b.ano);
  if (!mais) SAL.res = { carregando: true }; rerender();
  const t0 = Date.now(); const tick = setInterval(() => { const el = document.getElementById('salicSeg'); if (el) el.textContent = Math.round((Date.now() - t0) / 1000); else clearInterval(tick); }, 1000);
  try {
    const d = await salicGet('/projetos?' + q);
    const l = (d && d._embedded && d._embedded.projetos) || [];
    SAL.res = { lista: (mais ? SAL.res.lista : []).concat(l), total: (d && d.total) || l.length };
  } catch (e) { SAL.res = { erro: e.message }; }
  clearInterval(tick); rerender();
}
async function salicPatrocinadores(pronac) {
  SAL.pat[pronac] = { carregando: true }; rerender();
  try { const d = await salicGet(`/incentivadores?PRONAC=${pronac}&limit=100&sort=total_doado:desc`); SAL.pat[pronac] = { lista: (d && d._embedded && d._embedded.incentivadores) || [] }; }
  catch (e) { SAL.pat[pronac] = { erro: e.message }; }
  rerender();
}
function salicNovaEmpresa(x, p) {
  const c = emp({ cnpj: fmtCnpj(x.cgccpf), razao: tc(x.nome), cidade: tc(x.municipio || ''), uf: (x.UF || '').toUpperCase(), fonte: 'SALIC (patrocinador do PRONAC ' + p.PRONAC + '), consultado em ' + fmtD(HOJE) });
  c.evidencias.push({ texto: `patrocinou o projeto cultural "${(p.nome || '').trim()}" pela Lei Rouanet (PRONAC ${p.PRONAC})`, tipo: 'cultura', link: linkPronac(p.PRONAC), data: p.data_inicio || HOJE, origem: 'salic' });
  S.companies.push(c); return c;
}
async function salicAdicionar(pronac, cnpjs) {
  const p = (SAL.res.lista || []).find((x) => x.PRONAC === pronac); const pat = SAL.pat[pronac]; if (!p || !pat) return;
  const novos = pat.lista.filter((x) => cnpjs.includes(x.cgccpf) && !S.companies.some((c) => raizCnpj(c) === String(x.cgccpf).slice(0, 8))).map((x) => salicNovaEmpresa(x, p));
  if (!novos.length) return;
  logChange(`Adicionou ${novos.length} patrocinador(es) do projeto ${p.nome} (SALIC)`); pontuarTodas(); save(); rerender();
  toast(`${novos.length} empresa(s) adicionada(s). Completando o cadastro pela Receita e o histórico no SALIC...`);
  for (const c of novos) { try { await enriquecerEmpresa(c); } catch (e) { /* segue */ } }
  pontuarTodas(); save(); rerender();
  consultarSalicLote(novos.map((c) => c.id));
}

Object.assign(ACT, {
  salicUm: async (d) => {
    const c = byId(d.id); const b = document.querySelector(`[data-act=salicUm][data-id="${d.id}"]`);
    const aviso = (t) => { if (b) { b.disabled = true; b.textContent = t; } };
    try { const s = await consultarSalic(c, aviso); pontuarTodas(); save(); logChange(`${nomeC(c)}: consultada no SALIC`); toast(s.projetos.length || s.total ? `${nomeC(c)}: ${brl(s.total)} em patrocínios pela Lei Rouanet.` : 'Nenhum patrocínio pela Lei Rouanet encontrado.'); }
    catch (e) { toast(e.message); }
    rerender();
  },
  salicSel: () => { const ids = [...SEL]; SEL.clear(); consultarSalicLote(ids); },
  salicPat: (d) => salicPatrocinadores(d.p),
  salicAdd: (d) => salicAdicionar(d.p, [d.c]),
  salicAddTodos: (d) => { const pat = SAL.pat[d.p]; salicAdicionar(d.p, pat.lista.filter((x) => x.tipo_pessoa === 'juridica').map((x) => x.cgccpf)); },
  salicBuscar: () => salicBuscar(false),
  salicMais: () => salicBuscar(true),
});
document.addEventListener('submit', (e) => {
  if (e.target.id !== 'salicForm') return; e.preventDefault();
  SAL.busca = { nome: $('#sNome').value.trim(), area: $('#sArea').value, segmento: $('#sSeg').value, UF: $('#sUF').value, ano: $('#sAno').value, ordem: $('#sOrd').value };
  SAL.pat = {}; salicBuscar(false);
});
document.addEventListener('change', (e) => { if (e.target.id === 'sArea') { SAL.busca = Object.assign(SAL.busca || {}, { area: e.target.value, segmento: '', nome: $('#sNome').value.trim(), UF: $('#sUF').value, ano: $('#sAno').value, ordem: $('#sOrd').value }); rerender(); } });
