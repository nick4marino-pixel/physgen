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
  const vars = (q.vars || []).filter(v => v && v.name && VAR_NAME_RE.test(v.name) && v.min !== '' && isFinite(+v.min));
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
