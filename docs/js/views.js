/* Telas, ações e navegação. */
const $ = (s, r = document) => r.querySelector(s);
const SEL = new Set();
let TAB = { emails: 'campanha', rel: 'cluster', busca: 'receita' };
const REC = { meta: null, uf: {}, cnae: null, erro: '' };
let BUSCA_IDS = [];
const REC_MAX = 1000; // limite por vez: cada empresa vai para o navegador e para a planilha
const RC = { uf: 'SP', clusters: [], q: '', mun: '', capMin: 0, ocultar: true, soEmail: false, limit: 100, sel: new Set() };
const rowCluster = (r) => sugerirCluster(r[3]);
let CAMP = null;
const ICONS = {
  captacao: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
  buscar: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
  base: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 10h18M9 10v10"/>',
  funil: '<path d="M3 5h18l-7 8v6l-4 2v-8z"/>',
  emails: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 8l9 6 9-6"/>',
  projetos: '<path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>',
  relatorios: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  cultura: '<path d="M4 21V9l8-6 8 6v12M9 21v-6h6v6"/>',
  sobre: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
};
const NAV = [['captacao', 'Minha captação'], ['buscar', 'Buscar empresas'], ['cultura', 'Projetos culturais'], ['base', 'Base de prospects'], ['funil', 'Funil de patrocínios'], ['emails', 'E-mails e campanhas'], ['projetos', 'Projetos'], ['relatorios', 'Relatórios'], ['sobre', 'Sobre a plataforma']];

function toast(m) { const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = m; document.body.appendChild(t); setTimeout(() => t.remove(), 3200); }
function modal(html, wide) { closeModal(); const d = document.createElement('div'); d.className = 'modal-bg'; d.id = 'modal'; d.innerHTML = `<div class="modal${wide ? ' wide' : ''}" role="dialog" aria-modal="true">${html}</div>`; d.addEventListener('mousedown', (e) => { if (e.target === d) closeModal(); }); document.body.appendChild(d); const f = d.querySelector('input,select,textarea,button'); if (f) f.focus(); }
function closeModal() { const m = $('#modal'); if (m) m.remove(); }
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

function askForm(title, fields, onOk, okLabel, intro) {
  const f = (x) => {
    const id = 'f_' + x.n, v = x.v ?? '', show = x.when ? ` data-when="${x.when[0]}" data-is="${x.when[1].join(',')}"` : '';
    let inp;
    if (x.t === 'textarea') inp = `<textarea id="${id}" name="${x.n}">${esc(v)}</textarea>`;
    else if (x.t === 'select') inp = `<select id="${id}" name="${x.n}">${x.opts.map(([val, lab]) => `<option value="${esc(val)}"${String(val) === String(v) ? ' selected' : ''}>${esc(lab)}</option>`).join('')}</select>`;
    else if (x.t === 'checkbox') return `<div class="field"${show}><label class="chk"><input type="checkbox" id="${id}" name="${x.n}"${v ? ' checked' : ''}> ${esc(x.l)}</label></div>`;
    else inp = `<input id="${id}" name="${x.n}" type="${x.t || 'text'}" value="${esc(v)}"${x.step ? ` step="${x.step}"` : ''}>`;
    return `<div class="field"${show}><label for="${id}">${esc(x.l)}${x.req ? ' *' : ''}</label>${inp}${x.hint ? `<div class="legenda">${esc(x.hint)}</div>` : ''}</div>`;
  };
  modal(`<h3>${esc(title)}</h3>${intro ? `<p class="muted">${intro}</p>` : ''}<form id="askf" novalidate>${fields.map(f).join('')}<div class="row" style="margin-top:16px"><button type="submit">${esc(okLabel || 'Salvar')}</button><button type="button" class="sec" data-act="close">Cancelar</button></div><div id="askerr" class="legenda" style="color:var(--alerta);margin-top:8px" role="alert"></div></form>`);
  const form = $('#askf');
  const vis = () => form.querySelectorAll('[data-when]').forEach((el) => { const cur = form.elements[el.dataset.when].value; el.style.display = el.dataset.is.split(',').includes(cur) ? '' : 'none'; });
  form.addEventListener('change', vis); vis();
  form.addEventListener('submit', (e) => {
    e.preventDefault(); const out = {};
    for (const x of fields) {
      const el = form.elements[x.n]; if (!el) continue;
      const hidden = el.closest('[data-when]') && el.closest('[data-when]').style.display === 'none';
      out[x.n] = x.t === 'checkbox' ? el.checked : x.t === 'number' ? Number(el.value || 0) : el.value.trim();
      if (x.req && !hidden && !out[x.n]) { $('#askerr').textContent = `Preencha: ${x.l}.`; el.focus(); return; }
    }
    closeModal(); onOk(out);
  });
}

/* ------------------------------ roteamento ------------------------------ */
function route() { const h = (location.hash || '#/captacao').replace('#/', '').split('/'); return { name: h[0] || 'captacao', id: h[1] }; }
function go(h) { location.hash = h; }
function render() {
  const r = route(); const p = proj();
  const nav = NAV.map(([k, l]) => `<a href="#/${k}" ${r.name === k || (r.name === 'empresa' && k === 'base') ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[k]}</svg>${l}</a>`).join('');
  const users = USUARIOS.map((u) => `<option${u === S.user ? ' selected' : ''}>${esc(u)}</option>`).join('');
  const projs = S.projects.map((x) => `<option value="${x.id}"${x.id === S.project ? ' selected' : ''}>${esc(x.nome)}</option>`).join('');
  const syncTxt = typeof planCfg === 'function' && planCfg().url ? (SYNC.pend ? 'Salvando na planilha...' : SYNC.status && SYNC.status.startsWith('Enviado') ? SYNC.status.replace('Enviado para a planilha às', 'Planilha sincronizada às') : 'Planilha conectada') : 'Sem planilha: dados só neste aparelho';
  $('#app').innerHTML = `<header class="topbar"><button class="menu-btn" data-act="menu" aria-label="Abrir menu" aria-expanded="false">☰</button><div class="busca-global"><input id="buscaG" type="search" placeholder="Buscar empresa por nome ou CNPJ" aria-label="Buscar empresa por nome ou CNPJ" autocomplete="off"><div id="buscaRes" class="busca-res" hidden></div></div><span id="synctop" data-act="supaDetalhe" role="button" tabindex="0" style="cursor:pointer" class="sync-ind ${typeof supaTexto === 'function' ? (SUPA.ok && !SUPA.erro ? 'ok' : 'off') : (typeof planCfg === 'function' && planCfg().url ? 'ok' : 'off')}" title="${esc(typeof supaTexto === 'function' ? (SUPA.erro && SUPA.detalhe ? SUPA.detalhe : supaTexto()) : syncTxt)}">${esc(typeof supaTexto === 'function' ? supaTexto() : syncTxt)}</span></header><div class="side-fundo" data-act="menu"></div><aside class="side"><img class="logo" src="img/logo-rosa.png" alt="Romã Atômica"><div class="proj"><div class="rotulo muted">Projeto ativo</div><select id="projsel" aria-label="Projeto ativo">${projs}</select></div><nav class="nav" aria-label="Principal">${nav}<a href="transparencia.html" target="_blank" rel="noopener" title="Abre em outra aba: convênios e emendas da cultura no Portal da Transparência"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 21h18M5 21V10l7-5 7 5v11M9 21v-6h6v6"/></svg>Dinheiro público ↗</a></nav><div class="foot"><div><label for="usersel">Quem está usando</label><select id="usersel">${users}</select></div><div class="legenda">Remetente: romaatomica@gmail.com <button class="mini ghost" data-act="sair" style="margin-top:8px">Sair</button></div></div></aside><main id="main"></main>`;
  const v = { captacao: vCaptacao, buscar: vBuscar, base: vBase, empresa: vEmpresa, funil: vFunil, emails: vEmails, projetos: vProjetos, relatorios: vRelatorios, sobre: vSobre, cultura: vCultura }[r.name] || vCaptacao;
  if (r.name !== 'emails') FOLLOW_LOTE = false;
  $('#main').innerHTML = v(r); document.body.classList.remove('menu-aberto');
  if (r.name === 'buscar') { if (TAB.busca === 'receita') fillRec(); else fillRes(); } document.title = 'Captação Romã Atômica | ' + p.nome; window.scrollTo(0, 0);
}
const rerender = () => { const y = window.scrollY; save(); render(); window.scrollTo(0, y); };

/* ------------------------------ blocos reutilizáveis ------------------------------ */
const tagFaixa = (sc) => `<span class="tag ${sc.faixa === 1 ? 'rosa' : sc.faixa === 2 ? 'vinho' : ''}">${FAIXA[sc.faixa]}</span>`;
const scoreBall = (sc) => `<span class="score f${sc.faixa}" title="${FAIXA[sc.faixa]}" aria-label="Score ${sc.total} de 100">${sc.total}</span>`;
function statusTag(c) {
  const o = oppR(c);
  if (c.descadastrado) return '<span class="tag warn">Descadastrada</span>';
  if (o.saida) return `<span class="tag">${SAIDAS[o.saida]}</span>`;
  if (o.etapa) return `<span class="tag vinho">${o.etapa}. ${ETAPAS[o.etapa - 1].nome}</span>`;
  return abordada(c) ? '<span class="tag warn">Já abordada</span>' : '<span class="tag">Fora do funil</span>';
}
const sedeTxt = (c) => `${esc(sedeCidade(c) || c.cidade || '?')}/${esc(sedeUF(c))}` + (c.matriz ? '' : ' (sede em outra cidade)');
function lista(arr, vazio) { return arr.length ? `<ul class="list">${arr.join('')}</ul>` : `<div class="empty">${vazio}</div>`; }
const link = (c, t) => `<a href="#/empresa/${c.id}">${esc(t || nomeC(c))}</a>`;

