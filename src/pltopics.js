/* ---------- Edit a unit's topic list from a lesson plan's topic menu ----------
   The Topic menu in the week grid and the daily plan ends with "Edit topic list…". It opens a small panel beside the menu
   with the unit's topics in teaching order: drag (or ↑ ↓ on the grip) to reorder, click a name to rename, × to delete,
   and a box to add one. It is the same list questions are tagged with (lessons.js topicRename / topicDelete / topicAdd),
   so a rename reaches every question, every lesson plan day and the student site. A topic in use asks before it goes. */
const PL_TOPIC_EDIT = '__edit__';
let PTE = null; // the open panel: {el, box, unit, edit, ren}

// Every lesson plan day (any course) whose unit is this topic unit and whose topics include t: [[book, day]]
function plTopicDays(unit, t){
  const out = [], k = topicKey(t), P = plData();
  Object.keys(P.plans).forEach(c => { const b = plBook(c);
    Object.keys(b.days).forEach(s => { const d = b.days[s]; if (!d || !String(d.topic || '').trim()) return;
      if (!plTopicList(d.topic).some(x => topicKey(x) === k)) return;
      if (plTopicUnit(plUnitOf(b, s).u) === unit) out.push([b, s]); }); });
  return out;
}
// A topic was renamed (or merged into another): lesson plan days that list it follow. Called by topicRename.
function plTopicRenamed(unit, from, to){
  if (typeof S === 'undefined' || !S.meta || !from || !to) return 0;
  const kf = topicKey(from); let n = 0;
  plTopicDays(unit, from).forEach(([b, s]) => { const d = b.days[s];
    d.topic = [...new Set(plTopicList(d.topic).map(x => topicKey(x) === kf ? to : x))].join('\n'); Reflect.deleteProperty(d, 'topicH'); n++; });
  if (n) saveSoon();
  return n;
}

function pteUse(unit, t){ return {q:S.bank.filter(q => (q.topic || 'General') === unit && qHasTopic(q, t)).length, d:plTopicDays(unit, t).length}; }
const pteUseText = u => [u.q ? tpPlural(u.q, 'question') : '', u.d ? tpPlural(u.d, 'lesson plan day') : ''].filter(Boolean).join(' and ');
const pteGrip = '<svg width="10" height="14" viewBox="0 0 10 14" aria-hidden="true" focusable="false"><g fill="currentColor"><circle cx="3" cy="3" r="1.2"/><circle cx="7" cy="3" r="1.2"/><circle cx="3" cy="7" r="1.2"/><circle cx="7" cy="7" r="1.2"/><circle cx="3" cy="11" r="1.2"/><circle cx="7" cy="11" r="1.2"/></g></svg>';

