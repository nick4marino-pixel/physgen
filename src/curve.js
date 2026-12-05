/* ---------- Curve scores: raise a test's percents after a hard test. Raw scores are never changed. ----------
   S.curves[period seed] = {gid, kind, val, cap, pers, k, basis, at}. Every period curved together shares one gid.
   The resolved number k is frozen when the curve is applied, so a late make-up paper doesn't shift everyone's grade.
   Kinds: addPts (add points), addPct (add percent), top (top score or a chosen % = 100%), sqrt (10 × √percent),
   avg (raise the average to a target), max (score out of fewer points). A curve never lowers a score. */
const CV_KINDS = ['addPts', 'addPct', 'top', 'sqrt', 'avg', 'max'];
const cvR1 = x => Math.round(x * 10) / 10, cvR2 = x => Math.round(x * 100) / 100;
const cvPctTxt = x => fmtNum(cvR1(x)) + '%';
const cvGraded = st => !!st && (Object.values(st.resp || {}).some(x => String(x).trim()) || Object.keys(st.over || {}).length > 0);
function curveOf(seed){ const c = S.curves && S.curves[seed]; return isObj(c) && CV_KINDS.includes(c.kind) ? c : null; }
// One percent after the curve. p: raw percent (0–100) after scoring fixes; raw: {pts, total}
function curvePct(p, c, raw){
  if (!c) return p;
  const k = +c.k || 0, val = +c.val || 0; let out = p;
  if (c.kind === 'addPts') out = raw && raw.total ? (raw.pts + val) / raw.total * 100 : p;
  else if (c.kind === 'addPct' || c.kind === 'avg') out = p + k;
  else if (c.kind === 'top') out = p * (k > 0 ? k : 1);
  else if (c.kind === 'sqrt') out = 10 * Math.sqrt(Math.max(0, p));
  else if (c.kind === 'max') out = raw && val > 0 ? raw.pts / val * 100 : p;
  out = Math.max(p, out);
  if (c.cap !== false && p <= 100) out = Math.min(100, out);
  return out;
}
// A student's raw score plus the curved one: {pts, total, per, pct, cpct, cpts, cout, curve}
function curvedScore(v, st, seed){
  const sd = seed || S.config.seed, sc = studentScore(v, st, sd), c = curveOf(sd), pct = sc.total ? sc.pts / sc.total * 100 : 0;
  if (!c) return Object.assign(sc, {pct, cpct:pct, cpts:sc.pts, cout:sc.total, curve:null});
  const cpct = curvePct(pct, c, sc), cout = c.kind === 'max' && +c.val > 0 && +c.val < sc.total ? +c.val : sc.total; // a question dropped later can leave the total under the new out-of
  return Object.assign(sc, {pct, cpct, cpts:cvR2(cpct / 100 * cout), cout, curve:c});
}
function curveLabel(c){
  if (!c) return '';
  const v = +c.val, cap = c.cap === false ? ' · no cap' : '';
  const t = c.kind === 'addPts' ? `+${fmtNum(v)} pt${v === 1 ? '' : 's'}` : c.kind === 'addPct' ? `+${fmtNum(v)}%`
    : c.kind === 'top' ? (v > 0 ? `${fmtNum(v)}% = 100%` : 'Top score = 100%') : c.kind === 'sqrt' ? 'Square root (10√%)'
    : c.kind === 'avg' ? `Average to ${fmtNum(v)}% (+${fmtNum(cvR1(+c.k || 0))}%)` : c.kind === 'max' ? `Out of ${fmtNum(v)}` : '';
  return t + cap;
}
// Graded papers in the chosen periods: [{g, v, st, sc, pct}]. Without periods, the one group.
function curvePool(G, pers){
  const per = G.length > 1 || (G[0] && G[0].label), use = per ? G.filter(g => (pers || []).includes(g.label)) : G, out = [];
  use.forEach(g => g.rows.forEach(r => { const bk = S.grades[`${g.cfg.seed}|${r.v.letter}`]; if (!bk) return;
    bk.students.forEach(st => { if (!cvGraded(st)) return; const sc = studentScore(r.v, st, g.cfg.seed); out.push({g, v:r.v, st, sc, pct:sc.total ? sc.pts / sc.total * 100 : 0}); }); }));
  return out;
}
const cvMean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
const cvStats = ps => ({n:ps.length, avg:cvR2(cvMean(ps)), hi:ps.length ? cvR2(Math.max(...ps)) : 0, lo:ps.length ? cvR2(Math.min(...ps)) : 0});
// Does the frozen number depend on the scores (average target, or the top score)?
const cvDep = c => !!c && (c.kind === 'avg' || (c.kind === 'top' && !(+c.val > 0)));
// Have the raw scores moved since the curve was applied? a, b: cvStats
const cvMoved = (a, b) => !!a && !!b && (a.n !== b.n || Math.abs(a.avg - b.avg) > 0.005 || Math.abs(a.hi - b.hi) > 0.005);
// This period's graded percents right now (cheap: only the loaded versions)
function cvHereStats(){ const ps = []; (S.gen || []).forEach(v => { const bk = S.grades[`${S.config.seed}|${v.letter}`]; if (bk) bk.students.forEach(st => { if (cvGraded(st)){ const sc = studentScore(v, st); ps.push(sc.total ? sc.pts / sc.total * 100 : 0); } }); }); return cvStats(ps); }
// The curve in this period was based on scores that have changed since (average or top-score curves only)
function curveStaleHere(){ const c = curveOf(S.config.seed); return cvDep(c) && c.basis && c.basis.by && c.basis.by[S.config.seed] ? cvMoved(c.basis.by[S.config.seed], cvHereStats()) : false; }
const cvAdd = (p, d, cap) => cap && p <= 100 ? Math.min(100, p + d) : p + d;
// The smallest d ≥ 0 that brings the mean of the curved percents to the target (bisection on 0–100)
function curveAvgK(ps, target, cap){
  if (!ps.length || cvMean(ps) >= target) return 0;
  const f = d => cvMean(ps.map(p => cvAdd(p, d, cap)));
  if (f(100) < target) return 100;
  let lo = 0, hi = 100;
  for (let i = 0; i < 60; i++){ const m = (lo + hi) / 2; if (f(m) >= target) hi = m; else lo = m; }
  return Math.round(hi * 1e6) / 1e6;
}
// What's wrong with the settings, or ''
function curveCheck(c, pool){
  const v = +c.val, tot = pool.length ? Math.min(...pool.map(x => x.sc.total)) : 0;
  if (!CV_KINDS.includes(c.kind)) return 'Choose a kind of curve.';
  if (['addPts', 'addPct', 'avg', 'max'].includes(c.kind) && !(String(c.val).trim() !== '' && v > 0)) return 'Type a number greater than 0.';
  if (c.kind === 'top' && String(c.val ?? '').trim() !== '' && !(v > 0 && v <= 100)) return 'The score that becomes 100% must be between 0 and 100.';
  if ((c.kind === 'avg' || c.kind === 'addPct') && v > 100) return 'Use 100 or less.';
  if (c.kind === 'max' && tot && v > tot) return `Must be ${fmtNum(tot)} or less: the test is out of ${fmtNum(tot)}.`;
  if (!pool.length) return 'No graded papers in the chosen periods yet.';
  return '';
}
// Fill in k (the number the curve uses) and basis (the raw numbers it came from)
function curveResolve(c, pool){
  const ps = pool.map(x => x.pct), v = +c.val || 0;
  c.basis = Object.assign(cvStats(ps), {at:new Date().toISOString(), by:{}});
  const bySeed = {}; pool.forEach(x => (bySeed[x.g.cfg.seed] = bySeed[x.g.cfg.seed] || []).push(x.pct));
  Object.keys(bySeed).forEach(sd => { c.basis.by[sd] = cvStats(bySeed[sd]); });
  if (c.kind === 'top'){ const ref = v > 0 ? v : Math.max(0, ...ps); c.k = ref > 0 ? 100 / ref : 1; }
  else if (c.kind === 'avg') c.k = curveAvgK(ps, v, c.cap !== false);
  else if (c.kind === 'sqrt') c.k = 0;
  else c.k = v;
  return c;
}
const cvIsPer = G => G.length > 1 || !!(G[0] && G[0].label);
// The periods (labels in G) that share curve c right now
const cvPeers = (c, G) => c ? G.filter(g => { const x = curveOf(g.cfg.seed); return x && x.gid === c.gid; }).map(g => g.label) : [];
// Each curve record lists the periods that really share it (a later curve can take a period away from a group)
function cvFixPers(G){ if (!cvIsPer(G)) return; G.forEach(g => { const x = curveOf(g.cfg.seed); if (x) x.pers = cvPeers(x, G); }); }
// Only the ticked periods change: each gets the new curve, replacing what it had. Other periods keep theirs.
function curveApply(c, G){
  const gid = 'cv_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), use = cvIsPer(G) ? G.filter(g => c.pers.includes(g.label)) : G;
  use.forEach(g => { S.curves[g.cfg.seed] = Object.assign(clone(c), {gid, at:new Date().toISOString()}); });
  cvFixPers(G);
  S.statsDirty = true; saveSoon(); rerender();
  return use;
}
// What else Apply does: ticked periods whose different curve is replaced, and unticked periods of the open curve that keep it
function cvSideEffects(pers, G, cur){
  if (!cvIsPer(G)) return {replaced:[], kept:[]};
  const replaced = G.filter(g => pers.includes(g.label) && curveOf(g.cfg.seed) && !(cur && curveOf(g.cfg.seed).gid === cur.gid)).map(g => ({p:g.label, c:curveOf(g.cfg.seed)}));
  const kept = cur ? G.filter(g => !pers.includes(g.label) && curveOf(g.cfg.seed) && curveOf(g.cfg.seed).gid === cur.gid).map(g => g.label) : [];
  return {replaced, kept};
}
const cvAnd = p => p.length > 1 ? p.slice(0, -1).join(', ') + ' and ' + p[p.length - 1] : p[0] || '';
function cvSideHTML(fx, cur){
  let h = '';
  if (fx.replaced.length) h += `<p class="warn-box m-0">Apply replaces the curve already on ${esc(fx.replaced.map(x => `${perTab(x.p)} (${curveLabel(x.c)})`).join(', '))}.</p>`;
  if (fx.kept.length) h += `<p class="help m-0">${esc(cvAnd(fx.kept.map(perTab)))} ${fx.kept.length === 1 ? 'is' : 'are'} not ticked and keep${fx.kept.length === 1 ? 's' : ''} ${esc(curveLabel(cur))}. To make ${fx.kept.length === 1 ? 'it' : 'them'} raw, open the curve there and press Remove curve.</p>`;
  return h;
}
function curveRemove(gid, quiet){
  const keep = {}; Object.keys(S.curves || {}).forEach(k => { if (!(S.curves[k] && S.curves[k].gid === gid)) keep[k] = S.curves[k]; });
  S.curves = keep;
  if (!quiet){ S.statsDirty = true; saveSoon(); rerender(); }
  return keep;
}
// "On: Square root, P1 and P2"
function curveChip(c){
  if (!c) return '';
  const and = cvAnd((c.pers || []).map(perTab));
  return `On: ${curveLabel(c)}${and ? ', ' + and : ''}`;
}

