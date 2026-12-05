/* ---------- Student site: one class link per course that opens a study hub (classRun in practice.js) ----------
   Settings live in S.meta.studentSite: {report, c:{course:{id, open:{unit:{topic:{on, from, to}}}, opts, tw:{period:[from, to]}, sent}}}.
   The link is #class=@<id>~<script> when the teacher's sheet keeps the settings (one short-link row, replaced on each save, so the
   link never changes), else #class=<packed settings>, which is fixed: a change needs a new link. Test-only questions never go in. */
const SS_OTHER = '*'; // the topic key for a unit's questions with no topic
const ssNewId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('');
const ssOptDef = k => ({attempts:3, hints:k === 'honors' ? 'after1' : 'button', example:true, exampleAfter:2, reveal:'auto', revealAfter:3, hintCost:true, eqStep:true, eqs:true, aiGuard:'decoy', ladder:true});
function ssAll(W){ W = W || (S.meta.studentSite = isObj(S.meta.studentSite) ? S.meta.studentSite : {}); if (!isObj(W.c)) W.c = {}; return W; }
function ssOf(W, k){ const c = ssAll(W).c; if (!isObj(c[k])) c[k] = {}; const C = c[k];
  if (!/^[a-z0-9]{12}$/.test(C.id || '')) C.id = ssNewId(); if (!isObj(C.open)) C.open = {}; C.opts = Object.assign(ssOptDef(k), isObj(C.opts) ? C.opts : {}); if (!isObj(C.tw)) C.tw = {}; return C; }
