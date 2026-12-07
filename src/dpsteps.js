/* ---------- Daily plan: every section is a list of items (title and description) ----------
   1.1 Objectives, 1.3 Anticipatory set, 1.4 Procedures, Instructional strategies, 1.5 Differentiation, 1.6 Closure, 1.7 Assessments,
   1.8 Materials, Textbook pages, 1.9 Technology, 2.0 and 2.1 Reflections are lists. Each item has a title and a description (formatted
   text); the anticipatory set, procedures and closure also have minutes, which add up against the period and run in the
   class timer. Standards keep their picker, and Purpose and Rationale stay short text boxes.
   A day keeps the items in d[f + 'Items'] (procedures: d.steps) = [{t, h, m}], and the section's box (d[f], the week
   grid's box) is the item titles, one per line, so the week shows titles and the daily plan holds the details and times.
   A change made in the week grid wins: its lines become the items again, and an item keeps its description and minutes
   while its title stays the same.
   The anticipatory set and closure also show in the week's Lesson structure, as its first and last lines
   ("Anticipatory set: …", "Closure: …", titles joined by "; "). Editing those lines in the grid changes the daily plan's
   items, and deleting one there clears that section. d.structAC lists the sections the lines came from.
   Also here: Reuse (what a section had on other days, most used first), copying another day's plan into empty sections,
   and the printed lists and timed tables. */