function pteDraw(){
  if (!PTE) return; const {el, unit, edit} = PTE, ts = topicsOf(unit, S.bank);
  const row = (t, i) => {
    const u = pteUse(unit, t), on = edit && edit.t === t, use = pteUseText(u);
    if (on && edit.kind === 'ren') return `<li class="pte-r on" data-t="${esc(t)}"><input class="pte-in" id="pte-rn" value="${esc(t)}" aria-label="New name for ${esc(t)}" autocomplete="off"></li>`;
    if (on && edit.kind === 'del') return `<li class="pte-r on pte-ask" data-t="${esc(t)}"><div><b>Delete “${esc(t)}”?</b> ${esc(use)} ${u.q + u.d === 1 ? 'uses' : 'use'} it. Questions keep their other topics. Lesson plan days still show it.</div><div class="pte-btns"><button type="button" class="btn sm danger" data-pte="del-ok">Delete</button><button type="button" class="btn sm" data-pte="cancel">Keep</button></div></li>`;
    if (on && edit.kind === 'merge') return `<li class="pte-r on pte-ask" data-t="${esc(t)}"><div><b>“${esc(edit.to)}” is already a topic.</b> Merge “${esc(t)}” into it?${use ? ` Its ${esc(use)} move over.` : ''}</div><div class="pte-btns"><button type="button" class="btn sm primary" data-pte="merge-ok">Merge</button><button type="button" class="btn sm" data-pte="cancel">Cancel</button></div></li>`;
    return `<li class="pte-r" data-t="${esc(t)}"><button type="button" class="pte-g" data-pte="grip" aria-label="Move ${esc(t)} (↑ ↓)" title="Drag to reorder"${ts.length < 2 ? ' disabled' : ''}>${pteGrip}</button><button type="button" class="pte-n" data-pte="ren" title="Click to rename">${esc(t)}</button>${use ? `<span class="pte-c" title="Used by ${esc(use)}">${u.q + u.d}</span>` : ''}<button type="button" class="pte-x" data-pte="del" aria-label="Delete ${esc(t)}" title="Delete">×</button></li>`;
  };
  el.innerHTML = `<div class="pte-h"><b>Topics in ${esc(unit)}</b><button type="button" class="btn sm ghost" data-pte="done">Done</button></div>
    <p class="pte-help">In teaching order. Drag to reorder; click a name to rename it everywhere.</p>
    ${ts.length ? `<ol class="pte-list">${ts.map(row).join('')}</ol>` : '<p class="pte-help">No topics yet.</p>'}
    <div class="pte-add"><input class="pte-in" id="pte-new" placeholder="Add a topic" aria-label="Add a topic to ${esc(unit)}" autocomplete="off"></div>`;
  pteAnchor();
  const f = edit ? $(edit.kind === 'ren' ? '#pte-rn' : edit.kind === 'del' ? '[data-pte="del-ok"]' : '[data-pte="merge-ok"]', el) : null;
  if (f){ f.focus(); if (f.select) f.select(); }
}
// beside the tag box: below it, or above when there is no room
function pteAnchor(){
  if (!PTE) return; const box = PTE.box.isConnected ? PTE.box : null, el = PTE.el; if (!box) return;
  const r = box.getBoundingClientRect(), vw = innerWidth, vh = innerHeight, w = el.offsetWidth, h = el.offsetHeight;
  el.style.left = Math.max(8, Math.min(r.left, vw - w - 8)) + 'px';
  const below = vh - r.bottom - 8, up = below < Math.min(h, 260) && r.top > below;
  el.style.maxHeight = Math.max(200, (up ? r.top : below) - 12) + 'px';
  el.style.top = (up ? Math.max(8, r.top - el.offsetHeight - 4) : r.bottom + 4) + 'px';
}
function pteChanged(){ S.dirty = true; saveSoon(); afterBankChange(false); pteRefresh(); }
// Redraw the page's topic boxes so the week and an open daily plan show the new list (and new names) at once
function pteRefresh(){
  if (!PTE) return; const {box} = PTE, day = box.dataset.day, grid = !!box.dataset.grid;
  $$('.pl-tags').forEach(b => { const L = plTagsGet(b).map(t => PTE.ren[t] || t); plTagsRedraw(b, [...new Set(L)]); });
  PTE.ren = {};
  PTE.box = $(`.pl-tags[data-day="${day}"]${grid ? '[data-grid]' : ':not([data-grid])'}`) || box;
}

