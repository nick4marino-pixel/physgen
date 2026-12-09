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
// A class named for its period ("Period 4") doesn't need the period again
const gcSameName = (name, per) => !!per && String(name || '').trim().toLowerCase() === String(per).trim().toLowerCase();
function gcSideHTML(ro){
  const ex = gcExams(), curKey = perBase(S.config), mine = ex.find(g => g.key === curKey);
  const per = gcPerOf(ro), P = per ? perFind(per) : null;
  const perOpts = perList().map(P => `<option value="${esc(P.p)}"${per === P.p ? ' selected' : ''}>${esc(P.p)} · ${esc(COURSES[P.k].name)}</option>`).join('');
  return `<div class="gc-side">
    <label class="fld"><span class="fld-l">Test</span><select class="inp" id="gc-test" aria-label="Test to grade">${mine ? '' : `<option value="" selected>${esc(S.config.title || 'Untitled test')} (not saved yet)</option>`}${ex.map(g => `<option value="${esc(g.key)}"${g.key === curKey ? ' selected' : ''}>${esc(g.title)}${g.pers > 1 ? ' · all periods' : ''}${g.when ? ' · ' + esc(fmtDate(g.when)) : ''}</option>`).join('')}</select></label>
    <label class="fld"><span class="fld-l">Class</span><select class="inp" id="gc-class" aria-label="Class to grade"><option value="">${S.rosters.length ? 'Choose a class…' : 'No classes yet'}</option>${S.rosters.map(r => { const p = gcPerOf(r); return `<option value="${esc(r.id)}"${ro && ro.id === r.id ? ' selected' : ''}>${esc(r.name)}${p && !gcSameName(r.name, p) ? ' · ' + esc(p) : ''}</option>`; }).join('')}<option value="__rosters">${S.rosters.length ? 'Add or edit classes…' : 'Add a class…'}</option></select></label>
    ${ro && per ? `<details class="gc-perch"><summary><span>${gcSameName(ro.name, per) ? '' : esc(per) + ' · '}${P ? esc(COURSES[P.k].name) : ''}</span><span class="underline">Change period</span></summary><label class="fld"><span class="fld-l">Period</span><select class="inp" id="gc-per" aria-label="Period for ${esc(ro.name)}">${perOpts}</select></label></details>` : ''}
    ${ro && !per ? `<label class="fld gc-need"><span class="fld-l">Which period is this class?</span><select class="inp" id="gc-per" aria-label="Period for ${esc(ro.name)}"><option value="" selected>Choose its period…</option>${perOpts}</select><span class="help">Each period printed its own numbers, so EZA Physics needs to know which one this class is. You only pick it once.</span></label>` : ''}
  </div>`;
}
function gcMainHTML(ro){
  const per = gcPerOf(ro);
  if (!ro) return `<div class="card card-b gc-start"><h2>Grade a class</h2><p>Choose the class on the left. Each class is one period, and each student’s version is the letter in the code at the bottom of their paper (P4-C is Version C).</p>${S.rosters.length ? '' : '<p><button class="btn primary" data-act="rosters">Add a class…</button></p>'}<p class="help">Or go straight to <button class="underline" data-act="bx-open">Grade papers box by box</button>: type a name and pick the version.</p></div>`;
  if (!per) return `<div class="card card-b gc-start"><h2>${esc(ro.name)}</h2><p><b>Which period is this class?</b> Pick it on the left. Each period printed its own numbers.</p></div>`;
  if (S.config.period !== per) return `<div class="card card-b gc-start"><p>Opening ${esc(per)}…</p></div>`;
  const rows = gcRows(ro), letters = S.gen.map(v => v.letter), items0 = gradeItems(S.gen[0]);
  const sd = S.config.seed, done = rows.filter(x => x.hit && gradeItems(x.hit.v).every(it => bxDone(x.hit.st, it) || (x.hit.st.over || {})[it.num] != null)).length;
  const scored = rows.filter(x => x.hit && gcAny(x.hit.st)).map(x => ({x, sc:studentScore(x.hit.v, x.hit.st, sd)}));
  // Versions can put questions in a different order, so a column's points (and the total) are shown only when every version agrees
  const totals = [...new Set(S.gen.map(v => gTotal(v, sd)))], tot = totals.length === 1 ? totals[0] : null;
  const colPts = items0.map((it, j) => { const p = [...new Set(S.gen.map(v => (gradeItems(v)[j] || {}).points))]; return p.length === 1 ? p[0] : null; });
  const avg = scored.length ? scored.reduce((a, o) => a + o.sc.pts, 0) / scored.length : 0, avgPct = scored.length ? scored.reduce((a, o) => a + (o.sc.total ? o.sc.pts / o.sc.total : 0), 0) / scored.length * 100 : 0;
  const avgTxt = tot != null ? `average ${fmtNum(Math.round(avg * 10) / 10)} of ${fmtNum(tot)} (${Math.round(avgPct)}%)` : `average ${Math.round(avgPct)}%`;
  let h = `<div class="card gc-head"><div class="gc-hl"><h2>${esc(ro.name)} <span>${gcSameName(ro.name, per) ? '' : esc(per) + ' · '}${esc(S.config.title || '')}</span></h2>
      <p class="help m-0">${rows.length} student${rows.length === 1 ? '' : 's'} · ${done} fully graded${scored.length ? ' · ' + avgTxt : ''}</p></div>
    <button class="btn primary gc-go" data-act="bx-open">Grade papers box by box</button></div>
    <p class="help gc-how"><b>1.</b> Set each student’s <b>Version</b> from the code on their paper (${esc(perSlug(per))}-C is Version C). <b>2.</b> Click a student’s name to grade their paper box by box, or a question to start at that question.</p>
    <div class="card gc-wrap" tabindex="0" role="region" aria-label="Class scores"><table class="gtab gc-tab"><thead><tr><th class="gname">Student</th><th>Version</th>${items0.map((it, j) => `<th title="${colPts[j] != null ? esc(it.title) : 'Its points depend on the version: each version orders the questions its own way'}">${it.num}<div class="help" style="font-weight:500;white-space:nowrap">${colPts[j] != null ? `${fmtNum(colPts[j])} pt${colPts[j] === 1 ? '' : 's'}` : 'by version'}</div></th>`).join('')}<th>${tot != null ? `Total / ${fmtNum(tot)}` : 'Total'}</th><th>%</th></tr></thead><tbody>`;
  h += rows.map(x => { const k = gcKey(x.name), v = x.hit && x.hit.v, sc = v ? studentScore(v, x.hit.st, sd) : null;
    return `<tr class="${v ? '' : 'gc-nover'}"><td class="gname"><button class="gc-nm" data-act="gc-name" data-name="${esc(x.name)}" title="Grade ${esc(x.name)}’s paper box by box">${esc(x.name)}</button>${x.extra ? ' <span class="help" title="Graded in this period but not on this class list">not on the list</span>' : ''}</td>
      <td><select class="inp gc-ver" data-gc-ver="${esc(k)}" data-name="${esc(x.name)}" aria-label="${esc(x.name)}’s version">${v ? '' : '<option value="" selected>Pick…</option>'}${letters.map(L => `<option value="${L}"${v && v.letter === L ? ' selected' : ''}>${L}</option>`).join('')}</select></td>
      ${gradeItems(v || S.gen[0]).map((it, j) => { const r = sc ? sc.per[j] : null, bd = v && bxDone(x.hit.st, it), rec = v && bxGet(x.hit.st, it), has = !!(rec && rec.s.some(z => z != null)) || (v && (x.hit.st.over || {})[it.num] != null) || (v && String((x.hit.st.resp || {})[it.num] ?? '').trim() !== ''), part = has && !bd;
        return `<td><button class="gc-q${r ? ' s-' + r.state : ''}${bd ? ' is-done' : part ? ' is-part' : ''}" data-act="gc-q" data-name="${esc(x.name)}" data-n="${it.num}"${v ? '' : ' disabled'} title="${v ? `Grade question ${it.num} for ${esc(x.name)} (${fmtNum(it.points)} pt${it.points === 1 ? '' : 's'})` : 'Pick the version first'}">${r && has ? fmtNum(r.pts) : v ? 'Grade' : '–'}${v && colPts[j] == null ? `<small class="gc-of"> / ${fmtNum(it.points)}</small>` : ''}</button></td>`; }).join('')}
      <td class="font-semibold">${sc && gcAny(x.hit.st) ? fmtNum(sc.pts) + (tot == null ? `<small class="gc-of"> / ${fmtNum(sc.total)}</small>` : '') : ''}</td><td>${sc && sc.total && gcAny(x.hit.st) ? Math.round(sc.pts / sc.total * 100) + '%' : ''}</td></tr>`; }).join('') || `<tr><td colspan="${items0.length + 4}" class="help">${esc(ro.name)} has no students yet. Add them in Manage classes.</td></tr>`;
  if (scored.length) h += `</tbody><tfoot><tr><td class="gname help">Class average</td><td></td>${items0.map((it, j) => { const L = scored.map(o => o.sc.per[j]).filter(r => r && r.state !== 'dropped'); const a = L.length ? L.reduce((s, r) => s + r.pts, 0) / L.length : 0; return `<td class="help">${L.length && colPts[j] != null ? fmtNum(Math.round(a * 10) / 10) : ''}</td>`; }).join('')}<td class="help">${tot != null ? fmtNum(Math.round(avg * 10) / 10) : ''}</td><td class="help">${Math.round(avgPct)}%</td></tr></tfoot>`;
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
  [$('#g-test', side) && $('#g-test', side).closest('label'), $('#g-copy', side) && $('#g-copy', side).closest('label'), $('#g-code', side) && $('#g-code', side).closest('.fld'), $('[aria-label="Version"]', side) && $('[aria-label="Version"]', side).closest('.fld'),
    $('#g-roster', side) && $('#g-roster', side).closest('.card'), $('.bx-cta', side)].forEach(x => { if (x) x.remove(); });
  side.insertAdjacentHTML('afterbegin', gcSideHTML(ro));
  // "Clear this version" and "Add a student row" belong to the version tables
  main.innerHTML = gcMainHTML(ro);
  if (per && S.config.period === per){ main.insertAdjacentHTML('beforeend', '<div id="grade-analysis" class="gc-ana"></div>'); renderAnalysis(); }
}
document.addEventListener('change', async e => {
  const t = e.target; if (!t || !t.id && !t.dataset.gcVer) return;
  if (t.id === 'gc-test'){ const g = gcExams().find(x => x.key === t.value); if (!g || g.key === perBase(S.config)) return;
    const per = S.config.period; await switchGradeTest(g.latest.id); if (per && perFind(per) && S.config.period !== per && g.entries.some(x => x.config.period === per)) setPeriod(per); return; }
  if (t.id === 'gc-class' && t.value === '__rosters'){ t.value = S.ui.groster || ''; return ACT.rosters(); }
  if (t.id === 'gc-class'){ S.ui.groster = t.value; saveSoon(); renderGrade(); return; }
  if (t.id === 'gc-per'){ const ro = S.rosters.find(r => r.id === S.ui.groster); if (!ro || !t.value) return;
    S.rosters.forEach(r => { if (r !== ro && r.period === t.value) delete r.period; }); ro.period = t.value; saveSoon(); setPeriod(t.value); renderGrade(); return; }
  if (t.dataset.gcVer){ const ro = S.rosters.find(r => r.id === S.ui.groster) || null; await gcSetVer(t.dataset.name, t.value, ro); return; }
});
// A student's name: open their paper in the box grader at the first question not finished, or ask which version they took
function gcOpenName(name){
  const ro = S.rosters.find(r => r.id === S.ui.groster) || null, hit = gcFind(name);
  if (hit){ const L = gradeItems(hit.v), it = L.find(q => !bxDone(hit.st, q) && (hit.st.over || {})[q.num] == null) || L[0]; return gcGradeAt(name, it ? it.num : 1, ro); }
  bxOpen('paper'); if (!BX.open) return;
  BX.pick.per = gcPerOf(ro) || S.config.period || ''; BX.pick.ver = ''; BX.ask = name;
  bxRender(); const n = $('#bx-name'); if (n){ n.value = name; bxPickFromName(); }
  const v = $('#bx-root [data-bx="ver"]'); if (v) v.focus();
}
ACT['gc-name'] = b => gcOpenName(b.dataset.name);
ACT['gc-q'] = b => gcGradeAt(b.dataset.name, +b.dataset.n, S.rosters.find(r => r.id === S.ui.groster) || null);
ACT['gc-old'] = () => { S.ui.gcOld = true; saveSoon(); renderGrade(); };
ACT['gc-new'] = () => { S.ui.gcOld = false; saveSoon(); renderGrade(); };

