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

/* ---------- Home: what's in progress and what needs attention ---------- */
function renderHome(){
  const box = $('#home-main'); if (!box) return;
  if (S.dirty) regen();
  const g = S.gen[0] || {count:0}, lib = libById(S.ui.libId);
  const graded = seed => Object.keys(S.grades).some(k => k.startsWith(seed + '|') && ((S.grades[k] || {}).students || []).length);
  const waiting = S.history.filter(e => e.config && (e.given || e.date) && !graded(e.config.seed)).sort((a, b) => String(b.given || b.date).localeCompare(String(a.given || a.date))).slice(0, 5);
  let fix = []; try { fix = S.bank.filter(q => !q.retired).map(q => ({q, r:quality(q.id)})).filter(x => x.r.verdict === 'replace' || x.r.verdict === 'revise').sort((a, b) => (a.r.verdict === 'replace' ? 0 : 1) - (b.r.verdict === 'replace' ? 0 : 1)).slice(0, 5); } catch {}
  const hr = new Date().getHours(), hello = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
  const act = (a, t, d, extra = '') => `<button class="home-act" data-act="${a}"${extra}><b>${t}</b><span class="help">${d}</span></button>`;
  box.innerHTML = `<div><h1 class="home-h">${hello}</h1><p class="help m-0">${S.bank.filter(q => !q.retired).length} questions in your bank · ${S.history.length} saved test${S.history.length === 1 ? '' : 's'}${S.meta.lastBackup ? ` · last backup ${fmtDate(S.meta.lastBackup)}` : ' · no backup yet'}</p></div>
    <div class="home-acts">${act('doc-new', 'New test', 'Pick topics and kinds of questions', ' data-t="test"')}${act('doc-new', 'Homework set', 'Answers at the back if you like', ' data-t="homework"')}${act('board', '🎲 Board problem', 'Random problem, new numbers, timer')}${act('practice', 'Student practice page', 'Self-checking link or file')}${act('doc-import', 'Import questions', 'From slides, docs, tests or Drive')}${act('ws', 'Grade a test', 'Type, scan or import answers', ' data-ws="grade"')}</div>
    <div class="home-grid">
      <div class="card"><div class="card-h py-2"><span>Working on</span></div><div class="card-b grid gap-2">${g.count ? `<div><b>${esc(S.config.title || 'Untitled')}</b><div class="help">${esc(docName(S.config))} · ${g.count} question${g.count === 1 ? '' : 's'} · ${S.gen.length} version${S.gen.length === 1 ? '' : 's'}${S.config.courseLevel ? ' · ' + esc((levelOf(S.config) || {}).name) : ''} · ${lib ? 'saved in your library' : 'not saved yet'}</div></div><div class="flex gap-2 flex-wrap"><button class="btn primary sm" data-act="ws" data-ws="gen">Open in the generator</button><button class="btn sm" data-act="give-test">Give it…</button>${(S.config.docType || 'test') === 'test' ? '<button class="btn sm" data-act="doc-review">Review sheet…</button>' : ''}</div>` : `<p class="help m-0">Nothing in the generator yet.</p><div><button class="btn primary sm" data-act="doc-new" data-t="test">Start a test</button></div>`}</div></div>
      <div class="card"><div class="card-h py-2"><span>Waiting to be graded</span><span class="help">${waiting.length || ''}</span></div><div class="card-b">${waiting.length ? waiting.map(e => `<div class="home-li"><span class="min-w-0"><b class="block truncate">${esc(e.title)}</b><span class="help">${e.className ? esc(e.className) + ' · ' : ''}given ${esc(fmtDate(e.given || e.date))}</span></span><button class="btn sm" data-act="home-grade" data-id="${esc(e.id)}">Grade</button></div>`).join('') : '<p class="help m-0">Nothing waiting. Tests you give show up here until their answers are in.</p>'}</div></div>
      <div class="card"><div class="card-h py-2"><span>Questions to look at</span><span class="help">from your results</span></div><div class="card-b">${fix.length ? fix.map(({q, r}) => `<div class="home-li"><span class="min-w-0"><b class="block truncate">${esc(q.title)}</b><span class="help">${r.verdict === 'replace' ? 'Replace' : 'Revise'}${r.p != null ? ` · ${Math.round(r.p * 100)}% right` : ''}${r.issues && r.issues[0] ? ' · ' + esc(String(r.issues[0]).slice(0, 60)) : ''}</span></span><button class="btn sm" data-act="home-q" data-id="${esc(q.id)}">Open</button></div>`).join('') : '<p class="help m-0">No problem questions yet. Once you grade a few tests, questions that confuse students or don’t separate strong from weak show up here.</p>'}</div></div>
    </div>`;
}
Object.assign(ACT, {
  'home-grade':b => { const e = libById(b.dataset.id); if (e) openFromLibrary(e, 'grade'); },
  'home-q':b => { setWs('bank'); ACT['go-q']({dataset:{id:b.dataset.id}}); },
});

