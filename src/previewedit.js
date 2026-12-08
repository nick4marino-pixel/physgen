/* ---------- Edit questions right on the test preview ---------- */
let pvDraft = null; // {id, q, orig, override, tab, boxes} while a question is open for editing on the preview
const pvQ = id => S.bank.find(q => q.id === id);
function pvBarHTML(id){
  const q = pvQ(id); if (!q) return '';
  const ov = !!(S.config.overrides || {})[id], boxes = ['boxEdit'].concat(WB_MAPS).some(mk => (S.config[mk] || {})[id]), fig = !!(S.config.imgEdit || {})[id], e = esc(id);
  const more = [
    ['pv-swap', '⇄ Swap…', 'Choose another question to put in its place'],
    ['pv-remove', '✕ Remove from this test', 'It stays in your bank'],
    ...heatMenuItems(id),
    ov && ['pv-master', 'Update the master question', 'Copy this test’s edits into the question in your bank'],
    ov && ['pv-revert', 'Undo this test’s edits', 'Use the master question again'],
    boxes && ['wb-reset', '↺ Standard work space', 'Put this question’s work boxes and blank space back the way they were'],
    fig && ['fig-master', 'Keep these diagram changes in the bank', 'The question in your bank gets this size, these labels and this caption'],
    fig && ['fig-reset', '↺ Diagram back to standard', 'Undo the size, label and caption changes on this test']
  ].filter(Boolean);
  const it = wbInst(id), pts = it ? it.points : 0, ptsMine = it && (it.boxRubric || ptsQOf({ptsQ:S.config.ptsQ}, it) != null);
  return `<div class="pv-qbar" role="toolbar" aria-label="Question tools">${ov ? `<span class="pv-tag" title="This test uses its own edited copy. The master question in your bank is unchanged.">Edited for this test</span>` : ''}${it ? `<button class="pv-b pv-pts${ptsMine ? ' on' : ''}" data-act="pts-open" data-id="${e}" aria-haspopup="dialog" title="Points for this question on this test, and points for each work box">${fmtNum(pts)} pt${pts === 1 ? '' : 's'}${it.boxRubric ? ' · by box' : ''}</button>` : ''}<button class="pv-b" data-act="pv-edit" data-id="${e}" title="Edit everything about this question right here (or double-click it)">✎ Edit</button>${rrCan(q) ? `<button class="pv-b" data-act="rr-q" data-id="${e}" title="Roll new values for this question on this version">↻ New numbers</button>` : ''}<button class="pv-b pk-grip pv-drag" data-pk-drag="test" data-id="${e}" title="Drag to move it on the test" aria-label="Move this question (drag)">⠿ Move</button><details class="menu menu-r pv-more"><summary class="pv-b" aria-haspopup="menu" aria-label="More for this question" title="Swap, remove${ov ? ', update the master' : ''} and more">⋯ More</summary><div class="menu-pop" role="menu">${more.map(([a, l, h, x, ic]) => `<button role="menuitem" data-act="${a}" data-id="${e}"${x || ''}><b>${ic ? `<span class="mi-ic">${ic}</span>` : ''}${esc(l)}</b><span class="help">${esc(h)}</span></button>`).join('')}</div></details></div>`;
}
/* The editor on the preview is the full question editor, card for card, shown as tabs above a live copy of the question */
const PV_TABS = [['basics', 'Question', /^Edit question/], ['answer', 'Answer', /^(Answer parts|Options|Short answer|Labels|Answer$|Items to rank|Pairs|Blanks)/], ['vars', 'Numbers', /^Randomized variables/], ['picture', 'Picture', /^Image or diagram/], ['lab', 'Lab data', /^Lab data/], ['space', 'Work space', /^Work space/], ['rubric', 'Key and rubric', /^(Worked rubric|Answer key in each box)/]];
const PV_ANSWER = {numerical:'Answers', 'multiple-choice':'Choices', 'multi-select':'Choices', 'true-false':'Answer', 'short-answer':'Answer', ranking:'Items', matching:'Pairs', 'fill-blank':'Blanks', 'label-diagram':'Labels'};
const pvIds = h => h.replace(/\b(id|for|list|aria-labelledby|aria-describedby|aria-controls)="([^"]+)"/g, (m, a, v) => `${a}="${v.split(/\s+/).map(x => 'pv-' + x).join(' ')}"`);
function pvCards(q){
  const tpl = document.createElement('template'); tpl.innerHTML = pvIds(editorCardsHTML(q, true));
  const out = {};
  [...tpl.content.children].forEach(c => { if (!c.classList.contains('card')) return; const t = (($('.card-h > span', c) || {}).textContent || '').trim(), tab = PV_TABS.find(x => x[2].test(t)); if (tab) out[tab[0]] = (out[tab[0]] || '') + c.outerHTML; });
  return out;
}
// The question as it will print, built from the draft with this version's numbers
function pvLiveInst(){
  const d = pvDraft, v = curVer(), it = wbInst(d.id), letter = v ? v.letter : 'A';
  const q = normalizeQuestion(clone(d.q)); q.id = d.id;
  const hit = v && v.sections.find(s => s.items.some(x => x.id === d.id)), sec = hit && hit.sec;
  let cfg = S.config;
  cfg = secCfg(cfg, sec);
  if (d.boxes && ['boxEdit'].concat(WB_MAPS).some(mk => (cfg[mk] || {})[d.id])){ cfg = Object.assign({}, cfg); ['boxEdit'].concat(WB_MAPS).forEach(mk => { cfg[mk] = Object.assign({}, cfg[mk]); delete cfg[mk][d.id]; }); }
  const rQ = +((S.config.rerolls || {})[letter + ':' + d.id]) || 0, seed = String(S.config.seed ?? '');
  const slotQ = it && it.slotId && !d.boxes ? (applyOverrides(S.bank, S.config).find(x => x.id === it.slotId) || null) : null;
  const inst = instantiate(q, rQ ? rngFor(seed, letter, 'q', d.id, 'r', rQ) : rngFor(seed, letter, 'q', d.id), cfg, {modified:v && v.modified ? v.mod : false, slotQ});
  inst.num = it ? it.num : 1;
  if (it){ ['srcId', 'slotId', 'slotPts'].forEach(k => { if (it[k] != null) inst[k] = it[k]; }); }
  ptsSet(inst, cfg, sec);
  return {inst, cfg};
}
function pvLiveHTML(){
  let r; try { r = pvLiveInst(); } catch (e){ return `<div class="pv-chk err" role="status">⚠ Can’t show it yet: ${esc(e.message)}</div>`; }
  const {inst, cfg} = r, view = S.ui.view === 'key' ? 'key' : S.ui.view === 'rubric' ? 'rubric' : 'exam', filled = view !== 'exam' && cfg.keyStyle !== 'table';
  let h = questionHTML(inst, cfg, filled ? view + '-fill' : view); if (view === 'rubric') h = h.replace(/<\/div><\/div>$/, rubricBlock(inst, filled ? {fill:true, cfg} : {}) + '</div></div>');
  const tpl = document.createElement('template'); tpl.innerHTML = h; const body = tpl.content.querySelector('.q-body');
  let out = body ? body.innerHTML : h;
  const errs = inst.errors || [], warns = inst.warnings || [];
  if (errs.length) out += `<div class="pv-chk err" role="status">⚠ ${esc(errs.slice(0, 3).join(' · '))}</div>`;
  else { let a = ''; try { a = view === 'exam' ? keyAnswer(inst) : ''; } catch {} out += `<div class="pv-chk" role="status">${a ? `<b>Answer:</b> ${a}` : 'Checks out.'}${warns.length ? ` <span class="pv-warn">${esc(warns[0])}</span>` : ''}</div>`; }
  return out;
}
function pvLiveSoon(){ clearTimeout(pvLiveSoon.t); pvLiveSoon.t = setTimeout(() => { const el = $('#pv-live'); if (el && pvDraft) el.innerHTML = pvLiveHTML(); }, 140); }
function pvEditorHTML(){
  const d = pvDraft, q = d.q, cards = pvCards(q), tabs = PV_TABS.filter(t => cards[t[0]]);
  if (!cards[d.tab]) d.tab = cards[S.ui.pvTab] ? S.ui.pvTab : 'basics';
  const on = d.tab, label = t => t[0] === 'answer' ? (PV_ANSWER[q.type] || 'Answer') : t[1];
  const paperBoxes = !d.boxes && ['boxEdit'].concat(WB_MAPS).some(mk => (S.config[mk] || {})[d.id]);
  const v = curVer();
  return `<div class="pv-cap" aria-hidden="true">Live preview${v ? ` · Version ${esc(v.letter)} numbers` : ''}</div><div class="pv-live" id="pv-live">${pvLiveHTML()}</div>
  <div class="pv-form" role="group" aria-label="Edit this question">
    <div class="pv-head"><b>Editing: ${esc(q.title || 'question')}</b><span class="help">${d.override ? 'This test already has its own edited copy. ' : ''}The question above updates as you type. When you save, you choose whether to change just this test or the master question in your bank.</span></div>
    <div class="pv-tabs" role="tablist" aria-label="Parts of this question">${tabs.map(t => `<button type="button" role="tab" id="pvt-${t[0]}" aria-controls="pvp-${t[0]}" aria-selected="${t[0] === on}" tabindex="${t[0] === on ? 0 : -1}" data-act="pv-tab" data-t="${t[0]}">${esc(label(t))}</button>`).join('')}</div>
    ${tabs.map(t => `<div class="pv-panel" role="tabpanel" id="pvp-${t[0]}" aria-labelledby="pvt-${t[0]}"${t[0] === on ? '' : ' hidden'}>${t[0] === 'space' && paperBoxes ? '<p class="warn-box m-0">You changed this question’s boxes right on the paper. Those changes stay unless you change the work space here.</p>' : ''}${cards[t[0]]}</div>`).join('')}
    <div id="pv-errs"></div>
    <div class="pv-foot"><button class="btn primary sm" data-act="pv-save">Save</button><button class="btn sm" data-act="pv-cancel">Cancel</button>${(q.vars || []).some(v => v && v.name && v.kind !== 'word') ? '<button class="btn sm" data-act="range-test" title="Try every number at its smallest and largest value">Test the ranges</button>' : ''}<button class="btn sm ghost" data-act="pv-open" data-id="${esc(d.id)}" title="Open it in the question bank instead (duplicate, delete and more)">Open in the bank…</button><span class="help pv-keys">Ctrl+Enter saves · Esc cancels</span></div>
  </div>`;
}
function decoratePreview(){
  const wrap = $('#preview'); if (!wrap) return; if (S.ui.view === 'sheet'){ fitPaper(); return; }
  PV_M = pvMeasure(wrap); // every size the editing handles need, read while the page is laid out once
  const seen = new Set();
  $$('.q[data-qid]', wrap).forEach(el => {
    const id = el.dataset.qid; if (!pvQ(id)) return;
    el.classList.add('pv-q'); el.tabIndex = 0; if ((S.config.overrides || {})[id]) el.classList.add('pv-ov');
    if (pvDraft && pvDraft.id === id && !seen.has(id)){ const body = $('.q-body', el); if (body){ body.innerHTML = pvEditorHTML(); el.classList.add('pv-editing'); } }
    else el.insertAdjacentHTML('afterbegin', pvBarHTML(id));
    seen.add(id);
  });
  rrDecorateSections(wrap);
  wbDecorate(wrap);
  figDecorate(wrap);
  ieDecorate(wrap);
  bpDecorate(wrap);
  bkDecorate(wrap);
  PV_M = null;
  fitPaper();
}
// Measures the work boxes, blank spaces and diagrams before any handle goes on the page. Adding the handles doesn't change
// these sizes, so measuring them all at once (instead of between writes) saves the browser laying the test out again and again.
let PV_M = null;
function pvMeasure(wrap){
  const M = {box:new Map(), ws:new Map(), fig:new Map()}; if (S.ui.view !== 'exam') return M;
  $$('.q[data-qid] .wbox[data-bk]', wrap).forEach(b => { const g = b.parentElement; M.box.set(b, {h:wbIn(b), pct:g && g.clientWidth ? Math.round(b.offsetWidth / g.clientWidth * 100) : 100}); });
  $$('.q[data-qid] .wspace[data-ws]', wrap).forEach(w => M.ws.set(w, wsInch(w)));
  $$('.q[data-qid] figure.q-img', wrap).forEach(f => { const m = f.querySelector(FIG_MEDIA); if (!m) return;
    const fr = f.getBoundingClientRect(), mr = m.getBoundingClientRect(), sc = f.offsetWidth ? fr.width / f.offsetWidth : 1;
    M.fig.set(f, {pct:Math.round(mr.width / (fr.width || 1) * 100), x:(mr.right - fr.left) / sc - 8, y:(mr.bottom - fr.top) / sc - 8}); });
  return M;
}
// Editor buttons (add a part, move a box, pick a layout…) run against the draft, then the editor redraws with focus kept in place
function pvRun(fn, b){
  const before = new Set($$('#preview .pv-form [data-q]').map(x => x.dataset.q));
  ED.q = pvDraft.q; ED.hit = 0; let r;
  try { r = fn(); } finally { ED.q = null; }
  if (b && /^box-/.test(b.dataset.act || '')) pvDraft.boxes = 1;
  if (ED.hit){ ED.hit = 0; pvRefresh(null, before, b); }
  return r;
}
function pvSameBtn(b){ let sel = `#preview .pv-form [data-act="${CSS.escape(b.dataset.act)}"]`; ['i', 'j', 'd', 'scope', 'l', 'v', 't', 'r'].forEach(k => { if (b.dataset[k] != null) sel += `[data-${k}="${CSS.escape(b.dataset[k])}"]`; }); return $(sel); }
// Keep the cursor in the editor on the preview when the page redraws for another reason, such as a picture or font finishing loading
function pvFocusKeep(){
  const a = document.activeElement; if (!pvDraft || !a || !a.closest || !a.closest('#preview .pv-form')) return null;
  const k = {q:a.dataset.q, act:a.dataset.act, t:a.dataset.t, i:a.dataset.i, id:a.id};
  try { if (typeof a.selectionStart === 'number'){ k.s = a.selectionStart; k.e = a.selectionEnd; } } catch {}
  return k;
}
function pvFocusBack(k){
  if (!k || !pvDraft) return; const a = document.activeElement; if (a && a !== document.body && a.isConnected) return;
  let f = null;
  if (k.q) f = $(`#preview .pv-form [data-q="${CSS.escape(k.q)}"]`);
  if (!f && k.id) f = document.getElementById(k.id);
  if (!f && k.act) f = $$(`#preview .pv-form [data-act="${CSS.escape(k.act)}"]`).find(x => x.dataset.t === k.t && x.dataset.i === k.i);
  if (!f) return;
  f.focus({preventScroll:true});
  if (k.s != null) try { f.setSelectionRange(k.s, k.e); } catch {}
}
function pvRefresh(focus, before, btn){
  if (!pvDraft) return;
  const a = document.activeElement, src = focus && focus.dataset ? focus : (a && a.closest && a.closest('.pv-form') ? a : null), path = src && src.dataset.q;
  let pos = null; try { if (src && src === a && a.setSelectionRange && typeof a.selectionStart === 'number') pos = a.selectionStart; } catch {}
  const sc = $('#preview') && $('#preview').parentElement, top = sc ? sc.scrollTop : 0;
  renderPreview(); if (sc) sc.scrollTop = top;
  let f = null, fresh = false;
  if (before){ f = $$('#preview .pv-form .pv-panel:not([hidden]) [data-q]').find(x => !before.has(x.dataset.q) && !x.disabled); fresh = !!f; }
  if (!f && path) f = $(`#preview .pv-form [data-q="${CSS.escape(path)}"]`);
  if (!f && btn) f = pvSameBtn(btn);
  if (!f) f = $('#preview .pv-form .pv-panel:not([hidden]) [data-q]') || $('#preview .pv-form [role=tab][aria-selected=true]');
  if (!f) return;
  f.focus({preventScroll:true}); if (fresh) f.scrollIntoView({block:'nearest'});
  if (pos != null) try { f.setSelectionRange(pos, pos); } catch {}
}
// Typing in the editor on the preview: change the draft, refresh the live question, redraw only when the layout of the form changes
function pvField(el){
  const d = pvDraft, q = d.q, path = el.dataset.q;
  boxKindSync(q, path, el.value);
  setPath(q, path, readVal(el));
  if (path === 'type' || /^parts\.\d+\.kind$/.test(path)) ensureTypeFields(q);
  if (path === 'image.mode' && q.image.mode === 'template' && !DIAGRAMS[q.image.template]) q.image.template = 'inclined-plane';
  if (/^(boxes\.|fillPage$|parts\.\d+\.space\.)/.test(path)) d.boxes = 1;
  if (el.hasAttribute('data-rerender') || path === 'type' || path === 'image.src'){ pvRefresh(el); return; }
  const m = path.match(/^(?:boxes\.list|parts\.(\d+)\.space\.list)\./);
  if (m){ const row = el.closest('.ps-row') || el.closest('.card'), bp = row && $('.boxprev', row); if (bp) bp.outerHTML = boxPreviewHTML(m[1] != null ? q.parts[+m[1]].space.list : q.boxes.list); }
  if (path === 'stem' && q.type === 'fill-blank'){ const hp = $('#pv-blank-count'); if (hp) hp.textContent = `Blanks found: ${(String(q.stem).match(/\[\[[\s\S]+?\]\]/g) || []).length}. Version M always shows the word bank.`; }
  if (/^(standards|title|topic|stem)$/.test(path)){ const c = $('#pv-std-chips'); if (c) c.innerHTML = stdChipsHTML(q); }
  if (path === 'title'){ const t = $('#preview .pv-head b'); if (t) t.textContent = 'Editing: ' + (q.title || 'question'); }
  pvLiveSoon();
}
/* ---------- Resize work boxes: drag a box's bottom edge on the preview. Sizes are saved for this test, for every version. ---------- */
const WBR = {d:null, tip:null};
const wbIn = box => box.offsetHeight / 96;
function wbDecorate(wrap){
  if (S.ui.view !== 'exam') return;
  const live = el => !el.closest('.pv-editing'); // the copy inside an open editor is only a picture
  $$('.pv-q .wbox-grid[data-bs]', wrap).filter(live).forEach(g => {
    if (g.nextElementSibling && g.nextElementSibling.classList.contains('wb-adds')) return;
    const pre = (g.closest('.q') && g.previousElementSibling && g.previousElementSibling.matches('ol.parts')) ? ($('.pl', g.previousElementSibling) || {}).textContent || '' : '';
    const forPart = pre ? ` <span class="sr-only">for part ${esc(pre.replace(/\)$/, ''))}</span>` : '';
    g.insertAdjacentHTML('afterend', `<span class="wb-adds"><button class="wb-add" data-act="wb-add" data-k="${esc(g.dataset.bs)}" title="Add a work box here">+ Box${forPart}</button><button class="wb-add wb-lay" data-act="wbp-open" data-k="${esc(g.dataset.bs)}" aria-haspopup="dialog" title="Pick a layout like GUESS, or go back to the standard boxes">Layouts ▾${forPart}</button></span>`);
  });
  $$('.pv-q .wbox[data-bk]', wrap).filter(live).forEach(b => {
    const t = $('.g-txt', b);
    $$('.fc-ed', b).forEach(c => { if (c.isContentEditable) return; c.contentEditable = 'true'; c.spellcheck = false; c.setAttribute('role', 'textbox'); c.setAttribute('aria-label', /^h\./.test(c.dataset.fk) ? 'Force chart heading' : 'Force chart cell'); c.title = 'Click to type. It prints on every version.'; c.dataset.orig = c.textContent; });
    if (t && !t.isContentEditable){ t.contentEditable = 'true'; t.spellcheck = false; t.setAttribute('role', 'textbox'); t.setAttribute('aria-label', 'Box title'); t.title = 'Click to rename this box'; t.dataset.orig = t.textContent; }
    if (!b.querySelector(':scope > .wb-tools')){ const half = b.classList.contains('w-half');
      b.insertAdjacentHTML('beforeend', `<span class="wb-tools"><button class="wb-tb wb-more" data-act="wbp-open" aria-haspopup="dialog" title="Box settings: kind, grid or lines, height, order, copy" aria-label="Box settings">⋯</button><button class="wb-tb" data-act="wbox-width" title="${half ? 'Make it full width' : 'Make it half width'}" aria-label="${half ? 'Full width' : 'Half width'}">${half ? '↔' : '½'}</button><button class="wb-tb wb-x" data-act="wb-del" title="Delete this box" aria-label="Delete this box">✕</button></span>`); }
    const tl = b.querySelector(':scope > .wb-tools'); if (tl && b.classList.contains('k-forces') && !tl.querySelector('[data-act=fc-row]')){ const n = $$('.fchart tbody tr:not(.fc-sum)', b).length;
      tl.insertAdjacentHTML('afterbegin', `<button class="wb-tb wb-row" data-act="fc-row" data-d="-1"${n <= 1 ? ' disabled' : ''} title="Remove the last force row" aria-label="One fewer force row">− Row</button><button class="wb-tb wb-row" data-act="fc-row" data-d="1"${n >= FC_MAX_ROWS ? ' disabled' : ''} title="Add a row for another force" aria-label="One more force row">+ Row</button>`); }
  });
  // Measure every box first, then add the handles: a size read between two writes makes the browser lay the page out again each time
  $$('.q[data-qid] .wbox[data-bk]', wrap).filter(live).filter(b => !b.querySelector(':scope > .wb-rs')).map(b => {
    const k = PV_M && PV_M.box.get(b); if (k) return {b, h:k.h, pct:k.pct};
    const g = b.parentElement; return {b, h:wbIn(b), pct:g && g.clientWidth ? Math.round(b.offsetWidth / g.clientWidth * 100) : 100};
  }).forEach(({b, h, pct}) => {
    const lab = (b.querySelector('.g-lab') || {}).textContent || 'work';
    b.insertAdjacentHTML('beforeend', `<span class="wb-rs" role="slider" tabindex="0" aria-orientation="vertical" aria-label="Height of the ${esc(lab.trim())} box" aria-valuemin="0.3" aria-valuemax="9" aria-valuenow="${h.toFixed(1)}" aria-valuetext="${h.toFixed(1)} inches" title="Drag to resize. Double-click to reset."></span><span class="wb-rw" role="slider" tabindex="0" aria-orientation="horizontal" aria-label="Width of the ${esc(lab.trim())} box" aria-valuemin="10" aria-valuemax="100" aria-valuenow="${pct}" aria-valuetext="${pct} percent of the row" title="Drag to change the width. Double-click to reset."></span>`);
  });
  wsDecorate(wrap);
  if (WBP.at) wbpPlace();
}
/* ---------- Blank work space: drag its bottom edge on the preview. Snaps to 1/4 inch; saved for this test (S.config.spaceEdit). ---------- */
const WSR = {d:null, tip:null, dragAt:0, addAt:0};
const wsInch = w => Math.round(w.offsetHeight / 96 * 4) / 4;
const wsTxt = n => n ? `${n} in` : 'No space';
function wsDecorate(wrap){
  if (S.ui.view !== 'exam') return; // keys and rubrics show the test's space as it is: no handles
  $$('.q.pv-q[data-qid]', wrap).filter(el => !el.classList.contains('pv-editing')).forEach(q => {
    const body = $('.q-body', q); if (!body) return;
    if (!$('.wbox-grid:not(.wb-empty)', q) && !$('.wspace', q) && !$('.workspace', q)){ const it = wbInst(q.dataset.qid), x = it && it.blank ? it.blank.x || 0 : 0; // a spot to click or drag space out of
      body.insertAdjacentHTML('beforeend', `<div class="wspace ws-0 ws-new" data-ws="q"${x ? ` data-x="${x}"` : ''} style="height:0in"></div>`); }
  });
  // then measure every work space, then add the handles (all reads before the writes, so the page is laid out once)
  $$('.q.pv-q[data-qid]', wrap).filter(el => !el.classList.contains('pv-editing')).flatMap(q => $$('.wspace[data-ws]', q).filter(w => !w.querySelector(':scope > .ws-rs')).map(w => ({q, w, h:PV_M && PV_M.ws.has(w) ? PV_M.ws.get(w) : w.classList.contains('ws-new') ? 0 : wsInch(w)}))).forEach(({q, w, h}) => {
    const part = w.dataset.ws !== 'q' ? ($('.pl', w.closest('.qpart') || q) || {}).textContent || '' : '';
    w.insertAdjacentHTML('beforeend', `<span class="ws-rs" role="slider" tabindex="0" aria-orientation="vertical" aria-label="Blank work space${part ? ` for part ${esc(part.replace(/\)$/, ''))}` : ''}" aria-valuemin="0" aria-valuemax="9" aria-valuenow="${h}" aria-valuetext="${wsTxt(h)}" title="${w.classList.contains('ws-new') ? 'Click to add blank space under this question, or drag down for more' : 'Drag for more or less blank space. Double-click to reset.'}">${w.classList.contains('ws-new') ? '+ Work space' : ''}</span>`);
  });
}
function wsSet(id, k, inches){
  const c = S.config; c.spaceEdit = isObj(c.spaceEdit) ? c.spaceEdit : {};
  if (inches == null){ if (c.spaceEdit[id]){ delete c.spaceEdit[id][k]; if (!Object.keys(c.spaceEdit[id]).length) delete c.spaceEdit[id]; } }
  else { c.spaceEdit[id] = isObj(c.spaceEdit[id]) ? c.spaceEdit[id] : {}; c.spaceEdit[id][k] = Math.round(Math.min(9, Math.max(0, inches)) * 4) / 4; }
  saveSoon(); renderPreview();
  return $(`#preview .q[data-qid="${CSS.escape(id)}"] .wspace[data-ws="${CSS.escape(k)}"] > .ws-rs`);
}
// The height to save for a shown height: a modified version (Extra work space) shows 1 in more than it saves (data-x)
const wsBase = (inch, x) => Math.max(0, inch - (x || 0));
const wsAt = hd => { const w = hd.parentElement, q = w && w.closest('.q[data-qid]'); return q ? {w, id:q.dataset.qid, k:w.dataset.ws, x:+w.dataset.x || 0} : null; };
document.addEventListener('pointerdown', e => {
  const hd = e.target.closest && e.target.closest('#preview .ws-rs'); if (!hd || e.button > 0) return;
  const a = wsAt(hd); if (!a) return;
  e.preventDefault(); e.stopPropagation();
  const r = a.w.getBoundingClientRect(), scale = a.w.offsetWidth ? r.width / a.w.offsetWidth : 1;
  WSR.d = Object.assign(a, {y:e.clientY, h:a.w.offsetHeight, scale, moved:false, inch:wsInch(a.w), orig:a.w.getAttribute('style') || ''});
  try { hd.setPointerCapture(e.pointerId); } catch {}
  document.body.classList.add('wb-resizing'); a.w.classList.add('ws-on');
  WSR.tip = document.createElement('div'); WSR.tip.className = 'wb-tip'; WSR.tip.textContent = wsTxt(WSR.d.inch); document.body.appendChild(WSR.tip);
  WSR.tip.style.left = (e.clientX + 14) + 'px'; WSR.tip.style.top = (e.clientY - 10) + 'px';
}, true);
document.addEventListener('pointermove', e => {
  const d = WSR.d; if (!d) return;
  if (!d.w.isConnected){ const nw = $(`#preview .q[data-qid="${CSS.escape(d.id)}"] .wspace[data-ws="${CSS.escape(d.k)}"]`); if (!nw) return; d.w = nw; nw.classList.add('ws-on'); }
  const px = Math.max(0, Math.min(9 * 96, d.h + (e.clientY - d.y) / d.scale)); d.inch = Math.round(px / 96 * 4) / 4; d.moved = d.moved || Math.abs(e.clientY - d.y) > 2;
  d.w.style.height = d.inch + 'in'; d.w.style.marginTop = d.inch ? '.4em' : '0';
  if (WSR.tip){ WSR.tip.textContent = wsTxt(d.inch); WSR.tip.style.left = (e.clientX + 14) + 'px'; WSR.tip.style.top = (e.clientY - 10) + 'px'; }
});
function wsEnd(save){
  const d = WSR.d; if (!d) return; WSR.d = null;
  document.body.classList.remove('wb-resizing'); d.w.classList.remove('ws-on'); if (WSR.tip){ WSR.tip.remove(); WSR.tip = null; }
  if (save && d.moved){ WSR.dragAt = Date.now(); const h = wsSet(d.id, d.k, wsBase(d.inch, d.x)); wbSay(`Blank space ${h ? h.getAttribute('aria-valuetext') : wsTxt(d.inch)}`); if (h) h.focus({preventScroll:true}); }
  else d.w.setAttribute('style', d.orig);
}
document.addEventListener('pointerup', () => wsEnd(true));
document.addEventListener('pointercancel', () => wsEnd(false));
document.addEventListener('click', e => {
  const hd = e.target.closest && e.target.closest('#preview .ws-rs'); if (!hd) return;
  e.preventDefault(); e.stopPropagation();
  if (!hd.parentElement.classList.contains('ws-new') || Date.now() - WSR.dragAt < 400) return; // the edge of a space only drags
  const a = wsAt(hd); if (!a) return; // "+ Work space": add 1 in under the question, ready to drag
  WSR.addAt = Date.now(); const h = wsSet(a.id, a.k, 1); toast('Blank space added. Drag its bottom edge for more or less.'); if (h) h.focus({preventScroll:true});
}, true);
document.addEventListener('dblclick', e => {
  const hd = e.target.closest && e.target.closest('#preview .ws-rs'); if (!hd) return;
  e.preventDefault(); e.stopPropagation(); const a = wsAt(hd); if (!a) return;
  const se = S.config.spaceEdit && S.config.spaceEdit[a.id]; if (!se || se[a.k] == null || Date.now() - WSR.addAt < 700) return; // nothing to reset, or the double-click that added it
  const h = wsSet(a.id, a.k, null); toast('Blank space back to its standard size'); if (h) h.focus({preventScroll:true});
}, true);
document.addEventListener('keydown', e => {
  const hd = e.target.closest && e.target.closest('#preview .ws-rs'); if (!hd) return;
  const step = {ArrowUp:0.25, ArrowRight:0.25, ArrowDown:-0.25, ArrowLeft:-0.25, PageUp:1, PageDown:-1}[e.key]; // like the box handle: up is more
  if (step == null && e.key !== 'Home' && e.key !== 'Delete' && e.key !== 'Backspace') return;
  e.preventDefault(); e.stopPropagation(); const a = wsAt(hd); if (!a) return;
  let nb = step == null ? null : wsBase(wsInch(a.w) + step, a.x); if (step > 0 && nb === 0) nb = 0.25; // up from no space always adds some
  const h = wsSet(a.id, a.k, nb);
  if (h){ h.focus({preventScroll:true}); wbSay(`Blank space ${h.getAttribute('aria-valuetext')}`); }
}, true);
function wbSet(id, bk, inches){
  const c = S.config; c.boxSize = isObj(c.boxSize) ? c.boxSize : {};
  if (inches == null){ if (c.boxSize[id]){ delete c.boxSize[id][bk]; if (!Object.keys(c.boxSize[id]).length) delete c.boxSize[id]; } }
  else { c.boxSize[id] = isObj(c.boxSize[id]) ? c.boxSize[id] : {}; c.boxSize[id][bk] = Math.round(Math.min(9, Math.max(0.3, inches)) * 20) / 20; }
  saveSoon(); renderPreview();
  const h = $(`#preview .q[data-qid="${CSS.escape(id)}"] .wbox[data-bk="${CSS.escape(bk)}"] > .wb-rs`); return h;
}
/* ---------- Add, delete, rename work boxes on the preview (saved in S.config.boxEdit for this test) ---------- */
function wbInst(id){ const v = typeof curVer === 'function' ? curVer() : null; if (!v) return null; for (const s of v.sections) for (const it of s.items) if (it.id === id) return it; return null; }
// The question's saved box edits on this test: a period's tweak shares its slot's (see slotBoxKey), so edits there reach every period
const wbKey = id => { const it = wbInst(id); return it && it.beKey || id; };
function wbList(id, k){
  const be = S.config.boxEdit && S.config.boxEdit[wbKey(id)];
  if (be && Array.isArray(be[k])) return clone(be[k]);
  const it = wbInst(id); if (!it) return [];
  const l = k === 'q' ? it.boxes : it.partBoxes ? it.partBoxes[+k.slice(1)] : it.boxes;
  return clone(l || []).map(normBox);
}
function wbStore(id, k, list){
  id = wbKey(id); const c = S.config; c.boxEdit = isObj(c.boxEdit) ? c.boxEdit : {}; c.boxEdit[id] = isObj(c.boxEdit[id]) ? c.boxEdit[id] : {};
  c.boxEdit[id][k] = list.map(normBox); afterCfgChange(false);
}
const WB_MAPS = ['boxSize', 'boxWidth', 'spaceEdit']; // saved heights (inches) and widths (percent of the row), keyed by box; blank space heights (inches), keyed 'q' or by part
function wbRemap(id, k, f){ // f(n) gives box n's new index, or -1 to drop it; other keys stay
  WB_MAPS.forEach(mk => { const sz = S.config[mk] && S.config[mk][id]; if (!sz) return;
    const out = {}; Object.keys(sz).forEach(key => { const m = key.match(/^(.+)\.(\d+)$/); if (!m || m[1] !== k){ out[key] = sz[key]; return; } const n = f(+m[2]); if (n >= 0) out[m[1] + '.' + n] = sz[key]; });
    if (Object.keys(out).length) S.config[mk][id] = out; else delete S.config[mk][id]; });
}
function wbShift(id, k, j){ wbRemap(id, k, n => n < j ? n : n > j ? n - 1 : -1); } // after deleting box j, the boxes below it move up one
function wbDropSizes(id, k){ wbRemap(id, k, () => -1); }
const wbBox = (id, bk) => $(`#preview .q[data-qid="${CSS.escape(id)}"] .wbox[data-bk="${CSS.escape(bk)}"]`);
function wbFocusLab(id, bk){ const t = $('.g-txt', wbBox(id, bk) || document.createElement('i')); if (!t || !t.isContentEditable) return; t.focus({preventScroll:true}); t.scrollIntoView({block:'nearest'}); const r = document.createRange(); r.selectNodeContents(t); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
const wbWhere = b => { const box = b.closest('.wbox[data-bk]'), q = b.closest('.q[data-qid]'); if (!q) return null; if (box){ const m = box.dataset.bk.match(/^(.+)\.(\d+)$/); return {id:q.dataset.qid, k:m[1], j:+m[2], box}; } return {id:q.dataset.qid, k:b.dataset.k || 'q'}; };
document.addEventListener('keydown', e => {
  const t = e.target; if (!t.classList || !t.classList.contains('g-txt') || !t.isContentEditable) return;
  if (e.key === 'Enter'){ e.preventDefault(); t.blur(); }
  else if (e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); t.dataset.cancel = '1'; t.blur(); }
  e.stopPropagation();
}, true);
document.addEventListener('focusout', e => {
  const t = e.target; if (!t.classList || !t.classList.contains('g-txt') || !t.isContentEditable) return;
  const w = wbWhere(t); if (!w) return;
  if (t.dataset.cancel){ delete t.dataset.cancel; t.textContent = t.dataset.orig || ''; return; }
  const v = t.textContent.replace(/\s+/g, ' ').trim().slice(0, 60);
  if (v === (t.dataset.orig || '').trim()){ t.textContent = t.dataset.orig || ''; return; }
  const list = wbList(w.id, w.k); if (!list[w.j]) return;
  list[w.j].label = v; wbStore(w.id, w.k, list); wbSay(v ? `Box renamed ${v}` : 'Box title cleared');
});
// Force chart headings and cells: type right on the test
document.addEventListener('keydown', e => {
  const t = e.target; if (!t.classList || !t.classList.contains('fc-ed') || !t.isContentEditable) return;
  if (e.key === 'Enter' || e.key === 'Tab'){ e.preventDefault(); const all = $$('.fc-ed', t.closest('.fchart')), n = all[all.indexOf(t) + (e.shiftKey ? -1 : 1)]; t.blur(); if (e.key === 'Tab' && n){ const fk = n.dataset.fk, bk = (t.closest('.wbox[data-bk]') || {}).dataset; const qid = (t.closest('.q[data-qid]') || {}).dataset; setTimeout(() => { const box = qid && bk && wbBox(qid.qid, bk.bk), m = box && $(`.fc-ed[data-fk="${fk}"]`, box); if (m){ m.focus(); const r = document.createRange(); r.selectNodeContents(m); const s = getSelection(); s.removeAllRanges(); s.addRange(r); } }, 30); } }
  else if (e.key === 'Escape'){ e.preventDefault(); t.dataset.cancel = '1'; t.blur(); }
  e.stopPropagation();
}, true);
document.addEventListener('focusout', e => {
  const t = e.target; if (!t.classList || !t.classList.contains('fc-ed') || !t.isContentEditable) return;
  const w = wbWhere(t); if (!w) return;
  if (t.dataset.cancel){ delete t.dataset.cancel; t.textContent = t.dataset.orig || ''; return; }
  const v = t.textContent.replace(/\s+/g, ' ').trim().slice(0, 60);
  if (v === (t.dataset.orig || '').trim()) return;
  const list = wbList(w.id, w.k), bx = list[w.j]; if (!bx) return;
  const f = fcNorm(bx.fc), [kind, ...rest] = t.dataset.fk.split('.'), key = rest.join('.');
  if (kind === 'h'){ if (v) f.h[key] = v; else delete f.h[key]; } else { if (v) f.cells[key] = v; else delete f.cells[key]; }
  bx.fc = f; wbStore(w.id, w.k, list); wbSay(kind === 'h' ? (v ? `Heading set to ${v}` : 'Heading back to the standard one') : (v ? `Cell set to ${v}` : 'Cell cleared'));
});
document.addEventListener('paste', e => { const t = e.target; if (t.classList && t.classList.contains('fc-ed') && t.isContentEditable){ e.preventDefault(); document.execCommand('insertText', false, (e.clipboardData.getData('text/plain') || '').replace(/\s+/g, ' ')); } });
document.addEventListener('paste', e => { const t = e.target; if (t.classList && t.classList.contains('g-txt') && t.isContentEditable){ e.preventDefault(); document.execCommand('insertText', false, (e.clipboardData.getData('text/plain') || '').replace(/\s+/g, ' ')); } });
const wbSay = msg => { let r = $('#wb-live'); if (!r){ r = document.createElement('div'); r.id = 'wb-live'; r.className = 'sr-only'; r.setAttribute('aria-live', 'polite'); document.body.appendChild(r); } r.textContent = ''; setTimeout(() => { r.textContent = msg; }, 30); };
document.addEventListener('pointerdown', e => {
  const hd = e.target.closest && e.target.closest('#preview .wb-rs'); if (!hd || e.button > 0) return;
  e.preventDefault(); e.stopPropagation();
  const box = hd.parentElement, q = box.closest('.q[data-qid]'); if (!q) return;
  const r = box.getBoundingClientRect(), scale = box.offsetHeight ? r.height / box.offsetHeight : 1;
  WBR.d = {id:q.dataset.qid, bk:box.dataset.bk, box, y:e.clientY, h:box.offsetHeight, scale, moved:false, px:box.offsetHeight, orig:box.style.minHeight};
  try { hd.setPointerCapture(e.pointerId); } catch {}
  document.body.classList.add('wb-resizing'); box.classList.add('wb-on');
  WBR.tip = document.createElement('div'); WBR.tip.className = 'wb-tip'; WBR.tip.textContent = wbIn(box).toFixed(1) + ' in'; document.body.appendChild(WBR.tip);
  WBR.tip.style.left = (e.clientX + 14) + 'px'; WBR.tip.style.top = (e.clientY - 10) + 'px';
}, true);
document.addEventListener('pointermove', e => {
  const d = WBR.d; if (!d) return;
  if (!d.box.isConnected){ const nb = $(`#preview .q[data-qid="${CSS.escape(d.id)}"] .wbox[data-bk="${CSS.escape(d.bk)}"]`); if (!nb) return; d.box = nb; nb.classList.add('wb-on'); } // the preview was redrawn mid-drag
  const px = Math.max(0.3 * 96, Math.min(9 * 96, d.h + (e.clientY - d.y) / d.scale)); d.px = px; d.moved = d.moved || Math.abs(e.clientY - d.y) > 2;
  d.box.style.minHeight = px + 'px';
  if (WBR.tip){ WBR.tip.textContent = (Math.round(px / 96 * 20) / 20).toFixed(2).replace(/0$/, '') + ' in'; WBR.tip.style.left = (e.clientX + 14) + 'px'; WBR.tip.style.top = (e.clientY - 10) + 'px'; }
});
function wbEnd(save){
  const d = WBR.d; if (!d) return; WBR.d = null;
  document.body.classList.remove('wb-resizing'); d.box.classList.remove('wb-on'); if (WBR.tip){ WBR.tip.remove(); WBR.tip = null; }
  if (save && d.moved){ const h = wbSet(d.id, d.bk, d.px / 96); wbSay(`Box height ${(Math.round(d.px / 96 * 20) / 20)} inches`); if (h) h.focus({preventScroll:true}); }
  else d.box.style.minHeight = d.orig;
}
document.addEventListener('pointerup', () => wbEnd(true));
document.addEventListener('pointercancel', () => wbEnd(false));
document.addEventListener('click', e => { if (e.target.closest && e.target.closest('#preview .wb-rs')){ e.preventDefault(); e.stopPropagation(); } }, true);
document.addEventListener('dblclick', e => {
  const hd = e.target.closest && e.target.closest('#preview .wb-rs'); if (!hd) return;
  e.preventDefault(); e.stopPropagation();
  const box = hd.parentElement, q = box.closest('.q[data-qid]'); if (!q) return;
  const h = wbSet(q.dataset.qid, box.dataset.bk, null); toast('Box back to its standard size'); if (h) h.focus({preventScroll:true});
}, true);
document.addEventListener('keydown', e => {
  const hd = e.target.closest && e.target.closest('#preview .wb-rs'); if (!hd) return;
  const step = {ArrowUp:0.1, ArrowRight:0.1, ArrowDown:-0.1, ArrowLeft:-0.1, PageUp:0.5, PageDown:-0.5}[e.key];
  if (step == null && e.key !== 'Home' && e.key !== 'Delete' && e.key !== 'Backspace') return;
  e.preventDefault(); e.stopPropagation();
  const box = hd.parentElement, q = box.closest('.q[data-qid]'); if (!q) return;
  const h = wbSet(q.dataset.qid, box.dataset.bk, step == null ? null : wbIn(box) + step);
  if (h){ h.focus({preventScroll:true}); wbSay(`Box height ${h.getAttribute('aria-valuetext')}`); }
}, true);
/* ---------- Box settings right on the paper: kind, grid or lines, height, width, order, copy, and layouts for the whole set ---------- */
const WBP = {at:null, el:null};
function wbSizeMap(id){ const c = S.config; c.boxSize = isObj(c.boxSize) ? c.boxSize : {}; return c.boxSize[id] = isObj(c.boxSize[id]) ? c.boxSize[id] : {}; }
function wbSizeTidy(id){ if (S.config.boxSize && S.config.boxSize[id] && !Object.keys(S.config.boxSize[id]).length) delete S.config.boxSize[id]; }
const wbNowIn = (id, bk) => { const el = wbBox(id, bk); return el ? el.offsetHeight / 96 : 1.25; };
function wbPct(id, bk, b){ const w = ((S.config.boxWidth || {})[id] || {})[bk]; return w != null ? String(Math.round(w * 10) / 10) : b.width === 'half' ? '50' : '100'; }
function wbPctSet(id, k, j, pct){ const list = wbList(id, k), b = list[j]; if (!b) return; pct = Math.max(10, Math.min(100, +pct || 100));
  if (Math.abs(pct - 100) < 0.5 || Math.abs(pct - 50) < 0.5){ b.width = pct > 75 ? 'full' : 'half'; wbStore(id, k, list); wbWidthSave(id, [[k + '.' + j, null]]); }
  else { b.width = pct > 50 ? 'full' : 'half'; wbStore(id, k, list); wbWidthSave(id, [[k + '.' + j, pct]]); } }
