/* ---------- Lesson plans: drag a day onto another day ----------
   Grab a day's header in the week grid (its name, date or the empty space around them) and drop it on another day.
   An empty day takes the plan; a day with a plan swaps with it. Hold Alt (Option on a Mac) while dropping to copy
   instead (the day's plan there is replaced). Days with no school can't take a plan. Hold the pointer over the ‹ › week
   buttons to flip weeks while dragging. Esc cancels. A toast offers Undo.
   Keyboard: focus a day's name and press ← or → to swap the plan with the class day before or after it.
   The ⋯ menu keeps Push, Pull and Copy this day to… for the same jobs.
   The unit a plan sits in doesn't change when it moves: a plan that showed its unit carried from an earlier day gets
   the unit written on it, and so does the next plan after each day touched, when the move would change its unit. */
const PLD = {d:null, t:null};
const PLD_GRIP = '<svg class="pl-grip" width="8" height="12" viewBox="0 0 8 12" aria-hidden="true" focusable="false"><g fill="currentColor"><circle cx="2" cy="2" r="1.1"/><circle cx="6" cy="2" r="1.1"/><circle cx="2" cy="6" r="1.1"/><circle cx="6" cy="6" r="1.1"/><circle cx="2" cy="10" r="1.1"/><circle cx="6" cy="10" r="1.1"/></g></svg>';
function plDragStyle(){
  if ($('#pl-drag-style')) return;
  const st = document.createElement('style'); st.id = 'pl-drag-style';
  // no transitions: the grid is long and a drag repaints it often (PR 166 rules)
  st.textContent = `.pl-ch:not(.pl-offh) .pl-day{cursor:grab;touch-action:none}
.pl-ch:not(.pl-offh) .pl-day .btn,.pl-ch:not(.pl-offh) .pl-day summary{cursor:pointer}
.pl-dn.pl-dh{min-height:24px;border-radius:6px;outline-offset:2px}
.pl-dn .pl-grip{flex:none;align-self:center;color:var(--muted);opacity:.45;margin-right:-1px}
.pl-ch:hover .pl-dn .pl-grip,.pl-dn.pl-dh:focus-visible .pl-grip{opacity:1}
body.pl-dragging,body.pl-dragging *{cursor:grabbing!important;user-select:none!important;-webkit-user-select:none!important}
body.pl-dragging.pl-drag-no,body.pl-dragging.pl-drag-no *{cursor:not-allowed!important}
.pl-grid>.pl-drag-src{opacity:.45}
.pl-grid>.pl-drop-tgt{background:color-mix(in srgb,var(--brand,#0071e3) 9%,var(--panel,#fff))!important;box-shadow:inset 2px 0 0 var(--brand,#0071e3),inset -2px 0 0 var(--brand,#0071e3)}
.pl-grid>.pl-ch.pl-drop-tgt{box-shadow:inset 2px 0 0 var(--brand,#0071e3),inset -2px 0 0 var(--brand,#0071e3),inset 0 2px 0 var(--brand,#0071e3)}
.pl-grid>.pl-drop-no{background:repeating-linear-gradient(135deg,rgba(220,38,38,.05) 0 8px,rgba(220,38,38,.1) 8px 16px)!important}
.pl-wk>button.pl-drop-wk{background:color-mix(in srgb,var(--brand,#0071e3) 16%,transparent);color:var(--brand,#0071e3)}
.pl-ghost{position:fixed;left:0;top:0;z-index:9999;pointer-events:none;max-width:280px;padding:8px 12px;border-radius:10px;background:var(--panel,#fff);color:inherit;border:1px solid var(--line);box-shadow:0 8px 28px rgba(15,23,42,.22);font-size:13px;line-height:1.35}
.pl-ghost b{display:block;font-size:13.5px}.pl-ghost span{display:block;color:var(--muted)}
.pl-ghost .pl-gh-do{color:var(--brand,#0071e3);font-weight:600;margin-top:2px}.pl-ghost.no .pl-gh-do{color:#dc2626}
.pl-ghost kbd{font:inherit;font-size:11.5px;border:1px solid var(--line);border-radius:4px;padding:0 4px}`;
  document.head.appendChild(st);
}
// a short name for a day's plan: its topic, or its unit, or its kind of day
function plDayGist(b, s){ const d = b.days[s] || {}; const t = (typeof plTopicList === 'function' ? plTopicList(d.topic) : String(d.topic || '').split('\n')).filter(Boolean)[0];
  const ty = d.type && (plData().types || []).find(x => x.k === d.type);
  return t || String(d.unit || '').trim() || (ty ? ty.n : '') || (plEmpty(d) ? 'No plan yet' : ''); }
