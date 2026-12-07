/* ---------- Student site: the teacher's class view (step 5). Data → Student site ----------
   Built only from what the teacher already has:
   - completion codes students paste in Google Classroom (each checked with certHubFind, the same check as Check a certificate),
   - progress files students hand in from the hub ("Hand in my progress"), each checked with hubSig; an edited file is left out with a note,
   - the sheet's progress rows, only when Student site reporting is on (nothing is fetched while it is off).
   It is all kept in this EZA Physics (S.meta.tv: {codes:[{c, n, p, dn, L, at}], files:[summary], alias:{course id: {"period|name key": class-list name key}}}).
   A student is a period plus first name and last initial; names not on the class list are flagged until the teacher matches them.
   Habit milestones stay private: the view shows class-level shares, and lists one student's milestones only when that student
   ticked "show my teacher" on the file. Completion credit only: codes and files are made on students' devices. No AI. */
const TV = {k:'', per:'', sheet:{}, busy:false, bad:[], msg:''};
function tvData(){ const t = S.meta.tv = isObj(S.meta.tv) ? S.meta.tv : {}; if (!Array.isArray(t.codes)) t.codes = []; if (!Array.isArray(t.files)) t.files = []; return t; }
// "Maya R.", "Maya Rivera", "Maya Rose Rivera" and "Rivera, Maya Rose" all give the key "mayar" and show as "Maya R."
// (the first word of the first name and the last initial, the way the hub's name box keeps it)
const tvFirst = n => String(splitName(n).first || '').trim().split(/\s+/)[0] || '';
const tvKey = n => { const f = tvFirst(n).toLowerCase().replace(/[^a-z0-9]/g, ''); return f ? f + String(splitName(n).last || '').toLowerCase().replace(/[^a-z0-9]/g, '').charAt(0) : ''; };
const tvShow = n => { const f = tvFirst(n), l = String(splitName(n).last || '').trim(); return f ? f.charAt(0).toUpperCase() + f.slice(1) + (l ? ' ' + l.charAt(0).toUpperCase() + '.' : '') : ''; };
// a student is a period plus a name key, so Ava C. in Period 4 and Ava C. in Period 6 stay two students
const tvPK = p => p ? perKey(p) : '';
const tvPct = (a, b) => b ? Math.round(a / b * 100) : 0;
const tvPl = (n, w, ws) => `${n} ${n === 1 ? w : (ws || w + 's')}`;
const tvDay = dn => new Date(dn * 864e5).toLocaleDateString(undefined, {weekday:'short', month:'short', day:'numeric', timeZone:'UTC'});
const tvDn = t => { const d = new Date(t); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5; };
const tvSite = () => isObj(S.meta.studentSite) && isObj(S.meta.studentSite.c) ? S.meta.studentSite : null;
// courses with a Student site (a class id students' files and codes carry)
function tvCourses(){ const W = tvSite(); return W ? ssCourses().filter(k => isObj(W.c[k]) && /^[a-z0-9]{12}$/.test(W.c[k].id || '')) : []; }
const tvC = k => ssOf(tvSite(), k);
const tvRep = () => false; // the hub no longer sends progress to the sheet
function tvCur(){ const ks = tvCourses(); if (!ks.includes(TV.k)) TV.k = ks.includes(homeCourse()) ? homeCourse() : ks[0] || ''; const P = TV.k ? ssPers(TV.k) : []; if (TV.per && !P.includes(TV.per)) TV.per = ''; return {k:TV.k, ks, P}; }
const tvPerOk = p => !TV.per || perKey(p) === perKey(TV.per);
// every topic the course has (open or not), by the code students' pages use
function tvTopics(k){
  const C = tvC(k), pool = ssPool(k), U = ssUnits(k, pool), out = new Map();
  U.mine.concat(U.more).forEach(unit => ssTopics(unit, pool).forEach(t => { const s = (C.open[unit] || {})[t.key]; out.set(ssCode(unit, t.key, s), {unit, key:t.key, name:t.name, qs:t.qs, open:!!(s && s.on)}); }));
  return out;
}
const tvDue = (a, p) => { const v = p && isObj(a.pd) ? a.pd[p] : a.due; return ssDueOk(v) ? v : ''; };

/* ---- A handed-in progress file → what the class view needs (the file itself is not kept) ---- */
function tvSum(o, fname){
  const H = o.hub, arr = x => Array.isArray(x) ? x.filter(y => y && typeof y === 'object') : [], DAY = 864e5;
  const att = arr(H.att).filter(a => +a.d > 0), at = Date.parse(o.saved) || Math.max(0, ...att.map(a => +a.d)) || Date.now();
  // blank practice-test answers and skips are not tries (as on the hub)
  const B = new Set(); arr(H.pt).forEach(x => arr(x.q).forEach(y => { if (y.r === 'b') B.add(y.q + '|' + x.e); }));
  const tried = att.filter(a => a.r !== 'k' && !a.b && !(a.pt && B.has(a.q + '|' + a.d)));
  const tp = {}, q = {}; tried.forEach(a => { const f = a.r === 'f' ? 1 : 0; if (a.t){ const x = tp[a.t] = tp[a.t] || [0, 0]; x[0]++; x[1] += f; } const y = q[a.q] = q[a.q] || [0, 0]; y[0]++; y[1] += f; });
  const qk = Object.keys(q).sort((a, b) => q[b][0] - q[a][0]).slice(0, 300), q2 = {}; qk.forEach(id => { q2[String(id).slice(0, 40)] = q[id]; });
  // habits: the 14 days before the file was saved
  const w0 = at - 14 * DAY, inW = t => t >= w0 && t <= at + DAY, rec = tried.filter(a => inW(a.d));
  const days = new Set(rec.map(a => tvDn(a.d)).concat(arr(H.wu).filter(w => inW(+w.d || 0)).map(w => tvDn(w.d)))).size;
  const lad = tried.filter(a => a.l != null && a.d >= at - 28 * DAY).slice(-12), avg = L => L.length ? L.reduce((s, a) => s + (+a.l || 0), 0) / L.length : 0, half = Math.floor(lad.length / 2);
  const help = lad.length >= 4 ? {was:Math.round(avg(lad.slice(0, half)) * 10) / 10, now:Math.round(avg(lad.slice(half)) * 10) / 10} : null;
  const pt = arr(H.pt).filter(x => arr(x.q).some(y => y.r !== 'b')).map(x => ({p:Math.max(0, +x.p || 0), s:Math.max(0, +x.s || 0), n:+x.n || arr(x.q).length, d:+x.e || +x.d || 0})).slice(-5);
  const mk = {}; arr(H.mk).forEach(x => { if (x.k && MK_SHORT[x.k] && !x.g) mk[x.k] = (mk[x.k] || 0) + 1; });
  const ac = {}; if (isObj(H.ac)) Object.keys(H.ac).forEach(id => { const R = H.ac[id]; if (isObj(R) && +R.d > 0) ac[String(id).slice(0, 12)] = {d:+R.d, p:String(R.p || H.per || '').slice(0, 24)}; });
  // milestones only when the student chose to share them
  const ms = o.to && o.to.ms && isObj(H.ms) ? Object.fromEntries(Object.keys(H.ms).filter(k => HUB_MS.some(x => x[0] === k) && +H.ms[k] > 0).map(k => [k, +H.ms[k]])) : null;
  // the name inside the signed record (hubSig covers hub.name), never the unsigned "to" part
  const nm = tvShow(H.name || '');
  return {c:String(o.id), n:nm, p:String(H.per || '').slice(0, 24), at, f:String(fname || '').slice(0, 80), tp, q:q2, mk, ac, ms,
    hb:{days, n:tried.length, rv:tried.filter(a => a.rv).length, rvw:rec.filter(a => a.rv).length, pt, help, plan:arr(H.pl).filter(E => E.f && E.rf && E.rf.o).length, named:arr(H.mk).filter(x => x.k && !x.g).length, miss:arr(H.mk).length}};
}
// Several files at once (picked or dropped). Returns {added, updated, bad:[{f, why, t (tampered)}]}
async function tvAddFiles(files){
  const T = tvData(), W = tvSite(), byId = new Map(tvCourses().map(k => [W.c[k].id, k])), bad = []; let added = 0, updated = 0;
  for (const f of files){
    let o = null; try { o = f.size > 8e6 ? null : JSON.parse(await f.text()); } catch {}
    if (!o || o.app !== 'physgen-hub' || !isObj(o.hub)){ bad.push({f:f.name, why:'isn’t an EZA Physics progress file'}); continue; }
    if (!byId.has(String(o.id || ''))){ bad.push({f:f.name, why:/^pv/.test(String(o.id || '')) ? 'is from a preview, not a student' : 'is from a different class link'}); continue; }
    if (!o.hub.sig || o.hub.sig !== hubSig(String(o.id), o.hub)){ bad.push({f:f.name, why:'was changed after it was saved, so it was left out', t:1}); continue; }
    const fk = x => x.n ? x.c + '|' + tvPK(x.p) + '|' + tvKey(x.n) : x.c + '|file:' + x.f, s = tvSum(o, f.name), key = fk(s), i = T.files.findIndex(x => fk(x) === key);
    if (i < 0){ T.files.push(s); added++; } else if (s.at >= T.files[i].at){ T.files[i] = s; updated++; } else updated++;
  }
  if (T.files.length > 400) T.files = T.files.sort((a, b) => b.at - a.at).slice(0, 400);
  if (added || updated) saveSoon();
  return {added, updated, bad};
}

