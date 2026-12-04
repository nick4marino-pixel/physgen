/* ---------- Topics inside a unit: the editor's topic chips, the bank's topic filter, select several and tag them,
   the topics manager (add, rename, reorder, merge, delete) and topic suggestions (keywords, or AI the teacher confirms).
   The data rules live in lessons.js (qTopics, topicsOf, topicTag, topicRename, ...). ---------- */
let BSEL = null; // the bank's "select several" mode: a Set of question ids, or null when off
const tpPlural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
function qTopicChips(q){ const L = qTopics(q); return L.slice(0, 3).map(t => `<span class="chip chip-tp">${esc(t)}</span>`).join('') + (L.length > 3 ? `<span class="chip chip-tp">+${L.length - 3}</span>` : ''); }
function topicFieldHTML(q){ return `<div class="fld"><span class="fld-l">Topics in this unit</span>${topicChipsHTML(q, S.bank)}</div>`; }
function topicChipsRefresh(){ const q = curQ(), el = $('#tp-ed'); if (q && el) el.outerHTML = topicChipsHTML(q, S.bank); }
// The bank's topic filter: '' (any), '~none' (no topic) or 'unit::topic'
function topicFilterPass(q){
  const f = S.ui.ftpc; if (!f) return true;
  const T = qTopics(q); if (f === '~none') return !T.length;
  const i = f.indexOf('::'); return (q.topic || 'General') === f.slice(0, i) && T.includes(f.slice(i + 2));
}
function renderTopicFilter(){
  const el = $('#f-tpc'); if (!el) return;
  const cnt = new Map(); let none = 0;
  S.bank.forEach(q => { const u = q.topic || 'General'; if (S.ui.ftopic && u !== S.ui.ftopic) return; const T = qTopics(q); if (!T.length) none++; T.forEach(t => cnt.set(u + '::' + t, (cnt.get(u + '::' + t) || 0) + 1)); });
  const units = (S.ui.ftopic ? [S.ui.ftopic] : unitsOf(S.bank)).map(u => [u, topicsOf(u, S.bank).filter(t => cnt.has(u + '::' + t))]).filter(g => g[1].length);
  if (S.ui.ftpc && S.ui.ftpc !== '~none' && !cnt.has(S.ui.ftpc)) S.ui.ftpc = '';
  const o = (v, l) => `<option value="${esc(v)}"${(S.ui.ftpc || '') === v ? ' selected' : ''}>${esc(l)}</option>`;
  el.innerHTML = o('', 'All topics') + o('~none', `No topic (${none})`) + units.map(([u, ts]) => `<optgroup label="${esc(u)}">${ts.map(t => o(u + '::' + t, `${t} (${cnt.get(u + '::' + t)})`)).join('')}</optgroup>`).join('');
}

