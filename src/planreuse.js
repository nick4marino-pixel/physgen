/* ---------- Things a teacher uses on many days: unit resources and saved standards ----------
   Unit resources: a file put on a unit (b.units[u].files = [{u, t}]) shows as a chip in Resources on every day of that unit,
   prints with each day and goes everywhere a day's files go. One day can hide it (day.resHide = [address]).
   Reusing standards: + Standards → Reuse lists every set of standards already written in any course's plans or unit
   standards, most used first. One click puts a set on the day, or on the whole unit. "Use for the whole unit" moves a
   day's standards up to its unit, so every day of the unit shows them (gray) without copying. */
const plUnitRec = (b, u) => { const k = plUnitKey(b, u); return k && isObj(b.units[k]) ? b.units[k] : null; };
const plUnitFiles = (b, u) => { const r = plUnitRec(b, u); return r && Array.isArray(r.files) ? r.files : []; };
const plResHide = d => (d && Array.isArray(d.resHide) ? d.resHide : []);
// the unit's files that show on day s
function plUnitFilesOn(b, s){ const u = plUnitOf(b, s).u, hide = plResHide(b.days[s]); return plUnitFiles(b, u).filter(x => !hide.includes(x.u)); }
function plUnitFilesSet(b, u, list){
  const k = plUnitKey(b, u), r = b.units[k] = isObj(b.units[k]) ? b.units[k] : {std:''};
  if (list.length) r.files = list; else Reflect.deleteProperty(r, 'files');
  saveSoon();
}
function plUnitChips(b, s){
  const u = plUnitOf(b, s).u; if (!u) return '';
  const on = plUnitFilesOn(b, s), hid = plUnitFiles(b, u).length - on.length;
  if (!on.length && !hid) return '';
  return `<div class="pl-tools pl-files">${on.map(x => `<a class="pl-chip pl-file pl-ufile" href="${esc(x.u)}" target="_blank" rel="noopener" data-pl-ufile="${esc(x.u)}" data-d="${s}" title="${esc(plFileName(x))}, on every day of ${esc(u)}. Click to open; right-click to hide it on this day or change it for the unit.">${plFileIcon(x.u, x.t)}<span>${esc(plFileName(x))}</span></a>`).join('')}${hid ? `<button class="btn sm pl-mini" data-act="pl-ufile-show" data-d="${s}" title="Show the unit’s files on this day again">${hid} unit file${hid === 1 ? '' : 's'} hidden · Show</button>` : ''}</div>`;
}
document.addEventListener('contextmenu', e => { const a = e.target.closest && e.target.closest('a[data-pl-ufile]'); if (!a) return; e.preventDefault(); plUnitFileEdit(a.dataset.d, a.dataset.plUfile); });
async function plUnitFileEdit(s, url){
  const b = plBook(), u = plUnitOf(b, s).u, list = plUnitFiles(b, u).slice(), i = list.findIndex(x => x.u === url), x = list[i]; if (!x) return;
  const r = await modal({title:plFileName(x),
    body:`<p class="help mt-0">This file is on every day of <b>${esc(u)}</b>. A new name or link changes it on every day.</p>${F('Name', `<input class="inp" id="pl-ue-n" value="${esc(x.t || '')}" placeholder="${esc(plFileKind(x.u).label)}">`)}${F('Link', `<input class="inp mono" id="pl-ue-u" value="${esc(x.u)}" style="font-size:12px">`)}`,
    actions:[{label:'Hide on this day', value:{hide:true}}, {label:'Take it off the unit', value:{drop:true}}, {label:'Copy link', run:async () => { toast(await copyText(x.u) ? 'Link copied' : 'Copy failed', 'success'); return false; }}, {label:'Save', kind:'primary', run:root => ({t:$('#pl-ue-n', root).value.trim(), u:$('#pl-ue-u', root).value.trim()})}], onOpen:root => { gdPreload(); plNameWire(root, '#pl-ue-u', '#pl-ue-n'); }});
  if (!r) return;
  if (r.hide){ const d = b.days[s] || (b.days[s] = {}); d.resHide = plResHide(d).concat(x.u); saveSoon(); renderPlan(); toast('Hidden on this day', 'success'); return; }
  if (r.drop){ list.splice(i, 1); plUnitFilesSet(b, u, list); renderPlan(); toast(`Taken off ${u}`, 'success'); return; }
  if (!/^https?:\/\//.test(r.u)){ toast('A link starts with http:// or https://', 'error'); return; }
  list[i] = {u:r.u, t:r.t}; plUnitFilesSet(b, u, list); renderPlan();
}
// a day's own file → every day of its unit
function plFileToUnit(s, f, i){
  const b = plBook(), u = plUnitOf(b, s).u, own = plFilesOf(b.days[s], f).slice(), x = own[i]; if (!u || !x) return;
  const list = plUnitFiles(b, u); if (!list.some(y => y.u === x.u)) plUnitFilesSet(b, u, list.concat({u:x.u, t:x.t}));
  // the same file written on other days of the unit is now covered by the unit
  let n = 0; Object.keys(b.days).forEach(t => { if (plUnitOf(b, t).u !== u) return; ['res', 'hw'].forEach(g => { const fs = plFilesOf(b.days[t], g); if (g === 'res' && fs.some(y => y.u === x.u)){ plFilesSet(b, t, g, fs.filter(y => y.u !== x.u)); n++; } }); });
  renderPlan(); toast(`${plFileName(x)} is on every day of ${u}${n > 1 ? ` (${n} days had it; it shows once now)` : ''}`, 'success');
}

/* ---------- Reusing standards ---------- */
const plStdKey = t => String(t || '').replace(/\s+/g, ' ').trim().toLowerCase();
// every set of standards written so far, most used first
function plStdSets(){
  const sets = new Map(), P = plData();
  const add = (t, s, n) => { const v = String(t || '').trim(); if (!v) return; const key = plStdKey(v), o = sets.get(key) || {t:v, n:0, last:''}; o.n += n; if (s > o.last) o.last = s; sets.set(key, o); };
  Object.values(P.plans || {}).forEach(bk => { if (!bk) return;
    Object.entries(bk.days || {}).forEach(([s, d]) => add(d && d.std, s, 1));
    // a unit's standards count once for each day that shows them
    Object.entries(bk.units || {}).forEach(([u, r]) => { if (!r || !String(r.std || '').trim()) return; const ds = Object.keys(bk.days || {}).filter(s => !String((bk.days[s] || {}).std || '').trim() && plUnitOf(bk, s).u === u); add(r.std, ds.sort().pop() || '', Math.max(1, ds.length)); }); });
  return [...sets.values()].sort((a, b) => b.n - a.n || (b.last > a.last ? 1 : -1));
}
const plStdHead = t => { const codes = plStdCodes(t), ng = [...new Set(String(t).match(/HS-[A-Z]{2,4}\d?-\d+|HS-(SEP|CCC)[\w-]*/g) || [])]; const c = codes.concat(ng);
  return c.length ? c.join(', ') : String(t).split('\n').find(l => l.trim()) || ''; };
async function plStdReuse(s){
  const b = plBook(), u = plUnitOf(b, s).u, sets = plStdSets();
  if (!sets.length){ toast('No standards written yet. Pick some with + Standards first, and they show up here to reuse.', ''); return; }
  const row = (x, i) => `<button class="pl-reuse" type="button" data-i="${i}"><b>${esc(plStdHead(x.t))}</b><span class="help">${x.n} day${x.n === 1 ? '' : 's'}</span><span class="pl-reuse-t">${esc(x.t.length > 260 ? x.t.slice(0, 260) + '…' : x.t)}</span></button>`;
  const r = await modal({title:`Reuse standards, ${PL_DOW[(plDate(s).getDay() + 6) % 7]} ${plUS(s)}`, wide:true,
    body:`<p class="help mt-0">Every set of standards in your plans, most used first. Click one to use it.</p>
      <input class="inp" id="pl-ru-q" placeholder="Search: PS2-1, momentum, 3.2.9-12…" style="width:100%;margin-bottom:8px">
      ${u ? `<label class="tog" style="margin-bottom:8px"><input type="checkbox" id="pl-ru-unit"${plData().stdToUnit ? ' checked' : ''}>Use it for every day of <b>${esc(u)}</b> (days with their own standards keep them)</label>` : ''}
      <div class="pl-pick" id="pl-ru-list">${sets.map(row).join('')}</div>`,
    // a click on a set closes the dialog through Cancel, which hands back the pick
    actions:[{label:'Cancel', run:root => root.dataset.pick ? {i:+root.dataset.pick, unit:root.dataset.unit === '1'} : null}],
    onOpen:root => {
      Reflect.deleteProperty(root.dataset, 'pick');
      $('#pl-ru-q', root).addEventListener('input', e => { const q = e.target.value.trim().toLowerCase(); $$('.pl-reuse', root).forEach(bt => { bt.hidden = !!q && !sets[+bt.dataset.i].t.toLowerCase().includes(q); }); });
      $('#pl-ru-list', root).addEventListener('click', e => { const bt = e.target.closest('.pl-reuse'); if (!bt) return; root.dataset.pick = bt.dataset.i; root.dataset.unit = $('#pl-ru-unit', root) && $('#pl-ru-unit', root).checked ? '1' : ''; $('[data-mi="0"]', root).click(); });
    }});
  if (!r) return;
  const toUnit = r.unit; plData().stdToUnit = toUnit;
  const t = sets[r.i].t;
  if (toUnit && u){ const uk = plUnitKey(b, u), rec = b.units[uk] = isObj(b.units[uk]) ? b.units[uk] : {}; rec.std = t; const d = b.days[s]; if (d && plStdKey(d.std) === plStdKey(t)) Reflect.deleteProperty(d, 'std'); if (d && !String(d.std || '').trim()) Reflect.deleteProperty(d, 'std'); plDayDrop(b, s); toast(`Every day of ${u} now shows these standards`, 'success'); }
  else { const d = b.days[s] || (b.days[s] = {}); d.std = t; toast('Standards added to this day', 'success'); }
  saveSoon(); renderPlan();
}
// this day's standards become the unit's: every day of the unit without its own shows them, and days with the same text use the unit's
function plStdToUnit(s){
  const b = plBook(), u = plUnitOf(b, s).u, ta = $(`.pl-ta[data-pl-d="${s}"][data-pl-f="std"]`), t = String((ta ? ta.value : (b.days[s] || {}).std) || '').trim(); if (!u) return;
  if (!t){ toast(plUnitStd(b, u) ? `This day already shows the standards of ${u} (gray text).` : 'Write or pick standards on this day first, then use them for the whole unit.', ''); return; }
  const uk = plUnitKey(b, u), rec = b.units[uk] = isObj(b.units[uk]) ? b.units[uk] : {}; rec.std = t;
  let n = 0; Object.keys(b.days).forEach(x => { const d = b.days[x]; if (d && plUnitNorm(plUnitOf(b, x).u) === plUnitNorm(u) && plStdKey(d.std) === plStdKey(t)){ Reflect.deleteProperty(d, 'std'); plDayDrop(b, x); n++; } });
  saveSoon(); renderPlan(); toast(`These are now the standards for every day of ${u}. Days with their own standards keep them.`, 'success');
}
function plStdTools(d, s){
  const b = plBook(), u = plUnitOf(b, s).u, own = String((d && d.std) || '').trim();
  const up = u ? `<button class="btn sm pl-mini" data-act="pl-std-unit" data-d="${s}" title="Show this day’s standards on every day of ${esc(u)}">Whole unit</button>` : '';
  return `<div class="pl-tools"><button class="btn sm pl-mini" data-act="pl-std" data-d="${s}" title="Pick from the PA STEELS standards in EZA Physics">+ Standards</button><button class="btn sm pl-mini" data-act="pl-std-reuse" data-d="${s}" title="Standards you have used before, most used first">Reuse</button>${up}</div>`;
}
Object.assign(ACT, {
  'pl-std-reuse':bt => plStdReuse(bt.dataset.d),
  'pl-std-unit':bt => plStdToUnit(bt.dataset.d),
  'pl-ufile-show':bt => { const b = plBook(), d = b.days[bt.dataset.d]; if (d){ Reflect.deleteProperty(d, 'resHide'); plDayDrop(b, bt.dataset.d); saveSoon(); } renderPlan(); }});
