/* ---------- New numbers (reroll) from the test preview ---------- */
const rrUndo = [];
const rrCan = q => !!q && (q.vars || []).some(v => v && v.name);
const rrCanId = id => rrCan(applyOverrides([pvQ(id)].filter(Boolean), S.config)[0]);
const rrItems = v => v ? v.sections.flatMap(s => s.items) : [];
function rrSig(letter, id){ const it = rrItems(S.gen.find(g => g.letter === letter)).find(x => x.id === id); return it ? JSON.stringify(it.vars.map(x => x.value)) : ''; }
function rrHasGrades(){ const sd = S.config.seed; return Object.keys(S.grades).some(k => k.startsWith(sd + '|') && ((S.grades[k] || {}).students || []).length); }
async function rrGuard(){
  if (pvDraft){ toast('Save or cancel the question you’re editing first', 'error'); return false; }
  if (!rrHasGrades()) return true;
  return confirmBox('Students already have answers entered', 'New numbers change the answer key for this test, so the scores you entered would be checked against the new key. Usually you make new numbers before you give the test.', 'Make new numbers anyway', true);
}
// pairs: [[letter, id], ...]. Rolls again where the values came out the same (small ranges).
function rrBump(pairs){
  pairs = pairs.filter(([, id]) => rrCanId(id));
  if (!pairs.length) return 0;
  rrUndo.push(clone(S.config.rerolls || {})); if (rrUndo.length > 40) rrUndo.shift();
  const rr = S.config.rerolls = S.config.rerolls || {}, key = ([l, id]) => l + ':' + id;
  const before = pairs.map(p => rrSig(p[0], p[1]));
  pairs.forEach(p => { rr[key(p)] = (+rr[key(p)] || 0) + 1; }); regen();
  for (let t = 0; t < 8; t++){ const same = pairs.filter((p, i) => rrSig(p[0], p[1]) === before[i]); if (!same.length) break; same.forEach(p => { rr[key(p)]++; }); regen(); }
  rrDone(); return pairs.length;
}
function rrDone(){ saveSoon(); renderToolbar(); renderPreview(); if (S.ui.tab === 'setup' || S.ui.tab === 'sections') renderCfg(); }
const rrHas = () => Object.keys(S.config.rerolls || {}).length > 0;
function rrMenuHTML(cv){
  const items = [['rr-ver', `Version ${cv.letter || 'A'} only`, 'New values on every calculation in the version you’re looking at'], ['rr-all', 'Every version', 'New values on every calculation in every version']];
  if (rrUndo.length || rrHas()) items.push(['-', 'Undo']);
  if (rrUndo.length) items.push(['rr-undo', 'Undo the last new numbers', '']);
  if (rrHas()) items.push(['rr-reset', 'Back to the original numbers', 'Every question uses the numbers it started with']);
  return menuHTML('↻ New numbers', items, false, {right:true, sm:true});
}
function rrDecorateSections(wrap){
  if (S.ui.view !== 'exam') return; const v = curVer(); if (!v) return;
  $$('section.sec[data-sec]', wrap).forEach(el => {
    const s = v.sections.find(x => x.sec.id === el.dataset.sec), h = $('.sec-title', el);
    if (!s || !h || !s.items.some(it => rrCanId(it.id))) return;
    h.insertAdjacentHTML('beforeend', `<button class="pv-b pv-sb" data-act="rr-sec" data-sec="${esc(s.sec.id)}" title="Roll new values for every calculation in this section on Version ${esc(v.letter)}">↻ New numbers for this section</button>`);
  });
}
Object.assign(ACT, {
  'rr-q':async b => { const v = curVer(), id = b.dataset.id; if (!v || !await rrGuard()) return; const it = rrItems(v).find(x => x.id === id);
    if (rrBump([[v.letter, id]])){ toast(`New numbers for question ${it ? it.num : ''} on Version ${v.letter}`, 'success'); const el = $(`#preview .q[data-qid="${CSS.escape(id)}"]`); if (el) el.focus(); } },
  'rr-sec':async b => { const v = curVer(); if (!v || !await rrGuard()) return; const s = v.sections.find(x => x.sec.id === b.dataset.sec); if (!s) return;
    const n = rrBump(s.items.map(it => [v.letter, it.id])); toast(n ? `New numbers for ${n} question${n === 1 ? '' : 's'} in “${s.sec.title || 'this section'}” on Version ${v.letter}` : 'Nothing in this section has numbers that change', n ? 'success' : ''); },
  'rr-ver':async () => { if (S.dirty) regen(); const v = curVer(); if (!v || !await rrGuard()) return;
    const n = rrBump(rrItems(v).map(it => [v.letter, it.id])); toast(n ? `New numbers for ${n} question${n === 1 ? '' : 's'} on Version ${v.letter}` : 'None of these questions have numbers that change', n ? 'success' : ''); },
  'rr-all':async () => { if (S.dirty) regen(); if (!S.gen.length || !await rrGuard()) return;
    const n = rrBump(S.gen.flatMap(v => rrItems(v).map(it => [v.letter, it.id]))); toast(n ? `New numbers on every version (${S.gen.length} version${S.gen.length === 1 ? '' : 's'})` : 'None of these questions have numbers that change', n ? 'success' : ''); },
  'rr-undo':() => { if (!rrUndo.length) return; S.config.rerolls = rrUndo.pop(); regen(); rrDone(); toast('Put the previous numbers back'); },
  'rr-reset':async () => { if (!rrHas() || !await rrGuard()) return; rrUndo.push(clone(S.config.rerolls)); S.config.rerolls = {}; regen(); rrDone(); toast('Back to the original numbers'); },
});

