/* ---------- Student heat ratings ----------
   After each practice problem, students can tap Mild, Medium or Spicy. The ratings go, with no names, to a Google Sheet
   the teacher owns (a short Apps Script web app the teacher deploys once). PhysGen reads the totals back, and once a
   question has enough ratings, the students' average sets the heat level that tests draw by. */
const HEAT_URL_RE = /^https:\/\/script\.google\.com\/(a\/macros\/[\w.-]+|macros)\/s\/[\w-]+\/exec$/;
const heatCfg = () => (S.meta.heat = isObj(S.meta.heat) ? S.meta.heat : {use:true, min:5, counts:{}});
const heatURL = () => { const u = String((S.meta.heat || {}).url || '').trim(); return HEAT_URL_RE.test(u) ? u : ''; };
const HEAT_SYNC = {busy:false};
function heatApply(){ const h = isObj(S.meta.heat) ? S.meta.heat : {}; HEAT.counts = isObj(h.counts) ? h.counts : {}; HEAT.use = h.use !== false; HEAT.min = Math.max(1, Math.floor(+h.min || 5)); }
function heatClean(o){
  const out = {}; if (!isObj(o)) return out;
  Object.keys(o).slice(0, 20000).forEach(k => { const c = o[k]; if (k.length > 120 || !Array.isArray(c)) return; const v = [0, 1, 2].map(i => Math.max(0, Math.floor(+c[i] || 0))); if (v[0] + v[1] + v[2]) out[k] = v; });
  return out;
}
function heatNormURL(u){ u = String(u || '').trim().replace(/[?#].*$/, ''); return u; }
function heatScript(){ return `// PhysGen student heat ratings
// 1. Paste this into Extensions > Apps Script in a new Google Sheet (replace what is there) and save.
// 2. Deploy > New deployment > Select type: Web app. Execute as: Me. Who has access: Anyone. Deploy and authorize.
// 3. Copy the Web app URL (it ends in /exec) into PhysGen.
// Ratings arrive with no names: only a random code for each device, the question and the rating.
const SHEET = 'Ratings';
const LEVELS = ['mild', 'medium', 'spicy'];

function sheet_(){
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let s = ss.getSheetByName(SHEET);
  if (!s){ s = ss.insertSheet(SHEET); s.appendRow(['Time', 'Device', 'Practice set', 'Question id', 'Question', 'Rating']); s.setFrozenRows(1); }
  return s;
}
// Text that starts like a formula is stored as plain text
const clean_ = (v, n) => { v = String(v == null ? '' : v).slice(0, n); return /^[=+\\-@]/.test(v) ? "'" + v : v; };

function doPost(e){
  try {
    const d = JSON.parse(e.postData.contents);
    if (!d || d.app !== 'physgen') return out_({ok:false});
    const rows = (d.r || []).slice(0, 50)
      .filter(x => x && LEVELS.indexOf(x.l) >= 0 && /^[\\w.:-]{1,120}$/.test(String(x.q)))
      .map(x => [new Date(), clean_(d.dev, 40), clean_(d.set, 80), clean_(x.q, 120), clean_(x.t, 120), x.l]);
    if (!rows.length) return out_({ok:false});
    const lock = LockService.getScriptLock(); lock.waitLock(20000);
    try {
      const s = sheet_(), at = s.getLastRow() + 1;
      if (s.getMaxRows() < at + rows.length) s.insertRowsAfter(s.getMaxRows(), rows.length + 500);
      s.getRange(at, 1, rows.length, 6).setValues(rows);
    } finally { lock.releaseLock(); }
    return out_({ok:true, n:rows.length});
  } catch (err){ return out_({ok:false}); }
}

// PhysGen reads the totals: each device's latest rating of each question counts once
function doGet(e){
  const s = sheet_(), n = s.getLastRow(), latest = {};
  if (n > 1) s.getRange(2, 1, n - 1, 6).getValues().forEach(r => { latest[r[1] + '|' + r[3]] = [String(r[3]), String(r[5])]; });
  const counts = {}; let total = 0;
  Object.keys(latest).forEach(k => { const q = latest[k][0], i = LEVELS.indexOf(latest[k][1]); if (i < 0) return; (counts[q] = counts[q] || [0, 0, 0])[i]++; total++; });
  return out_({ok:true, app:'physgen-ratings', v:1, total:total, counts:counts}, e && e.parameter && e.parameter.callback);
}

function out_(o, cb){
  const body = JSON.stringify(o);
  if (cb && /^[\\w.$]{1,60}$/.test(cb)) return ContentService.createTextOutput(cb + '(' + body + ');').setMimeType(ContentService.MimeType.JAVASCRIPT);
  return ContentService.createTextOutput(body).setMimeType(ContentService.MimeType.JSON);
}
`; }
// Same tally as the sheet's doGet, for a CSV downloaded from the sheet
function heatTally(rows){
  const head = rows.findIndex(r => r.some(x => /question id/i.test(x)) && r.some(x => /^rating$/i.test(String(x).trim())));
  if (head < 0) return null;
  const H = rows[head].map(x => String(x).trim().toLowerCase()), iD = H.indexOf('device'), iQ = H.indexOf('question id'), iR = H.indexOf('rating');
  const latest = {}; rows.slice(head + 1).forEach(r => { const q = String(r[iQ] || '').trim(), l = String(r[iR] || '').trim().toLowerCase(); if (!q || !LEVELS.includes(l)) return; latest[(iD >= 0 ? r[iD] : Math.random()) + '|' + q] = [q, l]; });
  const counts = {}; let total = 0;
  Object.values(latest).forEach(([q, l]) => { (counts[q] = counts[q] || [0, 0, 0])[LEVELS.indexOf(l)]++; total++; });
  return {counts, total};
}
function heatJsonp(url){
  return new Promise((res, rej) => {
    const cb = '__pgHeat' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), sc = document.createElement('script');
    const done = () => { clearTimeout(t); try { delete window[cb]; } catch {} sc.remove(); };
    const t = setTimeout(() => { done(); rej(new Error('timeout')); }, 15000);
    window[cb] = j => { done(); if (j && j.app === 'physgen-ratings') res(j); else rej(new Error('bad')); };
    sc.onerror = () => { done(); rej(new Error('blocked')); };
    sc.src = url + '?a=counts&callback=' + cb + '&t=' + Date.now(); document.head.appendChild(sc);
  });
}
async function heatFetch(url){
  try { const r = await fetch(url + '?a=counts&t=' + Date.now(), {cache:'no-store', redirect:'follow'}); const j = await r.json(); if (j && j.app === 'physgen-ratings') return j; throw new Error('bad'); }
  catch (e){ return heatJsonp(url); }
}
function heatAfter(){ heatApply(); S.dirty = true; saveSoon(); if (S.ui.ws === 'data') renderData(); else if (S.ui.ws === 'gen'){ regen(); renderGen(); } else if (S.ui.ws === 'bank') renderBank(); }
async function heatSync(quiet){
  const url = heatURL(); if (!url){ if (!quiet) heatSetupDialog(); return false; }
  if (HEAT_SYNC.busy) return false; HEAT_SYNC.busy = true;
  const h = heatCfg(), b = $('[data-act="heat-sync"]'); if (b){ b.disabled = true; b.textContent = 'Syncing…'; }
  let ok = false;
  try { const j = await heatFetch(url); h.counts = heatClean(j.counts); h.total = +j.total || 0; h.at = new Date().toISOString(); h.err = ''; ok = true; }
  catch (e){ h.err = 'Couldn’t reach your ratings sheet' + (/claude\.(ai|site)|claudeusercontent/.test(location.hostname) ? ' from this preview. Open PhysGen on your GitHub site to sync, or import the sheet as a file.' : '. Check the web app address and that access is set to Anyone.'); }
  HEAT_SYNC.busy = false; heatAfter();
  if (!quiet) toast(ok ? `Synced ${h.total} student rating${h.total === 1 ? '' : 's'} on ${Object.keys(h.counts).length} question${Object.keys(h.counts).length === 1 ? '' : 's'}` : h.err, ok ? 'success' : 'error');
  return ok;
}
async function heatSetupDialog(){
  const h = heatCfg(), code = heatScript();
  const r = await modal({title:'Set up student heat ratings', wide:true, body:`<div class="grid gap-3">
    <p class="m-0">Students rate each practice problem <b>mild</b>, <b>medium</b> or <b>spicy</b> after they finish it. Ratings go to a Google Sheet that you own, with no names attached. This takes about 3 minutes, once.</p>
    <ol class="heat-steps">
      <li><b>Make a new Google Sheet.</b> <a href="https://sheets.new" target="_blank" rel="noopener">Open sheets.new</a> and name it something like “PhysGen ratings”.</li>
      <li><b>Add the script.</b> In the sheet choose <b>Extensions → Apps Script</b>. Delete what’s there, paste this code and press <b>Save</b>.
        <div class="heat-code"><textarea class="inp mono" readonly rows="6" id="hs-code" aria-label="Apps Script code">${esc(code)}</textarea><button class="btn sm" type="button" id="hs-copy">Copy code</button></div></li>
      <li><b>Deploy it.</b> Choose <b>Deploy → New deployment</b>. Click the gear and pick <b>Web app</b>. Set <b>Execute as: Me</b> and <b>Who has access: Anyone</b>, then <b>Deploy</b> and allow access. Google warns that the app isn’t verified because it’s your own script; choose <b>Advanced → Go to (your project)</b>.</li>
      <li><b>Paste the Web app URL here.</b> It ends in <span class="mono">/exec</span>.
        <div class="flex gap-2 mt-1"><input class="inp mono" id="hs-url" placeholder="https://script.google.com/macros/s/…/exec" value="${esc(h.url || '')}" autocomplete="off" spellcheck="false"><button class="btn sm" type="button" id="hs-test">Test it</button></div>
        <p class="help m-0 mt-1" id="hs-msg" role="status"></p></li>
    </ol>
    <p class="help m-0">If your school account won’t allow “Anyone”, make the sheet with a personal Google account. Practice pages you make after this ask students to rate problems (you can turn it off for any page). Links you shared before don’t.</p></div>`,
    actions:[{label:'Cancel', value:null}].concat(h.url ? [{label:'Disconnect', value:'__off'}] : []).concat([{label:'Save', kind:'primary', run:root => {
      const u = heatNormURL($('#hs-url', root).value);
      if (/\/dev$/.test(u)){ $('#hs-msg', root).innerHTML = '<span class="tx-bad">That’s the test address (it ends in /dev). Use the Web app URL from Deploy → Manage deployments, which ends in /exec.</span>'; return false; }
      if (!HEAT_URL_RE.test(u)){ $('#hs-msg', root).innerHTML = '<span class="tx-bad">Paste the Web app URL. It starts with https://script.google.com/ and ends in /exec.</span>'; return false; }
      return u; }}]),
    onOpen:root => {
      $('#hs-copy', root).onclick = async () => { toast(await copyText(code) ? 'Code copied' : 'Copy failed. Select the code and copy it.', 'success'); };
      $('#hs-test', root).onclick = async () => { const u = heatNormURL($('#hs-url', root).value), m = $('#hs-msg', root);
        if (!HEAT_URL_RE.test(u)){ m.innerHTML = '<span class="tx-bad">Paste the Web app URL first. It ends in /exec.</span>'; return; }
        m.textContent = 'Testing…';
        try { const j = await heatFetch(u); m.innerHTML = `<span class="tx-ok">✓ Connected.</span> ${j.total ? `${j.total} rating${j.total === 1 ? '' : 's'} so far.` : 'No ratings yet.'}`; }
        catch (e){ m.innerHTML = `<span class="tx-bad">Couldn’t reach it${/claude\.(ai|site)|claudeusercontent/.test(location.hostname) ? ' from this preview window, which blocks outside connections. You can still save it: practice pages will send ratings, and you can sync from PhysGen on your GitHub site' : '. Check that access is set to Anyone, and that you copied the /exec address'}.</span>`; } };
    }});
  if (!r) return false;
  if (r === '__off'){ delete h.url; h.err = ''; saveSoon(); toast('Ratings sheet disconnected. Ratings you already synced stay.'); heatAfter(); return false; }
  h.url = r; h.err = ''; saveSoon(); toast('Ratings sheet saved', 'success'); heatSync(true); heatAfter();
  return true;
}
async function heatImportDialog(){
  const r = await modal({title:'Import student ratings from a file', wide:true, body:`<div class="grid gap-2">
    <p class="help m-0">In your ratings sheet choose <b>File → Download → Comma-separated values (.csv)</b> on the <b>Ratings</b> tab, then choose the file here or paste it. This replaces the ratings PhysGen has with the ones in the file.</p>
    <input type="file" id="hi-file" accept=".csv,.tsv,.txt"><textarea class="inp mono" id="hi-text" rows="7" placeholder="Time,Device,Practice set,Question id,Question,Rating"></textarea></div>`,
    actions:[{label:'Cancel', value:null}, {label:'Import', kind:'primary', run:root => $('#hi-text', root).value}],
    onOpen:root => { $('#hi-file', root).onchange = async e => { const f = e.target.files[0]; if (f) $('#hi-text', root).value = await f.text(); }; }});
  if (!r) return;
  const t = heatTally(parseCSV(r));
  if (!t){ toast('That file has no Question id and Rating columns. Download the Ratings tab of your sheet.', 'error'); return; }
  const h = heatCfg(); h.counts = heatClean(t.counts); h.total = t.total; h.at = new Date().toISOString(); h.err = ''; heatAfter();
  toast(`Imported ${t.total} rating${t.total === 1 ? '' : 's'} on ${Object.keys(h.counts).length} question${Object.keys(h.counts).length === 1 ? '' : 's'}`, 'success');
}
// Stacked bar of mild / medium / spicy ratings
function heatBar(i){
  if (!i.n) return '<span class="help">No ratings</span>';
  return `<div class="hb" role="img" aria-label="${i.c[0]} mild, ${i.c[1]} medium, ${i.c[2]} spicy"><div class="hb-bar">${LEVELS.map((l, k) => i.c[k] ? `<span class="hb-${l}" style="flex:${i.c[k]}"></span>` : '').join('')}</div><span class="hb-t">${i.c[0]} · ${i.c[1]} · ${i.c[2]}</span></div>`;
}
// The bank editor's note under "Heat level"
function heatNoteHTML(q){
  const i = heatInfo(q); if (!i.n) return '';
  const by = heatByStudents(q);
  return `<div class="heat-note"><div class="flex items-center gap-2 flex-wrap"><span class="fld-l m-0">Students rate it</span>${lvlChip(i.lvl)}${heatBar(i)}<span class="help">${i.n} rating${i.n === 1 ? '' : 's'}</span></div>
    <div class="flex items-center gap-2 flex-wrap"><span class="help">${by ? `Tests treat it as <b>${LEVEL_LABEL[i.lvl]}</b>.` : q.heatLock ? 'You chose to keep your label for this question.' : !HEAT.use ? 'Student ratings are turned off in Data → Ratings.' : `Tests use your label until ${HEAT.min} students rate it.`}</span>
    ${by && i.lvl !== q.level ? `<button class="btn sm" data-act="heat-adopt" data-id="${esc(q.id)}">Make ${LEVEL_LABEL[i.lvl]} my label</button>` : ''}${HEAT.use ? `<button class="btn sm ghost" data-act="heat-lock" data-id="${esc(q.id)}">${q.heatLock ? 'Use student ratings' : 'Keep my label'}</button>` : ''}</div></div>`;
}
function renderDataRatings(){
  heatApply();
  const side = $('#data-side'), main = $('#data-main'), h = heatCfg(), url = heatURL();
  const rated = S.bank.filter(q => heatInfo(q).n), total = rated.reduce((a, q) => a + heatInfo(q).n, 0);
  const topics = [...new Set(rated.map(q => q.topic || 'No topic'))].sort(unitSort);
  const sel = (k, val, opts, label) => `<label class="fld"><span class="fld-l">${label}</span><select class="inp" data-d="${k}">${opts.map(([v, l]) => `<option value="${esc(v)}"${String(val) === String(v) ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
  side.innerHTML = `<p class="help m-0">Students rate each practice problem mild, medium or spicy after they finish it. Ratings are anonymous and go to a Google Sheet you own.</p>
    <div class="card card-b grid gap-2">${url ? `<div class="flex items-center gap-2"><span class="heat-dot${h.err ? ' bad' : ''}"></span><b>Ratings sheet connected</b></div>
      <span class="help">${h.at ? 'Last synced ' + fmtDate(h.at) + ', ' + new Date(h.at).toLocaleTimeString(undefined, {hour:'numeric', minute:'2-digit'}) : 'Not synced yet'}</span>${h.err ? `<span class="help tx-bad">${esc(h.err)}</span>` : ''}
      <div class="flex gap-2 flex-wrap"><button class="btn primary sm" data-act="heat-sync">Sync ratings now</button><button class="btn sm" data-act="heat-setup">Sheet settings…</button></div>`
      : `<b>Not set up yet</b><span class="help">A one-time setup of about 3 minutes: make a Google Sheet, paste in a short script, and copy its web address here.</span><button class="btn primary sm" data-act="heat-setup">Set up student ratings…</button>`}</div>
    <div class="card card-b grid gap-2"><label class="tog"><input type="checkbox" id="heat-use"${h.use !== false ? ' checked' : ''}><span><b>Let student ratings set heat levels</b></span></label>
      <label class="fld"><span class="fld-l">Once a question has at least</span><select class="inp" id="heat-min"${h.use !== false ? '' : ' disabled'}>${[3, 5, 8, 10, 15, 20, 30].map(n => `<option value="${n}"${HEAT.min === n ? ' selected' : ''}>${n} ratings</option>`).join('')}</select></label>
      <span class="help">Then tests that pull mild, medium and spicy questions go by the students’ average. Until then, your own label is used. You can keep your label on any question.</span></div>
    ${rated.length ? foldFilters(sel('rtopic', S.ui.rtopic || '', [['', 'All units']].concat(topics.map(t => [t, t])), 'Unit') + sel('rshow', S.ui.rshow || '', [['', 'Every rated question'], ['diff', 'Students disagree with my label'], ['set', 'Set by students'], ['wait', 'Waiting for more ratings']], 'Show'), [S.ui.rtopic, S.ui.rshow].filter(Boolean).length) : ''}
    <div class="card card-b grid gap-1"><b>${total} rating${total === 1 ? '' : 's'}</b><span class="help">${rated.length} question${rated.length === 1 ? '' : 's'} rated · ${rated.filter(heatByStudents).length} set by students</span></div>
    <button class="btn sm" data-act="heat-import">Import ratings from a file…</button>`;
  if (!rated.length){ main.innerHTML = emptyState('pepper', 'No student ratings yet', url ? 'Make a student practice page (Test generator → Give this test… → Student practice page) and share it. After each problem, students tap Mild, Medium or Spicy. Sync here to see their ratings.' : 'Set up a ratings sheet first. Then every practice page you share asks students to rate each problem mild, medium or spicy, and their ratings show up here.', url ? '<button class="btn primary" data-act="heat-sync">Sync ratings now</button>' : '<button class="btn primary" data-act="heat-setup">Set up student ratings…</button>', ['#ff8a5c', '#e8603f']); return; }
  const show = S.ui.rshow || '';
  const rows = rated.filter(q => (!S.ui.rtopic || (q.topic || 'No topic') === S.ui.rtopic)).map(q => ({q, i:heatInfo(q), by:heatByStudents(q)}))
    .filter(r => !show || (show === 'diff' ? r.i.lvl !== (r.q.level || '') : show === 'set' ? r.by : !r.by && !r.q.heatLock && r.i.n < HEAT.min))
    .sort((a, b) => b.i.n - a.i.n || a.q.title.localeCompare(b.q.title));
  main.innerHTML = `<div class="card" style="overflow:auto"><table class="gtab w-full heat-tab"><thead><tr><th>Question</th><th>Your label</th><th>Students say</th><th>Ratings <span class="help">(mild · medium · spicy)</span></th><th>Tests use</th><th></th></tr></thead><tbody>
    ${rows.map(({q, i, by}) => `<tr><td><button class="underline text-left" data-act="go-q" data-id="${esc(q.id)}">${esc(q.title)}</button><div class="help">${esc(q.topic || '')} · ${TYPE_LABEL[q.type]}</div></td>
      <td>${lvlChip(q.level) || '<span class="help">Not set</span>'}</td><td>${lvlChip(i.lvl)}</td><td>${heatBar(i)}<div class="help">${i.n} rating${i.n === 1 ? '' : 's'}</div></td>
      <td>${lvlChip(heatOf(q)) || '<span class="help">—</span>'}<div class="help">${by ? 'from students' : q.heatLock ? 'your label (kept)' : !HEAT.use ? 'your label' : `your label · ${HEAT.min - i.n} more to switch`}</div></td>
      <td><div class="flex gap-1 flex-wrap justify-end">${i.lvl !== q.level && i.n >= Math.min(3, HEAT.min) ? `<button class="btn sm" data-act="heat-adopt" data-id="${esc(q.id)}">Make ${LEVEL_LABEL[i.lvl]} my label</button>` : ''}${HEAT.use ? `<button class="btn sm ghost" data-act="heat-lock" data-id="${esc(q.id)}">${q.heatLock ? 'Use ratings' : 'Keep my label'}</button>` : ''}</div></td></tr>`).join('') || '<tr><td colspan="6" class="help">No questions match these filters.</td></tr>'}
  </tbody></table></div>`;
}
Object.assign(ACT, {
  'heat-setup':() => heatSetupDialog(),
  'heat-sync':() => heatSync(false),
  'heat-import':() => heatImportDialog(),
  'heat-adopt':b => { const q = S.bank.find(x => x.id === b.dataset.id); if (!q) return; const l = heatInfo(q).lvl; if (!l) return; q.level = l; S.dirty = true; saveSoon(); if (S.ui.ws === 'bank') renderBank(); else rerender(); toast(`“${q.title}” is now labeled ${LEVEL_LABEL[l]}`, 'success'); },
  'heat-lock':b => { const q = S.bank.find(x => x.id === b.dataset.id); if (!q) return; q.heatLock = !q.heatLock; if (!q.heatLock) delete q.heatLock; S.dirty = true; saveSoon(); if (S.ui.ws === 'bank') renderBank(); else rerender(); toast(q.heatLock ? 'Tests will use your label for this question' : 'Student ratings set this question’s heat again', 'success'); },
});
document.addEventListener('change', e => {
  const id = e.target.id; if (id !== 'heat-use' && id !== 'heat-min') return;
  const h = heatCfg(); if (id === 'heat-use') h.use = e.target.checked; else h.min = +e.target.value; heatAfter();
});
// Check for new ratings when PhysGen opens (at most every 20 minutes)
function heatAutoSync(){ setTimeout(() => { try { const h = S.meta.heat; if (heatURL() && (!h.at || Date.now() - new Date(h.at).getTime() > 20 * 60000)) heatSync(true); } catch {} }, 2500); }
