/* ---------- Grade papers box by box ----------
   A full-screen grader for exams with work boxes. Find a student, type the code on the paper (P4-B),
   and score each box: F full, H half, or type the points and press Enter. Box scores, reasons for lost
   points and the student's typed answers are kept on the student's row (st.bx), and the question's
   total goes into st.over, so every other part of Grading (table, analysis, exports) uses it as is. */
function bxState(){ return BX; } // for tests
const BX = {open:false, mode:'paper', hide:false, groups:[], cur:null, num:1, box:0, qi:0, prev:null, ro:''};
const BX_REASONS0 = [
  {t:'Missing or wrong units', p:0.5}, {t:'Math or rounding slip', p:0.5}, {t:'Sign or direction error', p:0.5},
  {t:'Wrong equation', p:1}, {t:'Missing a force on the diagram', p:0.5}, {t:'Used mg for the normal force', p:1}];
const bxReasons = () => Array.isArray(S.meta.bxReasons) && S.meta.bxReasons.length ? S.meta.bxReasons : BX_REASONS0;
const bxR2 = x => Math.round(x * 100) / 100;
const bxTxt = h => String(h || '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&quot;/g, '"').trim();

// The boxes (rubric steps) a question is graded by: its work boxes with points, else its rubric, else one row per part
function bxSteps(it){
  let steps;
  if (it.boxRubric) steps = it.boxRubric.steps.map(x => ({html:x.html, pts:+x.pts || 0, pi:x.pi}));
  else if (it.rubric && it.rubric.length) steps = it.rubric.map(x => ({html:x.html, pts:x.pts === '' ? 0 : +x.pts, pi:-1}));
  else if (it.type === 'numerical' && it.parts && it.parts.length) steps = it.parts.map((p, i) => ({html:`(${esc(p.label)}) Answer`, pts:bxR2(partShare(it)[i]), pi:i, only:true}));
  else steps = [{html:'Whole question', pts:+it.points || 0, pi:-1}];
  const sum = steps.reduce((a, x) => a + x.pts, 0);
  if (sum > 0 && Math.abs(sum - it.points) > 1e-9) steps.forEach(x => { x.pts = bxR2(x.pts * it.points / sum); });
  if (!(sum > 0) && steps.length) steps.forEach(x => { x.pts = bxR2(it.points / steps.length); });
  steps.forEach(x => { x.label = bxTxt(x.html).replace(/^\([a-z]\)\s*/i, '');
    const p = x.pi >= 0 && it.parts ? it.parts[x.pi] : null;
    x.fin = !!(p && p.kind === 'calc' && isFinite(p.value) && (x.only || /final|answer/i.test(x.label))); });
  return steps;
}
// The kind of box, for the "where points were lost" report
function bxKind(label){
  const s = String(label || '').toLowerCase();
  if (/free.?body|fbd|diagram|force chart/.test(s)) return 'Free body diagram';
  if (/given/.test(s)) return 'Givens';
  if (/unknown|equation|formula/.test(s)) return 'Equation and setup';
  if (/substitut|solve|show work|^work|work$/.test(s)) return 'Substitution and math';
  if (/final|answer/.test(s)) return 'Final answer and units';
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
  BX.groups.forEach(g => g.rows.forEach(r => { const k = `${g.cfg.seed}|${r.v.letter}`, bk = S.grades[k]; if (!bk) return;
    bk.students.forEach((st, ri) => { if (String(st.name || '').trim() || bxHas(st)) out.push({g, v:r.v, code:r.code, bk, st, ri}); }); }));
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
function bxRec(st, num){ st.bx = isObj(st.bx) ? st.bx : {}; const r = st.bx[num] = isObj(st.bx[num]) ? st.bx[num] : {}; r.s = Array.isArray(r.s) ? r.s : []; r.why = isObj(r.why) ? r.why : {}; r.ans = isObj(r.ans) ? r.ans : {}; return r; }
// Put the box scores into the question's score that the rest of Grading reads
function bxCommit(st, it){
  const num = it.num, r = bxRec(st, num), steps = bxSteps(it);
  st.over = isObj(st.over) ? st.over : {}; st.steps = isObj(st.steps) ? st.steps : {}; st.resp = isObj(st.resp) ? st.resp : {};
  if (it.type === 'numerical' && it.parts) { const a = it.parts.map((p, i) => r.ans[i] != null ? String(r.ans[i]) : ''); if (a.some(x => x.trim())) st.resp[num] = a.join(';'); }
  if (!r.s.some(x => x != null)){ delete st.over[num]; delete st.steps[num]; }
  else { st.over[num] = Math.min(it.points, bxR2(r.s.reduce((a, x) => a + (+x || 0), 0))); st.steps[num] = steps.map((x, i) => r.s[i] != null && r.s[i] >= x.pts - 1e-9); }
  S.statsDirty = true; saveSoon();
}
function bxSet(st, it, i, pts, why){
  const r = bxRec(st, it.num), steps = bxSteps(it), max = steps[i] ? steps[i].pts : 0;
  if (pts == null || pts === '') r.s[i] = null; else r.s[i] = bxR2(Math.max(0, Math.min(max, +pts)));
  if (why !== undefined){ if (why && why.length) r.why[i] = why; else delete r.why[i]; }
  bxCommit(st, it);
}
const bxDone = (st, it) => { const r = st.bx && st.bx[it.num]; return !!r && bxSteps(it).every((x, i) => r.s && r.s[i] != null); };
const bxPaperDone = (v, st) => gradeItems(v).every(it => bxDone(st, it) || (adjOf(BX.cur ? BX.cur.g.cfg.seed : S.config.seed, it.id) || {}).mode === 'drop');

/* ----- Opening and closing ----- */
function bxOpen(mode){
  if (!S.gen.length){ toast('Set up an exam in the Test generator first', 'error'); return; }
  bxLoad(); BX.open = true; BX.mode = mode || S.ui.bxMode || 'paper'; BX.hide = !!S.ui.bxHide; BX.cur = null; BX.num = 1; BX.box = 0; BX.qi = 0;
  BX.ro = (bxRoster(S.config.period) || {}).id || '';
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
function bxRender(){
  const root = $('#bx-root'); if (!root || !BX.open) return;
  const papers = bxPapers(), idx = BX.cur ? papers.findIndex(x => x.st === BX.cur.st) : -1;
  const items = bxItems(), it = bxItem();
  const sc = BX.cur ? studentScore(BX.cur.v, BX.cur.st, BX.cur.g.cfg.seed) : null;
  const nameOpts = bxNames(S.rosters.find(r => r.id === BX.ro)).map(n => `<option value="${esc(n.name)}">`).join('');
  const qMax = Math.max(1, ...BX.groups.flatMap(g => g.rows.map(r => gradeItems(r.v).length)));
  const done = papers.filter(x => bxPaperDone(x.v, x.st)).length;
  let h = `<div class="bx" role="dialog" aria-modal="true" aria-labelledby="bx-title">
  <div class="bx-top">
    <h2 id="bx-title" class="bx-t">Grade papers</h2>
    <div class="seg bx-mode" role="group" aria-label="Grade by"><button data-bx="mode" data-v="paper" aria-pressed="${BX.mode === 'paper'}">By paper</button><button data-bx="mode" data-v="question" aria-pressed="${BX.mode === 'question'}">By question</button></div>
    <label class="tog bx-hide"><input type="checkbox" data-bx="hide"${BX.hide ? ' checked' : ''}>Hide names</label>
    <span class="bx-prog">${done} of ${papers.length} paper${papers.length === 1 ? '' : 's'} done</span>
    <span class="bx-sp"></span>
    <button class="btn sm" data-bx="report">Where points were lost</button>
    <button class="btn sm" data-bx="feedback">Print feedback pages</button>
    <button class="btn sm bx-x" data-bx="close" aria-label="Close the grader" title="Close (Esc)">✕</button>
  </div>
  <div class="bx-pick">`;
  if (BX.mode === 'paper'){
    h += `<label class="fld bx-f"><span class="fld-l">Student</span><input class="inp" id="bx-name" list="bx-names" autocomplete="off" placeholder="Type a name" value="${BX.cur && !BX.hide ? esc(BX.cur.st.name || '') : ''}"><datalist id="bx-names">${nameOpts}</datalist></label>
      <label class="fld bx-f bx-fc"><span class="fld-l">Code on the paper</span><input class="inp" id="bx-code" autocomplete="off" placeholder="${esc((BX.groups[0] && BX.groups[0].rows[0] || {}).code || 'A')}" value="${BX.cur ? esc(BX.cur.code) : ''}" style="text-transform:uppercase"></label>
      <button class="btn primary bx-go" data-bx="open">Open paper</button>`;
  } else {
    h += `<label class="fld bx-f"><span class="fld-l">Question</span><select class="inp" data-bx="q">${Array.from({length:qMax}, (_, i) => `<option value="${i + 1}"${BX.num === i + 1 ? ' selected' : ''}>Question ${i + 1}</option>`).join('')}</select></label>
      <div class="bx-nav"><button class="btn sm" data-bx="pprev"${idx <= 0 ? ' disabled' : ''}>← Previous paper</button><span class="bx-who">${idx >= 0 ? `${esc(bxNameOf(BX.cur.st, idx))} · ${esc(BX.cur.code)} · paper ${idx + 1} of ${papers.length}` : papers.length ? 'Pick a paper' : 'No papers yet'}</span><button class="btn sm" data-bx="pnext"${idx < 0 || idx >= papers.length - 1 ? ' disabled' : ''}>Next paper →</button></div>`;
  }
  h += `</div><div class="bx-body">`;
  if (!BX.cur){
    h += `<div class="bx-empty">${BX.mode === 'paper'
      ? `<p><b>Type the student’s name and the code at the bottom of their paper</b>, then press Enter.</p><p class="help">Then score each box: <kbd>F</kbd> full credit, <kbd>H</kbd> half, or type the points and press <kbd>Enter</kbd> (<kbd>0</kbd> <kbd>Enter</kbd> for none). For a final answer, type the student’s number instead and PhysGen checks it, using their own earlier answers if they carried a mistake forward.</p>`
      : `<p><b>No papers yet.</b> Grade by paper first, or add the class’s names in Grading, so there are papers to step through.</p>`}</div>`;
  } else {
    const st = BX.cur.st, nm = bxNameOf(st, Math.max(0, idx));
    h += `<nav class="bx-qs" aria-label="Questions">${items.map(q => { const r = sc.per[items.indexOf(q)], dn = bxDone(st, q);
      return `<button data-bx="num" data-n="${q.num}" aria-current="${q.num === it.num}" class="${dn ? 'is-done' : ''}"><span>${q.num}</span><small>${r.state === 'dropped' ? 'dropped' : `${fmtNum(r.pts)}/${fmtNum(q.points)}`}</small></button>`; }).join('')}
      <div class="bx-tot"><span>${esc(nm)}</span><b>${fmtNum(sc.pts)} / ${fmtNum(sc.total)}</b><small>${esc(BX.cur.code)}</small></div></nav>`;
    h += bxQuestionHTML(st, it);
  }
  h += `</div><div class="bx-keys" aria-hidden="true"><span><kbd>F</kbd> full</span><span><kbd>H</kbd> half</span><span>points <kbd>Enter</kbd></span><span><kbd>↑</kbd><kbd>↓</kbd> boxes</span><span><kbd>PgUp</kbd><kbd>PgDn</kbd> questions</span><span><kbd>Esc</kbd> close</span></div></div>`;
  BX.drawing = true; try { root.innerHTML = h; } finally { BX.drawing = false; }
  const cur = $('#bx-root .bx-cur'); if (cur && cur.scrollIntoView) cur.scrollIntoView({block:'nearest'});
}
function bxQuestionHTML(st, it){
  const steps = bxSteps(it), r = bxRec(st, it.num), a = adjOf(BX.cur.g.cfg.seed, it.id);
  const groups = []; steps.forEach((x, i) => { const k = x.pi; let gp = groups.find(g => g.pi === k); if (!gp){ gp = {pi:k, rows:[]}; groups.push(gp); } gp.rows.push(i); });
  groups.sort((x, y) => (x.pi < 0 ? 999 : x.pi) - (y.pi < 0 ? 999 : y.pi));
  const got = bxR2(steps.reduce((s, x, i) => s + (+r.s[i] || 0), 0));
  let h = `<article class="bx-q"><header class="bx-qh"><h3>Question ${it.num} <span>${esc(it.title || '')}</span></h3><b>${fmtNum(got)} / ${fmtNum(it.points)}</b></header>`;
  if (a && a.mode) h += `<p class="bx-adj">${esc(ADJ_LABEL[a.mode] || '')} for this question.</p>`;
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
      const x = steps[i], s = r.s[i], why = r.why[i] || [], cur = i === BX.box;
      h += `<div class="bx-box${cur ? ' bx-cur' : ''}${s != null ? (s >= x.pts - 1e-9 ? ' is-full' : s > 0 ? ' is-part' : ' is-zero') : ''}" data-i="${i}">
        <div class="bx-bl"><span>${esc(x.label)}</span><small>${fmtNum(x.pts)} pt${x.pts === 1 ? '' : 's'}</small></div>
        <div class="bx-bb"><button data-bx="full" data-i="${i}" aria-pressed="${s != null && s >= x.pts - 1e-9}">Full</button><button data-bx="half" data-i="${i}" aria-pressed="${s != null && Math.abs(s - x.pts / 2) < 1e-9 && x.pts > 0}">Half</button><button data-bx="zero" data-i="${i}" aria-pressed="${s === 0}">0</button>
          <input class="inp bx-in bx-p" data-i="${i}" inputmode="decimal" autocomplete="off" value="${s != null ? esc(fmtNum(s)) : ''}" placeholder="–" aria-label="Points for ${esc(x.label)}, out of ${fmtNum(x.pts)}"></div>
        <div class="bx-why">${bxReasons().map((R, k) => `<button data-bx="why" data-i="${i}" data-k="${k}" aria-pressed="${why.includes(R.t)}">${esc(R.t)} <small>−${fmtNum(R.p)}</small></button>`).join('')}<button class="bx-edit" data-bx="reasons">Edit…</button></div>
      </div>`;
    });
    h += `</section>`;
  });
  return h + `<footer class="bx-qf"><button class="btn" data-bx="qprev"${it.num <= 1 ? ' disabled' : ''}>← Question ${it.num - 1 || ''}</button><span class="bx-sp"></span>${BX.mode === 'paper'
    ? `<button class="btn primary" data-bx="qnext">${it.num < bxItems().length ? `Question ${it.num + 1} →` : 'Done: next paper'}</button>`
    : `<button class="btn primary" data-bx="pnext">Next paper →</button>`}</footer></article>`;
}

