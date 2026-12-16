/** Auditoria Contrato x Planta x SAP - Google Apps Script (backend)
 *  Porta da lógica do script Python. O texto dos PDFs (por página) é extraído no navegador (pdf.js)
 *  e enviado para cá; toda a análise e comparação acontece neste arquivo. */
const EMPRESAS = ['AMANAY','ARUBA','AZALÉIA','BAÍA AZUL','BANGALÔ','BAVIERA','BELVEDERE','BRISA','CURAÇAO','EVOLUTION','FAROL DA BARRA','FLORATTA','FRANKFURT','HANNOVER','IBIZA','ITAJAÍ','JARDIM DA COSTA','LANDSCAPE','MAUI','MORADA DO SOL','NAVAGIO','POLINÉSIA','TORRES DO GLÓRIA','TROPICALE'];
const PASTA = 'Auditoria Contratos x Plantas';
const H_RES = ['Chave','Torre','Apto','Contrato','Tipo SAP','Dorm. SAP','Tipo contrato','Planta (Q/S)','Dorm. planta','Status contrato','Status tipo','Status dormitórios','Status','Divergência','Status anterior','Atualizado em','Arquivo','Diagnóstico'];
const H_HIS = ['Data','Total','Conformes','Não conformes'];
const H_VIS = ['Contrato','Divergência','Verificado em obra','Evidência','Observação','Data verificação'];
const H_SAP = ['Torre','Apto','Contrato','Tipo SAP','Qt. dormitórios'];

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index').setTitle('Auditoria Contrato x Planta')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}
function getEmpresas() { return EMPRESAS; }

