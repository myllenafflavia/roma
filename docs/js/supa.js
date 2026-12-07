/* Banco de dados no Supabase: login por e-mail e senha e a base inteira numa linha da tabela "estado".
   Cada alteração vai para o banco em segundo plano; a cada 20 s o site confere se a outra pessoa mudou algo.
   Se as duas mexerem ao mesmo tempo, junta as versões empresa por empresa (vale a de quem alterou aquela empresa). */
const SUPA = { sessao: null, base: '', baseDados: null, pend: false, rodando: false, timer: null, status: '', ok: false };
const SESS_KEY = 'roma-supa-sessao';
const ROW = 'principal';
function supaSessao() { if (SUPA.sessao) return SUPA.sessao; try { SUPA.sessao = JSON.parse(localStorage.getItem(SESS_KEY) || sessionStorage.getItem(SESS_KEY) || 'null'); } catch (e) { SUPA.sessao = null; } return SUPA.sessao; }
function supaGuardar(j, lembrar) {
  const s = { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: j.expires_at || Math.floor(Date.now() / 1000) + (j.expires_in || 3600), email: (j.user && j.user.email) || (supaSessao() || {}).email, lembrar: lembrar !== undefined ? lembrar : (supaSessao() || {}).lembrar !== false };
  SUPA.sessao = s; (s.lembrar ? localStorage : sessionStorage).setItem(SESS_KEY, JSON.stringify(s));
}
async function supaAuth(tipo, corpo) {
  const r = await fetch(`${SUPA_URL}/auth/v1/token?grant_type=${tipo}`, { method: 'POST', headers: { apikey: SUPA_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
  const j = await r.json().catch(() => ({})); if (!r.ok) { const e = new Error(j.error_description || j.msg || j.message || 'erro'); e.status = r.status; e.code = j.error_code || j.error; throw e; } return j;
}
async function supaLogin(email, senha, lembrar) { supaGuardar(await supaAuth('password', { email, password: senha }), lembrar); }
async function supaToken() {
  const s = supaSessao(); if (!s) throw Object.assign(new Error('sem sessão'), { status: 401 });
  if (s.expires_at - 60 < Date.now() / 1000) supaGuardar(await supaAuth('refresh_token', { refresh_token: s.refresh_token }));
  return SUPA.sessao.access_token;
}
function supaSair() { localStorage.removeItem(SESS_KEY); sessionStorage.removeItem(SESS_KEY); SUPA.sessao = null; SUPA.ok = false; }
async function supaRest(caminho, opts = {}) {
  const r = await fetch(`${SUPA_URL}/rest/v1/${caminho}`, Object.assign({}, opts, { headers: Object.assign({ apikey: SUPA_KEY, Authorization: 'Bearer ' + (await supaToken()), 'Content-Type': 'application/json' }, opts.headers || {}) }));
  if (r.status === 401) { const e = new Error('sessão expirada'); e.status = 401; throw e; }
  if (!r.ok) { const t = await r.text(); const e = new Error(t || ('HTTP ' + r.status)); e.status = r.status; throw e; }
  const t = await r.text(); return t ? JSON.parse(t) : null;
}
const supaEstado = () => { const e = clone(S); if (e.config) delete e.config.planilha; delete e.user; return e; };
async function supaBaixar(campos = 'dados,em,quem') { const r = await supaRest(`estado?id=eq.${ROW}&select=${campos}`); return r && r[0] ? r[0] : null; }
function supaAplicar(linha) {
  const user = S.user, plan = S.config && S.config.planilha;
  Object.keys(S).forEach((k) => delete S[k]); Object.assign(S, clone(linha.dados)); S.user = user;
  if (plan) S.config.planilha = plan;
  SUPA.base = linha.em; SUPA.baseDados = clone(linha.dados); pontuarTodas(); salvaLocal();
}
/* junta três versões: a última sincronizada (base), a deste aparelho (local) e a do banco (remoto) */
function juntar(base, local, remoto) {
  const porId = (l) => new Map((l || []).map((x) => [x.id, x]));
  const lista = (k) => {
    const b = porId(base[k]), l = porId(local[k]), r = porId(remoto[k]), out = [];
    new Set([...r.keys(), ...l.keys()]).forEach((id) => {
      const mudouL = JSON.stringify(l.get(id)) !== JSON.stringify(b.get(id));
      if (l.has(id) && mudouL) out.push(l.get(id));            // alterada ou criada aqui
      else if (r.has(id)) out.push(r.get(id));                // vale a do banco
      else if (l.has(id) && !b.has(id)) out.push(l.get(id));  // nova aqui
    });
    return out;
  };
  const m = clone(remoto);
  ['companies', 'tasks', 'projects', 'saved'].forEach((k) => { if (local[k] || remoto[k]) m[k] = lista(k); });
  const chaveLog = (x) => x.at + '|' + x.msg;
  const logs = new Map([...(remoto.log || []), ...(local.log || [])].map((x) => [chaveLog(x), x]));
  m.log = [...logs.values()].sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, 2000);
  m.unsub = [...new Set([...(remoto.unsub || []), ...(local.unsub || [])])];
  Object.keys(local).forEach((k) => { if (!['companies', 'tasks', 'projects', 'saved', 'log', 'unsub'].includes(k) && JSON.stringify(local[k]) !== JSON.stringify(base[k])) m[k] = local[k]; });
  return m;
}
function supaExplicar(e) {
  const m = String((e && e.message) || e || '');
  if (/PGRST205|42P01|does not exist|Could not find the table/i.test(m)) return 'A tabela "estado" não existe no banco. Rode o script do passo 2 no SQL Editor do Supabase.';
  if (/42501|row-level security|permission denied/i.test(m)) return 'O banco recusou por permissão. Confira se as três regras (policies) do script do passo 2 foram criadas.';
  if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return 'O navegador não alcançou o Supabase. Confira a internet; se persistir, veja se o projeto não está pausado no painel do Supabase.';
  if (e && e.status) return 'O banco respondeu com erro ' + e.status + ': ' + m.slice(0, 300);
  return m.slice(0, 300) || 'erro desconhecido';
}
function supaIndicador() {
  const el = document.getElementById('synctop'); if (!el) return;
  const t = supaTexto(); el.textContent = t; el.title = SUPA.detalhe && SUPA.erro ? SUPA.detalhe : t; el.dataset.act = 'supaDetalhe'; el.style.cursor = 'pointer'; el.className = 'sync-ind ' + (SUPA.ok && !SUPA.erro ? 'ok' : 'off');
}
function supaTexto() {
  if (!supaSessao()) return 'Sem login no banco';
  if (SUPA.erro) return SUPA.erro;
  if (SUPA.pend || SUPA.rodando) return 'Salvando no banco...';
  return SUPA.status || 'Conectada ao banco';
}
function supaSincronizar() { if (!supaSessao() || !SUPA.ok) return; SUPA.pend = true; localStorage.setItem('roma-supa-base', JSON.stringify({ em: SUPA.base, pend: true })); supaIndicador(); clearTimeout(SUPA.timer); SUPA.timer = setTimeout(supaEnviar, 1500); }
async function supaEnviar() {
  if (SUPA.rodando) { SUPA.timer = setTimeout(supaEnviar, 1000); return; }
  SUPA.rodando = true; SUPA.pend = false;
  const em = new Date().toISOString();
  try {
    let dados = supaEstado();
    if (SUPA.base && SUPA.baseDados && JSON.stringify(dados) === JSON.stringify(SUPA.baseDados)) { SUPA.rodando = false; localStorage.setItem('roma-supa-base', JSON.stringify({ em: SUPA.base, pend: false })); supaIndicador(); return; }
    let r = !SUPA.base ? null : await supaRest(`estado?id=eq.${ROW}&em=eq.${encodeURIComponent(SUPA.base)}`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ dados, em, quem: S.user }) });
    if (!r || !r.length) {
      const remoto = await supaBaixar();
      if (!remoto) { await supaRest('estado', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ id: ROW, dados, em, quem: S.user }) }); }
      else {
        dados = juntar(SUPA.baseDados || {}, dados, remoto.dados);
        r = await supaRest(`estado?id=eq.${ROW}&em=eq.${encodeURIComponent(remoto.em)}`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ dados, em, quem: S.user }) });
        if (!r || !r.length) { SUPA.rodando = false; SUPA.timer = setTimeout(supaEnviar, 800); return; }
        supaAplicar({ dados, em }); toast(`${remoto.quem || 'Outra pessoa'} alterou a base ao mesmo tempo. As duas versões foram juntadas.`); if (typeof rerender === 'function') rerender();
      }
    }
    SUPA.base = em; SUPA.baseDados = dados; SUPA.erro = '';
    SUPA.status = 'Salvo no banco às ' + new Date(em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  } catch (e) {
    if (e.status === 401) { SUPA.erro = 'Sessão expirada: entre de novo'; telaLogin('Sua sessão expirou. Entre de novo; nada do que você fez foi perdido.'); }
    else { SUPA.detalhe = supaExplicar(e); SUPA.erro = 'Sem conexão com o banco: salvo neste aparelho'; SUPA.pend = true; SUPA.timer = setTimeout(supaEnviar, 15000); }
  }
  SUPA.rodando = false; localStorage.setItem('roma-supa-base', JSON.stringify({ em: SUPA.base, pend: SUPA.pend })); supaIndicador();
}
async function supaConferir() {
  if (!SUPA.ok || SUPA.pend || SUPA.rodando || document.hidden) return;
  try {
    const r = await supaBaixar('em,quem'); if (!r || r.em === SUPA.base) return;
    const ocupada = document.querySelector('.modal, dialog[open]') || (document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && document.activeElement.id !== 'buscaG');
    if (ocupada) return;
    supaAplicar(await supaBaixar()); if (typeof rerender === 'function') rerender();
    toast(`Base atualizada com as alterações de ${r.quem || 'outra pessoa'}.`);
  } catch (e) { if (e.status === 401) SUPA.erro = 'Sessão expirada: entre de novo'; supaIndicador(); }
}
/* depois do login: traz a base do banco ou, no primeiro uso, sobe a deste aparelho */
async function supaIniciar() {
  const marca = JSON.parse(localStorage.getItem('roma-supa-base') || '{}');
  const remoto = await supaBaixar();
  if (remoto) {
    if (marca.pend && S.companies.length) { // havia alterações deste aparelho ainda não enviadas
      const local = supaEstado();
      const d = remoto.em === marca.em ? local : juntar({}, local, remoto.dados);
      supaAplicar(remoto); const user = S.user; Object.keys(S).forEach((k) => delete S[k]); Object.assign(S, d); S.user = user; salvaLocal();
      SUPA.ok = true; await supaEnviar();
    } else { supaAplicar(remoto); SUPA.ok = true; }
    return 'banco';
  }
  SUPA.ok = true; SUPA.base = '';
  if (S.companies.length) { await supaEnviar(); return 'subiu'; }
  return 'vazio';
}
setInterval(supaConferir, 20000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) supaConferir(); });

ACT.supaDetalhe = () => modal(`<h3>Conexão com o banco</h3><p>${esc(supaTexto())}</p>${SUPA.erro && SUPA.detalhe ? `<p><b>O que aconteceu:</b> ${esc(SUPA.detalhe)}</p>` : ''}<div class="row" style="margin-top:12px"><button data-act="supaTentar">Tentar de novo</button><button class="sec" data-act="close">Fechar</button></div>`);
ACT.supaTentar = async () => { closeModal && closeModal(); SUPA.erro = ''; SUPA.detalhe = ''; supaIndicador(); await abrir(false); if (SUPA.erro) ACT.supaDetalhe(); else toast('Conectada ao banco.'); };
