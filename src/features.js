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
async function studyGuideDialog(units){
  const pool0 = S.bank.filter(q => !q.retired);
  let cur = units && units.length ? new Set(units) : new Set(S.gen[0] && S.gen[0].count ? S.gen[0].sections.flatMap(s => s.items.map(it => it.topic || 'General')) : []);
  if (!cur.size && teachUnit()) cur = new Set([teachUnit()]);
  const lv = (l, n, k) => `<div class="grid grid-cols-[90px_1fr_1fr] gap-2 items-end"><b class="pb-2">${LEVEL_ICON[l]} ${LEVEL_LABEL[l]}</b>${F('Problems', `<input class="inp" type="number" min="0" max="30" id="sg-n-${l}" value="${n}">`)}${F('Students choose', `<input class="inp" type="number" min="0" max="30" id="sg-k-${l}" value="${k}">`)}</div>`;
  const r = await modal({title:'New study guide', wide:true,
    body:`<div class="grid gap-3">
      ${F('Title', `<input class="inp" id="sg-title" value="Study guide: ${cur.size && cur.size <= 2 ? esc([...cur].sort(unitSort).join(' and ')) : ''}">`)}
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
    const have = shuffle(pool.filter(q => (heatOf(q) || 'medium') === l), Math.random);
    // spread across topics
    const byT = r.topics.map(t => have.filter(q => (q.topic || 'General') === t)), got = [];
    while (got.length < want && byT.some(a => a.length)) byT.forEach(a => { if (got.length < want && a.length) got.push(a.shift()); });
    if (got.length < want) short.push(LEVEL_LABEL[l].toLowerCase());
    if (!got.length) return;
    const k = Math.min(r.lv[l].k, got.length), id = 'sg-' + l;
    sections.push(newSection({id, title:`${LEVEL_LABEL[l]}${k && k < got.length ? ` (Choose ${k})` : ''}`, instructions:k && k < got.length ? `Do any ${k} of these ${got.length}.` : '', types:[], count:0, shuffle:false}));
    got.forEach(q => { picked.push(q.id); assign[q.id] = id; });
  });
  const cfg = {title:r.title, docType:'review', directions:r.req, versions:1, seed:rollSeedWord(), selected:picked, assign, overrides:{}, mods:[], target:'', courseLevel:'', avoidUsed:false,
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
  const ws = bellWeights(pool), out = [], usedT = {};
  while (out.length < n && ws.length){
    // spread across units: lower the weight of a unit each time it is picked
    const adj = ws.map(x => x.w / (1 + 2 * (usedT[x.q.topic || 'General'] || 0))), tot = adj.reduce((a, x) => a + x, 0);
    let r = Math.random() * tot, i = 0; while (i < adj.length - 1 && r > adj[i]){ r -= adj[i]; i++; }
    const x = ws.splice(i, 1)[0]; out.push(x); usedT[x.q.topic || 'General'] = (usedT[x.q.topic || 'General'] || 0) + 1;
  }
  return out;
}
async function bellDialog(units){
  const pool0 = S.bank.filter(q => !q.retired), spiral = units && units.length ? units[0] : (teachUnit() || '');
  const given = new Set(); S.history.forEach(e => ((e.config || {}).selected || []).forEach(id => given.add(id)));
  const taught = new Set(pool0.filter(q => given.has(q.id)).map(q => q.topic || 'General'));
  const r = await modal({title:'Bell ringer', wide:true, body:`<div class="grid gap-3"><p class="help m-0">Quick review problems with fresh numbers. Questions your classes got wrong, and units where they scored low, come up more often. Units are spread out.</p>
    <div class="grid sm:grid-cols-2 gap-3">${F('How many problems', `<select class="inp" id="bl-n">${[2, 3, 4, 5].map(n => `<option${n === 3 ? ' selected' : ''}>${n}</option>`).join('')}</select>`)}${F('Kinds', `<select class="inp" id="bl-k"><option value="numerical,short-answer,multiple-choice,true-false">Any</option><option value="numerical">Calculations only</option><option value="multiple-choice,true-false">Quick checks (multiple choice, true/false)</option></select>`)}</div>
    ${topicPickHTML(pool0, 'bl-t', spiral ? new Set(unitsUpTo(spiral)) : taught.size ? taught : new Set(topicList(pool0)))}
    <p class="help m-0">${spiral ? `${esc(spiral)} and the units before it are ticked.` : taught.size ? 'Units you have already tested are ticked.' : 'No saved tests yet, so every unit is ticked.'}</p></div>`,
    actions:[{label:'Cancel', value:null}, {label:'Print a copy', value:'print', run:root => bellRead(root, 'print')}, {label:'Put on the board', kind:'primary', run:root => bellRead(root, 'board')}]});
  if (!r) return;
  const kinds = r.k.split(','), pool = pool0.filter(q => r.topics.includes(q.topic || 'General') && kinds.includes(q.type));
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
  return {how, n:+$('#bl-n', root).value || 3, k:$('#bl-k', root).value, topics};
}
Object.assign(ACT, {
  bell:b => bellDialog(b && b.dataset && b.dataset.unit ? [b.dataset.unit] : null),
  'ref-team':() => { const R = S.config.ref = S.config.ref || {}; R.on = true; R.blocks = {team:true}; R.position = R.position || 'end'; afterCfgChange(true); toast('Reference sheet set to the team’s equation sheet', 'success'); },
  retake:() => retakeDialog(),
  'study-guide':b => studyGuideDialog(b && b.dataset && b.dataset.unit ? [b.dataset.unit] : null),
});

/* ---------- Share questions (and a test) with a colleague by link ---------- */
const SHARE_SITE = 'https://nick4marino-pixel.github.io/physgen/';
const shareBase = () => siteURL() || SHARE_SITE;
function shareClean(q){ const c = clone(q); ['retired', 'draft', 'stats', 'usedIn', 'favorite'].forEach(k => delete c[k]); return c; }
async function shareDialog(){
  if (S.dirty) regen();
  const onDoc = [...new Set(S.gen[0] ? S.gen[0].sections.flatMap(s => s.items.map(it => it.id)) : [])].map(id => S.bank.find(q => q.id === id)).filter(Boolean);
  const pool0 = S.bank.filter(q => !q.retired);
  const r = await modal({title:'Share with a colleague', wide:true, body:`<div class="grid gap-3"><p class="help m-0">Makes a link that opens PhysGen with your questions ready to add to their bank. Nothing is uploaded: the questions are packed into the link itself. Grades and rosters are never included.</p>
    <fieldset class="fld"><legend class="fld-l">What to share</legend><div class="grid gap-2">
      <label class="tog"><input type="radio" name="sh-src" value="test"${onDoc.length ? ' checked' : ' disabled'}><span>“${esc(S.config.title || 'This test')}”: its ${onDoc.length} questions and its setup, so they can open the same test</span></label>
      <label class="tog"><input type="radio" name="sh-src" value="units"${onDoc.length ? '' : ' checked'}><span>Every question in these units</span></label></div></fieldset>
    ${topicPickHTML(pool0, 'sh-t')}
    <label class="tog"><input type="checkbox" id="sh-dr" checked>Include the Diagram studio drawings those questions use</label></div>`,
    actions:[{label:'Cancel', value:null}, {label:'Make link', kind:'primary', run:root => { const src = ($('[name=sh-src]:checked', root) || {}).value, ts = $$('.sh-t', root).filter(c => c.checked).map(c => c.value);
      if (src === 'units' && !ts.length){ toast('Pick at least one unit', 'error'); return false; } return {src, ts, dr:$('#sh-dr', root).checked}; }}]});
  if (!r) return;
  const qs = r.src === 'test' ? onDoc : pool0.filter(q => r.ts.includes(q.topic || 'General'));
  const dIds = new Set(qs.map(q => q.image && q.image.mode === 'drawing' && q.image.drawId).filter(Boolean));
  const pay = {kind:'physgen-share', v:1, title:r.src === 'test' ? (S.config.title || 'Shared test') : r.ts.join(', '), questions:qs.map(shareClean), drawings:r.dr ? (S.diagrams || []).filter(d => dIds.has(d.id)) : []};
  if (r.src === 'test'){ const c = clone(effectiveCfg()); delete c.overrides; pay.config = c; }
  const code = await packPractice(pay), link = `${shareBase()}#share=${code}`;
  await modal({title:'Your link is ready', wide:true, body:`<div class="grid gap-3"><p class="m-0"><b>${qs.length} question${qs.length === 1 ? '' : 's'}</b>${pay.drawings.length ? ` and ${pay.drawings.length} drawing${pay.drawings.length === 1 ? '' : 's'}` : ''}${pay.config ? ', plus the test setup' : ''}. Send this link by email or chat. When your colleague opens it, PhysGen asks before adding anything.</p>
    <textarea class="inp mono" id="sh-link" readonly rows="4" style="font-size:12px">${esc(link)}</textarea>
    <p class="help m-0">${link.length > 8000 ? 'This link is long. Some email programs cut long links, so if it doesn’t open, send the code as a file instead. ' : ''}They can also paste the link into Home ▸ “Open a link a colleague shared”.</p></div>`,
    onOpen:root => { const f = $('#sh-link', root); f.onfocus = () => f.select(); },
    actions:[{label:'Download as a file', value:'file'}, {label:'Copy link', kind:'primary', value:'copy'}]}).then(async v => {
      if (v === 'copy') toast(await copyText(link) ? 'Link copied' : 'Copy failed. Select the link and copy it.', 'success');
      if (v === 'file') download((pay.title || 'shared').replace(/[^\w\- ]+/g, '').slice(0, 40) + '.physgen-share.json', JSON.stringify(pay), 'application/json'); });
}
async function shareReceive(code){
  let pay; try { pay = typeof code === 'string' ? await unpackPractice(code) : code; } catch { pay = null; }
  if (!pay || pay.kind !== 'physgen-share' || !Array.isArray(pay.questions)){ toast('That share link is incomplete. Ask for it again.', 'error'); return; }
  const have = new Map(S.bank.map(q => [q.id, q])), same = pay.questions.filter(q => have.has(q.id) && JSON.stringify(shareClean(have.get(q.id))) === JSON.stringify(shareClean(normalizeQuestion(clone(q))))).length;
  const r = await modal({title:`Shared with you: ${esc(pay.title || 'questions')}`, wide:true, body:`<div class="grid gap-2"><p class="m-0"><b>${pay.questions.length} question${pay.questions.length === 1 ? '' : 's'}</b>${pay.drawings && pay.drawings.length ? ` and ${pay.drawings.length} drawing${pay.drawings.length === 1 ? '' : 's'}` : ''}${pay.config ? ', plus a test setup' : ''}.${same ? ` ${same} ${same === 1 ? 'is' : 'are'} already in your bank.` : ''}</p>
    <div style="max-height:36vh;overflow:auto" class="grid gap-1">${pay.questions.map(q => `<div class="help">• ${esc(q.title || 'Untitled')} <span>(${esc(q.topic || 'General')})</span></div>`).join('')}</div>
    ${pay.config ? '<label class="tog"><input type="checkbox" id="sr-open" checked>Open their test in the generator</label>' : ''}
    <p class="help m-0">New questions are added to your bank. A question with the same name tag as one of yours but different content is added as a copy, so nothing of yours is replaced.</p></div>`,
    actions:[{label:'Not now', value:null}, {label:'Add to my bank', kind:'primary', run:root => ({open:!!($('#sr-open', root) || {}).checked})}]});
  if (history.replaceState) history.replaceState(null, '', location.href.split('#')[0]);
  if (!r) return;
  const dMap = {};
  (pay.drawings || []).forEach(d => { const ex = (S.diagrams || []).find(x => x.id === d.id); if (ex && JSON.stringify(ex.els) === JSON.stringify(d.els)){ dMap[d.id] = d.id; return; } const n = Object.assign(clone(d), {id:ex ? dgId() : d.id}); S.diagrams.push(n); dMap[d.id] = n.id; });
  drawSync();
  const idMap = {}; let added = 0;
  pay.questions.forEach(raw => { const q = normalizeQuestion(clone(raw)); if (q.image && q.image.drawId && dMap[q.image.drawId]) q.image.drawId = dMap[q.image.drawId];
    const ex = have.get(q.id);
    if (ex && JSON.stringify(shareClean(ex)) === JSON.stringify(shareClean(q))){ idMap[raw.id] = ex.id; return; }
    if (ex) q.id = uid();
    S.bank.push(q); idMap[raw.id] = q.id; added++; });
  S.dirty = true; saveSoon();
  if (r.open && pay.config){ if (!await keepCurrent()) return; const c = clone(pay.config); c.selected = (c.selected || []).map(id => idMap[id] || id); const as = {}; Object.keys(c.assign || {}).forEach(k => { as[idMap[k] || k] = c.assign[k]; }); c.assign = as; startDoc(c); }
  else if (S.ui.ws === 'bank') renderBank();
  toast(`Added ${added} question${added === 1 ? '' : 's'}${pay.drawings && pay.drawings.length ? ' and their drawings' : ''}`, 'success');
}
async function shareOpenDialog(){
  const r = await modal({title:'Open a shared link', body:`<div class="grid gap-2"><p class="help m-0">Paste the link a colleague sent you.</p><textarea class="inp mono" id="so-l" rows="4" style="font-size:12px"></textarea></div>`,
    actions:[{label:'Cancel', value:null}, {label:'Open', kind:'primary', run:root => $('#so-l', root).value.trim() || null}]});
  if (!r) return;
  if (/^\s*\{/.test(r)){ try { return shareReceive(JSON.parse(r)); } catch {} }
  const m = /#share=([A-Za-z0-9_-]+)/.exec(r) || /^([A-Za-z0-9_-]{20,})$/.exec(r); if (!m){ toast('That doesn’t look like a PhysGen share link', 'error'); return; }
  shareReceive(m[1]);
}
if (/^#share=/.test(location.hash)){ const code = location.hash.slice(7); const wait = () => S.config && S.ui && S.ui.ws ? shareReceive(code) : setTimeout(wait, 250); setTimeout(wait, 600); }
Object.assign(ACT, {share:() => shareDialog(), 'share-open':() => shareOpenDialog()});

/* ---------- One-page student report: score by standard and unit, what to practice ---------- */
function reportHTML(v, cfg, st, seed){
  const items = gradeItems(v), sc = studentScore(v, st, seed), pct = sc.total ? sc.pts / sc.total : 0;
  const groups = (key) => { const g = {}; items.forEach((it, j) => { const r = sc.per[j]; if (r.state === 'dropped') return; key(it).forEach(k => { const x = g[k] = g[k] || {pts:0, max:0, n:0, miss:[]}; x.pts += r.pts; x.max += r.max; x.n++; if (r.pts < r.max - 1e-9) x.miss.push(it.num); }); }); return Object.entries(g).sort((a, b) => a[1].pts / (a[1].max || 1) - b[1].pts / (b[1].max || 1)); };
  const stds = groups(it => String(it.standards || '').split(',').map(s => s.trim()).filter(Boolean));
  const units = groups(it => [it.topic || 'General']);
  const bar = (p) => `<span class="rp-bar"><span style="width:${Math.round(p * 100)}%;background:${p >= 0.8 ? '#16a34a' : p >= 0.6 ? '#d97706' : '#dc2626'}"></span></span>`;
  const row = ([k, x], label) => { const p = x.max ? x.pts / x.max : 0; return `<tr><td>${label}</td><td class="rp-n">${fmtNum(Math.round(x.pts * 10) / 10)} / ${fmtNum(x.max)}</td><td>${bar(p)} <b>${Math.round(p * 100)}%</b></td><td class="rp-m">${x.miss.length ? 'Missed #' + x.miss.join(', #') : 'All correct'}</td></tr>`; };
  const weak = units.filter(([, x]) => x.max && x.pts / x.max < 0.8).slice(0, 3).map(([k]) => k);
  const missed = items.map((it, j) => ({it, r:sc.per[j]})).filter(x => x.r.state !== 'dropped' && x.r.pts < x.r.max - 1e-9);
  const verdict = pct >= 0.9 ? 'Excellent work.' : pct >= 0.8 ? 'Solid understanding, with a few things to tighten up.' : pct >= 0.6 ? 'Getting there. Focus on the areas in red and orange below.' : 'Let’s work on this together. Start with the first area listed below.';
  let h = paperOpen(cfg, 'exam rp', v) + `<header class="xh xh-lines"><div class="xh-row"><div><h1>Progress report</h1><p class="xh-meta">${esc(cfg.title || 'Test')}${S.gen.length > 1 ? ' · Version ' + esc(v.letter) : ''}${cfg.course ? ' · ' + esc(cfg.course) : ''}</p></div><span class="ver-badge">${esc(st.name || 'Student')}</span></div></header>
    <div class="rp-top"><div class="rp-big">${Math.round(pct * 100)}%</div><div><div><b>${fmtNum(sc.pts)} of ${fmtNum(sc.total)} points</b></div><div>${verdict}</div></div></div>`;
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
