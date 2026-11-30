'use strict';
/* Roteiro de Inglês · Ciclo 1. Interface e lógica.
   O conteúdo fica em dados/*.json (roteiro, vocabulário, gramática, leitura e materiais).
   Tudo é salvo no localStorage do navegador. */
(() => {
const N_SEM = 8, N_DIA = 7, TOTAL = 56;
const CL = { n: 'substantivo', v: 'verbo', adj: 'adjetivo', adv: 'advérbio', prep: 'preposição', conj: 'conjunção', exp: 'expressão', pv: 'phrasal verb' };
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

/* ---------- armazenamento ---------- */
const K = { blocos: 'roteiro-c1-blocos', notas: 'roteiro-c1-notas', erros: 'roteiro-c1-erros', gram: 'roteiro-c1-gramatica', fim: 'roteiro-c1-fim', ui: 'roteiro-c1-ui', tema: 'roteiro-ingles-tema', versao: 'roteiro-c1-versao' };
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* sem armazenamento: segue sem salvar */ } }
};
const load = k => { try { const o = JSON.parse(store.get(k) || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } };
let blocos = load(K.blocos);   // "semana-dia-bloco": true
let notas = load(K.notas);     // slug: [{t, m, ok, n}]
let erros = load(K.erros);     // "slug:indice": true
let gram = load(K.gram);       // semana: indice do tópico
let fimC = load(K.fim);        // fim do ciclo
if (!fimC.check) fimC.check = {};
if (!fimC.auto) fimC.auto = {};
const sv = (k, o) => store.set(k, JSON.stringify(o));
const saveAll = () => { sv(K.blocos, blocos); sv(K.notas, notas); sv(K.erros, erros); sv(K.gram, gram); sv(K.fim, fimC); };

/* Volta da versão que tinha o aquecimento (semana 0): a Semana 1 volta a ser a semana 0 e o aquecimento sai. */
let desfez = false;
if (store.get(K.versao) === '2') {
  const volta = o => { const n = {}; for (const k of Object.keys(o)) { const p = k.split('-'); const w = +p[0] - 1; if (w < 0) continue; p[0] = String(w); n[p.join('-')] = o[k]; } return n; };
  blocos = volta(blocos);
  const g = {}; for (const k of Object.keys(gram)) if (+k >= 1) g[+k - 1] = gram[k]; gram = g;
  for (const s of Object.keys(notas)) { notas[s] = (notas[s] || []).filter(x => x.m !== 'aq'); if (!notas[s].length) delete notas[s]; }
  saveAll(); desfez = true;
  try { localStorage.removeItem(K.versao); } catch (e) { /* sem armazenamento */ }
}

/* ---------- utilidades ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ic = (n, c = '', s = 18) => `<svg class="ic ${c}" width="${s}" height="${s}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const pad = n => String(n).padStart(2, '0');
const noMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const plural = (n, s, p) => n + ' ' + (n === 1 ? s : p);

/* ---------- dados (carregados de dados/*.json) ---------- */
let R, V, G, L, M, C, INI, FIM;
async function carregar() {
  const get = u => fetch('dados/' + u, { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(u + ' (' + r.status + ')'); return r.json(); });
  R = await get('roteiro.json');
  const [voc, gr, le, ma, ca] = await Promise.all([
    Promise.all(R.arquivos.vocabulario.map(get)), Promise.all(R.arquivos.gramatica.map(get)),
    get(R.arquivos.leitura), get(R.arquivos.materiais), get(R.arquivos.cartoes)
  ]);
  V = voc; G = gr; L = le; M = ma.semanas; C = ca;
  const [y, m, d] = R.inicio.split('-').map(Number); INI = new Date(y, m - 1, d);
  const f = R.fim.split('-').map(Number); FIM = new Date(f[0], f[1] - 1, f[2]);
}

/* ---------- datas ---------- */
const addDias = (dt, n) => new Date(dt.getFullYear(), dt.getMonth(), dt.getDate() + n);
const dm = dt => pad(dt.getDate()) + '/' + pad(dt.getMonth() + 1);
const diasEntre = (a, b) => Math.round((b - a) / 864e5);
const hojeD = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); };
const idxDia = (w, d) => w * N_DIA + d;
const dataDia = (w, d) => addDias(INI, idxDia(w, d));
const idxHoje = () => diasEntre(INI, hojeD());

/* ---------- progresso ---------- */
const bk = (w, d, b) => w + '-' + d + '-' + b;
const isB = (w, d, b) => !!blocos[bk(w, d, b)];
const nB = (w, d) => [0, 1, 2].filter(b => isB(w, d, b)).length;
const completo = (w, d) => nB(w, d) === 3;
const completoIdx = i => completo(Math.floor(i / N_DIA), i % N_DIA);
const pendente = (w, d) => idxDia(w, d) < idxHoje() && !completo(w, d);
const wDone = w => R.dias.filter((_, d) => completo(w, d)).length;
const estMin = (w, d) => R.blocosFixos.leitura.min + R.blocosFixos.palavras.min + R.dias[d].bloco.min;
function firstUndone(w) { const d = R.dias.findIndex((_, d) => !completo(w, d)); return d < 0 ? 0 : d; }
function nextUp() { for (let w = 0; w < N_SEM; w++) for (let d = 0; d < N_DIA; d++) if (!completo(w, d)) return { w, d }; return null; }
function sequencia() {
  let i = Math.min(idxHoje(), TOTAL - 1);
  if (i < 0) return 0;
  if (!completoIdx(i)) i--;
  let n = 0;
  while (i >= 0 && completoIdx(i)) { n++; i--; }
  return n;
}
function stats() {
  let dias = 0, sem = 0, pal = 0, con = 0, pend = 0;
  for (let w = 0; w < N_SEM; w++) {
    if (wDone(w) === N_DIA) sem++;
    for (let d = 0; d < N_DIA; d++) {
      if (completo(w, d)) dias++;
      if (isB(w, d, 1)) { pal += 9; con += 1; }
      if (pendente(w, d)) pend++;
    }
  }
  return { dias, sem, pal, con, pend, seq: sequencia() };
}

/* ---------- gramática: tópico de cada semana ---------- */
function topicoDaSemana(w) {
  if (gram[w] !== undefined) return gram[w];
  return w === 0 ? 0 : Math.min(G.length - 1, topicoDaSemana(w - 1) + 1);
}
const gid = (t, i) => G[t].slug + ':' + i;
const errosDoTopico = t => G[t].questoes.filter((_, i) => erros[gid(t, i)]).length;
const notasDe = t => notas[G[t].slug] || [];

/* ---------- vocabulário ---------- */
const itensDia = (w, d) => {
  const dia = V[w].dias[d];
  return [...dia.p.map(x => ({ en: x[0], pt: x[1], cl: x[2], ex: x[3], conn: false })), { en: dia.c[0], pt: dia.c[1], cl: dia.c[2], ex: dia.c[3], conn: true }];
};
const itensSemana = w => R.dias.flatMap((_, d) => itensDia(w, d).map(x => ({ ...x, d })));
const conectivosSemana = w => V[w].dias.map(d => d.c[0]);

/* ---------- exportar para o Revisa ---------- */
const semNum = w => w + 1;

/* Card de vocabulário: frente = a frase de exemplo com a palavra estudada em português;
   verso = a palavra em inglês, a pronúncia e a classe. A palavra é achada na frase sozinha
   (com flexões: wakes, won, grew...); casos especiais ficam em dados/cartoes.json. */
