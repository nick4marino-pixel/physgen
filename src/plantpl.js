/* ---------- Unit templates: save a unit's run of days once, drop it on any start date ----------
   Lesson plans → Set up → Unit templates. Saving keeps a copy of every class day of a unit, in order (empty days too,
   so a lab day stays the third day), with the unit's standards and files. Using one puts day 1 on the start date and
   each later day on the next class day of the course it goes into, skipping weekends, days off and days that course
   doesn't meet. Templates live in plData().tpl = [{id, n, unit, days:[day|null], rec, from, made}], so they ride along
   with backups and sync like the rest of the plans. */
const ptList = () => { const P = plData(); if (!Array.isArray(P.tpl)) P.tpl = []; return P.tpl; };
function ptMake(k, u, name){
  const b = plBook(k), g = plCopyRange(b, u); if (!g) return null;
  const days = plSchoolDays(g[0], g[1], k).map(s => { const d = b.days[s]; if (plEmpty(d)) return null;
    const c = clone(d); if (String(c.unit || '').trim() === u) Reflect.deleteProperty(c, 'unit'); return c; });
  while (days.length && !days[days.length - 1]) days.pop();
  if (!days.some(Boolean)) return null;
  const rec = isObj(b.units[u]) ? clone(b.units[u]) : null;
  return {id:'t' + Date.now().toString(36), n:String(name || u).trim() || u, unit:u, days, rec, from:k, made:plISO(new Date())};
}
// put template t into course k from `start` on. fill: days that already have a plan keep it
function ptApply(t, k, start, mode){
  const to = plBook(k), dst = [];
  for (let s = start; dst.length < t.days.length; s = plAdd(s, 1)){ if (plClassDay(s, k)) dst.push(s); if (s > plAdd(start, 800)) break; }
  let n = 0, kept = 0;
  t.days.forEach((d, i) => { const s = dst[i]; if (!s) return;
    if (mode === 'fill' && !plEmpty(to.days[s])){ kept++; return; }
    if (d) to.days[s] = clone(d); else if (mode !== 'fill') Reflect.deleteProperty(to.days, s);
    if (d) n++; });
  // the first day names the unit, so later days carry it and show its standards and files
  const d0 = dst[0] && (to.days[dst[0]] || (to.days[dst[0]] = {}));
  if (d0 && !String(d0.unit || '').trim()) d0.unit = t.unit;
  if (t.rec){ const r = to.units[t.unit] = isObj(to.units[t.unit]) ? to.units[t.unit] : {std:''};
    if (String(t.rec.std || '').trim() && (mode !== 'fill' || !String(r.std || '').trim())) r.std = t.rec.std;
    if (Array.isArray(t.rec.files) && t.rec.files.length){ const have = Array.isArray(r.files) ? r.files : []; const add = t.rec.files.filter(x => !have.some(y => y.u === x.u)); if (add.length) r.files = have.concat(clone(add)); } }
  return {n, kept, first:dst[0] || '', last:dst[dst.length - 1] || ''};
}
const ptCount = t => t.days.length;
async function ptDialog(){
  const cs = plCourses(), k = plCourse(), b = plBook(k), cur = plUnitOf(b, plWeek()).u || plUnitOf(b, plAdd(plWeek(), 4)).u || '';
  const units = plCopyUnitOpts(k, cur);
  const row = t => `<div class="pt-row" data-id="${esc(t.id)}"><span class="min-w-0"><b class="block truncate">${esc(t.n)}</b><span class="help">${ptCount(t)} class day${ptCount(t) === 1 ? '' : 's'} · unit ${esc(t.unit)}${cs.length > 1 ? ' · from ' + esc(plCourseName(t.from)) : ''} · saved ${esc(plUS(t.made))}</span></span>
    <span class="flex gap-1"><button type="button" class="btn sm primary" data-pt="use">Use…</button><button type="button" class="btn sm" data-pt="ren">Rename</button><button type="button" class="btn sm" data-pt="del">Delete</button></span></div>`;
  let useId = '';
  const list = () => ptList().length ? ptList().map(row).join('') : '<p class="help m-0">No templates yet. Save a unit above, then use it next year or in another course.</p>';
  const r = await modal({title:'Unit templates', wide:true,
    body:`<p class="help mt-0">Save a unit you’ve planned, every class day in order with its standards and files. Then drop it on any start date: each day lands on the next class day, skipping days off.</p>
      <div class="pt-save">${units ? `${F('Unit', `<select class="inp" id="pt-u" style="width:auto">${units}</select>`)}${F('Template name', `<input class="inp" id="pt-n" value="${esc(cur)}" placeholder="For example Forces, 3 weeks">`)}<button type="button" class="btn" id="pt-save">Save as a template</button>` : `<p class="help m-0">Name a unit in the week’s Unit row first. Then it can be saved here.</p>`}</div>
      <h4 class="mt-3 mb-1">Your templates</h4><div class="grid gap-2" id="pt-list">${list()}</div>
      <style>.pt-save{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end;padding:10px;border:1px solid var(--line);border-radius:10px}.pt-row{display:flex;gap:10px;align-items:center;justify-content:space-between;padding:8px 10px;border:1px solid var(--line);border-radius:10px}</style>`,
    actions:[{label:'Done', kind:'primary', value:null}],
    onOpen:root => {
      const u = $('#pt-u', root), n = $('#pt-n', root);
      if (u) u.addEventListener('change', () => { n.value = u.value; });
      const sv = $('#pt-save', root); if (sv) sv.addEventListener('click', () => {
        const t = ptMake(k, u.value, n.value); if (!t){ toast('That unit has no plans to save yet', 'error'); return; }
        ptList().unshift(t); saveSoon(); $('#pt-list', root).innerHTML = list(); toast(`Saved “${t.n}”, ${ptCount(t)} class days`, 'success'); });
      $('#pt-list', root).addEventListener('click', e => { const bt = e.target.closest('[data-pt]'); if (!bt) return; const id = bt.closest('.pt-row').dataset.id, L = ptList(), i = L.findIndex(x => x.id === id); if (i < 0) return;
        if (bt.dataset.pt === 'use'){ useId = id; $('[data-mi="0"]', root).click(); return; }
        if (bt.dataset.pt === 'ren'){ const sp = bt.closest('.pt-row').querySelector('b'); const inp = document.createElement('input'); inp.className = 'inp'; inp.value = L[i].n; inp.setAttribute('aria-label', 'Template name'); sp.replaceWith(inp); inp.focus(); inp.select();
          let fin = false; const done = () => { if (fin) return; fin = true; const v = inp.value.trim(); if (v) L[i].n = v; saveSoon(); $('#pt-list', root).innerHTML = list(); };
          inp.addEventListener('keydown', ev => { if (ev.key === 'Enter'){ ev.preventDefault(); done(); } }); inp.addEventListener('blur', done); return; }
        if (bt.dataset.pt === 'del'){ if (!bt.dataset.sure){ bt.dataset.sure = '1'; bt.textContent = 'Click again to delete'; bt.classList.add('danger'); return; }
          L.splice(i, 1); saveSoon(); $('#pt-list', root).innerHTML = list(); } });
    }});
  void r;
  if (useId) ptUseDialog(useId);
}
async function ptUseDialog(id){
  const t = ptList().find(x => x.id === id); if (!t) return;
  const cs = plCourses(), k = plCourse(), next = plAdd(plWeek(), 7);
  const r = await modal({title:`Use “${t.n}”`,
    body:`<p class="help mt-0">${ptCount(t)} class days. Day 1 goes on the start date, and each later day on the next day the course meets.</p>
      <div class="flex gap-3 flex-wrap items-end">${cs.length > 1 ? F('Into', `<select class="inp" id="pt-k" style="width:auto">${cs.map(c => `<option value="${c}"${c === k ? ' selected' : ''}>${esc(plCourseName(c))}</option>`).join('')}</select>`) : ''}${F('Start on', `<input type="date" class="inp" id="pt-s" value="${next}" style="width:auto">`)}</div>
      <fieldset class="fld m-0 mt-2"><legend class="fld-l">Days that already have plans</legend>
        <label class="tog"><input type="radio" name="pt-m" value="fill" checked><span>Keep them</span></label>
        <label class="tog"><input type="radio" name="pt-m" value="replace"><span>Replace them with the template’s days</span></label></fieldset>`,
    actions:[{label:'Cancel', value:null}, {label:'Put it in my plans', kind:'primary', run:root => {
      const s = $('#pt-s', root).value, kk = cs.length > 1 ? $('#pt-k', root).value : k; if (!plDate(s)){ toast('Pick a start date', 'error'); return false; }
      if (!plClassDay(s, kk)){ toast(plWeekend(s) ? 'Pick a weekday' : plOff(s) ? `${plUS(s)} is ${plOff(s)}. Pick a school day.` : `${plCourseName(kk)} doesn’t meet on ${plDowOf(s)}s. Pick one of its class days.`, 'error'); return false; }
      return {s, k:kk, mode:($('input[name="pt-m"]:checked', root) || {}).value || 'fill'}; }}]});
  if (!r) return;
  const res = ptApply(t, r.k, r.s, r.mode);
  S.ui.planCourse = r.k; S.ui.planWeek = plMonday(r.s); saveSoon(); if (S.ui.ws === 'plan') renderPlan();
  toast(`${t.n}: ${res.n} day${res.n === 1 ? '' : 's'} planned, ${plMD(res.first)} to ${plMD(res.last)}${res.kept ? `. ${res.kept} day${res.kept === 1 ? '' : 's'} that had plans kept them` : ''}`, 'success');
}
Object.assign(ACT, {'pt-open':() => ptDialog()});
