/* ---------- Retake pages and study guides ---------- */
const RETAKE_REQ = 'Requirements for full credit: draw a diagram if it helps, list the givens with units, write the equation you use, show the algebra with units, and box your final answer with units.';
const STUDY_REQ = `Requirements for full credit on every problem:
1. Draw a free body diagram (or motion diagram) when one fits.
2. List the givens with units. Use g = 9.81 m/s².
3. Write the equation you start from (for forces, the net force equation).
4. Show the algebra with units on every number.
5. Box your final answer with units and the right number of significant figures.`;
function topicList(pool){
  const topics = [...new Set(pool.map(q => q.topic || 'General'))];
  const chapOf = t => (pool.find(q => (q.topic || 'General') === t && q.chapters) || {}).chapters || '~';
  return topics.sort((a, b) => chapOf(a).localeCompare(chapOf(b), undefined, {numeric:true}) || a.localeCompare(b));
}
function topicPickHTML(pool, cls, checked){
  const cnt = t => pool.filter(q => (q.topic || 'General') === t).length;
  return `<fieldset class="fld"><legend class="fld-l">Topics <button type="button" class="btn sm" style="margin-left:.5rem" onclick="const b=this.closest('fieldset').querySelectorAll('.${cls}'),on=[...b].some(c=>!c.checked);b.forEach(c=>c.checked=on)">All / none</button></legend><div class="grid sm:grid-cols-2 gap-x-3 gap-y-1" style="max-height:30vh;overflow:auto">${topicList(pool).map(t => `<label class="tog"><input type="checkbox" class="${cls}" value="${esc(t)}"${checked && checked.has(t) ? ' checked' : ''}><span>${esc(t)} <span class="help">${cnt(t)}</span></span></label>`).join('')}</div></fieldset>`;
}

