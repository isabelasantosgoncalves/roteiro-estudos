'use strict';
/* Roteiro de Inglês: lógica. Conteúdo em dados.js (ROTEIRO). Tudo local, sem servidor. */
(() => {
const W = ROTEIRO;
const D = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
const DF = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
const NW = W.length, ND = D.length, TOTAL = NW * ND;

/* resumo de cada dia (a estrutura é igual em todas as semanas) */
const TL = [
  ['Anki', 'Shadowing', 'Sentence mining'],
  ['Anki', 'Leitura ativa', 'Gramática'],
  ['Anki', 'React em voz alta', 'Pesquisar lacunas'],
  ['Anki', 'Escrita', 'Correção com IA'],
  ['Anki', 'Chorusing', 'Roleplay'],
  ['Anki', 'Simulado', 'Fala livre gravada'],
  ['Anki', 'Caderno de lacunas', 'Organizar o Barril']
];
const anki = { m: 5, t: 'Revisar flashcards do Anki (cards novos da semana + revisões)', r: 'Anki' };
function plan(w, i) {
  const v = w.v.split(';');
  const chunk = n => v.slice(n * 10, n * 10 + 10).map(x => x.split('|')[0]).join(', ');
  return [
    { f: 'Fala + shadowing', k: [anki, { m: 15, t: 'Shadowing: escolha 2 min, repita 5–8 vezes imitando ritmo e entonação', r: w.shadow }, { m: 10, t: 'Sentence mining: tire 5 frases com chunks/conectivos e crie cards. Vocabulário-alvo: ' + chunk(0), r: 'Language Reactor + Anki' }] },
    { f: 'Leitura + gramática', k: [anki, { m: 12, t: 'Leitura ativa: sublinhe os conectivos (' + w.c + ') e minere 5 frases', r: w.read }, { m: 13, t: 'Gramática: ' + w.g + '. Faça os exercícios e analise por que cada alternativa errada está errada', r: w.sat }] },
    { f: 'Interação com conteúdo', k: [anki, { m: 15, t: 'Pause o vídeo e responda em voz alta: concorde, discorde, comente. Anote o que não soube dizer', r: w.react }, { m: 10, t: 'Pesquise as lacunas (Youglish/IA) e repita as frases certas 3 vezes. Vocabulário-alvo: ' + chunk(2), r: 'Youglish + Claude' }] },
    { f: 'Escrita com correção', k: [anki, { m: 12, t: 'Escreva de 120 a 150 palavras: "' + w.write + '" Use 3 conectivos da semana e a gramática da semana', r: 'Caderno ou Google Docs' }, { m: 13, t: 'Peça correção à IA, compare com a sua versão e reescreva. Crie cards dos erros', r: "Claude: 'Corrija, explique cada erro e mostre uma versão natural (B1)'" }] },
    { f: 'Chorusing + roleplay', k: [anki, { m: 10, t: 'Chorusing: fale junto com o áudio, ao mesmo tempo, por 1–2 min (repita 4 vezes)', r: w.chorus }, { m: 15, t: 'Roleplay: ' + w.role + ' Peça correção a cada resposta. Vocabulário-alvo: ' + chunk(4), r: 'Claude (modo de voz)' }] },
    { f: 'Simulado DET/SAT', k: [anki, { m: 12, t: i % 2 ? 'SAT: 10 questões de Reading & Writing com análise das alternativas erradas' : 'DET: Read Aloud + Speak About the Photo (3 rodadas, gravando)', r: i % 2 ? 'Khan Academy SAT / Bluebook' : 'englishtest.duolingo.com (prática gratuita)' }, { m: 13, t: 'Fala livre de 2 min gravada sobre o tema "' + w.t + '". Escute e anote 3 melhorias', r: 'Gravador do celular' }] },
    { f: 'Revisão leve', k: [anki, { m: 10, t: 'Revise o caderno de lacunas da semana e transforme o que sobrou em cards', r: 'Caderno de lacunas' }, { m: 10, t: 'Organize o Barril: salve 3 vídeos para a próxima semana (pastas 01, 02 e 04)', r: 'Playlists do YouTube/Spotify' }] }
  ];
}
const PL = W.map((w, i) => plan(w, i));

/* ---------- armazenamento ---------- */
const KEY = 'roteiro-ingles-v1', TKEY = 'roteiro-ingles-v1-tarefas', UIKEY = 'roteiro-ingles-v1-ui', THKEY = 'roteiro-ingles-tema';
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* sem armazenamento: segue sem salvar */ } }
};
const load = k => { try { const o = JSON.parse(store.get(k) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } };
let done = load(KEY);      // "semana-dia": true  (dia concluído)
let ticks = load(TKEY);    // "semana-dia-tarefa": true
const save = () => { store.set(KEY, JSON.stringify(done)); store.set(TKEY, JSON.stringify(ticks)); };

/* ---------- utilidades ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ic = (n, c = '') => `<svg class="ic ${c}" width="18" height="18" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const noMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const hours = m => (m / 60).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
const pad = n => String(n).padStart(2, '0');

const isDone = (w, d) => !!done[w + '-' + d];
const isTick = (w, d, t) => !!(done[w + '-' + d] || ticks[w + '-' + d + '-' + t]);
const nTasks = (w, d) => PL[w][d].k.length;
const dayCount = (w, d) => PL[w][d].k.filter((_, t) => isTick(w, d, t)).length;
const dayMin = (w, d) => PL[w][d].k.reduce((a, b) => a + b.m, 0);
const wDone = w => D.filter((_, d) => isDone(w, d)).length;
const firstUndone = w => { const d = D.findIndex((_, d) => !isDone(w, d)); return d < 0 ? 0 : d; };
function nextUp() { for (let w = 0; w < NW; w++) for (let d = 0; d < ND; d++) if (!isDone(w, d)) return { w, d }; return null; }

function setTicks(w, d, states) {
  states.forEach((v, t) => { const k = w + '-' + d + '-' + t; if (v) ticks[k] = true; else delete ticks[k]; });
  const dk = w + '-' + d;
  if (states.every(Boolean)) done[dk] = true; else delete done[dk];
  save();
}
function stats() {
  let n = 0, min = 0, full = 0;
  for (let w = 0; w < NW; w++) {
    if (wDone(w) === ND) full++;
    for (let d = 0; d < ND; d++) {
      if (isDone(w, d)) n++;
      PL[w][d].k.forEach((t, i) => { if (isTick(w, d, i)) min += t.m; });
    }
  }
  return { n, min, full };
}
function titleHl(t, anim) {
  const i = t.lastIndexOf(' ');
  return (i < 0 ? '' : esc(t.slice(0, i + 1))) + `<em class="hl${anim ? ' draw' : ''}">${esc(t.slice(i + 1))}</em>`;
}

/* ---------- estado de tela ---------- */
let ui = load(UIKEY);
let view = ui.view === 'ov' ? 'ov' : 'w';
let cw = Number.isInteger(ui.cw) && ui.cw >= 0 && ui.cw < NW ? ui.cw : null;
let cd = Number.isInteger(ui.cd) && ui.cd >= 0 && ui.cd < ND ? ui.cd : null;
if (cw === null || cd === null) {
  const n = nextUp();
  if (n) { cw = n.w; cd = n.d; view = 'ov'; } else { cw = 0; cd = 0; view = 'ov'; }
}
const saveUI = () => store.set(UIKEY, JSON.stringify({ view, cw, cd }));

/* ---------- menu lateral ---------- */
function renderSide() {
  const s = stats(), nx = nextUp(), p = Math.round(s.n / TOTAL * 100);
  $('#topPct').textContent = p + '%';
  $('#nav').innerHTML =
    `<button class="nv" data-act="ov" ${view === 'ov' ? 'aria-current="page"' : ''}>${ic('grid')}<span class="tt">Visão geral</span></button>
     <div class="nav-label">Semanas</div>` +
    W.map((w, i) => {
      const c = wDone(i);
      return `<button class="nv ${c === ND ? 'full' : ''}" data-act="week" data-a="${i}" ${view === 'w' && cw === i ? 'aria-current="page"' : ''}><span class="num">${i + 1}</span><span class="tt">${esc(w.t)}</span><span class="count">${c}/${ND}</span></button>`;
    }).join('');
  $('#sideCard').innerHTML = `<div class="side-card"><div class="eyebrow">Progresso</div>
    <div class="big">${s.n}<small>de ${TOTAL} dias</small></div>
    <div class="bar" role="img" aria-label="${p}% concluído"><i style="width:${p}%"></i></div>
    ${nx
      ? `<div class="t">Semana ${nx.w + 1} · ${DF[nx.d]}</div><div class="sd">${PL[nx.w][nx.d].f}</div><button class="btn primary sm" data-act="continue">Continuar ${ic('right')}</button>`
      : `<div class="t">Roteiro completo</div><div class="sd">As 8 semanas estão feitas.</div>`}</div>`;
}

/* ---------- semana ---------- */
function taskHtml(w, d, t, i) {
  const on = isTick(w, d, i);
  const at = t.t.indexOf(' Vocabulário-alvo: ');
  const main = at < 0 ? t.t : t.t.slice(0, at);
  const words = at < 0 ? [] : t.t.slice(at + 19).split(', ');
  return `<label class="task ${on ? 'on' : ''}">
    <input class="cb" type="checkbox" data-act="tick" data-a="${i}" ${on ? 'checked' : ''} aria-label="Concluir: ${esc(main.slice(0, 60))}">
    <span class="mins">${t.m}<small>min</small></span>
    <span class="tx"><p>${esc(main)}</p>${words.length ? `<span class="words">${words.map(x => `<span class="chip">${esc(x)}</span>`).join('')}</span>` : ''}<span class="via"><b>Recurso</b>${esc(t.r)}</span></span>
  </label>`;
}
function renderWeek(anim) {
  const w = W[cw], P = PL[cw], c = wDone(cw);
  const total = D.reduce((a, _, d) => a + dayMin(cw, d), 0);
  let h = `<div class="page"><header class="page-head"><div>
      <div class="eyebrow">Semana ${cw + 1} de ${NW}</div>
      <h1 class="display">${titleHl(w.t, anim)}</h1></div>
      <div class="head-meta"><span><b>${c}</b>/${ND} dias feitos</span><span>${hours(total)} h nesta semana</span></div></header>
    <div class="strip" role="group" aria-label="Dias da semana">${P.map((p, d) => {
      const n = dayCount(cw, d), nt = nTasks(cw, d);
      return `<button class="d ${isDone(cw, d) ? 'done' : ''}" data-act="day" data-a="${d}" aria-pressed="${cd === d}" aria-label="${DF[d]}, ${p.f}, ${n} de ${nt} tarefas">
        <b>${D[d]}</b><span class="f">${p.f}</span>
        <span class="dots">${p.k.map((_, t) => `<i class="${isTick(cw, d, t) ? 'on' : ''}"></i>`).join('')}<span class="m">${dayMin(cw, d)}'</span></span></button>`;
    }).join('')}</div>`;

  const p = P[cd], ok = isDone(cw, cd), last = cw === NW - 1 && cd === ND - 1;
  h += `<div class="cols"><section class="card" id="detail" aria-label="Plano do dia">
      <div class="dayhead"><div><div class="eyebrow">${DF[cd]} · ${dayMin(cw, cd)} min</div><h2>${p.f}</h2></div>
      <span class="progress-pill">${dayCount(cw, cd)}/${nTasks(cw, cd)}</span></div>
      ${p.k.map((t, i) => taskHtml(cw, cd, t, i)).join('')}
      <div class="actions"><button class="btn ${ok ? 'ghost' : 'primary'}" data-act="toggle">${ic('check')}${ok ? 'Concluído · desmarcar' : 'Marcar dia como concluído'}</button>
      ${last ? '' : `<button class="btn ghost" data-act="next">Próximo dia ${ic('right')}</button>`}</div>
    </section>
    <div class="stack">
      <section class="card dark gram"><div class="eyebrow">Gramática da semana</div><h3>${esc(w.g)}</h3><p>${esc(w.gd)}</p>
        <span class="eyebrow sub">Conectivos</span><div class="chips">${w.c.split(', ').map(x => `<span class="chip">${esc(x)}</span>`).join('')}</div></section>
      <section class="card"><div class="eyebrow">Recursos e conteúdos</div><dl class="res">
        <div><dt>Shadowing</dt><dd>${esc(w.shadow)}</dd></div>
        <div><dt>Interação</dt><dd>${esc(w.react)}</dd></div>
        <div><dt>Leitura</dt><dd>${esc(w.read)}</dd></div>
        <div><dt>Chorusing</dt><dd>${esc(w.chorus)}</dd></div>
        <div><dt>Escrita</dt><dd>${esc(w.write)}</dd></div>
        <div><dt>Roleplay</dt><dd>${esc(w.role)}</dd></div>
        <div><dt>SAT</dt><dd>${esc(w.sat)}</dd></div>
        <div><dt>Sempre</dt><dd>Anki, Language Reactor, Youglish, Claude</dd></div></dl></section>
    </div></div>`;

  const v = w.v.split(';');
  h += `<div class="sec-head"><h2>Vocabulário da semana</h2><span class="sp"></span><span class="meta" id="vcount">${v.length} palavras</span></div>
    <div class="srch">${ic('search')}<input type="search" id="q" placeholder="Buscar em inglês ou em português" aria-label="Buscar vocabulário"></div>
    <div class="dict" id="vl"></div>
    <p class="note">Regra: não decore a lista. Pegue de 5 a 10 palavras por dia que aparecerem nos seus conteúdos e minere a frase inteira no Anki.</p>
    <div class="pager">${cw > 0 ? `<button class="btn ghost" data-act="week" data-a="${cw - 1}">${ic('left')}Semana ${cw}</button>` : '<span></span>'}${cw < NW - 1 ? `<button class="btn ghost" data-act="week" data-a="${cw + 1}">Semana ${cw + 2}${ic('right')}</button>` : ''}</div></div>`;
  $('#main').innerHTML = h;
  vocab('');
}
function vocab(q) {
  const all = W[cw].v.split(';').map(x => x.split('|'));
  const f = all.filter(([e, p]) => (e + ' ' + p).toLowerCase().includes(q.toLowerCase()));
  $('#vl').innerHTML = f.length
    ? f.map(([e, p]) => `<div><span class="en">${esc(e)}</span><span class="lead"></span><span class="pt">${esc(p)}</span></div>`).join('')
    : '<div><span class="pt">Nenhuma palavra encontrada.</span></div>';
  $('#vcount').textContent = q ? `${f.length} de ${all.length} palavras` : `${all.length} palavras`;
}

/* ---------- visão geral ---------- */
function renderOv(anim) {
  const s = stats(), nx = nextUp();
  const head = nx
    ? (s.n === 0 ? `Comece pela <em class="hl${anim ? ' draw' : ''}">semana 1</em>.` : `Você está na <em class="hl${anim ? ' draw' : ''}">semana ${nx.w + 1}</em>.`)
    : `Roteiro <em class="hl${anim ? ' draw' : ''}">completo</em>.`;
  const lede = nx
    ? `${s.n} de ${TOTAL} dias feitos. Próximo: ${DF[nx.d].toLowerCase()}, ${PL[nx.w][nx.d].f.toLowerCase()}. Foco em fala, chunks e conectivos para SAT e DET, com cerca de 30 minutos ativos por dia mais imersão passiva.`
    : 'As 8 semanas estão feitas. Foco em fala, chunks e conectivos para SAT e DET.';
  let h = `<div class="page"><header class="page-head"><div>
      <div class="eyebrow">Fase 1 · A2 → B1 · 8 semanas</div>
      <h1 class="display">${head}</h1><p class="lede">${lede}</p>
      ${nx ? `<div class="head-actions"><button class="btn primary" data-act="continue">Continuar de onde parei ${ic('right')}</button></div>` : ''}
      <div class="metrics"><span><b>${s.n}</b>/${TOTAL} dias</span><span><b>${s.full}</b>/${NW} semanas</span><span><b>${hours(s.min)}</b> h de estudo ativo</span></div>
    </div></header>
    <div class="card board" role="group" aria-label="As 8 semanas">
      <div class="ohead"><span></span><div class="days">${D.map(x => `<span>${x}</span>`).join('')}</div></div>`;
  h += W.map((w, i) => `<div class="orow ${nx && nx.w === i ? 'now' : ''}">
      <button class="lnk" data-act="week" data-a="${i}"><span class="n">${pad(i + 1)}</span><span><h3>${esc(w.t)}${nx && nx.w === i ? '<span class="tag-now">você está aqui</span>' : ''}</h3><p>${esc(w.g)}</p></span></button>
      <div class="cells">${D.map((_, d) => {
        const n = dayCount(i, d), nt = nTasks(i, d), dn = isDone(i, d);
        const cls = dn ? 'done' : n > 0 ? 'part' : '';
        const cur = nx && nx.w === i && nx.d === d ? ' cur' : '';
        return `<button class="cell ${cls}${cur}" ${n > 0 && !dn ? `style="--p:${Math.round(n / nt * 100)}%"` : ''} data-act="goto" data-a="${i}" data-b="${d}" aria-label="Semana ${i + 1}, ${DF[d]}${dn ? ' (concluído)' : n ? ` (${n} de ${nt})` : ''}">${D[d]}</button>`;
      }).join('')}</div></div>`).join('') + '</div>';
  h += `<div class="sec-head"><h2>Como é cada dia</h2><span class="sp"></span><span class="meta">igual em todas as semanas</span></div>
    <div class="card struct">${D.map((_, d) => `<div class="srow"><b>${DF[d]}</b><span>${PL[0][d].f}</span><span class="parts">${TL[d].map((l, j) => `<i>${l}<em>${PL[0][d].k[j].m}'</em></i>`).join('')}</span><span class="tot">${dayMin(0, d)} min</span></div>`).join('')}</div></div>`;
  $('#main').innerHTML = h;
}

/* ---------- desenho geral ---------- */
function draw(moved) {
  const a = document.activeElement;
  const key = a && a.dataset && a.dataset.act ? [a.dataset.act, a.dataset.a, a.dataset.b] : null;
  renderSide();
  if (view === 'ov') renderOv(moved); else renderWeek(moved);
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
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2600);
}
function goWeek(w, d) { view = 'w'; cw = w; cd = d === undefined ? firstUndone(w) : d; draw(true); }

