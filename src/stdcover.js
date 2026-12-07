/* ---------- Standards: planned, taught and tested ----------
   For each PA STEELS standard, the Data → Standards coverage table shows where it shows up across the year:
     Planned  class days after today whose lesson plan lists it (the day's own Standards, or its unit's)
     Taught   class days up to today whose lesson plan lists it
     On tests tests in the library with a question (or section) tagged with it
   Everything comes from the teacher's own plans, library and bank. No student data is read here except the graded
   averages the table already showed. */
function scPlanUses(only){
  const today = plISO(new Date()), out = {}, P = plData();
  const ks = only ? [only] : Object.keys(P.plans);
  ks.forEach(k => { const b = P.plans[k]; if (!isObj(b) || !isObj(b.days)) return;
    Object.keys(b.days).sort().forEach(s => { const d = b.days[s];
      if (!plDate(s) || plEmpty(d) || !plClassDay(s, k)) return;
      const txt = String(d.std || '').trim() || plUnitStd(b, plUnitOf(b, s).u);
      plStdCodes(txt).forEach(c => { const o = out[c] || (out[c] = {past:[], next:[]}); (s <= today ? o.past : o.next).push({s, k}); }); }); });
  Object.values(out).forEach(o => { o.past.sort((a, b) => a.s < b.s ? -1 : 1); o.next.sort((a, b) => a.s < b.s ? -1 : 1); });
  return out;
}
// Library tests by standard. A test saved once per period counts once.
function scTestUses(){
  const out = {}, seen = {};
  S.history.forEach(e => { const cfg = e.config; if (!cfg || !isTestDoc(cfg)) return;
    const per = cfg.period ? ` (${cfg.period})` : '', title = String(e.title || 'Untitled test'), name = per && title.endsWith(per) ? title.slice(0, -per.length) : title;
    const ids = new Set(e.ids || []), codes = new Set();
    libBank(e).filter(q => ids.has(q.id)).forEach(q => splitStd(q.standards).forEach(c => codes.add(stdCanon(c))));
    (cfg.sections || []).forEach(x => splitStd(x.standards).forEach(c => codes.add(stdCanon(c))));
    const date = e.given || e.date;
    codes.forEach(c => { const m = seen[c] || (seen[c] = {}), t = m[name];
      if (t){ if (String(date) > String(t.date)) t.date = date; return; }
      m[name] = {name, date}; (out[c] || (out[c] = [])).push(m[name]); }); });
  Object.values(out).forEach(l => l.sort((a, b) => String(b.date).localeCompare(String(a.date))));
  return out;
}
const scDays = n => `${n} day${n === 1 ? '' : 's'}`;
// one row's status: a gap first (taught but never on a test), then how students did
function scStatus(x){
  if (x.past.length && !x.tests.length) return ['lo', 'Taught, not tested'];
  if (x.tests.length && x.o.n){ const m = MASTERY(x.o.avg); return [m[1] === 'mid' ? 'mid' : m[1], m[0]]; }
  if (x.tests.length) return ['', x.past.length || x.next.length ? 'On a test' : 'Tested, not in plans'];
  if (x.next.length) return ['', 'Planned'];
  if (!x.qs) return ['lo', 'No questions'];
  return ['', 'Not planned or tested'];
}
const SC_SHOW = [['all', 'All standards'], ['gap', 'Taught, not tested'], ['unplanned', 'Not in any plan'], ['notest', 'Not on any test']];
function scRows(){
  const {recs} = collectResponses(), keep = dataFilter(), rs = recs.filter(keep);
  const area = S.ui.covArea || 'physics', ks = plCourses(), only = ks.length > 1 && ks.includes(S.ui.covCourse) ? S.ui.covCourse : '';
  const list = area === 'physics' ? STEELS.filter(r => r[1] === 'Physical Science' && r[0].split('.').pop() >= 'H') : STEELS.filter(r => r[1] === area);
  const plan = scPlanUses(only), tests = scTestUses();
  const rows = list.map(([c, a, st, t]) => { const p = plan[c] || {past:[], next:[]};
    return {c, g:st || a, t, past:p.past, next:p.next, tests:tests[c] || [], qs:S.bank.filter(q => !q.retired && splitStd(q.standards).map(stdCanon).includes(c)).length, o:summarize(rs.filter(r => r.std.map(stdCanon).includes(c)))}; });
  return {rows, area, only, ks};
}
function scFilter(rows){
  const f = S.ui.covShow || 'all';
  return rows.filter(x => f === 'gap' ? x.past.length && !x.tests.length : f === 'unplanned' ? !x.past.length && !x.next.length : f === 'notest' ? !x.tests.length : true);
}
function coverageHTML(){
  const {rows, area, only, ks} = scRows(), show = scFilter(rows), f = S.ui.covShow || 'all';
  const nP = rows.filter(x => x.past.length || x.next.length).length, nT = rows.filter(x => x.past.length).length, nX = rows.filter(x => x.tests.length).length, nGap = rows.filter(x => x.past.length && !x.tests.length).length, nQ = rows.filter(x => x.qs).length;
  const planBtn = (u, word) => `<button class="underline" data-act="hm-plan-open" data-k="${esc(u.k)}" data-d="${u.s}" title="Open this lesson plan${ks.length > 1 ? ' (' + esc(plCourseName(u.k)) + ')' : ''}">${word} ${plMD(u.s)}</button>`;
  let last = '';
  const body = show.map(x => { const head = x.g !== last ? `<tr><td colspan="7" class="font-semibold" style="background:var(--soft)">${esc(x.g)}</td></tr>` : ''; last = x.g;
    const [cl, lab] = scStatus(x), nd = !x.qs ? draftsFor(x.c).filter(d => !S.bank.some(q => q.id === d.id)).length : 0;
    const planned = x.next.length ? `${scDays(x.next.length)}<div class="help">${planBtn(x.next[0], 'next')}</div>` : '—';
    const taught = x.past.length ? `${scDays(x.past.length)}<div class="help">${planBtn(x.past[x.past.length - 1], 'last')}</div>` : '—';
    const tested = x.tests.length ? `<span title="${esc(x.tests.map(t => `${t.name} (${fmtDate(t.date)})`).join('\n'))}">${x.tests.length}</span><div class="help">last ${esc(fmtDate(x.tests[0].date))}</div>` : '—';
    return head + `<tr><td><span class="mono" title="${esc(x.t)}">${x.c}</span><div class="help" style="max-width:380px">${esc(x.t)}</div></td><td>${planned}</td><td>${taught}</td><td>${tested}</td><td>${x.qs ? `<button class="underline" data-act="cov-filter" data-c="${x.c}">${x.qs}</button>` : '0'}</td><td>${x.o.n ? pctTxt(x.o.avg) + ` <span class="help">(${x.o.n})</span>` : '—'}</td><td><span class="stat ${cl}">${lab}</span>${nd ? ` <button class="btn sm" style="min-height:24px;padding:0 8px" data-act="draft-dialog" data-c="${x.c}">+ ${nd} draft${nd === 1 ? '' : 's'}</button>` : ''}</td></tr>`; }).join('');
  const sel = 'class="inp" style="width:auto;min-height:30px;padding:2px 8px;font-size:13px"';
  return `<div class="card" id="std-cover"><div class="card-h py-2 flex-wrap gap-2"><span>Standards: planned, taught and tested</span><span class="flex flex-wrap gap-2 items-center">
      <select ${sel} data-d="covArea" aria-label="Which standards"><option value="physics"${area === 'physics' ? ' selected' : ''}>Physics (3.2.9-12.H–X)</option>${STD_AREAS.map(a => `<option${a === area ? ' selected' : ''}>${esc(a)}</option>`).join('')}</select>
      ${ks.length > 1 ? `<select ${sel} data-d="covCourse" aria-label="Which course’s lesson plans"><option value="">Plans: all courses</option>${ks.map(k => `<option value="${esc(k)}"${k === only ? ' selected' : ''}>Plans: ${esc(plCourseName(k))}</option>`).join('')}</select>` : ''}
      <select ${sel} data-d="covShow" aria-label="Which rows">${SC_SHOW.map(([v, l]) => `<option value="${v}"${v === f ? ' selected' : ''}>${l}</option>`).join('')}</select>
      <button class="btn sm" data-act="cov-print">Print</button></span></div>
    <div class="card-b grid gap-2"><div class="flex flex-wrap items-center gap-2"><p class="help m-0 flex-1">Of ${rows.length} standards: <b>${nP}</b> in your lesson plans, <b>${nT}</b> taught so far, <b>${nX}</b> on a saved test, <b>${nQ}</b> with questions in your bank.${nGap ? ` <b>${nGap}</b> taught but not on any test yet.` : ''} Planned and taught come from each day’s Standards (or its unit’s). Click a date to open that plan, or a question count to see those questions.</p><button class="btn sm" data-act="draft-dialog">Starter drafts for every standard…</button></div>
    <div style="overflow:auto"><table class="gtab w-full"><thead><tr><th>Standard</th><th>Planned</th><th>Taught</th><th>On tests</th><th>Questions</th><th>Average</th><th>Status</th></tr></thead><tbody>${body || '<tr><td colspan="7" class="help">No standards match this view.</td></tr>'}</tbody></table></div></div></div>`;
}
function scPrintHTML(){
  const {rows, area, only} = scRows(), show = scFilter(rows), f = S.ui.covShow || 'all', cfg = S.config;
  const what = area === 'physics' ? 'Physics standards (3.2.9-12.H–X)' : area, plans = only ? plCourseName(only) : 'all courses';
  let last = '';
  const body = show.map(x => { const head = x.g !== last ? `<tr><td colspan="5"><b>${esc(x.g)}</b></td></tr>` : ''; last = x.g;
    return head + `<tr><td><b>${x.c}</b><br><small>${esc(x.t)}</small></td><td class="kp">${x.next.length ? `${scDays(x.next.length)}<br><small>next ${plMD(x.next[0].s)}</small>` : '—'}</td><td class="kp">${x.past.length ? `${scDays(x.past.length)}<br><small>last ${plMD(x.past[x.past.length - 1].s)}</small>` : '—'}</td><td class="kp">${x.tests.length ? `${x.tests.length}<br><small>${esc(x.tests.map(t => t.name).join('; '))}</small>` : '—'}</td><td class="kp">${esc(scStatus(x)[1])}${x.o.n ? `<br><small>${pctTxt(x.o.avg)} average</small>` : ''}</td></tr>`; }).join('');
  return paperOpen(cfg, 'report', null) + `<header class="xh xh-teacher"><div class="xh-row"><div><h1>Standards: planned, taught and tested</h1><p class="xh-meta">${ownCourse(cfg.course) ? esc(ownCourse(cfg.course)) + ' · ' : ''}${esc(what)} · Lesson plans: ${esc(plans)}${f !== 'all' ? ' · ' + esc(SC_SHOW.find(s => s[0] === f)[1]) : ''} · ${fmtDate(new Date())}</p></div></div><div class="xh-sub">Planned = class days after today in the lesson plans · Taught = class days so far · On tests = saved tests with a question on the standard</div></header>
    <table class="ktab"><thead><tr><th>Standard</th><th class="kp">Planned</th><th class="kp">Taught</th><th class="kp">On tests</th><th class="kp">Status</th></tr></thead><tbody>${body || '<tr><td colspan="5">No standards match this view.</td></tr>'}</tbody></table></div>`;
}
ACT['cov-print'] = () => doPrint(scPrintHTML(), [], 'Standards planned taught and tested');
