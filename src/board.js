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
  return menuHTML('New numbers', items, false, {right:true, sm:true, tip:'New numbers', html:'<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline;vertical-align:-2px"><path d="M20 12a8 8 0 1 1-2.34-5.66"/><path d="M20 4v5h-5"/></svg>'});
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

/* ---------- Board problem: a random or chosen problem with new numbers, for the whole class ---------- */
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
function bdTopics(){ const c = {}; S.bank.forEach(q => { if (q.retired || qTest(q)) return; const t = q.topic || 'General'; c[t] = (c[t] || 0) + 1; }); return Object.entries(c).sort((a, b) => unitSort(a[0], b[0])); }
const bdLevel = () => levelOf({courseLevel:bdPrefs().course, levelSet:S.config.levelSet});
function bdPool(){
  const m = bdPrefs(), T = new Set(m.topics), K = new Set(m.kinds), H = new Set(m.heat), L = bdLevel();
  return S.bank.filter(q => !q.retired && qPrac(q) && T.has(q.topic || 'General') && K.has(bdKind(q.type)) && H.has(heatOf(q)) && levelHas(q.courseLevels, L));
}
function bdCfg(){ const L = bdPrefs().course; return {g:S.config.g, courseLevel:L, levelSet:S.config.levelSet, boxes:[], vis:{}, layout:{}, preview:Object.assign({}, S.config.preview || {}, {scale:100, contrast:false})}; }
function bdInst(){
  const q = S.bank.find(x => x.id === BD.cur.id); if (!q) return null;
  const inst = instantiate(q, mulberry32(BD.cur.seed), bdCfg()); inst.num = BD.n; inst.boxes = []; inst.partBoxes = null; inst.fillPage = false; inst.blank = null; return inst;
}
const bdSeed = () => (Math.random() * 4294967296) >>> 0;
function bdNext(){ if (typeof wbNewProblem === 'function') wbNewProblem();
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
// Choose the board problem: search the bank by unit, topic or words, preview it, and put that one up (N goes back to random)
function bdGo(id){ if (typeof wbNewProblem === 'function') wbNewProblem(); BD.bell = null; if (BD.cur) BD.hist.push(BD.cur); if (BD.hist.length > 50) BD.hist.shift();
  BD.deck = BD.deck.filter(x => x !== id); BD.cur = {id, seed:bdSeed(), chosen:true}; BD.n++; BD.show = false; BD.step = 0; BD.tally = {}; bdTimerAuto(); bdRender(); }
async function bdChoose(){
  if (!BD.open) return;
  const L = bdLevel(), all = S.bank.filter(q => !q.retired && qPrac(q) && levelHas(q.courseLevels, L)), m = bdPrefs();
  if (!all.length){ toast('Your bank has no practice questions for this class yet', 'error'); return; }
  const units = unitsOf(all), cu = BD.cur && S.bank.find(x => x.id === BD.cur.id);
  const u0 = cu ? (cu.topic || 'General') : m.topics.length === 1 ? m.topics[0] : '';
  const TXT = new Map(), txt = q => { if (!TXT.has(q.id)) TXT.set(q.id, `${q.title || ''} ${q.topic || ''} ${String(q.stem || '').replace(/<[^>]+>/g, ' ')} ${q.chapters || ''} ${qTopics(q).join(' ')}`.toLowerCase()); return TXT.get(q.id); };
  const LIM = 80;
  let pick = null;
  const r = await modal({title:'Choose the board problem', wide:true,
    body:`<div class="grid gap-2"><div class="bdc-f">${F('Search', `<input class="inp" id="bdc-q" type="search" placeholder="Words from the problem, like incline or tension" autocomplete="off" autofocus>`)}${F('Unit', `<select class="inp" id="bdc-u"><option value="">All units</option>${units.map(u => `<option${u === u0 ? ' selected' : ''}>${esc(u)}</option>`).join('')}</select>`)}${F('Topic', `<select class="inp" id="bdc-t"></select>`)}${F('Kind', `<select class="inp" id="bdc-k"><option value="">Any kind</option>${BD_KINDS.map(([k, l]) => `<option value="${k}">${esc(l)}</option>`).join('')}</select>`)}</div>
      <p class="help m-0" id="bdc-n" aria-live="polite"></p><div id="bdc-list" class="bdc-list" role="radiogroup" aria-label="Problems"></div></div>`,
    actions:[{label:'Cancel', value:null}, {label:'Put on the board', kind:'primary', run:() => { if (!pick){ toast('Click a problem first', 'error'); return false; } return pick; }}],
    onOpen:root => {
      const list = $('#bdc-list', root), tSel = $('#bdc-t', root), uSel = $('#bdc-u', root);
      const topics = () => { const u = uSel.value, pool = all.filter(q => !u || (q.topic || 'General') === u), ts = [...new Set(pool.flatMap(q => qTopics(q)))]; if (u) ts.sort((a, b) => topicRank(u, a) - topicRank(u, b) || a.localeCompare(b)); else ts.sort((a, b) => a.localeCompare(b)); const keep = tSel.value; tSel.innerHTML = `<option value="">All topics</option>${ts.map(t => `<option${t === keep ? ' selected' : ''}>${esc(t)}</option>`).join('')}`; tSel.disabled = !ts.length; };
      const kindL = q => bdKind(q.type) === 'other' ? (TYPE_LABEL[q.type] || q.type) : BD_KINDS.find(k => k[0] === q.type)[1];
      const meta = q => `${esc(q.topic || 'General')}${qTopics(q).length ? ` · ${esc(qTopics(q).join(', '))}` : ''} · ${esc(kindL(q))}`;
      const row = q => { const t = qStemLine(q); return `<label class="pp-row"><input type="radio" name="bdc-pick" value="${esc(q.id)}"${pick === q.id ? ' checked' : ''}><span class="pp-rt"><b>${esc(q.title || 'Untitled')}</b>${t ? `<span class="pp-stem">${esc(t)}</span>` : ''}<span class="help">${meta(q)}</span></span><span class="pp-tags">${lvlChip(heatOf(q))}</span></label>`; };
      const draw = () => {
        const u = uSel.value, t = tSel.value, k = $('#bdc-k', root).value, words = ($('#bdc-q', root).value || '').toLowerCase().split(/\s+/).filter(Boolean);
        const hit = all.filter(q => (!u || (q.topic || 'General') === u) && (!t || qTopics(q).includes(t)) && (!k || bdKind(q.type) === k) && words.every(w => txt(q).includes(w)));
        const elsewhere = u && words.length ? all.filter(q => (q.topic || 'General') !== u && (!k || bdKind(q.type) === k) && words.every(w => txt(q).includes(w))).length : 0;
        list.innerHTML = (hit.length ? hit.slice(0, LIM).map(row).join('') : `<p class="help m-0">No problems in ${u ? esc(u) : 'your bank'} match.${elsewhere ? '' : ' Try fewer words.'}</p>`)
          + (elsewhere ? `<p class="m-0 mt-1"><button type="button" class="btn sm" data-bdc-all>Search all units (${elsewhere} more match)</button></p>` : '');
        $('#bdc-n', root).textContent = `${hit.length} problem${hit.length === 1 ? '' : 's'}${hit.length > LIM ? `, showing the first ${LIM}. Search or pick a topic to narrow it.` : ''}`;
        if (api) api.refresh();
      };
      let api = null;
      topics(); draw();
      api = qpvAttach(root, list, {hint:'Click a problem to see it here. The board gives it new numbers.', first:BD.cur && list.querySelector(`input[value="${CSS.escape(BD.cur.id)}"]`) ? BD.cur.id : null});
      if (api && api.cur){ pick = api.cur; const c = list.querySelector(`input[value="${CSS.escape(pick)}"]`); if (c) c.checked = true; }
      list.addEventListener('click', e => { if (e.target.closest('[data-bdc-all]')){ uSel.value = ''; topics(); draw(); $('#bdc-q', root).focus(); } });
      list.addEventListener('change', e => { if (e.target.name === 'bdc-pick') pick = e.target.value; });
      list.addEventListener('dblclick', e => { const lb = e.target.closest('.pp-row'); if (lb){ const c = $('input', lb); pick = c.value; $('.mact .btn.primary', root).click(); } });
      uSel.addEventListener('change', () => { topics(); draw(); }); tSel.addEventListener('change', draw); $('#bdc-k', root).addEventListener('change', draw);
      let tm = 0; $('#bdc-q', root).addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(draw, 120); });
      $('#bdc-q', root).addEventListener('keydown', e => { if (e.key === 'Enter'){ e.preventDefault(); const c = list.querySelector('input[name=bdc-pick]'); if (c){ c.checked = true; c.dispatchEvent(new Event('change', {bubbles:true})); c.focus(); } } });
    }});
  if (r && BD.open && S.bank.some(q => q.id === r)){ bdGo(r); bdSay('Chosen problem is on the board'); }
}
function bdSay(msg){ const el = $('#bd-live'); if (el){ el.textContent = ''; setTimeout(() => { el.textContent = msg; }, 30); } }
// Student-friendly worked solution, split into steps the teacher can reveal one at a time: the same walkthrough
// students get on their practice pages (what we find, what we know, the idea, the equation, numbers, check), answer last
function bdSteps(inst){
  const m = bdPrefs(), steps = [], T = stTeach(inst, {noUnits:m.hideUnits, topic:inst.q && inst.q.topic}), multi = T.length > 1;
  let sc = null; try { sc = instScope(inst); } catch {}
  const ms = inst.type === 'numerical' ? (inst.q.mistakes || []).filter(x => String(x.expr || '').trim()) : [];
  T.forEach((P, k) => {
    const lead = multi ? `Part (${esc(P.label)}) · ` : '', p = P.p;
    P.steps.forEach((x, j) => steps.push({t:lead + x.h, h:`${j === 0 && P.askHtml ? `<div class="bd-ask">${P.askHtml}</div>` : ''}<div class="bd-tb">${x.b}</div>`}));
    // common mistakes for this part, before its answer
    const mine = p ? ms.filter(x => (x.part || (inst.allParts || inst.parts)[0].label0 || inst.parts[0].label) === (p.label0 || p.label)) : [];
    if (mine.length) steps.push({t:lead + ico('alert', 18) + ' Watch out for', h:mine.map(x => { let val = NaN; try { val = Expr.evaluate(x.expr, sc); } catch {} return `<div class="bd-step">${esc(x.label || 'A common mistake')}${isFinite(val) ? ` gives ${fmtNum(val, p.d)}${p.units ? ' ' + esc(p.units) : ''}, not the right answer` : ''}</div>`; }).join('')});
    steps.push({t:lead + ico('target', 18) + ' Answer', h:`<div class="bd-box">${P.ans}</div>`, ans:1});
    if (p && p.kind === 'calc' && m.hideUnits && p.units) steps.push({t:`${lead}${ico('ruler', 18)} Units`, h:`<div class="bd-box bd-unit">${texWrap(texUnit(p.units))}</div>${UNIT_NAMES[p.units] ? `<div class="bd-uname">${esc(UNIT_NAMES[p.units])}</div>` : ''}`, ans:1});
  });
  return steps;
}
function bdWorked(inst, steps){
  const shown = Math.min(steps.length, BD.step), all = shown >= steps.length;
  let h = `<div class="bd-ans-top"><span class="bd-ans-h">Solution, step by step</span><span class="help">${all ? `${steps.length} step${steps.length === 1 ? '' : 's'}` : `Step ${shown} of ${steps.length}`}</span></div>`;
  const top = steps[0] && steps[0].top ? steps[0] : null, rest = top ? steps.slice(1) : steps, restShown = top ? Math.max(0, shown - 1) : shown;
  if (top && shown) h += `<div class="bd-top-ans${shown === 1 && !all ? ' now' : ''}"><div class="bd-st-t bd-nonum">${top.t}</div>${top.h}</div>`;
  if (restShown) h += `${top ? '<div class="bd-ans-h bd-sol-h">How to get it</div>' : ''}<ol class="bd-steps">${rest.slice(0, restShown).map((x, i) => `<li class="bd-st${i === restShown - 1 && !all ? ' now' : ''}"><div class="bd-st-t">${x.t}</div>${x.h}</li>`).join('')}</ol>`;
  if (!all) h += `<div class="bd-more"><button class="btn primary" data-act="bd-step">Next step <kbd>S</kbd></button><button class="btn" data-act="bd-allsteps">Show all</button></div>`;
  return h;
}
// The problem's text grows or shrinks to fill the space without scrolling; A- and A+ nudge it from there
function bdFit(){
  const root = $('#board-root'), stage = $('#bd-stage'); if (!BD.open || !root || !stage) return;
  const m = bdPrefs(), user = +m.scale || 1, fb = $('#bd-fit-btn'); if (fb) fb.hidden = Math.abs(user - 1) < 0.01;
  if (!BD.cur){ root.style.setProperty('--bds', user); return; }
  const prob = stage.querySelector('.bd-prob'), cs = getComputedStyle(stage), padV = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
  const fits = s => { root.style.setProperty('--bds', s); if (BD.show && prob) return prob.offsetHeight <= stage.clientHeight - padV + 1 && stage.scrollWidth <= stage.clientWidth + 1; return stage.scrollHeight <= stage.clientHeight + 1 && stage.scrollWidth <= stage.clientWidth + 1; };
  let lo = 0.85, hi = 2.1;
  if (fits(hi)) lo = hi; else if (fits(lo)) for (let i = 0; i < 7; i++){ const mid = (lo + hi) / 2; if (fits(mid)) lo = mid; else hi = mid; }
  root.style.setProperty('--bds', (lo * user).toFixed(3));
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
    stage.innerHTML = `<div class="bd-empty">${pool.length ? `<p><b>${pool.length}</b> question${pool.length === 1 ? '' : 's'} ready.</p><button class="btn primary bd-big" data-act="bd-next">${ico('dice', 20)} Show a problem</button><button class="btn" data-act="bd-choose">${ico('list', 18)} Choose a problem…</button><p class="help">Shortcuts: N random problem · C choose a problem · R new numbers · S next solution step · A whole solution · P pause timer · ← back · F full screen</p>` : `<p><b>No questions match.</b> Pick a unit and kinds of questions above, or choose one problem.</p><button class="btn" data-act="bd-choose">${ico('list', 18)} Choose a problem…</button>`}</div>`;
  } else {
    const q = inst.q, cfg = bdCfg();
    const steps = BD.show ? bdSteps(inst) : [], done = BD.show && BD.step >= steps.length;
    stage.innerHTML = `<div class="bd-grid${BD.show ? ' with-ans' : ''}"><div class="bd-prob">${bdPickHTML()}<div class="bd-meta">${BD.bell ? `${ico('bell', 14)} Bell ringer ${BD.bell.i} of ${BD.bell.n} · ` : ''}Problem ${BD.n}${BD.cur.chosen ? ' (chosen)' : ''} · ${esc(q.topic || 'General')}${LEVEL_ICON[heatOf(q)] ? ` · <span class="lvl lvl-${heatOf(q)}">${LEVEL_ICON[heatOf(q)]} ${LEVEL_LABEL[heatOf(q)]}</span>` : ''}${q.chapters ? ` · ${esc(q.chapters)}` : ''}</div>${paperOpen(cfg, 'bd-paper', null)}${questionHTML(inst, cfg, done ? 'key' : 'exam')}</div>${BD.tallyOn ? bdTallyHTML(inst) : ''}</div>${BD.show ? `<aside class="bd-ans" aria-label="Worked solution">${bdWorked(inst, steps)}</aside>` : ''}</div>`;
  }
  const has = !!BD.cur;
  $('#bd-ans-btn').disabled = !has; $('#bd-rr-btn').disabled = !has; $('#bd-back-btn').disabled = !BD.hist.length;
  $('#bd-ans-btn').setAttribute('aria-pressed', String(BD.show)); $('#bd-ans-btn').innerHTML = BD.show ? 'Hide solution <kbd>A</kbd>' : 'Show solution <kbd>A</kbd>';
  $('#bd-step-btn').disabled = !has || (BD.show && inst && BD.step >= bdSteps(inst).length); $('#board-root .board').classList.toggle('bd-nounits', !!m.hideUnits);
  const nu = $('#bd-nounits'); if (nu) nu.checked = !!m.hideUnits;
  $('#bd-next-btn').disabled = !pool.length; $('#bd-tally-btn').setAttribute('aria-pressed', String(BD.tallyOn)); $('#bd-tally-btn').disabled = !has; $('#bd-slips-btn').disabled = !has;
  bdFit();
}
function bdChecks(name, list, on){ return list.map(([v, l, n, h]) => `<label class="tog"><input type="checkbox" data-bd="${name}" value="${esc(v)}"${on.includes(v) ? ' checked' : ''}><span>${h || esc(l)}${n != null ? ` <span class="help">(${n})</span>` : ''}</span></label>`).join(''); }
function boardOpen(){
  if (BD.open) return;
  const m = bdPrefs(), topics = bdTopics();
  const kindN = k => S.bank.filter(q => !q.retired && qPrac(q) && bdKind(q.type) === k).length, heatN = l => S.bank.filter(q => !q.retired && qPrac(q) && heatOf(q) === l).length;
  BD.open = true; BD.prevFocus = document.activeElement; BD.show = false;
  const root = $('#board-root');
  root.innerHTML = `<div class="board" role="dialog" aria-modal="true" aria-labelledby="bd-title">
    <div class="bd-top">
      <h2 id="bd-title" class="bd-t">${ico('dice', 24)} Board problem</h2>
      <details class="bd-dd"><summary class="btn sm" aria-label="Units"><span id="bd-units-l"></span> <span class="caret" aria-hidden="true"></span></summary><div class="bd-pop"><div class="flex gap-2 mb-1"><button class="btn sm" data-act="bd-all" data-k="topics">All</button><button class="btn sm" data-act="bd-none" data-k="topics">None</button></div><div class="bd-list">${bdChecks('topics', topics.map(([t, n]) => [t, t, n]), m.topics)}</div></div></details>
      <details class="bd-dd"><summary class="btn sm">Kinds, heat, units <span class="caret" aria-hidden="true"></span></summary><div class="bd-pop"><div class="fld-l">Kinds of questions</div>${bdChecks('kinds', BD_KINDS.map(([k, l]) => [k, l, kindN(k)]).filter(x => x[2]), m.kinds)}<div class="fld-l mt-2">Heat level</div>${bdChecks('heat', LEVELS.map(l => [l, LEVEL_LABEL[l], heatN(l), `<span class="lvl lvl-${l}">${LEVEL_ICON[l]} ${LEVEL_LABEL[l]}</span>`]).concat([['', 'No heat level', heatN('')]]), m.heat)}<div class="fld-l mt-2">Answers</div><label class="tog" title="Hide the units after the answer blanks so students have to supply them"><input type="checkbox" id="bd-nounits"${m.hideUnits ? ' checked' : ''}><span>Students supply the units</span></label></div></details>
      <label class="flex items-center gap-1 text-[13px]">Class <select class="inp" id="bd-course" style="width:auto;padding:3px 6px;font-size:13px"><option value="">Any (no hints)</option>${COURSE_LEVELS.map(([k]) => `<option value="${k}"${m.course === k ? ' selected' : ''}>${esc((levelOf({courseLevel:k, levelSet:S.config.levelSet}) || {}).name)}</option>`).join('')}</select></label>
      <button class="btn sm" id="bd-choose-btn" data-act="bd-choose" title="Pick a specific problem from your bank (C)">${ico('list', 15)} Choose a problem</button>
      <span id="bd-count" class="help"></span>
      <span class="ml-auto flex gap-1 items-center">
        <div id="bd-tm" class="bd-tm" hidden></div>
        <details class="bd-dd bd-dd-r"><summary class="btn sm" title="Countdown timer">⏱ Timer <span class="caret" aria-hidden="true"></span></summary><div class="bd-pop bd-tpop">${bdTimerMenuHTML()}</div></details>
        <button class="btn sm" data-act="bd-size" data-d="-1" aria-label="Smaller text" title="Smaller text (−). Text fits the screen on its own; this nudges it.">A−</button><button class="btn sm" data-act="bd-size" data-d="1" aria-label="Larger text" title="Larger text (+)">A+</button><button class="btn sm" id="bd-fit-btn" data-act="bd-size" data-d="0" title="Back to the size that fits the screen" hidden>Fit</button>
        <button class="btn sm" data-act="bd-full" title="Full screen (F). If your projector goes black for a moment, skip this: the board already fills the browser window.">${ico('expand', 15)} Full screen</button>
        <button class="btn sm" data-act="bd-close" title="Close (Esc)">✕ Close</button></span>
    </div>
    <div id="bd-stage" class="bd-stage" aria-live="polite" tabindex="0" aria-label="Problem"></div>
    <div class="bd-bot">
      <button class="btn" id="bd-back-btn" data-act="bd-back" title="The problem before this one (←)">← Back</button>
      <button class="btn primary bd-big" id="bd-next-btn" data-act="bd-next" title="A different random problem (N)">${ico('dice', 18)} Random problem <kbd>N</kbd></button>
      <button class="btn" id="bd-rr-btn" data-act="bd-rr" title="Same problem with new numbers (R)">↻ New numbers <kbd>R</kbd></button>
      <button class="btn" id="bd-ws-btn" data-act="wb-toggle" aria-pressed="false" title="Open a whiteboard beside the problem to work it out (W)">${ico('pencil', 16)} Workspace <kbd>W</kbd></button>
      <button class="btn" id="bd-step-btn" data-act="bd-step" title="Reveal the solution one step at a time (S)">Next step <kbd>S</kbd></button>
      <button class="btn" id="bd-ans-btn" data-act="bd-ans" aria-pressed="false"></button>
      ${S.rosters.some(r => r.students.length) ? '<button class="btn" data-act="bd-pick" title="Pick a random student to answer (no repeats until everyone has had a turn)">' + ico('target', 16) + ' Pick a student</button>' : ''}
      <button class="btn" id="bd-tally-btn" data-act="bd-tally" aria-pressed="false" title="Count the class’s answers, no names (T)">Class tally <kbd>T</kbd></button>
      <details class="bd-dd bd-dd-up"><summary class="btn">More <span class="caret" aria-hidden="true"></span></summary><div class="bd-pop">
        <button class="btn" data-act="bell" title="Three quick review problems, picked from what your classes missed">${ico('bell', 16)} Bell ringer…</button>
        <button class="btn" id="bd-slips-btn" data-act="bd-slips" title="Print this problem as exit-ticket slips, each with its own numbers, plus a key">${ico('printer', 16)} Exit tickets…</button></div></details>
    </div>
    <div id="bd-live" class="sr-only" aria-live="assertive"></div></div>`;
  BD.bg = ['header', 'main:not([hidden])', '#backup-banner', '#tour-nudge', '#skip-link'].flatMap(q => $$(q)); BD.bg.forEach(x => x.setAttribute('inert', ''));
  document.body.classList.add('board-on'); BD.size = innerWidth + 'x' + innerHeight;
  if (!BD.cur && bdPool().length) bdNext(); else bdRender();
  wbPrefsLoad(); wbMount();
  if (typeof ResizeObserver !== 'undefined'){ BD.ro = new ResizeObserver(es => { const r = es[0] && es[0].contentRect, k = r ? Math.round(r.width) + 'x' + Math.round(r.height) : ''; if (k === BD.roKey) return; BD.roKey = k; cancelAnimationFrame(BD.fitR); BD.fitR = requestAnimationFrame(bdFit); }); BD.ro.observe($('#bd-stage')); }
  $('#bd-next-btn').focus();
}
function boardClose(){
  if (!BD.open) return; BD.open = false; bdTimerStop(true); if (BD.ro){ BD.ro.disconnect(); BD.ro = null; BD.roKey = ''; }
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  $('#board-root').innerHTML = ''; BD.bg.forEach(x => x.removeAttribute('inert')); document.body.classList.remove('board-on');
  if (BD.size !== innerWidth + 'x' + innerHeight) dispatchEvent(new Event('resize')); // the page behind skipped resizes while the board was up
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
document.addEventListener('click', e => { if (!BD.open) return; $$('#board-root details.bd-dd[open]').forEach(d => { if (!d.contains(e.target)) d.open = false; });
  const mi = e.target.closest && e.target.closest('#board-root .bd-dd-up .bd-pop button'); if (mi) mi.closest('details').open = false; });
document.addEventListener('keydown', e => {
  if (!BD.open){ const tg = e.target; if (tg && (tg.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName))) return; if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'b' && !$('#modal-root').innerHTML.trim()){ e.preventDefault(); boardOpen(); } return; }
  if ($('#modal-root').innerHTML.trim()) return;
  const t = e.target, typing = t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA');
  if (e.key === 'Escape'){ const d = $('#board-root details.bd-dd[open]'); e.preventDefault(); e.stopPropagation(); if (d){ d.open = false; $('summary', d).focus(); } else if (!document.fullscreenElement) boardClose(); return; }
  if (e.key === 'Tab'){ const f = $$('#board-root button:not([disabled]), #board-root summary, #board-root select, #board-root input').filter(x => x.offsetParent); if (f.length && e.shiftKey && t === f[0]){ e.preventDefault(); f[f.length - 1].focus(); } else if (f.length && !e.shiftKey && t === f[f.length - 1]){ e.preventDefault(); f[0].focus(); } return; }
  if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase(); if (BD.tallyOn && BD.cur && /^[1-9]$/.test(k)){ const keys = bdTallyKeys(bdInst()); const tk = keys.at(+k - 1); if (tk){ e.preventDefault(); bdTallyAdd(tk[0], e.shiftKey ? -1 : 1); } return; }
  const run = { s:() => ACT['bd-step'](), p:() => bdTimerToggle(), t:() => ACT['bd-tally'](), n:bdNext, c:() => bdChoose(), r:bdReroll, a:() => ACT['bd-ans'](), arrowleft:bdBack, f:() => ACT['bd-full'](), w:() => ACT['wb-toggle'](), '+':() => ACT['bd-size']({dataset:{d:1}}), '=':() => ACT['bd-size']({dataset:{d:1}}), '-':() => ACT['bd-size']({dataset:{d:-1}}) }[k];
  if (k === ' ' && t.tagName === 'BUTTON') return;
  if (run){ e.preventDefault(); e.stopPropagation(); run(); }
}, true);
Object.assign(ACT, {
  board:() => boardOpen(),
  'bd-close':() => boardClose(),
  'bd-next':() => bdNext(),
  'bd-choose':() => bdChoose(),
  'bd-rr':() => bdReroll(),
  'bd-back':() => bdBack(),
  'bd-ans':() => { if (!BD.cur) return; BD.show = !BD.show; BD.step = BD.show ? 99 : 0; bdRender(); bdSay(BD.show ? 'Solution shown' : 'Solution hidden'); },
  'bd-step':() => { if (!BD.cur) return; if (!BD.show){ BD.show = true; BD.step = 1; } else BD.step++; bdRender(); const n = $('#board-root .bd-st.now, #board-root .bd-st:last-child'); if (n) n.scrollIntoView({block:'nearest'}); bdSay('Next step shown'); },
  'bd-allsteps':() => { BD.step = 99; bdRender(); },
  'bd-size':b => { const m = bdPrefs(); m.scale = +b.dataset.d === 0 ? 1 : Math.round(Math.max(0.6, Math.min(2.2, m.scale + 0.15 * +b.dataset.d)) * 100) / 100; saveSoon(); bdRender(); },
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
  if (!T){ box.hidden = true; box.innerHTML = ''; box.classList.remove('big', 'done', 'dock'); const bw = $('#board-root .board'); if (bw) bw.classList.remove('tm-dock'); return; }
  const el = bdTimerElapsed(), up = !T.total, left = T.total - el, over = !up && left <= 0;
  const txt = up ? bdFmt(el) : over ? 'Time!' : bdFmt(Math.ceil(left - 1e-6));
  const sub = over ? `+${bdFmt(-left)}` : T.running ? '' : 'Paused';
  box.hidden = false; box.classList.toggle('done', over); box.classList.toggle('paused', !T.running && !over); box.classList.toggle('big', !!BD.timerBig);
  const dock = !!BD.timerBig && !BD.timerPos; box.classList.toggle('dock', dock); const bw = $('#board-root .board'); if (bw && bw.classList.contains('tm-dock') !== dock) bw.classList.toggle('tm-dock', dock);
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
  for (let i = 0; i < r.n; i++){ const inst = instantiate(q, mulberry32((base + i * 7919) >>> 0), cfg); inst.num = i + 1; inst.boxes = []; inst.partBoxes = null; inst.fillPage = false; inst.blank = null; insts.push(inst); }
  const slip = inst => `<div class="slip"><div class="slip-h"><b>Exit ticket</b><span>Name ____________________</span><span class="slip-n">#${inst.num}</span></div>${questionHTML(inst, cfg, 'exam')}<div class="slip-work"></div></div>`;
  let h = '';
  for (let i = 0; i < insts.length; i += 4) h += `<div class="slips">${insts.slice(i, i + 4).map(slip).join('')}</div>`;
  const strip = s => String(s).replace(/ \(±[^)]*\)/g, '');
  h += `<div class="slips-key"><h2>Exit ticket key: ${esc(q.title)}</h2><table class="ktab"><thead><tr><th class="kn">#</th><th>Answer</th></tr></thead><tbody>${insts.map(it => `<tr><td class="kn">${it.num}</td><td>${strip(keyAnswer(it))}${r.k === 'worked' && it.type === 'numerical' ? it.parts.map(p => `<div class="kdet">${esc(p.label)}) ${esc(p.raw.expr)} = ${esc(p.subst)}</div>`).join('') : ''}</td></tr>`).join('')}</tbody></table></div>`;
  const P = S.config.preview || {};
  doPrint(`<div class="paper slip-paper" style="--pf:${FONTS[P.font] || FONTS['Crimson Pro']};--ps:1;--plh:1.4;--sf:1;--acc:${ACCENTS[P.accent] || ACCENTS.cobalt}">${h}</div>`, [], 'Exit ticket - ' + (q.title || 'question'));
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

/* ---------- Board workspace: a whiteboard beside the problem (pen, highlighter, eraser) ---------- */
const WB = {on:false, strokes:[], redo:[], tool:'pen', color:'#1d1d1f', width:4, bg:'grid', keep:false, layout:'side', cur:null, last:null};
const WB_COLORS = [['#1d1d1f', 'Black'], ['#0a5bd8', 'Blue'], ['#d70015', 'Red'], ['#1a8a3a', 'Green'], ['#8e44ad', 'Purple']];
function wbPrefsLoad(){ const p = (S.ui && S.ui.wb) || {}; ['color', 'width', 'bg', 'layout', 'keep'].forEach(k => { if (p[k] != null) WB[k] = p[k]; }); }
function wbPrefsSave(){ S.ui.wb = {color:WB.color, width:WB.width, bg:WB.bg, layout:WB.layout, keep:WB.keep}; saveSoon(); }
function wbBarHTML(){
  const tb = (act, ic, label, extra = '', on = false) => `<button class="bdw-b${on ? ' on' : ''}" data-act="${act}" ${extra} aria-label="${esc(label)}" title="${esc(label)}" aria-pressed="${on}">${ic}</button>`;
  const pen = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>`;
  const hl = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 15l-3 3v2h5l2-2"/><path d="M9 15l8.5-8.5a2.1 2.1 0 013 3L12 18z"/></svg>`;
  const er = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M7 21h12"/><path d="M5.5 14.5l8-8a2 2 0 012.8 0l3.2 3.2a2 2 0 010 2.8L13 19H8.5z"/><path d="M9 11l6 6"/></svg>`;
  const un = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 010 10h-4"/></svg>`;
  const re = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M15 14l5-5-5-5"/><path d="M20 9H9a5 5 0 000 10h4"/></svg>`;
  return `<div class="bdw-bar" role="toolbar" aria-label="Whiteboard tools">
    <div class="bdw-g">${tb('wb-tool', pen, 'Pen (P)', 'data-t="pen"', WB.tool === 'pen')}${tb('wb-tool', hl, 'Highlighter (H)', 'data-t="hl"', WB.tool === 'hl')}${tb('wb-tool', er, 'Eraser: touch a line to remove it (E)', 'data-t="er"', WB.tool === 'er')}</div>
    <div class="bdw-g">${WB_COLORS.map(([c, n]) => `<button class="bdw-c${WB.color === c ? ' on' : ''}" data-act="wb-color" data-c="${c}" style="--c:${c}" aria-label="${n} ink" title="${n}" aria-pressed="${WB.color === c}"></button>`).join('')}</div>
    <div class="bdw-g">${[[2, 'Fine'], [4, 'Medium'], [8, 'Bold']].map(([w, n]) => `<button class="bdw-b${WB.width === w ? ' on' : ''}" data-act="wb-width" data-w="${w}" aria-label="${n} line" title="${n} line" aria-pressed="${WB.width === w}"><span class="bdw-dot" style="width:${w + 3}px;height:${w + 3}px"></span></button>`).join('')}</div>
    <div class="bdw-g">${tb('wb-undo', un, 'Undo (Ctrl+Z)')}${tb('wb-redo', re, 'Redo (Ctrl+Y)')}<button class="bdw-t" data-act="wb-clear" title="Erase everything (C)">Clear</button></div>
    <span class="bdw-sp"></span>
    <div class="bdw-g"><select class="bdw-sel" id="wb-bg" aria-label="Background" title="Background">${[['grid', 'Grid'], ['lines', 'Lines'], ['plain', 'Plain'], ['dark', 'Chalkboard']].map(([k, l]) => `<option value="${k}"${WB.bg === k ? ' selected' : ''}>${l}</option>`).join('')}</select>
      <button class="bdw-t${WB.keep ? ' on' : ''}" data-act="wb-keep" aria-pressed="${WB.keep}" title="Keep the writing when you go to a new problem">Keep work</button>
      <button class="bdw-t" data-act="wb-layout" title="Put the workspace beside or below the problem">${WB.layout === 'side' ? 'Below' : 'Beside'}</button>
      <button class="bdw-t" data-act="wb-toggle" title="Close the workspace (W)">Close</button></div>
  </div>`;
}
function wbMount(){
  const board = $('#board-root .board'), stage = $('#bd-stage'); if (!board || !stage) return;
  let main = $('.bd-main', board);
  if (!main){ main = document.createElement('div'); main.className = 'bd-main'; stage.parentNode.insertBefore(main, stage); main.appendChild(stage); }
  let ws = $('#bd-ws');
  if (WB.on && !ws){ ws = document.createElement('section'); ws.id = 'bd-ws'; ws.className = 'bd-ws'; ws.setAttribute('aria-label', 'Whiteboard workspace'); ws.innerHTML = wbBarHTML() + '<div class="bdw-area"><canvas id="wb-cv" aria-label="Whiteboard. Draw with a mouse, pen or finger."></canvas></div>'; main.appendChild(ws); wbBind(ws); }
  if (!WB.on && ws) ws.remove();
  main.classList.toggle('ws-on', WB.on); main.dataset.layout = WB.layout;
  const btn = $('#bd-ws-btn'); if (btn){ btn.setAttribute('aria-pressed', String(WB.on)); }
  if (WB.on) requestAnimationFrame(wbResize);
}
function wbBar(){ const ws = $('#bd-ws'); if (!ws) return; const old = $('.bdw-bar', ws); old.outerHTML = wbBarHTML(); const sel = $('#wb-bg'); if (sel) sel.onchange = () => { WB.bg = sel.value; wbPrefsSave(); wbBar(); wbDraw(); }; }
function wbResize(){
  const cv = $('#wb-cv'); if (!cv) return; const area = cv.parentNode, r = area.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  cv.width = Math.max(1, Math.round(r.width * dpr)); cv.height = Math.max(1, Math.round(r.height * dpr)); cv.style.width = r.width + 'px'; cv.style.height = r.height + 'px'; wbDraw();
}
function wbStrokePath(c, s){
  const p = s.pts; if (!p.length) return;
  c.strokeStyle = s.c; c.globalAlpha = s.a || 1; c.lineCap = 'round'; c.lineJoin = 'round';
  if (p.length === 1){ c.fillStyle = s.c; c.beginPath(); c.arc(p[0][0], p[0][1], s.w / 2, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1; return; }
  if (s.pr){ for (let i = 1; i < p.length; i++){ c.lineWidth = s.w * (0.4 + (p[i][2] || 0.5) * 1.2); c.beginPath(); c.moveTo(p[i - 1][0], p[i - 1][1]); c.lineTo(p[i][0], p[i][1]); c.stroke(); } c.globalAlpha = 1; return; }
  c.lineWidth = s.w; c.beginPath(); c.moveTo(p[0][0], p[0][1]);
  for (let i = 1; i < p.length - 1; i++){ const mx = (p[i][0] + p[i + 1][0]) / 2, my = (p[i][1] + p[i + 1][1]) / 2; c.quadraticCurveTo(p[i][0], p[i][1], mx, my); }
  const l = p[p.length - 1]; c.lineTo(l[0], l[1]); c.stroke(); c.globalAlpha = 1;
}
function wbDraw(){
  const cv = $('#wb-cv'); if (!cv) return; const c = cv.getContext('2d'), dpr = window.devicePixelRatio || 1, W = cv.width / dpr, H = cv.height / dpr;
  c.setTransform(dpr, 0, 0, dpr, 0, 0); const dark = WB.bg === 'dark';
  c.fillStyle = dark ? '#22352b' : '#ffffff'; c.fillRect(0, 0, W, H);
  if (WB.bg === 'grid' || WB.bg === 'lines'){ c.strokeStyle = '#e3e8f0'; c.lineWidth = 1; c.beginPath(); const g = WB.bg === 'grid' ? 28 : 36;
    for (let y = g; y < H; y += g){ c.moveTo(0, y + .5); c.lineTo(W, y + .5); } if (WB.bg === 'grid') for (let x = g; x < W; x += g){ c.moveTo(x + .5, 0); c.lineTo(x + .5, H); } c.stroke(); }
  const ink = col => dark ? ({'#1d1d1f':'#f5f5f2', '#0a5bd8':'#8fd3ff', '#d70015':'#ff8a80', '#1a8a3a':'#b9f6ca', '#8e44ad':'#e1bee7'}[col] || col) : col;
  WB.strokes.concat(WB.cur ? [WB.cur] : []).forEach(s => wbStrokePath(c, Object.assign({}, s, {c:s.hl ? s.c : ink(s.c)})));
}
function wbHit(x, y){
  for (let i = WB.strokes.length - 1; i >= 0; i--){ const s = WB.strokes[i], tol = Math.max(8, s.w);
    for (let j = 0; j < s.pts.length; j++){ const a = s.pts[j], b = s.pts[j + 1] || a; const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy; let t = L ? ((x - a[0]) * dx + (y - a[1]) * dy) / L : 0; t = Math.max(0, Math.min(1, t)); if (Math.hypot(a[0] + t * dx - x, a[1] + t * dy - y) <= tol) return i; } }
  return -1;
}
function wbBind(ws){
  const cv = $('#wb-cv', ws), pt = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, e.pressure || 0.5]; };
  let erasing = false, erased = [];
  cv.addEventListener('pointerdown', e => {
    if (e.button > 0) return; e.preventDefault(); cv.setPointerCapture(e.pointerId); const p = pt(e);
    if (WB.tool === 'er' || e.button === 5 || (e.buttons & 32)){ erasing = true; erased = []; const i = wbHit(p[0], p[1]); if (i >= 0){ erased.push(WB.strokes.splice(i, 1)[0]); wbDraw(); } return; }
    const hl = WB.tool === 'hl';
    WB.cur = {c:hl ? '#ffd60a' : WB.color, w:hl ? 22 : WB.width, a:hl ? 0.38 : 1, hl, pr:e.pointerType === 'pen' && !hl, pts:[p]}; wbDraw();
  });
  cv.addEventListener('pointermove', e => {
    if (erasing){ const p = pt(e), i = wbHit(p[0], p[1]); if (i >= 0){ erased.push(WB.strokes.splice(i, 1)[0]); wbDraw(); } return; }
    if (!WB.cur) return; const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    evs.forEach(ev => { const p = pt(ev), l = WB.cur.pts[WB.cur.pts.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > 0.8) WB.cur.pts.push(p); }); wbDraw();
  });
  const end = () => { if (erasing){ erasing = false; if (erased.length){ WB.redo = []; WB.hist = (WB.hist || []).concat([{erase:erased}]); } return; }
    if (!WB.cur) return; WB.strokes.push(WB.cur); WB.hist = (WB.hist || []).concat([{add:WB.cur}]); WB.cur = null; WB.redo = []; wbDraw(); };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end); cv.addEventListener('lostpointercapture', end);
  const sel = $('#wb-bg', ws); if (sel) sel.onchange = () => { WB.bg = sel.value; wbPrefsSave(); wbBar(); wbDraw(); };
}
function wbUndo(){ const h = (WB.hist || []).pop(); if (!h) return; if (h.add) WB.strokes = WB.strokes.filter(s => s !== h.add); if (h.erase) WB.strokes.push(...h.erase); if (h.clear) WB.strokes = h.clear.slice(); WB.redo.push(h); wbDraw(); }
function wbRedo(){ const h = WB.redo.pop(); if (!h) return; if (h.add) WB.strokes.push(h.add); if (h.erase) WB.strokes = WB.strokes.filter(s => !h.erase.includes(s)); if (h.clear) WB.strokes = []; WB.hist.push(h); wbDraw(); }
function wbClear(){ if (!WB.strokes.length) return; WB.hist = (WB.hist || []).concat([{clear:WB.strokes.slice()}]); WB.strokes = []; WB.redo = []; wbDraw(); }
function wbNewProblem(){ if (!WB.keep && WB.strokes.length){ WB.strokes = []; WB.hist = []; WB.redo = []; wbDraw(); } }
window.addEventListener('resize', () => { if (WB.on) wbResize(); });
document.addEventListener('fullscreenchange', () => { if (WB.on) setTimeout(wbResize, 60); });
Object.assign(ACT, {
  'wb-toggle':() => { wbPrefsLoad(); WB.on = !WB.on; wbMount(); bdSay(WB.on ? 'Workspace open' : 'Workspace closed'); },
  'wb-tool':b => { WB.tool = b.dataset.t; wbBar(); },
  'wb-color':b => { WB.color = b.dataset.c; if (WB.tool === 'er') WB.tool = 'pen'; wbPrefsSave(); wbBar(); },
  'wb-width':b => { WB.width = +b.dataset.w; if (WB.tool === 'er') WB.tool = 'pen'; wbPrefsSave(); wbBar(); },
  'wb-undo':() => wbUndo(), 'wb-redo':() => wbRedo(), 'wb-clear':() => wbClear(),
  'wb-keep':() => { WB.keep = !WB.keep; wbPrefsSave(); wbBar(); },
  'wb-layout':() => { WB.layout = WB.layout === 'side' ? 'below' : 'side'; wbPrefsSave(); wbMount(); wbBar(); },
});
document.addEventListener('keydown', e => {
  if (!BD.open || !WB.on || $('#modal-root').innerHTML.trim()) return; const t = e.target; if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
  const k = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && k === 'z'){ e.preventDefault(); e.stopPropagation(); e.shiftKey ? wbRedo() : wbUndo(); return; }
  if ((e.ctrlKey || e.metaKey) && k === 'y'){ e.preventDefault(); e.stopPropagation(); wbRedo(); return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const m = {p:() => { WB.tool = 'pen'; wbBar(); }, h:() => { WB.tool = 'hl'; wbBar(); }, e:() => { WB.tool = 'er'; wbBar(); }, c:wbClear}[k];
  if (m){ e.preventDefault(); e.stopPropagation(); m(); }
}, true);