function wbpHTML(){
  const {id, k, j} = WBP.at, list = wbList(id, k), b = j != null ? list[j] : null;
  const it = wbInst(id), partNo = /^p\d+$/.test(k) && it && it.parts && it.parts[+k.slice(1)] ? it.parts[+k.slice(1)].label : '';
  const fcStep = (k, v, lo, hi, what) => `<span class="fc-step" role="group" aria-label="${what}s"><button type="button" class="btn sm" data-act="wbp-set" data-f="fc.${k}" data-v="${v - 1}"${v <= lo ? ' disabled' : ''} aria-label="One fewer ${what}">−</button><b aria-live="polite">${v}</b><button type="button" class="btn sm" data-act="wbp-set" data-f="fc.${k}" data-v="${v + 1}"${v >= hi ? ' disabled' : ''} aria-label="One more ${what}">+</button></span>`;
  const seg = (f, cur, opts) => `<div class="seg seg-xs" role="group">${opts.map(([v, l]) => `<button type="button" data-act="wbp-set" data-f="${f}" data-v="${v}" aria-pressed="${String(cur) === v}">${l}</button>`).join('')}</div>`;
  let h = `<div class="wbp-h"><b>${b ? `Box: ${esc(b.label || 'untitled')}` : `Work boxes${partNo ? ` for part ${esc(partNo)}` : ''}`}</b><button type="button" class="wbp-x" data-act="wbp-close" aria-label="Close box settings">✕</button></div>`;
  if (b){
    const sz = ((S.config.boxSize || {})[id] || {})[k + '.' + j];
    h += `<label class="wbp-row"><span>Kind</span><select class="inp" data-wbp="kind">${Object.keys(BOX_KINDS).map(x => `<option value="${x}"${x === b.kind ? ' selected' : ''}>${esc(BOX_KINDS[x])}</option>`).join('')}</select></label>
      <div class="wbp-row"><span>Inside</span>${seg('bg', b.bg, [['inherit', 'Test default'], ['grid', 'Grid'], ['ruled', 'Lines'], ['blank', 'Blank']])}</div>
      <div class="wbp-row"><span>Height</span><span class="wbp-two">${seg('height', sz ? '' : b.height, [['compact', 'Short'], ['standard', 'Medium'], ['large', 'Tall'], ['answer', 'Line']])}<span class="wbp-ex"><input class="inp" type="number" min="0.3" max="9" step="0.25" inputmode="decimal" data-wbp="hin" value="${sz != null ? sz : ''}" placeholder="${fmtNum(Math.round(wbNowIn(id, k + '.' + j) * 20) / 20)}" aria-label="Exact height in inches" title="Exact height in inches${sz != null ? ', set on this test' : ''}"><span class="help">in</span></span></span></div>
      <div class="wbp-row"><span>Width</span><span class="wbp-two">${seg('wpct', wbPct(id, k + '.' + j, b), [['100', 'Full'], ['75', '¾'], ['66.7', '⅔'], ['50', '½'], ['33.3', '⅓'], ['25', '¼']])}<span class="wbp-ex"><input class="inp" type="number" min="10" max="100" step="5" inputmode="decimal" data-wbp="wpct" value="${Math.round(+wbPct(id, k + '.' + j, b))}" aria-label="Width as a percent of the row" title="Width as a percent of the row"><span class="help">%</span></span></span></div>
      ${b.kind === 'forces' ? (f => `<div class="wbp-sep">Force chart</div>
      <div class="wbp-row"><span>Rows</span>${fcStep('rows', f.rows, 1, FC_MAX_ROWS, 'force row')}</div>
      <div class="wbp-row"><span>Extra columns</span>${fcStep('ex', f.ex, 0, 3, 'extra column')}</div>
      <div class="wbp-row"><span>Directions</span>${seg('fc.axes', f.axes, [['xy', 'x and y'], ['tilt', '∥ and ⊥ to a slope']])}</div>
      <div class="wbp-row"><span>Columns</span><span class="flex gap-3 flex-wrap"><label class="tog"><input type="checkbox" data-wbp="fc.name"${f.name ? ' checked' : ''}>Force names</label><label class="tog"><input type="checkbox" data-wbp="fc.mag"${f.mag ? ' checked' : ''}>Size</label><label class="tog"><input type="checkbox" data-wbp="fc.sum"${f.sum ? ' checked' : ''}>Net force row</label></span></div>
      <p class="help m-0 wbp-note">Click any heading or cell in the chart to type in it, like “Gravity” in the first row. Tab moves to the next cell. A cleared heading goes back to the standard one.</p>${Object.keys(f.h).length || Object.keys(f.cells).length ? '<button type="button" class="btn sm ghost" data-act="wbp-fc-clear">Clear the text I typed</button>' : ''}`)(fcNorm(b.fc)) : ''}
      <label class="wbp-row"><span>Points</span><span class="ptp-in"><input class="inp ptp-n" type="number" min="0" step="any" inputmode="decimal" data-wbp="pts" value="${b.pts != null ? b.pts : ''}" placeholder="none" aria-label="Points for this box"><span class="help">${it && it.boxRubric ? `Question: ${fmtNum(it.points)} pt${it.points === 1 ? '' : 's'}, the total of its boxes` : 'Give boxes points and the question is worth their total'}</span></span></label>
      <label class="wbp-row wbp-bpv"><span></span><span class="tog"><input type="checkbox" data-wbp="bpvis"${(S.config.vis || {}).boxPoints ?? (S.config.vis || {}).qPoints ? ' checked' : ''}>Students see box points on the test</span></label>
      <div class="wbp-acts"><button type="button" class="btn sm" data-act="wbp-move" data-d="-1"${j === 0 ? ' disabled' : ''}>↑ Earlier</button><button type="button" class="btn sm" data-act="wbp-move" data-d="1"${j === list.length - 1 ? ' disabled' : ''}>↓ Later</button><button type="button" class="btn sm" data-act="wbp-dup">Copy</button><button type="button" class="btn icon ghost del-ico" data-act="wbp-del" aria-label="Delete this work box" title="Delete this work box">${ico('trash', 15)}</button></div>
      <div class="wbp-sep">All the boxes here</div>`;
  }
  h += `<div class="wbp-row wbp-lay"><select class="inp" data-wbp="layout" aria-label="Layout">${Object.keys(BOX_PRESETS).map(x => `<option value="${x}">${esc(BOX_PRESETS[x].name)}</option>`).join('')}</select><button type="button" class="btn sm" data-act="wbp-layout">Use layout</button></div>
    <div class="wbp-row"><span>All here</span><span class="wbp-acts"><button type="button" class="btn sm" data-act="wbp-all" data-d="-0.25" aria-label="Make every box here a quarter inch shorter">− ¼ in</button><button type="button" class="btn sm" data-act="wbp-all" data-d="0.25" aria-label="Make every box here a quarter inch taller">+ ¼ in</button><button type="button" class="btn sm" data-act="wbp-all" data-d="same" title="Every box here the height of the tallest one in its row">Even rows</button></span></div>
    ${['boxEdit'].concat(WB_MAPS).some(mk => (S.config[mk] || {})[id]) ? '<button type="button" class="btn sm ghost wbp-reset" data-act="wbp-reset">↺ Back to the standard boxes</button>' : ''}
    <p class="help m-0">Changes are for this test, on every version. Click a box title to rename it, or drag its bottom edge for height and its right edge for width.</p>`;
  return h;
}
function wbpAnchor(){ const a = WBP.at; if (!a) return null; if (a.j != null){ const bx = wbBox(a.id, a.k + '.' + a.j); return bx && $('.wb-more', bx); } return $(`#preview .q[data-qid="${CSS.escape(a.id)}"] .wb-lay[data-k="${CSS.escape(a.k)}"]`); }
function wbpPlace(){
  const el = WBP.el, an = wbpAnchor(); if (!el) return; if (!an){ wbpClose(); return; }
  if (WBP.at.j != null){ const bx = an.closest('.wbox'); if (bx) bx.classList.add('wb-sel'); }
  const r = an.getBoundingClientRect(), w = el.offsetWidth, hh = el.offsetHeight, vw = document.documentElement.clientWidth;
  let top = r.bottom + 6; if (top + hh > innerHeight - 8) top = Math.max(8, r.top - hh - 6); if (top + hh > innerHeight - 8) top = Math.max(8, innerHeight - 8 - hh); // a tall pop-up scrolls inside itself
  el.style.top = Math.round(top) + 'px'; el.style.left = Math.round(Math.max(8, Math.min(r.right - w, vw - w - 8))) + 'px';
}
function wbpDraw(focusSel){
  if (!WBP.el){ WBP.el = document.createElement('div'); WBP.el.className = 'wbp'; WBP.el.setAttribute('role', 'dialog'); WBP.el.setAttribute('aria-label', 'Box settings'); document.body.appendChild(WBP.el); }
  $$('#preview .wbox.wb-sel').forEach(x => x.classList.remove('wb-sel'));
  WBP.el.innerHTML = wbpHTML(); wbpPlace();
  const f = focusSel && $(focusSel, WBP.el) || $('select, button:not(.wbp-x)', WBP.el); if (f) f.focus({preventScroll:true});
}
function wbpClose(back){
  const an = back && wbpAnchor(); if (WBP.el){ WBP.el.remove(); WBP.el = null; } WBP.at = null;
  $$('#preview .wbox.wb-sel').forEach(x => x.classList.remove('wb-sel'));
  if (an) an.focus({preventScroll:true});
}
// After a change the preview redraws: keep the settings open on the same box
function wbpApply(list, focusSel){ const {id, k} = WBP.at; wbStore(id, k, list); wbpDraw(focusSel); }
const wbpFocus = b => b ? `[data-act="${b.dataset.act}"]${b.dataset.f ? `[data-f="${b.dataset.f}"]` : ''}${b.dataset.v ? `[data-v="${b.dataset.v}"]` : ''}${b.dataset.d ? `[data-d="${b.dataset.d}"]` : ''}` : null;
document.addEventListener('change', e => {
  const s = e.target; if (!WBP.el || !WBP.el.contains(s) || s.dataset.wbp !== 'kind' || !WBP.at) return;
  const {id, k, j} = WBP.at, list = wbList(id, k), b = list[j]; if (!b) return;
  if (!String(b.label || '').trim() || b.label === BOX_KINDS[b.kind]) b.label = BOX_KINDS[s.value];
  const before = clone(list); b.kind = s.value; bkRemap(id, k, before, list, n => n); if (s.value === 'answer' && b.height !== 'answer') b.height = 'answer'; if (s.value === 'forces'){ b.fc = fcNorm(b.fc); if (b.height === 'answer' || b.height === 'compact') b.height = 'standard'; if (b.bg === 'inherit') b.bg = 'blank'; }
  wbpApply(list, '[data-wbp="kind"]'); wbSay(`Box is now ${BOX_KINDS[s.value]}`);
});
document.addEventListener('change', e => {
  const s = e.target; if (!WBP.el || !WBP.el.contains(s) || !/^fc\./.test(s.dataset.wbp || '') || !WBP.at) return;
  const {id, k, j} = WBP.at, list = wbList(id, k), b = list[j]; if (!b) return;
  b.fc = fcNorm(Object.assign({}, b.fc, {[s.dataset.wbp.slice(3)]:s.checked})); wbpApply(list, `[data-wbp="${s.dataset.wbp}"]`); wbSay(`${s.parentNode.textContent.trim()} ${s.checked ? 'on' : 'off'}`);
});
document.addEventListener('pointerdown', e => { if (WBP.el && !WBP.el.contains(e.target) && !(e.target.closest && e.target.closest('[data-act="wbp-open"]'))) wbpClose(); }, true);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && WBP.el && WBP.el.contains(e.target)){ e.preventDefault(); e.stopPropagation(); wbpClose(true); } }, true);
document.addEventListener('scroll', e => { if (WBP.el && !WBP.el.contains(e.target)) wbpPlace(); }, true);
/* ---------- Points on the preview: what a question is worth on this test, and its points by work box ---------- */
const PTP = {id:null, el:null};
function ptsBase(id){ // what the question is worth without changes made on the preview
  const v = curVer(), hit = v && v.sections.find(x => x.items.some(it => it.id === id)), sec = hit && hit.sec;
  if (sec && sec.pts !== '' && sec.pts != null && +sec.pts > 0) return +sec.pts;
  const it = wbInst(id); if (it && it.slotPts > 0) return it.slotPts; // a period's tweak: what the question it stands in for is worth
  const ov = (S.config.overrides || {})[id], q = ov ? normalizeQuestion(Object.assign({}, ov, {id})) : pvQ(id);
  return q ? questionPoints(q) : 0;
}
const ptsRows = id => { const it = wbInst(id); return it ? boxRowsOf(it, S.config) : []; };
const ptsUnit = t => Number.isInteger(t) ? 1 : Number.isInteger(Math.round(t * 2 * 1e6) / 1e6) ? 0.5 : 0.01;
function ptsSplit(total, n){ // even shares: whole points, or half points, with the extra on the last boxes; fewer points than boxes share evenly (2 across 5 is 0.4 each)
  const u = [1, 0.5].find(x => Math.abs(total / x - Math.round(total / x)) < 1e-9 && Math.round(total / x) >= n) || 0.01;
  const units = Math.round(total / u), base = Math.floor(units / n), extra = units - base * n;
  return Array.from({length:n}, (_, i) => Math.round((base + (i >= n - extra ? 1 : 0)) * u * 100) / 100);
}
function ptsScale(vals, total){ // keep each box's share of the points, in whole points when the total is whole
  const sum = vals.reduce((a, v) => a + v, 0); if (!(sum > 0)) return ptsSplit(total, vals.length);
  const u = ptsUnit(total), raw = vals.map(v => v * total / sum / u), fl = raw.map(Math.floor); let left = Math.round(total / u) - fl.reduce((a, x) => a + x, 0);
  raw.map((r, i) => [r - fl[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left > 0){ fl[i]++; left--; } });
  return fl.map(x => Math.round(x * u * 100) / 100);
}
function ptsBoxesPut(id, vals){ // vals[i]: points for box row i, or '' for none; one redraw at the end
  const lists = {};
  ptsRows(id).forEach((r, i) => { const d = r.k.lastIndexOf('.'), k = r.k.slice(0, d), j = +r.k.slice(d + 1), l = lists[k] = lists[k] || wbList(id, k); if (!l[j]) return; if (vals[i] === '' || vals[i] == null) delete l[j].pts; else l[j].pts = vals[i]; });
  const c = S.config, bk = wbKey(id); c.boxEdit = isObj(c.boxEdit) ? c.boxEdit : {}; c.boxEdit[bk] = isObj(c.boxEdit[bk]) ? c.boxEdit[bk] : {};
  Object.keys(lists).forEach(k => { c.boxEdit[bk][k] = lists[k].map(normBox); });
  afterCfgChange(false); pkTrayRefresh();
}
// Points typed for a question are kept under its slot (ptsKey), so every class period's copy of the test gets them
function ptsQClear(id){ const c = S.config, it = wbInst(id); if (!c.ptsQ) return; delete c.ptsQ[id]; if (it) delete c.ptsQ[ptsKey(it)]; if (!Object.keys(c.ptsQ).length) delete c.ptsQ; }
function ptsTotalSet(id, v){
  const base = ptsBase(id), c = S.config, it = wbInst(id);
  ptsQClear(id);
  if (v !== base){ c.ptsQ = isObj(c.ptsQ) ? c.ptsQ : {}; c.ptsQ[it ? ptsKey(it) : id] = v; }
}
function ptpHTML(){
  const id = PTP.id, it = wbInst(id); if (!it) return '';
  const base = ptsBase(id), pq = ptsQOf(S.config, it), br = it.boxRubric, rows = ptsRows(id), n = x => `${fmtNum(x)} pt${x === 1 ? '' : 's'}`;
  let h = `<div class="wbp-h"><b>Points for question ${it.num}</b><button type="button" class="wbp-x" data-act="ptp-close" aria-label="Close points">✕</button></div>
    <label class="wbp-row"><span>Worth</span><span class="ptp-in"><input class="inp ptp-n" type="number" min="0" step="any" inputmode="decimal" data-ptp="total" value="${it.points}" aria-label="Points for question ${it.num}"><span class="help">${br ? 'the total of its boxes' : 'points'}</span></span></label>`;
  if (!br && pq != null) h += `<button type="button" class="btn sm ghost ptp-own" data-act="ptp-own">↺ Back to ${n(base)} (the question’s own)</button>`;
  if (rows.length){
    h += `<div class="wbp-sep">Points by work box</div><div class="ptp-rows">${rows.map((r, i) => `<label class="wbp-row ptp-row"><span class="ptp-bl" title="${esc(r.text)}">${r.html}</span><input class="inp ptp-n" type="number" min="0" step="any" inputmode="decimal" data-ptp="box" data-i="${i}" value="${r.pts != null ? r.pts : ''}" placeholder="–" aria-label="Points for the box ${esc(r.text)}"></label>`).join('')}</div>
      <div class="wbp-acts"><button type="button" class="btn sm" data-act="ptp-split">Split ${n(it.points)} across the boxes</button>${br ? '<button type="button" class="btn sm ghost" data-act="ptp-clear">Clear box points</button>' : ''}</div>
      <p class="help m-0">${br ? 'The question is worth the total of its boxes, and they are its rubric when you grade and in the Rubric view.' : 'Give the boxes points and the question is worth their total. They also become its rubric for grading.'}</p>`;
  } else h += `<p class="help m-0">To give points by box, add work boxes with “+ Box” under the question.</p>`;
  return h + `<p class="help m-0">For this test, on every version.</p>`;
}
const ptpAnchor = () => PTP.id && ($(`#preview .pv-qbar [data-act="pts-open"][data-id="${CSS.escape(PTP.id)}"]`) || $(`#preview .q[data-qid="${CSS.escape(PTP.id)}"] .q-pts`));
function ptpPlace(){
  const el = PTP.el, an = ptpAnchor(); if (!el) return; if (!an){ ptpClose(); return; }
  const q = an.closest('.pv-q'); $$('#preview .pv-q.ptp-on').forEach(x => { if (x !== q) x.classList.remove('ptp-on'); }); if (q) q.classList.add('ptp-on');
  const r = an.getBoundingClientRect(), w = el.offsetWidth, hh = el.offsetHeight, vw = document.documentElement.clientWidth;
  let top = r.bottom + 6; if (top + hh > innerHeight - 8) top = Math.max(8, r.top - hh - 6); if (top + hh > innerHeight - 8) top = Math.max(8, innerHeight - 8 - hh); // a tall pop-up scrolls inside itself
  el.style.top = Math.round(top) + 'px'; el.style.left = Math.round(Math.max(8, Math.min(r.left, vw - w - 8))) + 'px';
}
function ptpDraw(focusSel){
  if (!PTP.el){ PTP.el = document.createElement('div'); PTP.el.className = 'wbp ptp'; PTP.el.setAttribute('role', 'dialog'); PTP.el.setAttribute('aria-label', 'Points'); document.body.appendChild(PTP.el); }
  PTP.el.innerHTML = ptpHTML(); ptpPlace();
  const f = focusSel && $(focusSel, PTP.el) || $('[data-ptp="total"]', PTP.el); if (f){ f.focus({preventScroll:true}); if (f.select) f.select(); }
}
function ptpClose(back){
  const an = back && ptpAnchor(); if (PTP.el){ PTP.el.remove(); PTP.el = null; } PTP.id = null;
  if (an) an.focus({preventScroll:true}); // while its tool bar is still showing
  $$('#preview .pv-q.ptp-on').forEach(x => x.classList.remove('ptp-on'));
}
function ptpRead(inp){ const t = String(inp.value).trim(); if (t === '') return ''; const v = Math.round(+t * 100) / 100; return isFinite(v) && v >= 0 ? v : null; }
document.addEventListener('change', e => {
  const inp = e.target; if (!PTP.el || !PTP.el.contains(inp) || !inp.dataset.ptp || !PTP.id) return;
  const id = PTP.id, it = wbInst(id), v = ptpRead(inp); if (!it || v === null){ toast('Type a number of points, 0 or more', 'error'); ptpDraw(`[data-ptp="${inp.dataset.ptp}"]${inp.dataset.i ? `[data-i="${inp.dataset.i}"]` : ''}`); return; }
  if (inp.dataset.ptp === 'total'){
    if (v === '') { ptpDraw('[data-ptp="total"]'); return; }
    if (it.boxRubric){ ptsTotalSet(id, v); const vals = ptsScale(ptsRows(id).map(r => r.pts != null ? r.pts : 0), v); ptsBoxesPut(id, vals); wbSay(`Question worth ${fmtNum(v)} points, shared across its boxes`); }
    else { ptsTotalSet(id, v); afterCfgChange(false); pkTrayRefresh(); wbSay(`Question worth ${fmtNum(v)} points`); }
    ptpDraw('[data-ptp="total"]'); return;
  }
  const i = +inp.dataset.i, vals = ptsRows(id).map(r => r.pts != null ? r.pts : ''); vals[i] = v;
  ptsBoxesPut(id, vals); // boxes left empty count 0 and show no points
  wbSay(v === '' ? 'Box points cleared' : `Box worth ${fmtNum(v)} points`);
  ptpDraw(`[data-ptp="box"][data-i="${i}"]`);
});
document.addEventListener('keydown', e => {
  if (!PTP.el) return;
  if (e.key === 'Escape' && PTP.el.contains(e.target)){ e.preventDefault(); e.stopPropagation(); ptpClose(true); return; }
  if (e.key === 'Enter' && e.target.dataset && e.target.dataset.ptp){ e.preventDefault(); e.target.dispatchEvent(new Event('change', {bubbles:true})); }
}, true);
document.addEventListener('pointerdown', e => { if (PTP.el && !PTP.el.contains(e.target) && !(e.target.closest && e.target.closest('[data-act="pts-open"], #preview .q-pts'))) ptpClose(); }, true);
document.addEventListener('scroll', e => { if (PTP.el && !PTP.el.contains(e.target)) ptpPlace(); }, true);
document.addEventListener('click', e => { // the points printed beside a question open the same tools
  const t = e.target.closest && e.target.closest('#preview .pv-q:not(.pv-editing) .q-pts'); if (!t) return;
  const q = t.closest('.q[data-qid]'); if (!q) return; e.preventDefault(); e.stopPropagation();
  if (PTP.id === q.dataset.qid){ ptpClose(); return; } wbpClose(); PTP.id = q.dataset.qid; ptpDraw();
}, true);
// show or hide every box's points on the printed test (the preview always shows them, in gray when hidden)
document.addEventListener('change', e => {
  const s = e.target; if (!WBP.el || !WBP.el.contains(s) || s.dataset.wbp !== 'bpvis' || !WBP.at) return;
  S.config.vis = Object.assign({}, S.config.vis, {boxPoints:s.checked}); afterCfgChange(true); wbpDraw('[data-wbp="bpvis"]');
  toast(s.checked ? 'Students will see box points on the test' : 'Box points are hidden from students. You still see them in gray while you edit.');
});
// a box's points from its own settings
document.addEventListener('change', e => {
  const s = e.target; if (!WBP.el || !WBP.el.contains(s) || s.dataset.wbp !== 'pts' || !WBP.at) return;
  const {id, k, j} = WBP.at, list = wbList(id, k), b = list[j]; if (!b) return; const v = ptpRead(s);
  if (v === null){ toast('Type a number of points, 0 or more', 'error'); wbpDraw('[data-wbp="pts"]'); return; }
  if (v === '') delete b.pts; else b.pts = v;
  wbpApply(list, '[data-wbp="pts"]'); pkTrayRefresh(); wbSay(v === '' ? 'Box points cleared' : `Box worth ${fmtNum(v)} points`);
});
document.addEventListener('change', e => {
  const s = e.target; if (!WBP.el || !WBP.el.contains(s) || !WBP.at || !/^(hin|wpct)$/.test(s.dataset.wbp || '')) return;
  const {id, k, j} = WBP.at; if (j == null) return; const t = String(s.value).trim();
  if (s.dataset.wbp === 'hin'){ if (t === ''){ wbSet(id, k + '.' + j, null); } else { const v = +t; if (!(v > 0)){ toast('Type a height in inches, like 2.5', 'error'); return; } wbSet(id, k + '.' + j, v); } wbpDraw('[data-wbp="hin"]'); wbSay(t === '' ? 'Standard height' : `Height ${fmtNum(+t)} inches`); }
  else { wbPctSet(id, k, j, t); wbpDraw('[data-wbp="wpct"]'); wbSay(`Width ${Math.round(+t || 100)} percent`); }
});
Object.assign(ACT, {
  'wbp-all':b => { const {id, k} = WBP.at || {}; if (!id) return; const list = wbList(id, k), m = wbSizeMap(id), d = b.dataset.d;
    if (d === 'same'){ const els = list.map((_, j) => wbBox(id, k + '.' + j)), rows = new Map(); els.forEach((el, j) => { if (!el) return; const key = Math.round(el.offsetTop); rows.set(key, (rows.get(key) || []).concat(j)); });
      rows.forEach(js => { const hi = Math.max(...js.map(j => els[j].offsetHeight / 96)); js.forEach(j => { if (list[j].height !== 'answer') m[k + '.' + j] = Math.round(hi * 20) / 20; }); }); wbSay('Boxes in each row are the same height'); }
    else list.forEach((bx, j) => { if (bx.height === 'answer') return; const now = m[k + '.' + j] != null ? m[k + '.' + j] : wbNowIn(id, k + '.' + j); m[k + '.' + j] = Math.round(Math.min(9, Math.max(0.3, now + +d)) * 20) / 20; });
    if (d !== 'same') wbSay(`Every box ${+d > 0 ? 'taller' : 'shorter'} by a quarter inch`);
    wbSizeTidy(id); saveSoon(); renderPreview(); wbpDraw(`[data-act="wbp-all"][data-d="${d}"]`); },
  'pts-open':b => { const id = b.dataset.id; if (PTP.id === id){ ptpClose(true); return; } wbpClose(); PTP.id = id; ptpDraw(); },
  'ptp-close':() => ptpClose(true),
  'ptp-own':() => { const id = PTP.id; if (!id) return; ptsQClear(id); afterCfgChange(false); pkTrayRefresh(); ptpDraw(); wbSay('Back to the question’s own points'); },
  'ptp-split':() => { const id = PTP.id, it = wbInst(id), rows = ptsRows(id); if (!it || !rows.length) return; ptsBoxesPut(id, ptsSplit(it.points, rows.length)); ptpDraw('[data-act="ptp-split"]'); toast(`${fmtNum(it.points)} points split across ${rows.length} box${rows.length === 1 ? '' : 'es'}`, 'success'); },
  'ptp-clear':() => { const id = PTP.id, rows = ptsRows(id); if (!rows.length) return; ptsBoxesPut(id, rows.map(() => '')); ptpDraw('[data-act="ptp-split"]'); wbSay('Box points cleared'); }
});
Object.assign(ACT, {
  'fc-row':b => { const w = wbWhere(b); if (!w || w.j == null) return; const list = wbList(w.id, w.k), bx = list[w.j]; if (!bx || bx.kind !== 'forces') return;
    const f = fcNorm(bx.fc), n = Math.max(1, Math.min(FC_MAX_ROWS, f.rows + (+b.dataset.d || 0))); if (n === f.rows) return; f.rows = n; bx.fc = f; wbStore(w.id, w.k, list); wbSay(`${n} force row${n === 1 ? '' : 's'}`); },
  'wbp-open':b => { const w = wbWhere(b); if (!w) return; const same = WBP.at && WBP.at.id === w.id && WBP.at.k === w.k && WBP.at.j === w.j; if (same){ wbpClose(true); return; } WBP.at = {id:w.id, k:w.k, j:w.j == null ? null : w.j}; wbpDraw(); },
  'wbp-close':() => wbpClose(true),
  'wbp-fc-clear':() => { const {id, k, j} = WBP.at || {}; if (j == null) return; const list = wbList(id, k), bx = list[j]; if (!bx) return; bx.fc = Object.assign(fcNorm(bx.fc), {h:{}, cells:{}}); wbpApply(list); wbSay('Force chart text cleared'); },
  'wbp-set':b => { const {id, k, j} = WBP.at || {}; if (j == null) return; const list = wbList(id, k), bx = list[j]; if (!bx) return; const f = b.dataset.f, v = b.dataset.v;
    if (f.startsWith('fc.')){ bx.fc = fcNorm(Object.assign({}, bx.fc, {[f.slice(3)]:v})); wbpApply(list, wbpFocus(b)); wbSay(f === 'fc.rows' ? `${bx.fc.rows} force row${bx.fc.rows === 1 ? '' : 's'}` : f === 'fc.ex' ? `${bx.fc.ex} extra column${bx.fc.ex === 1 ? '' : 's'}` : `Force chart: ${b.textContent}`); return; }
    if (f === 'wpct'){ wbPctSet(id, k, j, v); wbpDraw(wbpFocus(b)); wbSay(`Width: ${b.textContent}`); return; }
    bx[f] = v; if (f === 'height'){ const m = wbSizeMap(id); delete m[k + '.' + j]; wbSizeTidy(id); } if (f === 'width'){ const bw = (S.config.boxWidth || {})[id]; if (bw){ delete bw[k + '.' + j]; if (!Object.keys(bw).length) delete S.config.boxWidth[id]; } }
    wbpApply(list, wbpFocus(b)); wbSay(`${f === 'bg' ? 'Inside' : f === 'height' ? 'Height' : 'Width'}: ${b.textContent}`); },
  'wbp-move':b => { const {id, k, j} = WBP.at || {}; const d = +b.dataset.d, list = wbList(id, k), t = j + d; if (j == null || t < 0 || t >= list.length) return;
    const before = clone(list); [list[j], list[t]] = [list[t], list[j]];
    wbRemap(id, k, n => n === j ? t : n === t ? j : n); bkRemap(id, k, before, list, n => n === j ? t : n === t ? j : n);
    WBP.at.j = t; wbpApply(list, `[data-act="wbp-move"][data-d="${d}"]:not([disabled])`); wbSay(d < 0 ? 'Moved earlier' : 'Moved later'); },
  'wbp-dup':() => { const {id, k, j} = WBP.at || {}; const list = wbList(id, k); if (j == null || !list[j]) return;
    const before = clone(list); list.splice(j + 1, 0, clone(list[j]));
    wbRemap(id, k, n => n > j ? n + 1 : n); bkRemap(id, k, before, list, n => n > j ? n + 1 : n); { const m = (S.config.boxSize || {})[id]; if (m && m[k + '.' + j] != null) m[k + '.' + (j + 1)] = m[k + '.' + j]; }
    wbpApply(list, '[data-act="wbp-dup"]'); wbSay('Box copied'); },
  'wbp-del':() => { const {id, k, j} = WBP.at || {}; const list = wbList(id, k); if (j == null || !list[j]) return; const before = clone(list), gone = list.splice(j, 1)[0]; wbShift(id, k, j); bkRemap(id, k, before, list, n => n < j ? n : n > j ? n - 1 : -1); WBP.at = {id, k, j:null};
    wbStore(id, k, list); wbpDraw(); toast(`Deleted the “${gone.label || 'untitled'}” box. Ctrl+Z undoes it.`); },
  'wbp-layout':() => { const {id, k} = WBP.at || {}; const s = WBP.el && $('[data-wbp="layout"]', WBP.el); if (!s || !BOX_PRESETS[s.value]) return;
    wbDropSizes(id, k);
    WBP.at.j = null; wbStore(id, k, BOX_PRESETS[s.value].list()); wbpDraw('[data-wbp="layout"]'); toast(`Using “${BOX_PRESETS[s.value].name}” here`); },
  'wbp-reset':() => { const {id} = WBP.at || {}; wbpClose(); WB_MAPS.concat('boxEdit').forEach(mk => { if (S.config[mk]) delete S.config[mk][id]; }); afterCfgChange(false); toast('Work boxes back to the standard ones'); },
});
/* ---------- Drag a box's right edge to change its width. A box next to it on the same row gives up or takes the space. ---------- */
const WBW = {d:null, tip:null};
function wbWidthSave(id, pairs){ const c = S.config; c.boxWidth = isObj(c.boxWidth) ? c.boxWidth : {}; c.boxWidth[id] = isObj(c.boxWidth[id]) ? c.boxWidth[id] : {}; pairs.forEach(([k, v]) => { if (v == null) delete c.boxWidth[id][k]; else c.boxWidth[id][k] = Math.round(v * 10) / 10; }); if (!Object.keys(c.boxWidth[id]).length) delete c.boxWidth[id]; saveSoon(); renderPreview(); }
const wbSnap = v => { for (const t of [100 / 3, 200 / 3]) if (Math.abs(v - t) < 2) return t; return Math.round(v / 5) * 5; };
function wbRow(box){ const g = box.parentElement, all = [...g.querySelectorAll(':scope > .wbox[data-bk]')], j = all.indexOf(box), same = x => Math.abs(x.offsetTop - box.offsetTop) < 3;
  const nb = all[j + 1] && same(all[j + 1]) ? all[j + 1] : null; return {g, nb, others:all.filter(x => x !== box && x !== nb && same(x)).reduce((a, x) => a + x.offsetWidth, 0)}; }