/* --- select several questions in the bank --- */
function renderBulkBar(){
  const el = $('#q-bulk'), btn = $('#bsel-btn'); if (btn) btn.hidden = !!BSEL; if (!el) return;
  el.hidden = !BSEL; if (!BSEL) { el.innerHTML = ''; return; }
  const n = BSEL.size, dis = n ? '' : ' disabled';
  el.innerHTML = `<div class="qb-top"><b aria-live="polite">${n ? tpPlural(n, 'question') + ' selected' : 'Tap questions to select them'}</b><button class="btn sm ghost" data-act="bsel-all">All shown</button><button class="btn sm ghost" data-act="bsel-none"${dis}>None</button><button class="btn sm ghost" data-act="bsel-off">Done</button></div>
    <div class="qb-acts"><button class="btn sm" data-act="bsel-add"${dis}>Add topic…</button><button class="btn sm" data-act="bsel-rm"${dis}>Remove topic…</button><button class="btn sm" data-act="bsel-sug" title="Topics that match each question’s words">Suggest topics…</button></div>`;
}
function bselToggle(id){
  if (BSEL.has(id)) BSEL.delete(id); else BSEL.add(id);
  renderSidebar(); const b = $(`#q-list .qitem[data-id="${CSS.escape(id)}"]`); if (b) b.focus();
}
const bselQs = () => S.bank.filter(q => BSEL && BSEL.has(q.id));
async function bulkTopicDialog(on){
  const qs = bselQs(); if (!qs.length){ toast('Select some questions first', 'error'); return; }
  const units = unitsOf(qs), opts = on ? [...new Set(units.flatMap(u => topicsOf(u, S.bank)))] : [...new Set(qs.flatMap(q => qTopics(q)))];
  if (!on && !opts.length){ toast('None of these questions has a topic'); return; }
  const head = `<p class="help mt-0">${tpPlural(qs.length, 'question')} in ${esc(units.join(', '))}.</p>`;
  const body = on ? `${head}<label class="fld"><span class="fld-l">Topic</span><input class="inp" id="bt-name" list="bt-dl" autocomplete="off" placeholder="Pick one below or type a new topic" autofocus><datalist id="bt-dl">${opts.map(t => `<option value="${esc(t)}">`).join('')}</datalist></label>${opts.length ? `<div class="tp-row mt-2">${opts.map(t => `<button type="button" class="tp-add" data-bt="${esc(t)}">${esc(t)}</button>`).join('')}</div>` : ''}`
    : `${head}<div class="grid gap-1" role="radiogroup" aria-label="Topic to remove">${opts.map((t, i) => `<label class="tog"><input type="radio" name="bt-r" value="${esc(t)}"${i ? '' : ' checked'}><span>${esc(t)} <span class="help">${qs.filter(q => qHasTopic(q, t)).length}</span></span></label>`).join('')}</div>`;
  const name = await modal({title:on ? 'Add a topic' : 'Remove a topic', body,
    onOpen:root => root.addEventListener('click', e => { const b = e.target.closest('[data-bt]'); if (b){ $('#bt-name', root).value = b.dataset.bt; $('#bt-name', root).focus(); } }),
    actions:[{label:'Cancel', value:null}, {label:on ? 'Add to selected' : 'Remove from selected', kind:'primary', run:root => { const v = on ? topicNorm($('#bt-name', root).value) : ($('input[name="bt-r"]:checked', root) || {}).value; if (!v){ toast('Pick or type a topic', 'error'); return false; } return v; }}]});
  if (!name) return;
  let n = 0;
  if (on) units.forEach(u => { const t = topicCanon(u, name, S.bank); if (!topicsOf(u, S.bank).includes(t)) topicAdd(u, t, S.bank); n += topicTag(qs.filter(q => (q.topic || 'General') === u), t, true); });
  else n = topicTag(qs, name, false);
  afterBankChange(true); toast(n ? `${on ? 'Added' : 'Removed'} “${name}” ${on ? 'to' : 'from'} ${tpPlural(n, 'question')}` : `Nothing changed: ${on ? 'they all had' : 'none had'} “${name}”`, n ? 'success' : '');
}

