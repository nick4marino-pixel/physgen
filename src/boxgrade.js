/* ---------- Grade papers box by box ----------
   A full-screen grader for exams with work boxes. Find a student, type the code on the paper (P4-B),
   and score each box: F full, H half, or type the points and press Enter. Box scores, reasons for lost
   points and the student's typed answers are kept on the student's row (st.bx), and the question's
   total goes into st.over, so every other part of Grading (table, analysis, exports) uses it as is. */
function bxState(){ return BX; } // for tests
const BX = {open:false, mode:'paper', hide:false, groups:[], cur:null, num:1, box:0, qi:0, prev:null, ro:'', pick:{per:'', ver:''}, last:null, recent:[]};
// Type the points a box lost (what goes on the paper) or the points it earned. Lost is the default.
const bxSh = () => typeof isMac === 'function' && isMac() ? '⇧' : 'Shift';
const bxLost = () => false; // points are typed as earned (a minus sign means lost); what each box lost still shows beside it
/* Quick reasons for lost points, by the question's unit. The teacher can edit each list (Edit… on any box). */
const BX_REASON_SETS = {
  energy:{name:'Work & Energy', list:[
    {t:'Left out ½ or the square', p:0.5}, {t:'Wrong height or Δh', p:0.5}, {t:'Left out energy lost to friction', p:1},
    {t:'Used sin instead of cos', p:0.5}, {t:'Sign of work wrong', p:0.5}, {t:'Missing or wrong units', p:0.5}, {t:'Math or rounding slip', p:0.5}]},
  forces:{name:'Forces & Dynamics', list:[
    {t:'Missing or wrong units', p:0.5}, {t:'Math or rounding slip', p:0.5}, {t:'Sign or direction error', p:0.5},
    {t:'Wrong equation', p:1}, {t:'Missing a force on the diagram', p:0.5}, {t:'Used mg for the normal force', p:1}]},
  general:{name:'other units', list:[
    {t:'Missing or wrong units', p:0.5}, {t:'Math or rounding slip', p:0.5}, {t:'Sign or direction error', p:0.5},
    {t:'Wrong equation', p:1}, {t:'Wrong number substituted', p:0.5}]}};