/* ---------- Board problem: a random problem with new numbers, for the whole class ---------- */
const BD = {open:false, cur:null, hist:[], deck:[], deckSig:'', show:false, n:0, prevFocus:null, bg:[], tally:{}, tallyOn:false, timer:null};
const BD_KINDS = [['numerical', 'Calculations'], ['multiple-choice', 'Multiple choice'], ['true-false', 'True / false'], ['short-answer', 'Short answer'], ['other', 'Other kinds']];
const bdKind = t => BD_KINDS.some(k => k[0] === t) ? t : 'other';
function bdPrefs(){
  const m = S.meta.board = S.meta.board || {};
  const all = bdTopics().map(t => t[0]);
  if (!Array.isArray(m.topics)){ const onTest = new Set(S.bank.filter(q => (S.config.selected || []).includes(q.id)).map(q => q.topic || 'General')); m.topics = onTest.size ? all.filter(t => onTest.has(t)) : all.slice(); }
  if (!Array.isArray(m.kinds)) m.kinds = ['numerical'];
  if (!Array.isArray(m.heat)) m.heat = ['mild', 'medium', 'spicy', ''];
  if (m.course == null) m.course = '';
  if (!(+m.scale > 0)) m.scale = 1;
  return m;
}
function bdTopics(){ const c = {}; S.bank.forEach(q => { if (q.retired) return; const t = q.topic || 'General'; c[t] = (c[t] || 0) + 1; }); return Object.entries(c).sort((a, b) => a[0].localeCompare(b[0])); }
const bdLevel = () => levelOf({courseLevel:bdPrefs().course, levelSet:S.config.levelSet});
function bdPool(){
  const m = bdPrefs(), T = new Set(m.topics), K = new Set(m.kinds), H = new Set(m.heat), L = bdLevel();
  return S.bank.filter(q => !q.retired && T.has(q.topic || 'General') && K.has(bdKind(q.type)) && H.has(q.level || '') && levelHas(q.courseLevels, L));
}
function bdCfg(){ const L = bdPrefs().course; return {courseLevel:L, levelSet:S.config.levelSet, boxes:[], vis:{}, layout:{}, preview:Object.assign({}, S.config.preview || {}, {scale:100, contrast:false})}; }
function bdInst(){
  const q = S.bank.find(x => x.id === BD.cur.id); if (!q) return null;
  const inst = instantiate(q, mulberry32(BD.cur.seed), bdCfg()); inst.num = BD.n; inst.boxes = []; inst.fillPage = false; return inst;
}
const bdSeed = () => (Math.random() * 4294967296) >>> 0;
function bdNext(){
  const pool = bdPool(); if (!pool.length){ BD.cur = null; bdRender(); return; }
  const sig = pool.map(q => q.id).join(',');
  if (BD.deckSig !== sig || !BD.deck.length){ BD.deckSig = sig; BD.deck = shuffle(pool.map(q => q.id), Math.random); if (BD.cur && BD.deck.length > 1 && BD.deck[BD.deck.length - 1] === BD.cur.id) BD.deck.unshift(BD.deck.pop()); }
  if (BD.cur) BD.hist.push(BD.cur); if (BD.hist.length > 50) BD.hist.shift();
  BD.cur = {id:BD.deck.pop(), seed:bdSeed()}; BD.n++; BD.show = false; BD.tally = {}; bdRender();
}
function bdReroll(){ if (!BD.cur) return; const q = S.bank.find(x => x.id === BD.cur.id); BD.cur = {id:BD.cur.id, seed:bdSeed()}; BD.show = false; BD.tally = {}; bdRender(); if (q && !rrCan(q)) bdSay('This question has no numbers that change, so only the choice order is new'); }
function bdBack(){ if (!BD.hist.length) return; BD.cur = BD.hist.pop(); BD.n = Math.max(1, BD.n - 1); BD.show = false; BD.tally = {}; bdRender(); }
function bdSay(msg){ const el = $('#bd-live'); if (el){ el.textContent = ''; setTimeout(() => { el.textContent = msg; }, 30); } }
function bdWorked(inst){
  const strip = s => String(s).replace(/ \(±[^)]*\)/g, '');
  let h = `<div class="bd-ans-h">Answer</div><div class="bd-final">${strip(keyAnswer(inst))}</div>`;
  if (inst.type === 'numerical'){
    if (inst.vars.length) h += `<div class="bd-sub">Given</div><div class="bd-given">${inst.vars.filter(v => v.word === undefined).map(v => `<span><i>${esc(v.name)}</i> = ${fmtNum(v.value, v.d)}${v.unit ? ' ' + esc(v.unit) : ''}</span>`).join('')}</div>`;
    h += `<div class="bd-sub">Solution</div>` + inst.parts.map(p => `<div class="bd-step"><b>${esc(p.label)})</b> <span class="mono">${esc(p.raw.expr)}</span> = ${esc(p.subst)} = <b>${p.display}${p.units ? ' ' + esc(p.units) : ''}</b></div>`).join('');
  }
  if (inst.type === 'multiple-choice' || inst.type === 'multi-select'){ const w = inst.options.filter(o => o.correct && o.why).map(o => esc(o.why)); if (w.length) h += `<div class="bd-sub">Why</div><div class="bd-step">${w.join(' ')}</div>`; }
  if (inst.explanation) h += `<div class="bd-sub">Explanation</div><div class="bd-step">${inst.explanation}</div>`;
  const ms = (inst.q.mistakes || []).filter(m => String(m.expr || '').trim()); if (ms.length && inst.type === 'numerical'){ const sc = instScope(inst); h += `<div class="bd-sub">Watch for</div>` + ms.map(m => { let val = NaN; try { val = Expr.evaluate(m.expr, sc); } catch {} const p = inst.parts.find(x => x.label === (m.part || inst.parts[0].label)); return `<div class="bd-step">${esc(m.label || 'A common mistake')}${isFinite(val) ? ` → gives ${fmtNum(val, p ? p.d : null)}${p && p.units ? ' ' + esc(p.units) : ''}` : ''}</div>`; }).join(''); }
  return h;
}
function bdRender(){
  if (!BD.open) return;
  const m = bdPrefs(), pool = bdPool(), stage = $('#bd-stage'), root = $('#board-root');
  root.style.setProperty('--bds', m.scale);
  $('#bd-count').textContent = `${pool.length} question${pool.length === 1 ? '' : 's'} match`;
  $('#bd-units-l').textContent = m.topics.length === bdTopics().length ? 'All units' : m.topics.length === 1 ? m.topics[0] : m.topics.length ? `${m.topics.length} units` : 'Pick a unit';
  const inst = BD.cur && bdInst();
  if (!inst){
    BD.cur = null;
    stage.innerHTML = `<div class="bd-empty">${pool.length ? `<p><b>${pool.length}</b> question${pool.length === 1 ? '' : 's'} ready.</p><button class="btn primary bd-big" data-act="bd-next">🎲 Show a problem</button><p class="help">Shortcuts: N new problem · R new numbers · A answer · ← back · F full screen</p>` : `<p><b>No questions match.</b> Pick a unit and kinds of questions above.</p>`}</div>`;
  } else {
    const q = inst.q, cfg = bdCfg();
    stage.innerHTML = `<div class="bd-grid${BD.show ? ' with-ans' : ''}"><div class="bd-prob"><div class="bd-meta">Problem ${BD.n} · ${esc(q.topic || 'General')}${q.level ? ` · <span class="lvl lvl-${esc(q.level)}">${LEVEL_ICON[q.level]} ${LEVEL_LABEL[q.level]}</span>` : ''}${q.chapters ? ` · ${esc(q.chapters)}` : ''}</div>${paperOpen(cfg, 'bd-paper', null)}${questionHTML(inst, cfg, BD.show ? 'key' : 'exam')}</div>${BD.tallyOn ? bdTallyHTML(inst) : ''}</div>${BD.show ? `<aside class="bd-ans" aria-label="Answer key">${bdWorked(inst)}</aside>` : ''}</div>`;
  }
  const has = !!BD.cur;
  $('#bd-ans-btn').disabled = !has; $('#bd-rr-btn').disabled = !has; $('#bd-back-btn').disabled = !BD.hist.length;
  $('#bd-ans-btn').setAttribute('aria-pressed', String(BD.show)); $('#bd-ans-btn').innerHTML = BD.show ? 'Hide answer <kbd>A</kbd>' : 'Show answer <kbd>A</kbd>';
  $('#bd-next-btn').disabled = !pool.length; $('#bd-tally-btn').setAttribute('aria-pressed', String(BD.tallyOn)); $('#bd-tally-btn').disabled = !has; $('#bd-slips-btn').disabled = !has;
}
function bdChecks(name, list, on){ return list.map(([v, l, n]) => `<label class="tog"><input type="checkbox" data-bd="${name}" value="${esc(v)}"${on.includes(v) ? ' checked' : ''}><span>${esc(l)}${n != null ? ` <span class="help">(${n})</span>` : ''}</span></label>`).join(''); }
function boardOpen(){
  if (BD.open) return;
  const m = bdPrefs(), topics = bdTopics();
  const kindN = k => S.bank.filter(q => !q.retired && bdKind(q.type) === k).length;
  BD.open = true; BD.prevFocus = document.activeElement; BD.show = false;
  const root = $('#board-root');
  root.innerHTML = `<div class="board" role="dialog" aria-modal="true" aria-labelledby="bd-title">
    <div class="bd-top">
      <h2 id="bd-title" class="bd-t"><span aria-hidden="true">🎲</span> Board problem</h2>
      <details class="bd-dd"><summary class="btn sm" aria-label="Units"><span id="bd-units-l"></span> ▾</summary><div class="bd-pop"><div class="flex gap-2 mb-1"><button class="btn sm" data-act="bd-all" data-k="topics">All</button><button class="btn sm" data-act="bd-none" data-k="topics">None</button></div><div class="bd-list">${bdChecks('topics', topics.map(([t, n]) => [t, t, n]), m.topics)}</div></div></details>
      <details class="bd-dd"><summary class="btn sm">Kinds and heat ▾</summary><div class="bd-pop"><div class="fld-l">Kinds of questions</div>${bdChecks('kinds', BD_KINDS.map(([k, l]) => [k, l, kindN(k)]).filter(x => x[2]), m.kinds)}<div class="fld-l mt-2">Heat level</div>${bdChecks('heat', LEVELS.map(l => [l, `${LEVEL_ICON[l]} ${LEVEL_LABEL[l]}`]).concat([['', 'No heat level']]), m.heat)}</div></details>
      <label class="flex items-center gap-1 text-[13px]">Class <select class="inp" id="bd-course" style="width:auto;padding:3px 6px;font-size:13px"><option value="">Any (no hints)</option>${COURSE_LEVELS.map(([k]) => `<option value="${k}"${m.course === k ? ' selected' : ''}>${esc((levelOf({courseLevel:k, levelSet:S.config.levelSet}) || {}).name)}</option>`).join('')}</select></label>
      <span id="bd-count" class="help"></span>
      <span class="ml-auto flex gap-1 items-center">
        <button id="bd-timer" class="bd-timer" data-act="bd-timer-stop" hidden title="Click to stop the timer"></button>
        <details class="bd-dd bd-dd-r"><summary class="btn sm" title="Countdown timer">⏱ Timer ▾</summary><div class="bd-pop">${[[30, '30 seconds'], [60, '1 minute'], [120, '2 minutes'], [180, '3 minutes'], [300, '5 minutes']].map(([sec, l]) => `<button class="btn sm" data-act="bd-timer" data-s="${sec}">${l}</button>`).join('')}</div></details>
        <button class="btn sm" data-act="bd-size" data-d="-1" aria-label="Smaller text" title="Smaller text (−)">A−</button><button class="btn sm" data-act="bd-size" data-d="1" aria-label="Larger text" title="Larger text (+)">A+</button>
        <button class="btn sm" data-act="bd-full" title="Full screen (F)">⛶ Full screen</button>
        <button class="btn sm" data-act="bd-close" title="Close (Esc)">✕ Close</button></span>
    </div>
    <div id="bd-stage" class="bd-stage" aria-live="polite"></div>
    <div class="bd-bot">
      <button class="btn" id="bd-back-btn" data-act="bd-back" title="The problem before this one (←)">← Back</button>
      <button class="btn primary bd-big" id="bd-next-btn" data-act="bd-next" title="A different random problem (N)">🎲 New problem <kbd>N</kbd></button>
      <button class="btn" id="bd-rr-btn" data-act="bd-rr" title="Same problem with new numbers (R)">↻ New numbers <kbd>R</kbd></button>
      <button class="btn" id="bd-ans-btn" data-act="bd-ans" aria-pressed="false"></button>
      <button class="btn" id="bd-tally-btn" data-act="bd-tally" aria-pressed="false" title="Count the class’s answers, no names (T)">Class tally <kbd>T</kbd></button>
      <button class="btn" id="bd-slips-btn" data-act="bd-slips" title="Print this problem as exit-ticket slips, each with its own numbers, plus a key">🖨 Exit tickets…</button>
    </div>
    <div id="bd-live" class="sr-only" aria-live="assertive"></div></div>`;
  BD.bg = ['header', 'main:not([hidden])', '#backup-banner', '#tour-nudge', '#skip-link'].flatMap(q => $$(q)); BD.bg.forEach(x => x.setAttribute('inert', ''));
  document.body.classList.add('board-on');
  if (!BD.cur && bdPool().length) bdNext(); else bdRender();
  $('#bd-next-btn').focus();
}
function boardClose(){
  if (!BD.open) return; BD.open = false; bdTimerStop();
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  $('#board-root').innerHTML = ''; BD.bg.forEach(x => x.removeAttribute('inert')); document.body.classList.remove('board-on');
  if (BD.prevFocus && BD.prevFocus.focus) BD.prevFocus.focus();
}
document.addEventListener('change', e => {
  const el = e.target; if (!BD.open || !el.closest || !el.closest('#board-root')) return;
  const m = bdPrefs();
  if (el.dataset.bd){ const k = el.dataset.bd; m[k] = $$(`#board-root [data-bd="${k}"]`).filter(c => c.checked).map(c => c.value); }
  else if (el.id === 'bd-course') m.course = el.value;
  else return;
  saveSoon(); BD.deck = []; if (BD.cur && !bdPool().some(q => q.id === BD.cur.id)){ BD.cur = null; } bdRender();
});
document.addEventListener('click', e => { if (!BD.open) return; $$('#board-root details.bd-dd[open]').forEach(d => { if (!d.contains(e.target)) d.open = false; }); });
document.addEventListener('keydown', e => {
  if (!BD.open){ const tg = e.target; if (tg && (tg.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName))) return; if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'b' && !$('#modal-root').innerHTML.trim()){ e.preventDefault(); boardOpen(); } return; }
  if ($('#modal-root').innerHTML.trim()) return;
  const t = e.target, typing = t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA');
  if (e.key === 'Escape'){ const d = $('#board-root details.bd-dd[open]'); e.preventDefault(); e.stopPropagation(); if (d){ d.open = false; $('summary', d).focus(); } else if (!document.fullscreenElement) boardClose(); return; }
  if (e.key === 'Tab'){ const f = $$('#board-root button:not([disabled]), #board-root summary, #board-root select, #board-root input').filter(x => x.offsetParent); if (f.length && e.shiftKey && t === f[0]){ e.preventDefault(); f[f.length - 1].focus(); } else if (f.length && !e.shiftKey && t === f[f.length - 1]){ e.preventDefault(); f[0].focus(); } return; }
  if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase(); if (BD.tallyOn && BD.cur && /^[1-9]$/.test(k)){ const keys = bdTallyKeys(bdInst()); const tk = keys.at(+k - 1); if (tk){ e.preventDefault(); bdTallyAdd(tk[0], e.shiftKey ? -1 : 1); } return; }
  const run = { t:() => ACT['bd-tally'](), n:bdNext, r:bdReroll, a:() => ACT['bd-ans'](), arrowleft:bdBack, f:() => ACT['bd-full'](), '+':() => ACT['bd-size']({dataset:{d:1}}), '=':() => ACT['bd-size']({dataset:{d:1}}), '-':() => ACT['bd-size']({dataset:{d:-1}}) }[k];
  if (k === ' ' && t.tagName === 'BUTTON') return;
  if (run){ e.preventDefault(); e.stopPropagation(); run(); }
}, true);
Object.assign(ACT, {
  board:() => boardOpen(),
  'bd-close':() => boardClose(),
  'bd-next':() => bdNext(),
  'bd-rr':() => bdReroll(),
  'bd-back':() => bdBack(),
  'bd-ans':() => { if (!BD.cur) return; BD.show = !BD.show; bdRender(); bdSay(BD.show ? 'Answer shown' : 'Answer hidden'); },
  'bd-size':b => { const m = bdPrefs(); m.scale = Math.round(Math.max(0.6, Math.min(2.2, m.scale + 0.15 * +b.dataset.d)) * 100) / 100; saveSoon(); bdRender(); },
  'bd-full':() => { const el = $('#board-root .board'); if (document.fullscreenElement){ document.exitFullscreen().catch(() => {}); return; } if (!el || !el.requestFullscreen){ toast('Full screen isn’t available here. Use your browser’s full-screen key (F11).', 'error'); return; } el.requestFullscreen().catch(() => toast('Full screen is blocked in this preview. Use your browser’s full-screen key (F11), or open the site directly.', 'error')); },
  'bd-all':b => { const m = bdPrefs(); m[b.dataset.k] = bdTopics().map(t => t[0]); $$('#board-root [data-bd="topics"]').forEach(c => { c.checked = true; }); saveSoon(); BD.deck = []; bdRender(); },
  'bd-none':b => { const m = bdPrefs(); m[b.dataset.k] = []; $$('#board-root [data-bd="topics"]').forEach(c => { c.checked = false; }); saveSoon(); BD.deck = []; BD.cur = null; bdRender(); },
});

