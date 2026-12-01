/* ---------- Edit questions right on the test preview ---------- */
let pvDraft = null; // {id, q} while a question is open for editing on the preview
const pvQ = id => S.bank.find(q => q.id === id);
function pvBarHTML(id){
  const q = pvQ(id); if (!q) return '';
  const ov = !!(S.config.overrides || {})[id];
  return `<div class="pv-qbar" role="toolbar" aria-label="Question tools">${ov ? `<span class="pv-tag" title="This test uses its own edited copy. The master question in your bank is unchanged.">Edited for this test</span><button class="pv-b" data-act="pv-master" data-id="${esc(id)}" title="Copy this test's version into the master question in your bank">Update master</button><button class="pv-b" data-act="pv-revert" data-id="${esc(id)}" title="Drop this test's edits and use the master question again">Undo test edits</button>` : ''}${rrCan(q) ? `<button class="pv-b" data-act="rr-q" data-id="${esc(id)}" title="Roll new values for this question on this version">↻ New numbers</button>` : ''}<button class="pv-b pk-grip pv-drag" data-pk-drag="test" data-id="${esc(id)}" title="Drag to move it on the test" aria-label="Move this question (drag)">⠿ Move</button><button class="pv-b" data-act="pv-edit" data-id="${esc(id)}" title="Edit this question here (or double-click it)">✎ Edit</button><button class="pv-b" data-act="pv-swap" data-id="${esc(id)}" title="Replace it with another question of the same type and topic">⇄ Swap</button><button class="pv-b" data-act="pv-remove" data-id="${esc(id)}" title="Take it off this test (it stays in your bank)">✕ Remove</button>${(S.config.boxSize && S.config.boxSize[id]) || (S.config.boxEdit && S.config.boxEdit[id]) ? `<button class="pv-b" data-act="wb-reset" data-id="${esc(id)}" title="Put this question's work boxes back to the standard ones">↺ Boxes</button>` : ''}<button class="pv-b" data-act="pv-open" data-id="${esc(id)}" title="Open in the full question editor">Full editor</button></div>`;
}
function pvFormHTML(d){
  const q = d.q, t = q.type, P = (path, val, attrs = '') => `<input class="inp" data-pv="${path}" value="${esc(val ?? '')}" ${attrs}>`;
  const TX = (path, val, rows) => `<textarea class="inp" data-pv="${path}" rows="${rows}">${esc(val ?? '')}</textarea>`;
  const L = (label, inner, cls = '') => `<label class="fld ${cls}"><span class="fld-l">${label}</span>${inner}</label>`;
  const partPts = t === 'numerical' && (q.parts || []).length && q.parts.every(p => p.points !== '' && p.points != null);
  let h = `<div class="pv-form" role="group" aria-label="Edit question"><div class="pv-head"><b>Editing: ${esc(q.title)}</b><span class="help">${d.override ? 'This test already has its own edited copy. ' : ''}When you save, you choose whether to change just this test or the master question in your bank. Use {name} for a number that changes.</span></div>
    <div class="grid grid-cols-[1fr_110px] gap-2">${L(t === 'true-false' ? 'Statement' : t === 'fill-blank' ? 'Text (wrap answers in [[double brackets]])' : 'Question', TX('stem', q.stem, Math.min(7, Math.max(2, Math.ceil(String(q.stem).length / 70)))))}${L('Points', partPts ? `<input class="inp" value="${fmtNum(questionPoints(q))}" disabled title="Sum of the parts">` : P('points', q.points, 'type="number" min="0" step="0.5"'))}</div>`;
  if (t === 'numerical' || (q.vars || []).length){
    h += `<div class="pv-sub">Numbers that change <button class="btn sm" data-act="pv-add-var">+ Number</button></div>`;
    h += (q.vars || []).length ? `<div class="grid gap-1">${q.vars.map((v, i) => v.kind === 'word' ? `<div class="pv-row" style="grid-template-columns:80px 1fr 28px">${P(`vars.${i}.name`, v.name, 'class="inp mono" aria-label="Name"')}${P(`vars.${i}.words`, v.words, 'aria-label="Words, separated by |" placeholder="larger | smaller"')}<span></span></div>` : `<div class="pv-row" style="grid-template-columns:80px 1fr 1fr 1fr 1fr 28px">${P(`vars.${i}.name`, v.name, 'class="inp mono" aria-label="Name"')}${P(`vars.${i}.min`, v.min, 'aria-label="From" placeholder="from"')}${P(`vars.${i}.max`, v.max, 'aria-label="To" placeholder="to"')}${P(`vars.${i}.step`, v.step, 'aria-label="Step" placeholder="step"')}${P(`vars.${i}.unit`, v.unit, 'aria-label="Unit" placeholder="unit"')}<button class="btn sm" data-act="pv-del" data-arr="vars" data-i="${i}" aria-label="Remove ${esc(v.name)}">✕</button></div>`).join('')}<div class="pv-row help" style="grid-template-columns:80px 1fr 1fr 1fr 1fr 28px"><span>name</span><span>from</span><span>to</span><span>step</span><span>unit</span><span></span></div></div>` : '<p class="help m-0">None. The numbers stay the same on every version.</p>';
  }
  if (t === 'numerical'){
    h += `<div class="pv-sub">Parts and answers <button class="btn sm" data-act="pv-add-part">+ Part</button></div>`;
    h += (q.parts || []).map((p, i) => `<div class="pv-row" style="grid-template-columns:36px minmax(0,2fr) minmax(0,1.3fr) 80px 60px 28px">${P(`parts.${i}.label`, p.label, 'class="inp mono" aria-label="Label"')}${P(`parts.${i}.prompt`, p.prompt, 'aria-label="Prompt" placeholder="What students are asked"')}${P(`parts.${i}.expr`, p.expr, 'class="inp mono" spellcheck="false" aria-label="Answer formula" placeholder="answer formula, e.g. m*a"')}${P(`parts.${i}.units`, p.units, 'aria-label="Units" placeholder="units"')}${P(`parts.${i}.decimals`, p.decimals, 'type="number" min="0" max="8" aria-label="Decimals" title="Decimal places"')}<button class="btn sm" data-act="pv-del" data-arr="parts" data-i="${i}" aria-label="Remove part ${esc(p.label)}">✕</button></div>`).join('');
  }
  if (t === 'multiple-choice' || t === 'multi-select'){
    h += `<div class="pv-sub">Choices (check the correct one${t === 'multi-select' ? 's' : ''}) <button class="btn sm" data-act="pv-add-opt">+ Choice</button></div>`;
    h += q.options.map((o, i) => `<div class="pv-row" style="grid-template-columns:28px minmax(0,1fr) minmax(0,1fr) 28px"><input type="${t === 'multi-select' ? 'checkbox' : 'radio'}" name="pv-correct" data-pv-correct="${i}"${o.correct ? ' checked' : ''} aria-label="Choice ${i + 1} is correct">${P(`options.${i}.text`, o.text, `aria-label="Choice ${i + 1}"`)}${P(`options.${i}.why`, o.why, 'aria-label="Why (for the key)" placeholder="why (shown on the key)"')}<button class="btn sm" data-act="pv-del" data-arr="options" data-i="${i}" aria-label="Remove choice ${i + 1}">✕</button></div>`).join('');
  }
  if (t === 'true-false') h += L('Answer', `<select class="inp" data-pv="answer" data-kind="tf"><option value="true"${q.answer ? ' selected' : ''}>True</option><option value="false"${!q.answer ? ' selected' : ''}>False</option></select>`);
  if (t === 'short-answer') h += `<div class="grid grid-cols-[1fr_110px] gap-2">${L('Model answer (for the key)', TX('modelAnswer', q.modelAnswer, 2))}${L('Answer lines', P('lines', q.lines, 'type="number" min="1" max="30"'))}</div>`;
  if (['ranking', 'matching', 'label-diagram'].includes(t)) h += `<p class="help m-0">Items, pairs and labels are in the full editor.</p>`;
  if (t !== 'short-answer') h += L('Explanation for the key (optional)', TX('explanation', q.explanation, 1));
  if (String(q.hint || '').trim() || S.config.courseLevel) h += L('Hint (Regular level)', P('hint', q.hint || ''));
  h += `<div id="pv-errs"></div><div class="flex gap-2 flex-wrap"><button class="btn primary sm" data-act="pv-save">Save</button><button class="btn sm" data-act="pv-cancel">Cancel</button><button class="btn sm" data-act="pv-open" data-id="${esc(q.id)}">Full editor…</button><span class="help ml-auto" style="align-self:center">Ctrl+Enter saves · Esc cancels</span></div></div>`;
  return h;
}
function decoratePreview(){
  const wrap = $('#preview'); if (!wrap || S.ui.view === 'sheet') return;
  const seen = new Set();
  $$('.q[data-qid]', wrap).forEach(el => {
    const id = el.dataset.qid; if (!pvQ(id)) return;
    el.classList.add('pv-q'); el.tabIndex = 0; if ((S.config.overrides || {})[id]) el.classList.add('pv-ov');
    if (pvDraft && pvDraft.id === id && !seen.has(id)){ const body = $('.q-body', el); if (body){ body.innerHTML = pvFormHTML(pvDraft); el.classList.add('pv-editing'); } }
    else el.insertAdjacentHTML('afterbegin', pvBarHTML(id));
    seen.add(id);
  });
  rrDecorateSections(wrap);
  wbDecorate(wrap);
  fitPaper();
}
/* ---------- Resize work boxes: drag a box's bottom edge on the preview. Sizes are saved for this test, for every version. ---------- */
const WBR = {d:null, tip:null};
const wbIn = box => box.offsetHeight / 96;
function wbDecorate(wrap){
  if (S.ui.view !== 'exam') return;
  $$('.pv-q .wbox-grid[data-bs]', wrap).forEach(g => {
    if (g.nextElementSibling && g.nextElementSibling.classList.contains('wb-add')) return;
    const pre = (g.closest('.q') && g.previousElementSibling && g.previousElementSibling.matches('ol.parts')) ? ($('.pl', g.previousElementSibling) || {}).textContent || '' : '';
    g.insertAdjacentHTML('afterend', `<button class="wb-add" data-act="wb-add" data-k="${esc(g.dataset.bs)}" title="Add a work box here">+ Box${pre ? ` <span class="sr-only">for part ${esc(pre.replace(/\)$/, ''))}</span>` : ''}</button>`);
  });
  $$('.pv-q .wbox[data-bk]', wrap).forEach(b => {
    const t = $('.g-txt', b);
    if (t && !t.isContentEditable){ t.contentEditable = 'true'; t.spellcheck = false; t.setAttribute('role', 'textbox'); t.setAttribute('aria-label', 'Box title'); t.title = 'Click to rename this box'; t.dataset.orig = t.textContent; }
    if (!b.querySelector(':scope > .wb-tools')){ const half = b.classList.contains('w-half');
      b.insertAdjacentHTML('beforeend', `<span class="wb-tools"><button class="wb-tb" data-act="wb-width" title="${half ? 'Make it full width' : 'Make it half width'}" aria-label="${half ? 'Full width' : 'Half width'}">${half ? '↔' : '½'}</button><button class="wb-tb wb-x" data-act="wb-del" title="Delete this box" aria-label="Delete this box">✕</button></span>`); }
  });
  $$('.q[data-qid] .wbox[data-bk]', wrap).forEach(b => {
    if (b.querySelector(':scope > .wb-rs')) return;
    const lab = (b.querySelector('.g-lab') || {}).textContent || 'work', h = wbIn(b);
    b.insertAdjacentHTML('beforeend', `<span class="wb-rs" role="slider" tabindex="0" aria-orientation="vertical" aria-label="Height of the ${esc(lab.trim())} box" aria-valuemin="0.3" aria-valuemax="9" aria-valuenow="${h.toFixed(1)}" aria-valuetext="${h.toFixed(1)} inches" title="Drag to resize. Double-click to reset."></span>`);
  });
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
function wbShift(id, k, j){ // after deleting box j, move the saved heights of the boxes below it up one
  const sz = S.config.boxSize && S.config.boxSize[id]; if (!sz) return;
  const out = {}; Object.keys(sz).forEach(key => { const m = key.match(/^(.+)\.(\d+)$/); if (!m || m[1] !== k){ out[key] = sz[key]; return; } const n = +m[2]; if (n < j) out[key] = sz[key]; else if (n > j) out[m[1] + '.' + (n - 1)] = sz[key]; });
  if (Object.keys(out).length) S.config.boxSize[id] = out; else delete S.config.boxSize[id];
}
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
function pvOpen(id){
  const q = pvQ(id); if (!q) return;
  if (pvDraft && pvDraft.id !== id && pvDirty()){ toast('Save or cancel the question you’re editing first', 'error'); const f = $('#preview .pv-editing [data-pv]'); if (f) f.focus(); return; }
  const ov = (S.config.overrides || {})[id], src = ov ? Object.assign({}, ov, {id}) : q;
  pvDraft = {id, q:clone(src), orig:JSON.stringify(src), override:!!ov}; renderPreview();
  const f = $('#preview .pv-editing [data-pv="stem"]'); if (f){ f.focus(); f.setSelectionRange(f.value.length, f.value.length); f.closest('.q').scrollIntoView({block:'nearest'}); }
}
const pvDirty = () => pvDraft && JSON.stringify(pvDraft.q) !== pvDraft.orig;
function pvRefresh(focusSel){ const keep = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.pv : null; renderPreview(); const f = $(focusSel || (keep ? `#preview [data-pv="${CSS.escape(keep)}"]` : '#preview .pv-editing [data-pv="stem"]')); if (f) f.focus(); }
async function pvSave(force){
  if (!pvDraft) return; const q = pvQ(pvDraft.id); if (!q){ pvDraft = null; renderPreview(); return; }
  const nq = normalizeQuestion(clone(pvDraft.q));
  let errs = []; try { const inst = instantiate(nq, mulberry32(3), S.config); errs = inst.errors || []; } catch (e){ errs = [e.message]; }
  if (errs.length && !force){
    const box = $('#pv-errs'); if (box){ box.innerHTML = `<div class="err-box" role="alert"><b>Check this first:</b> ${esc(errs.slice(0, 3).join(' · '))} <button class="underline" data-act="pv-save-anyway">Save anyway</button></div>`; } return;
  }
  const where = await pvWhere(q);
  if (!where) return;
  const id = pvDraft.id; pvDraft = null;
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
  if (!r){ const f = $('#preview .pv-editing [data-pv="stem"]'); if (f) f.focus(); }
  return r;
}
async function pvCancel(){
  if (pvDirty() && !await confirmBox('Discard your changes?', 'The question goes back to how it was.', 'Discard', true)) return;
  const id = pvDraft && pvDraft.id; pvDraft = null; renderPreview(); const el = id && $(`#preview .q[data-qid="${CSS.escape(id)}"]`); if (el) el.focus();
}
document.addEventListener('input', e => {
  const el = e.target; if (!pvDraft || !el.closest || !el.closest('.pv-form')) return;
  if (el.dataset.pvCorrect != null){ const i = +el.dataset.pvCorrect; pvDraft.q.options.forEach((o, j) => { if (pvDraft.q.type === 'multi-select') { if (j === i) o.correct = el.checked; } else o.correct = j === i; }); return; }
  const path = el.dataset.pv; if (!path) return;
  let v = el.value; if (el.dataset.kind === 'tf') v = v === 'true';
  else if (el.type === 'number' || /\.(min|max|step|decimals)$/.test(path)) v = v === '' ? '' : isFinite(+v) ? +v : v;
  setPath(pvDraft.q, path, v);
});
document.addEventListener('change', e => { const el = e.target; if (pvDraft && el.closest && el.closest('.pv-form') && (el.dataset.pvCorrect != null || el.tagName === 'SELECT')) el.dispatchEvent(new Event('input', {bubbles:true})); });
document.addEventListener('keydown', e => {
  if (!pvDraft || !e.target.closest || !e.target.closest('.pv-form')) return;
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)){ e.preventDefault(); pvSave(false); }
  else if (e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); pvCancel(); }
}, true);
document.addEventListener('dblclick', e => {
  const q = e.target.closest && e.target.closest('#preview .pv-q'); if (!q || q.classList.contains('pv-editing') || e.target.closest('[contenteditable=true]') || e.target.closest('.wb-rs')) return;
  pvOpen(q.dataset.qid);
});
document.addEventListener('keydown', e => { const q = e.target; if (e.key === 'Enter' && q.classList && q.classList.contains('pv-q') && !q.classList.contains('pv-editing') && e.target === document.activeElement){ e.preventDefault(); pvOpen(q.dataset.qid); } });
Object.assign(ACT, {
  'pv-master':b => { const id = b.dataset.id, q = pvQ(id), o = (S.config.overrides || {})[id]; if (!q || !o) return; replaceQ(q, normalizeQuestion(Object.assign({}, o, {id}))); delete S.config.overrides[id]; afterBankChange(false); afterCfgChange(false); toast('Master question updated with this test’s edits', 'success'); },
  'wb-reset':b => { if (S.config.boxSize) delete S.config.boxSize[b.dataset.id]; if (S.config.boxEdit) delete S.config.boxEdit[b.dataset.id]; afterCfgChange(false); toast('Work boxes back to the standard ones'); },
  'wb-add':b => { const w = wbWhere(b); if (!w) return; const list = wbList(w.id, w.k); list.push(mkBox('work', 'full', 'standard', 'inherit', 'Work')); wbStore(w.id, w.k, list); wbFocusLab(w.id, w.k + '.' + (list.length - 1)); wbSay('Box added. Type its title.'); },
  'wb-del':b => { const w = wbWhere(b); if (!w || w.j == null) return; const list = wbList(w.id, w.k); if (!list[w.j]) return; const gone = list.splice(w.j, 1)[0]; wbShift(w.id, w.k, w.j); wbStore(w.id, w.k, list);
    const next = wbBox(w.id, w.k + '.' + Math.min(w.j, list.length - 1)), add = $(`#preview .q[data-qid="${CSS.escape(w.id)}"] .wb-add[data-k="${CSS.escape(w.k)}"]`); const f = next ? $('.wb-x', next) : add; if (f) f.focus({preventScroll:true});
    toast(`Deleted the “${gone.label || 'untitled'}” box. Ctrl+Z undoes it.`); },
  'wb-width':b => { const w = wbWhere(b); if (!w || w.j == null) return; const list = wbList(w.id, w.k); if (!list[w.j]) return; list[w.j].width = list[w.j].width === 'half' ? 'full' : 'half'; wbStore(w.id, w.k, list); const nb = wbBox(w.id, w.k + '.' + w.j); const f = nb && $('.wb-tb', nb); if (f) f.focus({preventScroll:true}); },
  'pv-revert':async b => { const id = b.dataset.id; if (!(S.config.overrides || {})[id]) return; if (!await confirmBox('Undo this test’s edits?', 'The test goes back to using the master question from your bank.', 'Undo edits', true)) return; delete S.config.overrides[id]; afterCfgChange(false); toast('This test uses the master question again'); },
  'pv-save-pref':async () => { const cur = S.meta.pvSaveTo || 'ask'; const r = await modal({title:'Saving edits made on the test preview', body:`<div class="grid gap-2">${[['ask', 'Ask me each time'], ['test', 'Always just this test'], ['master', 'Always update the master question']].map(([v, l]) => `<label class="tog"><input type="radio" name="pvp" value="${v}"${cur === v ? ' checked' : ''}><span>${l}</span></label>`).join('')}</div>`, actions:[{label:'Cancel', value:null}, {label:'Save', kind:'primary', run:root => ($('[name=pvp]:checked', root) || {}).value}]}); if (!r) return; S.meta.pvSaveTo = r === 'ask' ? '' : r; saveSoon(); toast('Saved', 'success'); },
  'pv-edit':b => pvOpen(b.dataset.id),
  'pv-save':() => pvSave(false), 'pv-save-anyway':() => pvSave(true), 'pv-cancel':() => pvCancel(),
  'pv-open':b => { const id = b.dataset.id; pvDraft = null; setWs('bank'); ACT['go-q']({dataset:{id}}); },
  'pv-add-var':() => { const q = pvDraft.q; q.vars = q.vars || []; const used = new Set(q.vars.map(v => v.name)); let n = 1; while (used.has('x' + n)) n++; q.vars.push({name:'x' + n, min:1, max:10, step:1, decimals:'', unit:''}); pvRefresh(`#preview [data-pv="vars.${q.vars.length - 1}.name"]`); },
  'pv-add-part':() => { const q = pvDraft.q; q.parts = q.parts || []; q.parts.push({label:String.fromCharCode(97 + q.parts.length), prompt:'', expr:'', tol:2, tolType:'%', units:'', decimals:2, roundMode:'dec', points:''}); pvRefresh(`#preview [data-pv="parts.${q.parts.length - 1}.prompt"]`); },
  'pv-add-opt':() => { const q = pvDraft.q; q.options.push({text:'', correct:false, why:''}); pvRefresh(`#preview [data-pv="options.${q.options.length - 1}.text"]`); },
  'pv-del':b => { const arr = pvDraft.q[b.dataset.arr]; if (!arr) return; arr.splice(+b.dataset.i, 1); pvRefresh(); },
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
