/* ---------- Daily plan: Procedures as steps, and helpers for writing a day's plan faster ----------
   1.4 Procedures is a list of steps, each with a title, minutes and a description (formatted text). A day keeps them in
   d.steps = [{t, m, h}], and its Lesson structure (d.struct, the week grid's box) is kept as one line per step,
   "Title (N min)", so the week grid, Home, sub plans and the class timer read the same plan. A change made in the week grid
   wins: its lines become the steps again, and a step keeps its description while its title stays the same.
   Also here: Reuse (text a section had on other days, most used first), copying another day's daily plan into empty
   boxes, and the procedures table on the printed plan with each step's minutes from the start of class. */
/* The anticipatory set and closure show in the week's Lesson structure too, as its first and last lines
   ("Anticipatory set: …", "Closure: …"), so the week grid has the whole lesson. Editing those lines in the grid changes the
   daily plan's boxes (as plain text), and deleting one there clears the box. d.structAC lists the boxes the lines came from. */
const DP_AC = [['ant', 'Anticipatory set'], ['close', 'Closure']];
const dpFlat = t => rtPlain(String(t || '')).split('\n').map(l => l.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, '').trim()).filter(Boolean).join('; ');
const dpAcOf = l => { const x = (typeof rtLine === 'function' ? rtLine(l) : l).trim(); for (const [f, n] of DP_AC){ if (x.toLowerCase().startsWith(n.toLowerCase() + ':')) return {f, v:x.slice(n.length + 1).trim()}; } return null; };
function dpSplit(txt){ const ac = {}, rest = []; String(txt || '').split('\n').forEach(l => { const a = dpAcOf(l); if (a) ac[a.f] = a.v; else rest.push(l); }); return {ac, rest:rest.join('\n')}; }
// the grid's lines win: they fill the boxes, or clear a box whose line was deleted
function dpSyncAC(d){
  if (!d || !String(d.struct || '').trim()) return;
  const {ac} = dpSplit(d.struct), had = Array.isArray(d.structAC) ? d.structAC : [];
  DP_AC.forEach(([f]) => {
    if (f in ac){ if (ac[f] !== dpFlat(d[f])){ if (ac[f]) d[f] = ac[f]; else Reflect.deleteProperty(d, f); Reflect.deleteProperty(d, f + 'H'); } }
    else if (had.includes(f)){ Reflect.deleteProperty(d, f); Reflect.deleteProperty(d, f + 'H'); } });
  d.structAC = DP_AC.map(([f]) => f).filter(f => f in ac); if (!d.structAC.length) Reflect.deleteProperty(d, 'structAC');
}
// the Lesson structure for a day: anticipatory set, the steps, closure
function dpStructText(st, d){
  const ls = [], ac = [];
  DP_AC.forEach(([f, n]) => { if (f === 'close') ls.push(...st.map(dpStepLine)); const v = dpFlat(d[f]); if (v){ ls.push(`${n}: ${v}`); ac.push(f); } });
  return {text:ls.join('\n'), ac};
}
// the week shows only each step's title; the minutes and descriptions live in the daily plan
const dpStepLine = x => String(x.t || '').trim() || 'Step';
const dpTimedLine = x => `${String(x.t || '').trim() || 'Step'}${+x.m ? ` (${+x.m} min)` : ''}`;
// the day's plan with minutes, for the class timer and sub plans: the steps when there are any, else the Lesson structure
function dpTimedText(d, withAC){
  if (!d || !Array.isArray(d.steps) || !d.steps.length) return String((d && d.struct) || '');
  const {ac} = dpSplit(d.struct || ''), ls = dpStepsOf(d).map(dpTimedLine);
  if (withAC){ if (ac.ant) ls.unshift(`Anticipatory set: ${ac.ant}`); if (ac.close) ls.push(`Closure: ${ac.close}`); }
  return ls.join('\n');
}
const dpStepsText = st => st.map(dpStepLine).join('\n');
function dpStepsOf(d){
  const st = d && Array.isArray(d.steps) ? d.steps : [], txt = dpSplit((d && d.struct) || '').rest.trim();
  if (st.length && dpStepsText(st) === txt) return st;
  const lines = txt.split('\n').map(l => (typeof rtLine === 'function' ? rtLine(l) : l).trim()).filter(Boolean).join('\n');
  return (typeof ctParse === 'function' ? ctParse(lines) : lines.split('\n').map(n => ({n, sec:0}))).map(p => {
    const old = st.find(x => String(x.t || '').trim().toLowerCase() === p.n.toLowerCase());
    return {t:p.n, m:p.sec ? Math.round(p.sec / 60) : old ? old.m : '', h:old ? old.h || '' : ''}; });
}
const dpPeriod = () => { const m = String(dpDefaults().dur || '').match(/\d+/); return m ? +m[0] : 50; };
const DP_QUICK = [['QOD', 5], ['Notes', 15], ['Example problem', 10], ['Practice', 20], ['Lab', 30], ['Review', 15], ['Quiz', 20], ['Exit ticket', 5]];
function dpStepRow(x){
  return `<div class="dp-step"><div class="dp-st-top">
    <span class="dp-grip" title="Drag to move this step" aria-hidden="true">⠿</span><b class="dp-num"></b>
    <input class="inp dp-st-t" value="${esc(x.t || '')}" placeholder="Step title, e.g. Notes on work" aria-label="Step title">
    <input class="inp dp-st-m" type="number" min="0" max="300" step="1" value="${esc(x.m === 0 ? '0' : x.m || '')}" aria-label="Minutes"><span class="help">min</span>
    <span class="dp-clock help"></span>
    <span class="dp-st-btns"><button type="button" class="btn sm" data-st="up" title="Move up" aria-label="Move up">↑</button><button type="button" class="btn sm" data-st="down" title="Move down" aria-label="Move down">↓</button><button type="button" class="btn sm" data-st="dup" title="Duplicate" aria-label="Duplicate">⧉</button><button type="button" class="btn sm" data-st="del" title="Remove" aria-label="Remove">✕</button></span></div>
    <div class="inp rt-ed dp-st-h${String(x.h || '').trim() ? '' : ' rt-empty'}" contenteditable="true" role="textbox" aria-multiline="true" aria-label="What happens in this step" data-ph="What happens: what you do, what students do, questions to ask">${x.h || ''}</div></div>`;
}
function dpStepsHTML(d, s){
  const ty = (plData().types.find(t => t.k === d.type) || {});
  return `<div class="fld"><span class="fld-l">1.4 Procedures <span class="help">(same as Lesson structure in the week)</span></span>
    <div class="dp-steps" id="dp-steps">${dpStepsOf(d).map(dpStepRow).join('')}</div>
    <div class="dp-st-add"><button type="button" class="btn sm primary" data-st="add">+ Add step</button>
      ${DP_QUICK.map(([t, m]) => `<button type="button" class="btn sm" data-st="quick" data-t="${esc(t)}" data-m="${m}">+ ${esc(t)}</button>`).join('')}
      ${ty.struct ? `<button type="button" class="btn sm" data-st="kind" title="Add the steps of this kind of day: ${esc(ty.n)}">+ ${esc(ty.n)} steps</button>` : ''}</div>
    <div class="dp-tot"><div class="dp-totbar"><i></i></div><span class="dp-tot-t"></span></div></div>`;
}
// numbers, each step's minutes from the start of class, and the total against the period
function dpStepsSync(root){
  const box = $('#dp-steps', root); if (!box) return;
  let t = 0; const per = dpPeriod();
  $$('.dp-step', box).forEach((row, i) => { $('.dp-num', row).textContent = i + 1 + '.'; const m = +$('.dp-st-m', row).value || 0; $('.dp-clock', row).textContent = m ? `${t}–${t + m} min` : ''; t += m; });
  const tot = $('.dp-tot', root); if (!tot) return;
  $('.dp-totbar i', tot).style.width = Math.min(100, per ? t / per * 100 : 0) + '%';
  tot.classList.toggle('over', t > per); tot.classList.toggle('under', t > 0 && t < per);
  $('.dp-tot-t', tot).textContent = t ? `${t} of ${per} minutes planned${t > per ? `: ${t - per} over` : t < per ? `: ${per - t} left` : ': right on time'}` : `No minutes yet. Your period is ${per} minutes.`;
}
const dpStepsRead = root => $$('#dp-steps .dp-step', root).map(row => ({t:$('.dp-st-t', row).value.trim(), m:$('.dp-st-m', row).value === '' ? '' : Math.max(0, Math.round(+$('.dp-st-m', row).value || 0)), h:rtClean($('.dp-st-h', row).innerHTML)}))
  .filter(x => x.t || x.m || x.h.replace(/<br>/g, '').trim());