const DP_AC = [['ant', 'Anticipatory set'], ['close', 'Closure']];
const DP_QUICK = [['QOD', 5], ['Notes', 15], ['Example problem', 10], ['Practice', 20], ['Lab', 30], ['Review', 15], ['Quiz', 20], ['Exit ticket', 5]];
// the sections that are lists: minutes (counted toward the period), quick-add buttons, the title's gray hint
const DP_LISTS = {
  obj:{one:'objective', ph:'e.g. SWBAT solve for the work done on a system'},
  ant:{min:true, one:'item', ph:'e.g. QOD', quick:[['QOD', 5], ['Warm-up', 5], ['Demo', 5], ['Video', 5]]},
  struct:{min:true, one:'step', ph:'e.g. Notes on work', quick:DP_QUICK, kind:true},
  strat:{one:'strategy', ph:'e.g. Think-pair-share', quick:[['Direct instruction', ''], ['Modeling', ''], ['Guided practice', ''], ['Think-pair-share', ''], ['Whiteboarding', ''], ['Inquiry lab', ''], ['Small groups', '']]},
  diff:{one:'item', ph:'e.g. Guided notes for students who need them', quick:[['Support', ''], ['Extension', '']]},
  close:{min:true, one:'item', ph:'e.g. Exit ticket', quick:[['Exit ticket', 5], ['Summary', 3], ['Reflection', 5]]},
  assess:{one:'item', ph:'e.g. Exit ticket on work', quick:[['Exit ticket', ''], ['Whiteboard check', ''], ['Practice problems', ''], ['Quiz', '']]},
  res:{one:'item', ph:'e.g. Notebook', quick:[['Notebook', ''], ['Pencil', ''], ['Chromebook', ''], ['Calculator', ''], ['Mini-whiteboards', '']]},
  book:{one:'reference', ph:'e.g. Chapter 4, pages 124–130'},
  tech:{one:'item', ph:'e.g. Chromebooks', quick:[['Chromebooks', ''], ['Desmos', ''], ['Google Sheets', ''], ['Projector', '']]},
  notes:{one:'note', ph:'e.g. What worked'},
  refplan:{one:'note', ph:'e.g. Plan more time for practice'},
};
const DP_TIMED = ['ant', 'struct', 'close'];
const dpItemsKey = f => f === 'struct' ? 'steps' : f + 'Items';
const dpTitle = x => String(x.t || '').trim();
const dpStepLine = x => dpTitle(x) || 'Step';
const dpTimedLine = x => `${dpTitle(x) || 'Step'}${+x.m ? ` (${+x.m} min)` : ''}`;
const dpStepsText = st => st.map(dpStepLine).join('\n');
const dpFlat = t => rtPlain(String(t || '')).split('\n').map(l => l.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, '').trim()).filter(Boolean).join('; ');
const dpAcOf = l => { const x = (typeof rtLine === 'function' ? rtLine(l) : l).trim(); for (const [f, n] of DP_AC){ if (x.toLowerCase().startsWith(n.toLowerCase() + ':')) return {f, v:x.slice(n.length + 1).trim()}; } return null; };
function dpSplit(txt){ const ac = {}, rest = []; String(txt || '').split('\n').forEach(l => { const a = dpAcOf(l); if (a) ac[a.f] = a.v; else rest.push(l); }); return {ac, rest:rest.join('\n')}; }
// the grid's lines win: they fill the sections (one item per "; " part), or clear a section whose line was deleted
function dpSyncAC(d){
  if (!d || !String(d.struct || '').trim()) return;
  dpQodMove(d);
  const {ac} = dpSplit(d.struct), had = Array.isArray(d.structAC) ? d.structAC : [];
  DP_AC.forEach(([f]) => {
    if (f in ac){ if (ac[f] !== dpFlat(d[f])){ const v = ac[f].split(/\s*;\s*/).filter(Boolean).join('\n'); if (v) d[f] = v; else Reflect.deleteProperty(d, f); Reflect.deleteProperty(d, f + 'H'); } }
    else if (had.includes(f)){ Reflect.deleteProperty(d, f); Reflect.deleteProperty(d, f + 'H'); Reflect.deleteProperty(d, dpItemsKey(f)); } });
  d.structAC = DP_AC.map(([f]) => f).filter(f => f in ac); if (!d.structAC.length) Reflect.deleteProperty(d, 'structAC');
}
// Plans written before the anticipatory set had its own line kept the opener (QOD, warm-up, bell ringer, do now)
// as the first procedure. Once per day, move it to the anticipatory set when that is empty.
const DP_OPENER = /^(qod|q\.o\.d\.?|question of the day|warm[- ]?up|bell[- ]?ringer|do[- ]now|starter)\b/i;
function dpQodMove(d){
  if (d.acMv) return; d.acMv = 1;
  if (String(d.ant || '').trim() || (Array.isArray(d.structAC) && d.structAC.includes('ant'))) return;
  const st = dpStepsOf(d); if (st.length < 2 || !DP_OPENER.test(dpTitle(st[0]))) return;
  const [x, ...rest] = st;
  d.antItems = [{t:dpTitle(x), h:x.h || '', m:x.m || ''}]; d.ant = dpTitle(x); Reflect.deleteProperty(d, 'antH');
  d.steps = rest; const r = dpStructText(rest, d); d.struct = r.text; Reflect.deleteProperty(d, 'structH');
  if (r.ac.length) d.structAC = r.ac;
}
// the Lesson structure for a day: anticipatory set, the steps, closure
function dpStructText(st, d){
  const ls = [], ac = [];
  DP_AC.forEach(([f, n]) => { if (f === 'close') ls.push(...st.map(dpStepLine)); const v = dpFlat(d[f]); if (v){ ls.push(`${n}: ${v}`); ac.push(f); } });
  return {text:ls.join('\n'), ac};
}
// a section's items: the saved ones while the box still matches their titles, else rebuilt from the box's lines
function dpItemsOf(d, f){
  const st = d && Array.isArray(d[dpItemsKey(f)]) ? d[dpItemsKey(f)] : [], txt = (f === 'struct' ? dpSplit((d && d.struct) || '').rest : String((d && d[f]) || '')).trim();
  if (st.length && dpStepsText(st) === txt) return st;
  const ls = txt.split('\n').map(l => (typeof rtLine === 'function' ? rtLine(l) : rtPlain(l)).trim()).filter(Boolean);
  const parsed = DP_LISTS[f] && DP_LISTS[f].min && typeof ctParse === 'function' ? ls.map(l => ctParse(l)[0] || {n:l, sec:0}) : ls.map(n => ({n, sec:0}));
  return parsed.map(p => { const old = st.find(x => dpTitle(x).toLowerCase() === p.n.toLowerCase());
    return {t:p.n, m:p.sec ? Math.round(p.sec / 60) : old ? old.m : '', h:old ? old.h || '' : ''}; });
}
const dpStepsOf = d => dpItemsOf(d, 'struct');
// A description without empty bullets or lines, and without a first line that only repeats the item's title
// (plans moved over from one big Procedures box kept the title as the description's first line).
function dpHClean(h, t){
  h = String(h || ''); if (!h.trim() || typeof document === 'undefined') return h;
  const box = document.createElement('div'); box.innerHTML = h;
  const norm = v => String(v || '').replace(/[\u200b\u00a0]/g, ' ').replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase();
  const blank = el => !norm(el.textContent) && !el.querySelector('img,.rt-eq');
  box.querySelectorAll('li,p,div').forEach(el => { if (blank(el)) el.remove(); });
  box.querySelectorAll('ul,ol').forEach(el => { if (!el.children.length) el.remove(); });
  const tt = norm(t);
  if (tt){
    // the first line: leading nodes up to the first <br> or block
    const lead = []; let n = box.firstChild;
    while (n && !(n.nodeType === 1 && /^(BR|UL|OL|P|DIV|LI)$/.test(n.nodeName))){ lead.push(n); n = n.nextSibling; }
    const blk = !lead.some(x => norm(x.textContent)) && n && n.nodeType === 1 && /^(P|DIV)$/.test(n.nodeName) ? n : null;
    if (lead.length && norm(lead.map(x => x.textContent).join('')) === tt){ lead.forEach(x => x.remove()); if (box.firstChild && box.firstChild.nodeName === 'BR') box.firstChild.remove(); }
    else if (blk && norm(blk.textContent) === tt) blk.remove();
  }
  while (box.firstChild && (box.firstChild.nodeName === 'BR' || (box.firstChild.nodeType === 3 && !norm(box.firstChild.textContent)))) box.firstChild.remove();
  while (box.lastChild && (box.lastChild.nodeName === 'BR' || (box.lastChild.nodeType === 3 && !norm(box.lastChild.textContent)))) box.lastChild.remove();
  return box.innerHTML;
}
const dpHasTimed = d => !!d && DP_TIMED.some(f => (Array.isArray(d[dpItemsKey(f)]) && d[dpItemsKey(f)].length) || (f !== 'struct' && String(d[f] || '').trim()));
// the day's plan with minutes, for the class timer and sub plans: anticipatory set, steps, closure
function dpTimedText(d){
  if (!d || !(Array.isArray(d.steps) && d.steps.length || DP_AC.some(([f]) => Array.isArray(d[dpItemsKey(f)]) && d[dpItemsKey(f)].length))) return String((d && d.struct) || '');
  return DP_TIMED.flatMap(f => dpItemsOf(d, f).map(dpTimedLine)).join('\n');
}
const dpPeriod = () => { const c = typeof plMeet === 'function' ? plMeet().min : 0; if (c) return c; const m = String(dpDefaults().dur || '').match(/\d+/); return m ? +m[0] : 50; };
function dpStepRow(x, f){
  const o = DP_LISTS[f] || DP_LISTS.struct, one = o.one || 'item';
  return `<div class="dp-step"><div class="dp-st-top">
    <span class="dp-grip" title="Drag to move this ${one}" aria-hidden="true">⠿</span><b class="dp-num"></b>
    <input class="inp dp-st-t" value="${esc(x.t || '')}" placeholder="Title, ${esc(o.ph || '')}" aria-label="Title">
    ${o.min ? `<input class="inp dp-st-m" type="number" min="0" max="300" step="1" value="${esc(x.m === 0 ? '0' : x.m || '')}" aria-label="Minutes"><span class="help">min</span><span class="dp-clock help"></span>` : ''}
    <span class="dp-st-btns"><button type="button" class="btn sm" data-st="up" title="Move up" aria-label="Move up">↑</button><button type="button" class="btn sm" data-st="down" title="Move down" aria-label="Move down">↓</button><button type="button" class="btn sm" data-st="dup" title="Duplicate" aria-label="Duplicate">⧉</button><button type="button" class="btn sm" data-st="del" title="Remove" aria-label="Remove">✕</button></span></div>
    <div class="inp rt-ed dp-st-h${dpHClean(x.h, x.t).trim() ? '' : ' rt-empty'}" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Description" data-ph="${f === 'struct' ? 'What happens: what you do, what students do, questions to ask' : 'Description (optional)'}">${dpHClean(x.h, x.t)}</div></div>`;
}
// a section as a list: its label (with Reuse), the items, add buttons; the procedures also get the minutes bar
function dpListHTML(d, s, f, label, shared, note){
  const o = DP_LISTS[f], ty = f === 'struct' ? (plData().types.find(t => t.k === d.type) || {}) : {};
  // label null: the dialog's section card already shows the name, the week link and Reuse
  return `<div class="fld dp-sec" data-sec="${f}">${label === null ? '' : `<span class="fld-l">${esc(label)}${shared ? ` <span class="help">(${esc(shared)})</span>` : ''}${typeof dpReuseBtn === 'function' && f !== 'struct' ? dpReuseBtn(f, s) : ''}</span>`}
    <div class="dp-steps" data-list="${f}">${dpItemsOf(d, f).map(x => dpStepRow(x, f)).join('')}</div>
    <div class="dp-st-add"><button type="button" class="btn sm dp-add1" data-st="add">+ Add ${esc(o.one || 'item')}</button>
      ${(o.quick || []).map(([t, m]) => `<button type="button" class="btn sm dp-qk" data-st="quick" data-t="${esc(t)}" data-m="${m}">+ ${esc(t)}</button>`).join('')}
      ${ty.struct ? `<button type="button" class="btn sm dp-qk" data-st="kind" title="Add the steps of this kind of day: ${esc(ty.n)}">+ ${esc(ty.n)} steps</button>` : ''}</div>
    ${note ? `<p class="help m-0 mt-1">${note}</p>` : ''}
    ${f === 'struct' ? '<div class="dp-tot"><div class="dp-totbar"><i></i></div><span class="dp-tot-t"></span></div>' : ''}</div>`;
}
// numbers, minutes from the start of class (anticipatory set, then procedures, then closure), the total against the period
function dpStepsSync(root){
  let t = 0; const per = dpPeriod();
  $$('.dp-steps[data-list]', root).forEach(box => $$('.dp-step', box).forEach((row, i) => { $('.dp-num', row).textContent = i + 1 + '.'; }));
  DP_TIMED.forEach(f => { const box = $(`.dp-steps[data-list="${f}"]`, root); if (!box) return;
    $$('.dp-step', box).forEach(row => { const mi = $('.dp-st-m', row), m = mi ? +mi.value || 0 : 0, c = $('.dp-clock', row); if (c) c.textContent = m ? `${t}–${t + m} min` : ''; t += m; }); });
  const tot = $('.dp-tot', root); if (!tot) return;
  $('.dp-totbar i', tot).style.width = Math.min(100, per ? t / per * 100 : 0) + '%';
  tot.classList.toggle('over', t > per); tot.classList.toggle('under', t > 0 && t < per);
  $('.dp-tot-t', tot).textContent = (t ? `${t} of ${per} minutes planned${t > per ? `: ${t - per} over` : t < per ? `: ${per - t} left` : ': right on time'}` : `No minutes yet. Your period is ${per} minutes.`) + ' (anticipatory set, procedures and closure)';
}
const dpListRead = (root, f) => $$(`.dp-steps[data-list="${f}"] .dp-step`, root).map(row => { const mi = $('.dp-st-m', row);
  return {t:$('.dp-st-t', row).value.trim(), m:!mi || mi.value === '' ? '' : Math.max(0, Math.round(+mi.value || 0)), h:rtClean($('.dp-st-h', row).innerHTML)}; })
  .filter(x => x.t || x.m || x.h.replace(/<br>/g, '').trim());