document.addEventListener('pointerdown', e => {
  const hd = e.target.closest && e.target.closest('#preview .wb-rw'); if (!hd || e.button > 0) return;
  e.preventDefault(); e.stopPropagation();
  const box = hd.parentElement, q = box.closest('.q[data-qid]'); if (!q) return;
  const {g, nb, others} = wbRow(box), r = box.getBoundingClientRect(), scale = box.offsetWidth ? r.width / box.offsetWidth : 1;
  WBW.d = {id:q.dataset.qid, box, nb, bk:box.dataset.bk, nbk:nb && nb.dataset.bk, x:e.clientX, w0:box.offsetWidth, n0:nb ? nb.offsetWidth : 0, gw:g.clientWidth, scale, others, moved:false, pa:0, pb:0, st0:box.getAttribute('style'), ns0:nb && nb.getAttribute('style')};
  try { hd.setPointerCapture(e.pointerId); } catch {}
  document.body.classList.add('wb-resizing-w'); box.classList.add('wb-on');
  WBW.tip = document.createElement('div'); WBW.tip.className = 'wb-tip'; WBW.tip.textContent = Math.round(box.offsetWidth / g.clientWidth * 100) + '%'; document.body.appendChild(WBW.tip);
  WBW.tip.style.left = (e.clientX + 14) + 'px'; WBW.tip.style.top = (e.clientY - 10) + 'px';
}, true);
document.addEventListener('pointermove', e => {
  const d = WBW.d; if (!d) return;
  if (!d.box.isConnected){ const nb = wbBox(d.id, d.bk); if (!nb) return; d.box = nb; nb.classList.add('wb-on'); d.nb = d.nbk ? wbBox(d.id, d.nbk) : null; } // the preview was redrawn mid-drag
  const dx = (e.clientX - d.x) / d.scale, min = 0.1 * d.gw; d.moved = d.moved || Math.abs(e.clientX - d.x) > 2;
  let a = d.nb ? Math.max(min, Math.min(d.w0 + d.n0 - min, d.w0 + dx)) : Math.max(min, Math.min(d.gw - d.others, d.w0 + dx));
  d.pa = wbSnap(a / d.gw * 100); if (!d.nb) d.pa = Math.min(d.pa, (d.gw - d.others) / d.gw * 100); d.pb = d.nb ? Math.max(10, (d.w0 + d.n0) / d.gw * 100 - d.pa) : 0;
  d.box.style.flex = `0 0 ${d.pa}%`; d.box.style.maxWidth = `${d.pa}%`; if (d.nb){ d.nb.style.flex = `0 0 ${d.pb}%`; d.nb.style.maxWidth = `${d.pb}%`; }
  if (WBW.tip){ WBW.tip.textContent = d.nb ? `${Math.round(d.pa)}% | ${Math.round(d.pb)}%` : `${Math.round(d.pa)}% of the row`; WBW.tip.style.left = (e.clientX + 14) + 'px'; WBW.tip.style.top = (e.clientY - 10) + 'px'; }
});
function wbwEnd(save){
  const d = WBW.d; if (!d) return; WBW.d = null;
  document.body.classList.remove('wb-resizing-w'); d.box.classList.remove('wb-on'); if (WBW.tip){ WBW.tip.remove(); WBW.tip = null; }
  if (save && d.moved){ wbWidthSave(d.id, [[d.bk, d.pa]].concat(d.nb ? [[d.nbk, d.pb]] : [])); wbSay(d.nb ? `Widths ${Math.round(d.pa)} and ${Math.round(d.pb)} percent` : `Width ${Math.round(d.pa)} percent`); const h = $('.wb-rw', wbBox(d.id, d.bk) || document.createElement('i')); if (h) h.focus({preventScroll:true}); }
  else { const put = (el, st) => { if (!el) return; if (st == null) el.removeAttribute('style'); else el.setAttribute('style', st); }; put(d.box, d.st0); put(d.nb, d.ns0); } // a plain click changes nothing, so a double-click can reach the same handle
}
document.addEventListener('pointerup', () => wbwEnd(true));
document.addEventListener('pointercancel', () => wbwEnd(false));
document.addEventListener('click', e => { if (e.target.closest && e.target.closest('#preview .wb-rw')){ e.preventDefault(); e.stopPropagation(); } }, true);
document.addEventListener('dblclick', e => {
  const hd = e.target.closest && e.target.closest('#preview .wb-rw'); if (!hd) return;
  e.preventDefault(); e.stopPropagation();
  const box = hd.parentElement, q = box.closest('.q[data-qid]'); if (!q) return; const {nb} = wbRow(box);
  wbWidthSave(q.dataset.qid, [[box.dataset.bk, null]].concat(nb ? [[nb.dataset.bk, null]] : [])); toast('Box back to its standard width');
}, true);
document.addEventListener('keydown', e => {
  const hd = e.target.closest && e.target.closest('#preview .wb-rw'); if (!hd) return;
  const step = {ArrowRight:5, ArrowUp:5, ArrowLeft:-5, ArrowDown:-5}[e.key];
  if (step == null && e.key !== 'Home' && e.key !== 'Delete' && e.key !== 'Backspace') return;
  e.preventDefault(); e.stopPropagation();
  const box = hd.parentElement, q = box.closest('.q[data-qid]'); if (!q) return; const id = q.dataset.qid, bk = box.dataset.bk, {g, nb, others} = wbRow(box), gw = g.clientWidth;
  if (step == null){ wbWidthSave(id, [[bk, null]].concat(nb ? [[nb.dataset.bk, null]] : [])); }
  else { const cur = box.offsetWidth / gw * 100, pair = nb ? cur + nb.offsetWidth / gw * 100 : 0; let a = Math.round((cur + step) / 5) * 5;
    a = nb ? Math.max(10, Math.min(pair - 10, a)) : Math.max(10, Math.min(100 - others / gw * 100, a));
    wbWidthSave(id, [[bk, a]].concat(nb ? [[nb.dataset.bk, pair - a]] : [])); }
  const h = $('.wb-rw', wbBox(id, bk) || document.createElement('i')); if (h){ h.focus({preventScroll:true}); wbSay(`Width ${h.getAttribute('aria-valuetext')}`); }
}, true);
/* Diagrams on the preview: drag the corner to resize, click a label or the caption to change it. Changes are for this test, on every version. */
const FIG_MEDIA = '.svgwrap > svg, .lblwrap, :scope > img';
const figMap = id => { const c = S.config; c.imgEdit = isObj(c.imgEdit) ? c.imgEdit : {}; return c.imgEdit[id] = isObj(c.imgEdit[id]) ? c.imgEdit[id] : {}; };
function figClean(id){ const m = S.config.imgEdit, e = (m || {})[id]; if (!e) return; ['t', 'cap'].forEach(k => { if (k in e && !(isObj(e[k]) && Object.keys(e[k]).length)) delete e[k]; }); if (!(+e.w > 0)) delete e.w; if (!Object.keys(e).length) delete m[id]; if (!Object.keys(m).length) delete S.config.imgEdit; }
// the question as drawn on a version (its diagram before any change), and which versions show the same label or caption
const figInst = (id, v) => { v = v || curVer(); return v ? v.sections.flatMap(s => s.items).find(it => it.id === id && it.image) : null; };
function figReach(id, has){ const vs = S.gen.filter(g => figInst(id, g)), hit = vs.filter(g => has(figInst(id, g))); return {all:vs.length, hit:hit.map(g => g.letter)}; }
// tell the teacher when a change did not reach every version
function figTell(what, fixed, r){
  if (fixed){ if (S.gen.length > 1) toast(`${what} changed on Version ${(curVer() || {}).letter || ''} only, because it has a number you typed. The other versions keep their own numbers.`); return; }
  if (r && r.all > 1 && r.hit.length < r.all) toast(`${what} changed on Version${r.hit.length === 1 ? '' : 's'} ${r.hit.join(', ')}. It reads differently on the other versions, so change it on their preview too.`);
}
const figSrcOf = inner => { const g = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); g.innerHTML = `<text>${inner}</text>`; const t = g.querySelector('text'); return t ? svgTextSrc(t) : ''; };
const figTextOf = html => { const d = document.createElement('div'); d.innerHTML = html || ''; return d.textContent.replace(/\s+/g, ' ').trim(); };
function figSave(id, f){ f(figMap(id)); figClean(id); saveSoon(); renderPreview(); }
// Puts each diagram's resize handle on the corner of its drawing. Every figure is measured first, then every handle moves,
// so the page is laid out once however many diagrams the test has.
function figPlace(...fs){
  const at = fs.map(f => { const h = $('.fig-rs', f), m = f.querySelector(FIG_MEDIA); if (!h || !m) return null;
    const k = PV_M && PV_M.fig.get(f); if (k) return {h, x:k.x, y:k.y};
    const fr = f.getBoundingClientRect(), mr = m.getBoundingClientRect(), sc = f.offsetWidth ? fr.width / f.offsetWidth : 1;
    return {h, x:(mr.right - fr.left) / sc - 8, y:(mr.bottom - fr.top) / sc - 8}; });
  at.forEach(a => { if (a){ a.h.style.left = a.x + 'px'; a.h.style.top = a.y + 'px'; } });
}
function figDecorate(wrap){
  if (S.ui.view !== 'exam') return;
  const figs = $$('.pv-q:not(.pv-editing) figure.q-img', wrap).map(f => {
    if ($('.fig-rs', f) || !f.closest('.q[data-qid]')) return null;
    const m = f.querySelector(FIG_MEDIA); return m ? {f, m} : null;
  }).filter(Boolean);
  figs.forEach(o => { const k = PV_M && PV_M.fig.get(o.f); o.pct = k ? k.pct : Math.round(o.m.getBoundingClientRect().width / (o.f.getBoundingClientRect().width || 1) * 100); }); // all the reads first
  figs.forEach(({f, m, pct}) => {
    f.classList.add('fig-ed');
    f.insertAdjacentHTML('beforeend', `<span class="fig-rs" role="slider" tabindex="0" aria-orientation="horizontal" aria-label="Diagram size" aria-valuemin="15" aria-valuemax="100" aria-valuenow="${pct}" aria-valuetext="${pct} percent of the width" title="Drag to resize the diagram. Double-click to go back to its standard size."></span>`);
    const cap = $('figcaption', f);
    if (cap){ cap.contentEditable = 'true'; cap.spellcheck = true; cap.dataset.orig = cap.textContent; cap.title = 'Click to change the caption on this test'; cap.setAttribute('role', 'textbox'); cap.setAttribute('aria-label', 'Diagram caption'); }
    else f.insertAdjacentHTML('beforeend', '<button type="button" class="fig-addcap" data-act="fig-cap" title="Add a caption under the diagram">+ Caption</button>');
    // every label can be clicked; the Tab key stops on word labels only, so a graph's tick numbers don't add dozens of stops
    $$('svg text', f).forEach(t => { const tx = t.textContent.trim(); t.setAttribute('role', 'button'); t.setAttribute('aria-label', `Label ${tx}. Press Enter to change it.`); t.setAttribute('tabindex', /^[-−+]?[\d.,]+$/.test(tx) ? '-1' : '0'); });
    if (m.tagName === 'IMG' && !m.complete) m.addEventListener('load', () => figPlace(f), {once:true});
  });
  figPlace(...figs.map(o => o.f));
}
const FIG = {d:null, tip:null};
const figSnap = v => { for (const t of [25, 100 / 3, 50, 200 / 3, 75, 100]) if (Math.abs(v - t) < 1.6) return Math.round(t); return Math.round(v); };
document.addEventListener('pointerdown', e => {
  const h = e.target.closest && e.target.closest('#preview .fig-rs'); if (!h || e.button > 0) return;
  e.preventDefault(); e.stopPropagation();
  const f = h.closest('figure'), q = f && f.closest('.q[data-qid]'), m = f && f.querySelector(FIG_MEDIA); if (!q || !m) return;
  const fr = f.getBoundingClientRect(), sc = f.offsetWidth ? fr.width / f.offsetWidth : 1;
  FIG.d = {id:q.dataset.qid, f, x:e.clientX, w0:m.getBoundingClientRect().width / sc, fw:f.clientWidth || 1, sc, pct:0, moved:false, st0:f.getAttribute('style'), w:f.classList.contains('img-w')};
  try { h.setPointerCapture(e.pointerId); } catch {}
  document.body.classList.add('fig-resizing'); f.classList.add('fig-on');
  FIG.tip = document.createElement('div'); FIG.tip.className = 'wb-tip'; FIG.tip.textContent = Math.round(FIG.d.w0 / FIG.d.fw * 100) + '%'; document.body.appendChild(FIG.tip);
  FIG.tip.style.left = (e.clientX + 14) + 'px'; FIG.tip.style.top = (e.clientY - 10) + 'px';
}, true);
document.addEventListener('pointermove', e => {
  const d = FIG.d; if (!d) return;
  const dx = (e.clientX - d.x) / d.sc; d.moved = d.moved || Math.abs(e.clientX - d.x) > 2;
  d.pct = Math.max(15, Math.min(100, figSnap((d.w0 + dx * 2) / d.fw * 100))); // the diagram is centered, so its edge moves half as far as its width grows
  d.f.classList.add('img-w'); d.f.style.setProperty('--imgw', d.pct + '%'); figPlace(d.f);
  if (FIG.tip){ FIG.tip.textContent = d.pct + '% of the width'; FIG.tip.style.left = (e.clientX + 14) + 'px'; FIG.tip.style.top = (e.clientY - 10) + 'px'; }
});
function figEnd(save){
  const d = FIG.d; if (!d) return; FIG.d = null;
  document.body.classList.remove('fig-resizing'); d.f.classList.remove('fig-on'); if (FIG.tip){ FIG.tip.remove(); FIG.tip = null; }
  if (save && d.moved){ figSave(d.id, e => { e.w = d.pct; }); wbSay(`Diagram size ${d.pct} percent`); const h = $(`#preview .q[data-qid="${CSS.escape(d.id)}"] .fig-rs`); if (h) h.focus({preventScroll:true}); return; }
  if (d.st0 == null) d.f.removeAttribute('style'); else d.f.setAttribute('style', d.st0); d.f.classList.toggle('img-w', d.w); figPlace(d.f);
}
document.addEventListener('pointerup', () => figEnd(true));
document.addEventListener('pointercancel', () => figEnd(false));
document.addEventListener('dblclick', e => {
  const h = e.target.closest && e.target.closest('#preview .fig-rs'); if (!h) return;
  e.preventDefault(); e.stopPropagation(); const q = h.closest('.q[data-qid]'); if (!q) return;
  figSave(q.dataset.qid, x => { delete x.w; }); toast('Diagram back to its standard size');
}, true);
document.addEventListener('keydown', e => {
  const h = e.target.closest && e.target.closest('#preview .fig-rs'); if (!h) return;
  const step = {ArrowRight:5, ArrowUp:5, ArrowLeft:-5, ArrowDown:-5}[e.key]; if (step == null && e.key !== 'Home') return;
  e.preventDefault(); e.stopPropagation(); const q = h.closest('.q[data-qid]'); if (!q) return; const id = q.dataset.qid;
  const cur = +h.getAttribute('aria-valuenow') || 60;
  figSave(id, x => { if (step == null) delete x.w; else x.w = Math.max(15, Math.min(100, Math.round((cur + step) / 5) * 5)); });
  const nh = $(`#preview .q[data-qid="${CSS.escape(id)}"] .fig-rs`); if (nh){ nh.focus({preventScroll:true}); wbSay(`Diagram size ${nh.getAttribute('aria-valuenow')} percent`); }
}, true);
// A label's text as you would type it: subscripts come back as F_g
function svgTextSrc(t){
  let s = '';
  t.childNodes.forEach(n => { if (n.nodeType === 3){ s += n.nodeValue; return; } const tx = n.textContent || ''; if (String(n.nodeName).toLowerCase() !== 'tspan'){ s += tx; return; }
    const bs = n.getAttribute('baseline-shift') || '', dy = parseFloat(n.getAttribute('dy') || '0'), w = tx.length > 1 ? `{${tx}}` : tx;
    s += /sub/.test(bs) || dy > 0 ? '_' + w : /super/.test(bs) || dy < 0 ? '^' + w : tx; });
  return s.replace(/\s+/g, ' ').trim();
}
function figLabelEdit(t){
  const f = t.closest('figure'), q = f && f.closest('.q[data-qid]'), svg = t.ownerSVGElement; if (!q || !svg) return;
  const id = q.dataset.qid, i = [...svg.querySelectorAll('text')].indexOf(t), inst = figInst(id), K = inst && svgTextKeys(inst.image.svg)[i]; if (!K) return;
  const cur = svgTextSrc(t), base = figSrcOf(K.inner);
  $$('.fig-lin').forEach(x => x.remove());
  const r = t.getBoundingClientRect(), fr = f.getBoundingClientRect(), sc = f.offsetWidth ? fr.width / f.offsetWidth : 1;
  const inp = document.createElement('input'); inp.className = 'fig-lin'; inp.value = cur; inp.maxLength = 60;
  inp.setAttribute('aria-label', 'Diagram label. Use an underscore for a subscript, like F_g.'); inp.title = 'Enter saves, Esc cancels. Type F_g for a subscript and m/s^2 for a power. Leave it empty to go back to the original.';
  inp.style.left = Math.max(0, (r.left - fr.left) / sc - 6) + 'px'; inp.style.top = Math.max(0, (r.top - fr.top) / sc - 6) + 'px'; inp.style.width = Math.max(70, r.width / sc + 40) + 'px';
  f.appendChild(inp); inp.focus(); inp.select();
  let done = false;
  const finish = keep => { if (done) return; done = true; const v = inp.value.replace(/\s+/g, ' ').trim(); inp.remove();
    if (!keep || v === cur) return;
    const back = !v || v === base, sl = back ? null : figSlots(v, K.nums);
    figSave(id, x => { x.t = isObj(x.t) ? x.t : {}; delete x.t[K.x]; if (back) delete x.t[K.k]; else if (sl.fixed) x.t[K.x] = v; else x.t[K.k] = sl.out; });
    wbSay(back ? 'Label back to the original' : `Label changed to ${v}`);
    if (!back) figTell('This label', sl.fixed, figReach(id, it => svgTextKeys(it.image.svg).some(k => k.k === K.k)));
    const nt = $$(`#preview .q[data-qid="${CSS.escape(id)}"] figure svg text`)[i]; if (nt) nt.focus({preventScroll:true}); };
  inp.addEventListener('keydown', ev => { if (ev.key === 'Enter'){ ev.preventDefault(); finish(true); } else if (ev.key === 'Escape'){ ev.preventDefault(); finish(false); } ev.stopPropagation(); });
  inp.addEventListener('blur', () => finish(true));
}
document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('#preview .pv-q:not(.pv-editing) figure.fig-ed svg text'); if (!t || S.ui.view !== 'exam') return;
  e.preventDefault(); e.stopPropagation(); figLabelEdit(t);
}, true);
document.addEventListener('keydown', e => {
  const t = e.target; if ((e.key !== 'Enter' && e.key !== ' ') || !t || !t.closest || !t.closest('#preview figure.fig-ed svg text')) return;
  e.preventDefault(); e.stopPropagation(); figLabelEdit(t.closest('text'));
}, true);
// the caption: type right on it
document.addEventListener('keydown', e => {
  const t = e.target; if (!t || !t.matches || !t.matches('#preview figure.fig-ed figcaption[contenteditable=true]')) return;
  if (e.key === 'Enter'){ e.preventDefault(); t.blur(); } else if (e.key === 'Escape'){ e.preventDefault(); t.dataset.cancel = '1'; t.blur(); }
  e.stopPropagation();
}, true);
document.addEventListener('focusout', e => {
  const t = e.target; if (!t || !t.matches || !t.matches('#preview figure.fig-ed figcaption[contenteditable=true]')) return;
  const q = t.closest('.q[data-qid]'); if (!q) return;
  if (t.dataset.cancel){ delete t.dataset.cancel; if (t.dataset.fresh){ t.remove(); return; } t.textContent = t.dataset.orig || ''; return; }
  const v = t.textContent.replace(/\s+/g, ' ').trim().slice(0, 200);
  if (v === (t.dataset.orig || '').replace(/\s+/g, ' ').trim()){ if (t.dataset.fresh) t.remove(); return; }
  const id = q.dataset.qid, inst = figInst(id); if (!inst) return; const c0 = inst.image.caption || '', F = figShape(c0), back = v === figTextOf(c0), sl = back ? null : figSlots(v, F.nums);
  figSave(id, x => { x.cap = isObj(x.cap) ? x.cap : {}; delete x.cap['=' + c0]; if (back) delete x.cap['~' + F.shape]; else if (sl.fixed) x.cap['=' + c0] = v; else x.cap['~' + F.shape] = sl.out; });
  wbSay(back ? 'Caption back to the original' : v ? 'Caption changed' : 'Caption removed');
  if (!back) figTell(v ? 'The caption' : 'The caption was removed and', sl.fixed, figReach(id, it => figShape(it.image.caption || '').shape === F.shape));
});
document.addEventListener('paste', e => { const t = e.target; if (t && t.matches && t.matches('#preview figure.fig-ed figcaption[contenteditable=true]')){ e.preventDefault(); document.execCommand('insertText', false, (e.clipboardData.getData('text/plain') || '').replace(/\s+/g, ' ')); } });
Object.assign(ACT, {
  'fig-cap':b => { const f = b.closest('figure'); if (!f) return; b.remove(); f.insertAdjacentHTML('beforeend', '<figcaption contenteditable="true" data-orig="" data-fresh="1" role="textbox" aria-label="Diagram caption"></figcaption>'); const c = f.lastElementChild; c.focus(); },
  'fig-reset':b => { const id = b.dataset.id; if (S.config.imgEdit) delete S.config.imgEdit[id]; saveSoon(); renderPreview(); toast('Diagram back to standard'); },
  'fig-master':b => { const id = b.dataset.id, e = (S.config.imgEdit || {})[id], q = pvQ(id); if (!e || !q) return;
    const put = x => { x.image = Object.assign({}, x.image || {}); const im = x.image; if (+e.w > 0) im.w = +e.w; if (isObj(e.t)) im.text = Object.assign({}, isObj(im.text) ? im.text : {}, e.t);
      // a caption without {variables} reads the same on every version, so the change simply becomes its caption
      if (isObj(e.cap)) Object.entries(e.cap).forEach(([k, n]) => { if (!/[{}]/.test(im.caption || '')){ const c0 = ((figInst(id) || {}).image || {}).caption || ''; im.caption = k[0] === '~' ? figFill(n, figShape(c0).nums) : n; } else { im.capx = isObj(im.capx) ? im.capx : {}; im.capx[k] = n; } }); };
    const nq = clone(q); put(nq); replaceQ(q, normalizeQuestion(nq)); const o = (S.config.overrides || {})[id]; if (o && o.image) put(o);
    delete S.config.imgEdit[id]; afterBankChange(false); afterCfgChange(false); toast('The bank question now has this diagram size, these labels and this caption', 'success'); }
});
function pvOpen(id, tab){
  const q = pvQ(id); if (!q) return;
  if (pvDraft && pvDraft.id !== id && pvDirty()){ toast('Save or cancel the question you’re editing first', 'error'); const f = $('#preview .pv-editing .pv-panel:not([hidden]) [data-q]'); if (f) f.focus(); return; }
  wbpClose();
  const ov = (S.config.overrides || {})[id], src = ov ? Object.assign({}, ov, {id}) : q;
  pvDraft = {id, q:clone(src), orig:JSON.stringify(src), override:!!ov, tab:tab || S.ui.pvTab || 'basics', boxes:0}; renderPreview();
  const f = $('#preview .pv-editing .pv-panel:not([hidden]) [data-q]:not([disabled])');
  if (f){ f.focus({preventScroll:true}); if (f.setSelectionRange && f.tagName === 'TEXTAREA') try { f.setSelectionRange(f.value.length, f.value.length); } catch {} }
  const el = $('#preview .pv-editing'); if (el) el.scrollIntoView({block:'nearest'});
}
const pvDirty = () => pvDraft && JSON.stringify(pvDraft.q) !== pvDraft.orig;
async function pvSave(force){
  if (!pvDraft) return; const q = pvQ(pvDraft.id); if (!q){ pvDraft = null; renderPreview(); return; }
  const nq = normalizeQuestion(clone(pvDraft.q));
  let errs = []; try { const inst = instantiate(nq, mulberry32(3), S.config); errs = inst.errors || []; } catch (e){ errs = [e.message]; }
  if (errs.length && !force){
    const box = $('#pv-errs'); if (box){ box.innerHTML = `<div class="err-box" role="alert"><b>Check this first:</b> ${esc(errs.slice(0, 3).join(' · '))} <button class="underline" data-act="pv-save-anyway">Save anyway</button></div>`; } return;
  }
  const where = await pvWhere(q);
  if (!where) return;
  const id = pvDraft.id, boxes = pvDraft.boxes && ['boxEdit'].concat(WB_MAPS).some(mk => (S.config[mk] || {})[id]); pvDraft = null;
  if (boxes) ['boxEdit'].concat(WB_MAPS).forEach(mk => { if (S.config[mk]) delete S.config[mk][id]; }); // the work space set here replaces boxes changed on the paper
  if (where === 'test'){ S.config.overrides = S.config.overrides || {}; const o = clone(nq); delete o.id; S.config.overrides[id] = o; afterCfgChange(false); }
  else { replaceQ(q, nq); if (S.config.overrides) delete S.config.overrides[id]; afterBankChange(false); regen(); renderToolbar(); renderPreview(); saveSoon(); }
  const el = $(`#preview .q[data-qid="${CSS.escape(id)}"]`); if (el) el.focus();
  toast(where === 'test' ? 'Saved for this test only. The master question is unchanged.' : 'Master question updated in your bank', 'success');
}
function replaceQ(q, nq){ Object.keys(q).forEach(k => { delete q[k]; }); Object.assign(q, nq); }
// Ask where an edit goes: this test only, or the master question in the bank
async function pvWhere(q){
  const remembered = S.meta.pvSaveTo;
  if (remembered === 'test' || remembered === 'master') return remembered;
  const others = S.history.filter(e => (e.ids || []).includes(q.id)).length;
  const r = await modal({title:'Where should this change go?', body:`<div class="grid gap-2">
      <button class="boxrow gv-opt" data-v="test"><b>Just this test</b><span class="help">Every version and level of “${esc(S.config.title || 'this test')}” uses the edit. The master question in your bank stays the same for future tests.</span></button>
      <button class="boxrow gv-opt" data-v="master"><b>Update the master question</b><span class="help">Changes “${esc(q.title)}” in your question bank, so tests you make from now on use it too.${others ? ` Tests already in your library (${others}) keep their own copy.` : ''}</span></button></div>
      <label class="tog mt-3"><input type="checkbox" id="pvw-remember"><span>Remember my choice <span class="help">(change it any time in Settings)</span></span></label>`,
    onOpen:root => { $$('.gv-opt', root).forEach(b => b.onclick = () => { root.dataset.pick = b.dataset.v; $('.mbox [data-mi="1"]', root).click(); }); },
    actions:[{label:'Back to editing', value:null}, {label:'Just this test', kind:'primary', run:root => { const v = root.dataset.pick || 'test'; root.dataset.pick = ''; if ($('#pvw-remember', root).checked){ S.meta.pvSaveTo = v; saveSoon(); } return v; }}]});
  if (!r){ const f = $('#preview .pv-editing .pv-panel:not([hidden]) [data-q]'); if (f) f.focus(); }
  return r;
}
async function pvCancel(){
  if (pvDirty() && !await confirmBox('Discard your changes?', 'The question goes back to how it was.', 'Discard', true)) return;
  const id = pvDraft && pvDraft.id; pvDraft = null; renderPreview(); const el = id && $(`#preview .q[data-qid="${CSS.escape(id)}"]`); if (el) el.focus();
}
document.addEventListener('keydown', e => {
  if (!pvDraft || !e.target.closest || !e.target.closest('.pv-form')) return;
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)){ e.preventDefault(); pvSave(false); }
  else if (e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); pvCancel(); }
}, true);
// Arrow keys move between the editor's tabs
document.addEventListener('keydown', e => {
  const t = e.target; if (!t.matches || !t.matches('.pv-tabs [role=tab]')) return;
  const tabs = $$('[role=tab]', t.parentElement), i = tabs.indexOf(t);
  const j = {ArrowRight:(i + 1) % tabs.length, ArrowLeft:(i - 1 + tabs.length) % tabs.length, Home:0, End:tabs.length - 1}[e.key]; if (j == null) return;
  e.preventDefault(); tabs[j].click(); tabs[j].focus();
});
// Double-click opens the editor on the part that was clicked: the work boxes, the picture, the answers, or the question
document.addEventListener('dblclick', e => {
  const q = e.target.closest && e.target.closest('#preview .pv-q'); if (!q || IE.ta || e.target.closest('.ie-box') || q.classList.contains('pv-editing') || e.target.closest('[contenteditable=true]') || e.target.closest('.wb-rs, .ws-rs, .wb-rw, .wb-tools, .wb-adds, .pv-qbar, .fig-rs, .fig-lin, .fig-addcap, figure.fig-ed svg text, .q-pts, .g-pts')) return;
  const t = e.target, tab = t.closest('.wbox, .wbox-grid, .workspace, .wspace, .salines') ? 'space' : t.closest('figure, .q-img') ? 'picture' : t.closest('ol.parts, ol.opts, .tf, .rank-items, .rank-boxes, .match, .wordbank, .lbl-ans') ? 'answer' : t.closest('.q-stem') ? 'basics' : '';
  pvOpen(q.dataset.qid, tab);
});
document.addEventListener('keydown', e => { const q = e.target; if (e.key === 'Enter' && q.classList && q.classList.contains('pv-q') && !q.classList.contains('pv-editing') && e.target === document.activeElement){ e.preventDefault(); pvOpen(q.dataset.qid); } });
Object.assign(ACT, {
  'pv-master':b => { const id = b.dataset.id, q = pvQ(id), o = (S.config.overrides || {})[id]; if (!q || !o) return; replaceQ(q, normalizeQuestion(Object.assign({}, o, {id}))); delete S.config.overrides[id]; afterBankChange(false); afterCfgChange(false); toast('Master question updated with this test’s edits', 'success'); },
  'wb-reset':b => { WB_MAPS.concat('boxEdit').forEach(mk => { if (S.config[mk]) delete S.config[mk][b.dataset.id]; }); afterCfgChange(false); toast('Work space back to the standard'); },
  'wb-add':b => { const w = wbWhere(b); if (!w) return; const list = wbList(w.id, w.k); list.push(mkBox('work', 'full', 'standard', 'inherit', 'Work')); wbStore(w.id, w.k, list); wbFocusLab(w.id, w.k + '.' + (list.length - 1)); wbSay('Box added. Type its title.'); },
  'wb-del':b => { const w = wbWhere(b); if (!w || w.j == null) return; const list = wbList(w.id, w.k); if (!list[w.j]) return; const before = clone(list), gone = list.splice(w.j, 1)[0]; wbShift(w.id, w.k, w.j); bkRemap(w.id, w.k, before, list, n => n < w.j ? n : n > w.j ? n - 1 : -1); wbStore(w.id, w.k, list);
    const next = wbBox(w.id, w.k + '.' + Math.min(w.j, list.length - 1)), add = $(`#preview .q[data-qid="${CSS.escape(w.id)}"] .wb-add[data-k="${CSS.escape(w.k)}"]`); const f = next ? $('.wb-x', next) : add; if (f) f.focus({preventScroll:true});
    toast(`Deleted the “${gone.label || 'untitled'}” box. Ctrl+Z undoes it.`); },
  'wbox-width':b => { const w = wbWhere(b); if (!w || w.j == null) return; const list = wbList(w.id, w.k); if (!list[w.j]) return; list[w.j].width = list[w.j].width === 'half' ? 'full' : 'half'; const bw = (S.config.boxWidth || {})[w.id]; if (bw){ delete bw[w.k + '.' + w.j]; if (!Object.keys(bw).length) delete S.config.boxWidth[w.id]; } wbStore(w.id, w.k, list); const nb = wbBox(w.id, w.k + '.' + w.j); const f = nb && $('.wb-tb[data-act="wbox-width"]', nb); if (f) f.focus({preventScroll:true}); },
  'pv-revert':async b => { const id = b.dataset.id; if (!(S.config.overrides || {})[id]) return; if (!await confirmBox('Undo this test’s edits?', 'The test goes back to using the master question from your bank.', 'Undo edits', true)) return; delete S.config.overrides[id]; afterCfgChange(false); toast('This test uses the master question again'); },
  'pv-save-pref':async () => { const cur = S.meta.pvSaveTo || 'ask'; const r = await modal({title:'Saving edits made on the test preview', body:`<div class="grid gap-2">${[['ask', 'Ask me each time'], ['test', 'Always just this test'], ['master', 'Always update the master question']].map(([v, l]) => `<label class="tog"><input type="radio" name="pvp" value="${v}"${cur === v ? ' checked' : ''}><span>${l}</span></label>`).join('')}</div>`, actions:[{label:'Cancel', value:null}, {label:'Save', kind:'primary', run:root => ($('[name=pvp]:checked', root) || {}).value}]}); if (!r) return; S.meta.pvSaveTo = r === 'ask' ? '' : r; saveSoon(); toast('Saved', 'success'); },
  'pv-edit':b => pvOpen(b.dataset.id),
  'pv-tab':b => { if (!pvDraft) return; pvDraft.tab = b.dataset.t; S.ui.pvTab = b.dataset.t; saveSoon(); const f = b.closest('.pv-form'); $$('[role=tab]', f).forEach(t => { const on = t === b; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; }); $$('.pv-panel', f).forEach(p => { p.hidden = p.id !== 'pvp-' + b.dataset.t; }); },
  'pv-save':() => pvSave(false), 'pv-save-anyway':() => pvSave(true), 'pv-cancel':() => pvCancel(),
  'pv-open':async b => { const id = b.dataset.id; if (pvDirty() && !await confirmBox('Leave without saving?', 'Your changes to this question on the test are not saved yet.', 'Leave', true)) return; pvDraft = null; setWs('bank'); ACT['go-q']({dataset:{id}}); },
  'pv-remove':b => { const id = selIdOf(b.dataset.id), q = pvQ(id); S.config.selected = (S.config.selected || []).filter(x => x !== id); afterCfgChange(true); toast(`Took “${q ? q.title : 'the question'}” off this test. It’s still in your bank; add it again from the Questions tab.`); },
  'pv-swap':b => swapDialog(selIdOf(b.dataset.id)),
});