/* ------------------------------ 1. Minha captação ------------------------------ */
/* ---------- automação da rotina ---------- */
const naoAbordada = (c) => !hist(c).some((h) => h.t === 'envio') && !oppR(c).saida && oppR(c).etapa < 3 && !c.descadastrado;
function prontas(n) { return S.companies.filter((c) => naoAbordada(c) && melhorContato(c) && !checar(c, melhorContato(c)).bloq.length).sort((a, b) => score(b).total - score(a).total).slice(0, n); }
function semCanal(n) { return S.companies.filter((c) => naoAbordada(c) && !melhorContato(c) && c.entrada.tipo === 'nenhum').sort((a, b) => score(b).total - score(a).total).slice(0, n); }
function followups() { return S.companies.filter((c) => { const o = oppR(c); if (o.etapa !== 3 || o.saida) return false; const e = hist(c).find((h) => h.t === 'envio'); return e && -daysFrom(e.at) >= S.config.followDias && !hist(c).some((h) => h.t === 'resposta' && h.at >= e.at); }); }
function filaDoDia() {
  const lim = S.config.limiteDia, pr = prontas(lim), fu = followups(), sc = semCanal(50), insc = S.companies.filter((c) => ['formulario', 'portal', 'edital'].includes(c.entrada.tipo) && naoAbordada(c) && !S.tasks.some((t) => t.cid === c.id && t.tipo === 'inscricao' && !t.feito));
  const it = (n, t, d, b) => `<div class="fila-item"><div class="fila-n">${n}</div><div><b>${t}</b><div class="legenda">${d}</div></div>${b}</div>`;
  return `<div class="card fila" style="margin-bottom:16px"><h3>Fila de hoje</h3><p class="legenda">O que a plataforma já separou para você. Um clique monta o lote; nada é enviado sem a sua revisão.</p>
  ${it(pr.length, 'Prontas para o primeiro e-mail', `As de maior score, com e-mail utilizável e sem bloqueio. Limite diário: ${lim}.`, pr.length ? '<button class="mini" data-act="filaEmails">Gerar e-mails</button>' : '')}
  ${it(fu.length, 'Follow-ups vencidos', `Primeiro e-mail há mais de ${S.config.followDias} dias, sem resposta.`, fu.length ? '<button class="mini" data-act="filaFollow">Gerar follow-ups</button>' : '')}
  ${it(insc.length, 'Formulários e portais sem inscrição', 'Empresas cujo canal é formulário, portal ou edital.', insc.length ? '<button class="mini sec" data-act="filaInsc">Abrir tarefas de inscrição</button>' : '')}
  ${it(sc.length, 'Sem canal de contato', 'As 50 de maior score sem e-mail nem formulário. Gere um lote e rode o prompt de pesquisa.', sc.length ? '<button class="mini sec" data-act="filaPesq">Lote para pesquisa</button>' : '')}</div>`;
}
function csvDe(list) { const q = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"'; return '﻿' + [['cnpj', 'razao', 'fantasia', 'cidade', 'uf', 'setor', 'site', 'email'].join(';')].concat(list.map((c) => [fmtCnpj(c.cnpj), c.razao, c.fantasia, sedeCidade(c) || c.cidade, sedeUF(c), c.setor, c.site, ''].map(q).join(';'))).join('\r\n'); }
function baixar(nome, txt) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/csv;charset=utf-8' })); a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
const PROMPT_PESQUISA = `Você é um pesquisador de captação de patrocínios. Em anexo está um lote de empresas brasileiras (colunas: cnpj, razao, fantasia, cidade, uf, setor, site, email). As colunas site e email estão vazias: é o que você vai preencher.

Contexto do projeto: buscamos patrocínio para um projeto cultural e esportivo da Romã Atômica ligado ao automobilismo e à presença de mulheres em carreiras técnicas. Interessam empresas que já apoiam esporte, cultura, educação ou diversidade, ou que atuam no setor automotivo.

Para CADA empresa, encontre o melhor canal para propor patrocínio, nesta ordem: 1) e-mail de patrocínio, marketing, esporte, sustentabilidade ou projetos culturais; 2) e-mail da assessoria de imprensa ou comunicação; 3) e-mail institucional geral; 4) se não houver e-mail público, o link do formulário de contato ou da página de patrocínios.

Regras: confirme que é a empresa da planilha (CNPJ, razão social ou cidade). O e-mail precisa estar escrito na página citada como fonte; prefira fontes oficiais e escreva "fonte não oficial" se vier de blog ou agregador. Se o e-mail for de outro domínio (agência, fundação, edital), diga isso. Não invente nem deduza endereços. Nada de e-mail pessoal: de pessoas, só nome, cargo e fonte, um nome por linha. Não use fiscal, financeiro, jurídico, RH, compras, SAC nem contador. Se um edital só aceitar organizações sem fins lucrativos, diga isso. Campos sem resultado ficam vazios.

Devolva um CSV separado por ponto e vírgula com as colunas: cnpj;razao;site;email;contato;cargo;telefone;nota
Na nota: tipo do canal (patrocínio, imprensa, institucional, formulário ou canal não encontrado), " | ", URL da fonte, avisos, patrocínio já existente (o quê, quando, link) e, no fim, "Consulta DD/MM/AAAA". Mantenha o cnpj como veio. Uma linha por e-mail ou pessoa.`;
function lotePesquisa(list) {
  if (!list.length) { toast('Nenhuma empresa para o lote.'); return; }
  baixar(`lote_pesquisa_${HOJE}_${list.length}.csv`, csvDe(list));
  modal(`<h3>Lote para pesquisa: ${list.length} empresa(s)</h3><p class="legenda">O arquivo foi baixado. Anexe na ferramenta de busca com o prompt abaixo e, quando voltar o resultado, importe em Base de prospects. O site junta pelo CNPJ e pontua pela pesquisa.</p><textarea id="promptPesq" readonly style="width:100%;min-height:220px">${esc(PROMPT_PESQUISA)}</textarea><div class="row" style="margin-top:12px"><button data-act="copiarPrompt">Copiar prompt</button><button class="sec" data-act="close">Fechar</button></div>`, true);
}
/* ---------- briefing de produto ---------- */
function vSobre() {
  const tab = (cab, linhas) => `<div class="tablewrap" style="max-height:none;margin:8px 0 4px"><table><thead><tr>${cab.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${linhas.map((l) => `<tr>${l.map((x, i) => `<td>${i === 0 ? '<b>' + x + '</b>' : x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const sec = (t, h) => `<div class="card sobre" style="margin-bottom:16px"><h3>${t}</h3>${h}</div>`;
  return `<div class="page-head"><div><h1>Sobre a plataforma</h1><p class="muted">Briefing de produto da Romã Atômica Captação: para que serve, como funciona e o que vem a seguir.</p></div></div>
  ${sec('1. Visão', `<p><b>Produto:</b> plataforma de prospecção de patrocinadores e gestão da captação para os projetos da Romã Atômica. <b>Piloto:</b> <i>Lella Ligeira</i>. <b>Equipe:</b> ${USUARIOS.join(' e ')}.</p>
   <p>A plataforma ajuda a equipe a sair de uma lista de milhares de empresas e chegar a uma abordagem pronta, para qualquer projeto: quem procurar, por que a empresa faz sentido e por qual canal começar. As empresas ficam numa base única; cada projeto tem o próprio briefing, funil e meta, e uma mesma empresa pode ser trabalhada em mais de um projeto sem misturar históricos.</p>
   <p><b>Pergunta que orienta o produto:</b> para este projeto, quais empresas têm mais chance de apoiar, e o que eu faço hoje para chegar até elas?</p>`)}
  ${sec('2. Problema que resolve', `<p>Prospectar toma tempo em tarefas repetitivas: montar listas, achar o site e o e-mail certo, filtrar caixas fiscais e financeiras, lembrar quem foi abordado, para qual projeto e quando fazer o follow-up. A pesquisa feita para um projeto agora fica na base e serve aos próximos. Uma boa ficha responde:</p>
   <ol><li>Por que essa empresa faz sentido para este projeto?</li><li>Que evidência mostra que ela já apoiou algo parecido?</li><li>Qual canal usar primeiro e o que pedir nele?</li></ol>`)}
  ${sec('3. Público', tab(['Público', 'Necessidade'], [['Equipe de captação', 'Saber o que fazer hoje em cada projeto, dividir a carteira e não perder retornos.'], ['Pesquisadora contratada', 'Receber um lote com briefing claro e devolver num formato que entra direto na base.'], ['Direção da Romã', 'Ver, projeto a projeto, quanto está em negociação, proposto e captado.']]))}
  ${sec('4. Jornada principal', `<ol><li><b>Cadastrar o projeto</b> em Projetos: sinopse, formato, público, território, meta e assinatura. É a base dos e-mails.</li><li><b>Escolher o projeto ativo</b> no seletor da barra lateral.</li><li><b>Buscar empresas</b> na Receita por CNAE, cidade, porte, capital e e-mail, e adicionar em lote.</li><li><b>Enriquecer em lote</b>: gerar o lote para pesquisa com o prompt pronto e importar o resultado, que atualiza as empresas pelo CNPJ sem duplicar.</li><li><b>Qualificar</b>: a pesquisa vira evidências, canal e calendário, e o score se recalcula.</li><li><b>Abordar</b> pela Fila de hoje: um clique monta cada lote.</li><li><b>Acompanhar</b> no funil do projeto, com retornos agendados.</li></ol>`)}
  ${sec('5. O que a plataforma faz hoje', tab(['Módulo', 'Função'], [['Projetos', 'Vários projetos, cada um com briefing, meta e aprovações. Seletor de projeto ativo.'], ['Buscar empresas', '264.953 empresas ativas da Receita (172.233 com e-mail; 94.738 em SP). Filtros e seleção de até 1.000 por vez.'], ['Projetos culturais', 'Busca de projetos da Lei Rouanet no SALIC por nome, área, segmento, estado e ano, com os patrocinadores de cada um e o valor aportado. Um clique adiciona os patrocinadores à base.'], ['Lei Rouanet na ficha', 'Patrocínios de cada empresa no SALIC (matriz e filiais), com valor e data. Os 5 mais recentes viram evidências e contam no score.'], ['Base de prospects', 'Base única, ordenação por coluna, filtros salvos, selecionar todas, melhores prontas ou sem canal. CSV de entrada e saída.'], ['Ficha da empresa', 'Cadastro, redes sociais, evidências com fonte, contatos com alertas, oportunidade por projeto e histórico.'], ['Score', 'Cinco critérios com motivos visíveis, estimativas automáticas e ajuste manual.'], ['Funil por projeto', 'Etapa, responsável, valor, previsão, próxima ação e retorno. Saídas com motivo.'], ['E-mails e campanhas', 'Rascunhos pelo briefing e pela ficha, cinco objetivos, limite diário e bloqueios.'], ['Ações em massa', 'Responsável, dividir entre a equipe, mover etapa, tirar do funil, descartar, exportar, lote para pesquisa.'], ['Fila de hoje', 'Prontas para e-mail, follow-ups vencidos, formulários pendentes e empresas sem canal.'], ['Banco compartilhado', 'Supabase com login individual, sincronização a cada 20 s, junção de edições simultâneas e trabalho sem internet.']]))}
  ${sec('6. Como tratar os contatos', `<p>A plataforma recomenda um primeiro canal, nesta ordem:</p><ol><li>Canal oficial de patrocínio, portal ou edital.</li><li>E-mail da área responsável: patrocínio, marketing, esporte, sustentabilidade ou cultura.</li><li>Pessoa com cargo identificado, com fonte pública.</li><li>Imprensa, comunicação ou institucional, para pedir encaminhamento.</li></ol>
   <p>Caixas fiscais, financeiras, jurídicas, de RH, compras, SAC e contabilidade ficam de fora. Todo contato guarda origem, data da checagem e alertas de confiabilidade. Um descadastro bloqueia a empresa em todos os projetos.</p>`)}
  ${sec('7. Priorização', tab(['Critério', 'Pontos', 'Regra'], [['Afinidade temática', 'até 25', 'Relação do setor com o projeto e temas com evidência.'], ['Histórico de patrocínio', 'até 25', 'Apoio documentado, histórico cultural (patrocínio, edital ou compra direta) e evidência dos últimos ' + S.config.janelaAnos + ' anos.'], ['Aderência ao formato', 'até 20', 'Porte para a modalidade de apoio e território.'], ['Caminho de entrada', 'até 20', 'Portal, edital, e-mail da área responsável ou institucional.'], ['Momento de abordagem', 'até 10', 'Calendário de patrocínio ou edital aberto.']]) + `<p><b>Faixas:</b> prioritária a partir de ${S.config.faixas[0]}, segunda onda a partir de ${S.config.faixas[1]}, pesquisar antes a partir de ${S.config.faixas[2]} e baixa abaixo disso.</p><p><b>Etapas do funil:</b> ${ETAPAS.map((e) => e.nome).join(' → ')}. Saídas: ${Object.values(SAIDAS).join(', ').toLowerCase()}.</p><p><b>Limite atual:</b> temas e pesos de setor do score foram calibrados para o <i>Lella Ligeira</i>. Para outros projetos, ajuste os critérios à mão na ficha até a fase de score por projeto.</p>`)}
  ${sec('8. Entregas por fase', tab(['Fase', 'Situação', 'Entrega'], [['Base publicada', 'Feito', 'Busca na Receita, base pesquisada, score, funil, e-mails, CSV, layout para celular.'], ['Operação compartilhada', 'Feito', 'Banco Supabase com login individual e sincronização.'], ['Rotina automatizada', 'Feito', 'Fila de hoje, ações em massa, seleção inteligente, lote para pesquisa e alertas de contato.'], ['Score por projeto', 'Próximo', 'Temas, setores e território configuráveis por projeto; prompt de pesquisa gerado pelo briefing.'], ['Envio pela plataforma', 'Próximo', 'Envio pelo Gmail da Romã com descadastro automático; depois, medição de abertura e clique.'], ['Qualificação fina', 'Próximo', 'Score revisado pela equipe, grupos econômicos e paginação.'], ['Visão da direção', 'Próximo', 'Painel com todos os projetos: meta, captado, em negociação e respostas.']]))}
  ${sec('9. Critérios de aceite e indicadores', `<ul><li>As duas entram com o próprio login, de qualquer aparelho, e veem a mesma base.</li><li>Uma alteração aparece para a outra em até 20 segundos.</li><li>Trocar o projeto ativo mostra funil, fila e e-mails daquele projeto, sem misturar históricos.</li><li>Da Fila de hoje a um lote de e-mails revisados em poucos cliques.</li><li>Cada contato informa quem recebe, para que serve e onde foi publicado.</li><li>Uma pesquisa importada atualiza as empresas certas pelo CNPJ, sem duplicar.</li><li>Toda empresa no funil tem responsável, próxima ação e retorno.</li></ul>
   <p><b>Indicadores, por projeto e no total:</b> empresas qualificadas por semana, prioritárias com canal apropriado, abordagens, taxa de resposta por canal, reuniões, propostas, valor captado e empresas reaproveitadas entre projetos.</p>
   <p>A primeira entrega de valor é uma <b>carteira que a equipe consegue abordar todos os dias, para qualquer projeto, sem montar nada à mão</b>: cada empresa com um motivo, uma evidência e um canal.</p>`)}`;
}
function vCaptacao() {
  const p = proj(), cs = S.companies;
  const sum = (n) => cs.reduce((a, c) => { const o = oppR(c); return a + (o.etapa === n && !o.saida ? Number(o.valor) || 0 : 0); }, 0);
  const rec = sum(8), conf = sum(7), aval = sum(5), neg = sum(6);
  const meta = Number(p.meta) || 0, pct = meta ? Math.min(100, Math.round((rec / meta) * 100)) : 0;
  const resp = [];
  cs.forEach((c) => hist(c).filter((h) => h.t === 'resposta' && h.tratado === false).forEach((h) => resp.push({ c, h })));
  const ret = cs.filter((c) => { const o = oppR(c); return o.retorno && o.retorno <= HOJE && (o.etapa >= 1 || o.saida === 'retomar'); }).sort((a, b) => oppR(a).retorno.localeCompare(oppR(b).retorno));
  const ed = cs.filter((c) => ['formulario', 'portal', 'edital'].includes(c.entrada.tipo) && c.entrada.prazo && daysFrom(c.entrada.prazo) >= 0 && daysFrom(c.entrada.prazo) <= 45 && !c.descadastrado).sort((a, b) => a.entrada.prazo.localeCompare(b.entrada.prazo));
  const dec = cs.filter((c) => { const o = oppR(c); return !o.saida && ((o.etapa >= 5 && o.etapa <= 6) || (o.etapa >= 1 && !o.proxAcao)); });
  const pesq = cs.filter((c) => { const s = score(c); return s.parts[0].pts >= 15 && c.entrada.tipo === 'nenhum' && !c.contatos.length && !c.descadastrado; });
  const fu = cs.filter((c) => { const o = oppR(c); if (o.etapa !== 3 || o.saida) return false; const e = hist(c).find((h) => h.t === 'envio'); return e && -daysFrom(e.at) >= S.config.followDias && !hist(c).some((h) => h.t === 'resposta' && h.at >= e.at); });
  const tasks = S.tasks.filter((t) => !t.feito);
  return `<div class="hero"><img class="sem" src="img/sementes-branco.png" alt=""><img class="fruto" src="img/roma-solida-branco.png" alt=""><h1>Minha captação</h1><p>${esc(p.nome)}: o que chegou, o que foi prometido para hoje e o que precisa de uma decisão sua.</p></div>
  <div class="grid g4" style="margin-bottom:16px">
    <div class="kpi dark"><div class="rotulo">Recebido</div><div class="v">${brl(rec)}</div><div class="legenda">${meta ? `${pct}% da meta de ${brl(meta)}` : 'Defina a meta em Projetos'}</div></div>
    <div class="kpi"><div class="rotulo muted">Confirmado, aguardando recebimento</div><div class="v">${brl(conf)}</div><div class="legenda">Ainda não pode ser tratado como captado</div></div>
    <div class="kpi"><div class="rotulo muted">Propostas em avaliação</div><div class="v">${brl(aval)}</div><div class="legenda">Depende de resposta da empresa</div></div>
    <div class="kpi"><div class="rotulo muted">Em negociação</div><div class="v">${brl(neg)}</div><div class="legenda">Valor e contrapartidas em conversa</div></div></div>
  ${meta ? `<div class="bar" role="img" aria-label="${pct}% da meta recebida" style="margin-bottom:24px"><i style="width:${pct}%"></i></div>` : ''}
  ${filaDoDia()}
  <div class="grid g2">
   <div class="card"><h3>Respostas que chegaram <span class="tag rosa">${resp.length}</span></h3>${lista(resp.map(({ c, h }) => `<li><div><b>${link(c)}</b> <span class="legenda">${esc(h.by)}, ${fmtD(h.at)}</span><div style="font-size:14px;line-height:21px">${esc(h.texto)}</div></div><div class="row"><button class="mini" data-act="tratar" data-id="${c.id}" data-h="${h.id}">Tratada</button></div></li>`), 'Nenhuma resposta pendente.')}</div>
   <div class="card"><h3>Retornos prometidos para hoje <span class="tag rosa">${ret.length}</span></h3>${lista(ret.map((c) => { const o = oppR(c); const atr = o.retorno < HOJE; return `<li><div><b>${link(c)}</b> ${atr ? '<span class="tag warn">Atrasado ' + fmtD(o.retorno) + '</span>' : ''}<div class="legenda">${esc(o.saida === 'retomar' ? 'Retomar conversa (combinado antes)' : o.proxAcao || 'Sem próxima ação')} | ${esc(o.resp || 'sem responsável')}</div></div><button class="mini sec" data-act="compose" data-id="${c.id}" data-obj="${o.saida === 'retomar' ? 'retomar' : 'followup'}">Preparar e-mail</button></li>`; }), 'Nada vence hoje.')}</div>
   <div class="card"><h3>Editais e formulários perto do prazo <span class="tag rosa">${ed.length}</span></h3>${lista(ed.map((c) => { const d = daysFrom(c.entrada.prazo); const t = S.tasks.find((x) => x.cid === c.id && x.tipo === 'inscricao' && !x.feito); return `<li><div><b>${link(c)}</b> <span class="tag ${d <= 14 ? 'warn' : ''}">${d === 0 ? 'Hoje' : d + ' dias'}</span><div class="legenda">${ENTRADAS[c.entrada.tipo]}, prazo ${fmtD(c.entrada.prazo)}</div></div>${t ? '<span class="tag ok">Tarefa aberta</span>' : `<button class="mini" data-act="inscricao" data-id="${c.id}">Abrir inscrição</button>`}</li>`; }), 'Nenhum prazo nos próximos 45 dias.')}</div>
   <div class="card"><h3>Oportunidades que pedem decisão <span class="tag rosa">${dec.length}</span></h3>${lista(dec.map((c) => { const o = oppR(c); return `<li><div><b>${link(c)}</b> ${statusTag(c)}<div class="legenda">${o.etapa >= 5 ? `Decisão prevista: ${fmtD(o.previsao) || 'sem data'}, ${brl(o.valor)}` : 'Sem próxima ação definida'}</div></div><a href="#/funil">Funil</a></li>`; }), 'Nenhuma decisão pendente.')}</div>
   <div class="card"><h3>Follow-ups sugeridos <span class="tag">${fu.length}</span></h3><p class="legenda">Primeiro e-mail há mais de ${S.config.followDias} dias, sem resposta.</p>${lista(fu.map((c) => `<li><div><b>${link(c)}</b></div><button class="mini sec" data-act="compose" data-id="${c.id}" data-obj="followup">Follow-up</button></li>`), 'Nada a seguir agora.')}</div>
   <div class="card"><h3>Para pesquisar <span class="tag">${pesq.length}</span></h3><p class="legenda">Alta afinidade e nenhum canal identificado.</p>${lista(pesq.map((c) => `<li><div><b>${link(c)}</b><div class="legenda">Pesquisar a área responsável por patrocínios</div></div><a href="#/empresa/${c.id}">Pesquisar</a></li>`), 'Nenhuma pendência de pesquisa.')}</div>
  </div>
  <div class="card" style="margin-top:16px"><h3>Tarefas abertas <span class="tag">${tasks.length}</span></h3>${lista(tasks.map((t) => { const c = byId(t.cid); return `<li><div><b>${esc(t.titulo)}</b> ${c ? '· ' + link(c) : ''} ${t.prazo ? `<span class="tag">${fmtD(t.prazo)}</span>` : ''}${(t.check || []).map((k, i) => `<label class="chk"><input type="checkbox" data-act="check" data-t="${t.id}" data-i="${i}" ${k.ok ? 'checked' : ''}> ${esc(k.txt)}</label>`).join('')}</div><button class="mini sec" data-act="tarefaOk" data-t="${t.id}">Concluir</button></li>`; }), 'Sem tarefas abertas.')}</div>`;
}

/* ------------------------------ filtros (Buscar e Base) ------------------------------ */
function nFiltros() { return Object.keys(F0).filter((k) => JSON.stringify(F[k]) !== JSON.stringify(F0[k])).length; }
function filtros() {
  const setores = [...new Set(S.companies.map((c) => c.setor).filter(Boolean))].sort();
  const portes = [...new Set(S.companies.map((c) => c.porte).filter(Boolean))];
  const chk = (key, val, lab) => `<label class="chk"><input type="checkbox" data-f="${key}" value="${esc(val)}" ${F[key].includes(val) ? 'checked' : ''}> ${esc(lab)}</label>`;
  return `<details class="card filters" ${innerWidth > 900 ? 'open' : ''}><summary><h3>Filtros${nFiltros() ? ` <span class="tag rosa">${nFiltros()} ativo(s)</span>` : ''}</h3></summary>
  <div class="field"><label for="fq">Empresa, CNPJ, marca ou CNAE</label><input id="fq" data-f="q" value="${esc(F.q)}" placeholder="Ex.: autopeças"></div>
  <div class="field"><label for="fuf">UF da sede</label><select id="fuf" data-f="sedeUF"><option value="">Qualquer</option>${['SP', 'RJ', 'MG', 'PR', 'RS', 'SC', 'BA', 'DF'].map((u) => `<option${F.sedeUF === u ? ' selected' : ''}>${u}</option>`).join('')}</select>
   <label class="chk"><input type="checkbox" data-f="comFilial" ${F.comFilial ? 'checked' : ''}> Incluir quem tem só filial nessa UF</label><div class="legenda">Desligado, mostra só empresas com sede na UF.</div></div>
  <div class="field"><label>Segmento (cluster)</label>${CLUSTERS.map((x) => chk('clusters', x.id, x.nome)).join('')}</div>
  <div class="field"><label>Setor comercial</label>${setores.map((x) => chk('setores', x, x)).join('')}</div>
  <div class="field"><label>Tags de afinidade</label>${TAGS.map((x) => chk('tags', x, x.replace(/_/g, ' '))).join('')}</div>
  <div class="field"><label for="fpo">Porte</label><select id="fpo" data-f="porte"><option value="">Qualquer</option>${portes.map((x) => `<option${F.porte === x ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select></div>
  <div class="field"><label for="fgr">Grupo econômico ou marca</label><input id="fgr" data-f="grupo" value="${esc(F.grupo)}"></div>
  <div class="field"><label for="fsit">Situação cadastral</label><select id="fsit" data-f="situacao"><option value="">Qualquer</option><option${F.situacao === 'Ativa' ? ' selected' : ''}>Ativa</option><option${F.situacao === 'Baixada' ? ' selected' : ''}>Baixada</option><option${F.situacao === 'Inapta' ? ' selected' : ''}>Inapta</option><option${F.situacao === 'Suspensa' ? ' selected' : ''}>Suspensa</option></select></div>
  <div class="field"><label for="fcn">Caminho de entrada</label><select id="fcn" data-f="canal"><option value="">Qualquer</option>${Object.entries(ENTRADAS).map(([k, l]) => `<option value="${k}"${F.canal === k ? ' selected' : ''}>${l}</option>`).join('')}</select></div>
  <label class="chk"><input type="checkbox" data-f="evidencia" ${F.evidencia ? 'checked' : ''}> Com evidência de apoio ou afinidade</label>
  <label class="chk"><input type="checkbox" data-f="rouanet" ${F.rouanet ? 'checked' : ''}> Patrocinou pela Lei Rouanet desde 2019</label>
  <label class="chk"><input type="checkbox" data-f="contato" ${F.contato ? 'checked' : ''}> Com contato cadastrado</label>
  <label class="chk"><input type="checkbox" data-f="naoAbordada" ${F.naoAbordada ? 'checked' : ''}> Sem abordagem anterior para ${esc(proj().nome)}</label>
  <div class="field" style="margin-top:12px"><label for="ffx">Faixa do score</label><select id="ffx" data-f="faixa"><option value="">Todas</option>${[1, 2, 3, 4].map((n) => `<option value="${n}" ${String(F.faixa) === String(n) ? 'selected' : ''}>${FAIXA[n]} (${n === 4 ? 'abaixo de ' + S.config.faixas[2] : n === 1 ? S.config.faixas[0] + ' ou mais' : S.config.faixas[n - 1] + ' a ' + (S.config.faixas[n - 2] - 1)})</option>`).join('')}</select></div>
  <div class="field" style="margin-top:12px"><label for="fsc">Score mínimo: <b id="fscv">${F.scoreMin}</b></label><input id="fsc" type="range" min="0" max="100" step="5" data-f="scoreMin" value="${F.scoreMin}"></div>
  <div class="row"><button class="mini sec" data-act="exemploPaloma">Exemplo da Paloma</button><button class="mini ghost" data-act="limparF">Limpar</button></div>
  ${S.saved.length ? `<div class="legenda" style="margin-top:12px">Filtros salvos</div><div class="row">${S.saved.map((s, i) => `<span class="tag"><a href="#" data-act="usarF" data-i="${i}">${esc(s.nome)}</a> <a href="#" data-act="delF" data-i="${i}" aria-label="Remover filtro ${esc(s.nome)}">x</a></span>`).join('')}</div>` : ''}
  <div style="margin-top:12px"><button class="mini sec" data-act="salvarF">Salvar este filtro</button></div></details>`;
}
function bulkBar() {
  if (!SEL.size) return '';
  return `<div class="banner" style="position:sticky;top:8px;z-index:5;border:2px solid var(--rosa)"><span><b>${SEL.size}</b> selecionada(s)</span><span class="row"><button class="mini" data-act="addFunil">Adicionar à captação</button><button class="mini" data-act="campSel">Gerar e-mails</button><button class="mini sec" data-act="massResp">Responsável</button><button class="mini sec" data-act="massDist">Dividir entre a equipe</button><button class="mini sec" data-act="massEtapa">Mover etapa</button><button class="mini sec" data-act="setCluster">Definir cluster</button><button class="mini sec" data-act="loteFila">Lote para pesquisa</button><button class="mini sec" data-act="massExport">Exportar</button><button class="mini sec" data-act="enrSel">Atualizar pela Receita</button><button class="mini sec" data-act="salicSel">Consultar no SALIC</button><button class="mini ghost" data-act="massTirar">Tirar do funil</button><button class="mini ghost" data-act="massArq">Descartar</button><button class="mini ghost" data-act="limpaSel">Limpar seleção</button></span></div>`;
}

/* ------------------------------ 2. Buscar empresas ------------------------------ */
function vBuscar() {
  const t = TAB.busca;
  const abas = `<div class="tabs" role="tablist"><button role="tab" aria-pressed="${t === 'receita'}" data-act="tabBusca" data-t="receita">Na base da Receita</button><button role="tab" aria-pressed="${t === 'base'}" data-act="tabBusca" data-t="base">Na minha base</button></div>`;
  const cab = `<div class="page-head"><div><h1>Buscar empresas</h1><p class="muted">${t === 'receita' ? 'Descubra empresas novas por atividade, estado e porte na base pública de CNPJs da Receita Federal.' : 'Combine filtros para encontrar prospects entre as empresas que já estão na sua base.'}</p></div></div>`;
  if (t === 'base') return cab + abas + `<div class="split">${filtros()}<div><div id="bulk"></div><div id="res"></div></div></div>`;
  return cab + abas + `<div class="split">${filtrosRec()}<div><div id="bulk"></div><div id="res"></div></div></div>`;
}
function filtrosRec() {
  const ufs = REC.meta ? Object.keys(REC.meta.ufs).sort() : [RC.uf];
  const chk = (id, lab) => `<label class="chk"><input type="checkbox" data-rcc="${id}" ${RC.clusters.includes(id) ? 'checked' : ''}> ${esc(lab)}</label>`;
  return `<details class="card filters" ${innerWidth > 900 ? 'open' : ''}><summary><h3>Filtros</h3></summary>
  <p class="legenda">${REC.meta ? `Base de ${REC.meta.mes.split('-').reverse().join('/')}, ${REC.meta.total.toLocaleString('pt-BR')} empresas ativas nos setores do projeto.` : 'Carregando a base...'}</p>
  <div class="field"><label for="rcuf">UF da sede</label><select id="rcuf" data-rc="uf">${ufs.map((u) => `<option${u === RC.uf ? ' selected' : ''}>${u}</option>`).join('')}</select></div>
  <div class="field"><label>Segmento (cluster)</label>${CLUSTERS.map((x) => chk(x.id, x.nome)).join('')}<div class="legenda">Sugerido pelo CNAE principal.</div></div>
  <div class="field"><label for="rcq">Nome, CNPJ ou atividade</label><input id="rcq" data-rc="q" value="${esc(RC.q)}" placeholder="Ex.: autopeças, pneus, lubrificantes"></div>
  <div class="field"><label for="rcm">Município</label><input id="rcm" data-rc="mun" value="${esc(RC.mun)}" placeholder="Ex.: Campinas"></div>
  <div class="field"><label for="rcc">Capital social mínimo</label><select id="rcc" data-rc="capMin">${[[0, 'Qualquer'], [100000, 'R$ 100 mil'], [1000000, 'R$ 1 milhão'], [10000000, 'R$ 10 milhões'], [100000000, 'R$ 100 milhões']].map(([n, l]) => `<option value="${n}"${RC.capMin === n ? ' selected' : ''}>${l}</option>`).join('')}</select><div class="legenda">Capital social não é faturamento nem capacidade de patrocinar.</div></div>
  <label class="chk"><input type="checkbox" data-rc="soEmail" ${RC.soEmail ? 'checked' : ''}> Só com e-mail no cadastro</label>
  <p class="legenda">O e-mail do cadastro pode ser de terceiro. Confirme antes de enviar.</p>
  <label class="chk"><input type="checkbox" data-rc="ocultar" ${RC.ocultar ? 'checked' : ''}> Ocultar quem já está na minha base</label>
  <div class="row" style="margin-top:12px"><button class="mini sec" data-act="exemploRec">Autopeças, pneus e lubrificantes em SP</button></div></details>`;
}
async function carregarRec() {
  try {
    if (!REC.meta) { const r = await fetch('data/receita/meta.json'); if (!r.ok) throw new Error('meta'); REC.meta = await r.json(); const c = await fetch('data/receita/cnae.json'); REC.cnae = c.ok ? await c.json() : {}; }
    if (!REC.uf[RC.uf]) { const r = await fetch('data/receita/' + RC.uf + '.json'); if (!r.ok) throw new Error('uf'); REC.uf[RC.uf] = (await r.json()).m; }
    if (!REC.site) REC.site = {}; if (REC.site[RC.uf] === undefined) { try { const r = await fetch('data/sites/' + RC.uf + '.json'); REC.site[RC.uf] = r.ok ? (await r.json()) : null; } catch (x) { REC.site[RC.uf] = null; } }
    REC.erro = '';
  } catch (e) { REC.erro = 'Não consegui carregar a base da Receita. Se você abriu o arquivo direto do computador, use o site publicado. Se já está no site, o índice ainda pode não ter sido gerado.'; }
}
function filtrarRec() {
  const rows = REC.uf[RC.uf] || []; const q = norm(RC.q), mun = norm(RC.mun), jaTem = new Set(S.companies.map((c) => digits(c.cnpj)));
  const out = [];
  for (const r of rows) {
    if (RC.capMin && r[5] < RC.capMin) continue;
    if (RC.soEmail && !r[8] && !emailsSite(r[0]).length) continue;
    if (RC.ocultar && jaTem.has(r[0])) continue;
    if (RC.clusters.length && !RC.clusters.includes(rowCluster(r))) continue;
    if (mun && !norm(r[4]).includes(mun)) continue;
    if (q && !(norm(r[1] + ' ' + r[2] + ' ' + r[0] + ' ' + ((REC.cnae || {})[r[3]] || '') + ' ' + r[3])).includes(q)) continue;
    out.push(r);
  }
  return out.sort((a, b) => b[5] - a[5]);
}
async function fillRec() {
  const el = $('#res'); if (!el) return; el.innerHTML = '<div class="card empty">Carregando a base da Receita...</div>';
  await carregarRec(); if (!$('#res')) return;
  const f = $('.filters'); if (f) f.outerHTML = filtrosRec();
  if (REC.erro) { $('#res').innerHTML = `<div class="card empty">${esc(REC.erro)}</div>`; return; }
  const list = filtrarRec(), jaTem = new Set(S.companies.map((c) => digits(c.cnpj))), vis = list.slice(0, RC.limit);
  const linha = (r) => { const cl = CLUSTERS.find((x) => x.id === rowCluster(r)); const ja = jaTem.has(r[0]); return `<tr><td><input type="checkbox" data-act="recSel" data-id="${r[0]}" ${RC.sel.has(r[0]) ? 'checked' : ''} ${ja ? 'disabled' : ''} aria-label="Selecionar ${esc(tc(r[2] || r[1]))}"></td><td><b>${esc(tc(r[2] || r[1]))}</b><div class="legenda">${esc(tc(r[1]))}</div></td><td>${esc(fmtCnpj(r[0]))}</td><td>${esc(tc(r[4]))}/${RC.uf}</td><td>${esc(fmtCnae(r[3]))}<div class="legenda">${esc((REC.cnae || {})[r[3]] || '')}</div></td><td>${r[5] ? brl(r[5]) : '-'}</td><td>${cl ? esc(cl.nome) : '<span class="legenda">sem cluster</span>'}</td><td>${emailsSite(r[0]).map(([e, pg]) => `<div><a href="mailto:${esc(e)}">${esc(e)}</a> <span class="tag ok" title="${esc(pg)}">do site</span></div>`).join('')}${r[8] ? `<div class="legenda">${esc(r[8])} (cadastro)</div>` : (emailsSite(r[0]).length ? '' : '<span class="legenda">sem e-mail</span>')}${r[9] ? '<div class="legenda">' + esc(r[9]) + '</div>' : ''}</td><td>${ja ? '<span class="tag ok">Na sua base</span>' : ''}</td></tr>`; };
  $('#res').innerHTML = `<p class="legenda"><b>${list.length.toLocaleString('pt-BR')}</b> empresa(s) encontradas em ${RC.uf}. Mostrando ${vis.length}, ordenadas por capital social. Sede em ${RC.uf}, situação ativa, porte "demais" na Receita.</p><div class="row" style="margin-bottom:8px">${(() => { const livres = list.filter((r) => !jaTem.has(r[0])).length; return livres ? `<button class="mini sec" data-act="recTodas">Selecionar todas as ${Math.min(livres, REC_MAX).toLocaleString('pt-BR')}${livres > REC_MAX ? ' primeiras' : ''} encontradas</button>` : ''; })()}${RC.sel.size ? '<button class="mini ghost" data-act="recLimpa">Limpar seleção</button>' : ''}</div><div class="tablewrap"><table><thead><tr><th><input type="checkbox" data-act="recTodasVis" aria-label="Selecionar as empresas desta página" ${vis.length && vis.every((r) => jaTem.has(r[0]) || RC.sel.has(r[0])) ? 'checked' : ''}></th><th>Empresa</th><th>CNPJ</th><th>Sede</th><th>Atividade principal</th><th>Capital social</th><th>Cluster sugerido</th><th>E-mail do cadastro</th><th></th></tr></thead><tbody>${vis.map(linha).join('') || '<tr><td colspan="9" class="empty">Nenhuma empresa com esses filtros.</td></tr>'}</tbody></table></div>${list.length > vis.length ? `<div style="margin-top:12px"><button class="sec" data-act="recMais">Mostrar mais 100</button></div>` : ''}`;
  $('#bulk').innerHTML = RC.sel.size ? `<div class="banner" style="position:sticky;top:8px;z-index:5;border:2px solid var(--rosa)"><span><b>${RC.sel.size}</b> selecionada(s)</span><span class="row"><button class="mini" data-act="recAdd">Adicionar à minha base</button><button class="mini ghost" data-act="recLimpa">Limpar seleção</button></span></div>` : '';
}
function emailsSite(cnpj) { const d = REC.site && REC.site[RC.uf]; return (d && d.e && d.e[cnpj]) || []; }
function areaDoEmail(e) { const l = e.split('@')[0].toLowerCase(); return /patroc|sponsor/.test(l) ? 'Patrocínios' : /marketing|brand/.test(l) ? 'Marketing' : /imprensa|press|midia|comunica|assessoria|rp/.test(l) ? 'Comunicação' : /sustent|social|cultura|esporte/.test(l) ? 'Sustentabilidade e cultura' : 'Institucional'; }
function empDeLinhaRec(r) {
  const desc = (REC.cnae || {})[r[3]] || ''; const ini = r[7] && r[7].length === 8 ? `${r[7].slice(0, 4)}-${r[7].slice(4, 6)}-${r[7].slice(6, 8)}` : '';
  const c = emp({ cnpj: fmtCnpj(r[0]), razao: tc(r[1]), fantasia: r[2] ? tc(r[2]) : '', cidade: tc(r[4]), uf: RC.uf, cnae: fmtCnae(r[3]), cnaeDesc: desc, setor: tc(desc.split(',')[0]), cluster: sugerirCluster(r[3]), capital: r[5], inicio: ini, matriz: true, situacao: 'Ativa', porte: r[6] === '3069' ? '' : 'Médio ou grande', fonte: 'Receita Federal, Dados Abertos do CNPJ (' + REC.meta.mes.split('-').reverse().join('/') + ')' });
  c.cadastro = { fonte: 'Receita Federal, Dados Abertos do CNPJ', em: REC.meta.gerado }; c.id = 'c' + uid();
  const dtSite = REC.site && REC.site[RC.uf] ? fmtD(REC.site[RC.uf].coletado) : '';
  emailsSite(r[0]).forEach(([e, pg]) => { c.contatos.push({ nome: 'E-mail publicado no site', cargo: '', area: areaDoEmail(e), email: e, tel: '', origem: 'Site da empresa: ' + pg + (dtSite ? ' (coletado em ' + dtSite + ')' : ''), verificado: null }); });
  if (r[8] && !c.contatos.some((x) => x.email === r[8])) c.contatos.push({ nome: 'E-mail do cadastro na Receita', cargo: '', area: 'Institucional', email: r[8], tel: r[9] || '', origem: 'Cadastro da Receita Federal (' + REC.meta.mes.split('-').reverse().join('/') + '). Pode ser de terceiro; confirmar antes de enviar.', verificado: null });
  c.sc = { setor: 5, iniciativas: 0, apoio: false, cultural: false, recente: false, publico: 0, modalidade: 0, calendario: 'nenhum' };
  return c;
}

const REDES = [['linkedin', 'LinkedIn'], ['instagram', 'Instagram'], ['facebook', 'Facebook'], ['youtube', 'YouTube']];
function redesHtml(c) {
  const nome = encodeURIComponent(c.fantasia || c.razao || ''), r = c.redes || {};
  const ok = (u) => /^https?:\/\//i.test(u);
  const salvos = REDES.filter(([k]) => r[k]).map(([k, l]) => ok(r[k]) ? `<a href="${esc(r[k])}" target="_blank" rel="noopener">${l}</a>` : `${l}: ${esc(r[k])}`).join(' · ');
  const busca = `<span class="legenda">Procurar: <a href="https://www.google.com/search?q=${nome}+site+oficial" target="_blank" rel="noopener">site</a> · <a href="https://www.linkedin.com/search/results/companies/?keywords=${nome}" target="_blank" rel="noopener">LinkedIn</a> · <a href="https://www.google.com/search?q=${nome}+instagram" target="_blank" rel="noopener">Instagram</a> · <a href="https://www.google.com/search?q=${nome}+patroc%C3%ADnio" target="_blank" rel="noopener">patrocínios</a></span>`;
  return (salvos || '<span class="legenda">Nenhuma cadastrada. Use Editar dados para colar os links.</span>') + '<br>' + busca;
}
function cardCo(c) {
  const sc = score(c), cn = canalRec(c), ct = (c.contatos || []).length;
  return `<div class="card cardco" style="margin-bottom:12px"><div><input type="checkbox" data-act="sel" data-id="${c.id}" ${SEL.has(c.id) ? 'checked' : ''} aria-label="Selecionar ${esc(nomeC(c))}"></div>
  <div><div class="row" style="margin-bottom:4px"><h3 style="margin:0">${link(c)}</h3>${statusTag(c)}</div>
  <div class="row" style="margin-bottom:6px"><span class="tag">Sede: ${sedeTxt(c)}</span>${filialEm(c, F.sedeUF || 'SP') && sedeUF(c) !== (F.sedeUF || 'SP') ? `<span class="tag warn">Só filial em ${F.sedeUF || 'SP'}</span>` : ''}${clusterOf(c) ? `<span class="tag">${esc(clusterOf(c).nome)}</span>` : ''}${c.porte ? `<span class="tag">${esc(c.porte)}</span>` : ''}${c.grupo ? `<span class="tag">${esc(c.grupo)}</span>` : ''}</div>
  <p style="font-size:14px;line-height:21px"><b>Por que indicar:</b> ${esc(motivo(c))}</p>
  <p class="legenda">Canal: ${esc(cn.txt)} | ${ct} contato(s) | Cobertura da pesquisa ${sc.cobertura}%${sc.imp.length ? ' | <b style="color:var(--alerta)">' + esc(sc.imp[0]) + '</b>' : ''}</p></div>
  <div style="text-align:center">${scoreBall(sc)}<div class="legenda" style="margin-top:4px">${FAIXA[sc.faixa]}</div></div></div>`;
}
function fillRes() {
  const r = $('#res'); if (!r) return; const list = aplicar(F);
  BUSCA_IDS = list.map((c) => c.id); const todasSel = list.length && list.every((c) => SEL.has(c.id));
  r.innerHTML = `<div class="row between" style="flex-wrap:wrap;gap:8px"><p class="legenda"><b>${list.length}</b> empresa(s) encontradas, ordenadas por score.</p>${list.length ? `<label class="chk"><input type="checkbox" data-act="selTodasBusca" ${todasSel ? 'checked' : ''}> Selecionar todas as ${list.length}</label>` : ''}</div>` + (list.map(cardCo).join('') || `<div class="card empty">${S.companies.length ? 'Nenhuma empresa com esses filtros. Afrouxe um critério.' : 'A base está vazia. Importe a planilha ou cadastre empresas em <a href="#/base">Base de prospects</a>.'}</div>`);
  $('#bulk').innerHTML = bulkBar();
}

/* ------------------------------ 3. Base de prospects ------------------------------ */
const ORD = { k: 'score', dir: -1 };
document.addEventListener('input', (e) => {
  if (e.target.id !== 'buscaG') return;
  const q = norm(e.target.value.trim()), box = $('#buscaRes'); const d = q.replace(/\D/g, '');
  if (q.length < 2) { box.hidden = true; return; }
  const r = S.companies.filter((c) => norm(nomeC(c) + ' ' + c.razao).includes(q) || (d.length >= 4 && (c.cnpj || '').replace(/\D/g, '').includes(d))).slice(0, 8);
  box.innerHTML = r.length ? r.map((c) => `<a href="#/empresa/${c.id}">${esc(nomeC(c))}<span class="legenda"> ${score(c).total} pts</span></a>`).join('') : '<p class="legenda" style="padding:8px">Nada encontrado na base.</p>';
  box.hidden = false;
});
document.addEventListener('click', (e) => { const b = $('#buscaRes'); if (b && !e.target.closest('.busca-global')) b.hidden = true; if (e.target.closest('#buscaRes a')) { b.hidden = true; $('#buscaG').value = ''; } });
let FOLLOW_LOTE = false;
let BASE_IDS = [];
const ORDS = { score: ['Score', (c) => score(c).total], cobertura: ['Cobertura', (c) => score(c).cobertura], nome: ['Empresa', (c) => norm(nomeC(c))], contatos: ['Contatos com e-mail', (c) => (c.contatos || []).filter((x) => x.email).length], capital: ['Capital social', (c) => c.capital || 0], cnpj: ['CNPJ', (c) => digits(c.cnpj)], sede: ['Sede', (c) => norm(sedeUF(c) + ' ' + (sedeCidade(c) || c.cidade || ''))], setor: ['Setor e cluster', (c) => norm(c.setor || '') + ' ' + norm((clusterOf(c) || {}).nome || '')], porte: ['Porte', (c) => norm(c.porte || '')], canal: ['Canal', (c) => norm(canalRec(c).txt)], situacao: ['Situação no funil', (c) => { const o = oppR(c); return o.saida ? 100 : o.etapa || 0; }] };
const ORD_TEXTO = ['nome', 'cnpj', 'sede', 'setor', 'porte', 'canal'];
function ordenar(list) { const f = ORDS[ORD.k][1]; const v = new Map(list.map((c) => [c.id, f(c)])); return list.slice().sort((a, b) => { const x = v.get(a.id), y = v.get(b.id); return (x < y ? -1 : x > y ? 1 : 0) * ORD.dir || norm(nomeC(a)).localeCompare(norm(nomeC(b))); }); }
const thOrd = (k, l) => `<th aria-sort="${ORD.k === k ? (ORD.dir > 0 ? 'ascending' : 'descending') : 'none'}"><button class="thsort" data-act="ordBase" data-k="${k}" title="Clique para ordenar; clique de novo para inverter">${l}${ORD.k === k ? (ORD.dir > 0 ? ' ▲' : ' ▼') : ' ↕'}</button></th>`;
function vBase() {
  const list = ordenar(aplicar(F)); BASE_IDS = list.map((c) => c.id);
  const todas = list.length && list.every((c) => SEL.has(c.id));
  const rows = list.map((c) => { const sc = score(c), ct = melhorContato(c); return `<tr><td><input type="checkbox" data-act="sel" data-id="${c.id}" ${SEL.has(c.id) ? 'checked' : ''} aria-label="Selecionar ${esc(nomeC(c))}"></td><td><b>${link(c)}</b><div class="legenda">${esc(c.razao)}</div></td><td>${esc(fmtCnpj(c.cnpj)) || '<span class="tag warn">sem CNPJ</span>'}</td><td>${sedeTxt(c)}${filialEm(c, 'SP') && sedeUF(c) !== 'SP' ? '<div class="legenda">filial em SP</div>' : ''}</td><td>${esc(c.setor)}<div class="legenda">${esc((clusterOf(c) || {}).nome || 'sem cluster')}</div></td><td>${esc(c.porte)}</td><td>${scoreBall(sc)}</td><td>${sc.cobertura}%</td><td>${(c.contatos || []).length}${ct ? `<div class="legenda">${esc(ct.nome)}</div>` : ''}</td><td>${esc(ENTRADAS[c.entrada.tipo])}</td><td>${statusTag(c)}${alertaGrupo(c).length ? '<div class="legenda">grupo em conversa</div>' : ''}</td></tr>`; }).join('');
  return `<div class="page-head"><div><h1>Base de prospects</h1><p class="muted">A lista completa. Importe planilhas, salve filtros e identifique quem já foi abordado.</p></div><div class="row"><button data-act="novaEmp">Cadastrar empresa</button><button class="sec" data-act="porLista">Adicionar por CNPJs</button><button class="sec" data-act="importar">Importar planilha</button><button class="sec" data-act="exportar">Exportar planilha</button><input type="file" id="csvfile" accept=".csv,text/csv" hidden></div></div>
  <div class="split">${filtros()}<div>${bulkBar()}<div class="row between" style="flex-wrap:wrap;gap:8px"><p class="legenda"><b>${list.length}</b> de ${S.companies.length} empresas.</p><span class="row" style="gap:6px"><button class="mini sec" data-act="selTodasBaseBtn">${todas ? 'Desmarcar todas' : `Selecionar todas (${list.length})`}</button><button class="mini sec" data-act="selProntas" title="Maior score, com e-mail utilizável, ainda não abordadas">Selecionar as ${S.config.limiteDia} melhores prontas para e-mail</button><button class="mini sec" data-act="selSemCanal" title="Empresas sem canal de contato, por score">Selecionar sem canal</button></span><label class="legenda">Ordenar por <select data-act="ordSel" aria-label="Ordenar por" style="width:auto;min-width:220px;display:inline-block;margin-left:8px">${Object.entries(ORDS).map(([k, [l]]) => `<option value="${k}" ${ORD.k === k ? 'selected' : ''}>${l}${ORD_TEXTO.includes(k) ? ' (A a Z)' : k === 'situacao' ? ' (mais avançada primeiro)' : ' (maior primeiro)'}</option>`).join('')}</select></label></div><div class="tablewrap"><table class="tbase"><thead><tr><th><input type="checkbox" data-act="selTodasBase" ${todas ? 'checked' : ''} aria-label="Selecionar todas as ${list.length} empresas da lista" title="Selecionar todas as empresas da lista (respeita os filtros)"></th>${thOrd('nome', 'Empresa')}${thOrd('cnpj', 'CNPJ')}${thOrd('sede', 'Sede')}${thOrd('setor', 'Setor e cluster')}${thOrd('porte', 'Porte')}${thOrd('score', 'Score')}${thOrd('cobertura', 'Cobertura')}${thOrd('contatos', 'Contatos')}${thOrd('canal', 'Canal')}${thOrd('situacao', 'Situação')}</tr></thead><tbody>${rows || `<tr><td colspan="11" class="empty">${S.companies.length ? 'Nenhuma empresa com esses filtros.' : 'A base está vazia. Use <b>Importar planilha</b> para trazer a lista da Romã ou <b>Cadastrar empresa</b> para começar.'}</td></tr>`}</tbody></table></div></div></div>`;
}

/* ------------------------------ 4. Ficha da empresa ------------------------------ */
function vEmpresa(r) {
  const c = byId(r.id); if (!c) return '<div class="card empty">Empresa não encontrada. <a href="#/base">Voltar à base</a></div>';
  const sc = score(c), o = oppR(c), cn = canalRec(c), p = proj(), cl = clusterOf(c);
  const grupoAl = alertaGrupo(c);
  const tInsc = S.tasks.find((t) => t.cid === c.id && t.tipo === 'inscricao');
  const kv = (k, v) => v ? `<dt>${k}</dt><dd>${v}</dd>` : '';
  const acaoCanal = cn.tipo === 'inscricao' ? (tInsc ? `<span class="tag ok">Tarefa de inscrição ${tInsc.feito ? 'concluída' : 'aberta'}</span>` : `<button data-act="inscricao" data-id="${c.id}">Abrir tarefa de inscrição</button>`) + (c.entrada.link ? ` <a class="btn sec" style="background:#fff;color:var(--rosa)" href="${esc(c.entrada.link)}" target="_blank" rel="noopener">Abrir canal oficial</a>` : '') : cn.tipo === 'email' ? `<button data-act="compose" data-id="${c.id}" data-obj="apresentar">Preparar abordagem por e-mail</button>` : `<button class="sec" data-act="editEntrada" data-id="${c.id}">Registrar canal encontrado</button>`;
  return `<div class="page-head"><div><a href="#/base">← Base de prospects</a><h1>${esc(nomeC(c))}</h1><p class="muted">${esc(c.razao)} · ${esc(fmtCnpj(c.cnpj)) || 'sem CNPJ'} · ${c.situacao}</p></div><div class="row">${scoreBall(sc)}${tagFaixa(sc)}</div></div>
  ${sc.imp.map((x) => `<div class="banner" style="border:2px solid var(--alerta)"><span><b>Impedimento:</b> ${esc(x)}. O score alto não compensa isso.</span></div>`).join('')}
  ${grupoAl.map((a) => `<div class="banner" style="border:2px solid var(--rosa)"><span><b>Mesmo grupo (${esc(c.grupo)}):</b> ${link(a.c)} já está em conversa, responsável ${esc(a.resp)}. Combine antes de abordar esta marca.</span></div>`).join('')}
  <div class="grid g2" style="align-items:start"><div class="stack">
   ${cardSalic(c)}
   <div class="card"><div class="row between"><h3>Dados empresariais</h3><span class="row">${cnpjValido(c.cnpj) ? `<button class="mini" data-act="enrUm" data-id="${c.id}">Atualizar pela Receita</button>` : ''}<button class="mini sec" data-act="editEmp" data-id="${c.id}">Editar</button></span></div>
    ${c.cadastro ? `<p class="legenda">Dados cadastrais: ${esc(c.cadastro.fonte)}, consultado em ${fmtD(c.cadastro.em)}.</p>` : ''}<dl class="kv">${kv('Atividade', esc(c.resumo))}${kv('CNAE principal', c.cnae ? esc(c.cnae + ' ' + (c.cnaeDesc || '')) : '')}${kv('CNAEs secundários', (c.cnaeSec || []).slice(0, 8).map(esc).join('<br>'))}${kv('Natureza jurídica', esc(c.natureza))}${kv('Capital social (cadastro)', c.capital ? brl(c.capital) : '')}${kv('Início da atividade', fmtD(c.inicio))}${kv('Setor e cluster', esc(c.setor) + (cl ? ' · ' + esc(cl.nome) : ''))}${kv('Sede', sedeTxt(c))}${kv('Filiais', (c.filiais || []).map((f) => esc(f.cidade + '/' + f.uf)).join(', '))}${kv('Matriz ou filial', c.matriz ? 'Matriz' : 'Filial')}${kv('Porte', esc(c.porte))}${kv('Grupo econômico', esc(c.grupo))}${kv('Marcas do grupo', (c.marcas || []).map(esc).join(', '))}${kv('Faturamento', esc(c.faixaFat))}${kv('Funcionários', esc(c.faixaFunc))}${kv('Site', c.site ? esc(c.site) : '')}${kv('Redes sociais', redesHtml(c))}${kv('Notas', esc(c.nota).replace(/\n/g, '<br>'))}${kv('Fonte', esc(c.fonte))}</dl><p class="legenda">Capital social não é faturamento. Faixas de faturamento e funcionários são estimativas quando vindas de provedor. Porte e faturamento não comprovam capacidade de apoiar por incentivo.</p></div>
   <div class="card"><div class="row between"><h3>Aderência ao projeto</h3><button class="mini sec" data-act="addEv" data-id="${c.id}">Adicionar evidência</button></div><div class="row" style="margin-bottom:8px">${(c.tags || []).map((t) => `<span class="tag">${esc(t)}</span>`).join('') || '<span class="legenda">Sem tags.</span>'}</div>
    ${lista((c.evidencias || []).map((e, i) => `<li><div style="font-size:14px">A empresa ${esc(e.texto)}<div class="legenda">${esc(e.tipo === 'compra' ? 'compra direta' : e.tipo)} · ${fmtD(e.data)}${e.link ? ' · <a href="' + esc(e.link) + '" target="_blank" rel="noopener">fonte</a>' : ''}</div></div><button class="mini ghost" data-act="delEv" data-id="${c.id}" data-i="${i}">Remover</button></li>`), 'Nenhuma evidência registrada. Registre link e data de cada uma.')}</div>
   <div class="card"><div class="row between"><h3>Pessoas</h3><button class="mini sec" data-act="addCt" data-id="${c.id}">Adicionar contato</button></div>
    ${lista((c.contatos || []).map((x, i) => `<li><div><b>${esc(x.nome)}</b> ${alertasContato(c, x).map((a) => `<span class="tag warn">${a}</span>`).join(' ')} ${x.falha ? '<span class="tag warn">Falha permanente</span>' : ''}${isUnsub(x.email) ? '<span class="tag warn">Descadastrado</span>' : ''}${oppR(c).interlocutor && oppR(c).interlocutor === emailOf(x) ? '<span class="tag rosa">Conduz a conversa</span>' : ''}<div class="legenda">${esc(x.cargo)}${x.area ? ' · ' + esc(x.area) : ''} · ${esc(x.email)}${x.tel ? ' · ' + esc(x.tel) : ''}<br>Origem: ${esc(x.origem)} · verificado em ${x.verificado ? fmtD(x.verificado) : 'nunca'}</div></div><div class="row"><button class="mini sec" data-act="verif" data-id="${c.id}" data-i="${i}">Verificado hoje</button><button class="mini ghost" data-act="delCt" data-id="${c.id}" data-i="${i}">Remover</button></div></li>`), 'Nenhum contato. Sem contato, a plataforma sugere pesquisar a área responsável.')}</div>
  </div><div class="stack">
   <div class="card"><h3>Score explicado</h3><div class="break">${sc.parts.map((x) => `<div><b>${x.k}</b><div class="legenda">${esc(x.why)}</div></div><div style="text-align:right;font-weight:800">${x.pts}/${x.max}</div>`).join('')}</div>
    <div class="bar" style="margin:12px 0" role="img" aria-label="Score ${sc.total} de 100"><i style="width:${sc.total}%"></i></div>
    <p><b>Cobertura da pesquisa: ${sc.cobertura}%</b>${sc.falt.length ? `<br><span class="legenda">Falta pesquisar: ${sc.falt.join(', ')}.</span>` : ''}</p><button class="mini sec" data-act="editScore" data-id="${c.id}">Ajustar critérios</button></div>
   <div class="card"><div class="row between"><h3>Canal recomendado</h3><button class="mini sec" data-act="editEntrada" data-id="${c.id}">Editar canal</button></div><p><b>${esc(cn.txt)}</b></p>
    <dl class="kv">${kv('Tipo', esc(ENTRADAS[c.entrada.tipo]))}${kv('Link', c.entrada.link ? `<a href="${esc(c.entrada.link)}" target="_blank" rel="noopener">${esc(c.entrada.link)}</a>` : '')}${kv('Prazo', fmtD(c.entrada.prazo))}${kv('Documentos', esc(c.entrada.docs))}${kv('Instruções', esc(c.entrada.instrucoes))}${kv('Fonte', esc(c.entrada.fonte))}</dl><div class="row" style="margin-top:12px">${acaoCanal}</div></div>
   <div class="card"><div class="row between"><h3>Oportunidade: ${esc(p.nome)}</h3><button class="mini sec" data-act="editOpp" data-id="${c.id}">Editar</button></div>
    <p>${statusTag(c)}</p>${o.saida === 'retomar' ? `<p class="legenda">Retomar em ${fmtD(o.retomarEm)}.</p>` : ''}${o.motivo ? `<p class="legenda">Motivo: ${esc(o.motivo)}</p>` : ''}
    <dl class="kv">${kv('Responsável na Romã', esc(o.resp))}${kv('Quem conduz na empresa', esc(((c.contatos || []).find((x) => emailOf(x) === o.interlocutor) || {}).nome || ''))}${kv('Valor', o.valor ? brl(o.valor) : '')}${kv('Decisão prevista', fmtD(o.previsao))}${kv('Próxima ação', esc(o.proxAcao))}${kv('Retorno', fmtD(o.retorno))}${kv('Último contato', fmtD(o.ultimoContato))}</dl>
    <div class="row" style="margin-top:12px">${o.etapa ? '' : '<button class="mini" data-act="addFunil1" data-id="' + c.id + '">Selecionar para captação</button>'}${o.etapa && !o.saida ? `<select data-act="etapaSel" data-id="${c.id}" aria-label="Mover de etapa" style="width:auto">${ETAPAS.map((e) => `<option value="${e.n}"${o.etapa === e.n ? ' selected' : ''}>${e.n}. ${e.nome}</option>`).join('')}</select>` : ''}${o.etapa || o.saida ? `<button class="mini sec" data-act="saida" data-id="${c.id}">Retomar, encerrar ou descadastrar</button>` : ''}${o.saida ? `<button class="mini sec" data-act="reativar" data-id="${c.id}">Reativar</button>` : ''}</div></div>
   <div class="card"><div class="row between"><h3>Conversa e histórico</h3><span class="row"><button class="mini" data-act="addResp" data-id="${c.id}">Registrar resposta</button><button class="mini sec" data-act="addNota" data-id="${c.id}">Nota ou reunião</button></span></div>
    ${lista(hist(c).map((h) => `<li><div><span class="tag ${h.t === 'resposta' ? 'rosa' : h.t === 'envio' ? 'vinho' : ''}">${{ envio: 'E-mail enviado', resposta: 'Resposta', indicacao: 'Indicação', reuniao: 'Reunião', nota: 'Nota', etapa: 'Etapa', tarefa: 'Tarefa' }[h.t] || h.t}</span> <span class="legenda">${fmtD(h.at)} · ${esc(h.by)}</span>${h.assunto ? `<div><b style="font-size:14px">${esc(h.assunto)}</b></div>` : ''}<div style="font-size:14px;line-height:21px;white-space:pre-wrap">${esc(h.texto)}</div></div></li>`), 'Sem mensagens ou notas neste projeto.')}</div>
  </div></div>`;
}

/* ------------------------------ 5. Funil ------------------------------ */
function vFunil() {
  const cs = S.companies.filter((c) => oppR(c).etapa >= 1 && !oppR(c).saida);
  const col = (e) => { const l = cs.filter((c) => oppR(c).etapa === e.n); const tot = l.reduce((a, c) => a + (Number(oppR(c).valor) || 0), 0); return `<div class="col" data-col="${e.n}" aria-label="${e.nome}"><h4><span>${e.n}. ${e.nome}</span><span>${l.length}</span></h4>${tot ? `<div class="legenda" style="padding:0 8px 6px">${brl(tot)}</div>` : ''}${l.map((c) => { const o = oppR(c); const atr = o.retorno && o.retorno < HOJE; return `<div class="opp" draggable="true" data-drag="${c.id}"><b>${link(c)}</b><div>${esc(o.resp || 'Sem responsável')}${o.valor ? ' · ' + brl(o.valor) : ''}</div>${o.previsao ? `<div class="legenda">Decisão: ${fmtD(o.previsao)}</div>` : ''}<div class="legenda">Próxima: ${esc(o.proxAcao || 'definir')}${atr ? ' <span class="tag warn">atrasada</span>' : ''}</div><select data-act="etapaSel" data-id="${c.id}" aria-label="Mover ${esc(nomeC(c))}" style="margin-top:6px;font-size:12px;padding:4px 8px">${ETAPAS.map((x) => `<option value="${x.n}"${x.n === e.n ? ' selected' : ''}>${x.n}. ${x.nome}</option>`).join('')}</select></div>`; }).join('') || '<div class="legenda" style="padding:8px">Vazio</div>'}</div>`; };
  const sai = S.companies.filter((c) => oppR(c).saida);
  return `<div class="page-head"><div><h1>Funil de patrocínios</h1><p class="muted">As oportunidades que a equipe decidiu trabalhar para ${esc(proj().nome)}. Arraste um cartão ou use o seletor para mudar de etapa.</p></div></div><div class="kanban">${ETAPAS.map(col).join('')}</div>
  <div class="card" style="margin-top:16px"><h3>Saídas do funil <span class="tag">${sai.length}</span></h3>${lista(sai.map((c) => { const o = oppR(c); return `<li><div><b>${link(c)}</b> <span class="tag">${SAIDAS[o.saida]}</span>${o.saida === 'retomar' ? ` <span class="tag rosa">voltar em ${fmtD(o.retomarEm)}</span>` : ''}<div class="legenda">${esc(o.motivo || '')}</div></div><button class="mini sec" data-act="reativar" data-id="${c.id}">Reativar</button></li>`; }), 'Nenhuma saída registrada.')}</div>`;
}

/* ------------------------------ 6. E-mails e campanhas ------------------------------ */
function vEmails() {
  const t = TAB.emails; const tabs = [['campanha', 'Campanha'], ['modelos', 'Modelos'], ['historico', 'Enviados'], ['descad', 'Descadastros']];
  return `<div class="page-head"><div><h1>E-mails e campanhas</h1><p class="muted">Cada destinatário recebe uma mensagem própria, escrita a partir da ficha da empresa e do briefing aprovado.</p></div></div>
  <div class="tabs" role="tablist">${tabs.map(([k, l]) => `<button role="tab" aria-pressed="${t === k}" data-act="tabEm" data-t="${k}">${l}</button>`).join('')}</div>${{ campanha: vCamp, modelos: vModelos, historico: vEnviados, descad: vDescad }[t]()}`;
}
function vCamp() {
  const p = proj();
  const nSel = SEL.size, nFil = aplicar(F).length;
  if (!CAMP || !CAMP.items) {
    return `<div class="card"><h3>1. Escolha o objetivo e os destinatários</h3>
    <div class="grid g2"><div class="field"><label for="cobj">Objetivo da campanha</label><select id="cobj">${Object.entries(OBJETIVOS).map(([k, l]) => `<option value="${k}"${((CAMP && CAMP.obj === k) || (!CAMP && FOLLOW_LOTE && k === 'followup')) ? ' selected' : ''}>${l}</option>`).join('')}</select></div>
    <div class="field"><label for="clim">Volume diário</label><input id="clim" type="number" min="1" max="500" value="${S.config.limiteDia}"><div class="legenda">Contas Gmail pessoais comportam poucas centenas de envios por dia. Confirme o limite da conta e a necessidade de Google Workspace antes de campanhas grandes.</div></div></div>
    <label class="chk"><input type="radio" name="cdest" value="sel" ${nSel || !nFil ? 'checked' : ''}> Empresas selecionadas (${nSel})</label><label class="chk"><input type="radio" name="cdest" value="fil" ${!nSel && nFil ? 'checked' : ''}> Todas as empresas do filtro atual (${nFil})</label>
    <p class="legenda">Selecione empresas em Buscar ou Base, ou use os filtros. Depois volte aqui.</p><button data-act="gerar">Gerar mensagens</button></div>`;
  }
  const inc = CAMP.items.filter((i) => !i.excl && !i.bloq.length), bl = CAMP.items.filter((i) => i.bloq.length);
  const lim = S.config.limiteDia, dias = Math.ceil(inc.length / lim) || 0;
  const mail = (i) => { const c = byId(i.cid); return `<div class="mail ${i.excl ? 'excl' : ''}"><div class="row between"><div><b>${link(c)}</b> <span class="legenda">para ${esc(i.ct.nome)} &lt;${esc(i.ct.email)}&gt;</span></div><div class="row">${i.enviado ? '<span class="tag ok">Enviado</span>' : `<button class="mini sec" data-act="editMail" data-i="${i.cid}">Editar</button><button class="mini ghost" data-act="exclMail" data-i="${i.cid}">${i.excl ? 'Incluir no lote' : 'Excluir do lote'}</button>`}</div></div>
   <div class="legenda" style="margin-top:6px"><b>Assunto:</b> ${esc(i.assunto)}</div><div class="grid g3" style="margin:8px 0;font-size:13px;line-height:19px"><div><span class="rotulo muted">Abertura</span><br>${esc(i.partes.abertura)}</div><div><span class="rotulo muted">Argumento</span><br>${esc(i.partes.argumento)}</div><div><span class="rotulo muted">Pedido</span><br>${esc(i.partes.pedido)}</div></div>
   <details><summary class="legenda" style="cursor:pointer">Ver mensagem completa</summary><pre>${esc(i.corpo)}</pre></details>
   <div class="row" style="margin-top:6px">${i.pend.map((x) => `<span class="tag warn">${esc(x)}</span>`).join('')}${i.avisos.map((x) => `<span class="tag warn">${esc(x)}</span>`).join('')}${i.usou.slice(0, 3).map((x) => `<span class="tag">${esc(x)}</span>`).join('')}</div>
   ${i.excl || i.enviado ? '' : `<div class="row" style="margin-top:8px"><button class="mini" data-act="abrirGmail" data-i="${i.cid}" ${CAMP.aprovado ? '' : 'disabled'}>Abrir no Gmail</button><button class="mini sec" data-act="marcarEnv" data-i="${i.cid}" ${CAMP.aprovado ? '' : 'disabled'}>Marcar como enviado</button></div>`}</div>`; };
  return `<div class="card" style="margin-bottom:16px"><div class="row between"><h3>2. Revise o lote: ${OBJETIVOS[CAMP.obj]}</h3><button class="mini ghost" data-act="campReset">Recomeçar</button></div>
   <div class="row"><span class="tag ok">${inc.length} prontas</span><span class="tag ${bl.length ? 'warn' : ''}">${bl.length} retidas na checagem</span><span class="tag">Ritmo: ${lim}/dia${dias > 1 ? ` (${dias} dias)` : ''}</span></div>
   <label class="chk" style="margin-top:12px"><input type="checkbox" data-act="aprovar" ${CAMP.aprovado ? 'checked' : ''}> Revisei as mensagens e aprovo o lote</label>
   <p class="legenda">Esta página não envia e-mails sozinha: cada mensagem abre pronta no Gmail da Romã, e você a envia. Depois marque como enviada para registrar no histórico.</p></div>
   ${inc.map(mail).join('')}${CAMP.items.filter((i) => i.excl && !i.bloq.length).map(mail).join('')}
   ${bl.length ? `<div class="card"><h3>Retidas antes do disparo</h3>${lista(bl.map((i) => { const c = byId(i.cid); return `<li><div><b>${link(c)}</b><div class="legenda">${i.bloq.map(esc).join('; ')}</div></div></li>`; }), '')}</div>` : ''}`;
}
function vModelos() {
  const cs = S.companies.filter((c) => !c.descadastrado);
  const c = byId(CAMP_PREV) || cs[0];
  const ct = c ? melhorContato(c) : null;
  return `<div class="card"><div class="field"><label for="prevc">Prévia com a empresa</label><select id="prevc">${cs.map((x) => `<option value="${x.id}"${c && x.id === c.id ? ' selected' : ''}>${esc(nomeC(x))}</option>`).join('')}</select></div></div><div class="grid g2" style="margin-top:16px">${Object.entries(OBJETIVOS).map(([k, l]) => { const m = c ? gerarEmail(c, ct, k) : null; return `<div class="card"><h3>${l}</h3>${m ? `<p class="legenda"><b>Assunto:</b> ${esc(m.assunto)}</p><pre style="white-space:pre-wrap;font:inherit;font-size:13px;line-height:20px;background:var(--fundo-suave);padding:12px;border-radius:12px">${esc(m.corpo)}</pre>` : ''}</div>`; }).join('')}</div>`;
}
let CAMP_PREV = '';
function vEnviados() {
  const rows = []; S.companies.forEach((c) => hist(c).filter((h) => h.t === 'envio').forEach((h) => rows.push({ c, h })));
  rows.sort((a, b) => b.h.at.localeCompare(a.h.at));
  return `<div class="tablewrap"><table><thead><tr><th>Data</th><th>Empresa</th><th>Assunto</th><th>Por</th><th>Resposta</th></tr></thead><tbody>${rows.map(({ c, h }) => { const r = hist(c).find((x) => x.t === 'resposta' && x.at >= h.at); return `<tr><td>${fmtD(h.at)}</td><td>${link(c)}</td><td>${esc(h.assunto || '')}</td><td>${esc(h.by)}</td><td>${r ? '<span class="tag ok">Respondeu</span>' : '<span class="tag">Sem resposta</span>'}</td></tr>`; }).join('') || '<tr><td colspan="5" class="empty">Nenhum envio registrado.</td></tr>'}</tbody></table></div>`;
}
function vDescad() {
  return `<div class="card"><h3>Endereços descadastrados</h3><p class="legenda">Nenhuma campanha ou envio individual usa esses endereços. Falhas permanentes aparecem na ficha de cada contato.</p>
  <form id="unf" class="row" style="margin-bottom:12px"><input id="unem" type="email" placeholder="e-mail a bloquear" style="max-width:320px" aria-label="E-mail a bloquear"><button type="submit" class="mini">Bloquear</button></form>
  ${lista(S.unsub.map((e) => `<li><span>${esc(e)}</span><button class="mini ghost" data-act="desbloq" data-e="${esc(e)}">Remover bloqueio</button></li>`), 'Nenhum endereço bloqueado.')}</div>`;
}

/* ------------------------------ 7. Projetos ------------------------------ */
function vProjetos() {
  const p = proj(); const fld = (k, l, t) => `<div class="field"><label for="p_${k}">${l}</label>${t === 'area' ? `<textarea id="p_${k}" data-p="${k}">${esc(p[k])}</textarea>` : `<input id="p_${k}" data-p="${k}" ${t === 'num' ? 'type="number" min="0"' : ''} value="${esc(p[k])}">`}</div>`;
  return `<div class="page-head"><div><h1>Projetos</h1><p class="muted">O briefing oficial que a plataforma consulta ao escrever e-mails. Outros projetos da Romã entram aqui depois.</p></div><button class="sec" data-act="novoProj">Adicionar projeto</button></div>
  <div class="grid g2" style="align-items:start"><div class="card"><h3>${esc(p.nome)}</h3>${fld('nome', 'Nome do projeto')}${fld('sinopse', 'Sinopse (usada na apresentação do e-mail)', 'area')}${fld('formato', 'Formato e circulação', 'area')}${fld('publico', 'Público', 'area')}${fld('territorio', 'Território previsto')}${fld('meta', 'Meta de captação (R$)', 'num')}${fld('assinatura', 'Assinatura dos e-mails')}</div>
  <div class="stack"><div class="card"><h3>Informações validadas</h3><p class="legenda">Só o que estiver aqui pode aparecer nos e-mails: aprovações, incentivos, valores e contrapartidas. Uma por linha. Vazio, os e-mails não citam nada disso.</p><textarea data-p="aprovacoes" aria-label="Informações validadas">${esc((p.aprovacoes || []).join('\n'))}</textarea></div>
  <div class="card"><div class="row between"><h3>Materiais aprovados</h3><button class="mini sec" data-act="addMat">Adicionar</button></div>${lista((p.materiais || []).map((m, i) => `<li><span><b>${esc(m.nome)}</b> <span class="legenda">${esc(m.link)}</span></span><button class="mini ghost" data-act="delMat" data-i="${i}">Remover</button></li>`), 'Nenhum material. Cadastre a apresentação aprovada para os envios de proposta.')}</div>
  <div class="card"><h3>Ajustes da captação</h3><div class="field"><label for="cf1">Follow-up sugerido após (dias)</label><input id="cf1" type="number" min="1" data-cf="followDias" value="${S.config.followDias}"></div><div class="field"><label for="cf2">Volume diário de envios</label><input id="cf2" type="number" min="1" data-cf="limiteDia" value="${S.config.limiteDia}"></div><div class="field"><label for="cf3">Janela de evidência recente (anos)</label><input id="cf3" type="number" min="1" data-cf="janelaAnos" value="${S.config.janelaAnos}"></div>
  <div class="grid g3"><div class="field"><label for="cf4">Prioritária a partir de</label><input id="cf4" type="number" data-cff="0" value="${S.config.faixas[0]}"></div><div class="field"><label for="cf5">Segunda onda a partir de</label><input id="cf5" type="number" data-cff="1" value="${S.config.faixas[1]}"></div><div class="field"><label for="cf6">Pesquisa a partir de</label><input id="cf6" type="number" data-cff="2" value="${S.config.faixas[2]}"></div></div></div>
  ${cardPlanilha()}<div class="card"><h3>Dados</h3><div class="row"><button class="mini ghost" data-act="limparTestes">Apagar funil e histórico (testes)</button><button class="sec mini" data-act="exportarJSON">Exportar backup</button></div><p class="legenda">${planCfg().url ? 'A base também está na planilha do Google.' : 'Os dados ficam neste navegador. Ligue a planilha do Google ou exporte um backup antes de trocar de computador.'}</p></div></div></div>
  <div class="card" style="margin-top:16px"><h3>Projetos da Romã</h3>${lista(S.projects.map((x) => `<li><span><b>${esc(x.nome)}</b> ${x.id === S.project ? '<span class="tag rosa">ativo</span>' : ''}</span>${x.id === S.project ? '' : `<button class="mini sec" data-act="ativarProj" data-id="${x.id}">Ativar</button>`}</li>`), '')}</div>`;
}

/* ------------------------------ 8. Relatórios ------------------------------ */
function vRelatorios() {
  const dim = TAB.rel;
  const key = { cluster: (c) => (clusterOf(c) || { nome: 'Sem cluster' }).nome, canal: (c) => ENTRADAS[c.entrada.tipo], resp: (c) => oppR(c).resp || 'Sem responsável' }[dim];
  const g = {};
  S.companies.forEach((c) => {
    const o = oppR(c), h = hist(c); const k = key(c);
    const r = (g[k] = g[k] || { n: 0, ab: 0, resp: 0, ind: 0, int: 0, reu: 0, prop: 0, conf: 0, rec: 0 });
    if (!(o.etapa || o.saida || abordada(c))) return;
    r.n++; if (abordada(c)) r.ab++; if (h.some((x) => x.t === 'resposta')) r.resp++; if (h.some((x) => x.t === 'indicacao')) r.ind++;
    if (o.etapa >= 4) r.int++; r.reu += h.filter((x) => x.t === 'reuniao').length; if (o.etapa >= 5) r.prop++; if (o.etapa >= 7) r.conf++; if (o.etapa === 8) r.rec += Number(o.valor) || 0;
  });
  const keys = Object.keys(g).filter((k) => g[k].n);
  const mx = Math.max(1, ...keys.map((k) => g[k].ab));
  const tot = keys.reduce((a, k) => { Object.keys(g[k]).forEach((x) => (a[x] = (a[x] || 0) + g[k][x])); return a; }, {});
  return `<div class="page-head"><div><h1>Relatórios</h1><p class="muted">Quais clusters, canais e responsáveis geram conversas, reuniões, propostas e recursos recebidos.</p></div></div>
  <div class="tabs">${[['cluster', 'Por cluster'], ['canal', 'Por canal de entrada'], ['resp', 'Por responsável']].map(([k, l]) => `<button aria-pressed="${dim === k}" data-act="tabRel" data-t="${k}">${l}</button>`).join('')}</div>
  <div class="tablewrap"><table><thead><tr><th>Grupo</th><th>Empresas no funil</th><th>Abordadas</th><th>Respostas humanas</th><th>Indicações ao decisor</th><th>Conversas com interesse</th><th>Reuniões</th><th>Propostas</th><th>Confirmados</th><th>Recebido</th></tr></thead><tbody>${keys.map((k) => { const r = g[k]; return `<tr><td><b>${esc(k)}</b><div class="bar" style="margin-top:4px;min-width:90px"><i style="width:${Math.round((r.ab / mx) * 100)}%"></i></div></td><td>${r.n}</td><td>${r.ab}</td><td>${r.resp}</td><td>${r.ind}</td><td>${r.int}</td><td>${r.reu}</td><td>${r.prop}</td><td>${r.conf}</td><td>${brl(r.rec)}</td></tr>`; }).join('') || '<tr><td colspan="10" class="empty">Ainda não há empresas no funil.</td></tr>'}${keys.length ? `<tr><td><b>Total</b></td><td>${tot.n}</td><td>${tot.ab}</td><td>${tot.resp}</td><td>${tot.ind}</td><td>${tot.int}</td><td>${tot.reu}</td><td>${tot.prop}</td><td>${tot.conf}</td><td>${brl(tot.rec)}</td></tr>` : ''}</tbody></table></div>
  <p class="legenda" style="margin-top:8px">Com poucos dados, use estes números como pista. A probabilidade de fechamento só faz sentido quando houver histórico suficiente.</p>
  <div class="card" style="margin-top:24px"><h3>Histórico de alterações</h3>${lista(S.log.slice(0, 60).map((l) => `<li><span style="font-size:14px">${esc(l.msg)}</span><span class="legenda">${esc(l.by)} · ${new Date(l.at).toLocaleString('pt-BR')}</span></li>`), 'Nenhuma alteração registrada ainda.')}</div>`;
}

/* ------------------------------ ações ------------------------------ */
function addHist(c, t, texto, extra) { c.historico.push(Object.assign({ id: 'h' + uid(), pid: S.project, t, at: HOJE, by: S.user, texto }, extra || {})); }
function toFunil(c, etapa) { const o = opp(c); if (!o.etapa) { o.etapa = etapa || 1; o.saida = null; o.resp = o.resp || S.user; o.proxAcao = ETAPAS[o.etapa - 1].prox; logChange(`${nomeC(c)}: selecionada para captação`); } }
function moveEtapa(id, n) {
  const c = byId(id), o = opp(c); if (!c || o.etapa === n) return;
  const old = o.etapa; if (o.proxAcao === (ETAPAS[old - 1] || {}).prox || !o.proxAcao) o.proxAcao = ETAPAS[n - 1].prox;
  o.etapa = n; o.saida = null; addHist(c, 'etapa', `Etapa: ${ETAPAS[n - 1].nome}`); logChange(`${nomeC(c)}: etapa ${n}, ${ETAPAS[n - 1].nome}`); rerender();
  if (n >= 5) editOpp(id, 'Registre valor, decisão prevista e interlocutor');
}
function editOpp(id, intro) {
  const c = byId(id), o = oppR(c);
  askForm('Oportunidade: ' + nomeC(c), [{ n: 'resp', l: 'Responsável na Romã', t: 'select', v: o.resp, opts: USUARIOS.map((u) => [u, u]) }, { n: 'interlocutor', l: 'Quem conduz a conversa na empresa', t: 'select', v: o.interlocutor, opts: [['', 'Ainda não definido']].concat((c.contatos || []).filter((x) => emailOf(x)).map((x) => [emailOf(x), x.nome + ' (' + x.cargo + ')'])) }, { n: 'valor', l: 'Valor solicitado ou negociado (R$)', t: 'number', v: o.valor }, { n: 'previsao', l: 'Previsão de decisão', t: 'date', v: o.previsao }, { n: 'proxAcao', l: 'Próxima ação', v: o.proxAcao, req: true }, { n: 'retorno', l: 'Data do próximo contato', t: 'date', v: o.retorno }], (v) => { Object.assign(opp(c), v); logChange(`${nomeC(c)}: atualizou oportunidade`); rerender(); }, 'Salvar', intro);
}
function askSaida(id) {
  const c = byId(id);
  askForm('Sair do funil: ' + nomeC(c), [{ n: 'tipo', l: 'Saída', t: 'select', v: 'retomar', opts: Object.entries(SAIDAS) }, { n: 'data', l: 'Data para retomar', t: 'date', when: ['tipo', ['retomar']], req: true }, { n: 'motivo', l: 'Motivo', t: 'textarea' }], (v) => {
    const o = opp(c); o.saida = v.tipo; o.motivo = v.motivo;
    if (v.tipo === 'retomar') { o.retomarEm = v.data; o.retorno = v.data; o.proxAcao = 'Retomar a conversa'; }
    if (v.tipo === 'descadastrada') { c.descadastrado = true; (c.contatos || []).forEach((x) => { const e = emailOf(x); if (e && !S.unsub.includes(e)) S.unsub.push(e); }); }
    addHist(c, 'nota', `Saída: ${SAIDAS[v.tipo]}${v.data ? ' até ' + fmtD(v.data) : ''}. ${v.motivo}`); logChange(`${nomeC(c)}: ${SAIDAS[v.tipo]}`); rerender();
  });
}
function compose(id, obj, ctEmail) {
  const c = byId(id); if (!c) return; const cts = (c.contatos || []).filter((x) => emailOf(x));
  const pick = (ctEmail && cts.find((x) => emailOf(x) === ctEmail)) || melhorContato(c) || cts[0] || null;
  const ck = checar(c, pick);
  const m = pick ? gerarEmail(c, pick, obj) : gerarEmail(c, null, obj);
  modal(`<h3>E-mail para ${esc(nomeC(c))}</h3>
  ${ck.bloq.map((x) => `<div class="banner" style="border:2px solid var(--alerta)"><span><b>Atenção:</b> ${esc(x)}</span></div>`).join('')}${ck.avisos.map((x) => `<div class="banner" style="border:2px solid var(--rosa)"><span><b>Grupo:</b> ${esc(x)}</span></div>`).join('')}
  <div class="grid g2"><div class="field"><label for="m_ct">Destinatário</label><select id="m_ct">${cts.map((x) => `<option value="${esc(emailOf(x))}"${pick && emailOf(x) === emailOf(pick) ? ' selected' : ''}>${esc(x.nome)} &lt;${esc(x.email)}&gt;</option>`).join('') || '<option value="">Sem contato com e-mail</option>'}</select></div>
  <div class="field"><label for="m_ob">Objetivo</label><select id="m_ob">${Object.entries(OBJETIVOS).map(([k, l]) => `<option value="${k}"${k === obj ? ' selected' : ''}>${l}</option>`).join('')}</select></div></div>
  <div class="field"><label for="m_su">Assunto</label><input id="m_su" value="${esc(m.assunto)}"></div><div class="field"><label for="m_bo">Mensagem</label><textarea id="m_bo" style="min-height:300px">${esc(m.corpo)}</textarea></div>
  <div class="row" style="margin-bottom:12px">${m.pend.map((x) => `<span class="tag warn">${esc(x)}</span>`).join('')}</div><p class="legenda"><b>Informações usadas:</b> ${m.usou.map(esc).join(' | ') || 'nenhuma específica'}</p>
  <div class="row" style="margin-top:12px"><button id="m_gm" ${pick ? '' : 'disabled'}>Abrir no Gmail</button><button class="sec" id="m_cp">Copiar texto</button><button class="sec" id="m_ok" ${pick ? '' : 'disabled'}>Marcar como enviado</button><button class="ghost" data-act="close">Fechar</button></div>`, true);
  const val = () => ({ to: $('#m_ct').value, su: $('#m_su').value, bo: $('#m_bo').value });
  $('#m_ct').onchange = () => compose(id, $('#m_ob').value, $('#m_ct').value); $('#m_ob').onchange = () => compose(id, $('#m_ob').value, $('#m_ct').value);
  $('#m_gm').onclick = () => { const v = val(); window.open(gmailUrl(v.to, v.su, v.bo), '_blank', 'noopener'); };
  $('#m_cp').onclick = () => { const v = val(); (navigator.clipboard ? navigator.clipboard.writeText(v.su + '\n\n' + v.bo) : Promise.reject()).then(() => toast('Texto copiado.'), () => toast('Não foi possível copiar. Selecione o texto manualmente.')); };
  $('#m_ok').onclick = () => { const v = val(); registrarEnvio(c, v.to, v.su, v.bo, ck.bloq.length ? 'Marcado como enviado apesar de alertas' : ''); closeModal(); rerender(); toast('Envio registrado no histórico.'); };
}
function registrarEnvio(c, to, su, bo) {
  addHist(c, 'envio', `Para ${to}\n\n${bo}`.slice(0, 400) + (bo.length > 360 ? '...' : ''), { assunto: su });
  const o = opp(c); if (!o.etapa) toFunil(c, 3); if (o.etapa < 3) { o.etapa = 3; } o.ultimoContato = HOJE; const d = new Date(TODAY); d.setDate(d.getDate() + S.config.followDias); o.retorno = iso(d); o.proxAcao = 'Registrar protocolo ou fazer follow-up'; o.resp = o.resp || S.user;
  logChange(`${nomeC(c)}: e-mail enviado para ${to}`);
}
function addResp(id) {
  const c = byId(id);
  askForm('Registrar resposta: ' + nomeC(c), [{ n: 'quem', l: 'Quem respondeu', t: 'select', opts: (c.contatos || []).map((x) => [x.nome, x.nome]).concat([['Outra pessoa', 'Outra pessoa']]) }, { n: 'tipo', l: 'O que a resposta diz', t: 'select', v: 'interesse', opts: [['interesse', 'Pediu informações ou mostrou interesse'], ['indicacao', 'Indicou outra pessoa'], ['retorno', 'Pediu para voltar em outra data'], ['remocao', 'Pediu para sair da lista'], ['falha', 'E-mail com falha permanente'], ['outra', 'Outra resposta']] }, { n: 'texto', l: 'Texto da resposta', t: 'textarea', req: true },
    { n: 'indNome', l: 'Nome da pessoa indicada', when: ['tipo', ['indicacao']], req: true }, { n: 'indCargo', l: 'Cargo', when: ['tipo', ['indicacao']] }, { n: 'indEmail', l: 'E-mail da pessoa indicada', t: 'email', when: ['tipo', ['indicacao']] }, { n: 'data', l: 'Data do próximo contato', t: 'date', when: ['tipo', ['indicacao', 'retorno']] }],
  (v) => {
    const o = opp(c);
    addHist(c, 'resposta', v.texto, { by: v.quem, tratado: true });
    if (v.tipo === 'interesse') { o.etapa = Math.max(o.etapa || 0, 4); o.proxAcao = ETAPAS[3].prox; o.saida = null; }
    if (v.tipo === 'indicacao') {
      const n = { nome: v.indNome, cargo: v.indCargo, area: 'Patrocínios', email: v.indEmail, tel: '', origem: 'Indicação de ' + v.quem + ' em ' + fmtD(HOJE), verificado: null };
      c.contatos.push(n); o.interlocutor = emailOf(n); o.etapa = Math.max(o.etapa || 0, 4); o.saida = null; o.proxAcao = `Apresentar o projeto a ${v.indNome} com o contexto da indicação`; if (v.data) o.retorno = v.data;
      addHist(c, 'indicacao', `${v.quem} indicou ${v.indNome}${v.indCargo ? ', ' + v.indCargo : ''}. Passa a conduzir a conversa.`);
    }
    if (v.tipo === 'retorno') { o.saida = 'retomar'; o.retomarEm = v.data; o.retorno = v.data; o.proxAcao = 'Retomar a conversa'; }
    if (v.tipo === 'remocao') { c.descadastrado = true; o.saida = 'descadastrada'; (c.contatos || []).forEach((x) => { const e = emailOf(x); if (e && !S.unsub.includes(e)) S.unsub.push(e); }); }
    if (v.tipo === 'falha') { const x = (c.contatos || []).find((y) => y.nome === v.quem); if (x) { x.falha = true; if (emailOf(x)) S.unsub.push(emailOf(x)); } }
    logChange(`${nomeC(c)}: resposta registrada (${v.tipo})`); rerender();
    if (v.tipo === 'indicacao') toast('Indicação cadastrada. Prepare a apresentação ao novo contato.');
  }, 'Registrar');
}
function iniciarCamp() {
  const dest = (document.querySelector('input[name=cdest]:checked') || {}).value; const obj = $('#cobj').value;
  S.config.limiteDia = Number($('#clim').value) || 30;
  const list = dest === 'sel' && SEL.size ? [...SEL].map(byId).filter(Boolean) : aplicar(F);
  if (!list.length) { toast('Nenhuma empresa para o lote.'); return; }
  const vistos = new Set(), items = [];
  list.forEach((c) => {
    const ct = melhorContato(c); const ck = checar(c, ct); const bloq = ck.bloq.slice();
    if (ct) { const e = emailOf(ct); if (vistos.has(e)) bloq.push('E-mail duplicado no lote'); vistos.add(e); }
    const m = gerarEmail(c, ct, obj);
    items.push({ cid: c.id, ct: ct || { nome: '-', email: '' }, assunto: m.assunto, corpo: m.corpo, partes: m.partes, usou: m.usou, pend: m.pend, avisos: ck.avisos, bloq, excl: false, enviado: false });
  });
  CAMP = { obj, items, aprovado: false }; rerender();
}
const dl = (name, txt, type) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); };
const MSG_CNPJ = { invalido: 'CNPJ inválido: confira os 14 dígitos.', nao_encontrado: 'CNPJ não encontrado no cadastro público.', limite: 'A fonte pública pediu para aguardar. Tente de novo em instantes.', rede: 'Não consegui acessar a fonte pública agora. Verifique a conexão.', falha: 'A consulta falhou. Tente novamente.' };
async function rodarEnriquecimento(ids) {
  if (!ids.length) { toast('Nada para atualizar.'); return; }
  modal(`<h3>Atualizando pelo cadastro público</h3><p id="enp">Preparando...</p><p class="legenda">Consulta à Receita Federal via BrasilAPI, uma empresa por vez, para respeitar o limite da fonte.</p>`);
  const r = await enriquecerLote(ids, (i, n, nome) => { const e = $('#enp'); if (e) e.textContent = `${i} de ${n}: ${nome}`; });
  closeModal(); rerender();
  modal(`<h3>Atualização concluída</h3><p><b>${r.ok}</b> empresa(s) atualizada(s).</p>${r.sug ? `<p class="legenda">${r.sug} receberam cluster sugerido pelo CNAE. Confirme na ficha.</p>` : ''}${r.nao ? `<p class="legenda">${r.nao} CNPJ(s) não encontrados no cadastro público.</p>` : ''}${r.invalido ? `<p class="legenda">${r.invalido} sem CNPJ válido, ignoradas.</p>` : ''}${r.falha ? `<p class="legenda">${r.falha} falharam por limite ou conexão. Tente de novo mais tarde.</p>` : ''}<button data-act="close">Fechar</button>`);
}
function porLista() {
  askForm('Adicionar por lista de CNPJs', [{ n: 'lista', l: 'CNPJs, um por linha ou separados por vírgula', t: 'textarea', req: true, hint: 'Cada CNPJ é consultado no cadastro público (Receita Federal, via BrasilAPI) e a ficha nasce com razão social, CNAE, porte, situação e sede.' }], (v) => {
    const todos = [...new Set((v.lista.match(/\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}/g) || []).map(digits))];
    const novos = []; let dup = 0, inv = 0;
    todos.forEach((d) => { if (!cnpjValido(d)) { inv++; return; } if (S.companies.some((x) => digits(x.cnpj) === d)) { dup++; return; } const c = emp({ cnpj: fmtCnpj(d), razao: fmtCnpj(d), fonte: 'Lista de CNPJs' }); c.id = 'c' + uid(); c.sc = { setor: 5, iniciativas: 0, apoio: false, cultural: false, recente: false, publico: 0, modalidade: 0, calendario: 'nenhum' }; S.companies.push(c); novos.push(c.id); });
    logChange(`Adicionou ${novos.length} CNPJ(s) por lista`); save(); if (dup || inv) toast(`${dup} já estavam na base e ${inv} eram inválidos.`);
    rodarEnriquecimento(novos);
  }, 'Adicionar e consultar');
}
function novaEmp() {
  const campos = [{ n: 'cnpj', l: 'CNPJ', hint: 'Informe o CNPJ e use “Consultar CNPJ” para preencher a partir da BrasilAPI (cadastro público).' }, { n: 'razao', l: 'Razão social', req: true }, { n: 'fantasia', l: 'Nome fantasia' }, { n: 'site', l: 'Site' }, { n: 'cidade', l: 'Cidade da sede' }, { n: 'uf', l: 'UF da sede' }, { n: 'cnae', l: 'CNAE principal' }, { n: 'cnaeDesc', l: 'Descrição do CNAE' }, { n: 'setor', l: 'Setor comercial' }, { n: 'cluster', l: 'Cluster', t: 'select', opts: [['', 'Definir depois']].concat(CLUSTERS.map((x) => [x.id, x.nome])) }, { n: 'porte', l: 'Porte', t: 'select', opts: [['', 'Não informado'], ['Pequeno', 'Pequeno'], ['Médio', 'Médio'], ['Grande', 'Grande']] }, { n: 'grupo', l: 'Grupo econômico' }];
  askForm('Cadastrar empresa', campos, (v) => {
    const d = digits(v.cnpj);
    const dup = d.length === 14 ? S.companies.find((x) => digits(x.cnpj) === d) : null;
    if (dup) { toast('Esse CNPJ já está na base. Abrindo a ficha existente.'); go('#/empresa/' + dup.id); return; }
    const c = emp(Object.assign(v, { cnpj: fmtCnpj(v.cnpj), uf: (v.uf || '').toUpperCase(), exemplo: false, fonte: 'Cadastro manual' })); c.id = 'c' + uid();
    c.sc = { setor: 5, iniciativas: 0, apoio: false, cultural: false, recente: false, publico: 0, modalidade: 0, calendario: 'nenhum' };
    S.companies.push(c); logChange('Cadastrou ' + nomeC(c));
    const irm = c.grupo ? S.companies.filter((o) => o.id !== c.id && o.grupo === c.grupo) : [];
    if (irm.length) toast('Mesmo grupo de ' + nomeC(irm[0]) + '. Veja a ficha antes de abordar.');
    rerender(); go('#/empresa/' + c.id);
  }, 'Cadastrar');
  const bt = document.createElement('button'); bt.type = 'button'; bt.className = 'mini sec'; bt.textContent = 'Consultar CNPJ'; bt.style.marginTop = '6px';
  $('#f_cnpj').insertAdjacentElement('afterend', bt);
  bt.onclick = async () => { bt.disabled = true; const r = await buscaCNPJ($('#f_cnpj').value); bt.disabled = false; if (!r.ok) { toast(MSG_CNPJ[r.erro] || MSG_CNPJ.falha); return; } const j = patchDoCadastro(r.ok); const set = (n, val) => { if (val && $('#f_' + n)) $('#f_' + n).value = val; }; set('razao', j.razao); set('fantasia', j.fantasia); set('cidade', j.cidade); set('uf', j.uf); set('cnae', j.cnae); set('cnaeDesc', j.cnaeDesc); set('porte', j.porte === 'Médio ou grande' ? '' : j.porte); set('setor', tc((j.cnaeDesc || '').split(',')[0])); const s = sugerirCluster(j.cnae); if (s) $('#f_cluster').value = s; toast('Dados do cadastro público preenchidos. Confira antes de salvar.'); };
}

/* ------------------------------ eventos ------------------------------ */
const ACT = {
  close: () => closeModal(),
  tratar: (d) => { const c = byId(d.id); const h = c.historico.find((x) => x.id === d.h); if (h) h.tratado = true; logChange(`${nomeC(c)}: resposta marcada como tratada`); rerender(); },
  compose: (d) => compose(d.id, d.obj || 'apresentar'),
  inscricao: (d) => { const c = byId(d.id); if (S.tasks.find((t) => t.cid === c.id && t.tipo === 'inscricao' && !t.feito)) { toast('A tarefa já está aberta.'); return; } S.tasks.push({ id: 't' + uid(), cid: c.id, tipo: 'inscricao', titulo: 'Inscrever o projeto em ' + nomeC(c), prazo: c.entrada.prazo, feito: false, check: String(c.entrada.docs || 'Reunir documentos exigidos').split(/[;\n]/).map((x) => ({ txt: x.trim(), ok: false })).filter((x) => x.txt).concat([{ txt: 'Submeter e anotar o protocolo', ok: false }]) }); toFunil(c, 2); addHist(c, 'tarefa', 'Tarefa de inscrição aberta com checklist de documentos.'); logChange(`${nomeC(c)}: abriu tarefa de inscrição`); rerender(); toast('Tarefa de inscrição criada em Minha captação.'); },
  check: (d, e) => { const t = S.tasks.find((x) => x.id === d.t); if (t) { t.check[Number(d.i)].ok = e.target.checked; save(); } },
  tarefaOk: (d) => { const t = S.tasks.find((x) => x.id === d.t); t.feito = true; const c = byId(t.cid); if (c && t.tipo === 'inscricao') { askForm('Registrar protocolo', [{ n: 'prot', l: 'Número ou comprovante do protocolo' }], (v) => { addHist(c, 'envio', 'Inscrição submetida. Protocolo: ' + (v.prot || 'não informado'), { assunto: 'Inscrição em formulário ou portal' }); const o = opp(c); o.etapa = Math.max(o.etapa || 0, 3); o.ultimoContato = HOJE; o.proxAcao = 'Acompanhar a avaliação da inscrição'; logChange(`${nomeC(c)}: inscrição submetida`); rerender(); }, 'Registrar'); } rerender(); },
  sel: (d, e) => { e.target.checked ? SEL.add(d.id) : SEL.delete(d.id); const b = $('#bulk'); if (b) b.innerHTML = bulkBar(); else rerender(); },
  limpaSel: () => { SEL.clear(); rerender(); },
  addFunil: () => { SEL.forEach((id) => { const c = byId(id); if (!oppR(c).etapa) toFunil(c, canalRec(c).tipo === 'pesquisa' ? 1 : 2); }); toast(SEL.size + ' empresa(s) no funil.'); SEL.clear(); rerender(); },
  addFunil1: (d) => { toFunil(byId(d.id), 1); rerender(); },
  campSel: () => { CAMP = null; TAB.emails = 'campanha'; go('#/emails'); },
  setCluster: () => askForm('Definir cluster', [{ n: 'cl', l: 'Cluster', t: 'select', opts: CLUSTERS.map((x) => [x.id, x.nome]) }], (v) => { SEL.forEach((id) => { byId(id).cluster = v.cl; }); logChange(`Definiu cluster para ${SEL.size} empresa(s)`); SEL.clear(); rerender(); }),
  exemploPaloma: () => { F = clone(F0); F.sedeUF = 'SP'; F.setores = ['Autopeças', 'Pneus', 'Lubrificantes'].filter((s) => S.companies.some((c) => c.setor === s)); F.situacao = 'Ativa'; F.evidencia = false; render(); },
  limparF: () => { F = clone(F0); render(); },
  salvarF: () => askForm('Salvar filtro', [{ n: 'nome', l: 'Nome do filtro', req: true }], (v) => { S.saved.push({ nome: v.nome, f: clone(F) }); save(); render(); }),
  usarF: (d, e) => { e.preventDefault(); F = Object.assign(clone(F0), clone(S.saved[Number(d.i)].f)); render(); },
  delF: (d, e) => { e.preventDefault(); S.saved.splice(Number(d.i), 1); save(); render(); },
  tabBusca: (d) => { TAB.busca = d.t; render(); },
  exemploRec: () => { RC.uf = 'SP'; RC.clusters = ['cadeia']; RC.q = ''; RC.mun = ''; RC.capMin = 1000000; render(); },
  recSel: (d, e) => { e.target.checked ? RC.sel.add(d.id) : RC.sel.delete(d.id); fillRec(); },
  recLimpa: () => { RC.sel.clear(); fillRec(); },
  recTodasVis: (d, e) => { const jaTem = new Set(S.companies.map((c) => digits(c.cnpj))); filtrarRec().slice(0, RC.limit).forEach((r) => { if (jaTem.has(r[0])) return; e.target.checked ? RC.sel.add(r[0]) : RC.sel.delete(r[0]); }); fillRec(); },
  recTodas: () => { const jaTem = new Set(S.companies.map((c) => digits(c.cnpj))); filtrarRec().filter((r) => !jaTem.has(r[0])).slice(0, REC_MAX).forEach((r) => RC.sel.add(r[0])); fillRec(); toast(`${RC.sel.size.toLocaleString('pt-BR')} empresa(s) selecionadas.`); },
  selTodasBase: (d, e) => { BASE_IDS.forEach((id) => (e.target.checked ? SEL.add(id) : SEL.delete(id))); rerender(); },
  selTodasBaseBtn: () => { const todas = BASE_IDS.length && BASE_IDS.every((id) => SEL.has(id)); BASE_IDS.forEach((id) => (todas ? SEL.delete(id) : SEL.add(id))); rerender(); },
  selTodasBusca: (d, e) => { BUSCA_IDS.forEach((id) => (e.target.checked ? SEL.add(id) : SEL.delete(id))); rerender(); },
  recMais: () => { RC.limit += 100; fillRec(); },
  recAdd: () => { let n = 0; const novos = [], jaTem = new Set(S.companies.map((x) => digits(x.cnpj))), linhas = new Map((REC.uf[RC.uf] || []).map((x) => [x[0], x])); RC.sel.forEach((cn) => { if (jaTem.has(cn)) return; const r = linhas.get(cn); if (r) { const c = empDeLinhaRec(r); S.companies.push(c); novos.push(c.id); jaTem.add(cn); n++; } }); RC.sel.clear(); logChange(`Adicionou ${n} empresa(s) da base da Receita`); save(); fillRec(); if (n <= 30) { toast(`${n} empresa(s) adicionadas à sua base. Atualizando pelo cadastro online...`); rodarEnriquecimento(novos); } else toast(`${n.toLocaleString('pt-BR')} empresas adicionadas com os dados da Receita. Para completar CNAEs secundários, use "Atualizar pela Receita" na Base de prospects.`); },
  novaEmp: () => novaEmp(),
  porLista: () => porLista(),
  enrSel: () => { const ids = [...SEL]; SEL.clear(); rodarEnriquecimento(ids); },
  enrImp: () => { closeModal(); rodarEnriquecimento((window.__imp || []).filter((id) => byId(id) && cnpjValido(byId(id).cnpj))); },
  enrUm: (d) => rodarEnriquecimento([d.id]),
  importar: () => $('#csvfile').click(),
  exportar: () => dl('prospects-roma-atomica.csv', toCSV(aplicar(F)), 'text/csv;charset=utf-8'),
  exportarJSON: () => dl('backup-captacao-roma.json', JSON.stringify(S), 'application/json'),
  editEmp: (d) => { const c = byId(d.id); askForm('Editar dados', [{ n: 'razao', l: 'Razão social', v: c.razao, req: true }, { n: 'fantasia', l: 'Nome fantasia', v: c.fantasia }, { n: 'cnpj', l: 'CNPJ', v: c.cnpj }, { n: 'site', l: 'Site', v: c.site }, { n: 'rLinkedin', l: 'LinkedIn (link da página)', v: (c.redes || {}).linkedin || '' }, { n: 'rInstagram', l: 'Instagram (link)', v: (c.redes || {}).instagram || '' }, { n: 'rFacebook', l: 'Facebook (link)', v: (c.redes || {}).facebook || '' }, { n: 'rYoutube', l: 'YouTube (link)', v: (c.redes || {}).youtube || '' }, { n: 'situacao', l: 'Situação cadastral', t: 'select', v: c.situacao, opts: [['Ativa', 'Ativa'], ['Baixada', 'Baixada'], ['Inapta', 'Inapta'], ['Suspensa', 'Suspensa'], ['Nula', 'Nula']] }, { n: 'matriz', l: 'Este CNPJ é a matriz', t: 'checkbox', v: c.matriz }, { n: 'cidade', l: 'Cidade deste CNPJ', v: c.cidade }, { n: 'uf', l: 'UF deste CNPJ', v: c.uf }, { n: 'sedeUF', l: 'UF da sede (se este CNPJ for filial)', v: c.sedeUF || '' }, { n: 'filiais', l: 'Filiais (Cidade/UF, separadas por vírgula)', v: (c.filiais || []).map((f) => f.cidade + '/' + f.uf).join(', ') }, { n: 'cnae', l: 'CNAE principal', v: c.cnae }, { n: 'cnaeDesc', l: 'Descrição do CNAE', v: c.cnaeDesc }, { n: 'setor', l: 'Setor comercial', v: c.setor }, { n: 'resumo', l: 'O que a empresa faz', t: 'textarea', v: c.resumo }, { n: 'cluster', l: 'Cluster', t: 'select', v: c.cluster, opts: [['', 'Sem cluster']].concat(CLUSTERS.map((x) => [x.id, x.nome])) }, { n: 'tags', l: 'Tags (separadas por vírgula)', v: (c.tags || []).join(', '), hint: TAGS.join(', ') }, { n: 'porte', l: 'Porte', v: c.porte }, { n: 'grupo', l: 'Grupo econômico', v: c.grupo }, { n: 'marcas', l: 'Marcas (separadas por vírgula)', v: (c.marcas || []).join(', ') }, { n: 'faixaFat', l: 'Faturamento estimado', v: c.faixaFat }, { n: 'faixaFunc', l: 'Funcionários estimados', v: c.faixaFunc }, { n: 'nota', l: 'Notas', t: 'textarea', v: c.nota }], (v) => { const dup = digits(v.cnpj).length === 14 && S.companies.find((x) => x.id !== c.id && digits(x.cnpj) === digits(v.cnpj)); if (dup) { toast('Esse CNPJ já pertence a ' + nomeC(dup) + '.'); return; } Object.assign(c, v, { redes: { linkedin: v.rLinkedin.trim(), instagram: v.rInstagram.trim(), facebook: v.rFacebook.trim(), youtube: v.rYoutube.trim() }, cnpj: fmtCnpj(v.cnpj), uf: v.uf.toUpperCase(), filiais: v.filiais.split(',').map((x) => x.trim()).filter(Boolean).map((x) => { const [ci, u] = x.split('/'); return { cidade: (ci || '').trim(), uf: (u || '').trim().toUpperCase() }; }), tags: v.tags.split(',').map((x) => x.trim()).filter(Boolean), marcas: v.marcas.split(',').map((x) => x.trim()).filter(Boolean) }); logChange(nomeC(c) + ': editou dados'); rerender(); }); },
  massTirar: () => {
    const l = [...SEL].map(byId).filter((c) => c && c.opps && c.opps[S.project]);
    if (!l.length) { const noF = S.companies.filter((c) => c.opps && c.opps[S.project]).length; modal(`<h3>Nenhuma das ${SEL.size} selecionada(s) está no funil</h3><p>Todas aparecem como "Não abordada" no projeto ${esc(proj().nome)}, então não há o que tirar.</p><p>${noF ? `Hoje há <b>${noF}</b> empresa(s) no funil deste projeto. Para achá-las, use o filtro de situação no funil ou ordene a Base pela coluna Situação.` : 'O funil deste projeto está vazio: não há nenhuma empresa nele agora.'}</p><div class="row" style="margin-top:12px"><button data-act="close">Entendi</button>${noF ? '<button class="sec" data-act="selNoFunil">Selecionar as que estão no funil</button>' : ''}</div>`); return; }
    askForm('Tirar do funil', [{ n: 'h', l: `${l.length} empresa(s) voltam para "não abordada" no projeto ${proj().nome}. O que fazer com o histórico delas?`, t: 'select', opts: [['manter', 'Manter o histórico (envios, respostas e notas)'], ['apagar', 'Apagar também o histórico deste projeto']] }], (v) => {
      l.forEach((c) => { delete c.opps[S.project]; if (v.h === 'apagar') c.historico = (c.historico || []).filter((h) => h.pid && h.pid !== S.project); });
      S.tasks = S.tasks.filter((t) => !l.some((c) => c.id === t.cid) || t.feito);
      logChange(`Tirou ${l.length} empresa(s) do funil${v.h === 'apagar' ? ' e apagou o histórico' : ''}`); SEL.clear(); save(); toast(`${l.length} empresa(s) tiradas do funil.`); rerender();
    });
  },
  selNoFunil: () => { closeModal(); SEL.clear(); S.companies.filter((c) => c.opps && c.opps[S.project]).forEach((c) => SEL.add(c.id)); toast(SEL.size + ' empresa(s) do funil selecionadas.'); go('#/base'); rerender(); },
  limparTestes: () => {
    const nF = S.companies.filter((c) => Object.keys(c.opps || {}).length).length, nH = S.companies.reduce((a, c) => a + (c.historico || []).length, 0);
    askForm('Apagar funil e histórico', [{ n: 'ok', l: `Isso tira ${nF} empresa(s) do funil e apaga ${nH} registro(s) de histórico, ${S.tasks.length} tarefa(s), os descadastros e o registro de alterações, para vocês duas. As empresas, contatos, evidências e scores continuam. Para confirmar, digite APAGAR.`, req: true }], (v) => {
      if (v.ok.trim().toUpperCase() !== 'APAGAR') { toast('Nada foi apagado: digite APAGAR para confirmar.'); return; }
      S.companies.forEach((c) => { c.opps = {}; c.historico = []; c.descadastrado = false; (c.contatos || []).forEach((x) => { delete x.falha; }); });
      S.tasks = []; S.unsub = []; S.log = []; CAMP = null; SEL.clear(); FOLLOW_LOTE = false;
      logChange('Apagou funil, histórico e tarefas de teste'); save(); toast('Pronto: funil e histórico zerados.'); go('#/captacao');
    });
  },
  menu: () => { const a = document.body.classList.toggle('menu-aberto'); const b = $('.menu-btn'); if (b) b.setAttribute('aria-expanded', a); },
  selProntas: () => { prontas(S.config.limiteDia).forEach((c) => SEL.add(c.id)); toast(SEL.size + ' selecionada(s). Use "Gerar e-mails" na barra.'); rerender(); },
  selSemCanal: () => { semCanal(50).forEach((c) => SEL.add(c.id)); toast(SEL.size + ' selecionada(s). Use "Lote para pesquisa" na barra.'); rerender(); },
  filaEmails: () => { SEL.clear(); prontas(S.config.limiteDia).forEach((c) => SEL.add(c.id)); CAMP = null; TAB.emails = 'campanha'; go('#/emails'); toast('Empresas prontas selecionadas. Confira o objetivo e clique em gerar.'); },
  filaFollow: () => { SEL.clear(); followups().forEach((c) => SEL.add(c.id)); CAMP = null; TAB.emails = 'campanha'; FOLLOW_LOTE = true; go('#/emails'); toast('Follow-ups selecionados. O objetivo já vem como follow-up.'); },
  filaInsc: () => { let n = 0; S.companies.filter((c) => ['formulario', 'portal', 'edital'].includes(c.entrada.tipo) && naoAbordada(c) && !S.tasks.some((t) => t.cid === c.id && t.tipo === 'inscricao' && !t.feito)).forEach((c) => { S.tasks.push({ id: 't' + uid(), cid: c.id, tipo: 'inscricao', titulo: 'Inscrição: ' + nomeC(c), prazo: c.entrada.prazo || '', check: [{ txt: 'Abrir o link do canal', ok: false }, { txt: 'Preencher com os dados do projeto', ok: false }, { txt: 'Registrar o protocolo na ficha', ok: false }], feito: false }); n++; }); logChange(`Abriu ${n} tarefa(s) de inscrição em massa`); toast(n + ' tarefa(s) de inscrição abertas.'); rerender(); },
  filaPesq: () => lotePesquisa(semCanal(50)),
  loteFila: () => lotePesquisa([...SEL].map(byId).filter(Boolean)),
  copiarPrompt: async () => { try { await navigator.clipboard.writeText(PROMPT_PESQUISA); toast('Prompt copiado.'); } catch (e) { $('#promptPesq').select(); toast('Selecione e copie o texto.'); } },
  massExport: () => { const l = [...SEL].map(byId).filter(Boolean); baixar(`empresas_${HOJE}_${l.length}.csv`, toCSV(l)); },
  massResp: () => askForm('Definir responsável', [{ n: 'r', l: 'Responsável pelas ' + SEL.size + ' empresa(s)', t: 'select', opts: USUARIOS.map((u) => [u, u]) }], (v) => { SEL.forEach((id) => { const c = byId(id); if (!oppR(c).etapa && !oppR(c).saida) toFunil(c, canalRec(c).tipo === 'pesquisa' ? 1 : 2); opp(c).resp = v.r; }); logChange(`Definiu ${v.r} como responsável por ${SEL.size} empresa(s)`); SEL.clear(); rerender(); }),
  massDist: () => { const l = [...SEL].map(byId).filter(Boolean).sort((a, b) => score(b).total - score(a).total); l.forEach((c, i) => { if (!oppR(c).etapa && !oppR(c).saida) toFunil(c, canalRec(c).tipo === 'pesquisa' ? 1 : 2); opp(c).resp = USUARIOS[i % USUARIOS.length]; }); logChange(`Dividiu ${l.length} empresa(s) entre ${USUARIOS.join(' e ')}`); toast(`${l.length} empresa(s) divididas, alternando pelo score.`); SEL.clear(); rerender(); },
  massEtapa: () => askForm('Mover etapa', [{ n: 'e', l: 'Nova etapa para as ' + SEL.size + ' empresa(s)', t: 'select', opts: ETAPAS.map((x, i) => [String(i + 1), x.nome]) }], (v) => { SEL.forEach((id) => { const c = byId(id); const o = opp(c); o.etapa = Number(v.e); o.saida = null; o.resp = o.resp || S.user; }); logChange(`Moveu ${SEL.size} empresa(s) para ${ETAPAS[Number(v.e) - 1].nome}`); SEL.clear(); rerender(); }),
  massArq: () => askForm('Descartar empresas', [{ n: 'm', l: `Motivo para as ${SEL.size} empresa(s) (fica registrado e elas saem das filas)`, req: true, v: 'Sem aderência ao projeto' }], (v) => { SEL.forEach((id) => { const c = byId(id); const o = opp(c); o.saida = 'encerrada'; addHist(c, 'nota', 'Descartada: ' + v.m); }); logChange(`Descartou ${SEL.size} empresa(s): ${v.m}`); SEL.clear(); rerender(); }),
  ordBase: (d) => { if (ORD.k === d.k) ORD.dir = -ORD.dir; else { ORD.k = d.k; ORD.dir = ORD_TEXTO.includes(d.k) ? 1 : -1; } rerender(); },
  editScore: (d) => { const c = byId(d.id), s = c.sc; askForm('Ajustar critérios do score', [{ n: 'setor', l: 'Relação do setor com o projeto (0 a 10)', t: 'number', v: s.setor }, { n: 'iniciativas', l: 'Iniciativas verificadas em automobilismo, mulheres, educação ou cultura (0 a 15)', t: 'number', v: s.iniciativas }, { n: 'publico', l: 'Compatibilidade de público ou território (0 a 10)', t: 'number', v: s.publico }, { n: 'modalidade', l: 'Compatibilidade com a modalidade de apoio (0 a 10)', t: 'number', v: s.modalidade }, { n: 'calendario', l: 'Momento de abordagem', t: 'select', v: s.calendario, opts: [['nenhum', 'Calendário desconhecido'], ['conhecido', 'Calendário de seleção conhecido'], ['aberta', 'Janela aberta ou convite com prazo compatível']] }, { n: 'apoio', l: 'Apoio empresarial documentado', t: 'checkbox', v: s.apoio }, { n: 'cultural', l: 'Histórico cultural documentado', t: 'checkbox', v: s.cultural }, { n: 'recente', l: 'Evidência recente', t: 'checkbox', v: s.recente }, { n: 'incompativel', l: 'Impedimento (edital incompatível, por exemplo)', v: c.incompativel }], (v) => { const inc = v.incompativel; delete v.incompativel; Object.assign(c.sc, v, { auto: 'manual' }); c.incompativel = inc; logChange(nomeC(c) + ': ajustou critérios do score'); rerender(); }, 'Salvar', 'Evidências e contatos registrados também pontuam. Os campos abaixo completam o que ainda não está documentado.'); },
  editEntrada: (d) => { const c = byId(d.id), e = c.entrada; askForm('Caminho de entrada', [{ n: 'tipo', l: 'Tipo', t: 'select', v: e.tipo, opts: Object.entries(ENTRADAS) }, { n: 'link', l: 'Link', v: e.link }, { n: 'prazo', l: 'Prazo', t: 'date', v: e.prazo }, { n: 'docs', l: 'Documentos solicitados (separe por ponto e vírgula)', t: 'textarea', v: e.docs }, { n: 'instrucoes', l: 'Instruções', t: 'textarea', v: e.instrucoes }, { n: 'fonte', l: 'Fonte da informação', v: e.fonte, req: true }], (v) => { c.entrada = v; logChange(nomeC(c) + ': atualizou caminho de entrada'); rerender(); }); },
  addEv: (d) => { const c = byId(d.id); askForm('Adicionar evidência', [{ n: 'texto', l: 'O que a empresa fez (comece pelo verbo, ex.: apoiou o festival X)', req: true }, { n: 'tipo', l: 'Tipo', t: 'select', opts: [['patrocinio', 'Patrocínio'], ['cultura', 'Cultura'], ['esporte', 'Esporte'], ['automobilismo', 'Automobilismo'], ['mulheres', 'Mulheres'], ['educacao', 'Educação'], ['edital', 'Edital'], ['compra', 'Compra direta']] }, { n: 'link', l: 'Link da fonte', req: true }, { n: 'data', l: 'Data da evidência', t: 'date', v: HOJE, req: true }], (v) => { c.evidencias.push(v); logChange(nomeC(c) + ': nova evidência'); rerender(); }); },
  delEv: (d) => { const c = byId(d.id); c.evidencias.splice(Number(d.i), 1); rerender(); },
  addCt: (d) => { const c = byId(d.id); askForm('Adicionar contato', [{ n: 'nome', l: 'Nome', req: true }, { n: 'cargo', l: 'Cargo' }, { n: 'area', l: 'Área' }, { n: 'email', l: 'E-mail profissional', t: 'email' }, { n: 'tel', l: 'Telefone corporativo' }, { n: 'origem', l: 'Origem do contato', req: true }, { n: 'verificado', l: 'Verificado em', t: 'date', v: HOJE }], (v) => { if (v.email && c.contatos.some((x) => emailOf(x) === v.email.toLowerCase())) { toast('Esse e-mail já está cadastrado nesta empresa.'); return; } c.contatos.push(v); logChange(nomeC(c) + ': novo contato ' + v.nome); rerender(); }); },
  delCt: (d) => { const c = byId(d.id); c.contatos.splice(Number(d.i), 1); rerender(); },
  verif: (d) => { byId(d.id).contatos[Number(d.i)].verificado = HOJE; rerender(); },
  editOpp: (d) => editOpp(d.id),
  etapaSel: (d, e) => { if (!oppR(byId(d.id)).etapa) { toFunil(byId(d.id), Number(e.target.value)); rerender(); } else moveEtapa(d.id, Number(e.target.value)); },
  saida: (d) => askSaida(d.id),
  reativar: (d) => { const c = byId(d.id), o = opp(c); o.saida = null; if (c.descadastrado) { if (!confirm('Esta empresa pediu para sair da lista. Reativar só se ela pediu para voltar. Continuar?')) return; c.descadastrado = false; (c.contatos || []).forEach((x) => { S.unsub = S.unsub.filter((e) => e !== emailOf(x)); }); } if (!o.etapa) o.etapa = 1; logChange(nomeC(c) + ': reativada'); rerender(); },
  addResp: (d) => addResp(d.id),
  addNota: (d) => { const c = byId(d.id); askForm('Nota ou reunião', [{ n: 't', l: 'Tipo', t: 'select', opts: [['nota', 'Nota'], ['reuniao', 'Reunião realizada']] }, { n: 'texto', l: 'O que aconteceu', t: 'textarea', req: true }], (v) => { addHist(c, v.t, v.texto); opp(c).ultimoContato = HOJE; logChange(nomeC(c) + ': ' + v.t); rerender(); }); },
  tabEm: (d) => { TAB.emails = d.t; render(); },
  tabRel: (d) => { TAB.rel = d.t; render(); },
  gerar: () => iniciarCamp(),
  campReset: () => { CAMP = null; render(); },
  aprovar: (d, e) => { CAMP.aprovado = e.target.checked; render(); },
  exclMail: (d) => { const i = CAMP.items.find((x) => x.cid === d.i); i.excl = !i.excl; render(); },
  editMail: (d) => { const i = CAMP.items.find((x) => x.cid === d.i); askForm('Editar mensagem', [{ n: 'assunto', l: 'Assunto', v: i.assunto, req: true }, { n: 'corpo', l: 'Mensagem', t: 'textarea', v: i.corpo, req: true }], (v) => { i.assunto = v.assunto; i.corpo = v.corpo; render(); }); setTimeout(() => { const t = $('#f_corpo'); if (t) t.style.minHeight = '320px'; }, 0); },
  abrirGmail: (d) => { const i = CAMP.items.find((x) => x.cid === d.i); window.open(gmailUrl(i.ct.email, i.assunto, i.corpo), '_blank', 'noopener'); },
  marcarEnv: (d) => { const i = CAMP.items.find((x) => x.cid === d.i); registrarEnvio(byId(i.cid), i.ct.email, i.assunto, i.corpo); i.enviado = true; rerender(); },
  desbloq: (d) => { S.unsub = S.unsub.filter((e) => e !== d.e); logChange('Removeu bloqueio de ' + d.e); rerender(); },
  novoProj: () => askForm('Novo projeto', [{ n: 'nome', l: 'Nome do projeto', req: true }], (v) => { const id = 'p' + uid(); S.projects.push({ id, nome: v.nome, meta: 0, sinopse: '', formato: '', publico: '', territorio: '', assinatura: proj().assinatura, aprovacoes: [], materiais: [] }); S.project = id; logChange('Criou o projeto ' + v.nome); rerender(); }),
  ativarProj: (d) => { S.project = d.id; CAMP = null; SEL.clear(); rerender(); },
  addMat: () => askForm('Material aprovado', [{ n: 'nome', l: 'Nome do material', req: true }, { n: 'link', l: 'Link' }], (v) => { proj().materiais.push(v); logChange('Novo material aprovado: ' + v.nome); rerender(); }),
  delMat: (d) => { proj().materiais.splice(Number(d.i), 1); rerender(); },
};
document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-act]'); if (!a || a.tagName === 'SELECT' || (a.tagName === 'INPUT' && a.type !== 'checkbox' && a.type !== 'radio')) return;
  if (a.tagName === 'INPUT') return; // checkboxes tratam no change
  const fn = ACT[a.dataset.act]; if (fn) fn(a.dataset, e);
});
document.addEventListener('change', (e) => {
  if (e.target.dataset.act === 'ordSel') { ORD.k = e.target.value; ORD.dir = ORD_TEXTO.includes(ORD.k) ? 1 : -1; rerender(); return; }
  const t = e.target;
  if (t.dataset.rc || t.dataset.rcc) return setRC(t);
  if (t.matches('input[type=checkbox][data-act],select[data-act]') && ACT[t.dataset.act]) return ACT[t.dataset.act](t.dataset, e);
  if (t.id === 'usersel') { S.user = t.value; save(); render(); }
  else if (t.id === 'projsel') { S.project = t.value; CAMP = null; SEL.clear(); rerender(); }
  else if (t.dataset.f) setF(t);
  else if (t.dataset.p) { const k = t.dataset.p, p = proj(); p[k] = k === 'aprovacoes' ? t.value.split('\n').map((x) => x.trim()).filter(Boolean) : k === 'meta' ? Number(t.value) || 0 : t.value; logChange('Projeto: atualizou ' + k); save(); if (k === 'nome') render(); toast('Projeto salvo.'); }
  else if (t.dataset.cf) { S.config[t.dataset.cf] = Number(t.value) || 1; save(); }
  else if (t.dataset.cff !== undefined) { S.config.faixas[Number(t.dataset.cff)] = Number(t.value); save(); }
  else if (t.id === 'prevc') { CAMP_PREV = t.value; render(); }
  else if (t.id === 'csvfile' && t.files[0]) { const rd = new FileReader(); rd.onload = () => { const r = importarCSV(String(rd.result)); if (r.erro) { toast(r.erro); return; } render(); modal(`<h3>Importação concluída</h3><p><b>${r.novas}</b> empresas novas e <b>${r.mescladas}</b> mescladas por CNPJ, sem duplicar histórico.</p>${r.semCnpj ? `<p class="legenda">${r.semCnpj} linha(s) sem CNPJ: confira se não repetem empresas já cadastradas.</p>` : ''}${r.grupo.length ? `<p class="legenda">Marcas do mesmo grupo detectadas: ${r.grupo.map(esc).join(', ')}.</p>` : ''}<div class="row"><button data-act="enrImp">Completar pela Receita</button><button class="sec" data-act="close">Agora não</button></div>`); window.__imp = r.ids; }; rd.readAsText(t.files[0], 'utf-8'); t.value = ''; }
});
document.addEventListener('input', (e) => { const t = e.target; if (t.dataset.rc === 'q' || t.dataset.rc === 'mun') return setRC(t, true); if (t.dataset.f === 'q' || t.dataset.f === 'grupo' || t.dataset.f === 'scoreMin') { if (t.dataset.f === 'scoreMin') $('#fscv').textContent = t.value; setF(t, true); } });
let deb, debR;
function setRC(t, soft) {
  if (t.dataset.rcc) RC.clusters = t.checked ? [...RC.clusters, t.dataset.rcc] : RC.clusters.filter((x) => x !== t.dataset.rcc);
  else { const k = t.dataset.rc; RC[k] = t.type === 'checkbox' ? t.checked : k === 'capMin' ? Number(t.value) : t.value; }
  RC.limit = 100; clearTimeout(debR); debR = setTimeout(() => { const keep = soft && document.activeElement && document.activeElement.id; const pos = keep ? document.activeElement.selectionStart : 0; fillRec().then(() => { if (keep) { const el = document.getElementById(keep); if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch (x) { /* ok */ } } } }); }, soft ? 250 : 0);
}
function setF(t, soft) {
  const k = t.dataset.f;
  if (t.type === 'checkbox' && Array.isArray(F[k])) F[k] = t.checked ? [...F[k], t.value] : F[k].filter((x) => x !== t.value);
  else if (t.type === 'checkbox') F[k] = t.checked;
  else F[k] = k === 'scoreMin' ? Number(t.value) : t.value;
  if (route().name === 'buscar') { clearTimeout(deb); deb = setTimeout(fillRes, soft ? 150 : 0); }
  else { clearTimeout(deb); deb = setTimeout(() => { const keep = document.activeElement && document.activeElement.id; const pos = document.activeElement && document.activeElement.selectionStart; render(); if (keep && soft) { const el = document.getElementById(keep); if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch (x) { /* range */ } } } }, soft ? 300 : 0); }
}
document.addEventListener('submit', (e) => { if (e.target.id === 'unf') { e.preventDefault(); const v = $('#unem').value.trim().toLowerCase(); if (!v) return; if (!S.unsub.includes(v)) { S.unsub.push(v); logChange('Bloqueou ' + v); } rerender(); } });
document.addEventListener('dragstart', (e) => { const d = e.target.closest('[data-drag]'); if (d) e.dataTransfer.setData('text/plain', d.dataset.drag); });
document.addEventListener('dragover', (e) => { const c = e.target.closest('.col'); if (c) { e.preventDefault(); document.querySelectorAll('.col.over').forEach((x) => x.classList.remove('over')); c.classList.add('over'); } });
document.addEventListener('drop', (e) => { const c = e.target.closest('.col'); if (c) { e.preventDefault(); moveEtapa(e.dataTransfer.getData('text/plain'), Number(c.dataset.col)); } });
window.addEventListener('hashchange', () => { render(); });
window.addEventListener('DOMContentLoaded', () => { render(); });
