/* Login do painel pelo Supabase (e-mail e senha cadastrados em Authentication > Users).
   Sem login o banco não entrega nada: as regras de acesso da tabela exigem usuária autenticada. */
async function decifrar(env, senha) {
  const u = (b) => Uint8Array.from(atob(b), (c) => c.charCodeAt(0));
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(senha), 'PBKDF2', false, ['deriveKey']);
  const chave = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: u(env.sal), iterations: env.it, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u(env.iv) }, chave, u(env.dados))));
}
function caixaLogin(html) {
  document.body.classList.add('bloqueado');
  let el = document.getElementById('login');
  if (!el) { el = document.createElement('div'); el.id = 'login'; document.body.appendChild(el); }
  el.innerHTML = `<form class="login-card" id="loginForm" autocomplete="on"><img src="img/logo-rosa.png" alt="Romã Atômica" class="login-logo" onerror="this.style.display='none'">${html}</form>`;
  return document.getElementById('loginForm');
}
const QUEM_KEY = 'roma-quem';
function telaLogin(erro) {
  const quem = localStorage.getItem(QUEM_KEY) || S.user || USUARIOS[0];
  const f = caixaLogin(`<h1>Captação Romã Atômica</h1><p class="muted">Entre com o e-mail e a senha cadastrados para você.</p>
    <div class="field"><label for="lgUser">Quem está entrando</label><select id="lgUser">${USUARIOS.map((u) => `<option${u === quem ? ' selected' : ''}>${u}</option>`).join('')}</select></div>
    <div class="field"><label for="lgEmail">E-mail</label><input id="lgEmail" name="username" type="email" autocomplete="username" required value="${esc((supaSessao() || {}).email || '')}"></div>
    <div class="field"><label for="lgSenha">Senha</label><input id="lgSenha" name="password" type="password" autocomplete="current-password" required></div>
    <label class="chk"><input type="checkbox" id="lgLembrar" checked> Manter conectada neste aparelho</label>
    ${erro ? `<p class="login-erro" role="alert">${esc(erro)}</p>` : ''}
    <button type="submit" id="lgBtn" style="width:100%;margin-top:12px">Entrar</button>`);
  (document.getElementById('lgEmail').value ? document.getElementById('lgSenha') : document.getElementById('lgEmail')).focus();
  f.addEventListener('submit', async (ev) => {
    ev.preventDefault(); const btn = document.getElementById('lgBtn'); btn.disabled = true; btn.textContent = 'Entrando...';
    const user = document.getElementById('lgUser').value;
    try { await supaLogin(document.getElementById('lgEmail').value.trim(), document.getElementById('lgSenha').value, document.getElementById('lgLembrar').checked); }
    catch (e) { telaLogin(e.status === 400 ? 'E-mail ou senha incorretos.' : 'Não consegui falar com o banco. Confira a internet e tente de novo.'); return; }
    localStorage.setItem(QUEM_KEY, user); S.user = user; await abrir(true);
  });
}
async function abrir(doLogin) {
  let r;
  try { r = await supaIniciar(); }
  catch (e) {
    if (e.status === 401) { supaSair(); telaLogin('Sua sessão expirou. Entre de novo.'); return; }
    if (S.companies.length) { SUPA.detalhe = supaExplicar(e); SUPA.erro = 'Sem conexão com o banco: salvo neste aparelho'; entrar(); toast('Sem conexão com o banco. Toque no aviso do topo para ver o motivo.'); setTimeout(() => abrir(false), 30000); return; }
    telaLogin('Não consegui ler a base no banco. ' + supaExplicar(e)); return;
  }
  if (r === 'vazio') { telaBaseInicial(); return; }
  entrar();
  if (doLogin) toast(r === 'subiu' ? `Pronto: as ${S.companies.length} empresas deste aparelho foram para o banco.` : `Bem-vinda, ${S.user.split(' ')[0]}. ${S.companies.length} empresas na base.`);
}
/* primeiro uso com banco vazio e aparelho vazio: carrega a base inicial cifrada (senha antiga do painel) e sobe */
function telaBaseInicial(erro) {
  const f = caixaLogin(`<h1>Primeiro acesso ao banco</h1><p class="muted">O banco ainda está vazio. Digite a senha antiga do painel para carregar a base de empresas já preparada. Isso só acontece uma vez.</p>
    <div class="field"><label for="lgAntiga">Senha antiga do painel</label><input id="lgAntiga" type="password" required></div>
    ${erro ? `<p class="login-erro" role="alert">${esc(erro)}</p>` : ''}
    <button type="submit" id="lgBtn" style="width:100%;margin-top:12px">Carregar base</button>
    <button type="button" class="ghost" id="lgVazio" style="width:100%;margin-top:8px">Começar com a base vazia</button>`);
  document.getElementById('lgAntiga').focus();
  document.getElementById('lgVazio').onclick = () => { entrar(); };
  f.addEventListener('submit', async (ev) => {
    ev.preventDefault(); const btn = document.getElementById('lgBtn'); btn.disabled = true; btn.textContent = 'Carregando...';
    let base; try { const r = await fetch('data/base_inicial.enc.json', { cache: 'no-cache' }); base = await decifrar(await r.json(), document.getElementById('lgAntiga').value); } catch (e) { telaBaseInicial('Senha incorreta.'); return; }
    const user = S.user; Object.keys(S).forEach((k) => delete S[k]); Object.assign(S, base.estado); S.user = user; pontuarTodas(); salvaLocal();
    await supaEnviar(); entrar(); toast(`Pronto: ${S.companies.length} empresas carregadas no banco.`);
  });
}
function entrar() { document.body.classList.remove('bloqueado'); const el = document.getElementById('login'); if (el) el.remove(); if (typeof render === 'function') render(); if (typeof aplicarIndiceTodas === 'function') aplicarIndiceTodas(); }
function sair() { supaSair(); localStorage.removeItem('roma-login-v1'); sessionStorage.removeItem('roma-login-v1'); telaLogin(); }
localStorage.removeItem('roma-login-v1'); sessionStorage.removeItem('roma-login-v1');
if (!supaSessao()) telaLogin();
else { const q = localStorage.getItem(QUEM_KEY); if (q) S.user = q; abrir(false); }
ACT.sair = () => sair();