/* ---------- Swap: the teacher picks the question that takes this one's place ---------- */
const SWAP = {q:'', all:false, kind:'same', heat:''};
function swapCands(q){
  const sel = new Set(S.config.selected || []), t = String(SWAP.q || '').toLowerCase().trim();
  const onTest = new Set(S.bank.filter(x => sel.has(x.id) && x.id !== q.id).map(twRoot)); onTest.delete(twRoot(q)); // a tweak of another question on the test would repeat its scenario
  return S.bank.filter(x => x.id !== q.id && !sel.has(x.id) && !x.retired && !(q.family && x.family === q.family) && !onTest.has(twRoot(x))
      && (SWAP.all || (x.topic || 'General') === (q.topic || 'General'))
      && (SWAP.kind !== 'same' || x.type === q.type)
      && (!SWAP.heat || (heatOf(x) || 'medium') === SWAP.heat)
      && (!t || [x.title, x.stem, x.topic, x.standards].join(' ').toLowerCase().includes(t)))
    .map(x => ({x, fit:typeof perFit === 'function' ? perFit(q, x) : {ok:true, diffs:[]}}))
    .sort((a, b) => a.fit.diffs.length - b.fit.diffs.length || String(a.x.title).localeCompare(String(b.x.title))).slice(0, 150);
}
// Only the same kind matches nothing (often with a heat picked): show every kind rather than an empty list
function swapCandsWide(q){
  let L = swapCands(q); if (L.length || SWAP.kind !== 'same') return {L, wide:false};
  SWAP.kind = 'any'; L = swapCands(q); SWAP.kind = 'same'; return {L, wide:L.length > 0};
}
function swapListHTML(q){
  const {L, wide} = swapCandsWide(q);
  if (!L.length) return `<p class="help m-0">No questions match. Try every unit or a different search.</p>`;
  const snip = x => esc(stripRich(String(x.stem || '').replace(/<br\s*\/?>/gi, ' ')).replace(/\{=?[^}]*\}/g, '…').replace(/\s+/g, ' ').slice(0, 150));
  return (wide ? `<p class="help m-0">No other ${esc((TYPE_LABEL[q.type] || q.type).toLowerCase())} questions match, so these are every kind.</p>` : '') + L.map(({x, fit}) => `<label class="per-opt"><input type="radio" name="sw-q" value="${esc(x.id)}"><span><b>${esc(x.title || 'Untitled')}</b><span class="help block">${esc(x.topic || 'General')} · ${esc((TYPE_LABEL[x.type] || x.type))} · ${questionPoints(x)} pts · ${LEVEL_LABEL[heatOf(x) || 'medium'] || ''}</span><span class="sw-snip">${snip(x)}</span>${fit.ok ? '<span class="per-ok">Matches: same points, parts and heat</span>' : `<span class="per-warn">${esc(fit.diffs.join(', '))}</span>`}</span></label>`).join('');
}
async function swapDialog(id){
  const q = pvQ(id); if (!q) return;
  SWAP.q = ''; SWAP.all = false; SWAP.kind = 'same'; SWAP.heat = '';
  const r = await modal({title:`Swap “${q.title}”`, wide:true, body:`<div class="grid gap-2">
      <p class="help m-0">Click a question to preview it, then choose Swap it in. The best matches (same points, parts and heat) are first.</p>
      <div class="flex gap-2 flex-wrap items-center"><input class="inp" id="sw-s" type="search" placeholder="Search questions" aria-label="Search questions" style="max-width:260px">
        <select class="inp" id="sw-u" style="width:auto" aria-label="Unit"><option value="">${esc(q.topic || 'General')} only</option><option value="all">Every unit</option></select>
        <select class="inp" id="sw-k" style="width:auto" aria-label="Kind"><option value="same">${esc(TYPE_LABEL[q.type] || q.type)} only</option><option value="any">Any kind</option></select>
        <select class="inp" id="sw-h" style="width:auto" aria-label="Heat"><option value="">Any heat</option>${['mild', 'medium', 'spicy'].map(h => `<option value="${h}">${LEVEL_LABEL[h]}</option>`).join('')}</select></div>
      <div class="per-list" id="sw-list">${swapListHTML(q)}</div></div>`,
    onOpen:root => { const pv = qpvAttach(root, $('#sw-list', root), {first:q.id, lead:x => x.id === q.id ? 'Now on the test:' : '', note:'', hint:'Click a question to preview it here.'});
      const re = () => { $('#sw-list', root).innerHTML = swapListHTML(q); const c = pv && pv.cur && pv.cur !== q.id && $(`input[name="sw-q"][value="${CSS.escape(pv.cur)}"]`, root); if (c) c.checked = true; if (pv) pv.refresh(); };
      $('#sw-s', root).addEventListener('input', e => { SWAP.q = e.target.value; re(); });
      $('#sw-u', root).addEventListener('change', e => { SWAP.all = e.target.value === 'all'; re(); });
      $('#sw-k', root).addEventListener('change', e => { SWAP.kind = e.target.value; re(); });
      $('#sw-h', root).addEventListener('change', e => { SWAP.heat = e.target.value; re(); }); },
    actions:[{label:'Cancel', value:null}, {label:'Surprise me', value:'random'}, {label:'Swap it in', kind:'primary', run:root => { const c = $('input[name="sw-q"]:checked', root); if (!c){ toast('Pick a question first', 'error'); return false; } return c.value; }}]});
  if (!r) return;
  let nid = r;
  if (r === 'random'){ const L = swapCandsWide(q).L; const top = L.filter(o => o.fit.ok); const pool = (top.length ? top : L); if (!pool.length){ toast('No questions match to pick from', 'error'); return; } nid = pool[Math.floor(Math.random() * pool.length)].x.id; }
  const n = S.bank.find(x => x.id === nid); if (!n) return;
  S.config.selected = (S.config.selected || []).map(x => x === id ? n.id : x);
  [S.config.assign, S.config.ptsQ].forEach(m => { if (m && m[id] != null){ m[n.id] = m[id]; delete m[id]; } });
  afterCfgChange(true); toast(`Swapped in “${n.title}”`, 'success');
}

