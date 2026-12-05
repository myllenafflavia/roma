/**
 * Captação Romã Atômica: script da planilha do Google.
 * Cole este código em Extensões > Apps Script da planilha, troque a CHAVE e implante como "App da Web"
 * (Executar como: eu; Quem pode acessar: qualquer pessoa). Cole a URL e a chave no site, em Projetos > Planilha do Google.
 */
const CHAVE = 'troque-esta-chave';
const ABA_ESTADO = '_estado';

function doGet(e) {
  if (!e || !e.parameter) return json_({ ok: false, erro: 'Rode pelo site, nao pelo botao Executar do editor.' });
  if ((e.parameter.chave || '') !== CHAVE) return json_({ ok: false, erro: 'chave' });
  const sh = SpreadsheetApp.getActive().getSheetByName(ABA_ESTADO);
  if (!sh || sh.getLastRow() < 2) return json_({ ok: true, vazio: true });
  const meta = JSON.parse(sh.getRange(1, 1).getValue());
  const partes = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().map((r) => r[0]).join('');
  return json_({ ok: true, em: meta.em, quem: meta.quem, estado: JSON.parse(partes) });
}

function doPost(e) {
  if (!e || !e.postData) return json_({ ok: false, erro: 'Rode pelo site, nao pelo botao Executar do editor.' });
  const d = JSON.parse(e.postData.contents);
  if (d.chave !== CHAVE) return json_({ ok: false, erro: 'chave' });
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const ss = SpreadsheetApp.getActive();
    let sh = ss.getSheetByName(ABA_ESTADO);
    if (sh && sh.getLastRow() >= 1 && d.base) {
      const atual = JSON.parse(sh.getRange(1, 1).getValue() || '{}');
      if (atual.em && atual.em !== d.base) return json_({ ok: false, erro: 'conflito', em: atual.em, quem: atual.quem });
    }
    if (!sh) { sh = ss.insertSheet(ABA_ESTADO); sh.hideSheet(); }
    const txt = JSON.stringify(d.estado), partes = [];
    for (let i = 0; i < txt.length; i += 40000) partes.push([txt.slice(i, i + 40000)]);
    sh.clear();
    sh.getRange(1, 1).setValue(JSON.stringify({ em: d.em, quem: d.quem }));
    if (partes.length) sh.getRange(2, 1, partes.length, 1).setValues(partes);
    Object.keys(d.tabelas || {}).forEach((nome) => escreve_(ss, nome, d.tabelas[nome]));
    return json_({ ok: true, em: d.em });
  } finally { lock.releaseLock(); }
}

function escreve_(ss, nome, linhas) {
  const sh = ss.getSheetByName(nome) || ss.insertSheet(nome);
  sh.clear();
  if (!linhas || !linhas.length) return;
  const w = linhas[0].length;
  sh.getRange(1, 1, linhas.length, w).setValues(linhas.map((l) => l.concat(Array(w).fill('')).slice(0, w)));
  sh.getRange(1, 1, 1, w).setFontWeight('bold');
  sh.setFrozenRows(1);
}

function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
