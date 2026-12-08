/* ---------- Unit view: a whole unit's plans on one screen ----------
   Lesson plans → Unit view lists every school day of a unit (from the first to the last day that names it, days off
   included as labels) with the kind of day, topic, objective, what is handed out and homework. Above it: the dates,
   how many school days, test and quiz days, and which of the unit's topics in the bank a day's Topic box names yet.
   A row opens its week. It prints on one or two pages. Everything shown is the teacher's own plan. */
const uvNorm = x => ' ' + String(x || '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
// the bank topics a list of Topic boxes names, the same loose way "taught so far" reads them
function uvTopicHits(bankUnit, texts){
  if (!bankUnit || typeof topicsOf !== 'function') return {all:[], hit:new Set()};
  const all = topicsOf(bankUnit, S.bank.filter(q => !q.retired && (q.topic || 'General') === bankUnit)), said = texts.map(uvNorm);
  const parts = t => uvNorm(t).split(/ and |,/).map(x => x.replace(/^\s*the\s+/, ' ').trim()).filter(x => x.length > 2);
  return {all, hit:new Set(all.filter(t => parts(t).some(p => said.some(x => x.includes(' ' + p + ' ')))))};
}
// "Work and Energy" and "Work & Energy" are one unit when they match the same bank unit; the first name typed is shown
const uvKey = u => (typeof homeBankUnit === 'function' && homeBankUnit(u)) || String(u || '').trim();
function uvUnits(b){
  const seen = [], keys = []; const k = plKeyOf(b); Object.keys(b.days).sort().forEach(s => { if (!plClassDay(s, k)) return; const u = plUnitOf(b, s).u, key = uvKey(u); if (u && !keys.includes(key)){ keys.push(key); seen.push(u); } });
  return seen;
}
// a unit taught twice (this year and next, after Copy plans) is two blocks; a gap of over four weeks splits them
function uvBlocks(b, u){
  const k = plKeyOf(b), ds = Object.keys(b.days).filter(s => plClassDay(s, k) && uvKey(plUnitOf(b, s).u) === uvKey(u)).sort(), out = [];
  ds.forEach(s => { const last = out[out.length - 1]; if (last && (plDate(s) - plDate(last[1])) / 864e5 <= 28) last[1] = s; else out.push([s, s]); });
  // A blank day carries the unit from the day before, so a block runs on through the rest of its last week
  // (to Friday, or to the day before another unit starts), not only to the last day that names it (audit 12/8)
  out.forEach(r => { const end = plAdd(r[1], 5 - plDate(r[1]).getDay());
    for (let s = plAdd(r[1], 1); s <= end; s = plAdd(s, 1)){ if (!plClassDay(s, k)) continue; if (uvKey(plUnitOf(b, s).u) !== uvKey(u)) break; r[1] = s; } });
  return out;
}
function uvRange(b, u, ref){
  const bl = uvBlocks(b, u); if (!bl.length) return null;
  return bl.find(r => r[0] <= plAdd(ref, 6) && ref <= r[1]) || bl.find(r => r[0] > ref) || bl[bl.length - 1];
}
function uvData(k, u){
  const b = plBook(k), r = uvRange(b, u, plWeek()); if (!r) return null;
  const rows = []; for (let s = r[0]; s <= r[1]; s = plAdd(s, 1)){ if (plWeekend(s)) continue;
    if (plOff(s)){ rows.push({s, off:plOff(s)}); continue; }
    if (uvKey(plUnitOf(b, s).u) !== uvKey(u)) continue; // a day of another unit in the middle
    rows.push({s, d:b.days[s] || {}}); }
  const types = plData().types, tName = k2 => (types.find(t => t.k === k2) || {}).n || '';
  const school = rows.filter(x => !x.off), first = t => String(t || '').split('\n').map(x => x.trim()).filter(Boolean)[0] || '';
  const tests = school.filter(x => /test|quiz|exam/i.test(x.d.type || '') || /\b(test|quiz|exam)\b/i.test(first(x.d.topic)));
  const bu = typeof homeBankUnit === 'function' ? homeBankUnit(u) : '';
  const cov = uvTopicHits(bu, school.map(x => String(x.d.topic || '')));
  const handed = d => [].concat(typeof plPracOf === 'function' ? PL_PRAC.flatMap(f => plPracOf(d, f).map(p => plPracName(((plPracRec(p.sid) || {}).title) || p.t || 'Practice page'))) : [],
    typeof plLinksOf === 'function' ? plLinksOf(d).map(plLinkName) : [], typeof plDayFiles === 'function' ? plDayFiles(d).map(x => x.name) : []);
  return {b, r, rows, school, tests, bu, cov, tName, first, handed};
}
function uvBody(k, u){
  const D = uvData(k, u); if (!D) return '<p>No days are planned for this unit yet.</p>';
  const {r, rows, school, tests, bu, cov, tName, first, handed} = D, today = plISO(new Date());
  const left = school.filter(x => x.s >= today).length;
  const yr = s => plDate(s).getFullYear() === new Date().getFullYear() ? plMD(s) : plUS(s);
  const facts = [`${yr(r[0])} to ${yr(r[1])}`, `${school.length} school day${school.length === 1 ? '' : 's'}`, left && left < school.length ? `${left} left` : '',
    rows.length > school.length ? `${rows.length - school.length} day${rows.length - school.length === 1 ? '' : 's'} off` : '',
    tests.length ? tests.map(x => `${tName(x.d.type) || 'Test'} ${plMD(x.s)}`).join(', ') : ''].filter(Boolean);
  const chips = cov.all.length ? `<div class="uv-cov"><span class="help">${bu === u ? 'Topics' : `Topics in ${esc(bu)}`}:</span>${cov.all.map(t => `<span class="uv-t${cov.hit.has(t) ? ' on' : ''}" title="${cov.hit.has(t) ? 'A day’s Topic box names it' : 'No day names it yet'}">${cov.hit.has(t) ? '✓ ' : ''}${esc(t)}</span>`).join('')}</div>
    ${cov.all.length > cov.hit.size ? `<p class="help m-0">${cov.all.length - cov.hit.size} of ${cov.all.length} topics ${cov.all.length - cov.hit.size === 1 ? 'isn’t' : 'aren’t'} named in any day’s Topic box yet.</p>` : '<p class="help m-0">Every topic is named in a day.</p>'}` : '';
  const tr = x => x.off ? `<tr class="uv-off"><td>${PL_DOW[(plDate(x.s).getDay() + 6) % 7].slice(0, 3)} ${plMD(x.s)}</td><td colspan="5">${esc(x.off)}</td></tr>`
    : `<tr class="${x.s === today ? 'uv-today' : ''}" data-act="uv-go" data-d="${x.s}" tabindex="0" title="Open this week"><td>${PL_DOW[(plDate(x.s).getDay() + 6) % 7].slice(0, 3)} ${plMD(x.s)}</td><td>${esc(tName(x.d.type))}</td><td>${esc(String(x.d.topic || '').trim().split('\n').join('; '))}</td><td>${esc(first(x.d.obj))}</td><td>${esc(handed(x.d).join('; '))}</td><td>${esc(first(x.d.hw))}</td></tr>`;
  return `<p class="uv-facts">${facts.map(esc).join(' · ')}</p>${chips}
    <div class="uv-wrap"><table class="uv"><thead><tr><th>Day</th><th>Kind</th><th>Topic</th><th>Objective</th><th>Handed out</th><th>Homework</th></tr></thead><tbody>${rows.map(tr).join('')}</tbody></table></div>`;
}
const UV_CSS = `.uv-facts{margin:0 0 8px;font-weight:600}
.uv-cov{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:4px}
.uv-t{border:1px solid #cbd5e1;border-radius:999px;padding:2px 10px;font-size:13px;color:#475569}
.uv-t.on{border-color:#16a34a;color:#166534;background:#f0fdf4}
.uv-wrap{max-height:56vh;overflow:auto;margin-top:10px;border:1px solid #e2e8f0;border-radius:8px}
table.uv{width:100%;border-collapse:collapse;font-size:13px}
table.uv th{position:sticky;top:0;background:#f8fafc;text-align:left;padding:6px 8px;border-bottom:1px solid #e2e8f0}
table.uv td{padding:6px 8px;border-bottom:1px solid #f1f5f9;vertical-align:top}
table.uv td:first-child{white-space:nowrap}
table.uv tbody tr[data-act]{cursor:pointer}
table.uv tbody tr[data-act]:hover,table.uv tbody tr[data-act]:focus{background:#f1f5f9;outline:none}
tr.uv-off td{color:#64748b;font-style:italic;background:#f8fafc}
tr.uv-today td{background:#eff6ff}
@media print{.uv-wrap{max-height:none;overflow:visible;border:0}.uv-t{border-color:#999;color:#000;background:none}table.uv th{position:static}}`;
async function unitViewDialog(u0){
  const k = plCourse(), b = plBook(k), units = uvUnits(b);
  if (!units.length){ toast('Name a unit in your plans first', 'error'); return; }
  const pick = x => units.find(y => uvKey(y) === uvKey(x));
  const u = (u0 && pick(u0)) || pick(plUnitOf(b, plWeek()).u) || pick(plUnitOf(b, plISO(new Date())).u) || units[units.length - 1];
  if (!$('#uv-style')){ const st = document.createElement('style'); st.id = 'uv-style'; st.textContent = UV_CSS; document.head.appendChild(st); }
  const r = await modal({title:`Unit view · ${plCourseName(k)}`, wide:true,
    body:`<div class="flex gap-2 items-center mb-2"><label class="help" for="uv-u">Unit</label><select class="inp" id="uv-u" style="width:auto">${units.map(x => `<option${x === u ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select></div><div id="uv-body">${uvBody(k, u)}</div>`,
    actions:[{label:'Close', value:null}, {label:'Print the unit', kind:'primary', run:root => $('#uv-u', root).value}],
    onOpen:root => {
      $('#uv-u', root).addEventListener('change', e => { $('#uv-body', root).innerHTML = uvBody(k, e.target.value); });
      root.addEventListener('click', e => { const tr = e.target.closest('tr[data-act="uv-go"]'); if (!tr) return; e.stopPropagation(); uvGo(root, tr.dataset.d); }, true);
      root.addEventListener('keydown', e => { const tr = e.target.closest && e.target.closest('tr[data-act="uv-go"]'); if (tr && e.key === 'Enter'){ e.preventDefault(); uvGo(root, tr.dataset.d); } });
    }});
  if (r) uvPrint(k, r);
}
// close the dialog and open the row's week
function uvGo(root, s){ S.ui.planWeek = plMonday(s); saveSoon(); const c = [...$$('button', root.closest('dialog') || root)].find(x => x.textContent.trim() === 'Close'); if (c) c.click(); renderPlan(); }
function uvPrint(k, u){
  $('#page-style').textContent = '@page{size:letter landscape;margin:.5in}' + UV_CSS;
  $('#print-root').innerHTML = `<div style="font:11pt/1.35 Inter,system-ui,sans-serif;color:#000"><h1 style="font-size:16pt;margin:0 0 6px">${esc(plCourseName(k))} · ${esc(u)}${S.meta.me ? ` · ${esc(S.meta.me)}` : ''}</h1>${uvBody(k, u)}</div>`;
  printAs(`Unit plan - ${plCourseName(k)} - ${u}`);
  setTimeout(() => { try { window.print(); } catch { toast('Printing is blocked here.', 'error'); } }, 60);
}
Object.assign(ACT, {'uv-open':b => unitViewDialog(b && b.dataset && b.dataset.u)});
