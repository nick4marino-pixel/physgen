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
const BD = {step:0, timerBig:false, picked:'', open:false, cur:null, hist:[], deck:[], deckSig:'', show:false, n:0, prevFocus:null, bg:[], tally:{}, tallyOn:false, timer:null};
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
  if (BD.bell && BD.bell.ids.length){ if (BD.cur) BD.hist.push(BD.cur); BD.cur = {id:BD.bell.ids.shift(), seed:bdSeed()}; BD.bell.i++; BD.n++; BD.show = false; BD.step = 0; BD.tally = {}; bdTimerAuto(); bdRender(); return; }
  BD.bell = null;
  const pool = bdPool(); if (!pool.length){ BD.cur = null; bdRender(); return; }
  const sig = pool.map(q => q.id).join(',');
  if (BD.deckSig !== sig || !BD.deck.length){ BD.deckSig = sig; BD.deck = shuffle(pool.map(q => q.id), Math.random); if (BD.cur && BD.deck.length > 1 && BD.deck[BD.deck.length - 1] === BD.cur.id) BD.deck.unshift(BD.deck.pop()); }
  if (BD.cur) BD.hist.push(BD.cur); if (BD.hist.length > 50) BD.hist.shift();
  BD.cur = {id:BD.deck.pop(), seed:bdSeed()}; BD.n++; BD.show = false; BD.step = 0; BD.tally = {}; bdTimerAuto(); bdRender();
}
function bdReroll(){ if (!BD.cur) return; const q = S.bank.find(x => x.id === BD.cur.id); BD.cur = {id:BD.cur.id, seed:bdSeed()}; BD.show = false; BD.step = 0; BD.tally = {}; bdTimerAuto(); bdRender(); if (q && !rrCan(q)) bdSay('This question has no numbers that change, so only the choice order is new'); }
function bdBack(){ if (!BD.hist.length) return; BD.cur = BD.hist.pop(); BD.n = Math.max(1, BD.n - 1); BD.show = false; BD.step = 0; BD.tally = {}; bdRender(); }
function bdSay(msg){ const el = $('#bd-live'); if (el){ el.textContent = ''; setTimeout(() => { el.textContent = msg; }, 30); } }
// Student-friendly worked solution, split into steps the teacher can reveal one at a time
function bdSteps(inst){
  const m = bdPrefs(), steps = [], strip = x => String(x).replace(/ \(±[^)]*\)/g, '');
  const units = {}, dec = {}; inst.vars.forEach(v => { units[v.name] = v.unit; dec[v.name] = v.d; });
  if (inst.type === 'numerical'){
    const sc = instScope(inst);
    inst.parts.forEach(p => { units['ans_' + p.label] = p.units; dec['ans_' + p.label] = p.d; });
    steps.push({t:ico('check', 18) + ' Answer', h:`<div class="bd-final-list">${inst.parts.map(p => `<div class="bd-fa">${inst.parts.length > 1 ? `<span class="bd-fl">(${esc(p.label)})</span>` : ''}<span class="bd-box">${p.display}${p.units ? ' ' + esc(p.units) : ''}</span></div>`).join('')}</div>`, ans:1, top:1});
    if (inst.explanation) steps.push({t:ico('bulb', 18) + ' The big idea', h:`<div class="bd-idea">${inst.explanation}</div>`});
    const known = inst.vars.filter(v => v.word === undefined);
    if (known.length) steps.push({t:ico('list', 18) + ' What we know', h:`<div class="bd-given">${known.map(v => `<span class="bd-chip">${symHTML(v.name)} = ${fmtNum(v.value, v.d)}${v.unit ? (v.unit === '°' ? '°' : ' ' + esc(v.unit)) : ''}</span>`).join('')}</div>`});
    const multi = inst.parts.length > 1;
    inst.parts.forEach(p => {
      const lead = multi ? `Part (${esc(p.label)}) · ` : '';
      steps.push({t:`${lead}${ico('pencil', 18)} Pick the equation`, h:`${p.promptHtml ? `<div class="bd-ask">${p.promptHtml}</div>` : ''}<div class="bd-eq">${exprHTML(p.raw.expr)}</div>`});
      steps.push({t:`${lead}${ico('hash', 18)} Plug in the numbers, with units`, h:`<div class="bd-eq">${exprHTML(p.raw.expr, sc, {units, dec})}</div>`});
      if (m.hideUnits && p.units){
        steps.push({t:`${lead}${ico('target', 18)} Result`, h:`<div class="bd-box">${p.display}</div>`, ans:1});
        steps.push({t:`${lead}${ico('ruler', 18)} Units`, h:`<div class="bd-box bd-unit">${esc(p.units)}</div>${UNIT_NAMES[p.units] ? `<div class="bd-uname">${esc(UNIT_NAMES[p.units])}</div>` : ''}`, ans:1});
      } else steps.push({t:`${lead}${ico('target', 18)} Result`, h:`<div class="bd-box">${p.display}${p.units ? ' ' + esc(p.units) : ''}</div>`, ans:1});
    });
    const ms = (inst.q.mistakes || []).filter(x => String(x.expr || '').trim());
    if (ms.length) steps.push({t:ico('alert', 18) + ' Watch out for', h:ms.map(x => { let val = NaN; try { val = Expr.evaluate(x.expr, sc); } catch {} const pp = inst.parts.find(y => y.label === (x.part || inst.parts[0].label)); return `<div class="bd-step">${esc(x.label || 'A common mistake')}${isFinite(val) ? ` gives ${fmtNum(val, pp ? pp.d : null)}${pp && pp.units ? ' ' + esc(pp.units) : ''}, not the right answer` : ''}</div>`; }).join('')});
  } else {
    steps.push({t:ico('check', 18) + ' Answer', h:`<div class="bd-box">${strip(keyAnswer(inst))}</div>`, ans:1, top:1});
    if (inst.type === 'multiple-choice' || inst.type === 'multi-select'){ const w = inst.options.filter(o => o.correct && o.why).map(o => esc(o.why)); if (w.length) steps.push({t:ico('why', 18) + ' Why', h:`<div class="bd-idea">${w.join(' ')}</div>`}); }
    if (inst.explanation) steps.push({t:ico('bulb', 18) + ' Explanation', h:`<div class="bd-idea">${inst.explanation}</div>`});
  }
  return steps;
}
function bdWorked(inst, steps){
  const shown = Math.min(steps.length, BD.step), all = shown >= steps.length;
  let h = `<div class="bd-ans-top"><span class="bd-ans-h">Answer and solution</span><span class="help">${all ? `${steps.length} step${steps.length === 1 ? '' : 's'}` : `Step ${shown} of ${steps.length}`}</span></div>`;
  const top = steps[0] && steps[0].top ? steps[0] : null, rest = top ? steps.slice(1) : steps, restShown = top ? Math.max(0, shown - 1) : shown;
  if (top && shown) h += `<div class="bd-top-ans${shown === 1 && !all ? ' now' : ''}"><div class="bd-st-t bd-nonum">${top.t}</div>${top.h}</div>`;
  if (restShown) h += `<div class="bd-ans-h bd-sol-h">How to get it</div><ol class="bd-steps">${rest.slice(0, restShown).map((x, i) => `<li class="bd-st${i === restShown - 1 && !all ? ' now' : ''}"><div class="bd-st-t">${x.t}</div>${x.h}</li>`).join('')}</ol>`;
  if (!all) h += `<div class="bd-more"><button class="btn primary" data-act="bd-step">Next step <kbd>S</kbd></button><button class="btn" data-act="bd-allsteps">Show all</button></div>`;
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
    stage.innerHTML = `<div class="bd-empty">${pool.length ? `<p><b>${pool.length}</b> question${pool.length === 1 ? '' : 's'} ready.</p><button class="btn primary bd-big" data-act="bd-next">${ico('dice', 20)} Show a problem</button><p class="help">Shortcuts: N new problem · R new numbers · S next solution step · A whole solution · P pause timer · ← back · F full screen</p>` : `<p><b>No questions match.</b> Pick a unit and kinds of questions above.</p>`}</div>`;
  } else {
    const q = inst.q, cfg = bdCfg();
    const steps = BD.show ? bdSteps(inst) : [], done = BD.show && BD.step >= steps.length;
    stage.innerHTML = `<div class="bd-grid${BD.show ? ' with-ans' : ''}"><div class="bd-prob">${bdPickHTML()}<div class="bd-meta">${BD.bell ? `${ico('bell', 14)} Bell ringer ${BD.bell.i} of ${BD.bell.n} · ` : ''}Problem ${BD.n} · ${esc(q.topic || 'General')}${q.level ? ` · <span class="lvl lvl-${esc(q.level)}">${LEVEL_ICON[q.level]} ${LEVEL_LABEL[q.level]}</span>` : ''}${q.chapters ? ` · ${esc(q.chapters)}` : ''}</div>${paperOpen(cfg, 'bd-paper', null)}${questionHTML(inst, cfg, done ? 'key' : 'exam')}</div>${BD.tallyOn ? bdTallyHTML(inst) : ''}</div>${BD.show ? `<aside class="bd-ans" aria-label="Worked solution">${bdWorked(inst, steps)}</aside>` : ''}</div>`;
  }
  const has = !!BD.cur;
  $('#bd-ans-btn').disabled = !has; $('#bd-rr-btn').disabled = !has; $('#bd-back-btn').disabled = !BD.hist.length;
  $('#bd-ans-btn').setAttribute('aria-pressed', String(BD.show)); $('#bd-ans-btn').innerHTML = BD.show ? 'Hide solution <kbd>A</kbd>' : 'Show solution <kbd>A</kbd>';
  $('#bd-step-btn').disabled = !has || (BD.show && inst && BD.step >= bdSteps(inst).length); $('#board-root .board').classList.toggle('bd-nounits', !!m.hideUnits);
  const nu = $('#bd-nounits'); if (nu) nu.checked = !!m.hideUnits;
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
      <h2 id="bd-title" class="bd-t">${ico('dice', 24)} Board problem</h2>
      <details class="bd-dd"><summary class="btn sm" aria-label="Units"><span id="bd-units-l"></span> ▾</summary><div class="bd-pop"><div class="flex gap-2 mb-1"><button class="btn sm" data-act="bd-all" data-k="topics">All</button><button class="btn sm" data-act="bd-none" data-k="topics">None</button></div><div class="bd-list">${bdChecks('topics', topics.map(([t, n]) => [t, t, n]), m.topics)}</div></div></details>
      <details class="bd-dd"><summary class="btn sm">Kinds and heat ▾</summary><div class="bd-pop"><div class="fld-l">Kinds of questions</div>${bdChecks('kinds', BD_KINDS.map(([k, l]) => [k, l, kindN(k)]).filter(x => x[2]), m.kinds)}<div class="fld-l mt-2">Heat level</div>${bdChecks('heat', LEVELS.map(l => [l, `${LEVEL_ICON[l]} ${LEVEL_LABEL[l]}`]).concat([['', 'No heat level']]), m.heat)}</div></details>
      <label class="flex items-center gap-1 text-[13px]">Class <select class="inp" id="bd-course" style="width:auto;padding:3px 6px;font-size:13px"><option value="">Any (no hints)</option>${COURSE_LEVELS.map(([k]) => `<option value="${k}"${m.course === k ? ' selected' : ''}>${esc((levelOf({courseLevel:k, levelSet:S.config.levelSet}) || {}).name)}</option>`).join('')}</select></label>
      <span id="bd-count" class="help"></span>
      <span class="ml-auto flex gap-1 items-center">
        <label class="tog text-[13px]" title="Hide the units after the answer blanks so students have to supply them"><input type="checkbox" id="bd-nounits"${m.hideUnits ? ' checked' : ''}>Hide answer units</label>
        <div id="bd-tm" class="bd-tm" hidden></div>
        <details class="bd-dd bd-dd-r"><summary class="btn sm" title="Countdown timer">⏱ Timer ▾</summary><div class="bd-pop bd-tpop">${bdTimerMenuHTML()}</div></details>
        <button class="btn sm" data-act="bd-size" data-d="-1" aria-label="Smaller text" title="Smaller text (−)">A−</button><button class="btn sm" data-act="bd-size" data-d="1" aria-label="Larger text" title="Larger text (+)">A+</button>
        <button class="btn sm" data-act="bd-full" title="Full screen (F)">${ico('expand', 15)} Full screen</button>
        <button class="btn sm" data-act="bd-close" title="Close (Esc)">✕ Close</button></span>
    </div>
    <div id="bd-stage" class="bd-stage" aria-live="polite" tabindex="0" aria-label="Problem"></div>
    <div class="bd-bot">
      <button class="btn" id="bd-back-btn" data-act="bd-back" title="The problem before this one (←)">← Back</button>
      <button class="btn primary bd-big" id="bd-next-btn" data-act="bd-next" title="A different random problem (N)">${ico('dice', 18)} New problem <kbd>N</kbd></button>
      <button class="btn" id="bd-rr-btn" data-act="bd-rr" title="Same problem with new numbers (R)">↻ New numbers <kbd>R</kbd></button>
      <button class="btn" id="bd-step-btn" data-act="bd-step" title="Reveal the solution one step at a time (S)">Next step <kbd>S</kbd></button>
      <button class="btn" id="bd-ans-btn" data-act="bd-ans" aria-pressed="false"></button>
      ${S.rosters.some(r => r.students.length) ? '<button class="btn" data-act="bd-pick" title="Pick a random student to answer (no repeats until everyone has had a turn)">' + ico('target', 16) + ' Pick a student</button>' : ''}
      <button class="btn" id="bd-tally-btn" data-act="bd-tally" aria-pressed="false" title="Count the class’s answers, no names (T)">Class tally <kbd>T</kbd></button>
      <button class="btn" data-act="bell" title="Three quick review problems, picked from what your classes missed">${ico('bell', 16)} Bell ringer…</button>
      <button class="btn" id="bd-slips-btn" data-act="bd-slips" title="Print this problem as exit-ticket slips, each with its own numbers, plus a key">${ico('printer', 16)} Exit tickets…</button>
    </div>
    <div id="bd-live" class="sr-only" aria-live="assertive"></div></div>`;
  BD.bg = ['header', 'main:not([hidden])', '#backup-banner', '#tour-nudge', '#skip-link'].flatMap(q => $$(q)); BD.bg.forEach(x => x.setAttribute('inert', ''));
  document.body.classList.add('board-on');
  if (!BD.cur && bdPool().length) bdNext(); else bdRender();
  $('#bd-next-btn').focus();
}
function boardClose(){
  if (!BD.open) return; BD.open = false; bdTimerStop(true);
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  $('#board-root').innerHTML = ''; BD.bg.forEach(x => x.removeAttribute('inert')); document.body.classList.remove('board-on');
  if (BD.prevFocus && BD.prevFocus.focus) BD.prevFocus.focus();
}
document.addEventListener('change', e => {
  const el = e.target; if (!BD.open || !el.closest || !el.closest('#board-root')) return;
  const m = bdPrefs();
  if (el.dataset.bd){ const k = el.dataset.bd; m[k] = $$(`#board-root [data-bd="${k}"]`).filter(c => c.checked).map(c => c.value); }
  else if (el.id === 'bd-course') m.course = el.value;
  else if (el.id === 'bd-nounits'){ m.hideUnits = el.checked; saveSoon(); bdRender(); return; }
  else if (el.dataset.bdt){ m[el.dataset.bdt] = el.type === 'checkbox' ? el.checked : el.value; saveSoon(); return; }
  else if (el.id === 'bd-pick-class'){ m.pickClass = el.value; BD.pickLeft = null; saveSoon(); return; }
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
  const run = { s:() => ACT['bd-step'](), p:() => bdTimerToggle(), t:() => ACT['bd-tally'](), n:bdNext, r:bdReroll, a:() => ACT['bd-ans'](), arrowleft:bdBack, f:() => ACT['bd-full'](), '+':() => ACT['bd-size']({dataset:{d:1}}), '=':() => ACT['bd-size']({dataset:{d:1}}), '-':() => ACT['bd-size']({dataset:{d:-1}}) }[k];
  if (k === ' ' && t.tagName === 'BUTTON') return;
  if (run){ e.preventDefault(); e.stopPropagation(); run(); }
}, true);
Object.assign(ACT, {
  board:() => boardOpen(),
  'bd-close':() => boardClose(),
  'bd-next':() => bdNext(),
  'bd-rr':() => bdReroll(),
  'bd-back':() => bdBack(),
  'bd-ans':() => { if (!BD.cur) return; BD.show = !BD.show; BD.step = BD.show ? 99 : 0; bdRender(); bdSay(BD.show ? 'Solution shown' : 'Solution hidden'); },
  'bd-step':() => { if (!BD.cur) return; if (!BD.show){ BD.show = true; BD.step = 1; } else BD.step++; bdRender(); const n = $('#board-root .bd-st.now, #board-root .bd-st:last-child'); if (n) n.scrollIntoView({block:'nearest'}); bdSay('Next step shown'); },
  'bd-allsteps':() => { BD.step = 99; bdRender(); },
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
// Timer: countdown or stopwatch, pause / resume / restart / +30 s, big display, buzzer
const BD_SOUNDS = [['buzzer', 'Buzzer'], ['chime', 'Chime'], ['beeps', 'Beeps'], ['horn', 'Air horn'], ['off', 'No sound']];
function bdTimerMenuHTML(){
  const m = bdPrefs();
  return `<div class="fld-l">Count down</div><div class="bd-tgrid">${[[30, '0:30'], [60, '1:00'], [90, '1:30'], [120, '2:00'], [180, '3:00'], [300, '5:00'], [600, '10:00'], [900, '15:00']].map(([sec, l]) => `<button class="btn sm" data-act="bd-timer" data-s="${sec}">${l}</button>`).join('')}</div>
    <div class="flex gap-1 items-center"><input class="inp" id="bd-tcustom" placeholder="m:ss" aria-label="Custom time, minutes and seconds" style="width:5.5em;padding:3px 6px"><button class="btn sm" data-act="bd-timer-custom">Start</button><button class="btn sm" data-act="bd-timer" data-s="0" title="Counts up from 0:00">Stopwatch</button></div>
    <div class="fld-l mt-1">When time is up</div>
    <div class="flex gap-1 items-center"><select class="inp" data-bdt="sound" aria-label="Sound" style="width:auto;padding:3px 6px">${BD_SOUNDS.map(([k, l]) => `<option value="${k}"${(m.sound || 'buzzer') === k ? ' selected' : ''}>${l}</option>`).join('')}</select><button class="btn sm" data-act="bd-sound-test">▶ Test</button></div>
    <label class="tog"><input type="checkbox" data-bdt="warn"${m.warn !== false ? ' checked' : ''}>Soft tick in the last 5 seconds</label>
    <label class="tog"><input type="checkbox" data-bdt="timerAuto"${m.timerAuto ? ' checked' : ''}>Restart the timer on each new problem</label>`;
}
function bdAudio(){ try { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; if (!BD.actx) BD.actx = new C(); if (BD.actx.state === 'suspended') BD.actx.resume(); return BD.actx; } catch { return null; } }
function bdTone(ctx, {f = 440, type = 'sine', t = 0, dur = 0.3, vol = 0.25, f2}){
  const o = ctx.createOscillator(), g = ctx.createGain(), at = ctx.currentTime + t;
  o.type = type; o.frequency.setValueAtTime(f, at); if (f2) o.frequency.linearRampToValueAtTime(f2, at + dur);
  o.connect(g); g.connect(ctx.destination);
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + 0.02); g.gain.setValueAtTime(vol, at + Math.max(0.03, dur - 0.08)); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.start(at); o.stop(at + dur + 0.05);
}
function bdBeep(kind){
  const ctx = bdAudio(); if (!ctx) return; kind = kind || bdPrefs().sound || 'buzzer';
  if (kind === 'off') return;
  if (kind === 'buzzer'){ [0, 0.9].forEach(t => { bdTone(ctx, {f:140, type:'sawtooth', t, dur:0.75, vol:0.22}); bdTone(ctx, {f:147, type:'square', t, dur:0.75, vol:0.12}); }); }
  else if (kind === 'chime'){ [[659, 0], [880, 0.22], [1319, 0.44]].forEach(([f, t]) => bdTone(ctx, {f, t, dur:0.9, vol:0.22})); }
  else if (kind === 'horn'){ [0, 0.55].forEach(t => { bdTone(ctx, {f:415, type:'sawtooth', t, dur:0.45, vol:0.18}); bdTone(ctx, {f:523, type:'sawtooth', t, dur:0.45, vol:0.14}); }); }
  else if (kind === 'tick'){ bdTone(ctx, {f:1200, t:0, dur:0.06, vol:0.08}); }
  else [0, 0.35, 0.7].forEach(t => bdTone(ctx, {f:880, t, dur:0.28}));
}
const bdFmt = s => { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
function bdTimerElapsed(){ const T = BD.timer; return T ? T.acc + (T.running ? (Date.now() - T.since) / 1000 : 0) : 0; }
function bdTimerUI(){
  const box = $('#bd-tm'), T = BD.timer; if (!box) return;
  if (!T){ box.hidden = true; box.innerHTML = ''; box.classList.remove('big', 'done'); return; }
  const el = bdTimerElapsed(), up = !T.total, left = T.total - el, over = !up && left <= 0;
  const txt = up ? bdFmt(el) : over ? 'Time!' : bdFmt(Math.ceil(left - 1e-6));
  const sub = over ? `+${bdFmt(-left)}` : T.running ? '' : 'Paused';
  box.hidden = false; box.classList.toggle('done', over); box.classList.toggle('paused', !T.running && !over); box.classList.toggle('big', !!BD.timerBig);
  const pct = up ? 0 : Math.max(0, Math.min(1, left / T.total));
  if (!box.firstChild || box.dataset.big !== String(!!BD.timerBig)){
    box.dataset.big = String(!!BD.timerBig);
    box.innerHTML = `<button class="bd-tm-d" data-act="bd-timer-toggle" title="Pause or resume (P)" aria-live="off"><span class="bd-tm-n"></span><span class="bd-tm-s"></span></button><span class="bd-tm-bar"><span></span></span>
      <span class="bd-tm-c"><button class="btn sm" data-act="bd-timer-toggle" title="Pause or resume (P)"></button><button class="btn sm" data-act="bd-timer-restart" title="Start over">↺</button>${up ? '' : '<button class="btn sm" data-act="bd-timer-add" data-s="30" title="Add 30 seconds">+30s</button>'}<button class="btn sm" data-act="bd-timer-big" title="${BD.timerBig ? 'Make the timer small' : 'Make the timer big'}">${BD.timerBig ? '⤡' : '⤢'}</button><button class="btn sm" data-act="bd-timer-stop" title="Close the timer" aria-label="Close the timer">✕</button></span>`;
  }
  $('.bd-tm-n', box).textContent = txt; $('.bd-tm-s', box).textContent = sub;
  $('.bd-tm-bar>span', box).style.width = `${pct * 100}%`;
  $$('.bd-tm-c [data-act="bd-timer-toggle"]', box).forEach(b => { b.textContent = T.running ? '⏸' : '▶'; b.setAttribute('aria-label', T.running ? 'Pause' : 'Resume'); });
}
// Drag the big timer anywhere on the screen
function bdTimerPlace(){ const box = $('#bd-tm'); if (!box) return; const P = BD.timerPos; if (BD.timerBig && P){ box.style.left = P.x + 'px'; box.style.top = P.y + 'px'; box.style.right = 'auto'; } else { box.style.left = box.style.top = box.style.right = ''; } }
document.addEventListener('pointerdown', e => {
  const box = e.target.closest && e.target.closest('#bd-tm.big'); if (!box || e.target.closest('.bd-tm-c')) return;
  const r = box.getBoundingClientRect(), ox = e.clientX - r.left, oy = e.clientY - r.top, sx = e.clientX, sy = e.clientY; let moved = false;
  const mv = ev => { if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 6) return; moved = true; box.classList.add('dragging');
    BD.timerPos = {x:Math.max(0, Math.min(innerWidth - r.width, ev.clientX - ox)), y:Math.max(0, Math.min(innerHeight - 60, ev.clientY - oy))}; bdTimerPlace(); };
  const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); box.classList.remove('dragging'); if (moved){ const kill = ev => { ev.stopPropagation(); ev.preventDefault(); }; box.addEventListener('click', kill, {capture:true, once:true}); setTimeout(() => box.removeEventListener('click', kill, true), 50); } };
  addEventListener('pointermove', mv); addEventListener('pointerup', up);
});
function bdTimerTick(){
  const T = BD.timer; if (!T) return;
  if (T.total && T.running){
    const left = T.total - bdTimerElapsed();
    if (left <= 0 && !T.rang){ T.rang = true; bdBeep(); bdSay('Time is up'); }
    else if (left > 0 && left <= 5 && bdPrefs().warn !== false){ const s = Math.ceil(left); if (T.lastTick !== s){ T.lastTick = s; bdBeep('tick'); } }
  }
  bdTimerUI();
}
function bdTimerStop(keep){ if (BD.timer) clearInterval(BD.timer.id); BD.timer = null; bdTimerUI(); }
function bdTimerStart(sec){
  if (BD.timer) clearInterval(BD.timer.id);
  bdAudio(); bdPrefs().lastTimer = sec; saveSoon();
  BD.timer = {total:sec, acc:0, since:Date.now(), running:true, rang:false, id:setInterval(bdTimerTick, 200)};
  bdTimerUI(); bdSay(sec ? `Timer started, ${bdFmt(sec)}` : 'Stopwatch started');
}
function bdTimerToggle(){ const T = BD.timer; if (!T) return; if (T.running){ T.acc = bdTimerElapsed(); T.running = false; bdSay('Timer paused'); } else { T.since = Date.now(); T.running = true; bdAudio(); bdSay('Timer running'); } bdTimerUI(); }
function bdTimerAuto(){ const m = bdPrefs(); if (m.timerAuto && m.lastTimer != null && BD.open) bdTimerStart(+m.lastTimer); }
// Random student picker: no repeats until everyone has had a turn
function bdPickHTML(){
  if (!BD.picked) return '';
  return `<div class="bd-pick" role="status"><span class="help">Up next</span><b>${esc(BD.picked)}</b><span class="flex gap-1"><button class="btn sm" data-act="bd-pick">Pick again</button>${S.rosters.filter(r => r.students.length).length > 1 ? '<button class="btn sm ghost" data-act="bd-pick-class">Other class</button>' : ''}<button class="btn sm ghost" data-act="bd-pick-hide">Hide</button></span></div>`;
}
async function bdPick(){
  const m = bdPrefs(), cls = S.rosters.filter(r => r.students.length); if (!cls.length) return;
  let ro = cls.find(r => r.id === m.pickClass);
  if (!ro){
    if (cls.length === 1) ro = cls[0];
    else { $('#board-root').hidden = true;
      const id = await modal({title:'Pick from which class?', body:'<p class="m-0">Names come from your classes in Grading. Nobody is picked twice until everyone has had a turn.</p>', actions:[{label:'Cancel', value:null}].concat(cls.map(r => ({label:`${r.name} (${r.students.length})`, value:r.id, kind:'primary'})))});
      $('#board-root').hidden = false; if (!id) return; ro = cls.find(r => r.id === id); m.pickClass = ro.id; saveSoon(); }
  }
  if (!BD.pickLeft || BD.pickFor !== ro.id || !BD.pickLeft.length){ BD.pickLeft = shuffle(ro.students.slice(), Math.random); BD.pickFor = ro.id; }
  BD.picked = BD.pickLeft.pop(); bdRender(); bdSay(`Up next: ${BD.picked}`);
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
  'bd-timer-custom':b => { const v = String($('#bd-tcustom').value || '').trim(), mm = /^(\d+)(?::(\d{1,2}))?$/.exec(v); if (!mm){ toast('Type a time like 2:30 or 4', 'error'); return; } const sec = mm[2] != null ? +mm[1] * 60 + +mm[2] : +mm[1] * 60; if (!sec){ toast('Pick a time above 0', 'error'); return; } const d = b.closest('details'); if (d) d.open = false; bdTimerStart(Math.min(sec, 5999)); },
  'bd-timer-stop':() => bdTimerStop(),
  'bd-timer-toggle':() => bdTimerToggle(),
  'bd-timer-restart':() => { if (BD.timer) bdTimerStart(BD.timer.total); },
  'bd-timer-add':b => { const T = BD.timer; if (!T || !T.total) return; T.total += +b.dataset.s || 30; if (T.total - bdTimerElapsed() > 0) T.rang = false; bdTimerUI(); },
  'bd-timer-big':() => { BD.timerBig = !BD.timerBig; bdTimerUI(); bdTimerPlace(); },
  'bd-sound-test':b => { const sel = b.parentElement.querySelector('select'); bdBeep(sel ? sel.value : null); },
  'bd-pick':() => bdPick(),
  'bd-pick-class':() => { bdPrefs().pickClass = ''; BD.pickLeft = null; bdPick(); },
  'bd-pick-hide':() => { BD.picked = ''; bdRender(); },
  'bd-slips':() => bdSlipsDialog(),
});
