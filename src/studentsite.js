/* ---------- Student site: one class link per course that opens a study hub (classRun in practice.js) ----------
   Settings live in S.meta.studentSite: {report, c:{course:{id, open:{unit:{topic:{on, from, to, seq}}}, uo:{unit:{from, seq}}, opts, tw:{period:[from, to]}, sent}}}.
   Unlocking: from is a day it opens; seq waits until students finish the one before it on the hub (topic: the open topic above it in its unit;
   unit: the unit above it; set: the set above it). Finishing is worked out on the student's device (a topic: Solid or every problem done).
   The link is #class=@<id>~<script> when the teacher's sheet keeps the settings (one short-link row, replaced on each save, so the
   link never changes), else #class=<packed settings>, which is fixed: a change needs a new link. Test-only questions never go in. */
const SS_OTHER = '*'; // the topic key for a unit's questions with no topic
const ssNewId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('');
const ssOptDef = k => ({attempts:3, hints:k === 'honors' ? 'after1' : 'button', example:true, exampleAfter:2, reveal:'auto', revealAfter:3, hintCost:true, eqStep:true, eqs:true, aiGuard:'decoy', ladder:true});
function ssAll(W){ W = W || (S.meta.studentSite = isObj(S.meta.studentSite) ? S.meta.studentSite : {}); if (!isObj(W.c)) W.c = {}; return W; }
function ssOf(W, k){ const c = ssAll(W).c; if (!isObj(c[k])) c[k] = {}; const C = c[k];
  if (!/^[a-z0-9]{12}$/.test(C.id || '')) C.id = ssNewId(); if (!isObj(C.open)) C.open = {}; if (!isObj(C.uo)) C.uo = {}; C.opts = Object.assign(ssOptDef(k), isObj(C.opts) ? C.opts : {}); if (!isObj(C.tw)) C.tw = {}; return C; }
// The courses the dialog offers: the teacher's own (Courses I teach), else Regular and Honors
const ssCourses = () => { const m = myCourses(); return m.length ? m : ['regular', 'honors']; };
const ssPers = k => { const pc = S.meta.perCourse || {}; return ppPers(S.meta.periods).filter(p => pc['Period ' + p] === k || pc[p] === k).sort(perNumCmp); };
// Questions a course's students may get: not retired, not test-only, a kind the practice page checks, and right for the course's level
function ssPool(k){ const L = levelOf({courseLevel:k, levelSet:S.config.levelSet}); return S.bank.filter(q => !q.retired && qPrac(q) && PRACTICE_TYPES.includes(q.type) && levelHas(q.courseLevels, L)); }
function ssUnits(k, pool){ const have = new Set(pool.map(q => q.topic || 'General')), cu = courseUnits(k, S.meta).filter(u => have.has(u)); return {mine:cu, more:[...have].filter(u => !cu.includes(u)).sort(unitSort)}; }
function ssTopics(unit, pool){
  const inU = pool.filter(q => (q.topic || 'General') === unit);
  const ts = topicsOf(unit, inU).map(t => ({key:t, name:t, qs:inU.filter(q => qTopics(q).includes(t))})).filter(x => x.qs.length);
  const none = inU.filter(q => !qTopics(q).length); if (none.length) ts.push({key:SS_OTHER, name:`Other ${unit} questions`, qs:none});
  return ts;
}
const ssDay = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const ssOpenNow = o => !!o && !!o.on && (!o.from || ssDay() >= o.from) && (!o.to || ssDay() <= o.to);
const ssEnded = o => !!o && !!o.on && !!o.to && ssDay() > o.to;
const ssDayTxt = v => new Date(v + 'T12:00').toLocaleDateString(undefined, {weekday:'short', month:'short', day:'numeric'});
const LOCK_SVG = '<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" style="vertical-align:-1px;margin-right:4px"><rect x="3" y="7" width="10" height="7" rx="1.5" fill="currentColor"/><path d="M5 7V5a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';
const ssDayOk = v => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v);
// A unit's own unlock rule ({from, seq}), and whether it holds a topic back today (so it isn't counted as open now)
const ssUo = (C, unit) => C && isObj(C.uo) && isObj(C.uo[unit]) ? C.uo[unit] : {};
const ssUWait = (C, unit) => { const u = ssUo(C, unit); return !!u.seq || ssDayOk(u.from) && ssDay() < u.from; };
// The units and topics in the link, in the hub's order: what "the one before it" means on students' pages
function ssLinkOrder(C, k, pool){ const U = ssUnits(k, pool), out = [];
  U.mine.concat(U.more).forEach(unit => { const O = C.open[unit] || {}, ts = ssTopics(unit, pool).filter(t => O[t.key] && O[t.key].on && !ssEnded(O[t.key])); if (ts.length) out.push({unit, ts}); });
  return out; }
// A topic's code on students' pages. It is fixed the first time the topic is opened (c), so a renamed topic keeps students' progress.
const ssCode = (unit, key, s) => s && /^[a-z0-9]{6}$/.test(s.c || '') ? s.c : pracCode(unit + '|' + key);
// The topics page renamed or merged a topic: its open/close settings (and code) follow it, in every course
function ssTopicRenamed(unit, from, to){
  const W = isObj(S.meta.studentSite) ? S.meta.studentSite : null; if (!W || !isObj(W.c) || !from || !to || from === to) return;
  Object.values(W.c).forEach(C => { const O = C && isObj(C.open) && C.open[unit]; if (!isObj(O) || !isObj(O[from])) return;
    const a = O[from]; a.c = ssCode(unit, from, a); if (!isObj(O[to]) || !O[to].on && a.on) O[to] = a; delete O[from]; });
  saveSoon();
}
// What's wrong with the settings: a test window with one end or its end before its start, a topic that closes before it opens
function ssProblems(W){
  const out = []; Object.keys((W && W.c) || {}).forEach(k => { const C = W.c[k]; if (!C) return;
    Object.keys(C.tw || {}).forEach(p => { const w = C.tw[p] || []; const e = ssTwBad(w); if (e) out.push(`${courseName(k)}, Period ${p}: ${e}`); });
    Object.keys(C.open || {}).forEach(u => Object.keys(C.open[u] || {}).forEach(t => { const s = C.open[u][t]; if (s && s.on && s.from && s.to && s.to < s.from) out.push(`${courseName(k)}, ${t === SS_OTHER ? 'Other ' + u + ' questions' : t}: the “until” date is before the “from” date`); })); });
  return out;
}
const ssTwBad = w => !w || (!w[0] && !w[1]) ? '' : !w[0] || !w[1] ? 'set both the start and the end of the test window' : w[1] <= w[0] ? 'the test window ends before it starts' : '';
// The settings students' pages get (content only: no names, no teacher key)
function ssManifest(k, W, o){
  o = o || {}; const C = ssOf(W, k), pool = ssPool(k), at = new Map(), list = [], u = [], U = ssUnits(k, pool);
  U.mine.concat(U.more).forEach(unit => { const O = C.open[unit] || {}, ts = [];
    ssTopics(unit, pool).forEach(t => { const s = O[t.key]; if (!s || !s.on || ssEnded(s)) return;
      const idx = t.qs.map(q => { if (!at.has(q.id)){ at.set(q.id, list.length); list.push(q); } return at.get(q.id); });
      ts.push([t.name, ssCode(unit, t.key, s), s.from || '', s.to || '', idx].concat(s.seq && ts.length ? [1] : [])); });
    const uo = ssUo(C, unit), ul = Object.assign({}, ssDayOk(uo.from) ? {f:uo.from} : {}, uo.seq && u.length ? {q:1} : {});
    if (ts.length) u.push(Object.keys(ul).length ? [unit, ts, ul] : [unit, ts]); });
  const rep = false, // students' progress never leaves their devices
    per = ssPers(k), lo = {forLink:true, keepImg:!!o.keepImg, id:C.id, title:'Physics study hub', level:k, opts:Object.assign({v:2, skips:-1, skip:true}, C.opts, {revealAfter:+C.opts.attempts > 1 ? +C.opts.attempts - 1 : 3}), per, mastery:0, mode:'', rt:rep ? heatURL() : ''};
  // Assigned sets (step 4c): their questions go in too (only ones this course's students may get), each with its due date for each period
  const asg = ssAsMan(C, pool, per, q => { if (!at.has(q.id)){ at.set(q.id, list.length); list.push(q); } return at.get(q.id); });
  const d = practiceData(list, lo), tw = {};
  per.forEach(p => { const w = C.tw[p]; if (Array.isArray(w) && w[0] && w[1] && w[1] > w[0]) tw[p] = [w[0], w[1]]; });
  delete d.per; delete d.live;
  const st = ssStudyData(k, list, u.map(x => x[0]));
  // bf: the light student page's bank files (one per unit) that hold this link's built-in problems
  let tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch {}
  // tz: the teacher's time zone, so "opens on" days start at the teacher's midnight on every student's device
  return Object.assign(d, {k:'hub', u, cn:courseName(k), at:new Date().toISOString()}, tz ? {tz} : {}, lo.bank && lo.bank.size ? {bf:[...lo.bank].sort()} : {}, st, per.length ? {pp:per} : {}, Object.keys(tw).length ? {tw} : {}, asg.length ? {as:asg} : {}, rep ? {rep:1} : {}, o.preview ? {pv:1} : {}, lo.dropped ? {dropped:lo.dropped} : {});
}
/* ---------- Assigned sets (step 4c) ----------
   C.as: [{id, key, name, qs:[question ids], goal:0 (finish every question) or N (N right on the first try), pd:{period:due}, due (no periods), made,
   from (the day it opens), seq (opens once students finish the set above it), ord (questions open one at a time, in order)}].
   A due is a local date and time, "2026-12-08T15:00". In the link: as:[[id, name, due or {period:due}, goal, [item indexes], key]].
   Students finish with a completion code (pgCertCode of "hub-<class id>-<set id>", the set's key, their name, the day, and "p<period>"),
   which Check a certificate verifies. Completion credit only: the code is worked out in the student's browser. */