// every list on the dialog: {f: items}
const dpListsRead = root => Object.fromEntries($$('.dp-steps[data-list]', root).map(b => [b.dataset.list, dpListRead(root, b.dataset.list)]));
const dpStepsRead = root => dpListRead(root, 'struct');
// save a section's items on the day: items, and the box (the week's) as their titles
function dpListSave(day, f, items){
  if (f === 'struct') return;
  Reflect.deleteProperty(day, f + 'H');
  if (items.length){ day[dpItemsKey(f)] = items; day[f] = dpStepsText(items); } else { Reflect.deleteProperty(day, dpItemsKey(f)); Reflect.deleteProperty(day, f); }
}
function dpListAdd(root, f, x, after){
  const box = $(`.dp-steps[data-list="${f}"]`, root); if (!box) return null;
  const tmp = document.createElement('div'); tmp.innerHTML = dpStepRow(x, f); const row = tmp.firstElementChild;
  if (after) after.after(row); else box.appendChild(row); dpStepsSync(root); return row;
}
function dpStepsWire(root, d){
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-st]'); if (!b || !root.contains(b)) return;
    const sec = b.closest('.dp-sec'); if (!sec) return; const f = sec.dataset.sec, row = b.closest('.dp-step'), k = b.dataset.st;
    if (k === 'add'){ $('.dp-st-t', dpListAdd(root, f, {t:'', m:'', h:''})).focus(); return; }
    if (k === 'quick'){ dpListAdd(root, f, {t:b.dataset.t, m:b.dataset.m === '' ? '' : +b.dataset.m, h:''}); return; }
    if (k === 'kind'){ const ty = plData().types.find(t => t.k === d.type); if (ty) dpItemsOf({struct:ty.struct}, 'struct').forEach(x => dpListAdd(root, f, x)); return; }
    if (!row) return;
    if (k === 'up' && row.previousElementSibling) row.previousElementSibling.before(row);
    if (k === 'down' && row.nextElementSibling) row.nextElementSibling.after(row);
    if (k === 'dup'){ const mi = $('.dp-st-m', row); dpListAdd(root, f, {t:$('.dp-st-t', row).value, m:mi ? mi.value : '', h:$('.dp-st-h', row).innerHTML}, row); return; }
    if (k === 'del') row.remove();
    dpStepsSync(root);
  });
  root.addEventListener('input', e => { if (e.target.closest && e.target.closest('.dp-steps')) dpStepsSync(root); });
  // drag an item by its handle, within its own section
  let drag = null;
  root.addEventListener('mousedown', e => { const g = e.target.closest && e.target.closest('.dp-grip'); if (g) g.closest('.dp-step').draggable = true; });
  root.addEventListener('dragstart', e => { drag = e.target.closest && e.target.closest('.dp-step'); if (!drag) return; drag.classList.add('drag'); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', ''); } catch {} });
  root.addEventListener('dragover', e => { if (!drag) return; const over = e.target.closest && e.target.closest('.dp-step'); if (!over || over === drag || over.parentElement !== drag.parentElement) return; e.preventDefault(); const r = over.getBoundingClientRect(); if (e.clientY < r.top + r.height / 2) over.before(drag); else over.after(drag); });
  root.addEventListener('dragend', () => { if (drag){ drag.classList.remove('drag'); drag.draggable = false; } drag = null; dpStepsSync(root); });
  dpStepsSync(root);
}
// printed: timed sections as a table (minutes from the start of class), the others as titles with descriptions
function dpListPrint(b, s, f){
  const d = b.days[s] || {}, st = dpItemsOf(d, f); if (!st.length) return '';
  const o = DP_LISTS[f] || {};
  if (!st.some(x => +x.m || String(x.h || '').trim())) return '';
  if (o.min){
    let t = 0; for (const g of DP_TIMED){ if (g === f) break; t += dpItemsOf(d, g).reduce((a, x) => a + (+x.m || 0), 0); }
    const t0 = t, label = f === 'struct' ? 'Step' : 'Item';
    const row = (x, i) => { const m = +x.m || 0, from = m ? `${t}–${t + m}` : ''; t += m; const h = dpHClean(x.h, x.t);
      return `<tr><td>${i + 1}</td><td><b>${esc(x.t || label)}</b>${h.trim() ? `<div class="dp-proc-h">${h}</div>` : ''}</td><td>${m || ''}</td><td>${from}</td></tr>`; };
    const body = st.slice(0, -1).map(row).join(''), last = row(st[st.length - 1], st.length - 1);
    return `<table class="dp-proc"><thead class="dp-proc-hd"><tr><th style="width:6%">#</th><th>${label}</th><th style="width:13%">Minutes</th><th style="width:15%">From the start</th></tr></thead>${body ? `<tbody>${body}</tbody>` : ''}<tbody class="dp-proc-end">${last}
      ${t - t0 ? `<tr class="dp-proc-tot"><td></td><td>Total</td><td>${t - t0}</td><td>${f === 'close' ? `${t} of ${dpPeriod()}` : ''}</td></tr>` : ''}</tbody></table>`;
  }
  return `<ol class="dp-items">${st.map(x => { const h = dpHClean(x.h, x.t); return `<li><b>${esc(x.t || '')}</b>${h.trim() ? `<div class="dp-proc-h">${h}</div>` : ''}</li>`; }).join('')}</ol>`;
}
const dpStepsPrint = d => dpListPrint({days:{x:d}}, 'x', 'struct');

/* ---------- Reuse: what a section had on other days ---------- */
const DP_REUSE = ['purpose', 'rationale', 'obj', 'ant', 'strat', 'diff', 'close', 'assess', 'res', 'book', 'tech', 'refplan'];
function dpPast(f, skip){
  const m = new Map();
  Object.values(plData().plans || {}).forEach(bk => Object.entries((bk && bk.days) || {}).forEach(([s, d]) => {
    if (s === skip || !d || !String(d[f] || '').trim()) return;
    const key = rtPlain(d[f]).replace(/\s+/g, ' ').trim().toLowerCase(), o = m.get(key) || {t:d[f], h:rtHTMLOf(d, f), d, n:0, last:''};
    o.n++; if (s > o.last){ o.last = s; o.t = d[f]; o.h = rtHTMLOf(d, f); o.d = d; } m.set(key, o); }));
  return [...m.values()].sort((a, b) => b.n - a.n || (b.last > a.last ? 1 : -1)).slice(0, 15);
}
function dpReuseBtn(f, s){ return DP_REUSE.includes(f) ? ` <span class="dp-ru"><button type="button" class="btn sm pl-mini" data-ru="${f}" data-d="${s}" title="What this section had on other days">Reuse</button><span class="dp-ru-pop" hidden></span></span>` : ''; }
function dpReuseWire(root, s){
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-ru]');
    if (b){ const pop = b.nextElementSibling, open = pop.hidden; $$('.dp-ru-pop', root).forEach(p => { p.hidden = true; }); if (!open) return;
      const list = dpPast(b.dataset.ru, s);
      pop.innerHTML = list.length ? list.map((x, i) => `<button type="button" class="dp-ru-i" data-i="${i}"><span>${esc(rtPlain(x.t).replace(/\n/g, '; ').slice(0, 140))}</span><i>${x.n} day${x.n === 1 ? '' : 's'}</i></button>`).join('') : '<p class="help m-0">Nothing written for this section on other days yet.</p>';
      pop.hidden = false; pop.__list = list; return; }
    const it = e.target.closest('.dp-ru-i');
    if (it){ const pop = it.closest('.dp-ru-pop'), x = pop.__list[+it.dataset.i], f = pop.previousElementSibling.dataset.ru;
      if (DP_LISTS[f] && $(`.dp-steps[data-list="${f}"]`, root)) dpItemsOf(x.d, f).forEach(y => dpListAdd(root, f, Object.assign({}, y)));
      else { const ed = $(`.rt-ed[data-f="${f}"]`, root); if (ed){ ed.innerHTML = ed.textContent.trim() ? ed.innerHTML + '<br>' + x.h : x.h; ed.classList.remove('rt-empty'); } }
      pop.hidden = true; return; }
    if (!e.target.closest('.dp-ru-pop')) $$('.dp-ru-pop', root).forEach(p => { p.hidden = true; });
  });
}
// another day's daily plan into the sections still empty here (nothing is saved until Save)
function dpCopyIn(root, from, k){
  const src = plBook(k).days[from]; if (!src){ toast('That day has no plan', ''); return; }
  let n = 0;
  ['purpose', 'rationale'].forEach(f => { const ed = $(`.rt-ed[data-f="${f}"]`, root); if (!ed || ed.textContent.trim() || !String(src[f] || '').trim()) return; ed.innerHTML = rtHTMLOf(src, f); ed.classList.remove('rt-empty'); n++; });
  $$('.dp-steps[data-list]', root).forEach(box => { const f = box.dataset.list; if (dpListRead(root, f).length) return; const st = dpItemsOf(src, f); if (!st.length) return;
    box.innerHTML = st.map(x => dpStepRow(x, f)).join(''); n++; });
  dpStepsSync(root);
  toast(n ? `Copied ${n} section${n === 1 ? '' : 's'} from ${dpDayName(from)}. Sections you had written stay.` : 'Nothing to copy: the sections here are already written, or that day’s are empty.', n ? 'success' : '');
}
const DP_STEPS_CSS = `.dp-steps{display:grid;gap:6px}
.dp-step{border:1px solid var(--line);border-radius:10px;padding:4px 6px 4px 4px;background:var(--panel,#fff);display:grid;gap:0;transition:border-color .12s,box-shadow .12s}.dp-step.drag{opacity:.5}
.dp-step:hover{border-color:rgba(118,118,128,.35)}.dp-step:focus-within{border-color:var(--brand,#0071e3);box-shadow:0 0 0 3px rgba(0,113,227,.12)}
.dp-st-top{display:flex;align-items:center;gap:4px;flex-wrap:wrap}.dp-grip{cursor:grab;color:#a1a7b3;font-size:15px;padding:0 2px;user-select:none;opacity:0;transition:opacity .12s}.dp-step:hover .dp-grip{opacity:1}
.dp-num{min-width:20px;text-align:right;font-size:13px;font-weight:600;color:var(--muted);font-variant-numeric:tabular-nums}
.dp-st-t{flex:1;min-width:180px;font-weight:600;border-color:transparent!important;background:transparent!important;box-shadow:none!important;min-height:34px;padding:4px 8px}
.dp-st-m{width:58px;min-height:30px;padding:2px 6px;text-align:right;font-variant-numeric:tabular-nums}.dp-clock{min-width:78px;font-variant-numeric:tabular-nums}
.dp-st-btns{display:inline-flex;gap:0;opacity:0;transition:opacity .12s}.dp-step:hover .dp-st-btns,.dp-step:focus-within .dp-st-btns{opacity:1}
.dp-st-btns .btn{min-width:28px;min-height:28px;padding:0 6px;border-color:transparent;background:transparent;color:var(--muted)}.dp-st-btns .btn:hover{background:rgba(118,118,128,.12);color:inherit}
@media (hover:none){.dp-grip,.dp-st-btns{opacity:1}}
.dp-st-h{min-height:0;font-size:13.5px;border-color:transparent!important;background:transparent!important;box-shadow:none!important;padding:0 8px 6px 34px;color:inherit}
.dp-st-h.rt-empty:not(:focus)::before{color:#a1a7b3}
.dp-st-add{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;align-items:center}
.dp-st-add .dp-add1{font-weight:600;color:var(--brand,#0071e3);border-color:transparent;background:rgba(0,113,227,.08)}.dp-st-add .dp-add1:hover{background:rgba(0,113,227,.14)}
.dp-st-add .dp-qk{border-radius:99px;font-size:12.5px;min-height:28px;padding:2px 10px;color:var(--muted);background:transparent}.dp-st-add .dp-qk:hover{color:inherit;border-color:rgba(118,118,128,.45)}
.dp-tot{display:flex;align-items:center;gap:10px;margin-top:10px;font-size:13px;color:var(--muted)}.dp-totbar{flex:0 0 220px;height:6px;border-radius:99px;background:rgba(118,118,128,.16);overflow:hidden}.dp-totbar i{display:block;height:100%;background:#34c759;border-radius:99px}
.dp-tot.under .dp-totbar i{background:var(--brand,#0071e3)}.dp-tot.over .dp-totbar i{background:#ff3b30}.dp-tot.over .dp-tot-t{color:#d70015;font-weight:600}
.dp-ru{position:relative;display:inline-block;margin-left:4px}.dp-card-h .dp-ru-pop{left:auto;right:0}.dp-ru-pop{position:absolute;z-index:30;top:28px;left:0;width:380px;max-height:300px;overflow:auto;background:var(--panel,#fff);border:1px solid var(--line);border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,.14);padding:6px;display:grid;gap:4px;font-weight:400}
.dp-ru-i{display:flex;justify-content:space-between;gap:8px;text-align:left;border:0;background:transparent;border-radius:6px;padding:6px 8px;cursor:pointer;font:inherit;font-size:13px;color:inherit}.dp-ru-i:hover{background:var(--soft,#eef2f7)}.dp-ru-i i{font-style:normal;color:#5b6475;white-space:nowrap}
.dp-tools{display:flex;flex-wrap:wrap;align-items:center;gap:6px}`;
