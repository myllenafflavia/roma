/* Estado, regras de negócio, score, filtros e geração de e-mails. Sem dependências. */
const KEY = 'roma-captacao-v2';
const clone = (o) => JSON.parse(JSON.stringify(o));
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const brl = (n) => 'R$ ' + (Number(n) || 0).toLocaleString('pt-BR', { maximumFractionDigits: 0 });
const fmtD = (d) => (d ? d.split('-').reverse().join('/') : '');
const uid = () => Math.random().toString(36).slice(2, 10);
const daysFrom = (d) => Math.round((new Date(d + 'T12:00:00') - TODAY) / 86400000);
const decap = (s) => (s ? s.charAt(0).toLowerCase() + s.slice(1) : s).replace(/\.$/, '');
const digits = (s) => String(s || '').replace(/\D/g, '');
const fmtCnpj = (s) => { const d = digits(s); return d.length === 14 ? d.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5') : s || ''; };

function fresh() {
  return { v: 1, user: USUARIOS[0], project: 'lella', projects: [clone(SEED_PROJECT)], companies: [], unsub: [], tasks: [], log: [], saved: [], config: { followDias: 7, limiteDia: 30, janelaAnos: 3, faixas: [60, 45, 30] } };
}
function load() {
  try { const r = JSON.parse(localStorage.getItem(KEY)); if (r && r.v === 1) return r; } catch (e) { /* ignora */ }
  return fresh();
}
let S = load();
setTimeout(() => { try { if (pontuarTodas()) salvaLocal(); } catch (e) { /* ok */ } }, 0);
const salvaLocal = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Não foi possível salvar no navegador (armazenamento cheio).'); } };
const save = () => { salvaLocal(); if (typeof sincronizar === 'function') sincronizar(); if (typeof supaSincronizar === 'function') supaSincronizar(); };
function logChange(msg) { S.log.unshift({ at: new Date().toISOString(), by: S.user, msg }); S.log = S.log.slice(0, 300); }
const proj = () => S.projects.find((p) => p.id === S.project) || S.projects[0];
const OPP0 = { etapa: 0, saida: null, resp: '', valor: 0, previsao: '', proxAcao: '', retorno: '', ultimoContato: '', interlocutor: '' };
const oppR = (c) => c.opps[S.project] || OPP0;
function opp(c) { if (!c.opps[S.project]) c.opps[S.project] = clone(OPP0); return c.opps[S.project]; }
const hist = (c) => (c.historico || []).filter((h) => h.pid === S.project).sort((a, b) => (b.at || '').localeCompare(a.at || ''));
const byId = (id) => S.companies.find((c) => c.id === id);
const emailOf = (x) => (x.email || '').trim().toLowerCase();
const isUnsub = (em) => S.unsub.includes((em || '').trim().toLowerCase());
const sedeUF = (c) => (c.matriz ? c.uf : c.sedeUF || c.uf);
const sedeCidade = (c) => (c.matriz ? c.cidade : c.sedeCidade || '');
const filialEm = (c, uf) => (c.filiais || []).some((f) => f.uf === uf) || (!c.matriz && c.uf === uf && sedeUF(c) !== uf);
const clusterOf = (c) => CLUSTERS.find((x) => x.id === c.cluster);
const nomeC = (c) => c.fantasia || c.razao;
const abordada = (c) => hist(c).some((h) => h.t === 'envio') || oppR(c).etapa >= 3;
const primeiroNome = (s) => String(s || '').split(' ')[0];

/* ---------- score 0 a 100, com evidências ---------- */
const SPONSOR_TIPOS = ['patrocinio', 'cultura', 'esporte', 'automobilismo', 'edital', 'compra'];
const SETOR_CLUSTER = { montadoras: 10, cadeia: 9, esporte: 10, engenharia: 7, energia: 6, educacao: 7, comunicacao: 6, institutos: 6, financas: 5, consumo: 5 };
function score(c) {
  const s = c.sc, parts = [], man = s.auto === 'manual';
  // estimativas automáticas: valem só quando a equipe não ajustou o critério à mão
  const setorEst = SETOR_CLUSTER[c.cluster] ?? 4, setor = man ? s.setor : Math.max(s.setor === 5 ? 0 : s.setor, setorEst);
  const temasEv = new Set((c.evidencias || []).map((e) => e.tipo)).size, inic = man ? s.iniciativas : Math.max(s.iniciativas, Math.min(15, temasEv * 5));
  const af = Math.min(10, setor) + Math.min(15, inic);
  parts.push({ k: 'Afinidade temática', max: 25, pts: af, why: `Setor ${setor}/10${man ? '' : ' (estimado pelo cluster)'}, iniciativas ligadas ao tema ${inic}/15` });
  const spons = (c.evidencias || []).filter((e) => SPONSOR_TIPOS.includes(e.tipo));
  const limite = new Date(TODAY); limite.setFullYear(limite.getFullYear() - (S.config.janelaAnos || 3));
  const apoio = s.apoio || spons.length > 0;
  const cult = s.cultural || spons.some((e) => ['cultura', 'edital', 'compra'].includes(e.tipo));
  const rec = s.recente || spons.some((e) => new Date(e.data) >= limite);
  const hs = (apoio ? 10 : 0) + (cult ? 10 : 0) + (rec ? 5 : 0);
  parts.push({ k: 'Histórico de patrocínio', max: 25, pts: hs, why: [apoio ? 'apoio documentado (10)' : 'sem apoio documentado', cult ? 'histórico cultural (10)' : 'sem histórico cultural', rec ? `evidência recente, últimos ${S.config.janelaAnos} anos (5)` : 'sem evidência recente'].join('; ') });
  const cap = c.capital || 0, capEst = cap >= 1e9 ? 10 : cap >= 1e8 ? 7 : cap >= 1e7 ? 4 : 0;
  const modal = man ? s.modalidade : Math.max(s.modalidade, capEst);
  const terrEst = sedeUF(c) === 'SP' ? 5 : 0, publ = man ? s.publico : Math.max(s.publico, terrEst);
  const fm = Math.min(10, publ) + Math.min(10, modal);
  parts.push({ k: 'Aderência ao formato', max: 20, pts: fm, why: `Público ou território ${publ}/10${man || s.publico ? '' : ' (estimado: sede em SP)'}, modalidade de apoio ${modal}/10${man || s.modalidade ? '' : ' (estimado pelo porte: empresas maiores costumam ter lucro real e apoiar por incentivo)'}` });
  const t = c.entrada.tipo, ct = c.contatos || [];
  let ent = 0, ew = 'Nenhum canal identificado';
  if (['indicacao', 'formulario', 'portal', 'edital'].includes(t)) { ent = 20; ew = 'Indicação direta ou canal oficial de submissão'; }
  else if (ct.some((x) => x.verificado && !x.falha)) { ent = 15; ew = 'Contato profissional verificado'; }
  else if (ct.some((x) => x.email && !x.falha && x.area && x.area !== 'Institucional')) { ent = 12; ew = 'E-mail da área responsável (patrocínio, marketing ou comunicação)'; }
  else if (ct.some((x) => x.area && x.area !== 'Institucional')) { ent = 10; ew = 'Área responsável identificada'; }
  else if (t === 'institucional' || t === 'email' || ct.length) { ent = 5; ew = 'Canal institucional genérico'; }
  parts.push({ k: 'Caminho de entrada', max: 20, pts: ent, why: ew + ' (vale a maior faixa atingida)' });
  const mo = s.calendario === 'aberta' ? 10 : s.calendario === 'conhecido' ? 5 : 0;
  parts.push({ k: 'Momento de abordagem', max: 10, pts: mo, why: s.calendario === 'aberta' ? 'Janela aberta ou convite com prazo compatível' : s.calendario === 'conhecido' ? 'Calendário de seleção conhecido' : 'Calendário desconhecido' });
  const total = parts.reduce((a, p) => a + p.pts, 0);
  const [f1, f2, f3] = S.config.faixas;
  const faixa = total >= f1 ? 1 : total >= f2 ? 2 : total >= f3 ? 3 : 4;
  const imp = [];
  if (['formulario', 'portal', 'edital'].includes(t) && c.entrada.prazo && c.entrada.prazo < HOJE) imp.push('Prazo do canal de submissão encerrado em ' + fmtD(c.entrada.prazo));
  if (c.incompativel) imp.push('Incompatibilidade registrada: ' + c.incompativel);
  if (c.descadastrado) imp.push('Descadastrada de comunicações');
  if (c.situacao && c.situacao !== 'Ativa') imp.push('Situação cadastral: ' + c.situacao);
  const checks = [['CNAE', !!c.cnae], ['Resumo da atividade', !!c.resumo], ['Porte', !!c.porte], ['Evidência de afinidade ou apoio', (c.evidencias || []).length > 0], ['Contato', ct.length > 0], ['Caminho de entrada', t !== 'nenhum'], ['Fonte registrada', !!(c.entrada.fonte || c.fonte)], ['Calendário ou janela', s.calendario !== 'nenhum']];
  const falt = checks.filter((x) => !x[1]).map((x) => x[0]);
  return { total, parts, faixa, imp, cobertura: Math.round(((checks.length - falt.length) / checks.length) * 100), falt };
}
const FAIXA = { 1: 'Abordagem prioritária', 2: 'Segunda onda', 3: 'Pesquisa complementar', 4: 'Baixa prioridade' };

function motivo(c) {
  const cl = clusterOf(c), e = (c.evidencias || [])[0];
  const a = e ? `A ${nomeC(c)} ${e.texto} (${fmtD(e.data)}).` : `Afinidade pelo setor (${c.setor || 'não informado'}), ainda sem evidência registrada.`;
  return a + (cl ? ' Conexão com o projeto: ' + cl.gancho + '.' : '');
}
function canalRec(c) {
  const t = c.entrada.tipo;
  if (['formulario', 'portal', 'edital'].includes(t)) return { tipo: 'inscricao', txt: ENTRADAS[t] + (c.entrada.prazo ? ', prazo ' + fmtD(c.entrada.prazo) : '') + '. Abrir tarefa de inscrição.' };
  if (t === 'indicacao') return { tipo: 'email', txt: 'Indicação: apresentar com contexto por e-mail.' };
  if (melhorContato(c)) return { tipo: 'email', txt: (c.contatos.some((x) => x.verificado) ? 'E-mail ao contato verificado.' : 'E-mail ao contato cadastrado.') };
  if (t === 'institucional' || t === 'email') return { tipo: 'email', txt: 'E-mail institucional, pedindo indicação de quem avalia patrocínios.' };
  return { tipo: 'pesquisa', txt: 'Sem canal. Pesquisar a área responsável.' };
}
function melhorContato(c) {
  const ok = (c.contatos || []).filter((x) => emailOf(x) && !x.falha && !isUnsub(x.email));
  const rank = (x) => (x.verificado ? 0 : x.area && x.area !== 'Institucional' ? 1 : 2);
  return ok.sort((a, b) => rank(a) - rank(b))[0] || null;
}

/* ---------- filtros combinados ---------- */
const F0 = { q: '', sedeUF: '', comFilial: false, clusters: [], setores: [], situacao: '', porte: '', grupo: '', tags: [], evidencia: false, rouanet: false, contato: false, naoAbordada: false, scoreMin: 0, faixa: '', canal: '' };
let F = clone(F0);
function aplicar(f) {
  const q = (f.q || '').toLowerCase().trim(), g = (f.grupo || '').toLowerCase().trim();
  return S.companies.filter((c) => {
    if (q && ![c.razao, c.fantasia, c.cnpj, c.site, c.setor, c.cnaeDesc, c.cnae, c.grupo, (c.marcas || []).join(' '), c.cidade].join(' ').toLowerCase().includes(q)) return false;
    if (f.sedeUF && !(sedeUF(c) === f.sedeUF || (f.comFilial && filialEm(c, f.sedeUF)))) return false;
    if (f.clusters.length && !f.clusters.includes(c.cluster)) return false;
    if (f.setores.length && !f.setores.includes(c.setor)) return false;
    if (f.situacao && c.situacao !== f.situacao) return false;
    if (f.porte && c.porte !== f.porte) return false;
    if (g && ![c.grupo, (c.marcas || []).join(' ')].join(' ').toLowerCase().includes(g)) return false;
    if (f.tags.length && !f.tags.every((t) => (c.tags || []).includes(t))) return false;
    if (f.evidencia && !(c.evidencias || []).length) return false;
    if (f.rouanet && !(c.salic && c.salic.projetos && c.salic.projetos.length)) return false;
    if (f.contato && !(c.contatos || []).length) return false;
    if (f.naoAbordada && abordada(c)) return false;
    if (f.canal && c.entrada.tipo !== f.canal) return false;
    if (f.scoreMin && score(c).total < f.scoreMin) return false;
    if (f.faixa && String(score(c).faixa) !== String(f.faixa)) return false;
    return true;
  }).sort((a, b) => score(b).total - score(a).total);
}

/* ---------- alertas de grupo e pré-checagem de envio ---------- */
function alertaGrupo(c) {
  if (!c.grupo) return [];
  const out = [];
  S.companies.forEach((o) => {
    if (o.id === c.id || o.grupo !== c.grupo) return;
    const op = oppR(o);
    const ativo = op.etapa >= 1 && !op.saida;
    const conv = abordada(o) || ativo;
    if (conv) out.push({ c: o, resp: op.resp || '(sem responsável)', etapa: op.etapa, mesmaPessoa: op.resp === S.user });
  });
  return out.filter((x) => !x.mesmaPessoa || true);
}
/* alertas sobre a confiabilidade do contato, vindos da pesquisa ou do cadastro */
function alertasContato(c, x) {
  if (!x) return [];
  const t = ((x.origem || '') + ' ' + (x.nota || '')).toLowerCase(), e = (x.email || '').toLowerCase(), dom = e.split('@')[1] || '', a = [];
  if (/fonte n[aã]o oficial|agregador|blog/.test(t)) a.push('Fonte não oficial');
  if (/pode ser de terceiro|terceiro/.test(t)) a.push('Pode ser de terceiro');
  if (/ag[eê]ncia|outro dom[ií]nio|assessoria externa/.test(t)) a.push('Agência ou outro domínio');
  if (/funda[cç][aã]o|instituto/.test(t) && !/funda|instituto/.test(dom)) a.push('Fundação ou instituto do grupo');
  if (/edital|sem fins lucrativos|osc\b/.test(t)) a.push('Edital: confira se aceita a Romã');
  const site = (c.site || '').toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0];
  if (dom && site && !dom.endsWith(site) && !site.endsWith(dom) && !a.includes('Agência ou outro domínio') && !a.includes('Pode ser de terceiro')) a.push('Domínio diferente do site');
  return a;
}
function checar(c, ct) {
  const bloq = [], avisos = [];
  const op = oppR(c);
  if (c.descadastrado) bloq.push('Descadastrada de comunicações');
  if (!ct) bloq.push(['formulario', 'portal', 'edital'].includes(c.entrada.tipo) ? 'Canal de submissão exclusivamente por portal ou formulário: abra a tarefa de inscrição' : 'Sem e-mail utilizável (ausente, descadastrado ou com falha permanente)');
  if (op.etapa >= 5 && !op.saida) bloq.push('Já em negociação (' + ETAPAS[op.etapa - 1].nome + ')');
  const ultEnvio = hist(c).find((h) => h.t === 'envio'), ultResp = hist(c).find((h) => h.t === 'resposta');
  if (ultResp && (!ultEnvio || ultResp.at >= ultEnvio.at) && ultResp.tratado === false) bloq.push('Há resposta recebida ainda sem tratamento');
  alertaGrupo(c).forEach((a) => avisos.push(`${nomeC(a.c)} (mesmo grupo) já tem conversa com ${a.resp}`));
  alertasContato(c, ct).forEach((a) => avisos.push('Contato: ' + a.toLowerCase()));
  return { bloq, avisos };
}