function dpStepsWire(root, d){
  const box = $('#dp-steps', root); if (!box) return;
  const add = (x, after) => { const tmp = document.createElement('div'); tmp.innerHTML = dpStepRow(x); const row = tmp.firstElementChild; if (after) after.after(row); else box.appendChild(row); dpStepsSync(root); return row; };
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-st]'); if (!b || !root.contains(b)) return;
    const row = b.closest('.dp-step'), k = b.dataset.st;
    if (k === 'add'){ $('.dp-st-t', add({t:'', m:'', h:''})).focus(); return; }
    if (k === 'quick'){ add({t:b.dataset.t, m:+b.dataset.m, h:''}); return; }
    if (k === 'kind'){ const ty = plData().types.find(t => t.k === d.type); if (ty) dpStepsOf({struct:ty.struct}).forEach(x => add(x)); return; }
    if (!row) return;
    if (k === 'up' && row.previousElementSibling) row.previousElementSibling.before(row);
    if (k === 'down' && row.nextElementSibling) row.nextElementSibling.after(row);
    if (k === 'dup'){ add({t:$('.dp-st-t', row).value, m:$('.dp-st-m', row).value, h:$('.dp-st-h', row).innerHTML}, row); return; }
    if (k === 'del') row.remove();
    dpStepsSync(root);
  });
  root.addEventListener('input', e => { if (e.target.closest && e.target.closest('#dp-steps')) dpStepsSync(root); });
  // drag a step by its handle
  let drag = null;
  box.addEventListener('mousedown', e => { const g = e.target.closest('.dp-grip'); if (g) g.closest('.dp-step').draggable = true; });
  box.addEventListener('dragstart', e => { drag = e.target.closest('.dp-step'); if (!drag) return; drag.classList.add('drag'); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', ''); } catch {} });
  box.addEventListener('dragover', e => { if (!drag) return; e.preventDefault(); const over = e.target.closest('.dp-step'); if (!over || over === drag) return; const r = over.getBoundingClientRect(); if (e.clientY < r.top + r.height / 2) over.before(drag); else over.after(drag); });
  box.addEventListener('dragend', () => { if (drag){ drag.classList.remove('drag'); drag.draggable = false; } drag = null; dpStepsSync(root); });
  dpStepsSync(root);
}
// the procedures on the printed plan: a table with minutes from the start of class and a description under each step
function dpStepsPrint(d){
  const st = dpStepsOf(d); if (!st.length) return '';
  if (!st.some(x => +x.m || String(x.h || '').trim())) return '';
  let t = 0;
  return `<table class="dp-proc"><thead><tr><th style="width:6%">#</th><th>Step</th><th style="width:13%">Minutes</th><th style="width:15%">From the start</th></tr></thead><tbody>${st.map((x, i) => { const m = +x.m || 0, from = m ? `${t}–${t + m}` : ''; t += m;
    return `<tr><td>${i + 1}</td><td><b>${esc(x.t || 'Step')}</b>${String(x.h || '').trim() ? `<div class="dp-proc-h">${x.h}</div>` : ''}</td><td>${m || ''}</td><td>${from}</td></tr>`; }).join('')}
    <tr class="dp-proc-tot"><td></td><td>Total</td><td>${t}</td><td>of ${dpPeriod()}</td></tr></tbody></table>`;
}

/* ---------- Reuse: what a section said on other days ---------- */
const DP_REUSE = ['purpose', 'rationale', 'ant', 'diff', 'close', 'assess', 'tech', 'refplan'];
function dpPast(f, skip){
  const m = new Map();
  Object.values(plData().plans || {}).forEach(bk => Object.entries((bk && bk.days) || {}).forEach(([s, d]) => {
    if (s === skip || !d || !String(d[f] || '').trim()) return;
    const key = rtPlain(d[f]).replace(/\s+/g, ' ').trim().toLowerCase(), o = m.get(key) || {t:d[f], h:rtHTMLOf(d, f), n:0, last:''};
    o.n++; if (s > o.last){ o.last = s; o.t = d[f]; o.h = rtHTMLOf(d, f); } m.set(key, o); }));
  return [...m.values()].sort((a, b) => b.n - a.n || (b.last > a.last ? 1 : -1)).slice(0, 15);
}
function dpReuseBtn(f, s){ return DP_REUSE.includes(f) ? ` <span class="dp-ru"><button type="button" class="btn sm pl-mini" data-ru="${f}" data-d="${s}" title="Text this section had on other days">Reuse</button><span class="dp-ru-pop" hidden></span></span>` : ''; }
function dpReuseWire(root, s){
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-ru]');
    if (b){ const pop = b.nextElementSibling, open = pop.hidden; $$('.dp-ru-pop', root).forEach(p => { p.hidden = true; }); if (!open) return;
      const list = dpPast(b.dataset.ru, s);
      pop.innerHTML = list.length ? list.map((x, i) => `<button type="button" class="dp-ru-i" data-i="${i}"><span>${esc(rtPlain(x.t).slice(0, 140))}</span><i>${x.n} day${x.n === 1 ? '' : 's'}</i></button>`).join('') : '<p class="help m-0">Nothing written for this section on other days yet.</p>';
      pop.hidden = false; pop.__list = list; return; }
    const it = e.target.closest('.dp-ru-i');
    if (it){ const pop = it.closest('.dp-ru-pop'), x = pop.__list[+it.dataset.i], f = pop.previousElementSibling.dataset.ru, ed = $(`.rt-ed[data-f="${f}"]`, root);
      if (ed){ ed.innerHTML = ed.textContent.trim() ? ed.innerHTML + '<br>' + x.h : x.h; ed.classList.remove('rt-empty'); }
      pop.hidden = true; return; }
    if (!e.target.closest('.dp-ru-pop')) $$('.dp-ru-pop', root).forEach(p => { p.hidden = true; });
  });
}
// another day's daily plan into the boxes still empty here (nothing is saved until Save)
function dpCopyIn(root, from, k){
  const src = plBook(k).days[from]; if (!src){ toast('That day has no plan', ''); return; }
  let n = 0;
  DP_REUSE.concat(['obj', 'close']).forEach(f => { const ed = $(`.rt-ed[data-f="${f}"]`, root); if (!ed || ed.textContent.trim() || !String(src[f] || '').trim()) return; ed.innerHTML = rtHTMLOf(src, f); ed.classList.remove('rt-empty'); n++; });
  const box = $('#dp-steps', root);
  if (box && !dpStepsRead(root).length){ const st = dpStepsOf(src); if (st.length){ box.innerHTML = st.map(dpStepRow).join(''); dpStepsSync(root); n++; } }
  toast(n ? `Copied ${n} section${n === 1 ? '' : 's'} from ${dpDayName(from)}. Boxes you had written stay.` : 'Nothing to copy: the boxes here are already written, or that day’s are empty.', n ? 'success' : '');
}
const DP_STEPS_CSS = `.dp-steps{display:grid;gap:8px}
.dp-step{border:1px solid var(--line);border-radius:10px;padding:8px;background:var(--panel,#fff);display:grid;gap:6px}.dp-step.drag{opacity:.5}
.dp-st-top{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.dp-grip{cursor:grab;color:#8a93a3;font-size:16px;padding:0 2px;user-select:none}.dp-num{min-width:22px}
.dp-st-t{flex:1;min-width:180px;font-weight:600}.dp-st-m{width:64px}.dp-clock{min-width:78px}.dp-st-btns{display:inline-flex;gap:2px}.dp-st-btns .btn{min-width:30px;padding:0 6px}
.dp-st-h{min-height:2.4em;font-size:14px}
.dp-st-add{display:flex;flex-wrap:wrap;gap:4px;margin-top:8px}
.dp-tot{display:flex;align-items:center;gap:10px;margin-top:8px;font-size:13px}.dp-totbar{flex:0 0 220px;height:8px;border-radius:99px;background:var(--soft,#eef2f7);overflow:hidden}.dp-totbar i{display:block;height:100%;background:#2e7d32;border-radius:99px}
.dp-tot.under .dp-totbar i{background:#0b57d0}.dp-tot.over .dp-totbar i{background:#c62828}.dp-tot.over .dp-tot-t{color:#c62828;font-weight:600}
.dp-ru{position:relative;display:inline-block;margin-left:4px}.dp-ru-pop{position:absolute;z-index:30;top:28px;left:0;width:380px;max-height:300px;overflow:auto;background:var(--panel,#fff);border:1px solid var(--line);border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,.14);padding:6px;display:grid;gap:4px;font-weight:400}
.dp-ru-i{display:flex;justify-content:space-between;gap:8px;text-align:left;border:0;background:transparent;border-radius:6px;padding:6px 8px;cursor:pointer;font:inherit;font-size:13px;color:inherit}.dp-ru-i:hover{background:var(--soft,#eef2f7)}.dp-ru-i i{font-style:normal;color:#5b6475;white-space:nowrap}
.dp-tools{display:flex;flex-wrap:wrap;align-items:center;gap:6px}`;
