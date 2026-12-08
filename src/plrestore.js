/* ---------- Bring back plans from a restore point ----------
   Restore points (the daily one, ones made by hand, and the copy a sync keeps when both computers changed the same day)
   hold the lesson plans. Restoring a whole point would also undo everything done since, so this brings back only the
   days the teacher ticks, into the plans as they are now. Days that are empty now start ticked. A restore point of the
   plans as they are now is made first, so this can be undone the same way. */
const plrBrief = d => { if (!isObj(d)) return ''; const t = [plTopicList(d.topic).join(', '), String(d.obj || '').split('\n')[0], String(d.struct || '').split('\n')[0]].map(x => String(x || '').replace(/[*_]{1,2}/g, '').trim()).filter(Boolean).join(' · '); return t.length > 110 ? t.slice(0, 107) + '…' : t; };
// What a restore point would bring back: every planned day there that differs from the same day now
function plrDiff(then){
  const P = plData(), out = [];
  if (!isObj(then) || !isObj(then.plans)) return out;
  Object.entries(then.plans).forEach(([k, bk]) => { if (!isObj(bk) || !isObj(bk.days)) return;
    const now = isObj(P.plans[k]) && isObj(P.plans[k].days) ? P.plans[k].days : {};
    Object.entries(bk.days).forEach(([s, d]) => { if (!plDate(s) || plEmpty(d) || csJ(d) === csJ(now[s])) return;
      out.push({k, s, d, gone:plEmpty(now[s]), now:now[s]}); }); });
  return out.sort((a, b) => a.s < b.s ? -1 : a.s > b.s ? 1 : String(a.k).localeCompare(String(b.k)));
}
async function plrPoints(){
  const list = await snapList(), out = [];
  for (const x of list){ if (x.auto) continue; const rec = await snapGet(x.key), pl = rec && rec.data && rec.data.planner;
    if (!isObj(pl)) continue; const diff = plrDiff(pl); out.push({key:x.key, created:x.created, label:x.label, plans:pl, diff}); }
  return out;
}
function plrListHTML(diff){
  if (!diff.length) return '<p class="help m-0">Every planned day in this restore point is the same as now.</p>';
  const many = new Set(diff.map(x => x.k)).size > 1, weeks = new Map();
  diff.forEach((x, i) => { const w = plMonday(x.s); if (!weeks.has(w)) weeks.set(w, []); weeks.get(w).push([x, i]); });
  return [...weeks.entries()].map(([w, rows]) => `<fieldset class="plr-wk"><legend><label class="tog"><input type="checkbox" class="plr-w"${rows.every(([x]) => x.gone) ? ' checked' : ''}><b>Week of ${esc(plMD(w))}</b></label></legend>
    ${rows.map(([x, i]) => `<label class="tog plr-row"><input type="checkbox" class="plr-d" data-i="${i}"${x.gone ? ' checked' : ''}><span><b>${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][plDate(x.s).getDay()]} ${esc(plMD(x.s))}</b>${many ? ` <span class="help">${esc(plCourseName(x.k))}</span>` : ''} <span class="plr-tag" data-gone="${x.gone ? 1 : 0}">${x.gone ? 'Empty now' : 'Different now'}</span>
      <span class="help plr-then">Then: ${esc(plrBrief(x.d) || '(planned)')}</span>${x.gone ? '' : `<span class="help plr-now">Now: ${esc(plrBrief(x.now) || '(planned)')}</span>`}</span></label>`).join('')}</fieldset>`).join('');
}
async function plrDialog(){
  if (DB.mode !== 'idb'){ toast('Restore points need the browser database, which this browser has blocked here.', 'error'); return; }
  const pts = await plrPoints();
  if (!pts.length){ toast('No restore point in this browser has lesson plans yet.', 'error'); return; }
  let cur = pts.find(p => p.diff.length) || pts[0];
  const when = p => new Date(p.created).toLocaleString([], {weekday:'short', month:'short', day:'numeric', hour:'numeric', minute:'2-digit'});
  const optHTML = p => `<option value="${esc(p.key)}"${p === cur ? ' selected' : ''}>${esc(when(p))} · ${esc(p.label)} · ${p.diff.filter(x => x.gone).length} empty now, ${p.diff.filter(x => !x.gone).length} different</option>`;
  const r = await modal({title:'Bring back plans', wide:true,
    body:`<p class="help mt-0">Pick a restore point, then tick the days to bring back. Only those days change; everything else stays as it is now. Days that are empty now are ticked for you. Restore points live in this browser, so on another computer or Chrome profile, open this there too.</p>
      ${F('Restore point', `<select class="inp" id="plr-pt">${pts.map(optHTML).join('')}</select>`)}
      <div class="flex gap-2 flex-wrap mb-2"><button type="button" class="btn sm" id="plr-gone">Tick days empty now</button><button type="button" class="btn sm" id="plr-all">Tick all</button><button type="button" class="btn sm" id="plr-none">Tick none</button></div>
      <div id="plr-list" class="plr-list"></div><p class="pl-hint" id="plr-sum" role="status"></p>
      <style>.plr-list{max-height:52vh;overflow:auto;display:grid;gap:8px}.plr-wk{display:grid;gap:6px;border:1px solid var(--line,#ddd);border-radius:10px;padding:6px 10px 8px;margin:0}.plr-wk legend{padding:0 4px}.plr-row{align-items:flex-start}.plr-row>span{display:grid;gap:1px}.plr-tag{font-size:11px;font-weight:600;color:var(--muted,#666)}.plr-tag[data-gone="1"]{color:var(--accent,#2563eb)}</style>`,
    onOpen:root => {
      const sum = () => { const n = $$('.plr-d:checked', root).length; $('#plr-sum', root).textContent = n ? `${n} day${n === 1 ? '' : 's'} will come back.` : 'No days ticked.'; };
      const draw = () => { $('#plr-list', root).innerHTML = plrListHTML(cur.diff); sum(); };
      draw();
      $('#plr-pt', root).addEventListener('change', e => { cur = pts.find(p => p.key === e.target.value) || cur; draw(); });
      const tick = f => { $$('.plr-d', root).forEach(c => { c.checked = f(cur.diff[+c.dataset.i]); }); $$('.plr-wk', root).forEach(w => { $('.plr-w', w).checked = $$('.plr-d', w).every(c => c.checked); }); sum(); };
      $('#plr-gone', root).onclick = () => tick(x => x.gone); $('#plr-all', root).onclick = () => tick(() => true); $('#plr-none', root).onclick = () => tick(() => false);
      $('#plr-list', root).addEventListener('change', e => { const t = e.target, w = t.closest('.plr-wk'); if (!w) return;
        if (t.classList.contains('plr-w')) $$('.plr-d', w).forEach(c => { c.checked = t.checked; }); else $('.plr-w', w).checked = $$('.plr-d', w).every(c => c.checked);
        sum(); });
    },
    actions:[{label:'Cancel', value:null}, {label:'Bring back', kind:'primary', run:root => { const pick = $$('.plr-d:checked', root).map(c => cur.diff[+c.dataset.i]).filter(Boolean);
      if (!pick.length){ toast('Tick the days to bring back first', 'error'); return false; } return pick; }}]});
  if (!r) return;
  await snapTake('Before bringing back plans');
  const P = plData();
  r.forEach(x => { if (!isObj(P.plans[x.k])) P.plans[x.k] = {}; const b = P.plans[x.k]; if (!isObj(b.days)) b.days = {}; if (!isObj(b.units)) b.units = {}; b.days[x.s] = clone(x.d); });
  S.ui.planCourse = r[0].k; S.ui.planWeek = plMonday(r[0].s);
  saveSoon(); renderPlan();
  toast(`Brought back ${r.length} day${r.length === 1 ? '' : 's'} of plans. A restore point of the plans before this was saved first.`, 'success');
}
Object.assign(ACT, {'plr-open':() => plrDialog()});