/* ---------- geração de mensagens (regras sobre o briefing aprovado, a ficha e o histórico) ---------- */
function gerarEmail(c, ct, obj) {
  const p = proj(), cl = clusterOf(c);
  const emp = nomeC(c), usou = [], pend = [];
  const generico = !ct || !ct.area || ct.area === 'Institucional' || /atendimento|caixa/i.test(ct.nome + ' ' + ct.cargo);
  const nome = !generico && ct.nome ? primeiroNome(ct.nome) : null;
  const sauda = nome ? `Oi, ${nome}, tudo bem?` : 'Olá, tudo bem?';
  if (nome) usou.push('Nome e cargo: ' + ct.nome + ', ' + ct.cargo);
  const ev = (c.evidencias || [])[0];
  const quemFala = primeiroNome((p.assinatura || '').split('|')[0].trim()) || 'a equipe';
  const sinopse = decap(p.sinopse), formato = p.formato;
  let abertura = '', argumento = '', pedido = '', assunto = '';
  const ultEnvio = hist(c).find((h) => h.t === 'envio');
  const nada = obj === 'followup' || obj === 'retomar';
  if (!nada) {
    if (ev) { abertura = `Vi que a ${emp} ${ev.texto.replace(/ \(exemplo\)$/, '')} e pensei em te apresentar um projeto que conversa com essa atuação.`; usou.push('Evidência: ' + ev.texto.replace(/ \(exemplo\)$/, '') + ' (' + fmtD(ev.data) + ')'); }
    else { abertura = `Estou escrevendo para a ${emp} porque acreditamos que o ${p.nome} pode conversar com a atuação da empresa.`; pend.push('Sem evidência registrada: a abertura ficou genérica'); }
    argumento = `Sou ${quemFala === 'a equipe' ? 'da equipe' : 'a ' + quemFala}, produtora da Romã Atômica. Estamos preparando ${p.nome}, ${sinopse}. ${formato}` + (cl ? `\n\nPensando na ${emp}, vemos conexão com ${cl.gancho}.` : '');
    usou.push('Briefing do projeto: ' + p.nome); if (cl) usou.push('Cluster: ' + cl.nome);
  } else {
    argumento = `Resumindo: ${p.nome} é ${sinopse}. ${formato}`;
  }
  const dataEnvio = ultEnvio ? fmtD(ultEnvio.at) : null;
  const aprov = (p.aprovacoes || []).filter(Boolean);
  switch (obj) {
    case 'decisor': assunto = `Quem avalia projetos culturais na ${emp}?`; pedido = `Você consegue me indicar quem avalia projetos de patrocínio cultural na ${emp}?`; break;
    case 'proposta': {
      assunto = `${p.nome}: proposta de circulação para a ${emp}`;
      const m = (p.materiais || [])[0];
      pedido = `Como combinamos, segue a apresentação do ${p.nome} com a proposta de circulação.` + (m ? `\nMaterial: ${m.nome}${m.link ? ' (' + m.link + ')' : ''}` : '') + `\n\nQual seria o melhor próximo passo do lado da ${emp}?`;
      if (m) usou.push('Material aprovado: ' + m.nome); else pend.push('Nenhum material aprovado cadastrado em Projetos: anexe a apresentação antes de enviar');
      break; }
    case 'followup': assunto = `Sobre ${p.nome} e a ${emp}`; pedido = `Voltando ao meu e-mail${dataEnvio ? ' de ' + dataEnvio : ''}: conseguiu ver a proposta? Se não for com você, pode me indicar quem cuida disso?`; if (!ultEnvio) pend.push('Não há envio anterior registrado para citar'); else usou.push('Histórico: primeiro envio em ' + dataEnvio); break;
    case 'retomar': assunto = `Retomando a conversa sobre ${p.nome}`; pedido = `Conversamos${dataEnvio ? ' em ' + dataEnvio : ' anteriormente'} e combinamos retomar o assunto neste momento. Podemos conversar sobre o ${p.nome} agora?`; usou.push('Histórico da conversa anterior'); break;
    default:
      assunto = 'Uma história da Fórmula 1 para levar aos teatros e às escolas';
      pedido = generico ? `Você consegue me indicar quem avalia projetos de patrocínio cultural na ${emp}?` : `É você quem avalia projetos de patrocínio na ${emp}? Se for, posso te mandar a apresentação com a proposta de circulação e as possibilidades de participação da marca?`;
  }
  if (aprov.length && !nada) { argumento += `\n\nInformações validadas do projeto: ${aprov.join('; ')}.`; usou.push('Aprovações validadas no cadastro do projeto'); }
  if (!ct) pend.push('Sem contato com e-mail utilizável');
  else if (generico && obj !== 'decisor') pend.push('Só há e-mail institucional: o pedido foi ajustado para pedir indicação');
  const corpo = [sauda, abertura, argumento, pedido, `Um abraço,\n${p.assinatura}`].filter(Boolean).join('\n\n');
  return { assunto, corpo, partes: { abertura: abertura || '(retomada de conversa)', argumento: argumento.split('\n')[0], pedido: pedido.split('\n')[0] }, usou, pend };
}
const gmailUrl = (to, su, body) => 'https://mail.google.com/mail/?view=cm&fs=1&authuser=romaatomica%40gmail.com&to=' + encodeURIComponent(to) + '&su=' + encodeURIComponent(su) + '&body=' + encodeURIComponent(body);

