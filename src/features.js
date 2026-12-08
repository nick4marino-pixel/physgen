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
  return topics.sort((a, b) => unitRank(a) - unitRank(b) || chapOf(a).localeCompare(chapOf(b), undefined, {numeric:true}) || a.localeCompare(b));
}
function topicPickHTML(pool, cls, checked){
  const cnt = t => pool.filter(q => (q.topic || 'General') === t).length;
  return `<fieldset class="fld"><legend class="fld-l">Units <button type="button" class="btn sm" style="margin-left:.5rem" data-allnone=".${cls}">All / none</button></legend><div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-3 gap-y-1" style="max-height:30vh;overflow:auto">${topicList(pool).map(t => `<div class="lsn-u"><label class="tog"><input type="checkbox" class="${cls}" value="${esc(t)}"${checked && checked.has(t) ? ' checked' : ''}><span>${esc(t)} <span class="help">${cnt(t)}</span></span></label>${lessonPickHTML(t, pool, cls)}</div>`).join('')}</div></fieldset>`;
}

/* Retakes: each chosen question becomes its own page with new numbers.
   When the test has grades, a packet for each student instead: only the questions they missed, with their name on it. */
const RT_TH = [['full', 'Less than full credit'], ['half', 'Less than half credit'], ['zero', 'No credit']];
const rtMissed = (x, th) => x.max > 1e-9 && (th === 'zero' ? x.pts <= 1e-9 : th === 'half' ? x.pts < x.max / 2 - 1e-9 : x.pts < x.max - 1e-9);
// Every graded paper of the test, across its versions (and periods): who got how much on each question.
// sid is the question on the test that the printed one stands for, so a period's own (pinned or tweaked) question counts under its slot.
function retakeGraded(groups){
  const out = [];
  groups.forEach(g => g.rows.forEach(r => { const bk = S.grades[`${g.cfg.seed}|${r.v.letter}`]; if (!bk) return;
    bk.students.forEach((st, i) => { if (!(Object.values(st.resp || {}).some(x => String(x).trim()) || Object.keys(st.over || {}).length)) return;
      const sc = studentScore(r.v, Object.assign({resp:{}, over:{}}, st), g.cfg.seed);
      out.push({name:String(st.name || '').trim() || `Student ${i + 1}`, g, v:r.v, per:gradeItems(r.v).map((it, j) => ({id:it.id, sid:it.srcId || it.id, num:it.num, pts:sc.per[j].pts, max:sc.per[j].max}))}); }); }));
  return out;
}
// The test a retake comes from: the one in the generator, or a saved one in the library
function retakeSrc(e){
  if (e){
    const gens = libGens(e), lib = libBank(e).map(normalizeQuestion), have = new Set(S.bank.map(q => q.id));
    return {lib:e, cfg:e.config, gens, bank:S.bank.concat(lib.filter(q => !have.has(q.id))), groups:[{label:'', cfg:e.config, rows:gens.map(v => ({v}))}]};
  }
  if (S.dirty) regen();
  return {cfg:effectiveCfg(), gens:S.gen, bank:S.bank, groups:typeof mkGroups === 'function' ? mkGroups() : [{label:'', cfg:S.config, rows:S.gen.map(v => ({v}))}]};
}
async function retakeDialog(e){
  const src = retakeSrc(e), v = e ? src.gens[0] : curVer(); if (!v || !v.count){ toast(e ? 'Could not rebuild that test' : 'Build or open a test first', 'error'); return; }
  const items = v.sections.flatMap(s => s.items).map(it => Object.assign({}, it, {sid:it.srcId || it.id})), papers = retakeGraded(src.groups), graded = papers.length > 0;
  // A slot only another period's papers have still gets a line, so its misses are not dropped
  papers.forEach(p => p.per.forEach(x => { if (!items.some(it => it.sid === x.sid)){ const q = src.bank.find(b => b.id === x.sid) || src.bank.find(b => b.id === x.id) || {}; items.push({id:x.sid, sid:x.sid, num:x.num, title:q.title || x.sid, type:q.type}); } }));
  const open = it => it.type === 'numerical' || it.type === 'short-answer';
  const missN = (id, th) => papers.filter(p => p.per.some(x => x.sid === id && rtMissed(x, th))).length;
  const missTxt = (id, th) => graded ? `${missN(id, th)} of ${papers.length} missed` : '';
  const r = await modal({title:'Retake pages', wide:true,
    body:`<div class="grid gap-3">${graded ? `<fieldset class="fld"><legend class="fld-l">What to print</legend><div class="grid gap-1">
        <label class="tog"><input type="radio" name="rt-mode" value="miss" checked><span><b>For each student, the questions they missed</b> <span class="help">${papers.length} graded paper${papers.length === 1 ? '' : 's'}. One packet per student with their name, new numbers.</span></span></label>
        <label class="tog"><input type="radio" name="rt-mode" value="pick"><span><b>Questions I pick, one per page</b> <span class="help">The same pages for anyone who needs them.</span></span></label></div>
        <div id="rt-th-row" class="mt-1">${F('Missed means', `<select class="inp" id="rt-th" style="width:auto">${RT_TH.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select>`)}</div></fieldset>` : ''}
      <p class="help m-0" id="rt-help"></p>
      <fieldset class="fld"><legend class="fld-l">Questions <button type="button" class="btn sm" style="margin-left:.5rem" data-allnone=".rt-q">All / none</button></legend><div class="grid gap-y-1" id="rt-list" style="max-height:36vh;overflow:auto">${items.map(it => `<label class="tog"><input type="checkbox" class="rt-q" value="${esc(it.sid)}" data-pid="${esc(it.id)}" data-n="${it.num}"${graded || open(it) ? ' checked' : ''}><span><b>${it.num}.</b> ${esc(it.title)} <span class="help">${TYPE_LABEL[it.type] || ''}</span>${graded ? ` <span class="chip rt-miss" data-id="${esc(it.sid)}">${missTxt(it.sid, 'full')}</span>` : ''}</span></label>`).join('')}</div></fieldset>
      <div class="grid sm:grid-cols-3 gap-3"><span id="rt-n-f">${F('Copies of each', `<select class="inp" id="rt-n"><option value="1">1 (one page per question)</option><option value="2">2 (different numbers each)</option><option value="3">3</option></select>`)}</span>${F('Answer keys', `<select class="inp" id="rt-k"><option value="1">Print keys after the pages</option><option value="0">No keys</option></select>`)}${F('Reference sheet', `<select class="inp" id="rt-ref"><option value="1">As on the test</option><option value="0">Leave it off</option></select>`)}</div>
      ${F('Directions on each page', `<textarea class="inp" id="rt-req" rows="3">${esc(RETAKE_REQ)}</textarea>`)}</div>`,
    onOpen:root => {
      qpvAttach(root, $('#rt-list', root), {find:id => { const it = items.find(x => x.sid === id) || items.find(x => x.id === id), pid = it ? it.id : id; return src.bank.find(x => x.id === pid) || (it && it.stem != null ? it : undefined); }});
      const mode = () => (($$('[name=rt-mode]', root).find(x => x.checked) || {}).value) || 'pick';
      const sync = () => { const m = mode(), th = graded ? $('#rt-th', root).value : 'full';
        if (graded){ $('#rt-th-row', root).hidden = m !== 'miss'; $$('.rt-miss', root).forEach(x => { x.textContent = missTxt(x.dataset.id, th); }); }
        $('#rt-n-f', root).hidden = m === 'miss';
        if (m === 'miss'){ const n = papers.filter(p => p.per.some(x => rtMissed(x, th))).length;
          $('#rt-help', root).textContent = `${n} student${n === 1 ? '' : 's'} missed at least one question. Each gets a packet of only their missed questions, with new numbers and their own question numbers. Unticked questions are left out.`; }
        else $('#rt-help', root).textContent = `Each question you pick prints on its own page with new numbers, so a student can retake just the problems they missed. Version ${v.letter} numbering is kept.`; };
      $$('[name=rt-mode]', root).forEach(x => x.addEventListener('change', () => { $$('.rt-q', root).forEach(c => { c.checked = mode() === 'miss' || open(items.find(it => it.sid === c.value) || {}); }); sync(); })); if (graded) $('#rt-th', root).addEventListener('change', sync); sync(); },
    actions:[{label:'Cancel', value:null}, {label:'Make a study link for this', run:root => {
      const qs = $$('.rt-q', root).filter(c => c.checked).map(c => ({id:c.value, pid:c.dataset.pid, n:+c.dataset.n}));
      if (!qs.length){ toast('Pick at least one question', 'error'); return false; }
      return {study:true, qs, miss:graded && $$('[name=rt-mode]', root).find(x => x.checked).value === 'miss', th:graded ? $('#rt-th', root).value : 'full'}; }},
      {label:'Print retakes', kind:'primary', run:root => {
      const qs = $$('.rt-q', root).filter(c => c.checked).map(c => ({id:c.value, pid:c.dataset.pid, n:+c.dataset.n}));
      if (!qs.length){ toast('Pick at least one question', 'error'); return false; }
      const m = graded && $$('[name=rt-mode]', root).find(x => x.checked).value === 'miss';
      return {qs, miss:m, th:graded ? $('#rt-th', root).value : 'full', copies:m ? 1 : +$('#rt-n', root).value || 1, keys:$('#rt-k', root).value === '1', ref:$('#rt-ref', root).value === '1', req:$('#rt-req', root).value.trim()}; }}]});
  if (!r) return;
  if (r.study){ const qOf = x => src.bank.find(b => b.id === x.pid) || src.bank.find(b => b.id === x.id), title = String(src.cfg.title || 'your test').replace(/\s*\(Retake\)$/, '');
    if (typeof ssStudyLinkDialog !== 'function') return;
    // graded, "each student": what each missed among the ticked questions; else the ticked questions for everyone
    const rows = r.miss ? papers.map(p => ({name:p.name, miss:r.qs.filter(x => p.per.some(y => y.sid === x.id && rtMissed(y, r.th))).map(x => ({q:qOf(x), num:x.n})).filter(y => y.q)})) : [{name:'Everyone', miss:r.qs.map(x => ({q:qOf(x), num:x.n})).filter(y => y.q)}];
    return ssStudyLinkDialog({title, rows, k:src.cfg.courseLevel, perStudent:!!r.miss, redo:true}); }
  let pages;
  if (r.miss){ pages = buildRetakePackets(r, src, papers);
    if (!pages.length){ toast('No student missed any of the ticked questions', 'error'); return; } }
  else pages = buildRetakes(r, src);
  let h = pages.map(p => examHTML(p.ver, p.cfg, p.name ? {who:p.name} : undefined)).join('');
  if (r.keys) h += pages.map(p => keyHTML(p.ver, p.name ? Object.assign({}, p.cfg, {subtitle:p.name}) : p.cfg)).join('');
  const keep = S.config; if (e) S.config = src.cfg;
  try { doPrint(h, pages.map(p => p.ver)); } finally { S.config = keep; }
  if (r.miss){ const skip = papers.length - pages.length; toast(`${pages.length} retake packet${pages.length === 1 ? '' : 's'}${skip ? `. ${skip} student${skip === 1 ? '' : 's'} missed none of the ticked questions` : ''}`, 'success'); }
}
// The settings every retake page shares: one version, no version letter, no points total
function retakeCfg(base, r, o){
  return Object.assign(clone(base), {title:String(base.title || 'Test').replace(/\s*\(Retake\)$/, '') + ' (Retake)', versions:1, mods:[], rerolls:{}, target:'', assign:{}, seedBase:null, courseLevel:base.courseLevel,
    directions:'', answersAtEnd:'none', brainDump:Object.assign({}, base.brainDump || {}, {on:false}),
    vis:Object.assign({}, base.vis, {totalPoints:false, version:false}), ref:r.ref ? base.ref : Object.assign({}, base.ref || {}, {on:false})}, o);
}
function buildRetakes(r, src){
  src = src || retakeSrc(); const base = clone(src.cfg), out = [];
  S.ui.retakeN = (+S.ui.retakeN || 0) + 1; saveSoon();
  r.qs.forEach(q => { for (let c = 0; c < r.copies; c++){
    const cfg = retakeCfg(base, r, {selected:[q.id], seed:`${base.seed || 'R'}-R${S.ui.retakeN}-${c}`,
      sections:[newSection({id:'rt', title:`Retake of question ${q.n}${r.copies > 1 ? ` (copy ${c + 1})` : ''}`, instructions:r.req, types:[], count:0, shuffle:false})]});
    const ver = generateAll(src.bank, cfg)[0]; ver.letter = 'R' + q.n + (r.copies > 1 ? String.fromCharCode(97 + c) : '');
    ver.sections.forEach(s => s.items.forEach(it => { it.num = q.n; }));
    out.push({cfg, ver});
  } });
  return out;
}
// One packet per student: the ticked questions they missed, new numbers, their own question numbers, their name at the top
function buildRetakePackets(r, src, papers){
  const ok = new Set(r.qs.map(q => q.id)), out = []; // slot ids: a period's own question counts under the slot it fills
  S.ui.retakeN = (+S.ui.retakeN || 0) + 1; saveSoon();
  const order = papers.slice().sort((a, b) => src.groups.indexOf(a.g) - src.groups.indexOf(b.g) || a.name.localeCompare(b.name, undefined, {numeric:true}));
  order.forEach((p, i) => {
    const miss = p.per.filter(x => ok.has(x.sid) && rtMissed(x, r.th)).sort((a, b) => a.num - b.num); if (!miss.length) return;
    const base = clone(p.g.cfg), numOf = new Map(miss.map(x => [x.id, x.num]));
    const cfg = retakeCfg(base, r, {selected:miss.map(x => x.id), seed:`${base.seed || 'R'}-R${S.ui.retakeN}-${i}`,
      sections:[newSection({id:'rt', title:miss.length === 1 ? `Retake of question ${miss[0].num}` : 'Retake of the questions you missed', instructions:r.req, types:[], count:0, shuffle:false})]});
    miss.forEach(x => { const pq = cfg.ptsQ || {}; if (x.id !== x.sid && pq[x.id] == null && (pq[x.sid] != null || x.max > 0)) cfg.ptsQ = Object.assign({}, pq, {[x.id]:pq[x.sid] ?? x.max}); }); // a period's tweak keeps the points its slot had on the test
    const ver = generateAll(src.bank, cfg)[0]; if (!ver || !ver.count) return;
    ver.letter = 'R' + (out.length + 1); delete ver.code;
    ver.sections.forEach(s => { s.items.forEach(it => { if (numOf.has(it.id)) it.num = numOf.get(it.id); }); s.items.sort((a, b) => a.num - b.num); });
    out.push({cfg, ver, name:p.name});
  });
  return out;
}

