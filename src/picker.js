/* ---------- Test builder: browse the bank, preview a problem, drag it onto the test ---------- */
const PK = {open:new Set(), ans:new Set(), roll:{}, limit:40, glim:{}, flash:null, flashScroll:false, noClick:0};
const PKD = {p:null, d:null};
const pkUI = () => (S.ui.pk = isObj(S.ui.pk) ? S.ui.pk : {q:'', topic:'', type:'', level:'', hide:false, open:{}});
const PK_IC = {
  grip:'<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" focusable="false"><g fill="currentColor"><circle cx="4.5" cy="3" r="1.3"/><circle cx="9.5" cy="3" r="1.3"/><circle cx="4.5" cy="7" r="1.3"/><circle cx="9.5" cy="7" r="1.3"/><circle cx="4.5" cy="11" r="1.3"/><circle cx="9.5" cy="11" r="1.3"/></g></svg>',
  search:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true" focusable="false"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  plus:'<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M12 5v14M5 12h14"/></svg>',
  check:'<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  x:'<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  chev:'<svg class="pk-chev" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m9 6 6 6-6 6"/></svg>',
};
// Heat as tests use it: the teacher's label, or the students' average once enough of them have rated it
function pkHeatTitle(q){ const l = heatOf(q), i = heatInfo(q); if (!l) return 'No heat level yet';
  return heatByStudents(q) ? `${LEVEL_LABEL[l]}, from ${i.n} student rating${i.n === 1 ? '' : 's'}${q.level && q.level !== l ? ` (your label: ${LEVEL_LABEL[q.level]})` : ''}` : `${LEVEL_LABEL[l]}${i.n ? ` · ${i.n} student rating${i.n === 1 ? '' : 's'} so far` : ''}`; }
const pkHeatTag = q => { const l = heatOf(q); return l ? `<span class="pk-ht pk-ht-${l}" title="${esc(pkHeatTitle(q))}">${LEVEL_ICON[l]}${LEVEL_LABEL[l]}${heatByStudents(q) ? `<span class="pk-ht-s">· ${heatInfo(q).n} student rating${heatInfo(q).n === 1 ? '' : 's'}</span>` : ''}</span>` : '<span class="pk-ht pk-ht-none">No heat</span>'; };
const PK_TYPE_SHORT = {'multiple-choice':'MC', 'multi-select':'Select', 'true-false':'T/F', numerical:'Calc', 'short-answer':'Written', 'fill-blank':'Fill-in', matching:'Match', ranking:'Rank', 'label-diagram':'Label'};

// The test's question list, grouped the way the generator places them into sections
const pkSecs = c => (c.sections && c.sections.length) ? c.sections : [{id:'all', title:'', types:[], topics:'', count:0, shuffle:true}];
function pkNatural(q, c){ const s = pkSecs(c).find(s => sectionMatches(s, q)); return s ? s.id : '_other'; }
const pkLevelSum = s => LEVELS.reduce((a, l) => a + Math.max(0, Math.floor(+((s.levels || {})[l]) || 0)), 0);
const pkDrawMode = () => +S.config.target > 0 || pkSecs(S.config).some(s => Math.floor(+s.count || 0) > 0 || pkLevelSum(s) > 0);
function pkGroups(){
  const c = S.config, by = new Map(S.bank.map(q => [q.id, q])), secs = pkSecs(c);
  let ids = (c.selected || []).filter(id => by.has(id));
  if (!c.manualOrder){ const ix = new Map(S.bank.map((q, i) => [q.id, i])); ids = ids.slice().sort((a, b) => ix.get(a) - ix.get(b)); }
  const secIds = new Set(secs.map(s => s.id)), asg = c.assign || {};
  const gs = secs.map(sec => ({sec, ids:[]}));
  const other = {sec:{id:'_other', title:c.includeUnmatched === false ? 'Left off: no section takes these' : 'Additional questions'}, ids:[], other:true};
  ids.forEach(id => { const q = by.get(id), a = asg[id]; const g = (a && secIds.has(a) ? gs.find(x => x.sec.id === a) : gs.find(x => sectionMatches(x.sec, q))) || other; g.ids.push(id); });
  if (other.ids.length) gs.push(other);
  return gs;
}
function pkEnsureManual(){
  const c = S.config; if (c.manualOrder) return;
  const ix = new Map(S.bank.map((q, i) => [q.id, i])), big = 1e9;
  c.selected = (c.selected || []).slice().sort((a, b) => (ix.has(a) ? ix.get(a) : big) - (ix.has(b) ? ix.get(b) : big));
  c.manualOrder = true;
}
// Put a question on the test (or move it): into a section, before another question or at the section's end
function pkPlace(id, secId, beforeId){
  const c = S.config, q = S.bank.find(x => x.id === id); if (!q) return;
  const wasOn = (c.selected || []).includes(id);
  pkEnsureManual();
  const gs = pkGroups(); gs.forEach(g => { g.ids = g.ids.filter(x => x !== id); });
  const secIds = new Set(pkSecs(c).map(s => s.id)), nat = pkNatural(q, c);
  let target = secId && secIds.has(secId) ? secId : nat;
  c.assign = c.assign || {};
  if (target === nat) delete c.assign[id]; else c.assign[id] = target;
  let g = gs.find(x => x.sec.id === target); if (!g){ g = {sec:{id:target}, ids:[]}; gs.push(g); }
  const i = beforeId ? g.ids.indexOf(beforeId) : -1; if (i >= 0) g.ids.splice(i, 0, id); else g.ids.push(id);
  const flat = gs.flatMap(x => x.ids), known = new Set(S.bank.map(x => x.id)), fs = new Set(flat);
  c.selected = flat.concat((c.selected || []).filter(x => !known.has(x) && !fs.has(x)));
  PK.flash = id; afterCfgChange(true); pkFlashSoon();
  const sec = pkSecs(c).find(s => s.id === target);
  if (!wasOn) pkSay(`Added “${q.title}”${sec && sec.title ? ` to ${sec.title.replace(/:.*$/, '')}` : ''}.`);
  else if (!c.keepOrder && pkSecs(c).some(s => s.shuffle)) pkSay('Moved. Turn on “Keep my order” to print the test in this order.');
}
function pkRemove(id){
  const c = S.config, q = S.bank.find(x => x.id === id);
  c.selected = (c.selected || []).filter(x => x !== id); if (c.assign) delete c.assign[id];
  afterCfgChange(true);
  pkSay(`Took “${q ? q.title : 'the question'}” off the test.`);
}
function pkSay(msg){ const r = $('#pk-live'); if (r) r.textContent = msg; toast(msg, 'success'); }
function pkFlashSoon(){
  requestAnimationFrame(() => {
    const id = PK.flash; PK.flash = null; if (!id) return;
    const row = $(`#pk-tray .pk-row[data-id="${CSS.escape(id)}"]`); if (row){ row.classList.add('pk-flash'); row.scrollIntoView({block:'nearest'}); }
    const qe = $(`#preview .q[data-qid="${CSS.escape(pvIdOf(id))}"]`);
    if (qe){ qe.classList.add('pk-flash'); if (PK.flashScroll) qe.scrollIntoView({block:'center', behavior:'smooth'}); }
    PK.flashScroll = false;
  });
}

