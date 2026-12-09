/* ---------- Homework sets and review sheets ---------- */
const DOC_DIRECTIONS = {
  homework:'Show your work and include units with every answer. Try each problem before you check the answers at the back.',
  review:'Use this review to get ready for the test. Try each problem first, then check your work with the answers at the back.'};
const STYLE_KEYS = ['preview', 'layout', 'boxes', 'ref', 'footer', 'levelSet', 'header', 'g'];
function docFields(type){
  return type === 'test' ? DEFAULT_FIELDS() : [{label:'Name', grow:3, on:true}, {label:'Period', grow:1, on:true}, {label:type === 'homework' ? 'Due' : 'Test date', grow:1.4, on:true}];
}
// Switch what the current document is. Only changes defaults that the teacher hasn't customized.
function setDocType(t){
  const c = S.config, was = c.docType || 'test'; if (t === was) return;
  c.docType = t; if (t !== 'review') delete c.keepHeat; // only a study guide keeps the problems it picked for a level
  if (t !== 'test'){ if (!c.answersAtEnd || c.answersAtEnd === 'none') c.answersAtEnd = t === 'review' ? 'worked' : 'answers'; }
  const dirs = Object.values(DOC_DIRECTIONS).concat(defaultConfig(S.bank, true).directions);
  if (!c.directions || dirs.includes(c.directions)) c.directions = t === 'test' ? defaultConfig(S.bank, true).directions : DOC_DIRECTIONS[t];
  if (was === 'test' && t !== 'test'){ c.vis = Object.assign({}, c.vis, {totalPoints:false, version:false}); }
  if (t === 'test' && was !== 'test'){ c.vis = Object.assign({}, c.vis, {totalPoints:true, version:true}); }
  if (c.header){ const def = JSON.stringify(docFields(was)); if (!c.header.fields || JSON.stringify(c.header.fields) === def || JSON.stringify(c.header.fields) === JSON.stringify(DEFAULT_FIELDS())) c.header.fields = docFields(t); }
  S.ui.libId = null; afterCfgChange(true);
  toast(t === 'test' ? 'Making a test' : `Making ${t === 'homework' ? 'a homework set' : 'a review sheet'}. Answers print at the back.`);
}
function docSetupHTML(c){
  const t = c.docType || 'test';
  return `<div class="fld"><span class="fld-l">What are you making?</span><div class="seg" role="group" aria-label="Document type">${Object.entries(DOC_TYPES).map(([k, l]) => `<button data-act="doc-type" data-t="${k}" aria-pressed="${t === k}">${l}</button>`).join('')}</div></div>
    ${t !== 'test' ? F('Answers at the back for students', CSEL('answersAtEnd', c.answersAtEnd || 'answers', [['none', 'No answers'], ['answers', 'Final answers only'], ['worked', 'Answers with worked solutions']])) : ''}
    ${t === 'test' ? `<p class="help m-0 setup-also">From this test: <button class="linkbtn" data-act="doc-review" title="Practice questions that match this test, with answers at the back">review sheet</button> · <button class="linkbtn" data-act="practice" title="A self-checking web page: new numbers each try, worked examples, mastery">student practice page</button> · <button class="linkbtn" data-act="gm-from-test" title="The same units for review day, on the projector">review game</button></p>` : ''}`;
}
// The built-in example test that a new teacher sees first: replacing it needs no "keep it?" question
const SAMPLE_TITLE = 'Unit Exam: Motion, Forces & Energy';
function untouchedSample(){ return !S.ui.libId && S.config.title === SAMPLE_TITLE && S.config.seed === 'PHYS-10' && [S.bank, sampleBank().map(normalizeQuestion)].some(bk => JSON.stringify(S.config.selected || []) === JSON.stringify(starterPick(bk))); }
// Before replacing the setup, offer to keep the current one in the library
// Before replacing the setup, the open test moves to My tests (tests in progress), so nothing is lost
async function keepCurrent(){
  const kept = (S.gen[0] || {}).count ? draftStash() : false;
  S.meta.draftId = uid();
  if (kept) toast(`“${draftTitle(S.config)}” is kept in My tests`, '');
  return true;
}
function startDoc(cfg){
  const keep = {}; STYLE_KEYS.forEach(k => { if (S.config[k] != null) keep[k] = clone(S.config[k]); });
  S.config = deepMerge(defaultConfig(S.bank, true), Object.assign(keep, cfg));
  if (S.config.docType === 'review' || !S.config.courseLevel) S.config.seedBase = '';
  S.ui.libId = null; S.ui.ver = 'A'; S.dirty = true; regen(); saveSoon(); setWs('gen');
}
// Question mixes for a new test: share of each kind of question
const DOC_KINDS = {calc:['numerical'], mc:['multiple-choice', 'multi-select'], tf:['true-false'], other:['short-answer', 'fill-blank', 'matching', 'ranking', 'label-diagram']};
const DOC_MIXES = [['balanced', 'Balanced', {calc:.4, mc:.35, tf:.15, other:.1}, 'About 40% calculations, 35% multiple choice, 15% true/false, 10% short answer'],
  ['calc', 'Mostly calculations', {calc:.7, mc:.2, tf:.1, other:0}, 'About 70% calculations, the rest multiple choice and true/false'],
  ['concept', 'Mostly concepts', {calc:.1, mc:.5, tf:.25, other:.15}, 'Mostly multiple choice and true/false, a few calculations'],
  ['custom', 'Choose kinds', null, 'Pick exactly which kinds of questions to use']];
