'use strict';
/* Roteiro de Inglês · Ciclo 1. Interface e lógica.
   O conteúdo fica em dados/*.json (roteiro, vocabulário, gramática, leitura e materiais).
   Tudo é salvo no localStorage do navegador. */
(() => {
const N_SEM = 8, N_DIA = 7, TOTAL = 56;
const CL = { n: 'substantivo', v: 'verbo', adj: 'adjetivo', adv: 'advérbio', prep: 'preposição', conj: 'conjunção', exp: 'expressão', pv: 'phrasal verb' };
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

/* ---------- armazenamento ---------- */
const K = { revs: 'roteiro-c1-revisoes', errosRev: 'roteiro-c1-erros-revisao', anot: 'roteiro-c1-anotacoes', blocos: 'roteiro-c1-blocos', notas: 'roteiro-c1-notas', erros: 'roteiro-c1-erros', gram: 'roteiro-c1-gramatica', fim: 'roteiro-c1-fim', ui: 'roteiro-c1-ui', tema: 'roteiro-ingles-tema', versao: 'roteiro-c1-versao' };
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
let anot = load(K.anot);       // suas anotações: id -> {id, w, d, b, tipo, titulo, texto, videos[], criado, atualizado}
let revs = load(K.revs);       // revisão de gramática: "semana-dia" -> {quiz:{ok,n,t}, drill:{ok,n,t}}
let errosRev = load(K.errosRev); // erros da revisão: "rev:slug:i" e "drill:slug:i"
if (!fimC.check) fimC.check = {};
if (!fimC.auto) fimC.auto = {};
const sv = (k, o) => store.set(k, JSON.stringify(o));
const saveAll = () => { sv(K.blocos, blocos); sv(K.notas, notas); sv(K.erros, erros); sv(K.gram, gram); sv(K.fim, fimC); sv(K.revs, revs); sv(K.errosRev, errosRev); };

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
let R, V, G, L, M, C, REV, REV_INI, INI, FIM;
async function carregar() {
  const get = u => fetch('dados/' + u, { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(u + ' (' + r.status + ')'); return r.json(); });
  R = await get('roteiro.json');
  const [voc, gr, le, ma, ca, rv] = await Promise.all([
    Promise.all(R.arquivos.vocabulario.map(get)), Promise.all(R.arquivos.gramatica.map(get)),
    get(R.arquivos.leitura), get(R.arquivos.materiais), get(R.arquivos.cartoes), get(R.arquivos.revisao)
  ]);
  V = voc; G = gr; L = le; M = ma.semanas; C = ca; REV = rv;
  const ri = R.revisaoGramatica.aPartirDe.split('-').map(Number); REV_INI = new Date(ri[0], ri[1] - 1, ri[2]);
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
/* quarta e domingo ganham um 4º bloco (revisão de gramática), só a partir da data configurada em roteiro.json */
const temRevisao = (w, d) => R.revisaoGramatica.dias.includes(d) && dataDia(w, d) >= REV_INI;
const NB = (w, d) => (temRevisao(w, d) ? 4 : 3);
const nB = (w, d) => { let n = 0; for (let b = 0; b < NB(w, d); b++) if (isB(w, d, b)) n++; return n; };
const completo = (w, d) => nB(w, d) === NB(w, d);
const completoIdx = i => completo(Math.floor(i / N_DIA), i % N_DIA);
const pendente = (w, d) => idxDia(w, d) < idxHoje() && !completo(w, d);
const wDone = w => R.dias.filter((_, d) => completo(w, d)).length;
const estMin = (w, d) => R.blocosFixos.leitura.min + R.blocosFixos.palavras.min + R.dias[d].bloco.min + (temRevisao(w, d) ? R.revisaoGramatica.min : 0);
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
function cartaDeQ(q, tag) {
  const certa = q.o[q.c], regra = q.x[q.c].replace(/^Certo:\s*/, '');
  return { frente: q.q, verso: certa + ' — ' + regra, exemplo: q.t === 'l' ? q.q.replace('___', certa) : certa, tag };
}
const cartaGram = (t, i) => cartaDeQ(G[t].questoes[i], 'ingles-gramatica-' + G[t].slug);
/* erros da revisão (quarta e domingo): questões do banco novo e frases do drill, no estilo "frase [assunto]" */
function cartasRevErros(t) {
  const r = REV.topicos[G[t].slug]; if (!r) return [];
  const tag = 'ingles-gramatica-' + G[t].slug, ti = G[t].titulo;
  return [
    ...r.questoes.map((q, i) => ({ q, i })).filter(({ i }) => errosRev['rev:' + G[t].slug + ':' + i]).map(({ q }) => cartaDeQ(q, tag)),
    ...r.drill.map((x, i) => ({ x, i })).filter(({ i }) => errosRev['drill:' + G[t].slug + ':' + i]).map(({ x }) => ({ frente: x.p + ' [' + ti + ']', verso: x.r + ' — ' + x.x, exemplo: x.r, tag }))
  ];
}
const cartasErros = (ts) => ts.flatMap(t => [...G[t].questoes.map((_, i) => i).filter(i => erros[gid(t, i)]).map(i => cartaGram(t, i)), ...cartasRevErros(t)]);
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
  // palavras e conectivos juntos, para colar de uma vez em um só baralho
  const vocabDecks = ds.filter(x => /^ingles-(vocab|conectivo)/.test(x.tag));
  const juntos = vocabDecks.length > 1
    ? `<div class="deck juntos"><span class="dn">Todos juntos</span><span class="dc">${plural(vocabDecks.reduce((s, x) => s + x.cartas.length, 0), 'card', 'cards')} · palavras e conectivos</span><button class="btn primary sm" data-act="rev" data-a="${escopo}" data-b="copiar:__juntos">Copiar todos</button><button class="btn ghost sm" data-act="rev" data-a="${escopo}" data-b="txt:__juntos">.txt</button></div>` : '';
  return `<div class="rv"><div class="rvh">Revisa · “Adicionar vários de uma vez”: uma linha por card, frente e verso em duas colunas (separadas por TAB, como numa planilha). Crie o baralho com o nome indicado e cole.</div>${exemplo}
    ${juntos}${ds.length ? ds.map(x => `<div class="deck"><span class="dn">${esc(x.tag)}</span><span class="dc">${plural(x.cartas.length, 'card', 'cards')}</span><button class="btn ghost sm" data-act="rev" data-a="${escopo}" data-b="copiar:${esc(x.tag)}">Copiar</button><button class="btn ghost sm" data-act="rev" data-a="${escopo}" data-b="txt:${esc(x.tag)}">.txt</button></div>`).join('') : '<p class="muted" style="margin:0">Nada para exportar ainda.</p>'}
    <div class="deck">${botoesExp(escopo, 'Todos os cards em')}</div></div>`;
}
function copiaAntiga(texto) {
  const t = document.createElement('textarea'); t.value = texto; t.style.position = 'fixed'; t.style.opacity = '0';
  document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch (e) { /* sem permissão */ } t.remove();
}
async function revisaAcao(escopo, B) {
  const i = B.indexOf(':'), modo = B.slice(0, i), tag = B.slice(i + 1);
  const ds = decks(escopo, cw, cd);
  let dk, nome = tag;
  if (tag === '__juntos') {
    const js = ds.filter(x => /^ingles-(vocab|conectivo)/.test(x.tag));
    if (!js.length) return;
    dk = { tag: js[0].tag, cartas: js.flatMap(x => x.cartas) }; nome = js[0].tag + '-todos';
  } else dk = ds.find(x => x.tag === tag);
  if (!dk) return;
  const texto = dk.cartas.map(linhaRevisa).join('\n');
  if (modo === 'txt') { baixar(nome + '.txt', 'text/plain;charset=utf-8', texto + '\n'); toast(nome + '.txt salvo'); return; }
  try { await navigator.clipboard.writeText(texto); } catch (e) { copiaAntiga(texto); }
  toast(plural(dk.cartas.length, 'linha copiada', 'linhas copiadas') + (tag === '__juntos' ? ' (palavras e conectivos). Cole em um só baralho' : '. Cole no baralho ' + tag));
}

/* ---------- estado de tela ---------- */
let ui = load(K.ui);
if (desfez) ui.cw = Number.isInteger(ui.cw) && ui.cw >= 1 ? ui.cw - 1 : undefined;
let view = ['ov', 'w', 'fim', 'notas', 'nota'].includes(ui.view) ? ui.view : 'w';
let nid = typeof ui.nid === 'string' ? ui.nid : null;   // nota aberta
let soFaltam = !!ui.soFaltam;                           // vocabulário da semana: só as ainda não estudadas
let cw = Number.isInteger(ui.cw) && ui.cw >= 0 && ui.cw < N_SEM ? ui.cw : null;
let cd = Number.isInteger(ui.cd) && ui.cd >= 0 && ui.cd < N_DIA ? ui.cd : null;
let Q = null;
const saveUI = () => sv(K.ui, { view: view === 'quiz' || view === 'drill' ? 'w' : view, cw, cd, nid, soFaltam });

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
  if (b === 3) return blocoRevisao(w, d);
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
    <div class="tx"><label class="btitle" for="${id}">${esc(B.titulo)}</label>${B.html}${atalhoNota(w, d, b)}</div></div>`;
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
    `<div class="nav-label">Caderno</div><button class="nv" data-act="notas" ${view === 'notas' || view === 'nota' ? 'aria-current="page"' : ''}>${ic('note', '', 16)}<span class="tt">Notas e vídeos</span><span class="count">${Object.keys(anot).length}</span></button>` +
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
      return `<button class="d ${completo(cw, d) ? 'done' : ''} ${pend ? 'pend' : ''} ${eh ? 'hoje' : ''}" data-act="day" data-a="${d}" aria-pressed="${cd === d}" aria-label="${dia.nome}, ${dm(dataDia(cw, d))}, ${dia.bloco.nome}, ${n} de ${NB(cw, d)} blocos${pend ? ', pendente' : ''}${eh ? ', hoje' : ''}">
        <b>${dia.abv}</b><span class="f">${esc(dia.bloco.nome)}</span>
        <span class="dots">${Array.from({ length: NB(cw, d) }, (_, b) => `<i class="${isB(cw, d, b) ? 'on' : ''}"></i>`).join('')}<span class="m">${pend ? 'pendente' : dm(dataDia(cw, d))}</span></span></button>`;
    }).join('')}</div>`;

  const dia = R.dias[cd], ok = completo(cw, cd), last = cw === N_SEM - 1 && cd === N_DIA - 1;
  h += `<div class="cols"><section class="card" id="detail" aria-label="Plano do dia">
      <div class="dayhead"><div><div class="eyebrow">${dia.nome} · ${dm(dataDia(cw, cd))} · ~${estMin(cw, cd)} min (estimativa)</div><h2>${esc(dia.bloco.nome)}</h2></div>
      <span class="progress-pill">${nB(cw, cd)}/${NB(cw, cd)}</span></div>
      ${pendente(cw, cd) ? '<p class="pendnote">Este dia ficou pendente. Você pode concluir quando quiser, sem bloquear os próximos.</p>' : ''}
      ${Array.from({ length: NB(cw, cd) }, (_, b) => taskHtml(cw, cd, b)).join('')}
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
    <div class="vtools"><div class="srch">${ic('search', '', 17)}<input type="search" id="q" placeholder="Buscar em inglês ou em português" aria-label="Buscar vocabulário"></div><button class="btn ghost sm" data-act="faltam" aria-pressed="${soFaltam}">Só as que faltam</button></div>
    <div class="dict" id="vl"></div>
    ${mais('vsem-' + cw, 'Ver mais: exportar a semana para o Revisa', botoesRevisa('semana', cw, cd))}
    <p class="note">Regra: 9 palavras e 1 conectivo por dia. Para cada uma: estude, veja a frase de exemplo e crie o card no Revisa. O card tem a frase com a palavra em português na frente e a palavra em inglês com a pronúncia no verso; não marque “Também perguntar ao contrário”. Os conectivos aparecem destacados. A estrela marca as palavras de dias em que você já concluiu o bloco “Palavras do dia”.</p>
    <div class="pager">${cw > 0 ? `<button class="btn ghost" data-act="week" data-a="${cw - 1}">${ic('left', '', 16)}Semana ${cw}</button>` : '<span></span>'}${cw < N_SEM - 1 ? `<button class="btn ghost" data-act="week" data-a="${cw + 1}">Semana ${cw + 2}${ic('right', '', 16)}</button>` : ''}</div></div>`;
  $('#main').innerHTML = h;
  vocab('');
}
function vocab(q) {
  const all = itensSemana(cw), qq = q.toLowerCase();
  const est = x => isB(cw, x.d, 1);   // estudada = bloco "Palavras do dia" marcado
  const nEst = all.filter(est).length;
  const f = all.filter(x => (!soFaltam || !est(x)) && (x.en + ' ' + x.pt).toLowerCase().includes(qq));
  $('#vl').innerHTML = f.length
    ? f.map(x => `<div><span class="stw"${est(x) ? ' role="img" aria-label="já estudada" title="Já estudada"' : ''}>${est(x) ? ic('star', 'star', 15) : ''}</span><span class="en${x.conn ? ' isconn' : ''}">${x.conn ? `<em class="hl">${esc(x.en)}</em>` : esc(x.en)}</span><span class="lead"></span><span class="pt">${esc(x.pt)}</span></div>`).join('')
    : `<div><span class="pt">${soFaltam && !q ? 'Você já estudou todas as palavras desta semana.' : 'Nenhum item encontrado.'}</span></div>`;
  const nPal = all.filter(x => !x.conn).length;
  $('#vcount').textContent = (q || soFaltam ? `${f.length} de ${all.length} itens` : `${all.length} itens · ${nPal} palavras + ${all.length - nPal} conectivos`) + ` · ${nEst} estudados`;
}

/* ---------- quiz ---------- */
/* mini-revisão de quarta e domingo: mistura o tópico da semana com os anteriores (questões do banco novo, ou do quiz normal nos tópicos sem banco) */
const slugT = t => G[t].slug;
const poolDe = t => { const r = REV.topicos[slugT(t)]; return r ? r.questoes.map((_, i) => ({ src: 'rev', t, i })) : G[t].questoes.map((_, i) => ({ src: 'g', t, i })); };
const getQ = it => (it.src === 'rev' ? REV.topicos[slugT(it.t)].questoes[it.i] : G[it.t].questoes[it.i]);
function seededShuffle(a, seed) {
  a = a.slice(); let s = seed * 9301 + 49297;
  const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function montarMini(w, d) {
  const cfg = R.revisaoGramatica, t = topicoDaSemana(w), par = d === 2 ? 0 : 1;   // quarta usa as questões de índice par, domingo as ímpares
  const metade = arr => arr.filter((_, i) => i % 2 === par);
  const nAt = t === 0 ? cfg.questoes.primeiraSemana : cfg.questoes.atual;
  const itens = metade(poolDe(t)).slice(0, nAt);
  if (t > 0) {
    const listas = []; for (let k = t - 1; k >= 0; k--) listas.push(metade(poolDe(k)));
    const alvo = nAt + cfg.questoes.anteriores;
    for (let r = 0; itens.length < alvo && r < 5; r++) for (const l of listas) if (l[r] && itens.length < alvo) itens.push(l[r]);
  }
  return seededShuffle(itens, w * 7 + d);
}
const drillDe = k => { const r = REV.topicos[slugT(k)]; return r ? r.drill.map((_, i) => ({ t: k, i })) : []; };
function montarDrill(w, d) {
  const cfg = R.revisaoGramatica, t = topicoDaSemana(w), par = d === 2 ? 0 : 1, off = par * 3;
  const atual = drillDe(t);
  const itens = t === 0 ? atual.slice(0, cfg.drill) : Array.from({ length: Math.min(3, atual.length) }, (_, j) => atual[(off + j) % atual.length]);
  if (t > 0) {
    const listas = []; for (let k = t - 1; k >= 0; k--) listas.push(drillDe(k));
    for (let r = 0; itens.length < cfg.drill && r < 6; r++) for (const l of listas) if (l.length && itens.length < cfg.drill) { const c = l[(off + r) % l.length]; if (!itens.some(z => z.t === c.t && z.i === c.i)) itens.push(c); }
  }
  return seededShuffle(itens, w * 7 + d + 3);
}
function blocoRevisao(w, d) {
  const cfg = R.revisaoGramatica, qs = montarMini(w, d), dr = montarDrill(w, d), r = revs[w + '-' + d] || {}, t = topicoDaSemana(w);
  const ult = x => (x ? `<span class="muted">Última nota: ${x.ok}/${x.n}</span>` : '');
  return { titulo: cfg.nome, faixa: String(cfg.min), html:
    `<p class="bdesc">Mini-revisão de ${qs.length} questões que mistura o tópico da semana (<b>${esc(G[t].titulo)}</b>)${t > 0 ? ' com tópicos anteriores' : ''}. O foco é concordância e escolha de estrutura (is/are, do/does, was/were, present simple × continuous). Ao responder, você vê por que cada alternativa está certa ou errada.</p>
     <div class="links"><button class="btn primary sm" data-act="quiz" data-a="mini">Fazer a mini-revisão (${qs.length})</button>${ult(r.quiz)}</div>
     ${dr.length ? `<p class="bdesc">Depois, o <b>drill de fala</b>: o app mostra uma frase em português (ou sujeito + verbo) e você fala a frase em inglês, em voz alta, em até ${cfg.segundos} segundos. Aí ele revela a resposta e você marca se acertou.</p>
     <div class="links"><button class="btn ghost sm" data-act="drill">Drill de fala (${dr.length} frases · ${cfg.segundos} s)</button>${ult(r.drill)}</div>` : ''}` };
}

function montarQuiz(modo) {
  const t = topicoDaSemana(cw), todos = G[t].questoes.map((_, i) => ({ src: 'g', t, i }));
  let itens;
  if (modo === 'mini') itens = montarMini(cw, cd);
  else if (modo === 'aula') itens = todos;
  else if (modo === 'erradas') itens = shuffle(todos.filter(x => erros[gid(x.t, x.i)]));
  else {
    const mis = [];
    for (let k = t; k >= 0 && mis.length < 10; k--) G[k].questoes.forEach((_, i) => { if (erros[gid(k, i)] && mis.length < 10) mis.push({ src: 'g', t: k, i }); });
    itens = mis.slice();
    shuffle(todos.filter(x => !itens.some(y => y.t === x.t && y.i === x.i))).forEach(x => { if (itens.length < 10) itens.push(x); });
    itens = shuffle(itens);
  }
  return itens;
}
function iniciarQuiz(modo) {
  const itens = montarQuiz(modo);
  if (!itens.length) { toast('Nenhuma questão errada para refazer'); return; }
  Q = { modo, w: cw, d: cd, t: topicoDaSemana(cw), itens, perm: itens.map(it => shuffle(getQ(it).o.map((_, k) => k))), pos: 0, resp: [], fim: false };
  view = 'quiz'; draw(true);
}
const TIPO_Q = { l: 'Complete a lacuna', m: 'Escolha a alternativa certa', c: 'Corrija a frase' };
const MODO_Q = { aula: 'Quiz', rev: 'Quiz de revisão', erradas: 'Refazer as erradas', mini: 'Mini-revisão' };
function renderQuiz() {
  const tp = G[Q.t];
  if (Q.fim) return renderResultado();
  const it = Q.itens[Q.pos], q = getQ(it), perm = Q.perm[Q.pos], resp = Q.resp[Q.pos], respondida = resp !== undefined;
  const enun = q.t === 'l' ? esc(q.q).replace('___', `<span class="blank${respondida ? ' on' : ''}">${respondida ? esc(q.o[q.c]) : '&nbsp;'}</span>`) : esc(q.q);
  $('#main').innerHTML = `<div class="page quiz"><header class="page-head"><div>
      <div class="eyebrow">${MODO_Q[Q.modo]} · ${Q.modo === 'mini' ? 'tópico da semana e anteriores' : esc(tp.titulo)}</div>
      <h1 class="display sm">Questão <em class="hl">${Q.pos + 1}</em> de ${Q.itens.length}</h1></div>
      <div class="head-meta"><button class="btn ghost sm" data-act="sairquiz">${ic('left', '', 16)}Sair do quiz</button></div></header>
    <section class="card qcard"><div class="qmeta">${TIPO_Q[q.t]}${Q.modo === 'mini' ? ' · ' + esc(G[it.t].titulo) : ''}</div><p class="qtext">${enun}</p>
      <div class="opts">${perm.map((orig, k) => {
        const cls = !respondida ? '' : orig === q.c ? 'ok' : orig === resp ? 'no' : 'dim';
        return `<button class="opt ${cls}" data-act="resp" data-a="${k}" ${respondida ? 'disabled' : ''}><span class="let">${'ABCD'[k]}</span><span class="otx">${esc(q.o[orig])}</span>${respondida ? `<span class="why">${esc(q.x[orig])}</span>` : ''}</button>`;
      }).join('')}</div>
      ${respondida ? `<div class="actions"><button class="btn primary" data-act="proxq">${Q.pos + 1 < Q.itens.length ? 'Próxima questão' : 'Ver resultado'} ${ic('right', '', 16)}</button></div>` : ''}
    </section></div>`;
}
function renderResultado() {
  const tp = G[Q.t], total = Q.itens.length;
  const certas = Q.itens.filter((it, p) => Q.resp[p] === getQ(it).c).length;
  const erradas = Q.itens.map((it, p) => ({ it, p })).filter(({ it, p }) => Q.resp[p] !== getQ(it).c);
  const mini = Q.modo === 'mini';
  $('#main').innerHTML = `<div class="page quiz"><header class="page-head"><div>
      <div class="eyebrow">${MODO_Q[Q.modo]} · ${mini ? 'tópico da semana e anteriores' : esc(tp.titulo)}</div>
      <h1 class="display">Nota <em class="hl draw">${certas}/${total}</em></h1>
      <p class="lede">${certas === total ? (mini ? 'Tudo certo. A nota foi salva neste dia.' : 'Tudo certo. A nota foi salva neste tópico.') : `${plural(erradas.length, 'questão', 'questões')} para revisar. ${mini ? 'As erradas ficam guardadas para exportar como cards.' : 'As erradas ficam guardadas para a revisão de sexta e para exportar como cards.'}`}</p></div></header>
    ${erradas.length ? `<section class="card"><div class="eyebrow">Para revisar</div>${erradas.map(({ it, p }) => {
      const q = getQ(it), certa = q.o[q.c];
      return `<div class="miss"><p class="qtext sm">${esc(q.t === 'l' ? q.q.replace('___', certa) : q.q)}</p><p class="bdesc"><b>Resposta:</b> ${esc(certa)}</p><p class="why on">${esc(q.x[q.c])}</p>${Q.resp[p] !== undefined ? `<p class="why">Você marcou “${esc(q.o[Q.resp[p]])}”: ${esc(q.x[Q.resp[p]].replace(/^Errado:\s*/, ''))}</p>` : ''}</div>`;
    }).join('')}</section>` : ''}
    <div class="actions pageact">${erradas.length && !mini ? '<button class="btn primary" data-act="quiz" data-a="erradas">Refazer as erradas</button>' : ''}${mini && montarDrill(Q.w, Q.d).length ? '<button class="btn primary" data-act="drill">Ir para o drill de fala</button>' : ''}<button class="btn ghost" data-act="sairquiz">Voltar ao dia</button></div>${mais('res-erros', 'Ver mais: erros de gramática para o Revisa', botoesRevisa('erros', cw, cd))}</div>`;
}
function responder(k) {
  if (!Q || Q.resp[Q.pos] !== undefined) return;
  const it = Q.itens[Q.pos], q = getQ(it), orig = Q.perm[Q.pos][k];
  Q.resp[Q.pos] = orig;
  const chave = it.src === 'rev' ? 'rev:' + slugT(it.t) + ':' + it.i : null;
  if (chave) { if (orig === q.c) delete errosRev[chave]; else errosRev[chave] = true; }
  else if (orig === q.c) delete erros[gid(it.t, it.i)]; else erros[gid(it.t, it.i)] = true;
  saveAll(); draw();
}
function proximaQuestao() {
  if (Q.pos + 1 < Q.itens.length) { Q.pos++; draw(true); return; }
  const ok = Q.itens.filter((it, p) => Q.resp[p] === getQ(it).c).length;
  if (Q.modo === 'mini') {
    const k = Q.w + '-' + Q.d; revs[k] = revs[k] || {}; revs[k].quiz = { ok, n: Q.itens.length, t: new Date().toISOString() };
  } else {
    const slug = G[Q.t].slug;
    (notas[slug] = notas[slug] || []).push({ t: new Date().toISOString(), m: Q.modo, ok, n: Q.itens.length });
  }
  saveAll(); Q.fim = true; draw(true);
}

/* ---------- drill de fala (revisão de quarta e domingo) ---------- */
let Dr = null;
function limparDrill() { if (Dr && Dr.timer) clearInterval(Dr.timer); Dr = null; }
const itemDrill = it => REV.topicos[slugT(it.t)].drill[it.i];
function iniciarDrill() {
  const itens = montarDrill(cw, cd);
  if (!itens.length) { toast('Não há frases de drill para este tópico.'); return; }
  limparDrill();
  Dr = { w: cw, d: cd, itens, pos: 0, fase: 'espera', t0: 0, timer: null, resp: [], fim: false };
  view = 'drill'; draw(true);
}
function tickDrill() {
  if (!Dr || Dr.fase !== 'espera') return;
  const seg = R.revisaoGramatica.segundos, falta = Math.max(0, seg - (Date.now() - Dr.t0) / 1000);
  const n = $('#dseg'), b = $('#dbar i');
  if (n) n.textContent = Math.ceil(falta);
  if (b) b.style.width = (falta / seg * 100) + '%';
  if (falta <= 0) revelarDrill();
}
function armarDrill() {
  if (Dr && Dr.fase === 'espera' && !Dr.timer && !Dr.fim) { Dr.t0 = Date.now(); Dr.timer = setInterval(tickDrill, 100); }
}
function revelarDrill() {
  if (!Dr || Dr.fase !== 'espera') return;
  clearInterval(Dr.timer); Dr.timer = null; Dr.fase = 'revelada'; draw();
}
function responderDrill(ok) {
  if (!Dr || Dr.fase !== 'revelada') return;
  const it = Dr.itens[Dr.pos], chave = 'drill:' + slugT(it.t) + ':' + it.i;
  Dr.resp[Dr.pos] = ok;
  if (ok) delete errosRev[chave]; else errosRev[chave] = true;
  if (Dr.pos + 1 < Dr.itens.length) { Dr.pos++; Dr.fase = 'espera'; Dr.timer = null; saveAll(); draw(true); return; }
  const k = Dr.w + '-' + Dr.d; revs[k] = revs[k] || {};
  revs[k].drill = { ok: Dr.resp.filter(Boolean).length, n: Dr.itens.length, t: new Date().toISOString() };
  Dr.fim = true; saveAll(); draw(true);
}
function renderDrill() {
  const seg = R.revisaoGramatica.segundos;
  if (Dr.fim) {
    const ok = Dr.resp.filter(Boolean).length, total = Dr.itens.length;
    const erradas = Dr.itens.map((it, p) => ({ it, p })).filter(({ p }) => !Dr.resp[p]);
    $('#main').innerHTML = `<div class="page quiz"><header class="page-head"><div>
        <div class="eyebrow">Drill de fala</div><h1 class="display">Acertei <em class="hl draw">${ok}/${total}</em></h1>
        <p class="lede">${ok === total ? 'Tudo certo. A nota foi salva neste dia.' : `${plural(erradas.length, 'frase', 'frases')} para treinar de novo. As erradas ficam guardadas para exportar como cards.`}</p></div></header>
      ${erradas.length ? `<section class="card"><div class="eyebrow">Para treinar</div>${erradas.map(({ it }) => { const x = itemDrill(it); return `<div class="miss"><p class="qtext sm">${esc(x.p)}</p><p class="bdesc"><b>Resposta:</b> ${esc(x.r)}</p><p class="why on">${esc(x.x)}</p></div>`; }).join('')}</section>` : ''}
      <div class="actions pageact"><button class="btn primary" data-act="drill">Refazer o drill</button><button class="btn ghost" data-act="sairdrill">Voltar ao dia</button></div>${mais('res-erros', 'Ver mais: erros de gramática para o Revisa', botoesRevisa('erros', cw, cd))}</div>`;
    return;
  }
  const it = Dr.itens[Dr.pos], x = itemDrill(it), rev = Dr.fase === 'revelada';
  $('#main').innerHTML = `<div class="page quiz"><header class="page-head"><div>
      <div class="eyebrow">Drill de fala · ${esc(G[it.t].titulo)}</div>
      <h1 class="display sm">Frase <em class="hl">${Dr.pos + 1}</em> de ${Dr.itens.length}</h1></div>
      <div class="head-meta"><button class="btn ghost sm" data-act="sairdrill">${ic('left', '', 16)}Sair do drill</button></div></header>
    <section class="card qcard"><div class="qmeta">${rev ? 'Resposta' : `Fale em voz alta, em inglês · ${seg} segundos`}</div>
      <p class="dprompt">${esc(x.p)}</p>
      ${rev
        ? `<div aria-live="polite"><p class="dans">${esc(x.r)}</p><p class="bdesc">${esc(x.x)}</p></div><p class="bdesc"><b>Você falou a frase certa?</b></p><div class="actions"><button class="btn primary" data-act="dres" data-a="1">${ic('check', '', 16)}Acertei</button><button class="btn ghost" data-act="dres" data-a="0">Errei</button></div>`
        : `<div class="dtimer"><div class="dbar" id="dbar" role="presentation"><i style="width:100%"></i></div><span id="dseg" class="mono">${seg}</span></div><div class="actions"><button class="btn ghost" data-act="drevelar">Revelar a resposta agora</button></div>`}
    </section></div>`;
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
        return `<button class="cell ${dn ? 'done' : n ? 'part' : ''}${pend ? ' pend' : ''}${cur}" ${n && !dn ? `style="--p:${Math.round(n / NB(i, d) * 100)}%"` : ''} data-act="goto" data-a="${i}" data-b="${d}" aria-label="Semana ${i + 1}, ${dia.nome}, ${dm(dataDia(i, d))}${dn ? ' (concluído)' : n ? ` (${n} de ${NB(i, d)} blocos)` : ''}${pend ? ' (pendente)' : ''}">${dia.abv}</button>`;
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

  h += `<div class="sec-head"><h2>Como é cada dia</h2><span class="sp"></span><span class="meta">igual em todas as semanas · tempo é só estimativa · a revisão de gramática (quarta e domingo) vale a partir de ${dm(REV_INI)}</span></div>
    <div class="card struct">${R.dias.map((dia, d) => `<div class="srow"><b>${dia.nome}</b><span>${esc(dia.bloco.resumo)}</span><span class="parts"><i>Leitura<em>${R.blocosFixos.leitura.faixa}'</em></i><i>Palavras<em>${R.blocosFixos.palavras.faixa}'</em></i><i>${esc(dia.bloco.nome)}<em>${dia.bloco.min}'</em></i>${R.revisaoGramatica.dias.includes(d) ? `<i>${esc(R.revisaoGramatica.nome)}<em>${R.revisaoGramatica.min}'</em></i>` : ''}</span><span class="tot">~${estMin(1, d)} min</span></div>`).join('')}</div></div>`;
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

/* ---------- notas e vídeos ---------- */
const palavrasDe = t => (String(t || '').match(/[A-Za-zÀ-ÿ0-9'’-]+/g) || []).length;
const TIPOS_NOTA = ['escrita', 'escrita-longa', 'escuta', 'fala', 'fala-det'];
const tipoDoBloco = (w, d, b) => (b === 0 ? 'leitura' : b === 1 || b === 3 ? null : (TIPOS_NOTA.includes(R.dias[d].bloco.tipo) ? R.dias[d].bloco.tipo : null));
const idNota = (w, d, b) => w + '-' + d + '-' + b;
const agoraISO = () => new Date().toISOString();
const salvarAnot = () => sv(K.anot, anot);
const dataCurta = iso => { const x = new Date(iso); return dm(x) + ' ' + pad(x.getHours()) + ':' + pad(x.getMinutes()); };
const tamanho = b => (b >= 1048576 ? (b / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB');
const usou = (txt, c) => c.split('…').map(s => s.trim()).filter(Boolean).every(p => new RegExp('(^|[^A-Za-z])' + escRe(p) + '(?![A-Za-z])', 'i').test(txt));
const ytId = u => {
  try {
    const x = new URL(u); let id = null;
    if (x.hostname === 'youtu.be') id = x.pathname.slice(1).split('/')[0];
    else if (/(^|\.)youtube\.com$/.test(x.hostname)) { if (x.pathname === '/watch') id = x.searchParams.get('v'); else { const m = x.pathname.match(/^\/(embed|shorts|live)\/([\w-]+)/); id = m ? m[2] : null; } }
    return id && /^[\w-]{6,15}$/.test(id) ? id : null;
  } catch (e) { return null; }
};

/* vídeos de arquivo e gravações ficam no IndexedDB do navegador (links ficam só na nota) */
const idb = (() => {
  let p = null;
  const abrir = () => p || (p = new Promise((res, rej) => {
    if (!window.indexedDB) return rej(new Error('Este navegador não guarda arquivos de vídeo.'));
    const r = indexedDB.open('roteiro-ingles', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('videos', { keyPath: 'id' });
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  }));
  const req = (modo, fn) => abrir().then(db => new Promise((res, rej) => { const t = db.transaction('videos', modo); const r = fn(t.objectStore('videos')); t.oncomplete = () => res(r.result); t.onerror = t.onabort = () => rej(t.error); }));
  return { put: o => req('readwrite', s => s.put(o)), get: id => req('readonly', s => s.get(id)), del: id => req('readwrite', s => s.delete(id)) };
})();

function modeloNota(w, d, b) {
  const tipo = tipoDoBloco(w, d, b), S = R.semanas[w], dia = R.dias[d];
  const ctx = `Semana ${w + 1} · ${dia.nome}, ${dm(dataDia(w, d))}`;
  if (tipo === 'leitura') {
    const [fk, tit] = L.semanas[w][d];
    return { tipo, ctx, titulo: 'Leitura · ' + R.temasLeitura[d], inicial: '1. \n\n2. \n\n3. \n',
      cab: `<p class="bdesc">Escreva <b>3 frases completas</b> do artigo de hoje que tenham algo novo para você (uma palavra, uma expressão ou uma estrutura). Depois crie os cards no Revisa.</p><p class="bdesc">Tema: <b>${esc(tit)}</b> · fonte: ${esc(L.fontes[fk].nome)}</p>` };
  }
  if (tipo === 'escrita') return { tipo, ctx, titulo: 'Escrita · ' + S.titulo, min: 80, max: 120, chips: conectivosSemana(w), inicial: '', cab: `<p class="prompt">${esc(S.escrita)}</p><p class="bdesc">Escreva de <b>80 a 120 palavras</b> usando pelo menos 4 conectivos da semana.</p>` };
  if (tipo === 'escrita-longa') return { tipo, ctx, titulo: 'Resenha · ' + S.titulo, min: 150, max: 200, chips: conectivosSemana(w), inicial: '', cab: `<p class="bdesc">${esc(R.escritaLonga.instrucoes)}</p>${lista('ul', R.escritaLonga.estrutura)}<p class="bdesc">Artigos da semana para escolher:</p><div class="chips">${L.semanas[w].slice(0, 6).map(x => chip(x[1])).join('')}</div>` };
  if (tipo === 'escuta') return { tipo, ctx, titulo: 'Escuta · ' + S.titulo, inicial: 'O que eu ouvi:\n\n\nTranscrição oficial (cole aqui):\n\n\nDiferenças e palavras novas:\n', cab: `<p class="bdesc">${esc(R.escuta.instrucoes)}</p>${lista('ol', R.escuta.passos)}<div class="links">${link(M[w].dom.url, M[w].dom.fonte)}</div>` };
  if (tipo === 'fala') return { tipo, ctx, titulo: 'Fala · ' + S.titulo, inicial: 'Pontos que vou falar:\n- \n- \n- \n', cab: `<p class="prompt">${esc(S.fala)}</p><p class="bdesc">Grave de 1 a 2 minutos respondendo e guarde o vídeo ao lado.</p>` };
  const det = S.det;
  return { tipo: 'fala-det', ctx, titulo: 'Fala (DET) · ' + S.titulo, inicial: 'Pontos que vou falar:\n- \n- \n',
    cab: det.tipo === 'foto' ? `<p class="bdesc"><span class="tagx">DET</span> <b>Speak about the photo</b></p><p class="bdesc">${esc(det.texto)}</p>`
      : `<p class="bdesc"><span class="tagx">DET</span> <b>Read, then speak</b></p><p class="prompt">“${esc(det.leia)}”</p><p class="bdesc">${esc(det.texto)}</p>` };
}
function atalhoNota(w, d, b) {
  const tipo = tipoDoBloco(w, d, b); if (!tipo) return '';
  const n = anot[idNota(w, d, b)], video = tipo === 'fala' || tipo === 'fala-det';
  const rotulo = n ? 'Abrir a nota' : (video ? 'Escrever e guardar o vídeo no app' : 'Escrever no app');
  const info = n ? `<span class="muted">${plural(palavrasDe(n.texto), 'palavra', 'palavras')}${n.videos.length ? ' · ' + plural(n.videos.length, 'vídeo', 'vídeos') : ''}</span>` : '';
  return `<div class="links"><button class="btn ${n ? 'ghost' : 'primary'} sm" data-act="nota" data-a="${b}">${ic('edit', '', 15)}${rotulo}</button>${info}</div>`;
}
function abrirNotaDoBloco(w, d, b) {
  const id = idNota(w, d, b);
  if (!anot[id]) { const m = modeloNota(w, d, b); anot[id] = { id, w, d, b, tipo: m.tipo, titulo: m.titulo, texto: m.inicial || '', videos: [], criado: agoraISO(), atualizado: agoraISO() }; salvarAnot(); }
  nid = id; view = 'nota'; draw(true);
}
function novaNotaLivre() {
  const id = 'livre-' + Date.now();
  anot[id] = { id, tipo: 'livre', titulo: 'Nota livre', texto: '', videos: [], criado: agoraISO(), atualizado: agoraISO() };
  salvarAnot(); nid = id; view = 'nota'; draw(true);
}
const ctxNota = n => (n.tipo === 'livre' ? 'Nota livre · ' + dm(new Date(n.criado)) : `Semana ${n.w + 1} · ${R.dias[n.d].abv} ${dm(dataDia(n.w, n.d))}`);

/* salvar o texto com um pequeno atraso, sem redesenhar a tela enquanto você escreve */
let salvarT = null;
function agendarSalvar() { clearTimeout(salvarT); salvarT = setTimeout(flushNota, 400); const s = $('#nsalvo'); if (s) s.textContent = 'Salvando…'; }
function flushNota() {
  if (salvarT === null) return;
  clearTimeout(salvarT); salvarT = null;
  const n = anot[nid], t = $('#nt'); if (!n || !t) return;
  n.texto = t.value; const ti = $('#ntit'); if (ti) n.titulo = ti.value.trim() || 'Nota livre';
  n.atualizado = agoraISO(); salvarAnot();
  const s = $('#nsalvo'); if (s) s.textContent = 'Salvo';
}
function atualizarContagem() {
  const n = anot[nid], t = $('#nt'); if (!n || !t) return;
  const m = n.tipo === 'livre' ? {} : modeloNota(n.w, n.d, n.b), q = palavrasDe(t.value);
  const c = $('#nwc');
  if (c) { const car = t.value.length, sem = t.value.replace(/\s/g, '').length; c.textContent = plural(q, 'palavra', 'palavras') + ' · ' + plural(car, 'caractere', 'caracteres'); c.title = `${sem} caracteres sem contar os espaços`; }
  const meta = $('#nmeta');
  if (meta && m.min) { meta.textContent = `meta ${m.min}–${m.max}`; meta.className = 'nmeta ' + (q < m.min ? 'curto' : q > m.max ? 'longo' : 'ok'); }
  if (m.chips) {
    const us = m.chips.filter(c2 => usou(t.value, c2));
    document.querySelectorAll('#nchips .chip').forEach(el => el.classList.toggle('soft', !us.includes(el.dataset.c)));
    const u = $('#nusados'); if (u) u.textContent = `${us.length} de ${m.chips.length} usados`;
  }
}

function renderNotas() {
  const todas = Object.values(anot);
  $('#main').innerHTML = `<div class="page"><header class="page-head"><div>
      <div class="eyebrow">Caderno</div><h1 class="display">Notas e <em class="hl">vídeos</em></h1>
      <p class="lede">O que você escreve e grava nas tarefas fica aqui. Nas tarefas de leitura, escrita, escuta e fala há um atalho que cria a nota do dia já com as instruções.</p></div>
      <div class="head-meta"><button class="btn primary sm" data-act="novanota">${ic('edit', '', 15)}Nova nota livre</button></div></header>
    ${todas.length ? `<div class="vtools"><div class="srch">${ic('search', '', 17)}<input type="search" id="nq" placeholder="Buscar nas suas notas" aria-label="Buscar nas notas"></div></div><div class="nlist" id="nl"></div>`
      : `<div class="card"><p class="bdesc" style="margin:0">Ainda não há notas. Abra um dia e use “Escrever no app” em uma tarefa, ou crie uma nota livre.</p></div>`}</div>`;
  if (todas.length) listaNotas('');
}
function listaNotas(q) {
  const qq = q.toLowerCase();
  const itens = Object.values(anot).filter(n => (n.titulo + ' ' + n.texto).toLowerCase().includes(qq)).sort((a, b) => b.atualizado.localeCompare(a.atualizado));
  $('#nl').innerHTML = itens.length ? itens.map(n => {
    const trecho = n.texto.replace(/\s+/g, ' ').trim().slice(0, 140);
    return `<button class="nrowb" data-act="abrirnota" data-a="${esc(n.id)}"><span class="nctx">${esc(ctxNota(n))}</span><span class="nti">${esc(n.titulo)}</span><span class="nsn">${trecho ? esc(trecho) : '<i>sem texto ainda</i>'}</span><span class="nm2">${plural(palavrasDe(n.texto), 'palavra', 'palavras')}${n.videos.length ? ' · ' + plural(n.videos.length, 'vídeo', 'vídeos') : ''} · ${esc(dataCurta(n.atualizado))}</span></button>`;
  }).join('') : '<p class="note">Nenhuma nota encontrada.</p>';
}

let confVid = null, confNota = false;
function videosHtml(n) {
  const itens = n.videos.map(v => {
    const y = v.tipo === 'link' ? ytId(v.url) : null, aberto = abertos.has('emb-' + v.id);
    const corpo = v.tipo === 'link'
      ? `<div class="links">${link(v.url, 'Abrir link')}${y ? `<button class="btn ghost sm" data-act="vidembed" data-a="${v.id}">${aberto ? 'Fechar o player' : 'Assistir aqui'}</button>` : ''}</div>${y && aberto ? `<iframe class="yt" src="https://www.youtube-nocookie.com/embed/${y}" title="${esc(v.nome)}" allowfullscreen loading="lazy"></iframe>` : ''}`
      : `<video class="vp" data-vid="${v.id}" controls preload="metadata" playsinline></video>`;
    return `<div class="vid"><div class="vh"><b>${esc(v.nome)}</b><span class="muted">${v.tam ? tamanho(v.tam) + ' · ' : ''}${esc(dataCurta(v.criado))}</span></div>${corpo}<div class="links"><button class="btn ghost sm" data-act="videxcluir" data-a="${v.id}">${ic('trash', '', 15)}${confVid === v.id ? 'Confirmar exclusão' : 'Excluir'}</button></div></div>`;
  }).join('');
  return `<section class="card"><div class="eyebrow">Vídeos</div>
    ${itens || '<p class="bdesc">Nenhum vídeo ainda.</p>'}
    <div class="links addv"><button class="btn primary sm" data-act="vidgravar">${ic('video', '', 15)}Gravar agora</button><button class="btn ghost sm" data-act="vidarquivo">Escolher arquivo</button></div>
    <div id="rec" class="rec" hidden></div>
    <div class="vlinkf"><input type="url" id="vurl" placeholder="Colar link do YouTube (ou de outro site)" aria-label="Link do vídeo"><input type="text" id="vnome" placeholder="Nome (opcional)" aria-label="Nome do vídeo" maxlength="80"><button class="btn ghost sm" data-act="vidlinkadd">Adicionar link</button></div>
    <p class="note" id="vuso">Gravações e arquivos ficam só neste navegador (ou neste app instalado) e não entram no Backup. Guarde também o arquivo original. Links ficam na nota e entram no Backup.</p></section>`;
}
function renderNota() {
  const n = anot[nid]; if (!n) { view = 'notas'; return renderNotas(); }
  const livre = n.tipo === 'livre', m = livre ? {} : modeloNota(n.w, n.d, n.b);
  $('#main').innerHTML = `<div class="page nota"><header class="page-head"><div>
      <div class="eyebrow">${esc(ctxNota(n))}${livre ? '' : ' · ' + esc(R.dias[n.d].bloco.nome)}</div>
      ${livre ? `<input class="ntit" id="ntit" value="${esc(n.titulo)}" aria-label="Título da nota">` : `<h1 class="display sm">${titleHl(n.titulo)}</h1>`}</div>
      <div class="head-meta">${livre ? '' : `<button class="btn ghost sm" data-act="notadia">${ic('left', '', 15)}Voltar ao dia</button>`}<button class="btn ghost sm" data-act="notas">Todas as notas</button></div></header>
    <div class="cols"><section class="card">${m.cab ? `<div class="ncab">${m.cab}</div>` : ''}
      <textarea id="nt" class="nt" spellcheck="true" lang="en" placeholder="Escreva aqui…" aria-label="Texto da nota">${esc(n.texto)}</textarea>
      <div class="nbar"><span id="nwc"></span><span id="nmeta" class="nmeta"></span><span id="nsalvo" class="muted">Salvo</span></div>
      <div class="actions"><button class="btn ghost sm" data-act="notacopiar">${ic('copy', '', 15)}Copiar texto</button><button class="btn ghost sm" data-act="notatxt">${ic('down', '', 15)}.txt</button><button class="btn ghost sm" data-act="notaexcluir">${ic('trash', '', 15)}${confNota ? 'Confirmar: apagar nota e vídeos' : 'Excluir nota'}</button></div></section>
    <div class="stack">${m.chips ? `<section class="card"><div class="eyebrow">Conectivos da semana · <span id="nusados"></span></div><div class="chips" id="nchips" style="margin-top:10px">${m.chips.map(c => `<span class="chip soft" data-c="${esc(c)}">${esc(c)}</span>`).join('')}</div></section>` : ''}${videosHtml(n)}</div></div></div>`;
}
function liberarUrls() { (liberarUrls.l || []).forEach(u => URL.revokeObjectURL(u)); liberarUrls.l = []; }
async function montarVideos() {
  for (const el of document.querySelectorAll('video[data-vid]')) {
    try { const r = await idb.get(el.dataset.vid); if (r && r.blob) { const u = URL.createObjectURL(r.blob); (liberarUrls.l = liberarUrls.l || []).push(u); el.src = u; } else { el.replaceWith(Object.assign(document.createElement('p'), { className: 'note', textContent: 'O arquivo deste vídeo não está neste navegador (por exemplo, veio de um Backup).' })); } }
    catch (e) { el.replaceWith(Object.assign(document.createElement('p'), { className: 'note', textContent: 'Não foi possível abrir este vídeo.' })); }
  }
  try { if (navigator.storage && navigator.storage.estimate) { const e = await navigator.storage.estimate(); const u = $('#vuso'); if (u && e.usage != null) u.textContent += ` Espaço usado por este app: ${tamanho(e.usage)}.`; } } catch (e) { /* sem estimativa */ }
}
async function guardarVideo(n, blob, nome) {
  const id = 'v' + Date.now() + Math.floor(Math.random() * 1000);
  try { await idb.put({ id, blob, tipo: blob.type, nome }); } catch (e) { toast('Não consegui guardar o vídeo: ' + (e && e.message ? e.message : 'sem espaço')); return false; }
  n.videos.push({ id, tipo: 'arquivo', nome, mime: blob.type, tam: blob.size, criado: agoraISO() });
  n.atualizado = agoraISO(); salvarAnot();
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* ok */ }
  return true;
}

/* gravação pela câmera do computador (precisa de permissão do navegador) */
let rec = null;
function pararCamera() { if (rec) { clearInterval(rec.timer); rec.stream.getTracks().forEach(t => t.stop()); } }
function cancelarGravacao(aviso) { if (!rec) return; rec.descartar = true; try { if (rec.mr.state !== 'inactive') rec.mr.stop(); } catch (e) { /* já parou */ } pararCamera(); rec = null; const b = $('#rec'); if (b) { b.hidden = true; b.innerHTML = ''; } if (aviso) toast('Gravação cancelada'); }
async function abrirCamera() {
  if (rec) return;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) { toast('Este navegador não grava vídeo. Use “Escolher arquivo”.'); return; }
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true }); }
  catch (e) { toast('Sem acesso à câmera e ao microfone. Libere a permissão no navegador ou use “Escolher arquivo”.'); return; }
  const tipos = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'];
  const mime = tipos.find(t => MediaRecorder.isTypeSupported(t)) || '';
  const mr = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
  rec = { stream, mr, chunks: [], nid, t0: 0, timer: null, descartar: false };
  const r = rec;
  mr.ondataavailable = e => { if (e.data && e.data.size) r.chunks.push(e.data); };
  mr.onstop = async () => {
    clearInterval(r.timer); r.stream.getTracks().forEach(t => t.stop());
    if (r.descartar) return;
    const blob = new Blob(r.chunks, { type: mr.mimeType || 'video/webm' }), n = anot[r.nid];
    if (rec === r) rec = null;
    if (!n || !blob.size) { toast('A gravação ficou vazia.'); return; }
    const ext = /mp4/.test(blob.type) ? 'mp4' : 'webm';
    if (await guardarVideo(n, blob, `Gravação ${dataCurta(agoraISO())}.${ext}`)) { toast('Vídeo guardado'); if (view === 'nota' && nid === r.nid) draw(); }
  };
  const box = $('#rec'); box.hidden = false;
  box.innerHTML = `<video id="recv" muted autoplay playsinline></video><div class="recbar"><span id="rect" class="mono">0:00</span><button class="btn primary sm" data-act="gravcomecar">Começar a gravar</button><button class="btn ghost sm" data-act="gravcancelar">Cancelar</button></div>`;
  $('#recv').srcObject = stream;
}
function comecarGravacao() {
  if (!rec || rec.mr.state !== 'inactive') return;
  rec.mr.start(1000); rec.t0 = Date.now();
  rec.timer = setInterval(() => { const s = Math.floor((Date.now() - rec.t0) / 1000), t = $('#rect'); if (t) t.textContent = Math.floor(s / 60) + ':' + pad(s % 60); }, 500);
  const bar = document.querySelector('#rec .recbar');
  if (bar) bar.innerHTML = `<span class="recdot" aria-hidden="true"></span><span id="rect" class="mono">0:00</span><button class="btn primary sm" data-act="gravparar">Parar e guardar</button><button class="btn ghost sm" data-act="gravcancelar">Descartar</button>`;
}
function pararGravacao() { if (rec && rec.mr.state === 'recording') rec.mr.stop(); }

function copiarTexto(t) { return navigator.clipboard ? navigator.clipboard.writeText(t).catch(() => copiaAntiga(t)) : Promise.resolve(copiaAntiga(t)); }
function textoNota(n) { return `${n.titulo}\n${ctxNota(n)}\n\n${n.texto}\n`; }

/* ---------- desenho geral ---------- */
function draw(moved) {
  flushNota();
  if (Dr && view !== 'drill') limparDrill();
  if (rec && !(view === 'nota' && rec.nid === nid)) cancelarGravacao(true);
  liberarUrls();
  if (view === 'nota' && !anot[nid]) view = 'notas';
  if (view !== 'nota') { confNota = false; confVid = null; }
  const a = document.activeElement;
  const key = a && a.dataset && a.dataset.act ? [a.dataset.act, a.dataset.a, a.dataset.b] : null;
  renderSide();
  if (view === 'ov') renderOv(moved); else if (view === 'quiz') renderQuiz(); else if (view === 'fim') renderFim(); else if (view === 'notas') renderNotas(); else if (view === 'nota') renderNota(); else if (view === 'drill') renderDrill(); else renderWeek(moved);
  if (view === 'nota') { montarVideos(); atualizarContagem(); }
  if (view === 'drill') armarDrill();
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
  baixar('backup-roteiro-ingles.json', 'application/json', JSON.stringify({ app: 'roteiro-ingles', ciclo: R.ciclo, versao: 6, exportado: new Date().toISOString(), blocos, notas, erros, gramatica: gram, fim: fimC, anotacoes: anot, revisoes: revs, errosRevisao: errosRev }, null, 2));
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
      for (const k of Object.keys(j.blocos)) if (/^[0-7]-[0-6]-[0-3]$/.test(k) && j.blocos[k] === true) { if (!blocos[k]) n++; blocos[k] = true; }
      for (const s of Object.keys(j.notas || {})) {
        const atual = notas[s] = notas[s] || [];
        (j.notas[s] || []).forEach(x => { if (x && typeof x.t === 'string' && !atual.some(y => y.t === x.t)) atual.push({ t: x.t, m: String(x.m), ok: +x.ok, n: +x.n }); });
        atual.sort((a, b) => a.t < b.t ? -1 : 1);
      }
      for (const k of Object.keys(j.erros || {})) if (j.erros[k] === true) erros[k] = true;
      for (const k of Object.keys(j.errosRevisao || {})) if (j.errosRevisao[k] === true && /^(rev|drill):[\w-]+:\d+$/.test(k)) errosRev[k] = true;
      for (const k of Object.keys(j.revisoes || {})) {
        if (!/^[0-7]-[0-6]$/.test(k) || !j.revisoes[k] || typeof j.revisoes[k] !== 'object') continue;
        const atual = revs[k] = revs[k] || {};
        for (const m of ['quiz', 'drill']) { const x = j.revisoes[k][m]; if (x && Number.isFinite(+x.ok) && Number.isFinite(+x.n) && (!atual[m] || String(atual[m].t) < String(x.t))) atual[m] = { ok: +x.ok, n: +x.n, t: String(x.t || '') }; }
      }
      for (const w of Object.keys(j.gramatica || {})) if (Number.isInteger(j.gramatica[w])) gram[w] = Math.max(gram[w] || 0, Math.min(G.length - 1, j.gramatica[w]));
      if (j.fim && typeof j.fim === 'object') { Object.assign(fimC.check, j.fim.check || {}); Object.assign(fimC.auto, j.fim.auto || {}); if (j.fim.nota) fimC.nota = j.fim.nota; }
      // anotações: vêm o texto e os links; arquivos de vídeo não entram no backup
      let nn = 0, semArq = 0;
      for (const id of Object.keys(j.anotacoes || {})) {
        const x = j.anotacoes[id];
        if (!x || typeof x !== 'object' || typeof x.texto !== 'string') continue;
        const livre = x.tipo === 'livre';
        if (!livre && !(Number.isInteger(x.w) && x.w >= 0 && x.w < N_SEM && Number.isInteger(x.d) && x.d >= 0 && x.d < N_DIA && Number.isInteger(x.b) && x.b >= 0 && x.b <= 2)) continue;
        const atual = anot[id];
        if (atual && String(atual.atualizado) >= String(x.atualizado)) continue;
        const todos = Array.isArray(x.videos) ? x.videos.filter(v => v && typeof v.id === 'string') : [];
        const vids = todos.filter(v => (v.tipo === 'link' && /^https?:\/\//.test(String(v.url))) || (v.tipo === 'arquivo' && atual && atual.videos.some(z => z.id === v.id))).slice(0, 50);
        semArq += todos.filter(v => v.tipo === 'arquivo').length - vids.filter(v => v.tipo === 'arquivo').length;
        anot[id] = { id, w: livre ? undefined : x.w, d: livre ? undefined : x.d, b: livre ? undefined : x.b, tipo: String(x.tipo || 'livre'), titulo: String(x.titulo || 'Nota'), texto: x.texto, videos: vids, criado: x.criado || agoraISO(), atualizado: x.atualizado || agoraISO() };
        nn++;
      }
      salvarAnot();
      saveAll(); draw();
      toast([n ? plural(n, 'bloco restaurado', 'blocos restaurados') : '', nn ? plural(nn, 'nota restaurada', 'notas restauradas') : '', semArq ? plural(semArq, 'vídeo de arquivo não vem no backup', 'vídeos de arquivo não vêm no backup') : ''].filter(Boolean).join(' · ') || 'Nada novo para restaurar');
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
      for (let b = 0; b < NB(cw, cd); b++) { if (ok) blocos[bk(cw, cd, b)] = true; else delete blocos[bk(cw, cd, b)]; }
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
    case 'faltam': soFaltam = !soFaltam; draw(); break;
    case 'drill': iniciarDrill(); break;
    case 'drevelar': revelarDrill(); break;
    case 'dres': responderDrill(x === 1); break;
    case 'sairdrill': limparDrill(); view = 'w'; draw(true); break;
    case 'notas': view = 'notas'; draw(true); break;
    case 'novanota': novaNotaLivre(); break;
    case 'abrirnota': nid = A; confNota = false; confVid = null; view = 'nota'; draw(true); break;
    case 'nota': abrirNotaDoBloco(cw, cd, x); break;
    case 'notadia': { const n = anot[nid]; if (n && n.tipo !== 'livre') goWeek(n.w, n.d); else { view = 'notas'; draw(true); } break; }
    case 'notacopiar': { flushNota(); const n = anot[nid]; if (n) copiarTexto(n.texto).then(() => toast('Texto copiado')); break; }
    case 'notatxt': { flushNota(); const n = anot[nid]; if (n) { baixar('nota-' + n.id + '.txt', 'text/plain;charset=utf-8', textoNota(n)); toast('Nota salva em .txt'); } break; }
    case 'notaexcluir': {
      if (rec) { toast('Termine ou cancele a gravação primeiro.'); break; }
      if (!confNota) { confNota = true; draw(); break; }
      const n = anot[nid];
      if (n) { n.videos.filter(v => v.tipo === 'arquivo').forEach(v => idb.del(v.id).catch(() => {})); delete anot[nid]; salvarAnot(); }
      confNota = false; nid = null; view = 'notas'; draw(true); toast('Nota excluída');
      break;
    }
    case 'vidgravar': abrirCamera(); break;
    case 'gravcomecar': comecarGravacao(); break;
    case 'gravparar': pararGravacao(); break;
    case 'gravcancelar': cancelarGravacao(true); break;
    case 'vidarquivo': if (rec) toast('Termine ou cancele a gravação primeiro.'); else $('#vfile').click(); break;
    case 'vidlinkadd': {
      if (rec) { toast('Termine ou cancele a gravação primeiro.'); break; }
      const n = anot[nid], inp = $('#vurl'); if (!n || !inp) break;
      let u; try { u = new URL(inp.value.trim()); if (!/^https?:$/.test(u.protocol)) throw new Error('protocolo'); } catch (err) { toast('Cole um link que comece com http:// ou https://'); break; }
      const dado = ($('#vnome') ? $('#vnome').value.trim() : ''), yid = ytId(u.href);
      const nome = dado || (yid ? 'YouTube · ' + yid : u.hostname.replace(/^www\./, '') + (u.pathname.length > 1 ? u.pathname.slice(0, 28) : ''));
      n.videos.push({ id: 'l' + Date.now(), tipo: 'link', nome, url: u.href, criado: agoraISO() }); n.atualizado = agoraISO(); salvarAnot();
      draw(); toast('Link adicionado');
      break;
    }
    case 'vidembed': if (rec) break; if (abertos.has('emb-' + A)) abertos.delete('emb-' + A); else abertos.add('emb-' + A); draw(); break;
    case 'videxcluir': {
      if (rec) { toast('Termine ou cancele a gravação primeiro.'); break; }
      if (confVid !== A) { confVid = A; draw(); break; }
      const n = anot[nid];
      if (n) { const v = n.videos.find(z => z.id === A); if (v && v.tipo === 'arquivo') idb.del(v.id).catch(() => {}); n.videos = n.videos.filter(z => z.id !== A); n.atualizado = agoraISO(); salvarAnot(); }
      confVid = null; draw(); toast('Vídeo excluído');
      break;
    }
    case 'theme': { const d = curDark(); document.documentElement.dataset.theme = d ? 'light' : 'dark'; store.set(K.tema, d ? 'light' : 'dark'); paintTheme(); break; }
    case 'export': backup(); break;
    case 'import': $('#file').click(); break;
    case 'reset': $('#resetAsk').hidden = false; break;
    case 'resetNo': $('#resetAsk').hidden = true; break;
    case 'resetYes': blocos = {}; notas = {}; erros = {}; gram = {}; revs = {}; errosRev = {}; fimC = { check: {}, auto: {} }; saveAll(); $('#resetAsk').hidden = true; Q = null; view = 'ov'; draw(true); toast('Progresso zerado'); break;
    case 'install': if (deferred) { deferred.prompt(); deferred = null; $('#installBtn').hidden = true; } break;
  }
});
document.addEventListener('change', async e => {
  if (e.target.id !== 'vfile') return;
  const n = anot[nid], arqs = [...e.target.files]; e.target.value = '';
  if (!n || !arqs.length) return;
  let ok = 0;
  for (const f of arqs) { if (await guardarVideo(n, f, f.name)) ok++; }
  if (ok) { toast(plural(ok, 'arquivo guardado', 'arquivos guardados')); draw(); }
});
addEventListener('pagehide', flushNota);
document.addEventListener('visibilitychange', () => { if (document.hidden) flushNota(); });
document.addEventListener('input', e => {
  if (e.target.id === 'nt' || e.target.id === 'ntit') { agendarSalvar(); atualizarContagem(); }
  if (e.target.id === 'nq') listaNotas(e.target.value);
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