/* ---------- The panel ---------- */
function pickerHTML(){
  pkUnitSync();
  const v = S.gen.find(g => g.letter === S.ui.ver) || S.gen[0], n = v ? v.count : 0, pts = v ? v.total : 0;
  return `<div class="pk"><div class="pk-dock" id="pk-dock" aria-hidden="true"><span class="pk-dock-t"><b>Your test</b> · ${n} question${n === 1 ? '' : 's'} · ${fmtNum(pts)} pts</span><span class="pk-dock-drop">Drop here to add it</span><button class="btn sm" data-act="pk-top" tabindex="-1">Show list</button></div>${pkTrayHTML()}${pkBrowseHTML()}<div class="sr-only" aria-live="polite" id="pk-live"></div></div>`;
}
function pkTrayHTML(){
  const c = S.config, gs = pkGroups(), v = S.gen.find(g => g.letter === S.ui.ver) || S.gen[0], n = gs.reduce((a, g) => a + g.ids.length, 0);
  const draw = pkDrawMode(), u = pkUI(), by = new Map(S.bank.map(q => [q.id, q]));
  const onTest = v ? v.count : 0, pts = v ? v.total : 0, nv = verCount(c);
  let h = `<section class="pk-tray" id="pk-tray" aria-label="Questions on this test">
    <div class="pk-tray-h items-center"><div class="pk-kicker">Your ${esc(docName(c).toLowerCase())}</div>${typeof draftStripHTML === 'function' && draftStripHTML() ? '' : `<span class="flex gap-1 justify-end"><button class="btn sm" data-act="mt-new" title="Blank, from a past test, from a preset, or let EZA Physics pick. This test stays in My tests.">+ New test</button><button class="btn sm" data-act="my-tests" title="Every test in progress and every saved test: open, copy, rename, archive">My tests</button></span>`}</div>
    <div class="min-w-0 px-1 -mt-2">
      <div class="pk-big">${onTest} question${onTest === 1 ? '' : 's'}<span class="pk-dot">·</span>${fmtNum(pts)} pt${pts === 1 ? '' : 's'}</div>
      <div class="pk-sub">${draw ? `Each version draws at random from the ${n} below` : nv > 1 ? `${nv} versions, each with its own numbers` : 'Drag to reorder'}</div>${pkMixHTML(v)}</div>`;
  if (draw) h += `<div class="pk-note"><span>Sections are set to draw questions at random, so not every question below lands on each version.</span>${n <= 80 ? `<button class="btn sm" data-act="pk-use-all">Use every question below</button>` : ''}</div>`;
  if (n > 1) h += pkOrderHTML();
  if (!n) h += `<div class="pk-empty" data-pk-zone="empty"><div class="pk-empty-ic">${PK_IC.plus}</div><b>Drag problems here</b><span>or press <b>Add</b> on any problem below.</span></div>`;
  else gs.forEach((g, gi) => {
    if (g.other && !g.ids.length) return;
    const lim = u.open && u.open[g.sec.id] ? Infinity : 8, cnt = Math.floor(+g.sec.count || 0), lv = pkLevelSum(g.sec);
    const chips = [!g.other && lv > 0 && !(+c.target > 0) ? `<span class="pk-chip">draws ${lv} by heat</span>` : '', !g.other && cnt > 0 && cnt < g.ids.length && !lv && !(+c.target > 0) ? `<span class="pk-chip">draws ${cnt} of ${g.ids.length}</span>` : '', !g.other && g.sec.shuffle && !c.keepOrder && g.ids.length > 1 ? `<span class="pk-chip" title="Order is mixed on each version">shuffled</span>` : ''].join('');
    h += `<div class="pk-grp" data-sec="${esc(g.sec.id)}"><div class="pk-grp-h"><span class="pk-grp-t">${esc(g.other ? g.sec.title : shortSec(g.sec, gi))}</span><span class="pk-grp-n">${g.ids.length}</span>${chips}</div>`;
    if (!g.ids.length) h += `<div class="pk-slot-empty">Drop problems here</div>`;
    else h += `<ol class="pk-list">${g.ids.slice(0, lim).map(id => pkRowHTML(by.get(id))).join('')}</ol>${g.ids.length > lim ? `<button class="pk-more" data-act="pk-grp-all" data-sec="${esc(g.sec.id)}">Show all ${g.ids.length}</button>` : ''}`;
    h += `</div>`;
  });
  if (n && !(c.sections || []).length) h += `<button class="pk-addsec" data-act="cfg-tab" data-tab="sections">+ Add sections <span>Split the test into parts with their own titles and instructions</span></button>`;
  return h + `</section>`;
}
const shortSec = (s, i) => String(s.title || '').trim() || (pkSecs(S.config).length > 1 ? `Section ${i + 1}` : 'Questions');
function pkRowHTML(q){
  const v = S.gen.find(g => g.letter === S.ui.ver) || S.gen[0], it = v && v.sections.flatMap(x => x.items).find(x => x.id === q.id || x.srcId === q.id);
  const alt = it && it.id !== q.id ? S.bank.find(x => x.id === it.id) : null, LV = alt && levelOf(S.config), hq = alt || q; // the version this level prints
  const pts = it ? it.points : questionPoints(q), retired = q.retired, gone = qTest(q) && !pkTestDoc(); // what it is worth on this test
  // A class period can print its own question in this spot: show that one, and say what it stands in for
  const per = S.config.period, perAlt = alt && per && ((S.config.perPin || {})[per] || {})[q.id] === alt.id, perTab = per && typeof perFind === 'function' && perFind(per) ? perFind(per).tab : per, perName = per ? String(per) : '';
  const shown = alt && (perAlt || alt.title !== q.title) ? alt : q, swapTip = shown !== q ? `${perAlt ? perName : (LV ? LV.name : 'This') + ' tests'} print${perAlt ? 's' : ''} this in place of “${q.title || 'Untitled question'}”` : '';
  return `<li class="pk-row${retired || gone ? ' off' : ''}" data-pk-drag="test" data-id="${esc(q.id)}">
    <button class="pk-grip" data-pk-key="${esc(q.id)}" aria-label="Move “${esc(q.title)}”. Use the up and down arrow keys." title="Drag to move">${PK_IC.grip}</button>
    <button class="pk-row-t" data-act="pk-goto" data-id="${esc(q.id)}" title="${esc(swapTip ? swapTip + '. Show it on the preview' : 'Show it on the preview')}">${esc(shown.title || 'Untitled question')}</button>${perAlt ? `<span class="pk-chip pk-per" title="${esc(swapTip)}">${esc(perTab)}</span>` : ''}
    ${retired ? '<span class="pk-chip">retired</span>' : ''}${pkLvOnly(q.id) ? `<span class="pk-chip" title="On this test for these levels only">${esc(S.config.lvOnly[q.id].map(k => (levelOf({courseLevel:k, levelSet:S.config.levelSet}) || {}).name || k).join(', '))} only</span>` : ''}${gone ? `<span class="pk-chip" title="${esc(docName(S.config))} is practice, so this tests-only question is left out">tests only: left out</span>` : ''}${alt ? `<span class="pk-rh pk-alt pk-ht-${heatLv(alt)}" role="img" title="${esc(`${LV ? LV.name : 'This'} tests print the ${LEVEL_LABEL[heatLv(alt)].toLowerCase()} version`)}" aria-label="${esc(`${LV ? LV.name : 'This'} tests print the ${LEVEL_LABEL[heatLv(alt)].toLowerCase()} version`)}">${LEVEL_ICON[heatLv(alt)]}</span>` : heatOf(hq) ? `<span class="pk-rh pk-ht-${heatOf(hq)}" role="img" title="${esc(pkHeatTitle(hq))}" aria-label="${esc(pkHeatTitle(hq))}">${LEVEL_ICON[heatOf(hq)]}</span>` : ''}<span class="pk-type t-${esc(shown.data && shown.data.on ? 'graph' : shown.type)}">${shown.data && shown.data.on ? 'Graph' : PK_TYPE_SHORT[shown.type] || ''}</span><span class="pk-pts">${fmtNum(pts)}</span>
    <button class="pk-x" data-act="pk-remove" data-id="${esc(q.id)}" aria-label="Take “${esc(q.title)}” off the test" title="Take off the test">${PK_IC.x}</button></li>`;
}
// "Honors only" on a question row, only when the question really leaves out one of the teacher's courses. A blueprint marks every
// question with the courses it was picked for, so a question both of a teacher's two courses share said "Regular, Honors only",
// which crowded the question names down to a few letters on a laptop.
function pkLvOnly(id){ const a = (S.config.lvOnly || {})[id]; if (!Array.isArray(a) || !a.length) return false;
  return COURSE_LEVELS.some(([k]) => !a.includes(k)); }