/* ---------- CSV ---------- */
function parseCSV(txt) {
  txt = txt.replace(/^﻿/, '');
  const first = txt.split(/\r?\n/)[0] || '';
  const sep = (first.match(/;/g) || []).length >= (first.match(/,/g) || []).length ? ';' : ',';
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < txt.length; i++) {
    const ch = txt[i];
    if (q) { if (ch === '"') { if (txt[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
    else if (ch === '"') q = true;
    else if (ch === sep) { row.push(cur); cur = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && txt[i + 1] === '\n') i++; row.push(cur); cur = ''; if (row.some((x) => x.trim())) rows.push(row); row = []; }
    else cur += ch;
  }
  if (cur || row.length) { row.push(cur); if (row.some((x) => x.trim())) rows.push(row); }
  return rows;
}
const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const ALIAS = { cnpj: ['cnpj'], razao: ['razaosocial', 'razao', 'empresa', 'nome'], fantasia: ['nomefantasia', 'fantasia', 'marca'], site: ['site', 'website'], cidade: ['cidade', 'municipio'], uf: ['uf', 'estado'], setor: ['setor', 'segmento'], cluster: ['cluster'], porte: ['porte'], grupo: ['grupo', 'grupoeconomico'], email: ['email', 'emailcontato', 'e-mail'], contato: ['contato', 'nomecontato', 'pessoa'], cargo: ['cargo'], telefone: ['telefone', 'fone'], nota: ['nota', 'notas', 'observacoes', 'observacao', 'obs'], canal: ['canal', 'caminho', 'caminhodeentrada', 'caminhodeabordagem'], marcas: ['marcas'] };

/* ---------- pontuação a partir da nota de pesquisa importada ----------
   Lê as linhas "tipo | URL | ... | Consulta DD/MM/AAAA" e preenche só o que a nota sustenta:
   evidências com link e ano, afinidade por tema, caminho de entrada e calendário de edital.
   Não sobrescreve o que a equipe já preencheu à mão. */
const TEMAS = [['mulheres', /mulher|feminin|diversidade|equidade de g/i], ['automobilismo', /automobil|stock car|kart|corrida|f[óo]rmula|\bf1\b|cup\b|copa .*hb20|rally|motor ?sport|gp de/i], ['cultura', /cultur|teatr|exposi|museu|\barte|cinema|m[úu]sica|festival/i], ['educacao', /educa|forma[çc][ãa]o|escola|ensino|capacita/i], ['esporte', /esport|futebol|t[êe]nis|atleta|mma|paral[íi]mp|ol[íi]mp|v[ôo]lei|basquete/i]];
const PULA = /^(fonte|cargo|perfil|linkedin|instagram|identidade|dom[íi]nio|redes|consulta|cnpj|canal|assessoria|p[áa]gina oficial)/i;
function pontuarPelaNota(c) {
  const linhas = (c.nota || '').split('\n').filter((l) => / \| /.test(l) && /Consulta \d{2}\/\d{2}\/\d{4}/.test(l));
  if (!linhas.length) return false;
  const ano = new Date(TODAY).getFullYear(), txt = linhas.join(' ');
  c.evidencias = c.evidencias || [];
  linhas.forEach((l) => {
    const fatos = [];
    l.split(' | ').slice(1).forEach((bloco) => { if (PULA.test(bloco.trim())) return; const ps = bloco.split(/(https?:\/\/[^\s|]+)/); for (let i = 1; i < ps.length; i += 2) { const antes = ps[i - 1].replace(/^[\s.;,]+/, '').split(/\.\s+(?=[A-ZÁÉÍÓÚÂÊÔÃÕÇ])/).pop(); fatos.push(antes + ' ' + ps[i]); } });
    fatos.forEach((seg) => {
      seg = seg.trim(); const u = seg.match(/https?:\/\/\S+/); if (!u || PULA.test(seg)) return;
      if (!/patroc|apoi|edital|categoria|programa|projeto|iniciativa|promov|exposi|investiment|sele[çc]/i.test(seg)) return;
      const anos = (seg.match(/\b20\d\d\b/g) || []).map(Number).filter((y) => y <= ano + 1); if (!anos.length) return;
      const link = u[0].replace(/[.,;)]+$/, ''); if (c.evidencias.some((e) => e.link === link)) return;
      const tema = ['automobilismo', 'esporte', 'cultura', 'educacao', 'mulheres'].map((k) => TEMAS.find((t) => t[0] === k)).find(([, re]) => re.test(seg)); const tipo = /edital/i.test(seg) ? 'edital' : tema && ['automobilismo', 'cultura', 'esporte'].includes(tema[0]) ? tema[0] : /patroc|apoi/i.test(seg) ? 'patrocinio' : tema ? tema[0] : 'patrocinio';
      const texto = seg.replace(u[0], '').replace(/\s*[:.]\s*$/, '').trim();
      c.evidencias.push({ texto: 'tem registro na pesquisa: ' + texto.charAt(0).toLowerCase() + texto.slice(1), tipo, link, data: Math.min(...anos.filter((y) => y <= ano).concat([ano])) === ano && anos.some((y) => y <= ano) ? Math.max(...anos.filter((y) => y <= ano)) + '-01-01' : Math.min(...anos) + '-01-01', auto: true });
      if (/edital|inscri/i.test(seg) && anos.some((y) => y >= ano) && c.sc.calendario === 'nenhum') c.sc.calendario = 'conhecido';
    });
  });
  if (!c.sc.auto || c.sc.auto === 'nota') {
    const temas = TEMAS.filter(([, re]) => re.test(txt)).length;
    c.sc.setor = ['montadoras', 'cadeia', 'esporte'].includes(c.cluster) ? 10 : ['engenharia', 'energia', 'comunicacao', 'educacao'].includes(c.cluster) ? 7 : 5;
    c.sc.iniciativas = Math.min(15, temas * 5);
    if (/incentivad|lei de incentivo|rouanet|lei do esporte|proac/i.test(txt)) c.sc.modalidade = Math.max(c.sc.modalidade || 0, 5);
    c.sc.auto = 'nota';
  }
  if (c.entrada.tipo === 'nenhum') {
    const tipo = norm(linhas[0].split('|')[0]), url = (linhas[0].match(/https?:\/\/[^\s|]+/) || [''])[0];
    if (tipo.startsWith('formul') || tipo.startsWith('pagina de patroc')) Object.assign(c.entrada, { tipo: /patroc|projeto|edital|sponsor/i.test(url) ? 'portal' : 'institucional', link: url, fonte: url });
    else if (tipo.startsWith('patroc')) Object.assign(c.entrada, { tipo: (c.contatos || []).some((x) => x.email) ? 'email' : 'portal', link: url, fonte: url });
    else if (tipo.startsWith('imprensa') || tipo.startsWith('institucional')) Object.assign(c.entrada, { tipo: 'institucional', link: url, fonte: url });
  }
  return true;
}
function migrarFaixas() { if (S.config && JSON.stringify(S.config.faixas) === '[80,60,40]') { S.config.faixas = [60, 45, 30]; return true; } return false; }
function pontuarTodas() { const mig = migrarFaixas(); let n = 0; S.companies.forEach((c) => { if (c.sc && c.sc.auto !== 'manual' && c.pontuadoNota !== (c.nota || '').length) { if (pontuarPelaNota(c)) { c.pontuadoNota = (c.nota || '').length; n++; } } }); return n || (mig ? 1 : 0); }

function importarCSV(txt) {
  const rows = parseCSV(txt); if (rows.length < 2) return { erro: 'Arquivo vazio ou sem linhas de dados.' };
  const head = rows[0].map(norm); const col = {};
  Object.entries(ALIAS).forEach(([k, al]) => { const i = head.findIndex((h) => al.includes(h)); if (i >= 0) col[k] = i; });
  if (col.razao === undefined && col.fantasia === undefined) return { erro: 'Não encontrei coluna de empresa (Razão social, Nome fantasia ou Empresa).' };
  const SEM = /^(n[aã]o encontrad[oa]|n\/?d|n[aã]o informado|sem e-?mail|-|—)$/i;
  const get = (r, k) => { const v = col[k] === undefined ? '' : (r[col[k]] || '').trim(); return k !== 'nota' && SEM.test(v) ? '' : v; };
  const areaDe = (nota) => { const t = norm((nota || '').split('|')[0]); return t.startsWith('patroc') ? 'Patrocínios' : t.startsWith('imprensa') ? 'Comunicação' : t.startsWith('institucional') ? 'Institucional' : ''; };
  const origemDe = (nota) => { const u = (nota || '').match(/https?:\/\/[^\s|]+/), d = (nota || '').match(/Consulta (\d{2}\/\d{2}\/\d{4})/); return 'Planilha importada' + (u ? ': ' + u[0] : '') + (d ? ' (consulta ' + d[1] + ')' : ''); };
  let novas = 0, mescladas = 0, semCnpj = 0, grupo = []; const ids = [], tocadas = new Set();
  const pesquisa = (l) => / \| /.test(l) && /Consulta \d{2}\/\d{2}\/\d{4}/.test(l);
  rows.slice(1).forEach((r) => {
    const cnpj = digits(get(r, 'cnpj')), nome = get(r, 'razao') || get(r, 'fantasia'); if (!nome) return;
    let c = cnpj.length === 14 ? S.companies.find((x) => digits(x.cnpj) === cnpj) : null;
    const clusterTxt = norm(get(r, 'cluster')); const cl = CLUSTERS.find((x) => norm(x.nome) === clusterTxt || x.id === clusterTxt);
    const canal = norm(get(r, 'canal')); const canalKey = Object.keys(ENTRADAS).find((k) => norm(ENTRADAS[k]).includes(canal) && canal) || '';
    const nomes = get(r, 'contato').split(' / '), cargos = get(r, 'cargo').split(' / ');
    const cts = (get(r, 'email') || get(r, 'contato') ? (nomes.length > 1 && !get(r, 'email') ? nomes : [get(r, 'contato')]) : []).map((n, i) => ({ nome: n || 'Contato da planilha', cargo: nomes.length > 1 && cargos.length === nomes.length ? cargos[i] : get(r, 'cargo'), area: areaDe(get(r, 'nota')), email: get(r, 'email'), tel: get(r, 'telefone'), origem: origemDe(get(r, 'nota')), verificado: null }));
    if (c) {
      mescladas++;
      if (!tocadas.has(c.id)) { tocadas.add(c.id); if (get(r, 'nota') && pesquisa(get(r, 'nota'))) c.nota = (c.nota || '').split('\n').filter((l) => l && !pesquisa(l)).join('\n'); }
      if (get(r, 'site')) c.site = get(r, 'site');
      ['cidade', 'uf', 'setor', 'porte', 'grupo'].forEach((k) => { if (!c[k] && get(r, k)) c[k] = get(r, k); });
      if (get(r, 'nota') && !(c.nota || '').split('\n').includes(get(r, 'nota'))) c.nota = (c.nota ? c.nota + '\n' : '') + get(r, 'nota');
      cts.forEach((ct) => { if (!c.contatos.some((x) => (ct.email ? emailOf(x) === emailOf(ct) : !emailOf(x) && x.nome === ct.nome))) c.contatos.push(ct); });
    } else {
      if (!cnpj) semCnpj++;
      c = emp({ cnpj: fmtCnpj(cnpj), razao: get(r, 'razao') || get(r, 'fantasia'), fantasia: get(r, 'fantasia'), site: get(r, 'site'), cidade: get(r, 'cidade'), uf: get(r, 'uf').toUpperCase(), setor: get(r, 'setor'), cluster: cl ? cl.id : '', porte: get(r, 'porte'), grupo: get(r, 'grupo'), marcas: get(r, 'marcas') ? get(r, 'marcas').split(/[;|]/).map((x) => x.trim()) : [], nota: get(r, 'nota'), exemplo: false, fonte: 'Planilha importada', contatos: cts });
      c.id = 'c' + uid(); c.sc = { setor: 5, iniciativas: 0, apoio: false, cultural: false, recente: false, publico: 0, modalidade: 0, calendario: 'nenhum' };
      if (canalKey) c.entrada.tipo = canalKey;
      S.companies.push(c); novas++; tocadas.add(c.id);
    }
    ids.push(c.id);
    if (c.grupo) { const irm = S.companies.filter((o) => o.id !== c.id && o.grupo === c.grupo); if (irm.length && !grupo.includes(c.grupo)) grupo.push(c.grupo); }
  });
  logChange(`Importou planilha: ${novas} novas, ${mescladas} mescladas por CNPJ`);
  save();
  pontuarTodas(); save();
  return { novas, mescladas, semCnpj, grupo, ids };
}
function toCSV(list) {
  const cols = ['CNPJ', 'Razão social', 'Nome fantasia', 'Site', 'Cidade da sede', 'UF da sede', 'Situação', 'Setor', 'Cluster', 'Porte', 'Grupo', 'Marcas', 'Score', 'Cobertura da pesquisa', 'Canal', 'E-mail do contato', 'Contato', 'Etapa no funil', 'Responsável na Romã', 'Próxima ação', 'Retorno'];
  const q = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const lines = [cols.map(q).join(';')];
  list.forEach((c) => { const sc = score(c), o = oppR(c), ct = melhorContato(c) || {}; lines.push([fmtCnpj(c.cnpj), c.razao, c.fantasia, c.site, sedeCidade(c) || c.cidade, sedeUF(c), c.situacao, c.setor, (clusterOf(c) || {}).nome, c.porte, c.grupo, (c.marcas || []).join(' | '), sc.total, sc.cobertura + '%', ENTRADAS[c.entrada.tipo], ct.email, ct.nome, o.etapa ? ETAPAS[o.etapa - 1].nome : o.saida ? SAIDAS[o.saida] : '', o.resp, o.proxAcao, fmtD(o.retorno)].map(q).join(';')); });
  return '﻿' + lines.join('\r\n');
}

/* ---------- cadastro público por CNPJ (Receita Federal, via BrasilAPI) ---------- */
function cnpjDV(b) {
  const calc = (s, w) => { const r = s.split('').reduce((a, d, i) => a + Number(d) * w[i], 0) % 11; return r < 2 ? 0 : 11 - r; };
  const w1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2], w2 = [6].concat(w1);
  const d1 = calc(b, w1); return '' + d1 + calc(b + d1, w2);
}
const cnpjValido = (v) => { const d = digits(v); return d.length === 14 && !/^(\d)\1+$/.test(d) && cnpjDV(d.slice(0, 12)) === d.slice(12); };
const cnpjMatriz = (v) => { const b = digits(v).slice(0, 8) + '0001'; return b + cnpjDV(b); };
const fmtCnae = (n) => { const d = String(n).padStart(7, '0'); return d.replace(/(\d{4})(\d)(\d{2})/, '$1-$2/$3'); };
function tc(s) {
  const peq = ['de', 'da', 'do', 'das', 'dos', 'e', 'em', 'para'], sig = ['SA', 'S.A.', 'S/A', 'LTDA', 'ME', 'EPP', 'EIRELI', 'MEI', 'SP', 'RJ', 'ONG'];
  return String(s || '').toLowerCase().split(/\s+/).filter(Boolean).map((w, i) => { const u = w.toUpperCase(); if (sig.includes(u) || /^\([a-z]{2}\)$/.test(w)) return u; if (i && peq.includes(w)) return w; return w.charAt(0).toUpperCase() + w.slice(1); }).join(' ');
}
const PORTE_API = { 'MICRO EMPRESA': 'Micro', 'EMPRESA DE PEQUENO PORTE': 'Pequeno', 'DEMAIS': 'Médio ou grande' };
const SIT_API = { ATIVA: 'Ativa', BAIXADA: 'Baixada', INAPTA: 'Inapta', SUSPENSA: 'Suspensa', NULA: 'Nula' };
const _cacheCnpj = {};
async function buscaCNPJ(v) {
  const d = digits(v); if (!cnpjValido(d)) return { erro: 'invalido' };
  if (_cacheCnpj[d]) return { ok: _cacheCnpj[d] };
  for (let t = 0; t < 2; t++) {
    try {
      const r = await fetch('https://brasilapi.com.br/api/cnpj/v1/' + d);
      if (r.status === 404) return { erro: 'nao_encontrado' };
      if (r.status === 429 || r.status >= 500) { await new Promise((ok) => setTimeout(ok, 2500)); continue; }
      if (!r.ok) return { erro: 'falha' };
      return { ok: (_cacheCnpj[d] = await r.json()) };
    } catch (e) { return { erro: 'rede' }; }
  }
  return { erro: 'limite' };
}
function patchDoCadastro(j) {
  return {
    razao: tc(j.razao_social), fantasia: j.nome_fantasia ? tc(j.nome_fantasia) : '', cnae: j.cnae_fiscal ? fmtCnae(j.cnae_fiscal) : '', cnaeDesc: j.cnae_fiscal_descricao || '',
    cnaeSec: (j.cnaes_secundarios || []).filter((x) => x.codigo).map((x) => fmtCnae(x.codigo) + ' ' + x.descricao),
    situacao: SIT_API[(j.descricao_situacao_cadastral || '').toUpperCase()] || tc(j.descricao_situacao_cadastral), matriz: Number(j.identificador_matriz_filial) === 1,
    cidade: tc(j.municipio), uf: (j.uf || '').toUpperCase(), porte: PORTE_API[(j.porte || '').toUpperCase()] || '', capital: j.capital_social, natureza: j.natureza_juridica || '', inicio: j.data_inicio_atividade || '',
  };
}
/* Sugestão de cluster pelo CNAE (divisão ou grupo). O time confirma na ficha. */
function sugerirCluster(cnae) {
  const d = digits(cnae); const g4 = d.slice(0, 4), g2 = d.slice(0, 2);
  if (['2910', '2920', '2930', '4511', '7711', '4921', '4922'].includes(g4) && g4 !== '2930') return 'montadoras';
  if (['2211', '2212', '1921', '1922', '1931', '1932', '2945', '2949', '2950', '4530', '4541', '4731', '4732', '2751', '2740', '2930'].includes(g4)) return 'cadeia';
  if (g4 === '9312' || g4 === '9313' || g4 === '9319' || g4 === '7740' || g4 === '4763') return 'esporte';
  if (['64', '65', '66'].includes(g2)) return 'financas';
  if (g2 === '85' || g4 === '5811' || g4 === '5819') return 'educacao';
  if (['35', '36', '49', '50', '51', '52', '53'].includes(g2)) return 'energia';
  if (['58', '59', '60', '61', '63'].includes(g2)) return 'comunicacao';
  if (['62', '25', '26', '27', '28', '33', '71'].includes(g2)) return 'engenharia';
  if (['10', '11', '14', '20', '47', '56'].includes(g2)) return 'consumo';
  if (g4 === '9430' || g4 === '9499') return 'institutos';
  return '';
}
async function enriquecerEmpresa(c) {
  const r = await buscaCNPJ(c.cnpj); if (!r.ok) return r;
  const p = patchDoCadastro(r.ok);
  const antes = { razao: c.razao, situacao: c.situacao };
  const vazio = (k) => !c[k];
  c.razao = p.razao || c.razao; if (vazio('fantasia')) c.fantasia = p.fantasia;
  ['cnae', 'cnaeDesc', 'situacao', 'porte', 'capital', 'natureza', 'inicio'].forEach((k) => { if (p[k] !== '' && p[k] != null) c[k] = p[k]; });
  c.cnaeSec = p.cnaeSec; c.matriz = p.matriz; c.cidade = p.cidade || c.cidade; c.uf = p.uf || c.uf;
  if (!p.matriz) { const m = await buscaCNPJ(cnpjMatriz(c.cnpj)); if (m.ok) { c.sedeUF = (m.ok.uf || '').toUpperCase(); c.sedeCidade = tc(m.ok.municipio); } }
  else { c.sedeUF = ''; c.sedeCidade = ''; }
  if (!c.setor) c.setor = tc((p.cnaeDesc || '').split(',')[0]);
  let sug = false; if (!c.cluster) { const s = sugerirCluster(p.cnae); if (s) { c.cluster = s; sug = true; } }
  c.cadastro = { fonte: 'Receita Federal, via BrasilAPI', em: HOJE };
  if (!c.fonte || ['Planilha importada', 'Cadastro manual', 'Lista de CNPJs'].includes(c.fonte)) c.fonte = (c.fonte ? c.fonte + ' + ' : '') + 'Receita Federal via BrasilAPI, consultado em ' + fmtD(HOJE);
  logChange(`${nomeC(c)}: dados cadastrais atualizados pelo CNPJ${sug ? ' (cluster sugerido pelo CNAE, confirme)' : ''}`);
  return { ok: true, sug, mudouSit: antes.situacao !== c.situacao };
}
async function enriquecerLote(ids, onProgress) {
  const res = { ok: 0, nao: 0, invalido: 0, falha: 0, sug: 0 };
  for (let i = 0; i < ids.length; i++) {
    const c = byId(ids[i]); if (!c) continue;
    onProgress && onProgress(i + 1, ids.length, nomeC(c));
    if (!cnpjValido(c.cnpj)) { res.invalido++; continue; }
    const r = await enriquecerEmpresa(c);
    if (r.ok) { res.ok++; if (r.sug) res.sug++; } else if (r.erro === 'nao_encontrado') res.nao++; else res.falha++;
    save(); await new Promise((ok) => setTimeout(ok, 350));
  }
  return res;
}