// The courses the dialog offers: the teacher's own (Courses I teach), else Regular and Honors
const ssCourses = () => { const m = myCourses(); return m.length ? m : ['regular', 'honors']; };
const ssPers = k => { const pc = S.meta.perCourse || {}; return ppPers(S.meta.periods).filter(p => pc['Period ' + p] === k || pc[p] === k); };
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
      ts.push([t.name, ssCode(unit, t.key, s), s.from || '', s.to || '', idx]); });
    if (ts.length) u.push([unit, ts]); });
  const rep = !!W.report && !!heatURL() && !o.preview, per = ssPers(k), lo = {forLink:true, keepImg:!!o.keepImg, id:C.id, title:'Physics study hub', level:k, opts:Object.assign({v:2, skips:-1, skip:true}, C.opts, {revealAfter:+C.opts.attempts > 1 ? +C.opts.attempts - 1 : 3}), per, mastery:0, mode:'', rt:rep ? heatURL() : ''};
  const d = practiceData(list, lo), tw = {};
  per.forEach(p => { const w = C.tw[p]; if (Array.isArray(w) && w[0] && w[1] && w[1] > w[0]) tw[p] = [w[0], w[1]]; });
  delete d.per; delete d.live;
  const st = ssStudyData(k, list, u.map(x => x[0]));
  return Object.assign(d, {k:'hub', u, cn:courseName(k), at:new Date().toISOString()}, st, per.length ? {pp:per} : {}, Object.keys(tw).length ? {tw} : {}, rep ? {rep:1} : {}, o.preview ? {pv:1} : {}, lo.dropped ? {dropped:lo.dropped} : {});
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
// The class link: the short one through the sheet when there is one (it never changes), else the packed one
async function ssLink(k, W, o){
  o = o || {}; const base = siteURL(); if (!base) return {err:'site'};
  const m = ssManifest(k, W, o), packed = base + '#class=' + await packPractice(m);
  if (o.preview || o.packed) return {link:packed, len:packed.length, m};
  if (heatURL()){ const big = await packPractice(ssManifest(k, W, {keepImg:true})), s = await plShort(big, courseName(k) + ' study hub', ssOf(W, k).id, 'class');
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
function ssCounts(k, W){ const C = ssOf(W, k), pool = ssPool(k); let open = 0, later = 0, ended = 0; Object.keys(C.open).forEach(u => ssTopics(u, pool).forEach(t => { const s = C.open[u][t.key]; if (s && s.on){ if (ssOpenNow(s)) open++; else if (ssEnded(s)) ended++; else later++; } })); return {open, later, ended}; }
// Home: a small card that says what's open for each course
function ssHomeHTML(){
  const W = isObj(S.meta.studentSite) ? S.meta.studentSite : null, ks = ssCourses();
  const line = k => { if (!W || !W.c || !W.c[k]) return `<span class="help">${esc(courseName(k))}: not set up</span>`; const n = ssCounts(k, W); return `<span class="help">${esc(courseName(k))}: ${n.open} topic${n.open === 1 ? '' : 's'} open${n.later ? ` · ${n.later} later` : ''}${n.ended ? ` · ${n.ended} ended` : ''}</span>`; };
  return `<section class="hm-card hm-site" aria-labelledby="hm-ss"><h3 class="hm-ch" id="hm-ss">Student site</h3><div class="hm-li"><span class="min-w-0 grid">${ks.map(line).join('')}<span class="help">One link per course for Google Classroom. Students study the topics you open, with no sign-in.</span></span><button class="btn sm" data-act="student-site">Open</button></div></section>`;
}
async function studentSiteDialog(k0){
  if (S.dirty) regen();
  const W = clone(ssAll()), ks = ssCourses(); ssAll(W);
  let k = ks.includes(k0) ? k0 : ks.includes(homeCourse()) ? homeCourse() : ks[0];
  const F2 = (l, x) => `<label class="fld"><span class="fld-l">${l}</span>${x}</label>`;
  const opt = (id, v, list) => `<select class="inp" data-o="${id}">${list.map(([a, b]) => `<option value="${a}"${String(v) === String(a) ? ' selected' : ''}>${b}</option>`).join('')}</select>`;
  const tabHTML = () => {
    const C = ssOf(W, k), pool = ssPool(k), U = ssUnits(k, pool), per = ssPers(k), o = C.opts, sheet = !!heatURL();
    const unitHTML = unit => { const ts = ssTopics(unit, pool), O = C.open[unit] || {}, on = ts.filter(t => O[t.key] && O[t.key].on).length;
      return `<details class="ss-u"${on ? ' open' : ''}><summary><b>${esc(unit)}</b> <span class="help">${on ? `${on} of ${ts.length} topic${ts.length === 1 ? '' : 's'} open` : `${ts.length} topic${ts.length === 1 ? '' : 's'}`}</span></summary>
        <div class="ss-ts"><div class="ss-uall"><button type="button" class="linkbtn" data-all="${esc(unit)}">Open all</button> · <button type="button" class="linkbtn" data-none="${esc(unit)}">Close all</button></div>${ts.map(t => { const s = O[t.key] || {}, n = t.qs.length;
          return `<div class="ss-t${s.on ? ' on' : ''}" data-u="${esc(unit)}" data-t="${esc(t.key)}"><label class="tog"><input type="checkbox" class="ss-on"${s.on ? ' checked' : ''}><span>${esc(t.name)} <span class="help">${n} question${n === 1 ? '' : 's'}</span></span></label>
            <span class="ss-dates"><label>From <input type="date" class="inp ss-from" value="${esc(s.from || '')}"${s.on ? '' : ' disabled'}></label><label>until <input type="date" class="inp ss-to" value="${esc(s.to || '')}"${s.on ? '' : ' disabled'}></label></span>
            ${s.on && n < 4 ? `<span class="ss-low tx-warn">Only ${n} at this level. Students will see repeats; add a few more.</span>` : ''}<span class="ss-bad tx-warn" role="alert">${s.on && s.from && s.to && s.to < s.from ? 'The “until” date is before the “from” date.' : ssEnded(s) ? 'This topic has ended, so it’s left out of the link.' : ''}</span></div>`; }).join('')}</div></details>`; };
    return `<p class="m-0">One link for <b>${esc(courseName(k))}</b>. Students tap it, pick their period${per.length ? ` (${esc(per.join(', '))})` : ''}, and study the topics you open. ${sheet ? 'Your Google Sheet keeps these settings, so the link stays the same when you change what’s open.' : 'Without your Google Sheet the settings ride in the link, so after a change you post a new link.'}</p>
      <fieldset class="fld"><legend class="fld-l">Topics students can practice <span class="help">(${pool.length} questions fit ${esc(courseName(k))})</span></legend><div class="ss-tree">${U.mine.map(unitHTML).join('')}${U.more.length ? `<details class="ss-more"><summary class="help">Other units in your bank (${U.more.length})</summary>${U.more.map(unitHTML).join('')}</details>` : ''}${!U.mine.length && !U.more.length ? '<p class="help m-0">No questions fit this course yet.</p>' : ''}</div></fieldset>
      <fieldset class="fld"><legend class="fld-l">Help on each problem</legend><div class="grid sm:grid-cols-2 gap-3">
        ${F2('Attempts', opt('attempts', o.attempts, [[1, '1 try'], [2, '2 tries'], [3, '3 tries'], [5, '5 tries'], [0, 'Unlimited']]))}
        ${F2('Hints', opt('hints', o.hints, [['button', 'A “Show a hint” button'], ['after1', 'Offered after the first miss'], ['off', 'No hints']]))}
        ${F2('Worked example', opt('example', o.example === false ? 0 : o.exampleAfter, [[1, 'After 1 miss'], [2, 'After 2 misses'], [3, 'After 3 misses'], [0, 'Never']]))}
        ${F2('Show the answer and solution', opt('reveal', o.reveal, [['auto', 'When attempts run out'], ['button', +o.attempts > 1 ? `Also a button after ${+o.attempts - 1} miss${+o.attempts === 2 ? '' : 'es'}` : +o.attempts === 0 ? 'Also a button after 3 misses' : 'Also a button (not with 1 try)']]))}</div>
        <label class="tog"><input type="checkbox" data-ob="ladder"${o.ladder === false ? '' : ' checked'}${o.hints === 'off' ? ' disabled' : ''}><span>Step-by-step help on calculations <span class="help">Students pick the unknown, list the givens, pick the big idea and check their equation before a worked example with other numbers. It replaces the hint and the worked example on calculations, and fades as they need less. Steps 1–5 are free here. A problem solved after the worked example counts as right after help, not first try, so the topic isn’t marked solid too soon.</span></span></label>
        <label class="tog"><input type="checkbox" checked disabled><span>Hold back test-only questions <span class="help">Questions marked “test only” never go to students.</span></span></label>
        <p class="help m-0">Each unit with enough open questions also gets a <b>practice test</b> (5 problems: 2 mild, 2 medium, 1 spicy, new numbers, no help, checked at the end) and an online <b>study guide</b> (your latest study guide for this course and unit, or one made from the open topics). Results stay on students’ devices.</p></fieldset>
      ${per.length ? `<fieldset class="fld"><legend class="fld-l">Test windows <span class="help">(the hub is closed for that period during its test)</span></legend><div class="grid gap-2">${per.map(p => { const w = C.tw[p] || []; return `<div class="ss-tw" data-p="${esc(p)}"><b>Period ${esc(p)}</b><label>From <input type="datetime-local" class="inp ss-tw0" value="${esc(w[0] || '')}"></label><label>to <input type="datetime-local" class="inp ss-tw1" value="${esc(w[1] || '')}"></label><button type="button" class="linkbtn" data-twx="${esc(p)}"${w[0] || w[1] ? '' : ' hidden'}>Clear</button><span class="ss-twbad tx-warn" role="alert">${esc(ssTwBad(w))}</span></div>`; }).join('')}</div></fieldset>` : `<p class="help m-0">Set your periods for ${esc(courseName(k))} in <button type="button" class="linkbtn" data-act="courses">Courses I teach</button> so students can pick theirs and you can close the hub during a test.</p>`}
      <fieldset class="fld"><legend class="fld-l">Progress reporting</legend><label class="tog"><input type="checkbox" id="ss-rep"${W.report ? ' checked' : ''}${sheet ? '' : ' disabled'}><span><b>Send topic progress to my Google Sheet</b> <span class="help">Off: nothing leaves students’ devices, and they don’t type a name. On: students type their first name and last initial, and you see how many problems each one did in each topic. ${sheet ? '' : 'It needs your Google Sheet. '}Before you turn it on, move the sheet to your school Google account, so student names stay in school systems.</span></span></label><span class="help">This switch is for both courses.</span></fieldset>
      <div class="ss-acts flex flex-wrap gap-2"><button type="button" class="btn" id="ss-pv">Preview as a ${esc(courseName(k))} student</button><button type="button" class="btn primary" id="ss-copy">Save and copy link for Classroom</button></div><span class="help">Copying the link also saves your changes.</span><div id="ss-out" role="status"></div>`;
  };
  const r = await modal({title:'Student site', wide:true, body:`<div class="grid gap-3"><div class="ss-tabs" role="tablist" aria-label="Course">${ks.map(x => `<button type="button" role="tab" class="ss-tab" data-k="${x}" aria-selected="${x === k}">${esc(courseName(x))}</button>`).join('')}</div><div id="ss-body" class="grid gap-3" role="tabpanel">${tabHTML()}</div></div>`,
    actions:[{label:'Cancel', value:null}, {label:'Save', kind:'primary', value:'save', run:() => { const bad = ssProblems(W); if (bad.length){ toast('Fix this first: ' + bad[0], 'error'); return false; } }}],
    onOpen:root => {
      const body = $('#ss-body', root), redraw = () => { const y = body.closest('.mbody') ? body.closest('.mbody').scrollTop : 0; body.innerHTML = tabHTML(); if (body.closest('.mbody')) body.closest('.mbody').scrollTop = y; };
      const tset = (u, t) => { const C = ssOf(W, k); C.open[u] = C.open[u] || {}; const s = C.open[u][t] = C.open[u][t] || {}; s.c = ssCode(u, t, s); return s; };
      $('.ss-tabs', root).addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b || b.dataset.k === k) return; k = b.dataset.k; $$('.ss-tab', root).forEach(x => x.setAttribute('aria-selected', String(x === b))); body.innerHTML = tabHTML(); });
      body.addEventListener('change', e => { const x = e.target, row = x.closest('.ss-t'), C = ssOf(W, k);
        if (row){ const s = tset(row.dataset.u, row.dataset.t);
          if (x.classList.contains('ss-on')){ s.on = x.checked; if (!s.on){ delete s.from; delete s.to; } redraw(); const n = $$('.ss-t', body).find(y => y.dataset.u === row.dataset.u && y.dataset.t === row.dataset.t); if (n) $('.ss-on', n).focus(); return; }
          if (x.classList.contains('ss-from')) s.from = x.value; if (x.classList.contains('ss-to')) s.to = x.value;
          const bad = $('.ss-bad', row); if (bad) bad.textContent = s.from && s.to && s.to < s.from ? 'The “until” date is before the “from” date.' : ssEnded(s) ? 'This topic has ended, so it’s left out of the link.' : ''; return; }
        const tw = x.closest('.ss-tw'); if (tw){ const w = C.tw[tw.dataset.p] = (C.tw[tw.dataset.p] || ['', '']).slice(0, 2); w[x.classList.contains('ss-tw0') ? 0 : 1] = x.value; if (!w[0] && !w[1]) delete C.tw[tw.dataset.p]; const bad = $('.ss-twbad', tw); if (bad) bad.textContent = ssTwBad(w); const cx = $('[data-twx]', tw); if (cx) cx.hidden = !w[0] && !w[1]; return; }
        if (x.dataset.ob){ C.opts[x.dataset.ob] = x.checked; return; }
        if (x.dataset.o === 'hints'){ C.opts.hints = x.value; const lb = $('[data-ob=ladder]', body); if (lb) lb.disabled = x.value === 'off'; return; }
        if (x.dataset.o){ const v = x.value, o = C.opts; if (x.dataset.o === 'example'){ o.example = +v > 0; o.exampleAfter = +v || 2; } else if (x.dataset.o === 'attempts'){ o.attempts = +v; redraw(); const n = $('[data-o=attempts]', body); if (n) n.focus(); } else o[x.dataset.o] = v; return; }
        if (x.id === 'ss-rep'){ W.report = x.checked; if (x.checked) toast('Reporting is on for both courses. Move your sheet to your school account first if it isn’t there yet.'); } });
      body.addEventListener('click', async e => { const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.all != null || b.dataset.none != null){ const u = b.dataset.all != null ? b.dataset.all : b.dataset.none, on = b.dataset.all != null; ssTopics(u, ssPool(k)).forEach(t => { const s = tset(u, t.key); s.on = on; if (!on){ delete s.from; delete s.to; } }); redraw(); return; }
        if (b.dataset.twx){ delete ssOf(W, k).tw[b.dataset.twx]; redraw(); return; }
        const out = $('#ss-out', body);
        if (b.id === 'ss-pv'){ const x = await ssLink(k, W, {preview:true}); if (x.err){ toast('Set your site address in Settings first', 'error'); return; } if (!x.m.u.length){ toast('Open at least one topic first', 'error'); return; } window.open(x.link, '_blank'); return; }
        if (b.id === 'ss-copy'){
          if (!ssCounts(k, W).open && !ssCounts(k, W).later){ toast('Open at least one topic first', 'error'); return; }
          const bad = ssProblems(W); if (bad.length){ toast('Fix this first: ' + bad[0], 'error'); return; }
          S.meta.studentSite = clone(W); S.dirty = true; saveSoon();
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
  S.meta.studentSite = W; S.dirty = true; saveSoon(); renderHomeSoon();
  const sent = Object.values(W.c).some(C => C && C.sent);
  if (sent && !heatURL()) toast('Saved. Your Google Sheet isn’t connected, so students won’t see the change. Connect it again, or post a new link.', 'error');
  else if (sent){ toast('Saving to your sheet…'); const n = await ssPush(W); saveSoon(); toast(n < 0 ? 'Saved here, but your sheet didn’t take it. Open Student site and press Copy link to try again.' : 'Saved. Students see the change the next time they open the link.', n < 0 ? 'error' : 'success'); }
  else toast('Student site saved', 'success');
}
function renderHomeSoon(){ try { if (typeof renderHome === 'function') renderHome(); } catch {} }
ACT['student-site'] = b => studentSiteDialog(b && b.dataset ? b.dataset.k : '');