const IRREG = { win: ['won'], lose: ['lost'], buy: ['bought'], sing: ['sang'], go: ['went'], grow: ['grew'], read: ['read'], have: ['had', 'has'], fall: ['fell'], take: ['took'], get: ['got'], run: ['ran'], make: ['made'], keep: ['kept'], leave: ['left'], meet: ['met'], give: ['gave'], speak: ['spoke'], write: ['wrote'], forget: ['forgot'], wake: ['woke'], sleep: ['slept'], eat: ['ate'], drink: ['drank'], bring: ['brought'], hang: ['hung'], throw: ['threw'], hold: ['held'], pay: ['paid'], send: ['sent'], sit: ['sat'], stand: ['stood'], begin: ['began'], break: ['broke'], choose: ['chose'], become: ['became'], hear: ['heard'], say: ['said'], tell: ['told'], wear: ['wore'] };
const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const reAchar = s => new RegExp('(^|[^A-Za-z])(' + s + ')(?![A-Za-z])', 'i');
function inflexoes(w) {
  const o = new Set([w, w + 's', w + 'es', w + 'ed', w + 'd', w + 'ing']);
  if (/[^aeiou]y$/.test(w)) { o.add(w.slice(0, -1) + 'ies'); o.add(w.slice(0, -1) + 'ied'); }
  if (/e$/.test(w)) o.add(w.slice(0, -1) + 'ing');
  if (/[^aeiou][aeiou][^aeiouwxy]$/.test(w)) { o.add(w + w.slice(-1) + 'ed'); o.add(w + w.slice(-1) + 'ing'); }
  (IRREG[w] || []).forEach(x => o.add(x));
  return [...o];
}
function acharForma(en, ex) {
  const toks = en.toLowerCase().replace(/…/g, ' ').split(/\s+/).filter(Boolean);
  let m = ex.match(reAchar(escRe(en.toLowerCase())));
  if (m) return m[2];
  const resto = toks.slice(1).map(escRe).join('\\s+');
  for (const f of inflexoes(toks[0])) { m = ex.match(reAchar(resto ? f + '\\s+' + resto : f)); if (m) return m[2]; }
  if (toks[0] === 'be' && toks.length > 1) for (const f of ['am', 'is', 'are', 'was', 'were', 'be']) { m = ex.match(reAchar(f + '\\s+' + toks.slice(1).map(escRe).join('\\s+'))); if (m) return m[2]; }
  return null;
}
const traducaoPt = x => {
  const o = C.traducoes && C.traducoes[x.en];
  return o !== undefined ? [].concat(o) : [x.pt.split(';')[0].replace(/\s*\([^)]*\)/g, '').trim()];
};
function fraseComPt(x) {
  const formas = C.formas && C.formas[x.en] !== undefined ? [].concat(C.formas[x.en]) : [acharForma(x.en, x.ex)];
  const trs = traducaoPt(x);
  let frase = x.ex;
  formas.forEach((f, i) => {
    if (!f) return;
    let t = trs[i] !== undefined ? trs[i] : trs[0];
    const maiuscula = /^[A-Z]/.test(f);
    // palavra igual em português e inglês (casual, campus, online...): a tradução não ajudaria, então fica uma lacuna
    if (reAchar(escRe(f)).test(' ' + t + ' ')) t = '____';
    frase = frase.replace(reAchar(escRe(f)), (m, a) => a + (maiuscula && t !== '____' ? t.charAt(0).toUpperCase() + t.slice(1) : t));
  });
  return frase;
}
const pronuncia = en => (C.ipa && C.ipa[en] ? ' /' + C.ipa[en] + '/' : '');
function cartaVocab(w, x) {
  return { frente: fraseComPt(x), verso: x.en + pronuncia(x.en) + ' (' + (CL[x.cl] || x.cl) + ')', exemplo: x.ex, tag: (x.conn ? 'ingles-conectivo-sem' : 'ingles-vocab-sem') + semNum(w) };
}
function cartaGram(t, i) {
  const q = G[t].questoes[i], certa = q.o[q.c], regra = q.x[q.c].replace(/^Certo:\s*/, '');
  if (q.t === 'l') { const cheia = q.q.replace('___', certa); return { frente: q.q, verso: certa + ' — ' + regra, exemplo: cheia, tag: 'ingles-gramatica-' + G[t].slug }; }
  if (q.t === 'c') return { frente: q.q, verso: certa + ' — ' + regra, exemplo: certa, tag: 'ingles-gramatica-' + G[t].slug };
  return { frente: q.q, verso: certa + ' — ' + regra, exemplo: certa, tag: 'ingles-gramatica-' + G[t].slug };
}
const cartasErros = (ts) => ts.flatMap(t => G[t].questoes.map((_, i) => i).filter(i => erros[gid(t, i)]).map(i => cartaGram(t, i)));
function cartas(escopo, w, d) {
  if (escopo === 'dia') return itensDia(w, d).map(x => cartaVocab(w, x));
  if (escopo === 'semana') return [...itensSemana(w).map(x => cartaVocab(w, x)), ...cartasErros([topicoDaSemana(w)])];
  return cartasErros(G.map((_, t) => t));
}
const csvCampo = s => { s = String(s == null ? '' : s); return /[;"\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
const toCSV = cs => '﻿' + ['frente;verso;exemplo;tag', ...cs.map(c => [c.frente, c.verso, c.exemplo, c.tag].map(csvCampo).join(';'))].join('\r\n') + '\r\n';
function baixar(nome, tipo, conteudo) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
  a.download = nome; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}
function exportarCartas(escopo, fmt) {
  const cs = cartas(escopo, cw, cd);
  if (!cs.length) { toast('Não há cards para exportar'); return; }
  const base = escopo === 'dia' ? `ingles-sem${cw + 1}-dia${cd + 1}-cards` : escopo === 'semana' ? `ingles-sem${cw + 1}-cards` : 'ingles-erros-gramatica-cards';
  if (fmt === 'csv') baixar(base + '.csv', 'text/csv;charset=utf-8', toCSV(cs));
  else baixar(base + '.json', 'application/json', JSON.stringify(cs, null, 2));
  toast(plural(cs.length, 'card exportado', 'cards exportados') + ' (' + fmt.toUpperCase() + ')');
}
const botoesExp = (escopo, rotulo) => `<span class="exp"><span class="lbl">${rotulo}</span><button class="btn ghost sm" data-act="exp" data-a="${escopo}" data-b="csv">CSV</button><button class="btn ghost sm" data-act="exp" data-a="${escopo}" data-b="json">JSON</button></span>`;

/* Formato do Revisa: "Adicionar vários de uma vez" aceita uma linha por card, frente e verso separados por TAB.
   Cada tag vira um baralho (o nome do baralho é a tag). O exemplo vai no fim do verso. */
const san = s => String(s == null ? '' : s).replace(/[\t\r\n]+/g, ' ').trim();
const linhaRevisa = c => san(c.frente) + '\t' + san(c.verso + (/^ingles-gramatica/.test(c.tag) || !c.exemplo ? '' : ' — ' + c.exemplo));
function decks(escopo, w, d) {
  const mapa = new Map();
  cartas(escopo, w, d).forEach(c => { if (!mapa.has(c.tag)) mapa.set(c.tag, []); mapa.get(c.tag).push(c); });
  return [...mapa].map(([tag, lista]) => ({ tag, cartas: lista }));
}
function botoesRevisa(escopo, w, d) {
  const ds = decks(escopo, w, d);
  const modelo = ds.find(x => /^ingles-(vocab|conectivo)/.test(x.tag));
  const exemplo = modelo ? `<div class="rvh">Exemplo de card · frente: <b>${esc(modelo.cartas[0].frente)}</b> · verso: <b>${esc(modelo.cartas[0].verso)}</b></div>` : '';
  return `<div class="rv"><div class="rvh">Revisa · “Adicionar vários de uma vez”: uma linha por card, frente e verso em duas colunas (separadas por TAB, como numa planilha). Crie o baralho com o nome indicado e cole.</div>${exemplo}
    ${ds.length ? ds.map(x => `<div class="deck"><span class="dn">${esc(x.tag)}</span><span class="dc">${plural(x.cartas.length, 'card', 'cards')}</span><button class="btn ghost sm" data-act="rev" data-a="${escopo}" data-b="copiar:${esc(x.tag)}">Copiar</button><button class="btn ghost sm" data-act="rev" data-a="${escopo}" data-b="txt:${esc(x.tag)}">.txt</button></div>`).join('') : '<p class="muted" style="margin:0">Nada para exportar ainda.</p>'}
    <div class="deck">${botoesExp(escopo, 'Todos os cards em')}</div></div>`;
}
function copiaAntiga(texto) {
  const t = document.createElement('textarea'); t.value = texto; t.style.position = 'fixed'; t.style.opacity = '0';
  document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch (e) { /* sem permissão */ } t.remove();
}
async function revisaAcao(escopo, B) {
  const i = B.indexOf(':'), modo = B.slice(0, i), tag = B.slice(i + 1);
  const dk = decks(escopo, cw, cd).find(x => x.tag === tag);
  if (!dk) return;
  const texto = dk.cartas.map(linhaRevisa).join('\n');
  if (modo === 'txt') { baixar(tag + '.txt', 'text/plain;charset=utf-8', texto + '\n'); toast(tag + '.txt salvo'); return; }
  try { await navigator.clipboard.writeText(texto); } catch (e) { copiaAntiga(texto); }
  toast(plural(dk.cartas.length, 'linha copiada', 'linhas copiadas') + '. Cole no baralho ' + tag);
}

/* ---------- estado de tela ---------- */
let ui = load(K.ui);
if (desfez) ui.cw = Number.isInteger(ui.cw) && ui.cw >= 1 ? ui.cw - 1 : undefined;
let view = ['ov', 'w', 'fim'].includes(ui.view) ? ui.view : 'w';
let cw = Number.isInteger(ui.cw) && ui.cw >= 0 && ui.cw < N_SEM ? ui.cw : null;
let cd = Number.isInteger(ui.cd) && ui.cd >= 0 && ui.cd < N_DIA ? ui.cd : null;
let Q = null;
const saveUI = () => sv(K.ui, { view: view === 'quiz' ? 'w' : view, cw, cd });

/* ---------- peças de HTML ---------- */
const link = (url, txt) => `<a class="lk" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(txt)}${ic('ext', '', 14)}</a>`;
const chip = t => `<span class="chip">${esc(t)}</span>`;
function titleHl(t, anim) {
  const i = t.lastIndexOf(' ');
  return (i < 0 ? '' : esc(t.slice(0, i + 1))) + `<em class="hl${anim ? ' draw' : ''}">${esc(t.slice(i + 1))}</em>`;
}
function matHtml(m, rotulo) {
  return `<p class="bdesc"><b>${rotulo}:</b> ${esc(m.fonte)}${m.tipo === 'apoio' ? ' <span class="tagx">apoio</span>' : ''}</p>
    <p class="bdesc">Procure: ${esc(m.buscar)}. <span class="muted">${esc(m.nota)}</span></p><div class="links">${link(m.url, 'Abrir')}</div>`;
}
const lista = (cls, itens) => `<${cls === 'ol' ? 'ol' : 'ul'} class="steps">${itens.map(x => `<li>${esc(x)}</li>`).join('')}</${cls === 'ol' ? 'ol' : 'ul'}>`;
function ultimaNota(t, modo) {
  const n = notasDe(t).filter(x => !modo || x.m === modo);
  return n.length ? n[n.length - 1] : null;
}

/* "Ver mais": lembra quais ficaram abertos (a tela é redesenhada a cada marcação) */
const abertos = new Set();
const mais = (chave, rotulo, html) => `<details class="mais" data-k="${chave}" ${abertos.has(chave) ? 'open' : ''}><summary>${rotulo}</summary><div class="maisc">${html}</div></details>`;
document.addEventListener('toggle', e => {
  const k = e.target && e.target.dataset && e.target.dataset.k; if (!k) return;
  if (e.target.open) abertos.add(k); else abertos.delete(k);
}, true);

/* ---------- blocos de cada dia ---------- */
function bloco(w, d, b) {
  const S = R.semanas[w], dia = R.dias[d];
  if (b === 0) {
    const [fk, tit, busca] = L.semanas[w][d], f = L.fontes[fk];
    return { titulo: 'Leitura · ' + R.temasLeitura[d], faixa: String(R.blocosFixos.leitura.faixa), html:
      `<p class="bdesc">Leia 1 artigo e anote 3 frases boas. Tema de hoje: <b>${esc(tit)}</b>.</p>
       <p class="bdesc">Procure por ${chip(busca)} em ${esc(f.nome)}.</p><div class="links">${link(f.url, 'Abrir fonte')}</div>` };
  }
  if (b === 1) {
    const it = itensDia(w, d);
    return { titulo: 'Palavras do dia', faixa: R.blocosFixos.palavras.faixa, html:
      `<p class="bdesc">Para cada item: estude, veja a frase de exemplo e crie o card no Revisa. Depois revise os cards do dia no Revisa.</p>
       <div class="chips pw" aria-label="Palavras do dia">${it.map(x => `<span class="chip${x.conn ? '' : ' soft'}">${esc(x.en)}</span>`).join('')}</div>
       ${mais(`pal-${w}-${d}`, 'Ver mais: tradução, exemplos e Revisa',
         `<div class="wl">${it.map(x => `<div class="wi${x.conn ? ' conn' : ''}"><span class="en">${x.conn ? `<em class="hl">${esc(x.en)}</em>` : esc(x.en)}${C.ipa && C.ipa[x.en] ? `<span class="ipa">/${esc(C.ipa[x.en])}/</span>` : ''}</span><span class="cl">${x.conn ? 'conectivo · ' : ''}${esc(CL[x.cl] || x.cl)}</span><span class="pt">${esc(x.pt)}</span><span class="ex">${esc(x.ex)}</span></div>`).join('')}</div>${botoesRevisa('dia', w, d)}`)}` };
  }
  const t = topicoDaSemana(w), tp = G[t], tipo = dia.bloco.tipo;
  const base = { titulo: dia.bloco.nome, faixa: String(dia.bloco.min) };
  if (tipo === 'gramatica') {
    const u = ultimaNota(t, 'aula');
    return { ...base, titulo: 'Gramática · ' + tp.titulo, html:
      `<p class="bdesc">Leia a explicação e os exemplos em <b>Gramática da semana</b> e faça o quiz de 10 questões. Ao responder, você vê por que cada alternativa está certa ou errada.</p>
       <div class="links"><button class="btn primary sm" data-act="quiz" data-a="aula">Fazer o quiz</button>${u ? `<span class="muted">Última nota: ${u.ok}/${u.n}</span>` : ''}</div>` };
  }
  if (tipo === 'fala') {
    return { ...base, html: matHtml(M[w].ter, 'Material para o shadowing') +
      lista('ol', ['Escolha um trecho de 1–2 minutos, com legenda em inglês.', 'Faça o shadowing: repita 5–8 vezes imitando ritmo e entonação.', 'Grave 1–2 minutos respondendo à pergunta abaixo.']) +
      `<p class="prompt">${esc(S.fala)}</p>` };
  }
  if (tipo === 'escrita') {
    return { ...base, html: `<p class="prompt">${esc(S.escrita)}</p>
      <p class="bdesc">Escreva de <b>80 a 120 palavras</b> usando pelo menos 4 conectivos da semana:</p>
      <div class="chips">${conectivosSemana(w).map(chip).join('')}</div>` };
  }
  if (tipo === 'fala-det') {
    const det = S.det;
    return { ...base, html: matHtml(M[w].qui, 'Material para o shadowing') +
      lista('ol', ['Faça o shadowing de um trecho de 1–2 minutos.', 'Depois responda no formato do DET, gravando.']) +
      (det.tipo === 'foto'
        ? `<p class="bdesc"><span class="tagx">DET</span> <b>Speak about the photo</b></p><p class="bdesc">${esc(det.texto)}</p>`
        : `<p class="bdesc"><span class="tagx">DET</span> <b>Read, then speak</b></p><p class="prompt">“${esc(det.leia)}”</p><p class="bdesc">${esc(det.texto)}</p>`) };
  }
  if (tipo === 'revisao') {
    const n = errosDoTopico(t), u = ultimaNota(t);
    return { ...base, titulo: 'Gramática · revisão', html:
      `<p class="bdesc">Faça o quiz de revisão (começa pelas questões que você errou) e refaça as erradas até acertar. Tópico: <b>${esc(tp.titulo)}</b>.</p>
       <div class="links"><button class="btn primary sm" data-act="quiz" data-a="rev">Quiz de revisão</button><button class="btn ghost sm" data-act="quiz" data-a="erradas" ${n ? '' : 'disabled'}>Refazer as erradas (${n})</button>${u ? `<span class="muted">Última nota: ${u.ok}/${u.n}</span>` : ''}</div>
       ${mais(`rev-${w}-${d}`, 'Ver mais: erros de gramática para o Revisa', botoesRevisa('erros', w, d))}` };
  }
  if (tipo === 'escrita-longa') {
    return { ...base, html: `<p class="bdesc">${esc(R.escritaLonga.instrucoes)}</p>${lista('ul', R.escritaLonga.estrutura)}
      <p class="bdesc">Artigos da semana para escolher:</p><div class="chips">${L.semanas[w].slice(0, 6).map(x => chip(x[1])).join('')}</div>` };
  }
  return { ...base, html: `<p class="bdesc">${esc(R.escuta.instrucoes)}</p>${lista('ol', R.escuta.passos)}${matHtml(M[w].dom, 'Material para a transcrição')}` };
}
function taskHtml(w, d, b) {
  const B = bloco(w, d, b), on = isB(w, d, b), id = 'cb-' + b;
  return `<div class="task ${on ? 'on' : ''}">
    <input class="cb" id="${id}" type="checkbox" data-act="bloco" data-a="${b}" ${on ? 'checked' : ''} aria-label="Concluir: ${esc(B.titulo)}">
    <span class="mins${B.faixa.length > 2 ? ' rng' : ''}">${B.faixa}<small>min</small></span>
    <div class="tx"><label class="btitle" for="${id}">${esc(B.titulo)}</label>${B.html}</div></div>`;
}

/* ---------- menu lateral ---------- */
function renderSide() {
  const s = stats(), nx = nextUp(), p = Math.round(s.dias / TOTAL * 100);
  $('#topPct').textContent = p + '%';
  $('#nav').innerHTML =
    `<button class="nv" data-act="ov" ${view === 'ov' ? 'aria-current="page"' : ''}>${ic('grid', '', 16)}<span class="tt">Visão geral</span></button>
     <div class="nav-label">Semanas</div>` +
    R.semanas.map((w, i) => {
      const c = wDone(i);
      return `<button class="nv ${c === N_DIA ? 'full' : ''}" data-act="week" data-a="${i}" ${(view === 'w' || view === 'quiz') && cw === i ? 'aria-current="page"' : ''}><span class="num">${i + 1}</span><span class="tt">${esc(w.titulo)}</span><span class="count">${c}/${N_DIA}</span></button>`;
    }).join('') +
    `<div class="nav-label">Fim do ciclo</div><button class="nv" data-act="fim" ${view === 'fim' ? 'aria-current="page"' : ''}>${ic('check', '', 16)}<span class="tt">Avaliação final</span></button>`;
  $('#sideCard').innerHTML = `<div class="side-card"><div class="eyebrow">Progresso</div>
    <div class="big">${s.dias}<small>de ${TOTAL} dias</small></div>
    <div class="bar" role="img" aria-label="${p}% concluído"><i style="width:${p}%"></i></div>
    <div class="mini">sequência ${s.seq} · ${s.pal + s.con} palavras</div>
    ${nx ? `<div class="t">Semana ${nx.w + 1} · ${R.dias[nx.d].nome}, ${dm(dataDia(nx.w, nx.d))}</div><div class="sd">${esc(R.dias[nx.d].bloco.nome)}</div><button class="btn primary sm" data-act="continue">Continuar ${ic('right', '', 16)}</button>`
         : `<div class="t">Ciclo completo</div><div class="sd">Faça a avaliação final.</div>`}</div>`;
}

/* ---------- semana ---------- */
function renderWeek(anim) {
  const S = R.semanas[cw], c = wDone(cw), tIdx = topicoDaSemana(cw), tp = G[tIdx];
  const hj = idxHoje();
  let h = `<div class="page"><header class="page-head"><div>
      <div class="eyebrow">Semana ${cw + 1} de ${N_SEM} · ${dm(dataDia(cw, 0))} a ${dm(dataDia(cw, 6))}</div>
      <h1 class="display">${titleHl(S.titulo, anim)}</h1></div>
      <div class="head-meta"><span><b>${c}</b>/${N_DIA} dias feitos</span><span>${esc(S.tema)}</span></div></header>
    <div class="strip" role="group" aria-label="Dias da semana">${R.dias.map((dia, d) => {
      const n = nB(cw, d), pend = pendente(cw, d), eh = idxDia(cw, d) === hj;
      return `<button class="d ${completo(cw, d) ? 'done' : ''} ${pend ? 'pend' : ''} ${eh ? 'hoje' : ''}" data-act="day" data-a="${d}" aria-pressed="${cd === d}" aria-label="${dia.nome}, ${dm(dataDia(cw, d))}, ${dia.bloco.nome}, ${n} de 3 blocos${pend ? ', pendente' : ''}${eh ? ', hoje' : ''}">
        <b>${dia.abv}</b><span class="f">${esc(dia.bloco.nome)}</span>
        <span class="dots">${[0, 1, 2].map(b => `<i class="${isB(cw, d, b) ? 'on' : ''}"></i>`).join('')}<span class="m">${pend ? 'pendente' : dm(dataDia(cw, d))}</span></span></button>`;
    }).join('')}</div>`;

  const dia = R.dias[cd], ok = completo(cw, cd), last = cw === N_SEM - 1 && cd === N_DIA - 1;
  h += `<div class="cols"><section class="card" id="detail" aria-label="Plano do dia">
      <div class="dayhead"><div><div class="eyebrow">${dia.nome} · ${dm(dataDia(cw, cd))} · ~${estMin(cw, cd)} min (estimativa)</div><h2>${esc(dia.bloco.nome)}</h2></div>
      <span class="progress-pill">${nB(cw, cd)}/3</span></div>
      ${pendente(cw, cd) ? '<p class="pendnote">Este dia ficou pendente. Você pode concluir quando quiser, sem bloquear os próximos.</p>' : ''}
      ${[0, 1, 2].map(b => taskHtml(cw, cd, b)).join('')}
      <div class="actions"><button class="btn ${ok ? 'ghost' : 'primary'}" data-act="toggle">${ic('check', '', 16)}${ok ? 'Concluído · desmarcar' : 'Marcar dia como concluído'}</button>
      ${last ? '' : `<button class="btn ghost" data-act="next">Próximo dia ${ic('right', '', 16)}</button>`}</div>
    </section>
    <div class="stack">
      <section class="card dark gram"><div class="eyebrow">Gramática da semana · tópico ${tIdx + 1} de ${G.length}</div><h3>${esc(tp.titulo)}</h3><p>${esc(tp.resumo)}</p>
        <ul class="ex">${tp.exemplos.map(e => `<li><span class="en">${esc(e.en)}</span><span class="pt">${esc(e.pt)}</span></li>`).join('')}</ul>
        <span class="eyebrow sub">Conectivos da semana</span><div class="chips">${conectivosSemana(cw).map(chip).join('')}</div>
        <div class="gbtns"><button class="btn ghost sm" data-act="quiz" data-a="aula">Fazer o quiz</button><button class="btn ghost sm" data-act="adiantar" ${tIdx >= G.length - 1 ? 'disabled' : ''}>Adiantar gramática</button></div>
        ${(() => { const u = ultimaNota(tIdx); return u ? `<p class="gnote">Última nota neste tópico: ${u.ok}/${u.n}</p>` : ''; })()}</section>
      <section class="card"><div class="eyebrow">Recursos e conteúdos</div><dl class="res">
        <div><dt>Vocabulário</dt><dd>${esc(V[cw].tema)} · 63 palavras + 7 conectivos</dd></div>
        <div><dt>Leitura</dt><dd>${[...new Set(L.semanas[cw].map(x => x[0]))].map(k => link(L.fontes[k].url, L.fontes[k].nome)).join(' · ')}</dd></div>
        <div><dt>Shadowing (ter)</dt><dd>${link(M[cw].ter.url, M[cw].ter.fonte)}</dd></div>
        <div><dt>Shadowing (qui)</dt><dd>${link(M[cw].qui.url, M[cw].qui.fonte)}</dd></div>
        <div><dt>Escuta (dom)</dt><dd>${link(M[cw].dom.url, M[cw].dom.fonte)}</dd></div>
        <div><dt>Fala (ter)</dt><dd>${esc(S.fala)}</dd></div>
        <div><dt>Escrita (qua)</dt><dd>${esc(S.escrita)}</dd></div>
        <div><dt>Tags no Revisa</dt><dd><span class="mono">ingles-vocab-sem${cw + 1}</span>, <span class="mono">ingles-conectivo-sem${cw + 1}</span>, <span class="mono">ingles-gramatica-${esc(tp.slug)}</span></dd></div></dl></section>
    </div></div>`;

  h += `<div class="sec-head"><h2>Vocabulário da semana</h2><span class="sp"></span><span class="meta" id="vcount"></span></div>
    <div class="vtools"><div class="srch">${ic('search', '', 17)}<input type="search" id="q" placeholder="Buscar em inglês ou em português" aria-label="Buscar vocabulário"></div></div>
    <div class="dict" id="vl"></div>
    ${mais('vsem-' + cw, 'Ver mais: exportar a semana para o Revisa', botoesRevisa('semana', cw, cd))}
    <p class="note">Regra: 9 palavras e 1 conectivo por dia. Para cada uma: estude, veja a frase de exemplo e crie o card no Revisa. O card tem a frase com a palavra em português na frente e a palavra em inglês com a pronúncia no verso; não marque “Também perguntar ao contrário”. Os conectivos aparecem destacados.</p>
    <div class="pager">${cw > 0 ? `<button class="btn ghost" data-act="week" data-a="${cw - 1}">${ic('left', '', 16)}Semana ${cw}</button>` : '<span></span>'}${cw < N_SEM - 1 ? `<button class="btn ghost" data-act="week" data-a="${cw + 1}">Semana ${cw + 2}${ic('right', '', 16)}</button>` : ''}</div></div>`;
  $('#main').innerHTML = h;
  vocab('');
}
function vocab(q) {
  const all = itensSemana(cw), qq = q.toLowerCase();
  const f = all.filter(x => (x.en + ' ' + x.pt).toLowerCase().includes(qq));
  $('#vl').innerHTML = f.length
    ? f.map(x => `<div><span class="en${x.conn ? ' isconn' : ''}">${x.conn ? `<em class="hl">${esc(x.en)}</em>` : esc(x.en)}</span><span class="lead"></span><span class="pt">${esc(x.pt)}</span></div>`).join('')
    : '<div><span class="pt">Nenhum item encontrado.</span></div>';
  $('#vcount').textContent = q ? `${f.length} de ${all.length} itens` : `${all.length} itens · 63 palavras + 7 conectivos`;
}

/* ---------- quiz ---------- */
function montarQuiz(modo) {
  const t = topicoDaSemana(cw), todos = G[t].questoes.map((_, i) => ({ t, i }));
  let itens;
  if (modo === 'aula') itens = todos;
  else if (modo === 'erradas') itens = shuffle(todos.filter(x => erros[gid(x.t, x.i)]));
  else {
    const mis = [];
    for (let k = t; k >= 0 && mis.length < 10; k--) G[k].questoes.forEach((_, i) => { if (erros[gid(k, i)] && mis.length < 10) mis.push({ t: k, i }); });
    itens = mis.slice();
    shuffle(todos.filter(x => !itens.some(y => y.t === x.t && y.i === x.i))).forEach(x => { if (itens.length < 10) itens.push(x); });
    itens = shuffle(itens);
  }
  return itens;
}
function iniciarQuiz(modo) {
  const itens = montarQuiz(modo);
  if (!itens.length) { toast('Nenhuma questão errada para refazer'); return; }
  Q = { modo, w: cw, d: cd, t: topicoDaSemana(cw), itens, perm: itens.map(it => shuffle(G[it.t].questoes[it.i].o.map((_, k) => k))), pos: 0, resp: [], fim: false };
  view = 'quiz'; draw(true);
}
const TIPO_Q = { l: 'Complete a lacuna', m: 'Escolha a alternativa certa', c: 'Corrija a frase' };
const MODO_Q = { aula: 'Quiz', rev: 'Quiz de revisão', erradas: 'Refazer as erradas' };
function renderQuiz() {
  const tp = G[Q.t];
  if (Q.fim) return renderResultado();
  const it = Q.itens[Q.pos], q = G[it.t].questoes[it.i], perm = Q.perm[Q.pos], resp = Q.resp[Q.pos], respondida = resp !== undefined;
  const enun = q.t === 'l' ? esc(q.q).replace('___', `<span class="blank${respondida ? ' on' : ''}">${respondida ? esc(q.o[q.c]) : '&nbsp;'}</span>`) : esc(q.q);
  $('#main').innerHTML = `<div class="page quiz"><header class="page-head"><div>
      <div class="eyebrow">${MODO_Q[Q.modo]} · ${esc(tp.titulo)}</div>
      <h1 class="display sm">Questão <em class="hl">${Q.pos + 1}</em> de ${Q.itens.length}</h1></div>
      <div class="head-meta"><button class="btn ghost sm" data-act="sairquiz">${ic('left', '', 16)}Sair do quiz</button></div></header>
    <section class="card qcard"><div class="qmeta">${TIPO_Q[q.t]}</div><p class="qtext">${enun}</p>
      <div class="opts">${perm.map((orig, k) => {
        const cls = !respondida ? '' : orig === q.c ? 'ok' : orig === resp ? 'no' : 'dim';
        return `<button class="opt ${cls}" data-act="resp" data-a="${k}" ${respondida ? 'disabled' : ''}><span class="let">${'ABCD'[k]}</span><span class="otx">${esc(q.o[orig])}</span>${respondida ? `<span class="why">${esc(q.x[orig])}</span>` : ''}</button>`;
      }).join('')}</div>
      ${respondida ? `<div class="actions"><button class="btn primary" data-act="proxq">${Q.pos + 1 < Q.itens.length ? 'Próxima questão' : 'Ver resultado'} ${ic('right', '', 16)}</button></div>` : ''}
    </section></div>`;
}
function renderResultado() {
  const tp = G[Q.t], total = Q.itens.length;
  const certas = Q.itens.filter((it, p) => Q.resp[p] === G[it.t].questoes[it.i].c).length;
  const erradas = Q.itens.map((it, p) => ({ it, p })).filter(({ it, p }) => Q.resp[p] !== G[it.t].questoes[it.i].c);
  $('#main').innerHTML = `<div class="page quiz"><header class="page-head"><div>
      <div class="eyebrow">${MODO_Q[Q.modo]} · ${esc(tp.titulo)}</div>
      <h1 class="display">Nota <em class="hl draw">${certas}/${total}</em></h1>
      <p class="lede">${certas === total ? 'Tudo certo. A nota foi salva neste tópico.' : `${plural(erradas.length, 'questão', 'questões')} para revisar. As erradas ficam guardadas para a revisão de sexta e para exportar como cards.`}</p></div></header>
    ${erradas.length ? `<section class="card"><div class="eyebrow">Para revisar</div>${erradas.map(({ it, p }) => {
      const q = G[it.t].questoes[it.i], certa = q.o[q.c];
      return `<div class="miss"><p class="qtext sm">${esc(q.t === 'l' ? q.q.replace('___', certa) : q.q)}</p><p class="bdesc"><b>Resposta:</b> ${esc(certa)}</p><p class="why on">${esc(q.x[q.c])}</p>${Q.resp[p] !== undefined ? `<p class="why">Você marcou “${esc(q.o[Q.resp[p]])}”: ${esc(q.x[Q.resp[p]].replace(/^Errado:\s*/, ''))}</p>` : ''}</div>`;
    }).join('')}</section>` : ''}
    <div class="actions pageact">${erradas.length ? '<button class="btn primary" data-act="quiz" data-a="erradas">Refazer as erradas</button>' : ''}<button class="btn ghost" data-act="sairquiz">Voltar ao dia</button></div>${mais('res-erros', 'Ver mais: erros de gramática para o Revisa', botoesRevisa('erros', cw, cd))}</div>`;
}
function responder(k) {
  if (!Q || Q.resp[Q.pos] !== undefined) return;
  const it = Q.itens[Q.pos], q = G[it.t].questoes[it.i], orig = Q.perm[Q.pos][k];
  Q.resp[Q.pos] = orig;
  if (orig === q.c) delete erros[gid(it.t, it.i)]; else erros[gid(it.t, it.i)] = true;
  saveAll(); draw();
}
function proximaQuestao() {
  if (Q.pos + 1 < Q.itens.length) { Q.pos++; draw(true); return; }
  const ok = Q.itens.filter((it, p) => Q.resp[p] === G[it.t].questoes[it.i].c).length;
  const slug = G[Q.t].slug;
  (notas[slug] = notas[slug] || []).push({ t: new Date().toISOString(), m: Q.modo, ok, n: Q.itens.length });
  saveAll(); Q.fim = true; draw(true);
}

/* ---------- visão geral ---------- */
function spark(valores) {
  if (!valores.length) return '';
  const w = 120, h = 30, p = 4, n = valores.length;
  const pts = valores.map((v, i) => [n === 1 ? w / 2 : p + i * (w - 2 * p) / (n - 1), h - p - v * (h - 2 * p)]);
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="Notas ao longo do tempo"><polyline fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" points="${pts.map(x => x.join(',')).join(' ')}"/>${pts.map(x => `<circle cx="${x[0]}" cy="${x[1]}" r="2.6" fill="currentColor"/>`).join('')}</svg>`;
}
function renderOv(anim) {
  const s = stats(), nx = nextUp(), hj = idxHoje();
  const antes = hj < 0;
  const head = !nx ? `Ciclo <em class="hl${anim ? ' draw' : ''}">completo</em>.`
    : s.dias === 0 ? `Comece pela <em class="hl${anim ? ' draw' : ''}">semana 1</em>.` : `Você está na <em class="hl${anim ? ' draw' : ''}">semana ${nx.w + 1}</em>.`;
  const lede = !nx ? 'As 8 semanas estão feitas. Faça a avaliação final para decidir o próximo passo.'
    : antes ? `O ciclo começa na segunda, ${dm(INI)}/${INI.getFullYear()}, em ${plural(-hj, 'dia', 'dias')}. Você já pode adiantar a Semana 1, e nenhum dia fica pendente antes do início.`
    : `${s.dias} de ${TOTAL} dias feitos${s.pend ? `, ${plural(s.pend, 'pendente', 'pendentes')}` : ''}. Próximo: ${R.dias[nx.d].nome.toLowerCase()}, ${R.dias[nx.d].bloco.nome.toLowerCase()}. Cada dia tem leitura, palavras e um bloco, sempre em ordem livre e com tempo só estimado.`;
  let h = `<div class="page"><header class="page-head"><div>
      <div class="eyebrow">Ciclo ${R.ciclo} · ${dm(INI)}/${INI.getFullYear()} a ${dm(FIM)}/${FIM.getFullYear()}</div>
      <h1 class="display">${head}</h1><p class="lede">${lede}</p>
      ${nx ? `<div class="head-actions"><button class="btn primary" data-act="continue">Continuar de onde parei ${ic('right', '', 16)}</button></div>` : ''}
      <div class="metrics"><span><b>${s.dias}</b>/${TOTAL} dias</span><span><b>${s.sem}</b>/${N_SEM} semanas</span><span><b>${s.pal}</b> palavras</span><span><b>${s.con}</b> conectivos</span><span>sequência <b>${s.seq}</b></span>${s.pend ? `<span class="pc"><b>${s.pend}</b> pendentes</span>` : ''}</div>
    </div></header>
    <div class="card board" role="group" aria-label="As 8 semanas">
      <div class="ohead"><span></span><div class="days">${R.dias.map(x => `<span>${x.abv}</span>`).join('')}</div></div>`;
  h += R.semanas.map((w, i) => `<div class="orow ${nx && nx.w === i ? 'now' : ''}">
      <button class="lnk" data-act="week" data-a="${i}"><span class="n">${pad(i + 1)}</span><span><h3>${esc(w.titulo)}${nx && nx.w === i ? '<span class="tag-now">você está aqui</span>' : ''}</h3><p>${esc(G[topicoDaSemana(i)].titulo)} · ${dm(dataDia(i, 0))} a ${dm(dataDia(i, 6))}</p></span></button>
      <div class="cells">${R.dias.map((dia, d) => {
        const n = nB(i, d), dn = completo(i, d), pend = pendente(i, d), cur = nx && nx.w === i && nx.d === d ? ' cur' : '';
        return `<button class="cell ${dn ? 'done' : n ? 'part' : ''}${pend ? ' pend' : ''}${cur}" ${n && !dn ? `style="--p:${Math.round(n / 3 * 100)}%"` : ''} data-act="goto" data-a="${i}" data-b="${d}" aria-label="Semana ${i + 1}, ${dia.nome}, ${dm(dataDia(i, d))}${dn ? ' (concluído)' : n ? ` (${n} de 3 blocos)` : ''}${pend ? ' (pendente)' : ''}">${dia.abv}</button>`;
      }).join('')}</div></div>`).join('') + '</div>';

  const hoje = hojeD();
  h += `<div class="sec-head"><h2>Datas</h2><span class="sp"></span><span class="meta">contagem regressiva</span></div><div class="metas">${R.metas.map(m => {
      const [y, mo] = m.mes.split('-').map(Number), alvo = new Date(y, mo - 1, 1), dd = diasEntre(hoje, alvo);
      return `<div class="card mt"><div class="eyebrow">${esc(m.nome)}</div><div class="when">${MESES[mo - 1]}/${y}</div><div class="left">${dd > 0 ? `~${plural(dd, 'dia', 'dias')} até o início do mês` : 'este mês já chegou'}</div></div>`;
    }).join('')}</div>`;

  const comNota = G.map((g, t) => ({ g, t, n: notasDe(t) })).filter(x => x.n.length);
  h += `<div class="sec-head"><h2>Notas dos quizzes</h2><span class="sp"></span><span class="meta">erros de gramática abaixo, para o Revisa</span></div><div class="card notas">${comNota.length ? comNota.map(({ g, n }) => {
      const u = n[n.length - 1], melhor = Math.max(...n.map(x => x.ok));
      return `<div class="nrow"><span class="nt">${esc(g.titulo)}</span>${spark(n.map(x => x.ok / x.n))}<span class="nn">${u.ok}/${u.n}</span><span class="nm">${plural(n.length, 'tentativa', 'tentativas')} · melhor ${melhor}/${u.n}</span></div>`;
    }).join('') : '<p class="note" style="margin:0">Nenhum quiz feito ainda. A primeira nota aparece depois do quiz de segunda.</p>'}</div>${mais('ov-erros', 'Ver mais: erros de gramática para o Revisa', botoesRevisa('erros', cw, cd))}`;

  h += `<div class="sec-head"><h2>Como é cada dia</h2><span class="sp"></span><span class="meta">igual em todas as semanas · tempo é só estimativa</span></div>
    <div class="card struct">${R.dias.map((dia, d) => `<div class="srow"><b>${dia.nome}</b><span>${esc(dia.bloco.resumo)}</span><span class="parts"><i>Leitura<em>${R.blocosFixos.leitura.faixa}'</em></i><i>Palavras<em>${R.blocosFixos.palavras.faixa}'</em></i><i>${esc(dia.bloco.nome)}<em>${dia.bloco.min}'</em></i></span><span class="tot">~${estMin(0, d)} min</span></div>`).join('')}</div></div>`;
  $('#main').innerHTML = h;
}

/* ---------- fim do ciclo ---------- */
function decisao() {
  const areas = R.fimCiclo.areas, notasA = areas.map(a => ({ a, v: fimC.auto[a.id] }));
  if (notasA.some(x => !x.v)) return { pronto: false };
  const media = notasA.reduce((s, x) => s + x.v, 0) / notasA.length, min = Math.min(...notasA.map(x => x.v)), r = R.fimCiclo.regra;
  const fracas = notasA.filter(x => x.v <= r.areaMinima).sort((a, b) => a.v - b.v).map(x => x.a.nome);
  return { pronto: true, media, bem: min >= r.areaMinima && media >= r.mediaMinima, fracas };
}
function renderFim() {
  const f = R.fimCiclo, dec = decisao();
  let h = `<div class="page"><header class="page-head"><div>
      <div class="eyebrow">Semana 8 · fim do ciclo</div><h1 class="display">Avaliação <em class="hl${''}">final</em></h1>
      <p class="lede">Registre o teste, compare suas gravações e faça a autoavaliação. No fim, o app mostra se o próximo passo é seguir para o ciclo 2 ou estender este com reforço.</p></div></header>
    <div class="cols"><section class="card"><div class="eyebrow">Checklist</div>
      ${f.checklist.map(c => `<label class="chk"><input class="cb" type="checkbox" data-act="fimchk" data-a="${c.id}" ${(c.id === 'auto' ? dec.pronto : fimC.check[c.id]) ? 'checked' : ''} ${c.id === 'auto' ? 'disabled' : ''}><span>${esc(c.texto)}</span></label>${c.campo ? `<div class="field"><label for="detNota">Nota do Duolingo English Test (10 a 160)</label><input type="number" id="detNota" min="10" max="160" inputmode="numeric" value="${esc(fimC.nota || '')}" placeholder="ex.: 105"></div>` : ''}`).join('')}
      <div class="eyebrow" style="margin-top:22px">Autoavaliação (1 = fraco, 5 = forte)</div>
      ${f.areas.map(a => `<div class="arow"><span class="an">${esc(a.nome)}</span><span class="seg" role="radiogroup" aria-label="${esc(a.nome)}">${[1, 2, 3, 4, 5].map(v => `<button class="${fimC.auto[a.id] === v ? 'on' : ''}" data-act="auto" data-a="${a.id}" data-b="${v}" role="radio" aria-checked="${fimC.auto[a.id] === v}">${v}</button>`).join('')}</span></div>`).join('')}
    </section>
    <div class="stack"><section class="card dark gram"><div class="eyebrow">Decisão</div>
      ${!dec.pronto ? '<h3>Preencha as 6 áreas</h3><p>Quando todas tiverem nota de 1 a 5, a decisão aparece aqui.</p>'
        : dec.bem ? `<h3>Evoluiu bem</h3><p>Média ${dec.media.toFixed(1).replace('.', ',')}. Pode seguir para o próximo ciclo.</p>${dec.fracas.length ? `<p class="gnote">Ainda vale atenção: ${esc(dec.fracas.join(', '))}.</p>` : ''}`
        : `<h3>Ficaram lacunas</h3><p>Média ${dec.media.toFixed(1).replace('.', ',')}. Estenda o ciclo com reforço em: <b>${esc(dec.fracas.join(', '))}</b>.</p>`}
      <p class="gnote">Regra: evoluiu bem quando a média é de ${String(f.regra.mediaMinima).replace('.', ',')} ou mais e nenhuma área fica abaixo de ${f.regra.areaMinima}.</p></section>
    <section class="card"><div class="eyebrow">Antes de decidir</div><p class="bdesc" style="margin-top:10px">Compare a gravação da semana 1 com a da semana 8: pronúncia, ritmo, conectivos e quantas vezes você parou para pensar.</p></section></div></div></div>`;
  $('#main').innerHTML = h;
}

/* ---------- desenho geral ---------- */
function draw(moved) {
  const a = document.activeElement;
  const key = a && a.dataset && a.dataset.act ? [a.dataset.act, a.dataset.a, a.dataset.b] : null;
  renderSide();
  if (view === 'ov') renderOv(moved); else if (view === 'quiz') renderQuiz(); else if (view === 'fim') renderFim(); else renderWeek(moved);
  saveUI();
  if (moved) {
    scrollTo({ top: 0, behavior: noMotion ? 'auto' : 'smooth' });
    $('#main').focus({ preventScroll: true });
  } else if (key) {
    const sel = `[data-act="${key[0]}"]` + (key[1] !== undefined ? `[data-a="${key[1]}"]` : '') + (key[2] !== undefined ? `[data-b="${key[2]}"]` : '');
    const el = document.querySelector('#main ' + sel) || document.querySelector(sel);
    if (el && el !== document.activeElement) el.focus({ preventScroll: true });
  }
}
function toast(m) {
  const t = $('#toast'); t.textContent = m; t.classList.add('on');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2800);
}
function goWeek(w, d) { view = 'w'; cw = w; cd = d === undefined ? firstUndone(w) : d; draw(true); }

