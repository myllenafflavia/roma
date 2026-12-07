// Criptografa a base inicial com a senha do painel (AES-GCM, chave derivada por PBKDF2).
// Uso: SENHA='...' node tools/cifrar_base.mjs entrada.json docs/data/base_inicial.enc.json
import fs from 'node:fs';
const [, , ent, sai] = process.argv; const senha = process.env.SENHA;
if (!senha || !ent || !sai) { console.error('Uso: SENHA=... node tools/cifrar_base.mjs entrada.json saida.json'); process.exit(1); }
const sal = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), it = 250000;
const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(senha), 'PBKDF2', false, ['deriveKey']);
const chave = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: sal, iterations: it, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
const dados = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, chave, new TextEncoder().encode(fs.readFileSync(ent, 'utf8')));
const b64 = (u) => Buffer.from(u).toString('base64');
fs.writeFileSync(sai, JSON.stringify({ v: 1, it, sal: b64(sal), iv: b64(iv), dados: b64(new Uint8Array(dados)) }));
console.log('ok', sai);
