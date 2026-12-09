/* ---------- Grading table: class % correct per question ---------- */
function gradeFootRows(v, bk, items){
  const sts = bk.students.filter(st => Object.values(st.resp).some(x => String(x).trim()) || Object.keys(st.over).length);
  if (!sts.length) return '';
  const scores = sts.map(st => studentScore(v, st));
  const cells = items.map((it, j) => { const per = scores.map(sc => sc.per[j]); if (per[0] && per[0].state === 'dropped') return '<td class="gfoot">—</td>';
    const max = per.reduce((a, r) => a + r.max, 0), p = max ? per.reduce((a, r) => a + r.pts, 0) / max : 0, pc = Math.round(p * 100);
    return `<td class="gfoot ${pc >= 80 ? 'hi' : pc >= 50 ? 'mid' : 'lo'}" title="${per.filter(r => r.state === 'right').length} of ${per.length} fully right">${pc}%</td>`; });
  const tot = scores.reduce((a, s) => a + s.pts, 0) / scores.length, mx = scores[0] ? scores[0].total : 0;
  return `<tr><th class="gname gfoot-l" scope="row">Class % correct <span class="help">(${sts.length})</span></th>${cells.join('')}<td class="gfoot">${fmtNum(Math.round(tot * 10) / 10)}</td><td class="gfoot">${mx ? Math.round(tot / mx * 100) : 0}%</td>${curveOf(S.config.seed) ? `<td class="gfoot" title="Class average after the curve">${cvPctTxt(sts.reduce((a, st) => a + curvedScore(v, st).cpct, 0) / sts.length)}</td>` : ''}<td></td></tr>`;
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
  let h = `<div class="grid gap-2 p-3 rounded-[10px]" style="border:1px dashed var(--line)"><div class="flex items-center justify-between gap-2"><b class="text-[14px]">Common mistakes <span class="help" style="font-weight:400">(optional)</span></b><details class="menu"><summary class="btn sm" aria-haspopup="menu">+ Mistake <span class="caret" aria-hidden="true"></span></summary><div class="menu-pop" role="menu"><button role="menuitem" data-act="suggest-mistakes" title="Add the typical slips for these formulas: forgot to square, sin for cos, left out g, a skipped unit change and more">Suggest typical mistakes</button><button role="menuitem" data-act="add-mistake">Write one</button><div class="menu-h">Use them</div><button role="menuitem" data-act="mc-from-calc" title="Make a multiple-choice copy whose wrong choices are these mistakes, worked out with each version’s numbers">Make multiple choice…</button></div></details></div>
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
  const cv = curveOf(S.config.seed), pct = cv ? sts.map(st => curvedScore(v, st).cpct / 100) : scores.map(s => vt ? s.pts / vt : 0), bands = [['90–100%', x => x >= 0.9], ['80–89%', x => x >= 0.8 && x < 0.9], ['70–79%', x => x >= 0.7 && x < 0.8], ['60–69%', x => x >= 0.6 && x < 0.7], ['Under 60%', x => x < 0.6]].map(([l, f]) => [l, pct.filter(f).length]);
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
    <div class="bd-stage"><div class="cv-grid"><div class="cv-card"><div class="cv-big">${cv ? Math.round(pct.reduce((a, b) => a + b, 0) / pct.length * 100) : vt ? Math.round(avg / vt * 100) : 0}%</div><div class="help">class average${cv ? ' after curve' : ''} · ${sts.length} student${sts.length === 1 ? '' : 's'}</div>${cv ? `<div class="bd-sub" style="font-size:12px;margin-top:8px">Scores after curve (${esc(curveLabel(cv))})</div>` : ''}<div class="cv-bands">${bands.map(([l, n]) => `<div class="cv-band"><span>${l}</span><span class="cv-bar"><span style="width:${Math.round(n / bmax * 100)}%"></span></span><b>${n}</b></div>`).join('')}</div></div><div class="cv-card cv-qs"><div class="bd-sub" style="font-size:12px">By question</div>${qrows}</div></div></div></div>`;
  const bg = ['header', 'main:not([hidden])', '#backup-banner', '#tour-nudge', '#skip-link'].flatMap(q => $$(q)); bg.forEach(x => x.setAttribute('inert', '')); document.body.classList.add('board-on');
  const close = () => { root.innerHTML = ''; bg.forEach(x => x.removeAttribute('inert')); document.body.classList.remove('board-on'); document.removeEventListener('keydown', kd, true); if (prev && prev.focus) prev.focus(); };
  const kd = e => { if (e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); close(); } };
  document.addEventListener('keydown', kd, true); ACT['cv-close'] = close; $('[data-act=cv-close]', root).focus();
}
ACT['class-view'] = () => classViewOpen();

