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
    per = ssPers(k), lo = {forLink:true, keepImg:!!o.keepImg, id:C.id, title:'Physics study hub', level:k, opts:Object.assign({v:2, skips:-1, skip:true}, C.opts, {revealAfter:+C.opts.attempts > 1 ? +C.opts.attempts - 1 : 3}), per, mastery:0, mode:'', rt:heatURL()}; // rt: anonymous mild/medium/spicy ratings go to the teacher's ratings sheet
  // Assigned sets (step 4c): their questions go in too (only ones this course's students may get), each with its due date for each period
  const asg = ssAsMan(C, pool, per, q => { if (!at.has(q.id)){ at.set(q.id, list.length); list.push(q); } return at.get(q.id); });
  const d = practiceData(list, lo), tw = {};
  per.forEach(p => { const w = C.tw[p]; if (Array.isArray(w) && w[0] && w[1] && w[1] > w[0]) tw[p] = [w[0], w[1]]; });
  delete d.per; delete d.live;
  const st = ssStudyData(k, list, u.map(x => x[0]));
  // bf: the light student page's bank files (one per unit) that hold this link's built-in problems
  let tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch {}
  // tz: the teacher's time zone, so "opens on" days start at the teacher's midnight on every student's device
  return Object.assign(d, {k:'hub', u, cn:courseName(k), at:new Date().toISOString()}, tz ? {tz} : {}, lo.bank && lo.bank.size ? {bf:[...lo.bank].sort()} : {}, st, per.length ? {pp:per} : {}, Object.keys(tw).length ? {tw} : {}, asg.length ? {as:asg} : {}, ssVq(C).length ? {vq:ssVq(C)} : {}, rep ? {rep:1} : {}, o.preview ? {pv:1} : {}, lo.dropped ? {dropped:lo.dropped} : {});
}
/* ---------- Video lab question sets (written in the video lab, S.meta.vlSets) ----------
   Every set goes to every course unless the teacher turns it off for a course (C.vqOff: set ids), so a new set reaches students at once. */
let SS_VQP = 0;
window.vlqHost = {sets:() => Array.isArray(S.meta.vlSets) ? S.meta.vlSets : [],
  // students' hub links that the site or the ratings sheet keeps get the new questions a few seconds after the last change
  save:L => { S.meta.vlSets = L; S.dirty = true; saveSoon(); clearTimeout(SS_VQP); SS_VQP = setTimeout(async () => { try { const W = S.meta.studentSite; if (ssOut(W)) await ssPush(W); } catch (e){} }, 4000); }};