/* Retakes: each chosen question becomes its own page with new numbers */
async function retakeDialog(){
  if (S.dirty) regen();
  const v = curVer(); if (!v || !v.count){ toast('Build or open a test first', 'error'); return; }
  const items = v.sections.flatMap(s => s.items);
  const open = it => it.type === 'numerical' || it.type === 'short-answer';
  const r = await modal({title:'Retake pages', wide:true,
    body:`<div class="grid gap-3"><p class="help m-0">Each question you pick prints on its own page with new numbers, so a student can retake just the problems they missed. Version ${esc(v.letter)} numbering is kept.</p>
      <fieldset class="fld"><legend class="fld-l">Questions <button type="button" class="btn sm" style="margin-left:.5rem" onclick="const b=this.closest('fieldset').querySelectorAll('.rt-q'),on=[...b].some(c=>!c.checked);b.forEach(c=>c.checked=on)">All / none</button></legend><div class="grid sm:grid-cols-2 gap-x-3 gap-y-1" style="max-height:36vh;overflow:auto">${items.map(it => `<label class="tog"><input type="checkbox" class="rt-q" value="${esc(it.id)}" data-n="${it.num}"${open(it) ? ' checked' : ''}><span><b>${it.num}.</b> ${esc(it.title)} <span class="help">${TYPE_LABEL[it.type]}</span></span></label>`).join('')}</div></fieldset>
      <div class="grid sm:grid-cols-3 gap-3">${F('Copies of each', `<select class="inp" id="rt-n"><option value="1">1 (one page per question)</option><option value="2">2 (different numbers each)</option><option value="3">3</option></select>`)}${F('Answer keys', `<select class="inp" id="rt-k"><option value="1">Print keys after the pages</option><option value="0">No keys</option></select>`)}${F('Reference sheet', `<select class="inp" id="rt-ref"><option value="1">As on the test</option><option value="0">Leave it off</option></select>`)}</div>
      ${F('Directions on each page', `<textarea class="inp" id="rt-req" rows="3">${esc(RETAKE_REQ)}</textarea>`)}</div>`,
    actions:[{label:'Cancel', value:null}, {label:'Print retakes', kind:'primary', run:root => {
      const qs = $$('.rt-q', root).filter(c => c.checked).map(c => ({id:c.value, n:+c.dataset.n}));
      if (!qs.length){ toast('Pick at least one question', 'error'); return false; }
      return {qs, copies:+$('#rt-n', root).value || 1, keys:$('#rt-k', root).value === '1', ref:$('#rt-ref', root).value === '1', req:$('#rt-req', root).value.trim()}; }}]});
  if (!r) return;
  const pages = buildRetakes(r);
  let h = pages.map(p => examHTML(p.ver, p.cfg)).join('');
  if (r.keys) h += pages.map(p => keyHTML(p.ver, p.cfg)).join('');
  doPrint(h, pages.map(p => p.ver));
}
function buildRetakes(r){
  const base = clone(effectiveCfg()), out = [];
  S.ui.retakeN = (+S.ui.retakeN || 0) + 1; saveSoon();
  r.qs.forEach(q => { for (let c = 0; c < r.copies; c++){
    const cfg = Object.assign(clone(base), {title:(base.title || 'Test') + ' (Retake)', versions:1, mods:[], rerolls:{}, target:'', assign:{}, selected:[q.id], seed:`${base.seed || 'R'}-R${S.ui.retakeN}-${c}`, seedBase:null, courseLevel:base.courseLevel,
      directions:'', answersAtEnd:'none', brainDump:Object.assign({}, base.brainDump || {}, {on:false}),
      sections:[newSection({id:'rt', title:`Retake of question ${q.n}${r.copies > 1 ? ` (copy ${c + 1})` : ''}`, instructions:r.req, types:[], count:0, shuffle:false})],
      vis:Object.assign({}, base.vis, {totalPoints:false, version:false}), ref:r.ref ? base.ref : Object.assign({}, base.ref || {}, {on:false})});
    const ver = generateAll(S.bank, cfg)[0]; ver.letter = 'R' + q.n + (r.copies > 1 ? String.fromCharCode(97 + c) : '');
    ver.sections.forEach(s => s.items.forEach(it => { it.num = q.n; }));
    out.push({cfg, ver});
  } });
  return out;
}