/* ----- Moving around ----- */
function bxFocus(){
  const box = $(`#bx-root .bx-box[data-i="${BX.box}"]`); if (!box) return;
  $$('#bx-root .bx-box').forEach(b => b.classList.toggle('bx-cur', b === box));
  const it = bxItem(), x = bxSteps(it)[BX.box];
  const a = x && x.fin ? $(`#bx-root .bx-a[data-pi="${x.pi}"]`) : null, f = a || $('.bx-p', box);
  if (f){ f.focus(); if (f.select) f.select(); }
  if (box.scrollIntoView) box.scrollIntoView({block:'nearest'});
}
function bxNextBox(){
  const it = bxItem(), n = bxSteps(it).length;
  if (BX.box < n - 1){ BX.box++; bxRender(); bxFocus(); return; }
  if (BX.mode === 'question') return bxNextPaper();
  bxNextQ();
}
function bxNextQ(){
  const items = bxItems(), i = items.findIndex(q => q.num === BX.num);
  if (i < items.length - 1){ BX.num = items[i + 1].num; BX.box = 0; bxRender(); bxFocus(); return; }
  // the last box of the paper
  const st = BX.cur.st, sc = studentScore(BX.cur.v, st, BX.cur.g.cfg.seed);
  toast(`${String(st.name || '').trim() || 'Paper'}: ${fmtNum(sc.pts)} / ${fmtNum(sc.total)}${bxPaperDone(BX.cur.v, st) ? '' : '. Some boxes have no score yet.'}`, 'success');
  BX.cur = null; BX.num = 1; BX.box = 0; bxRender(); const nm = $('#bx-name'); if (nm) nm.focus();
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
// Paper mode: find (or add) the student in the gradebook for the code on their paper
function bxOpenPaper(){
  const nm = String(($('#bx-name') || {}).value || '').trim(), code = String(($('#bx-code') || {}).value || '').trim();
  if (!nm){ toast('Type the student’s name', 'error'); $('#bx-name').focus(); return; }
  let hit = bxFindCode(code);
  if (!hit && code){
    const m = code.toUpperCase().match(/^([A-Z0-9]+)\s*-?\s*([A-F])$/), P = m && typeof perList === 'function' && perList().find(x => perSlug(x.p) === m[1]);
    if (P && P.p !== S.config.period){ setPeriod(P.p); bxLoad(); hit = bxFindCode(code); }
  }
  if (!hit){ toast(code ? `No paper has the code ${code.toUpperCase()}. Check the bottom of the page.` : 'Type the code from the bottom of the paper, like P4-B', 'error'); $('#bx-code').focus(); return; }
  // the period on the paper picks the class: names match its roster, and the grades are filed under it
  const per = hit.g.cfg.period, ro = bxRoster(per); if (per){ BX.ro = ro ? ro.id : ''; S.ui.groster = ro ? ro.id : ''; } // a period with no class leaves Grading on Choose a class, not the last period's class
  const key = nm.toLowerCase(), info = bxNames(ro).find(n => n.name.toLowerCase() === key) || bxNames().find(n => n.name.toLowerCase() === key) || {name:nm, cls:'', sid:''};
  if (ro && !info.cls) info.cls = ro.name;
  const bk = bxBook(hit.g, hit.r.v);
  let st = bk.students.find(x => String(x.name || '').trim().toLowerCase() === key);
  if (!st){
    // the student was filed under another code: move them over if nothing is scored there yet
    const other = bxPapers().find(x => String(x.st.name || '').trim().toLowerCase() === key && x.bk !== bk);
    if (other && !bxHas(other.st) && !Object.values(other.st.resp || {}).some(v => String(v).trim()) && !Object.keys(other.st.over || {}).length){ other.bk.students.splice(other.bk.students.indexOf(other.st), 1); }
    else if (other) toast(`${info.name} also has a paper under ${other.code}. Grading the ${hit.r.code} paper.`, '');
    st = {name:info.name, className:info.cls || '', sid:info.sid || '', resp:{}, over:{}, steps:{}}; bk.students.push(st); saveSoon();
  } else if (ro && !st.className){ st.className = ro.name; if (!st.sid) st.sid = (ro.ids || {})[key] || ''; saveSoon(); }
  BX.cur = {g:hit.g, v:hit.r.v, code:hit.r.code, st}; BX.num = (gradeItems(hit.r.v).find(it => !bxDone(st, it)) || gradeItems(hit.r.v)[0]).num;
  BX.box = Math.max(0, bxSteps(bxItem()).findIndex((x, i) => !(st.bx && st.bx[BX.num] && st.bx[BX.num].s[i] != null)));
  bxRender(); bxFocus();
}

/* ----- Scoring actions ----- */
function bxScore(i, pts, keepBox){
  const it = bxItem(); if (!BX.cur || !it) return;
  bxSet(BX.cur.st, it, i, pts, pts == null ? [] : undefined);
  if (!keepBox){ BX.box = i; bxNextBox(); } else { bxRender(); bxFocus(); }
}
function bxAuto(pi, val){
  const it = bxItem(), r = bxRec(BX.cur.st, it.num), steps = bxSteps(it);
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
  const it = bxItem(), st = BX.cur.st, r = bxRec(st, it.num), x = bxSteps(it)[i], R = bxReasons()[k]; if (!x || !R) return;
  const why = (r.why[i] || []).slice(), at = why.indexOf(R.t), base = r.s[i] != null ? +r.s[i] : x.pts;
  if (at >= 0){ why.splice(at, 1); bxSet(st, it, i, Math.min(x.pts, base + R.p), why); }
  else { why.push(R.t); bxSet(st, it, i, Math.max(0, base - R.p), why); }
  BX.box = i; bxRender(); bxFocus();
}
async function bxEditReasons(){
  const cur = bxReasons().map(R => `${R.t} | ${R.p}`).join('\n');
  const r = await modal({title:'Reasons for losing points', body:`<p class="help">One per line: the reason, a bar, and the points it takes off. Tapping a reason on a box takes the points off and remembers why, for the report and the students’ feedback pages.</p><textarea class="inp mono" id="bxr" rows="9" style="width:100%">${esc(cur)}</textarea>`,
    actions:[{label:'Cancel', value:null}, {label:'Use the starting list', value:'reset'}, {label:'Save', kind:'primary', run:root => $('#bxr', root).value}]});
  if (r == null) return;
  if (r === 'reset') delete S.meta.bxReasons;
  else { const L = String(r).split('\n').map(l => { const m = l.split('|'); const t = m[0].trim(), p = parseFloat(m[1]); return t ? {t, p:isFinite(p) && p > 0 ? p : 0.5} : null; }).filter(Boolean).slice(0, 12); S.meta.bxReasons = L; }
  saveSoon(); bxRender(); bxFocus();
}

/* ----- Report: where points were lost, by kind of box ----- */
function bxReport(by){
  const rows = new Map(), why = new Map(); let n = 0;
  const lessonOf = it => { const q = S.bank.find(x => x.id === it.id) || it; return qLesson(q) ? `${q.topic || 'General'} · ${qLesson(q)}` : `${q.topic || 'General'} · No lesson`; };
  bxPapers().forEach(x => { if (!bxHas(x.st)) return; n++;
    gradeItems(x.v).forEach(it => { const r = x.st.bx && x.st.bx[it.num]; if (!r) return;
      bxSteps(it).forEach((s, i) => { if (r.s[i] == null) return; const k = by === 'lesson' ? lessonOf(it) : bxKind(s.label), o = rows.get(k) || {k, pos:0, got:0, qs:new Set()};
        o.pos += s.pts; o.got += +r.s[i] || 0; o.qs.add(it.num); rows.set(k, o);
        (r.why[i] || []).forEach(t => why.set(t, (why.get(t) || 0) + 1)); }); }); });
  const L = [...rows.values()].map(o => Object.assign(o, {lost:o.pos - o.got, pct:o.pos ? o.got / o.pos : 1})).sort((a, b) => a.pct - b.pct);
  const W = [...why.entries()].sort((a, b) => b[1] - a[1]);
  return {n, rows:L, why:W};
}
function bxReportHTML(by){
  const R = bxReport(by); if (!R.n) return `<p class="m-0">No papers have box scores yet. Grade a few with Grade papers, then check here.</p>`;
  const scope = BX.groups.map(g => g.label).filter(Boolean).join(', ');
  return `<p class="help m-0 mb-2">${R.n} paper${R.n === 1 ? '' : 's'}${scope ? ` from ${esc(scope)}` : ''}. Lowest first: these are the ${by === 'lesson' ? 'lessons' : 'skills'} to reteach.</p>
    <div class="seg mb-2" role="group" aria-label="Group by">${[['', 'By kind of box'], ['lesson', 'By lesson']].map(([v, l]) => `<button type="button" data-bxby="${v}" aria-pressed="${(by || '') === v}">${l}</button>`).join('')}</div>
    <table class="bx-rt"><thead><tr><th>${by === 'lesson' ? 'Lesson' : 'Kind of box'}</th><th>Earned</th><th>Points lost</th><th>Questions</th></tr></thead><tbody>${R.rows.map(o => `<tr><td>${esc(o.k)}</td><td><span class="bx-bar"><i style="width:${Math.round(o.pct * 100)}%"></i></span> ${Math.round(o.pct * 100)}%</td><td>${fmtNum(bxR2(o.lost))} of ${fmtNum(bxR2(o.pos))}</td><td>${[...o.qs].sort((a, b) => a - b).join(', ')}</td></tr>`).join('')}</tbody></table>
    ${R.why.length ? `<h4 class="bx-rh">Most common reasons</h4><ol class="bx-rw">${R.why.slice(0, 8).map(([t, c]) => `<li>${esc(t)} <b>${c}</b></li>`).join('')}</ol>` : ''}`;
}
function bxReportOpen(){ if (!BX.groups.length) bxLoad(); modal({title:'Where points were lost', wide:true, body:`<div id="bx-rep">${bxReportHTML(S.ui.bxBy || '')}</div>`,
  onOpen:root => root.addEventListener('click', e => { const b = e.target.closest('[data-bxby]'); if (!b) return; S.ui.bxBy = b.dataset.bxby; saveSoon(); $('#bx-rep', root).innerHTML = bxReportHTML(S.ui.bxBy); }), actions:[{label:'Close', kind:'primary', value:true}]}).then(() => { if (BX.open) bxFocus(); }); }

/* ----- Feedback pages: one per student, every box with what they earned and why ----- */
function bxFeedbackHTML(x){
  const v = x.v, cfg = x.g.cfg, st = x.st, sc = studentScore(v, st, cfg.seed), items = gradeItems(v);
  let h = paperOpen(cfg, 'exam bx-fb', v) + `<header class="xh xh-lines"><div class="xh-row"><div><h1>Exam feedback</h1><p class="xh-meta">${esc(cfg.title || 'Physics Exam')} · ${esc(x.code)}</p></div><span class="ver-badge">${esc(st.name || 'Student')}</span></div>
    <div class="fields"><span class="f"><span class="fl">Score</span><span>${fmtNum(sc.pts)} / ${fmtNum(sc.total)}</span></span><span class="f"><span class="fl">Percent</span><span>${sc.total ? Math.round(sc.pts / sc.total * 100) : 0}%</span></span></div></header>`;
  items.forEach((it, j) => { const per = sc.per[j], r = st.bx && st.bx[it.num], steps = bxSteps(it);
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
document.addEventListener('click', e => {
  if (!BX.open) return; const b = e.target.closest('#bx-root [data-bx]'); if (!b || b.disabled) return;
  const a = b.dataset.bx, i = +b.dataset.i, it = bxItem(), x = it && BX.cur ? bxSteps(it)[i] : null;
  if (a === 'close') return bxClose();
  if (a === 'mode'){ BX.mode = S.ui.bxMode = b.dataset.v; saveSoon(); if (BX.mode === 'question' && !BX.cur){ const L = bxPapers(); if (L.length) bxGo(L[0]); } bxRender(); if (BX.mode === 'paper' && !BX.cur) $('#bx-name').focus(); else bxFocus(); return; }
  if (a === 'open') return bxOpenPaper();
  if (a === 'report') return bxReportOpen();
  if (a === 'feedback') return bxFeedbackPrint();
  if (a === 'reasons') return bxEditReasons();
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
// Typing the code on the paper: the name list becomes that period's class
document.addEventListener('input', e => {
  if (!BX.open || e.target.id !== 'bx-code') return;
  const per = bxCodePer(e.target.value); if (!per) return;
  const ro = bxRoster(per), id = ro ? ro.id : ''; if (id === BX.ro) return; BX.ro = id;
  const dl = $('#bx-names'); if (dl) dl.innerHTML = bxNames(ro).map(n => `<option value="${esc(n.name)}">`).join('');
});
document.addEventListener('change', e => {
  if (!BX.open) return; const t = e.target;
  if (t.matches('#bx-root [data-bx="hide"]')){ BX.hide = S.ui.bxHide = t.checked; saveSoon(); bxRender(); bxFocus(); return; }
  if (t.matches('#bx-root [data-bx="q"]')){ BX.num = +t.value; BX.box = 0; if (!BX.cur){ const L = bxPapers(); if (L.length) bxGo(L[0]); } bxRender(); bxFocus(); return; }
  // a box left by a click or Tab keeps what was typed; a box that goes away while drawing is saved without drawing again
  if (!BX.cur) return;
  if (t.matches('#bx-root .bx-a')){ bxAuto(+t.dataset.pi, t.value); if (!BX.drawing) setTimeout(() => { if (BX.open) { const f = document.activeElement; bxRender(); if (f && f.dataset && f.dataset.i) { const g = $(`#bx-root .bx-in[data-i="${f.dataset.i}"]`); if (g) g.focus(); } } }, 0); return; }
  if (t.matches('#bx-root .bx-p')){ const v = t.value.trim(), n = parseNum(v); if (v !== '' && !isFinite(n)) return; bxSet(BX.cur.st, bxItem(), +t.dataset.i, v === '' ? null : n); if (!BX.drawing) setTimeout(() => { if (BX.open) bxRender(); }, 0); return; }
});
document.addEventListener('toggle', e => { if (BX.open && e.target.matches && e.target.matches('#bx-root .bx-stem')) S.ui.bxStem = e.target.open; }, true);
document.addEventListener('focusin', e => { if (!BX.open) return; const box = e.target.closest && e.target.closest('#bx-root .bx-box'); if (box && +box.dataset.i !== BX.box){ BX.box = +box.dataset.i; $$('#bx-root .bx-box').forEach(b => b.classList.toggle('bx-cur', b === box)); } });
document.addEventListener('keydown', e => {
  if (!BX.open || $('#modal-root .mback')) return;
  const t = e.target, k = e.key;
  if (k === 'Escape'){ e.preventDefault(); bxClose(); return; }
  if ((t.id === 'bx-name' || t.id === 'bx-code') && k === 'Enter'){ e.preventDefault(); if (t.id === 'bx-name' && !$('#bx-code').value.trim()) $('#bx-code').focus(); else bxOpenPaper(); return; }
  if (!BX.cur) return;
  if (k === 'PageDown' || (e.altKey && k === 'ArrowRight')){ e.preventDefault(); if (BX.mode === 'question') bxNextPaper(1); else bxNextQ(); return; }
  if (k === 'PageUp' || (e.altKey && k === 'ArrowLeft')){ e.preventDefault(); if (BX.mode === 'question') bxNextPaper(-1); else bxPrevQ(); return; }
  if (!t.matches || !t.matches('#bx-root .bx-in')) return;
  const it = bxItem(), steps = bxSteps(it);
  if (k === 'ArrowDown' || k === 'ArrowUp'){ e.preventDefault(); BX.box = Math.max(0, Math.min(steps.length - 1, BX.box + (k === 'ArrowDown' ? 1 : -1))); bxFocus(); return; }
  const i = t.classList.contains('bx-p') ? +t.dataset.i : BX.box, x = steps[i]; if (!x) return;
  if (/^[fF]$/.test(k)){ e.preventDefault(); bxScore(i, x.pts); return; }
  if (/^[hH]$/.test(k)){ e.preventDefault(); bxScore(i, bxR2(x.pts / 2)); return; }
  if (k === 'Enter'){
    e.preventDefault(); const v = t.value.trim();
    if (t.classList.contains('bx-a')){ if (v !== '' || bxRec(BX.cur.st, it.num).ans[+t.dataset.pi] != null) bxAuto(+t.dataset.pi, v); BX.box = i; bxNextBox(); return; }
    if (v === ''){ BX.box = i; bxNextBox(); return; }
    const n = parseNum(v); if (!isFinite(n)){ toast('Type the points as a number, or F for full and H for half', 'error'); return; }
    if (n > x.pts + 1e-9) toast(`That box is worth ${fmtNum(x.pts)}. Gave ${fmtNum(x.pts)}.`, '');
    bxScore(i, n);
  }
});
ACT['bx-open'] = () => bxOpen('paper');
ACT['bx-report'] = () => bxReportOpen();
ACT['bx-feedback'] = () => bxFeedbackPrint();