function plTopicsEdit(box){
  pteClose(true);
  const unit = plTopicUnit(plTagsUnit(box));
  if (!unit){ toast('Pick this day’s unit first. Its topics are the unit’s topic list.', 'error'); return; }
  const el = document.createElement('div'); el.className = 'pte'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', `Topics in ${unit}`);
  document.body.appendChild(el);
  PTE = {el, box, unit, edit:null, ren:{}};
  pteDraw();
  const first = $('.pte-n', el) || $('#pte-new', el); if (first) first.focus();
  el.addEventListener('click', e => { const b = e.target.closest('[data-pte]'); if (!b || b.disabled) return; const li = b.closest('li[data-t]'); pteAct(b.dataset.pte, li ? li.dataset.t : ''); });
  el.addEventListener('keydown', pteKey);
  el.addEventListener('pointerdown', pteDragStart);
  el.addEventListener('focusout', e => { if (e.target.id === 'pte-rn' && PTE && PTE.edit && PTE.edit.kind === 'ren' && !el.contains(e.relatedTarget)) setTimeout(() => { if (PTE && PTE.edit && PTE.edit.kind === 'ren') pteAct('ren-ok'); }, 0); });
}
function pteAct(k, t){
  if (!PTE) return; const {unit} = PTE;
  if (k === 'done') return pteClose();
  if (k === 'cancel'){ const was = PTE.edit && PTE.edit.t; PTE.edit = null; pteDraw(); pteFocusRow(was); return; }
  if (k === 'ren'){ PTE.edit = {kind:'ren', t}; pteDraw(); return; }
  if (k === 'del'){ const u = pteUse(unit, t); if (u.q + u.d){ PTE.edit = {kind:'del', t}; pteDraw(); return; } pteDelete(t); return; }
  if (k === 'del-ok'){ pteDelete(PTE.edit.t); return; }
  if (k === 'ren-ok'){
    const inp = $('#pte-rn', PTE.el), from = PTE.edit.t, v = topicNorm(inp ? inp.value : ''); if (!v || v === from){ PTE.edit = null; pteDraw(); pteFocusRow(from); return; }
    const to = topicCanon(unit, v, S.bank, from);
    if (topicKey(to) !== topicKey(from) && topicsOf(unit, S.bank).includes(to)){ PTE.edit = {kind:'merge', t:from, to}; pteDraw(); return; }
    pteRename(from, to); return;
  }
  if (k === 'merge-ok'){ pteRename(PTE.edit.t, PTE.edit.to); return; }
}
function pteRename(from, to){
  const {unit} = PTE, merge = topicsOf(unit, S.bank).includes(to) && topicKey(to) !== topicKey(from);
  const nd = plTopicDays(unit, from).length, n = topicRename(unit, from, to, S.bank);
  const bp = S.config && S.config.blueprint; if (bp && Array.isArray(bp.rows) && (!bp.unit || bp.unit === unit)) bp.rows.forEach(r => { if (r.lesson && topicNorm(r.lesson) === from) r.lesson = to; });
  PTE.ren = {[from]:to}; // the daily plan's unsaved topics follow
  PTE.edit = null; pteChanged(); pteDraw(); pteFocusRow(to);
  const what = pteUseText({q:n, d:nd});
  toast(`${merge ? 'Merged into' : 'Renamed to'} “${to}”${what ? ': ' + what : ''}`, 'success');
}
function pteDelete(t){
  const n = topicDelete(PTE.unit, t, S.bank); PTE.edit = null; pteChanged(); pteDraw();
  const f = $('#pte-new', PTE.el); if (f) f.focus();
  toast(n ? `Deleted “${t}” from ${tpPlural(n, 'question')}` : `Deleted “${t}”`, 'success');
}
function pteAdd(){
  const i = $('#pte-new', PTE.el), v = topicNorm(i && i.value); if (!v) return;
  if (!topicAdd(PTE.unit, v, S.bank)){ toast(`“${topicCanon(PTE.unit, v, S.bank)}” is already a topic in ${PTE.unit}`, 'error'); return; }
  pteChanged(); pteDraw(); const j = $('#pte-new', PTE.el); if (j) j.focus(); toast(`Added “${v}”`, 'success');
}
function pteFocusRow(t){ if (!PTE || !t) return; const b = $(`li[data-t="${CSS.escape(t)}"] .pte-n`, PTE.el); if (b) b.focus(); }
// Put the unit's topics in this order (the list becomes the unit's own teaching order)
function pteOrder(list){ const s = topicSetEnsure(PTE.unit, S.bank); s.order = list.slice(); pteChanged(); }
function pteMove(t, dir){
  const ts = topicsOf(PTE.unit, S.bank), i = ts.indexOf(t), j = i + dir; if (i < 0 || j < 0 || j >= ts.length) return;
  [ts[i], ts[j]] = [ts[j], ts[i]]; pteOrder(ts); pteDraw(); const g = $(`li[data-t="${CSS.escape(t)}"] .pte-g`, PTE.el); if (g) g.focus();
}
function pteKey(e){
  const t = e.target, li = t.closest && t.closest('li[data-t]');
  if (e.key === 'Enter' && t.id === 'pte-new'){ e.preventDefault(); e.stopPropagation(); pteAdd(); return; }
  if (e.key === 'Enter' && t.id === 'pte-rn'){ e.preventDefault(); e.stopPropagation(); pteAct('ren-ok'); return; }
  if (li && (e.key === 'ArrowUp' || e.key === 'ArrowDown') && (t.classList.contains('pte-g') || e.altKey) && !PTE.edit){ e.preventDefault(); e.stopPropagation(); pteMove(li.dataset.t, e.key === 'ArrowUp' ? -1 : 1); }
}
// Dragging a row by its grip
function pteDragStart(e){
  const g = e.target.closest && e.target.closest('.pte-g'); if (!g || g.disabled || e.button !== 0) return;
  const li = g.closest('li'), list = li.parentElement; e.preventDefault(); li.classList.add('drag'); // moving the row in the page drops pointer capture, so the window listens
  const mv = ev => {
    const others = [...list.children].filter(x => x !== li);
    const at = others.findIndex(x => { const r = x.getBoundingClientRect(); return ev.clientY < r.top + r.height / 2; });
    const ref = at < 0 ? null : others[at]; if (li.nextElementSibling !== ref) list.insertBefore(li, ref);
  };
  const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); li.classList.remove('drag'); if (!PTE) return;
    const order = [...list.children].map(x => x.dataset.t), was = topicsOf(PTE.unit, S.bank);
    if (order.join('\n') !== was.join('\n')) pteOrder(order);
    pteDraw(); const ng = $(`li[data-t="${CSS.escape(li.dataset.t)}"] .pte-g`, PTE.el); if (ng) ng.focus(); };
  addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
}
function pteClose(quiet){
  if (!PTE) return; const {el, box} = PTE, had = el.contains(document.activeElement); PTE = null; el.remove();
  if (quiet) return;
  if (had){ const sel = $(`.pl-tags[data-day="${box.dataset.day}"]${box.dataset.grid ? '[data-grid]' : ':not([data-grid])'} .pl-tag-add`); if (sel) sel.focus(); }
}
document.addEventListener('pointerdown', e => { if (PTE && !PTE.el.contains(e.target) && !(e.target.closest && e.target.closest('.cb-menu'))) pteClose(); }, true);
// Esc closes the panel (or leaves a rename) before a dialog behind it sees the key
window.addEventListener('keydown', e => { if (!PTE || e.key !== 'Escape') return; e.preventDefault(); e.stopPropagation();
  if (PTE.edit){ pteAct('cancel'); return; } pteClose(); }, true);