function bxReasonSet(it){
  const t = String(it && it.topic || '');
  if (/work|energy|power/i.test(t) && !/thermal|thermo/i.test(t)) return 'energy';
  if (/force|dynamic|newton/i.test(t)) return 'forces';
  return 'general';
}
// The teacher's own list for the set, else an older single list (it was the forces list, so not for energy), else the starting list
function bxReasons(it){
  const k = bxReasonSet(it), by = isObj(S.meta.bxReasonsBy) ? S.meta.bxReasonsBy : {};
  if (Array.isArray(by[k]) && by[k].length) return by[k];
  if (k !== 'energy' && Array.isArray(S.meta.bxReasons) && S.meta.bxReasons.length) return S.meta.bxReasons;
  return BX_REASON_SETS[k].list;
}
const bxR2 = x => Math.round(x * 100) / 100;
const bxTxt = h => String(h || '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&quot;/g, '"').trim();

/* The boxes (rubric steps) a question is graded by: its work boxes with points, else its rubric, else for each part
   its printed work steps (Givens, Unknown and equation, Substitute and solve...) and its answer, else one row per part.
   Each step has a key ('0:eq' = part (a), equation) so scores follow the step when the layout or points change.
   lay: a student's record (its parts scored before work steps counted keep the old answer-only row, r.old),
   or true for that old layout on every part. */
function bxSteps(it, lay){
  const legacy = lay === true, oldParts = lay && Array.isArray(lay.old) ? lay.old : [];
  let steps;
  if (it.boxRubric) steps = it.boxRubric.steps.map(x => ({html:x.html, pts:+x.pts || 0, pi:x.pi, key:`${x.pi}:b.${x.k}`, bk:[x.k]}));
  else if (it.rubric && it.rubric.length) steps = it.rubric.map((x, i) => ({html:x.html, pts:x.pts === '' ? 0 : +x.pts, pi:-1, key:`-1:r${i}`}));
  else if (it.type === 'numerical' && it.parts && it.parts.length){
    const share = partPts(it), boxes = bxPartBoxes(it), gcfg = (BX.cur && BX.cur.g && BX.cur.g.cfg) || S.config, split = !!it.partBoxes || splitParts(it, gcfg);
    steps = it.parts.flatMap((p, i) => { const P = share[i], W = legacy || oldParts.includes(i) ? null : bxWorkOf(p, boxes[i], split ? 'p' + i : 'q');
      if (!W) return [{html:`(${esc(p.label)}) Answer`, pts:P, pi:i, only:true, key:`${i}:ans`}];
      const L = W.groups.map(g => ({html:esc(g.label), pts:0, pi:i, kind:g.kind, work:true, key:`${i}:${g.key}`, bk:g.ks})).concat({html:`(${esc(p.label)}) ${esc(W.ans)}`, pts:0, pi:i, only:true, kind:'Final answer and units', key:`${i}:ans`, bk:W.ansK ? [W.ansK] : null});
      bxSplitPts(it, L, P).forEach((x, j) => { L[j].pts = x; });
      return L.filter(x => x.pts > 0 || x.only); }); // a 0-point step is not shown; its score waits in r.hid (bxSync)
  }
  else steps = [{html:'Whole question', pts:+it.points || 0, pi:-1, key:'-1:w', kind:'Whole question'}];
  const sum = steps.reduce((a, x) => a + x.pts, 0);
  // steps that don't add to the question's points are scaled in whole points (half points for small steps), adding to it exactly
  if (steps.length && Math.abs(sum - it.points) > 1e-9){ const sh = ptsFit(it.ptsOld, it.points, sum > 0 ? steps.map(x => x.pts) : steps.map(() => 1)); steps.forEach((x, i) => { x.pts = sh[i]; }); }
  steps.forEach(x => { x.label = bxTxt(x.html).replace(/^\([a-z]\)\s*/i, '');
    const p = x.pi >= 0 && it.parts ? it.parts[x.pi] : null;
    x.fin = !!(p && p.kind === 'calc' && isFinite(p.value) && (x.only || /final|answer/i.test(x.label))); });
  return steps;
}
// The work boxes printed for each part: its own, or the question's boxes under every calculation part
function bxPartBoxes(it){
  const parts = it.parts || [];
  return parts.map((p, i) => it.partBoxes ? (it.partBoxes[i] || []) : p.kind === 'calc' ? (it.boxes || []) : []);
}
/* A calculation part printed with step-by-step boxes (two or more kinds of work besides the answer line):
   the boxes of one kind are scored together ("Unknown" and "Equation" are one step), and the answer is its own step */
const BX_WORK_KEYS = {'Givens':'giv', 'Equation and setup':'eq', 'Picture or sketch':'pic', 'Free body diagram':'fbd', 'Substitution and math':'math', 'Explanation':'expl', 'Other':'other'};
// rs: the printed set ('q' or 'p0'), so each step knows its boxes (ks) and can show their key text
function bxWorkOf(p, boxes, rs){
  if (!p || p.kind !== 'calc' || !isFinite(p.value) || !(boxes || []).length) return null;
  const groups = [], low = s => s.charAt(0).toLowerCase() + s.slice(1); let ans = '', ansK = '';
  boxes.forEach((b, j) => { const lab = String(b.label || BOX_KINDS[b.kind] || '').trim() || BOX_KINDS[b.kind] || 'Work', k0 = bxKind(lab), k = b.kind === 'answer' ? 'Final answer and units' : k0 !== 'Other' ? k0 : bxKind(BOX_KINDS[b.kind]), bk = rs ? rs + '.' + j : '';
    if (k === 'Final answer and units'){ if (!ans){ ans = lab; ansK = bk; } return; }
    let g = groups.find(x => x.kind === k); if (!g){ g = {kind:k, key:BX_WORK_KEYS[k] || 'other', labs:[], ks:[]}; groups.push(g); }
    if (bk) g.ks.push(bk);
    if (!g.labs.some(x => x.toLowerCase() === lab.toLowerCase())) g.labs.push(lab); });
  if (groups.length < 2) return null;
  groups.forEach(g => { g.label = g.labs[0] + g.labs.slice(1).map(x => ' and ' + low(x)).join(''); });
  return {groups, ans:ans || 'Answer with units', ansK};
}
/* Points for each step of a part (they add to the part's points). The teacher's split for this question when it fits,
   else equal shares in half points (quarter points for small parts); leftovers go to the answer, then the math, then the equation. */
function bxSplitOf(it){ const m = S.config && isObj(S.config.bxSplit) ? S.config.bxSplit : {}; return isObj(m[it.id]) ? m[it.id] : null; }
function bxSplitPts(it, L, P){
  const mine = bxSplitOf(it), have = mine && L.every(x => isFinite(+mine[x.key]) && +mine[x.key] >= 0) ? L.map(x => +mine[x.key]) : null;
  if (have){ const t = have.reduce((a, x) => a + x, 0);
    if (Math.abs(t - P) < 0.005) return have;
    if (t > 0 && !it.ptsOld) return ptsRound(P, have);
    if (t > 0){ const out = have.map(x => bxR2(x * P / t)), ai = L.length - 1; out[ai] = bxR2(P - out.slice(0, ai).reduce((a, x) => a + x, 0)); if (out[ai] >= 0) return out; } }
  const n = L.length, u = [0.5, 0.25].find(u => Math.abs(P / u - Math.round(P / u)) < 1e-9 && P / u >= n) || 0.01, units = Math.round(P / u);
  const each = Math.floor(units / n), out = L.map(() => each); let left = units - each * n;
  const pref = ['ans', 'math', 'eq', 'giv', 'fbd', 'pic', 'expl', 'other'], order = L.map((x, j) => j).sort((a, b) => pref.indexOf(L[a].key.split(':')[1]) - pref.indexOf(L[b].key.split(':')[1]));
  for (let j = 0; left > 0; j = (j + 1) % n, left--) out[order[j]]++;
  return out.map(x => bxR2(x * u));
}
// The kind of box, for the "where points were lost" report
function bxKind(label){
  const s = String(label || '').toLowerCase();
  if (/free.?body|fbd|force chart/.test(s)) return 'Free body diagram';
  if (/given/.test(s)) return 'Givens';
  if (/unknown|equation|formula/.test(s)) return 'Equation and setup';
  if (/substitut|solve|show work|^work|work$|work /.test(s)) return 'Substitution and math';
  if (/final|answer/.test(s)) return 'Final answer and units';
  if (/picture|diagram|sketch|graph/.test(s)) return 'Picture or sketch';
  if (/explain|explanation|reason|why/.test(s)) return 'Explanation';
  return 'Other';
}

/* ----- Carry-through: what a later part comes to with the student's own earlier answer ----- */
function bxExpect(it, pi, ans){
  const p = it.parts && it.parts[pi]; if (!p || p.kind !== 'calc' || !p.raw || !String(p.raw.expr || '').trim()) return null;
  const sc = instScope(it); let expr = String(p.raw.expr).replace(/\s+/g, ''), used = [];
  it.parts.forEach((q, j) => {
    if (j >= pi || q.kind !== 'calc') return; const v = ans && ans[j];
    if (v == null || v === '' || !isFinite(+v) || withinTol(q, +v)) return;
    const lab = 'ans_' + (q.label0 || q.label);
    if (new RegExp('\\b' + lab + '\\b').test(expr)){ sc[lab] = +v; used.push(q.label); return; }
    const e = String(q.raw && q.raw.expr || '').replace(/\s+/g, ''); if (e.length < 3) return;
    let out = '', k = 0, hit = false;
    for (;;){ const i = expr.indexOf(e, k); if (i < 0){ out += expr.slice(k); break; }
      const before = expr[i - 1] || '', after = expr[i + e.length] || '';
      const safe = !/[A-Za-z0-9_.^/]/.test(before) && !/[A-Za-z0-9_.^(]/.test(after) && !(before === '-' && /[+-]/.test(e.replace(/\([^()]*\)/g, '')));
      out += expr.slice(k, i) + (safe ? `(${+v})` : e); if (safe) hit = true; k = i + e.length; }
    if (hit){ expr = out; used.push(q.label); }
  });
  if (!used.length) return null;
  try { Expr.setG(it.g); const x = Expr.evaluate(expr, sc); return isFinite(x) ? {value:x, from:used} : null; } catch { return null; }
}
const bxFmt = (p, x) => fmtPart(Object.assign({}, p, {value:x}), true) + (p.units ? ' ' + p.units : '');
// Is the student's number right? Against the key, or against their own earlier answer carried through
function bxCheck(it, pi, ans){
  const p = it.parts[pi], x = parseNum(ans && ans[pi]); if (!isFinite(x)) return null;
  if (withinTol(p, x)) return {ok:true, carry:false};
  const ex = bxExpect(it, pi, ans);
  if (ex && withinTol(Object.assign({}, p, {value:ex.value, plain:String(ex.value)}), x)) return {ok:true, carry:true, from:ex.from};
  return {ok:false, ex};
}

/* ----- The papers: every period of the course (or just this test), with their versions and gradebooks ----- */
function bxLoad(){
  BX.groups = mkGroups().map(g => ({label:g.label, cfg:g.cfg, rows:g.rows.map(r => ({v:r.v, code:String(r.code || r.v.letter).toUpperCase()}))}));
}
function bxBook(g, v){
  const k = `${g.cfg.seed}|${v.letter}`;
  if (!S.grades[k]) S.grades[k] = {students:[], sig:gradeItems(v).map(it => it.id).join(',')};
  return S.grades[k];
}
function bxHas(st){ return !!(st && st.bx && Object.keys(st.bx).some(n => (st.bx[n].s || []).some(x => x != null))); }
// Every student row across the course's periods and versions: [{g, v, code, bk, st, ri}]
function bxPapers(){
  const out = [];
  BX.groups.forEach(g => { const L = [];
    g.rows.forEach(r => { const k = `${g.cfg.seed}|${r.v.letter}`, bk = S.grades[k]; if (!bk) return;
      bk.students.forEach((st, ri) => { if (bxHas(st) || (String(st.name || '').trim() && !(typeof gcEmpty === 'function' && gcEmpty(st)))) L.push({g, v:r.v, code:r.code, bk, st, ri}); }); }); // a name added with no version picked and nothing scored isn't a paper yet
    // each period in name order, so stepping through papers matches a stack sorted by name
    L.sort((a, b) => String(a.st.name || '').trim().localeCompare(String(b.st.name || '').trim(), undefined, {sensitivity:'base'}));
    out.push(...L); });
  return out;
}
function bxFindCode(code){
  const c = String(code || '').toUpperCase().replace(/\s+/g, '').replace(/^([A-Z0-9]+)([A-F])$/, (m, a, b) => /\d$/.test(a) ? a + '-' + b : m);
  for (const g of BX.groups) for (const r of g.rows) if (r.code.replace(/\s+/g, '') === c || (BX.groups.length === 1 && r.v.letter === c)) return {g, r};
  return null;
}
// The class period a code on a paper belongs to ("P1-C", or "P1" while it's being typed), or ''
function bxCodePer(code){
  const c = String(code || '').toUpperCase().replace(/\s+/g, ''); if (!c) return '';
  const hit = bxFindCode(c); if (hit && hit.g.cfg.period) return hit.g.cfg.period;
  const P = typeof perList === 'function' && perList().find(x => { const s = perSlug(x.p); return c.startsWith(s) && /^-?[A-F]?$/.test(c.slice(s.length)); });
  return P ? P.p : '';
}
// The class for that period, from Classes and rosters
const bxRoster = per => per && typeof rosterForPeriod === 'function' ? rosterForPeriod(per) : null;
// Names to search: the class of the code on the paper when there is one, else the classes saved in Grading and anyone already in a gradebook
function bxNames(ro){
  const seen = new Map();
  if (ro) (ro.students || []).forEach(n => { const k = n.trim().toLowerCase(); if (k && !seen.has(k)) seen.set(k, {name:n.trim(), cls:ro.name, sid:(ro.ids || {})[k] || ''}); });
  if (ro && seen.size) return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name));
  S.rosters.forEach(r => (r.students || []).forEach(n => { const k = n.trim().toLowerCase(); if (k && !seen.has(k)) seen.set(k, {name:n.trim(), cls:r.name, sid:(r.ids || {})[k] || ''}); }));
  bxPapers().forEach(x => { const k = String(x.st.name || '').trim().toLowerCase(); if (k && !seen.has(k)) seen.set(k, {name:x.st.name.trim(), cls:x.st.className || '', sid:x.st.sid || ''}); });
  return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/* ----- Scores ----- */
function bxRec(st, it){ st.bx = isObj(st.bx) ? st.bx : {}; const num = it.num, r = st.bx[num] = isObj(st.bx[num]) ? st.bx[num] : {}; r.s = Array.isArray(r.s) ? r.s : []; r.why = isObj(r.why) ? r.why : {}; r.ans = isObj(r.ans) ? r.ans : {}; if (bxSync(r, it)) bxCommit(st, it); return r; }
// A student's box scores for a question (null if none), moved onto the question's current steps first
function bxGet(st, it){ return st && st.bx && isObj(st.bx[it.num]) ? bxRec(st, it) : null; }
// The steps this student's paper is scored by (old papers keep the answer-only row on parts scored that way)
function bxStepsFor(st, it){ return bxSteps(it, bxGet(st, it)); }
const bxCurSteps = it => bxStepsFor(BX.cur && BX.cur.st, it);
/* Scores are kept by step key ('0:eq'), never spread or guessed. When a question's steps change (the teacher changed the
   points, or a step went to 0 points and is hidden), a step that is still there keeps its share (full stays full, half stays half),
   and the score of a step that is gone waits in r.hid until the step comes back. Papers scored before work steps counted
   (no r.keys) keep the old answer-only row on the parts that were scored; the teacher can switch a part to steps. */
function bxSync(r, it){
  if (!Array.isArray(r.keys)){
    const L = bxSteps(it, true);
    r.old = [...new Set(L.filter((x, i) => x.pi >= 0 && r.s[i] != null).map(x => x.pi))];
    if (!r.old.length) delete r.old;
    r.keys = L.map(x => x.key); r.pts = L.map(x => x.pts);
  }
  const steps = bxSteps(it, r), keys = steps.map(x => x.key), pts = steps.map(x => x.pts);
  const same = Array.isArray(r.pts) && r.keys.join('|') === keys.join('|') && r.pts.length === pts.length && r.pts.every((p, i) => Math.abs(p - pts[i]) < 1e-9);
  if (same) return false;
  const old = new Map(), hid = isObj(r.hid) ? r.hid : {};
  r.keys.forEach((key, i) => { const s = r.s[i], why = r.why[i]; if (s != null || (why && why.length)) old.set(key, {s:s == null ? null : +s, pts:+(r.pts || [])[i] || 0, why}); });
  Object.keys(hid).forEach(k => { if (!old.has(k) && isObj(hid[k])) old.set(k, hid[k]); });
  const s2 = [], why2 = {};
  steps.forEach((x, i) => { const q = old.get(x.key); if (!q) return; old.delete(x.key);
    if (q.s != null) s2[i] = q.s >= q.pts - 1e-9 ? x.pts : q.pts > 0 ? bxR2(Math.min(x.pts, q.s * x.pts / q.pts)) : 0;
    if (q.why && q.why.length) why2[i] = q.why; });
  r.hid = {}; old.forEach((q, k) => { r.hid[k] = q; }); if (!Object.keys(r.hid).length) delete r.hid;
  r.keys = keys; r.pts = pts; r.s = s2; r.why = why2;
  return true;
}
// Put the box scores into the question's score that the rest of Grading reads
function bxCommit(st, it){
  const num = it.num, r = bxRec(st, it), steps = bxSteps(it, r);
  r.keys = steps.map(x => x.key); r.pts = steps.map(x => x.pts);
  st.over = isObj(st.over) ? st.over : {}; st.steps = isObj(st.steps) ? st.steps : {}; st.resp = isObj(st.resp) ? st.resp : {};
  if (it.type === 'numerical' && it.parts) { const a = it.parts.map((p, i) => r.ans[i] != null ? String(r.ans[i]) : ''); if (a.some(x => x.trim())) st.resp[num] = a.join(';'); }
  if (!r.s.some(x => x != null)){ delete st.over[num]; delete st.steps[num]; }
  else { st.over[num] = Math.min(it.points, bxR2(r.s.reduce((a, x) => a + (+x || 0), 0))); st.steps[num] = steps.map((x, i) => r.s[i] != null && r.s[i] >= x.pts - 1e-9); }
  S.statsDirty = true; saveSoon();
}
function bxSet(st, it, i, pts, why){
  const r = bxRec(st, it), steps = bxSteps(it, r), max = steps[i] ? steps[i].pts : 0;
  if (pts == null || pts === '') r.s[i] = null; else r.s[i] = bxR2(Math.max(0, Math.min(max, +pts)));
  if (why !== undefined){ if (why && why.length) r.why[i] = why; else delete r.why[i]; }
  bxCommit(st, it);
}
const bxDone = (st, it) => { const r = bxGet(st, it); return !!r && bxSteps(it, r).every((x, i) => r.s && r.s[i] != null); };
const bxPaperDone = (v, st) => gradeItems(v).every(it => bxDone(st, it) || (adjOf(BX.cur ? BX.cur.g.cfg.seed : S.config.seed, it.id) || {}).mode === 'drop');

/* ----- Opening and closing ----- */
function bxOpen(mode){
  if (!S.gen.length){ toast('Set up an exam in the Test generator first', 'error'); return; }
  bxLoad(); BX.open = true; BX.mode = mode || S.ui.bxMode || 'paper'; BX.hide = !!S.ui.bxHide; BX.cur = null; BX.num = 1; BX.box = 0; BX.qi = 0;
  BX.ro = (bxRoster(S.config.period) || {}).id || ''; BX.pick = {per:S.config.period || '', ver:''}; BX.ask = '';
  BX.prev = document.activeElement;
  let root = $('#bx-root'); if (!root){ root = document.createElement('div'); root.id = 'bx-root'; document.body.appendChild(root); }
  ['header', 'main:not([hidden])', '#backup-banner', '#tour-nudge', '#skip-link'].flatMap(q => $$(q)).forEach(x => x.setAttribute('inert', ''));
  document.documentElement.classList.add('bx-on');
  if (BX.mode === 'question'){ const L = bxPapers(); if (L.length) bxGo(L[0]); }
  bxRender();
  const f = BX.mode === 'paper' ? $('#bx-name') : $('#bx-root .bx-cur .bx-in'); if (f) f.focus();
}
function bxClose(){
  BX.open = false; const root = $('#bx-root'); if (root) root.innerHTML = '';
  $$('[inert]').forEach(x => x.removeAttribute('inert')); document.documentElement.classList.remove('bx-on');
  if (S.ui.ws === 'grade') renderGrade();
  if (BX.prev && BX.prev.focus) BX.prev.focus();
}
function bxGo(x){ BX.cur = x ? {g:x.g, v:x.v, code:x.code, st:x.st} : null; BX.box = 0; }
function bxItems(){ return BX.cur ? gradeItems(BX.cur.v) : []; }
function bxItem(){ return bxItems().find(it => it.num === BX.num) || bxItems()[0]; }
const bxNameOf = (st, i) => BX.hide && !(BX.cur && st === BX.cur.st && bxPaperDone(BX.cur.v, st)) ? `Paper ${i + 1}` : (String(st.name || '').trim() || `Paper ${i + 1}`);

/* ----- Drawing ----- */
// A question with some boxes still to grade: never "none lost" yet (audit 12/8). Shows the points lost so far, or how many boxes are done.
function bxPartLbl(q, r, lq){
  const n = bxSteps(q, r).length, k = r.s.filter((z, i) => i < n && z != null).length;
  return lq > 0 ? `−${fmtNum(lq)} so far` : `${k} of ${n} boxes`;
}
function bxRender(){
  const root = $('#bx-root'); if (!root || !BX.open) return;
  const papers = bxPapers(), idx = BX.cur ? papers.findIndex(x => x.st === BX.cur.st) : -1;
  const items = bxItems(), it = bxItem();
  const sc = BX.cur ? studentScore(BX.cur.v, BX.cur.st, BX.cur.g.cfg.seed) : null;
  const qMax = Math.max(1, ...BX.groups.flatMap(g => g.rows.map(r => gradeItems(r.v).length)));
  const done = papers.filter(x => bxPaperDone(x.v, x.st)).length;
  // keep the place on the page when the same paper and question draw again, so nothing jumps
  const body0 = $('#bx-root .bx-body'), place = BX.cur ? `${BX.mode}|${idx}|${BX.num}` : '', top0 = body0 && BX.place === place ? body0.scrollTop : 0;
  let h = `<div class="bx" role="dialog" aria-modal="true" aria-labelledby="bx-title">
  <div class="bx-top">
    <h2 id="bx-title" class="bx-t">Grade papers</h2>
    <div class="seg bx-mode" role="group" aria-label="Grade by"><button data-bx="mode" data-v="paper" aria-pressed="${BX.mode === 'paper'}">By paper</button><button data-bx="mode" data-v="question" aria-pressed="${BX.mode === 'question'}">By question</button></div>
    <label class="tog bx-hide"><input type="checkbox" data-bx="hide"${BX.hide ? ' checked' : ''}>Hide names</label>
    <span class="bx-prog"${papers.length ? '' : ' hidden'}><span class="bx-meter" aria-hidden="true"><i style="width:${papers.length ? Math.round(100 * done / papers.length) : 0}%"></i></span>${done} of ${papers.length} paper${papers.length === 1 ? '' : 's'} done</span>
    <span class="bx-sp"></span>
    <button class="btn sm" data-bx="report">Where points were lost</button>
    <button class="btn sm" data-bx="feedback">Print feedback pages</button>
    <button class="btn sm bx-x" data-bx="close" aria-label="Close the grader" title="Close (Esc)">✕</button>
  </div>`;
  if (BX.mode === 'paper' && BX.cur) h += `<div class="bx-pick"><div class="bx-pin">${bxPickHTML()}</div></div>`;
  else if (BX.mode === 'question') h += `<div class="bx-pick"><div class="bx-pin"><label class="fld bx-f bx-fq"><span class="fld-l">Question</span><select class="inp" data-bx="q">${Array.from({length:qMax}, (_, i) => `<option value="${i + 1}"${BX.num === i + 1 ? ' selected' : ''}>Question ${i + 1}</option>`).join('')}</select></label>
      <label class="fld bx-f bx-ff"><span class="fld-l">Go to a paper</span><input class="inp" id="bx-find" list="bx-fnames" autocomplete="off" placeholder="Type a name, then Enter"><datalist id="bx-fnames">${[...new Set(papers.map(x => String(x.st.name || '').trim()).filter(Boolean))].map(n => `<option value="${esc(n)}">`).join('')}</datalist></label>
      <div class="bx-nav"><button class="btn sm" data-bx="pprev"${idx <= 0 ? ' disabled' : ''}>← Previous</button><span class="bx-who">${idx >= 0 ? `${esc(bxNameOf(BX.cur.st, idx))} · ${esc(bxCodeTxt(BX.cur))} · ${idx + 1} of ${papers.length}` : papers.length ? 'Pick a paper' : 'No papers yet'}</span><button class="btn sm" data-bx="pnext"${idx < 0 || idx >= papers.length - 1 ? ' disabled' : ''}>Next →</button></div></div></div>`;
  h += `<div class="bx-body">`;
  if (!BX.cur){
    h += BX.mode === 'paper'
      ? `<div class="bx-start-wrap">${bxLastHTML()}<div class="bx-empty bx-start">${BX.ask ? `<h3>Which version did ${esc(BX.ask)} take?</h3><p class="bx-lead">Click it, or press its letter. It’s saved for the class table too.</p>` : `<h3>Open a paper</h3><p class="bx-lead">Type the student’s name and press <kbd>Enter</kbd>, then pick the version they took (or press its letter).</p>`}
        <div class="bx-form">${bxPickHTML()}</div>
        <ul class="bx-how"><li><span><kbd>Enter</kbd></span>All the points for a box</li><li><span><kbd>1</kbd> <kbd>Enter</kbd></span>Type the points earned</li><li><span><kbd>${bxSh()}</kbd>+<kbd>1</kbd></span>Take off a common mistake</li><li><span><kbd>${bxSh()}</kbd>+<kbd>Enter</kbd></span>Back a box to fix it</li></ul>
        <p class="help m-0">When a paper is done, its score and the points lost in each question stay on screen while you open the next one, so you can write them on the paper.</p></div></div>`
      : `<div class="bx-empty"><p><b>No papers yet.</b> Grade by paper first, or add the class’s names in Grading, so there are papers to step through.</p></div>`;
  } else {
    const st = BX.cur.st, nm = bxNameOf(st, Math.max(0, idx));
    h += `<nav class="bx-qs" aria-label="Questions">${items.map(q => { const r = sc.per[items.indexOf(q)], dn = bxDone(st, q), any = bxGet(st, q), lq = any ? bxR2(bxSteps(q, any).reduce((a, x, i) => a + (any.s[i] != null ? x.pts - any.s[i] : 0), 0)) : 0;
      return `<button data-bx="num" data-n="${q.num}" aria-current="${q.num === it.num}" class="${dn ? 'is-done' : ''}"><span>${q.num}</span><small>${r.state === 'dropped' ? 'dropped' : any && any.s.some(z => z != null) ? (dn ? (lq > 0 ? `−${fmtNum(lq)}` : 'none lost') : bxPartLbl(q, any, lq)) : `${fmtNum(q.points)} pts`}</small></button>`; }).join('')}
      <div class="bx-tot"><span>${esc(nm)}</span><b>${fmtNum(sc.pts)} / ${fmtNum(sc.total)}</b><small>${esc(bxCodeTxt(BX.cur))}</small></div></nav>`;
    h += bxQuestionHTML(st, it);
  }
  const keys = `<div class="bx-keys" aria-hidden="true"><span><kbd>Enter</kbd> all points</span><span>points <kbd>Enter</kbd></span><span><kbd>H</kbd> half</span><span><kbd>${bxSh()}</kbd>+<kbd>1</kbd>… mistakes</span><span><kbd>↑</kbd><kbd>↓</kbd> boxes</span><span><kbd>${bxSh()}</kbd>+<kbd>Enter</kbd> back</span><span><kbd>PgUp</kbd><kbd>PgDn</kbd> ${BX.mode === 'question' ? 'papers' : 'questions'}</span><span><kbd>/</kbd> ${BX.mode === 'question' ? 'go to a paper' : 'open another paper'}</span><span><kbd>Esc</kbd> close</span></div>`;
  h += `</div>${BX.cur ? keys : ''}</div>`;
  BX.drawing = true;
  try {
    // the same paper and question: change only what changed, so the page never flashes or moves under the teacher
    if (!(BX.place === place && place && bxPatch(root, h))){
      root.innerHTML = h;
      const q = $('#bx-root .bx-q'); if (q && BX.place !== place && BX.place) q.classList.add('bx-in'); // a new question or paper slides in gently
      const body = $('#bx-root .bx-body'); if (body) body.scrollTop = top0;
    }
  } finally { BX.drawing = false; }
  BX.place = place;
}
/* Swap in only the parts of the grader whose HTML changed: the bars, the question list, and each box on its own.
   Returns false when the layout itself changed (other boxes, a part added), so the caller draws everything. */
function bxPatch(root, h){
  const tmp = document.createElement('div'); tmp.innerHTML = h;
  const kids = el => el ? [...el.children] : [];
  const shape = el => kids(el).map(c => c.tagName + '.' + [...c.classList].filter(k => !/^(bx-cur|is-|bx-in)/.test(k)).join('.') + '/' + c.children.length).join('|');
  const A = $('.bx', root), B = $('.bx', tmp); if (!A || !B || shape(A) !== shape(B)) return false;
  const qa = $('.bx-q', A), qb = $('.bx-q', B); if (!!qa !== !!qb || (qa && shape(qa) !== shape(qb))) return false;
  if (qa && kids(qa).some((c, i) => c.matches('.bx-part') && shape(c) !== shape(qb.children[i]))) return false;
  const swap = (a, b) => { if (a.outerHTML !== b.outerHTML) a.replaceWith(b); };
  // the new nodes are listed before any is moved: moving one out of tmp would shift the ones after it
  const pairs = (a, b) => { const x = kids(a), y = kids(b); return x.length === y.length ? x.map((c, i) => [c, y[i]]) : null; };
  const top = pairs(A, B); if (!top) return false;
  for (const [a, b] of top){ if (!a.matches('.bx-body')){ swap(a, b); continue; }
    const mid = pairs(a, b); if (!mid) return false;
    for (const [x, y] of mid){ if (!x.matches('.bx-q')){ swap(x, y); continue; }
      const inn = pairs(x, y); if (!inn) return false;
      for (const [u, w] of inn){ if (!u.matches('.bx-part')){ swap(u, w); continue; } const L = pairs(u, w); if (!L) return false; L.forEach(([m, n]) => swap(m, n)); } } }
  return true;
}
// "P4 · Version B" (or "Version B" with no periods)
const bxCodeTxt = x => `${x.g.cfg.period ? perTab(x.g.cfg.period) + ' · ' : ''}Version ${x.v.letter}`;
// The periods a paper can come from (none when the teacher hasn't set up periods)
const bxPers = () => BX.groups.length === 1 && !BX.groups[0].cfg.period ? [] : (typeof perList === 'function' ? perList() : []);
// The student's name, their period and the version they took: picked with buttons, never typed as a code
function bxPickHTML(){
  const pers = bxPers(), per = BX.pick.per, g = BX.groups.find(x => x.cfg.period === per) || BX.groups[0];
  const letters = g ? g.rows.map(r => r.v.letter) : [];
  const ro = bxRoster(per) || S.rosters.find(r => r.id === BX.ro), doneSet = new Set(bxPapers().filter(x => bxPaperDone(x.v, x.st)).map(x => String(x.st.name || '').trim().toLowerCase()));
  const names = bxNames(ro).sort((a, b) => doneSet.has(a.name.toLowerCase()) - doneSet.has(b.name.toLowerCase())); // not graded yet first
  return `<label class="fld bx-f"><span class="fld-l">Student</span><input class="inp" id="bx-name" list="bx-names" autocomplete="off" placeholder="Type a name"><datalist id="bx-names">${names.map(n => `<option value="${esc(n.name)}">`).join('')}</datalist></label>
    ${pers.length > 1 ? `<div class="fld bx-fp"><span class="fld-l">Period</span><div class="seg bx-seg" role="group" aria-label="Period">${pers.map(P => `<button data-bx="per" data-v="${esc(P.p)}" aria-pressed="${P.p === per}" title="${esc(P.p)}">${esc(P.tab)}</button>`).join('')}</div></div>` : ''}
    <div class="fld bx-fv"><span class="fld-l">Version</span><div class="seg bx-seg" role="group" aria-label="Version">${letters.map(L => `<button data-bx="ver" data-v="${L}" aria-pressed="${L === BX.pick.ver}" title="Version ${L} (press ${L})">${L}</button>`).join('')}</div></div>`;
}
// The name typed so far: its class picks the period, and a paper already started picks its version
function bxPickFromName(){
  const f = $('#bx-name'); if (!f) return; const key = f.value.trim().toLowerCase(); if (!key) return;
  const pers = bxPers();
  const ro = S.rosters.find(r => (r.students || []).some(n => n.trim().toLowerCase() === key));
  const rp = ro && pers.find(P => bxRoster(P.p) === ro);
  const had = bxPapers().find(x => String(x.st.name || '').trim().toLowerCase() === key && (!rp || x.g.cfg.period === rp.p));
  if (rp) BX.pick.per = rp.p; else if (had && had.g.cfg.period) BX.pick.per = had.g.cfg.period;
  BX.pick.ver = had ? had.v.letter : '';
  $$('#bx-root [data-bx="per"]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === BX.pick.per)));
  $$('#bx-root [data-bx="ver"]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === BX.pick.ver)));
}
// The paper just finished stays on screen (score, and what each question lost) while the next one is opened
function bxLastHTML(){
  const x = BX.last; if (!x) return '';
  const sc = studentScore(x.v, x.st, x.g.cfg.seed), items = gradeItems(x.v);
  const rows = items.map((it, j) => { const per = sc.per[j], r = bxGet(x.st, it); if (per.state === 'dropped') return '';
    const steps = r ? bxSteps(it, r) : [], any = !!r && r.s.some(z => z != null), L = any ? steps.reduce((a, s, i) => a + (r.s[i] != null ? s.pts - r.s[i] : 0), 0) : 0;
    if (!any && (x.st.over || {})[it.num] == null) return `<tr><th>${it.num}</th><td class="bx-ln" style="color:var(--muted)">–</td><td class="help">Not scored</td><td class="bx-lp">– / ${fmtNum(per.max)}</td></tr>`;
    const where = r ? steps.map((s, i) => r.s[i] != null && r.s[i] < s.pts - 1e-9 ? `${esc(s.label)} −${fmtNum(bxR2(s.pts - r.s[i]))}` : '').filter(Boolean).join(' · ') : '';
    return `<tr class="${L > 1e-9 ? 'lost' : ''}"><th>${it.num}</th><td class="bx-ln">${L > 1e-9 ? `−${fmtNum(bxR2(L))}` : '✓'}</td><td>${where}</td><td class="bx-lp">${fmtNum(per.pts)} / ${fmtNum(per.max)}</td></tr>`; }).join('');
  const others = BX.recent.filter(r => r !== x).slice(0, 6);
  return `<section class="bx-done" aria-label="The paper you just graded"><div class="bx-dh"><div><small>Just graded</small><b>${esc(String(x.st.name || '').trim() || 'Paper')}</b><small>${esc(bxCodeTxt(x))}</small></div><span class="bx-sp"></span><div class="bx-big">${fmtNum(sc.pts)} / ${fmtNum(sc.total)}<small>${sc.total ? Math.round(sc.pts / sc.total * 100) : 0}%${curveOf(x.g.cfg.seed) ? ` · curved ${esc(cvPctTxt(curvedScore(x.v, x.st, x.g.cfg.seed).cpct))}` : ''}</small></div><button class="btn sm" data-bx="reopen" data-k="0">Fix a score</button></div>
    <table class="bx-lt"><tbody>${rows}</tbody></table>
    ${others.length ? `<div class="bx-rec"><span>Earlier</span>${others.map(r => { const s2 = studentScore(r.v, r.st, r.g.cfg.seed); return `<button data-bx="reopen" data-k="${BX.recent.indexOf(r)}" title="Open this paper again">${esc(String(r.st.name || '').trim() || 'Paper')} <b>${fmtNum(s2.pts)}</b></button>`; }).join('')}</div>` : ''}</section>`;
}
function bxQuestionHTML(st, it){
  const r = bxRec(st, it), steps = bxSteps(it, r), a = adjOf(BX.cur.g.cfg.seed, it.id);
  const groups = []; steps.forEach((x, i) => { const k = x.pi; let gp = groups.find(g => g.pi === k); if (!gp){ gp = {pi:k, rows:[]}; groups.push(gp); } gp.rows.push(i); });
  groups.sort((x, y) => (x.pi < 0 ? 999 : x.pi) - (y.pi < 0 ? 999 : y.pi));
  const got = bxR2(steps.reduce((s, x, i) => s + (+r.s[i] || 0), 0));
  let h = `<article class="bx-q"><header class="bx-qh"><h3>Question ${it.num} <span>${esc(it.title || '')}</span></h3><span class="bx-sp"></span><span class="bx-where">${steps[BX.box] ? `Box ${BX.box + 1} of ${steps.length} · ${esc(steps[BX.box].label)}` : ''}</span>${bxSteps(it).some(x => x.work) ? `<button class="btn sm" data-bx="split" title="Change how the points are shared across the work steps">Step points…</button>` : ''}<b>${fmtNum(got)} / ${fmtNum(it.points)}</b></header>`;
  if (a && a.mode) h += `<p class="bx-adj">${esc(ADJ_LABEL[a.mode] || '')} for this question.</p>`;
  if (bxOldParts(r, it).length) h += `<p class="bx-adj">Scored before work steps counted, so only the answer has a score. <button class="btn sm" data-bx="tosteps">Score the work steps</button></p>`;
  h += `<details class="bx-stem"${S.ui.bxStem === false ? '' : ' open'}><summary>Question</summary><div>${it.stemHtml || ''}</div></details>`;
  groups.forEach(gp => {
    const p = gp.pi >= 0 && it.parts ? it.parts[gp.pi] : null;
    h += `<section class="bx-part">`;
    if (p){
      const calc = p.kind === 'calc' && isFinite(p.value);
      const key = p.kind === 'short' ? (p.model || '<i>graded by hand</i>') : p.kind === 'choice' ? `<b>${esc(p.plain)}</b>` : calc ? `<b>${esc(p.plain)}${p.units ? ' ' + esc(p.units) : ''}</b>${mkRange(p) ? ` <span class="bx-rg">accept ${esc(mkRange(p))}</span>` : ''}` : '<i>graded by hand</i>';
      h += `<div class="bx-ph"><span class="bx-pl">(${esc(p.label)})</span><span class="bx-pp">${p.promptHtml || ''}</span></div><div class="bx-key"><span>Key</span>${key}</div>`;
      if (calc){
        const chk = bxCheck(it, gp.pi, r.ans), ex = bxExpect(it, gp.pi, r.ans);
        h += `<div class="bx-ans"><label>Their answer <input class="inp bx-in bx-a" data-pi="${gp.pi}" inputmode="decimal" autocomplete="off" value="${esc(r.ans[gp.pi] ?? '')}" placeholder="number" aria-label="The student’s answer for part ${esc(p.label)}"></label>
          ${chk ? `<span class="bx-chk ${chk.ok ? 'ok' : 'no'}">${chk.ok ? (chk.carry ? `Right with their (${esc(chk.from.join(', '))})` : 'Right') : 'Not in the range'}</span>` : ''}
          ${ex ? `<span class="bx-carry">With their (${esc(ex.from.join(', '))}): ${esc(bxFmt(p, ex.value))}</span>` : ''}</div>`;
      }
    } else if (it.type !== 'numerical') h += `<div class="bx-key"><span>Key</span>${keyAnswer(it)}</div>`;
    gp.rows.forEach(i => {
      const x = steps[i], s = r.s[i], why = r.why[i] || [], cur = i === BX.box, L = s != null ? bxR2(x.pts - s) : null;
      h += `<div class="bx-box${cur ? ' bx-cur' : ''}${s != null ? (s >= x.pts - 1e-9 ? ' is-full' : s > 0 ? ' is-part' : ' is-zero') : ''}" data-i="${i}">
        <div class="bx-bl"><span>${esc(x.label)}</span><small>${fmtNum(x.pts)} pt${x.pts === 1 ? '' : 's'}</small>${why.map(t => `<em class="bx-wt">${esc(t)}</em>`).join('')}</div>
        <div class="bx-bb"><button data-bx="full" data-i="${i}" aria-pressed="${s != null && s >= x.pts - 1e-9}" title="All the points (F or Enter)">All</button><button data-bx="half" data-i="${i}" aria-pressed="${s != null && Math.abs(s - x.pts / 2) < 1e-9 && x.pts > 0}">Half</button><button data-bx="zero" data-i="${i}" aria-pressed="${s === 0}" title="No points">None</button>
          <input class="inp bx-in bx-p" data-i="${i}" inputmode="decimal" autocomplete="off" value="${s != null ? esc(fmtNum(s)) : ''}" placeholder="–" aria-label="Points for ${esc(x.label)}, out of ${fmtNum(x.pts)}"><span class="bx-lb${L > 0 ? ' is-lost' : ''}" aria-hidden="true">${s == null ? '' : L > 0 ? `−${fmtNum(L)}` : '✓'}</span></div>${bxKeyText(it, x)}
      </div>`;
    });
    h += `</section>`;
  });
  h += `<div class="bx-dock" aria-label="Common mistakes">${bxDockHTML(it, r, steps)}</div>`;
  return h + `<footer class="bx-qf"><button class="btn" data-bx="qprev"${it.num <= 1 ? ' disabled' : ''}>← ${it.num > 1 ? `Question ${it.num - 1}` : 'Back'}</button><span class="bx-sp"></span>${BX.mode === 'paper'
    ? `<button class="btn primary" data-bx="qnext">${it.num < bxItems().length ? `Question ${it.num + 1} →` : 'Done: next paper'}</button>`
    : `<button class="btn primary" data-bx="pnext">Next paper →</button>`}</footer></article>`;
}

/* Common mistakes for the box you're on, in one strip that stays put (it never opens inside a box, so nothing below moves).
   Shift+1, Shift+2… (or a click) takes a mistake's points off that box and remembers why; again puts them back. */
function bxDockHTML(it, r, steps){
  const i = BX.box, x = steps[i]; if (!x) return '';
  const why = r.why[i] || [];
  return `<span class="bx-dl">Mistakes in <b>${esc(x.label)}</b> <span aria-hidden="true">(<kbd>${bxSh()}</kbd>+number)</span></span>${bxReasons(it).map((R, k) => `<button data-bx="why" data-i="${i}" data-k="${k}" aria-pressed="${why.includes(R.t)}"${k < 9 ? ` aria-keyshortcuts="Shift+${k + 1}"` : ''}>${k < 9 ? `<kbd>${k + 1}</kbd>` : ''}${esc(R.t)} <small>−${fmtNum(R.p)}</small></button>`).join('')}<button class="bx-edit" data-bx="reasons">Edit…</button>`;
}
function bxDockFill(){
  const d = $('#bx-root .bx-dock'), it = bxItem(); if (!d || !it || !BX.cur) return;
  const r = bxRec(BX.cur.st, it); d.innerHTML = bxDockHTML(it, r, bxSteps(it, r));
}
// The key for one step: what the filled-in key writes in its box(es), with this student's version numbers, and what earns the points
function bxKeyText(it, x){
  let kt = []; try { kt = (x.bk || []).map(k => boxKeyOf(it, k, {pi:x.pi})).filter(Boolean); } catch { kt = []; }
  const html = kt.map(k => k.html).filter(Boolean).join(''), rub = [...new Set(kt.map(k => k.rub).filter(Boolean))].join(' ');
  return html || rub ? `<div class="bx-kt">${html ? `<div class="wk">${html}</div>` : ''}${rub ? `<div class="bx-kr">${rub}</div>` : ''}</div>` : '';
}
/* ----- Moving around ----- */
/* The box being scored stays on one line of the screen: where the question's first box sits, so the question stays in view
   for the first box and every later box glides up to the same spot instead of creeping down and jumping. */
function bxScrollTo(box){
  const body = $('#bx-root .bx-body'), first = $('#bx-root .bx-box'); if (!body || !box || !first) return;
  if (body.scrollHeight <= body.clientHeight + 1){ if (box.scrollIntoView) box.scrollIntoView({block:'nearest', behavior:'smooth'}); return; } // phones: the whole grader scrolls
  const br = body.getBoundingClientRect(), top = body.scrollTop;
  const line = Math.max(90, Math.min(br.height * 0.42, first.getBoundingClientRect().top - br.top + top));
  const want = Math.max(0, Math.round(top + box.getBoundingClientRect().top - br.top - line));
  if (Math.abs(want - top) < 3) return;
  const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  body.scrollTo({top:want, behavior:calm ? 'auto' : 'smooth'});
}
// "Box 3 of 7 · Givens" in the question's header, which stays at the top while the boxes move
function bxWhereFill(){
  const w = $('#bx-root .bx-where'), it = bxItem(); if (!w || !it || !BX.cur) return;
  const steps = bxCurSteps(it), x = steps[BX.box]; w.textContent = x ? `Box ${BX.box + 1} of ${steps.length} · ${x.label}` : '';
}
function bxFocus(){
  const box = $(`#bx-root .bx-box[data-i="${BX.box}"]`); if (!box) return;
  $$('#bx-root .bx-box').forEach(b => b.classList.toggle('bx-cur', b === box));
  const it = bxItem(), x = bxCurSteps(it)[BX.box];
  const f = $('.bx-p', box); // always the points box: typing a number there is the points earned (Their answer stays a click away)
  if (f){ f.focus({preventScroll:true}); if (f.select) f.select(); }
  bxScrollTo(box);
  bxDockFill(); bxWhereFill();
}
function bxNextBox(){
  const it = bxItem(), n = bxCurSteps(it).length;
  if (BX.box < n - 1){ BX.box++; bxRender(); bxFocus(); return; }
  if (BX.mode === 'question') return bxNextPaper();
  bxNextQ();
}
function bxNextQ(){
  const items = bxItems(), i = items.findIndex(q => q.num === BX.num);
  if (i < items.length - 1){ BX.num = items[i + 1].num; BX.box = 0; bxRender(); bxFocus(); return; }
  // the last box of the paper
  bxFinish();
}
// The paper is done: its score and what each question lost stay on screen, and the name box is ready for the next paper
function bxFinish(){
  const st = BX.cur.st;
  if (!bxPaperDone(BX.cur.v, st)) toast('Some boxes on that paper have no score yet', '');
  BX.last = Object.assign({}, BX.cur); BX.recent = [BX.last, ...BX.recent.filter(r => r.st !== st)].slice(0, 8);
  BX.pick.per = BX.cur.g.cfg.period || BX.pick.per; BX.pick.ver = '';
  BX.cur = null; BX.num = 1; BX.box = 0; bxRender(); const nm = $('#bx-name'); if (nm) nm.focus();
}
// Open a paper from the "just graded" list again, at its first box that lost points (or its first box)
function bxReopen(k){
  const x = BX.recent[k]; if (!x) return;
  let hit = bxPapers().find(p => p.st === x.st);
  if (!hit && x.g.cfg.period){ setPeriod(x.g.cfg.period); bxLoad(); hit = bxPapers().find(p => p.st === x.st); }
  if (!hit) return;
  if (BX.mode !== 'paper'){ BX.mode = 'paper'; }
  BX.cur = {g:hit.g, v:hit.v, code:hit.code, st:hit.st};
  const items = gradeItems(hit.v), lostAt = items.find(it => { const r = bxGet(hit.st, it); return r && bxSteps(it, r).some((s, i) => r.s[i] != null && r.s[i] < s.pts - 1e-9); });
  BX.num = (lostAt || items[0]).num; const r = bxGet(hit.st, bxItem()), steps = bxSteps(bxItem(), r);
  BX.box = Math.max(0, steps.findIndex((s, i) => r && r.s[i] != null && r.s[i] < s.pts - 1e-9));
  bxRender(); bxFocus();
}
// Back one box: the box before, else the last box of the question before (paper) or of the paper before (question)
function bxPrevBox(){
  if (BX.box > 0){ BX.box--; bxRender(); bxFocus(); return; }
  if (BX.mode === 'question'){ const L = bxPapers(), i = L.findIndex(x => x.st === BX.cur.st); if (i <= 0) return; bxGo(L[i - 1]); BX.box = Math.max(0, bxCurSteps(bxItem()).length - 1); bxRender(); bxFocus(); return; }
  const items = bxItems(), i = items.findIndex(q => q.num === BX.num); if (i <= 0) return;
  BX.num = items[i - 1].num; BX.box = Math.max(0, bxCurSteps(bxItem()).length - 1); bxRender(); bxFocus();
}
function bxPrevQ(){ const items = bxItems(), i = items.findIndex(q => q.num === BX.num); if (i > 0){ BX.num = items[i - 1].num; BX.box = 0; bxRender(); bxFocus(); } }
function bxNextPaper(d){
  const L = bxPapers(), i = BX.cur ? L.findIndex(x => x.st === BX.cur.st) : -1, j = i + (d || 1);
  if (j >= L.length){
    const nQ = Math.max(...BX.groups.flatMap(g => g.rows.map(r => gradeItems(r.v).length)));
    if (BX.num < nQ){ BX.num++; bxGo(L[0]); toast(`Question ${BX.num - 1} done for every paper. On to question ${BX.num}.`, 'success'); }
    else { toast('Every paper has been through every question', 'success'); }
    bxRender(); bxFocus(); return;
  }
  if (j < 0) return;
  bxGo(L[j]); bxRender(); bxFocus();
}
// Paper mode: find (or add) the student in the gradebook for the period and version picked
function bxOpenPaper(){
  const nf = $('#bx-name'), nm = String((nf || {}).value || '').trim();
  if (!nm){ toast('Type the student’s name', 'error'); if (nf) nf.focus(); return; }
  const per = bxPers().length ? BX.pick.per : '', ver = BX.pick.ver;
  if (bxPers().length > 1 && !per){ toast('Pick the student’s period', 'error'); const b = $('#bx-root [data-bx="per"]'); if (b) b.focus(); return; }
  if (!ver){ toast('Pick the version the student took', 'error'); const b = $('#bx-root [data-bx="ver"]'); if (b) b.focus(); return; }
  let g = per ? BX.groups.find(x => x.cfg.period === per) : BX.groups[0];
  if (!g && per){ setPeriod(per); bxLoad(); g = BX.groups.find(x => x.cfg.period === per); }
  const row = g && g.rows.find(r => r.v.letter === ver);
  if (!row){ toast(`${per ? perTab(per) + ' has' : 'This test has'} no version ${ver}`, 'error'); return; }
  const hit = {g, r:row}; BX.ask = '';
  // the period on the paper picks the class: names match its roster, and the grades are filed under it
  const gp = hit.g.cfg.period, ro = bxRoster(gp); if (gp){ BX.ro = ro ? ro.id : ''; S.ui.groster = ro ? ro.id : ''; } // a period with no class leaves Grading on Choose a class, not the last period's class
  const key = nm.toLowerCase(), info = bxNames(ro).find(n => n.name.toLowerCase() === key) || bxNames().find(n => n.name.toLowerCase() === key) || {name:nm, cls:'', sid:''};
  if (ro && !info.cls) info.cls = ro.name;
  const bk = bxBook(hit.g, hit.r.v);
  let st = bk.students.find(x => String(x.name || '').trim().toLowerCase() === key);
  if (!st){
    // the student was filed under another code: move them over if nothing is scored there yet
    hit.g.rows.forEach(r => { const b = S.grades[`${hit.g.cfg.seed}|${r.v.letter}`]; if (b && b !== bk && typeof gcEmpty === 'function') b.students = b.students.filter(x => !(String(x.name || '').trim().toLowerCase() === key && gcEmpty(x))); }); // drop empty rows with this name left in other versions
    const other = bxPapers().find(x => String(x.st.name || '').trim().toLowerCase() === key && x.bk !== bk);
    if (other && !bxHas(other.st) && !Object.values(other.st.resp || {}).some(v => String(v).trim()) && !Object.keys(other.st.over || {}).length){ other.bk.students.splice(other.bk.students.indexOf(other.st), 1); }
    else if (other) toast(`${info.name} also has a paper as ${bxCodeTxt(other)}. Grading the ${bxCodeTxt({g, v:row.v})} paper.`, '');
    st = {name:info.name, className:info.cls || '', sid:info.sid || '', resp:{}, over:{}, steps:{}}; bk.students.push(st); saveSoon();
  } else if (ro && !st.className){ st.className = ro.name; if (!st.sid) st.sid = (ro.ids || {})[key] || ''; saveSoon(); }
  st.vset = 1; // the version picked is the one this student took
  BX.cur = {g:hit.g, v:hit.r.v, code:hit.r.code, st}; BX.num = (gradeItems(hit.r.v).find(it => !bxDone(st, it)) || gradeItems(hit.r.v)[0]).num;
  const r0 = bxGet(st, bxItem()); BX.box = Math.max(0, bxSteps(bxItem(), r0).findIndex((x, i) => !(r0 && r0.s[i] != null)));
  bxRender(); bxFocus();
}

/* ----- Scoring actions ----- */
function bxScore(i, pts, keepBox){
  const it = bxItem(); if (!BX.cur || !it) return;
  bxSet(BX.cur.st, it, i, pts, pts == null ? [] : undefined);
  if (!keepBox){ BX.box = i; bxNextBox(); } else { bxRender(); bxFocus(); }
}
function bxAuto(pi, val){
  const it = bxItem(), r = bxRec(BX.cur.st, it), steps = bxSteps(it, r);
  if (String(val).trim() === '') delete r.ans[pi]; else r.ans[pi] = String(val).trim();
  const fin = steps.map((x, i) => ({x, i})).filter(o => o.x.pi === pi && o.x.fin);
  const chk = bxCheck(it, pi, r.ans);
  fin.forEach(o => { if (chk) r.s[o.i] = chk.ok ? o.x.pts : 0; });
  // later parts that carried this answer through may change too
  it.parts.forEach((p, j) => { if (j <= pi || r.ans[j] == null) return; const c = bxCheck(it, j, r.ans); if (!c) return; steps.forEach((x, i) => { if (x.pi === j && x.fin && r.s[i] != null && !(r.why[i] || []).length) r.s[i] = c.ok ? x.pts : 0; }); });
  bxCommit(BX.cur.st, it);
  return {chk, fin};
}
function bxWhy(i, k){
  const it = bxItem(), st = BX.cur.st, r = bxRec(st, it), x = bxSteps(it, r)[i], R = bxReasons(it)[k]; if (!x || !R) return;
  const why = (r.why[i] || []).slice(), at = why.indexOf(R.t), base = r.s[i] != null ? +r.s[i] : x.pts;
  // a reason takes off exactly its points. Only a crumb left over (under a tenth of a point, and under half the reason) goes to 0:
  // a 0.55 box less 0.5 is 0, never 0.05. Putting the reason back that leaves only such a crumb off gives the full box back.
  const crumb = Math.min(0.1, R.p / 2) - 1e-9;
  if (at >= 0){ why.splice(at, 1); const up = bxR2(base + R.p); bxSet(st, it, i, x.pts - up < crumb ? x.pts : Math.min(x.pts, up), why); }
  else { why.push(R.t); const dn = bxR2(base - R.p); bxSet(st, it, i, dn < crumb ? 0 : dn, why); }
  BX.box = i; bxRender(); bxFocus();
}
async function bxEditReasons(){
  const it = bxItem(), k = bxReasonSet(it), cur = bxReasons(it).map(R => `${R.t} | ${R.p}`).join('\n');
  const r = await modal({title:`Reasons for losing points: ${BX_REASON_SETS[k].name}`, body:`<p class="help">These show on questions from ${k === 'general' ? 'units other than Forces & Dynamics and Work & Energy' : esc(BX_REASON_SETS[k].name)}. One per line: the reason, a bar, and the points it takes off. Tapping a reason on a box takes the points off and remembers why, for the report and the students’ feedback pages.</p><textarea class="inp mono" id="bxr" rows="9" style="width:100%">${esc(cur)}</textarea>`,
    actions:[{label:'Cancel', value:null}, {label:'Use the starting list', value:'reset'}, {label:'Save', kind:'primary', run:root => $('#bxr', root).value}]});
  if (r == null) return;
  const by = S.meta.bxReasonsBy = isObj(S.meta.bxReasonsBy) ? S.meta.bxReasonsBy : {};
  // an older single list stays on the other units it was used for
  if (Array.isArray(S.meta.bxReasons) && k !== 'energy'){ ['forces', 'general'].forEach(o => { if (o !== k && !(Array.isArray(by[o]) && by[o].length)) by[o] = S.meta.bxReasons; }); delete S.meta.bxReasons; }
  if (r === 'reset') delete by[k];
  else by[k] = String(r).split('\n').map(l => { const m = l.split('|'); const t = m[0].trim(), p = parseFloat(m[1]); return t ? {t, p:isFinite(p) && p > 0 ? p : 0.5} : null; }).filter(Boolean).slice(0, 12);
  saveSoon(); bxRender(); bxFocus();
}

// Parts of this paper still on the old answer-only row that have work steps now
function bxOldParts(r, it){ if (!r || !Array.isArray(r.old) || !r.old.length) return []; const W = bxSteps(it); return r.old.filter(pi => W.some(x => x.pi === pi && x.work)); }
// Move those parts onto the work steps: the answer keeps its share of the score, the work steps wait for the teacher
function bxToSteps(){
  const it = bxItem(), st = BX.cur.st, r = bxRec(st, it), pis = bxOldParts(r, it); if (!pis.length) return;
  r.old = r.old.filter(pi => !pis.includes(pi)); if (!r.old.length) delete r.old;
  bxCommit(st, it);
  const steps = bxSteps(it, r); BX.box = Math.max(0, steps.findIndex((x, i) => pis.includes(x.pi) && r.s[i] == null));
  bxRender(); bxFocus(); toast('The answer kept its score. Score the work steps now.', '');
}
// Points for each work step of a question (for this test). Each part's steps must add to the part's points, so the test's total stays the same.
async function bxEditSplit(){
  const it = bxItem(), steps = bxSteps(it), share = partPts(it), pis = [...new Set(steps.filter(x => x.work).map(x => x.pi))];
  if (!pis.length) return;
  const body = `<p class="help">Points for each step on this test, for every version and period. Each part’s steps must add to its points.</p>${pis.map(pi => { const p = it.parts[pi], P = share[pi];
    return `<fieldset class="fld bx-sp-p" data-pi="${pi}" data-tot="${P}"><legend class="fld-l">${it.parts.length > 1 ? `Part (${esc(p.label)}), ` : ''}${fmtNum(P)} pt${P === 1 ? '' : 's'}</legend>${steps.filter(x => x.pi === pi).map(x => `<label class="tog" style="justify-content:space-between"><span>${esc(x.label)}</span><input class="inp bx-sp-n" data-key="${esc(x.key)}" type="number" min="0" step="0.25" inputmode="decimal" value="${x.pts}" style="width:6rem" aria-label="Points for ${esc(x.label)}"></label>`).join('')}<p class="help m-0 bx-sp-sum"></p></fieldset>`; }).join('')}`;
  const sums = root => $$('.bx-sp-p', root).map(f => { const t = $$('.bx-sp-n', f).reduce((a, i) => a + (parseNum(i.value) || 0), 0), P = +f.dataset.tot, ok = Math.abs(t - P) < 0.005;
    $('.bx-sp-sum', f).textContent = ok ? `Adds to ${fmtNum(P)}` : `Adds to ${fmtNum(bxR2(t))}, should be ${fmtNum(P)}`; $('.bx-sp-sum', f).style.color = ok ? '' : '#b91c1c'; return ok; });
  const r = await modal({title:`Question ${it.num}: points for each step`, body, onOpen:root => { sums(root); root.addEventListener('input', () => sums(root)); },
    actions:[{label:'Cancel', value:null}, {label:'Use equal shares', value:'reset'}, {label:'Save', kind:'primary', run:root => { if (!sums(root).every(Boolean)){ toast('Each part’s steps must add to its points', 'error'); return false; }
      const o = {}; $$('.bx-sp-n', root).forEach(i => { o[i.dataset.key] = bxR2(Math.max(0, parseNum(i.value) || 0)); }); return o; }}]});
  if (r == null) return;
  const m = S.config.bxSplit = isObj(S.config.bxSplit) ? S.config.bxSplit : {};
  if (r === 'reset') delete m[it.id]; else m[it.id] = Object.assign({}, m[it.id] || {}, r);
  // every paper already scored on this question moves to the new points now, so the gradebook shows them
  bxPapers().forEach(x => gradeItems(x.v).forEach(q => { if (q.id === it.id) bxGet(x.st, q); }));
  saveSoon(); bxRender(); bxFocus();
}

/* ----- Report: where points were lost, by kind of box, by question, and by topic (when questions have topics) ----- */
// A question's topics: from the bank copy (so topics added later count), else from the test's copy. A question with two topics counts in both.
function bxLessons(it){ const q = S.bank.find(x => x.id === it.id) || it.q || it; return qTopics(q).map(l => `${q.topic || it.topic || 'General'} · ${l}`); }
function bxReport(){
  const kinds = new Map(), ques = new Map(), less = new Map(), why = new Map(); let n = 0;
  const add = (M, k, s, got, num, extra) => { const o = M.get(k) || Object.assign({k, pos:0, got:0, qs:new Set()}, extra); o.pos += s.pts; o.got += got; o.qs.add(num); M.set(k, o); };
  bxPapers().forEach(x => { if (!bxHas(x.st)) return; n++;
    gradeItems(x.v).forEach(it => { const r = bxGet(x.st, it); if (!r) return; const les = bxLessons(it);
      bxSteps(it, r).forEach((s, i) => { if (r.s[i] == null) return; const got = +r.s[i] || 0;
        add(kinds, s.kind || bxKind(s.label), s, got, it.num);
        add(ques, it.id, s, got, it.num, {title:it.title || 'Question', topic:it.topic || ''});
        les.forEach(l => add(less, l, s, got, it.num));
        (r.why[i] || []).forEach(t => why.set(t, (why.get(t) || 0) + 1)); }); }); });
  const fin = M => [...M.values()].map(o => Object.assign(o, {lost:o.pos - o.got, pct:o.pos ? o.got / o.pos : 1})).sort((a, b) => a.pct - b.pct);
  return {n, rows:fin(kinds), ques:fin(ques), lessons:fin(less), why:[...why.entries()].sort((a, b) => b[1] - a[1])};
}
function bxReportHTML(){
  const R = bxReport(); if (!R.n) return `<p class="m-0">No papers have box scores yet. Grade a few with Grade papers, then check here.</p>`;
  const scope = BX.groups.map(g => g.label).filter(Boolean).join(', ');
  const nums = o => [...o.qs].sort((a, b) => a - b).join(', ');
  const table = (head, L, name, last) => `<table class="bx-rt"><thead><tr><th>${head}</th><th>Earned</th><th>Points lost</th><th>${last || 'Questions'}</th></tr></thead><tbody>${L.map(o => `<tr><td>${name(o)}</td><td><span class="bx-bar"><i style="width:${Math.round(o.pct * 100)}%"></i></span> ${Math.round(o.pct * 100)}%</td><td>${fmtNum(bxR2(o.lost))} of ${fmtNum(bxR2(o.pos))}</td><td>${nums(o)}</td></tr>`).join('')}</tbody></table>`;
  return `<p class="help m-0 mb-2">${R.n} paper${R.n === 1 ? '' : 's'}${scope ? ` from ${esc(scope)}` : ''}. Lowest first: these are the skills to reteach.</p>
    <h4 class="bx-rh">By kind of box</h4>${table('Kind of box', R.rows, o => esc(o.k))}
    ${R.lessons.length ? `<h4 class="bx-rh">By topic</h4>${table('Topic', R.lessons, o => esc(o.k))}` : ''}
    <h4 class="bx-rh">By question</h4>${table('Question', R.ques, o => `${esc(o.title)}${o.topic ? ` <small class="help">${esc(o.topic)}</small>` : ''}`, 'Number on the test')}
    ${R.why.length ? `<h4 class="bx-rh">Most common reasons</h4><ol class="bx-rw">${R.why.slice(0, 8).map(([t, c]) => `<li>${esc(t)} <b>${c}</b></li>`).join('')}</ol>` : ''}`;
}
function bxReportOpen(){ if (!BX.groups.length) bxLoad(); modal({title:'Where points were lost', wide:true, body:bxReportHTML(), actions:[{label:'Curve scores…', value:'curve'}, {label:'Close', kind:'primary', value:true}]}).then(r => { if (r === 'curve'){ if (BX.open) bxClose(); ACT['g-curve'](); return; } if (BX.open) bxFocus(); }); }

/* ----- Feedback pages: one per student, every box with what they earned and why ----- */
function bxFeedbackHTML(x){
  const v = x.v, cfg = x.g.cfg, st = x.st, sc = studentScore(v, st, cfg.seed), items = gradeItems(v);
  let h = paperOpen(cfg, 'exam bx-fb', v) + `<header class="xh xh-lines"><div class="xh-row"><div><h1>Exam feedback</h1><p class="xh-meta">${esc(cfg.title || 'Physics Exam')} · ${esc(x.code)}</p></div><span class="ver-badge">${esc(st.name || 'Student')}</span></div>
    <div class="fields"><span class="f"><span class="fl">Score</span><span>${fmtNum(sc.pts)} / ${fmtNum(sc.total)}</span></span><span class="f"><span class="fl">Percent</span><span>${sc.total ? Math.round(sc.pts / sc.total * 100) : 0}%</span></span>${curveOf(cfg.seed) ? `<span class="f"><span class="fl">Curved</span><span>${cvPctTxt(curvedScore(v, st, cfg.seed).cpct)}</span></span>` : ''}</div></header>`;
  items.forEach((it, j) => { const per = sc.per[j], r = bxGet(st, it), steps = bxSteps(it, r);
    if (per.state === 'dropped') return;
    h += `<section class="bx-fq"><h3>Question ${it.num}. ${esc(it.title || '')} <span>${fmtNum(per.pts)} / ${fmtNum(per.max)}</span></h3>`;
    if (r && r.s.some(s => s != null)) h += `<table class="bx-ft"><tbody>${steps.map((s, i) => { const got = r.s[i], lost = got != null && got < s.pts - 1e-9;
      return `<tr class="${lost ? 'lost' : ''}"><td>${esc(s.pi >= 0 && it.parts && it.parts[s.pi] ? `(${it.parts[s.pi].label}) ` : '')}${esc(s.label)}</td><td>${got == null ? '–' : fmtNum(got)} / ${fmtNum(s.pts)}</td><td>${esc((r.why[i] || []).join('; '))}</td></tr>`; }).join('')}</tbody></table>`;
    const wrong = it.type === 'numerical' && it.parts ? it.parts.filter((p, i) => p.kind === 'calc' && isFinite(p.value) && r && r.ans[i] != null && !withinTol(p, parseNum(r.ans[i]))) : [];
    if (wrong.length) h += `<p class="bx-fk">Correct ${wrong.length === 1 ? 'answer' : 'answers'}: ${wrong.map(p => `(${esc(p.label)}) ${esc(p.plain)}${p.units ? ' ' + esc(p.units) : ''}`).join(' · ')}</p>`;
    h += `</section>`; });
  return h + `</div>`;
}
function bxFeedbackPrint(){
  if (!BX.groups.length) bxLoad();
  const L = bxPapers().filter(x => bxHas(x.st) || Object.keys(x.st.over || {}).length);
  if (!L.length){ toast('Grade some papers first', 'error'); return; }
  const vers = [...new Set(L.map(x => x.v))];
  doPrint(L.sort((a, b) => String(a.st.className || '').localeCompare(String(b.st.className || '')) || String(a.st.name).localeCompare(String(b.st.name))).map(bxFeedbackHTML).join(''), vers);
}

/* ----- Events ----- */
// What was typed in a points box, as points earned: a number is the points lost (Points lost) or earned (Points earned);
// a minus sign always means lost. null for blank, NaN for not a number.
function bxParse(v, x){
  v = String(v == null ? '' : v).trim().replace(/^[−–]/, '-'); if (v === '') return null;
  const neg = v[0] === '-', n = parseNum(neg ? v.slice(1) : v); if (!isFinite(n)) return NaN;
  return bxLost() || neg ? bxR2(x.pts - n) : n;
}
document.addEventListener('click', e => {
  if (!BX.open) return; const b = e.target.closest('#bx-root [data-bx]'); if (!b || b.disabled) return;
  const a = b.dataset.bx, i = +b.dataset.i, it = bxItem(), x = it && BX.cur ? bxCurSteps(it)[i] : null;
  if (a === 'close') return bxClose();
  if (a === 'mode'){ BX.mode = S.ui.bxMode = b.dataset.v; saveSoon(); if (BX.mode === 'question' && !BX.cur){ const L = bxPapers(); if (L.length) bxGo(L[0]); } bxRender(); if (BX.mode === 'paper' && !BX.cur) $('#bx-name').focus(); else bxFocus(); return; }
  if (a === 'per'){ const nm = ($('#bx-name') || {}).value || '', key = nm.trim().toLowerCase(); BX.pick.per = b.dataset.v;
    const had = key && bxPapers().find(x => String(x.st.name || '').trim().toLowerCase() === key && x.g.cfg.period === BX.pick.per); BX.pick.ver = had ? had.v.letter : '';
    bxRender(); const n = $('#bx-name'); if (n) n.value = nm; const v = key && ($('#bx-root [data-bx="ver"][aria-pressed="true"]') || $('#bx-root [data-bx="ver"]')); (v || n).focus(); return; }
  if (a === 'ver'){ BX.pick.ver = b.dataset.v; return bxOpenPaper(); }
  if (a === 'reopen') return bxReopen(+b.dataset.k);
  if (a === 'report') return bxReportOpen();
  if (a === 'feedback') return bxFeedbackPrint();
  if (a === 'reasons') return bxEditReasons();
  if (a === 'split') return bxEditSplit();
  if (a === 'tosteps') return bxToSteps();
  if (a === 'num'){ BX.num = +b.dataset.n; BX.box = 0; bxRender(); bxFocus(); return; }
  if (a === 'qnext') return bxNextQ();
  if (a === 'qprev') return bxPrevQ();
  if (a === 'pnext') return bxNextPaper(1);
  if (a === 'pprev') return bxNextPaper(-1);
  if (!x) return;
  if (a === 'full') return bxScore(i, x.pts);
  if (a === 'half') return bxScore(i, bxR2(x.pts / 2));
  if (a === 'zero') return bxScore(i, 0);
  if (a === 'why') return bxWhy(i, +b.dataset.k);
});
// Typing the name: the student's class picks the period, and a paper already started picks the version
document.addEventListener('input', e => { if (BX.open && e.target.id === 'bx-name'){ if (BX.ask && e.target.value.trim().toLowerCase() !== BX.ask.toLowerCase()){ BX.ask = ''; const h = $('#bx-root .bx-start h3'); if (h) h.textContent = 'Open a paper'; } bxPickFromName(); } });
// Go to a paper by name (By question)
function bxFindGo(q){
  const k = String(q || '').trim().toLowerCase(); if (!k) return false;
  const L = bxPapers(), nm = x => String(x.st.name || '').trim().toLowerCase();
  const x = L.find(x => nm(x) === k) || L.find(x => nm(x).startsWith(k)) || L.find(x => nm(x).split(/\s+/).some(w => w.startsWith(k))) || L.find(x => nm(x).includes(k));
  if (!x){ toast(`No paper for “${q}”`, 'error'); return false; }
  bxGo(x); bxRender(); bxFocus(); return true;
}
document.addEventListener('change', e => {
  if (!BX.open) return; const t = e.target;
  if (t.matches('#bx-root [data-bx="hide"]')){ BX.hide = S.ui.bxHide = t.checked; saveSoon(); bxRender(); bxFocus(); return; }
  if (t.matches('#bx-root [data-bx="q"]')){ BX.num = +t.value; BX.box = 0; if (!BX.cur){ const L = bxPapers(); if (L.length) bxGo(L[0]); } bxRender(); bxFocus(); return; }
  // a box left by a click or Tab keeps what was typed; a box that goes away while drawing is saved without drawing again
  if (!BX.cur) return;
  if (t.matches('#bx-root .bx-a')){ bxAuto(+t.dataset.pi, t.value); if (!BX.drawing) setTimeout(() => { if (BX.open) { const f = document.activeElement; bxRender(); if (f && f.dataset && f.dataset.i) { const g = $(`#bx-root .bx-in[data-i="${f.dataset.i}"]`); if (g) g.focus(); } } }, 0); return; }
  if (t.matches('#bx-root .bx-p')){ const it = bxItem(), x = bxCurSteps(it)[+t.dataset.i]; if (!x) return; const n = bxParse(t.value, x); if (Number.isNaN(n)) return; bxSet(BX.cur.st, it, +t.dataset.i, n); if (!BX.drawing) setTimeout(() => { if (BX.open){ const f = document.activeElement, fi = f && f.matches && f.matches('#bx-root .bx-p') ? f.dataset.i : null; bxRender(); if (fi != null){ const g = $(`#bx-root .bx-p[data-i="${fi}"]`); if (g) g.focus({preventScroll:true}); } } }, 0); return; }
});
document.addEventListener('toggle', e => { if (BX.open && e.target.matches && e.target.matches('#bx-root .bx-stem')) S.ui.bxStem = e.target.open; }, true);
document.addEventListener('focusin', e => { if (!BX.open) return; const box = e.target.closest && e.target.closest('#bx-root .bx-box'); if (box && +box.dataset.i !== BX.box){ BX.box = +box.dataset.i; $$('#bx-root .bx-box').forEach(b => b.classList.toggle('bx-cur', b === box)); bxDockFill(); bxWhereFill(); } });
document.addEventListener('keydown', e => {
  if (!BX.open || $('#modal-root .mback')) return;
  const t = e.target, k = e.key;
  if (k === 'Escape'){ e.preventDefault(); if (t.id === 'bx-find' && t.value){ t.value = ''; return; } bxClose(); return; }
  // Opening a paper: name, Enter, then the version's letter (or click it). A name with a paper already started opens it.
  if (t.id === 'bx-name' && k === 'Enter'){ e.preventDefault(); if (!t.value.trim()) return; bxPickFromName();
    if (BX.pick.ver) return bxOpenPaper();
    const v = $('#bx-root [data-bx="ver"]'); if (v) v.focus(); return; }
  if (t.matches && t.matches('#bx-root [data-bx="ver"], #bx-root [data-bx="per"]') && !e.ctrlKey && !e.metaKey && !e.altKey){
    const L = /^[a-zA-Z]$/.test(k) && $(`#bx-root [data-bx="ver"][data-v="${k.toUpperCase()}"]`);
    if (L){ e.preventDefault(); L.click(); return; }
    const P = /^[0-9]$/.test(k) && $$('#bx-root [data-bx="per"]').find(b => b.textContent.replace(/\D/g, '') === k);
    if (P){ e.preventDefault(); P.click(); return; }
    if (k === 'ArrowRight' || k === 'ArrowLeft'){ const all = $$(`#bx-root [data-bx="${t.dataset.bx}"]`), j = all.indexOf(t) + (k === 'ArrowRight' ? 1 : -1); if (all[j]){ e.preventDefault(); all[j].focus(); } return; }
  }
  if (t.id === 'bx-find' && k === 'Enter'){ e.preventDefault(); if (bxFindGo(t.value)) t.value = ''; return; }
  if (!BX.cur) return;
  if (k === 'PageDown' || (e.altKey && k === 'ArrowRight')){ e.preventDefault(); if (BX.mode === 'question') bxNextPaper(1); else bxNextQ(); return; }
  if (k === 'PageUp' || (e.altKey && k === 'ArrowLeft')){ e.preventDefault(); if (BX.mode === 'question') bxNextPaper(-1); else bxPrevQ(); return; }
  if (!t.matches || !t.matches('#bx-root .bx-in')) return;
  if (k === '/'){ e.preventDefault(); const f = $('#bx-find') || $('#bx-name'); if (f){ f.focus(); f.select && f.select(); } return; }
  const it = bxItem(), steps = bxCurSteps(it);
  if (k === 'ArrowDown' || k === 'ArrowUp'){ e.preventDefault(); BX.box = Math.max(0, Math.min(steps.length - 1, BX.box + (k === 'ArrowDown' ? 1 : -1))); bxFocus(); return; }
  const i = t.classList.contains('bx-p') ? +t.dataset.i : BX.box, x = steps[i]; if (!x) return;
  // Shift+1, Shift+2…: a common mistake on this box (e.code, so it works whatever symbol the key types)
  const dg = /^Digit([1-9])$/.exec(e.code || '');
  if (e.shiftKey && dg && !e.ctrlKey && !e.metaKey && !e.altKey){ e.preventDefault(); if (bxReasons(it)[+dg[1] - 1]) bxWhy(i, +dg[1] - 1); return; }
  if (k === 'Enter' && e.shiftKey){ e.preventDefault(); BX.box = i; bxPrevBox(); return; }
  if (/^[fF]$/.test(k)){ e.preventDefault(); bxScore(i, x.pts); return; }
  if (/^[hH]$/.test(k)){ e.preventDefault(); bxScore(i, bxR2(x.pts / 2)); return; }
  if (k === 'Enter'){
    e.preventDefault(); const v = t.value.trim(), r = bxRec(BX.cur.st, it);
    if (t.classList.contains('bx-a')){ if (v !== '' || r.ans[+t.dataset.pi] != null){ bxAuto(+t.dataset.pi, v); BX.box = i; bxNextBox(); } else bxScore(i, r.s[i] != null ? r.s[i] : x.pts); return; }
    // Enter alone: nothing lost (full credit). A box already scored keeps its score.
    if (v === ''){ bxScore(i, x.pts); return; }
    const n = bxParse(v, x); if (!Number.isFinite(n)){ toast('Type the points as a number, or press Enter for all of them', 'error'); return; }
    if (n < -1e-9) toast(`That box is worth ${fmtNum(x.pts)}. It lost all ${fmtNum(x.pts)}.`, '');
    else if (n > x.pts + 1e-9) toast(`That box is worth ${fmtNum(x.pts)}. Gave ${fmtNum(x.pts)}.`, '');
    // the same number again keeps the mistakes picked for it
    if (r.s[i] != null && Math.abs(r.s[i] - n) < 1e-9){ BX.box = i; bxNextBox(); return; }
    bxScore(i, n);
  }
});
ACT['bx-open'] = () => bxOpen('paper');
ACT['bx-report'] = () => bxReportOpen();
ACT['bx-feedback'] = () => bxFeedbackPrint();