/* Board: class tally (no names), timer, exit-ticket slips */
function bdTallyKeys(inst){
  if (!inst) return [];
  if (inst.type === 'multiple-choice' || inst.type === 'multi-select') return inst.options.map(o => [o.letter, o.letter, !!o.correct]);
  if (inst.type === 'true-false') return [['T', 'True', inst.answer === true], ['F', 'False', inst.answer === false]];
  return [['got', 'Got it', true], ['close', 'Close', false], ['not', 'Not yet', false]];
}
function bdTallyHTML(inst){
  const keys = bdTallyKeys(inst), n = keys.reduce((a, [k]) => a + (BD.tally[k] || 0), 0), mx = Math.max(1, ...keys.map(([k]) => BD.tally[k] || 0));
  return `<div class="bd-tally" role="group" aria-label="Class tally"><div class="bd-tally-h"><b>Class tally</b><span class="help">${n} answer${n === 1 ? '' : 's'} · tap a row to add one, ${keys.length <= 9 ? `or press 1 to ${keys.length}` : ''} (Shift takes one away)</span><button class="btn sm ghost" data-act="bd-tally-reset">Reset</button></div>${keys.map(([k, l, ok], i) => { const c = BD.tally[k] || 0, good = BD.show && ok; return `<div class="bd-trow${good ? ' ok' : ''}"><button class="bd-tadd" data-act="bd-tadd" data-k="${esc(k)}" aria-label="Add one for ${esc(l)}"><span class="bd-tl">${esc(l)}</span><span class="bd-tbar"><span style="width:${Math.round(c / mx * 100)}%"></span></span><span class="bd-tn">${c}${n ? ` <span class="help">${Math.round(c / n * 100)}%</span>` : ''}</span></button><button class="btn sm ghost" data-act="bd-tsub" data-k="${esc(k)}" aria-label="Take one away from ${esc(l)}"${c ? '' : ' disabled'}>−</button></div>`; }).join('')}</div>`;
}
function bdTallyAdd(k, d){ BD.tally[k] = Math.max(0, (BD.tally[k] || 0) + d); bdRender(); }
function bdTimerStop(){ if (BD.timer){ clearInterval(BD.timer.id); BD.timer = null; } const el = $('#bd-timer'); if (el){ el.hidden = true; el.classList.remove('done'); } }
function bdBeep(){ try { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const ctx = new C(); [0, 0.35, 0.7].forEach(t => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 880; o.connect(g); g.connect(ctx.destination); g.gain.setValueAtTime(0.0001, ctx.currentTime + t); g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.28); o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.3); }); } catch {} }
function bdTimerStart(sec){
  bdTimerStop(); const el = $('#bd-timer'); if (!el) return; const end = Date.now() + sec * 1000;
  const tick = () => { const left = Math.max(0, Math.ceil((end - Date.now()) / 1000)); el.textContent = `⏱ ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
    if (!left){ clearInterval(BD.timer.id); el.classList.add('done'); el.textContent = '⏱ Time!'; bdBeep(); bdSay('Time is up'); } };
  el.hidden = false; el.classList.remove('done'); BD.timer = {id:setInterval(tick, 250)}; tick();
}
async function bdSlipsDialog(){
  const q = BD.cur && S.bank.find(x => x.id === BD.cur.id); if (!q) return;
  const rn = Math.max(0, ...S.rosters.map(r => r.students.length));
  // board sits above modals' inert list; hide it while the dialog is open
  $('#board-root').hidden = true;
  const r = await modal({title:'Exit tickets for this problem', body:`<div class="grid gap-3"><p class="m-0">Prints “${esc(q.title)}” as quarter-page slips, four to a page. Every slip has its own numbers and a slip number, so students can’t copy, and the last page is the answer key.</p>
    <div class="grid grid-cols-2 gap-3"><label class="fld"><span class="fld-l">How many slips</span><input class="inp" type="number" id="sl-n" min="1" max="200" value="${rn || 30}"></label><label class="fld"><span class="fld-l">Answer key</span><select class="inp" id="sl-k"><option value="worked">Answers with worked steps</option><option value="answers">Final answers only</option></select></label></div>
    ${rn ? '' : '<p class="help m-0">Tip: add a class in Grading and the count fills in for you.</p>'}</div>`,
    actions:[{label:'Cancel', value:null}, {label:'Print slips', kind:'primary', run:root => ({n:Math.max(1, Math.min(200, +$('#sl-n', root).value || 30)), k:$('#sl-k', root).value})}]});
  $('#board-root').hidden = false;
  if (!r) return;
  const cfg = bdCfg(), base = bdSeed(), insts = [];
  for (let i = 0; i < r.n; i++){ const inst = instantiate(q, mulberry32((base + i * 7919) >>> 0), cfg); inst.num = i + 1; inst.boxes = []; inst.fillPage = false; insts.push(inst); }
  const slip = inst => `<div class="slip"><div class="slip-h"><b>Exit ticket</b><span>Name ____________________</span><span class="slip-n">#${inst.num}</span></div>${questionHTML(inst, cfg, 'exam')}<div class="slip-work"></div></div>`;
  let h = '';
  for (let i = 0; i < insts.length; i += 4) h += `<div class="slips">${insts.slice(i, i + 4).map(slip).join('')}</div>`;
  const strip = s => String(s).replace(/ \(±[^)]*\)/g, '');
  h += `<div class="slips-key"><h2>Exit ticket key: ${esc(q.title)}</h2><table class="ktab"><thead><tr><th class="kn">#</th><th>Answer</th></tr></thead><tbody>${insts.map(it => `<tr><td class="kn">${it.num}</td><td>${strip(keyAnswer(it))}${r.k === 'worked' && it.type === 'numerical' ? it.parts.map(p => `<div class="kdet">${esc(p.label)}) ${esc(p.raw.expr)} = ${esc(p.subst)}</div>`).join('') : ''}</td></tr>`).join('')}</tbody></table></div>`;
  const P = S.config.preview || {};
  doPrint(`<div class="paper slip-paper" style="--pf:${FONTS[P.font] || FONTS['Crimson Pro']};--ps:1;--plh:1.4;--sf:1;--acc:${ACCENTS[P.accent] || ACCENTS.cobalt}">${h}</div>`, []);
}
Object.assign(ACT, {
  'bd-tally':() => { if (!BD.cur) return; BD.tallyOn = !BD.tallyOn; bdRender(); bdSay(BD.tallyOn ? 'Class tally shown' : 'Class tally hidden'); },
  'bd-tadd':b => bdTallyAdd(b.dataset.k, 1), 'bd-tsub':b => bdTallyAdd(b.dataset.k, -1),
  'bd-tally-reset':() => { BD.tally = {}; bdRender(); },
  'bd-timer':b => { const d = b.closest('details'); if (d) d.open = false; bdTimerStart(+b.dataset.s); },
  'bd-timer-stop':() => bdTimerStop(),
  'bd-slips':() => bdSlipsDialog(),
});