/* ---------- tema ---------- */
const sysDark = () => matchMedia('(prefers-color-scheme: dark)').matches;
const curDark = () => { const t = document.documentElement.dataset.theme; return t ? t === 'dark' : sysDark(); };
function paintTheme() { const d = curDark(); $('#themeBtn').innerHTML = `${ic(d ? 'sun' : 'moon', '', 16)}${d ? 'Tema claro' : 'Tema escuro'}`; }

/* ---------- backup e restauração do progresso ---------- */
function backup() {
  baixar('backup-roteiro-ingles.json', 'application/json', JSON.stringify({ app: 'roteiro-ingles', ciclo: R.ciclo, versao: 3, exportado: new Date().toISOString(), blocos, notas, erros, gramatica: gram, fim: fimC }, null, 2));
  toast('Backup salvo');
}
$('#file').addEventListener('change', e => {
  const f = e.target.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const j = JSON.parse(r.result);
      if (!j || j.app !== 'roteiro-ingles' || !j.blocos) throw new Error('formato');
      let n = 0;
      for (const k of Object.keys(j.blocos)) if (/^[0-7]-[0-6]-[0-2]$/.test(k) && j.blocos[k] === true) { if (!blocos[k]) n++; blocos[k] = true; }
      for (const s of Object.keys(j.notas || {})) {
        const atual = notas[s] = notas[s] || [];
        (j.notas[s] || []).forEach(x => { if (x && typeof x.t === 'string' && !atual.some(y => y.t === x.t)) atual.push({ t: x.t, m: String(x.m), ok: +x.ok, n: +x.n }); });
        atual.sort((a, b) => a.t < b.t ? -1 : 1);
      }
      for (const k of Object.keys(j.erros || {})) if (j.erros[k] === true) erros[k] = true;
      for (const w of Object.keys(j.gramatica || {})) if (Number.isInteger(j.gramatica[w])) gram[w] = Math.max(gram[w] || 0, Math.min(G.length - 1, j.gramatica[w]));
      if (j.fim && typeof j.fim === 'object') { Object.assign(fimC.check, j.fim.check || {}); Object.assign(fimC.auto, j.fim.auto || {}); if (j.fim.nota) fimC.nota = j.fim.nota; }
      saveAll(); draw(); toast(n ? plural(n, 'bloco restaurado', 'blocos restaurados') : 'Nada novo para restaurar');
    } catch (err) { toast('Arquivo inválido'); }
    e.target.value = '';
  };
  r.readAsText(f);
});