/* Study guides: mild / medium / spicy, students choose some of each */
async function studyGuideDialog(units){
  const pool0 = S.bank.filter(q => !q.retired && qPrac(q));
  let cur = units && units.length ? new Set(units) : new Set(S.gen[0] && S.gen[0].count ? S.gen[0].sections.flatMap(s => s.items.map(it => it.topic || 'General')) : []);
  if (!cur.size && teachUnit()) cur = new Set([teachUnit()]);
  // one header row for the two columns, not a label on every box
  const lv = (l, n, k) => `<div class="sg-h"><b>${LEVEL_ICON[l]} ${LEVEL_LABEL[l]}</b><input class="inp" type="number" min="0" max="30" id="sg-n-${l}" value="${n}" aria-label="${LEVEL_LABEL[l]} problems"><span class="help">choose</span><input class="inp" type="number" min="0" max="30" id="sg-k-${l}" value="${k}" aria-label="${LEVEL_LABEL[l]}: students choose"></div>`;
  const r = await modal({title:'New study guide', wide:true,
    body:`<div class="grid gap-3">
      <div class="grid sm:grid-cols-2 gap-3">${F('Title', `<input class="inp" id="sg-title" value="Study guide: ${cur.size && cur.size <= 2 ? esc([...cur].sort(unitSort).join(' and ')) : ''}">`)}
      ${courseSelHTML('sg-lv', courseFor([...cur]))}</div>
      ${topicPickHTML(pool0, 'sg-t', cur)}
      <fieldset class="fld"><legend class="fld-l">Problems at each heat</legend><div class="sg-hs">${lv('mild', 5, 3)}${lv('medium', 6, 4)}${lv('spicy', 2, 1)}</div><p class="help m-0">Students choose goes in the section title, like “Mild (Choose 3)”. 0 means do them all.</p></fieldset>
      <details class="dn-more"><summary>More options: kinds of questions, requirements, answers at the back</summary><div class="grid gap-3 pt-2">
      <fieldset class="fld"><legend class="fld-l">Kinds of questions</legend><div class="flex flex-wrap gap-x-3">${[['numerical', 'Calculations', 1], ['short-answer', 'Short answer', 1], ['multiple-choice', 'Multiple choice', 0], ['ranking', 'Ranking', 0]].map(([v, l, on]) => `<label class="tog"><input type="checkbox" class="sg-ty" value="${v}"${on ? ' checked' : ''}><span>${l}</span></label>`).join('')}</div></fieldset>
      ${F('Requirements (printed at the top)', `<textarea class="inp" id="sg-req" rows="6">${esc(STUDY_REQ)}</textarea>`)}
      ${F('Answers at the back', `<select class="inp" id="sg-ans"><option value="answers">Final answers only</option><option value="worked">Answers with worked solutions</option><option value="none">No answers</option></select>`)}
      <p class="help m-0">Questions without a heat level count as medium.</p></div></details></div>`,
    actions:[{label:'Cancel', value:null}, {label:'Make study guide', kind:'primary', run:root => {
      const o = {title:$('#sg-title', root).value.trim().replace(/:\s*$/, '') || 'Study guide', topics:$$('.sg-t', root).filter(c => c.checked).map(c => c.value), types:$$('.sg-ty', root).filter(c => c.checked).map(c => c.value), req:$('#sg-req', root).value.trim(), ans:$('#sg-ans', root).value, level:($('#sg-lv', root) || {}).value || '', lv:{}, lessons:lessonPickRead(root, 'sg-t')};
      LEVELS.forEach(l => { o.lv[l] = {n:Math.max(0, +$('#sg-n-' + l, root).value || 0), k:Math.max(0, +$('#sg-k-' + l, root).value || 0)}; });
      if (!o.topics.length){ toast('Pick at least one topic', 'error'); return false; }
      if (lessonPickEmpty(o.lessons, o.topics)){ toast(`Pick at least one topic in ${lessonPickEmpty(o.lessons, o.topics)}`, 'error'); return false; }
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
  const LV = r.level ? {key:r.level} : null, pool = pool0.filter(q => r.topics.includes(q.topic || 'General') && r.types.includes(q.type) && levelHas(q.courseLevels, LV) && lessonPass(q, r.lessons));
  const picked = [], assign = {}, sections = [], short = [];
  LEVELS.forEach(l => {
    const want = r.lv[l].n; if (!want) return;
    const have = shuffle(pool.filter(q => (heatOf(q) || 'medium') === l), Math.random);
    // spread across topics
    const byT = r.topics.map(t => lessonSpread(have.filter(q => (q.topic || 'General') === t))), got = [];
    while (got.length < want && byT.some(a => a.length)) byT.forEach(a => { if (got.length < want && a.length) got.push(a.shift()); });
    if (got.length < want) short.push(LEVEL_LABEL[l].toLowerCase());
    if (!got.length) return;
    const k = Math.min(r.lv[l].k, got.length), id = 'sg-' + l;
    sections.push(newSection({id, title:`${LEVEL_LABEL[l]}${k && k < got.length ? ` (Choose ${k})` : ''}`, instructions:k && k < got.length ? `Do any ${k} of these ${got.length}.` : '', types:[], count:0, shuffle:false}));
    got.forEach(q => { picked.push(q.id); assign[q.id] = id; });
  });
  const cfg = {title:r.title, docType:'review', directions:r.req, versions:1, seed:rollSeedWord(), selected:picked, assign, overrides:{}, mods:[], target:'', courseLevel:r.level || '', keepHeat:true, avoidUsed:false,
    sections, answersAtEnd:r.ans, includeUnmatched:false, vis:Object.assign(defaultVis(), {totalPoints:false, version:false}), header:Object.assign({}, clone(S.config.header || {}), {fields:docFields('review')})};
  return {cfg, picked, short};
}
/* Bell ringer: a few review problems, weighted toward what classes have missed */
function bellWeights(pool){
  const byT = {}; pool.forEach(q => { let p; try { p = quality(q.id).p; } catch {} if (p != null){ const t = q.topic || 'General'; (byT[t] = byT[t] || []).push(p); } });
  const tAvg = {}; Object.keys(byT).forEach(t => { tAvg[t] = byT[t].reduce((a, x) => a + x, 0) / byT[t].length; });
  return pool.map(q => { let p; try { p = quality(q.id).p; } catch {} const t = q.topic || 'General';
    const w = p != null ? 0.15 + (1 - p) : tAvg[t] != null ? 0.15 + (1 - tAvg[t]) * 0.7 : 0.15; return {q, w, p, tp:tAvg[t]}; });
}
function bellPick(pool, n){
  const ws = bellWeights(pool), out = [], usedT = {}, usedL = {}, lk = q => (q.topic || 'General') + '|' + qLesson(q);
  while (out.length < n && ws.length){
    // spread across units and their lessons: lower the weight of a unit (and a lesson) each time it is picked
    const adj = ws.map(x => x.w / (1 + 2 * (usedT[x.q.topic || 'General'] || 0)) / (1 + 2 * (usedL[lk(x.q)] || 0))), tot = adj.reduce((a, x) => a + x, 0);
    let r = Math.random() * tot, i = 0; while (i < adj.length - 1 && r > adj[i]){ r -= adj[i]; i++; }
    const x = ws.splice(i, 1)[0]; out.push(x); usedT[x.q.topic || 'General'] = (usedT[x.q.topic || 'General'] || 0) + 1; usedL[lk(x.q)] = (usedL[lk(x.q)] || 0) + 1;
  }
  return out;
}
async function bellDialog(units){
  const pool0 = S.bank.filter(q => !q.retired && qPrac(q)), spiral = units && units.length ? units[0] : (teachUnit() || '');
  const given = new Set(); S.history.forEach(e => ((e.config || {}).selected || []).forEach(id => given.add(id)));
  const taught = new Set(pool0.filter(q => given.has(q.id)).map(q => q.topic || 'General'));
  const r = await modal({title:'Bell ringer', wide:true, body:`<div class="grid gap-3"><p class="help m-0">Quick review problems with fresh numbers. Questions your classes got wrong, and units where they scored low, come up more often. Units are spread out.</p>
    <div class="grid sm:grid-cols-2 gap-3">${F('How many problems', `<select class="inp" id="bl-n">${[2, 3, 4, 5].map(n => `<option${n === 3 ? ' selected' : ''}>${n}</option>`).join('')}</select>`)}${F('Kinds', `<select class="inp" id="bl-k"><option value="numerical,short-answer,multiple-choice,true-false">Any</option><option value="numerical">Calculations only</option><option value="multiple-choice,true-false">Quick checks (multiple choice, true/false)</option></select>`)}</div>
    ${topicPickHTML(pool0, 'bl-t', spiral ? new Set(unitsUpTo(spiral)) : taught.size ? taught : new Set(topicList(pool0)))}
    <p class="help m-0">${spiral ? `${esc(spiral)} and the units before it are ticked.` : taught.size ? 'Units you have already tested are ticked.' : 'No saved tests yet, so every unit is ticked.'}</p></div>`,
    actions:[{label:'Cancel', value:null}, {label:'Print a copy', value:'print', run:root => bellRead(root, 'print')}, {label:'Put on the board', kind:'primary', run:root => bellRead(root, 'board')}]});
  if (!r) return;
  const kinds = r.k.split(','), pool = pool0.filter(q => r.topics.includes(q.topic || 'General') && kinds.includes(q.type) && lessonPass(q, r.lessons));
  if (!pool.length){ toast('No questions match', 'error'); return; }
  const picked = bellPick(pool, r.n);
  if (r.how === 'board'){
    BD.bell = {ids:picked.map(x => x.q.id), i:0, n:picked.length};
    if (!BD.open){ BD.cur = null; boardOpen(); if (BD.bell && BD.bell.i === 0) bdNext(); } else bdNext();
    return;
  }
  const base = clone(effectiveCfg());
  const cfg = Object.assign(clone(base), {title:'Bell ringer', subtitle:'', docType:'review', versions:1, mods:[], rerolls:{}, target:'', assign:{}, selected:picked.map(x => x.q.id), seed:rollSeedWord(), seedBase:null, directions:'Work each problem. Show your setup and include units.', answersAtEnd:'none',
    brainDump:Object.assign({}, base.brainDump || {}, {on:false}), sections:[newSection({id:'bl', title:'', instructions:'', types:[], count:0, shuffle:false})], vis:Object.assign({}, base.vis, {totalPoints:false, version:false}), ref:Object.assign({}, base.ref || {}, {on:false}),
    header:Object.assign({}, base.header || {}, {fields:[{label:'Name', grow:3, on:true}, {label:'Date', grow:1.4, on:true}]})});
  const ver = generateAll(S.bank, cfg)[0];
  doPrint(examHTML(ver, cfg) + keyHTML(ver, cfg), [ver]);
}
function bellRead(root, how){
  const topics = $$('.bl-t', root).filter(c => c.checked).map(c => c.value);
  if (!topics.length){ toast('Pick at least one unit', 'error'); return false; }
  const lessons = lessonPickRead(root, 'bl-t'), empty = lessonPickEmpty(lessons, topics);
  if (empty){ toast(`Pick at least one topic in ${empty}`, 'error'); return false; }
  return {how, n:+$('#bl-n', root).value || 3, k:$('#bl-k', root).value, topics, lessons};
}
Object.assign(ACT, {
  bell:b => bellDialog(b && b.dataset && b.dataset.unit ? [b.dataset.unit] : null),
  'ref-team':() => { const R = S.config.ref = S.config.ref || {}; R.on = true; R.blocks = {team:true}; R.position = R.position || 'end'; afterCfgChange(true); toast('Reference sheet set to the team’s equation sheet', 'success'); },
  retake:() => retakeDialog(),
  'study-guide':b => studyGuideDialog(b && b.dataset && b.dataset.unit ? [b.dataset.unit] : null),
});

/* ---------- Department sharing: questions (and a test) with a colleague, by link or file ----------
   Each teacher keeps their own copy. A question you get remembers who shared it and what it said then (q.from),
   so when they share again EZA Physics can tell whose side changed. Nothing of yours is replaced without asking. */
const SHARE_SITE = 'https://website.eza-physics.workers.dev/physgen/';
const shareBase = () => siteURL() || SHARE_SITE;
const SHARE_SKIP = ['retired', 'draft', 'stats', 'usedIn', 'favorite', 'heatLock', 'importedFrom', 'from'];
function shareClean(q){ const c = clone(q); SHARE_SKIP.forEach(k => delete c[k]); return c; }
// what goes out: the question, plus where it came from if a colleague shared it with you first
const shareOut = q => Object.assign(shareClean(q), q.from ? {from:clone(q.from)} : {});
const canonJSON = v => Array.isArray(v) ? '[' + v.map(x => x === undefined ? 'null' : canonJSON(x)).join(',') + ']'
  : v && typeof v === 'object' ? '{' + Object.keys(v).filter(k => v[k] !== undefined && typeof v[k] !== 'function').sort().map(k => JSON.stringify(k) + ':' + canonJSON(v[k])).join(',') + '}'
  : (JSON.stringify(v) ?? 'null');
// what a question says, leaving out where it lives (its id, its drawing's id) and your own marks on it
function qCmp(q){ const c = shareClean(q); delete c.id; if (c.image && c.image.drawId) c.image = Object.assign({}, c.image, {drawId:''}); return c; }
function qHash(q){ const s = canonJSON(qCmp(q)); let h = 0x811c9dc5; for (let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(36) + '.' + s.length.toString(36); }
// this teacher's own mark, so a question that comes back from a colleague is known as yours
const myTid = () => { if (!S.meta.tid){ S.meta.tid = 't' + uid().slice(1); saveSoon(); } return S.meta.tid; };
const fromName = f => (f && String(f.by || '').trim()) || 'a colleague';

async function shareDialog(){
  if (S.dirty) regen();
  const onDoc = [...new Set(S.gen[0] ? S.gen[0].sections.flatMap(s => s.items.map(it => it.id)) : [])].map(id => S.bank.find(q => q.id === id)).filter(Boolean);
  const pool0 = S.bank.filter(q => !q.retired), lvN = l => pool0.filter(q => (q.level || '') === l).length;
  const r = await modal({title:'Share with a colleague', wide:true, body:`<div class="grid gap-3"><p class="help m-0">Makes a link, or a file, with your questions. Your colleague gets their own copy: what they change never changes yours, and EZA Physics asks them before anything of theirs is replaced. Grades and rosters are never included.</p>
    <fieldset class="fld"><legend class="fld-l">What to share</legend><div class="grid gap-2">
      <label class="tog"><input type="radio" name="sh-src" value="test"${onDoc.length ? ' checked' : ' disabled'}><span>“${esc(S.config.title || 'This test')}”: its ${onDoc.length} questions and its setup, so they can open the same test</span></label>
      <label class="tog"><input type="radio" name="sh-src" value="units"${onDoc.length ? '' : ' checked'}><span>Questions from your bank, by unit</span></label></div></fieldset>
    <div id="sh-units" class="grid gap-3"${onDoc.length ? ' hidden' : ''}>${topicPickHTML(pool0, 'sh-t')}
      <details class="sh-more"><summary>Only some heat levels or standards</summary><div class="grid gap-3 mt-2">
        <div class="flex gap-x-4 gap-y-1 flex-wrap">${LEVELS.concat('').map(l => `<label class="tog"><input type="checkbox" class="sh-l" value="${l}" checked>${l ? LEVEL_LABEL[l] : 'No heat level'} <span class="help">(${lvN(l)})</span></label>`).join('')}</div>
        <label class="fld"><span class="fld-l">Only these standards (leave blank for all)</span><input class="inp" id="sh-std" placeholder="3.2.9-12.I, 3.2.9-12.J"></label></div></details></div>
    <label class="tog"><input type="checkbox" id="sh-dr" checked>Include the Diagram studio drawings those questions use</label>
    <label class="fld"><span class="fld-l">Your name, so they know who it’s from</span><input class="inp" id="sh-by" value="${esc(S.meta.me || '')}" autocomplete="name" placeholder="The name colleagues know you by"></label></div>`,
    onOpen:root => { const sync = () => { const u = $('#sh-units', root); if (u) u.hidden = (($('[name=sh-src]:checked', root) || {}).value) !== 'units'; }; $$('[name=sh-src]', root).forEach(x => x.addEventListener('change', sync)); sync(); },
    actions:[{label:'Cancel', value:null}, {label:'Make link', kind:'primary', run:root => { const src = ($('[name=sh-src]:checked', root) || {}).value, ts = $$('.sh-t', root).filter(c => c.checked).map(c => c.value);
      if (src === 'units' && !ts.length){ toast('Pick at least one unit', 'error'); return false; }
      const lv = new Set($$('.sh-l', root).filter(c => c.checked).map(c => c.value)), std = $('#sh-std', root).value.split(/[,;]+/).map(x => x.trim().toLowerCase()).filter(Boolean);
      return {src, ts, lv, std, dr:$('#sh-dr', root).checked, by:$('#sh-by', root).value.trim().slice(0, 60)}; }}]});
  if (!r) return;
  if (r.by !== (S.meta.me || '')){ S.meta.me = r.by; saveSoon(); }
  const stdOK = q => !r.std.length || String(q.standards || '').toLowerCase().split(/[,;]+/).map(x => x.trim()).some(x => r.std.includes(x));
  const qs = r.src === 'test' ? onDoc : pool0.filter(q => r.ts.includes(q.topic || 'General') && r.lv.has(q.level || '') && stdOK(q));
  if (!qs.length){ toast('No questions match those choices', 'error'); return; }
  const dIds = new Set(qs.map(q => q.image && q.image.mode === 'drawing' && q.image.drawId).filter(Boolean));
  const pay = {kind:'physgen-share', v:2, title:r.src === 'test' ? (S.config.title || 'Shared test') : r.ts.join(', '), by:r.by, tid:myTid(), at:new Date().toISOString(), questions:qs.map(shareOut), drawings:r.dr ? (S.diagrams || []).filter(d => dIds.has(d.id)) : []};
  if (r.src === 'test'){ const c = clone(effectiveCfg()); delete c.overrides; pay.config = c; }
  const code = await packPractice(pay), link = `${shareBase()}#share=${code}`;
  await modal({title:'Your link is ready', wide:true, body:`<div class="grid gap-3"><p class="m-0"><b>${qs.length} question${qs.length === 1 ? '' : 's'}</b>${pay.drawings.length ? ` and ${pay.drawings.length} drawing${pay.drawings.length === 1 ? '' : 's'}` : ''}${pay.config ? ', plus the test setup' : ''}. Send this link by email or chat. When your colleague opens it, EZA Physics shows them what’s new before adding anything.</p>
    <textarea class="inp mono" id="sh-link" readonly rows="4" style="font-size:12px">${esc(link)}</textarea>
    <p class="help m-0">${link.length > 8000 ? 'This link is long, and some email programs cut long links. If it doesn’t open, send the file instead. ' : ''}They can open the file with Backup and share ▸ Import questions, or paste the link into Home ▸ “Open a link a colleague shared”. If you share again after changing questions, their copies update, except ones they changed themselves: EZA Physics asks them about those.</p></div>`,
    onOpen:root => { const f = $('#sh-link', root); f.onfocus = () => f.select(); },
    actions:[{label:'Download as a file', value:'file'}, {label:'Copy link', kind:'primary', value:'copy'}]}).then(async v => {
      if (v === 'copy') toast(await copyText(link) ? 'Link copied' : 'Copy failed. Select the link and copy it.', 'success');
      if (v === 'file') download((pay.title || 'shared').replace(/[^\w\- ]+/g, '').slice(0, 40).trim() + '.physgen-share.json', JSON.stringify(pay), 'application/json'); });
}

/* ---------- Adding what a colleague shared: new, already here, updated, or changed on both sides ---------- */
const MG_AREAS = [['Question type', ['type']], ['Title', ['title']], ['Question text', ['stem', 'hint']],
  ['Answer', ['parts', 'options', 'answer', 'answerRule', 'answerForce', 'modelAnswer', 'items', 'pairs', 'labels', 'labelBank', 'wordBank', 'extraWords', 'distractors', 'order', 'leftTitle', 'rightTitle', 'criterion', 'explainFalse', 'explainChoice', 'scoring', 'shuffle', 'cols']],
  ['Numbers', ['vars', 'constraint']], ['Points', ['points']], ['Picture', ['image', 'data']], ['Work space', ['boxes', 'fillPage', 'lines']],
  ['Explanation and rubric', ['explanation', 'rubric']], ['Unit, heat and standards', ['topic', 'level', 'family', 'standards', 'chapters', 'courseLevels']]];
function qDiffAreas(a, b){
  const A = qCmp(a), B = qCmp(b), seen = new Set(), out = [];
  MG_AREAS.forEach(([name, ks]) => { ks.forEach(k => seen.add(k)); if (ks.some(k => canonJSON(A[k]) !== canonJSON(B[k]))) out.push(name); });
  if (Object.keys(A).concat(Object.keys(B)).some(k => !seen.has(k) && canonJSON(A[k]) !== canonJSON(B[k]))) out.push('Other settings');
  return out;
}
/* For each shared question: find your copy of it, then sort it.
   new: you don't have it. same: yours says the same. kept: they didn't change it since, you did, so yours stays.
   update: they changed it and you didn't, so it can update. both: the two differ and EZA Physics can't tell whose is newer, so you choose. */
function mergePlan(pay){
  const me = myTid(), tid = String(pay.tid || ''), used = new Set(), rows = [], have = new Map();
  S.bank.forEach(q => { const h = qHash(q); if (!have.has(h)) have.set(h, q); });
  (pay.questions || []).forEach(raw => {
    if (!raw || typeof raw !== 'object' || (raw.stem == null && raw.title == null)) return;
    let inc; try { inc = normalizeQuestion(clone(raw)); } catch { return; }
    const f = isObj(raw.from) ? raw.from : null, incH = qHash(inc), free = q => !used.has(q.id);
    let mine = null, base = null, how = 'id';
    if (f && f.tid === me){ mine = S.bank.find(q => q.id === f.id) || null; if (mine){ base = f.h || null; how = 'yours'; } }
    if (!mine && tid){ mine = S.bank.find(q => q.from && q.from.tid === tid && q.from.id === inc.id && free(q)) || null; if (mine){ base = mine.from.h || null; how = 'theirs'; } }
    if (!mine){ mine = S.bank.find(q => q.id === inc.id && free(q)) || null; base = null; how = 'id'; }
    if (mine) used.add(mine.id);
    const row = {inc, incH, mine, how, kind:'new'}, twin = have.get(incH);
    if (twin){ row.kind = 'same'; if (!mine || qHash(mine) !== incH) row.mine = twin; }   // you already have this exact version somewhere
    else if (mine){ const myH = qHash(mine);
      row.kind = myH === incH ? 'same' : base && incH === base ? 'kept' : base && myH === base && how === 'theirs' ? 'update' : 'both';
      // you already kept yours over this exact version of theirs: don't ask again until they change it
      if ((row.kind === 'both' || row.kind === 'update') && (S.meta.mgNo || {})[tid + '|' + inc.id] === incH) row.kind = 'kept';
      if (row.kind === 'both'){ row.areas = qDiffAreas(mine, inc); row.pick = 'both'; row.edited = how === 'yours' && base && myH === base; } }
    rows.push(row);
  });
  return {rows, by:String(pay.by || '').trim(), tid};
}
function mergeApply(plan, pay, o){
  const now = new Date().toISOString(), dMap = {};
  const dAdd = id => { if (id in dMap) return dMap[id]; const d = (pay.drawings || []).find(x => x && x.id === id); if (!d) return (dMap[id] = id);
    const ex = (S.diagrams || []).find(x => x.id === d.id); if (ex && JSON.stringify(ex.els) === JSON.stringify(d.els)) return (dMap[id] = d.id);
    const n = Object.assign(clone(d), {id:ex ? dgId() : d.id}); S.diagrams.push(n); return (dMap[id] = n.id); };
  const prep = (r, id) => { const q = clone(r.inc); SHARE_SKIP.forEach(k => delete q[k]); q.id = id; q.from = {by:plan.by, tid:plan.tid, id:r.inc.id, h:r.incH, at:now}; if (q.image && q.image.mode === 'drawing' && q.image.drawId) q.image.drawId = dAdd(q.image.drawId); return q; };
  const idMap = {}, n = {added:0, updated:0, both:0, kept:0, same:0}, done = new Set();
  plan.rows.forEach(r => {
    if (r.kind === 'new'){ const q = prep(r, S.bank.some(x => x.id === r.inc.id) ? uid() : r.inc.id); S.bank.push(q); idMap[r.inc.id] = q.id; n.added++; return; }
    if (r.kind === 'same' || r.kind === 'kept'){ idMap[r.inc.id] = r.mine.id; n.same++; return; }
    let pick = r.kind === 'update' ? (o.updates === false ? 'mine' : 'theirs') : r.pick;
    if (pick === 'theirs' && done.has(r.mine.id)) pick = 'both';
    if (pick === 'theirs'){ done.add(r.mine.id); const q = prep(r, r.mine.id); ['retired', 'favorite', 'stats', 'usedIn', 'heatLock'].forEach(k => { if (r.mine[k] !== undefined) q[k] = r.mine[k]; }); S.bank[S.bank.indexOf(r.mine)] = q; idMap[r.inc.id] = q.id; n.updated++; return; }
    if (pick === 'both'){ const q = prep(r, uid()); S.bank.splice(S.bank.indexOf(r.mine) + 1, 0, q); idMap[r.inc.id] = q.id; n.both++; return; }
    idMap[r.inc.id] = r.mine.id; n.kept++;
    S.meta.mgNo = Object.assign({}, S.meta.mgNo, {[plan.tid + '|' + r.inc.id]:r.incH});
  });
  if (Object.keys(dMap).length) drawSync();
  return {idMap, n};
}
// marks the words that differ: struck out in yours, highlighted in theirs
function wordDiff(a, b){
  const A = String(a).split(/(\s+)/).filter(x => x !== ''), B = String(b).split(/(\s+)/).filter(x => x !== ''), n = A.length, m = B.length;
  if (n * m > 250000) return [esc(a), esc(b)];
  const L = Array.from({length:n + 1}, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const sp = t => /^\s+$/.test(t), del = t => sp(t) ? esc(t) : `<del class="mg-del">${esc(t)}</del>`, ins = t => sp(t) ? esc(t) : `<ins class="mg-ins">${esc(t)}</ins>`;
  let i = 0, j = 0, oa = '', ob = '';
  while (i < n && j < m){ if (A[i] === B[j]){ oa += esc(A[i]); ob += esc(B[j]); i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) oa += del(A[i++]); else ob += ins(B[j++]); }
  while (i < n) oa += del(A[i++]); while (j < m) ob += ins(B[j++]);
  return [oa.replace(/<\/del>(\s+)<del class="mg-del">/g, '$1'), ob.replace(/<\/ins>(\s+)<ins class="mg-ins">/g, '$1')];
}
function qAnswerLine(q){
  const t = s => plainText(s).slice(0, 90);
  if (q.type === 'numerical') return (q.parts || []).map((p, i) => `(${String.fromCharCode(97 + i)}) ${p.kind === 'short' ? 'written answer' : p.kind === 'choice' ? t(((p.options || []).find(x => x.correct) || {}).text) : (p.expr || '?') + (p.units ? ' ' + p.units : '')}`).join('   ');
  if (q.type === 'true-false') return q.answer ? 'True' : 'False';
  if (Array.isArray(q.options)) return q.options.filter(x => x.correct).map(x => t(x.text)).join(', ');
  return t(q.modelAnswer || q.answer || '');
}
async function mergeReview(pay, o = {}){
  const plan = mergePlan(pay), R = plan.rows;
  if (!R.length){ toast('No questions found in what was shared', 'error'); return null; }
  const of = k => R.filter(r => r.kind === k), nNew = of('new'), nSame = of('same').length + of('kept').length, nUpd = of('update'), both = of('both');
  const who = plan.by || 'A colleague', whoQ = plan.by ? esc(plan.by) : 'they', nd = (pay.drawings || []).length;
  const pl = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const byUnit = rows => { const m = new Map(); rows.forEach(r => { const u = r.inc.topic || 'General'; m.set(u, (m.get(u) || 0) + 1); }); return [...m].map(([u, k]) => `${esc(u)} <span class="help">(${k})</span>`).join(' · '); };
  const meta = q => `${fmtNum(questionPoints(q))} pt${questionPoints(q) === 1 ? '' : 's'}${q.level ? ' · ' + LEVEL_LABEL[q.level] : ''}${q.topic ? ' · ' + q.topic : ''}`;
  const cmpCols = (r, lb) => { const a = r.mine, b = r.inc, tt = wordDiff(a.title || '', b.title || ''), st = wordDiff(plainText(a.stem).slice(0, 700) || '(no question text)', plainText(b.stem).slice(0, 700) || '(no question text)'), an = wordDiff(qAnswerLine(a), qAnswerLine(b)), mt = wordDiff(meta(a), meta(b));
    const col = (lbl, k) => `<div><b>${lbl}</b>${(a.title || '') !== (b.title || '') ? `<p class="m-0 help">Title: ${tt[k]}</p>` : ''}<p class="m-0">${st[k]}</p>${qAnswerLine(a) || qAnswerLine(b) ? `<p class="help m-0 mt-1">Answer: ${an[k]}</p>` : ''}<p class="help m-0 mt-1">${mt[k]}</p></div>`;
    return col('Yours', 0) + col(lb, 1); };
  const conflict = (r, i) => `<div class="mg-c" data-i="${i}"><div class="mg-ct"><b>${esc(r.mine.title || 'Untitled')}</b><span class="help">${esc(r.inc.topic || 'General')}${r.areas.length ? ' · Different: ' + esc(r.areas.join(', ').toLowerCase().replace(/^./, c => c.toUpperCase())) : ''}${r.edited ? ` · ${whoQ} edited your question` : ''}</span></div>
      <div class="seg mg-seg" role="group" aria-label="What to keep for ${esc(r.mine.title || 'this question')}">${[['mine', 'Keep mine'], ['theirs', 'Use theirs'], ['both', 'Keep both']].map(([v, l]) => `<button type="button" data-mg="${v}" aria-pressed="${r.pick === v}">${l}</button>`).join('')}</div>
      <details class="mg-cmp"><summary>Compare</summary><div class="mg-cols">${cmpCols(r, plan.by ? esc(plan.by) + '’s' : 'Theirs')}</div></details></div>`;
  const res = await modal({title:`${who} shared ${pay.title ? '“' + String(pay.title).slice(0, 60) + '”' : 'questions'} with you`, wide:true, body:`<div class="grid gap-3 mg">
    <p class="m-0">${pl(R.length, 'question')}${nd ? ` and ${pl(nd, 'drawing')}` : ''}${pay.config ? ', plus a test setup' : ''}.</p>
    <div class="mg-sum">
      ${nNew.length ? `<div class="mg-row"><span class="mg-ic new" aria-hidden="true">+</span><div><b>${pl(nNew.length, 'new question')}</b> will be added to your bank.<div class="help mt-1">${byUnit(nNew)}</div></div></div>` : ''}
      ${nUpd.length ? `<label class="mg-row"><span class="mg-ic upd" aria-hidden="true">↻</span><span><input type="checkbox" id="mg-upd" checked> <b>Update ${pl(nUpd.length, 'question')}</b> ${whoQ} changed since sharing ${nUpd.length === 1 ? 'it' : 'them'} with you. You hadn’t edited ${nUpd.length === 1 ? 'it' : 'them'}.</span></label>` : ''}
      ${nSame ? `<div class="mg-row"><span class="mg-ic same" aria-hidden="true">=</span><span><b>${pl(nSame, 'question')}</b> you already have. ${nSame === 1 ? 'It stays' : 'They stay'} as ${nSame === 1 ? 'it is' : 'they are'}.</span></div>` : ''}
      ${both.length ? `<div class="mg-row"><span class="mg-ic both" aria-hidden="true">!</span><span><b>${pl(both.length, 'question')}</b> ${both.length === 1 ? 'differs' : 'differ'} from your version. Choose what to keep below.</span></div>` : ''}
    </div>
    ${both.length ? `<fieldset class="fld mg-both"><legend class="fld-l">${both.length === 1 ? 'This question differs' : 'These differ'} from yours</legend>
      ${both.length > 1 ? `<div class="help mb-2">For all of them: <button type="button" class="linkbtn" data-mg-all="mine">Keep mine</button> · <button type="button" class="linkbtn" data-mg-all="theirs">Use theirs</button> · <button type="button" class="linkbtn" data-mg-all="both">Keep both</button></div>` : ''}
      <div class="mg-list">${both.map(conflict).join('')}</div>
      <p class="help m-0 mt-2">Keep both adds theirs next to yours, marked with ${whoQ === 'they' ? 'who shared it' : 'their name'}.</p></fieldset>` : ''}
    ${pay.config ? '<label class="tog"><input type="checkbox" id="mg-open" checked>Open their test in the generator</label>' : ''}
    <p class="help m-0">These become your own copies: edit them freely. Anything added here can be undone right after.</p></div>`,
    onOpen:root => {
      const set = (c, v) => { both[+c.dataset.i].pick = v; $$('[data-mg]', c).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mg === v))); };
      $$('.mg-c', root).forEach(c => $$('[data-mg]', c).forEach(b => b.onclick = () => set(c, b.dataset.mg)));
      $$('[data-mg-all]', root).forEach(b => b.onclick = () => $$('.mg-c', root).forEach(c => set(c, b.dataset.mgAll)));
    },
    actions:[{label:'Not now', value:null}, {label:nNew.length || nUpd.length || both.length ? 'Add to my bank' : 'OK', kind:'primary', run:root => ({updates:!$('#mg-upd', root) || $('#mg-upd', root).checked, open:!!($('#mg-open', root) || {}).checked})}]});
  if (!res) return null;
  return bigRun(['Shared questions added', 'adding shared questions', 'Your question bank is back the way it was'], async () => {
    const {idMap, n} = mergeApply(plan, pay, res);
    S.dirty = true; S.statsDirty = true; saveSoon();
    const parts = [n.added && `added ${pl(n.added, 'question')}`, n.updated && `updated ${pl(n.updated, 'question')}`, n.both && `kept both versions of ${pl(n.both, 'question')}`].filter(Boolean);
    const msg = parts.length ? parts.join(', ').replace(/^./, c => c.toUpperCase()) : 'Nothing new: you already had all of these';
    if (res.open && pay.config){ if (await keepCurrent()){ const c = clone(pay.config); c.selected = (c.selected || []).map(id => idMap[id] || id); const as = {}; Object.keys(c.assign || {}).forEach(k => { as[idMap[k] || k] = c.assign[k]; }); c.assign = as; startDoc(c); } }
    else afterBankChange(true);
    toast(msg, parts.length ? 'success' : '');
    return n;
  });
}
async function shareReceive(code){
  let pay; try { pay = typeof code === 'string' ? await unpackPractice(code) : code; } catch { pay = null; }
  if (history.replaceState && /^#share=/.test(location.hash)) history.replaceState(null, '', location.href.split('#')[0]);
  if (!pay || pay.kind !== 'physgen-share' || !Array.isArray(pay.questions)){ toast('That share link is incomplete. Ask for it again.', 'error'); return; }
  return mergeReview(pay, {source:'link'});
}
async function shareOpenDialog(){
  const r = await modal({title:'Open a shared link', body:`<div class="grid gap-2"><p class="help m-0">Paste the link a colleague sent you. EZA Physics shows you what’s new before it adds anything.</p><textarea class="inp mono" id="so-l" rows="4" style="font-size:12px"></textarea></div>`,
    actions:[{label:'Cancel', value:null}, {label:'Open', kind:'primary', run:root => $('#so-l', root).value.trim() || null}]});
  if (!r) return;
  if (/^\s*\{/.test(r)){ try { return shareReceive(JSON.parse(r)); } catch {} }
  const m = /#share=([A-Za-z0-9_-]+)/.exec(r) || /^([A-Za-z0-9_-]{20,})$/.exec(r); if (!m){ toast('That doesn’t look like an EZA Physics share link', 'error'); return; }
  return shareReceive(m[1]);
}
if (/^#share=/.test(location.hash)){ const code = location.hash.slice(7); const wait = () => S.config && S.ui && S.ui.ws ? shareReceive(code) : setTimeout(wait, 250); setTimeout(wait, 600); }
Object.assign(ACT, {share:() => shareDialog(), 'share-open':() => shareOpenDialog()});

/* ---------- One-page student report: score by standard and unit, what to practice ---------- */
function reportHTML(v, cfg, st, seed){
  const items = gradeItems(v), sc = studentScore(v, st, seed), pct = sc.total ? sc.pts / sc.total : 0, cvs = curvedScore(v, st, seed || cfg.seed);
  const groups = (key) => { const g = {}; items.forEach((it, j) => { const r = sc.per[j]; if (r.state === 'dropped') return; key(it).forEach(k => { const x = g[k] = g[k] || {pts:0, max:0, n:0, miss:[]}; x.pts += r.pts; x.max += r.max; x.n++; if (r.pts < r.max - 1e-9) x.miss.push(it.num); }); }); return Object.entries(g).sort((a, b) => a[1].pts / (a[1].max || 1) - b[1].pts / (b[1].max || 1)); };
  const stds = groups(it => String(it.standards || '').split(',').map(s => s.trim()).filter(Boolean));
  const units = groups(it => [it.topic || 'General']);
  const bar = (p) => `<span class="rp-bar"><span style="width:${Math.round(p * 100)}%;background:${p >= 0.8 ? '#16a34a' : p >= 0.6 ? '#d97706' : '#dc2626'}"></span></span>`;
  const row = ([k, x], label) => { const p = x.max ? x.pts / x.max : 0; return `<tr><td>${label}</td><td class="rp-n">${fmtNum(Math.round(x.pts * 10) / 10)} / ${fmtNum(x.max)}</td><td>${bar(p)} <b>${Math.round(p * 100)}%</b></td><td class="rp-m">${x.miss.length ? 'Missed #' + x.miss.join(', #') : 'All correct'}</td></tr>`; };
  const weak = units.filter(([, x]) => x.max && x.pts / x.max < 0.8).slice(0, 3).map(([k]) => k);
  const missed = items.map((it, j) => ({it, r:sc.per[j]})).filter(x => x.r.state !== 'dropped' && x.r.pts < x.r.max - 1e-9);
  const vp = cvs.curve ? cvs.cpct / 100 : pct; // the judgement matches the big number the student sees
  const verdict = vp >= 0.9 ? 'Excellent work.' : vp >= 0.8 ? 'Solid understanding, with a few things to tighten up.' : vp >= 0.6 ? 'Getting there. Focus on the areas in red and orange below.' : 'Let’s work on this together. Start with the first area listed below.';
  let h = paperOpen(cfg, 'exam rp', v) + `<header class="xh xh-lines"><div class="xh-row"><div><h1>Progress report</h1><p class="xh-meta">${esc(cfg.title || 'Test')}${S.gen.length > 1 ? ' · Version ' + esc(v.letter) : ''}${' · ' + esc(classLine(cfg))}</p></div><span class="ver-badge">${esc(st.name || 'Student')}</span></div></header>
    <div class="rp-top"><div class="rp-big">${cvs.curve ? cvPctTxt(cvs.cpct) : Math.round(pct * 100) + '%'}</div><div><div><b>${fmtNum(sc.pts)} of ${fmtNum(sc.total)} points</b>${cvs.curve ? ` · raw ${cvPctTxt(cvs.pct)} · curve: ${esc(curveLabel(cvs.curve))}` : ''}</div><div>${verdict}</div></div></div>`;
  if (stds.length) h += `<h2 class="sec-title"><span>By standard</span></h2><table class="rp-t"><tbody>${stds.map(e => { const info = typeof stdInfo === 'function' ? stdInfo(e[0]) : null; return row(e, `<b>${esc(e[0])}</b>${info && info.text ? `<div class="rp-s">${esc(String(info.text).slice(0, 110))}${String(info.text).length > 110 ? '…' : ''}</div>` : ''}`); }).join('')}</tbody></table>`;
  h += `<h2 class="sec-title"><span>By unit</span></h2><table class="rp-t"><tbody>${units.map(e => row(e, `<b>${esc(e[0])}</b>`)).join('')}</tbody></table>`;
  if (missed.length) h += `<h2 class="sec-title"><span>Questions to review</span></h2><table class="rp-t rp-q"><thead><tr><th>#</th><th>Question</th><th>Your answer</th><th>Correct answer</th></tr></thead><tbody>${missed.slice(0, 14).map(({it, r}) => `<tr><td>${it.num}</td><td>${esc(it.title)}${r.notes ? `<div class="rp-s">${esc(r.notes.join('; '))}</div>` : ''}</td><td>${esc(String(st.resp[it.num] ?? '').trim() || '(blank)')}</td><td>${keyAnswer(it)}</td></tr>`).join('')}</tbody></table>${missed.length > 14 ? `<p class="help">…and ${missed.length - 14} more.</p>` : ''}`;
  h += `<h2 class="sec-title"><span>Next steps</span></h2><ul class="rp-next">${weak.length ? weak.map(u => `<li>Practice <b>${esc(u)}</b>: redo the missed questions, then try new ones on the practice page.</li>`).join('') : '<li>Keep it up. Try the spicy problems on the next study guide for a challenge.</li>'}<li>Bring questions to help sessions. Corrections can earn back credit when your teacher allows it.</li></ul>
    <div class="rp-sign"><span>Student signature</span><span>Parent or guardian signature</span></div>`;
  return h + `</div>`;
}
ACT['g-report'] = () => { const v = gradeVer(); if (!v) return; const bk = gradeBook(), sts = bk.students.filter(st => Object.values(st.resp).some(x => String(x).trim()) || Object.keys(st.over).length);
  if (!sts.length){ toast('Enter some responses first', 'error'); return; }
  doPrint(sts.map(st => reportHTML(v, S.config, st)).join(''), [v]); };

/* ---------- Appearance (light / dark / auto) ---------- */
const THEME_L = {auto:'Match my computer', light:'Light', dark:'Dark'};
function themeLabel(){ const b = $('#theme-btn'); if (b && window.__theme) b.querySelector('b').textContent = 'Appearance: ' + THEME_L[window.__theme()]; }
ACT['theme-cycle'] = () => { if (!window.__theme) return; const o = ['auto', 'light', 'dark'], n = o[(o.indexOf(window.__theme()) + 1) % 3]; window.__theme(n); themeLabel(); toast('Appearance: ' + THEME_L[n]); };
setTimeout(themeLabel, 0);

/* ---------- Tooltips: quick, styled hover labels for every button that has a title ---------- */
(function(){
  let tipEl = null, timer = 0, curEl = null, lastHide = 0;
  const textOf = el => el.getAttribute('data-tip') || '';
  const adopt = el => { // move the native title into data-tip so the slow browser tooltip doesn't double up
    const t = el.getAttribute('title'); if (!t) return;
    if (!el.hasAttribute('aria-label') && !(el.textContent || '').trim() && /^(BUTTON|A|SUMMARY|INPUT|SELECT|LABEL|SPAN)$/.test(el.tagName)) el.setAttribute('aria-label', t);
    el.setAttribute('data-tip', t); el.removeAttribute('title');
  };
  const hide = () => { clearTimeout(timer); if (tipEl){ tipEl.remove(); tipEl = null; lastHide = Date.now(); } curEl = null; };
  const show = el => {
    const t = textOf(el); if (!t || !document.contains(el)) return;
    hide(); curEl = el; tipEl = document.createElement('div'); tipEl.className = 'pg-tip'; tipEl.setAttribute('role', 'tooltip'); tipEl.textContent = t; document.body.appendChild(tipEl);
    const r = el.getBoundingClientRect(), w = tipEl.offsetWidth, h = tipEl.offsetHeight;
    let x = r.left + r.width / 2 - w / 2, y = r.bottom + 8, below = true;
    if (y + h > innerHeight - 6){ y = r.top - h - 8; below = false; }
    x = Math.max(6, Math.min(x, innerWidth - w - 6));
    tipEl.style.left = x + 'px'; tipEl.style.top = y + 'px'; tipEl.dataset.side = below ? 'b' : 't';
    requestAnimationFrame(() => tipEl && tipEl.classList.add('on'));
  };
  const target = e => { const el = e.target && e.target.closest ? e.target.closest('[title],[data-tip]') : null; if (!el || el.closest('.paper, svg, .pr-body, #dg-svg')) return null; if (el.hasAttribute('title')) adopt(el); return textOf(el) ? el : null; };
  document.addEventListener('pointerover', e => {
    if (e.pointerType === 'touch') return;
    const el = target(e); if (el === curEl) return;
    if (!el){ if (curEl && !curEl.contains(e.target)) hide(); return; }
    clearTimeout(timer); const quick = Date.now() - lastHide < 600 || tipEl;
    timer = setTimeout(() => show(el), quick ? 60 : 380);
  }, true);
  document.addEventListener('pointerout', e => { if (curEl && (!e.relatedTarget || !curEl.contains(e.relatedTarget))) hide(); else if (!curEl) clearTimeout(timer); }, true);
  document.addEventListener('pointerdown', hide, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' || e.key === 'Tab') hide(); }, true);
  document.addEventListener('scroll', hide, true);
  document.addEventListener('focusin', e => { const el = target(e); if (el && el.matches(':focus-visible')) timer = setTimeout(() => show(el), 250); }, true);
  document.addEventListener('focusout', hide, true);
})();

/* ---------- Reteach day: the topics students did worst on in this test, written into a lesson plan ----------
   Topic scores come from every graded paper of the test (all versions and periods). The plan gets a review day whose
   topic names the weak topics, a lesson structure of bell ringer, reteach, practice and exit check, and the scores in
   Thoughts & reflection. Plans on that day and after can move one school day later. */
function rtTopicStats(){
  const src = retakeSrc(), recs = retakeGraded(src.groups), by = new Map();
  recs.forEach(st => st.per.forEach(x => { const q = src.bank.find(b => b.id === x.sid) || src.bank.find(b => b.id === x.id); if (!q) return;
    const ts = qTopics(q); (ts.length ? ts : [q.topic || 'General']).forEach(t => { const o = by.get(t) || {t, unit:q.topic || 'General', pts:0, max:0}; o.pts += x.pts; o.max += x.max; by.set(t, o); }); }));
  return {n:recs.length, rows:[...by.values()].filter(o => o.max > 0).map(o => Object.assign(o, {p:o.pts / o.max})).sort((a, b) => a.p - b.p)};
}
async function reteachDayDialog(){
  if (typeof plData !== 'function') return;
  if (S.dirty) regen();
  const st = rtTopicStats();
  if (!st.n || !st.rows.length){ toast('Grade some papers on this test first', 'error'); return; }
  const cs = plCourses(), lv = S.config.courseLevel, k0 = cs.includes(lv) ? lv : cs.includes(homeCourse()) ? homeCourse() : cs[0];
  let day = plAdd(plISO(new Date()), 1); for (let i = 0; i < 30 && !plClassDay(day, k0); i++) day = plAdd(day, 1);
  const pc = p => Math.round(p * 100) + '%';
  const r = await modal({title:'Plan a reteach day', wide:true,
    body:`<p class="help mt-0">From ${st.n} graded paper${st.n === 1 ? '' : 's'} of “${esc(S.config.title || 'this test')}”, lowest first. Ticked topics go into the plan.</p>
      <div class="grid gap-1 mb-3">${st.rows.slice(0, 12).map((o, i) => `<label class="tog"><input type="checkbox" class="rtd-t" value="${i}"${o.p < 0.7 && i < 3 ? ' checked' : ''}><span>${esc(o.t)} <span class="help">· ${pc(o.p)} of the points</span></span></label>`).join('')}</div>
      <div class="flex gap-3 flex-wrap items-end">${cs.length > 1 ? F('Course', `<select class="inp" id="rtd-k">${cs.map(c => `<option value="${c}"${c === k0 ? ' selected' : ''}>${esc(plCourseName(c))}</option>`).join('')}</select>`) : ''}${F('Day', `<input type="date" class="inp" id="rtd-d" value="${day}" style="width:auto">`)}</div>
      <fieldset class="fld m-0 mt-2"><legend class="fld-l">If that day already has a plan</legend>
        <label class="tog"><input type="radio" name="rtd-m" value="push" checked><span>Move it and every later plan one school day later</span></label>
        <label class="tog"><input type="radio" name="rtd-m" value="add"><span>Add the reteach to that day's plan</span></label></fieldset>`,
    actions:[{label:'Cancel', value:null}, {label:'Add to my plans', kind:'primary', run:root => {
      const ts = $$('.rtd-t', root).filter(x => x.checked).map(x => st.rows[+x.value]); if (!ts.length){ toast('Pick at least one topic', 'error'); return false; }
      const d = $('#rtd-d', root).value; if (!plDate(d)){ toast('Pick a day', 'error'); return false; }
      return {ts, d, k:cs.length > 1 ? $('#rtd-k', root).value : k0, mode:($('input[name="rtd-m"]:checked', root) || {}).value}; }}]});
  if (!r) return;
  let s = r.d; for (let i = 0; i < 30 && !plClassDay(s, r.k); i++) s = plAdd(s, 1);
  const b = plBook(r.k), names = r.ts.map(o => o.t).join(', '), had = !plEmpty(b.days[s]);
  const note = `Reteach from “${S.config.title || 'test'}”: ${r.ts.map(o => `${o.t} ${pc(o.p)}`).join(', ')}`;
  if (had && r.mode === 'push') plShift(s, 1, [r.k]);
  const cur = b.days[s] || {};
  if (had && r.mode === 'add'){
    cur.struct = [String(cur.struct || '').trim(), `Reteach ${names} (15 min)`].filter(Boolean).join('\n');
    cur.notes = [String(cur.notes || '').trim(), note].filter(Boolean).join('\n');
  } else {
    Object.assign(cur, {type:'review', topic:`Reteach: ${names}`, struct:`Bell ringer on ${names} (5 min)\nReteach ${names} (15 min)\nPractice (25 min)\nExit check (5 min)`, notes:note});
    const u = r.ts[0].unit, pu = plUnitOf(b, s).u; if (u && u !== pu && (typeof homeBankUnit !== 'function' || homeBankUnit(pu) !== u)) cur.unit = u;
  }
  b.days[s] = cur; saveSoon();
  toast(`Reteach day on ${plUS(s)} in ${plCourseName(r.k)}${had && r.mode === 'push' ? '; later plans moved a school day' : ''}`, 'success', {label:'Open the plan', run:() => { S.ui.planCourse = r.k; S.ui.planWeek = plMonday(s); setWs('plan'); }});
}
ACT['rt-day'] = () => reteachDayDialog();