function pasta_() {
  const it = DriveApp.getFoldersByName(PASTA);
  return it.hasNext() ? it.next() : DriveApp.createFolder(PASTA);
}
function aba_(ss, nome, h) {
  let sh = ss.getSheetByName(nome);
  if (!sh) {
    sh = ss.insertSheet(nome);
    sh.getRange(1, 1, 1, h.length).setValues([h]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}
function planilha_(emp) {
  if (EMPRESAS.indexOf(emp) < 0) throw new Error('Empresa inválida');
  const props = PropertiesService.getScriptProperties(), k = 'SS_' + emp;
  let ss = null;
  const id = props.getProperty(k);
  if (id) { try { ss = SpreadsheetApp.openById(id); } catch (e) {} }
  if (!ss) {
    ss = SpreadsheetApp.create('Auditoria - ' + emp);
    DriveApp.getFileById(ss.getId()).moveTo(pasta_());
    ss.getSheets()[0].setName('Resultados');
    props.setProperty(k, ss.getId());
  }
  let r = ss.getSheetByName('Resultados');
  // Layout antigo? Guarda a aba antiga com outro nome e cria uma nova.
  if (r && r.getLastRow() > 0 && r.getRange(1, 1, 1, H_RES.length).getValues()[0].join('|') !== H_RES.join('|')) {
    r.setName('Resultados antigo ' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyyMMdd-HHmm'));
    r = null;
  }
  if (!r) r = ss.insertSheet('Resultados', 0);
  if (r.getLastRow() === 0) {
    r.getRange(1, 1, 1, H_RES.length).setValues([H_RES]).setFontWeight('bold');
    r.setFrozenRows(1);
  }
  [['Histórico', H_HIS], ['Vistoria', H_VIS], ['SAP', H_SAP]].forEach(a => aba_(ss, a[0], a[1]));
  return ss;
}

/* ---------- Base SAP (planilha enviada) ---------- */
function salvarSap(emp, linhas) {
  const sh = planilha_(emp).getSheetByName('SAP');
  if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 5).clearContent();
  if (linhas.length) {
    const r = sh.getRange(2, 1, linhas.length, 5);
    r.setNumberFormat('@').setValues(linhas.map(l => [l.torre, l.apto, l.contrato, l.tipoSap, l.qt]));
  }
  return linhas.length;
}
function sap_(ss) {
  return ss.getSheetByName('SAP').getDataRange().getValues().slice(1)
    .map(x => ({ torre: String(x[0]), apto: String(x[1]), contrato: String(x[2]), tipoSap: String(x[3]).trim(), qt: String(x[4]).trim() }));
}

/* ---------- Lógica portada do Python (mesmas regras, mesma ordem) ---------- */
// \b do Python é Unicode: aqui emulado com lookarounds.
const PW_ = '[\\p{L}\\p{N}_]';
function contar_(t, palavra) {
  return (t.match(new RegExp('(?<!' + PW_ + ')' + palavra + '(?!' + PW_ + ')', 'gu')) || []).length;
}
function analisarPlanta_(texto) {
  const t = texto.toUpperCase().replace(/(BANHEIRO|BWC|CLOSET|SACADA|TERRAÇO)\s+SU[ÍI]TE/g, '');
  return [contar_(t, 'QUARTO'), contar_(t, 'SU[ÍI]TE')];
}
function formatar_(tipo, achou, q, s) {
  let comentario, total;
  if (!achou || (q === 0 && s === 0)) { comentario = 'VERIFICAR PLANTA'; total = null; }
  else {
    const p = [];
    if (q > 0) p.push(q + 'Q');
    if (s > 0) p.push(s + 'S');
    comentario = p.join(' + '); total = q + s;
  }
  return [tipo || 'VERIFICAR CONTRATO', comentario, total];
}
function tipoContrato_(texto) {
  const m = texto.match(/Espécie\s+([A-Z0-9\-]+)/i);
  return m ? m[1].trim() : null;
}
function ehPaginaContrato_(up) { return up.indexOf('UNIDADE AUTÔNOMA') >= 0 && up.indexOf('ESPÉCIE') >= 0; }
function trecho_(t) { return String(t).replace(/\s+/g, ' ').slice(0, 90); }

// extrair_dados_zip: docs = [{nome, n (nº de páginas), paginas:[texto da pág. 1]}]
function dadosZip_(docs) {
  let tipo = null, q = 0, s = 0, achou = false;
  const diag = [];
  docs.forEach(d => {
    const t1 = d.paginas[0] || '', up = t1.toUpperCase(), nm = d.nome.toUpperCase();
    let papel = '-';
    if (!tipo && ehPaginaContrato_(up)) {
      tipo = tipoContrato_(t1); papel = 'contrato';
    } else if (!achou && d.n === 1 && (nm.indexOf('TORRE') >= 0 || nm.indexOf('FINAL') >= 0 || up.indexOf('QUARTO') >= 0 || up.indexOf('SUÍTE') >= 0 || up.indexOf('SUITE') >= 0)) {
      achou = true; const r = analisarPlanta_(t1); q = r[0]; s = r[1]; papel = 'planta';
    }
    diag.push(d.nome + ' (' + d.n + 'p, ' + papel + '): ' + trecho_(t1));
  });
  const f = formatar_(tipo, achou, q, s);
  f.push(diag.join(' || ').slice(0, 1500));
  return f;
}
// extrair_dados_pdf_unico: d = {nome, n, paginas:[todas as páginas]} (ou {erro:true})
function dadosPdf_(d) {
  if (d.erro) return ['VERIFICAR CONTRATO', 'VERIFICAR PLANTA', null, 'Não foi possível abrir ' + d.nome];
  let tipo = null, q = 0, s = 0, achou = false;
  for (let i = 0; i < d.paginas.length; i++) {
    const t = d.paginas[i], up = t.toUpperCase();
    if (!tipo && ehPaginaContrato_(up)) tipo = tipoContrato_(t);
    if (!achou && (up.indexOf('AS COTAS INDICADAS') >= 0 || up.indexOf('CIRCULAÇÃO APTO') >= 0 || (up.indexOf('AP TORRE') >= 0 && up.indexOf('1:50') >= 0))) {
      achou = true; const r = analisarPlanta_(t); q = r[0]; s = r[1];
    }
    if (tipo && achou) break;
  }
  const f = formatar_(tipo, achou, q, s);
  f.push(d.nome + ' (' + d.n + 'p): ' + trecho_(d.paginas[0] || ''));
  return f;
}

function getSap(emp) { return sap_(planilha_(emp)); }

// Equivale a uma linha do laço principal do Python.
// it: {torre, apto, contrato, tipoSap, qt}; stContrato: 'OK' ou 'CONTRATO DIVERGENTE (arq: N)'
function processarLinha(emp, it, stContrato, nome, ext, docs) {
  const ss = planilha_(emp);
  const r = ext === 'zip' ? dadosZip_(docs) : dadosPdf_(docs[0]);
  const tipoDoc = r[0], coment = r[1], total = r[2], diag = r[3];
  const tipoSap = String(it.tipoSap || '').trim();
  const stTipo = tipoDoc === 'VERIFICAR CONTRATO' ? 'VERIFICAR' : (tipoDoc.toUpperCase() === tipoSap.toUpperCase() ? 'OK' : 'DIVERGENTE');
  const qs = String(it.qt).trim(), qt = /^[+-]?\d+$/.test(qs) ? parseInt(qs, 10) : null;
  const stDorm = total === null ? 'VERIFICAR' : (qt === total ? 'OK' : 'DIVERGENTE');
  const div = [];
  if (stContrato !== 'OK') div.push('Contrato: ' + stContrato);
  if (stTipo !== 'OK') div.push('Tipo: SAP=' + tipoSap + ' / contrato=' + tipoDoc + ' (' + stTipo + ')');
  if (stDorm !== 'OK') div.push('Dormitórios: SAP=' + it.qt + ' / planta=' + coment + ' (' + stDorm + ')');
  const status = div.length ? 'Não conforme' : 'Conforme';
  const chave = 'T' + it.torre + ' Apto ' + it.apto + ' (Contrato ' + it.contrato + ')';

  const sh = ss.getSheetByName('Resultados'), d = sh.getDataRange().getValues();
  const pos = d.findIndex((x, i) => i > 0 && String(x[0]) === chave);
  const ant = pos > 0 ? d[pos][12] : '';
  const row = [chave, it.torre, it.apto, it.contrato, tipoSap, it.qt, tipoDoc, coment, total, stContrato, stTipo, stDorm, status, div.join(' | '), ant, new Date(), nome, (stTipo !== 'OK' || stDorm !== 'OK') ? diag : ''];
  if (pos > 0) sh.getRange(pos + 1, 1, 1, row.length).setValues([row]); else sh.appendRow(row);
  if (status === 'Não conforme') {
    const v = ss.getSheetByName('Vistoria'), vd = v.getDataRange().getValues();
    const vr = vd.findIndex((x, i) => i > 0 && String(x[0]) === chave);
    if (vr > 0) v.getRange(vr + 1, 2).setValue(div.join(' | ')); else v.appendRow([chave, div.join(' | '), false, '', '', '']);
  }
  return { chave: chave, status: status };
}

/* ---------- Histórico, dashboard, vistoria ---------- */
function fecharLote(emp) {
  const ss = planilha_(emp), d = ss.getSheetByName('Resultados').getDataRange().getValues().slice(1);
  const conf = d.filter(x => x[12] === 'Conforme').length;
  ss.getSheetByName('Histórico').appendRow([new Date(), d.length, conf, d.length - conf]);
  return ss.getUrl();
}
function resultados(emp) {
  return planilha_(emp).getSheetByName('Resultados').getDataRange().getValues().slice(1)
    .map(x => ({ contrato: x[0], tipoSap: x[4], dormSap: x[5], especie: x[6], planta: x[7], status: x[12], divergencia: x[13], anterior: x[14] }));
}
function dashboard(emp) {
  const ss = planilha_(emp), r = resultados(emp);
  const h = ss.getSheetByName('Histórico').getDataRange().getValues().slice(1)
    .map(x => ({ data: Utilities.formatDate(new Date(x[0]), Session.getScriptTimeZone(), 'dd/MM HH:mm'), total: x[1], conf: x[2], nao: x[3] }));
  const comp = r.filter(x => x.anterior);
  return {
    total: r.length,
    conf: r.filter(x => x.status === 'Conforme').length,
    nao: r.filter(x => x.status !== 'Conforme').length,
    semArquivo: Math.max(0, ss.getSheetByName('SAP').getLastRow() - 1 - r.length),
    regularizados: comp.filter(x => x.anterior !== 'Conforme' && x.status === 'Conforme').length,
    novosNao: comp.filter(x => x.anterior === 'Conforme' && x.status !== 'Conforme').length,
    persistentes: comp.filter(x => x.anterior !== 'Conforme' && x.status !== 'Conforme').length,
    historico: h, url: ss.getUrl()
  };
}
function geral() {
  const props = PropertiesService.getScriptProperties();
  return EMPRESAS.map(e => {
    if (!props.getProperty('SS_' + e)) return { empresa: e, total: 0, conf: 0, nao: 0 };
    const r = resultados(e), conf = r.filter(x => x.status === 'Conforme').length;
    return { empresa: e, total: r.length, conf: conf, nao: r.length - conf };
  });
}
function vistoria(emp) {
  const ss = planilha_(emp), atual = {};
  resultados(emp).forEach(x => atual[x.contrato] = x.status);
  return ss.getSheetByName('Vistoria').getDataRange().getValues().slice(1)
    .filter(x => atual[String(x[0])] === 'Não conforme')
    .map(x => ({ contrato: x[0], divergencia: x[1], ok: x[2] === true, evidencia: x[3], obs: x[4] }));
}
function linhaVis_(emp, contrato) {
  const sh = planilha_(emp).getSheetByName('Vistoria'), d = sh.getDataRange().getValues();
  const r = d.findIndex((x, i) => i > 0 && String(x[0]) === String(contrato));
  if (r < 1) throw new Error('Item não encontrado na vistoria');
  return { sh: sh, r: r + 1, d: d[r] };
}
function salvarVistoria(emp, contrato, ok, obs) {
  const o = linhaVis_(emp, contrato);
  o.sh.getRange(o.r, 3).setValue(!!ok);
  o.sh.getRange(o.r, 5).setValue(obs || '');
  o.sh.getRange(o.r, 6).setValue(ok ? new Date() : '');
  return true;
}
function salvarEvidencia(emp, contrato, nome, mime, b64) {
  const o = linhaVis_(emp, contrato);
  const nomePasta = 'Evidências - ' + emp, pai = pasta_(), it = pai.getFoldersByName(nomePasta);
  const pf = it.hasNext() ? it.next() : pai.createFolder(nomePasta);
  const f = pf.createFile(Utilities.newBlob(Utilities.base64Decode(b64), mime, contrato + ' - ' + nome));
  o.sh.getRange(o.r, 4).setValue((o.d[3] ? o.d[3] + '\n' : '') + f.getUrl());
  return f.getUrl();
}