/* ---------- Item analysis pooled across versions and periods ----------
   Versions A to E (and every period's copy of the test) shuffle the same questions into different spots and may swap in a
   tweaked or flipped copy. Pooling counts each question once, wherever it printed: an item's key is the question on the test
   it stands for (inst.srcId, set when a period or level prints another question in its place), then that question's original
   if it is a tweak (twRoot). Scope: 'ver' (the version table's own analysis), 'per' (every version in this period) or 'all'
   (every period the test is built for). Grades stay where they are (S.grades[seed|letter]); this only reads them. */
const POOL = {gen:null, per:null, groups:null};
// Every period's copy of the test with its versions, made once per regenerate
function poolGroups(){
  if (S.dirty) regen();
  if (POOL.gen === S.gen && POOL.per === (S.config.period || '') && POOL.groups) return POOL.groups;
  const Ps = typeof perList === 'function' ? perList() : [], cur = S.config.period || '';
  let groups = [];
  if (Ps.length > 1){
    const base = clone(effectiveCfg()), skip = perSkipSet();
    groups = Ps.filter(P => P.p === cur || !skip.has(P.p)).map(P => { const cfg = perApply(clone(base), P);
      return {label:P.p, tab:P.tab, cfg, seed:cfg.seed, vers:P.p === cur ? S.gen : null}; });
    if (!cur) groups.unshift({label:'', tab:'', cfg:S.config, seed:S.config.seed, vers:S.gen});
  } else groups = [{label:'', tab:'', cfg:S.config, seed:S.config.seed, vers:S.gen}];
  POOL.gen = S.gen; POOL.per = cur; POOL.groups = groups; return groups;
}
// The scored papers in a group: [{g, v, st, sc}]. A period's versions are only built when it has a gradebook.
function poolRecs(g){
  const has = Object.keys(S.grades || {}).some(k => k.startsWith(g.seed + '|') && (S.grades[k].students || []).some(gcAny));
  if (!has) return [];
  if (!g.vers) g.vers = generateAll(S.bank, g.cfg);
  return g.vers.flatMap(v => { const bk = S.grades[`${g.seed}|${v.letter}`]; if (!bk) return [];
    return bk.students.filter(gcAny).map(st => ({g, v, st, sc:studentScore(v, st, g.seed)})); });
}
// Which scopes have something to pool, and the one in use
function poolScope(){
  const groups = poolGroups(), cur = S.config.period || '', here = groups.find(g => g.label === cur) || groups[0];
  const recs = new Map(groups.map(g => [g, poolRecs(g)]));
  const withData = groups.filter(g => recs.get(g).length), hereVers = new Set(recs.get(here).map(r => r.v.letter));
  const gc = typeof gcOn === 'function' && gcOn();
  const can = {ver:!gc, per:gc || hereVers.size > 1, all:withData.length > 1 || (withData.length === 1 && withData[0] !== here)};
  if (!can.per && !can.all) return null; // one version with answers: the version table's own analysis is the whole story
  let s = S.ui.gpool; if (!can[s]) s = can.all ? 'all' : can.per ? 'per' : 'ver';
  return {s, can, here, groups, recs, gc};
}
function poolBarHTML(P){
  const per = P.here.label, L = gradeVer() ? gradeVer().letter : 'A';
  const opts = [['ver', `Version ${L} only`], ['per', per ? `All versions, ${per}` : 'All versions'], ['all', 'All periods']].filter(([k]) => P.can[k]);
  const seg = opts.length > 1 ? `<span class="seg" role="group" aria-label="Which papers to count">${opts.map(([k, l]) => `<button data-act="g-pool" data-v="${k}" aria-pressed="${P.s === k}">${esc(l)}</button>`).join('')}</span>` : '';
  const by = P.s !== 'ver' ? `<button class="btn sm" data-act="g-pool-by" aria-pressed="${!!S.ui.gpoolBy}" title="Under each question, how each version${P.s === 'all' ? ' and period' : ''} did">${S.ui.gpoolBy ? 'Hide' : 'Show'} each version${P.s === 'all' ? ' and period' : ''}</button>` : '';
  return `<div class="pl-bar flex flex-wrap items-center gap-2">${seg}${by}${P.s !== 'ver' ? `<span class="help">A question counts as one item wherever it printed, tweaked and flipped copies included.</span>` : ''}</div>`;
}
const poolPct = x => Math.round(x * 100) + '%';
// The pooled numbers: one row per question on the test, wherever it printed
function poolData(P){
  const groups = P.s === 'all' ? P.groups : [P.here], recs = groups.flatMap(g => P.recs.get(g));
  const bank = new Map(S.bank.map(q => [q.id, q])), slots = new Map();
  const keyOf = (it, seen) => { const src = it.srcId || it.id, q = bank.get(src); let k = q ? twRoot(q) : src; if (seen.has(k)) k = it.id; seen.add(k); return k; };
  const keyMemo = new Map(); // per version: [key of item j]
  const keysFor = (g, v) => { const m = g.seed + '|' + v.letter; if (!keyMemo.has(m)){ const seen = new Set(); keyMemo.set(m, gradeItems(v).map(it => keyOf(it, seen))); } return keyMemo.get(m); };
  const pct = r => r.sc.total ? r.sc.pts / r.sc.total : 0;
  recs.forEach(r => { r.p = pct(r); });
  const ranked = recs.slice().sort((a, b) => a.p - b.p), third = recs.length >= 9 ? Math.max(1, Math.floor(recs.length / 3)) : 0;
  const lo = new Set(ranked.slice(0, third)), hi = new Set(ranked.slice(ranked.length - third));
  recs.forEach(r => { const items = gradeItems(r.v), keys = keysFor(r.g, r.v);
    items.forEach((it, j) => { const res = r.sc.per[j]; if (!res || res.state === 'dropped') return;
      const k = keys[j]; let s = slots.get(k);
      if (!s){ const q0 = bank.get(k); s = {key:k, title:q0 ? q0.title : it.title, type:it.type, standards:q0 ? q0.standards : it.standards, level:it.level, pts:0, max:0, n:0, right:0, ids:new Set(), by:new Map(), dist:new Map(), hi:[0, 0], lo:[0, 0]}; slots.set(k, s); }
      s.pts += res.pts; s.max += res.max; s.n++; if (res.state === 'right') s.right++; s.ids.add(it.id);
      if (hi.has(r)){ s.hi[0] += res.pts; s.hi[1] += res.max; } if (lo.has(r)){ s.lo[0] += res.pts; s.lo[1] += res.max; }
      const bk = r.g.label + '|' + r.v.letter; let b = s.by.get(bk);
      if (!b){ const q = bank.get(it.id); b = {g:r.g, v:r.v, num:it.num, pts:0, max:0, n:0, tw:it.id !== k ? (q && q.twist === 'mirror' ? 'flipped' : 'tweaked') : ''}; s.by.set(bk, b); }
      b.pts += res.pts; b.max += res.max; b.n++;
      if (it.type === 'multiple-choice' || it.type === 'true-false'){
        const raw = String(r.st.resp[it.num] ?? '').trim().toUpperCase().replace(/[^A-Z]/g, '').slice(0, 1);
        const ik = adjItem(it, adjOf(r.g.seed, it.id));
        let dk, lab, ok;
        if (!raw){ dk = '—'; lab = 'Blank'; ok = false; }
        else if (it.type === 'true-false'){ const t = raw === 'T'; dk = it.id + ':' + raw; lab = t ? 'True' : 'False'; ok = t === !!ik.answer; }
        else { const o = ik.options.find(o => o.letter === raw); dk = o ? (o.mk && !o.correct ? 'mk:' + o.mk : it.id + ':' + o.ri) : it.id + ':?' + raw; lab = o ? (o.mk && !o.correct ? o.mk : String(o.plain || '').trim()) : raw; ok = !!(o && o.correct); } // a choice made from a common mistake counts under that mistake, whatever its letter or number in each version
        const d = s.dist.get(dk) || {lab, ok, n:0}; d.n++; s.dist.set(dk, d);
      } }); });
  // number each question as it printed on this period's version being graded (or its first version)
  const ref = (() => { const g = P.here, vs = g.vers || []; const L = gradeVer() ? gradeVer().letter : 'A'; return vs.find(v => v.letter === L) || vs[0] || null; })();
  const refNum = new Map(); if (ref) gradeItems(ref).forEach((it, j) => refNum.set(keysFor(P.here, ref)[j], it.num));
  const rows = [...slots.values()].map(s => Object.assign(s, {p:s.max ? s.pts / s.max : 0, num:refNum.get(s.key) || null}))
    .sort((a, b) => (a.num || 999) - (b.num || 999) || String(a.title).localeCompare(String(b.title)));
  return {recs, rows, third, groups:groups.filter(g => P.recs.get(g).length), ref};
}
function poolHTML(P){
  const D = poolData(P), n = D.recs.length; if (!n) return '';
  const ps = D.recs.map(r => r.p).sort((a, b) => a - b), avg = ps.reduce((a, b) => a + b, 0) / n, med = n % 2 ? ps[(n - 1) / 2] : (ps[n / 2 - 1] + ps[n / 2]) / 2;
  const nVer = new Set(D.recs.map(r => r.g.label + '|' + r.v.letter)).size;
  const where = P.s === 'all' && D.groups.length > 1 ? `${nVer} version${nVer === 1 ? '' : 's'} in ${D.groups.length} periods` : `${nVer} version${nVer === 1 ? '' : 's'}`;
  let h = `<div class="grid grid-cols-2 sm:grid-cols-4 gap-3 pl-cards">${[['Students', n, where], ['Average', poolPct(avg), ''], ['Median', poolPct(med), ''], ['Range', `${poolPct(ps[0])} to ${poolPct(ps[n - 1])}`, '']].map(([l, x, sub]) => `<div class="card card-b"><div class="help">${l}</div><div class="text-[20px] font-bold">${x}</div>${sub ? `<div class="help">${esc(sub)}</div>` : ''}</div>`).join('')}</div>`;
  const sorted = S.ui.gsort === 'hard' ? D.rows.slice().sort((a, b) => a.p - b.p) : D.rows;
  const byOn = !!S.ui.gpoolBy, multiPer = P.s === 'all' && D.groups.length > 1;
  const sepHTML = s => { if (!D.third || !s.hi[1] || !s.lo[1]) return ''; const a = s.hi[0] / s.hi[1], b = s.lo[0] / s.lo[1], d = a - b;
    const tag = d < -0.05 ? ' · <b class="tx-bad">weaker students did better: check the key</b>' : d < 0.1 ? ' · doesn’t separate strong from weak' : '';
    return `<div class="help pl-sep" title="Students ranked by their score on the whole test">Top third ${poolPct(a)} · bottom third ${poolPct(b)}${tag}</div>`; };
  const distHTML = s => { if (!s.dist.size) return ''; const L = [...s.dist.values()].sort((a, b) => b.n - a.n).slice(0, 6);
    return `<div class="dist">${L.map(d => `<span class="${d.ok ? 'ok' : ''}" title="${d.ok ? 'Right answer' : 'Wrong answer: ' + esc(d.lab)}">${esc(d.lab.length > 28 ? d.lab.slice(0, 27) + '…' : d.lab)}: ${d.n}</span>`).join('')}</div>`; };
  const byHTML = s => { if (!byOn) return ''; const L = [...s.by.values()].sort((a, b) => D.groups.indexOf(a.g) - D.groups.indexOf(b.g) || a.v.letter.localeCompare(b.v.letter));
    return `<div class="pl-by">${L.map(b => { const p = b.max ? b.pts / b.max : 0; return `<span class="pl-b${p < 0.5 ? ' lo' : ''}" title="${esc((b.g.label ? b.g.label + ', ' : '') + 'Version ' + b.v.letter)}: question ${b.num}, ${b.n} student${b.n === 1 ? '' : 's'}${b.tw ? ', ' + b.tw + ' copy' : ''}">${multiPer && b.g.tab ? esc(b.g.tab) + ' ' : ''}${esc(b.v.letter)}<i>Q${b.num}</i> <b>${poolPct(p)}</b> <i>(${b.n})</i>${b.tw ? ` <em>${b.tw}</em>` : ''}</span>`; }).join('')}</div>`; };
  h += `<div class="card"><div class="card-h py-2"><span>Item analysis</span><span class="seg"><button data-act="g-sort" data-v="num" aria-pressed="${S.ui.gsort !== 'hard'}">By number</button><button data-act="g-sort" data-v="hard" aria-pressed="${S.ui.gsort === 'hard'}">Hardest first</button></span></div><div class="card-b grid gap-2">`;
  h += sorted.map(s => { const tw = [...s.by.values()].some(b => b.tw), spots = new Set([...s.by.values()].map(b => b.num)).size;
    return `<div class="grid grid-cols-[2.2em_minmax(0,1.4fr)_minmax(0,1fr)_auto] gap-3 items-center pl-row"><b>${s.num ? s.num + '.' : '–'}</b><div class="min-w-0"><div class="truncate">${esc(s.title)}</div><div class="help">${TYPE_LABEL[s.type] || ''}${s.level ? ' · ' + LEVEL_LABEL[s.level] : ''}${s.standards ? ' · ' + esc(s.standards) : ''}${spots > 1 ? ` · printed as ${[...new Set([...s.by.values()].map(b => b.num))].sort((a, b) => a - b).map(x => 'Q' + x).join(', ')}` : ''}${tw ? ' · tweaked copies counted together' : ''}</div>${distHTML(s)}${sepHTML(s)}${byHTML(s)}</div><div class="bar${s.p < 0.5 ? ' lo' : ''}"><span style="width:${Math.round(s.p * 100)}%"></span></div><span class="text-[13px] whitespace-nowrap">${poolPct(s.p)} · ${s.right}/${s.n} full${s.p < 0.5 ? ' · <b class="tx-bad">reteach</b>' : ''}</span></div>`; }).join('');
  h += `</div></div>`;
  const byStd = {}; D.rows.forEach(s => String(s.standards || '').split(',').map(x => x.trim()).filter(Boolean).forEach(sd => { const o = byStd[sd] = byStd[sd] || [0, 0]; o[0] += s.pts; o[1] += s.max; }));
  if (Object.keys(byStd).length) h += `<div class="card"><div class="card-h py-2"><span>By standard</span></div><div class="card-b grid gap-2">${Object.keys(byStd).sort().map(sd => { const a = byStd[sd][1] ? byStd[sd][0] / byStd[sd][1] : 0; return `<div class="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto] gap-3 items-center"><span>${stdLabel(sd, 'block')}</span><div class="bar${a < 0.5 ? ' lo' : ''}"><span style="width:${Math.round(a * 100)}%"></span></div><span class="text-[13px]">${poolPct(a)}</span></div>`; }).join('')}</div></div>`;
  return h;
}
// Called first by renderAnalysis: draws the pooled view and returns true, or returns the scope bar for the version view
function poolAnalysis(box){
  const P = poolScope(); if (!P) return {bar:''};
  if (P.s === 'ver') return {bar:poolBarHTML(P)};
  box.innerHTML = poolBarHTML(P) + (poolHTML(P) || emptyState('chart', 'Item analysis', 'Once you grade some papers, you’ll see which questions were hardest across every version, with tweaked and flipped copies counted together.', '', ['#64d2ff', '#1aa5e0'])); return true;
}
ACT['g-pool'] = b => { S.ui.gpool = b.dataset.v; saveSoon(); renderAnalysis(); };
ACT['g-pool-by'] = () => { S.ui.gpoolBy = !S.ui.gpoolBy; saveSoon(); renderAnalysis(); };