const DOC_TYPES_ALL = [['numerical', 'Calculations', 1], ['multiple-choice', 'Multiple choice', 1], ['multi-select', 'Multiple select', 0], ['true-false', 'True / false', 1], ['short-answer', 'Short answer', 1], ['fill-blank', 'Fill in the blank', 0], ['ranking', 'Ranking', 0], ['matching', 'Matching', 0], ['label-diagram', 'Label a diagram', 0]];
// Pick n questions: spread across the units, and (for a mix) across the kinds of questions
function docPick(pool, topics, n, mix){
  const byTopic = list => topics.map(t => lessonSpread(shuffle(list.filter(q => (q.topic || 'General') === t), Math.random)));
  const take = (list, k, picked) => { const lanes = byTopic(list.filter(q => !picked.has(q.id))), out = [];
    for (let round = 0; out.length < k && lanes.some(a => a.length); round++) lanes.forEach(a => { if (out.length < k && a.length) out.push(a.shift()); });
    out.forEach(q => picked.add(q.id)); return out; };
  const picked = new Set(); let out = [];
  if (mix){
    const kinds = Object.keys(DOC_KINDS), want = {}; let left = n;
    kinds.forEach(k => { want[k] = Math.round(n * (mix[k] || 0)); });
    let diff = n - kinds.reduce((a, k) => a + want[k], 0); want.calc += diff;
    kinds.forEach(k => { if (want[k] > 0){ const got = take(pool.filter(q => DOC_KINDS[k].includes(q.type)), want[k], picked); out = out.concat(got); left -= got.length; } });
    if (left > 0) out = out.concat(take(pool.filter(q => kinds.some(k => mix[k] > 0 && DOC_KINDS[k].includes(q.type))), left, picked));
    if (out.length < n) out = out.concat(take(pool, n - out.length, picked));
    // put them in a sensible order: concept questions first, then calculations, units in course order
    const kRank = q => q.type === 'true-false' ? 0 : DOC_KINDS.mc.includes(q.type) ? 1 : DOC_KINDS.other.includes(q.type) ? 2 : 3;
    out.sort((a, b) => kRank(a) - kRank(b) || unitRank(a.topic || 'General') - unitRank(b.topic || 'General'));
  } else out = take(pool, n, picked);
  return out;
}
// Pick with a heat mix ({mild:2, medium:2, spicy:1}): each heat's count from its own questions, mildest first, then the rest of any heat.
// A heat the units run short of is filled from the other heats; short lists [heat, got, wanted].
function docPickHeat(pool, topics, n, mix, heat){
  const want = LEVELS.filter(h => heat && heat[h] > 0);
  if (!want.length) return {out:docPick(pool, topics, n, mix), short:[]};
  const used = new Set(), short = []; let out = [];
  want.forEach(h => { const k = Math.min(heat[h], n - out.length); if (k <= 0) return;
    const got = docPick(pool.filter(q => !used.has(q.id) && heatOf(q) === h), topics, k, mix);
    got.forEach(q => used.add(q.id)); out = out.concat(got); if (got.length < heat[h]) short.push([h, got.length, heat[h]]); });
  if (out.length < n) out = out.concat(docPick(pool.filter(q => !used.has(q.id)), topics, n - out.length, mix));
  return {out, short};
}
async function docNewDialog(type, units){
  const pool0 = S.bank.filter(q => !q.retired && (type === 'test' || qPrac(q)));
  const topics = unitsOf(pool0);
  const cnt = t => pool0.filter(q => (q.topic || 'General') === t).length;
  const chap = t => { const q = pool0.find(x => (x.topic || 'General') === t && x.chapters); return q ? String(q.chapters).replace(/\s*·\s*Team:.*$/, '') : ''; };
  const isHw = type === 'homework', M = isObj(S.meta.newDoc) ? S.meta.newDoc : {};
  const pre = new Set(units && units.length ? units : teachUnit() ? [teachUnit()] : []);
  const defV = isHw ? 1 : Math.max(1, Math.min(6, +M.versions || 2)), defMix = M.mix || 'balanced', defLv = (isHw ? courseFor(units) : (M.level === 'each' && myCourses().length > 1 ? 'each' : '') || homeCourse() || (hasOwn(M, 'level') ? M.level : courseFor(units))) || ''; // a test remembers the teacher's last level
  const prefix = isHw ? 'Homework: ' : 'Unit test: ';
  const perM = (isObj(S.meta.perLast) && /^(scen|tweak|nums)$/.test(S.meta.perLast.mode || '') ? S.meta.perLast.mode : '') || 'tweak'; // what each period gets, as last time
  const heatM = !isHw && isObj(M.heat) ? M.heat : {};
  // Each course: one test with its own questions for each course the teacher has (Regular, Honors…), each leaving out the topics it didn't cover
  const eachKs = isHw ? [] : myCourses().filter(k => COURSE_LEVELS.some(([x]) => x === k)), CS = isObj(S.meta.courseSkip) ? S.meta.courseSkip : {}; // a test remembers the teacher's last heat mix (like 2 mild, 2 medium, 1 spicy)
  const r = await modal({title:isHw ? 'New homework set' : 'New test', wide:true,
    body:`<div class="grid gap-3 dn">
      <div class="grid sm:grid-cols-[1fr_110px] gap-2">${F('Title', `<input class="inp" id="dn-title" value="${prefix}" autocomplete="off">`)}${F('Problems', `<input class="inp" type="number" id="dn-n" min="1" max="60" value="${isHw ? 10 : (+M.n || 20)}">`)}</div>
      ${isHw ? '' : `<div class="fld"><span class="fld-l" id="dn-hl">Heat mix</span><div class="dn-heat" role="group" aria-labelledby="dn-hl">${LEVELS.map(h => `<label class="dn-hb"><span class="dn-hd dn-hd-${h}" aria-hidden="true"></span>${LEVEL_LABEL[h]}<input class="inp dn-h" type="number" min="0" max="60" data-h="${h}" value="${heatM[h] || ''}" placeholder="any" aria-label="${LEVEL_LABEL[h]} problems"></label>`).join('')}<span class="help" id="dn-hn"></span></div></div>`}
      ${isHw ? courseSelHTML('dn-lv', defLv) : `<div class="grid sm:grid-cols-[minmax(0,1fr)_auto] gap-3 items-end"><div class="fld"><span class="fld-l" id="dn-vl">Versions</span><div class="seg" role="group" aria-labelledby="dn-vl" id="dn-v">${[1, 2, 3, 4, 5, 6].map(n => `<button type="button" data-n="${n}" aria-pressed="${n === defV}" title="${n === 1 ? 'One version' : n + ' versions, each with its own numbers and question order'}">${n === 1 ? 'A' : 'A–' + LETTERS[n - 1]}</button>`).join('')}</div></div>
        ${F('Class level', `<select class="inp" id="dn-lv" style="min-width:150px">${[['', 'All levels']].concat(COURSE_LEVELS.map(([k]) => [k, (levelOf({courseLevel:k, levelSet:S.config.levelSet}) || {}).name || k])).concat(eachKs.length > 1 ? [['each', 'Each course, its own questions']] : []).map(([k, l]) => `<option value="${k}"${k === defLv ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`)}</div>`}
      ${!isHw && typeof perList === 'function' && perList().length > 1 ? `<div class="dn-per" id="dn-per"><label class="tog"><input type="checkbox" id="dn-pon"${M.perOn === false ? '' : ' checked'}><span id="dn-pl"></span></label>
        <div class="seg dn-pm" role="group" aria-label="What each period gets" id="dn-pm">${[['tweak', 'Tweaked', 'Same questions with one thing changed, like the direction, plus new numbers'], ['nums', 'New numbers', 'Same questions, new numbers'], ['scen', 'Different scenarios', 'Matching questions, so students can’t pass on what’s coming']].map(([k, l, d]) => `<button type="button" data-pm="${k}" aria-pressed="${k === perM}" title="${esc(d)}">${l}</button>`).join('')}</div></div>` : ''}
      ${eachKs.length > 1 ? `<div class="fld" id="dn-cs" hidden><span class="fld-l">Topics each course leaves out <span class="help">Click a topic a course didn’t cover. Each course remembers its own.</span></span><div id="dn-cs-rows" class="grid gap-2"></div></div>` : ''}
      <fieldset class="fld"><legend class="fld-l">Units <button type="button" class="btn sm" style="margin-left:.5rem" data-allnone=".dn-t" data-allnone-ev="1">All / none</button></legend><div class="dn-units">${topics.map(t => `<div class="lsn-u"><label class="tog dn-u" title="${esc(chap(t))}"><input type="checkbox" class="dn-t" value="${esc(t)}"${pre.has(t) ? ' checked' : ''}><span><span class="dn-un">${esc(t)}</span> <span class="help">${cnt(t)}</span>${chap(t) ? `<span class="dn-ch">${esc(chap(t))}</span>` : ''}</span></label>${lessonPickHTML(t, pool0, 'dn-t')}</div>`).join('')}</div></fieldset>
      <div class="fld"><span class="fld-l" id="dn-ml">Kinds of questions</span><div class="seg dn-mix" role="group" aria-labelledby="dn-ml" id="dn-mix">${DOC_MIXES.map(([k, l, , d]) => `<button type="button" data-mix="${k}" aria-pressed="${k === defMix}" title="${esc(d)}">${l}</button>`).join('')}</div>
        <p class="help m-0 mt-1" id="dn-mixd">${esc((DOC_MIXES.find(m => m[0] === defMix) || DOC_MIXES[0])[3])}</p>
        <div class="flex flex-wrap gap-x-3 mt-1" id="dn-kinds"${defMix === 'custom' ? '' : ' hidden'}>${DOC_TYPES_ALL.map(([v, l, on]) => `<label class="tog"><input type="checkbox" class="dn-ty" value="${v}"${(isHw && v === 'true-false') ? '' : on ? ' checked' : ''}><span>${l}</span></label>`).join('')}</div></div>
      ${isHw ? F('Answers at the back for students', `<select class="inp" id="dn-ans"><option value="answers">Final answers only</option><option value="worked">Answers with worked solutions</option><option value="none">No answers</option></select>`) : ''}
      <details class="dn-more"><summary>More options: heat levels and look</summary><div class="grid gap-3 pt-2">
        <fieldset class="fld"><legend class="fld-l">Heat levels</legend><div class="flex flex-wrap gap-x-3">${LEVELS.map(l => `<label class="tog"><input type="checkbox" class="dn-lv" value="${l}" checked><span>${LEVEL_LABEL[l]}</span></label>`).join('')}<label class="tog"><input type="checkbox" class="dn-lv" value="" checked><span>Not set</span></label></div></fieldset>
        ${F('Look', `<select class="inp" id="dn-look">${LOOKS.map(([k, l, d]) => `<option value="${k}"${(S.config.preview.look || '') === k ? ' selected' : ''}>${l}: ${esc(d)}</option>`).join('')}</select>`)}</div></details>
      <p class="help m-0">Questions are picked at random from the units you tick, spread evenly across them. Swap or edit any of them on the preview afterward.</p></div>`,
    onOpen:root => {
      const title = $('#dn-title', root); let typed = false;
      title.addEventListener('input', () => { typed = title.value.trim() !== prefix.trim(); });
      const autoTitle = () => { if (typed) return; const ts = $$('.dn-t', root).filter(c => c.checked).map(c => c.value);
        title.value = prefix + (ts.length === 0 ? '' : ts.length <= 2 ? ts.join(' and ') : ts.length === topics.length ? 'All units' : `${ts.slice(0, 2).join(', ')} and ${ts.length - 2} more`); };
      root.addEventListener('change', e => { if (e.target.classList.contains('dn-t')) autoTitle(); });
      autoTitle();
      const segPick = (box, attr, after) => box && box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $$('button', box).forEach(x => x.setAttribute('aria-pressed', String(x === b))); if (after) after(b.dataset[attr]); });
      segPick($('#dn-v', root), 'n', () => perNote());
      // For my periods: the periods of the picked level (all periods for All levels), each with its own set of versions
      const perOf = lv => perList().filter(P => !lv || lv === 'each' || P.k === lv);
      const perNote = () => { const el = $('#dn-pl', root); if (!el) return; const Ps = perOf(($('#dn-lv', root) || {}).value || ''), v = +(($('#dn-v [aria-pressed="true"]', root) || {dataset:{n:2}}).dataset.n) || 2;
        $('#dn-per', root).hidden = !Ps.length;
        el.innerHTML = `<b>Own versions for each period</b> <span class="help">${esc(perNames(Ps))}: ${v === 1 ? 'Version A' : 'A–' + LETTERS[v - 1]} each</span>`;
        const pm = $('#dn-pm', root); if (pm) pm.hidden = !$('#dn-pon', root).checked; };
      segPick($('#dn-pm', root), 'pm');
      root.addEventListener('change', e => { if (e.target.id === 'dn-lv' || e.target.id === 'dn-pon') perNote(); if (e.target.id === 'dn-lv' || e.target.classList.contains('dn-t') || e.target.classList.contains('dn-t-l')) csDraw(); });
      // Topics each course leaves out: a row of topic chips per course for the ticked units (pressed = left out)
      const csOut = {}; eachKs.forEach(k => { csOut[k] = {}; Object.keys(CS[k] || {}).forEach(u => { csOut[k][u] = new Set(CS[k][u] || []); }); });
      const csDraw = () => { const box = $('#dn-cs', root); if (!box) return; const on = ($('#dn-lv', root) || {}).value === 'each'; box.hidden = !on; if (!on) return;
        const us = $$('.dn-t', root).filter(x => x.checked).map(x => x.value);
        $('#dn-cs-rows', root).innerHTML = eachKs.map(k => { const chips = us.flatMap(u => topicsOf(u, pool0.filter(q => (q.topic || 'General') === u)).filter(t => pool0.some(q => (q.topic || 'General') === u && qTopics(q).includes(t))).map(t => {
            const off = csOut[k][u] && csOut[k][u].has(t); return `<button type="button" class="dn-cs-c" data-k="${esc(k)}" data-u="${esc(u)}" data-t="${esc(t)}" aria-pressed="${!!off}" title="${off ? `${esc(COURSES[k].short)} leaves this out. Click to include it.` : `Click if ${esc(COURSES[k].short)} didn’t cover this`}">${esc(t)}</button>`; }));
          return `<div class="dn-cs-row"><span class="dn-cs-k">${esc(COURSES[k].name)}</span><div class="dn-cs-chips">${chips.join('') || '<span class="help">Tick a unit above.</span>'}</div></div>`; }).join(''); };
      root.addEventListener('click', e => { const b = e.target.closest && e.target.closest('.dn-cs-c'); if (!b) return; const {k, u, t} = b.dataset; const S0 = csOut[k][u] = csOut[k][u] || new Set();
        if (S0.has(t)) S0.delete(t); else S0.add(t); csDraw(); });
      root._csOut = csOut; csDraw();
      perNote();
      // Heat mix: the counts set Problems; more problems than the counts can be any heat
      const nBox = $('#dn-n', root), hBoxes = $$('.dn-h', root), hSum = () => hBoxes.reduce((a, x) => a + Math.max(0, +x.value || 0), 0);
      const hNote = () => { const sum = hSum(), n = +nBox.value || 0, el = $('#dn-hn', root); if (!el) return;
        el.textContent = !sum ? 'Blank means any heat.' : n > sum ? `The other ${n - sum} can be any heat.` : ''; };
      hBoxes.forEach(x => x.addEventListener('input', () => { const sum = hSum(); if (sum > 0) nBox.value = sum; hNote(); }));
      nBox.addEventListener('input', hNote); hNote();
      segPick($('#dn-mix', root), 'mix', k => { $('#dn-kinds', root).hidden = k !== 'custom'; $('#dn-mixd', root).textContent = (DOC_MIXES.find(m => m[0] === k) || DOC_MIXES[0])[3]; });
    },
    actions:[{label:'Cancel', value:null}, {label:isHw ? 'Make homework' : 'Make test', kind:'primary', run:root => {
      const mixK = ($('#dn-mix [aria-pressed="true"]', root) || {}).dataset ? $('#dn-mix [aria-pressed="true"]', root).dataset.mix : 'balanced';
      const o = {title:$('#dn-title', root).value.trim(), n:Math.max(1, Math.min(60, +$('#dn-n', root).value || 10)), topics:$$('.dn-t', root).filter(c => c.checked).map(c => c.value),
        mix:mixK, types:mixK === 'custom' ? $$('.dn-ty', root).filter(c => c.checked).map(c => c.value) : DOC_TYPES_ALL.map(t => t[0]),
        levels:$$('.dn-lv', root).filter(c => c.checked).map(c => c.value), ans:isHw ? $('#dn-ans', root).value : 'none', look:$('#dn-look', root).value,
        versions:isHw ? 1 : +(($('#dn-v [aria-pressed="true"]', root) || {dataset:{n:2}}).dataset.n) || 2, level:($('#dn-lv', root) || {}).value || '',
        csOut:root._csOut || {}, perRow:!!$('#dn-pon', root) && !$('#dn-per', root).hidden, perOn:!!($('#dn-pon', root) && $('#dn-pon', root).checked && !$('#dn-per', root).hidden), perMode:($('#dn-pm [aria-pressed="true"]', root) || {dataset:{pm:'tweak'}}).dataset.pm,
        heat:Object.fromEntries($$('.dn-h', root).map(x => [x.dataset.h, Math.max(0, Math.min(60, Math.round(+x.value || 0)))]).filter(([, k]) => k > 0))};
      const hs = Object.values(o.heat).reduce((a, k) => a + k, 0); if (hs > o.n) o.n = Math.min(60, hs);
      if (!o.topics.length){ toast('Pick at least one unit', 'error'); return false; }
      o.lessons = lessonPickRead(root, 'dn-t'); if (lessonPickEmpty(o.lessons, o.topics)){ toast(`Pick at least one topic in ${lessonPickEmpty(o.lessons, o.topics)}`, 'error'); return false; }
      if (!o.types.length){ toast('Pick at least one kind of question', 'error'); return false; }
      return o; }}]});
  if (!r) return;
  if (r.level === 'each') return docNewEach(r, pool0, type, M);
  const LV = r.level ? {key:r.level} : null, pool = pool0.filter(q => r.topics.includes(q.topic || 'General') && r.types.includes(q.type) && r.levels.includes(heatOf(q)) && levelHas(q.courseLevels, LV) && lessonPass(q, r.lessons));
  if (!pool.length){ toast('No questions match those choices', 'error'); return; }
  if (!await keepCurrent()) return;
  S.meta.newDoc = Object.assign({}, M, isHw ? {} : {versions:r.versions, level:r.level, n:r.n, heat:r.heat, perOn:r.perRow ? r.perOn : M.perOn}, {mix:r.mix});
  const mix = r.mix !== 'custom' ? (DOC_MIXES.find(m => m[0] === r.mix) || DOC_MIXES[0])[2] : null;
  const hp = docPickHeat(pool, r.topics, r.n, mix, r.heat), picked = hp.out;
  const title = r.title.replace(/:\s*$/, '') || (isHw ? 'Homework' : 'Unit test');
  startDoc({title, docType:type, directions:isHw ? DOC_DIRECTIONS.homework : defaultConfig(S.bank, true).directions, versions:r.versions, seed:rollSeedWord(), selected:picked.map(q => q.id), assign:{}, overrides:{}, mods:[], target:'', courseLevel:r.level,
    sections:isHw ? [newSection({id:'s1', title:'', instructions:'', types:[], count:0})] : defaultConfig(S.bank, true).sections.map(s => Object.assign({}, s, {count:0, levels:{mild:0, medium:0, spicy:0}})),
    answersAtEnd:r.ans, vis:Object.assign(defaultVis(), isHw ? {totalPoints:false, version:false} : {}), header:Object.assign({}, clone(S.config.header || {}), {fields:docFields(type)})});
  if (r.look || S.config.preview.look) ACT['apply-look']({dataset:{v:r.look}});
  let perMsg = '';
  if (!isHw && r.perOn){ const c = S.config, lv = c.courseLevel || '', Ps = perList().filter(P => !lv || P.k === lv);
    c.perVer = {}; S.meta.perLast = {mode:r.perMode, v:Object.assign({}, isObj(S.meta.perLast) && isObj(S.meta.perLast.v) ? S.meta.perLast.v : {}, Object.fromEntries(Ps.map(P => [P.p, r.versions])))};
    const res = perAuto(r.perMode, S.ui.perSalt || 0, S.ui.perLoose); afterCfgChange(true);
    perMsg = ` ${perNames(Ps)} each get ${r.versions === 1 ? 'one version' : 'Versions A–' + LETTERS[r.versions - 1]}${r.perMode === 'tweak' ? (res.done ? `, tweaked (${res.done} spot${res.done === 1 ? '' : 's'})` : ', with their own numbers (these questions have no built-in tweaks)') : r.perMode === 'scen' ? ', with their own scenarios' : ', with their own numbers'}.`; }
  const hShort = hp.short.length ? ` Not enough ${hp.short.map(([h, got, want]) => `${LEVEL_LABEL[h].toLowerCase()} (${got} of ${want})`).join(' or ')} in these units, so other heats filled in.` : '';
  toast(`${isHw ? 'Homework' : 'Test'} ready: ${picked.length} question${picked.length === 1 ? '' : 's'}${isHw || perMsg ? '' : `, ${r.versions} version${r.versions === 1 ? '' : 's'}`}${picked.length < r.n ? ` (only ${picked.length} matched)` : ''}.${perMsg}${hShort} Print it or give it from the buttons above the preview.`, hShort ? '' : 'success');
}
// One test with each course's own questions: every course gets the same count, heat mix and kinds of questions from the
// questions marked for it, minus the topics it left out. lvOnly keeps each question on its own course's copies.
async function docNewEach(r, pool0, type, M){
  const ks = myCourses().filter(k => COURSE_LEVELS.some(([x]) => x === k)), CS = isObj(S.meta.courseSkip) ? clone(S.meta.courseSkip) : {};
  ks.forEach(k => { CS[k] = CS[k] || {}; r.topics.forEach(u => { const L = r.csOut[k] && r.csOut[k][u] ? [...r.csOut[k][u]] : (CS[k][u] || []); if (L.length) CS[k][u] = L; else delete CS[k][u]; }); });
  const mix = r.mix !== 'custom' ? (DOC_MIXES.find(m => m[0] === r.mix) || DOC_MIXES[0])[2] : null, picks = {}, short = [];
  ks.forEach(k => { const LV = {key:k}, skip = CS[k] || {};
    const pool = pool0.filter(q => r.topics.includes(q.topic || 'General') && r.types.includes(q.type) && r.levels.includes(heatOf(q)) && levelHas(q.courseLevels, LV) && lessonPass(q, r.lessons)
      && !qTopics(q).some(t => (skip[q.topic || 'General'] || []).includes(t)));
    const hp = docPickHeat(pool, r.topics, r.n, mix, r.heat); picks[k] = hp.out;
    if (hp.out.length < r.n || hp.short.length) short.push(`${COURSES[k].short}: ${hp.out.length < r.n ? `only ${hp.out.length} matched` : hp.short.map(([h, got, want]) => `${got} of ${want} ${LEVEL_LABEL[h].toLowerCase()}`).join(', ')}`); });
  if (!ks.some(k => picks[k].length)){ toast('No questions match those choices', 'error'); return; }
  if (!await keepCurrent()) return;
  S.meta.courseSkip = CS;
  S.meta.newDoc = Object.assign({}, M, {versions:r.versions, level:'each', n:r.n, heat:r.heat, perOn:r.perRow ? r.perOn : M.perOn, mix:r.mix});
  const ids = [], lv = {};
  ks.forEach(k => picks[k].forEach(q => { if (!ids.includes(q.id)) ids.push(q.id); (lv[q.id] = lv[q.id] || []).push(k); }));
  const heatPin = {}; ks.forEach(k => { heatPin[k] = {}; picks[k].forEach(q => { if (q.family) heatPin[k][q.id] = q.id; }); });
  const title = r.title.replace(/:\s*$/, '') || 'Unit test';
  startDoc({title, docType:type, directions:defaultConfig(S.bank, true).directions, versions:r.versions, seed:rollSeedWord(), selected:ids, lvOnly:lv, heatPin, assign:{}, overrides:{}, mods:[], target:'', courseLevel:'', period:'', perPin:{}, perVer:{},
    sections:defaultConfig(S.bank, true).sections.map(s => Object.assign({}, s, {count:0, levels:{mild:0, medium:0, spicy:0}})), answersAtEnd:'none', includeUnmatched:true,
    vis:defaultVis(), header:Object.assign({}, clone(S.config.header || {}), {fields:docFields(type)})});
  if (r.look || S.config.preview.look) ACT['apply-look']({dataset:{v:r.look}});
  let perMsg = '';
  if (r.perOn && perList().length > 1){ const c = S.config, Ps = perList();
    c.perVer = {}; S.meta.perLast = {mode:r.perMode, v:Object.assign({}, isObj(S.meta.perLast) && isObj(S.meta.perLast.v) ? S.meta.perLast.v : {}, Object.fromEntries(Ps.map(P => [P.p, r.versions])))};
    perAuto(r.perMode, S.ui.perSalt || 0, S.ui.perLoose); afterCfgChange(true);
    perMsg = ` Every period gets ${r.versions === 1 ? 'one version' : 'Versions A–' + LETTERS[r.versions - 1]}${r.perMode === 'tweak' ? ', tweaked where it can be' : r.perMode === 'scen' ? ', with its own scenarios' : ', with its own numbers'}.`; }
  toast(`Test ready: ${ks.map(k => `${COURSES[k].short} ${picks[k].length} questions`).join(', ')}.${perMsg}${short.length ? ' Short: ' + short.join('; ') + '.' : ''} Pick a course in “Printing for” to see its copy.`, short.length ? '' : 'success');
}
async function docReviewDialog(){
  if (S.dirty) regen();
  const v = S.gen[0]; if (!v || !v.count){ toast('Build or open a test first, then make its review sheet', 'error'); return; }
  const items = v.sections.flatMap(s => s.items), onTest = new Set(items.map(it => it.id));
  const r = await modal({title:`Review sheet for “${S.config.title || 'this test'}”`, wide:true,
    body:`<div class="grid gap-3">
      ${F('Title', `<input class="inp" id="rv-title" value="${esc('Review: ' + (S.config.title || 'Test'))}">`)}
      <fieldset class="fld"><legend class="fld-l">Questions</legend><div class="grid gap-2">
        <label class="tog items-start"><input type="radio" name="rv-m" value="similar" checked><span><b>Similar questions</b><span class="help" style="display:block">For each test question, a different question from your bank with the same topic and type (and topic or standard when possible). Students practice the skills without seeing the test.</span></span></label>
        <label class="tog items-start"><input type="radio" name="rv-m" value="same"><span><b>The same questions with new numbers</b><span class="help" style="display:block">A practice test. Calculations get new numbers; other questions repeat as written.</span></span></label></div></fieldset>
      <div class="grid sm:grid-cols-2 gap-3">${F('Extra practice per test question', `<select class="inp" id="rv-x"><option value="1">1 (same length as the test)</option><option value="2">2</option></select>`)}${F('Answers at the back', `<select class="inp" id="rv-ans"><option value="worked">Answers with worked solutions</option><option value="answers">Final answers only</option><option value="none">No answers</option></select>`)}</div>
      <p class="help m-0">The test stays as it is. The review opens in the generator, and both are kept in your library.</p></div>`,
    actions:[{label:'Cancel', value:null}, {label:'Make review sheet', kind:'primary', run:root => ({title:$('#rv-title', root).value.trim() || 'Review', mode:($('[name=rv-m]:checked', root) || {}).value || 'similar', x:+$('#rv-x', root).value || 1, ans:$('#rv-ans', root).value})}]});
  if (!r) return;
  const base = clone(effectiveCfg());
  if (!await keepCurrent()) return;
  let picked = [], reused = 0; const taken = new Set();
  const stdSet = q => new Set(String(q.standards || '').split(',').map(s => s.trim()).filter(Boolean));
  items.forEach(it => {
    const q = S.bank.find(x => x.id === it.id) || it.q;
    for (let k = 0; k < r.x; k++){
      if (r.mode === 'same' && k === 0 && qPrac(q)){ picked.push(q.id); taken.add(q.id); continue; }
      const cands = S.bank.filter(x => !x.retired && qPrac(x) && !onTest.has(x.id) && !taken.has(x.id) && x.type === q.type && (x.topic || '') === (q.topic || ''));
      const st = stdSet(q), best = cands.filter(x => [...stdSet(x)].some(s => st.has(s))), sameL = qTopics(q).length ? cands.filter(x => topicsOverlap(q, x)) : [];
      const pool = sameL.length ? sameL : best.length ? best : cands; // a shared topic first, then the same standard
      if (pool.length){ const n = pool[Math.floor(Math.random() * pool.length)]; picked.push(n.id); taken.add(n.id); }
      else if (!taken.has(q.id) && qPrac(q)){ picked.push(q.id); taken.add(q.id); reused++; }
    }
  });
  const sections = (base.sections || []).map(s => Object.assign({}, s, {count:0, levels:{mild:0, medium:0, spicy:0}}));
  startDoc(Object.assign({}, base, {title:r.title, docType:'review', directions:DOC_DIRECTIONS.review, versions:1, seed:rollSeedWord(), selected:picked, assign:{}, mods:[], target:'', sections, answersAtEnd:r.ans, avoidUsed:false,
    overrides:r.mode === 'same' ? (base.overrides || {}) : {}, vis:Object.assign({}, base.vis, {totalPoints:false, version:false}), header:Object.assign({}, base.header || {}, {fields:docFields('review')})}));
  toast(`Review sheet ready with ${picked.length} questions.${r.mode === 'similar' && reused ? ` ${reused} had no similar question in your bank, so they repeat with new numbers.` : ''}`, 'success');
}
Object.assign(ACT, {
  'doc-type':b => setDocType(b.dataset.t),
  'doc-new':b => docNewDialog(b.dataset.t || 'homework', b.dataset.unit ? [b.dataset.unit] : null),
  'doc-review':() => docReviewDialog(),
});
document.addEventListener('toggle', e => { if (e.target && e.target.id === 'levels-card') S.ui.lvlOpen = e.target.open; }, true);

/* ---------- My tests: several tests in progress at once, and every saved test, in one place ----------
   The test open in the generator is S.config (its draft id S.meta.draftId). Other tests in progress wait in S.meta.drafts,
   so starting or opening a test never loses the one that was open. Saved and given tests stay in the library (S.history). */
const DRAFT_MAX = 40;
function draftsList(){ if (!Array.isArray(S.meta.drafts)) S.meta.drafts = []; return S.meta.drafts; }
function draftCur(){ if (!S.meta.draftId) S.meta.draftId = uid(); return S.meta.draftId; }
const draftTitle = c => String((c && c.saveName) || '').trim() || (c && c.title) || 'Untitled test';
const draftCount = c => ((c && c.selected) || []).length;
const draftUnits = c => { const by = new Map(S.bank.map(q => [q.id, q])); return [...new Set(((c && c.selected) || []).map(id => (by.get(id) || {}).topic).filter(Boolean))]; };
// Is there anything in the generator worth keeping?
function draftWorthKeeping(){ return draftCount(S.config) > 0 && !untouchedSample(); }
// Put the open test away with the other tests in progress
function draftStash(){
  if (!draftWorthKeeping()) return false;
  if (draftSaved(S.config)){ S.meta.drafts = draftsList().filter(x => x.id !== draftCur()); return false; } // unchanged since it was saved: the library has it
  const d = {id:draftCur(), config:clone(S.config), libId:S.ui.libId || null, at:new Date().toISOString()}, js = JSON.stringify(d.config);
  S.meta.drafts = [d].concat(draftsList().filter(x => x.id !== d.id && JSON.stringify(x.config) !== js)).slice(0, DRAFT_MAX); // the same test parked twice is kept once
  return true;
}
/* Is this setup already in the library, unchanged? A test built for several periods is saved as one copy per period, so the
   All tab (or a period tab) matches no single copy: it is saved when every period it builds has a copy with the same setup.
   Opening a saved period copy used to park the test under In progress each time, so one exam showed up there three times.
   Only settings that print nothing (the library name, skipped questions) and settings added since the copy was saved, at their
   defaults, may differ. */
const DRAFT_QUIET = new Set(['saveName', 'exclude', 'avoidUsed']);
function draftSameAs(e, cfg){
  if (!e || !e.config) return false;
  const a = e.config, d = defaultConfig(S.bank, true), j = v => JSON.stringify(v === '' ? undefined : v);
  if (Object.keys(Object.assign({}, a, cfg)).every(k => DRAFT_QUIET.has(k) || j(a[k]) === j(cfg[k]) || (a[k] === undefined && j(cfg[k]) === j(d[k])) || (cfg[k] === undefined && j(a[k]) === j(d[k])))) return true;
  // a setting changed, but if every version prints exactly the same page, the library already has this test
  try { const P = (G, c) => hashStr(G.map(v => examHTML(v, c)).join('\u0001')), G = gensCached(S.bank.map(normalizeQuestion), cfg), L = libGens(e);
    return !!G.length && G.length === L.length && P(G, cfg) === P(L, a); } catch { return false; }
}
function draftSaved(cfg){
  if (!cfg || !draftCount(cfg)) return false;
  const was = S.config; S.config = cfg;
  try {
    if (typeof perBuilt === 'function' && perBuilt(cfg)){ const old = perSaved(cfg), snaps = perSnaps();
      return !!snaps.length && snaps.every(({P, cfg:c}) => draftSameAs(old.find(x => x.config.period === P.p), c)); }
    const c = clone(effectiveCfg()); return draftSameAs(S.history.find(x => x.config && x.config.seed === c.seed), c);
  } catch { return false; } finally { S.config = was; }
}
// Take out tests in progress that are only a saved test again (or the same test twice). Nothing is lost: the library has them.
function draftPrune(){
  const seen = new Set(), L = draftsList(), keep = L.filter(d => { const js = JSON.stringify(d.config); if (seen.has(js)) return false; seen.add(js); return !draftSaved(d.config); });
  if (keep.length !== L.length){ S.meta.drafts = keep; saveSoon(); }
  return L.length - keep.length;
}
// Load a config into the generator as the open test
function draftLoad(cfg, id, libId){
  S.config = deepMerge(defaultConfig(S.bank, true), migrateCfg(clone(cfg))); delete S.config.exclude;
  S.meta.draftId = id || uid(); S.ui.libId = libId || null; S.ui.ver = 'A'; S.dirty = true; regen(); saveSoon(); setWs('gen');
}
function draftOpen(id){
  if (id === S.meta.draftId) { setWs('gen'); return; }
  const d = draftsList().find(x => x.id === id); if (!d) return;
  const kept = draftStash();
  S.meta.drafts = draftsList().filter(x => x.id !== id);
  draftLoad(d.config, d.id, d.libId);
  toast(`Opened “${draftTitle(d.config)}”${kept ? '. The other test waits in My tests.' : ''}`, 'success');
}
// A copy of a test, as a new test in progress. fresh: also swap questions your data says to replace, and label it for this school year
function draftCopyCfg(cfg, title, fresh){
  const c = clone(cfg); delete c.exclude;
  reseed(c); c.rerolls = {};
  c.saveName = fresh ? `${title.replace(/\s*\((?:\d{4}[–-]\d{2}|copy)\)$/, '')} (${schoolYear(new Date())})` : `${title} (copy)`;
  let swaps = [];
  if (fresh){
    const sel = new Set(c.selected || []), by = new Map(S.bank.map(q => [q.id, q]));
    c.selected = (c.selected || []).map(id => {
      const q = by.get(id); if (!q) return id;
      let v; try { v = quality(id).verdict; } catch { v = ''; }
      if (v !== 'replace') return id;
      const pts = questionPoints(q), fam = q.family ? S.bank.filter(x => x.family === q.family) : [];
      const pool = fam.concat(S.bank.filter(x => (x.topic || '') === (q.topic || '') && x.type === q.type)).filter(x => x.id !== id && !x.retired && !sel.has(x.id));
      const alt = pool.sort((a, b) => Math.abs(questionPoints(a) - pts) - Math.abs(questionPoints(b) - pts))[0];
      if (!alt) return id;
      sel.add(alt.id); swaps.push([q.title, alt.title]);
      [c.assign, c.ptsQ].forEach(m => { if (m && m[id] != null){ m[alt.id] = m[id]; delete m[id]; } });
      return alt.id; });
  }
  return {cfg:c, swaps};
}
function draftCopyOpen(cfg, title, fresh){
  const {cfg:c, swaps} = draftCopyCfg(cfg, title, fresh);
  draftStash(); draftLoad(c, uid(), null);
  if (fresh && c.perMode === 'scen' && typeof perAuto === 'function'){ perAuto('scen', Date.now() % 1000, !!S.ui.perLoose); afterCfgChange(true); }
  toast(fresh ? `Ready for ${schoolYear(new Date())}: new numbers${swaps.length ? `, and ${swaps.length} question${swaps.length === 1 ? '' : 's'} your data said to replace ${swaps.length === 1 ? 'was' : 'were'} swapped` : ''}. The original is unchanged.` : 'Copy ready, with new numbers. The original is unchanged.', 'success');
}

// Done with a test: save it to the library (marked given today, unless it already has a date), take it off the tabs,
// and open the next test in progress, or a blank one. It opens again from My tests or the Library.
async function draftPutAway(id){
  const back = id && id !== S.meta.draftId && draftsList().some(d => d.id === id) ? S.meta.draftId : null;
  if (back){ const d = draftsList().find(x => x.id === id); draftStash(); S.meta.drafts = draftsList().filter(x => x.id !== id); draftLoad(d.config, d.id, d.libId); }
  if (S.dirty) regen();
  const title = draftTitle(S.config);
  if (draftCount(S.config)){
    const grp = typeof perBuilt === 'function' && perBuilt();
    const same = () => grp ? perSavedSame() : (e => e && e.config && JSON.stringify(e.config) === JSON.stringify(clone(effectiveCfg())))(libById(S.ui.libId));
    if (!same()){ if (grp) await perSaveToLibrary(); else await saveToLibrary(); }
    if (!same()){ if (back) draftOpen(back); return; } // the teacher kept the saved copy as it was: nothing is put away
    const E = grp ? perSaved(S.config).filter(x => perOn().some(P => P.p === x.config.period)) : [libById(S.ui.libId)].filter(Boolean);
    E.forEach(x => { if (!x.given) x.given = localDay(); }); S.statsDirty = true;
  }
  S.meta.drafts = draftsList().filter(x => x.id !== S.meta.draftId);
  const next = (back && draftsList().find(x => x.id === back)) || draftsList()[0];
  if (next){ S.meta.drafts = draftsList().filter(x => x.id !== next.id); draftLoad(next.config, next.id, next.libId); }
  else { S.meta.draftId = uid(); startDoc({title:'Untitled test', subtitle:'', docType:'test', versions:2, seed:rollSeedWord(), selected:[], assign:{}, overrides:{}, mods:[], target:'', courseLevel:'', period:'', perPin:{}, perVer:{}, sections:[], manualOrder:true, keepOrder:true}); S.ui.tab = 'questions'; }
  saveSoon(); renderCfg(); renderToolbar();
  toast(`Put “${title}” away. Open it again any time from My tests or the Library.`, 'success');
}

/* ----- The strip of tests in progress above the preview ----- */
let draftPruned = false;
function draftStripHTML(){
  if (!draftPruned && S.bank.length){ draftPruned = true; draftPrune(); }
  const L = draftsList(); if (!L.length && !draftWorthKeeping()) return '';
  const x = (id, t) => `<button class="ds-x" data-act="ds-away" data-id="${esc(id)}" title="Done with “${esc(t)}”: save it to the library as given and take it off these tabs" aria-label="Put “${esc(t)}” away">×</button>`;
  const cur = `<span class="ds-tw on"><span class="ds-tab on" aria-current="true" title="${esc(draftTitle(S.config))}">${esc(draftTitle(S.config))}</span>${draftWorthKeeping() ? x(draftCur(), draftTitle(S.config)) : ''}</span>`;
  const others = L.slice(0, 4).map(d => `<span class="ds-tw"><button class="ds-tab" data-act="ds-open" data-id="${esc(d.id)}" title="Open “${esc(draftTitle(d.config))}”. This test stays in My tests.">${esc(draftTitle(d.config))}</button>${x(d.id, draftTitle(d.config))}</span>`).join('');
  return `<div class="ds-strip" role="group" aria-label="Tests in progress">${cur}${others}${L.length > 4 ? `<button class="ds-more" data-act="my-tests">+${L.length - 4} more</button>` : ''}<button class="ds-new" data-act="mt-new" title="Start a new test. This one stays in My tests.">+ New</button><button class="ds-all" data-act="my-tests">My tests</button></div>`;
}

/* ----- My tests ----- */
function mtCardHTML(o){
  return `<div class="mt-card${o.cur ? ' cur' : ''}"><div class="mt-t">${esc(o.title)}${o.cur ? ' <span class="chip" style="background:var(--soft);color:var(--brand)">open now</span>' : ''}</div>
    <div class="help">${esc(o.meta)}</div>${o.units ? `<div class="mt-u">${esc(o.units)}</div>` : ''}
    <div class="mt-b">${mtBtns(o.btns)}</div></div>`;
}
// A card shows its main action; the rest (copy, rename, archive…) sit in one ⋯ menu
function mtBtns(b){
  if (!Array.isArray(b)) return b;
  const [first, ...rest] = b;
  return first + (rest.length ? `<details class="menu mt-more"><summary class="btn sm" aria-haspopup="menu" aria-label="More for this test" title="Copy, rename and more">⋯</summary><div class="menu-pop" role="menu">${rest.map(x => x.replace('class="btn sm"', 'role="menuitem"')).join('')}</div></details>` : '');
}
function myTestsHTML(){
  const qy = String(S.ui.mtq || '').toLowerCase(), arch = !!S.ui.mtArch, hit = s => !qy || s.toLowerCase().includes(qy);
  const ago = iso => fmtDate(iso);
  const B = (act, l, id, x = '') => `<button class="btn sm" data-act="${act}" data-id="${esc(id)}"${x}>${l}</button>`;
  const draftCards = [], tmOn = typeof tmSpace === 'function' && !!tmSpace() && CS.on;
  if (draftWorthKeepingUnsaved()) draftCards.push({cur:true, title:draftTitle(S.config), meta:`${draftCount(S.config)} questions · in the generator`, units:draftUnits(S.config).join(', '),
    btns:[B('mt-go', 'Go to it', 'cur'), B('ds-away', 'Done, put away', draftCur(), ' title="Save it to the library as given and take it off the generator’s tabs"'), B('mt-copy-cur', 'Make a copy', 'cur'), B('mt-ren-cur', 'Rename', 'cur')].concat(tmOn ? [B('tm-share', 'Share with team', 'cur')] : [])});
  draftsList().forEach(d => draftCards.push({title:draftTitle(d.config), meta:`${draftCount(d.config)} questions · edited ${ago(d.at)}`, units:draftUnits(d.config).join(', '),
    btns:[B('ds-open', 'Open', d.id), B('mt-copy-d', 'Make a copy', d.id), B('mt-ren-d', 'Rename', d.id), B('mt-del-d', 'Remove', d.id)]}));
  const dc = draftCards.filter(o => hit(o.title + ' ' + o.units));
  const libs = S.history.filter(h => h.config && !!h.archived === arch).filter(h => hit([h.title, h.className, h.notes].join(' ') + ' ' + draftUnits(h.config).join(' ')));
  // copies of one test (one per period or course) are one card; a search that matches any copy shows the test
  const show = new Set(libs), fams = libFamilies(S.history.filter(h => h.config && !!h.archived === arch)).filter(G => G.es.some(e => show.has(e)));
  const lc = fams.map(G => { if (G.es.length > 1) return {fam:G};
    const h = G.es[0]; return {title:h.title, meta:`${h.ids.length} questions · ${libPtsTxt(h) ? libPtsTxt(h) + ' pts · ' : ''}${typeof perSetTxt === 'function' && perSetTxt(h.config) ? perSetTxt(h.config).slice(3) + ' · ' : ''}${h.className ? h.className + ' · ' : ''}saved ${ago(h.given || h.date)}`, units:draftUnits(h.config).join(', '),
    btns:[B('mt-open', 'Open', h.id)].concat(h.config.period ? [B('mt-pers', 'Periods…', h.id, ' title="Pick the courses and periods this test is for"')] : [], [B('mt-copy', 'Make a copy', h.id), B('mt-fresh', 'Copy for next year', h.id, ' title="New numbers, this school year in the name, and questions your data says to replace swapped for similar ones"'), B('mt-ren', 'Rename', h.id)], tmOn ? [B('tm-share', 'Share with team', 'h:' + h.id)] : [], [B('mt-arch', arch ? 'Unarchive' : 'Archive', h.id)])}; });
  lc.forEach(o => { if (o.fam) o.fam.units = draftUnits(o.fam.es[0].config).join(', '); });
  const card = o => o.fam ? mtFamCardHTML(o.fam, B, arch, tmOn) : mtCardHTML(o);
  const nArch = libFamilies(S.history.filter(h => h.config && h.archived)).length;
  return `<div class="grid gap-3"><div class="flex gap-2 items-center flex-wrap"><button class="btn primary" data-act="mt-new">+ New test</button>${qy || draftCards.length + S.history.filter(h => h.config).length > 6 ? `<input class="inp mt-q" type="search" placeholder="Search by title, unit or class" value="${esc(S.ui.mtq || '')}" aria-label="Search my tests" style="max-width:320px">` : ''}</div>
    <section><h3 class="mt-h">In progress <span class="help">(${dc.length})</span></h3>${dc.length ? `<div class="mt-grid">${dc.map(mtCardHTML).join('')}</div>` : '<p class="help m-0">Nothing in progress. Start a new test, or copy one below.</p>'}</section>
    <section><h3 class="mt-h">${arch ? 'Archived' : 'Saved and given'} <span class="help">(${lc.length})</span>${nArch || arch ? ` <button class="linkbtn" data-act="mt-arch-tog">${arch ? 'Back to saved tests' : `Show archived (${nArch})`}</button>` : ''}</h3>${lc.length ? `<div class="mt-grid">${lc.map(card).join('')}</div>` : `<p class="help m-0">${arch ? 'Nothing archived.' : 'Tests you save or give show up here, with their grades.'}</p>`}</section></div>`;
}
/* ----- One test, its periods inside. A test given to several periods is saved as one copy per period (own seed, numbers, keys
   and grades, PR 239). My tests shows it as one card, and its Periods… dialog picks the courses and periods it is for: ticking a
   period saves that period's copy (the numbers its tab prints), unticking archives the copy. Grades are never touched. ----- */
const mtFamKey = c => c && typeof perBase === 'function' && perBase(c) ? `${c.docType || 'test'}|${perBase(c)}` : '';
// The family of a copy, with archived copies (so a period ticked again gets its old copy, numbers and grades back)
function mtFamAll(e){ const k = libFamKey(e); return S.history.filter(x => x.config && libFamKey(x) === k); }
function mtFamCardHTML(G, B, arch, tmOn){
  const es = G.es, e0 = es.find(e => e.id === S.ui.libId) || es[0], open = mtFamKey(S.config) === libFamKey(e0) && !draftWorthKeepingUnsaved();
  const pts = [...new Set(es.map(libPtsTxt).filter(Boolean))], dates = es.map(e => String(e.given || e.date || '')).filter(Boolean).sort();
  let lastK = null;
  const chips = es.map(e => { const k = e.config.courseLevel || '', gap = lastK !== null && lastK !== k; lastK = k; return `<button class="mt-per${gap ? ' gap' : ''}${e.id === S.ui.libId && open ? ' on' : ''}" data-act="mt-open" data-id="${esc(e.id)}" title="Open the ${esc(libCopyLab(e))} copy: its own numbers, keys and grades">${esc(libCopyLab(e))}</button>`; }).join('');
  return `<div class="mt-card${open ? ' cur' : ''}"><div class="mt-t">${esc(G.title)}${open ? ' <span class="chip" style="background:var(--soft);color:var(--brand)">open now</span>' : ''}</div>
    <div class="help">${esc(`${e0.ids.length} questions · ${pts.length ? pts.join(' or ') + ' pts · ' : ''}${es.length} ${arch ? 'archived ' : ''}cop${es.length === 1 ? 'y' : 'ies'} · ${dates.length ? (es.some(e => e.given) ? 'given ' : 'saved ') + fmtDate(dates[dates.length - 1]) : ''}`)}</div>
    <div class="mt-pers" role="group" aria-label="Copies of this test">${chips}</div>${G.units ? `<div class="mt-u">${esc(G.units)}</div>` : ''}
    <div class="mt-b">${B('mt-open', 'Open', e0.id)}${mtBtns([B('mt-pers', 'Periods…', e0.id, ' title="Pick the courses and periods this test is for"'), B('mt-copy', 'Make a copy', e0.id), B('mt-fresh', 'Copy for next year', e0.id, ' title="New numbers, this school year in the name, and questions your data says to replace swapped for similar ones"'), B('mt-ren-f', 'Rename', e0.id)].concat(tmOn ? [B('tm-share', 'Share with team', 'h:' + e0.id)] : [], [B('mt-arch-f', arch ? 'Unarchive' : 'Archive', e0.id)]))}</div></div>`;
}
// The open test has changes the library doesn't have yet
function draftWorthKeepingUnsaved(){ return draftWorthKeeping() && !draftSaved(S.config); }
function mtRenameFam(e, n){
  mtFamAll(e).forEach(x => { const suf = x.title.slice(libBaseTitle(x.title).length); x.title = n + (suf || ''); if (x.config) x.config.saveName = n; });
  if (mtFamKey(S.config) === libFamKey(e)) S.config.saveName = n;
}
// Build one period's copy from a copy of the same test (the same course's first), the way its period tab prints it
function mtPerCopy(src, P){
  const cfg = perApply(clone(src.config), P); cfg.course = `${COURSES[P.k].name}, ${P.p}`;
  const bank = libBank(src), byId = new Map(S.bank.map(q => [q.id, q])); bank.forEach(q => { if (!byId.has(q.id)) S.bank.push(normalizeQuestion(clone(q))); });
  const G = gensCached(S.bank.map(normalizeQuestion), cfg); if (!G.length) return null;
  const ids = [...new Set(G.flatMap(v => v.sections.flatMap(x => x.items.map(it => it.id))))], use = new Set(ids.concat(cfg.selected || [])), ro = perRoster(P);
  return {id:uid(), className:ro ? ro.name : '', notes:'', date:new Date().toISOString(), title:`${libBaseTitle(src.title)} (${P.p})`, seed:cfg.seed, versions:G.length, ids, total:G[0].total, config:cfg, bank:clone(S.bank.filter(q => use.has(q.id)))};
}
const mtGraded = e => Object.keys(S.grades).some(k => k.startsWith(e.config.seed + '|') && ((S.grades[k] || {}).students || []).length);
async function mtPeriodsDialog(id){
  const e = libById(id); if (!e || !e.config) return;
  const Ps = typeof perList === 'function' ? perList() : [];
  if (Ps.length < 2){ toast('Set your class periods first: Settings, Courses I teach.', 'error'); return; }
  const all = mtFamAll(e), live = p => all.find(x => x.config.period === p && !x.archived && !/-MU\d+$/.test(x.config.seed || '')), any = p => all.find(x => x.config.period === p && !/-MU\d+$/.test(x.config.seed || ''));
  const ks = [...new Set(Ps.map(P => P.k))], title = libBaseTitle((all.find(x => x.config.period) || e).title);
  const row = P => { const x = any(P.p), g = x && mtGraded(x);
    return `<label class="tog mt-pp"><input type="checkbox" data-p="${esc(P.p)}"${live(P.p) ? ' checked' : ''}>${esc(P.p)}<span class="help">${x ? (x.archived ? 'archived copy' + (g ? ', has grades' : '') : g ? 'has grades' : 'saved') : 'no copy yet'}</span></label>`; };
  const r = await modal({title:`Periods for “${title}”`, body:`<div class="grid gap-3"><p class="help m-0">Each period gets its own copy: its own numbers, answer keys and grades. Ticking a period saves its copy with the numbers its tab prints. Unticking archives the copy; its grades stay.</p>
    ${ks.map(k => `<fieldset class="mt-pg"><legend><label class="tog"><input type="checkbox" data-k="${esc(k)}"${Ps.filter(P => P.k === k).every(P => live(P.p)) ? ' checked' : ''}><b>${esc(COURSES[k].name)}</b></label></legend>${Ps.filter(P => P.k === k).map(row).join('')}</fieldset>`).join('')}</div>`,
    onOpen:root => root.addEventListener('change', ev => { const t = ev.target;
      if (t.dataset.k){ $$('input[data-p]', t.closest('fieldset')).forEach(x => { x.checked = t.checked; }); }
      $$('fieldset.mt-pg', root).forEach(f => { const L = $$('input[data-p]', f), c = $('input[data-k]', f); c.checked = L.every(x => x.checked); c.indeterminate = !c.checked && L.some(x => x.checked); }); }),
    actions:[{label:'Cancel', value:null}, {label:'Save', kind:'primary', run:root => $$('input[data-p]', root).filter(x => x.checked).map(x => x.dataset.p)}]});
  if (!r) return;
  if (!r.length){ toast('Pick at least one period. To put the whole test away, use Archive.', 'error'); return mtPeriodsDialog(id); }
  const on = new Set(r), add = Ps.filter(P => on.has(P.p) && !live(P.p)), drop = Ps.filter(P => !on.has(P.p) && live(P.p));
  const gDrop = drop.filter(P => mtGraded(live(P.p)));
  if (gDrop.length && !await confirmBox('Archive copies that have grades?', `${perAnd(gDrop.map(P => P.tab))} ${gDrop.length === 1 ? 'has' : 'have'} grades. The copy is archived, not deleted: its grades stay, and ticking the period again brings it back.`, 'Archive')) return;
  const back = [], made = [], failed = [];
  add.forEach(P => { const old = any(P.p); if (old){ old.archived = false; back.push(P.tab); return; }
    const src = all.find(x => x.config.period && x.config.courseLevel === P.k && !x.archived) || all.find(x => x.config.courseLevel === P.k && !x.archived) || all.find(x => x.config.period && !x.archived) || e;
    const n = mtPerCopy(src, P); if (n){ S.history.unshift(n); made.push(P.tab); } else failed.push(P.tab); });
  drop.forEach(P => { live(P.p).archived = true; });
  // every copy remembers the periods the test is for, so Build for all periods builds just those
  const skip = Ps.filter(P => !on.has(P.p)).map(P => P.p), mark = c => { c.perSkip = skip.slice(); c.perSkipLv = perLv(c); };
  mtFamAll(e).forEach(x => mark(x.config));
  if (mtFamKey(S.config) === libFamKey(e)){ mark(S.config); S.dirty = true; }
  S.statsDirty = true; saveSoon();
  const say = [made.length ? `Saved ${perAnd(made)}` : '', back.length ? `brought back ${perAnd(back)}` : '', drop.length ? `archived ${perAnd(drop.map(P => P.tab))}` : ''].filter(Boolean).join(', ');
  if (say) toast(say.charAt(0).toUpperCase() + say.slice(1) + '.', 'success');
  if (failed.length) toast(`Couldn’t build ${perAnd(failed)}: open the test and use Build for all periods.`, 'error');
  if (S.ui.ws === 'gen') renderCfg(); else if (S.ui.ws === 'lib') renderLib();
  if (MT_ROOT) mtRefresh(); else myTestsOpen();
}
let MT_ROOT = null;
function mtRefresh(){ if (MT_ROOT && MT_ROOT.isConnected){ const b = $('#mt-body', MT_ROOT); if (b) b.innerHTML = myTestsHTML(); } }
async function myTestsOpen(){
  if (S.dirty) regen();
  draftPrune();
  await modal({title:'My tests', wide:true, body:`<div id="mt-body">${myTestsHTML()}</div>`,
    onOpen:root => { MT_ROOT = root; root.addEventListener('input', e => { if (e.target.classList.contains('mt-q')){ S.ui.mtq = e.target.value; const pos = e.target.selectionStart; mtRefresh(); const f = $('.mt-q', root); if (f){ f.focus(); try { f.setSelectionRange(pos, pos); } catch {} } } }); },
    actions:[{label:'Close', kind:'primary', value:true}]});
  MT_ROOT = null;
}
// Close My tests (only one dialog shows at a time), so another dialog or the generator can take over
function mtExit(){ if (MT_ROOT && MT_ROOT.isConnected){ const b = $('[data-mi]', MT_ROOT); MT_ROOT = null; if (b) b.click(); } }
async function mtRename(cur){
  const r = await modal({title:'Rename', body:`<label class="fld m-0"><span class="fld-l">Name in My tests and the library (never printed)</span><input class="inp" id="mt-rn" maxlength="120" value="${esc(cur)}"></label>`,
    onOpen:root => { const f = $('#mt-rn', root); f.focus(); f.select(); }, actions:[{label:'Cancel', value:null}, {label:'Rename', kind:'primary', run:root => $('#mt-rn', root).value.trim()}]});
  return r || null;
}
// New test: blank, a copy of a past test, from a preset, or let PhysGen pick the questions
async function newTestDialog(){
  const past = S.history.filter(h => h.config && !h.archived).slice(0, 60), drafts = draftsList();
  const opt = (v, t, d) => `<label class="per-opt"><input type="radio" name="nt" value="${v}"${v === 'pick' ? ' checked' : ''}><span><b>${t}</b><span class="help block">${d}</span></span></label>`;
  const r = await modal({title:'New test', wide:true, body:`<div class="grid gap-2"><p class="help m-0">${draftWorthKeeping() ? `“${esc(draftTitle(S.config))}” stays in My tests, so nothing is lost.` : 'Pick how to start.'}</p>
    ${opt('pick', 'Let EZA Physics pick the questions', 'Choose the units, how many questions, the mix and the class level. Ready to print in one step.')}
    ${opt('blank', 'Blank test', 'Start empty and add each question yourself.')}
    ${past.length || drafts.length ? opt('copy', 'Start from a past test', 'A copy with new numbers. Change anything; the original stays as it was.') + `<select class="inp" id="nt-src" aria-label="Which test to start from" style="margin-left:30px;width:calc(100% - 30px)">${past.map(h => `<option value="h:${esc(h.id)}">${esc(h.title)} · ${fmtDate(h.given || h.date)}</option>`).join('')}${drafts.map(d => `<option value="d:${esc(d.id)}">${esc(draftTitle(d.config))} · in progress</option>`).join('')}</select><label class="tog" style="margin-left:30px"><input type="checkbox" id="nt-fresh">Copy for next year: swap questions your data says to replace</label>` : ''}
    ${(S.presets || []).length ? opt('preset', 'From one of your presets', 'Your saved setup: versions, sections, style and level.') + `<select class="inp" id="nt-pre" aria-label="Which preset" style="margin-left:30px;width:calc(100% - 30px)">${S.presets.map((p, i) => `<option value="${i}">${esc(p.name)}</option>`).join('')}</select>` : ''}</div>`,
    // a click (not arrow keys, which also select a radio) on "pick" or "blank" starts right away: there is nothing more to choose
    onOpen:root => { let went = false; root.addEventListener('click', e => { const o = e.target.closest && e.target.closest('.per-opt'), x = o && $('input[name="nt"]', o);
        if (went || !x || e.detail < 1 || (x.value !== 'pick' && x.value !== 'blank')) return; went = true; x.checked = true; const go = $('[data-mi="1"]', root); setTimeout(() => { if (go && go.isConnected) go.click(); }, 120); });
      root.addEventListener('change', e => { if (e.target.id === 'nt-src' || e.target.id === 'nt-fresh'){ const x = $('input[name="nt"][value="copy"]', root); if (x) x.checked = true; } if (e.target.id === 'nt-pre'){ const x = $('input[name="nt"][value="preset"]', root); if (x) x.checked = true; } }); },
    actions:[{label:'Cancel', value:null}, {label:'Start', kind:'primary', run:root => ({v:($('input[name="nt"]:checked', root) || {}).value, src:($('#nt-src', root) || {}).value, fresh:!!($('#nt-fresh', root) || {}).checked, pre:($('#nt-pre', root) || {}).value})}]});
  if (!r || !r.v) return;
  if (r.v === 'pick'){ draftStash(); S.meta.draftId = uid(); return docNewDialog('test'); }
  if (r.v === 'blank'){ draftStash(); S.meta.draftId = uid();
    startDoc({title:'Untitled test', subtitle:'', docType:'test', versions:2, seed:rollSeedWord(), selected:[], assign:{}, overrides:{}, mods:[], target:'', courseLevel:'', period:'', perPin:{}, perVer:{}, sections:[], manualOrder:true, keepOrder:true});
    S.ui.tab = 'questions'; renderCfg(); toast('Blank test ready. Drag problems onto it, or press Add.', 'success'); return; }
  if (r.v === 'copy' && r.src){ const [k, id] = [r.src.slice(0, 1), r.src.slice(2)];
    if (k === 'h'){ const e = libById(id); if (e) { libBank(e).forEach(q => { if (!S.bank.some(x => x.id === q.id)) S.bank.push(normalizeQuestion(clone(q))); }); draftCopyOpen(e.config, e.title, r.fresh); } }
    else { const d = draftsList().find(x => x.id === id); if (d) draftCopyOpen(d.config, draftTitle(d.config), r.fresh); }
    return; }
  if (r.v === 'preset' && r.pre != null){ draftStash(); S.meta.draftId = uid(); ACT['preset-load']({dataset:{i:r.pre}}); }
}
Object.assign(ACT, {
  'my-tests':() => myTestsOpen(),
  'mt-new':() => { mtExit(); newTestDialog(); },
  'ds-open':b => { mtExit(); draftOpen(b.dataset.id); },
  'ds-away':b => { mtExit(); draftPutAway(b.dataset.id); },
  'mt-go':() => { mtExit(); setWs('gen'); },
  'mt-open':async b => { mtExit(); const e = libById(b.dataset.id); if (!e) return; draftStash(); S.meta.draftId = uid(); openFromLibrary(e, 'open'); },
  'mt-copy':b => { const e = libById(b.dataset.id); if (!e) return; mtExit(); libBank(e).forEach(q => { if (!S.bank.some(x => x.id === q.id)) S.bank.push(normalizeQuestion(clone(q))); }); draftCopyOpen(e.config, e.title, false); },
  'mt-fresh':b => { const e = libById(b.dataset.id); if (!e) return; mtExit(); libBank(e).forEach(q => { if (!S.bank.some(x => x.id === q.id)) S.bank.push(normalizeQuestion(clone(q))); }); draftCopyOpen(e.config, e.title, true); },
  'mt-copy-d':b => { const x = draftsList().find(d => d.id === b.dataset.id); if (!x) return; mtExit(); draftCopyOpen(x.config, draftTitle(x.config), false); },
  'mt-copy-cur':() => { mtExit(); draftCopyOpen(S.config, draftTitle(S.config), false); },
  'mt-ren':async b => { const e = libById(b.dataset.id); if (!e) return; mtExit(); const n = await mtRename(e.title); if (!n) return; e.title = n; saveSoon(); myTestsOpen(); },
  'mt-ren-d':async b => { const x = draftsList().find(d => d.id === b.dataset.id); if (!x) return; mtExit(); const n = await mtRename(draftTitle(x.config)); if (!n) return; x.config.saveName = n; saveSoon(); myTestsOpen(); },
  'mt-ren-cur':async () => { mtExit(); const n = await mtRename(draftTitle(S.config)); if (!n) return; S.config.saveName = n; saveSoon(); renderToolbar(); myTestsOpen(); },
  'mt-del-d':async b => { const x = draftsList().find(d => d.id === b.dataset.id); if (!x) return; mtExit();
    if (!await confirmBox('Remove this test in progress?', `“${draftTitle(x.config)}” will be removed from My tests. Its questions stay in your bank.${x.libId ? ' The copy saved in your library stays too.' : ''}`, 'Remove', true)) return myTestsOpen();
    S.meta.drafts = draftsList().filter(d => d.id !== x.id); saveSoon(); myTestsOpen(); },
  'mt-arch':b => { const e = libById(b.dataset.id); if (!e) return; e.archived = !e.archived; saveSoon(); mtRefresh(); toast(e.archived ? `Archived “${e.title}”. Show archived brings it back.` : `“${e.title}” is back with your saved tests`, 'success'); },
  'mt-arch-tog':() => { S.ui.mtArch = !S.ui.mtArch; mtRefresh(); },
  'mt-pers':b => { mtExit(); mtPeriodsDialog(b.dataset.id); },
  'mt-ren-f':async b => { const e = libById(b.dataset.id); if (!e) return; mtExit(); const n = await mtRename(libBaseTitle(e.title)); if (!n) return myTestsOpen(); mtRenameFam(e, n); saveSoon(); renderToolbar(); myTestsOpen(); },
  'mt-arch-f':b => { const e = libById(b.dataset.id); if (!e) return; const to = !e.archived, sk = new Set(e.config.perSkip || []), L = libFamOf(e).es.filter(x => to || !x.config || !x.config.period || !sk.has(x.config.period)); L.forEach(x => { x.archived = to; }); // unarchiving skips periods the test isn't for saveSoon(); mtRefresh();
    toast(to ? `Archived “${libBaseTitle(e.title)}” (${L.length} cop${L.length === 1 ? 'y' : 'ies'}). Show archived brings it back.` : `“${libBaseTitle(e.title)}” is back with your saved tests`, 'success'); },
});
