/* ---------- Grading table: class % correct per question ---------- */
function gradeFootRows(v, bk, items){
  const sts = bk.students.filter(st => Object.values(st.resp).some(x => String(x).trim()) || Object.keys(st.over).length);
  if (!sts.length) return '';
  const scores = sts.map(st => studentScore(v, st));
  const cells = items.map((it, j) => { const per = scores.map(sc => sc.per[j]); if (per[0] && per[0].state === 'dropped') return '<td class="gfoot">—</td>';
    const max = per.reduce((a, r) => a + r.max, 0), p = max ? per.reduce((a, r) => a + r.pts, 0) / max : 0, pc = Math.round(p * 100);
    return `<td class="gfoot ${pc >= 80 ? 'hi' : pc >= 50 ? 'mid' : 'lo'}" title="${per.filter(r => r.state === 'right').length} of ${per.length} fully right">${pc}%</td>`; });
  const tot = scores.reduce((a, s) => a + s.pts, 0) / scores.length, mx = scores[0] ? scores[0].total : 0;
  return `<tr><th class="gname gfoot-l" scope="row">Class % correct <span class="help">(${sts.length})</span></th>${cells.join('')}<td class="gfoot">${fmtNum(Math.round(tot * 10) / 10)}</td><td class="gfoot">${mx ? Math.round(tot / mx * 100) : 0}%</td><td></td></tr>`;
}
function gradeFootRefresh(){ const f = $('#g-foot'); if (!f) return; const v = gradeVer(); f.innerHTML = gradeFootRows(v, gradeBook(), gradeItems(v)); }