function pkBrowseHTML(){
  const u = pkUI(), topics = [...new Set(S.bank.map(q => q.topic || 'No topic'))];
  const sel = (id, val, opts, label) => `<select class="inp pk-sel" id="${id}" aria-label="${label}">${opts.map(([k, l]) => `<option value="${esc(k)}"${val === k ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  return `<section class="pk-browse" aria-label="Problem bank">
    <div class="pk-browse-h"><div class="pk-kicker">Problem bank</div><span class="pk-sub">Click a problem to preview it. Drag it onto your test, or press Add.</span></div>
    <div class="pk-search">${PK_IC.search}<input id="pk-search" type="search" class="inp" placeholder="Search ${S.bank.length} problems" value="${esc(u.q || '')}" aria-label="Search problems" autocomplete="off"></div>
    <div class="pk-filters">${sel('pk-topic', u.topic || '', [['', 'All units']].concat(topics.map(t => [t, t])), 'Unit')}${sel('pk-type', u.type || '', [['', 'All kinds']].concat(TYPES.map(t => [t, TYPE_LABEL[t]]), [['graph', 'Graphing (lab data)']]), 'Kind of question')}${sel('pk-level', u.level || '', [['', 'Any heat']].concat(LEVELS.map(l => [l, LEVEL_LABEL[l]])), 'Heat level')}</div>
    <label class="tog pk-hide"><input type="checkbox" id="pk-hide"${u.hide ? ' checked' : ''}>Hide problems already on the test</label>
    <div id="pk-pull">${pkPullHTML()}</div>
    <div id="pk-results">${pkResultsHTML()}</div></section>`;
}
// "Keep my order": one switch for the whole test. On, every version prints the list's order. Off, sections mix their order.
function pkOrderHTML(){
  const c = S.config, on = !!c.keepOrder, secs = pkSecs(c), some = secs.some(s => s.shuffle), all = secs.every(s => s.shuffle);
  const d = on ? 'Every version prints the questions in the order below.' : !some ? 'Nothing mixes the order right now. Turn this on to lock it.' : all ? 'Each version mixes the order' + ((c.sections || []).length > 1 ? ' within each section' : '') + ', so neighbors can’t copy.' : 'Some sections mix their order on each version.';
  return `<button type="button" class="pk-order" role="switch" aria-checked="${on}" aria-label="Keep my order" aria-describedby="pk-order-d" data-act="pk-order"><span class="pk-sw" aria-hidden="true"><span></span></span><span class="pk-order-t"><b>Keep my order</b><span class="pk-sub" id="pk-order-d">${d}</span></span></button>`;
}
function pkMixHTML(v){
  const its = v ? v.sections.flatMap(s => s.items) : []; if (!its.length) return '';
  const k = {mild:0, medium:0, spicy:0, '':0}; its.forEach(it => { k[LEVELS.includes(it.level) ? it.level : '']++; });
  const seg = l => k[l] ? `<span class="pk-mix-${l || 'none'}" style="flex:${k[l]}"></span>` : '';
  return `<div class="pk-mix" title="Heat mix on version ${esc(v.letter)}"><div class="pk-mix-bar" aria-hidden="true">${LEVELS.concat('').map(seg).join('')}</div><div class="pk-mix-t">${LEVELS.map(l => `<span class="pk-ht pk-ht-${l}">${LEVEL_ICON[l]}${k[l]} ${l}</span>`).join('')}${k[''] ? `<span class="pk-ht pk-ht-none">${k['']} unrated</span>` : ''}</div></div>`;
}
// Pull a set number of mild, medium and spicy problems at random from the ones matching the filters
function pkPullHTML(){
  const u = pkUI(), want = isObj(u.pull) ? u.pull : (u.pull = {mild:2, medium:2, spicy:1}), sel = new Set(S.config.selected || []), famOn = pkFamOn();
  const cand = pkMatches().filter(q => !pkOnTest(q, sel, famOn) && !q.retired), have = {mild:0, medium:0, spicy:0};
  cand.forEach(q => { const l = heatOf(q); if (have[l] != null) have[l]++; });
  const tot = LEVELS.reduce((a, l) => a + Math.min(have[l], Math.max(0, Math.floor(+want[l] || 0))), 0);
  const scope = [pkUI().topic, pkUI().type && TYPE_LABEL[pkUI().type], pkUI().q && `“${pkUI().q}”`].filter(Boolean).join(' · ');
  // closed (the default): one slim row that opens it; it stays the way the teacher left it
  if (!u.pullOpen) return `<button type="button" class="pk-pull-tog" data-act="pk-pull-tog" aria-expanded="false" title="Add a set number of mild, medium and spicy problems at random">${LEVEL_ICON.spicy}<span>Pull by heat</span><span class="pk-pull-sum">${LEVELS.map(l => Math.max(0, Math.floor(+want[l] || 0))).join(' · ')}</span><span class="pk-pull-chev" aria-hidden="true">›</span></button>`;
  return `<div class="pk-pull"><div class="pk-pull-h"><b>Pull by heat</b><span class="pk-sub">At random from ${scope ? esc(scope) : 'every unit'}</span><button type="button" class="pk-pull-x" data-act="pk-pull-tog" aria-expanded="true" aria-label="Close Pull by heat" title="Close">×</button></div>
    <div class="pk-pull-r">${LEVELS.map(l => `<label class="pk-step" title="${have[l]} ${LEVEL_LABEL[l].toLowerCase()} problems match, not counting ones on the test"><span class="pk-ht pk-ht-${l}">${LEVEL_ICON[l]}${LEVEL_LABEL[l]}</span><input type="number" class="inp" id="pk-pull-${l}" data-l="${l}" min="0" max="99" value="${Math.max(0, Math.floor(+want[l] || 0))}" aria-label="How many ${LEVEL_LABEL[l].toLowerCase()} problems (${have[l]} match)"></label>`).join('')}
    <button class="btn sm pk-pull-go" data-act="pk-pull"${tot ? '' : ' disabled'}>${PK_IC.plus}Add ${tot}</button></div></div>`;
}
function pkAddMany(ids){
  const c = S.config, by = new Map(S.bank.map(q => [q.id, q])), have = new Set(c.selected || []);
  const add = ids.filter(id => by.has(id) && !have.has(id)); if (!add.length) return 0;
  pkEnsureManual();
  const gs = pkGroups();
  add.forEach(id => { const nat = pkNatural(by.get(id), c); let g = gs.find(x => x.sec.id === nat); if (!g){ g = {sec:{id:nat}, ids:[]}; gs.push(g); } g.ids.push(id); });
  const flat = gs.flatMap(x => x.ids), known = new Set(S.bank.map(x => x.id)), fs = new Set(flat);
  c.selected = flat.concat((c.selected || []).filter(x => !known.has(x) && !fs.has(x)));
  PK.flash = add[0]; afterCfgChange(true); pkFlashSoon();
  return add.length;
}
// Families on the test, and (as "tw:" + id) the problems whose tweaks are on it: a tweak is the same scenario as its original
const pkFamOn = () => { const sel = new Set(S.config.selected || []), on = S.bank.filter(q => sel.has(q.id)); return new Set(on.filter(q => q.family).map(q => q.family).concat(on.map(q => 'tw:' + twRoot(q)))); };
const pkTestDoc = () => (S.config.docType || 'test') === 'test';
const pkUseTag = q => qTest(q) ? `<span class="use-test" title="Only the test generator uses this question. Practice sets, homework, study guides and games leave it out.">Tests only</span>` : '';
const pkOnTest = (q, sel, fam) => sel.has(q.id) || !!(q.family && fam.has(q.family)) || fam.has('tw:' + twRoot(q)); // this problem, another version of it, or a tweak of it
function pkMatches(){
  const u = pkUI(), sel = new Set(S.config.selected || []), famOn = u.hide ? pkFamOn() : null;
  const words = String(u.q || '').toLowerCase().split(/\s+/).filter(Boolean);
  return S.bank.filter(q => {
    if (q.retired && !sel.has(q.id)) return false;
    if (qTest(q) && !pkTestDoc() && !sel.has(q.id)) return false; // homework and review sheets are practice
    if (u.topic && (q.topic || 'No topic') !== u.topic) return false;
    if (u.type === 'graph' ? !(q.data && q.data.on) : u.type && q.type !== u.type) return false;
    if (u.level && heatOf(q) !== u.level) return false;
    if (u.hide && pkOnTest(q, sel, famOn)) return false;
    if (!words.length) return true;
    const hay = [q.title, q.stem, q.topic, q.chapters, q.standards, TYPE_LABEL[q.type]].join(' ').toLowerCase();
    return words.every(w => hay.includes(w));
  });
}
// The bank opens on the test's own unit (the unit most of its questions come from, else the unit on Home).
// A unit the teacher picks counts for that test only, so the next test opens on its own unit again.
function pkDefUnit(){
  const by = new Map(S.bank.map(q => [q.id, q])), n = {};
  (S.config.selected || []).forEach(id => { const q = by.get(id); if (q) n[q.topic || 'No topic'] = (n[q.topic || 'No topic'] || 0) + 1; });
  const top = Object.keys(n).sort((a, b) => n[b] - n[a])[0];
  const tu = typeof teachUnit === 'function' ? teachUnit() : '';
  return top || (tu && S.bank.some(q => (q.topic || 'No topic') === tu) ? tu : '');
}
function pkUnitSync(){ const u = pkUI(), d = S.meta.draftId || ''; if (u.topicFor !== d){ u.topicFor = d; u.topic = pkDefUnit(); } }
// Groups: the unit's topics in teaching order (all units: one group per unit). A question with two topics sits in both.
function pkGroupsOf(list){
  const u = pkUI(), out = new Map(), add = (k, q) => { if (!out.has(k)) out.set(k, []); out.get(k).push(q); };
  if (u.topic){ const order = topicsOf(u.topic, list); list.forEach(q => { const T = qTopics(q); if (!T.length) add('', q); else T.forEach(t => add(t, q)); });
    return [...out.keys()].sort((a, b) => (a === '' ? 1e6 : order.indexOf(a) < 0 ? 1e5 : order.indexOf(a)) - (b === '' ? 1e6 : order.indexOf(b) < 0 ? 1e5 : order.indexOf(b))).map(k => ({k, name:k || 'No topic', qs:out.get(k)})); }
  list.forEach(q => add(q.topic || 'No topic', q));
  return [...out.keys()].sort(unitSort).map(k => ({k, name:k, qs:out.get(k)}));
}
function pkResultsHTML(){
  const list = pkMatches(), sel = new Set(S.config.selected || []), u = pkUI();
  if (list.length && !String(u.q || '').trim()){ // no search: folded groups with counts; open the one you want
    const open = isObj(u.grp) ? u.grp : (u.grp = {}), gk = g => (u.topic || '*') + '|' + g.k;
    return `<div class="pk-count">${list.length} problem${list.length === 1 ? '' : 's'}${u.topic ? ` in ${esc(u.topic)}` : ''}</div><div class="pk-groups">${pkGroupsOf(list).map(g => { const on = !!open[gk(g)], lim = PK.glim[gk(g)] || 40, nOn = g.qs.filter(q => sel.has(q.id)).length;
      return `<section class="pk-g${on ? ' open' : ''}"><button type="button" class="pk-g-h" data-act="pk-grp" data-g="${esc(gk(g))}" aria-expanded="${on}">${PK_IC.chev}<span class="pk-g-n">${esc(g.name)}</span>${nOn ? `<span class="pk-g-on">${nOn} on test</span>` : ''}<span class="pk-g-c">${g.qs.length}</span></button>
        ${on ? `<div class="pk-cards">${g.qs.slice(0, lim).map(q => pkCardHTML(q, sel.has(q.id))).join('')}</div>${g.qs.length > lim ? `<button class="btn sm pk-more-btn" data-act="pk-gmore" data-g="${esc(gk(g))}">Show ${Math.min(40, g.qs.length - lim)} more</button>` : ''}` : ''}</section>`; }).join('')}</div>`;
  }
  const shown = list.slice(0, PK.limit);
  if (!list.length) return `<div class="pk-none"><b>No problems match.</b><span>Try fewer words or clear a filter.</span>${pkUI().q || pkUI().topic || pkUI().type || pkUI().level || pkUI().hide ? `<button class="btn sm" data-act="pk-clear">Clear search and filters</button>` : ''}</div>`;
  return `<div class="pk-count">${list.length} problem${list.length === 1 ? '' : 's'}</div><div class="pk-cards">${shown.map(q => pkCardHTML(q, sel.has(q.id))).join('')}</div>${list.length > shown.length ? `<button class="btn sm pk-more-btn" data-act="pk-more">Show ${Math.min(40, list.length - shown.length)} more</button>` : ''}`;
}
function pkCardHTML(q, on){
  const open = PK.open.has(q.id), pts = questionPoints(q), used = typeof usedCount === 'function' ? usedCount(q.id) : 0;
  return `<article class="pk-card t-${esc(q.type)}${open ? ' open' : ''}${on ? ' on' : ''}" data-pk-drag="bank" data-id="${esc(q.id)}">
    <div class="pk-card-h"><span class="pk-grip" aria-hidden="true">${PK_IC.grip}</span>
      <button class="pk-card-t" data-act="pk-toggle" data-id="${esc(q.id)}" aria-expanded="${open}">${PK_IC.chev}<span class="pk-card-tt">${esc(q.title || 'Untitled question')}</span><span class="pk-card-m">${pkHeatTag(q)}${pkUseTag(q)}<span class="pk-card-mt">${esc(q.topic || 'No topic')} · ${esc(TYPE_LABEL[q.type] || q.type)} · ${fmtNum(pts)} pt${pts === 1 ? '' : 's'}${used ? ` · used ${used}×` : ''}${!on && q.family && pkFamOn().has(q.family) ? ' · another version is on the test' : famSize(q) > 1 ? ` · ${famSize(q)} versions` : ''}</span></span></button>
      <button class="pk-add${on ? ' on' : ''}" data-act="${on ? 'pk-remove' : 'pk-add'}" data-id="${esc(q.id)}" aria-label="${on ? `Take “${esc(q.title)}” off the test` : `Add “${esc(q.title)}” to the test`}">${on ? PK_IC.check + 'On test' : PK_IC.plus + 'Add'}</button></div>
    ${open ? `<div class="pk-card-b">${pkPreviewHTML(q)}</div>` : ''}</article>`;
}
function pkPreviewHTML(q){
  let inst; try { inst = instantiate(q, rngFor('pk', q.id, PK.roll[q.id] || 0), S.config); } catch (e){ return `<div class="err-box">${esc(e.message)}</div>`; }
  inst.num = 1;
  const ans = PK.ans.has(q.id), cfg = Object.assign({}, S.config, {vis:Object.assign({}, S.config.vis, {qPoints:true})});
  const p = S.config.preview || {}, style = `--pf:${FONTS[p.font] || FONTS['Crimson Pro']};--ps:1;--plh:1.45;--sf:1;--acc:${ACCENTS[p.accent] || ACCENTS.cobalt}`;
  const body = ans ? questionHTML(inst, cfg, 'rubric').replace(/<\/div><\/div>$/, rubricBlock(inst) + '</div></div>') : questionHTML(inst, cfg, 'exam');
  const canRoll = (q.vars || []).some(v => v && v.name);
  return `${inst.errors.length ? `<div class="err-box">${inst.errors.map(esc).join('<br>')}</div>` : ''}<div class="paper mini pk-paper${(S.config.vis || {}).noUnits !== false ? ' no-pu' : ''}" style="${style}">${body}</div>
    <div class="pk-card-a"><button class="btn sm" data-act="pk-ans" data-id="${esc(q.id)}" aria-pressed="${ans}">${ans ? 'Hide answer' : 'Show answer'}</button>${canRoll ? `<button class="btn sm" data-act="pk-roll" data-id="${esc(q.id)}" title="See it with other numbers">↻ New numbers</button>` : ''}<button class="btn sm ghost" data-act="go-q" data-id="${esc(q.id)}">Edit in bank</button></div>`;
}
function pkTrayRefresh(){ const t = $('#pk-tray'); if (t) t.outerHTML = pkTrayHTML(); const d = $('#pk-dock .pk-dock-t'); if (d){ const v = S.gen.find(g => g.letter === S.ui.ver) || S.gen[0], n = v ? v.count : 0; d.innerHTML = `<b>Your test</b> · ${n} question${n === 1 ? '' : 's'} · ${fmtNum(v ? v.total : 0)} pts`; } }
function pkRenderResults(){ const r = $('#pk-results'); if (r) r.innerHTML = pkResultsHTML(); const pl = $('#pk-pull'); if (pl) pl.innerHTML = pkPullHTML(); }
function pkCard(id){ const q = S.bank.find(x => x.id === id); if (!q) return; $$(`#pk-results .pk-card[data-id="${CSS.escape(id)}"]`).forEach(el => { el.outerHTML = pkCardHTML(q, (S.config.selected || []).includes(id)); }); } // a question with two topics shows in two groups

Object.assign(ACT, {
  'pk-add':b => { PK.flashScroll = true; pkPlace(b.dataset.id, null, null); },
  'pk-remove':b => pkRemove(b.dataset.id),
  'pk-toggle':b => { const id = b.dataset.id; if (PK.open.has(id)) PK.open.delete(id); else PK.open.add(id); pkCard(id); const t = $(`#pk-results .pk-card[data-id="${CSS.escape(id)}"] .pk-card-t`); if (t) t.focus({preventScroll:true}); },
  'pk-ans':b => { const id = b.dataset.id; if (PK.ans.has(id)) PK.ans.delete(id); else PK.ans.add(id); pkCard(id); const x = $(`#pk-results .pk-card[data-id="${CSS.escape(id)}"] [data-act=pk-ans]`); if (x) x.focus({preventScroll:true}); },
  'pk-roll':b => { const id = b.dataset.id; PK.roll[id] = (PK.roll[id] || 0) + 1; pkCard(id); const x = $(`#pk-results .pk-card[data-id="${CSS.escape(id)}"] [data-act=pk-roll]`); if (x) x.focus({preventScroll:true}); },
  'pk-more':() => { PK.limit += 40; pkRenderResults(); },
  'pk-grp':b => { const u = pkUI(), k = b.dataset.g; u.grp = isObj(u.grp) ? u.grp : {}; if (u.grp[k]) delete u.grp[k]; else u.grp[k] = 1; pkRenderResults(); const h = $(`#pk-results .pk-g-h[data-g="${CSS.escape(k)}"]`); if (h) h.focus({preventScroll:true}); saveSoon(); },
  'pk-gmore':b => { const k = b.dataset.g; PK.glim[k] = (PK.glim[k] || 40) + 40; pkRenderResults(); },
  'pk-pull-tog':() => { const u = pkUI(); u.pullOpen = !u.pullOpen; const pl = $('#pk-pull'); if (pl){ pl.innerHTML = pkPullHTML(); const f = u.pullOpen ? $('#pk-pull-mild') : $('.pk-pull-tog'); if (f) f.focus(); } saveSoon(); },
  'pk-pull':() => {
    const u = pkUI(), want = isObj(u.pull) ? u.pull : {}, sel = new Set(S.config.selected || []), famOn = pkFamOn();
    const cand = pkMatches().filter(q => !pkOnTest(q, sel, famOn) && !q.retired), picked = [], got = [], short = [];
    LEVELS.forEach(l => { const n = Math.max(0, Math.floor(+want[l] || 0)); if (!n) return;
      const pool = []; // one version of a problem at most
      shuffle(cand.filter(q => heatOf(q) === l), Math.random).forEach(q => { if (pool.length >= n || (q.family && famOn.has(q.family)) || famOn.has('tw:' + twRoot(q))) return; pool.push(q); if (q.family) famOn.add(q.family); famOn.add('tw:' + twRoot(q)); });
      picked.push(...pool.map(q => q.id));
      if (pool.length) got.push(`${pool.length} ${l}`); if (pool.length < n) short.push(`${l} (${pool.length} of ${n})`); });
    if (!picked.length){ toast('No problems match those filters at that heat. Try another unit or clear a filter.', 'error'); return; }
    PK.flashScroll = true; const n = pkAddMany(picked);
    pkSay(`Added ${n} problem${n === 1 ? '' : 's'}: ${got.join(', ').replace(/, ([^,]*)$/, ' and $1')}.${short.length ? ` Not enough ${short.join(', ')} matched.` : ''}`);
  },
  'pk-clear':() => { Object.assign(pkUI(), {q:'', topic:'', type:'', level:'', hide:false}); PK.limit = 40; renderCfg(); saveSoon(); },
  'pk-grp-all':b => { const u = pkUI(); u.open = isObj(u.open) ? u.open : {}; u.open[b.dataset.sec] = 1; renderCfg(); },
  'pk-top':() => { const pn = $('#cfg-panel'); if (pn) pn.scrollTo({top:0, behavior:'smooth'}); },
  'pk-goto':b => { const el = $(`#preview .q[data-qid="${CSS.escape(pvIdOf(b.dataset.id))}"]`); if (!el){ toast('It isn’t on this version. Sections may be drawing at random, or it’s on another version.'); return; } el.scrollIntoView({block:'center', behavior:'smooth'}); el.classList.remove('pk-flash'); void el.offsetWidth; el.classList.add('pk-flash'); },
  'pk-keep-order':() => { pkEnsureManual(); S.config.keepOrder = true; afterCfgChange(true); pkSay('Every version now keeps your order.'); },
  'pk-order':() => {
    const c = S.config;
    if (c.keepOrder){ c.keepOrder = false; if (!pkSecs(c).some(s => s.shuffle)) (c.sections || []).forEach(s => { s.shuffle = true; }); pkSay('Each version now mixes the question order.'); }
    else { pkEnsureManual(); c.keepOrder = true; pkSay('Every version now keeps your order.'); }
    afterCfgChange(true); requestAnimationFrame(() => { const sw = $('.pk-order'); if (sw) sw.focus({preventScroll:true}); });
  },
  'pk-use-all':() => { const c = S.config; (c.sections || []).forEach(s => { s.count = 0; s.levels = {mild:0, medium:0, spicy:0}; }); c.target = ''; afterCfgChange(true); pkSay('Every question in the list is now on the test.'); },
  'pk-blank':async () => {
    if (!await keepCurrent()) return;
    startDoc({title:'Untitled test', subtitle:'', docType:'test', versions:2, seed:rollSeedWord(), selected:[], assign:{}, overrides:{}, mods:[], target:'', courseLevel:'', sections:[], manualOrder:true, keepOrder:true});
    S.ui.tab = 'questions'; renderCfg(); const s = $('#pk-search'); if (s) s.focus();
    toast('Blank test ready. Drag problems onto it, or press Add.', 'success');
  },
});

/* ---------- Search and filters ---------- */
document.addEventListener('input', e => {
  if (e.target.id !== 'pk-search') return;
  pkUI().q = e.target.value; PK.limit = 40; clearTimeout(PK.t); PK.t = setTimeout(() => { pkRenderResults(); saveSoon(); }, 120);
});
document.addEventListener('input', e => {
  const l = e.target.dataset && e.target.dataset.l; if (!l || !/^pk-pull-/.test(e.target.id)) return;
  const u = pkUI(); u.pull = isObj(u.pull) ? u.pull : {}; u.pull[l] = Math.max(0, Math.min(99, Math.floor(+e.target.value || 0)));
  const sel = new Set(S.config.selected || []), famOn = pkFamOn(), cand = pkMatches().filter(q => !pkOnTest(q, sel, famOn) && !q.retired);
  const tot = LEVELS.reduce((a, k) => a + Math.min(cand.filter(q => heatOf(q) === k).length, Math.max(0, Math.floor(+u.pull[k] || 0))), 0);
  const b = $('.pk-pull-go'); if (b){ b.disabled = !tot; b.innerHTML = PK_IC.plus + 'Add ' + tot; } saveSoon();
});
document.addEventListener('change', e => {
  const id = e.target.id, u = pkUI();
  if (id === 'pk-topic'){ u.topic = e.target.value; u.topicFor = S.meta.draftId || ''; } else if (id === 'pk-type') u.type = e.target.value; else if (id === 'pk-level') u.level = e.target.value; else if (id === 'pk-hide') u.hide = e.target.checked; else return;
  PK.limit = 40; pkRenderResults(); saveSoon();
});
// Keyboard: arrow keys move a test question; Enter or Space on a card title opens it (it's a button already)
document.addEventListener('keydown', e => {
  const g = e.target.closest && e.target.closest('.pk-grip[data-pk-key]');
  if (g && (e.key === 'ArrowUp' || e.key === 'ArrowDown')){
    e.preventDefault(); const id = g.dataset.pkKey, gs = pkGroups();
    const slots = []; gs.forEach(gr => { gr.ids.forEach(x => slots.push({sec:gr.sec.id, id:x})); slots.push({sec:gr.sec.id, id:null}); });
    const flat = slots.filter(s => s.id !== id), cur = slots.findIndex(s => s.id === id);
    let k = slots.slice(0, cur).filter(s => s.id !== id).length + (e.key === 'ArrowUp' ? -1 : 1);
    if (k < 0 || k >= flat.length) return;
    const t = flat[k]; pkPlace(id, t.sec, t.id);
    requestAnimationFrame(() => { const ng = $(`#pk-tray .pk-grip[data-pk-key="${CSS.escape(id)}"]`); if (ng) ng.focus(); });
    const ix = pkGroups().flatMap(x => x.ids).indexOf(id); const r = $('#pk-live'); if (r) r.textContent = `Moved to position ${ix + 1}.`;
  }
  if (e.key === 'Escape' && PKD.d) pkDragEnd();
});

/* ---------- Drag and drop (mouse, touch and pen) ---------- */
document.addEventListener('pointerdown', e => {
  if (e.button !== 0) return;
  const src = e.target.closest && e.target.closest('[data-pk-drag]'); if (!src) return;
  const grip = !!e.target.closest('.pk-grip');
  if (e.pointerType !== 'mouse' && !grip) return; // on touch, only the grip drags; elsewhere the list scrolls
  if (!grip && e.target.closest('.pk-add, .pk-x, .pk-card-b, input, select, textarea')) return;
  if (!grip && src.classList.contains('pk-card') && !e.target.closest('.pk-card-h')) return;
  PKD.p = {x:e.clientX, y:e.clientY, kind:src.dataset.pkDrag, id:src.dataset.id, pid:e.pointerId};
  if (grip && e.pointerType !== 'mouse') e.preventDefault();
}, true);
document.addEventListener('pointermove', e => {
  const p = PKD.p; if (!p || e.pointerId !== p.pid) return;
  if (!PKD.d){ if (Math.hypot(e.clientX - p.x, e.clientY - p.y) < 6) return; pkDragStart(); }
  e.preventDefault(); PKD.d.x = e.clientX; PKD.d.y = e.clientY; pkDragMove();
}, {passive:false});
document.addEventListener('pointerup', e => { if (!PKD.p || e.pointerId !== PKD.p.pid) return; if (PKD.d){ const t = PKD.d.t, d = PKD.d; pkDragEnd(); PK.noClick = Date.now(); if (t) pkDrop(d.kind, d.id, t); } PKD.p = null; });
document.addEventListener('pointercancel', () => { if (PKD.d) pkDragEnd(); PKD.p = null; });
document.addEventListener('click', e => { if (Date.now() - PK.noClick < 350){ e.preventDefault(); e.stopPropagation(); PK.noClick = 0; } }, true);
document.addEventListener('dragstart', e => { if (e.target.closest && e.target.closest('[data-pk-drag]')) e.preventDefault(); });
document.addEventListener('selectstart', e => { if (PKD.d) e.preventDefault(); });

function pkDragStart(){
  const p = PKD.p, q = S.bank.find(x => x.id === p.id); if (!q){ PKD.p = null; return; }
  const gh = document.createElement('div'); gh.className = 'pk-ghost' + (p.kind === 'bank' && !(S.config.selected || []).includes(p.id) ? ' add' : '');
  gh.innerHTML = `${p.kind === 'bank' && !(S.config.selected || []).includes(p.id) ? `<span class="pk-ghost-b">${PK_IC.plus}</span>` : `<span class="pk-ghost-b mv">${PK_IC.grip}</span>`}<span class="pk-ghost-t">${esc(q.title || 'Untitled question')}</span><span class="pk-ghost-m">${esc(TYPE_LABEL[q.type] || '')} · ${fmtNum(questionPoints(q))} pts</span>`;
  document.body.appendChild(gh);
  const ind = document.createElement('div'); ind.className = 'pk-ind'; ind.hidden = true; document.body.appendChild(ind);
  PKD.d = {kind:p.kind, id:p.id, gh, ind, x:p.x, y:p.y, t:null, raf:0};
  document.body.classList.add('pk-dragging');
  $$(`[data-pk-drag][data-id="${CSS.escape(p.id)}"]`).forEach(el => el.classList.add('pk-src'));
  const loop = () => { if (!PKD.d) return; pkAutoScroll(); PKD.d.raf = requestAnimationFrame(loop); }; PKD.d.raf = requestAnimationFrame(loop);
}
function pkDragEnd(){
  const d = PKD.d; if (!d) return;
  cancelAnimationFrame(d.raf); d.gh.remove(); d.ind.remove(); PKD.d = null;
  document.body.classList.remove('pk-dragging');
  $$('.pk-src').forEach(el => el.classList.remove('pk-src')); $$('.pk-over').forEach(el => el.classList.remove('pk-over'));
}
function pkDragMove(){
  const d = PKD.d; if (!d) return;
  d.gh.style.transform = `translate(${Math.round(d.x + 14)}px, ${Math.round(d.y + 12)}px)`;
  d.t = pkTarget(d.x, d.y, d.id);
  $$('.pk-over').forEach(el => el.classList.remove('pk-over'));
  d.gh.classList.toggle('nodrop', !d.t);
  if (!d.t){ d.ind.hidden = true; return; }
  if (d.t.zoneEl) d.t.zoneEl.classList.add('pk-over');
  if (d.t.line){ const L = d.t.line; Object.assign(d.ind.style, {left:L.x + 'px', top:(L.y - 1.5) + 'px', width:L.w + 'px'}); d.ind.hidden = false; } else d.ind.hidden = true;
}
function pkTarget(x, y, id){
  const el = document.elementFromPoint(x, y); if (!el) return null;
  const dock = el.closest('#pk-dock.show');
  if (dock) return {zone:'dock', zoneEl:dock};
  const tray = el.closest('#pk-tray');
  if (tray){
    const tr = tray.getBoundingClientRect(), slots = [];
    $$('.pk-grp', tray).forEach(g => {
      const sec = g.dataset.sec, rows = $$('.pk-row', g);
      rows.forEach(r => { const b = r.getBoundingClientRect(); slots.push({sec, before:r.dataset.id, y:b.top - 2}); });
      const last = rows[rows.length - 1], es = $('.pk-slot-empty', g);
      if (last){ const b = last.getBoundingClientRect(); slots.push({sec, before:null, y:b.bottom + 2}); }
      else if (es){ const b = es.getBoundingClientRect(); slots.push({sec, before:null, y:b.top + b.height / 2, box:es}); }
    });
    if (!slots.length) return {zone:'tray', sec:null, before:null, zoneEl:$('.pk-empty', tray) || tray};
    let best = slots[0]; slots.forEach(s => { if (Math.abs(s.y - y) < Math.abs(best.y - y)) best = s; });
    return {zone:'tray', sec:best.sec, before:best.before, zoneEl:best.box || null, line:best.box ? null : {x:tr.left + 14, y:best.y, w:tr.width - 28}};
  }
  const pvWrap = el.closest('#preview') || (el.closest('[aria-label="Exam preview"]') && $('#preview'));
  if (pvWrap){
    const qs = $$('#preview .q[data-qid]').filter(q => q.offsetParent);
    const paper = $('#preview .paper');
    if (!qs.length) return {zone:'paper', ref:null, zoneEl:paper || pvWrap};
    let best = null, bd = Infinity;
    qs.forEach(q => { const b = q.getBoundingClientRect(); const dd = y < b.top ? b.top - y : y > b.bottom ? y - b.bottom : 0; if (dd < bd){ bd = dd; best = {q, b}; } });
    const after = y > best.b.top + best.b.height / 2, pr = (paper || best.q).getBoundingClientRect();
    return {zone:'paper', ref:best.q.dataset.qid, after, zoneEl:paper, line:{x:pr.left + 24, y:after ? best.b.bottom + 4 : best.b.top - 4, w:pr.width - 48}};
  }
  return null;
}
function pkDrop(kind, id, t){
  if (kind === 'test') id = selIdOf(id); if (t && t.ref) t.ref = selIdOf(t.ref); // a level may print another version of a question
  PK.flashScroll = t.zone === 'tray' || t.zone === 'dock';
  if (t.zone === 'dock'){ pkPlace(id, null, null); return; }
  if (t.zone === 'tray'){ pkPlace(id, t.sec, t.before); return; }
  if (!t.ref){ pkPlace(id, null, null); return; }
  if (t.ref === id) return;
  const g = pkGroups().find(x => x.ids.includes(t.ref));
  if (!g){ pkPlace(id, null, null); return; }
  const rest = g.ids.filter(x => x !== id), i = rest.indexOf(t.ref);
  pkPlace(id, g.other ? null : g.sec.id, t.after ? (rest[i + 1] || null) : t.ref);
}
function pkAutoScroll(){
  const d = PKD.d; if (!d) return;
  const areas = [$('#cfg-panel'), $('#preview') && $('#preview').parentElement].filter(Boolean);
  let moved = false;
  areas.forEach(a => { const r = a.getBoundingClientRect(); if (d.x < r.left || d.x > r.right || a.scrollHeight <= a.clientHeight) return;
    const edge = 56; let v = 0; if (d.y < r.top + edge && d.y >= r.top - 20) v = -Math.ceil((r.top + edge - d.y) / 4); else if (d.y > r.bottom - edge && d.y <= r.bottom + 20) v = Math.ceil((d.y - (r.bottom - edge)) / 4);
    if (v){ a.scrollTop += v; moved = true; } });
  const se = document.scrollingElement; if (se && se.scrollHeight > innerHeight + 4){ if (d.y < 40) { se.scrollTop -= 12; moved = true; } else if (d.y > innerHeight - 40){ se.scrollTop += 12; moved = true; } }
  if (moved) pkDragMove();
}

// A slim summary docks at the top of the panel once the test list scrolls away; it is also a drop target
function pkDockWatch(){
  const pn = $('#cfg-panel'), tray = $('#pk-tray'), dock = $('#pk-dock'); if (!pn || !tray || !dock) return;
  const upd = () => { const t = tray.getBoundingClientRect(), r = pn.getBoundingClientRect(); dock.classList.toggle('show', t.bottom < r.top + 40 || (innerWidth < 1024 && t.bottom < 60)); };
  if (!pkDockWatch.on){ pkDockWatch.on = 1; pn.addEventListener('scroll', () => pkDockWatch.f && pkDockWatch.f(), {passive:true}); addEventListener('scroll', () => pkDockWatch.f && pkDockWatch.f(), {passive:true}); }
  pkDockWatch.f = upd; requestAnimationFrame(upd); // measured with the frame, not in the middle of drawing the panel
}

/* ---------- Question preview: a pane beside any list where a teacher picks questions ---------- */
function qpvHTML(q, ans, lead){
  let inst; try { inst = instantiate(q, rngFor('qpv', q.id), S.config); } catch (e){ return `<div class="err-box">${esc(e.message)}</div>`; }
  inst.num = ''; inst.boxes = []; inst.partBoxes = null; inst.fillPage = false; inst.blank = null;
  const cfg = Object.assign({}, S.config, {vis:Object.assign({}, S.config.vis, {qPoints:true})});
  const p = S.config.preview || {}, style = `--pf:${FONTS[p.font] || FONTS['Crimson Pro']};--ps:1;--plh:1.45;--sf:1;--acc:${ACCENTS[p.accent] || ACCENTS.cobalt}`;
  const body = ans ? questionHTML(inst, cfg, 'rubric').replace(/<\/div><\/div>$/, rubricBlock(inst) + '</div></div>') : questionHTML(inst, cfg, 'exam');
  const h = heatOf(q), pts = questionPoints(q);
  return `<div class="qpv-h"><div><b>${lead ? esc(lead) + ' ' : ''}${esc(q.title || 'Untitled')}</b><span class="help block">${esc(q.topic || 'General')} · ${esc(TYPE_LABEL[q.type] || q.type)} · ${fmtNum(pts)} pt${pts === 1 ? '' : 's'}${h ? ` · ${LEVEL_LABEL[h]}` : ''}</span></div><button type="button" class="btn sm" data-qpv-ans aria-pressed="${!!ans}">${ans ? 'Hide answer' : 'Show answer'}</button></div>
    ${(inst.errors || []).length ? `<div class="err-box">${inst.errors.map(esc).join('<br>')}</div>` : ''}<div class="paper mini qpv-paper${(S.config.vis || {}).noUnits !== false ? ' no-pu' : ''}" style="${style}">${body}</div>`;
}
// Wraps the list in two columns and shows the clicked (or checked) question beside it. On a phone the preview sits above the list.
function qpvAttach(root, list, o){
  o = o || {}; if (!root || !list) return null;
  if (list.parentNode.classList.contains('qpv-cols')) return list.__qpv || null;
  const find = o.find || (id => S.bank.find(x => x.id === id));
  const wrap = document.createElement('div'); wrap.className = 'qpv-cols'; list.parentNode.insertBefore(wrap, list); wrap.appendChild(list);
  const pane = document.createElement('div'); pane.className = 'qpv-pane'; pane.setAttribute('aria-live', 'polite'); pane.setAttribute('aria-label', 'Question preview'); wrap.appendChild(pane);
  const mb = root.querySelector('.mbox'); if (mb) mb.classList.add('qpv-wide');
  const hint = o.hint || 'Click a question to preview it here.';
  const api = {cur:null, ans:false};
  api.show = id => {
    const q = id != null ? find(id) : null; api.cur = q ? id : null;
    pane.innerHTML = q ? qpvHTML(q, api.ans, o.lead ? o.lead(q, id) : '') + (o.note ? `<p class="help m-0">${o.note}</p>` : '') : `<p class="help m-0">${esc(hint)}</p>`;
    list.querySelectorAll('.qpv-on').forEach(x => x.classList.remove('qpv-on'));
    const row = q && api.rowOf(id); if (row) row.classList.add('qpv-on');
  };
  api.rowOf = id => { const sel = CSS.escape(String(id)); const i = list.querySelector(`input[value="${sel}"]`); return i ? (i.closest('label, .pp-row, .gm-pick') || i.parentNode) : list.querySelector(`[data-qpv-id="${sel}"], [data-id="${sel}"]`); };
  list.addEventListener('change', e => { const t = e.target; if (t.matches && t.matches('input[type=radio], input[type=checkbox]') && find(t.value)) api.show(t.value); });
  list.addEventListener('click', e => { if (e.target.closest('input, label, a, select, button:not([data-id]):not([data-qpv-id])')) return; const r = e.target.closest('[data-qpv-id], [data-id]'); if (r && list.contains(r)) api.show(r.dataset.qpvId || r.dataset.id); });
  pane.addEventListener('click', e => { if (e.target.closest('[data-qpv-ans]')){ api.ans = !api.ans; api.show(api.cur); } });
  api.refresh = () => { if (api.cur != null){ const row = api.rowOf(api.cur); if (row) row.classList.add('qpv-on'); } };
  list.__qpv = api; api.show(o.first != null ? o.first : null);
  return api;
}