const plDayName = s => `${plDowOf(s)} ${plMDy(s)}`;
// the class day before (dir -1) or after (dir 1) s, within 8 weeks
function plStepDay(s, dir, k){ let t = s; for (let i = 0; i < 56; i++){ t = plAdd(t, dir); if (plClassDay(t, k)) return t; } return ''; }
// the next day after s, within 10 weeks, that has a plan
function plNextPlanned(b, s, k){ let t = s; for (let i = 0; i < 70; i++){ t = plAdd(t, 1); if (plClassDay(t, k) && !plEmpty(b.days[t])) return t; } return ''; }

// Move (swap) or copy the plan on `from` to `to` in course k. Returns false when nothing could change.
function plDayMove(k, from, to, copy){
  if (!from || !to || from === to || !plClassDay(to, k)) return false;
  const b = plBook(k), A = b.days[from], B = b.days[to];
  if (plEmpty(A) && (copy || plEmpty(B))) return false;
  // the days whose unit could change, and the unit each should keep
  const keep = [];
  if (!plEmpty(A)) keep.push([to, plUnitOf(b, from).u]);
  if (!copy && !plEmpty(B)) keep.push([from, plUnitOf(b, to).u]);
  [from, to].forEach(s => { const n = plNextPlanned(b, s, k); if (n && n !== from && n !== to && !keep.some(x => x[0] === n)) keep.push([n, plUnitOf(b, n).u]); });
  const before = {}; [from, to, ...keep.map(x => x[0])].forEach(s => { before[s] = b.days[s] ? clone(b.days[s]) : null; });
  if (copy) b.days[to] = clone(A);
  else { if (plEmpty(A)) delete b.days[to]; else b.days[to] = A; if (plEmpty(B)) delete b.days[from]; else b.days[from] = B; }
  keep.forEach(([s, u]) => { const d = b.days[s]; if (!u || plEmpty(d) || plUnitOf(b, s).u === u) return; d.unit = u; Reflect.deleteProperty(d, 'unitH'); });
  saveSoon(); renderPlan();
  const msg = copy ? `Copied ${plDayName(from)} to ${plDayName(to)}` : plEmpty(B) ? `Moved ${plDayName(from)} to ${plDayName(to)}` : `Swapped ${plDayName(from)} and ${plDayName(to)}`;
  const after = {}; Object.keys(before).forEach(s => { after[s] = b.days[s] ? JSON.stringify(b.days[s]) : null; });
  // one Undo at a time: the last move's offer goes when a new move is made
  if (PLD.t) PLD.t.remove();
  PLD.t = toast(msg, 'success', {label:'Undo', title:'Put the plans back', run:() => {
    const bb = plBook(k);
    // only undo when nothing on those days changed since
    if (Object.keys(after).some(s => (bb.days[s] ? JSON.stringify(bb.days[s]) : null) !== after[s])){ toast('Those days changed since, so they were left as they are'); return; }
    Object.entries(before).forEach(([s, d]) => { if (d) bb.days[s] = d; else delete bb.days[s]; });
    saveSoon(); renderPlan(); toast('Plans put back', 'success'); }});
  return true;
}