/* ---- Completion codes, pasted many at once ---- */
// Lines like the hub's "Maya R. finished “Energy set” (Regular, Period 4) on Saturday, December 5. Completion code: ABCD-EFGH",
// or "Maya R.  ABCD-EFGH" (a name and a code, as from a spreadsheet)
function tvParseCodes(text){
  const out = [];
  String(text || '').split(/\r?\n/).forEach(line => { const L = line.trim(); if (!L) return;
    // a work report code has three groups (ABCD-EFGH-JKLM); an older completion code has two
    let m = L.match(/^(.*?)\s+finished\s+[“"](.*?)[”"].*?code:?\s*([A-Z0-9]{4})-?([A-Z0-9]{4})(?:-?([A-Z0-9]{4}))?\b/i);
    if (m){ out.push({n:m[1].trim(), set:m[2], code:(m[3] + m[4] + (m[5] || '')).toUpperCase(), line:L}); return; }
    m = L.match(/^(.*?)[\s,;:|\t-]+([A-Z0-9]{4})-([A-Z0-9]{4})(?:-([A-Z0-9]{4}))?(?![A-Z0-9])/i);
    if (m && /[A-Za-z]/.test(m[1])){ out.push({n:m[1].replace(/[\s,;:|\t-]+$/, '').trim(), code:(m[2] + m[3] + (m[4] || '')).toUpperCase(), line:L}); return; }
    if (/[A-Z0-9]{4}-[A-Z0-9]{4}/i.test(L)) out.push({n:'', code:'', line:L, why:'no name'}); });
  return out;
}
// Check each with certHubFind and keep the ones that match (one per student and set; the earliest finish wins)
function tvCheckCodes(list){
  const T = tvData(), res = [];
  list.forEach(x => {
    if (!x.n || !x.code){ res.push(Object.assign({ok:false}, x)); return; }
    // the name as typed, then as the hub keeps it ("Maya Rivera" or "Rivera, Maya" → "Maya R.")
    const h = certHubFind(x.n, x.code) || (tvShow(x.n) && tvShow(x.n) !== x.n.trim() ? certHubFind(tvShow(x.n), x.code) : null); if (!h){ res.push(Object.assign({ok:false, why:'name or code doesn’t match'}, x)); return; }
    const e = {c:h.a.id, n:tvShow(x.n), p:h.p, dn:h.d, L:h.L ? 1 : 0, at:Date.now()}, i = T.codes.findIndex(y => y.c === e.c && tvPK(y.p) === tvPK(e.p) && tvKey(y.n) === tvKey(e.n));
    if (i < 0) T.codes.push(e); else if (e.dn < T.codes[i].dn) T.codes[i] = e;
    res.push(Object.assign({ok:true, a:h.a, p:h.p, dn:h.d, L:h.L, dup:i >= 0, same:rptSeen(h.a.id, h.w, e.n)}, x)); });
  if (T.codes.length > 3000) T.codes = T.codes.slice(-3000);
  saveSoon(); return res;
}
async function tvCodesDialog(){
  const r = await modal({title:'Paste report codes', wide:true, body:`<div class="grid gap-3"><p class="m-0">In Google Classroom, copy the private comments students pasted (as many as you like), then paste them all here. Each line is checked the same way as Check a work report.</p>
    <textarea class="inp mono tv-paste" id="tv-paste" rows="10" placeholder="Maya R. finished “Energy set” (Regular, Period 4) on Saturday, December 5. Report code: ABCD-EFGH-JKLM&#10;Ben T.  WXYZ-2345-6789" aria-label="Report codes"></textarea>
    <p class="help m-0">A line can also be a name and a code, like Maya R. ABCD-EFGH-JKLM or Rivera, Maya, ABCD-EFGH-JKLM. Capitals and spaces don’t matter.</p></div>`,
    actions:[{label:'Cancel', value:null}, {label:'Check codes', kind:'primary', run:root => $('#tv-paste', root).value}]});
  if (!r || !r.trim()) return;
  const list = tvParseCodes(r); if (!list.length){ toast('No codes found. Each line needs a name and a code like ABCD-EFGH-JKLM.', 'error'); return; }
  toast('Checking ' + tvPl(list.length, 'code') + '…');
  await new Promise(f => setTimeout(f, 30));
  const res = tvCheckCodes(list), ok = res.filter(x => x.ok), late = ok.filter(x => x.L), bad = res.filter(x => !x.ok);
  renderData();
  await modal({title:'Codes checked', wide:true, body:`<div class="grid gap-3"><p class="m-0" role="status"><b>${ok.length} of ${res.length}</b> matched: ${ok.length - late.length} on time, ${late.length} late.${bad.length ? ` <b class="tx-warn">${bad.length} didn’t match.</b>` : ''}</p>
    <div class="mpl-wrap"><table class="mpl"><thead><tr><th scope="col">Student</th><th scope="col">Set</th><th scope="col">Period</th><th scope="col">Finished</th><th scope="col">Result</th></tr></thead><tbody>${res.map(x => `<tr><th scope="row">${esc(x.n ? tvShow(x.n) : '—')}</th><td>${x.ok ? esc(String(x.a.title || '').replace(/ \([^()]*study hub\)$/, '')) : esc(x.set || '')}</td><td>${x.ok && x.p ? esc(x.p) : ''}</td><td>${x.ok ? esc(tvDay(x.dn)) : ''}</td><td>${x.ok ? (x.L ? '<b>Late</b>' : 'On time') + (x.dup ? ' <span class="help">(already in)</span>' : '') + (x.same ? ` <b class="tx-warn">Same work as ${esc(tvShow(x.same))}’s report</b>` : '') : `<span class="tx-warn">Not checked: ${esc(x.why || 'no match')}</span>`}</td></tr>`).join('')}</tbody></table></div>
    ${res.some(x => x.same) ? '<p class="help m-0"><b>Same work</b> means two reports have one report ID: one student’s practice was moved to another device. Talk with both students.</p>' : ''}
    ${bad.length ? '<p class="help m-0">A code that doesn’t match usually has the name spelled differently from the student’s page. Ask the student to show you their code page.</p>' : ''}
    <p class="help m-0">Completion credit only: codes are made on the student’s device. Same work means two reports share one report ID.</p></div>`, actions:[{label:'Done', kind:'primary', value:true}]});
}