/* --- suggestions: keyword matches, and AI when the teacher asks. Nothing changes until the teacher applies them. --- */
async function topicSuggestDialog(){
  let qs = BSEL && BSEL.size ? bselQs() : filteredBank().filter(q => !qTopics(q).length), note = '';
  if (!qs.length){ toast(BSEL && BSEL.size ? 'Select some questions first' : 'Every question shown already has a topic'); return; }
  if (qs.length > 400){ qs = qs.slice(0, 400); note = 'Showing the first 400.'; }
  const sug = new Map(qs.map(q => [q.id, topicSuggest(q, S.bank, 3).map(t => ({t, ai:false}))])), off = new Set(); // off: boxes the teacher unticked, kept when AI adds more
  for (;;){
    const rows = qs.filter(q => (sug.get(q.id) || []).length);
    const body = `<p class="help mt-0">${BSEL && BSEL.size ? `For the ${tpPlural(qs.length, 'selected question')}` : `For the ${tpPlural(qs.length, 'question')} shown with no topic`}. Untick any you don’t want, then add. ${note}</p>
      ${rows.length ? `<div class="tps-list">${rows.map(q => `<div class="tps-row"><div class="tps-q"><b>${esc(q.title || 'Question')}</b> <span class="help">${esc(q.topic || 'General')}${qTopics(q).length ? ' · has ' + esc(qTopics(q).join(', ')) : ''}</span></div><div class="tp-row">${sug.get(q.id).map(x => `<label class="tog sm"><input type="checkbox" data-sq="${esc(q.id)}" value="${esc(x.t)}"${off.has(q.id + '|' + x.t) ? '' : ' checked'}><span>${esc(x.t)}${x.ai ? ' <span class="chip chip-ai">AI</span>' : ''}</span></label>`).join('')}</div></div>`).join('')}</div>`
        : '<p class="m-0">No topic matched these questions’ words. Try AI, or add topics by hand.</p>'}`;
    const r = await modal({title:'Suggested topics', wide:true, body,
      actions:[{label:'Cancel', value:null}, {label:'Ask AI too', kind:'ai-only', run:root => { off.clear(); $$('[data-sq]', root).forEach(c => { if (!c.checked) off.add(c.dataset.sq + '|' + c.value); }); return 'ai'; }}].concat(rows.length ? [{label:'Add ticked topics', kind:'primary', run:root => $$('[data-sq]', root).filter(c => c.checked).map(c => [c.dataset.sq, c.value])}] : [])});
    if (!r) return;
    if (r === 'ai'){ const got = await topicAskAI(qs); if (got) got.forEach((L, id) => { const cur = sug.get(id) || []; L.forEach(t => { if (!cur.some(x => x.t === t)) cur.push({t, ai:true}); }); sug.set(id, cur); }); continue; }
    let n = 0; const byId = new Map(S.bank.map(q => [q.id, q]));
    r.forEach(([id, t]) => { const q = byId.get(id); if (q) n += topicTag([q], t, true); });
    afterBankChange(true); toast(n ? `Added ${tpPlural(n, 'topic')}` : 'Nothing added', n ? 'success' : ''); return;
  }
}
// Ask the AI for each question's topics from its unit's list. Only question text goes. Returns Map(id -> [topics]) or null.
async function topicAskAI(qs){
  const r0 = await aiReady(); if (!r0) return null;
  const list = qs.slice(0, 60), units = unitsOf(list), lists = {}; units.forEach(u => { lists[u] = topicsOf(u, S.bank); });
  if (!units.some(u => lists[u].length)){ toast('These units have no topics yet. Add some in Topics in each unit first.', 'error'); return null; }
  const prompt = `You are helping a 10th-grade physics teacher sort exam questions into topics within each unit.
Topics allowed for each unit (use only these exact names):
${JSON.stringify(lists)}
For each question, pick the one to three topics it really uses. A question can have more than one. Leave a question out if none fit.
Questions:
${JSON.stringify(list.map(q => ({id:q.id, unit:q.topic || 'General', title:q.title || '', text:qStemLine(q, 400)})))}
Answer with ONLY a JSON object mapping each question id to an array of topic names, like {"id1":["Topic A"]}.`;
  let out;
  try { out = await aiBusy('Asking AI for topics…', async (signal, live) => aiJSON(await aiAsk(prompt, {signal, onText:x => live(x.text)}))); }
  catch (e){ toast(e.message, 'error'); return null; }
  if (!out || typeof out !== 'object') return null;
  const m = new Map(); list.forEach(q => { const L = Array.isArray(out[q.id]) ? out[q.id].map(topicNorm).filter(t => (lists[q.topic || 'General'] || []).includes(t) && !qHasTopic(q, t)) : []; if (L.length) m.set(q.id, L); });
  if (qs.length > 60) toast('AI looked at the first 60 questions. Run it again after adding these for more.');
  return m;
}