/* ----- pointer dragging ----- */
function plDragCols(){ return $$('#plan-root .pl-grid>.pl-ch[data-col]').map(h => ({s:h.dataset.col, off:h.classList.contains('pl-offh'), r:h.getBoundingClientRect()})); }
function plDragMark(cls, s){ $$('#plan-root .' + cls).forEach(el => el.classList.remove(cls)); if (s) $$(`#plan-root .pl-grid>[data-col="${s}"]`).forEach(el => el.classList.add(cls)); }
function plDragGhost(D){
  const b = plBook(D.k), t = D.tgt, alt = D.alt;
  let act = '', no = false;
  if (D.wk) act = D.wk < 0 ? 'Keep holding for the week before' : 'Keep holding for the week after';
  else if (!t) act = 'Drop on another day';
  else if (t.off){ act = `${plOff(t.s) || 'No class'} that day`; no = true; }
  else if (t.s === D.from) act = 'Drop on another day';
  else if (alt) act = `Copy to ${plDayName(t.s)}${plEmpty(b.days[t.s]) ? '' : ' (replaces its plan)'}`;
  else act = plEmpty(b.days[t.s]) ? `Move to ${plDayName(t.s)}` : `Swap with ${plDayName(t.s)}`;
  const alk = isMac() ? 'Option' : 'Alt';
  D.g.className = 'pl-ghost' + (no ? ' no' : '');
  D.g.innerHTML = `<b>${esc(plDayName(D.from))}</b>${D.gist ? `<span>${esc(D.gist)}</span>` : ''}<span class="pl-gh-do">${esc(act)}</span>${alt || no ? '' : `<span>Hold <kbd>${alk}</kbd> to copy</span>`}`;
  document.body.classList.toggle('pl-drag-no', no);
}
function plDragMove(e){
  const D = PLD.d; if (!D) return;
  D.x = e.clientX; D.y = e.clientY; D.alt = e.altKey;
  if (!D.on){ if (Math.hypot(D.x - D.x0, D.y - D.y0) < 5) return; D.on = true; plDragStart(D); }
  // one update a frame, however fast the pointer reports
  if (!D.raf) D.raf = requestAnimationFrame(() => { D.raf = 0; if (PLD.d === D) plDragUpdate(D); });
}
function plDragStart(D){
  document.body.classList.add('pl-dragging');
  const ae = document.activeElement; if (ae && ae.isContentEditable) ae.blur();
  D.g = document.createElement('div'); document.body.appendChild(D.g);
  plDragMark('pl-drag-src', D.from);
}
function plDragUpdate(D){
  const grid = $('#plan-root .pl-grid'); if (!grid) return plDragEnd(false);
  // the week buttons: hold over one to flip the week
  const wb = $$('#plan-root .pl-wk>button[data-n]').find(x => { const r = x.getBoundingClientRect(); return D.x >= r.left - 4 && D.x <= r.right + 4 && D.y >= r.top - 4 && D.y <= r.bottom + 4; });
  const wk = wb ? +wb.dataset.n : 0;
  if (wk !== D.wk){ D.wk = wk; clearTimeout(D.wt); $$('#plan-root .pl-drop-wk').forEach(x => x.classList.remove('pl-drop-wk')); if (wb){ wb.classList.add('pl-drop-wk'); D.wt = setTimeout(() => plDragFlip(D, wk), 650); } }
  let tgt = null;
  if (!wk){ const gr = grid.getBoundingClientRect();
    if (D.y >= gr.top - 40 && D.y <= gr.bottom + 40){ const c = plDragCols().find(c => D.x >= c.r.left && D.x < c.r.right); if (c) tgt = c; }
    // near the grid's sides, scroll it (narrow windows)
    if (grid.scrollWidth > grid.clientWidth + 2){ const dx = D.x < gr.left + 150 ? -12 : D.x > gr.right - 30 ? 12 : 0; if (dx){ grid.scrollLeft += dx; } }
  }
  const key = tgt ? tgt.s : '';
  if (key !== D.key){ D.key = key; plDragMark('pl-drop-tgt', tgt && !tgt.off && tgt.s !== D.from ? tgt.s : ''); plDragMark('pl-drop-no', tgt && tgt.off ? tgt.s : ''); }
  D.tgt = tgt; plDragGhost(D);
  const gw = D.g.offsetWidth, x = Math.min(innerWidth - gw - 8, D.x + 14), y = Math.min(innerHeight - D.g.offsetHeight - 8, D.y + 16);
  D.g.style.transform = `translate(${Math.max(8, x)}px,${Math.max(8, y)}px)`;
}
function plDragFlip(D, n){
  if (PLD.d !== D) return;
  S.ui.planWeek = plAdd(plWeek(), 7 * n); renderPlan();
  D.wk = 0; D.key = null;
  if (plWeek() <= D.from && D.from <= plAdd(plWeek(), 6)) plDragMark('pl-drag-src', D.from);
  // keep flipping while the pointer stays on the button
  plDragUpdate(D);
}
function plDragEnd(drop){
  const D = PLD.d; if (!D) return; PLD.d = null;
  window.removeEventListener('pointermove', plDragMove); window.removeEventListener('pointerup', plDragUp); window.removeEventListener('pointercancel', plDragCancel);
  window.removeEventListener('keydown', plDragKey, true); window.removeEventListener('keyup', plDragKey, true);
  clearTimeout(D.wt); cancelAnimationFrame(D.raf); document.body.classList.remove('pl-dragging', 'pl-drag-no'); if (D.g) D.g.remove();
  ['pl-drag-src', 'pl-drop-tgt', 'pl-drop-no'].forEach(c => plDragMark(c, '')); $$('#plan-root .pl-drop-wk').forEach(x => x.classList.remove('pl-drop-wk'));
  if (!D.on) return;
  // a click right after a drag would open the menu or the day it ended on
  const eat = e => { e.stopPropagation(); e.preventDefault(); }; window.addEventListener('click', eat, true); setTimeout(() => window.removeEventListener('click', eat, true), 0);
  if (!drop || !D.tgt) return;
  // a day with no school says so on the label while dragging, so dropping there just puts the plan back
  if (D.tgt.off || D.tgt.s === D.from || plCourse() !== D.k) return;
  plDayMove(D.k, D.from, D.tgt.s, D.alt);
}
function plDragUp(e){ const D = PLD.d; if (D){ D.alt = e.altKey; D.x = e.clientX; D.y = e.clientY; if (D.on) plDragUpdate(D); } plDragEnd(true); }
function plDragCancel(){ plDragEnd(false); }
function plDragKey(e){ const D = PLD.d; if (!D) return;
  if (e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); plDragEnd(false); return; }
  if (e.key === 'Alt'){ e.preventDefault(); D.alt = e.type === 'keydown'; if (D.on) plDragUpdate(D); } }