/* ---- Who finished each assigned set: codes first, then handed-in files ---- */
// Each finish is keyed by period + name key. A name the teacher matched to someone on the class list (T.alias[course id]:
// {"period|name key": class-list name key}) takes that student's key.
const tvAlias = C => { const T = tvData(); return isObj(T.alias) && isObj(T.alias[C.id]) ? T.alias[C.id] : {}; };
function tvDone(k){
  const C = tvC(k), T = tvData(), per = ssPers(k), AL = tvAlias(C), out = {};
  const ent = (n, p, x) => { const pk = per.length ? tvPK(p) : '', raw = pk + '|' + tvKey(n); return Object.assign({n, p:per.length ? p || '' : '', pk, raw, key:AL[raw] ? pk + '|' + AL[raw] : raw}, x); };
  ssAsList(C).forEach(a => { const id = ssAsCertId(C, a), M = new Map();
    T.codes.filter(x => x.c === id && tvKey(x.n)).forEach(x => { const e = ent(x.n, x.p, {dn:x.dn, late:!!x.L, src:'code'}); if (!M.has(e.key)) M.set(e.key, e); });
    T.files.filter(f => f.c === C.id && f.ac && f.ac[a.id] && f.n).forEach(f => { const R = f.ac[a.id], p = per.length ? R.p || f.p : '', due = tvDue(a, p);
      const e = ent(f.n, p, {dn:tvDn(R.d), late:!!due && R.d > new Date(due).getTime(), src:'file'}); if (!M.has(e.key)) M.set(e.key, e); });
    out[a.id] = M; });
  return out;
}
// the class list for a period (Classes), as name keys and display names
function tvRoster(p){ const ro = rosterForPeriod(p); return ro && Array.isArray(ro.students) ? ro.students.filter(n => String(n).trim()).map(n => ({key:tvKey(n), n:tvShow(n), full:String(n).trim(), id:rosterIdFor({name:String(n), className:ro.name})})) : []; }
// One row per assigned set: done (each matched to the class list when there is one), not yet, and "not on your class list"
function tvSetRows(k){
  const C = tvC(k), per = ssPers(k), D = tvDone(k);
  return ssAsList(C).map(a => { const ps = per.length ? per.filter(p => isObj(a.pd) && ssDueOk(a.pd[p])) : [''], showP = ps.filter(tvPerOk);
    if (per.length && !showP.length) return null;
    const many = showP.length > 1, lab = (n, p) => n + (many && p ? ` (P${p})` : '');
    const roster = showP.flatMap(p => tvRoster(p).filter(x => x.key).map(x => Object.assign({p, pk:tvPK(p)}, x)));
    const rk = new Map(roster.map(x => [x.pk + '|' + x.key, x])), hasR = new Set(roster.map(x => x.pk)), used = new Set();
    const done = [...D[a.id].values()].filter(x => !per.length || !x.p || showP.some(p => perKey(p) === x.pk)).map(x => {
      let r = rk.get(x.key);
      // an entry with no period: the class-list student with that name, when only one has it
      if (!r && !x.pk){ const c = roster.filter(y => '|' + y.key === x.key); if (c.length === 1) r = c[0]; }
      if (r && used.has(r)) r = null; if (r) used.add(r);
      return Object.assign({}, x, r ? {r, n:r.n, p:r.p, lab:lab(r.n, r.p)} : {r:null, lab:lab(x.n, x.p), off:!!roster.length && (!x.pk || hasR.has(x.pk))}); });
    const notYet = roster.filter(x => !used.has(x)).map(x => Object.assign({lab:lab(x.n, x.p)}, x));
    return {a, ps:showP, dues:showP.map(p => ({p, due:tvDue(a, p)})), done, onTime:done.filter(x => !x.late), late:done.filter(x => x.late), notYet, off:done.filter(x => x.off), list:roster, roster:roster.length > 0, many, n:a.qs.length}; }).filter(Boolean);
}
// The due dates, once when every period shares one
const tvDues = (R, sep) => { const u = [...new Set(R.dues.map(x => x.due))]; return u.length === 1 ? `${R.dues.length > 1 ? 'All periods: ' : R.dues[0].p ? `Period ${esc(R.dues[0].p)}: ` : ''}due ${esc(ssDueTxt(u[0]))}` : R.dues.map(x => `${x.p ? `Period ${esc(x.p)}: ` : ''}due ${esc(ssDueTxt(x.due))}`).join(sep); };
async function tvMatch(k, id){
  const C = tvC(k), R = tvSetRows(k).find(x => x.a.id === id); if (!R || !R.off.length) return;
  const free = new Set(R.notYet.map(x => x.pk + '|' + x.key));
  const body = R.off.map((d, i) => { const opts = R.list.filter(x => !d.pk || x.pk === d.pk).sort((x, y) => (free.has(y.pk + '|' + y.key) - free.has(x.pk + '|' + x.key)) || x.full.localeCompare(y.full));
    return F(`${esc(d.n)}${d.p ? ` (Period ${esc(d.p)})` : ''}`, `<select class="inp" data-tvm="${i}"><option value="">Not in my class: leave out</option>${opts.map(x => `<option value="${esc(x.key)}">${esc(x.full)}${R.many && !d.pk ? ` (Period ${esc(x.p)})` : ''}${free.has(x.pk + '|' + x.key) ? '' : ' (already done)'}</option>`).join('')}</select>`); }).join('');
  const r = await modal({title:'Match names to your class list', body:`<div class="grid gap-3"><p class="help m-0">These students typed a name that isn’t on your class list in Classes (a nickname or a different spelling). Pick who each one is. It is kept for every set in this course.</p>${body}</div>`,
    actions:[{label:'Cancel', value:null}, {label:'Save', kind:'primary', run:root => $$('[data-tvm]', root).map(x => x.value)}]});
  if (!r) return;
  const T = tvData(), AL = T.alias = isObj(T.alias) ? T.alias : {}, A = AL[C.id] = isObj(AL[C.id]) ? AL[C.id] : {}; let n = 0;
  r.forEach((v, i) => { if (v){ A[R.off[i].raw] = v; n++; } });
  if (n){ saveSoon(); TV.msg = `Matched ${tvPl(n, 'name')}.`; renderData(); }
}