/* ---------- tema ---------- */
const sysDark = () => matchMedia('(prefers-color-scheme: dark)').matches;
const curDark = () => { const t = document.documentElement.dataset.theme; return t ? t === 'dark' : sysDark(); };
function paintTheme() { const d = curDark(); $('#themeBtn').innerHTML = `${ic(d ? 'sun' : 'moon').replace('width="18" height="18"', 'width="16" height="16"')}${d ? 'Tema claro' : 'Tema escuro'}`; }

/* ---------- exportar e importar ---------- */
function exportar() {
  const blob = new Blob([JSON.stringify({ app: 'roteiro-ingles', versao: 2, exportado: new Date().toISOString(), done, tarefas: ticks }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'progresso-roteiro-ingles.json';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  toast('Progresso exportado');
}
$('#file').addEventListener('change', e => {
  const f = e.target.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const j = JSON.parse(r.result), src = j && j.done && typeof j.done === 'object' ? j.done : j;
      let n = 0;
      for (const k of Object.keys(src)) if (/^[0-7]-[0-6]$/.test(k) && src[k] === true) { if (!done[k]) n++; done[k] = true; }
      if (j && j.tarefas && typeof j.tarefas === 'object') for (const k of Object.keys(j.tarefas)) if (/^[0-7]-[0-6]-[0-2]$/.test(k) && j.tarefas[k] === true) ticks[k] = true;
      save(); draw(); toast(n ? n + (n === 1 ? ' dia importado' : ' dias importados') : 'Nada novo para importar');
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
  const t = e.target.closest('[data-act]'); if (!t) return;
  const a = t.dataset.act, x = +t.dataset.a, y = +t.dataset.b;
  if (a !== 'menu' && a !== 'tick') document.body.classList.remove('drawer');
  switch (a) {
    case 'menu': document.body.classList.toggle('drawer'); break;
    case 'ov': view = 'ov'; draw(true); break;
    case 'week': goWeek(x); break;
    case 'goto': goWeek(x, y); break;
    case 'continue': { const n = nextUp(); if (n) goWeek(n.w, n.d); break; }
    case 'day': cd = x; draw(); break;
    case 'tick': {
      const st = PL[cw][cd].k.map((_, i) => isTick(cw, cd, i));
      st[x] = !st[x]; setTicks(cw, cd, st); draw();
      if (st.every(Boolean)) toast('Dia concluído. Bom estudo!');
      break;
    }
    case 'toggle': {
      const ok = !isDone(cw, cd);
      setTicks(cw, cd, PL[cw][cd].k.map(() => ok)); draw();
      toast(ok ? 'Dia concluído. Bom estudo!' : 'Dia desmarcado');
      break;
    }
    case 'next':
      if (cd < ND - 1) { cd++; draw(); } else if (cw < NW - 1) goWeek(cw + 1, 0);
      break;
    case 'theme': { const d = curDark(); document.documentElement.dataset.theme = d ? 'light' : 'dark'; store.set(THKEY, d ? 'light' : 'dark'); paintTheme(); break; }
    case 'export': exportar(); break;
    case 'import': $('#file').click(); break;
    case 'reset': $('#resetAsk').hidden = false; break;
    case 'resetNo': $('#resetAsk').hidden = true; break;
    case 'resetYes': done = {}; ticks = {}; save(); $('#resetAsk').hidden = true; draw(); toast('Progresso zerado'); break;
    case 'install': if (deferred) { deferred.prompt(); deferred = null; $('#installBtn').hidden = true; } break;
  }
});
document.addEventListener('input', e => { if (e.target.id === 'q') vocab(e.target.value); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') document.body.classList.remove('drawer'); });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', paintTheme);

if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

paintTheme();
draw(true);
})();
