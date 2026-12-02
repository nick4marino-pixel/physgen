/* ---------- Edit questions right on the test preview ---------- */
let pvDraft = null; // {id, q, orig, override, tab, boxes} while a question is open for editing on the preview
const pvQ = id => S.bank.find(q => q.id === id);
function pvBarHTML(id){
  const q = pvQ(id); if (!q) return '';
  const ov = !!(S.config.overrides || {})[id], boxes = ['boxEdit'].concat(WB_MAPS).some(mk => (S.config[mk] || {})[id]), e = esc(id);
  const more = [
    ['pv-swap', '⇄ Swap', 'Use another question of the same type and topic'],
    ['pv-remove', '✕ Remove from this test', 'It stays in your bank'],
    ov && ['pv-master', 'Update the master question', 'Copy this test’s edits into the question in your bank'],
    ov && ['pv-revert', 'Undo this test’s edits', 'Use the master question again'],
    boxes && ['wb-reset', '↺ Standard work boxes', 'Put this question’s work boxes back the way they were']
  ].filter(Boolean);
  return `<div class="pv-qbar" role="toolbar" aria-label="Question tools">${ov ? `<span class="pv-tag" title="This test uses its own edited copy. The master question in your bank is unchanged.">Edited for this test</span>` : ''}<button class="pv-b" data-act="pv-edit" data-id="${e}" title="Edit everything about this question right here (or double-click it)">✎ Edit</button>${rrCan(q) ? `<button class="pv-b" data-act="rr-q" data-id="${e}" title="Roll new values for this question on this version">↻ New numbers</button>` : ''}<button class="pv-b pk-grip pv-drag" data-pk-drag="test" data-id="${e}" title="Drag to move it on the test" aria-label="Move this question (drag)">⠿ Move</button><details class="menu menu-r pv-more"><summary class="pv-b" aria-haspopup="menu" aria-label="More for this question" title="Swap, remove${ov ? ', update the master' : ''} and more">⋯ More</summary><div class="menu-pop" role="menu">${more.map(([a, l, h]) => `<button role="menuitem" data-act="${a}" data-id="${e}"><b>${esc(l)}</b><span class="help">${esc(h)}</span></button>`).join('')}</div></details></div>`;
}
/* The editor on the preview is the full question editor, card for card, shown as tabs above a live copy of the question */
const PV_TABS = [['basics', 'Question', /^Edit question/], ['answer', 'Answer', /^(Answer parts|Options|Short answer|Labels|Answer$|Items to rank|Pairs|Blanks)/], ['vars', 'Numbers', /^Randomized variables/], ['picture', 'Picture', /^Image or diagram/], ['lab', 'Lab data', /^Lab data/], ['space', 'Work space', /^Work space/], ['rubric', 'Key and rubric', /^Worked rubric/]];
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
  if (sec && sec.boxes && BOX_PRESETS[sec.boxes]) cfg = Object.assign({}, cfg, {boxes:BOX_PRESETS[sec.boxes].list()});
  if (d.boxes && ['boxEdit'].concat(WB_MAPS).some(mk => (cfg[mk] || {})[d.id])){ cfg = Object.assign({}, cfg); ['boxEdit'].concat(WB_MAPS).forEach(mk => { cfg[mk] = Object.assign({}, cfg[mk]); delete cfg[mk][d.id]; }); }
  const rQ = +((S.config.rerolls || {})[letter + ':' + d.id]) || 0, seed = String(S.config.seed ?? '');
  const inst = instantiate(q, rQ ? rngFor(seed, letter, 'q', d.id, 'r', rQ) : rngFor(seed, letter, 'q', d.id), cfg, {modified:v && v.modified ? v.mod : false});
  inst.num = it ? it.num : 1;
  if (sec && sec.pts !== '' && sec.pts != null && +sec.pts > 0) inst.points = +sec.pts;
  return {inst, cfg};
}
function pvLiveHTML(){
  let r; try { r = pvLiveInst(); } catch (e){ return `<div class="pv-chk err" role="status">⚠ Can’t show it yet: ${esc(e.message)}</div>`; }
  const {inst, cfg} = r, view = S.ui.view === 'key' ? 'key' : S.ui.view === 'rubric' ? 'rubric' : 'exam';
  let h = questionHTML(inst, cfg, view); if (view === 'rubric') h = h.replace(/<\/div><\/div>$/, rubricBlock(inst) + '</div></div>');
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
    <div class="pv-foot"><button class="btn primary sm" data-act="pv-save">Save</button><button class="btn sm" data-act="pv-cancel">Cancel</button>${(q.vars || []).some(v => v && v.name && v.kind !== 'word') ? '<button class="btn sm" data-act="range-test" title="Try every number at its smallest and largest value">Test the ranges</button>' : ''}<button class="btn sm ghost" data-act="pv-open" data-id="${esc(d.id)}" title="Open it in the question bank instead (duplicate, delete, AI help)">Open in the bank…</button><span class="help pv-keys">Ctrl+Enter saves · Esc cancels</span></div>
  </div>`;
}
function decoratePreview(){
  const wrap = $('#preview'); if (!wrap || S.ui.view === 'sheet') return;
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
  fitPaper();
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
function pvSameBtn(b){ let sel = `#preview .pv-form [data-act="${CSS.escape(b.dataset.act)}"]`; ['i', 'd', 'scope', 'l', 'v', 't', 'r'].forEach(k => { if (b.dataset[k] != null) sel += `[data-${k}="${CSS.escape(b.dataset[k])}"]`; }); return $(sel); }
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
  if (path === 'type') ensureTypeFields(q);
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
    if (t && !t.isContentEditable){ t.contentEditable = 'true'; t.spellcheck = false; t.setAttribute('role', 'textbox'); t.setAttribute('aria-label', 'Box title'); t.title = 'Click to rename this box'; t.dataset.orig = t.textContent; }
    if (!b.querySelector(':scope > .wb-tools')){ const half = b.classList.contains('w-half');
      b.insertAdjacentHTML('beforeend', `<span class="wb-tools"><button class="wb-tb wb-more" data-act="wbp-open" aria-haspopup="dialog" title="Box settings: kind, grid or lines, height, order, copy" aria-label="Box settings">⋯</button><button class="wb-tb" data-act="wbox-width" title="${half ? 'Make it full width' : 'Make it half width'}" aria-label="${half ? 'Full width' : 'Half width'}">${half ? '↔' : '½'}</button><button class="wb-tb wb-x" data-act="wb-del" title="Delete this box" aria-label="Delete this box">✕</button></span>`); }
  });
  $$('.q[data-qid] .wbox[data-bk]', wrap).filter(live).forEach(b => {
    if (b.querySelector(':scope > .wb-rs')) return;
    const lab = (b.querySelector('.g-lab') || {}).textContent || 'work', h = wbIn(b), g = b.parentElement, pct = g && g.clientWidth ? Math.round(b.offsetWidth / g.clientWidth * 100) : 100;
    b.insertAdjacentHTML('beforeend', `<span class="wb-rs" role="slider" tabindex="0" aria-orientation="vertical" aria-label="Height of the ${esc(lab.trim())} box" aria-valuemin="0.3" aria-valuemax="9" aria-valuenow="${h.toFixed(1)}" aria-valuetext="${h.toFixed(1)} inches" title="Drag to resize. Double-click to reset."></span><span class="wb-rw" role="slider" tabindex="0" aria-orientation="horizontal" aria-label="Width of the ${esc(lab.trim())} box" aria-valuemin="10" aria-valuemax="100" aria-valuenow="${pct}" aria-valuetext="${pct} percent of the row" title="Drag to change the width. Double-click to reset."></span>`);
  });
  if (WBP.at) wbpPlace();
}
function wbSet(id, bk, inches){
  const c = S.config; c.boxSize = isObj(c.boxSize) ? c.boxSize : {};
  if (inches == null){ if (c.boxSize[id]){ delete c.boxSize[id][bk]; if (!Object.keys(c.boxSize[id]).length) delete c.boxSize[id]; } }
  else { c.boxSize[id] = isObj(c.boxSize[id]) ? c.boxSize[id] : {}; c.boxSize[id][bk] = Math.round(Math.min(9, Math.max(0.3, inches)) * 20) / 20; }
  saveSoon(); renderPreview();
  const h = $(`#preview .q[data-qid="${CSS.escape(id)}"] .wbox[data-bk="${CSS.escape(bk)}"] > .wb-rs`); return h;
}
/* ---------- Add, delete, rename work boxes on the preview (saved in S.config.boxEdit for this test) ---------- */
function wbInst(id){ const v = typeof curVer === 'function' ? curVer() : null; if (!v) return null; for (const s of v.sections) for (const it of s.items) if (it.id === id) return it; return null; }
function wbList(id, k){
  const be = S.config.boxEdit && S.config.boxEdit[id];
  if (be && Array.isArray(be[k])) return clone(be[k]);
  const it = wbInst(id); if (!it) return [];
  const l = k === 'q' ? it.boxes : it.partBoxes ? it.partBoxes[+k.slice(1)] : it.boxes;
  return clone(l || []).map(normBox);
}
function wbStore(id, k, list){
  const c = S.config; c.boxEdit = isObj(c.boxEdit) ? c.boxEdit : {}; c.boxEdit[id] = isObj(c.boxEdit[id]) ? c.boxEdit[id] : {};
  c.boxEdit[id][k] = list.map(normBox); afterCfgChange(false);
}
const WB_MAPS = ['boxSize', 'boxWidth']; // saved heights (inches) and widths (percent of the row), keyed by box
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
function wbpHTML(){
  const {id, k, j} = WBP.at, list = wbList(id, k), b = j != null ? list[j] : null;
  const it = wbInst(id), partNo = /^p\d+$/.test(k) && it && it.parts && it.parts[+k.slice(1)] ? it.parts[+k.slice(1)].label : '';
  const seg = (f, cur, opts) => `<div class="seg seg-xs" role="group">${opts.map(([v, l]) => `<button type="button" data-act="wbp-set" data-f="${f}" data-v="${v}" aria-pressed="${String(cur) === v}">${l}</button>`).join('')}</div>`;
  let h = `<div class="wbp-h"><b>${b ? `Box: ${esc(b.label || 'untitled')}` : `Work boxes${partNo ? ` for part ${esc(partNo)}` : ''}`}</b><button type="button" class="wbp-x" data-act="wbp-close" aria-label="Close box settings">✕</button></div>`;
  if (b){
    const sz = ((S.config.boxSize || {})[id] || {})[k + '.' + j];
    h += `<label class="wbp-row"><span>Kind</span><select class="inp" data-wbp="kind">${Object.keys(BOX_KINDS).map(x => `<option value="${x}"${x === b.kind ? ' selected' : ''}>${esc(BOX_KINDS[x])}</option>`).join('')}</select></label>
      <div class="wbp-row"><span>Inside</span>${seg('bg', b.bg, [['inherit', 'Test default'], ['grid', 'Grid'], ['ruled', 'Lines'], ['blank', 'Blank']])}</div>
      <div class="wbp-row"><span>Height</span>${seg('height', sz ? '' : b.height, [['compact', 'Short'], ['standard', 'Medium'], ['large', 'Tall'], ['answer', 'Answer line']])}</div>
      ${sz ? `<p class="help m-0 wbp-note">Dragged to ${fmtNum(sz)} in. Pick a height to go back to a standard one.</p>` : ''}
      <div class="wbp-row"><span>Width</span>${seg('width', b.width, [['full', 'Full'], ['half', 'Half']])}</div>
      <div class="wbp-acts"><button type="button" class="btn sm" data-act="wbp-move" data-d="-1"${j === 0 ? ' disabled' : ''}>↑ Earlier</button><button type="button" class="btn sm" data-act="wbp-move" data-d="1"${j === list.length - 1 ? ' disabled' : ''}>↓ Later</button><button type="button" class="btn sm" data-act="wbp-dup">Copy</button><button type="button" class="btn sm danger" data-act="wbp-del">Delete</button></div>
      <div class="wbp-sep">All the boxes here</div>`;
  }
  h += `<div class="wbp-row wbp-lay"><select class="inp" data-wbp="layout" aria-label="Layout">${Object.keys(BOX_PRESETS).map(x => `<option value="${x}">${esc(BOX_PRESETS[x].name)}</option>`).join('')}</select><button type="button" class="btn sm" data-act="wbp-layout">Use layout</button></div>
    ${['boxEdit'].concat(WB_MAPS).some(mk => (S.config[mk] || {})[id]) ? '<button type="button" class="btn sm ghost wbp-reset" data-act="wbp-reset">↺ Back to the standard boxes for this question</button>' : ''}
    <p class="help m-0">Changes are for this test, on every version. Click a box title to rename it, or drag its bottom edge for height and its right edge for width.</p>`;
  return h;
}
function wbpAnchor(){ const a = WBP.at; if (!a) return null; if (a.j != null){ const bx = wbBox(a.id, a.k + '.' + a.j); return bx && $('.wb-more', bx); } return $(`#preview .q[data-qid="${CSS.escape(a.id)}"] .wb-lay[data-k="${CSS.escape(a.k)}"]`); }
function wbpPlace(){
  const el = WBP.el, an = wbpAnchor(); if (!el) return; if (!an){ wbpClose(); return; }
  if (WBP.at.j != null){ const bx = an.closest('.wbox'); if (bx) bx.classList.add('wb-sel'); }
  const r = an.getBoundingClientRect(), w = el.offsetWidth, hh = el.offsetHeight, vw = document.documentElement.clientWidth;
  let top = r.bottom + 6; if (top + hh > innerHeight - 8) top = Math.max(8, r.top - hh - 6);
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
  b.kind = s.value; if (s.value === 'answer' && b.height !== 'answer') b.height = 'answer';
  wbpApply(list, '[data-wbp="kind"]'); wbSay(`Box is now ${BOX_KINDS[s.value]}`);
});
document.addEventListener('pointerdown', e => { if (WBP.el && !WBP.el.contains(e.target) && !(e.target.closest && e.target.closest('[data-act="wbp-open"]'))) wbpClose(); }, true);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && WBP.el && WBP.el.contains(e.target)){ e.preventDefault(); e.stopPropagation(); wbpClose(true); } }, true);
document.addEventListener('scroll', e => { if (WBP.el && !WBP.el.contains(e.target)) wbpPlace(); }, true);
Object.assign(ACT, {
  'wbp-open':b => { const w = wbWhere(b); if (!w) return; const same = WBP.at && WBP.at.id === w.id && WBP.at.k === w.k && WBP.at.j === w.j; if (same){ wbpClose(true); return; } WBP.at = {id:w.id, k:w.k, j:w.j == null ? null : w.j}; wbpDraw(); },
  'wbp-close':() => wbpClose(true),
  'wbp-set':b => { const {id, k, j} = WBP.at || {}; if (j == null) return; const list = wbList(id, k), bx = list[j]; if (!bx) return; const f = b.dataset.f, v = b.dataset.v;
    bx[f] = v; if (f === 'height'){ const m = wbSizeMap(id); delete m[k + '.' + j]; wbSizeTidy(id); } if (f === 'width'){ const bw = (S.config.boxWidth || {})[id]; if (bw){ delete bw[k + '.' + j]; if (!Object.keys(bw).length) delete S.config.boxWidth[id]; } }
    wbpApply(list, wbpFocus(b)); wbSay(`${f === 'bg' ? 'Inside' : f === 'height' ? 'Height' : 'Width'}: ${b.textContent}`); },
  'wbp-move':b => { const {id, k, j} = WBP.at || {}; const d = +b.dataset.d, list = wbList(id, k), t = j + d; if (j == null || t < 0 || t >= list.length) return;
    [list[j], list[t]] = [list[t], list[j]];
    wbRemap(id, k, n => n === j ? t : n === t ? j : n);
    WBP.at.j = t; wbpApply(list, `[data-act="wbp-move"][data-d="${d}"]:not([disabled])`); wbSay(d < 0 ? 'Moved earlier' : 'Moved later'); },
  'wbp-dup':() => { const {id, k, j} = WBP.at || {}; const list = wbList(id, k); if (j == null || !list[j]) return;
    list.splice(j + 1, 0, clone(list[j]));
    wbRemap(id, k, n => n > j ? n + 1 : n); { const m = (S.config.boxSize || {})[id]; if (m && m[k + '.' + j] != null) m[k + '.' + (j + 1)] = m[k + '.' + j]; }
    wbpApply(list, '[data-act="wbp-dup"]'); wbSay('Box copied'); },
  'wbp-del':() => { const {id, k, j} = WBP.at || {}; const list = wbList(id, k); if (j == null || !list[j]) return; const gone = list.splice(j, 1)[0]; wbShift(id, k, j); WBP.at = {id, k, j:null};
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
  const q = e.target.closest && e.target.closest('#preview .pv-q'); if (!q || q.classList.contains('pv-editing') || e.target.closest('[contenteditable=true]') || e.target.closest('.wb-rs, .wb-rw, .wb-tools, .wb-adds, .pv-qbar')) return;
  const t = e.target, tab = t.closest('.wbox, .wbox-grid, .workspace, .salines') ? 'space' : t.closest('figure, .q-img') ? 'picture' : t.closest('ol.parts, ol.opts, .tf, .rank-items, .rank-boxes, .match, .wordbank, .lbl-ans') ? 'answer' : t.closest('.q-stem') ? 'basics' : '';
  pvOpen(q.dataset.qid, tab);
});
document.addEventListener('keydown', e => { const q = e.target; if (e.key === 'Enter' && q.classList && q.classList.contains('pv-q') && !q.classList.contains('pv-editing') && e.target === document.activeElement){ e.preventDefault(); pvOpen(q.dataset.qid); } });
Object.assign(ACT, {
  'pv-master':b => { const id = b.dataset.id, q = pvQ(id), o = (S.config.overrides || {})[id]; if (!q || !o) return; replaceQ(q, normalizeQuestion(Object.assign({}, o, {id}))); delete S.config.overrides[id]; afterBankChange(false); afterCfgChange(false); toast('Master question updated with this test’s edits', 'success'); },
  'wb-reset':b => { WB_MAPS.concat('boxEdit').forEach(mk => { if (S.config[mk]) delete S.config[mk][b.dataset.id]; }); afterCfgChange(false); toast('Work boxes back to the standard ones'); },
  'wb-add':b => { const w = wbWhere(b); if (!w) return; const list = wbList(w.id, w.k); list.push(mkBox('work', 'full', 'standard', 'inherit', 'Work')); wbStore(w.id, w.k, list); wbFocusLab(w.id, w.k + '.' + (list.length - 1)); wbSay('Box added. Type its title.'); },
  'wb-del':b => { const w = wbWhere(b); if (!w || w.j == null) return; const list = wbList(w.id, w.k); if (!list[w.j]) return; const gone = list.splice(w.j, 1)[0]; wbShift(w.id, w.k, w.j); wbStore(w.id, w.k, list);
    const next = wbBox(w.id, w.k + '.' + Math.min(w.j, list.length - 1)), add = $(`#preview .q[data-qid="${CSS.escape(w.id)}"] .wb-add[data-k="${CSS.escape(w.k)}"]`); const f = next ? $('.wb-x', next) : add; if (f) f.focus({preventScroll:true});
    toast(`Deleted the “${gone.label || 'untitled'}” box. Ctrl+Z undoes it.`); },
  'wbox-width':b => { const w = wbWhere(b); if (!w || w.j == null) return; const list = wbList(w.id, w.k); if (!list[w.j]) return; list[w.j].width = list[w.j].width === 'half' ? 'full' : 'half'; const bw = (S.config.boxWidth || {})[w.id]; if (bw){ delete bw[w.k + '.' + w.j]; if (!Object.keys(bw).length) delete S.config.boxWidth[w.id]; } wbStore(w.id, w.k, list); const nb = wbBox(w.id, w.k + '.' + w.j); const f = nb && $('.wb-tb[data-act="wbox-width"]', nb); if (f) f.focus({preventScroll:true}); },
  'pv-revert':async b => { const id = b.dataset.id; if (!(S.config.overrides || {})[id]) return; if (!await confirmBox('Undo this test’s edits?', 'The test goes back to using the master question from your bank.', 'Undo edits', true)) return; delete S.config.overrides[id]; afterCfgChange(false); toast('This test uses the master question again'); },
  'pv-save-pref':async () => { const cur = S.meta.pvSaveTo || 'ask'; const r = await modal({title:'Saving edits made on the test preview', body:`<div class="grid gap-2">${[['ask', 'Ask me each time'], ['test', 'Always just this test'], ['master', 'Always update the master question']].map(([v, l]) => `<label class="tog"><input type="radio" name="pvp" value="${v}"${cur === v ? ' checked' : ''}><span>${l}</span></label>`).join('')}</div>`, actions:[{label:'Cancel', value:null}, {label:'Save', kind:'primary', run:root => ($('[name=pvp]:checked', root) || {}).value}]}); if (!r) return; S.meta.pvSaveTo = r === 'ask' ? '' : r; saveSoon(); toast('Saved', 'success'); },
  'pv-edit':b => pvOpen(b.dataset.id),
  'pv-tab':b => { if (!pvDraft) return; pvDraft.tab = b.dataset.t; S.ui.pvTab = b.dataset.t; saveSoon(); const f = b.closest('.pv-form'); $$('[role=tab]', f).forEach(t => { const on = t === b; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; }); $$('.pv-panel', f).forEach(p => { p.hidden = p.id !== 'pvp-' + b.dataset.t; }); },
  'pv-save':() => pvSave(false), 'pv-save-anyway':() => pvSave(true), 'pv-cancel':() => pvCancel(),
  'pv-open':async b => { const id = b.dataset.id; if (pvDirty() && !await confirmBox('Leave without saving?', 'Your changes to this question on the test are not saved yet.', 'Leave', true)) return; pvDraft = null; setWs('bank'); ACT['go-q']({dataset:{id}}); },
  'pv-remove':b => { const id = b.dataset.id, q = pvQ(id); S.config.selected = (S.config.selected || []).filter(x => x !== id); afterCfgChange(true); toast(`Took “${q ? q.title : 'the question'}” off this test. It’s still in your bank; add it again from the Questions tab.`); },
  'pv-swap':b => {
    const id = b.dataset.id, q = pvQ(id); if (!q) return; const sel = new Set(S.config.selected || []);
    const cands = S.bank.filter(x => x.id !== id && !sel.has(x.id) && !x.retired && x.type === q.type);
    const best = cands.filter(x => x.topic === q.topic && (!q.level || x.level === q.level)); const pool = best.length ? best : cands.filter(x => x.topic === q.topic);
    if (!pool.length){ toast(`No other ${TYPE_LABEL[q.type].toLowerCase()} questions on ${q.topic} that aren’t already on this test`, 'error'); return; }
    const n = pool[Math.floor(Math.random() * pool.length)];
    S.config.selected = (S.config.selected || []).map(x => x === id ? n.id : x); if (S.config.assign && S.config.assign[id]){ S.config.assign[n.id] = S.config.assign[id]; delete S.config.assign[id]; }
    afterCfgChange(true); toast(`Swapped in “${n.title}”`, 'success');
  },
});
