/* ---------- Absent and missing work ----------
   Who was absent: a day's ⋯ menu in Lesson plans → "Who was absent…" ticks names from the class lists in Classes, period by
   period. Absences belong to the date, not to a plan, so moving plans never moves them (plData().abs = {date:{period:[names]}}).
   Missing work (Lesson plans → Missing work): for each student, the days they were absent with what the plan says they missed
   (topic, practice pages, links, homework), student-site sets they haven't done, and tests with no grade for them while
   classmates in their period have one. Printable, and copyable as text for Google Classroom or an email home.
   Built only from the teacher's own plans, class lists, grade books and student-site check-ins. No AI. */
function abData(){ const P = plData(); if (!isObj(P.abs)) P.abs = {}; return P.abs; }
const abName = x => typeof x === 'string' ? x.trim() : String((x && x.name) || '').trim();
const abNorm = n => String(n || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
// every class list with its period (a list with no period goes by its name)
function abClasses(){ return (S.rosters || []).map(r => ({p:String(r.period || r.name || '').trim(), name:r.name || '', ns:(r.students || []).map(abName).filter(Boolean)})).filter(c => c.p && c.ns.length); }
// the course a period's plans live in: the one it is tied to in Classes, else the only course
function abCourse(p){ const pc = (S.meta && S.meta.perCourse) || {}, cs = plCourses(); const hit = Object.keys(pc).find(x => perKey(x) === perKey(p)); return hit && cs.includes(pc[hit]) ? pc[hit] : cs[0]; }
const abSame = (a, b) => abNorm(a) === abNorm(b) || (typeof tvKey === 'function' && tvKey(a) && tvKey(a) === tvKey(b));

async function abDayDialog(s){
  const cls = abClasses();
  if (!cls.length){ toast('Add your class lists in Grading → Classes first', 'error'); return; }
  const A = abData(), day = A[s] || {}, was = (p, n) => (day[p] || []).some(x => abSame(x, n));
  const r = await modal({title:`Who was absent ${PL_DOW[(plDate(s).getDay() + 6) % 7]} ${plUS(s)}`, wide:true,
    body:`<p class="help mt-0">Tick who was out. Missing work lists what each one missed from that day’s plan.</p>
      ${cls.map((c, i) => `<fieldset class="mb-3"><legend class="font-semibold">${esc(c.name)}</legend><div class="ab-grid">${c.ns.map(n => `<label class="tog"><input type="checkbox" class="ab-c" data-i="${i}" value="${esc(n)}"${was(c.p, n) ? ' checked' : ''}><span>${esc(n)}</span></label>`).join('')}</div></fieldset>`).join('')}`,
    actions:[{label:'Cancel', value:null}, {label:'Save', kind:'primary', run:root => { const out = {}; $$('.ab-c', root).filter(x => x.checked).forEach(x => { const p = cls[+x.dataset.i].p; (out[p] = out[p] || []).push(x.value); }); return out; }}],
    onOpen:root => { if (!$('#ab-style')){ const st = document.createElement('style'); st.id = 'ab-style'; st.textContent = AB_CSS; document.head.appendChild(st); } }});
  if (!r) return;
  if (Object.keys(r).length) A[s] = r; else delete A[s];
  saveSoon(); if (typeof renderPlan === 'function' && S.ui.ws === 'plan') renderPlan();
  const n = Object.values(r).reduce((a, x) => a + x.length, 0); toast(n ? `${n} absent on ${plMD(s)}` : `No one marked absent on ${plMD(s)}`, 'success');
}

// what a plan day holds for a student who missed it
function abMissed(k, s){
  const b = plBook(k), d = b.days[s] || {}, first = t => String(t || '').split('\n').map(x => x.trim()).filter(Boolean)[0] || '';
  const out = [];
  const topic = first(d.topic) || plUnitOf(b, s).u; if (topic) out.push(topic);
  if (typeof plPracOf === 'function') PL_PRAC.forEach(f => plPracOf(d, f).forEach(p => { const rec = plPracRec(p.sid); out.push(plPracName((rec && rec.title) || p.t || 'Practice page') + (f === 'hw' ? ' (homework)' : '')); }));
  if (typeof plLinksOf === 'function') plLinksOf(d).forEach(l => out.push(plLinkName(l)));
  if (typeof plDayFiles === 'function') plDayFiles(d).forEach(x => out.push(x.name + (x.f === 'hw' ? ' (homework)' : '')));
  if (first(d.hw)) out.push('Homework: ' + first(d.hw));
  return out;
}
// tests with grades for some of a period's students: who in that period has none
function abTests(){
  const by = {};
  Object.keys(S.grades || {}).forEach(key => { const bk = S.grades[key], seed = key.split('|')[0]; if (!bk || !Array.isArray(bk.students)) return;
    const e = S.history.find(h => h.config && String(h.config.seed) === seed), t = (e && e.title) || (String(S.config.seed) === seed && (S.config.saveName || S.config.title)) || '';
    if (!t) return;
    const names = bk.students.filter(st => Object.values(st.resp || {}).some(x => String(x).trim()) || Object.keys(st.over || {}).length).map(st => String(st.name || '').trim()).filter(Boolean);
    const T = by[seed] = by[seed] || {t, date:(e && (e.given || e.date)) || '', names:[]}; T.names.push(...names); });
  return Object.values(by);
}
function abReport(o){
  const cls = abClasses().filter(c => !o.p || perKey(c.p) === perKey(o.p)), A = abData(), tests = abTests();
  let sets = []; // student-site sets not done, per course
  const tvOk = typeof tvSetRows === 'function' && typeof tvCourses === 'function';
  const seenK = {};
  return cls.flatMap(c => { const k = abCourse(c.p);
    if (tvOk && !seenK[k]){ seenK[k] = 1; try { if (tvCourses().includes(k)){ const per0 = TV.per; TV.per = ''; sets = sets.concat(tvSetRows(k).map(R => ({k, R}))); TV.per = per0; } } catch {} }
    const took = tests.filter(T => T.names.some(n => c.ns.some(x => abSame(x, n))));
    return c.ns.map(n => {
      const abs = Object.keys(A).filter(s => s >= o.from && s <= o.to && (A[s][c.p] || []).some(x => abSame(x, n))).sort().map(s => ({s, what:abMissed(k, s)}));
      // only sets already due for this class
      const notDone = sets.filter(x => x.k === k && x.R.dues.some(d => (!d.p || perKey(d.p) === perKey(c.p)) && d.due && new Date(d.due) <= new Date()) && x.R.notYet.some(y => perKey(y.p) === perKey(c.p) && abSame(y.full, n))).map(x => x.R.a.title || x.R.a.name || 'Practice set');
      const noGrade = took.filter(T => !T.names.some(g => abSame(g, n))).map(T => T.t);
      return {n, c, abs, notDone, noGrade};
    }).filter(x => x.abs.length || x.notDone.length || x.noGrade.length); });
}
const abDay = s => `${PL_DOW[(plDate(s).getDay() + 6) % 7].slice(0, 3)} ${plMD(s)}`;
function abHTML(rows, o){
  if (!rows.length) return `<p class="help">No absences or missing work ${o.p ? `in ${esc(o.p)} ` : ''}from ${plMD(o.from)} to ${plMD(o.to)}.</p>`;
  return rows.map(x => `<div class="ab-st"><h3>${esc(x.n)} <span class="help">${esc(x.c.name)}</span></h3>
    ${x.abs.length ? `<div><b>Absent</b><ul>${x.abs.map(a => `<li>${abDay(a.s)}${a.what.length ? ': ' + esc(a.what.join(' · ')) : ''}</li>`).join('')}</ul></div>` : ''}
    ${x.notDone.length ? `<div><b>Practice not done</b><ul>${x.notDone.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>` : ''}
    ${x.noGrade.length ? `<div><b>No grade yet</b><ul>${x.noGrade.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>` : ''}</div>`).join('');
}
function abText(rows){
  return rows.map(x => [x.n + ' (' + x.c.name + ')'].concat(x.abs.map(a => `  Absent ${abDay(a.s)}${a.what.length ? ': ' + a.what.join(' · ') : ''}`), x.notDone.map(t => `  Practice not done: ${t}`), x.noGrade.map(t => `  No grade yet: ${t}`)).join('\n')).join('\n\n');
}
const AB_CSS = `.ab-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:2px 12px}
.ab-st{border:1px solid #e2e8f0;border-radius:8px;padding:8px 12px;margin-bottom:8px;break-inside:avoid}
.ab-st h3{margin:0 0 4px;padding:0;font-size:15px}.ab-st ul{margin:2px 0 6px 18px;padding:0;list-style:disc}.ab-st li{margin:1px 0}
#ab-list{max-height:55vh;overflow:auto}
@media print{.ab-st{border-color:#999}}`;
async function missingDialog(){
  const cls = abClasses();
  if (!cls.length){ toast('Add your class lists in Grading → Classes first', 'error'); return; }
  if (!$('#ab-style')){ const st = document.createElement('style'); st.id = 'ab-style'; st.textContent = AB_CSS; document.head.appendChild(st); }
  const today = plISO(new Date()), o = {p:'', from:plAdd(today, -28), to:today};
  const draw = root => { o.p = $('#ab-p', root).value; o.from = $('#ab-from', root).value || o.from; o.to = $('#ab-to', root).value || o.to; const rows = abReport(o); o.rows = rows;
    $('#ab-list', root).innerHTML = abHTML(rows, o); $('#ab-n', root).textContent = rows.length ? `${rows.length} student${rows.length === 1 ? '' : 's'}` : ''; };
  const r = await modal({title:'Absent and missing work', wide:true,
    body:`<div class="flex flex-wrap gap-3 items-end mb-3">${F('Class', `<select class="inp" id="ab-p"><option value="">All classes</option>${cls.map(c => `<option value="${esc(c.p)}">${esc(c.name)}</option>`).join('')}</select>`)}${F('From', `<input type="date" class="inp" id="ab-from" value="${o.from}">`)}${F('To', `<input type="date" class="inp" id="ab-to" value="${o.to}">`)}<span class="help" id="ab-n"></span></div>
      <p class="help mt-0">Absences come from <b>Who was absent…</b> on a day in Lesson plans. Practice not done comes from Student site check-ins, and No grade yet lists tests classmates in the same class have a grade on.</p>
      <div id="ab-list"></div>`,
    actions:[{label:'Close', value:null}, {label:'Copy as text', value:'copy'}, {label:'Print', kind:'primary', value:'print'}],
    onOpen:root => { draw(root); ['#ab-p', '#ab-from', '#ab-to'].forEach(id => $(id, root).addEventListener('change', () => draw(root))); }});
  if (r === 'copy') toast(await copyText(abText(o.rows || [])) ? 'Copied' : 'Copy failed', 'success');
  if (r === 'print'){
    $('#page-style').textContent = '@page{size:letter portrait;margin:.5in}' + AB_CSS;
    $('#print-root').innerHTML = `<div style="font:11pt/1.35 Inter,system-ui,sans-serif;color:#000"><h1 style="font-size:15pt;margin:0 0 8px">Absent and missing work · ${plMD(o.from)} to ${plMD(o.to)}${o.p ? ' · ' + esc((cls.find(c => c.p === o.p) || {}).name || o.p) : ''}</h1>${abHTML(o.rows || [], o)}</div>`;
    printAs(`Absent and missing work - ${plSpan(o.from, o.to)}`);
    setTimeout(() => { try { window.print(); } catch { toast('Printing is blocked here.', 'error'); } }, 60);
  }
}
Object.assign(ACT, {
  'ab-day':b => abDayDialog(b.dataset.d),
  'ab-missing':() => missingDialog(),
});