/* ---------- Range tester: try every variable at its ends ---------- */
function varEnds(v){
  const a = +v.min, b = v.max === '' || v.max == null || !isFinite(+v.max) ? a : +v.max, lo = Math.min(a, b), hi = Math.max(a, b), st = +v.step;
  const top = st > 0 ? lo + st * Math.floor((hi - lo) / st + 1e-9) : hi;
  const fix = x => +(+x).toPrecision(12);
  return lo === top ? [fix(lo)] : [fix(lo), fix(top)];
}
function rangeTest(q){
  const vars = (q.vars || []).filter(v => v && v.name && VAR_NAME_RE.test(v.name) && !isWordVar(v) && v.min !== '' && isFinite(+v.min));
  if (!vars.length) return null;
  let combos = [[]], capped = false;
  vars.forEach(v => { combos = combos.flatMap(c => varEnds(v).map(x => c.concat(x))); if (combos.length > 4096){ capped = true; combos = combos.filter((_, i) => i % 2 === 0); } });
  if (combos.length > 256){ capped = true; const rng = mulberry32(11), keep = [combos[0], combos[combos.length - 1]]; for (let i = 0; i < 254; i++) keep.push(combos[Math.floor(rng() * combos.length)]); combos = keep; }
  const at = vals => { const q2 = clone(q); q2.vars = (q2.vars || []).map(v => { const k = vars.findIndex(x => x.name === v.name); return k < 0 ? v : Object.assign({}, v, {min:vals[k], max:vals[k], step:'', decimals:''}); }); q2.constraint = ''; return instantiate(normalizeQuestion(q2), mulberry32(7), {}); };
  const consOK = vals => { const c = String(q.constraint || '').trim(); if (!c) return true; const sc = Object.create(null); vars.forEach((v, i) => { sc[v.name] = vals[i]; }); try { return !!Expr.evaluate(c, sc); } catch { return true; } };
  const mid = instantiate(q, mulberry32(5), {});
  const midVals = q.type === 'numerical' ? mid.parts.map(p => p.value) : [];
  const issues = []; let tested = 0, skipped = 0;
  const label = vals => vars.map((v, i) => `${v.name} = ${fmtNum(vals[i])}`).join(', ');
  combos.forEach(vals => {
    if (!consOK(vals)){ skipped++; return; }
    tested++; const inst = at(vals), where = label(vals);
    inst.errors.forEach(e => issues.push({where, msg:e, bad:true}));
    if (q.type === 'numerical') inst.parts.forEach((p, i) => { const m = midVals[i];
      if (!isFinite(p.value)) return;
      if (isFinite(m) && m !== 0 && Math.sign(p.value) !== Math.sign(m) && p.value !== 0) issues.push({where, msg:`Part ${p.label}: the answer turns ${p.value < 0 ? 'negative' : 'positive'} (${fmtNum(p.value)})`});
      else if (p.value === 0 && m !== 0) issues.push({where, msg:`Part ${p.label}: the answer is zero`});
      else if (isFinite(m) && m !== 0 && Math.abs(p.value / m) >= 10) issues.push({where, msg:`Part ${p.label}: the answer is over 10 times a typical one (${fmtNum(p.value)} vs ${fmtNum(m)})`});
      else if (isFinite(m) && m !== 0 && Math.abs(p.value / m) <= 0.1) issues.push({where, msg:`Part ${p.label}: the answer is under a tenth of a typical one (${fmtNum(p.value)} vs ${fmtNum(m)})`});
      if (p.display && /—/.test(p.display)) issues.push({where, msg:`Part ${p.label}: the answer can’t be shown`, bad:true});
    });
    if ((q.type === 'multiple-choice' || q.type === 'multi-select') && inst.options){ const seen = {}; inst.options.forEach(o => { const t = stripRich(o.html).replace(/<[^>]+>/g, '').trim(); if (seen[t] != null && t) issues.push({where, msg:`Choices ${seen[t]} and ${o.letter} read the same (“${t}”)`, bad:inst.options.some(x => x.correct && (x.letter === o.letter || x.letter === seen[t]))}); else seen[t] = o.letter; }); }
  });
  const uniq = []; const keys = new Set(); issues.forEach(x => { const k = x.msg.replace(/\(.*\)/, ''); if (keys.has(k + x.where)) return; keys.add(k + x.where); uniq.push(x); });
  return {tested, skipped, capped, issues:uniq, n:combos.length, vars:vars.length};
}
async function rangeTestDialog(){
  const q = curQ(); if (!q) return; const r = rangeTest(q);
  if (!r){ toast('This question has no numbers that change', ''); return; }
  const grp = {}; r.issues.forEach(x => { const k = x.msg.replace(/\s*\([^)]*\)\s*$/, ''); (grp[k] = grp[k] || []).push(x); });
  const ks = Object.keys(grp);
  await modal({title:`Range test: ${q.title}`, wide:true, body:`<div class="grid gap-3">
    <p class="m-0">Tried every variable at its smallest and largest value: <b>${r.tested}</b> combination${r.tested === 1 ? '' : 's'}${r.skipped ? `, plus ${r.skipped} that your constraint rules out` : ''}${r.capped ? ' (a sample, since there are many variables)' : ''}.</p>
    ${ks.length ? `<div class="warn-box"><b>${ks.length} thing${ks.length === 1 ? '' : 's'} to look at.</b> Narrow a range, add a constraint, or check the formula.</div><div class="grid gap-2">${ks.map(k => `<div class="boxrow"><b>${grp[k].some(x => x.bad) ? '⚠️ ' : ''}${esc(k)}</b><span class="help">${grp[k].length} combination${grp[k].length === 1 ? '' : 's'}, for example ${esc(grp[k][0].where)}</span></div>`).join('')}</div>` : `<div class="ok-box">Every combination gives a sensible answer: no errors, no sign flips, nothing more than 10 times bigger or smaller than usual${q.type === 'multiple-choice' || q.type === 'multi-select' ? ', and no two choices read the same' : ''}.</div>`}
    <p class="help m-0">Good practice (from WebAssign’s authoring guide): randomize the starting values, calculate the rest, and keep answers in the same order of magnitude so every version is equally hard.</p></div>`, actions:[{label:'Close', kind:'primary', value:true}]});
}
ACT['range-test'] = () => rangeTestDialog();

