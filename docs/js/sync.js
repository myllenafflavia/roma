/* Sincronização com uma planilha do Google (Apps Script). A planilha guarda o estado completo e abas legíveis. */
const SYNC = { pend: false, envio: null, rodando: false, status: '' };
const planCfg = () => (S.config && S.config.planilha) || {};
function tabelasPlanilha() {
  const pn = (id) => (S.projects.find((p) => p.id === id) || {}).nome || id;
  const et = (o) => (o.saida ? SAIDAS[o.saida] : o.etapa ? ETAPAS[o.etapa - 1].nome : 'Não abordada');
  const emp = [['CNPJ', 'Razão social', 'Nome fantasia', 'Sede', 'Cluster', 'Setor', 'Site', 'Score', 'Faixa', 'Etapa (projeto ativo)', 'Responsável', 'Valor (R$)', 'Próxima ação', 'Retorno', 'Contatos', 'Fonte', 'Notas']];
  const ct = [['Empresa', 'CNPJ', 'Nome', 'Cargo', 'Área', 'E-mail', 'Telefone', 'Situação', 'Verificado em', 'Origem']];
  const fun = [['Projeto', 'Empresa', 'CNPJ', 'Etapa', 'Responsável', 'Valor (R$)', 'Previsão', 'Próxima ação', 'Retorno', 'Último contato', 'Interlocutor']];
  const his = [['Data', 'Projeto', 'Empresa', 'Tipo', 'Por', 'Registro']];
  S.companies.forEach((c) => {
    const o = oppR(c), sc = score(c);
    emp.push([fmtCnpj(c.cnpj), c.razao, c.fantasia, ((sedeCidade(c) || c.cidade || '') + '/' + sedeUF(c)), (clusterOf(c) || {}).nome || '', c.setor, c.site, sc.total, FAIXA[sc.faixa] || '', et(o), o.resp, o.valor || '', o.proxAcao, o.retorno, (c.contatos || []).length, c.fonte, c.nota]);
    (c.contatos || []).forEach((x) => ct.push([nomeC(c), fmtCnpj(c.cnpj), x.nome, x.cargo, x.area, x.email, x.tel, x.falha ? 'Falha permanente' : isUnsub(x.email) ? 'Descadastrado' : 'Ativo', x.verificado || '', x.origem]));
    Object.entries(c.opps || {}).forEach(([pid, op]) => { if (op.etapa || op.saida) fun.push([pn(pid), nomeC(c), fmtCnpj(c.cnpj), et(op), op.resp, op.valor || '', op.previsao, op.proxAcao, op.retorno, op.ultimoContato, op.interlocutor]); });
    (c.historico || []).forEach((h) => his.push([h.at, pn(h.pid), nomeC(c), h.t, h.by || '', h.texto || h.assunto || '']));
  });
  const tar = [['Empresa', 'Tipo', 'Tarefa', 'Prazo', 'Feita']].concat(S.tasks.map((t) => [nomeC(byId(t.cid) || {}), t.tipo, t.titulo, t.prazo || '', t.feito ? 'sim' : 'não']));
  const log = [['Quando', 'Quem', 'Alteração']].concat(S.log.map((l) => [l.at, l.by, l.msg]));
  return { Empresas: emp, Contatos: ct, Funil: fun, 'Histórico': his, Tarefas: tar, 'Alterações': log };
}
function estadoParaEnvio() { const e = clone(S); delete e.config.planilha; return e; }
function sincronizar() { if (!planCfg().url) return; SYNC.pend = true; clearTimeout(SYNC.envio); SYNC.envio = setTimeout(enviarPlanilha, 2500); }
async function enviarPlanilha(forcar) {
  const cfg = planCfg(); if (!cfg.url || SYNC.rodando) return; SYNC.rodando = true;
  const em = new Date().toISOString();
  try {
    const r = await fetch(cfg.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ chave: cfg.chave, quem: S.user, em, base: forcar ? '' : cfg.ultima || '', estado: estadoParaEnvio(), tabelas: tabelasPlanilha() }) });
    const j = await r.json();
    if (j.ok) { cfg.ultima = em; SYNC.pend = false; SYNC.status = 'Enviado para a planilha às ' + new Date(em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) + '.'; salvaLocal(); }
    else if (j.erro === 'conflito') { SYNC.status = 'conflito'; SYNC.conflito = j; avisoConflito(); }
    else SYNC.status = j.erro === 'chave' ? 'Chave da planilha incorreta.' : 'Erro ao enviar para a planilha.';
  } catch (e) { SYNC.status = 'Sem conexão com a planilha. Tento de novo na próxima alteração.'; }
  SYNC.rodando = false; const el = document.getElementById('syncst'); if (el) el.textContent = SYNC.status;
}
async function baixarPlanilha(substituir) {
  const cfg = planCfg(); if (!cfg.url) return false;
  try {
    const r = await fetch(cfg.url + (cfg.url.includes('?') ? '&' : '?') + 'chave=' + encodeURIComponent(cfg.chave || ''));
    const j = await r.json(); if (!j.ok) { SYNC.status = j.erro === 'chave' ? 'Chave da planilha incorreta.' : 'Erro ao ler a planilha.'; return false; }
    if (j.vazio) return 'vazia';
    if (j.em === cfg.ultima && !substituir) return true;
    if (SYNC.pend && !substituir) { SYNC.conflito = j; avisoConflito(); return false; }
    const local = clone(cfg); Object.keys(S).forEach((k) => delete S[k]); Object.assign(S, j.estado); S.config = S.config || {}; S.config.planilha = Object.assign(local, { ultima: j.em });
    if (pontuarTodas()) sincronizar(); salvaLocal(); SYNC.pend = false; SYNC.status = 'Base carregada da planilha (alteração de ' + (j.quem || 'alguém') + ').'; if (typeof render === 'function') render();
    return true;
  } catch (e) { SYNC.status = 'Não consegui falar com a planilha. Confira se a URL termina em /exec e se a implantação está com acesso "Qualquer pessoa" (não "Qualquer pessoa com conta do Google").'; return false; }
}
function avisoConflito() {
  const j = SYNC.conflito || {};
  askForm('A planilha mudou', [{ n: 'escolha', l: `${j.quem || 'Outra pessoa'} salvou alterações na planilha depois da sua última sincronização. O que fazer?`, t: 'select', v: 'carregar', opts: [['carregar', 'Carregar a versão da planilha (minhas alterações não enviadas se perdem)'], ['enviar', 'Enviar a minha versão (substitui a da planilha)']] }], (v) => { if (v.escolha === 'enviar') enviarPlanilha(true); else baixarPlanilha(true); });
}
function cardPlanilha() {
  const cfg = planCfg();
  return `<div class="card"><h3>Planilha do Google</h3><p class="legenda">Com a planilha ligada, cada alteração é enviada para ela (abas Empresas, Contatos, Funil, Histórico, Tarefas e Alterações), e quem abre o site carrega a versão mais recente. Sem ela, os dados ficam só neste navegador.</p>
  ${PLANILHA_URL ? '<input id="plurl" type="hidden" value="' + esc(PLANILHA_URL) + '"><p class="legenda">Planilha da equipe já configurada no site.</p>' : `<div class="field"><label for="plurl">URL do app da planilha</label><input id="plurl" value="${esc(cfg.url || '')}" placeholder="https://script.google.com/macros/s/.../exec"></div>`}
  <div class="field"><label for="plch">Chave</label><input id="plch" value="${esc(cfg.chave || '')}"></div>
  <div class="row"><button class="mini" data-act="planLigar">Salvar e sincronizar</button>${cfg.url ? '<button class="mini sec" data-act="planLink">Copiar link para outro aparelho</button><button class="mini sec" data-act="planBaixar">Carregar da planilha</button><button class="mini ghost" data-act="planDesligar">Desligar</button>' : ''}</div>
  <p class="legenda" id="syncst">${esc(SYNC.status === 'conflito' ? 'Há um conflito com a planilha.' : SYNC.status || (cfg.ultima ? 'Última sincronização: ' + fmtD(cfg.ultima.slice(0, 10)) : ''))}</p></div>`;
}
document.addEventListener('DOMContentLoaded', () => { Object.assign(ACT, {
  planLigar: async () => {
    const url = $('#plurl').value.trim(), chave = $('#plch').value.trim();
    if (!/^https:\/\/script\.google(usercontent)?\.com\/.*\/exec$/.test(url)) { toast(/\/dev$/.test(url) ? 'Essa é a URL de teste (/dev). Use a do app da Web, que termina em /exec.' : 'Cole a URL do app da Web do Apps Script (termina em /exec).'); return; }
    S.config.planilha = { url, chave, ultima: '' }; salvaLocal();
    const r = await baixarPlanilha(false);
    if (r === 'vazia' || (r && !S.companies.length)) { await enviarPlanilha(true); toast('Planilha ligada. Base enviada.'); }
    else if (r) toast('Planilha ligada. Base carregada da planilha.');
    else toast(SYNC.status || 'Não consegui falar com a planilha.');
    render();
  },
  planBaixar: async () => { if (await baixarPlanilha(true)) toast('Base carregada da planilha.'); else toast(SYNC.status); },
  planLink: async () => { const l = location.origin + location.pathname + '#/conectar?u=' + encodeURIComponent(planCfg().url); try { await navigator.clipboard.writeText(l); toast('Link copiado. Abra no celular ou no outro computador e digite a chave.'); } catch (e) { modal(`<h3>Link para outro aparelho</h3><p class="legenda">Copie e abra no outro aparelho. A chave não vai no link: ela é pedida lá.</p><textarea readonly style="width:100%;min-height:90px">${esc(l)}</textarea><div class="row" style="margin-top:12px"><button data-act="close">Fechar</button></div>`); } },
  planDesligar: () => { delete S.config.planilha; salvaLocal(); toast('Planilha desligada. Os dados continuam neste navegador.'); render(); },
});
/* aparelho sem base e sem planilha: carrega a base inicial publicada com o site */
if (!S.companies.length && !planCfg().url && !PLANILHA_URL) {
  fetch('data/base_inicial.json').then((r) => (r.ok ? r.json() : null)).then((j) => {
    if (!j || !j.estado || S.companies.length) return;
    const user = S.user; Object.keys(S).forEach((k) => delete S[k]); Object.assign(S, j.estado); S.user = user || S.user;
    pontuarTodas(); salvaLocal(); if (typeof render === 'function') render();
    toast(`Base da equipe carregada: ${S.companies.length} empresas.`);
  }).catch(() => {});
}
/* link de conexão vindo de outro aparelho: #/conectar?u=<url> */
const mCon = location.hash.match(/conectar\?u=([^&]+)/);
if (mCon) { const u = decodeURIComponent(mCon[1]); history.replaceState(null, '', location.pathname + '#/base'); if (typeof render === 'function') render(); if (/^https:\/\/script\.google\.com\/.*\/exec$/.test(u)) { CON_URL = u; if (planCfg().url !== u || !planCfg().chave) { pedirChave(); return; } } }
/* planilha fixa da equipe: pede a chave uma vez por aparelho */
if (PLANILHA_URL && PLANILHA_CHAVE && (planCfg().url !== PLANILHA_URL || planCfg().chave !== PLANILHA_CHAVE)) { S.config.planilha = { url: PLANILHA_URL, chave: PLANILHA_CHAVE, ultima: '' }; salvaLocal(); baixarPlanilha(true).then((r) => { if (r === 'vazia' && S.companies.length) enviarPlanilha(true); }); }
else if (PLANILHA_URL && !planCfg().chave) pedirChave();
else if (PLANILHA_URL && planCfg().url !== PLANILHA_URL) { S.config.planilha = Object.assign(planCfg(), { url: PLANILHA_URL, ultima: '' }); salvaLocal(); }
/* ao abrir e ao voltar para a aba, busca a versão da planilha */
if (planCfg().url) baixarPlanilha(false);
setInterval(() => { if (planCfg().url && !document.hidden && !SYNC.pend && !SYNC.rodando && !document.querySelector('.modal-bg, dialog[open]')) baixarPlanilha(false); }, 60000); });
let CON_URL = '';
function pedirChave(erro) {
  const URL_ = CON_URL || PLANILHA_URL;
  askForm('Conectar à planilha da equipe', [{ n: 'chave', l: (erro ? erro + ' ' : '') + 'Digite a chave da planilha (a mesma do Apps Script). Ela fica salva só neste aparelho.', req: true }], async (v) => {
    S.config.planilha = { url: URL_, chave: v.chave.trim(), ultima: '' }; salvaLocal();
    const r = await baixarPlanilha(true);
    if (r === 'vazia') { if (S.companies.length) { await enviarPlanilha(true); toast('Planilha conectada. Base enviada.'); } else toast('Planilha conectada. Ela ainda está vazia.'); }
    else if (r) toast('Planilha conectada. Base carregada.');
    else { const msg = SYNC.status; S.config.planilha.chave = ''; salvaLocal(); pedirChave(msg); }
  });
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && planCfg().url && !SYNC.pend) baixarPlanilha(false); });