document.addEventListener('pointerdown', e => {
  if (e.button || PLD.d || !e.isPrimary) return;
  const t = e.target, h = t.closest && t.closest('#plan-root .pl-grid>.pl-ch[data-col]:not(.pl-offh)'); if (!h) return;
  // the menu, the kind of day and the Daily plan button keep working
  if (t.closest('button, select, summary, input, a, .menu-pop, [contenteditable="true"]')) return;
  if (!t.closest('.pl-day')) return;
  e.preventDefault();
  const s = h.dataset.col, k = plCourse(), b = plBook(k);
  if (plEmpty(b.days[s])){ toast(`${plDayName(s)} has no plan to move yet`); return; }
  PLD.d = {from:s, k, gist:plDayGist(b, s), x0:e.clientX, y0:e.clientY, x:e.clientX, y:e.clientY, on:false, alt:e.altKey, wk:0, key:null, tgt:null};
  // re-rendering the week (flipping weeks) drops pointer capture, so the window listens
  window.addEventListener('pointermove', plDragMove); window.addEventListener('pointerup', plDragUp); window.addEventListener('pointercancel', plDragCancel);
  window.addEventListener('keydown', plDragKey, true); window.addEventListener('keyup', plDragKey, true);
});
// keyboard: ← → on a day's name swaps its plan with the class day before or after
document.addEventListener('keydown', e => {
  const h = e.target && e.target.closest && e.target.closest('#plan-root .pl-dh'); if (!h || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || e.metaKey || e.ctrlKey) return;
  e.preventDefault();
  const k = plCourse(), s = h.dataset.dragDay, t = plStepDay(s, e.key === 'ArrowLeft' ? -1 : 1, k); if (!t) return;
  if (plEmpty(plBook(k).days[s])){ toast(`${plDayName(s)} has no plan to move yet`); return; }
  if (t < plWeek() || t > plAdd(plWeek(), 6)) S.ui.planWeek = plAdd(plWeek(), t < plWeek() ? -7 : 7);
  if (!plDayMove(k, s, t, e.altKey)) renderPlan();
  const n = $(`#plan-root .pl-dh[data-drag-day="${t}"]`); if (n) n.focus();
});
