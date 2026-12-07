/* Login do painel. A senha libera a tela e decifra a base inicial (AES-GCM com chave derivada da senha).
   Sem servidor, isto protege a base publicada; os dados já salvos num navegador ficam escondidos atrás da tela. */
const AUTH_KEY = 'roma-login-v1';
function logado() { try { const a = JSON.parse(localStorage.getItem(AUTH_KEY) || sessionStorage.getItem(AUTH_KEY) || 'null'); return a && a.ok ? a : null; } catch (e) { return null; } }
async function decifrar(env, senha) {
  const u = (b) => Uint8Array.from(atob(b), (c) => c.charCodeAt(0));
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(senha), 'PBKDF2', false, ['deriveKey']);
  const chave = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: u(env.sal), iterations: env.it, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u(env.iv) }, chave, u(env.dados))));
}
function telaLogin(erro) {
  document.body.classList.add('bloqueado');
  let el = document.getElementById('login');
  if (!el) { el = document.createElement('div'); el.id = 'login'; document.body.appendChild(el); }
  el.innerHTML = `<form class="login-card" id="loginForm" autocomplete="on">
    <img src="img/logo-rosa.png" alt="Romã Atômica" class="login-logo" onerror="this.style.display='none'">
    <h1>Captação Romã Atômica</h1><p class="muted">Entre para acessar o painel de patrocínios.</p>
    <div class="field"><label for="lgUser">Quem está entrando</label><select id="lgUser" name="username" autocomplete="username">${USUARIOS.map((u) => `<option>${u}</option>`).join('')}</select></div>
    <div class="field"><label for="lgSenha">Senha</label><input id="lgSenha" name="password" type="password" autocomplete="current-password" required></div>
    <label class="chk"><input type="checkbox" id="lgLembrar" checked> Manter conectada neste aparelho</label>
    ${erro ? `<p class="login-erro" role="alert">${erro}</p>` : ''}
    <button type="submit" id="lgBtn" style="width:100%;margin-top:12px">Entrar</button></form>`;
  const f = document.getElementById('loginForm'); document.getElementById('lgSenha').focus();
  f.addEventListener('submit', async (ev) => {
    ev.preventDefault(); const btn = document.getElementById('lgBtn'); btn.disabled = true; btn.textContent = 'Verificando...';
    const senha = document.getElementById('lgSenha').value, user = document.getElementById('lgUser').value;
    let base;
    try { const r = await fetch('data/base_inicial.enc.json', { cache: 'no-cache' }); base = await decifrar(await r.json(), senha); } catch (e) { telaLogin('Senha incorreta.'); return; }
    const reg = JSON.stringify({ ok: true, user, em: new Date().toISOString() });
    if (document.getElementById('lgLembrar').checked) localStorage.setItem(AUTH_KEY, reg); else sessionStorage.setItem(AUTH_KEY, reg);
    S.user = user;
    if (!S.companies.length && !planCfg().url && base && base.estado) { Object.keys(S).forEach((k) => delete S[k]); Object.assign(S, base.estado); S.user = user; pontuarTodas(); }
    salvaLocal(); entrar();
    if (S.companies.length) toast(`Bem-vinda, ${user.split(' ')[0]}. ${S.companies.length} empresas na base.`);
  });
}
function entrar() { document.body.classList.remove('bloqueado'); const el = document.getElementById('login'); if (el) el.remove(); if (typeof render === 'function') render(); }
function sair() { localStorage.removeItem(AUTH_KEY); sessionStorage.removeItem(AUTH_KEY); telaLogin(); }
if (!logado()) telaLogin(); else { const a = logado(); document.body.classList.remove('bloqueado'); if (a.user && S.user !== a.user) { S.user = a.user; salvaLocal(); render(); } }
ACT.sair = () => sair();