/* ---- Students in this course (and period): from files, plus the sheet's rows when reporting is on ---- */
function tvStudents(k){
  const C = tvC(k), M = new Map();
  tvData().files.filter(f => f.c === C.id && tvPerOk(f.p)).forEach(f => M.set(f.n ? tvPK(f.p) + '|' + tvKey(f.n) : 'file:' + f.f, Object.assign({file:1}, f, {tp:Object.assign({}, f.tp)})));
  const sh = TV.sheet[k];
  if (sh && tvRep()) Object.keys(sh.t || {}).forEach(code => (sh.t[code] || []).forEach(r => { const p = perKey(r.per), key = tvKey(r.nm) ? p + '|' + tvKey(r.nm) : ''; if (!key || !tvPerOk(p)) return;
    const v = Object.values(r.ps || {}), tried = v.filter(x => /^[frs]$/.test(x)).length, first = v.filter(x => x === 'f').length; if (!tried) return;
    let s = M.get(key); if (!s){ s = {n:tvShow(r.nm), p, tp:{}, q:{}, sheet:1}; M.set(key, s); } else s.sheet = 1;
    if (!s.tp[code] || s.tp[code][0] < tried) s.tp[code] = [tried, first];
    if (!s.file) Object.keys(r.ps || {}).forEach(id => { const x = r.ps[id]; if (!/^[frs]$/.test(x)) return; const y = s.q[id] = s.q[id] || [0, 0]; y[0]++; if (x === 'f') y[1]++; }); }));
  return [...M.values()];
}
function tvTopicRows(k, sts){
  const TP = tvTopics(k), R = new Map();
  sts.forEach(s => Object.keys(s.tp || {}).forEach(code => { const t = TP.get(code); if (!t) return; const x = R.get(code) || {code, t, st:0, n:0, f:0}; x.st++; x.n += s.tp[code][0]; x.f += s.tp[code][1]; R.set(code, x); }));
  return [...R.values()].map(x => Object.assign(x, {rate:x.n ? x.f / x.n : 0, weak:x.n >= 4 && x.st >= 2 && x.f / x.n < 0.6})).sort((a, b) => a.rate - b.rate || b.n - a.n);
}
function tvMistakes(sts){ const c = {}; let who = 0; sts.forEach(s => { const m = s.mk || {}; if (Object.keys(m).length) who++; Object.keys(m).forEach(x => { c[x] = (c[x] || 0) + m[x]; }); });
  const n = Object.values(c).reduce((a, b) => a + b, 0); return {n, who, list:Object.keys(c).filter(x => MK_SHORT[x]).sort((a, b) => c[b] - c[a]).map(x => ({k:x, c:c[x]}))}; }
// Class habits: the share of students (with a file) who show each habit, and one thing to teach next for each
function tvHabits(sts){
  const F = sts.filter(s => s.hb), N = F.length; if (!N) return {N, rows:[]};
  const cnt = f => F.filter(f).length, rows = [];
  const sp = cnt(s => s.hb.days >= 4), avgD = Math.round(F.reduce((a, s) => a + s.hb.days, 0) / N / 2 * 10) / 10;
  rows.push({k:'space', l:'Spaced their study', d:`studied on 2 or more days a week (class average ${avgD} days a week)`, a:sp, of:N,
    tip:sp * 2 < N ? 'Teach spacing: plan three 10-minute sessions this week instead of one long one. Show the day dots on the hub’s habits card.' : 'Most spread their study out. Keep due dates a few days after you assign sets.'});
  const rv = cnt(s => s.hb.rvw > 0);
  rows.push({k:'rv', l:'Did Review today', d:'did at least one review problem in the 2 weeks before their file', a:rv, of:N,
    tip:rv * 2 < N ? 'Open class with 5 minutes of Review today once a week, so students see missed problems come back with new numbers.' : 'Review today is a habit for most. Ask a student to explain why problems come back on days 1, 3, 7 and 14.'});
  const T = F.filter(s => s.hb.pt && s.hb.pt.length), cal = T.filter(s => { const x = s.hb.pt[s.hb.pt.length - 1]; return Math.abs(x.s - x.p) <= 1; }).length, over = T.filter(s => { const x = s.hb.pt[s.hb.pt.length - 1]; return x.p - x.s >= 2; }).length;
  rows.push({k:'pt', l:'Took a practice test', d:T.length ? `${cal} of ${T.length} guessed their score within 1${over ? `; ${over} guessed 2 or more too high` : ''}` : 'no practice tests yet', a:T.length, of:N,
    tip:T.length * 2 < N ? 'Before the next test, have everyone take a practice test and guess their score first.' : over * 3 >= T.length ? 'Many guessed too high. Talk about why feeling ready isn’t the same as being ready: test yourself before you decide.' : 'Guesses were close for most. Ask students to use their misses to pick what to study.'});
  const Hh = F.filter(s => s.hb.help), less = Hh.filter(s => s.hb.help.now < s.hb.help.was - 0.2).length;
  rows.push({k:'help', l:'Used less help over time', d:Hh.length ? `of ${tvPl(Hh.length, 'student')} who used the help steps enough to tell` : 'not enough help-step use to tell yet', a:less, of:Hh.length,
    tip:!Hh.length ? 'Not enough to tell yet. Ask students to try the help steps one at a time before they look at the answer.' : less * 2 < Hh.length ? 'Model trying one more step before opening help: think aloud through the first two help steps on the board.' : 'Students are leaning on help less. Point out that doing more of the thinking is what gets them ready for the test.'});
  const Mm = F.filter(s => s.hb.miss > 0), nm = Mm.filter(s => s.hb.named * 2 >= s.hb.miss).length;
  rows.push({k:'mk', l:'Named their mistakes', d:Mm.length ? `named the kind of mistake for at least half of their misses` : 'no misses recorded yet', a:nm, of:Mm.length,
    tip:!Mm.length ? 'No misses recorded yet. After a miss, students can tap what kind of mistake it was.' : nm * 2 < Mm.length ? 'After a miss, have students tap what kind of mistake it was. Do one together on the board.' : 'Most name their mistakes. Ask them which kind they make most, and what they’ll do about it.'});
  const pl = cnt(s => s.hb.plan > 0);
  rows.push({k:'plan', l:'Planned a session and looked back', d:'used the hub’s plan and said how it went at least once', a:pl, of:N,
    tip:pl * 2 < N ? 'Start a homework night together: pick a plan on the hub, then look back at the end.' : 'Planning is catching on. Ask a few students to share what they’ll do differently next time.'});
  return {N, rows};
}