/* ---------- Export questions to Canvas (QTI 1.2 .zip for Import Course Content) ---------- */
const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++){ let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = u => { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = CRC_T[(c ^ u[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function makeZip(files){
  const enc = new TextEncoder(), parts = [], central = []; let off = 0;
  files.forEach(f => { const name = enc.encode(f.name), data = typeof f.data === 'string' ? enc.encode(f.data) : f.data, crc = crc32(data);
    const h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true); h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, name.length, true);
    parts.push(new Uint8Array(h.buffer), name, data);
    const c = new DataView(new ArrayBuffer(46)); c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true); c.setUint16(28, name.length, true); c.setUint32(42, off, true);
    central.push(new Uint8Array(c.buffer), name); off += 30 + name.length + data.length; });
  const csize = central.reduce((a, x) => a + x.length, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, csize, true); e.setUint32(16, off, true);
  const all = parts.concat(central, [new Uint8Array(e.buffer)]), out = new Uint8Array(all.reduce((a, x) => a + x.length, 0)); let p = 0; all.forEach(x => { out.set(x, p); p += x.length; }); return out;
}
const xesc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/* Turn a PhysGen formula into Canvas formula syntax (degrees to radians, earlier-part answers inlined) */
function canvasFormula(q, pi, depth){
  const parts = q.parts || [], part = parts[pi]; if (!part) return '';
  let e = String(part.expr || '');
  if ((depth || 0) < 6) e = e.replace(/\bans_([A-Za-z0-9_]+)/g, (m, lab) => { const k = parts.findIndex(x => String(x.label) === lab); return k >= 0 && k !== pi ? '(' + canvasFormula(q, k, (depth || 0) + 1) + ')' : m; });
  const wrap = (name, f) => { let out = '', i = 0; const re = new RegExp('\\b' + name + '\\s*\\(', 'g'); let m;
    while ((m = re.exec(e))){ let d = 1, j = m.index + m[0].length; while (j < e.length && d){ if (e[j] === '(') d++; else if (e[j] === ')') d--; j++; }
      out += e.slice(i, m.index) + f(e.slice(m.index + m[0].length, j - 1)); i = j; re.lastIndex = j; }
    e = out + e.slice(i); };
  ['sind','cosd','tand'].forEach(n => wrap(n, a => n.slice(0, 3) + '((' + a + ')*pi/180)'));
  ['asind','acosd','atand'].forEach(n => wrap(n, a => '(' + n.slice(0, 4) + '(' + a + ')*180/pi)'));
  wrap('atan2d', a => '(atan2(' + a + ')*180/pi)');
  return e.replace(/\bln\(/g, 'ln(').replace(/\*\*/g, '^');
}
function canvasItems(qs){
  const out = [], skipped = {}; let n = 0;
  const id = () => 'pg' + (++n) + Math.random().toString(36).slice(2, 8);
  const meta = (type, pts) => `<itemmetadata><qtimetadata><qtimetadatafield><fieldlabel>question_type</fieldlabel><fieldentry>${type}</fieldentry></qtimetadatafield><qtimetadatafield><fieldlabel>points_possible</fieldlabel><fieldentry>${+pts || 1}</fieldentry></qtimetadatafield></qtimetadata></itemmetadata>`;
  const mat = html => `<material><mattext texttype="text/html">${xesc(html)}</mattext></material>`;
  const fixedInst = q => { const it = instantiate(q, mulberry32(4242), {}); return it; };
  qs.forEach(q => {
    const title = xesc(q.title || 'Question');
    if (q.type === 'multiple-choice' || q.type === 'multi-select' || q.type === 'true-false'){
      const it = fixedInst(q), multi = q.type === 'multi-select';
      const opts = q.type === 'true-false' ? [{letter:'T', html:'True', correct:it.answer === true}, {letter:'F', html:'False', correct:it.answer === false}] : it.options;
      const ids = opts.map(() => String(1000 + Math.floor(Math.random() * 8999)));
      const cond = multi ? `<and>${opts.map((o, i) => o.correct ? `<varequal respident="response1">${ids[i]}</varequal>` : `<not><varequal respident="response1">${ids[i]}</varequal></not>`).join('')}</and>` : `<varequal respident="response1">${ids[opts.findIndex(o => o.correct)]}</varequal>`;
      out.push(`<item ident="${id()}" title="${title}">${meta(multi ? 'multiple_answers_question' : q.type === 'true-false' ? 'true_false_question' : 'multiple_choice_question', it.points)}<presentation>${mat(it.stemHtml)}<response_lid ident="response1" rcardinality="${multi ? 'Multiple' : 'Single'}"><render_choice>${opts.map((o, i) => `<response_label ident="${ids[i]}">${mat(o.html)}</response_label>`).join('')}</render_choice></response_lid></presentation><resprocessing><outcomes><decvar maxvalue="100" minvalue="0" varname="SCORE" vartype="Decimal"/></outcomes><respcondition continue="No"><conditionvar>${cond}</conditionvar><setvar action="Set" varname="SCORE">100</setvar></respcondition></resprocessing></item>`);
    } else if (q.type === 'numerical'){
      const vars = (q.vars || []).filter(v => v && v.name && VAR_NAME_RE.test(v.name) && v.min !== '' && isFinite(+v.min));
      const calcOK = vars.length && !/\{=/.test(String(q.stem || '') + (q.parts || []).map(p => p.prompt).join(' '));
      const base = fixedInst(q);
      base.parts.forEach((p, pi) => {
        const pts = p.points !== '' && p.points != null ? p.points : Math.round(base.points / base.parts.length * 100) / 100;
        const sp = Object.assign({}, q.parts[pi] || {}, p); if (sp.tol == null || sp.tol === '') sp.tol = (q.parts[pi] || {}).tol; sp.tolType = sp.tolType || (q.parts[pi] || {}).tolType;
        const lead = base.parts.length > 1 ? ` (${p.label})` : '';
        if (calcOK){
          const txt = s => String(s || '').replace(/\{\s*([A-Za-z_][A-Za-z0-9_]*)\s*\}/g, '[$1]');
          const stem = `<p>${txt(q.stem)}</p><p>${base.parts.length > 1 ? `<b>${esc(p.label)})</b> ` : ''}${txt((q.parts[pi] || {}).prompt)}${p.units ? ` (${esc(p.units)})` : ''}</p>`;
          const sets = []; const seen = new Set();
          for (let k = 0; k < 60 && sets.length < 30; k++){ const it = instantiate(q, mulberry32(9000 + k), {}); const pp = it.parts[pi]; if (!pp || !isFinite(pp.value)) continue; const sig = it.vars.map(v => v.value).join('|'); if (seen.has(sig)) continue; seen.add(sig); sets.push({vars:it.vars, ans:pp.value}); }
          const d = sp.decimals === '' || sp.decimals == null ? 2 : +sp.decimals;
          const tol = +sp.tol > 0 ? (sp.tolType === 'abs' ? String(+sp.tol) : `${+sp.tol}%`) : '0';
          out.push(`<item ident="${id()}" title="${title}${xesc(lead)}">${meta('calculated_question', pts)}<presentation>${mat(stem)}<response_str ident="response1" rcardinality="Single"><render_fib fibtype="Decimal"><response_label ident="answer1"/></render_fib></response_str></presentation><resprocessing><outcomes><decvar maxvalue="100" minvalue="0" varname="SCORE" vartype="Decimal"/></outcomes><respcondition title="correct"><conditionvar><other/></conditionvar><setvar varname="SCORE" action="Set">100</setvar></respcondition><respcondition title="incorrect"><conditionvar><not><other/></not></conditionvar><setvar varname="SCORE" action="Set">0</setvar></respcondition></resprocessing><itemproc_extension><calculated><answer_tolerance>${tol}</answer_tolerance><formulas decimal_places="${d}"><formula>${xesc(canvasFormula(q, pi))}</formula></formulas><vars>${vars.map(v => { const dv = v.decimals === '' || v.decimals == null ? (+v.step > 0 ? decimalsOf(+v.step) : 2) : +v.decimals; return `<var name="${xesc(v.name)}" scale="${dv}"><min>${+v.min}</min><max>${v.max === '' ? +v.min : +v.max}</max></var>`; }).join('')}</vars><var_sets>${sets.map((s, i) => `<var_set ident="${i + 1}">${s.vars.map(v => `<var name="${xesc(v.name)}">${v.value}</var>`).join('')}<answer>${+s.ans.toFixed(Math.min(10, d + 4))}</answer></var_set>`).join('')}</var_sets></calculated></itemproc_extension></item>`);
        } else {
          const v = p.value, lim = +sp.tol > 0 ? (sp.tolType === 'abs' ? +sp.tol : Math.abs(v) * +sp.tol / 100) : 0;
          const stem = `${base.stemHtml}<p>${base.parts.length > 1 ? `<b>${esc(p.label)})</b> ` : ''}${p.promptHtml}${p.units ? ` (${esc(p.units)})` : ''}</p>`;
          out.push(`<item ident="${id()}" title="${title}${xesc(lead)}">${meta('numerical_question', pts)}<presentation>${mat(stem)}<response_str ident="response1" rcardinality="Single"><render_fib fibtype="Decimal"><response_label ident="answer1"/></render_fib></response_str></presentation><resprocessing><outcomes><decvar maxvalue="100" minvalue="0" varname="SCORE" vartype="Decimal"/></outcomes><respcondition continue="No"><conditionvar><or><varequal respident="response1">${+v.toPrecision(10)}</varequal><and><vargte respident="response1">${+(v - lim).toPrecision(10)}</vargte><varlte respident="response1">${+(v + lim).toPrecision(10)}</varlte></and></or></conditionvar><setvar action="Set" varname="SCORE">100</setvar></respcondition></resprocessing></item>`);
        }
      });
    } else if (q.type === 'fill-blank'){
      const it = fixedInst(q); let k = 0; const ids = [];
      const stem = it.stemHtml.replace(/<span class="blank"><\/span>/g, () => { k++; return `[b${k}]`; });
      const per = Math.round(100 / (it.blanks.length || 1) * 100) / 100;
      out.push(`<item ident="${id()}" title="${title}">${meta('fill_in_multiple_blanks_question', it.points)}<presentation>${mat(stem)}${it.blanks.map((b, i) => { const rid = String(2000 + i); ids.push(rid); return `<response_lid ident="response_b${i + 1}"><material><mattext>b${i + 1}</mattext></material><render_choice><response_label ident="${rid}"><material><mattext texttype="text/plain">${xesc(b)}</mattext></material></response_label></render_choice></response_lid>`; }).join('')}</presentation><resprocessing><outcomes><decvar maxvalue="100" minvalue="0" varname="SCORE" vartype="Decimal"/></outcomes>${it.blanks.map((b, i) => `<respcondition><conditionvar><varequal respident="response_b${i + 1}">${ids[i]}</varequal></conditionvar><setvar varname="SCORE" action="Add">${per}</setvar></respcondition>`).join('')}</resprocessing></item>`);
    } else if (q.type === 'short-answer'){
      const it = fixedInst(q);
      out.push(`<item ident="${id()}" title="${title}">${meta('essay_question', it.points)}<presentation>${mat(it.stemHtml)}<response_str ident="response1" rcardinality="Single"><render_fib><response_label ident="answer1" rshuffle="No"/></render_fib></response_str></presentation><resprocessing><outcomes><decvar maxvalue="100" minvalue="0" varname="SCORE" vartype="Decimal"/></outcomes><respcondition continue="No"><conditionvar><other/></conditionvar></respcondition></resprocessing></item>`);
    } else skipped[q.type] = (skipped[q.type] || 0) + 1;
  });
  return {items:out, skipped};
}
function canvasZip(title, qs){
  const {items, skipped} = canvasItems(qs), qid = 'pg' + hashStr(title + Date.now());
  const quiz = `<?xml version="1.0" encoding="UTF-8"?>\n<questestinterop xmlns="http://www.imsglobal.org/xsd/ims_qtiasiv1p2" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://www.imsglobal.org/xsd/ims_qtiasiv1p2 http://www.imsglobal.org/xsd/ims_qtiasiv1p2p1.xsd"><assessment ident="${qid}" title="${xesc(title)}"><qtimetadata><qtimetadatafield><fieldlabel>cc_maxattempts</fieldlabel><fieldentry>1</fieldentry></qtimetadatafield></qtimetadata><section ident="root_section">${items.join('')}</section></assessment></questestinterop>`;
  const manifest = `<?xml version="1.0" encoding="UTF-8"?>\n<manifest identifier="${qid}_manifest" xmlns="http://www.imsglobal.org/xsd/imsccv1p1/imscp_v1p1"><metadata><schema>IMS Content</schema><schemaversion>1.1.3</schemaversion></metadata><organizations/><resources><resource identifier="${qid}" type="imsqti_xmlv1p2"><file href="${qid}/${qid}.xml"/></resource></resources></manifest>`;
  return {zip:makeZip([{name:'imsmanifest.xml', data:manifest}, {name:`${qid}/${qid}.xml`, data:quiz}]), count:items.length, skipped};
}
async function canvasDialog(){
  if (S.dirty) regen();
  const onDoc = [...new Set((S.gen[0] ? S.gen[0].sections.flatMap(s => s.items.map(it => it.id)) : []))].map(id => applyOverrides([S.bank.find(q => q.id === id)].filter(Boolean), S.config)[0]).filter(Boolean);
  if (!onDoc.length){ toast('Build a test first, then export it', 'error'); return; }
  const {zip, count, skipped} = canvasZip(S.config.title || 'PhysGen quiz', onDoc);
  const fname = (S.config.title || 'physgen-quiz').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').toLowerCase().slice(0, 50) + '-canvas.zip';
  const sk = Object.entries(skipped);
  await modal({title:'Export to Canvas', wide:true, body:`<div class="grid gap-3">
    <p class="m-0"><b>${count} Canvas question${count === 1 ? '' : 's'}</b> from “${esc(S.config.title || 'this test')}”. Calculations become <b>formula questions</b>: every student gets their own numbers, checked with your tolerance. Multi-part calculations become one question per part.</p>
    ${sk.length ? `<div class="warn-box">Left out (Canvas has no matching type): ${sk.map(([t, n]) => `${n} ${esc(TYPE_LABEL[t] || t).toLowerCase()}`).join(', ')}.</div>` : ''}
    <ol class="m-0 pl-5 grid gap-1"><li>Download the .zip file.</li><li>In Canvas, open your course → <b>Settings</b> → <b>Import Course Content</b>.</li><li>Content type: <b>QTI .zip file</b>. Choose the file, then <b>Import</b>. It appears under Quizzes, ready to edit and publish.</li></ol>
    <p class="help m-0">Diagrams and pictures stay on paper. Calculations that show computed values in the text, like {=m*9.8}, are exported with one fixed set of numbers.${framed ? ' Downloads are blocked in this preview; export from the site itself.' : ''}</p></div>`,
    actions:[{label:'Close', value:null}, {label:`Download ${fname}`, kind:'primary', run:() => { if (!download(fname, zip, 'application/zip')) toast('Download blocked here', 'error'); return false; }}]});
}
ACT['canvas-export'] = () => canvasDialog();
