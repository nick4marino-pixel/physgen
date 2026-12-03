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
  c.docType = t;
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
    <div class="fld"><span class="fld-l">Look</span><div class="seg" role="group" aria-label="Overall look">${LOOKS.map(([k, l, d]) => `<button data-act="apply-look" data-v="${k}" aria-pressed="${(c.preview.look || '') === k}" title="${esc(d)}">${l}</button>`).join('')}</div></div>
    ${t !== 'test' ? F('Answers at the back for students', CSEL('answersAtEnd', c.answersAtEnd || 'answers', [['none', 'No answers'], ['answers', 'Final answers only'], ['worked', 'Answers with worked solutions']])) : ''}
    ${t === 'test' ? `<p class="help m-0 setup-also">From this test: <button class="linkbtn" data-act="doc-review" title="Practice questions that match this test, with answers at the back">review sheet</button> · <button class="linkbtn" data-act="practice" title="A self-checking web page: new numbers each try, worked examples, mastery">student practice page</button> · <button class="linkbtn" data-act="gm-from-test" title="The same units for review day, on the projector">review game</button></p>` : ''}`;
}
// The built-in example test that a new teacher sees first: replacing it needs no "keep it?" question
const SAMPLE_TITLE = 'Unit Exam: Motion, Forces & Energy';
function untouchedSample(){ return !S.ui.libId && S.config.title === SAMPLE_TITLE && S.config.seed === 'PHYS-10' && [S.bank, sampleBank().map(normalizeQuestion)].some(bk => JSON.stringify(S.config.selected || []) === JSON.stringify(starterPick(bk))); }
// Before replacing the setup, offer to keep the current one in the library
async function keepCurrent(){
  if (!(S.gen[0] || {}).count) return true;
  if (untouchedSample()) return true;
  const e = libById(S.ui.libId);
  if (e && e.config && JSON.stringify(e.config) === JSON.stringify(clone(effectiveCfg()))) return true;
  const r = await modal({title:`Keep “${S.config.title || 'the current ' + docName(S.config).toLowerCase()}”?`, body:`<p class="m-0">This replaces what’s in the generator. Save it to your library first so you can open it again later.</p>`,
    actions:[{label:'Cancel', value:null}, {label:'Don’t save', value:'skip'}, {label:'Save to library', kind:'primary', value:'save'}]});
  if (!r) return false;
  if (r === 'save'){ S.ui.libId = e ? e.id : null; await saveToLibrary(); }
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
  const byTopic = list => topics.map(t => shuffle(list.filter(q => (q.topic || 'General') === t), Math.random));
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
async function docNewDialog(type, units){
  const pool0 = S.bank.filter(q => !q.retired && (type === 'test' || qPrac(q)));
  const topics = unitsOf(pool0);
  const cnt = t => pool0.filter(q => (q.topic || 'General') === t).length;
  const chap = t => { const q = pool0.find(x => (x.topic || 'General') === t && x.chapters); return q ? String(q.chapters).replace(/\s*·\s*Team:.*$/, '') : ''; };
  const isHw = type === 'homework', M = isObj(S.meta.newDoc) ? S.meta.newDoc : {};
  const pre = new Set(units && units.length ? units : teachUnit() ? [teachUnit()] : []);
  const defV = isHw ? 1 : Math.max(1, Math.min(6, +M.versions || 2)), defMix = M.mix || 'balanced', defLv = (homeCourse() || M.level) || '';
  const prefix = isHw ? 'Homework: ' : 'Unit test: ';
  const r = await modal({title:isHw ? 'New homework set' : 'New test', wide:true,
    body:`<div class="grid gap-3 dn">
      <div class="grid sm:grid-cols-[1fr_110px] gap-2">${F('Title', `<input class="inp" id="dn-title" value="${prefix}" autocomplete="off">`)}${F('Problems', `<input class="inp" type="number" id="dn-n" min="1" max="60" value="${isHw ? 10 : (+M.n || 20)}">`)}</div>
      ${isHw ? '' : `<div class="grid sm:grid-cols-[minmax(0,1fr)_auto] gap-3 items-end"><div class="fld"><span class="fld-l" id="dn-vl">Versions</span><div class="seg" role="group" aria-labelledby="dn-vl" id="dn-v">${[1, 2, 3, 4, 5, 6].map(n => `<button type="button" data-n="${n}" aria-pressed="${n === defV}" title="${n === 1 ? 'One version' : n + ' versions, each with its own numbers and question order'}">${n === 1 ? 'A' : 'A–' + LETTERS[n - 1]}</button>`).join('')}</div></div>
        ${F('Class level', `<select class="inp" id="dn-lv" style="min-width:150px">${[['', 'All levels']].concat(COURSE_LEVELS.map(([k]) => [k, (levelOf({courseLevel:k, levelSet:S.config.levelSet}) || {}).name || k])).map(([k, l]) => `<option value="${k}"${k === defLv ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`)}</div>`}
      <fieldset class="fld"><legend class="fld-l">Units <button type="button" class="btn sm" style="margin-left:.5rem" onclick="const b=this.closest('fieldset').querySelectorAll('.dn-t'),on=[...b].some(c=>!c.checked);b.forEach(c=>{c.checked=on;c.dispatchEvent(new Event('change',{bubbles:true}))})">All / none</button></legend><div class="dn-units">${topics.map(t => `<label class="tog dn-u" title="${esc(chap(t))}"><input type="checkbox" class="dn-t" value="${esc(t)}"${pre.has(t) ? ' checked' : ''}><span><span class="dn-un">${esc(t)}</span> <span class="help">${cnt(t)}</span>${chap(t) ? `<span class="dn-ch">${esc(chap(t))}</span>` : ''}</span></label>`).join('')}</div></fieldset>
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
      segPick($('#dn-v', root), 'n');
      segPick($('#dn-mix', root), 'mix', k => { $('#dn-kinds', root).hidden = k !== 'custom'; $('#dn-mixd', root).textContent = (DOC_MIXES.find(m => m[0] === k) || DOC_MIXES[0])[3]; });
    },
    actions:[{label:'Cancel', value:null}, {label:isHw ? 'Make homework' : 'Make test', kind:'primary', run:root => {
      const mixK = ($('#dn-mix [aria-pressed="true"]', root) || {}).dataset ? $('#dn-mix [aria-pressed="true"]', root).dataset.mix : 'balanced';
      const o = {title:$('#dn-title', root).value.trim(), n:Math.max(1, Math.min(60, +$('#dn-n', root).value || 10)), topics:$$('.dn-t', root).filter(c => c.checked).map(c => c.value),
        mix:mixK, types:mixK === 'custom' ? $$('.dn-ty', root).filter(c => c.checked).map(c => c.value) : DOC_TYPES_ALL.map(t => t[0]),
        levels:$$('.dn-lv', root).filter(c => c.checked).map(c => c.value), ans:isHw ? $('#dn-ans', root).value : 'none', look:$('#dn-look', root).value,
        versions:isHw ? 1 : +(($('#dn-v [aria-pressed="true"]', root) || {dataset:{n:2}}).dataset.n) || 2, level:isHw ? '' : ($('#dn-lv', root) || {}).value || ''};
      if (!o.topics.length){ toast('Pick at least one unit', 'error'); return false; }
      if (!o.types.length){ toast('Pick at least one kind of question', 'error'); return false; }
      return o; }}]});
  if (!r) return;
  const pool = pool0.filter(q => r.topics.includes(q.topic || 'General') && r.types.includes(q.type) && r.levels.includes(heatOf(q)));
  if (!pool.length){ toast('No questions match those choices', 'error'); return; }
  if (!await keepCurrent()) return;
  S.meta.newDoc = Object.assign({}, M, isHw ? {} : {versions:r.versions, level:r.level, n:r.n}, {mix:r.mix});
  const mix = r.mix !== 'custom' ? (DOC_MIXES.find(m => m[0] === r.mix) || DOC_MIXES[0])[2] : null;
  const picked = docPick(pool, r.topics, r.n, mix);
  const title = r.title.replace(/:\s*$/, '') || (isHw ? 'Homework' : 'Unit test');
  startDoc({title, docType:type, directions:isHw ? DOC_DIRECTIONS.homework : defaultConfig(S.bank, true).directions, versions:r.versions, seed:rollSeedWord(), selected:picked.map(q => q.id), assign:{}, overrides:{}, mods:[], target:'', courseLevel:r.level,
    sections:isHw ? [newSection({id:'s1', title:'', instructions:'', types:[], count:0})] : defaultConfig(S.bank, true).sections.map(s => Object.assign({}, s, {count:0, levels:{mild:0, medium:0, spicy:0}})),
    answersAtEnd:r.ans, vis:Object.assign(defaultVis(), isHw ? {totalPoints:false, version:false} : {}), header:Object.assign({}, clone(S.config.header || {}), {fields:docFields(type)})});
  if (r.look || S.config.preview.look) ACT['apply-look']({dataset:{v:r.look}});
  toast(`${isHw ? 'Homework' : 'Test'} ready: ${picked.length} question${picked.length === 1 ? '' : 's'}${isHw ? '' : `, ${r.versions} version${r.versions === 1 ? '' : 's'}`}${picked.length < r.n ? ` (only ${picked.length} matched)` : ''}. Print it or give it from the buttons above the preview.`, 'success');
}
async function docReviewDialog(){
  if (S.dirty) regen();
  const v = S.gen[0]; if (!v || !v.count){ toast('Build or open a test first, then make its review sheet', 'error'); return; }
  const items = v.sections.flatMap(s => s.items), onTest = new Set(items.map(it => it.id));
  const r = await modal({title:`Review sheet for “${S.config.title || 'this test'}”`, wide:true,
    body:`<div class="grid gap-3">
      ${F('Title', `<input class="inp" id="rv-title" value="${esc('Review: ' + (S.config.title || 'Test'))}">`)}
      <fieldset class="fld"><legend class="fld-l">Questions</legend><div class="grid gap-2">
        <label class="tog items-start"><input type="radio" name="rv-m" value="similar" checked><span><b>Similar questions</b><span class="help" style="display:block">For each test question, a different question from your bank with the same topic and type (and standard when possible). Students practice the skills without seeing the test.</span></span></label>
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
      const st = stdSet(q), best = cands.filter(x => [...stdSet(x)].some(s => st.has(s)));
      const pool = best.length ? best : cands;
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