/* ---------- Type right on the paper: click a question's text or a part's wording to change it in place ----------
   Numbers that change with each version are written {name}. Typing one, or putting the cursor in one, opens that
   variable's settings (the same ones as Numbers, under Randomized variables) beside the text. A new name is added
   as a number. "+ New question here" between questions starts a question right where it will print. */
const IE = {id:'', path:'', q:null, orig:'', el:null, ta:null, pop:null, popVar:'', isNew:false, saving:false};
const ieLetter = i => String.fromCharCode(97 + i);
function ieSrc(id){ const ov = (S.config.overrides || {})[id]; return ov ? Object.assign({}, ov, {id}) : pvQ(id); }
function iePartIndex(q, label0){ return (q.parts || []).findIndex((p, i) => String(p.label || ieLetter(i)).trim() === label0); }
function ieDecorate(wrap){
  if (!wrap || pvDraft || S.ui.view !== 'exam') return;
  $$('.pv-q', wrap).forEach(qel => {
    const id = qel.dataset.qid, q = pvQ(id); if (!q || qel.closest('.sec-cols')) return;
    const stem = $(':scope > .q-body > .q-stem', qel); if (stem && q.type !== 'fill-blank'){ stem.classList.add('ie-t'); stem.dataset.ie = 'stem'; stem.title = 'Click to change the wording'; }
    if (q.type === 'numerical') $$(':scope > .q-body ol.parts > li[data-p] > .pp', qel).forEach(pp => { pp.classList.add('ie-t'); pp.dataset.ie = 'part:' + pp.parentElement.dataset.p; pp.title = 'Click to change this part'; });
    if (!$(':scope > .ie-add', qel)) qel.insertAdjacentHTML('beforeend', `<button type="button" class="ie-add" data-act="ie-add" data-id="${esc(id)}" title="Start a new question right after this one">+ New question here</button>`);
  });
  ieReattach(wrap);
}
function ieOpen(t){
  if (IE.ta) return;
  const qel = t.closest('.pv-q'), id = qel && qel.dataset.qid, src = id && ieSrc(id); if (!src) return;
  const q = clone(src); let path = 'stem', text = q.stem || '', pi = -1;
  if (t.dataset.ie.startsWith('part:')){ pi = iePartIndex(q, t.dataset.ie.slice(5)); if (pi < 0) return; path = 'parts.' + pi; text = q.parts[pi].prompt || ''; }
  Object.assign(IE, {id, path, q, orig:JSON.stringify(src), el:t, popVar:'', isNew:IE.isNew && IE.id === id});
  ieBuild(t, pi, text, null);
}
// The page redraws now and then (a font or picture finishing loading): put the open text box back where it was, with what was typed
function ieReattach(wrap){
  if (!IE.ta || IE.ta.isConnected) return;
  const qel = $(`.pv-q[data-qid="${CSS.escape(IE.id)}"]`, wrap); let t = null, pi = -1;
  if (qel){ if (IE.path === 'stem') t = $('.ie-t[data-ie="stem"]', qel); else { pi = +IE.path.split('.')[1]; const lab = String(IE.q.parts[pi].label || ieLetter(pi)).trim(), src = ieSrc(IE.id), lab0 = src && src.parts && src.parts[pi] ? String(src.parts[pi].label || ieLetter(pi)).trim() : lab; t = $(`.ie-t[data-ie="part:${CSS.escape(lab0)}"]`, qel); } }
  const had = document.activeElement === IE.ta || !document.activeElement || document.activeElement === document.body, sel = [IE.ta.selectionStart, IE.ta.selectionEnd], pv = IE.popVar;
  if (!t){ iePopClose(); Object.assign(IE, {id:'', path:'', q:null, orig:'', el:null, ta:null, box:null, isNew:false}); return; }
  ieBuild(t, pi, IE.path === 'stem' ? IE.q.stem || '' : IE.q.parts[pi].prompt || '', had ? sel : false);
  if (pv){ iePopClose(); iePop(pv); }
}
function ieBuild(t, pi, text, sel){
  const q = IE.q; IE.el = t;
  const box = document.createElement('div'); box.className = 'ie-box'; box.dataset.ieBox = '1';
  const p = pi >= 0 ? q.parts[pi] : null;
  box.innerHTML = `<textarea class="ie-ta" rows="2" spellcheck="true" aria-label="${pi >= 0 ? 'Part wording' : 'Question wording'}" placeholder="${pi >= 0 ? 'What should students find? For example: What is its final speed?' : 'Type the question. Type {name} for a number that changes with each version, like {m} kg.'}">${esc(text)}</textarea>`
    + (p && p.kind !== 'short' && p.kind !== 'choice' ? `<div class="ie-ans"><label><span>Answer =</span><input class="inp mono" data-ie-f="expr" value="${esc(p.expr || '')}" placeholder="formula, e.g. m*a" spellcheck="false"></label><label><span>Unit</span><input class="inp" data-ie-f="units" value="${esc(p.units || '')}" placeholder="m/s"></label><label><span>Decimals</span><input class="inp" type="number" min="0" max="8" data-ie-f="decimals" value="${esc(p.decimals ?? '')}"></label></div>` : '')
    + `<div class="ie-bar"><button type="button" class="btn primary sm" data-ie-do="save">Done</button><button type="button" class="btn sm" data-ie-do="cancel">Cancel</button><span class="help">Type {name} for a changing number · Ctrl+Enter saves · Esc cancels</span><span class="ie-msg" role="status"></span></div>`;
  t.hidden = true; t.after(box); IE.box = box; IE.ta = $('.ie-ta', box);
  const ta = IE.ta; ieGrow(); if (sel !== false){ ta.focus({preventScroll:true}); try { const at = sel || [ta.value.length, ta.value.length]; ta.setSelectionRange(at[0], at[1]); } catch {} }
  ta.addEventListener('input', () => { setPath(IE.q, IE.path === 'stem' ? 'stem' : IE.path + '.prompt', ta.value); ieGrow(); ieVarAtCaret(true); });
  ['click', 'keyup'].forEach(ev => ta.addEventListener(ev, e => { if (ev === 'keyup' && /^(Shift|Control|Meta|Alt)$/.test(e.key)) return; ieVarAtCaret(false); }));
  $$('[data-ie-f]', box).forEach(inp => inp.addEventListener('input', () => { const f = inp.dataset.ieF, v = inp.value; IE.q.parts[pi][f] = f === 'decimals' ? (v === '' ? '' : +v) : v; ieMissingFrom(f === 'expr' ? v : ''); }));
  box.addEventListener('keydown', ieKeys);
}
function ieGrow(){ const ta = IE.ta; if (!ta) return; ta.style.height = 'auto'; ta.style.height = Math.max(ta.scrollHeight + 2, 44) + 'px'; }
function ieKeys(e){
  if (e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); if (IE.pop && e.target.closest('.ie-pop')){ iePopClose(); IE.ta.focus(); } else ieClose(false); }
  else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)){ e.preventDefault(); ieClose(true); }
}
// The {name} the cursor is in or just after; a new name becomes a number variable
function ieVarAtCaret(typed){
  const ta = IE.ta; if (!ta) return; const s = ta.value, c = ta.selectionStart;
  let name = ''; const re = /\{([A-Za-z_][A-Za-z0-9_]*)\}/g; let m;
  while ((m = re.exec(s))) if (c > m.index && c <= m.index + m[0].length){ name = m[1]; break; }
  if (!name){ if (IE.pop && !typed && !IE.popPin) iePopClose(); return; }
  const q = IE.q; q.vars = q.vars || [];
  if (!q.vars.some(v => v && v.name === name)){ if (!typed) return; q.vars.push({name, min:1, max:10, step:1, decimals:'', unit:''}); ieSay(`Added the number ${name}. Set its range.`); var fresh = true; }
  if (IE.pop && IE.popVar === name) return;
  iePop(name); IE.popPin = !!fresh; // a new number's settings stay open while you keep typing
}
function ieMissingFrom(expr){ // names used in an answer formula that aren't variables yet: say so, don't add them (they may be answers like ans_a)
  if (!expr) return; const miss = typeof missingVars === 'function' ? missingVars(IE.q) : []; ieSay(miss.length ? `Not defined yet: ${miss.join(', ')}` : '');
}
function ieSay(t){ const m = IE.box && $('.ie-msg', IE.box); if (m) m.textContent = t || ''; }
function iePop(name){
  iePopClose(); const q = IE.q, i = q.vars.findIndex(v => v && v.name === name), v = q.vars[i]; if (!v) return;
  const word = v.kind === 'word', pop = document.createElement('div'); pop.className = 'ie-pop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', `Settings for ${name}`);
  let now = ''; try { const it = wbInst(IE.id); const hit = it && (it.vars || []).find(x => x.name === name); if (hit) now = hit.word != null ? hit.word : fmtNum(hit.value) + (hit.unit ? ' ' + hit.unit : ''); } catch {}
  const NI = (f, l, a = '') => `<label><span>${l}</span><input class="inp${f === 'name' ? ' mono' : ''}" data-ie-v="${f}" value="${esc(v[f] ?? '')}" ${a}></label>`;
  pop.innerHTML = `<div class="ie-pop-h"><b>{${esc(name)}}</b><span class="help">${word ? 'A word picked for each version' : 'A number that changes with each version'}${now ? ` · this version: ${esc(now)}` : ''}</span></div>`
    + (word ? `<div class="ie-pop-g ie-w">${NI('words', 'Words, separated by |', 'placeholder="larger | smaller"')}</div>`
      : `<div class="ie-pop-g">${NI('min', 'Min', 'type="number" step="any"')}${NI('max', 'Max', 'type="number" step="any"')}${NI('step', 'Step', 'type="number" step="any"')}${NI('decimals', 'Decimals', 'type="number" min="0" max="8"')}${NI('unit', 'Unit', 'placeholder="kg"')}</div>`)
    + `<div class="ie-pop-f"><button type="button" class="btn sm ghost" data-ie-do="${word ? 'num' : 'word'}">${word ? 'Make it a number' : 'Make it a word list'}</button><button type="button" class="btn sm ghost" data-ie-do="delvar">Remove</button><button type="button" class="btn sm" data-ie-do="popdone">Done</button></div>`;
  document.body.appendChild(pop); IE.pop = pop; IE.popVar = name; iePopPlace();
  $$('[data-ie-v]', pop).forEach(inp => inp.addEventListener('input', () => { const f = inp.dataset.ieV, val = inp.value; v[f] = ['min', 'max', 'step', 'decimals'].includes(f) ? (val === '' ? '' : +val) : val; }));
  pop.addEventListener('keydown', ieKeys);
}
function iePopPlace(){ const p = IE.pop, ta = IE.ta; if (!p || !ta) return; const r = (IE.box || ta).getBoundingClientRect(), w = Math.min(420, window.innerWidth - 16);
  p.style.width = w + 'px'; p.style.left = Math.max(8, Math.min(r.left, window.innerWidth - w - 8)) + 'px';
  const below = r.bottom + 6, h = p.offsetHeight; p.style.top = (below + h > window.innerHeight - 8 ? Math.max(8, r.top - h - 6) : below) + 'px'; }