/* Study guides: mild / medium / spicy, students choose some of each */
async function studyGuideDialog(){
  const pool0 = S.bank.filter(q => !q.retired);
  const cur = new Set(S.gen[0] && S.gen[0].count ? S.gen[0].sections.flatMap(s => s.items.map(it => it.topic || 'General')) : []);
  const lv = (l, n, k) => `<div class="grid grid-cols-[90px_1fr_1fr] gap-2 items-end"><b class="pb-2">${LEVEL_ICON[l]} ${LEVEL_LABEL[l]}</b>${F('Problems', `<input class="inp" type="number" min="0" max="30" id="sg-n-${l}" value="${n}">`)}${F('Students choose', `<input class="inp" type="number" min="0" max="30" id="sg-k-${l}" value="${k}">`)}</div>`;
  const r = await modal({title:'New study guide', wide:true,
    body:`<div class="grid gap-3">
      ${F('Title', `<input class="inp" id="sg-title" value="Study guide: ">`)}
      ${topicPickHTML(pool0, 'sg-t', cur)}
      <fieldset class="fld"><legend class="fld-l">Heat levels</legend><div class="grid gap-1">${lv('mild', 5, 3)}${lv('medium', 6, 4)}${lv('spicy', 2, 1)}</div><p class="help m-0">“Students choose” goes in each section title, like “Mild (Choose 3)”. Leave it at 0 to have them do every problem.</p></fieldset>
      <fieldset class="fld"><legend class="fld-l">Kinds of questions</legend><div class="flex flex-wrap gap-x-3">${[['numerical', 'Calculations', 1], ['short-answer', 'Short answer', 1], ['multiple-choice', 'Multiple choice', 0], ['ranking', 'Ranking', 0]].map(([v, l, on]) => `<label class="tog"><input type="checkbox" class="sg-ty" value="${v}"${on ? ' checked' : ''}><span>${l}</span></label>`).join('')}</div></fieldset>
      ${F('Requirements (printed at the top)', `<textarea class="inp" id="sg-req" rows="6">${esc(STUDY_REQ)}</textarea>`)}
      ${F('Answers at the back', `<select class="inp" id="sg-ans"><option value="answers">Final answers only</option><option value="worked">Answers with worked solutions</option><option value="none">No answers</option></select>`)}
      <p class="help m-0">Questions without a heat level count as medium.</p></div>`,
    actions:[{label:'Cancel', value:null}, {label:'Make study guide', kind:'primary', run:root => {
      const o = {title:$('#sg-title', root).value.trim().replace(/:\s*$/, '') || 'Study guide', topics:$$('.sg-t', root).filter(c => c.checked).map(c => c.value), types:$$('.sg-ty', root).filter(c => c.checked).map(c => c.value), req:$('#sg-req', root).value.trim(), ans:$('#sg-ans', root).value, lv:{}};
      LEVELS.forEach(l => { o.lv[l] = {n:Math.max(0, +$('#sg-n-' + l, root).value || 0), k:Math.max(0, +$('#sg-k-' + l, root).value || 0)}; });
      if (!o.topics.length){ toast('Pick at least one topic', 'error'); return false; }
      if (!o.types.length){ toast('Pick at least one kind of question', 'error'); return false; }
      if (!LEVELS.some(l => o.lv[l].n)){ toast('Ask for at least one problem', 'error'); return false; }
      return o; }}]});
  if (!r) return;
  const res = buildStudyGuide(r, pool0);
  if (!res.picked.length){ toast('No questions match those choices', 'error'); return; }
  if (!await keepCurrent()) return;
  startDoc(res.cfg);
  toast(`Study guide ready with ${res.picked.length} problems${res.short.length ? `. Not enough ${res.short.join(', ')} problems in those topics` : ''}`, res.short.length ? '' : 'success');
}
function buildStudyGuide(r, pool0){
  const pool = pool0.filter(q => r.topics.includes(q.topic || 'General') && r.types.includes(q.type));
  const picked = [], assign = {}, sections = [], short = [];
  LEVELS.forEach(l => {
    const want = r.lv[l].n; if (!want) return;
    const have = shuffle(pool.filter(q => (q.level || 'medium') === l), Math.random);
    // spread across topics
    const byT = r.topics.map(t => have.filter(q => (q.topic || 'General') === t)), got = [];
    while (got.length < want && byT.some(a => a.length)) byT.forEach(a => { if (got.length < want && a.length) got.push(a.shift()); });
    if (got.length < want) short.push(LEVEL_LABEL[l].toLowerCase());
    if (!got.length) return;
    const k = Math.min(r.lv[l].k, got.length), id = 'sg-' + l;
    sections.push(newSection({id, title:`${LEVEL_ICON[l]} ${LEVEL_LABEL[l]}${k && k < got.length ? ` (Choose ${k})` : ''}`, instructions:k && k < got.length ? `Do any ${k} of these ${got.length}.` : '', types:[], count:0, shuffle:false}));
    got.forEach(q => { picked.push(q.id); assign[q.id] = id; });
  });
  const cfg = {title:r.title, docType:'review', directions:r.req, versions:1, seed:rollSeedWord(), selected:picked, assign, overrides:{}, mods:[], target:'', courseLevel:'', avoidUsed:false,
    sections, answersAtEnd:r.ans, includeUnmatched:false, vis:Object.assign(defaultVis(), {totalPoints:false, version:false}), header:Object.assign({}, clone(S.config.header || {}), {fields:docFields('review')})};
  return {cfg, picked, short};
}
Object.assign(ACT, {
  retake:() => retakeDialog(),
  'study-guide':() => studyGuideDialog(),
});