/* --- the topics manager: one unit's topics in teaching order --- */
async function topicsManager(unit){
  const units = unitsOf(S.bank.filter(q => !q.retired)).concat(Object.keys(builtinUnitTopics())).filter((u, i, a) => a.indexOf(u) === i);
  unit = units.includes(unit) ? unit : (curQ() || {}).topic || units[0];
  let edit = null; // {kind:'ren'|'merge'|'del', t}
  const changed = () => { S.dirty = true; saveSoon(); };
  const draw = root => {
    const box = $('#tpm', root); if (!box) return;
    const ts = topicsOf(unit, S.bank), inU = S.bank.filter(q => (q.topic || 'General') === unit), cnt = t => inU.filter(q => qHasTopic(q, t)).length, none = inU.filter(q => !qTopics(q).length).length;
    const ed = edit ? (edit.kind === 'ren' ? `<div class="tpm-ed"><label class="fld"><span class="fld-l">Rename “${esc(edit.t)}” to</span><input class="inp" id="tpm-rn" value="${esc(edit.t)}"></label><div class="flex gap-2"><button type="button" class="btn sm primary" data-tm="ren-ok">Rename</button><button type="button" class="btn sm" data-tm="cancel">Cancel</button></div></div>`
      : edit.kind === 'merge' ? `<div class="tpm-ed"><label class="fld"><span class="fld-l">Merge “${esc(edit.t)}” into</span><select class="inp" id="tpm-mg">${ts.filter(t => t !== edit.t).map(t => `<option value="${esc(t)}">${esc(t)}</option>`).join('')}</select></label><p class="help m-0">Its ${tpPlural(cnt(edit.t), 'question')} get the other topic, and “${esc(edit.t)}” goes away.</p><div class="flex gap-2"><button type="button" class="btn sm primary" data-tm="merge-ok">Merge</button><button type="button" class="btn sm" data-tm="cancel">Cancel</button></div></div>`
      : `<div class="tpm-ed"><p class="m-0">Delete “${esc(edit.t)}”? ${cnt(edit.t) ? `Its ${tpPlural(cnt(edit.t), 'question')} keep their other topics.` : 'No question has it.'}</p><div class="flex gap-2"><button type="button" class="btn sm danger" data-tm="del-ok">Delete</button><button type="button" class="btn sm" data-tm="cancel">Cancel</button></div></div>`) : '';
    box.innerHTML = `<label class="fld"><span class="fld-l">Unit</span><select class="inp" id="tpm-u">${units.map(u => `<option value="${esc(u)}"${u === unit ? ' selected' : ''}>${esc(u)}</option>`).join('')}</select></label>
      <p class="help">In teaching order. Renaming or merging a topic changes every question that has it.</p>
      ${ts.length ? `<ol class="tpm-list">${ts.map((t, i) => `<li data-t="${esc(t)}"${edit && edit.t === t ? ' class="on"' : ''}><span class="tpm-n">${esc(t)}</span><span class="help tpm-c">${tpPlural(cnt(t), 'question')}</span><span class="tpm-b"><button type="button" class="btn sm ghost" data-tm="up" aria-label="Move ${esc(t)} up"${i ? '' : ' disabled'}>↑</button><button type="button" class="btn sm ghost" data-tm="down" aria-label="Move ${esc(t)} down"${i < ts.length - 1 ? '' : ' disabled'}>↓</button><button type="button" class="btn sm ghost" data-tm="ren">Rename</button>${ts.length > 1 ? '<button type="button" class="btn sm ghost" data-tm="merge">Merge…</button>' : ''}<button type="button" class="btn sm ghost" data-tm="del">Delete</button></span></li>`).join('')}</ol>` : '<p class="m-0">This unit has no topics yet.</p>'}
      ${none ? `<p class="help">${tpPlural(none, 'question')} in ${esc(unit)} ${none === 1 ? 'has' : 'have'} no topic. Tag them in the bank: Select, then Add topic or Suggest topics.</p>` : ''}
      ${ed}
      <div class="flex gap-2 mt-2"><input class="inp" id="tpm-new" placeholder="New topic, e.g. Hooke’s law" aria-label="New topic" autocomplete="off"><button type="button" class="btn sm" data-tm="add">Add topic</button></div>`;
    const f = edit && $(edit.kind === 'ren' ? '#tpm-rn' : edit.kind === 'merge' ? '#tpm-mg' : '[data-tm="del-ok"]', box); if (f){ f.focus(); if (f.select) f.select(); }
  };
  const act = (root, k, t) => {
    if (k === 'up' || k === 'down'){ if (topicMove(unit, t, k === 'up' ? -1 : 1, S.bank)) changed(); draw(root); const b = $(`#tpm li[data-t="${CSS.escape(t)}"] [data-tm="${k}"]`, root); if (b && !b.disabled) b.focus(); return; }
    if (k === 'ren' || k === 'merge' || k === 'del'){ edit = {kind:k, t}; draw(root); return; }
    if (k === 'cancel'){ edit = null; draw(root); return; }
    if (k === 'ren-ok' || k === 'merge-ok'){
      const to = topicCanon(unit, $(k === 'ren-ok' ? '#tpm-rn' : '#tpm-mg', root).value, S.bank, edit.t); if (!to){ toast('Type a name', 'error'); return; }
      const merge = to !== edit.t && topicsOf(unit, S.bank).includes(to), n = topicRename(unit, edit.t, to, S.bank);
      // the current test's blueprint rows follow the rename too
      const bp = S.config && S.config.blueprint; if (bp && Array.isArray(bp.rows) && (!bp.unit || bp.unit === unit)) bp.rows.forEach(r => { if (r.lesson && topicNorm(r.lesson) === edit.t) r.lesson = to; });
      toast(to === edit.t ? 'Nothing changed' : `${merge ? 'Merged into' : 'Renamed to'} “${to}”: ${tpPlural(n, 'question')}`, 'success'); edit = null; changed(); afterBankChange(false); draw(root); return; }
    if (k === 'del-ok'){ const n = topicDelete(unit, edit.t, S.bank); toast(n ? `Deleted “${edit.t}” from ${tpPlural(n, 'question')}` : `Deleted “${edit.t}”`, 'success'); edit = null; changed(); afterBankChange(false); draw(root); return; }
    if (k === 'add'){ const i = $('#tpm-new', root), v = topicNorm(i.value); if (!v){ toast('Type a topic name first', 'error'); i.focus(); return; }
      if (!topicAdd(unit, v, S.bank)){ toast(`“${v}” is already a topic in ${unit}`, 'error'); return; } changed(); draw(root); const j = $('#tpm-new', root); if (j) j.focus(); toast(`Added “${v}”`, 'success'); }
  };
  await modal({title:'Topics in each unit', wide:true, body:'<div id="tpm" class="grid gap-2"></div>', actions:[{label:'Done', kind:'primary', value:true}],
    onOpen:root => { draw(root);
      root.addEventListener('click', e => { const b = e.target.closest('[data-tm]'); if (!b || b.disabled) return; const li = b.closest('li[data-t]'); act(root, b.dataset.tm, li ? li.dataset.t : ''); });
      root.addEventListener('change', e => { if (e.target.id === 'tpm-u'){ unit = e.target.value; edit = null; draw(root); $('#tpm-u', root).focus(); } });
      root.addEventListener('keydown', e => { if (e.key !== 'Enter') return; const id = e.target.id; if (id === 'tpm-new' || id === 'tpm-rn'){ e.preventDefault(); e.stopPropagation(); act(root, id === 'tpm-new' ? 'add' : 'ren-ok', ''); } }); }});
  renderBank();
}