const ssAsNewId = n => ssNewId().slice(0, n || 6);
const ssAsList = C => (Array.isArray(C.as) ? C.as : []).filter(a => isObj(a) && a.id && Array.isArray(a.qs));
const ssAsDues = (a, per) => per.length ? per.filter(p => isObj(a.pd) && ssDueOk(a.pd[p])).map(p => a.pd[p]) : ssDueOk(a.due) ? [a.due] : [];
const ssDueOk = v => typeof v === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(v) && !isNaN(new Date(v));
const ssDueTxt = v => ssDueOk(v) ? new Date(v).toLocaleString(undefined, {weekday:'short', month:'short', day:'numeric', hour:'numeric', minute:'2-digit'}) : '';
const ssAsCertId = (C, a) => 'hub-' + C.id + '-' + a.id;
// the sets a link carries: those with questions and a due date that ended less than 30 days ago
function ssAsMan(C, pool, per, idxOf){
  const inP = new Map(pool.map(q => [q.id, q])), old = Date.now() - 30 * 864e5;
  return ssAsList(C).map(a => { const qs = a.qs.map(id => inP.get(id)).filter(Boolean), dues = ssAsDues(a, per); if (!qs.length || !dues.length || dues.every(v => new Date(v).getTime() < old)) return null;
    const due = per.length ? Object.fromEntries(per.filter(p => isObj(a.pd) && ssDueOk(a.pd[p])).map(p => [p, a.pd[p]])) : a.due;
    const lk = Object.assign({}, ssDayOk(a.from) ? {f:a.from} : {}, a.seq ? {q:1} : {}, a.ord ? {o:1} : {});
    return [a.id, String(a.name || 'Assigned set').slice(0, 80), due, Math.max(0, Math.min(50, +a.goal || 0)), qs.map(idxOf), a.key].concat(Object.keys(lk).length ? [lk] : []); }).filter(Boolean);
}
// So Check a certificate knows each set: one entry in S.meta.assignments per set and course (kept after a set is deleted, so codes still check)
function ssAsRegister(W){
  const list = S.meta.assignments = Array.isArray(S.meta.assignments) ? S.meta.assignments : [];
  Object.keys((W && W.c) || {}).forEach(k => { const C = W.c[k]; if (!isObj(C) || !C.id) return; const per = ssPers(k);
    ssAsList(C).forEach(a => { const id = ssAsCertId(C, a), e = {id, key:a.key, title:`${a.name || 'Assigned set'} (${courseName(k)} study hub)`, made:a.made || new Date().toISOString(), due:'', hub:1};
      if (per.length) e.pd = Object.fromEntries(per.filter(p => isObj(a.pd) && ssDueOk(a.pd[p])).map(p => [p, a.pd[p]])); else e.due = ssDueOk(a.due) ? a.due : '';
      const i = list.findIndex(x => x && x.id === id); if (i >= 0) list[i] = Object.assign({}, list[i], e); else list.push(e); }); });
  if (list.length > 200) S.meta.assignments = list.slice(-200);
}
const ssAsGoalTxt = (a, n) => +a.goal > 0 ? `${+a.goal} right on the first try` : `finish all ${n}`;
// a week from today at 11:59 pm, as a datetime-local value
const ssDueDefault = () => { const d = new Date(Date.now() + 7 * 864e5); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + 'T23:59'; };
// What's wrong with a set being edited
function ssAsBad(a, per){
  if (!a.qs.length) return 'Pick at least one question.';
  if (per.length){ const on = per.filter(p => isObj(a.pd) && p in a.pd); if (!on.length) return 'Pick at least one period.'; const miss = on.find(p => !ssDueOk(a.pd[p])); if (miss) return `Set the due date and time for Period ${miss}.`; }
  else if (!ssDueOk(a.due)) return 'Set the due date and time.';
  if (ssDayOk(a.from) && ssAsDues(a, per).some(v => v.slice(0, 10) < a.from)) return 'It opens after it’s due. Change the “Opens on” day or the due date.';
  if (+a.goal < 0 || +a.goal > 50) return 'The goal must be between 1 and 50.';
  if (+a.goal > a.qs.length) return `The goal can’t be more than the ${a.qs.length} question${a.qs.length === 1 ? '' : 's'} picked. Each problem counts once a day.`;
  return '';
}
// What the hub's practice tests and study guides need (step 4b): every question's heat as the app judges it (hv: "1" mild, "2" medium, "3" spicy,
// students' ratings first, else the teacher's label, else medium), the mild/medium/spicy versions of one problem (fm: item indexes that share a family,
// so a practice test never asks the same problem twice), the teacher's own study guide for each unit (sg), and the minutes 5 problems get on the
// teacher's last unit test (tm), and what a practice test may ask (pe). Only questions already in the link go in, so test-only questions and other levels' questions never do.
function ssStudyData(k, list, units){
  const ix = new Map(list.map((q, i) => [q.id, i])), out = {hv:list.map(q => String(Math.max(0, LEVELS.indexOf(heatOf(q) || 'medium')) + 1)).join('')};
  const fams = new Map(); list.forEach((q, i) => { if (q.family){ if (!fams.has(q.family)) fams.set(q.family, []); fams.get(q.family).push(i); } });
  const fm = [...fams.values()].filter(a => a.length > 1); if (fm.length) out.fm = fm;
  // The teacher's study guides: the open one first, then My tests, then the library (newest first). A guide is a review sheet that keeps its heat sections.
  const docs = [S.config].concat(typeof draftsList === 'function' ? draftsList().map(x => x.config) : [], (S.history || []).filter(h => !h.archived).map(h => h.config)).filter(c => c && c.docType === 'review' && c.keepHeat && (c.sections || []).some(s => /^sg-/.test(s.id || '')) && (!c.courseLevel || c.courseLevel === k));
  const sg = {}, byId = new Map(S.bank.map(q => [q.id, q]));
  units.forEach(unit => { for (const c of docs){ const secs = [];
      (c.sections || []).filter(s => /^sg-(mild|medium|spicy)$/.test(s.id || '')).forEach(s => { const idx = (c.selected || []).filter(id => (c.assign || {})[id] === s.id && byId.has(id) && (byId.get(id).topic || 'General') === unit && ix.has(id)).map(id => ix.get(id));
        if (idx.length){ const m = String(s.title || '').match(/Choose (\d+)/i); secs.push([LEVELS.indexOf(s.id.slice(3)) + 1, m ? Math.min(+m[1], idx.length) : 0, idx]); } });
      if (secs.reduce((a, x) => a + x[2].length, 0) >= 3){ sg[unit] = [String(c.title || 'Study guide').slice(0, 80), secs]; break; } } });
  if (Object.keys(sg).length) out.sg = sg;
  // The share of a class period that 5 problems get: from the teacher's last unit test for this course (45 working minutes of a 50-minute class)
  // Practice tests (pe): the same families and topics as the teacher's last unit test, with new numbers, and never the exam items themselves.
  // [the exam's items in the link (never on a practice test), the unit's other items that share no family or topic with the exam (used only to fill in)]
  const tm = {}, pe = {}, root = q => q.family || q.twistOf || q.id;
  units.forEach(unit => { const e = (S.history || []).find(h => h && !h.archived && h.config && (h.config.docType || 'test') === 'test' && (!h.config.courseLevel || h.config.courseLevel === k) && (h.config.selected || []).length >= 5 && (h.config.selected || []).filter(id => byId.has(id) && (byId.get(id).topic || 'General') === unit).length * 2 > h.config.selected.length);
    if (!e) return; tm[unit] = Math.max(8, Math.min(45, Math.round(45 * 5 / e.config.selected.length)));
    const ex = e.config.selected.map(id => byId.get(id)).filter(Boolean), exId = new Set(ex.map(q => q.id)), exRoot = new Set(ex.map(root)), exT = new Set(ex.flatMap(q => qTopics(q)));
    const inU = list.filter(q => (q.topic || 'General') === unit), like = q => exRoot.has(root(q)) || exRoot.has(q.id) || qTopics(q).some(t => exT.has(t));
    pe[unit] = [inU.filter(q => exId.has(q.id)).map(q => ix.get(q.id)), inU.filter(q => !exId.has(q.id) && !like(q)).map(q => ix.get(q.id))]; });
  if (Object.keys(tm).length) out.tm = tm;
  if (Object.keys(pe).length) out.pe = pe;
  return out;
}
// New class links open the light student page, student.html next to index.html (build.py makes it; it loads faster on slow Chromebooks and
// works offline). It's used only once the site answers for it; else the link opens index.html, which still runs every class link, old and new.
let SS_LIGHT = null;
async function ssBase(){
  const base = siteURL(); if (!base) return '';
  if (!/^https?:\/\//.test(base)) return base;
  const light = base.split('#')[0].split('?')[0].replace(/[^/]*$/, '') + 'student.html';
  // A yes, or no answer in 6 seconds, is kept for the session; a quick "not there" is asked again next time (it may be published by then).
  if (!SS_LIGHT || SS_LIGHT.b !== base){ let ok = false, slow = false;
    try { const ac = new AbortController(), t = setTimeout(() => ac.abort(), 6000), r = await fetch(light, {method:'HEAD', cache:'no-store', signal:ac.signal}); clearTimeout(t); ok = r.ok; } catch { slow = true; }
    if (!ok && !slow) return base; SS_LIGHT = {b:base, ok}; }
  return SS_LIGHT.ok ? light : base;
}
// The class link: the short one through the sheet when there is one (it never changes), else the packed one
async function ssLink(k, W, o){
  o = o || {}; const base = await ssBase(); if (!base) return {err:'site'};
  const m = ssManifest(k, W, o), packed = base + '#class=' + await packPractice(m);
  if (o.preview || o.packed) return {link:packed, len:packed.length, m};
  if (heatURL()){ const big = await packPractice(ssManifest(k, W, {keepImg:true})), s = await plShort(big, courseName(k) + ' study hub', ssOf(W, k).id, 'class', base);
    if (s.link){ ssOf(W, k).sent = new Date().toISOString(); return {link:s.link, len:s.link.length, short:true, packedLen:packed.length, m}; }
    return {link:packed, len:packed.length, fail:s, m}; }
  return {link:packed, len:packed.length, m};
}
// After a save: courses whose short link is already out get their row in the sheet replaced, so students see the change
async function ssPush(W, skip){
  if (!heatURL()) return 0; let n = 0;
  for (const k of Object.keys(W.c || {})){ const C = W.c[k]; if (!C || !C.sent || k === skip) continue;
    const s = await plShort(await packPractice(ssManifest(k, W, {keepImg:true})), courseName(k) + ' study hub', C.id, 'class'); if (s.link){ C.sent = new Date().toISOString(); n++; } else return -1; }
  return n;
}
function ssCounts(k, W){ const C = ssOf(W, k), pool = ssPool(k); let open = 0, later = 0, ended = 0; Object.keys(C.open).forEach(u => ssTopics(u, pool).forEach(t => { const s = C.open[u][t.key]; if (s && s.on){ if (ssOpenNow(s) && !(ssDayOk(ssUo(C, u).from) && ssDay() < ssUo(C, u).from)) open++; else if (ssEnded(s)) ended++; else later++; } })); return {open, later, ended}; }
// Home: a small card that says what's open for each course
function ssHomeHTML(){
  const W = isObj(S.meta.studentSite) ? S.meta.studentSite : null, ks = ssCourses();
  const line = k => { if (!W || !W.c || !W.c[k]) return `<span class="help">${esc(courseName(k))}: not set up</span>`; const n = ssCounts(k, W); const na = ssAsList(W.c[k]).length; return `<span class="help">${esc(courseName(k))}: ${n.open} topic${n.open === 1 ? '' : 's'} open${n.later ? ` · ${n.later} later` : ''}${n.ended ? ` · ${n.ended} ended` : ''}${na ? ` · ${na} assigned set${na === 1 ? '' : 's'}` : ''}</span>`; };
  return `<section class="hm-card hm-site" aria-labelledby="hm-ss"><h3 class="hm-ch" id="hm-ss">Student site</h3><div class="hm-li"><span class="min-w-0 grid">${ks.map(line).join('')}<span class="help">One link per course for Google Classroom. Students study the topics you open, with no sign-in.</span></span><button class="btn sm" data-act="student-site">Open</button></div></section>`;
}
async function studentSiteDialog(k0){
  if (S.dirty) regen();
  const W = clone(ssAll()), ks = ssCourses(); ssAll(W);
  let k = ks.includes(k0) ? k0 : ks.includes(homeCourse()) ? homeCourse() : ks[0];
  const F2 = (l, x) => `<label class="fld"><span class="fld-l">${l}</span>${x}</label>`;
  const opt = (id, v, list) => `<select class="inp" data-o="${id}">${list.map(([a, b]) => `<option value="${a}"${String(v) === String(a) ? ' selected' : ''}>${b}</option>`).join('')}</select>`;
  // sections in the practice-page dialog's layout: a numbered rail with live summaries on the left
  const SS2 = (n, id, t, sub) => `<section class="pp2-sec" id="ss2-${id}"><div class="pp2-sh"><span class="pp2-num">${n}</span><div class="grid gap-1 min-w-0"><h4>${t}</h4>${sub ? `<span class="help">${sub}</span>` : ''}</div></div>`;
  const ss2Nav = () => { const C = ssOf(W, k), o = C.opts, per = ssPers(k), nOpen = Object.values(C.open || {}).reduce((x, O) => x + Object.values(O || {}).filter(t => t && t.on).length, 0), nA = ssAsList(C).length, nTw = per.filter(p => (C.tw[p] || []).some(Boolean)).length;
    return [['tp', 'Topics', nOpen ? `${nOpen} topic${nOpen === 1 ? '' : 's'} open` : 'Nothing open yet'], ['as', 'Assigned sets', nA ? `${nA} set${nA === 1 ? '' : 's'}` : 'None yet'], ['hp', 'Help on each problem', `${+o.attempts ? `${+o.attempts} ${+o.attempts === 1 ? 'try' : 'tries'}` : 'Unlimited tries'}, ${o.hints === 'off' ? 'no hints' : 'hints'}`], ['tw', 'Test windows', per.length ? nTw ? `${nTw} period${nTw === 1 ? '' : 's'} set` : 'None set' : 'Set periods first'], ['rp', 'Reporting and link', W.report ? 'Progress goes to your sheet' : 'Nothing leaves devices']]
      .map(([id, t, d], i) => `<button type="button" class="pp2-nv${i ? '' : ' on'}" data-go="ss2-${id}"><span class="pp2-num">${i + 1}</span><span class="pp2-nv-t"><b>${t}</b><span class="pp2-nv-s">${esc(d)}</span></span></button>`).join(''); };
  let ed = null;   // the assigned set being edited: {i (-1 for a new one), a}
  const asHTML = () => {
    const C = ssOf(W, k), pool = ssPool(k), per = ssPers(k), inP = new Set(pool.map(q => q.id)), L = ssAsList(C);
    const dueLine = a => per.length ? per.filter(p => isObj(a.pd) && ssDueOk(a.pd[p])).map(p => `Period ${esc(p)}: ${esc(ssDueTxt(a.pd[p]))}`).join(' · ') || 'no period picked' : esc(ssDueTxt(a.due)) || 'no due date';
    const lockLine = (a, i) => [ssDayOk(a.from) ? `opens ${esc(ssDayTxt(a.from))}` : '', a.seq && i > 0 ? `after “${esc(L[i - 1].name || 'Assigned set')}”` : '', a.ord ? 'questions in order' : ''].filter(Boolean).join(' · ');
    const rows = L.map((a, i) => { const n = a.qs.filter(id => inP.has(id)).length, gone = a.qs.length - n, lk = lockLine(a, i);
      return `<div class="ss-a"><span class="min-w-0 grid"><b>${esc(a.name || 'Assigned set')}</b><span class="help">${n} question${n === 1 ? '' : 's'} · goal: ${esc(ssAsGoalTxt(a, n))} · due ${dueLine(a)}</span>${lk ? `<span class="help">${LOCK_SVG}${lk}</span>` : ''}${gone ? `<span class="help tx-warn">${gone} question${gone === 1 ? ' is' : 's are'} left out (test-only, retired or not for this course).</span>` : ''}</span><span class="flex gap-1">${i ? `<button type="button" class="btn sm ghost" data-aup="${i}"${ed ? ' disabled' : ''} aria-label="Move “${esc(a.name || 'Assigned set')}” up" title="Move up">↑</button>` : ''}<button type="button" class="btn sm" data-ae="${i}"${ed ? ' disabled' : ''}>Edit</button><button type="button" class="btn sm ghost" data-ax="${i}"${ed ? ' disabled' : ''}>Delete</button></span></div>`; }).join('');
    let edH = '';
    if (ed){ const a = ed.a, U = ssUnits(k, pool), picked = new Set(a.qs);
      // a unit starts open when it has picked questions or topics open on the hub
      const uOpen = unit => ssTopics(unit, pool).some(t => t.qs.some(q => picked.has(q.id))) || Object.values(C.open[unit] || {}).some(x => x && x.on);
      const unitH = unit => { const ts = ssTopics(unit, pool), nU = ts.reduce((x, t) => x + t.qs.filter(q => picked.has(q.id)).length, 0);
        return `<details class="ss-u"${uOpen(unit) ? ' open' : ''}><summary><b>${esc(unit)}</b> <span class="help ssa-un">${nU ? `${nU} picked` : ''}</span></summary><div class="ss-ts">${ts.map(t => { const n = t.qs.filter(q => picked.has(q.id)).length;
          return `<div class="ssa-t" data-u="${esc(unit)}" data-t="${esc(t.key)}"><label class="tog"><input type="checkbox" class="ssa-tc"${n && n === t.qs.length ? ' checked' : ''}${n && n < t.qs.length ? ' data-some="1"' : ''}><span>${esc(t.name)} <span class="help ssa-tn">${n ? `${n} of ${t.qs.length}` : `${t.qs.length} question${t.qs.length === 1 ? '' : 's'}`}</span></span></label>
            <details class="ssa-qd"><summary class="help">Pick questions</summary><div class="ssa-ql">${t.qs.map(q => `<label class="tog"><input type="checkbox" class="ssa-q" value="${esc(q.id)}"${picked.has(q.id) ? ' checked' : ''}><span>${esc(q.title || 'Untitled question')} <span class="help">${esc(heatOf(q) || 'medium')}</span></span></label>`).join('')}</div></details></div>`; }).join('')}</div></details>`; };
      edH = `<div class="ss-aed boxrow" role="group" aria-label="${ed.i < 0 ? 'New assigned set' : 'Edit assigned set'}">
        <label class="fld"><span class="fld-l">Name students see</span><input class="inp" id="ssa-name" maxlength="60" placeholder="Like “Work and power practice”" value="${esc(a.name || '')}"></label>
        <div class="fld"><span class="fld-l">Questions <span class="help" id="ssa-n">${a.qs.length} picked</span></span><span class="help">Tick a topic for all its questions, or open “Pick questions”. Test-only questions are never listed.</span><div class="ss-tree">${U.mine.map(unitH).join('')}${U.more.length ? `<details class="ss-more"${U.more.some(uOpen) ? ' open' : ''}><summary class="help">Other units in your bank (${U.more.length})</summary>${U.more.map(unitH).join('')}</details>` : ''}</div></div>
        <div class="fld"><span class="fld-l">Goal</span><div class="flex flex-wrap items-center gap-2"><select class="inp" id="ssa-goal" style="width:auto"><option value="0"${+a.goal ? '' : ' selected'}>Finish every question</option><option value="n"${+a.goal ? ' selected' : ''}>Get a number right on the first try</option></select><label class="flex items-center gap-1"${+a.goal ? '' : ' hidden'} id="ssa-gnl"><input type="number" class="inp" id="ssa-gn" min="1" max="50" value="${+a.goal || Math.min(5, Math.max(1, a.qs.length || 5))}"${+a.goal ? ' data-t="1"' : ''} style="width:5em"> right on the first try</label></div><span class="help">Credit is for finishing. Students print a work report (or paste its code in Google Classroom), and you check it with Paste report codes in Data → Student site.</span></div>
        <div class="fld"><span class="fld-l">${per.length ? 'Periods and due dates' : 'Due'}</span>${per.length ? `<div class="grid gap-1">${per.map(p => { const on = isObj(a.pd) && p in a.pd; return `<div class="ssa-p flex flex-wrap items-center gap-2" data-p="${esc(p)}"><label class="tog"><input type="checkbox" class="ssa-pon"${on ? ' checked' : ''}><span>Period ${esc(p)}</span></label><input type="datetime-local" class="inp ssa-pd" value="${esc(on ? a.pd[p] || '' : '')}"${on ? '' : ' disabled'} aria-label="Period ${esc(p)} due"></div>`; }).join('')}<button type="button" class="linkbtn" data-asame="1" style="justify-self:start">Use the first due date for every ticked period</button></div>` : `<input type="datetime-local" class="inp" id="ssa-due" value="${esc(a.due || '')}" style="width:auto">`}</div>
        <div class="fld"><span class="fld-l">Unlock</span><div class="flex flex-wrap items-center gap-2"><label class="flex items-center gap-1">Opens on <input type="date" class="inp" id="ssa-from" value="${esc(a.from || '')}" style="width:auto"></label><span class="help">Blank opens it now.</span></div>
          ${ed.i !== 0 && L.length && !(ed.i < 0 && !L.length) ? `<label class="tog"><input type="checkbox" id="ssa-seq"${a.seq ? ' checked' : ''}><span>Only after students finish “${esc((ed.i < 0 ? L[L.length - 1] : L[ed.i - 1]).name || 'Assigned set')}” <span class="help">the set above it</span></span></label>` : ''}
          <label class="tog"><input type="checkbox" id="ssa-ord"${a.ord ? ' checked' : ''}><span>Questions open one at a time, in order <span class="help">Each one opens once the one before it is right, in the order listed above. No skipping or picking from a list.</span></span></label></div>
        <p class="tx-warn m-0" id="ssa-err" role="alert"></p>
        <div class="flex gap-2"><button type="button" class="btn primary sm" data-asave="1">${ed.i < 0 ? 'Add this set' : 'Done'}</button><button type="button" class="btn sm" data-acancel="1">Cancel</button></div></div>`; }
    return `${SS2(2, 'as', 'Assigned sets', 'Students see them on the hub with the due date and their progress.')}<div class="grid gap-2">${rows || (ed ? '' : '<p class="help m-0">None yet. An assigned set is a group of questions with a due date and a goal, for one or more periods.</p>')}${edH}${ed ? '' : '<button type="button" class="btn sm" data-an="1" style="justify-self:start">+ Add an assigned set</button>'}</div></section>`;
  };
  const tabHTML = () => {
    const C = ssOf(W, k), pool = ssPool(k), U = ssUnits(k, pool), per = ssPers(k), o = C.opts, sheet = !!heatURL(), LO = ssLinkOrder(C, k, pool);
    // the unit or topic just before this one on students' hub (only open ones count), for "Only after students finish …"
    const prevU = unit => { const i = LO.findIndex(x => x.unit === unit); return i > 0 ? LO[i - 1].unit : ''; };
    const prevT = (unit, key) => { const x = LO.find(y => y.unit === unit), i = x ? x.ts.findIndex(t => t.key === key) : -1; return i > 0 ? x.ts[i - 1].name : ''; };
    const unitLockHTML = unit => { const uo = ssUo(C, unit), pu = prevU(unit);
      return `<div class="ss-ulk" data-u="${esc(unit)}"><label>Unit opens on <input type="date" class="inp ss-uf" value="${esc(uo.from || '')}" aria-label="${esc(unit)} opens on"></label>${pu ? `<label class="tog"><input type="checkbox" class="ss-uq"${uo.seq ? ' checked' : ''}><span>Only after students finish “${esc(pu)}”</span></label>` : ''}</div>`; };
    const unitHTML = unit => { const ts = ssTopics(unit, pool), O = C.open[unit] || {}, on = ts.filter(t => O[t.key] && O[t.key].on).length;
      return `<details class="ss-u"${on ? ' open' : ''}><summary><b>${esc(unit)}</b> <span class="help">${on ? `${on} of ${ts.length} topic${ts.length === 1 ? '' : 's'} open` : `${ts.length} topic${ts.length === 1 ? '' : 's'}`}</span></summary>
        <div class="ss-ts"><div class="ss-uall"><button type="button" class="linkbtn" data-all="${esc(unit)}">Open all</button> · <button type="button" class="linkbtn" data-none="${esc(unit)}">Close all</button></div>${on ? unitLockHTML(unit) : ''}${ts.map(t => { const s = O[t.key] || {}, n = t.qs.length, pt = s.on ? prevT(unit, t.key) : '';
          return `<div class="ss-t${s.on ? ' on' : ''}" data-u="${esc(unit)}" data-t="${esc(t.key)}"><label class="tog"><input type="checkbox" class="ss-on"${s.on ? ' checked' : ''}><span>${esc(t.name)} <span class="help">${n} question${n === 1 ? '' : 's'}</span></span></label>
            <span class="ss-dates"><label>From <input type="date" class="inp ss-from" value="${esc(s.from || '')}"${s.on ? '' : ' disabled'}></label><label>until <input type="date" class="inp ss-to" value="${esc(s.to || '')}"${s.on ? '' : ' disabled'}></label></span>${pt ? `<label class="tog ss-tq"><input type="checkbox" class="ss-seq"${s.seq ? ' checked' : ''}><span>Only after students finish “${esc(pt)}”</span></label>` : ''}
            ${s.on && n < 4 ? `<span class="ss-low tx-warn">Only ${n} at this level. Students will see repeats; add a few more.</span>` : ''}<span class="ss-bad tx-warn" role="alert">${s.on && s.from && s.to && s.to < s.from ? 'The “until” date is before the “from” date.' : ssEnded(s) ? 'This topic has ended, so it’s left out of the link.' : ''}</span></div>`; }).join('')}</div></details>`; };
    return `<div class="pp2 ss2"><nav class="pp2-nav" aria-label="Sections">${ss2Nav()}</nav><div class="pp2-main"><p class="m-0 ss2-intro">One link for <b>${esc(courseName(k))}</b>. Students tap it, pick their period${per.length ? ` (${esc(per.join(', '))})` : ''}, and study the topics you open. ${sheet ? 'Your Google Sheet keeps these settings, so the link stays the same when you change what’s open.' : 'Without your Google Sheet the settings ride in the link, so after a change you post a new link.'}</p>
      ${SS2(1, 'tp', 'Topics students can practice', `${pool.length} questions fit ${esc(courseName(k))}. Open a topic, and give it dates if it should open or close on its own.`)}<p class="help m-0">Units, topics and assigned sets can also wait until students finish the one above them. A topic counts as finished when it’s Solid or every problem is done. Students see locked ones greyed out, with when they open.</p><div class="ss-tree">${U.mine.map(unitHTML).join('')}${U.more.length ? `<details class="ss-more"><summary class="help">Other units in your bank (${U.more.length})</summary>${U.more.map(unitHTML).join('')}</details>` : ''}${!U.mine.length && !U.more.length ? '<p class="help m-0">No questions fit this course yet.</p>' : ''}</div></section>
      ${asHTML()}
      ${SS2(3, 'hp', 'Help on each problem')}<div class="grid sm:grid-cols-2 gap-3">
        ${F2('Attempts', opt('attempts', o.attempts, [[1, '1 try'], [2, '2 tries'], [3, '3 tries'], [5, '5 tries'], [0, 'Unlimited']]))}
        ${F2('Hints', opt('hints', o.hints, [['button', 'A “Show a hint” button'], ['after1', 'Offered after the first miss'], ['off', 'No hints']]))}
        ${F2('Worked example', opt('example', o.example === false ? 0 : o.exampleAfter, [[1, 'After 1 miss'], [2, 'After 2 misses'], [3, 'After 3 misses'], [0, 'Never']]))}
        ${F2('Show the answer and solution', opt('reveal', o.reveal, [['auto', 'When attempts run out'], ['button', +o.attempts > 1 ? `Also a button after ${+o.attempts - 1} miss${+o.attempts === 2 ? '' : 'es'}` : +o.attempts === 0 ? 'Also a button after 3 misses' : 'Also a button (not with 1 try)']]))}</div>
        <label class="tog"><input type="checkbox" data-ob="ladder"${o.ladder === false ? '' : ' checked'}${o.hints === 'off' ? ' disabled' : ''}><span>Step-by-step help on calculations <span class="help">Students pick the unknown, list the givens, pick the big idea and check their equation before a worked example with other numbers. It replaces the hint and the worked example on calculations, and fades as they need less. Steps 1–5 are free here. A problem solved after the worked example counts as right after help, not first try, so the topic isn’t marked solid too soon.</span></span></label>
        <label class="tog"><input type="checkbox" checked disabled><span>Hold back test-only questions <span class="help">Questions marked “test only” never go to students.</span></span></label>
        <p class="help m-0">Each unit with enough open questions also gets a <b>practice test</b> (5 problems: 2 mild, 2 medium, 1 spicy, new numbers, no help, checked at the end) and an online <b>study guide</b> (your latest study guide for this course and unit, or one made from the open topics). Results stay on students’ devices.</p></section>
      ${SS2(4, 'tw', 'Test windows', 'The hub is closed for that period during its test.')}${per.length ? `<div class="grid gap-2">${per.map(p => { const w = C.tw[p] || []; return `<div class="ss-tw" data-p="${esc(p)}"><b>Period ${esc(p)}</b><label>From <input type="datetime-local" class="inp ss-tw0" value="${esc(w[0] || '')}"></label><label>to <input type="datetime-local" class="inp ss-tw1" value="${esc(w[1] || '')}"></label><button type="button" class="linkbtn" data-twx="${esc(p)}"${w[0] || w[1] ? '' : ' hidden'}>Clear</button><span class="ss-twbad tx-warn" role="alert">${esc(ssTwBad(w))}</span></div>`; }).join('')}</div>` : `<p class="help m-0">Set your periods for ${esc(courseName(k))} in <button type="button" class="linkbtn" data-act="courses">Courses I teach</button> so students can pick theirs and you can close the hub during a test.</p>`}</section>
      ${SS2(5, 'rp', 'Your link')}<p class="help m-0">Nothing leaves students’ devices. Students don’t type a name or period to start. They can pick their period to see its due dates, and they type their name only on a work report they print.</p>
      <div class="ss-acts flex flex-wrap gap-2"><button type="button" class="btn" id="ss-pv">Preview as a ${esc(courseName(k))} student</button><button type="button" class="btn primary" id="ss-copy">Save and copy link for Classroom</button></div><span class="help">Copying the link also saves your changes.</span><div id="ss-out" role="status"></div></section></div></div>`;
  };
  const r = await modal({title:'Student site', wide:true, body:`<div class="grid gap-3"><div class="ss-tabs" role="tablist" aria-label="Course">${ks.map(x => `<button type="button" role="tab" class="ss-tab" data-k="${x}" aria-selected="${x === k}">${esc(courseName(x))}</button>`).join('')}</div><div id="ss-body" class="grid gap-3" role="tabpanel">${tabHTML()}</div></div>`,
    actions:[{label:'Cancel', value:null}, {label:'Save', kind:'primary', value:'save', run:() => { if (ed){ toast('Finish or cancel the assigned set first', 'error'); return false; } const bad = ssProblems(W); if (bad.length){ toast('Fix this first: ' + bad[0], 'error'); return false; } }}],
    onOpen:root => {
      const some = () => $$('[data-some]', body).forEach(c => { c.indeterminate = true; });
      const body = $('#ss-body', root), redraw = () => { const y = body.closest('.mbody') ? body.closest('.mbody').scrollTop : 0; body.innerHTML = tabHTML(); some(); if (body.closest('.mbody')) body.closest('.mbody').scrollTop = y; };
      { const mbx = $('.mbox', root); if (mbx) mbx.classList.add('pp2-box'); }
      const MB = body.closest('.mbody') || body;
      const spy = () => { const secs = $$('.pp2-sec', body), navB = $$('.pp2-nv', body); if (!secs.length) return; const top = MB.getBoundingClientRect().top + 90; let cur = secs[0];
        secs.forEach(x => { if (x.getBoundingClientRect().top <= top) cur = x; }); if (MB.scrollTop + MB.clientHeight >= MB.scrollHeight - 4) cur = secs[secs.length - 1];
        navB.forEach(b => { const on = b.dataset.go === cur.id; b.classList.toggle('on', on); if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }); };
      MB.addEventListener('scroll', spy, {passive:true});
      body.addEventListener('click', e => { const b = e.target.closest('.pp2-nv'); if (!b) return; const x = $('#' + b.dataset.go, body); if (x) MB.scrollTo({top:MB.scrollTop + x.getBoundingClientRect().top - MB.getBoundingClientRect().top - 8, behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'}); });
      let navT = 0; const navSoon = () => { cancelAnimationFrame(navT); navT = requestAnimationFrame(() => { const n = $('.pp2-nav', body); if (n){ n.innerHTML = ss2Nav(); spy(); } }); };
      ['change', 'click'].forEach(ev => body.addEventListener(ev, navSoon));
      requestAnimationFrame(spy);
      // ---- the assigned set editor ----
      const asCounts = box => { const set = new Set(ed.a.qs); $('#ssa-n', box).textContent = `${ed.a.qs.length} picked`;
        $$('.ssa-q', box).forEach(c => { c.checked = set.has(c.value); });
        $$('.ssa-t', box).forEach(r => { const qs = $$('.ssa-q', r), n = qs.filter(c => c.checked).length, tc = $('.ssa-tc', r); tc.checked = n > 0 && n === qs.length; tc.indeterminate = n > 0 && n < qs.length; $('.ssa-tn', r).textContent = n ? `${n} of ${qs.length}` : `${qs.length} question${qs.length === 1 ? '' : 's'}`; });
        $$('.ss-u', box).forEach(d => { const n = new Set($$('.ssa-q', d).filter(c => c.checked).map(c => c.value)).size, u = $('.ssa-un', d); if (u) u.textContent = n ? `${n} picked` : ''; });
        // the goal follows the set's size (5, or fewer for a small set) until the teacher types one
        const gn = $('#ssa-gn', box), n = ed.a.qs.length; if (gn){ gn.max = String(Math.max(1, Math.min(50, n || 50))); if (!gn.dataset.t) gn.value = String(Math.min(5, Math.max(1, n || 5))); else if (n && +gn.value > n) gn.value = String(n); } };
      const asChange = x => { const a = ed.a, box = x.closest('.ss-aed');
        if (x.classList.contains('ssa-tc')){ const r = x.closest('.ssa-t'), ids = $$('.ssa-q', r).map(c => c.value); if (x.checked) ids.forEach(id => { if (!a.qs.includes(id)) a.qs.push(id); }); else a.qs = a.qs.filter(id => !ids.includes(id)); asCounts(box); return; }
        if (x.classList.contains('ssa-q')){ if (x.checked){ if (!a.qs.includes(x.value)) a.qs.push(x.value); } else a.qs = a.qs.filter(id => id !== x.value); asCounts(box); return; }
        if (x.id === 'ssa-goal'){ $('#ssa-gnl', box).hidden = x.value !== 'n'; return; }
        if (x.id === 'ssa-gn'){ x.dataset.t = '1'; return; }
        if (x.classList.contains('ssa-pon')){ const r = x.closest('.ssa-p'), p = r.dataset.p, inp = $('.ssa-pd', r); a.pd = isObj(a.pd) ? a.pd : {};
          if (x.checked){ a.pd[p] = inp.value || Object.values(a.pd).find(ssDueOk) || ssDueDefault(); inp.value = a.pd[p]; inp.disabled = false; } else { delete a.pd[p]; inp.value = ''; inp.disabled = true; } return; }
        if (x.classList.contains('ssa-pd')){ a.pd = isObj(a.pd) ? a.pd : {}; a.pd[x.closest('.ssa-p').dataset.p] = x.value; return; }
        if (x.id === 'ssa-due'){ a.due = x.value; return; }
        if (x.id === 'ssa-from'){ if (x.value) a.from = x.value; else delete a.from; return; }
        if (x.id === 'ssa-seq'){ a.seq = x.checked; return; }
        if (x.id === 'ssa-ord'){ a.ord = x.checked; return; }
        if (x.id === 'ssa-name') a.name = x.value; };
      const asClick = b => { const C = ssOf(W, k), per = ssPers(k);
        if (b.dataset.an){ ed = {i:-1, a:{id:ssAsNewId(), key:ssAsNewId(8), name:'', qs:[], goal:0, made:new Date().toISOString()}}; if (per.length) ed.a.pd = Object.fromEntries(per.map(p => [p, ssDueDefault()])); else ed.a.due = ssDueDefault(); redraw(); const n = $('#ssa-name', body); if (n){ n.scrollIntoView({block:'center'}); n.focus(); } return true; }
        if (b.dataset.ae != null){ const a = ssAsList(C)[+b.dataset.ae]; if (!a) return true; ed = {i:C.as.indexOf(a), a:clone(a)}; redraw(); const n = $('#ssa-name', body); if (n){ n.scrollIntoView({block:'center'}); n.focus(); } return true; }
        if (b.dataset.aup != null){ const L = ssAsList(C), i = +b.dataset.aup, a = L[i], p = L[i - 1]; if (a && p){ const j = C.as.indexOf(a), h = C.as.indexOf(p); C.as[j] = p; C.as[h] = a; } redraw(); const n = $$('[data-aup]', body).find(x => +x.dataset.aup === Math.max(1, i - 1)); if (n) n.focus(); return true; }
        if (b.dataset.ax != null){ const a = ssAsList(C)[+b.dataset.ax]; if (a){ C.as = C.as.filter(x => x !== a); toast(`Removed “${a.name || 'Assigned set'}”. Press Cancel to keep it.`); } redraw(); return true; }
        if (b.dataset.asame){ const box = b.closest('.ss-aed'), on = $$('.ssa-p', box).filter(r => $('.ssa-pon', r).checked), v = on.length ? $('.ssa-pd', on[0]).value : ''; if (!ssDueOk(v)) return true; on.forEach(r => { $('.ssa-pd', r).value = v; ed.a.pd[r.dataset.p] = v; }); return true; }
        if (b.dataset.acancel){ ed = null; redraw(); return true; }
        if (b.dataset.asave){ const a = ed.a, box = b.closest('.ss-aed'), pool = ssPool(k);
          if (per.length){ a.pd = {}; $$('.ssa-p', box).forEach(r => { if ($('.ssa-pon', r).checked) a.pd[r.dataset.p] = $('.ssa-pd', r).value; }); } else a.due = $('#ssa-due', box).value;
          a.goal = $('#ssa-goal', box).value === 'n' ? Math.max(1, Math.min(50, Math.round(+$('#ssa-gn', box).value || 1))) : 0;
          a.name = $('#ssa-name', box).value.trim().slice(0, 60);
          { const f = $('#ssa-from', box), sq = $('#ssa-seq', box), od = $('#ssa-ord', box); if (f && f.value) a.from = f.value; else delete a.from; a.seq = !!(sq && sq.checked); a.ord = !!(od && od.checked); if (!a.seq) delete a.seq; if (!a.ord) delete a.ord; }
          // in order: the order the questions are listed in the editor
          if (a.ord){ const at = new Map(); $$('.ssa-q', box).forEach(c => { if (!at.has(c.value)) at.set(c.value, at.size); }); a.qs.sort((x, y) => (at.has(x) ? at.get(x) : 1e9) - (at.has(y) ? at.get(y) : 1e9)); }
          if (!a.name){ const pk = new Set(a.qs), names = []; ssUnits(k, pool).mine.concat(ssUnits(k, pool).more).forEach(u => ssTopics(u, pool).forEach(t => { if (t.qs.some(q => pk.has(q.id)) && !names.includes(t.name)) names.push(t.name); })); a.name = (!names.length ? 'Practice set' : names.length === 1 ? names[0] + ' practice' : names.length === 2 ? names.join(' and ') : names[0] + ', ' + names[1] + ' and more').slice(0, 60).trim(); }
          const bad = ssAsBad(a, per); if (bad){ const e = $('#ssa-err', box); e.textContent = bad; return true; }
          C.as = ssAsList(C); if (ed.i < 0) C.as.push(a); else C.as[ed.i] = a; ed = null; redraw(); const r = $$('.ss-a', body).pop(); if (r) r.scrollIntoView({block:'nearest'}); return true; }
        return false; };
      const tset = (u, t) => { const C = ssOf(W, k); C.open[u] = C.open[u] || {}; const s = C.open[u][t] = C.open[u][t] || {}; s.c = ssCode(u, t, s); return s; };
      $('.ss-tabs', root).addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b || b.dataset.k === k) return; if (ed){ toast('Finish or cancel the assigned set first', 'error'); return; } k = b.dataset.k; $$('.ss-tab', root).forEach(x => x.setAttribute('aria-selected', String(x === b))); body.innerHTML = tabHTML(); });
      body.addEventListener('change', e => { const x = e.target, row = x.closest('.ss-t'), C = ssOf(W, k);
        if (ed && x.closest('.ss-aed')){ asChange(x); return; }
        const ulk = x.closest('.ss-ulk'); if (ulk){ const uo = C.uo[ulk.dataset.u] = isObj(C.uo[ulk.dataset.u]) ? C.uo[ulk.dataset.u] : {};
          if (x.classList.contains('ss-uf')){ if (x.value) uo.from = x.value; else delete uo.from; } if (x.classList.contains('ss-uq')) uo.seq = x.checked;
          if (!uo.from && !uo.seq) delete C.uo[ulk.dataset.u]; return; }
        if (row && x.classList.contains('ss-seq')){ tset(row.dataset.u, row.dataset.t).seq = x.checked; return; }
        if (row){ const s = tset(row.dataset.u, row.dataset.t);
          if (x.classList.contains('ss-on')){ s.on = x.checked; if (!s.on){ delete s.from; delete s.to; delete s.seq; } redraw(); const n = $$('.ss-t', body).find(y => y.dataset.u === row.dataset.u && y.dataset.t === row.dataset.t); if (n) $('.ss-on', n).focus(); return; }
          if (x.classList.contains('ss-from')) s.from = x.value; if (x.classList.contains('ss-to')) s.to = x.value;
          const bad = $('.ss-bad', row); if (bad) bad.textContent = s.from && s.to && s.to < s.from ? 'The “until” date is before the “from” date.' : ssEnded(s) ? 'This topic has ended, so it’s left out of the link.' : ''; return; }
        const tw = x.closest('.ss-tw'); if (tw){ const w = C.tw[tw.dataset.p] = (C.tw[tw.dataset.p] || ['', '']).slice(0, 2); w[x.classList.contains('ss-tw0') ? 0 : 1] = x.value; if (!w[0] && !w[1]) delete C.tw[tw.dataset.p]; const bad = $('.ss-twbad', tw); if (bad) bad.textContent = ssTwBad(w); const cx = $('[data-twx]', tw); if (cx) cx.hidden = !w[0] && !w[1]; return; }
        if (x.dataset.ob){ C.opts[x.dataset.ob] = x.checked; return; }
        if (x.dataset.o === 'hints'){ C.opts.hints = x.value; const lb = $('[data-ob=ladder]', body); if (lb) lb.disabled = x.value === 'off'; return; }
        if (x.dataset.o){ const v = x.value, o = C.opts; if (x.dataset.o === 'example'){ o.example = +v > 0; o.exampleAfter = +v || 2; } else if (x.dataset.o === 'attempts'){ o.attempts = +v; redraw(); const n = $('[data-o=attempts]', body); if (n) n.focus(); } else o[x.dataset.o] = v; return; }
        if (x.id === 'ss-rep'){ W.report = x.checked; if (x.checked) toast('Reporting is on for both courses. Move your sheet to your school account first if it isn’t there yet.'); } });
      body.addEventListener('click', async e => { const b = e.target.closest('button'); if (!b) return; if (asClick(b)) return;
        if (b.dataset.all != null || b.dataset.none != null){ const u = b.dataset.all != null ? b.dataset.all : b.dataset.none, on = b.dataset.all != null; ssTopics(u, ssPool(k)).forEach(t => { const s = tset(u, t.key); s.on = on; if (!on){ delete s.from; delete s.to; } }); redraw(); return; }
        if (b.dataset.twx){ delete ssOf(W, k).tw[b.dataset.twx]; redraw(); return; }
        const out = $('#ss-out', body);
        if (b.id === 'ss-pv'){ const x = await ssLink(k, W, {preview:true}); if (x.err){ toast('Set your site address in Settings first', 'error'); return; } if (!x.m.u.length && !(x.m.as || []).length){ toast('Open at least one topic first', 'error'); return; } window.open(x.link, '_blank'); return; }
        if (b.id === 'ss-copy'){
          if (ed){ toast('Finish or cancel the assigned set first', 'error'); return; }
          if (!ssCounts(k, W).open && !ssCounts(k, W).later && !ssAsList(ssOf(W, k)).length){ toast('Open at least one topic first', 'error'); return; }
          const bad = ssProblems(W); if (bad.length){ toast('Fix this first: ' + bad[0], 'error'); return; }
          ssAsRegister(W); S.meta.studentSite = clone(W); S.dirty = true; saveSoon();
          b.disabled = true; b.textContent = heatURL() ? 'Saving to your sheet…' : 'Making the link…';
          const x = await ssLink(k, W); b.disabled = false; b.textContent = 'Save and copy link for Classroom';
          if (x.err){ toast('Set your site address in Settings first', 'error'); return; }
          if (x.short && await ssPush(W, k) < 0) toast('Your other course’s link didn’t update. Press Save to try again.', 'error');
          S.meta.studentSite = clone(W); saveSoon(); renderHomeSoon();
          const ok = x.len <= GC_MAX, copied = ok && await copyText(x.link);
          out.innerHTML = `<div class="boxrow"><b>${esc(courseName(k))} class link</b><textarea class="inp mono" id="ss-link" readonly rows="2" style="font-size:12px">${esc(x.link)}</textarea>
            <div class="flex flex-wrap gap-2"><button type="button" class="btn sm" data-x="copy">Copy again</button><button type="button" class="btn sm" data-x="gc">Share to Google Classroom</button><button type="button" class="btn sm" data-x="try">Open it</button></div>
            ${x.short ? `<span class="pp-fit">${ico('check', 15)} Short link (${x.len.toLocaleString()} characters). It stays the same when you change what’s open: press Save and students see the change.</span>` : ok ? gcFitNote(x.len) + `<span class="help">This link holds the settings. After you change what’s open, copy a new link and post it in place of this one.</span>` : `<div class="warn-box"><b>Too long for Google Classroom</b> (${x.len.toLocaleString()} characters; it takes 2,024). Open fewer topics, or set up your Google Sheet for a short link that always fits.</div>`}
            ${x.fail ? plFixHTML(x.fail) : ''}${x.m.dropped ? '<span class="help">Some pictures were too big for the link and are left out. A short link through your Google Sheet keeps them.</span>' : ''}</div>`;
          if (copied) toast('Link copied. Paste it in Google Classroom.', 'success');
          out.querySelectorAll('[data-x]').forEach(y => y.onclick = async () => { const v = y.dataset.x; if (v === 'copy') toast(await copyText(x.link) ? 'Link copied' : 'Copy failed. Select the link and copy it.', 'success'); if (v === 'try') window.open(x.link, '_blank'); if (v === 'gc'){ if (!ok) toast('Too long for Google Classroom', 'error'); else window.open('https://classroom.google.com/share?url=' + encodeURIComponent(x.link), '_blank', 'noopener'); } });
          const fx = out.querySelector('[data-mi-v=short]'); if (fx) fx.onclick = async () => { const w = x.fail || {}; if (w.need === 'setup'){ if (!await heatSetupDialog()) return; } else if (w.need === 'update') await busUpdateDialog(w.url, w.v, w.min || PL_NEED, 'short class links'); else if (w.upd) await flagUpdateDialog('key'); toast('Now press Save and copy link again'); };
        } });
    }});
  if (r !== 'save') return;
  ssAsRegister(W); S.meta.studentSite = W; S.dirty = true; saveSoon(); renderHomeSoon();
  const sent = Object.values(W.c).some(C => C && C.sent);
  if (sent && !heatURL()) toast('Saved. Your Google Sheet isn’t connected, so students won’t see the change. Connect it again, or post a new link.', 'error');
  else if (sent){ toast('Saving to your sheet…'); const n = await ssPush(W); saveSoon(); toast(n < 0 ? 'Saved here, but your sheet didn’t take it. Open Student site and press Copy link to try again.' : 'Saved. Students see the change the next time they open the link.', n < 0 ? 'error' : 'success'); }
  else toast('Student site saved', 'success');
}
function renderHomeSoon(){ try { if (typeof renderHome === 'function') renderHome(); } catch {} }
ACT['student-site'] = b => studentSiteDialog(b && b.dataset ? b.dataset.k : '');
/* ---------- Study links from a test (step 4c): "Make a study link for this" ----------
   From grading (each student, or the whole class), retakes and corrections. The link is the course's class link plus "!w=<focus>": the topics
   to work on and, for corrections, each missed problem (or another version of it from the same family) to redo with new numbers and the help ladder.
   A focus holds only questions this course's students may get (never test-only ones), and no names, answers or scores. */
const ssRoot = q => q.family || q.twistOf || q.id;
// miss: [{q, num, n}] (n: how many students missed it). The topics they fall in (most missed first) and what to redo.
function ssFocusFor(k, miss, redo){
  const pool = ssPool(k), C = ssOf(ssAll(), k), inP = new Map(pool.map(q => [q.id, q])), T = new Map(), roots = new Set(miss.map(x => ssRoot(x.q)));
  miss.forEach(x => { const q = x.q, unit = q.topic || 'General', tl = ssTopics(unit, pool), own = qTopics(q);
    let hit = tl.filter(t => own.includes(t.key)); if (!hit.length) hit = tl.filter(t => t.qs.some(y => y.id === q.id || ssRoot(y) === ssRoot(q))); if (!hit.length && !own.length) hit = tl.filter(t => t.key === SS_OTHER);
    hit.slice(0, 2).forEach(t => { const s = (C.open[unit] || {})[t.key], code = ssCode(unit, t.key, s), e = T.get(code) || {name:t.name, code, n:0, open:ssOpenNow(s) && !(s && s.seq) && !ssUWait(C, unit), qs:t.qs}; e.n += x.n || 1; T.set(code, e); }); });
  const topics = [...T.values()].sort((a, b) => b.n - a.n).slice(0, 4);
  topics.forEach(t => { t.pick = t.open ? [] : t.qs.slice().sort((a, b) => (roots.has(ssRoot(b)) ? 1 : 0) - (roots.has(ssRoot(a)) ? 1 : 0)).slice(0, 6); });
  const fix = [];
  if (redo) miss.slice().sort((a, b) => (b.n || 1) - (a.n || 1)).forEach(x => { const c = inP.get(x.q.id) || pool.find(y => ssRoot(y) === ssRoot(x.q)); if (c && fix.length < 10 && !fix.some(f => f.q.id === c.id)) fix.push({q:c, num:x.num}); });
  return {topics, fix};
}
async function ssFocusPack(k, miss, o){
  const F = ssFocusFor(k, miss, o.redo); if (!F.topics.length && !F.fix.length) return null;
  const qs = [], ix = q => { let i = qs.indexOf(q); if (i < 0){ qs.push(q); i = qs.length - 1; } return i; };
  const t = F.topics.map(x => [x.name, x.code, x.pick.map(ix)]), p = F.fix.map(x => [x.num ? 'Question ' + x.num : '', ix(x.q)]);
  const lo = {forLink:true}, d = practiceData(qs, lo);
  const f = Object.assign({k:o.redo ? 'c' : 'r', n:String(o.title || '').slice(0, 80), t, p, items:d.items}, d.r ? {r:d.r} : {}, lo.bank && lo.bank.size ? {bf:[...lo.bank].sort()} : {});
  return {code:await packPractice(f), F};
}
// rows: [{name, miss:[{q, num}]}] (one row per student, or one for a retake page set). redo: corrections (each missed problem) by default.
async function ssStudyLinkDialog(src){
  const ks = ssCourses(), rows = (src.rows || []).filter(r => r.miss && r.miss.length); let k = ks.includes(src.k) ? src.k : ks.includes(homeCourse()) ? homeCourse() : ks[0];
  if (!rows.length){ toast('Nothing was missed, so there’s nothing to make a study link for', 'success'); return; }
  const many = rows.length > 1 || !!src.perStudent;
  const r = await modal({title:'Make a study link for this', wide:true, body:`<div class="grid gap-3"><p class="m-0">The link opens the study hub with a short <b>“Here’s what to work on”</b> card: the topics that were missed${src.redo ? ', and each missed problem to redo with new numbers and step-by-step help' : ''}. Test-only questions never go in, and the link has no names, answers or scores.</p>
    ${ks.length > 1 ? F('Course', `<select class="inp" id="sl-k" style="width:auto">${ks.map(x => `<option value="${x}"${x === k ? ' selected' : ''}>${esc(courseName(x))}</option>`).join('')}</select>`) : ''}
    ${many ? `<fieldset class="fld"><legend class="fld-l">Who</legend><label class="tog"><input type="radio" name="sl-who" value="each" checked><span><b>Each student</b> <span class="help">A link for each of ${rows.length} student${rows.length === 1 ? '' : 's'}, with what they missed. Paste it in a private comment.</span></span></label><label class="tog"><input type="radio" name="sl-who" value="class"><span><b>The whole class</b> <span class="help">One link with what the class missed most.</span></span></label></fieldset>` : ''}
    <fieldset class="fld"><legend class="fld-l">What</legend><label class="tog"><input type="radio" name="sl-what" value="t"${src.redo ? '' : ' checked'}><span><b>Topics to practice</b> <span class="help">Like the report’s next steps.</span></span></label><label class="tog"><input type="radio" name="sl-what" value="c"${src.redo ? ' checked' : ''}><span><b>Corrections: redo each missed problem</b> <span class="help">The same problem (or another version of it) with new numbers and step-by-step help, plus its topics.</span></span></label></fieldset></div>`,
    actions:[{label:'Cancel', value:null}, {label:'Make the link' + (many ? 's' : ''), kind:'primary', run:root => ({k:$('#sl-k', root) ? $('#sl-k', root).value : k, who:many ? ($$('[name=sl-who]', root).find(x => x.checked) || {}).value : 'class', redo:($$('[name=sl-what]', root).find(x => x.checked) || {}).value === 'c'})}]});
  if (!r) return; k = r.k;
  toast(heatURL() ? 'Making the links through your Google Sheet…' : 'Making the links…');
  const base = await ssLink(k, ssAll()); saveSoon();
  if (base.err){ toast('Set your site address in Settings first', 'error'); return; }
  let list;
  if (r.who === 'class'){ const by = new Map(); rows.forEach(x => x.miss.forEach(y => { const e = by.get(y.q.id) || {q:y.q, num:y.num, n:0}; e.n++; by.set(y.q.id, e); })); list = [{name:rows.length > 1 ? 'Whole class' : (rows[0].name || 'Everyone'), miss:[...by.values()]}]; }
  else list = rows;
  const cache = new Map();
  for (const x of list){ const key = x.miss.map(y => y.q.id + ':' + y.num).sort().join(',');
    if (!cache.has(key)){ const f = await ssFocusPack(k, x.miss, {redo:r.redo, title:src.title}); cache.set(key, f ? {link:base.link + '!w=' + f.code, F:f.F} : null); }
    const c = cache.get(key); x.link = c ? c.link : ''; x.F = c ? c.F : null; }
  const len = x => x.link ? (x.link.length <= GC_MAX ? `<span class="help">${x.link.length.toLocaleString()} characters</span>` : `<span class="help tx-warn">${x.link.length.toLocaleString()} characters: too long for Google Classroom</span>`) : '';
  const what = x => !x.F ? '<span class="help">Nothing in it can be practiced online (test-only or not for this course)</span>' : esc([x.F.fix.length ? `${x.F.fix.length} problem${x.F.fix.length === 1 ? '' : 's'} to redo` : '', x.F.topics.map(t => t.name).join(', ')].filter(Boolean).join(' · '));
  const long = list.some(x => x.link && x.link.length > GC_MAX), ok = list.filter(x => x.link);
  await modal({title:'Study links', wide:true, body:`<div class="grid gap-3"><p class="m-0 help">${esc(courseName(k))} study hub. Students land on “Here’s what to work on”, which says why: fixing mistakes is how you learn the most. ${base.short ? 'These links use your sheet’s short class link.' : 'These links hold your class settings too.'}</p>
    <div class="mpl-wrap"><table class="mpl"><thead><tr><th scope="col">${r.who === 'class' ? 'For' : 'Student'}</th><th scope="col">What to work on</th><th scope="col">Link</th></tr></thead><tbody>${list.map((x, i) => `<tr><th scope="row">${esc(x.name || 'Student')}</th><td>${what(x)}</td><td>${x.link ? `<div class="flex flex-wrap items-center gap-2"><button class="btn sm" data-sl="${i}">Copy link</button><button class="btn sm ghost" data-slo="${i}">Open</button>${len(x)}</div>` : ''}</td></tr>`).join('')}</tbody></table></div>
    ${long ? `<div class="warn-box"><b>Too long for Google Classroom</b> (it takes links up to 2,024 characters). ${base.short ? 'Pick fewer problems.' : 'Open fewer topics on the Student site, or set up your Google Sheet for a short class link that always fits.'} The links still work by email or on a website.</div>` : ok.length ? gcFitNote(Math.max(...ok.map(x => x.link.length))) : ''}
    ${base.fail ? '<p class="help m-0">Your Google Sheet didn’t make a short link this time, so these links hold your class settings. Open Student site and press Save and copy link to try the sheet again.</p>' : ''}</div>`,
    actions:(ok.length > 1 ? [{label:'Copy all (name and link)', run:async () => { toast(await copyText(ok.map(x => `${x.name}\t${x.link}`).join('\n')) ? 'Copied. Paste into a spreadsheet for two columns' : 'Copy failed', 'success'); return false; }}] : []).concat([{label:'Done', kind:'primary', value:true}]),
    onOpen:root => $('.mbox', root).addEventListener('click', async e => { const b = e.target.closest('[data-sl],[data-slo]'); if (!b) return; const x = list[+(b.dataset.sl != null ? b.dataset.sl : b.dataset.slo)]; if (!x || !x.link) return;
      if (b.dataset.slo != null){ window.open(x.link, '_blank'); return; }
      if (await copyText(x.link)){ b.textContent = 'Copied'; setTimeout(() => { b.textContent = 'Copy link'; }, 1400); } })});
}
// What each student missed on the graded test in Grade (one row each)
function ssGradeRows(v, sts){
  const items = gradeItems(v);
  return sts.map(st => { const per = studentScore(v, st).per, miss = [];
    items.forEach((it, j) => { const r = per[j]; if (!r || r.state === 'right' || r.state === 'dropped' || r.pts >= r.max - 1e-9) return; const q = S.bank.find(x => x.id === it.id) || S.bank.find(x => x.id === it.srcId) || it.q; if (q && !miss.some(y => y.q.id === q.id)) miss.push({q, num:it.num}); });
    return {name:st.name || 'Student', miss}; });
}
ACT['g-study'] = () => { const v = gradeVer(); if (!v) return; const bk = gradeBook(), sts = bk.students.filter(st => Object.values(st.resp).some(x => String(x).trim()) || Object.keys(st.over).length);
  if (!sts.length){ toast('Enter some responses first', 'error'); return; }
  ssStudyLinkDialog({title:S.config.title || v.title || 'your test', rows:ssGradeRows(v, sts), k:S.config.courseLevel, perStudent:true}); };
ACT['g-cstudy'] = () => { const v = gradeVer(); if (!v) return; const bk = gradeBook(), sts = bk.students.filter(st => Object.values(st.resp).some(x => String(x).trim()) || Object.keys(st.over).length);
  if (!sts.length){ toast('Enter some responses first', 'error'); return; }
  ssStudyLinkDialog({title:S.config.title || v.title || 'your test', rows:ssGradeRows(v, sts), k:S.config.courseLevel, perStudent:true, redo:true}); };