/* ----- The dialog ----- */
const CV = {draft:null};
function cvCourse(G){
  const P = S.config.period && typeof perFind === 'function' ? perFind(S.config.period) : null;
  return P && COURSES[P.k] ? COURSES[P.k].name : '';
}
function cvRead(root){
  const kind = ($('[name=cv-kind]:checked', root) || {}).value || 'addPts';
  const inp = $(`[data-cv-val="${kind}"]`, root);
  return {kind, val:inp ? inp.value.trim() : '', cap:$('#cv-cap', root).checked, pers:$$('.cv-per', root).filter(x => x.checked).map(x => x.value),
    vals:Object.fromEntries($$('[data-cv-val]', root).map(x => [x.dataset.cvVal, x.value]))};
}
function cvPreviewHTML(c, G, cur0){
  const pool = curvePool(G, c.pers), err = curveCheck(c, pool);
  if (err) return {html:`<p class="warn-box m-0">${esc(err)}</p>`, ok:false};
  const side = cvSideHTML(cvSideEffects(c.pers, G, cur0), cur0);
  const cc = curveResolve(Object.assign({}, c), pool);
  const rows = pool.map(x => { const cp = curvePct(x.pct, cc, x.sc), un = curvePct(x.pct, Object.assign({}, cc, {cap:false}), x.sc);
    return Object.assign({}, x, {cp, capped:cc.cap !== false && x.pct <= 100 && un > 100 + 1e-9, over:cp > 100 + 1e-9}); })
    .sort((a, b) => String(a.st.name || '').localeCompare(String(b.st.name || '')) || String(a.g.label).localeCompare(String(b.g.label)));
  const raw = rows.map(r => r.pct), cur = rows.map(r => r.cp), per = cvIsPer(G);
  const st = (l, a, b) => `<div><div class="help">${l}</div><b>${cvPctTxt(a)}</b> → <b class="crv-up">${cvPctTxt(b)}</b></div>`;
  let note = '';
  if (cc.kind === 'avg' && !(cc.k > 0)) note = `<p class="help m-0">Average is already ${cvPctTxt(cvMean(raw))}. Nothing changes.</p>`;
  if (cc.kind === 'top') note = `<p class="help m-0">${+cc.val > 0 ? `${fmtNum(+cc.val)}%` : `The top score, ${cvPctTxt(Math.max(...raw))},`} becomes 100%. Each percent is multiplied by ${fmtNum(cvR2(cc.k))}.</p>`;
  if (cc.kind === 'avg' && cc.k > 0) note = `<p class="help m-0">Adds ${cvPctTxt(cc.k)} to every score.</p>`;
  const nOver = rows.filter(r => r.over).length;
  if (nOver) note += `<p class="warn-box m-0">${nOver} student${nOver === 1 ? '' : 's'} would go over 100%.</p>`;
  const html = `${side}<div class="crv-stats"><div><div class="help">Papers</div><b>${rows.length}</b></div>${st('Average', cvMean(raw), cvMean(cur))}${st('High', Math.max(...raw), Math.max(...cur))}${st('Low', Math.min(...raw), Math.min(...cur))}</div>${note}
    <div class="crv-tbl" tabindex="0" role="region" aria-label="Preview of curved scores"><table class="bx-rt"><thead><tr><th>Student</th>${per ? '<th>Period</th>' : ''}<th>Version</th><th>Raw</th><th>Curved</th></tr></thead><tbody>${rows.map(r => `<tr${r.over ? ' class="crv-over"' : ''}><td>${esc(r.st.name || 'Student')}</td>${per ? `<td>${esc(perTab(r.g.label))}</td>` : ''}<td>${esc(r.v.letter)}</td><td>${fmtNum(r.sc.pts)} / ${fmtNum(r.sc.total)} (${cvPctTxt(r.pct)})</td><td><b>${cvPctTxt(r.cp)}</b>${r.capped ? ' <span class="chip">capped</span>' : ''}${r.over ? ' <span class="chip crv-hot">over 100</span>' : ''}</td></tr>`).join('')}</tbody></table></div>`;
  return {html, ok:true};
}
async function curveDialog(){
  const v = gradeVer(); if (!v || !v.count){ toast('Set up a test to grade first', 'error'); return; }
  while (true){
    const G = mkGroups(), per = cvIsPer(G), labels = G.map(g => g.label), cur = curveOf(S.config.seed), course = cvCourse(G);
    const tot = gTotal(v), d0 = CV.draft || {};
    const vals = Object.assign({addPts:'5', addPct:'5', top:'', avg:'80', max:''}, cur ? {[cur.kind]:cur.kind === 'sqrt' ? '' : String(cur.val ?? '')} : {}, d0.vals || {});
    const kind = d0.kind || (cur ? cur.kind : 'addPts'), cap = d0.cap != null ? d0.cap : cur ? cur.cap !== false : true;
    const peers = cvPeers(cur, G), pers0 = d0.pers || (per && peers.length ? peers : labels);
    const num = (k, w, ph) => `<input class="inp crv-n" style="width:76px;min-width:76px" type="number" inputmode="decimal" step="any" min="0" data-cv-val="${k}" value="${esc(vals[k] ?? '')}" aria-label="${esc(ph)}" placeholder="${esc(w)}">`;
    const radio = (k, html) => `<label class="tog items-center crv-r"><input type="radio" name="cv-kind" value="${k}"${kind === k ? ' checked' : ''}><span class="flex-1 min-w-0">${html}</span></label>`;
    let basisNote = '';
    if (cur && cur.basis){
      // Compare with the periods it was applied to (stored), so a period moved to another curve doesn't hide a change
      const bpers = per ? G.filter(g => cur.basis.by ? cur.basis.by[g.cfg.seed] || peers.includes(g.label) : peers.includes(g.label)).map(g => g.label) : [];
      const now = cvStats(curvePool(G, per ? bpers : null).map(x => x.pct)), b = cur.basis, moved = cvMoved({n:+b.n || 0, avg:+b.avg || 0, hi:+b.hi || 0}, now), dep = cvDep(cur), diff = now.n - (+b.n || 0);
      basisNote = `<p class="help m-0">On now: <b>${esc(curveLabel(cur))}</b>${per && peers.length ? ` for ${esc(peers.map(perTab).join(', '))}` : ''}. Based on ${b.n} paper${+b.n === 1 ? '' : 's'} (average ${cvPctTxt(+b.avg || 0)}) on ${esc(fmtDate(cur.at || b.at))}.${!dep && diff > 0 ? ` ${diff} added since.` : ''}</p>`
        + (dep && moved ? `<p class="warn-box m-0">Scores changed since it was applied: ${now.n} paper${now.n === 1 ? '' : 's'}, average now ${cvPctTxt(now.avg)}${cur.kind === 'top' ? `, top ${cvPctTxt(now.hi)}` : ''}. The curve still uses the old number${cur.kind === 'avg' ? ` (+${cvPctTxt(+cur.k || 0)})` : ''}. Press Apply to recalculate.</p>` : ''); }
    const r = await modal({title:'Curve scores', wide:true,
      body:`<div class="grid gap-3">
        <p class="help m-0">Raw scores stay in EZA Physics. The curve shows next to them in Grade, reports and gradebook exports.</p>${basisNote}
        ${per ? `<fieldset class="crv-fs"><legend class="fld-l">${esc(course ? course + ': ' : '')}${esc(labels.join(', '))}</legend><div class="flex flex-wrap gap-3">${G.map(g => `<label class="tog"><input type="checkbox" class="cv-per" value="${esc(g.label)}"${pers0.includes(g.label) ? ' checked' : ''}>${esc(g.label)}</label>`).join('')}</div></fieldset>` : ''}
        <fieldset class="crv-fs grid gap-2"><legend class="fld-l">Curve</legend>
          ${radio('addPts', `Add points ${num('addPts', 'points', 'Points to add')} <span class="help">to every score</span>`)}
          ${radio('addPct', `Add percent ${num('addPct', '%', 'Percent to add')}% <span class="help">to every score</span>`)}
          ${radio('top', `Make the top score 100% <span class="help">or make</span> ${num('top', 'top', 'Score that becomes 100 percent')}<span class="help">% = 100%</span>`)}
          ${radio('sqrt', `Square root: 10 × √(percent) <span class="help">(70% → 83.7%)</span>`)}
          ${radio('avg', `Raise the average to ${num('avg', '%', 'Target average percent')}%`)}
          ${radio('max', `Score out of fewer points: out of ${num('max', String(Math.max(1, tot - 4)), 'New total points')} <span class="help">test is out of ${fmtNum(tot)}</span>`)}
        </fieldset>
        <label class="tog"><input type="checkbox" id="cv-cap"${cap ? ' checked' : ''}>Cap at 100%</label>
        <p class="help m-0">A bad question? <button type="button" class="linkbtn" data-cv-fix>Drop or give credit for a question…</button> It changes raw scores for everyone, then the curve uses them.</p>
        <div id="cv-prev" class="grid gap-2" aria-live="polite"></div></div>`,
      onOpen:root => {
        const box = $('.mbox', root), draw = () => { const c = cvRead(box), pv = $('#cv-prev', box); if (pv) pv.innerHTML = cvPreviewHTML(c, G, cur).html; };
        box.addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.cvVal; if (k){ const rb = $(`[name=cv-kind][value=${k}]`, box); if (rb) rb.checked = true; } draw(); });
        box.addEventListener('change', draw);
        $('[data-cv-fix]', root).addEventListener('click', () => { CV.draft = cvRead(root); CV.fix = true; $('.mact [data-mi="0"]', root).click(); });
        draw(); },
      actions:[{label:'Cancel', value:null}].concat(cur ? [{label:'Remove curve', value:'remove'}] : [], [{label:'Apply', kind:'primary', run:root => {
        const c = cvRead(root); if (per && !c.pers.length){ toast('Tick at least one period', 'error'); return false; }
        const pool = curvePool(G, c.pers), err = curveCheck(c, pool); if (err){ toast(err, 'error'); return false; }
        return {c:curveResolve({kind:c.kind, val:c.kind === 'sqrt' ? '' : c.val === '' ? '' : +c.val, cap:c.cap, pers:per ? c.pers : []}, pool), n:pool.length, fx:cvSideEffects(per ? c.pers : [], G, cur)};
      }}])});
    if (CV.fix){ CV.fix = false; await cvFixPick(v); continue; }
    CV.draft = null;
    if (!r) return;
    if (r === 'remove'){ curveRemove(cur.gid); toast(`Curve removed${per && peers.length ? ' from ' + cvAnd(peers.map(perTab)) : ''}. Scores are raw again.`, 'success'); return; }
    curveApply(r.c, G);
    toast(`Curve applied to ${r.n} student${r.n === 1 ? '' : 's'}${per ? ' in ' + r.c.pers.map(perTab).join(', ') : ''}.${r.fx.replaced.length ? ` Replaced the old curve on ${cvAnd(r.fx.replaced.map(x => perTab(x.p)))}.` : ''}${r.fx.kept.length ? ` ${cvAnd(r.fx.kept.map(perTab))} kept ${curveLabel(cur)}.` : ''} Raw scores are kept.`, 'success');
    return;
  }
}
// Pick the question to fix, then the usual Fix scoring dialog
async function cvFixPick(v){
  const items = gradeItems(v);
  const id = await modal({title:'Which question?', body:`<label class="fld"><span class="fld-l">Question on Version ${esc(v.letter)}</span><select class="inp" id="cv-q">${items.map(it => `<option value="${esc(it.id)}">${it.num}. ${esc(String(it.title || '').slice(0, 70))}</option>`).join('')}</select></label>`,
    actions:[{label:'Back', value:null}, {label:'Next', kind:'primary', run:root => $('#cv-q', root).value}]});
  if (id) await fixDialog(id, S.config.seed);
}
ACT['g-curve'] = () => curveDialog();
