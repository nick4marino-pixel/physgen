/* ---------- Grading by class: for a test given in several periods ----------
   One entry per exam (its saved period copies count as one), the class picks its period, and one table lists
   the class with each student's own version. A student's grades stay where they always were (S.grades[seed|letter]),
   so the box grader, exports, curves and reports read them as before. A row a teacher added without a version
   ("Add the class's names" on Version A) and never scored doesn't pin that student to Version A. */
const gcOn = () => typeof perList === 'function' && perList().length > 1 && !S.ui.gcOld;
// Has any score at all (a paper opened in the grader but not scored doesn't count toward averages)
const gcAny = st => !!st && (Object.keys(st.over || {}).length > 0 || Object.values(st.resp || {}).some(x => String(x).trim()) || bxHas(st));
const gcKey = n => String(n || '').trim().toLowerCase();
// A row that holds nothing: no answers, scores or version picked
function gcEmpty(st){ return !(st && (bxHas(st) || Object.values(st.resp || {}).some(x => String(x).trim()) || Object.keys(st.over || {}).length || st.vset)); }
const gcBookKey = L => `${S.config.seed}|${L}`;
// The class's period: the one picked for it, else a class named for a period ("Period 4", "P4")
function gcPerOf(ro){
  if (!ro) return '';
  if (ro.period && perFind(ro.period)) return ro.period;
  const P = perList().find(P => rosterForPeriod(P.p) === ro); return P ? P.p : '';
}
// One entry per exam: every saved copy that shares the exam's base seed is the same exam
function gcExams(){
  const m = new Map();
  S.history.filter(e => e.config).forEach(e => { const k = perBase(e.config) || e.id; const g = m.get(k) || {key:k, entries:[]}; g.entries.push(e); m.set(k, g); });
  return [...m.values()].map(g => { g.entries.sort((a, b) => String(b.updated || b.given || b.date || '').localeCompare(String(a.updated || a.given || a.date || '')));
    const e = g.entries[0]; g.latest = e; g.title = String(e.config.title || e.title || 'Untitled test').trim(); g.pers = g.entries.filter(x => x.config.period).length;
    g.when = e.given || e.date || ''; return g; });
}
// Where a student's paper is filed in this period: the version with something in it, else none yet
function gcFind(name){
  const k = gcKey(name); let hit = null;
  for (const v of S.gen){ const bk = S.grades[gcBookKey(v.letter)]; if (!bk) continue;
    for (const st of bk.students) if (gcKey(st.name) === k && !gcEmpty(st)){ if (!hit || (bxHas(st) && !bxHas(hit.st))) hit = {v, bk, st}; } }
  return hit;
}
// The class's students: the roster, plus anyone already graded in this period who isn't on it
function gcRows(ro){
  const seen = new Set(), out = [];
  (ro ? ro.students || [] : []).forEach(n => { const k = gcKey(n); if (k && !seen.has(k)){ seen.add(k); out.push({name:n.trim(), sid:(ro.ids || {})[k] || '', hit:gcFind(n)}); } });
  S.gen.forEach(v => { const bk = S.grades[gcBookKey(v.letter)]; if (!bk) return; bk.students.forEach(st => { const k = gcKey(st.name); if (!k || seen.has(k) || gcEmpty(st)) return;
    if (ro && st.className && st.className !== ro.name) return; seen.add(k); out.push({name:String(st.name).trim(), sid:st.sid || '', hit:gcFind(st.name), extra:!!ro}); }); });
  return out;
}
// Put a student's paper under a version: create it, or move it from another version
async function gcSetVer(name, L, ro){
  const v = S.gen.find(g => g.letter === L); if (!v) return;
  const k = gcKey(name), hit = gcFind(name), bk = S.grades[gcBookKey(L)] = S.grades[gcBookKey(L)] || {students:[], sig:gradeItems(v).map(it => it.id).join(',')};
  if (hit && hit.v.letter === L) return;
  if (hit && !gcEmpty(hit.st) && (bxHas(hit.st) || Object.keys(hit.st.over || {}).length || Object.values(hit.st.resp || {}).some(x => String(x).trim()))){
    const ok = await confirmBox(`Move ${name} to Version ${L}?`, `${name} already has scores on Version ${hit.v.letter}. They move with the paper, question by question. Check each question after the move.`, 'Move');
    if (!ok){ renderGrade(); return; } }
  // empty rows with this name in other versions (for example from Add the class's names) go away
  S.gen.forEach(g => { const b = S.grades[gcBookKey(g.letter)]; if (!b) return; b.students = b.students.filter(st => !(gcKey(st.name) === k && gcEmpty(st) && b !== bk)); });
  let st;
  if (hit){ hit.bk.students.splice(hit.bk.students.indexOf(hit.st), 1); st = hit.st; }
  else st = bk.students.find(x => gcKey(x.name) === k) || null;
  if (!st) st = {name, className:ro ? ro.name : '', sid:ro ? (ro.ids || {})[k] || '' : '', resp:{}, over:{}, steps:{}};
  if (!bk.students.includes(st)) bk.students.push(st);
  st.vset = 1; if (ro && !st.className) st.className = ro.name;
  S.statsDirty = true; saveSoon(); renderGrade();
}
// Open the box grader on one student's paper at one question
function gcGradeAt(name, num, ro){
  const hit = gcFind(name); if (!hit){ toast(`Pick ${name}’s version first. It’s the letter in the code at the bottom of their paper.`, 'error'); const s = $(`#grade-main [data-gc-ver="${CSS.escape(gcKey(name))}"]`); if (s) s.focus(); return; }
  bxOpen('paper');
  const g = BX.groups.find(x => x.cfg.seed === S.config.seed) || BX.groups[0], r = g && g.rows.find(x => x.v.letter === hit.v.letter);
  if (!r){ return; }
  if (ro) BX.ro = ro.id;
  const st = (S.grades[`${g.cfg.seed}|${r.v.letter}`] || {students:[]}).students.find(x => x === hit.st) || hit.st;
  BX.cur = {g, v:r.v, code:r.code, st}; BX.num = num || 1;
  const it = bxItem(), r0 = bxGet(st, it); BX.box = Math.max(0, bxSteps(it, r0).findIndex((x, i) => !(r0 && r0.s[i] != null)));
  bxRender(); bxFocus();
}