function iePopClose(){ if (IE.pop){ IE.pop.remove(); IE.pop = null; IE.popVar = ''; IE.popPin = false; } }
window.addEventListener('scroll', () => iePopPlace(), true); window.addEventListener('resize', () => iePopPlace());
async function ieClose(save){
  if (!IE.ta || IE.saving) return; iePopClose();
  const id = IE.id, changed = JSON.stringify(IE.q) !== IE.orig, nq = changed && save ? normalizeQuestion(clone(IE.q)) : null, wasNew = IE.isNew;
  const done = () => { Object.assign(IE, {id:'', path:'', q:null, orig:'', el:null, ta:null, box:null, isNew:false, saving:false}); };
  if (!nq){ if (wasNew && !save && !String((pvQ(id) || {}).stem || '').trim()) ieDropNew(id); done(); renderPreview(); return; }
  const q = pvQ(id); if (!q){ done(); renderPreview(); return; }
  IE.saving = true;
  const where = wasNew ? 'master' : await pvWhere(q);
  if (!where){ IE.saving = false; IE.ta && IE.ta.focus(); return; }
  if (where === 'test'){ S.config.overrides = S.config.overrides || {}; const o = clone(nq); delete o.id; S.config.overrides[id] = o; }
  else { nq.id = id; replaceQ(q, nq); if (S.config.overrides) delete S.config.overrides[id]; afterBankChange(false); }
  done(); regen(); saveSoon(); renderToolbar(); renderPreview();
  let errs = []; try { errs = instantiate(normalizeQuestion(clone(ieSrc(id))), mulberry32(3), S.config).errors || []; } catch (e){ errs = [e.message]; }
  toast(errs.length ? `Saved. Check this: ${errs[0]}` : where === 'test' ? 'Saved for this test only' : wasNew ? 'Question saved to your bank and this test' : 'Master question updated', errs.length ? 'error' : 'success');
}
function ieDropNew(id){ S.bank = S.bank.filter(x => x.id !== id); S.config.selected = (S.config.selected || []).filter(x => x !== id); if (S.config.assign) delete S.config.assign[id]; S.dirty = true; regen(); saveSoon(); renderToolbar(); }
// A click outside the box and the variable settings saves; a click on another bit of text opens that one next
document.addEventListener('mousedown', e => {
  if (!IE.ta) return; const t = e.target;
  if (t.closest && (t.closest('.ie-box') || t.closest('.ie-pop') || t.closest('.mbox') || t.closest('.mback'))) return;
  ieClose(true);
}, true);
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-ie-do]');
  if (b){ e.preventDefault(); const k = b.dataset.ieDo;
    if (k === 'save') ieClose(true); else if (k === 'cancel') ieClose(false);
    else if (k === 'popdone'){ iePopClose(); IE.ta && IE.ta.focus(); }
    else if (k === 'delvar' && IE.popVar){ IE.q.vars = IE.q.vars.filter(v => v.name !== IE.popVar); ieSay(`Removed ${IE.popVar}. Take {${IE.popVar}} out of the text too.`); iePopClose(); IE.ta && IE.ta.focus(); }
    else if ((k === 'word' || k === 'num') && IE.popVar){ const v = IE.q.vars.find(x => x.name === IE.popVar); if (v){ if (k === 'word'){ v.kind = 'word'; v.words = v.words || ''; } else { delete v.kind; v.min = v.min ?? 1; v.max = v.max ?? 10; v.step = v.step ?? 1; } const n = IE.popVar; iePop(n); } }
    return; }
  const t = e.target.closest && e.target.closest('#preview .ie-t');
  if (t && !IE.ta && !pvDraft && !e.target.closest('a,button,input,[contenteditable=true],.q-pts,.g-pts,.pp-pts,.wb-rs,.ws-rs,.fig-rs')) ieOpen(t);
});
Object.assign(ACT, {
  'ie-add':b => {
    if (IE.ta) return; const after = selIdOf(b.dataset.id), near = pvQ(b.dataset.id) || {};
    const q = normalizeQuestion({type:'numerical', title:'New question', topic:near.topic || 'General', points:4, stem:'', vars:[]});
    q.parts = [{label:'a', prompt:'', expr:'', tol:2, tolType:'%', units:'', decimals:2, roundMode:'dec', points:''}];
    S.bank.unshift(q); const sel = S.config.selected = (S.config.selected || []).slice(), at = sel.indexOf(after); sel.splice(at < 0 ? sel.length : at + 1, 0, q.id);
    const asg = (S.config.assign || {})[after]; if (asg){ S.config.assign[q.id] = asg; }
    S.dirty = true; regen(); saveSoon(); renderToolbar(); renderPreview();
    IE.isNew = true; IE.id = q.id;
    const st = $(`#preview .pv-q[data-qid="${CSS.escape(q.id)}"] .ie-t[data-ie="stem"]`);
    if (st){ st.scrollIntoView({block:'center'}); ieOpen(st); } else { IE.isNew = false; toast(S.config.manualOrder ? 'Question added' : 'Question added. Turn on Keep my order to place it exactly.', 'success'); }
  }
});
/* ---------- A box's points, typed right where they show on the box ---------- */
function bpDecorate(wrap){
  if (!wrap || !(S.ui.view === 'exam' || (S.ui.view === 'rubric' && S.config.keyStyle !== 'table'))) return;
  $$('.pv-q .wbox[data-bk]', wrap).forEach(box => {
    const lab = $(':scope > .g-lab', box); if (!lab) return; const p = $('.g-pts', lab);
    if (p){ p.classList.add('bp-edit'); p.tabIndex = 0; p.setAttribute('role', 'button'); p.title = 'Click to change this box’s points'; }
    else if (!$('.bp-add', lab)) lab.insertAdjacentHTML('beforeend', ' <button type="button" class="bp-add" title="Give this box points">+ pts</button>');
  });
  if (BP.inp && !BP.inp.isConnected){ const box = wbBox(BP.id, BP.bk), t = box && $('.bp-edit, .bp-add', box); const v = BP.inp.value; BP.inp = null; if (t) bpOpen(t, v); } // the page redrew while typing: keep the box open
}
const BP = {inp:null, id:'', bk:''};
function bpOpen(el, typed){
  const w = wbWhere(el); if (!w || w.j == null) return; const list = wbList(w.id, w.k), b = list[w.j]; if (!b) return;
  const inp = document.createElement('input'); inp.type = 'number'; inp.min = '0'; inp.step = 'any'; inp.inputMode = 'decimal'; inp.className = 'bp-in'; inp.value = b.pts != null && b.pts !== '' ? b.pts : ''; inp.placeholder = 'pts'; inp.setAttribute('aria-label', `Points for the ${b.label || ''} box`);
  if (typed != null) inp.value = typed;
  el.replaceWith(inp); inp.focus(); if (typed == null) inp.select(); Object.assign(BP, {inp, id:w.id, bk:w.k + '.' + w.j});
  let done = false;
  const finish = save => { if (done || !inp.isConnected) return; done = true; BP.inp = null;
    if (save){ const v = ptpRead(inp); if (v === null){ toast('Type a number of points, 0 or more', 'error'); renderPreview(); return; }
      const l2 = wbList(w.id, w.k), b2 = l2[w.j]; if (b2){ if (v === '' || v === 0) delete b2.pts; else b2.pts = v; wbStore(w.id, w.k, l2); pkTrayRefresh(); wbSay(v === '' || v === 0 ? 'Box points cleared' : `Box worth ${fmtNum(v)} points`); return; } }
    renderPreview(); };
  inp.addEventListener('keydown', e => { if (e.key === 'Enter'){ e.preventDefault(); finish(true); } else if (e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); finish(false); } });
  inp.addEventListener('blur', () => finish(true));
}
document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('#preview .bp-edit, #preview .bp-add'); if (!t) return; e.preventDefault(); e.stopPropagation(); bpOpen(t); }, true);
document.addEventListener('keydown', e => { const t = e.target; if ((e.key === 'Enter' || e.key === ' ') && t.classList && t.classList.contains('bp-edit')){ e.preventDefault(); bpOpen(t); } });