window.addEventListener('resize', () => pteAnchor());
window.addEventListener('scroll', e => { if (PTE && !(e.target instanceof Node && PTE.el.contains(e.target))) pteAnchor(); }, true);

(function(){
  if (typeof document === 'undefined' || !document.head) return;
  const st = document.createElement('style'); st.id = 'pte-style';
  st.textContent = `.pte{position:fixed;z-index:9000;width:320px;max-width:calc(100vw - 16px);overflow-y:auto;overscroll-behavior:contain;box-sizing:border-box;padding:10px;border-radius:12px;background:var(--panel,#fff);color:var(--ink,#1d1d1f);border:.5px solid rgba(0,0,0,.14);box-shadow:0 12px 32px rgba(0,0,0,.16),0 2px 6px rgba(0,0,0,.08);font:13px/1.35 Inter,system-ui,sans-serif}
html.dk .pte{background:#2c2c2e;border-color:rgba(255,255,255,.12);box-shadow:0 14px 40px rgba(0,0,0,.55)}
.pte-h{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:0 2px 2px 6px}.pte-h b{font-size:14px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pte-help{margin:0 6px 6px;color:var(--muted,#6e6e73);font-size:12px}
.pte-list{list-style:none;margin:0 0 6px;padding:0;display:grid;gap:1px}
.pte-r{display:flex;align-items:center;gap:2px;border-radius:8px;min-height:32px;padding:0 2px}
.pte-r:hover{background:rgba(118,118,128,.1)}.pte-r.drag{background:var(--soft,#eef1f6);box-shadow:0 4px 12px rgba(0,0,0,.12)}
.pte-r.on{background:none}.pte-r.pte-ask{display:grid;gap:6px;padding:8px;background:var(--soft,#eef1f6)}
.pte-btns{display:flex;gap:6px}
.pte-g{flex:none;display:flex;align-items:center;justify-content:center;width:22px;height:28px;border:0;background:none;color:var(--muted,#8e8e93);cursor:grab;border-radius:6px;touch-action:none}.pte-g:disabled{visibility:hidden}.pte-r.drag .pte-g{cursor:grabbing}
.pte-n{flex:1;min-width:0;text-align:left;border:0;background:none;color:inherit;font:inherit;padding:6px 4px;border-radius:6px;cursor:text;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pte-c{flex:none;font-size:11px;color:var(--muted,#6e6e73);background:rgba(118,118,128,.14);border-radius:999px;padding:0 7px;line-height:18px}
.pte-x{flex:none;border:0;background:none;color:var(--muted,#8e8e93);font-size:16px;line-height:1;width:26px;height:26px;border-radius:6px;cursor:pointer}.pte-x:hover{background:rgba(118,118,128,.2);color:inherit}
.pte-in{width:100%;box-sizing:border-box;font:inherit;padding:6px 8px;border:1px solid var(--brand,#0071e3);border-radius:7px;background:var(--panel,#fff);color:inherit}
html.dk .pte-in{background:#1c1c1e}
.pte-add .pte-in{border-color:var(--line,#d2d2d7);border-style:dashed}.pte-add .pte-in:focus{border-style:solid;border-color:var(--brand,#0071e3)}`;
  document.head.appendChild(st);
})();