Object.assign(ACT, {
  'q-topic-add':b => { const q = curQ(); if (!q) return; let t = b && b.dataset && b.dataset.t;
    if (!t){ const i = $('#tp-new'); t = topicNorm(i && i.value); if (!t){ toast('Type a topic name first', 'error'); if (i) i.focus(); return; } }
    const u = q.topic || 'General'; t = topicCanon(u, t, S.bank); if (!topicsOf(u, S.bank).includes(t)) topicAdd(u, t, S.bank);
    topicTag([q], t, true); topicChipsRefresh(); afterBankChange(false); const i = $('#tp-new'); if (i && !(b && b.dataset && b.dataset.t)) i.focus(); },
  'q-topic-del':b => { const q = curQ(); if (!q) return; topicTag([q], b.dataset.t, false); topicChipsRefresh(); afterBankChange(false); const n = $('#tp-new'); if (n) n.focus(); },
  'topics-manage':b => topicsManager(b && b.dataset && b.dataset.unit),
  'bsel-on':() => { BSEL = new Set(); renderSidebar(); const f = $('#q-bulk button'); if (f) f.focus(); },
  'bsel-off':() => { BSEL = null; renderSidebar(); const b = $('#bsel-btn'); if (b) b.focus(); },
  'bsel-all':() => { filteredBank().forEach(q => BSEL.add(q.id)); renderSidebar(); },
  'bsel-none':() => { BSEL.clear(); renderSidebar(); },
  'bsel-add':() => bulkTopicDialog(true),
  'bsel-rm':() => bulkTopicDialog(false),
  'bsel-sug':() => topicSuggestDialog(),
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target && e.target.id === 'tp-new'){ e.preventDefault(); ACT['q-topic-add'](null); } });