/* ---------- The answer key in each box, typed right on the filled-in key or rubric ----------
   Click a box (or its "✎ Key" button) to type what the key writes in it and what earns its points. It is saved like other
   edits on the preview: for this test (S.config.boxKey[id]) or in the master question (q.boxKey), as the teacher chooses. */
const BKP = {at:null, el:null};
const bkFilled = () => (S.ui.view === 'key' || S.ui.view === 'rubric') && S.config.keyStyle !== 'table';
function bkDecorate(wrap){
  if (!wrap || !bkFilled()) return;
  $$('.pv-q:not(.pv-editing) .wbox[data-bk]', wrap).forEach(box => {
    if (box.querySelector(':scope > .bk-tb')) return;
    const at = bkAt(box), mine = at && bkMine(at); const lab = (($('.g-txt', box) || {}).textContent || 'work').trim();
    box.insertAdjacentHTML('beforeend', `<button type="button" class="bk-tb${mine ? ' bk-mine' : ''}" data-act="bk-open" aria-haspopup="dialog" title="Type what the key writes in this box${mine ? ' (you typed it)' : ''}" aria-label="Answer key for the ${esc(lab)} box">✎ Key</button>`);
  });
  if (BKP.at){ const b = bkBox(BKP.at); if (b) b.classList.add('bk-on'); bkPlace(); }
}
// Where a box's key text lives: its question, printed set and box, and its saved set and slot
function bkAt(box){
  const q = box.closest('.q[data-qid]'), m = /^(q|p\d+)\.(\d+)$/.exec(box.dataset.bk || ''); if (!q || !m) return null;
  const id = q.dataset.qid, it = wbInst(id); if (!it) return null;
  const list = boxListAt(it, m[1]), j = +m[2], b = list[j]; if (!b) return null;
  return {id, bk:box.dataset.bk, rs:m[1], j, b, set:boxSetName(it, m[1]), slot:boxSlotNames(list)[j]};
}
const bkBox = at => $(`#preview .q[data-qid="${CSS.escape(at.id)}"] .wbox[data-bk="${CSS.escape(at.bk)}"]`);
const bkTestE = at => (((S.config.boxKey || {})[at.id] || {})[at.set] || {})[at.slot] || null;
function bkMasterQ(id){ const ov = (S.config.overrides || {})[id]; return ov ? ov : pvQ(id); }
const bkMasterE = at => { const q = bkMasterQ(at.id); return q && (((q.boxKey || {})[at.set] || {})[at.slot]) || null; };
const bkMine = at => { const e = bkTestE(at) || bkMasterE(at); return !!(e && (e.t || e.r || e.none)); };
function bkpHTML(){
  const at = BKP.at, it = wbInst(at.id), test = bkTestE(at), master = bkMasterE(at), e = test && !test.a ? test : test && test.a ? {} : master || {};
  const pis = at.rs === 'q' ? (it && it.parts || []).map((p, i) => i) : [+at.rs.slice(1)];
  let auto = ''; try { auto = boxAutoHTML(it, boxRole(at.b), it.type === 'numerical' ? pis : []); } catch {}
  const v = curVer(), part = /^p\d+$/.test(at.rs) && it && it.parts && it.parts[+at.rs.slice(1)] && (it.allParts || it.parts).length > 1 ? ` (part ${it.parts[+at.rs.slice(1)].label})` : '';
  const where = S.meta.pvSaveTo === 'test' ? 'Saves for this test only.' : S.meta.pvSaveTo === 'master' ? 'Saves in the master question in your bank.' : 'When you save, you choose this test or the master question.';
  return `<div class="bkp-h"><b>Key: ${esc(at.b.label || BOX_KINDS[at.b.kind] || 'Box')}${esc(part)}</b><button type="button" class="wbp-x" data-act="bk-close" aria-label="Close">✕</button></div>
    <label class="grid gap-1"><span class="fld-l">Written on the key</span><textarea class="inp" id="bkp-t" spellcheck="true" placeholder="Leave empty to use the automatic answer below">${esc(e.t || '')}</textarea></label>
    <div class="bkp-auto" aria-label="Automatic answer"><span class="help">Automatic${v ? ` (version ${esc(v.letter)})` : ''}:</span> ${auto || '<i>Blank</i>'}</div>
    <label class="grid gap-1"><span class="fld-l">What earns the points <span class="help">(rubric)</span></span><input class="inp" id="bkp-r" value="${esc(e.r || '')}" placeholder="e.g. Both forces drawn and labeled"></label>
    <label class="tog"><input type="checkbox" id="bkp-none"${e.none ? ' checked' : ''}>Leave this box blank on the key</label>
    <p class="help m-0">Use <code>{var}</code> or <code>{=expr}</code> for each version’s numbers, like <code>v = {v0} + ({a})({t})</code>. ${where}</p>
    <div class="bkp-acts"><button type="button" class="btn primary sm" data-act="bk-save">Save</button><button type="button" class="btn sm" data-act="bk-auto"${bkMine(at) ? '' : ' disabled'}>Use automatic</button><button type="button" class="btn sm ghost" data-act="bk-close">Cancel</button><span class="help">Ctrl+Enter saves</span></div>`;
}
function bkPlace(){
  const el = BKP.el, box = BKP.at && bkBox(BKP.at); if (!el) return; if (!box){ bkClose(); return; }
  const r = box.getBoundingClientRect(), w = el.offsetWidth, hh = el.offsetHeight, vw = document.documentElement.clientWidth;
  let top = r.bottom + 6; if (top + hh > innerHeight - 8) top = Math.max(8, r.top - hh - 6); if (top + hh > innerHeight - 8) top = Math.max(8, innerHeight - 8 - hh);
  el.style.top = Math.round(top) + 'px'; el.style.left = Math.round(Math.max(8, Math.min(r.left, vw - w - 8))) + 'px';
}
function bkOpen(box){
  const at = bkAt(box); if (!at) return; bkClose(); wbpClose(); BKP.at = at;
  BKP.el = document.createElement('div'); BKP.el.className = 'bkp'; BKP.el.setAttribute('role', 'dialog'); BKP.el.setAttribute('aria-label', 'Answer key for this box');
  BKP.el.innerHTML = bkpHTML(); document.body.appendChild(BKP.el); box.classList.add('bk-on'); bkPlace();
  const t = $('#bkp-t', BKP.el); if (t){ t.focus({preventScroll:true}); t.setSelectionRange(t.value.length, t.value.length); }
}
function bkClose(back){
  const at = BKP.at; if (BKP.el){ BKP.el.remove(); BKP.el = null; } BKP.at = null;
  $$('#preview .wbox.bk-on').forEach(x => x.classList.remove('bk-on'));
  if (back && at){ const b = bkBox(at), t = b && $('.bk-tb', b); if (t) t.focus({preventScroll:true}); }
}
const bkTidy = (m, id, set) => { if (!m || !m[id]) return; if (m[id][set] && !Object.keys(m[id][set]).length) delete m[id][set]; if (!Object.keys(m[id]).length) delete m[id]; };
// Save one box's key text: e = {t, r, none} (all empty: back to the automatic answer)
async function bkSave(at, e){
  const q = pvQ(at.id); if (!q) return;
  const empty = !e.t && !e.r && !e.none, entry = {}; if (e.t) entry.t = e.t; if (e.r) entry.r = e.r; if (e.none) entry.none = true;
  const where = await pvWhere(q); if (!where) return false;
  if (where === 'test'){
    const m = S.config.boxKey = isObj(S.config.boxKey) ? S.config.boxKey : {}; m[at.id] = isObj(m[at.id]) ? m[at.id] : {}; m[at.id][at.set] = isObj(m[at.id][at.set]) ? m[at.id][at.set] : {};
    if (!empty) m[at.id][at.set][at.slot] = entry; else if (bkMasterE(at)) m[at.id][at.set][at.slot] = {a:true}; else delete m[at.id][at.set][at.slot]; // {a:true}: this test uses the automatic answer, whatever the master says
    bkTidy(m, at.id, at.set); if (!Object.keys(m).length) delete S.config.boxKey;
    afterCfgChange(false);
  } else {
    const put = o => { const bk = isObj(o.boxKey) ? clone(o.boxKey) : {}; bk[at.set] = isObj(bk[at.set]) ? bk[at.set] : {}; if (empty) delete bk[at.set][at.slot]; else bk[at.set][at.slot] = entry; const c = boxKeyClean(bk); if (c) o.boxKey = c; else delete o.boxKey; };
    put(q); const ov = (S.config.overrides || {})[at.id]; if (ov) put(ov);
    const m = S.config.boxKey; if (m && m[at.id] && m[at.id][at.set]){ delete m[at.id][at.set][at.slot]; bkTidy(m, at.id, at.set); if (!Object.keys(m).length) delete S.config.boxKey; } // the master's text shows on this test too
    afterBankChange(false); regen(); renderToolbar(); renderPreview(); saveSoon();
  }
  toast(empty ? 'This box uses the automatic answer' : where === 'test' ? 'Key saved for this test only' : 'Key saved in the master question', 'success');
  return true;
}
async function bkSaveFromPop(auto){
  const at = BKP.at, el = BKP.el; if (!at || !el) return;
  const e = auto ? {} : {t:$('#bkp-t', el).value.trim().slice(0, 2000), r:$('#bkp-r', el).value.trim().slice(0, 2000), none:$('#bkp-none', el).checked};
  el.style.display = 'none'; // out of the way of the "Where should this change go?" dialog
  let ok; try { ok = await bkSave(at, e); } finally { if (BKP.el === el) el.style.display = ''; }
  if (ok === false){ if (BKP.el === el){ bkPlace(); const t = $('#bkp-t', el); if (t) t.focus({preventScroll:true}); } return; }
  bkClose(); const b = bkBox(at), t = b && $('.bk-tb', b); if (t) t.focus({preventScroll:true});
}
// After boxes are deleted, moved, copied or change kind on the preview, this test's key text follows its box
function bkRemap(id, k, before, after, f){
  const m = S.config.boxKey && S.config.boxKey[id]; if (!m) return; const it = wbInst(id); if (!it) return;
  const set = boxSetName(it, k), cur = m[set]; if (!cur) return;
  const ob = boxSlotNames(before), na = boxSlotNames(after), out = {};
  Object.keys(cur).forEach(slot => { const n = ob.indexOf(slot); if (n < 0){ out[slot] = cur[slot]; return; } const t = f(n); if (t >= 0 && na[t]) out[na[t]] = cur[slot]; });
  if (Object.keys(out).length) m[set] = out; else delete m[set]; if (!Object.keys(m).length) delete S.config.boxKey[id];
}
Object.assign(ACT, {
  'bk-open':b => { const box = b.closest('.wbox[data-bk]'); if (!box) return; if (BKP.at && BKP.at.bk === box.dataset.bk && BKP.at.id === (box.closest('.q[data-qid]') || {}).dataset.qid){ bkClose(true); return; } bkOpen(box); },
  'bk-close':() => bkClose(true),
  'bk-save':() => bkSaveFromPop(false),
  'bk-auto':() => bkSaveFromPop(true),
});
// Click anywhere in a box on the filled-in key to type its answer
document.addEventListener('click', e => {
  if (!bkFilled() || !e.target.closest) return;
  const box = e.target.closest('#preview .pv-q:not(.pv-editing) .wbox[data-bk]'); if (!box || e.target.closest('button, input, textarea, a, [contenteditable="true"], .bp-in')) return;
  e.preventDefault(); bkOpen(box);
});
document.addEventListener('keydown', e => {
  if (!BKP.el || !BKP.el.contains(e.target)) return;
  if (e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); bkClose(true); }
  else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)){ e.preventDefault(); bkSaveFromPop(false); }
}, true);
document.addEventListener('pointerdown', e => { if (BKP.el && !BKP.el.contains(e.target) && !(e.target.closest && (e.target.closest('#preview .wbox.bk-on') || e.target.closest('#modal-root')))) bkClose(); }, true);
document.addEventListener('scroll', e => { if (BKP.el && !BKP.el.contains(e.target)) bkPlace(); }, true);