/* ---------- instalar como app ---------- */
let deferred = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; $('#installBtn').hidden = false; });
addEventListener('appinstalled', () => { deferred = null; $('#installBtn').hidden = true; toast('App instalado'); });

/* ---------- eventos ---------- */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-act]'); if (!t || t.disabled) return;
  const a = t.dataset.act, A = t.dataset.a, B = t.dataset.b, x = +A, y = +B;
  if (a !== 'menu' && a !== 'bloco' && a !== 'resp') document.body.classList.remove('drawer');
  switch (a) {
    case 'menu': document.body.classList.toggle('drawer'); break;
    case 'ov': view = 'ov'; draw(true); break;
    case 'fim': view = 'fim'; draw(true); break;
    case 'week': goWeek(x); break;
    case 'goto': goWeek(x, y); break;
    case 'continue': { const n = nextUp(); if (n) goWeek(n.w, n.d); break; }
    case 'day': cd = x; draw(); break;
    case 'bloco': {
      const k = bk(cw, cd, x), antes = completo(cw, cd);
      if (blocos[k]) delete blocos[k]; else blocos[k] = true;
      sv(K.blocos, blocos); draw();
      if (!antes && completo(cw, cd)) toast('Dia concluído. Bom estudo!');
      break;
    }
    case 'toggle': {
      const ok = !completo(cw, cd);
      [0, 1, 2].forEach(b => { if (ok) blocos[bk(cw, cd, b)] = true; else delete blocos[bk(cw, cd, b)]; });
      sv(K.blocos, blocos); draw(); toast(ok ? 'Dia concluído. Bom estudo!' : 'Dia desmarcado');
      break;
    }
    case 'next': if (cd < N_DIA - 1) { cd++; draw(); } else if (cw < N_SEM - 1) goWeek(cw + 1, 0); break;
    case 'quiz': iniciarQuiz(A); break;
    case 'resp': responder(x); break;
    case 'proxq': proximaQuestao(); break;
    case 'sairquiz': Q = null; view = 'w'; draw(true); break;
    case 'adiantar': {
      const cur = topicoDaSemana(cw);
      if (cur < G.length - 1) { gram[cw] = cur + 1; sv(K.gram, gram); draw(); toast('Tópico novo: ' + G[cur + 1].titulo); }
      break;
    }
    case 'exp': exportarCartas(A, B); break;
    case 'rev': revisaAcao(A, B); break;
    case 'fimchk': fimC.check[A] = !fimC.check[A]; sv(K.fim, fimC); draw(); break;
    case 'auto': fimC.auto[A] = y; sv(K.fim, fimC); draw(); break;
    case 'theme': { const d = curDark(); document.documentElement.dataset.theme = d ? 'light' : 'dark'; store.set(K.tema, d ? 'light' : 'dark'); paintTheme(); break; }
    case 'export': backup(); break;
    case 'import': $('#file').click(); break;
    case 'reset': $('#resetAsk').hidden = false; break;
    case 'resetNo': $('#resetAsk').hidden = true; break;
    case 'resetYes': blocos = {}; notas = {}; erros = {}; gram = {}; fimC = { check: {}, auto: {} }; saveAll(); $('#resetAsk').hidden = true; Q = null; view = 'ov'; draw(true); toast('Progresso zerado'); break;
    case 'install': if (deferred) { deferred.prompt(); deferred = null; $('#installBtn').hidden = true; } break;
  }
});
document.addEventListener('input', e => {
  if (e.target.id === 'q') vocab(e.target.value);
  if (e.target.id === 'detNota') { fimC.nota = e.target.value; sv(K.fim, fimC); }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') document.body.classList.remove('drawer'); });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', paintTheme);

if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

/* ---------- início ---------- */
(async () => {
  $('#main').innerHTML = '<div class="page"><p class="lede">Carregando…</p></div>';
  paintTheme();
  try { await carregar(); } catch (err) {
    $('#main').innerHTML = `<div class="page"><h1 class="display sm">Não foi possível carregar os dados</h1><p class="lede">${esc(err.message)}. Abra o app pelo endereço publicado ou instalado (o navegador bloqueia a leitura dos arquivos quando a página é aberta direto do disco).</p></div>`;
    return;
  }
  if (cw === null || cd === null) {
    const n = nextUp();
    if (n) { cw = n.w; cd = n.d; view = 'ov'; } else { cw = 0; cd = 0; view = 'ov'; }
  }
  draw(true);
})();
})();
