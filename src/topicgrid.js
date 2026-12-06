/* ---------- Data → Topics: a mastery grid by topic within a unit ----------
   Like Standards, but its columns are a unit's topics (Work, Kinetic energy, Power…) in the unit's own order, from graded tests.
   A question with several topic tags counts toward each. Rows are classes or students; the bottom row is everyone.
   A student row's weak topics (below 60%) are the ones to reteach or assign practice on. Same color bands as Standards. No AI. */
function tgTopicMap(){
  // a test's questions can live only in its library copy, so look there too
  const M = new Map(); S.bank.forEach(q => M.set(q.id, q));
  S.history.forEach(e => { if (!e.config) return; let lb = []; try { lb = libBank(e); } catch {} lb.forEach(q => { if (!M.has(q.id)) M.set(q.id, q); }); });
  return M;
}
function tgData(){
  const keep = dataFilter(), all = collectResponses().recs.filter(keep), M = tgTopicMap();
  const units = [...new Set(all.map(r => r.topic || 'General'))].sort((a, b) => a.localeCompare(b));
  let unit = S.ui.dtunit; if (!units.includes(unit)) unit = units.includes(teachUnit()) ? teachUnit() : units[0] || '';
  const recs = all.filter(r => (r.topic || 'General') === unit).map(r => { const q = M.get(r.qid); return Object.assign({}, r, {tps:q ? qTopics(q) : []}); });
  const order = typeof topicsOf === 'function' ? topicsOf(unit, S.bank) : [], seen = new Set(recs.flatMap(r => r.tps));
  const tps = order.filter(t => seen.has(t)).concat([...seen].filter(t => !order.includes(t)).sort());
  const untagged = recs.filter(r => !r.tps.length).length;
  const mode = S.ui.dtrows || 'class', by = groupBy(recs.filter(r => r.tps.length), mode === 'student' ? 'sid' : 'cls');
  const rows = Object.keys(by).sort().map(k => { const rs = by[k]; return {label:mode === 'student' ? `${rs[0].student} (${rs[0].cls})` : k, cells:tps.map(t => summarize(rs.filter(r => r.tps.includes(t))))}; });
  const overall = tps.map(t => summarize(recs.filter(r => r.tps.includes(t))));
  return {units, unit, tps, rows, overall, mode, n:recs.length, untagged, tests:[...new Set(recs.map(r => r.test))]};
}
function tgTable(d, print){
  const cell = o => o.n ? `<td class="mc m-${MASTERY(o.avg)[1]}">${pctTxt(o.avg)}${print ? '' : `<div class="help">${o.n}</div>`}</td>` : '<td class="mc">—</td>';
  return `<table class="${print ? 'ktab mtab' : 'gtab mtab'} w-full"><thead><tr><th>${d.mode === 'student' ? 'Student' : 'Class'}</th>${d.tps.map(t => `<th style="white-space:normal;max-width:150px">${esc(t)}</th>`).join('')}</tr></thead>
    <tbody>${d.rows.map(r => `<tr><td>${esc(r.label)}</td>${r.cells.map(cell).join('')}</tr>`).join('')}<tr><td><b>All</b></td>${d.overall.map(cell).join('')}</tr></tbody></table>`;
}
function renderDataTopics(){
  const side = $('#data-side'), main = $('#data-main'), d = tgData();
  side.innerHTML = `<p class="help m-0">Average score on each topic of a unit, from graded tests. 80%+ is mastered, 60–79% developing, below 60% needs support. A question with several topics counts for each.</p>
    <label class="fld"><span class="fld-l">Unit</span><select class="inp" data-d="dtunit">${d.units.map(u => `<option${u === d.unit ? ' selected' : ''}>${esc(u)}</option>`).join('')}</select></label>
     <label class="fld"><span class="fld-l">Rows</span><select class="inp" data-d="dtrows"><option value="class">Classes</option><option value="student"${d.mode === 'student' ? ' selected' : ''}>Students</option></select></label>${dataSideFilters('')}
    <button class="btn" data-act="tg-print"${d.n ? '' : ' disabled'}>Print this report</button>`;
  if (!d.n){ main.innerHTML = `<div class="card card-b max-w-xl"><p class="m-0"><b>No topic results yet.</b> Grade a test in Grading, and each question’s topics show up here by unit.</p></div>`; return; }
  const weak = d.tps.map((t, i) => ({t, o:d.overall[i]})).filter(x => x.o.n && x.o.avg < 0.7).sort((a, b) => a.o.avg - b.o.avg);
  main.innerHTML = `<div class="card"><div class="card-h py-2"><span>${esc(d.unit)} by topic</span><span class="flex gap-2 text-[12px]"><span class="mc m-hi px-2">Mastered</span><span class="mc m-mid px-2">Developing</span><span class="mc m-lo px-2">Needs support</span></span></div><div class="card-b grid gap-3">
    <p class="help m-0">From ${d.tests.length === 1 ? esc(d.tests[0]) : `${d.tests.length} tests`}. The small number is how many answers each cell averages.${d.untagged ? ` ${d.untagged} answer${d.untagged === 1 ? '' : 's'} on questions with no topic aren’t counted; tag them in Questions.` : ''}</p>
    ${weak.length ? `<div class="warn-box"><b>Weakest topics:</b> ${weak.slice(0, 4).map(x => `${esc(x.t)} ${pctTxt(x.o.avg)}`).join(', ')}.</div>` : ''}
    <div style="overflow:auto">${tgTable(d)}</div></div></div>`;
}
function tgPrint(){
  const d = tgData(); if (!d.n) return;
  $('#page-style').textContent = `@page{size:letter ${d.tps.length > 6 ? 'landscape' : 'portrait'};margin:.5in}`;
  $('#print-root').innerHTML = `<div style="font:10pt/1.3 Inter,system-ui,sans-serif;color:#000"><h1 style="font-size:14pt;margin:0 0 6px">${esc(d.unit)} by topic${S.ui.dclass ? ' · ' + esc(S.ui.dclass) : ''}</h1><p style="margin:0 0 8px">80%+ mastered, 60–79% developing, below 60% needs support.</p>${tgTable(d, true)}</div>`;
  printAs(`${d.unit} by topic${S.ui.dclass ? ' - ' + S.ui.dclass : ''}`);
  setTimeout(() => { try { window.print(); } catch { toast('Printing is blocked here.', 'error'); } }, 60);
}
ACT['tg-print'] = () => tgPrint();