/* ---------- Common mistakes on a question (editor) ---------- */
function mistakesEditorHTML(q){
  const parts = q.parts || [], ms = q.mistakes || [];
  let h = `<div class="grid gap-2 p-3 rounded-[10px]" style="border:1px dashed var(--line)"><div class="flex items-center justify-between gap-2"><b class="text-[14px]">Common mistakes <span class="help" style="font-weight:400">(optional)</span></b><button class="btn sm" data-act="add-mistake">+ Mistake</button></div>
    <p class="help m-0">Write the formula a student gets when they make a typical error, like <code>m*v</code> for forgetting to square v. Grading counts how many students made each one, and practice pages and the board give the hint.</p>`;
  h += ms.map((m, i) => `<div class="grid grid-cols-[70px_minmax(0,1fr)_minmax(0,1.2fr)_32px] gap-2 items-end">${F('Part', SEL(`mistakes.${i}.part`, m.part || (parts[0] || {}).label, parts.map(p => [p.label, p.label])))}${F('Wrong formula', I(`mistakes.${i}.expr`, m.expr, 'class="inp mono" spellcheck="false" placeholder="e.g. 0.5*m*v"'))}${F('What went wrong (shown to students)', I(`mistakes.${i}.label`, m.label, 'placeholder="e.g. Forgot to square the speed"'))}<button class="btn icon ghost mb-1" data-act="del-mistake" data-i="${i}" aria-label="Remove mistake ${i + 1}">✕</button></div>`).join('');
  const q1 = ms.length ? (() => { try { const it = instantiate(q, rngFor('sample', S.ui.roll || 1, q.id), S.config), sc = instScope(it); return ms.map(m => { if (!String(m.expr || '').trim()) return ''; try { const val = Expr.evaluate(m.expr, sc), p = it.parts.find(x => x.label === (m.part || it.parts[0].label)); return `<span class="chip mono">${esc(m.label || m.expr)} → ${fmtNum(val, p ? p.d : null)}${p && withinTol(p, val) ? ' <b style="color:var(--hot)">same as the right answer</b>' : ''}</span>`; } catch (e){ return `<span class="chip" style="color:var(--hot)">${esc(m.expr)}: ${esc(e.message)}</span>`; } }).join(' '); } catch { return ''; } })() : '';
  if (q1) h += `<div class="flex flex-wrap gap-1"><span class="help">With the sample numbers:</span> ${q1}</div>`;
  return h + `</div>`;
}