/* ---------- Home: the unit you're teaching and your week ---------- */
const HOME_IC = {
  imp:'<path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2"/>',
  invite:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0113 0M19 8v6M16 11h6"/>',
  share:'<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.2 10.9l7.6-3.8M8.2 13.1l7.6 3.8"/>',
  link:'<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>',
  backup:'<path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6z"/><path d="M9 12l2 2 4-4"/>',
  gear:'<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
  bell:'<path d="M6 16V11a6 6 0 0112 0v5l2 2H4z"/><path d="M10 20a2 2 0 004 0"/>',
  hw:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  practice:'<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M9.3 12.3l1.9 1.9 3.6-3.8"/>',
  game:'<path d="M8 4h8v5a4 4 0 01-8 0z"/><path d="M8 6H5a3 3 0 003 4M16 6h3a3 3 0 01-3 4M12 13v4M8 20h8M10 17h4"/>',
  guide:'<path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2z"/><path d="M4 19V5M9 7h6"/>',
  grade:'<path d="M9 6h11M9 12h11M9 18h11"/><path d="M3.5 6l1.5 1.5L7.5 5M3.5 12l1.5 1.5L7.5 11M3.5 18l1.5 1.5L7.5 17"/>',
  reteach:'<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3"/><path d="M4.5 4v4h4"/>',
  test:'<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/>',
  board:'<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4M7 12l3-3 2 2 4-4"/>',
  seat:'<rect x="3.5" y="9" width="7" height="5" rx="1.2"/><rect x="13.5" y="9" width="7" height="5" rx="1.2"/><path d="M5 14v3M9 14v3M15 14v3M19 14v3M7 3.5h10"/>',
  roster:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0113 0"/><path d="M16 6h5M16 10h5M17 14h4"/>'};
const homeIc = k => `<svg class="hm-ic" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${HOME_IC[k] || ''}</svg>`;
// The unit you're teaching: the default for every unit picker (new test, homework, study guide, practice page, review game, board)
const homeUnits = () => unitsOf(S.bank.filter(q => !q.retired));
const teachUnit = () => { const u = S.meta.unit; return u && S.bank.some(q => !q.retired && (q.topic || 'General') === u) ? u : ''; };
const unitsUpTo = u => { const all = homeUnits(), r = unitRank(u); return r >= 999 ? [u] : all.filter(t => unitRank(t) <= r); };
function homeUnitInfo(u){
  const t = typeof TB_TOPICS !== 'undefined' ? TB_TOPICS.find(x => x[1] === u) : null;
  const n = S.bank.filter(q => !q.retired && (q.topic || 'General') === u).length;
  const hc = homeCourse(), ap = hc && COURSES[hc].ap ? apUnitsOf(u, [hc]).map(a => `AP Unit ${a.n}: ${a.name}`).join(', ') : '', per = hc ? coursePeriods(hc) : [];
  return [ap, per.length ? (per.every(p => /^Period\s+\S+$/i.test(p)) ? `Period${per.length > 1 ? 's' : ''} ${per.sort(perNumCmp).map(p => p.replace(/^Period\s+/i, '')).join(', ')}` : per.sort(perNumCmp).join(', ')) : '', t && t[2] && t[2] !== '—' ? 'Holt ch. ' + t[2] : '', t && t[3] ? 'Walker ch. ' + t[3] : '', `${n} question${n === 1 ? '' : 's'}`].filter(Boolean).join(' · ');
}
// One button per course you teach, each showing the unit that course is on
function homeCoursesHTML(){ const m = myCourses(); if (m.length < 2) return ''; const hc = homeCourse(), by = S.meta.unitBy || {};
  return `<div class="seg hm-crs" role="group" aria-label="Course">${m.map(k => `<button data-act="hm-course" data-k="${k}" aria-pressed="${k === hc}" title="${esc(COURSES[k].name)}${coursePeriods(k).length ? ': ' + esc(coursePeriods(k).join(', ')) : ''}"><b>${esc(COURSES[k].short)}</b><small>${esc(by[k] || 'All units')}</small></button>`).join('')}</div>`; }
// the course's own units first, then every other unit
function homeUnitOpts(units, u){ const o = t => `<option value="${esc(t)}"${t === u ? ' selected' : ''}>${esc(t)}</option>`, hc = homeCourse();
  if (!MY_UNITS.size) return units.map(o).join('');
  const mine = hc ? courseUnits(hc, S.meta) : [...MY_UNITS], a = units.filter(t => mine.includes(t)), b = units.filter(t => !mine.includes(t));
  return `<optgroup label="${esc(hc ? COURSES[hc].name : 'My courses')}">${a.map(o).join('')}</optgroup>${b.length ? `<optgroup label="Other units">${b.map(o).join('')}</optgroup>` : ''}`; }
// Waiting to be graded: copies of one test saved for different periods or courses ("Unit 3 Test (Period 2)", "Unit 3 Test (Honors)")
// share one row. lab(e) is the short name of a copy: P2, Honors, or its date when nothing tells them apart.
function homeWaitGroups(list){
  const base = t => String(t || 'Untitled').replace(/\s*\((?:P|Period|Per\.?)\s*\d+\)\s*$/i, '').replace(/\s*\((?:Regular|Honors|AP[^)]*)\)\s*$/i, '').trim();
  const tag = t => { const m = /\((?:P|Period|Per\.?)\s*(\d+)\)\s*$/i.exec(t || ''); if (m) return 'P' + m[1]; const c = /\(((?:Regular|Honors|AP[^)]*))\)\s*$/i.exec(t || ''); return c ? c[1] : ''; };
  const out = [], by = new Map();
  list.forEach(e => { const k = base(e.title).toLowerCase(); let G = by.get(k); if (!G){ G = {t:base(e.title), es:[]}; by.set(k, G); out.push(G); } G.es.push(e); });
  const day = e => { const d = new Date(e.given || e.date); return isNaN(d) ? 'Copy' : d.toLocaleDateString(undefined, {month:'short', day:'numeric'}); };
  const ord = t => { const m = /^P(\d+)$/.exec(t); return m ? +m[1] : t ? 100 : 200; };
  out.forEach(G => { G.lab = e => tag(e.title) || day(e); if (G.es.length > 1) G.es.sort((a, b) => ord(tag(a.title)) - ord(tag(b.title))); });
  return out;
}
function homeBackup(){
  // Only a problem shows here: when work is safe, the mark beside Backup & share in the top bar says so
  if (CS.on) return CS.err ? `<span class="hm-warn">Not synced right now</span> <button class="hm-pill" data-act="cloud">See why</button>` : '';
  if (typeof SYNC !== 'undefined' && SYNC.handle) return SYNC.ok ? '' : `<span class="hm-warn">Sync file paused</span> <button class="hm-pill" data-act="sync-reconnect">Turn it back on</button>`;
  // A backup that's due is said once: by the banner at the top (which can be snoozed) and the dot on Backup & share, not again here
  return '';
}
function renderHome(){
  const box = $('#home-main'); if (!box) return;
  box.classList.add('hm');
  if (S.dirty) regen();
  homePlanUnit();
  const g = S.gen[0] || {count:0}, lib = libById(S.ui.libId), u = teachUnit(), units = homeUnits(), du = u ? ` data-unit="${esc(u)}"` : '';
  const graded = seed => Object.keys(S.grades).some(k => k.startsWith(seed + '|') && ((S.grades[k] || {}).students || []).length);
  // tests (not homework or study guides) given or saved in the last 30 days that have no grades yet
  // A period's copy is still waiting while some of its class (from Classes, less anyone marked absent that day) has no grade.
  // A copy with no class list counts as graded once any paper has a score.
  const gradedNames = seed => new Set(Object.keys(S.grades).filter(k => k.startsWith(seed + '|')).flatMap(k => ((S.grades[k] || {}).students || []).filter(x => !(typeof gcEmpty === 'function' && gcEmpty(x))).map(x => String(x.name || '').trim().toLowerCase())));
  const leftToGrade = e => { try {
    const c = e.config, done = gradedNames(c.seed); if (!c.period || typeof abClasses !== 'function') return done.size ? 0 : null;
    const cl = abClasses().find(x => perKey(x.p) === perKey(c.period)); if (!cl) return done.size ? 0 : null;
    const day = e.given && typeof plData === 'function' ? ((plData().abs || {})[String(e.given).slice(0, 10)] || {}) : {}, out = Object.keys(day).filter(p => perKey(p) === perKey(c.period)).flatMap(p => day[p]);
    return cl.ns.filter(n => !done.has(n.trim().toLowerCase()) && !out.some(a => abSame(a, n))).length;
  } catch { return null; } };
  const leftM = new Map(), leftOf = e => { if (!leftM.has(e.id)) leftM.set(e.id, leftToGrade(e)); return leftM.get(e.id); };
  const waiting = S.history.filter(e => e.config && ((e.config.docType || 'test') === 'test') && (e.given || e.date) && (Date.now() - Date.parse(e.given || e.date)) / 864e5 <= 30 && leftOf(e) !== 0).sort((a, b) => String(b.given || b.date).localeCompare(String(a.given || a.date)));
  let fix = []; try { fix = S.bank.filter(q => !q.retired).map(q => ({q, r:quality(q.id)})).filter(x => x.r.verdict === 'replace' || x.r.verdict === 'revise').sort((a, b) => (a.r.verdict === 'replace' ? 0 : 1) - (b.r.verdict === 'replace' ? 0 : 1)); } catch {}
  let hasRes = false; try { hasRes = Object.values(S.grades).some(x => x && (x.students || []).length) && masteryData().n > 0; } catch {}
  const A = (act, ic, label, sub, extra = '') => `<button class="hm-a" data-act="${act}"${extra}>${homeIc(ic)}<span><b>${label}</b><small>${sub}</small></span></button>`;
  // count tests the way the library lists them: one test given to five periods is one test with five copies, not five tests
  const fams = l => typeof libFamilies === 'function' ? libFamilies(l).length : l.length;
  const nMine = fams(S.history.filter(e => e.config && !e.archived)) + ((S.meta.drafts || []).length), nWait = fams(waiting);
  const T = (act, ic, label, sub, extra = '', main = false) => `<button class="hm-t${main ? ' main' : ''}" data-act="${act}"${extra}><span class="hm-t-ic">${homeIc(ic)}</span><b>${label}</b><small>${sub}</small></button>`;
  const more = (n, ws) => n > 0 ? `<button class="hm-pill hm-all" data-act="ws" data-ws="${ws}">${n} more</button>` : '';
  const step = (n, name, body, cls = '') => `<div class="hm-step${cls}"><h3 class="hm-sh"><span class="hm-n" aria-hidden="true">${n}</span>${name}</h3>${body}</div>`;
  // "Working on" is work not given yet: leave out every copy of a test that any period was given or graded (a period copy
  // re-saved after grading is still done), and the other copies of the test open in the generator
  const famKey = e => typeof libFamKey === 'function' ? libFamKey(e) : 'id:' + e.id;
  const doneFams = new Set(S.history.filter(e => e.config && (e.given || graded(e.config.seed))).map(famKey));
  const curDone = !!(lib && doneFams.has(famKey(lib))); // the test open in the generator was already given or graded
  if (lib) doneFams.add(famKey(lib));
  const cur = g.count && !curDone;
  const waitIds = new Set(waiting.map(e => e.id)), recent = S.history.filter(e => e.config && !e.archived && e.id !== S.ui.libId && !waitIds.has(e.id) && !doneFams.has(famKey(e))).sort((a, b) => String(b.updated || b.date).localeCompare(String(a.updated || a.date))).filter((e, i, l) => l.findIndex(x => famKey(x) === famKey(e)) === i).slice(0, cur ? 1 : 2);
  // No greeting or counts: the page opens on the work. A backup or sync problem is the only thing above it.
  const bk = homeBackup();
  box.innerHTML = `<h1 class="sr-only">Home</h1>${bk ? `<p class="hm-alert">${bk}</p>` : ''}
    <div class="hm-body"><div class="hm-mainc">
    <section class="hm-week" aria-labelledby="hm-wk">
      <div class="hm-wh"><h2 class="sr-only" id="hm-wk">Teaching</h2>${homeCoursesHTML()}<select class="inp hm-unit" id="hm-unit" aria-label="The unit you are teaching"><option value="">All units</option>${homeUnitOpts(units, u)}</select><span class="hm-uinfo"${u ? ` title="${esc(homeUnitInfo(u))}"` : ''}>${u ? esc(homeUnitInfo(u)) : 'Pick your unit and every button below starts with it.'}</span>${myCourses().length ? '' : `<button class="hm-chip hm-setc" data-act="courses">${homeIc('gear')}Set up your courses</button>`}<span class="hm-wmore">${menuHTML(`More for ${u || 'your unit'}`, [['bell', 'Bell ringer', 'Three quick review problems', du], ['board', 'Board problem', 'One problem on the projector, new numbers each time', ''], ['doc-new', 'Homework set', 'A printed set for tonight', ' data-t="homework"' + du], ['study-guide', 'Study guide', 'A review sheet with its key', du]].concat(typeof perList === 'function' && perList().length > 1 ? [['per-build', 'Unit test for all my periods', 'Versions for every period in one step', ' data-test-only="1"']] : []).concat(hasRes ? [['reteach', 'Reteach quiz', 'The questions your classes missed most', '']] : []).concat(typeof CS !== 'undefined' && CS.on ? [['team', 'Team tests', 'Tests you share with colleagues', '']] : []), false, {sm:true, right:true})}</span></div>
      ${homePlanHTML()}
      <h3 class="sr-only">What do you want to do?</h3>
      <div class="hm-tasks">
        ${T('mt-new', 'test', 'Make a test', 'Blank, from a past test, or a ready-made one', du, true)}
        ${T('my-tests', 'guide', 'Reuse a past test', nMine ? `${nMine} test${nMine === 1 ? '' : 's'}: copy with new numbers or for next year` : 'Copy one with new numbers or for next year')}
        ${T('practice', 'practice', 'Practice for tonight', 'A page students open on any device', du)}
        ${T('gm-new', 'game', 'Run a review game', 'Board, relay or race on the projector', du)}
        ${T('ws', 'grade', 'Grade a stack', waiting.length ? `${nWait} test${nWait === 1 ? '' : 's'} waiting: type, scan or import` : 'Type, scan or import scores', ' data-ws="grade"')}
      </div>
    </section>
    <section class="hm-tools hm-room" aria-labelledby="hm-rm"><h2 class="sr-only" id="hm-rm">Your classroom</h2><div class="hm-tgrid">${[['seating', 'seat', 'Seating charts', 'New charts that avoid past partners'], ['class-tools', 'board', 'Board tools', 'Group leaders, random groups, timer, noise meter'], ['rosters', 'roster', 'Classes', 'Class lists for each period']].map(([a, ic, l, sub]) => `<button class="hm-tool" data-act="${a}"><span class="hm-tool-ic">${homeIc(ic)}</span><span><b>${l}</b><small>${sub}</small></span></button>`).join('')}</div></section>
    </div><aside class="hm-rail">
    ${cur || recent.length || waiting.length || fix.length ? `<section class="hm-pick" aria-labelledby="hm-pk"><h2 class="sr-only" id="hm-pk">Pick up where you left off</h2><div class="hm-cols">
      ${cur || recent.length ? `<div class="hm-card"><h3 class="hm-ch">Working on</h3>${cur ? `<div class="hm-li hm-cur"><span class="min-w-0"><b class="block">${esc(S.config.title || 'Untitled')}</b><span class="help">${esc(docName(S.config))} · ${g.count} question${g.count === 1 ? '' : 's'}${(S.config.docType || 'test') === 'test' ? ` · ${S.gen.length} version${S.gen.length === 1 ? '' : 's'}` : ''}${S.config.courseLevel ? ' · ' + esc((levelOf(S.config) || {}).name) : ''} · ${lib ? 'saved' : 'not saved yet'}</span></span><span class="hm-btns"><button class="btn sm" data-act="ws" data-ws="gen">Open</button>${(S.config.docType || 'test') === 'test' ? '<button class="btn sm" data-act="give-test">Give it</button>' : ''}</span></div>` : ''}${recent.map(e => `<div class="hm-li"><span class="min-w-0"><b class="block truncate">${esc(e.title)}</b><span class="help">saved ${esc(fmtDate(e.updated || e.date))}</span></span><button class="btn sm" data-act="home-open" data-id="${esc(e.id)}">Open</button></div>`).join('')}</div>` : ''}
      ${waiting.length ? `<div class="hm-card"><h3 class="hm-ch">Waiting to be graded</h3>${ homeWaitGroups(waiting).slice(0, 3).map(G => `<div class="hm-li"><span class="min-w-0"><b class="block truncate">${esc(G.t)}</b><span class="help">${G.es[0].className ? esc(G.es[0].className) + ' · ' : ''}${G.es[0].given ? 'given ' + esc(fmtDate(G.es[0].given)) : 'saved ' + esc(fmtDate(G.es[0].date))}</span>${G.es.length > 1 ? `<span class="hm-cps"><span class="help">Grade</span>${G.es.map(e => `<button class="hm-pill" data-act="home-grade" data-id="${esc(e.id)}" title="Grade ${esc(e.title)}${leftOf(e) > 0 && gradedNames(e.config.seed).size ? ` (${leftOf(e)} still to grade)` : ''}">${esc(G.lab(e))}${leftOf(e) > 0 && gradedNames(e.config.seed).size ? ` · ${leftOf(e)} left` : ''}</button>`).join('')}</span>` : ''}</span>${G.es.length > 1 ? '' : `<button class="btn sm" data-act="home-grade" data-id="${esc(G.es[0].id)}">Grade</button>`}</div>`).join('') + more(homeWaitGroups(waiting).length - 3, 'grade')}</div>` : ''}
      ${fix.length ? `<div class="hm-card"><h3 class="hm-ch">Questions to look at</h3>${ fix.slice(0, 3).map(({q, r}) => `<div class="hm-li"><span class="min-w-0"><b class="block truncate">${esc(q.title)}</b><span class="help">${r.verdict === 'replace' ? 'Replace' : 'Revise'}${r.p != null ? ` · ${Math.round(r.p * 100)}% right` : ''}${r.issues && r.issues[0] ? ' · ' + esc(String(r.issues[0].text || r.issues[0]).split(/[:.] /)[0].slice(0, 50)) : ''}</span></span><button class="btn sm" data-act="home-q" data-id="${esc(q.id)}">Open</button></div>`).join('') + more(fix.length - 3, 'data')}</div>` : ''}
    </div></section>` : ''}
    ${typeof nyHomeHTML === 'function' ? nyHomeHTML() : ''}
    ${typeof ssHomeHTML === 'function' ? ssHomeHTML() : ''}
    </aside></div>`;
  const sel = $('#hm-unit', box);
  if (sel) sel.onchange = () => { setTeachUnit(sel.value); renderHome(); const s = $('#hm-unit'); if (s) s.focus(); };
}
/* ---------- Today's plan on Home: the lesson plan for the course picked on Home, today or the next school day ---------- */
// A plan's unit is typed text ("Work and Energy", "Energy"); find the bank unit it means
function homeBankUnit(t){ const n = x => String(x || '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim(), want = n(t); if (!want) return '';
  const us = homeUnits(); return us.find(u => n(u) === want) || us.find(u => n(u).startsWith(want) || want.startsWith(n(u))) || us.find(u => n(u).includes(want)) || ''; }
// The day Home shows: today until 3 PM on a school day, else the next school day (Friday evening shows Monday)
function homePlanDay(){ if (typeof plSchool !== 'function') return ''; const now = new Date(); let s = plISO(now);
  if (!plSchool(s) || now.getHours() >= 15) { s = plAdd(s, 1); for (let i = 0; i < 21 && !plSchool(s); i++) s = plAdd(s, 1); }
  return plSchool(s) ? s : ''; }
function homePlan(){
  if (typeof plData !== 'function') return null;
  const cs = plCourses(), k = cs.includes(homeCourse()) ? homeCourse() : cs[0], P = plData(), b = P.plans[k];
  if (!b || !isObj(b.days) || !Object.keys(b.days).length) return null;
  const s = homePlanDay(); if (!s) return null;
  const d = b.days[s] || {}, uu = plUnitOf(b, s), unit = homeBankUnit(uu.u);
  // the next test or quiz in this unit, up to 8 weeks ahead
  let next = null; for (const t of plSchoolDays(s, plAdd(s, 56))){ const x = b.days[t]; if (t === s && x && x.type === 'test') continue; if (x && (x.type === 'test' || x.type === 'quiz')){ const tu = plUnitOf(b, t).u; if (!uu.u || !tu || tu === uu.u){ next = {s:t, type:x.type, n:plSchoolDays(s, t).length - 1}; } break; } }
  return {k, s, d, u:uu.u, unit, next, type:(P.types.find(t => t.k === d.type) || {}).n || ''};
}
function homePlanHTML(){
  const h = homePlan(); if (!h) return '';
  const {k, s, d, unit, next} = h, now = plISO(new Date());
  const day = s === now ? 'Today' : s === plAdd(now, 1) ? 'Tomorrow' : PL_DOW[(plDate(s).getDay() + 6) % 7];
  const empty = plEmpty(d), first = t => String(t || '').split('\n').map(x => (typeof rtLine === 'function' ? rtLine(x) : x).trim()).filter(Boolean)[0] || '';
  // links in Resources and Homework become pills that open in a new tab
  // files show by name with their icon, like the chips in the planner
  const files = typeof plDayFiles === 'function' ? plDayFiles(d, undefined, plBook(k), s) : [];
  const urls = [...new Set((String(d.res || '') + '\n' + String(d.hw || '')).match(/https?:\/\/[^\s<>"')]+/g) || [])].filter(u => !files.some(x => x.u === u)).slice(0, 6);
  const pill = u => { const fk = typeof plFileKind === 'function' ? plFileKind(u) : {label:u}; return `<a class="hm-pill hm-plink hm-file" href="${esc(u)}" target="_blank" rel="noopener" title="${esc(u)}">${typeof plFileIcon === 'function' ? plFileIcon(u) : ''}<span>${esc(fk.label)}</span></a>`; };
  const fpill = x => `<a class="hm-pill hm-plink hm-file" href="${esc(x.u)}" target="_blank" rel="noopener" title="${esc(x.name)}">${plFileIcon(x.u, x.t)}<span>${esc(x.name)}</span></a>`;
  const bits = [h.type, h.u && (d.topic ? `${h.u}: ${first(d.topic)}` : h.u)].filter(Boolean);
  const line = (l, t) => t ? `<div class="hm-pl-r"><span>${l}</span><span>${esc(t)}</span></div>` : '';
  const nextTxt = next ? `${next.type === 'test' ? 'Test' : 'Quiz'} ${PL_DOW[(plDate(next.s).getDay() + 6) % 7]} ${plMD(next.s)}${next.n ? ` · ${next.n} school day${next.n === 1 ? '' : 's'} before it` : ''}` : '';
  const sw = unit && unit !== teachUnit() ? `<button class="hm-pill" data-act="hm-plan-unit" data-u="${esc(unit)}">Use ${esc(unit)}</button>` : '';
  // the day's own files and pages as chips; what you can do with the day as buttons in its header
  const chips = `${typeof plLinkPills === 'function' ? plLinkPills(k, s, d, 'hm-pill') : ''}${(typeof plPracOf === 'function' ? ['res', 'hw'] : []).flatMap(f => plPracOf(d, f).map((p, i) => { const rec = plPracRec(p.sid); return rec ? `<button class="hm-pill" data-act="hm-plan-prac" data-k="${esc(k)}" data-d="${s}" data-f="${f}" data-i="${i}">${esc(plPracName(rec.title || p.t || 'Practice page'))}</button>` : ''; })).join('')}${files.slice(0, 8).map(fpill).join('')}${urls.map(pill).join('')}`;
  const acts = `${sw.replace('hm-pill', 'btn sm')}${unit && plTaught(unit) ? `<button class="btn sm" data-act="hm-plan-quiz" data-k="${esc(k)}" title="A quiz on the topics your plans name since the last test or quiz, filled for each course">Quiz on what I taught</button>` : ''}${empty || typeof ctOpen !== 'function' ? '' : `<button class="btn sm" data-act="hm-plan-class" data-k="${esc(k)}" data-d="${s}" title="The day’s lesson structure as a countdown, with its bell ringer, board problem, practice link and links one click away">Start class</button>`}<button class="btn sm" data-act="hm-plan-open" data-k="${esc(k)}" data-d="${s}">${empty ? 'Plan it' : 'Open the plan'}</button>`;
  return `<div class="hm-plan" aria-label="${day}’s plan">
    <div class="hm-pl-h"><b>${day} ${plMD(s)}</b>${myCourses().length > 1 ? `<span class="help">${esc(plCourseName(k))}</span>` : ''}${bits.length ? `<span class="hm-pl-t">${esc(bits.join(' · '))}</span>` : ''}${nextTxt ? `<span class="hm-pl-next">${esc(nextTxt)}</span>` : ''}<span class="hm-pl-btns">${acts}</span></div>
    ${empty ? `<p class="help m-0">No plan for this day yet.</p>` : line('Objective', first(d.obj)) + line('Homework', first(d.hw))}
    ${unit && plTaught(unit) ? line('Taught so far', plTaught(unit).join(', ')) : ''}
    ${chips ? `<div class="hm-pl-a">${chips}</div>` : ''}</div>`;
}
// A day's Topic box names a bank topic when it holds the topic's name or one part of it ("Kinetic energy" for
// "Kinetic energy and the work-energy theorem"). Shared by "Taught so far" and "Quiz from what I taught".
const plTNorm = x => ' ' + String(x || '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
const plTParts = t => plTNorm(t).split(/ and |,/).map(x => x.replace(/^\s*the\s+/, ' ').trim()).filter(x => x.length > 2);
const plTNamed = (unit, said) => topicsOf(unit, S.bank.filter(q => !q.retired && (q.topic || 'General') === unit)).filter(t => plTParts(t).some(p => said.some(x => x.includes(' ' + p + ' '))));
// Taught so far: the topics of the unit your plans are in today that a day's Topic box has named, up to today. null when the plans don't say.
function plTaught(unit){
  if (typeof plData !== 'function' || !unit) return null;
  const cs = plCourses(), k = cs.includes(homeCourse()) ? homeCourse() : cs[0], b = plData().plans[k];
  if (!b || !isObj(b.days)) return null;
  const today = plISO(new Date());
  if (homeBankUnit(plUnitOf(b, today).u) !== unit) return null; // only the unit being taught now; past units keep every topic
  const said = Object.keys(b.days).filter(s => s <= today && String(b.days[s].topic || '').trim() && homeBankUnit(plUnitOf(b, s).u) === unit).map(s => plTNorm(b.days[s].topic));
  if (!said.length) return null;
  const hit = plTNamed(unit, said);
  return hit.length ? hit : null;
}
// Quiz from what I taught: the bank topics one course's plans name from one date to another (both included), in the order they were
// first taught, each with its bank unit: [{unit, topic, s}]. Days of several units give topics from each.
function plTaughtRange(k, from, to){
  if (typeof plData !== 'function' || !from || !to) return [];
  const b = plData().plans[k]; if (!b || !isObj(b.days)) return [];
  const out = [], seen = new Set();
  Object.keys(b.days).filter(s => s >= from && s <= to && String(b.days[s].topic || '').trim()).sort().forEach(s => {
    const unit = homeBankUnit(plUnitOf(b, s).u); if (!unit) return;
    plTNamed(unit, [plTNorm(b.days[s].topic)]).forEach(t => { const key = unit + '|' + t; if (!seen.has(key)){ seen.add(key); out.push({unit, topic:t, s}); } }); });
  return out;
}
// Midterm or final: the bank units one course's plans are in from one date to another, in the order they were taught
function plUnitsRange(k, from, to){
  if (typeof plData !== 'function' || !from || !to) return [];
  const b = plData().plans[k]; if (!b || !isObj(b.days)) return [];
  const out = []; plSchoolDays(from, to, k).forEach(s => { if (!b.days[s] || plEmpty(b.days[s])) return; const u = homeBankUnit(plUnitOf(b, s).u); if (u && !out.includes(u)) out.push(u); });
  return out;
}
// The first planned day of the school year a course is in (school years start in July), for a final's default span
function plYearStart(k){
  const today = plISO(new Date()), y = +today.slice(0, 4) - (+today.slice(5, 7) < 7 ? 1 : 0), start = y + '-07-01';
  const b = typeof plData === 'function' ? plData().plans[k] : null, ds = b && isObj(b.days) ? Object.keys(b.days).filter(s => s >= start && s <= today && !plEmpty(b.days[s])).sort() : [];
  return ds[0] || start;
}
// The days a quiz on what was taught covers by default: from the day after the last test or quiz in that course's plans
// (up to 12 weeks back) to the newest day up to today that names a topic. Without an earlier test or quiz, the 4 weeks before.
function plTaughtSpan(k){
  const today = plISO(new Date()), b = typeof plData === 'function' ? plData().plans[k] : null, days = b && isObj(b.days) ? b.days : {};
  let from = plAdd(today, -28);
  for (let s = plAdd(today, -1), i = 0; i < 84; i++, s = plAdd(s, -1)){ const t = (days[s] || {}).type; if (t === 'test' || t === 'quiz'){ from = plAdd(s, 1); break; } }
  const named = Object.keys(days).filter(s => s >= from && s <= today && String(days[s].topic || '').trim()).sort();
  return {from, to:named.length ? named[named.length - 1] : today};
}
// When Home shows a new day's plan, the unit in that plan becomes the one every button starts with (once a day, so picking another unit sticks)
function homePlanUnit(){ const h = homePlan(); if (!h || !h.unit) return; const key = h.k + '|' + h.s; if (S.meta.hmPlanDay === key) return;
  S.meta.hmPlanDay = key; if (h.unit !== teachUnit()) setTeachUnit(h.unit); else saveSoon(); }
Object.assign(ACT, {
  'hm-plan-unit':b => { setTeachUnit(b.dataset.u); renderHome(); },
  'hm-plan-prac':b => { S.ui.planCourse = b.dataset.k; plPracOpen(b.dataset.d, b.dataset.f, +b.dataset.i); },
  'hm-plan-class':b => { S.ui.planCourse = b.dataset.k; ctOpen(b.dataset.d); },
  'hm-plan-quiz':b => bpDialog({taught:b.dataset.k}),
  'hm-plan-open':b => { S.ui.planCourse = b.dataset.k; S.ui.planWeek = plMonday(b.dataset.d); setWs('plan'); },
});
function setTeachUnit(u){
  S.meta.unit = u || '';
  const hc = homeCourse(); if (hc){ S.meta.unitBy = Object.assign({}, S.meta.unitBy, {[hc]:u || ''}); }
  // the board follows the unit you're teaching
  if (typeof bdPrefs === 'function' && hc){ bdPrefs().course = hc; }
  if (u && typeof bdPrefs === 'function'){ const m = bdPrefs(); m.topics = [u]; if (typeof BD !== 'undefined'){ BD.deck = []; BD.cur = null; } }
  saveSoon();
}
// Open a saved test without losing unsaved work in the generator
async function openLibSafe(e, mode){ if (!e) return false; if (!await keepCurrent()) return false; openFromLibrary(e, mode); return true; }
Object.assign(ACT, {
  'home-grade':b => openLibSafe(libById(b.dataset.id), 'grade'),
  'home-open':b => openLibSafe(libById(b.dataset.id), 'open'),
  'hm-course':b => { S.meta.homeCourse = b.dataset.k; S.meta.unit = (S.meta.unitBy || {})[b.dataset.k] || ''; setTeachUnit(S.meta.unit); renderHome(); const x = $(`[data-act="hm-course"][data-k="${b.dataset.k}"]`); if (x) x.focus(); },
  'home-q':b => { setWs('bank'); ACT['go-q']({dataset:{id:b.dataset.id}}); },
});


/* ---------- Courses I teach: the courses, their units, and which class periods take which course ---------- */
const myCourses = () => ((S.meta && S.meta.courses) || []).filter(k => COURSES[k]);
// the course picked on Home; new tests and games start at that level
const homeCourse = () => { const k = S.meta && S.meta.homeCourse, m = myCourses(); return m.includes(k) ? k : m.length === 1 ? m[0] : ''; };
// The course a new study guide, homework set, test or practice page is for: the course picked on Home, else the one teaching the unit
function courseFor(units){ const m = myCourses(); if (!m.length) return ''; const hc = homeCourse(); if (hc) return hc;
  const u = (units && units[0]) || teachUnit(), by = S.meta.unitBy || {};
  return (u && (m.find(k => by[k] === u) || m.find(k => courseUnits(k, S.meta).includes(u)))) || m[0]; }
// A course menu for those dialogs, once the teacher has set up the courses they teach
const courseSelHTML = (id, k) => myCourses().length ? F('Course', `<select class="inp" id="${id}">${myCourses().map(c => `<option value="${c}"${c === k ? ' selected' : ''}>${esc(COURSES[c].name)}</option>`).join('')}<option value=""${k ? '' : ' selected'}>No course (no level hints or parts)</option></select>`) : '';
const coursePeriods = k => Object.entries((S.meta && S.meta.perCourse) || {}).filter(([, v]) => v === k).map(([p]) => p);
// a good first guess at a class's course from its name ("P3 Honors", "AP Physics 1")
function courseGuess(name, keys){ const s = String(name || '').toLowerCase(), has = k => keys.includes(k) ? k : '';
  if (/\bap\b|advanced placement/.test(s)) return (/\bc\b|calc|mech|e\s*&\s*m/.test(s) && has('apc')) || (/\b2\b|\bii\b/.test(s) && has('ap2')) || has('ap1') || keys.find(isApKey) || '';
  if (/hon|\bh\b/.test(s)) return has('honors'); if (/reg|cp|college prep|acad/.test(s)) return has('regular'); return keys.length === 1 ? keys[0] : ''; }
async function coursesDialog(first){
  const all = [...new Set(UNIT_ORDER.concat(unitsOf(S.bank)))];
  const st = {courses:myCourses().slice(), units:clone((S.meta.courseUnits) || {}), periods:ppPers(S.meta.periods), per:Object.assign({}, S.meta.perCourse || {}), names:Object.assign({}, COURSE_OWN)};
  const namesHTML = () => st.courses.length ? `<div class="cr-nl">${st.courses.map(k => `<label class="cr-nm"><span>${esc(COURSE_STD[k].name)}</span><input class="inp cr-nk" data-k="${k}" maxlength="40" autocomplete="off" placeholder="${esc(COURSE_STD[k].short)}" value="${esc(st.names[k] || '')}" aria-label="Your name for ${esc(COURSE_STD[k].name)}"></label>`).join('')}</div><span class="help">Leave a box empty to keep the standard name. Your names show in level menus, on Home, on games and on reference sheets.</span>` : '<p class="help m-0">Pick a course above to name it.</p>';
  const unitsFor = k => Array.isArray(st.units[k]) ? st.units[k] : COURSES[k].units;
  const card = k => { const c = COURSES[k], on = st.courses.includes(k); return `<label class="cr-c${on ? ' on' : ''}"><input type="checkbox" class="cr-k" value="${k}"${on ? ' checked' : ''}><span><b>${esc(COURSE_STD[k].name)}</b><small>${c.ap ? `${c.ap_units.length} AP units, AP equation sheet` : `${c.units.length} units, PA STEELS`}</small></span></label>`; };
  const unitsHTML = () => st.courses.map(k => { const u = unitsFor(k), c = COURSES[k];
    return `<details class="cr-u"><summary><b>Units in ${esc(c.name)}</b> <span class="help">${u.length} of ${all.length}${Array.isArray(st.units[k]) ? ', changed' : ''}</span></summary>
      ${c.ap ? `<p class="help m-0 cr-ap">${c.ap_units.map(a => `Unit ${a[0]}: ${esc(a[1])}`).join('; ')}</p>` : ''}
      <div class="cr-ul">${all.map(t => `<label class="cr-ui"><input type="checkbox" class="cr-uk" data-k="${k}" value="${esc(t)}"${u.includes(t) ? ' checked' : ''}><span>${esc(t)}</span></label>`).join('')}</div>
      ${Array.isArray(st.units[k]) ? `<button type="button" class="linkbtn cr-reset" data-k="${k}">Use the standard ${esc(c.short)} units</button>` : ''}</details>`; }).join('') || '<p class="help m-0">Pick a course above to see its units.</p>';
  // a period typed over another one ("1, 2, 3" to "1, 2, 5") is a rename: its course and its class come along
  const p0 = st.periods.slice(), renames = () => { const m = new Map(); if (st.periods.length === p0.length) p0.forEach((p, i) => { const q = st.periods[i]; if (q !== p && !st.periods.includes(p) && !p0.includes(q)) m.set('Period ' + p, 'Period ' + q); }); return m; };
  // a class that is one of the periods ("P3 Honors" for Period 3) isn't listed twice
  const classes = () => { const ren = renames(), L = st.periods.map(p => 'Period ' + p), mine = new Set(L.map(rosterForPeriod).filter(Boolean));
    return [...new Set(L.concat(S.rosters.filter(r => !mine.has(r)).map(r => r.name).filter(n => n && !ren.has(n))))]; };
  const perHTML = () => { const L = classes(); if (!st.courses.length) return ''; if (!L.length) return '<p class="help m-0">Type your periods above, or add classes in Settings, Classes and rosters.</p>';
    return `<div class="cr-pl">${L.map(p => { const v = st.courses.includes(st.per[p]) ? st.per[p] : (st.per[p] === undefined ? courseGuess(p, st.courses) : '');
      return `<label class="cr-pr"><span>${esc(p)}</span><select class="inp cr-pk" data-p="${esc(p)}"><option value="">No course</option>${st.courses.map(k => `<option value="${k}"${v === k ? ' selected' : ''}>${esc(st.names[k] || COURSE_STD[k].name)}</option>`).join('')}</select></label>`; }).join('')}</div>`; };
  const r = await modal({title:first ? 'What do you teach?' : 'Courses I teach', wide:true,
    body:`<div class="grid gap-4 cr">
      <p class="help m-0">Pick every course you teach. Menus, unit lists, games and practice pages follow them. Other units move to the bottom of lists.</p>
      <fieldset class="fld"><legend class="fld-l">My courses</legend><div class="cr-grid">${Object.keys(COURSES).map(card).join('')}</div></fieldset>
      <details class="dn-more"><summary>More: your names for the courses, and the units each one covers</summary><div class="grid gap-4 pt-2">
      <fieldset class="fld"><legend class="fld-l">What you call each course <span class="help">(optional)</span></legend><div id="cr-names">${namesHTML()}</div></fieldset>
      <fieldset class="fld"><legend class="fld-l">Units each course covers <span class="help">(open one to change it)</span></legend><div id="cr-units" class="grid gap-2">${unitsHTML()}</div></fieldset></div></details>
      <fieldset class="fld"><legend class="fld-l">Class periods</legend>
        <label class="fld m-0"><span class="help">Your periods, separated by commas</span><input class="inp" id="cr-per" autocomplete="off" maxlength="300" placeholder="For example: 1, 2, 4, 6, 7" value="${esc(st.periods.join(', '))}"></label>
        <div id="cr-pers">${perHTML()}</div><span class="help">Home shows each course’s unit with its periods. Grading, seating charts and board tools list them in this order.</span></fieldset></div>`,
    onOpen:root => {
      const keepN = () => $$('.cr-nk', root).forEach(i => { st.names[i.dataset.k] = i.value.trim(); });
      const keep = () => { keepN(); $$('.cr-pk', root).forEach(s => { st.per[s.dataset.p] = s.value; }); };
      const redraw = () => { keep(); $('#cr-units', root).innerHTML = unitsHTML(); $('#cr-pers', root).innerHTML = perHTML(); $('#cr-names', root).innerHTML = namesHTML(); };
      root.addEventListener('change', ev => { const t = ev.target;
        if (t.classList.contains('cr-k')){ st.courses = Object.keys(COURSES).filter(k => $(`.cr-k[value="${k}"]`, root).checked); t.closest('.cr-c').classList.toggle('on', t.checked); redraw(); }
        else if (t.classList.contains('cr-uk')){ const k = t.dataset.k; st.units[k] = $$(`.cr-uk[data-k="${k}"]`, root).filter(c => c.checked).map(c => c.value);
          if (st.units[k].join('|') === COURSES[k].units.join('|')) delete st.units[k];
          const s = t.closest('details').querySelector('summary .help'); if (s) s.textContent = `${unitsFor(k).length} of ${all.length}${Array.isArray(st.units[k]) ? ', changed' : ''}`; }
        else if (t.classList.contains('cr-pk')) st.per[t.dataset.p] = t.value; });
      root.addEventListener('click', ev => { const b = ev.target.closest('.cr-reset'); if (b){ delete st.units[b.dataset.k]; redraw(); } });
      root.addEventListener('input', ev => { if (ev.target.classList.contains('cr-nk')){ keep(); $('#cr-pers', root).innerHTML = perHTML(); } });
      $('#cr-per', root).addEventListener('input', ev => { keep(); st.periods = ppPers(ev.target.value); renames().forEach((nu, old) => { if (st.per[nu] === undefined && st.per[old] !== undefined) st.per[nu] = st.per[old]; }); $('#cr-pers', root).innerHTML = perHTML(); });
    },
    actions:[{label:first ? 'Skip for now' : 'Cancel', value:null}, {label:'Save courses', kind:'primary', run:root => { $$('.cr-pk', root).forEach(s => { st.per[s.dataset.p] = s.value; }); $$('.cr-nk', root).forEach(i => { st.names[i.dataset.k] = i.value.trim(); }); return true; }}]});
  if (!r) return;
  renames().forEach((nu, old) => { const ro = S.rosters.find(x => x.name === old); if (ro && !rosterForPeriod(nu)) ro.name = nu; });
  S.meta.courses = st.courses;
  const cu = {}; st.courses.forEach(k => { if (Array.isArray(st.units[k])) cu[k] = st.units[k].filter(t => all.includes(t)); }); S.meta.courseUnits = cu;
  S.meta.periods = st.periods;
  const nm = {}; Object.keys(st.names).forEach(k => { const v = String(st.names[k] || '').replace(/\s+/g, ' ').trim().slice(0, 40); if (COURSES[k] && v && v !== COURSE_STD[k].name && v !== COURSE_STD[k].short) nm[k] = v; }); S.meta.courseNames = nm;
  const pc = {}, live = new Set(classes()); Object.entries(st.per).forEach(([p, k]) => { if (live.has(p) && st.courses.includes(k)) pc[p] = k; });
  // a period's class with its own name ("P1", "P3 Honors") keeps the period's course, so its grades still filter by course
  st.periods.forEach(p => { const k = pc['Period ' + p], ro = rosterForPeriod('Period ' + p); if (k && ro && ro.name) pc[ro.name] = k; }); S.meta.perCourse = pc;
  if (!st.courses.includes(S.meta.homeCourse)) S.meta.homeCourse = st.courses[0] || '';
  coursesApply(S.meta);
  // a test or game made for the old "AP" level moves to the AP course you teach
  const cur = COURSE_LEVELS.map(x => x[0]), fix = k => !k || cur.includes(k) ? k : k === 'ap' ? (cur.find(isApKey) || '') : isApKey(k) && cur.includes('ap') ? 'ap' : '';
  S.config.courseLevel = fix(S.config.courseLevel || ''); (S.games || []).forEach(g => { if (g.opts && g.opts.level) g.opts.level = fix(g.opts.level); });
  S.dirty = true; saveSoon(); regen(); setWs(S.ui.ws);
  toast(st.courses.length ? `Set up for ${st.courses.map(k => COURSES[k].name).join(', ')}` : 'Showing Regular, Honors and AP', 'success');
}
ACT.courses = () => coursesDialog();

/* ---------- A reference sheet for each course ---------- */
// Each course's equation sheet. Practice pages show a student the sheet for their period's course, so an Honors
// student sees the Honors equations and a Regular student never does. Printed tests can use it from the Ref sheet tab.
const COURSE_REF_DEF = {regular:['constants', 'kinematics', 'forces', 'energy', 'momentum', 'circuits'], honors:['constants', 'kinematics', 'forces', 'energy', 'momentum', 'circuits', 'rotation'], ap:['ap1'], ap1:['ap1'], ap2:['ap2'], apc:['apcm', 'apce']};
const courseName = k => COURSES[k] ? COURSES[k].name : k === 'ap' ? 'AP Physics' : String(k || '');
const refCourses = () => { const m = myCourses(); return m.length ? m : ['regular', 'honors', 'ap']; };
function courseRef(k){
  const own = S.meta && S.meta.courseRef && S.meta.courseRef[k], def = COURSE_REF_DEF[k] || COURSE_REF_DEF.regular;
  return {blocks:own && Array.isArray(own.blocks) ? own.blocks.filter(b => REF_BLOCKS[b]) : def.slice(), title:(own && own.title) || '', text:(own && own.text) || '', off:own && own.off && typeof own.off === 'object' ? own.off : {}, own:!!own};
}
// what a practice page carries for a course: block keys, and the course's own lines as [title, lines]
function courseRefData(k){ const c = courseRef(k), lines = String(c.text || '').split('\n').map(l => l.trim()).filter(Boolean), o = {};
  c.blocks.forEach(b => { const l = refOffList(c.off, b).filter(x => REF_BLOCKS[b].lines.some(y => y.trim() === x)); if (l.length) o[b] = l; });
  return Object.assign({b:c.blocks}, Object.keys(o).length ? {o} : {}, lines.length ? {x:[c.title || 'More equations', lines]} : {}); }
function courseSheetBlocks(k){ const d = courseRefData(k); return d.b.map(b => ({title:REF_BLOCKS[b].title, lines:refKeep(REF_BLOCKS[b].lines, (d.o || {})[b] || [])})).filter(b => b.lines.length).concat(d.x ? [{title:d.x[0], lines:d.x[1]}] : []); }
function courseSheetHTML(k, G){
  const bl = courseSheetBlocks(k); if (!bl.length) return '<p class="help m-0">No equations on this sheet yet. Tick a block or add your own lines.</p>';
  return `<div class="refsheet own"><h3>${esc(courseName(k))} reference sheet</h3><div class="ref-grid">${bl.map(b => `<div class="ref-block${b.lines.length > 12 ? ' long' : ''}"><h4>${esc(b.title)}</h4><ul>${b.lines.map(l => `<li>${refLineHTML(gText(l, G))}</li>`).join('')}</ul></div>`).join('')}</div></div>`;
}
// Each equation as a switch, like the part switches on games: on prints, off is left off the sheet
function refToggleHTML(k, lines, offL, act){
  const nOff = lines.filter(l => offL.includes(String(l).trim())).length;
  return `<div class="ref-eqs" role="group" aria-label="Equations">${lines.map((l, i) => { const on = !offL.includes(String(l).trim()); return `<button type="button" class="ref-eq${on ? '' : ' off'}" data-act="${act}" data-k="${esc(k)}" data-i="${i}" aria-pressed="${on}" title="${on ? 'On the sheet. Click to leave it off.' : 'Left off. Click to put it back.'}">${refLineHTML(l)}</button>`; }).join('')}${nOff ? `<button type="button" class="ref-eqall" data-act="${act}-all" data-k="${esc(k)}">Turn all ${nOff === 1 ? 'back on' : `${nOff} back on`}</button>` : ''}</div>`;
}
async function courseRefDialog(start){
  const keys = refCourses(), st = {}; keys.forEach(k => { const c = courseRef(k); st[k] = {blocks:c.blocks.slice(), title:c.title, text:c.text, off:clone(c.off || {})}; });
  let cur = keys.includes(start) ? start : keys[0];
  const G = gOf(S.config), all = Object.keys(REF_BLOCKS);
  const pers = k => coursePeriods(k).map(p => p.replace(/^Period\s+/i, ''));
  const sheetFrom = k => { const was = S.meta.courseRef; S.meta.courseRef = Object.assign({}, was || {}, {[k]:st[k]}); try { return courseSheetHTML(k, G); } finally { S.meta.courseRef = was; } };
  const eqs = () => { const c = st[cur]; if (!c.blocks.length) return ''; return `<span class="fld-l">Equations <span class="help">(click one to leave it off this course’s sheet)</span></span><div class="grid gap-2">${c.blocks.map(b => `<div><div class="help">${esc(REF_BLOCKS[b].title)}</div>${refToggleHTML(b, REF_BLOCKS[b].lines, refOffList(c.off, b), 'crf-eq')}</div>`).join('')}</div>`; };
  const pane = () => { const c = st[cur], ps = pers(cur);
    return `<p class="help m-0">${ps.length ? `Students in ${ps.length === 1 ? 'period' : 'periods'} ${esc(ps.join(', '))} see this sheet in practice.` : `No periods are set to ${esc(courseName(cur))} yet. Match periods to courses in Courses I teach. A practice set made for this course still uses this sheet.`}</p>
      <fieldset class="fld m-0"><legend class="fld-l">Blocks on this sheet</legend><div class="crf-bl">${all.map(b => `<label class="tog"><input type="checkbox" class="crf-b" value="${b}"${c.blocks.includes(b) ? ' checked' : ''}><span>${esc(REF_BLOCKS[b].title)}</span></label>`).join('')}</div></fieldset>
      <div class="fld m-0" id="crf-eqs">${eqs()}</div>
      <div class="grid gap-2"><label class="fld m-0"><span class="fld-l">Title for your own lines</span><input class="inp" id="crf-t" maxlength="60" placeholder="More equations" value="${esc(c.title)}"></label>
      <label class="fld m-0"><span class="fld-l">Your own lines, in LaTeX</span><textarea class="inp mono" id="crf-x" rows="4" spellcheck="false" placeholder="${esc(String.raw`\omega = \frac{\Delta\theta}{\Delta t}`)}">${esc(c.text)}</textarea><span class="help">One formula per line, for example <code>${esc(String.raw`T = 2\pi\sqrt{\frac{L}{g}}`)}</code>. Use <code>${esc(String.raw`\text{…}`)}</code> for words.</span></label></div>
      <div class="crf-prev" id="crf-prev">${sheetFrom(cur)}</div>`; };
  const tabs = () => keys.length > 1 ? `<div class="seg crf-tabs" role="group" aria-label="Course">${keys.map(k => `<button type="button" data-k="${k}" aria-pressed="${k === cur}">${esc(COURSES[k] ? COURSES[k].short : courseName(k))}</button>`).join('')}</div>` : '';
  const grab = root => { const c = st[cur], t = $('#crf-t', root), x = $('#crf-x', root); c.blocks = $$('.crf-b', root).filter(i => i.checked).map(i => i.value); if (t) c.title = t.value.trim(); if (x) c.text = x.value; };
  const r = await modal({title:'Reference sheet for each course', wide:true,
    body:`<div class="grid gap-3 crf"><p class="help m-0">Give each course its own equation sheet. On a practice page, a student who picks their period sees only their course’s sheet.</p>${tabs()}<div id="crf-pane" class="grid gap-3">${pane()}</div></div>`,
    onOpen:root => {
      const prev = () => { grab(root); $('#crf-prev', root).innerHTML = sheetFrom(cur); $('#crf-eqs', root).innerHTML = eqs(); };
      root.addEventListener('click', ev => { const q = ev.target.closest('[data-act="crf-eq"], [data-act="crf-eq-all"]'); if (q){ ev.preventDefault(); ev.stopPropagation(); grab(root); const c = st[cur], k = q.dataset.k;
          if (q.dataset.act === 'crf-eq-all') delete c.off[k]; else { const l = String(REF_BLOCKS[k].lines[+q.dataset.i] || '').trim(), a = refOffList(c.off, k), on = a.includes(l); c.off[k] = on ? a.filter(x => x !== l) : a.concat(l); if (!c.off[k].length) delete c.off[k]; }
          prev(); const f = $(`#crf-eqs [data-k="${k}"][data-i="${q.dataset.i}"]`, root) || $(`#crf-eqs [data-k="${k}"]`, root); if (f) f.focus(); return; }
        const b = ev.target.closest('.crf-tabs button'); if (!b) return; grab(root); cur = b.dataset.k; $$('.crf-tabs button', root).forEach(x => x.setAttribute('aria-pressed', x === b)); $('#crf-pane', root).innerHTML = pane(); });
      root.addEventListener('change', ev => { if (ev.target.classList.contains('crf-b')) prev(); });
      root.addEventListener('input', ev => { if (ev.target.id === 'crf-x' || ev.target.id === 'crf-t') prev(); });
    },
    actions:[{label:'Cancel', value:null}, {label:'Save sheets', kind:'primary', run:root => { grab(root); return true; }}]});
  if (!r) return;
  const out = {};
  keys.forEach(k => { const c = st[k], def = COURSE_REF_DEF[k] || COURSE_REF_DEF.regular, text = String(c.text || '').replace(/\s+$/, '');
    const off = {}; Object.keys(c.off || {}).forEach(b => { if (c.blocks.includes(b) && c.off[b].length) off[b] = c.off[b]; });
    if (c.blocks.join('|') !== def.join('|') || text.trim() || c.title || Object.keys(off).length) out[k] = Object.assign({blocks:c.blocks, title:c.title, text}, Object.keys(off).length ? {off} : {}); });
  Object.entries(S.meta.courseRef || {}).forEach(([k, v]) => { if (!keys.includes(k)) out[k] = v; }); // courses not shown keep their sheets
  S.meta.courseRef = out; S.dirty = true; saveSoon(); if (S.ui.ws === 'gen') regen();
  toast('Reference sheets saved', 'success');
}
ACT['course-ref'] = b => courseRefDialog(b && b.dataset && b.dataset.k);
// the printed test's sheet becomes the course's sheet
ACT['ref-course'] = () => { const k = S.config.courseLevel; if (!k) return; const d = courseRefData(k), r = S.config.ref = S.config.ref || {};
  r.on = true; r.blocks = Object.fromEntries(Object.keys(REF_BLOCKS).map(b => [b, d.b.includes(b)])); r.edits = {};
  r.custom = d.x ? [{title:d.x[0], text:d.x[1].join('\n'), on:true}] : []; S.dirty = true; saveSoon(); regen(); renderCfg(); toast(`Using the ${courseName(k)} sheet`, 'success'); };

/* ---------- AP-style questions: the four free-response kinds and 4-choice multiple choice, each with a point rubric ---------- */
// Starting points written for PhysGen. Change the physics, the numbers and the rubric to fit your unit.
const AP_KINDS = [
  ['mr', 'Mathematical routines', 'Free body diagram, a derivation, a calculation and a claim', 10],
  ['tbr', 'Translation between representations', 'Graphs, an equation, and how they agree', 12],
  ['lab', 'Experimental design and analysis', 'A procedure, a linear graph and error', 10],
  ['qqt', 'Qualitative and quantitative reasoning', 'Reason it out in words, then with an equation', 10],
  ['mc', 'Multiple choice (A to D)', 'One correct answer and three distractors', 1]];
function apTemplate(kind){
  const V = (name, min, max, step, unit, decimals) => ({name, min, max, step, unit, decimals}), C = (label, prompt, expr, units, points, decimals = 2) => ({label, prompt, expr, units, points, decimals, tol:3, tolType:'%', roundMode:'dec'});
  const W = (label, prompt, points, lines = 4, model = '') => ({label, prompt, kind:'short', lines, model, points});
  const T = {
    mr:{title:'AP: Rope pulling a block on a rough floor', topic:'Forces & Dynamics', stem:'A block of mass {m} kg is pulled across a rough, level floor by a rope that pulls at {th}° above the horizontal with a tension of {T} N. The coefficient of kinetic friction between the block and the floor is {mu}.',
      vars:[V('m', 4, 8, 0.5, 'kg', 1), V('T', 30, 50, 2, 'N', 0), V('th', 20, 35, 5, '°', 0), V('mu', 0.2, 0.4, 0.05, '', 2)],
      parts:[W('a', 'Draw and label a free-body diagram for the block. Draw each force as an arrow that starts on the block.', 2, 5, 'Weight down, normal force up, tension up and to the right at the angle, friction to the left.'),
        W('b', 'Derive an expression for the magnitude of the block’s acceleration in terms of m, T, θ, μ and physical constants.', 3, 5, 'a = [T cos θ − μ(mg − T sin θ)] / m'),
        C('c', 'Calculate the magnitude of the block’s acceleration.', '(T*cosd(th) - mu*(m*9.8 - T*sind(th)))/m', 'm/s²', 2),
        W('d', 'The angle of the rope is increased a little while the tension stays the same. Does the friction force on the block increase, decrease or stay the same? Justify your answer using your expression from part (b).', 3, 4, 'Decreases. A larger angle makes T sin θ larger, so the normal force mg − T sin θ is smaller, and friction μF_N is smaller.')],
      rubric:[['Correct forces on the diagram, each labeled and pointing the right way', 2], ['Newton’s second law along the floor, with friction set to μ times the normal force', 1], ['Normal force written as mg − T sin θ', 1], ['Correct expression for the acceleration', 1], ['Numbers substituted into the expression from (b)', 1], ['Correct answer with units', 1], ['Correct claim about friction', 1], ['Reasoning connects the larger angle to the smaller normal force', 1], ['Reasoning uses the expression from (b)', 1]]},
    tbr:{title:'AP: A cart that speeds up, then coasts', topic:'Kinematics', stem:'A cart starts from rest at t = 0 and speeds up at a constant {a} m/s² for {t} s. After that it moves at a constant speed until t = {t2} s.',
      vars:[V('a', 0.5, 2, 0.25, 'm/s²', 2), V('t', 2, 5, 1, 's', 0), V('t2', 8, 12, 1, 's', 0)],
      parts:[W('a', 'Sketch a graph of the cart’s velocity as a function of time from t = 0 to t = {t2} s. Label the time when the motion changes.', 3, 5),
        W('b', 'On a second set of axes, sketch the cart’s position as a function of time for the same time interval.', 3, 5),
        C('c', 'Calculate how far the cart travels while it is speeding up.', '0.5*a*t^2', 'm', 3),
        W('d', 'Explain how the shape of your position graph in part (b) agrees with your velocity graph in part (a).', 3, 4, 'The slope of the position graph is the velocity: it gets steeper while the velocity increases, then becomes a straight line once the velocity is constant.')],
      rubric:[['Velocity graph: straight line up from zero', 1], ['Velocity graph: horizontal line after the change', 1], ['Change labeled at the right time', 1], ['Position graph: curved, getting steeper', 1], ['Position graph: straight line after the change', 1], ['No sharp corner where the motion changes', 1], ['Correct equation for distance from rest', 1], ['Numbers substituted', 1], ['Correct answer with units', 1], ['Says the slope of position is velocity', 1], ['Connects the curved part to increasing velocity', 1], ['Connects the straight part to constant velocity', 1]]},
    lab:{title:'AP: Finding a spring constant', topic:'Waves', stem:'Students want to find the spring constant k of a spring. They have the spring, a stand, a set of hanging masses, a meterstick and a stopwatch.',
      vars:[V('s', 0.06, 0.2, 0.01, 's²/kg', 2)],
      parts:[W('a', 'Describe a procedure the students could use to collect data to find k. Say what they measure, which equipment they use, and how they reduce error.', 3, 6),
        W('b', 'Which two quantities should the students graph to get a straight line? Explain how they would find k from the graph.', 2, 4, 'Period squared against mass. The slope is 4π²/k, so k = 4π² / slope.'),
        C('c', 'One group graphs period squared against mass and finds a slope of {s} s²/kg. Calculate the spring constant.', '4*pi^2/s', 'N/m', 3, 0),
        W('d', 'The group timed only one oscillation for each mass. Describe how this affects their value of k, and how they could improve it.', 2, 4)],
      rubric:[['Measures the period for several different masses', 1], ['Uses the stopwatch over many oscillations and divides', 1], ['Repeats trials or uses a range of masses', 1], ['Names period squared and mass as the graphed quantities', 1], ['Relates the slope to k correctly', 1], ['Uses slope = 4π²/k', 1], ['Numbers substituted', 1], ['Correct answer with units', 1], ['Describes the effect of the timing error', 1], ['Gives a fix, such as timing 10 oscillations', 1]]},
    qqt:{title:'AP: Two blocks down the same ramp', topic:'Work & Energy', stem:'Block A of mass m is released from rest at height h on a frictionless ramp. At the bottom it slides onto a rough, level surface with coefficient of kinetic friction μ and slides until it stops. Block B, of mass 2m and made of the same material, is released from the same height.',
      vars:[], parts:[W('a', 'Without writing or using equations, explain whether Block B slides a greater distance, a smaller distance, or the same distance on the rough surface as Block A.', 3, 5, 'The same distance. B has twice the energy at the bottom, but twice the friction force removes it, so it stops in the same distance.'),
        W('b', 'Derive an expression for the distance Block A slides on the rough surface, in terms of h, μ and physical constants.', 4, 5, 'mgh = μmgd, so d = h / μ'),
        W('c', 'Explain how your expression from part (b) agrees or disagrees with your reasoning in part (a).', 3, 4, 'The mass cancels, so the distance does not depend on mass. This agrees with part (a).')],
      rubric:[['Correct claim: the same distance', 1], ['B has more kinetic energy at the bottom', 1], ['B also has a proportionally larger friction force', 1], ['Starts from energy conservation or work-energy', 1], ['Friction force written as μmg', 1], ['Work by friction set equal to the energy at the bottom', 1], ['Correct expression d = h/μ', 1], ['Notes the mass cancels', 1], ['Says whether it agrees with (a)', 1], ['The agreement is explained, not just stated', 1]]},
    mc:{type:'multiple-choice', title:'AP: Carts that stick together', topic:'Momentum', stem:'Two carts on a level, low-friction track collide and stick together. Which quantity for the two-cart system is the same just before and just after the collision?',
      options:[{text:'The total momentum', correct:true, why:'No net external force acts on the system during the collision.'}, {text:'The total kinetic energy', correct:false, why:'A sticking collision turns some kinetic energy into other forms.'}, {text:'The speed of each cart', correct:false, why:'Each cart’s speed changes when they stick.'}, {text:'The speed of the faster cart', correct:false, why:'The faster cart slows down.'}], rubric:[]}};
  const t = T[kind]; if (!t) return null;
  const aps = COURSE_LEVELS.map(x => x[0]).filter(isApKey);
  const q = Object.assign(newQuestion(t.type || 'numerical'), clone(t), {level:'spicy', courseLevels:aps.length && aps.length < COURSE_LEVELS.length ? aps : []});
  if (t.type !== 'multiple-choice') q.points = t.parts.reduce((a, p) => a + p.points, 0);
  else q.points = 1;
  q.rubric = (t.rubric || []).map(([text, pts]) => ({text, pts}));
  return normalizeQuestion(q);
}
async function apNewDialog(){
  const r = await modal({title:'New AP-style question', wide:true,
    body:`<p class="help m-0 mb-3">Each one starts with a full example and a point rubric. Change the physics, the numbers and the rubric to fit your unit.</p><div class="grid gap-2">${AP_KINDS.map(([k, n, d, pts]) => `<button class="boxrow wl-opt ap-opt" data-v="${k}"><b>${esc(n)}</b><span class="help">${esc(d)}${pts > 1 ? `, ${pts} points` : ''}</span></button>`).join('')}</div>`,
    onOpen:root => { $$('.ap-opt', root).forEach(b => b.onclick = () => { root.dataset.pick = b.dataset.v; $('.mbox [data-mi="0"]', root).click(); }); },
    actions:[{label:'Cancel', value:null, run:root => { const v = root.dataset.pick || null; delete root.dataset.pick; return v; }}]});
  if (!r) return;
  const q = apTemplate(r); if (!q) return;
  S.bank.unshift(q); S.config.selected.push(q.id); S.ui.selId = q.id; S.ui.search = ''; S.ui.ftype = ''; S.ui.ftopic = ''; setWs('bank'); afterBankChange(true);
  toast(`Added “${q.title}”. Change it to fit your unit.`, 'success');
}
ACT['ap-new'] = () => apNewDialog();

/* ---------- One test, every course: save this test once for each course, each with its own parts, hints, numbers and key ---------- */
async function everyCourseDialog(){
  if (S.dirty) regen();
  const base = effectiveCfg(), make = k => { const cfg = Object.assign(clone(base), {courseLevel:k}); try { return {cfg, gens:generateAll(S.bank, cfg)}; } catch { return {cfg, gens:[]}; } };
  const L = COURSE_LEVELS.map(([k]) => { const m = make(k), g = m.gens[0]; return {k, name:(levelOf({courseLevel:k, levelSet:S.config.levelSet}) || {}).name || k, n:g ? g.count || g.sections.reduce((a, s) => a + s.items.length, 0) : 0, pts:g ? g.total : 0, per:coursePeriods(k)}; });
  const dn = docName(S.config).toLowerCase();
  const r = await modal({title:'Make it for every course',
    body:`<p class="help m-0 mb-3">EZA Physics saves a copy of “${esc(S.config.title || 'Untitled')}” to the library for each course you pick. Each copy gets that course’s questions, parts, hints, work boxes and reference sheet, with its own numbers, key and grades.</p>
      <div class="grid gap-2">${L.map(x => `<label class="tog"><input type="checkbox" class="ec-k" value="${x.k}"${x.n ? ' checked' : ' disabled'}><span><b>${esc(x.name)}</b> <span class="help">${x.n ? `${x.n} question${x.n === 1 ? '' : 's'}, ${fmtNum(x.pts)} points` : 'No questions fit this course'}${x.per.length ? `, ${esc(x.per.join(', '))}` : ''}</span></span></label>`).join('')}</div>
      <p class="help m-0 mt-3">To change what one course gets, use Compare levels first.</p>`,
    actions:[{label:'Cancel', value:null}, {label:`Save each ${dn}`, kind:'primary', run:root => $$('.ec-k', root).filter(c => c.checked).map(c => c.value)}]});
  if (!r || !r.length) return;
  const now = new Date().toISOString(), made = [];
  r.slice().reverse().forEach(k => { const {cfg, gens} = make(k); const ids = [...new Set(gens.flatMap(v => v.sections.flatMap(x => x.items.map(it => it.id))))]; if (!ids.length) return;
    const sel = new Set(cfg.selected || []), nm = String(cfg.saveName || '').trim(); if (nm) cfg.saveName = withTag(nm, (levelOf(cfg) || {}).name || k);
    S.history.unshift({id:uid(), className:'', notes:'', date:now, title:libName(cfg), seed:cfg.seed, versions:gens.length, ids, total:gens[0].total, config:cfg, bank:clone(S.bank.filter(q => sel.has(q.id)))}); made.unshift((levelOf(cfg) || {}).name || k); });
  saveSoon(); if (S.ui.ws === 'gen') renderCfg();
  toast(made.length ? `Saved ${made.length} ${dn}${made.length === 1 ? '' : 's'} to the library: ${made.join(', ')}` : 'Nothing to save', made.length ? 'success' : 'error');
}
ACT['every-course'] = () => everyCourseDialog();