/* ---- The view ---- */
const tvBar = (a, b, lab) => `<div class="pg-bar tv-bar" role="img" aria-label="${esc(lab || `${a} of ${b}`)}"><span style="width:${tvPct(a, b)}%"></span></div>`;
function tvSideHTML(){
  const {k, ks, P} = tvCur(); if (!k) return '<p class="help m-0">See your class’s assigned sets, topics and study habits from the Student site.</p>';
  const rep = tvRep(), sh = TV.sheet[k];
  return `<p class="help m-0">Your class on the Student site: assigned sets, topics and study habits. It stays in this copy of EZA Physics.</p>
    ${ks.length > 1 ? `<div class="seg" role="group" aria-label="Course">${ks.map(x => `<button data-act="tv-k" data-v="${esc(x)}" aria-pressed="${x === k}">${esc(courseName(x))}</button>`).join('')}</div>` : ''}
    ${P.length ? `<label class="fld"><span class="fld-l">Class period</span><select class="inp" id="tv-per"><option value="">All periods</option>${P.map(p => `<option value="${esc(p)}"${perKey(TV.per) === perKey(p) ? ' selected' : ''}>Period ${esc(p)}</option>`).join('')}</select></label>` : ''}
    <div class="grid gap-2"><span class="fld-l">Add what students turned in</span>
      <button class="btn" data-act="tv-codes">Paste report codes…</button>
      <button class="btn" data-act="tv-files">Add progress files…</button><input type="file" id="tv-file" accept=".json,application/json" multiple hidden>
      <span class="help">You can also drop several files on this page.</span></div>
    <div class="grid gap-2"><span class="fld-l">Share and act</span>
      <button class="btn" data-act="tv-print">Print a class summary</button>
      <button class="btn" data-act="student-site" data-k="${esc(k)}">Student site settings…</button></div>
    <div class="card card-b grid gap-1 tv-src"><b>Sheet reporting: ${rep ? 'on' : 'off'}</b>${rep ? `<span class="help">${sh ? `Sheet rows from ${esc(new Date(sh.at).toLocaleTimeString(undefined, {hour:'numeric', minute:'2-digit'}))}.` : 'Get the topic rows your students’ hubs sent.'}${sh && sh.err ? ` <span class="tx-bad">${esc(sh.err)}</span>` : ''}</span><div><button class="btn sm" data-act="tv-sheet"${TV.busy ? ' disabled' : ''}>${TV.busy ? 'Getting…' : 'Get the latest from my sheet'}</button></div>` : '<span class="help">Nothing is sent to or read from a sheet. Everything here comes from codes and files students turn in.</span>'}</div>`;
}
function tvMainHTML(){
  const {k} = tvCur(), tint = ['#34d399', '#059669'];
  if (!k) return emptyState('users', 'Set up the Student site first', 'Open Student site, open topics for each course, and post the class link in Google Classroom. Then come back here to see how your class is doing.', '<button class="btn primary" data-act="student-site">Open Student site…</button>', tint);
  const sets = tvSetRows(k), sts = tvStudents(k), files = sts.filter(s => s.file), topics = tvTopicRows(k, sts), MK = tvMistakes(sts), HB = tvHabits(sts), rep = tvRep();
  const perTxt = TV.per ? `Period ${esc(TV.per)}` : 'All periods';
  const fileHow = 'Ask students to click <b>Hand in my progress</b> at the bottom of the study hub and attach the file to an assignment in Google Classroom. Download the files from Classroom, then drop them here (or click Add progress files).';
  // assigned sets
  const nm = L => L.map(x => esc(x.lab || x.n)).join(', ');
  const setCard = R => { const a = R.a, total = R.roster ? R.done.length + R.notYet.length : R.done.length;
    return `<div class="card card-b grid gap-2 tv-set"><div class="flex flex-wrap items-baseline gap-2"><h3 class="tv-h3">${esc(a.name || 'Assigned set')}</h3><span class="help">${tvPl(R.n, 'question')} · ${esc(ssAsGoalTxt(a, R.n))}</span></div>
      <div class="help">${tvDues(R, ' · ')}</div>
      <div class="tv-sum"><span><b>${R.done.length}</b>${R.roster ? ` of ${total}` : ''} done</span><span><b>${R.onTime.length}</b> on time</span><span><b>${R.late.length}</b> late</span>${R.roster ? `<span><b>${R.notYet.length}</b> not yet</span>` : ''}</div>
      ${R.roster ? tvBar(R.done.length, total, `${R.done.length} of ${total} done`) : ''}
      ${R.onTime.length ? `<p class="m-0 tv-names"><b>On time:</b> ${nm(R.onTime)}</p>` : ''}${R.late.length ? `<p class="m-0 tv-names"><b>Late:</b> ${nm(R.late)}</p>` : ''}${R.notYet.length ? `<p class="m-0 tv-names"><b>Not yet:</b> ${nm(R.notYet)}</p>` : ''}
      ${R.off.length ? `<div class="warn-box tv-off"><b>Not on your class list:</b> ${nm(R.off)}. A nickname or a different spelling? Match them so the right student gets credit. Until then they are left out of the ID and email gradebook files. <button class="btn sm" data-act="tv-match" data-a="${esc(a.id)}">Match names…</button></div>` : ''}
      ${!R.done.length ? '<p class="help m-0">No codes yet. Ask students to paste their code into Classroom, then paste them here.</p>' : ''}${!R.roster ? '<p class="help m-0">To see who hasn’t finished, add your class list for this period in Classes.</p>' : ''}
      <div class="flex flex-wrap gap-2"><button class="btn sm" data-act="tv-gb" data-a="${esc(a.id)}">Export for gradebook…</button></div></div>`; };
  const setsH = sets.length ? sets.map(setCard).join('') : emptyState('check', 'No assigned sets yet', 'In Student site, add an assigned set with a due date for each period. Students finish it on the hub and get a work report with a code to paste in Classroom.', `<button class="btn primary" data-act="student-site" data-k="${esc(k)}">Open Student site…</button>`, tint);
  const noCodes = sets.length && !sets.some(R => R.done.length) ? `<div class="tv-empty" role="note"><b>No report codes yet.</b> Ask students to paste their code into Classroom, then paste them here. <button class="btn sm primary" data-act="tv-codes">Paste report codes…</button></div>` : '';
  // topics
  const topicsH = topics.length ? `<div class="card" style="overflow:auto"><table class="gtab w-full tv-tab"><thead><tr><th scope="col">Topic</th><th scope="col">Students</th><th scope="col">Problems tried</th><th scope="col">Right on the first try</th><th scope="col"><span class="sr-only">Action</span></th></tr></thead><tbody>${topics.map(x => `<tr${x.weak ? ' class="tv-weak"' : ''}><th scope="row">${esc(x.t.name)}<span class="help tv-u">${esc(x.t.unit)}${x.weak ? ' · <b>struggling</b>' : ''}</span></th><td>${x.st}</td><td>${x.n}</td><td>${tvBar(x.f, x.n, `${tvPct(x.f, x.n)}% right on the first try`)}<span class="help">${tvPct(x.f, x.n)}% (${x.f} of ${x.n})</span></td><td><button class="btn sm" data-act="tv-link" data-t="${esc(x.code)}" aria-label="Make a study link for ${esc(x.t.name)}">Study link</button></td></tr>`).join('')}</tbody></table></div>
    <p class="help m-0">From ${[files.length ? tvPl(files.length, 'progress file') : '', sts.some(s => s.sheet) ? 'your sheet' : ''].filter(Boolean).join(' and ')}. Struggling: under 60% right on the first try. A study link opens the hub with “Here’s what to work on”.</p>`
    : `<div class="tv-empty" role="note"><b>No topic data yet.</b> ${fileHow}${rep ? ' Or click <b>Get the latest from my sheet</b>.' : ''}</div>`;
  const mkH = MK.n ? `<div class="card card-b grid gap-2"><ul class="tv-mk">${MK.list.map(x => `<li><span>${esc(cap1tv(MK_SHORT[x.k]))}</span>${tvBar(x.c, MK.n, `${x.c} of ${MK.n}`)}<span class="help">${x.c} (${tvPct(x.c, MK.n)}%)</span></li>`).join('')}</ul><p class="m-0"><b>Teach next:</b> ${esc(MK_TIP[MK.list[0].k])}</p><p class="help m-0">${MK.n} mistakes named by ${tvPl(MK.who, 'student')}, from progress files.</p></div>`
    : `<div class="tv-empty" role="note"><b>No mistake types yet.</b> Students tap what kind of mistake it was after a miss on the hub. ${files.length ? 'None of the files have any yet.' : fileHow}</div>`;
  const hbH = HB.N ? `<div class="card" style="overflow:auto"><table class="gtab w-full tv-tab tv-hab"><thead><tr><th scope="col">Habit</th><th scope="col">Students</th><th scope="col">What to teach next</th></tr></thead><tbody>${HB.rows.map(x => `<tr><th scope="row">${esc(x.l)}<span class="help tv-u">${esc(x.d)}</span></th><td>${x.of ? `${tvBar(x.a, x.of, `${x.a} of ${x.of}`)}<span class="help">${x.a} of ${x.of} (${tvPct(x.a, x.of)}%)</span>` : '<span class="help">—</span>'}</td><td>${esc(x.tip)}</td></tr>`).join('')}</tbody></table></div>
    <p class="help m-0">From ${tvPl(HB.N, 'progress file')}, the 2 weeks before each was saved. Class-level only: each student’s milestones stay private unless they chose to share them.</p>`
    : `<div class="tv-empty" role="note"><b>No study habits yet.</b> ${fileHow}</div>`;
  const shared = files.filter(f => f.ms && Object.keys(f.ms).length);
  const filesH = files.length ? `<details class="card card-b tv-files"><summary><b>${tvPl(files.length, 'progress file')}</b> <span class="help">${shared.length ? `${shared.length} shared their milestones` : 'no one shared milestones'}</span></summary>
    <div style="overflow:auto"><table class="gtab w-full tv-tab"><thead><tr><th scope="col">Student</th><th scope="col">Period</th><th scope="col">Saved</th><th scope="col">Milestones</th><th scope="col"><span class="sr-only">Remove</span></th></tr></thead><tbody>${files.slice().sort((a, b) => String(a.n).localeCompare(String(b.n))).map(f => `<tr><th scope="row">${f.n ? esc(f.n) : `<span class="help">No name (${esc(f.f)})</span>`}</th><td>${esc(f.p || '')}</td><td>${esc(fmtDate(f.at))}</td><td>${f.ms ? (Object.keys(f.ms).length ? esc(HUB_MS.filter(x => f.ms[x[0]]).map(x => x[1]).join('; ')) : 'Shared: none yet') : '<span class="help">Private</span>'}</td><td><button class="btn sm ghost" data-act="tv-rm" data-c="${esc(f.c)}" data-f="${esc(f.f)}" data-n="${esc(f.n)}" aria-label="Remove ${esc(f.n || f.f)}">Remove</button></td></tr>`).join('')}</tbody></table></div></details>` : '';
  const badH = TV.bad.length ? `<div class="warn-box" role="status"><b>${tvPl(TV.bad.length, 'file')} left out:</b> ${TV.bad.map(b => `${esc(b.f)} ${esc(b.why)}`).join('; ')}.${TV.bad.some(b => b.t) ? ' Ask that student to hand in a new file from the hub.' : ''}</div>` : '';
  return `<div class="flex items-baseline gap-3 flex-wrap"><h2 class="pg-h">${esc(courseName(k))} · ${perTxt}</h2><span class="help">${tvPl(sts.length, 'student')} with data · completion credit only</span></div>
    ${TV.msg ? `<p class="m-0 ok-box" role="status">${esc(TV.msg)}</p>` : ''}${badH}
    <div id="tv-drop" class="tv-drop" aria-hidden="true">Drop progress files here</div>
    <section class="grid gap-2" aria-labelledby="tv-hs"><h2 class="tv-h2" id="tv-hs">Assigned sets</h2>${noCodes}${setsH}</section>
    <section class="grid gap-2" aria-labelledby="tv-ht"><h2 class="tv-h2" id="tv-ht">Topics: how the class did</h2>${topicsH}</section>
    <section class="grid gap-2" aria-labelledby="tv-hm"><h2 class="tv-h2" id="tv-hm">Most common mistake types</h2>${mkH}</section>
    <section class="grid gap-2" aria-labelledby="tv-hh"><h2 class="tv-h2" id="tv-hh">Class study habits</h2>${hbH}</section>
    ${filesH}
    <p class="help m-0">Codes and files are made on students’ devices and checked here: good for completion credit, not proof. Names show as first name and last initial.</p>`;
}
const cap1tv = s => String(s).charAt(0).toUpperCase() + String(s).slice(1);
function renderDataSite(){ $('#data-side').innerHTML = tvSideHTML(); $('#data-main').innerHTML = tvMainHTML(); TV.msg = ''; }