/* ---------- Grading: common mistakes and groups of the same wrong answer ---------- */
const gKey = (it, resp) => { const r = String(resp ?? '').trim(); if (it.type === 'numerical') return r.split(/[;|\n]/).map(x => { const n = parseNum(x); return isFinite(n) ? String(+n.toPrecision(6)) : x.trim().toLowerCase(); }).join('; '); return r.toLowerCase().replace(/\s+/g, ' '); };
function gradeGroupsHTML(v, it, sts, j){
  if (!['numerical', 'fill-blank', 'label-diagram'].includes(it.type)) return '';
  const sd = S.config.seed, mk = {}, grp = {};
  sts.forEach(st => { const resp = st.resp[it.num]; if (!String(resp ?? '').trim() || (st.over[it.num] != null && st.over[it.num] !== '')) return;
    const r = scoreAt(sd, it, resp); if (r.state === 'right') return;
    if (it.type === 'numerical') String(resp).split(/[;|\n]/).forEach((x, i) => { const m = mistakeMatch(it, i, parseNum(x)); if (m){ const k = (it.parts.length > 1 ? `(${it.parts[i].label}) ` : '') + (m.label || m.expr); mk[k] = (mk[k] || 0) + 1; } });
    const k = gKey(it, resp); grp[k] = (grp[k] || 0) + 1; });
  const mks = Object.entries(mk).sort((a, b) => b[1] - a[1]), grs = Object.entries(grp).filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).slice(0, 5);
  if (!mks.length && !grs.length) return '';
  return `<div class="dist gg">${mks.map(([k, n]) => `<span class="mk" title="Wrong answers that match a common mistake you named">⚠ ${esc(k)}: ${n}</span>`).join('')}${grs.map(([k, n]) => `<button class="grp" data-act="g-group" data-n="${it.num}" data-k="${esc(k)}" title="${n} students gave this same wrong answer. Click to give them all the same credit.">“${esc(k)}” ×${n} · give credit…</button>`).join('')}</div>`;
}
ACT['g-group'] = async b => {
  const v = gradeVer(), bk = gradeBook(), n = +b.dataset.n, k = b.dataset.k, it = gradeItems(v).find(x => x.num === n); if (!it) return;
  const who = bk.students.filter(st => (st.over[n] == null || st.over[n] === '') && String(st.resp[n] ?? '').trim() && gKey(it, st.resp[n]) === k);
  if (!who.length) return;
  const r = await modal({title:`Give credit for “${k}”`, body:`<div class="grid gap-3"><p class="m-0">${who.length} student${who.length === 1 ? '' : 's'} answered <b>${esc(k)}</b> on question ${n} (${esc(it.title)}): ${esc(who.map(st => st.name || 'Unnamed').join(', '))}.</p>
    <label class="fld"><span class="fld-l">Points for each of them (out of ${fmtNum(it.points)})</span><input class="inp" type="number" id="gg-pts" min="0" max="${it.points}" step="0.5" value="${Math.round(it.points / 2 * 2) / 2}"></label><p class="help m-0">This sets their score on this question by hand, like the ✓ rubric button. Change any one of them later in the table.</p></div>`,
    actions:[{label:'Cancel', value:null}, {label:'Give credit', kind:'primary', run:root => { const x = +$('#gg-pts', root).value; if (!(x >= 0) || x > it.points){ toast(`Enter 0 to ${fmtNum(it.points)}`, 'error'); return false; } return {x}; }}]});
  if (!r) return; who.forEach(st => { st.over[n] = r.x; }); saveSoon(); renderGrade(); toast(`Gave ${fmtNum(r.x)} point${r.x === 1 ? '' : 's'} to ${who.length} student${who.length === 1 ? '' : 's'}`, 'success');
};