const ssVq = C => (typeof vlqTSets === 'function' ? vlqTSets() : []).filter(s => !(Array.isArray(C.vqOff) && C.vqOff.includes(s.id)));
function ssVqRows(C){ const L = typeof vlqTSets === 'function' ? vlqTSets() : [];
  if (!L.length) return `<div class="ss-opt"><span class="ss-opt-t"><b>Video lab questions</b><span class="help">None yet. Write question sets in Games → Video lab → Questions, and students get them here.</span></span></div>`;
  const off = Array.isArray(C.vqOff) ? C.vqOff : [];
  return L.map(s => `<label class="ss-opt"><span class="ss-opt-t"><b>Video lab questions: ${esc(s.t)}</b><span class="help">${s.q.length} question${s.q.length === 1 ? '' : 's'}${s.vid === 'sample' ? ' · uses the sample video' : ''}. Edit in Games → Video lab.</span></span><input type="checkbox" class="ss-sw" data-vq="${esc(s.id)}"${off.includes(s.id) ? '' : ' checked'}></label>`).join(''); }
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
// Short class links kept by the EZA Physics site (api/worker.js): #class=@<id>. Every teacher gets one, with or without a Google Sheet.
// The site keeps only the hub's settings (topics, problems, dates), never anything about students. C.ek is the link's edit key: the site
// stores only its hash, so only this teacher's app (on any computer they sign in on, since it syncs with their work) can change the link.
// C.ss: when this course's site link was last saved (it's out, so later saves update it). C.sent is the older sheet link's.
const ssEk = C => { if (!/^[a-f0-9]{32}$/.test(C.ek || '')) C.ek = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join(''); return C.ek; };
async function ssSitePut(C, big){
  for (let i = 0; i < 2; i++){
    try { const ac = new AbortController(), t = setTimeout(() => ac.abort(), 20000), r = await fetch(LINK_API + C.id, {method:'PUT', headers:{'Content-Type':'application/json'}, body:JSON.stringify({d:big, k:ssEk(C)}), signal:ac.signal}); clearTimeout(t);
      const j = await r.json().catch(() => null); if (j && j.ok){ C.ss = new Date().toISOString(); return true; }
      // another teacher already has this id (settings copied from a colleague): this course gets its own id and key, and a new link
      if (j && j.why === 'taken' && !i){ C.id = ssNewId(); delete C.ek; delete C.ss; delete C.sent; continue; }
      return false; } catch { if (i) return false; }
  }
  return false;
}
// The class link: the site's short link (it never changes), else the sheet's short link, else the packed one
async function ssLink(k, W, o){
  o = o || {}; const base = await ssBase(); if (!base) return {err:'site'};
  const m = ssManifest(k, W, o), packed = base + '#class=' + await packPractice(m);
  if (o.preview || o.packed) return {link:packed, len:packed.length, m};
  { const C = ssOf(W, k), big = await packPractice(ssManifest(k, W, {keepImg:true}));
    if (await ssSitePut(C, big)){ const link = base + '#class=@' + C.id;
      // a sheet link this course already posted keeps getting the same settings, so students using it see the change too
      if (C.sent && heatURL()) try { await plShort(big, courseName(k) + ' study hub', C.id, 'class', base); } catch {}
      return {link, len:link.length, short:true, packedLen:packed.length, m}; } }
  if (heatURL()){ const big = await packPractice(ssManifest(k, W, {keepImg:true})), s = await plShort(big, courseName(k) + ' study hub', ssOf(W, k).id, 'class', base);
    if (s.link){ ssOf(W, k).sent = new Date().toISOString(); return {link:s.link, len:s.link.length, short:true, packedLen:packed.length, m}; }
    return {link:packed, len:packed.length, fail:s, m}; }
  return {link:packed, len:packed.length, m};
}
// After a save: courses whose short link is already out get their row in the sheet replaced, so students see the change
// Once: class links already out get the ratings sheet address, so students in the study hub are asked how spicy each problem was
async function ssRatingsOnce(){
  const W = isObj(S.meta.studentSite) ? S.meta.studentSite : null;
  if (!W || W.rt1 || !heatURL() || !W.c || !Object.values(W.c).some(C => C && C.sent)) return;
  try { const n = await ssPush(W); if (n >= 0){ W.rt1 = 1; saveSoon(); } } catch {}
}
async function ssPush(W, skip){
  let n = 0;
  for (const k of Object.keys(W.c || {})){ const C = W.c[k]; if (!C || !(C.ss || C.sent && heatURL()) || k === skip) continue;
    const big = await packPractice(ssManifest(k, W, {keepImg:true}));
    if (C.ss){ const id = C.id; if (!await ssSitePut(C, big) || C.id !== id) return -1; }
    if (C.sent && heatURL()){ const s = await plShort(big, courseName(k) + ' study hub', C.id, 'class'); if (s.link) C.sent = new Date().toISOString(); else if (!C.ss) return -1; }
    n++; }
  return n;
}
const ssOut = W => !!W && Object.values(W.c || {}).some(C => C && (C.ss || C.sent));
function ssCounts(k, W){ const C = ssOf(W, k), pool = ssPool(k); let open = 0, later = 0, ended = 0; Object.keys(C.open).forEach(u => ssTopics(u, pool).forEach(t => { const s = C.open[u][t.key]; if (s && s.on){ if (ssOpenNow(s) && !(ssDayOk(ssUo(C, u).from) && ssDay() < ssUo(C, u).from)) open++; else if (ssEnded(s)) ended++; else later++; } })); return {open, later, ended}; }
// Home: a small card that says what's open for each course
function ssHomeHTML(){
  const W = isObj(S.meta.studentSite) ? S.meta.studentSite : null, ks = ssCourses();
  const line = k => { if (!W || !W.c || !W.c[k]) return `<span class="help">${esc(courseName(k))}: not set up</span>`; const n = ssCounts(k, W); const na = ssAsList(W.c[k]).length; return `<span class="help">${esc(courseName(k))}: ${n.open} topic${n.open === 1 ? '' : 's'} open${n.later ? ` · ${n.later} later` : ''}${n.ended ? ` · ${n.ended} ended` : ''}${na ? ` · ${na} assigned set${na === 1 ? '' : 's'}` : ''}</span>`; };
  // Not set up anywhere yet: one line says what it is. Once a course has it, each course gets its own status line
  const none = !ks.some(k => W && W.c && W.c[k]);
  return `<section class="hm-card hm-site" aria-labelledby="hm-ss"><div class="hm-ssh"><h3 class="hm-ch" id="hm-ss">Student site</h3><button class="btn sm" data-act="student-site">Open</button></div><div class="grid">${none ? '<span class="help">Not set up yet. One link per course for Google Classroom; students study the topics you open, with no sign-in.</span>' : ks.map(line).join('')}</div></section>`;
}
// The unit a course's lesson plans are in today (else the unit picked on Home), if this course's students have questions in it
function ssPlanUnit(k, pool){
  const has = u => !!u && pool.some(q => (q.topic || 'General') === u);
  try { if (typeof plData === 'function' && typeof plUnitOf === 'function'){ const b = plData().plans[k]; if (b && isObj(b.days) && Object.keys(b.days).length){ const u = homeBankUnit(plUnitOf(b, ssDay()).u); if (has(u)) return u; } } } catch {}
  const u = isObj(S.meta.unitBy) && S.meta.unitBy[k] || S.meta.unit || ''; return has(u) ? u : '';
}
// Every bank topic a course's lesson plans have named this school year, up to today: [{unit, topic}]
function ssTaughtList(k, pool){
  try { if (typeof plTaughtRange !== 'function' || typeof plYearStart !== 'function') return [];
    const keys = new Map(); return plTaughtRange(k, plYearStart(k), ssDay()).filter(x => { if (!keys.has(x.unit)) keys.set(x.unit, new Set(ssTopics(x.unit, pool).map(t => t.key))); return keys.get(x.unit).has(x.topic); });
  } catch { return []; }
}
// The dated changes students will notice, soonest first: units, topics and sets that open, topics' last days, sets' due dates, test windows
function ssEvents(C, k, pool){
  const today = ssDay(), ev = [], U = ssUnits(k, pool), per = ssPers(k);
  U.mine.concat(U.more).forEach(unit => { const O = C.open[unit] || {}, ts = ssTopics(unit, pool).filter(t => O[t.key] && O[t.key].on), uo = ssUo(C, unit);
    if (ts.length && ssDayOk(uo.from) && uo.from > today) ev.push({d:uo.from, t:`${unit} opens`});
    ts.forEach(t => { const s = O[t.key]; if (ssDayOk(s.from) && s.from > today) ev.push({d:s.from, t:`${t.name} opens`}); if (ssDayOk(s.to) && s.to >= today) ev.push({d:s.to, t:`${t.name}: last day`}); }); });
  ssAsList(C).forEach(a => { const n = a.name || 'Assigned set'; if (ssDayOk(a.from) && a.from > today) ev.push({d:a.from, t:`“${n}” opens`});
    const du = ssAsDues(a, per).map(v => v.slice(0, 10)).filter(v => v >= today).sort()[0]; if (du) ev.push({d:du, t:`“${n}” due`}); });
  per.forEach(p => { const w = C.tw[p]; if (Array.isArray(w) && w[0] && w[0].slice(0, 10) >= today) ev.push({d:w[0].slice(0, 10), t:`Period ${p} test: hub closed`}); });
  return ev.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);
}
const ssDayShort = v => v === ssDay() ? 'Today' : new Date(v + 'T12:00').toLocaleDateString(undefined, {weekday:'short', month:'short', day:'numeric'});
// Where the course's link stands, in a few words
const ssLinkState = C => C && C.ss ? `Posted ${new Date(C.ss).toLocaleDateString(undefined, {month:'short', day:'numeric'})}. Saving updates it.` : !heatURL() ? (C && (C.cp || C.sent) ? `Copied ${new Date(C.cp || C.sent).toLocaleDateString(undefined, {month:'short', day:'numeric'})}. After a change, copy a new one.` : 'Not posted yet') : C && C.sent ? `Posted ${new Date(C.sent).toLocaleDateString(undefined, {month:'short', day:'numeric'})}. Saving updates it.` : 'Not posted yet';
async function studentSiteDialog(k0){
  if (S.dirty) regen();
  const W = clone(ssAll()), ks = ssCourses(); ssAll(W);
  let k = ks.includes(k0) ? k0 : ks.includes(homeCourse()) ? homeCourse() : ks[0];
  const F2 = (l, x) => `<label class="fld"><span class="fld-l">${l}</span>${x}</label>`;
  const opt = (id, v, list) => `<select class="inp" data-o="${id}">${list.map(([a, b]) => `<option value="${a}"${String(v) === String(a) ? ' selected' : ''}>${b}</option>`).join('')}</select>`;
  // sections in the practice-page dialog's layout: a numbered rail with live summaries on the left
  const SS2 = (n, id, t, sub) => `<section class="pp2-sec" id="ss2-${id}"><div class="pp2-sh"><span class="pp2-num">${n}</span><div class="grid gap-1 min-w-0"><h4>${t}</h4>${sub ? `<span class="help">${sub}</span>` : ''}</div></div>`;
  const ss2Nav = () => { const C = ssOf(W, k), o = C.opts, per = ssPers(k), nA = ssAsList(C).length, nTw = per.filter(p => (C.tw[p] || []).some(Boolean)).length;
    return [['tp', 'Topics', (n => n.open || n.later ? `${n.open} open${n.later ? ` · ${n.later} later` : ''}` : 'Nothing open yet')(ssCounts(k, W))], ['as', 'Assigned sets', nA ? `${nA} set${nA === 1 ? '' : 's'}` : 'None yet'], ['hp', 'Help on each problem', `${+o.attempts ? `${+o.attempts} ${+o.attempts === 1 ? 'try' : 'tries'}` : 'Unlimited tries'}, ${o.hints === 'off' ? 'no hints' : 'hints'}`], ['tw', 'Test windows', per.length ? nTw ? `${nTw} period${nTw === 1 ? '' : 's'} set` : 'None set' : 'Set periods first'], ['rp', 'Share the link', ssLinkState(C).split('. ')[0]]]
      .map(([id, t, d], i) => `<button type="button" class="pp2-nv${i ? '' : ' on'}" data-go="ss2-${id}"><span class="pp2-num">${i + 1}</span><span class="pp2-nv-t"><b>${t}</b><span class="pp2-nv-s">${esc(d)}</span></span></button>`).join(''); };
  let ed = null;   // the assigned set being edited: {i (-1 for a new one), a}
  const asHTML = () => {
    const C = ssOf(W, k), pool = ssPool(k), per = ssPers(k), inP = new Set(pool.map(q => q.id)), L = ssAsList(C);
    // periods that share a due date are listed together: "Tue, Dec 15, 11:59 PM (P4, P6, P7)"
    const dueLine = a => { if (!per.length) return esc(ssDueTxt(a.due)) || 'no due date';
      const g = new Map(); per.filter(p => isObj(a.pd) && ssDueOk(a.pd[p])).forEach(p => { const t = ssDueTxt(a.pd[p]); g.set(t, (g.get(t) || []).concat(p)); });
      return [...g].map(([t, ps]) => `${esc(t)} (${ps.length === per.length && g.size === 1 ? 'all periods' : ps.map(p => 'P' + esc(p)).join(', ')})`).join(' · ') || 'no period picked'; };
    const lockLine = (a, i) => [ssDayOk(a.from) ? `opens ${esc(ssDayTxt(a.from))}` : '', a.seq && i > 0 ? `after “${esc(L[i - 1].name || 'Assigned set')}”` : '', a.ord ? 'questions in order' : ''].filter(Boolean).join(' · ');
    const rows = L.map((a, i) => { const n = a.qs.filter(id => inP.has(id)).length, gone = a.qs.length - n, lk = lockLine(a, i);
      return `<div class="ss-a"><span class="min-w-0 grid"><b>${esc(a.name || 'Assigned set')}</b><span class="help">${n} question${n === 1 ? '' : 's'} · goal: ${esc(ssAsGoalTxt(a, n))} · due ${dueLine(a)}</span>${lk ? `<span class="help">${LOCK_SVG}${lk}</span>` : ''}${gone ? `<span class="help tx-warn">${gone} question${gone === 1 ? ' is' : 's are'} left out (test-only, retired or not for this course).</span>` : ''}</span><span class="flex gap-1">${i ? `<button type="button" class="btn sm ghost" data-aup="${i}"${ed ? ' disabled' : ''} aria-label="Move “${esc(a.name || 'Assigned set')}” up" title="Move up">↑</button>` : ''}<button type="button" class="btn sm" data-ae="${i}"${ed ? ' disabled' : ''}>Edit</button><button type="button" class="btn sm ghost" data-ax="${i}"${ed ? ' disabled' : ''}>Delete</button></span></div>`; }).join('');
    let edH = '';
    if (ed){ const a = ed.a, U = ssUnits(k, pool), picked = new Set(a.qs);
      // a unit starts open when it has picked questions or topics open on the hub
      const uOpen = unit => ssTopics(unit, pool).some(t => t.qs.some(q => picked.has(q.id))) || Object.values(C.open[unit] || {}).some(x => x && x.on);
      const unitH = unit => { const ts = ssTopics(unit, pool), nU = ts.reduce((x, t) => x + t.qs.filter(q => picked.has(q.id)).length, 0);
        return `<details class="ss-u ssa-u"${uOpen(unit) ? ' open' : ''}><summary>${CHEV}<b>${esc(unit)}</b><span class="ssa-un">${nU ? `${nU} picked` : plural(ts.length, 'topic')}</span></summary><div class="ss-ts">${ts.map(t => { const n = t.qs.filter(q => picked.has(q.id)).length;
          return `<div class="ssa-t" data-u="${esc(unit)}" data-t="${esc(t.key)}"><label class="tog"><input type="checkbox" class="ssa-tc"${n && n === t.qs.length ? ' checked' : ''}${n && n < t.qs.length ? ' data-some="1"' : ''}><span>${esc(t.name)}</span></label><span class="ssa-tn">${n ? `${n} of ${t.qs.length}` : `${t.qs.length}`}</span><button type="button" class="ssa-qb" aria-expanded="false" title="Pick single questions from ${esc(t.name)}">Choose${CHEV}</button>
            <div class="ssa-ql" hidden>${t.qs.map(q => `<label class="tog"><input type="checkbox" class="ssa-q" value="${esc(q.id)}"${picked.has(q.id) ? ' checked' : ''}><span>${esc(q.title || 'Untitled question')} <span class="help">${esc(heatOf(q) || 'medium')}</span></span></label>`).join('')}</div></div>`; }).join('')}</div></details>`; };
      const row = (l, x, cls) => `<div class="ssa-row${cls ? ' ' + cls : ''}"><span class="ssa-l">${l}</span><div class="ssa-c">${x}</div></div>`;
      const gN = +a.goal;
      edH = `<div class="ss-aed" role="group" aria-label="${ed.i < 0 ? 'New assigned set' : 'Edit assigned set'}"><div class="ssa-head"><b>${ed.i < 0 ? 'New assigned set' : 'Edit assigned set'}</b><span class="ssa-pk" id="ssa-n">${a.qs.length} picked</span></div>
        ${row('<label for="ssa-name">Name</label>', `<input class="inp" id="ssa-name" maxlength="60" placeholder="Like “Work and power practice”" value="${esc(a.name || '')}">`)}
        ${row('Questions', `<span class="help">Tick a topic for all of it, or Choose single questions.</span><div class="ss-tree">${U.mine.map(unitH).join('')}${U.more.length ? `<details class="ss-more"${U.more.some(uOpen) ? ' open' : ''}><summary class="help">Other units in your bank (${U.more.length})</summary>${U.more.map(unitH).join('')}</details>` : ''}</div>`, 'ssa-qrow')}
        ${row('Goal', `<div class="flex flex-wrap items-center gap-2"><div class="seg" role="group" aria-label="Goal"><button type="button" data-gl="0" aria-pressed="${!gN}">Finish every question</button><button type="button" data-gl="n" aria-pressed="${!!gN}">Right on the first try</button></div><input type="hidden" id="ssa-goal" value="${gN ? 'n' : '0'}"><label class="flex items-center gap-1"${gN ? '' : ' hidden'} id="ssa-gnl"><input type="number" class="inp" id="ssa-gn" min="1" max="50" value="${gN || Math.min(5, Math.max(1, a.qs.length || 5))}"${gN ? ' data-t="1"' : ''} style="width:4.5em" aria-label="How many right on the first try"> questions</label></div><span class="help">Students print a work report for credit. Check it in Data → Student site.</span>`)}
        ${row(per.length ? 'Due' : '<label for="ssa-due">Due</label>', per.length ? `<div class="ssa-ps">${per.map(p => { const on = isObj(a.pd) && p in a.pd; return `<div class="ssa-p" data-p="${esc(p)}"><label class="tog"><input type="checkbox" class="ssa-pon"${on ? ' checked' : ''}><span>Period ${esc(p)}</span></label><input type="datetime-local" class="inp ssa-pd" value="${esc(on ? a.pd[p] || '' : '')}"${on ? '' : ' disabled'} aria-label="Period ${esc(p)} due"></div>`; }).join('')}</div>${per.length > 1 ? '<button type="button" class="btn sm ghost" data-asame="1" style="justify-self:start">Same due date for every period</button>' : ''}` : `<input type="datetime-local" class="inp" id="ssa-due" value="${esc(a.due || '')}" style="width:auto">`)}
        ${row('<label for="ssa-from">Opens</label>', `<div class="flex flex-wrap items-center gap-2"><input type="date" class="inp" id="ssa-from" value="${esc(a.from || '')}" style="width:auto"><span class="help">Blank opens it now.</span></div>
          ${ed.i !== 0 && L.length && !(ed.i < 0 && !L.length) ? `<label class="tog"><input type="checkbox" id="ssa-seq"${a.seq ? ' checked' : ''}><span>Only after students finish “${esc((ed.i < 0 ? L[L.length - 1] : L[ed.i - 1]).name || 'Assigned set')}”</span></label>` : ''}
          <label class="tog"><input type="checkbox" id="ssa-ord"${a.ord ? ' checked' : ''}><span>One question at a time, in order</span></label>`)}
        <p class="tx-warn m-0" id="ssa-err" role="alert"></p>
        <div class="ssa-foot"><button type="button" class="btn sm" data-acancel="1">Cancel</button><button type="button" class="btn primary sm" data-asave="1">${ed.i < 0 ? 'Add this set' : 'Done'}</button></div></div>`; }
    return `${SS2(2, 'as', 'Assigned sets', 'Questions with a goal and a due date. Students see them first on the hub.')}<div class="grid gap-2">${rows || (ed ? '' : '')}${edH}${ed ? '' : '<button type="button" class="btn sm" data-an="1" style="justify-self:start">+ Add an assigned set</button>'}</div></section>`;
  };
  // Topics view state, kept across redraws: units shown open (null: work it out), the filter, other units shown, topics with their dates showing
  let exp = null, flt = 'all', showMore = false, qry = '';
  const dOpen = new Set();
  const CHEV = '<svg class="ss-chev" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  // A topic's dates as one short pill: "Any day", "Dec 9 – Dec 20", "From Dec 9", "Until Dec 20", plus "after the one above"
  const dShort = v => new Date(v + 'T12:00').toLocaleDateString(undefined, {month:'short', day:'numeric'});
  const datePill = (s, pt) => { const a = ssDayOk(s.from), b = ssDayOk(s.to), d = a && b ? `${dShort(s.from)} – ${dShort(s.to)}` : a ? `From ${dShort(s.from)}` : b ? `Until ${dShort(s.to)}` : '';
    const q = s.seq && pt ? 'After previous' : ''; return [d, q].filter(Boolean).join(' · ') || 'Any day'; };
  // What students see now, what's coming, quick ways to open what's been taught, and the link
  const nowHTML = (C, pool, U) => {
    const n = ssCounts(k, W), units = U.mine.concat(U.more).filter(u => ssTopics(u, pool).some(t => { const s = (C.open[u] || {})[t.key]; const uo = ssUo(C, u); return ssOpenNow(s) && !(ssDayOk(uo.from) && ssDay() < uo.from); })).length, nA = ssAsList(C).length;
    const first = !n.open && !n.later && !nA && !C.sent && !C.ss;
    const taught = ssTaughtList(k, pool), tNew = taught.filter(x => !((C.open[x.unit] || {})[x.topic] || {}).on).length;
    const pu = ssPlanUnit(k, pool), puTs = pu ? ssTopics(pu, pool) : [], puOff = puTs.filter(t => !((C.open[pu] || {})[t.key] || {}).on).length;
    const qa = [tNew ? `<button type="button" class="hm-pill ss-qa" data-qa="taught" title="Turns on every topic your lesson plans for ${esc(courseName(k))} have named this school year">Open everything taught so far <span class="ss-qn">+${tNew}</span></button>` : '',
      pu && puOff ? `<button type="button" class="hm-pill ss-qa" data-qa="unit" data-u="${esc(pu)}" title="Turns on every topic in the unit you’re teaching now">Open this unit: ${esc(pu)} <span class="ss-qn">+${puOff}</span></button>` : ''].filter(Boolean);
    const ev = ssEvents(C, k, pool).slice(0, 4);
    const head = first ? 'Nothing is open yet' : n.open ? `${plural(n.open, 'topic')} open${units ? ` in ${plural(units, 'unit')}` : ''}` : 'No topics open today';
    const sub = first ? 'Turn on the topics you’ve taught, then copy the link and post it in Google Classroom. You can change what’s open any time.'
      : [n.later ? `${n.later} more open later` : '', n.ended ? `${n.ended} ended` : '', nA ? plural(nA, 'assigned set') : ''].filter(Boolean).join(' · ') || 'Students can practice these now, with no sign-in.';
    return `<div class="ss-now${first ? ' first' : ''}"><div class="ss-now-m"><span class="ss-now-k">What ${esc(courseName(k))} students see</span><b class="ss-now-h">${head}</b><span class="help">${sub}</span>${qa.length ? `<div class="ss-qas">${qa.join('')}</div>` : ''}</div>
      <div class="ss-linkbox"><span class="ss-now-k">Class link</span><span class="ss-ls">${esc(ssLinkState(C))}</span><div class="flex flex-wrap gap-2"><button type="button" class="btn primary ss-copy">Copy link for Classroom</button><button type="button" class="btn ss-pv">Preview</button></div></div>
      ${ev.length ? `<div class="ss-soon"><span class="ss-now-k">Coming up</span><ul>${ev.map(e => `<li><span class="ss-soon-d">${esc(ssDayShort(e.d))}</span><span>${esc(e.t)}</span></li>`).join('')}</ul></div>` : ''}<div class="ss-out" role="status"></div></div>`;
  };
  const tabHTML = () => {
    const C = ssOf(W, k), pool = ssPool(k), U = ssUnits(k, pool), per = ssPers(k), sheet = !!heatURL(), LO = ssLinkOrder(C, k, pool);
    const onIn = unit => ssTopics(unit, pool).filter(t => ((C.open[unit] || {})[t.key] || {}).on).length;
    if (!exp){ const pu = ssPlanUnit(k, pool); exp = new Set(U.mine.concat(U.more).filter(u => onIn(u))); if (pu) exp.add(pu); if (!exp.size && U.mine.length) exp.add(U.mine[0]); }
    // the unit or topic just before this one on students' hub (only open ones count), for "Only after students finish …"
    const prevU = unit => { const i = LO.findIndex(x => x.unit === unit); return i > 0 ? LO[i - 1].unit : ''; };
    const prevT = (unit, key) => { const x = LO.find(y => y.unit === unit), i = x ? x.ts.findIndex(t => t.key === key) : -1; return i > 0 ? x.ts[i - 1].name : ''; };
    const unitLockHTML = unit => { const uo = ssUo(C, unit), pu = prevU(unit);
      return `<div class="ss-ulk" data-u="${esc(unit)}"><span class="ss-ulk-h">Whole unit</span><label>Opens on <input type="date" class="inp ss-uf" value="${esc(uo.from || '')}" aria-label="${esc(unit)} opens on"></label>${pu ? `<label class="tog"><input type="checkbox" class="ss-uq"${uo.seq ? ' checked' : ''}><span>Only after students finish “${esc(pu)}”</span></label>` : ''}</div>`; };
    const topicHTML = (unit, t, O) => { const s = O[t.key] || {}, n = t.qs.length, pt = s.on ? prevT(unit, t.key) : '', dk = unit + '|' + t.key, dd = s.on && dOpen.has(dk);
      return `<div class="ss-t${s.on ? ' on' : ''}" data-u="${esc(unit)}" data-t="${esc(t.key)}" data-n="${esc(t.name.toLowerCase())}"><label class="ss-tn"><input type="checkbox" class="ss-sw ss-on"${s.on ? ' checked' : ''}><span class="ss-tnt" title="${esc(t.name)}"><span class="ss-tt">${esc(t.name)}</span> <span class="help">${plural(n, 'question')}</span></span></label>
        ${s.on ? `<button type="button" class="ss-dp${dd ? ' on' : ''}${ssDayOk(s.from) || ssDayOk(s.to) || (s.seq && pt) ? ' set' : ''}" data-dt="1" aria-expanded="${dd}" title="${s.seq && pt ? `Opens after students finish “${esc(pt)}”. ` : ''}Click to set when it opens and closes">${esc(datePill(s, pt))}</button>` : ''}
        ${dd ? `<div class="ss-dates"><label>Opens <input type="date" class="inp ss-from" value="${esc(s.from || '')}"></label><label>Last day <input type="date" class="inp ss-to" value="${esc(s.to || '')}"></label>${pt ? `<label class="tog"><input type="checkbox" class="ss-seq"${s.seq ? ' checked' : ''}><span>Only after students finish “${esc(pt)}”</span></label>` : ''}<span class="help">Blank opens it now and keeps it open.</span></div>` : ''}
        ${s.on && n < 4 ? `<span class="ss-low tx-warn">Only ${n} at this level, so students will see repeats.</span>` : ''}<span class="ss-bad tx-warn" role="alert">${s.on && s.from && s.to && s.to < s.from ? 'The last day is before the day it opens.' : ssEnded(s) ? 'Its last day has passed, so students no longer see it.' : ''}</span></div>`; };
    const unitHTML = unit => { const ts = ssTopics(unit, pool), O = C.open[unit] || {}, on = ts.filter(t => O[t.key] && O[t.key].on).length, ex = exp.has(unit), uo = ssUo(C, unit);
      const st = !on ? plural(ts.length, 'topic') : on === ts.length ? `All ${ts.length} open` : `${on} of ${ts.length} open`;
      const lk = on && (ssDayOk(uo.from) && uo.from > ssDay() ? `Opens ${ssDayShort(uo.from)}` : uo.seq && prevU(unit) ? `After ${prevU(unit)}` : '');
      return `<div class="ss-uc${on ? ' has' : ''}${ex ? ' ex' : ''}" data-u="${esc(unit)}" data-n="${esc(unit.toLowerCase())}"><div class="ss-uh"><button type="button" class="ss-ux" data-ux="1" aria-expanded="${ex}">${CHEV}<span class="ss-un"><b>${esc(unit)}</b><span class="help">${st}${lk ? ` · ${LOCK_SVG}${esc(lk)}` : ''}</span></span></button>
        <input type="checkbox" class="ss-sw ss-uon" aria-label="Open all of ${esc(unit)}"${on && on === ts.length ? ' checked' : ''}${on && on < ts.length ? ' data-some="1"' : ''} title="${on === ts.length ? 'Close every topic in this unit' : 'Open every topic in this unit'}"></div>
        <div class="ss-ub"${ex ? '' : ' hidden'}><div class="ss-tl">${ts.map(t => topicHTML(unit, t, O)).join('')}</div>${on ? unitLockHTML(unit) : ''}</div></div>`; };
    const shown = u => flt !== 'on' || onIn(u) > 0;
    const mine = U.mine.filter(shown), more = U.more.filter(shown), nOn = U.mine.concat(U.more).filter(u => onIn(u)).length;
    return `<div class="pp2 ss2"><nav class="pp2-nav" aria-label="Sections">${ss2Nav()}</nav><div class="pp2-main">${nowHTML(C, pool, U)}
      ${SS2(1, 'tp', 'Topics', `Turn on what students can practice. ${pool.length.toLocaleString()} questions fit ${esc(courseName(k))}.`)}
      <div class="ss-tbar"><input type="search" class="inp ss-q" placeholder="Find a unit or topic" aria-label="Find a unit or topic" value="${esc(qry)}"><div class="seg" role="group" aria-label="Show"><button type="button" data-flt="all" aria-pressed="${flt === 'all'}">All units</button><button type="button" data-flt="on" aria-pressed="${flt === 'on'}">Turned on${nOn ? ` (${nOn})` : ''}</button></div>
        <span class="ss-tbar-a"><button type="button" class="btn sm ghost" data-xflip="1">Expand all</button></span></div>
      <div class="ss-ul">${mine.map(unitHTML).join('')}${U.more.length ? `<button type="button" class="ss-more-b" data-more="1" aria-expanded="${showMore || !!qry || flt === 'on'}">${CHEV}Other units in your bank <span class="help">${U.more.length}</span></button><div class="ss-ul ss-more-l"${showMore || qry || flt === 'on' ? '' : ' hidden'}>${more.map(unitHTML).join('')}</div>` : ''}
        ${!U.mine.length && !U.more.length ? '<p class="help m-0">No questions fit this course yet.</p>' : flt === 'on' && !nOn ? '<p class="help m-0">Nothing is turned on yet. Switch to All units and turn on a unit or a topic.</p>' : ''}<p class="help m-0 ss-none" hidden>No unit or topic matches.</p></div>
      <p class="help m-0">Dates are optional. Students see a locked topic grayed out, with the day it opens.</p></section>
      ${asHTML()}
      ${SS2(3, 'hp', 'Help on each problem')}<div class="grid sm:grid-cols-2 gap-3">
        ${F2('Attempts', opt('attempts', C.opts.attempts, [[1, '1 try'], [2, '2 tries'], [3, '3 tries'], [5, '5 tries'], [0, 'Unlimited']]))}
        ${F2('Hints', opt('hints', C.opts.hints, [['button', 'A “Show a hint” button'], ['after1', 'Offered after the first miss'], ['off', 'No hints']]))}
        ${F2('Worked example', opt('example', C.opts.example === false ? 0 : C.opts.exampleAfter, [[1, 'After 1 miss'], [2, 'After 2 misses'], [3, 'After 3 misses'], [0, 'Never']]))}
        ${F2('Show the answer and solution', opt('reveal', C.opts.reveal, [['auto', 'When attempts run out'], ['button', +C.opts.attempts > 1 ? `Also a button after ${+C.opts.attempts - 1} miss${+C.opts.attempts === 2 ? '' : 'es'}` : +C.opts.attempts === 0 ? 'Also a button after 3 misses' : 'Also a button (not with 1 try)']]))}</div>
        <div class="ss-opts"><label class="ss-opt"><span class="ss-opt-t"><b>Step-by-step help on calculations</b><span class="help">Unknown, givens, big idea and equation, then a worked example.</span></span><input type="checkbox" class="ss-sw" data-ob="ladder"${C.opts.ladder === false ? '' : ' checked'}${C.opts.hints === 'off' ? ' disabled' : ''}></label>
        <label class="ss-opt"><span class="ss-opt-t"><b>Video lab follows the object</b><span class="help">Off: students click it in every frame.</span></span><input type="checkbox" class="ss-sw" data-ob="vlFollow"${C.opts.vlFollow === false ? '' : ' checked'}></label>${ssVqRows(C)}</div>
        <p class="help m-0">Test-only questions never go to students. Units with enough open questions also get a practice test and a study guide. ${sheet ? 'After each problem, students tap Mild, Medium or Spicy. Ratings go to your ratings sheet with no names, and you see them in Data → Ratings.' : 'Connect a ratings sheet in Data → Ratings to ask students how spicy each problem was.'}</p></section>
      ${SS2(4, 'tw', 'Test windows', 'The hub closes for a period during its test.')}${per.length ? `<div class="ss-tws">${per.map(p => { const w = C.tw[p] || []; return `<div class="ss-tw" data-p="${esc(p)}"><b>Period ${esc(p)}</b><input type="datetime-local" class="inp ss-tw0" value="${esc(w[0] || '')}" aria-label="Period ${esc(p)} test starts"><span class="help">to</span><input type="datetime-local" class="inp ss-tw1" value="${esc(w[1] || '')}" aria-label="Period ${esc(p)} test ends"><button type="button" class="btn sm ghost" data-twx="${esc(p)}"${w[0] || w[1] ? '' : ' hidden'}>Clear</button><span class="ss-twbad tx-warn" role="alert">${esc(ssTwBad(w))}</span></div>`; }).join('')}</div>` : `<div class="flex flex-wrap items-center gap-3"><span class="help">Add your class periods so students can pick theirs and you can close the hub during a test.</span><button type="button" class="btn sm" data-act="courses">Courses I teach</button></div>`}</section>
      ${SS2(5, 'rp', 'Share the link', sheet ? 'One link per course. It never changes, so post it once and save your changes here.' : 'The link holds these settings, so after a change, copy a new link and post it in place of the old one.')}
      <div class="ss-linkbox ss-linkbox2"><div class="flex flex-wrap gap-2"><button type="button" class="btn ss-copy">Copy link for Classroom</button><button type="button" class="btn ss-pv">Preview as a student</button></div><div class="ss-out" role="status"></div></div>
      <p class="help m-0">No sign-in for students. Their work stays on their device, and they type a name only on a work report they print.</p></section></div></div>`;
  };
  const r = await modal({title:'Student site', wide:true, body:`<div class="grid gap-3"><div class="ss-tabs" role="tablist" aria-label="Course">${ks.map(x => `<button type="button" role="tab" class="ss-tab" data-k="${x}" aria-selected="${x === k}">${esc(courseName(x))}</button>`).join('')}</div><div id="ss-body" class="grid gap-3" role="tabpanel">${tabHTML()}</div></div>`,
    actions:[{label:'Cancel', value:null}, {label:'Save', kind:'primary', value:'save', run:() => { if (ed){ toast('Finish or cancel the assigned set first', 'error'); return false; } const bad = ssProblems(W); if (bad.length){ toast('Fix this first: ' + bad[0], 'error'); return false; } }}],
    onOpen:root => {
      const some = () => $$('[data-some]', body).forEach(c => { c.indeterminate = true; });
      const body = $('#ss-body', root), redraw = () => { const y = body.closest('.mbody') ? body.closest('.mbody').scrollTop : 0; body.innerHTML = tabHTML(); some(); applyQ(); if (body.closest('.mbody')) body.closest('.mbody').scrollTop = y; };
      // Find a unit or topic: hides what doesn't match and shows matching topics' units open, without a redraw (so typing keeps going)
      const applyQ = () => { const q = qry.trim().toLowerCase(); let any = false;
        $$('.ss-uc', body).forEach(c => { const um = !q || c.dataset.n.includes(q), ts = $$('.ss-t', c), tm = ts.filter(t => t.dataset.n.includes(q));
          const show = um || tm.length > 0; c.hidden = !show; if (show) any = true;
          ts.forEach(t => { t.hidden = !!q && !um && !t.dataset.n.includes(q); });
          const ub = $('.ss-ub', c), ex = exp && exp.has(c.dataset.u) || !!q && !um && tm.length > 0; if (ub) ub.hidden = !ex; const x = $('.ss-ux', c); if (x) x.setAttribute('aria-expanded', String(ex)); c.classList.toggle('ex', ex); });
        const ml = $('.ss-more-l', body), mb = $('.ss-more-b', body); if (ml){ const on = showMore || !!q || flt === 'on'; ml.hidden = !on; if (mb) mb.setAttribute('aria-expanded', String(on)); }
        const nn = $('.ss-none', body); if (nn) nn.hidden = !q || any;
        const xf = $('[data-xflip]', body); if (xf){ const vis = $$('.ss-uc', body).filter(c => !c.hidden); xf.textContent = vis.length && vis.every(c => c.classList.contains('ex')) ? 'Collapse all' : 'Expand all'; } };
      some();
      { const mbx = $('.mbox', root); if (mbx) mbx.classList.add('pp2-box'); }
      const MB = body.closest('.mbody') || body;
      // redraw, then focus the same control again (found by its row and class)
      const redrawKeep = x => { const r = x.closest('[data-u]'), u = r && r.dataset.u, t = r && r.dataset.t, cls = [...x.classList].find(c => /^ss-/.test(c)); redraw();
        const n = $$('[data-u]', body).find(y => y.dataset.u === u && y.dataset.t === t && (!cls || $('.' + cls, y))); const f = n && cls ? $('.' + cls, n) : null; if (f) f.focus(); };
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
        $$('.ssa-t', box).forEach(r => { const qs = $$('.ssa-q', r), n = qs.filter(c => c.checked).length, tc = $('.ssa-tc', r); tc.checked = n > 0 && n === qs.length; tc.indeterminate = n > 0 && n < qs.length; $('.ssa-tn', r).textContent = n ? `${n} of ${qs.length}` : `${qs.length}`; });
        $$('.ss-u', box).forEach(d => { const n = new Set($$('.ssa-q', d).filter(c => c.checked).map(c => c.value)).size, u = $('.ssa-un', d); if (u) u.textContent = n ? `${n} picked` : plural($$('.ssa-t', d).length, 'topic'); });
        // the goal follows the set's size (5, or fewer for a small set) until the teacher types one
        const gn = $('#ssa-gn', box), n = ed.a.qs.length; if (gn){ gn.max = String(Math.max(1, Math.min(50, n || 50))); if (!gn.dataset.t) gn.value = String(Math.min(5, Math.max(1, n || 5))); else if (n && +gn.value > n) gn.value = String(n); } };
      // show the editor from its top (the dialog body scrolls), then put the cursor in the name
      const asFocus = () => { const e = $('.ss-aed', body), n = $('#ssa-name', body); if (e) MB.scrollTo({top:MB.scrollTop + e.getBoundingClientRect().top - MB.getBoundingClientRect().top - 12}); if (n) n.focus({preventScroll:true}); };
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
        if (b.dataset.an){ ed = {i:-1, a:{id:ssAsNewId(), key:ssAsNewId(8), name:'', qs:[], goal:0, made:new Date().toISOString()}}; if (per.length) ed.a.pd = Object.fromEntries(per.map(p => [p, ssDueDefault()])); else ed.a.due = ssDueDefault(); redraw(); asFocus(); return true; }
        if (b.dataset.ae != null){ const a = ssAsList(C)[+b.dataset.ae]; if (!a) return true; ed = {i:C.as.indexOf(a), a:clone(a)}; redraw(); asFocus(); return true; }
        if (b.dataset.aup != null){ const L = ssAsList(C), i = +b.dataset.aup, a = L[i], p = L[i - 1]; if (a && p){ const j = C.as.indexOf(a), h = C.as.indexOf(p); C.as[j] = p; C.as[h] = a; } redraw(); const n = $$('[data-aup]', body).find(x => +x.dataset.aup === Math.max(1, i - 1)); if (n) n.focus(); return true; }
        if (b.dataset.ax != null){ const a = ssAsList(C)[+b.dataset.ax]; if (a){ C.as = C.as.filter(x => x !== a); toast(`Removed “${a.name || 'Assigned set'}”. Press Cancel to keep it.`); } redraw(); return true; }
        if (b.dataset.asame){ const box = b.closest('.ss-aed'), on = $$('.ssa-p', box).filter(r => $('.ssa-pon', r).checked), v = on.length ? $('.ssa-pd', on[0]).value : ''; if (!ssDueOk(v)) return true; on.forEach(r => { $('.ssa-pd', r).value = v; ed.a.pd[r.dataset.p] = v; }); return true; }
        if (b.classList.contains('ssa-qb')){ const l = b.nextElementSibling, on = l.hidden; l.hidden = !on; b.setAttribute('aria-expanded', String(on)); return true; }
        if (b.dataset.gl){ const box = b.closest('.ss-aed'), n = b.dataset.gl === 'n'; $('#ssa-goal', box).value = n ? 'n' : '0'; $$('[data-gl]', box).forEach(x => x.setAttribute('aria-pressed', String(x === b))); $('#ssa-gnl', box).hidden = !n; if (n) $('#ssa-gn', box).focus(); return true; }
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
      $('.ss-tabs', root).addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b || b.dataset.k === k) return; if (ed){ toast('Finish or cancel the assigned set first', 'error'); return; } k = b.dataset.k; exp = null; dOpen.clear(); qry = ''; flt = 'all'; showMore = false; $$('.ss-tab', root).forEach(x => x.setAttribute('aria-selected', String(x === b))); body.innerHTML = tabHTML(); some(); });
      body.addEventListener('change', e => { const x = e.target, row = x.closest('.ss-t'), C = ssOf(W, k);
        if (ed && x.closest('.ss-aed')){ asChange(x); return; }
        const ulk = x.closest('.ss-ulk'); if (ulk){ const uo = C.uo[ulk.dataset.u] = isObj(C.uo[ulk.dataset.u]) ? C.uo[ulk.dataset.u] : {};
          if (x.classList.contains('ss-uf')){ if (x.value) uo.from = x.value; else delete uo.from; } if (x.classList.contains('ss-uq')) uo.seq = x.checked;
          if (!uo.from && !uo.seq) delete C.uo[ulk.dataset.u]; redrawKeep(x); return; }
        if (x.classList.contains('ss-uon')){ const u = x.closest('.ss-uc').dataset.u, on = x.checked; ssTopics(u, ssPool(k)).forEach(t => { const s = tset(u, t.key); s.on = on; if (!on){ delete s.from; delete s.to; delete s.seq; } });
          if (on) exp.add(u); redraw(); const n = $$('.ss-uc', body).find(y => y.dataset.u === u); if (n) $('.ss-uon', n).focus(); return; }
        if (row && x.classList.contains('ss-seq')){ tset(row.dataset.u, row.dataset.t).seq = x.checked; redrawKeep(x); return; }
        if (row){ const s = tset(row.dataset.u, row.dataset.t);
          if (x.classList.contains('ss-on')){ s.on = x.checked; if (!s.on){ delete s.from; delete s.to; delete s.seq; } redraw(); const n = $$('.ss-t', body).find(y => y.dataset.u === row.dataset.u && y.dataset.t === row.dataset.t); if (n) $('.ss-on', n).focus(); return; }
          if (x.classList.contains('ss-from')){ if (x.value) s.from = x.value; else delete s.from; } if (x.classList.contains('ss-to')){ if (x.value) s.to = x.value; else delete s.to; }
          redrawKeep(x); return; }
        const tw = x.closest('.ss-tw'); if (tw){ const w = C.tw[tw.dataset.p] = (C.tw[tw.dataset.p] || ['', '']).slice(0, 2); w[x.classList.contains('ss-tw0') ? 0 : 1] = x.value; if (!w[0] && !w[1]) delete C.tw[tw.dataset.p]; const bad = $('.ss-twbad', tw); if (bad) bad.textContent = ssTwBad(w); const cx = $('[data-twx]', tw); if (cx) cx.hidden = !w[0] && !w[1]; return; }
        if (x.dataset.ob){ C.opts[x.dataset.ob] = x.checked; return; }
        if (x.dataset.vq){ const off = new Set(Array.isArray(C.vqOff) ? C.vqOff : []); if (x.checked) off.delete(x.dataset.vq); else off.add(x.dataset.vq); C.vqOff = [...off]; return; }
        if (x.dataset.o === 'hints'){ C.opts.hints = x.value; const lb = $('[data-ob=ladder]', body); if (lb) lb.disabled = x.value === 'off'; return; }
        if (x.dataset.o){ const v = x.value, o = C.opts; if (x.dataset.o === 'example'){ o.example = +v > 0; o.exampleAfter = +v || 2; } else if (x.dataset.o === 'attempts'){ o.attempts = +v; redraw(); const n = $('[data-o=attempts]', body); if (n) n.focus(); } else o[x.dataset.o] = v; return; }
        if (x.id === 'ss-rep'){ W.report = x.checked; if (x.checked) toast('Reporting is on for both courses. Move your sheet to your school account first if it isn’t there yet.'); } });
      body.addEventListener('input', e => { if (e.target.classList.contains('ss-q')){ qry = e.target.value; applyQ(); } });
      body.addEventListener('click', async e => { const b = e.target.closest('button'); if (!b) return; if (asClick(b)) return;
        if (b.dataset.ux){ const u = b.closest('.ss-uc').dataset.u; if (exp.has(u)) exp.delete(u); else exp.add(u); applyQ(); return; }
        if (b.dataset.dt){ const r = b.closest('.ss-t'), key = r.dataset.u + '|' + r.dataset.t; if (dOpen.has(key)) dOpen.delete(key); else dOpen.add(key); redraw(); const n = $$('.ss-t', body).find(y => y.dataset.u === r.dataset.u && y.dataset.t === r.dataset.t); const f = n && ($('.ss-from', n) || $('.ss-dp', n)); if (f) f.focus(); return; }
        if (b.dataset.flt){ flt = b.dataset.flt; redraw(); return; }
        if (b.dataset.xflip){ const all = b.textContent.trim() === 'Expand all'; $$('.ss-uc', body).forEach(c => { if (c.hidden) return; if (all) exp.add(c.dataset.u); else exp.delete(c.dataset.u); }); if (all && $('.ss-more-l', body) && !qry) showMore = true; applyQ(); return; }
        if (b.dataset.more){ showMore = !showMore; applyQ(); return; }
        if (b.dataset.qa){ const pool = ssPool(k); let n = 0; const turn = (u, key) => { const s = tset(u, key); if (!s.on){ s.on = true; n++; } exp.add(u); };
          if (b.dataset.qa === 'taught') ssTaughtList(k, pool).forEach(x => turn(x.unit, x.topic)); else ssTopics(b.dataset.u, pool).forEach(t => turn(b.dataset.u, t.key));
          flt = 'all'; redraw(); toast(`Turned on ${n} topic${n === 1 ? '' : 's'}. Press Save to keep this, or Cancel to undo.`, 'success'); return; }
        if (b.dataset.twx){ delete ssOf(W, k).tw[b.dataset.twx]; redraw(); return; }
        const box = b.closest('.ss-now') || b.closest('.ss-linkbox'), out = box ? $('.ss-out', box) : null;
        if (b.classList.contains('ss-pv')){ const x = await ssLink(k, W, {preview:true}); if (x.err){ toast('Set your site address in Settings first', 'error'); return; } if (!x.m.u.length && !(x.m.as || []).length){ toast('Open at least one topic first', 'error'); return; } window.open(x.link, '_blank'); return; }
        if (b.classList.contains('ss-copy') && out){
          if (ed){ toast('Finish or cancel the assigned set first', 'error'); return; }
          if (!ssCounts(k, W).open && !ssCounts(k, W).later && !ssAsList(ssOf(W, k)).length){ toast('Open at least one topic first', 'error'); return; }
          const bad = ssProblems(W); if (bad.length){ toast('Fix this first: ' + bad[0], 'error'); return; }
          ssAsRegister(W); S.meta.studentSite = clone(W); S.dirty = true; saveSoon();
          b.disabled = true; b.textContent = 'Making the link…';
          const x = await ssLink(k, W); b.disabled = false; b.textContent = 'Copy link for Classroom';
          if (x.err){ toast('Set your site address in Settings first', 'error'); return; }
          if (x.short && await ssPush(W, k) < 0) toast('Your other course’s link didn’t update. Press Save to try again.', 'error');
          ssOf(W, k).cp = new Date().toISOString(); S.meta.studentSite = clone(W); saveSoon(); renderHomeSoon();
          $$('.ss-ls', body).forEach(y => { y.textContent = ssLinkState(ssOf(W, k)); }); navSoon();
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
  const sent = ssOut(W), site = Object.values(W.c).some(C => C && C.ss);
  if (sent && !site && !heatURL()) toast('Saved. Your Google Sheet isn’t connected, so students won’t see the change. Connect it again, or post a new link.', 'error');
  else if (sent){ toast('Saving…'); const n = await ssPush(W); saveSoon(); toast(n < 0 ? 'Saved here, but the link didn’t update. Check your internet connection, then open Student site and press Copy link to try again.' : 'Saved. Students see the change the next time they open the link.', n < 0 ? 'error' : 'success'); }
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
  await modal({title:'Study links', wide:true, body:`<div class="grid gap-3"><p class="m-0 help">${esc(courseName(k))} study hub. Students land on “Here’s what to work on”, which says why: fixing mistakes is how you learn the most. ${base.short ? 'These links use your short class link.' : 'These links hold your class settings too.'}</p>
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