/* ---- Sheet rows (only when Student site reporting is on) ---- */
async function tvSheetFetch(k){
  if (!tvRep() || TV.busy) return; const url = heatURL(), C = tvC(k), TP = tvTopics(k), t = {}; let err = '';
  TV.busy = true; renderData();
  for (const code of [...TP.keys()].filter(c => TP.get(c).open)){
    try { const j = await heatRead(url, {a:'p', set:'hub:' + C.id + ':' + code}); if (heatLocked(j)){ err = 'Your sheet needs your teacher key.'; break; } if (j && Array.isArray(j.progress)) t[code] = progClean(j.progress); }
    catch { err = 'Couldn’t reach your sheet just now.'; break; } }
  TV.sheet[k] = {at:Date.now(), t, err}; TV.busy = false; renderData();
}

/* ---- Gradebook export for one set: completion credit ---- */
async function tvGradebook(k, id){
  const C = tvC(k), a = ssAsList(C).find(x => x.id === id); if (!a) return;
  const R = tvSetRows(k).find(x => x.a.id === id); if (!R) return;
  const r = await modal({title:'Export completion for your gradebook', wide:true, body:`<div class="grid gap-3"><p class="help m-0">${esc(a.name || 'Assigned set')} · ${TV.per ? 'Period ' + esc(TV.per) : 'all periods'}. Completion credit: done gets the points, whatever the score.</p>
    ${F('Format', `<select class="inp" id="tvg-fmt"><option value="simple">Simple: Name, Period, Done, Finished, On time</option><option value="sis">PowerSchool, Infinite Campus, Skyward: Student ID, Last, First, Score</option><option value="classroom">Google Classroom (by email)</option></select>`)}
    <div class="grid sm:grid-cols-3 gap-3">${F('Points for done', `<input class="inp" id="tvg-pts" type="number" min="0" step="any" value="${esc(String(S.ui.tvPts != null ? S.ui.tvPts : 10))}">`)}${F('Late work gets', '<select class="inp" id="tvg-late"><option value="full">Full points</option><option value="half">Half points</option></select>')}${F('Not done', '<select class="inp" id="tvg-miss"><option value="">Leave blank</option><option value="0">0</option></select>')}</div>
    ${F('Assignment name', `<input class="inp" id="tvg-name" value="${esc(a.name || 'Assigned set')}">`)}
    <p class="help m-0">${R.roster ? 'Everyone on your class list is included. Student IDs and emails come from Classes.' : 'Only students with a code or file are included. Add your class list in Classes to include everyone and their IDs.'}</p>
    ${R.off.length ? `<p class="warn-box m-0"><b>${tvPl(R.off.length, 'name')} not on your class list:</b> ${R.off.map(x => esc(x.lab)).join(', ')}. They are left out of the ID and email files. Click <b>Match names…</b> on the set first.</p>` : ''}</div>`,
    actions:[{label:'Cancel', value:null}, {label:'Copy by last name', run:async root => { const o = tvGbRead(root), t = tvGbRows(R, o, false).map(x => `${x.last}${x.last ? ', ' : ''}${x.first}\t${x.score}`).join('\n'); toast(t && await copyText(t) ? 'Copied: one line per student, sorted by last name like Google Classroom' : 'Nothing to copy', 'success'); return false; }}, {label:'Make file', kind:'primary', run:root => tvGbRead(root)}]});
  if (!r) return;
  S.ui.tvPts = r.pts; saveSoon();
  const L = tvGbRows(R, r, r.fmt === 'simple'), q = x => `"${String(x ?? '').replace(/"/g, '""')}"`, rows = [];
  if (r.fmt === 'simple'){ rows.push(['Student', 'Period', 'Assignment', 'Done', 'Finished', 'On time', 'Score'].map(q).join(',')); L.forEach(x => rows.push([x.name, x.p, r.name, x.d ? 'Yes' : 'No', x.d ? tvDay(x.d.dn) : '', x.d ? (x.d.late ? 'Late' : 'Yes') : '', x.score].map(q).join(','))); }
  if (r.fmt === 'sis'){ rows.push(['Student ID', 'Last Name', 'First Name', r.name].map(q).join(',')); L.forEach(x => rows.push([x.id, x.last, x.first, x.score].map(q).join(','))); }
  if (r.fmt === 'classroom'){ rows.push(['Last Name', 'First Name', 'Email Address', r.name].map(q).join(',')); L.forEach(x => rows.push([x.last, x.first, /@/.test(x.id) ? x.id : '', x.score].map(q).join(','))); }
  if (!L.length){ toast('No students yet', 'error'); return; }
  exportModal('Completion for your gradebook', `${r.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-completion-${r.fmt}.csv`, rows.join('\r\n'), 'text/csv');
}
const tvGbRead = root => ({fmt:$('#tvg-fmt', root).value, pts:Math.max(0, +$('#tvg-pts', root).value || 0), late:$('#tvg-late', root).value, miss:$('#tvg-miss', root).value, name:$('#tvg-name', root).value.trim() || 'Assigned set'});
// Everyone on the class list (matched by period + name), plus names not on it only when off is true (or there is no class list).
// Names not on the class list have no student ID or email, so the ID and email files leave them out.
function tvGbRows(R, o, off){
  const sc = d => d ? (d.late && o.late === 'half' ? Math.round(o.pts / 2 * 100) / 100 : o.pts) : o.miss, by = new Map(R.done.filter(d => d.r).map(d => [d.r, d])), out = [];
  R.list.forEach(x => { const d = by.get(x) || null, s = splitName(x.full); out.push({name:x.full, first:s.first, last:s.last, id:x.id || '', p:x.p, d, score:sc(d)}); });
  if (off || !R.roster) R.done.filter(d => !d.r).forEach(d => { const s = splitName(d.n); out.push({name:d.n + (R.roster ? ' (not on class list)' : ''), first:s.first, last:s.last, id:'', p:d.p || '', d, score:sc(d)}); });
  return out.sort((a, b) => (a.last + ' ' + a.first).toLowerCase().localeCompare((b.last + ' ' + b.first).toLowerCase()) || String(a.p).localeCompare(String(b.p)));
}