/* ----- Drawing: the side panel's top and the class table ----- */
function gcSideHTML(ro){
  const ex = gcExams(), curKey = perBase(S.config), mine = ex.find(g => g.key === curKey);
  const per = gcPerOf(ro), P = per ? perFind(per) : null;
  const perOpts = perList().map(P => `<option value="${esc(P.p)}"${per === P.p ? ' selected' : ''}>${esc(P.p)} · ${esc(COURSES[P.k].name)}</option>`).join('');
  return `<div class="gc-side">
    <label class="fld"><span class="fld-l">Test</span><select class="inp" id="gc-test" aria-label="Test to grade">${mine ? '' : `<option value="" selected>${esc(S.config.title || 'Untitled test')} (not saved yet)</option>`}${ex.map(g => `<option value="${esc(g.key)}"${g.key === curKey ? ' selected' : ''}>${esc(g.title)}${g.pers > 1 ? ' · all periods' : ''}${g.when ? ' · ' + esc(fmtDate(g.when)) : ''}</option>`).join('')}</select></label>
    <label class="fld"><span class="fld-l">Class</span><select class="inp" id="gc-class" aria-label="Class to grade"><option value="">${S.rosters.length ? 'Choose a class…' : 'No classes yet'}</option>${S.rosters.map(r => { const p = gcPerOf(r); return `<option value="${esc(r.id)}"${ro && ro.id === r.id ? ' selected' : ''}>${esc(r.name)}${p ? ' · ' + esc(p) : ''}</option>`; }).join('')}</select></label>
    ${ro ? `<label class="fld${per ? '' : ' gc-need'}"><span class="fld-l">${per ? 'Period' : 'Which period is this class?'}</span><select class="inp" id="gc-per" aria-label="Period for ${esc(ro.name)}">${per ? '' : '<option value="" selected>Choose its period…</option>'}${perOpts}</select>${per ? '' : '<span class="help">Each period printed its own numbers, so EZA Physics needs to know which one this class is. You only pick it once.</span>'}</label>` : ''}
    <div class="flex gap-3 text-[13px]"><button class="underline" data-act="rosters">Manage classes</button><button class="underline" data-act="sis-import">Import from SIS</button></div>
  </div>`;
}
function gcMainHTML(ro){
  const per = gcPerOf(ro);
  if (!ro) return `<div class="card card-b gc-start"><h2>Grade a class</h2><p>Choose the class on the left. Each class is one period, and each student’s version is the letter in the code at the bottom of their paper (P4-C is Version C).</p>${S.rosters.length ? '' : '<p><button class="btn primary" data-act="rosters">Add a class…</button></p>'}<p class="help">Or go straight to <button class="underline" data-act="bx-open">Grade papers box by box</button>: type a name and the code on the paper.</p></div>`;
  if (!per) return `<div class="card card-b gc-start"><h2>${esc(ro.name)}</h2><p><b>Which period is this class?</b> Pick it on the left. Each period printed its own numbers.</p></div>`;
  if (S.config.period !== per) return `<div class="card card-b gc-start"><p>Opening ${esc(per)}…</p></div>`;
  const rows = gcRows(ro), letters = S.gen.map(v => v.letter), items0 = gradeItems(S.gen[0]);
  const sd = S.config.seed, done = rows.filter(x => x.hit && gradeItems(x.hit.v).every(it => bxDone(x.hit.st, it) || (x.hit.st.over || {})[it.num] != null)).length;
  const scored = rows.filter(x => x.hit && gcAny(x.hit.st)).map(x => ({x, sc:studentScore(x.hit.v, x.hit.st, sd)})), tot = gTotal(S.gen[0], sd);
  const avg = scored.length ? scored.reduce((a, o) => a + o.sc.pts, 0) / scored.length : 0;
  let h = `<div class="card gc-head"><div class="gc-hl"><h2>${esc(ro.name)} <span>${esc(per)} · ${esc(S.config.title || '')}</span></h2>
      <p class="help m-0">${rows.length} student${rows.length === 1 ? '' : 's'} · ${done} fully graded${scored.length ? ` · average ${fmtNum(Math.round(avg * 10) / 10)} of ${fmtNum(tot)} (${tot ? Math.round(avg / tot * 100) : 0}%)` : ''}</p></div>
    <button class="btn primary gc-go" data-act="bx-open">Grade papers box by box</button></div>
    <p class="help gc-how"><b>1.</b> Set each student’s <b>Version</b> from the code on their paper (${esc(perSlug(per))}-C is Version C). <b>2.</b> Click a question to grade it box by box, or use Grade papers box by box to go paper by paper.</p>
    <div class="card gc-wrap" tabindex="0" role="region" aria-label="Class scores"><table class="gtab gc-tab"><thead><tr><th class="gname">Student</th><th>Version</th>${items0.map(it => `<th title="${esc(it.title)}">${it.num}<div class="help" style="font-weight:500;white-space:nowrap">${fmtNum(it.points)} pt${it.points === 1 ? '' : 's'}</div></th>`).join('')}<th>Total / ${fmtNum(tot)}</th><th>%</th></tr></thead><tbody>`;
  h += rows.map(x => { const k = gcKey(x.name), v = x.hit && x.hit.v, sc = v ? studentScore(v, x.hit.st, sd) : null;
    return `<tr class="${v ? '' : 'gc-nover'}"><td class="gname"><span class="gc-nm">${esc(x.name)}</span>${x.extra ? ' <span class="help" title="Graded in this period but not on this class list">not on the list</span>' : ''}</td>
      <td><select class="inp gc-ver" data-gc-ver="${esc(k)}" data-name="${esc(x.name)}" aria-label="${esc(x.name)}’s version">${v ? '' : '<option value="" selected>Pick…</option>'}${letters.map(L => `<option value="${L}"${v && v.letter === L ? ' selected' : ''}>${L}</option>`).join('')}</select></td>
      ${gradeItems(v || S.gen[0]).map((it, j) => { const r = sc ? sc.per[j] : null, bd = v && bxDone(x.hit.st, it), rec = v && bxGet(x.hit.st, it), has = !!(rec && rec.s.some(z => z != null)) || (v && (x.hit.st.over || {})[it.num] != null) || (v && String((x.hit.st.resp || {})[it.num] ?? '').trim() !== ''), part = has && !bd;
        return `<td><button class="gc-q${r ? ' s-' + r.state : ''}${bd ? ' is-done' : part ? ' is-part' : ''}" data-act="gc-q" data-name="${esc(x.name)}" data-n="${it.num}"${v ? '' : ' disabled'} title="${v ? `Grade question ${it.num} for ${esc(x.name)}` : 'Pick the version first'}">${r && has ? fmtNum(r.pts) : v ? 'Grade' : '–'}</button></td>`; }).join('')}
      <td class="font-semibold">${sc && gcAny(x.hit.st) ? fmtNum(sc.pts) : ''}</td><td>${sc && sc.total && gcAny(x.hit.st) ? Math.round(sc.pts / sc.total * 100) + '%' : ''}</td></tr>`; }).join('') || `<tr><td colspan="${items0.length + 4}" class="help">${esc(ro.name)} has no students yet. Add them in Manage classes.</td></tr>`;
  if (scored.length) h += `</tbody><tfoot><tr><td class="gname help">Class average</td><td></td>${items0.map((it, j) => { const L = scored.map(o => o.sc.per[j]).filter(r => r && r.state !== 'dropped'); const a = L.length ? L.reduce((s, r) => s + r.pts, 0) / L.length : 0; return `<td class="help">${L.length ? fmtNum(Math.round(a * 10) / 10) : ''}</td>`; }).join('')}<td class="help">${fmtNum(Math.round(avg * 10) / 10)}</td><td class="help">${tot ? Math.round(avg / tot * 100) + '%' : ''}</td></tr></tfoot>`;
  else h += `</tbody>`;
  h += `</table></div><p class="help gc-old">Typing multiple-choice answers or scanning bubble sheets? <button class="underline" data-act="gc-old">Use the version tables</button></p>`;
  return h;
}
// Called at the end of renderGrade: swap the version-by-version top of Grading for the class view
function gcAfter(side, main){
  if (!gcOn()){ if (typeof perList === 'function' && perList().length > 1 && S.ui.gcOld) main.insertAdjacentHTML('afterbegin', `<div class="card card-b gc-back"><span>You’re on the version tables.</span> <button class="btn sm" data-act="gc-new">Back to grading by class</button></div>`); return; }
  let ro = S.rosters.find(r => r.id === S.ui.groster) || null;
  if (!ro && S.config.period) ro = rosterForPeriod(S.config.period) || S.rosters.find(r => r.period === S.config.period) || null;
  if (ro && S.ui.groster !== ro.id){ S.ui.groster = ro.id; saveSoon(); }
  const per = gcPerOf(ro);
  if (per && S.config.period !== per){ setTimeout(() => { if (S.ui.ws === 'grade' && gcOn() && S.config.period !== per){ setPeriod(per); renderGrade(); } }, 0); }
  [$('#g-test', side) && $('#g-test', side).closest('label'), $('#g-code', side) && $('#g-code', side).closest('.fld'), $('[aria-label="Version"]', side) && $('[aria-label="Version"]', side).closest('.fld'),
    $('#g-roster', side) && $('#g-roster', side).closest('.card'), $('.bx-cta', side)].forEach(x => { if (x) x.remove(); });
  side.insertAdjacentHTML('afterbegin', gcSideHTML(ro));
  // "Clear this version" and "Add a student row" belong to the version tables
  main.innerHTML = gcMainHTML(ro);
}
document.addEventListener('change', async e => {
  const t = e.target; if (!t || !t.id && !t.dataset.gcVer) return;
  if (t.id === 'gc-test'){ const g = gcExams().find(x => x.key === t.value); if (!g || g.key === perBase(S.config)) return;
    const per = S.config.period; await switchGradeTest(g.latest.id); if (per && perFind(per) && S.config.period !== per && g.entries.some(x => x.config.period === per)) setPeriod(per); return; }
  if (t.id === 'gc-class'){ S.ui.groster = t.value; saveSoon(); renderGrade(); return; }
  if (t.id === 'gc-per'){ const ro = S.rosters.find(r => r.id === S.ui.groster); if (!ro || !t.value) return;
    S.rosters.forEach(r => { if (r !== ro && r.period === t.value) delete r.period; }); ro.period = t.value; saveSoon(); setPeriod(t.value); renderGrade(); return; }
  if (t.dataset.gcVer){ const ro = S.rosters.find(r => r.id === S.ui.groster) || null; await gcSetVer(t.dataset.name, t.value, ro); return; }
});
ACT['gc-q'] = b => gcGradeAt(b.dataset.name, +b.dataset.n, S.rosters.find(r => r.id === S.ui.groster) || null);
ACT['gc-old'] = () => { S.ui.gcOld = true; saveSoon(); renderGrade(); };
ACT['gc-new'] = () => { S.ui.gcOld = false; saveSoon(); renderGrade(); };