/* ---------- Grading: student × standard grid ---------- */
function stdGridHTML(v, items, sts, scores){
  const stds = [...new Set(items.flatMap(it => String(it.standards || '').split(',').map(x => x.trim()).filter(Boolean)))].sort();
  if (!stds.length || !sts.length) return '';
  const cell = (sc, sd) => { let e = 0, m = 0; items.forEach((it, j) => { if (!String(it.standards || '').split(',').map(x => x.trim()).includes(sd)) return; const r = sc.per[j]; if (r.state === 'dropped') return; e += r.pts; m += r.max; }); return m ? e / m : null; };
  const cls = p => p == null ? '' : p >= 0.8 ? 'hi' : p >= 0.5 ? 'mid' : 'lo';
  const rows = sts.map((st, i) => `<tr><th scope="row" class="sg-name">${esc(st.name || 'Student ' + (i + 1))}</th>${stds.map(sd => { const p = cell(scores[i], sd); return `<td class="gfoot ${cls(p)}">${p == null ? '—' : Math.round(p * 100) + '%'}</td>`; }).join('')}</tr>`).join('');
  return `<div class="card"><div class="card-h py-2"><span>By student and standard</span><span class="help">Green 80%+, yellow 50–79%, red under 50%. Handy for conferences and regrouping.</span></div><div class="card-b" style="overflow:auto" tabindex="0" role="region" aria-label="Scores by student and standard"><table class="sgrid"><thead><tr><th scope="col">Student</th>${stds.map(sd => `<th scope="col" title="${esc(stdTip(stdCanon(sd)))}" class="mono">${esc(sd)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div></div>`;
}

/* ---------- Results for the whole class, safe to project (no names) ---------- */
function classViewOpen(){
  const v = gradeVer(), bk = gradeBook(), items = gradeItems(v);
  const sts = bk.students.filter(st => Object.values(st.resp).some(x => String(x).trim()) || Object.keys(st.over).length);
  if (!sts.length){ toast('Enter some answers first', 'error'); return; }
  const scores = sts.map(st => studentScore(v, st)), vt = gTotal(v), avg = scores.reduce((a, s) => a + s.pts, 0) / scores.length;
  const pct = scores.map(s => vt ? s.pts / vt : 0), bands = [['90–100%', x => x >= 0.9], ['80–89%', x => x >= 0.8 && x < 0.9], ['70–79%', x => x >= 0.7 && x < 0.8], ['60–69%', x => x >= 0.6 && x < 0.7], ['Under 60%', x => x < 0.6]].map(([l, f]) => [l, pct.filter(f).length]);
  const bmax = Math.max(1, ...bands.map(b => b[1]));
  const qrows = items.map((it, j) => { const per = scores.map(sc => sc.per[j]); if (per[0] && per[0].state === 'dropped') return '';
    const max = per.reduce((a, r) => a + r.max, 0), p = max ? per.reduce((a, r) => a + r.pts, 0) / max : 0;
    let dist = '';
    if (['multiple-choice', 'true-false'].includes(it.type)){ const cnt = {}; sts.forEach(st => { const k = String(st.resp[it.num] ?? '').trim().toUpperCase().replace(/[^A-Z]/g, '').slice(0, 1) || '—'; cnt[k] = (cnt[k] || 0) + 1; });
      const right = it.type === 'true-false' ? (it.answer ? 'T' : 'F') : it.options.filter(o => o.correct).map(o => o.letter).join('');
      dist = `<div class="cv-dist">${Object.keys(cnt).sort().map(k => `<span class="${right.includes(k) ? 'ok' : ''}">${esc(k)}: ${cnt[k]}</span>`).join('')}</div>`; }
    return `<div class="cv-q"><b>${it.num}.</b><span class="cv-t">${esc(it.title)}</span><span class="cv-bar ${p >= 0.8 ? 'hi' : p >= 0.5 ? 'mid' : 'lo'}"><span style="width:${Math.round(p * 100)}%"></span></span><span class="cv-p">${Math.round(p * 100)}%</span>${dist}</div>`; }).join('');
  const root = $('#board-root'); const prev = document.activeElement;
  root.innerHTML = `<div class="board" role="dialog" aria-modal="true" aria-labelledby="cv-title"><div class="bd-top"><h2 id="cv-title" class="bd-t">How the class did: ${esc(S.config.title || 'Test')}${S.gen.length > 1 ? ` · Version ${esc(v.letter)}` : ''}</h2><span class="help">No names are shown</span><span class="ml-auto"><button class="btn sm" data-act="cv-close">✕ Close</button></span></div>
    <div class="bd-stage"><div class="cv-grid"><div class="cv-card"><div class="cv-big">${vt ? Math.round(avg / vt * 100) : 0}%</div><div class="help">class average · ${sts.length} student${sts.length === 1 ? '' : 's'}</div><div class="cv-bands">${bands.map(([l, n]) => `<div class="cv-band"><span>${l}</span><span class="cv-bar"><span style="width:${Math.round(n / bmax * 100)}%"></span></span><b>${n}</b></div>`).join('')}</div></div><div class="cv-card cv-qs"><div class="bd-sub" style="font-size:12px">By question</div>${qrows}</div></div></div></div>`;
  const bg = ['header', 'main:not([hidden])', '#backup-banner', '#tour-nudge', '#skip-link'].flatMap(q => $$(q)); bg.forEach(x => x.setAttribute('inert', '')); document.body.classList.add('board-on');
  const close = () => { root.innerHTML = ''; bg.forEach(x => x.removeAttribute('inert')); document.body.classList.remove('board-on'); document.removeEventListener('keydown', kd, true); if (prev && prev.focus) prev.focus(); };
  const kd = e => { if (e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); close(); } };
  document.addEventListener('keydown', kd, true); ACT['cv-close'] = close; $('[data-act=cv-close]', root).focus();
}
ACT['class-view'] = () => classViewOpen();

/* ---------- Home: the unit you're teaching and your week ---------- */
const HOME_IC = {
  bell:'<path d="M6 16V11a6 6 0 0112 0v5l2 2H4z"/><path d="M10 20a2 2 0 004 0"/>',
  board:'<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
  hw:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  practice:'<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M9.3 12.3l1.9 1.9 3.6-3.8"/>',
  game:'<path d="M8 4h8v5a4 4 0 01-8 0z"/><path d="M8 6H5a3 3 0 003 4M16 6h3a3 3 0 01-3 4M12 13v4M8 20h8M10 17h4"/>',
  guide:'<path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2z"/><path d="M4 19V5M9 7h6"/>',
  grade:'<path d="M9 6h11M9 12h11M9 18h11"/><path d="M3.5 6l1.5 1.5L7.5 5M3.5 12l1.5 1.5L7.5 11M3.5 18l1.5 1.5L7.5 17"/>',
  reteach:'<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3"/><path d="M4.5 4v4h4"/>',
  test:'<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/>'};
const homeIc = k => `<svg class="hm-ic" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${HOME_IC[k] || ''}</svg>`;
// The unit you're teaching: the default for every unit picker (new test, homework, study guide, practice page, review game, board)
const homeUnits = () => unitsOf(S.bank.filter(q => !q.retired));
const teachUnit = () => { const u = S.meta.unit; return u && S.bank.some(q => !q.retired && (q.topic || 'General') === u) ? u : ''; };
const unitsUpTo = u => { const all = homeUnits(), r = unitRank(u); return r >= 999 ? [u] : all.filter(t => unitRank(t) <= r); };
function homeUnitInfo(u){
  const t = typeof TB_TOPICS !== 'undefined' ? TB_TOPICS.find(x => x[1] === u) : null;
  const n = S.bank.filter(q => !q.retired && (q.topic || 'General') === u).length;
  return [t && t[2] && t[2] !== '—' ? 'Holt ch. ' + t[2] : '', t && t[3] ? 'Walker ch. ' + t[3] : '', `${n} question${n === 1 ? '' : 's'}`].filter(Boolean).join(' · ');
}
function homeBackup(){
  if (CS.on) return CS.err ? `<span class="hm-warn">Not synced right now</span> <button class="linkbtn" data-act="cloud">See why</button>` : `<span class="hm-ok">Synced to your sheet</span> <button class="linkbtn" data-act="cloud">Sign-in and sync</button>`;
  if (typeof SYNC !== 'undefined' && SYNC.handle) return SYNC.ok ? `<span class="hm-ok">Saving every change to ${esc(SYNC.handle.name)}</span>` : `<span class="hm-warn">Sync file paused</span> <button class="linkbtn" data-act="sync-reconnect">Turn it back on</button>`;
  const last = S.meta.lastBackup ? Date.parse(S.meta.lastBackup) : 0, days = last ? Math.floor((Date.now() - last) / 864e5) : 0;
  const hasWork = S.history.length > 0 || (S.games || []).length > 0 || Object.values(S.grades).some(x => x && (x.students || []).length);
  if (last && days < 14) return `<span class="hm-ok">Last backup ${days === 0 ? 'today' : days === 1 ? 'yesterday' : esc(fmtDate(S.meta.lastBackup))}</span> <button class="linkbtn" data-act="backup">Back up</button>`;
  if (last) return `<span class="hm-warn">Last backup ${days} days ago</span> <button class="linkbtn" data-act="backup">Back up now</button>`;
  return hasWork ? `<span class="hm-warn">No backup yet</span> <button class="linkbtn" data-act="backup">Back up now</button>` : `<button class="linkbtn" data-act="backup">Back up</button>`;
}
function renderHome(){
  const box = $('#home-main'); if (!box) return;
  box.classList.add('hm');
  if (S.dirty) regen();
  const g = S.gen[0] || {count:0}, lib = libById(S.ui.libId), u = teachUnit(), units = homeUnits(), du = u ? ` data-unit="${esc(u)}"` : '';
  const graded = seed => Object.keys(S.grades).some(k => k.startsWith(seed + '|') && ((S.grades[k] || {}).students || []).length);
  // tests (not homework or study guides) given or saved in the last 30 days that have no grades yet
  const waiting = S.history.filter(e => e.config && ((e.config.docType || 'test') === 'test') && (e.given || e.date) && (Date.now() - Date.parse(e.given || e.date)) / 864e5 <= 30 && !graded(e.config.seed)).sort((a, b) => String(b.given || b.date).localeCompare(String(a.given || a.date)));
  let fix = []; try { fix = S.bank.filter(q => !q.retired).map(q => ({q, r:quality(q.id)})).filter(x => x.r.verdict === 'replace' || x.r.verdict === 'revise').sort((a, b) => (a.r.verdict === 'replace' ? 0 : 1) - (b.r.verdict === 'replace' ? 0 : 1)); } catch {}
  let hasRes = false; try { hasRes = Object.values(S.grades).some(x => x && (x.students || []).length) && masteryData().n > 0; } catch {}
  const hr = new Date().getHours(), hello = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
  const nQ = S.bank.filter(q => !q.retired).length;
  const A = (act, ic, label, sub, extra = '') => `<button class="hm-a" data-act="${act}"${extra}>${homeIc(ic)}<span><b>${label}</b><small>${sub}</small></span></button>`;
  const step = (n, name, body, cls = '') => `<div class="hm-step${cls}"><h3 class="hm-sh"><span class="hm-n" aria-hidden="true">${n}</span>${name}</h3>${body}</div>`;
  const recent = S.history.filter(e => e.config && e.id !== S.ui.libId).sort((a, b) => String(b.updated || b.date).localeCompare(String(a.updated || a.date))).slice(0, g.count ? 2 : 3);
  const more = (n, ws) => n > 0 ? `<button class="linkbtn hm-all" data-act="ws" data-ws="${ws}">${n} more</button>` : '';
  box.innerHTML = `<header class="hm-top"><div><h1 class="home-h">${hello}</h1><p class="hm-stat">${nQ} questions in your bank · ${S.history.length} saved test${S.history.length === 1 ? '' : 's'} · ${homeBackup()}</p></div></header>
    <section class="hm-week" aria-labelledby="hm-wk">
      <div class="hm-wh"><h2 id="hm-wk">Teaching</h2><select class="inp hm-unit" id="hm-unit" aria-label="The unit you are teaching"><option value="">All units</option>${units.map(t => `<option value="${esc(t)}"${t === u ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select><span class="hm-uinfo">${u ? esc(homeUnitInfo(u)) : 'Pick your unit and every button below starts with it.'}</span></div>
      <div class="hm-steps">
        ${step(1, 'Warm up', A('bell', 'bell', 'Bell ringer', 'Review, new numbers', du) + A('board', 'board', 'Board problem', 'Projector and timer'))}
        ${step(2, 'Practice', A('doc-new', 'hw', 'Homework set', 'Answers at the back', ' data-t="homework"' + du) + A('practice', 'practice', 'Practice page', 'Solo or in groups', du))}
        ${step(3, 'Review', A('gm-new', 'game', 'Review game', 'For the projector', du) + A('study-guide', 'guide', 'Study guide', 'Mild, medium, spicy', du))}
        ${step(4, 'Test', `<button class="btn primary hm-new" data-act="doc-new" data-t="test"${du}>${homeIc('test')}New test</button><small class="hm-note">Versions, class level and question mix in one step</small>`, ' hm-test')}
        ${step(5, 'Grade and reteach', A('ws', 'grade', 'Grade a test', 'Type, scan or import', ' data-ws="grade"') + (hasRes ? A('reteach', 'reteach', 'Reteach quiz', 'On the weakest standards') : ''))}
      </div>
    </section>
    <section aria-labelledby="hm-pk"><h2 class="hm-h2" id="hm-pk">Pick up where you left off</h2><div class="hm-cols">
      <div class="hm-card"><h3 class="hm-ch">Working on</h3>${g.count ? `<div class="hm-li hm-cur"><span class="min-w-0"><b class="block">${esc(S.config.title || 'Untitled')}</b><span class="help">${esc(docName(S.config))} · ${g.count} question${g.count === 1 ? '' : 's'}${(S.config.docType || 'test') === 'test' ? ` · ${S.gen.length} version${S.gen.length === 1 ? '' : 's'}` : ''}${S.config.courseLevel ? ' · ' + esc((levelOf(S.config) || {}).name) : ''} · ${lib ? 'saved' : 'not saved yet'}</span></span><span class="hm-btns"><button class="btn sm primary" data-act="ws" data-ws="gen">Open</button>${(S.config.docType || 'test') === 'test' ? '<button class="btn sm" data-act="give-test">Give it</button>' : ''}</span></div>` : ''}${recent.map(e => `<div class="hm-li"><span class="min-w-0"><b class="block truncate">${esc(e.title)}</b><span class="help">saved ${esc(fmtDate(e.updated || e.date))}</span></span><button class="btn sm" data-act="home-open" data-id="${esc(e.id)}">Open</button></div>`).join('')}${!g.count && !recent.length ? '<p class="hm-empty">Nothing yet. Your current test and recent saved tests show up here.</p>' : ''}${more(S.history.filter(e => e.config && e.id !== S.ui.libId).length - recent.length, 'lib')}</div>
      <div class="hm-card"><h3 class="hm-ch">Waiting to be graded</h3>${waiting.length ? waiting.slice(0, 3).map(e => `<div class="hm-li"><span class="min-w-0"><b class="block truncate">${esc(e.title)}</b><span class="help">${e.className ? esc(e.className) + ' · ' : ''}${e.given ? 'given ' + esc(fmtDate(e.given)) : 'saved ' + esc(fmtDate(e.date))}</span></span><button class="btn sm" data-act="home-grade" data-id="${esc(e.id)}">Grade</button></div>`).join('') + more(waiting.length - 3, 'grade') : '<p class="hm-empty">Nothing waiting. Tests you give show up here until their answers are in.</p>'}</div>
      <div class="hm-card"><h3 class="hm-ch">Questions to look at</h3>${fix.length ? fix.slice(0, 3).map(({q, r}) => `<div class="hm-li"><span class="min-w-0"><b class="block truncate">${esc(q.title)}</b><span class="help">${r.verdict === 'replace' ? 'Replace' : 'Revise'}${r.p != null ? ` · ${Math.round(r.p * 100)}% right` : ''}${r.issues && r.issues[0] ? ' · ' + esc(String(r.issues[0]).slice(0, 50)) : ''}</span></span><button class="btn sm" data-act="home-q" data-id="${esc(q.id)}">Open</button></div>`).join('') + more(fix.length - 3, 'data') : '<p class="hm-empty">After you grade a test, questions that confused students show up here.</p>'}</div>
    </div></section>
    <nav class="hm-more" aria-label="More"><button class="linkbtn" data-act="doc-import">Import questions</button><button class="linkbtn" data-act="invite">Invite a colleague</button><button class="linkbtn" data-act="share">Share with a colleague</button><button class="linkbtn" data-act="share-open">Open a link a colleague shared</button><button class="linkbtn" data-act="backup">Backup and restore</button></nav>`;
  const sel = $('#hm-unit', box);
  if (sel) sel.onchange = () => { setTeachUnit(sel.value); renderHome(); const s = $('#hm-unit'); if (s) s.focus(); };
}
function setTeachUnit(u){
  S.meta.unit = u || '';
  // the board follows the unit you're teaching
  if (u && typeof bdPrefs === 'function'){ const m = bdPrefs(); m.topics = [u]; if (typeof BD !== 'undefined'){ BD.deck = []; BD.cur = null; } }
  saveSoon();
}
// Open a saved test without losing unsaved work in the generator
async function openLibSafe(e, mode){ if (!e) return false; if (!await keepCurrent()) return false; openFromLibrary(e, mode); return true; }
Object.assign(ACT, {
  'home-grade':b => openLibSafe(libById(b.dataset.id), 'grade'),
  'home-open':b => openLibSafe(libById(b.dataset.id), 'open'),
  'home-q':b => { setWs('bank'); ACT['go-q']({dataset:{id:b.dataset.id}}); },
});