/* ---- Quick action: a study link for a topic the class struggled with (ssStudyLinkDialog) ---- */
function tvStudyLink(k, code){
  const t = tvTopics(k).get(code); if (!t) return;
  const sts = tvStudents(k), miss = new Map();
  sts.forEach(s => Object.keys(s.q || {}).forEach(id => { const x = s.q[id]; if (x[0] > x[1]){ const q = t.qs.find(y => y.id === id); if (q){ const e = miss.get(id) || {q, num:'', n:0}; e.n += x[0] - x[1]; miss.set(id, e); } } }));
  let list = [...miss.values()].sort((a, b) => b.n - a.n).slice(0, 6); if (!list.length) list = t.qs.slice(0, 4).map(q => ({q, num:'', n:1}));
  ssStudyLinkDialog({title:'Practice: ' + t.name, rows:[{name:'Whole class', miss:list}], k});
}

/* ---- Class summary to print (black and white, letter). One period fits one page; All periods prints counts per period, not names. ---- */
function tvPrintHTML(k){
  const sets = tvSetRows(k), sts = tvStudents(k), topics = tvTopicRows(k, sts), MK = tvMistakes(sts), HB = tvHabits(sts), files = sts.filter(s => s.file).length;
  const cut = (L, n) => L.length > n ? L.slice(0, n).map(x => esc(x.lab || x.n)).join(', ') + `, and ${L.length - n} more` : L.map(x => esc(x.lab || x.n)).join(', ');
  // several periods: counts for each period (names are on a one-period summary)
  const byP = (R, L) => R.many ? `<div class="tvp-n">${R.ps.map(p => `P${esc(p)}: ${L.filter(x => perKey(x.p) === perKey(p)).length}`).join(' · ')}</div>` : '';
  const names = (R, L, n) => L.length ? R.many ? byP(R, L) : `<div class="tvp-n">${cut(L, n)}</div>` : '';
  // the 4 sets due most recently (or next), so the summary stays one page for a period
  const lastDue = R => Math.max(0, ...R.dues.map(x => new Date(x.due).getTime() || 0)), now = Date.now(), PS = sets.slice().sort((a, b) => Math.abs(lastDue(a) - now) - Math.abs(lastDue(b) - now)).slice(0, 4).sort((a, b) => lastDue(a) - lastDue(b));
  const setT = sets.length ? `<table class="tvp-t tvp-sets"><colgroup><col class="c1"><col class="c2"><col class="c3"><col class="c4"><col></colgroup><thead><tr><th>Assigned set</th><th>Due</th><th>On time</th><th>Late</th><th>Not yet</th></tr></thead><tbody>${PS.map(R => `<tr><td><b>${esc(R.a.name || 'Assigned set')}</b></td><td>${(R.many ? tvDues(R, '<br>').replace(/Period /g, 'P') : tvDues(R, '<br>').replace(/^Period [^:]*: /, '')).replace('All periods: ', '').replace(/due /g, '')}</td><td>${R.onTime.length}${byP(R, R.onTime)}</td><td>${R.late.length}${names(R, R.late, 6)}</td><td>${R.roster ? R.notYet.length : '—'}${R.off.length ? ` <span class="tvp-n">(and ${R.off.length} not on your class list)</span>` : ''}${R.roster ? names(R, R.notYet, 9) : ''}</td></tr>`).join('')}</tbody></table>${sets.length > 4 ? `<p class="tvp-s">The ${PS.length} sets due closest to today. ${sets.length - PS.length} more on screen.</p>` : ''}${sets.some(R => R.many) ? '<p class="tvp-s">Pick one period before printing to see names.</p>' : ''}` : '<p>No assigned sets.</p>';
  const tT = topics.length ? `<table class="tvp-t"><thead><tr><th>Topic</th><th>Students</th><th>Tried</th><th>Right on first try</th></tr></thead><tbody>${topics.slice(0, 6).map(x => `<tr><td>${esc(x.t.name)}${x.weak ? ' <b>(struggling)</b>' : ''}</td><td>${x.st}</td><td>${x.n}</td><td>${tvPct(x.f, x.n)}%</td></tr>`).join('')}</tbody></table>${topics.length > 6 ? `<p class="tvp-s">${topics.length - 6} more topics on screen.</p>` : ''}` : '<p>No topic data yet.</p>';
  const mT = MK.n ? `<p>${MK.list.slice(0, 4).map(x => `${esc(cap1tv(MK_SHORT[x.k]))}: ${x.c} (${tvPct(x.c, MK.n)}%)`).join(' · ')}</p><p><b>Teach next:</b> ${esc(MK_TIP[MK.list[0].k])}</p>` : '<p>No mistake types yet.</p>';
  const hT = HB.N ? `<table class="tvp-t tvp-hab"><thead><tr><th>Habit</th><th>Students</th><th>What to teach next</th></tr></thead><tbody>${HB.rows.map(x => `<tr><td>${esc(x.l)}</td><td>${x.of ? `${x.a} of ${x.of}` : '—'}</td><td>${esc(x.tip)}</td></tr>`).join('')}</tbody></table>` : '<p>No progress files yet.</p>';
  return `<div class="tvp"><header class="tvp-h"><h1>${esc(courseName(k))} · ${TV.per ? 'Period ' + esc(TV.per) : 'All periods'}: Student site summary</h1><p>${esc(new Date().toLocaleDateString(undefined, {weekday:'long', month:'long', day:'numeric', year:'numeric'}))} · ${tvPl(sts.length, 'student')} with data · from report codes${files ? ` and ${tvPl(files, 'progress file')}` : ''}${sts.some(s => s.sheet) ? ' and your sheet' : ''}</p></header>
    <h2>Assigned sets (completion credit)</h2>${setT}<h2>Topics: lowest first</h2>${tT}<h2>Most common mistake types</h2>${mT}<h2>Class study habits</h2>${hT}
    <p class="tvp-s">Codes and files are made on students’ devices: good for completion credit, not proof. Milestones stay private to each student.</p></div>`;
}
function tvPrint(){
  const {k} = tvCur(); if (!k){ toast('Set up the Student site first', 'error'); return; }
  doPrint(tvPrintHTML(k), [], 'Student site report - ' + plCourseName(k));
  $('#page-style').textContent = '@page{size:letter portrait;margin:0.5in}';
}

