/* ---------- Homework sets and review sheets ---------- */
const DOC_DIRECTIONS = {
  homework:'Show your work and include units with every answer. Try each problem before you check the answers at the back.',
  review:'Use this review to get ready for the test. Try each problem first, then check your work with the answers at the back.'};
const STYLE_KEYS = ['preview', 'layout', 'boxes', 'ref', 'footer', 'levelSet', 'header'];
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
    <div class="flex gap-2 flex-wrap items-center"><span class="help">Start new:</span><button class="btn sm" data-act="doc-new" data-t="test">Test…</button><button class="btn sm" data-act="doc-new" data-t="homework">Homework…</button><button class="btn sm" data-act="study-guide">Study guide…</button><button class="btn sm" data-act="doc-review"${t === 'test' && (S.gen[0] || {}).count ? ' title="Practice questions that match the test in the generator"' : ' title="Open or build a test first"'}>Review sheet…</button></div>
    <div class="flex gap-2 flex-wrap items-center"><span class="help">For students:</span><button class="btn sm" data-act="practice" title="A self-checking web page: new numbers each try, worked examples, mastery">Practice page…</button></div>`;
}
// Before replacing the setup, offer to keep the current one in the library
async function keepCurrent(){
  if (!(S.gen[0] || {}).count) return true;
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
async function docNewDialog(type){
  const pool0 = S.bank.filter(q => !q.retired);
  const topics = [...new Set(pool0.map(q => q.topic || 'General'))].sort((a, b) => {
    const ca = (pool0.find(q => (q.topic || 'General') === a) || {}).chapters || '~', cb = (pool0.find(q => (q.topic || 'General') === b) || {}).chapters || '~';
    return ca.localeCompare(cb, undefined, {numeric:true}) || a.localeCompare(b); });
  const cnt = t => pool0.filter(q => (q.topic || 'General') === t).length;
  const chap = t => { const q = pool0.find(x => (x.topic || 'General') === t && x.chapters); return q ? q.chapters : ''; };
  const isHw = type === 'homework';
  const r = await modal({title:isHw ? 'New homework set' : 'New test', wide:true,
    body:`<div class="grid gap-3">
      <div class="grid sm:grid-cols-[1fr_120px] gap-2">${F('Title', `<input class="inp" id="dn-title" value="${isHw ? 'Homework: ' : 'Unit test: '}">`)}${F('Problems', `<input class="inp" type="number" id="dn-n" min="1" max="60" value="${isHw ? 10 : 20}">`)}</div>
      <fieldset class="fld"><legend class="fld-l">Topics <button type="button" class="btn sm" style="margin-left:.5rem" onclick="const b=this.closest('fieldset').querySelectorAll('.dn-t'),on=[...b].some(c=>!c.checked);b.forEach(c=>c.checked=on)">All / none</button></legend><div class="grid sm:grid-cols-2 gap-x-3 gap-y-1" style="max-height:34vh;overflow:auto">${topics.map(t => `<label class="tog"><input type="checkbox" class="dn-t" value="${esc(t)}"><span>${esc(t)} <span class="help">${cnt(t)}${chap(t) ? ' · ' + esc(chap(t)) : ''}</span></span></label>`).join('')}</div></fieldset>
      <div class="grid sm:grid-cols-2 gap-3">
        <fieldset class="fld"><legend class="fld-l">Kinds of questions</legend><div class="flex flex-wrap gap-x-3">${[['numerical', 'Calculations', 1], ['multiple-choice', 'Multiple choice', 1], ['multi-select', 'Multiple select', 0], ['true-false', 'True / false', !isHw], ['short-answer', 'Short answer', 1], ['fill-blank', 'Fill in the blank', 0], ['ranking', 'Ranking', 0], ['matching', 'Matching', 0], ['label-diagram', 'Label a diagram', 0]].map(([v, l, on]) => `<label class="tog"><input type="checkbox" class="dn-ty" value="${v}"${on ? ' checked' : ''}><span>${l}</span></label>`).join('')}</div></fieldset>
        <fieldset class="fld"><legend class="fld-l">Heat levels</legend><div class="flex flex-wrap gap-x-3">${LEVELS.map(l => `<label class="tog"><input type="checkbox" class="dn-lv" value="${l}" checked><span>${LEVEL_LABEL[l]}</span></label>`).join('')}<label class="tog"><input type="checkbox" class="dn-lv" value="" checked><span>Not set</span></label></div></fieldset>
      </div>
      ${F('Look', `<select class="inp" id="dn-look">${LOOKS.map(([k, l, d]) => `<option value="${k}"${(S.config.preview.look || '') === k ? ' selected' : ''}>${l}: ${esc(d)}</option>`).join('')}</select>`)}
      ${isHw ? F('Answers at the back for students', `<select class="inp" id="dn-ans"><option value="answers">Final answers only</option><option value="worked">Answers with worked solutions</option><option value="none">No answers</option></select>`) : ''}
      <p class="help m-0">Questions are picked at random from what matches. You can swap or edit any of them on the preview afterward.</p></div>`,
    actions:[{label:'Cancel', value:null}, {label:isHw ? 'Make homework' : 'Make test', kind:'primary', run:root => {
      const o = {title:$('#dn-title', root).value.trim(), n:Math.max(1, Math.min(60, +$('#dn-n', root).value || 10)), topics:$$('.dn-t', root).filter(c => c.checked).map(c => c.value), types:$$('.dn-ty', root).filter(c => c.checked).map(c => c.value), levels:$$('.dn-lv', root).filter(c => c.checked).map(c => c.value), ans:isHw ? $('#dn-ans', root).value : 'none', look:$('#dn-look', root).value};
      if (!o.topics.length){ toast('Pick at least one topic', 'error'); return false; }
      if (!o.types.length){ toast('Pick at least one kind of question', 'error'); return false; }
      return o; }}]});
  if (!r) return;
  const pool = pool0.filter(q => r.topics.includes(q.topic || 'General') && r.types.includes(q.type) && r.levels.includes(q.level || ''));
  if (!pool.length){ toast('No questions match those choices', 'error'); return; }
  if (!await keepCurrent()) return;
  // Spread picks across the chosen topics, then fill up at random
  const byT = r.topics.map(t => shuffle(pool.filter(q => (q.topic || 'General') === t), Math.random)), picked = [];
  for (let round = 0; picked.length < r.n && byT.some(a => a.length); round++) byT.forEach(a => { if (picked.length < r.n && a.length) picked.push(a.shift()); });
  const title = r.title.replace(/:\s*$/, '') || (isHw ? 'Homework' : 'Unit test');
  startDoc({title, docType:type, directions:isHw ? DOC_DIRECTIONS.homework : defaultConfig(S.bank, true).directions, versions:isHw ? 1 : 2, seed:rollSeedWord(), selected:picked.map(q => q.id), assign:{}, overrides:{}, mods:[], target:'', courseLevel:'',
    sections:isHw ? [newSection({id:'s1', title:'', instructions:'', types:[], count:0})] : defaultConfig(S.bank, true).sections.map(s => Object.assign({}, s, {count:0, levels:{mild:0, medium:0, spicy:0}})),
    answersAtEnd:r.ans, vis:Object.assign(defaultVis(), isHw ? {totalPoints:false, version:false} : {}), header:Object.assign({}, clone(S.config.header || {}), {fields:docFields(type)})});
  if (r.look || S.config.preview.look) ACT['apply-look']({dataset:{v:r.look}});
  toast(`${isHw ? 'Homework' : 'Test'} ready with ${picked.length} question${picked.length === 1 ? '' : 's'}${picked.length < r.n ? ` (only ${picked.length} matched)` : ''}`, 'success');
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
      if (r.mode === 'same' && k === 0){ picked.push(q.id); taken.add(q.id); continue; }
      const cands = S.bank.filter(x => !x.retired && !onTest.has(x.id) && !taken.has(x.id) && x.type === q.type && (x.topic || '') === (q.topic || ''));
      const st = stdSet(q), best = cands.filter(x => [...stdSet(x)].some(s => st.has(s)));
      const pool = best.length ? best : cands;
      if (pool.length){ const n = pool[Math.floor(Math.random() * pool.length)]; picked.push(n.id); taken.add(n.id); }
      else if (!taken.has(q.id)){ picked.push(q.id); taken.add(q.id); reused++; }
    }
  });
  const sections = (base.sections || []).map(s => Object.assign({}, s, {count:0, levels:{mild:0, medium:0, spicy:0}}));
  startDoc(Object.assign({}, base, {title:r.title, docType:'review', directions:DOC_DIRECTIONS.review, versions:1, seed:rollSeedWord(), selected:picked, assign:{}, mods:[], target:'', sections, answersAtEnd:r.ans, avoidUsed:false,
    overrides:r.mode === 'same' ? (base.overrides || {}) : {}, vis:Object.assign({}, base.vis, {totalPoints:false, version:false}), header:Object.assign({}, base.header || {}, {fields:docFields('review')})}));
  toast(`Review sheet ready with ${picked.length} questions.${r.mode === 'similar' && reused ? ` ${reused} had no similar question in your bank, so they repeat with new numbers.` : ''}`, 'success');
}
Object.assign(ACT, {
  'doc-type':b => setDocType(b.dataset.t),
  'doc-new':b => docNewDialog(b.dataset.t || 'homework'),
  'doc-review':() => docReviewDialog(),
});
document.addEventListener('toggle', e => { if (e.target && e.target.id === 'levels-card') S.ui.lvlOpen = e.target.open; }, true);