/* ---- Events ---- */
Object.assign(ACT, {
  'tv-k':b => { TV.k = b.dataset.v; TV.per = ''; TV.bad = []; renderData(); },
  'tv-codes':() => { if (!tvCur().k){ toast('Set up the Student site first', 'error'); return; } tvCodesDialog(); },
  'tv-files':() => { const f = $('#tv-file'); if (f) f.click(); },
  'tv-print':() => tvPrint(),
  'tv-gb':b => tvGradebook(tvCur().k, b.dataset.a),
  'tv-match':b => tvMatch(tvCur().k, b.dataset.a),
  'tv-link':b => tvStudyLink(tvCur().k, b.dataset.t),
  'tv-sheet':() => tvSheetFetch(tvCur().k),
  'tv-rm':async b => { const T = tvData(), i = T.files.findIndex(f => f.c === b.dataset.c && f.f === b.dataset.f && f.n === b.dataset.n); if (i < 0) return; if (!await confirmBox('Remove this file?', `Remove ${b.dataset.n || b.dataset.f} from the class view? You can add it again later.`, 'Remove')) return; T.files.splice(i, 1); saveSoon(); renderData(); },
});
async function tvTakeFiles(list){
  list = [...list].filter(f => f && f.name); if (!list.length) return;
  if (!tvCur().k){ toast('Set up the Student site first', 'error'); return; }
  const r = await tvAddFiles(list); TV.bad = r.bad;
  TV.msg = r.added || r.updated ? `Added ${tvPl(r.added, 'file')}${r.updated ? `, updated ${r.updated}` : ''}.` : '';
  renderData(); toast(r.added || r.updated ? TV.msg + (r.bad.length ? ` ${r.bad.length} left out.` : '') : `No files added. ${r.bad.length} left out.`, r.added || r.updated ? 'success' : 'error');
}
document.addEventListener('change', e => {
  if (e.target.id === 'tv-per'){ TV.per = e.target.value; renderData(); }
  if (e.target.id === 'tv-file' && e.target.files){ const L = [...e.target.files]; e.target.value = ''; tvTakeFiles(L); }
});
const tvOn = () => S.ui.ws === 'data' && S.ui.dview === 'ss';
document.addEventListener('dragover', e => { if (!tvOn() || !e.dataTransfer || ![...e.dataTransfer.types].includes('Files')) return; e.preventDefault(); const d = $('#tv-drop'); if (d) d.classList.add('on'); });
document.addEventListener('dragleave', e => { if (!tvOn() || e.relatedTarget) return; const d = $('#tv-drop'); if (d) d.classList.remove('on'); });
document.addEventListener('drop', e => { if (!tvOn() || !e.dataTransfer || !e.dataTransfer.files || !e.dataTransfer.files.length) return; e.preventDefault(); const d = $('#tv-drop'); if (d) d.classList.remove('on'); tvTakeFiles(e.dataTransfer.files); });
