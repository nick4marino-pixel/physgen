/* ---------- Student heat ratings ----------
   After each practice problem, students can tap Mild, Medium or Spicy. The ratings go, with no names, to a Google Sheet
   the teacher owns (a short Apps Script web app the teacher deploys once). EZA Physics reads the totals back, and once a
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
// Whatever was pasted (the Web app URL, the whole "New deployment" box, or just the deployment ID) → the /exec address
function heatNormURL(u){
  u = String(u || '').trim();
  const m = u.match(/https:\/\/script\.google\.com\/[^\s"'<>]+?\/(exec|dev)\b/);
  if (m) return m[0];
  if (/^AKfy[\w-]{30,}$/.test(u)) return `https://script.google.com/macros/s/${u}/exec`;
  const id = /deployment id/i.test(u) && u.match(/\bAKfy[\w-]{30,}\b/); if (id) return `https://script.google.com/macros/s/${id[0]}/exec`;
  return u.replace(/[?#].*$/, '');
}
function heatScript(setup){ const SK = /^[a-f0-9]{32,64}$/.test(String(setup || '')) ? String(setup) : '', RK = heatMakeKey(); return `// PhysGen: student heat ratings, mistake reports, live progress, teacher sign-in, bus races and short practice links, version 6
// A new sheet:
// 1. Paste this into Extensions > Apps Script in a new Google Sheet (replace what is there) and save.
// 2. Deploy > New deployment > Select type: Web app. Execute as: Me. Who has access: Anyone. Deploy and authorize.
// 3. Copy the Web app URL (it ends in /exec) into PhysGen.
// Updating a sheet you already use: paste this in place of the old code and save. Then Deploy > Manage deployments >
// Edit (the pencil) > Version: New version > Deploy. The web address stays the same.
// Ratings arrive with no names: only a random code for each device, the question and the rating.
// Mistake reports carry what the student wrote, their numbers and their answer, and a name only if they typed one.
// Live progress keeps one row for each student on each practice page that has it turned on, with the name they typed.
// Teacher sign-in: the hidden Sync tab keeps each teacher's PhysGen work, locked (encrypted) with that teacher's sign-in
// code on their own computer before it is sent. The sheet never sees a code, so the work can't be read without one.
// Students can only send to the sheet. Reading names, progress, ratings and reports needs the teacher key below, which
// PhysGen keeps in your settings and never puts in a student link. Don't share this code with students.
const VERSION = 6;
const SHEET = 'Ratings';
const REPORTS = 'Mistake reports';
const PROGRESS = 'Progress';
const LEVELS = ['mild', 'medium', 'spicy'];
const WHERE = ['problem', 'solution'];
const RHEAD = ['Time', 'Device', 'Practice set', 'Question id', 'Question', 'Rating'];
const FHEAD = ['Time', 'Device', 'Practice page', 'Question id', 'Question', 'Mistake in', 'What the student says', 'Their numbers', 'Their answer', 'How it went', 'Name', 'Version'];
const SYNC = 'Sync';
const SHEAD = ['Code key', 'Saved', 'Device', 'Revision', 'Part', 'Parts', 'Check', 'Data'];
// Only the person who pasted this script into the sheet can make the first sign-in code
const SETUP = '${SK}';
const READKEY = '${RK}';
const KEY_ = /^[a-f0-9]{64}$/, REV_ = /^[\\w-]{6,40}$/, B64_ = /^[A-Za-z0-9+\\/=.]*$/;
const CHUNK = 45000, MAXD = 12000000, MAXROWS = 20000;
const PHEAD = ['Updated', 'Device', 'Page id', 'Practice page', 'Name', 'Done', 'Problems', 'Right on first try', 'Right later', 'Answer shown', 'Skipped', 'Minutes', 'Finished', 'Copied numbers', 'Now on', 'Detail'];

function sheet_(name, head){
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let s = ss.getSheetByName(name);
  if (!s){ s = ss.insertSheet(name); s.appendRow(head); s.setFrozenRows(1); }
  return s;
}
// Text that starts like a formula is stored as plain text
const clean_ = (v, n) => { v = String(v == null ? '' : v).slice(0, n); return /^[=+\\-@]/.test(v) ? "'" + v : v; };
// What a student typed is always stored as plain text, so an answer like 1/2 doesn't turn into a date
const text_ = (v, n) => { v = String(v == null ? '' : v).slice(0, n); return v ? "'" + v : ''; };
const ID_ = /^[\\w.:-]{1,120}$/;
const num_ = v => Math.max(0, Math.min(100000, Math.floor(+v) || 0));
const plain_ = v => String(v == null ? '' : v).replace(/^'/, '');

// The teacher key, compared in the same time however many characters match
function keyOk_(k){
  k = String(k == null ? '' : k); if (!/^[a-f0-9]{32,64}$/.test(READKEY) || k.length !== READKEY.length) return false;
  let x = 0; for (let i = 0; i < k.length; i++) x |= k.charCodeAt(i) ^ READKEY.charCodeAt(i);
  return x === 0;
}
// What only the teacher reads: live progress (?a=p) and the rating totals with mistake reports (the default)
function teacherGet_(p){
  if (!keyOk_(p.rk)) return {ok:false, app:'physgen-ratings', v:VERSION, why:'key'};
  return p.a === 'p' ? progress_(String(p.set || '')) : tally_();
}

function put_(s, rows){
  const at = s.getLastRow() + 1;
  if (s.getMaxRows() < at + rows.length) s.insertRowsAfter(s.getMaxRows(), rows.length + 500);
  s.getRange(at, 1, rows.length, rows[0].length).setValues(rows);
}

function doPost(e){
  try {
    const d = JSON.parse(e.postData.contents);
    if (!d || d.app !== 'physgen') return out_({ok:false});
    if (d.a === 'get') return out_(teacherGet_(Object.assign({}, d.q && typeof d.q === 'object' ? d.q : {}, {rk:d.rk})));
    if (d.a === 'sync') return out_(syncPut_(d));
    if (d.a === 'drop') return out_(syncDrop_(d));
    if (d.a === 'race') return out_(raceNew_(d));
    if (d.a === 'plink') return out_(plinkPut_(d));
    const now = new Date(), dev = clean_(d.dev, 40);
    const rows = (Array.isArray(d.r) ? d.r : []).slice(0, 50)
      .filter(x => x && LEVELS.indexOf(x.l) >= 0 && ID_.test(String(x.q)))
      .map(x => [now, dev, clean_(d.set, 80), clean_(x.q, 120), clean_(x.t, 120), x.l]);
    const reps = (Array.isArray(d.f) ? d.f : []).slice(0, 20)
      .filter(x => x && WHERE.indexOf(x.w) >= 0 && ID_.test(String(x.q)))
      .map(x => [now, dev, text_(x.ti || d.title || d.set, 120), text_(x.q, 120), text_(x.t, 120), x.w, text_(x.n, 600), text_(x.x, 400), text_(x.a, 300), text_(x.o, 60), text_(x.nm, 60), text_(x.v, 80)]);
    const p = d.p && typeof d.p === 'object' && !Array.isArray(d.p) ? d.p : null;
    const prow = p && ID_.test(String(d.set)) && String(p.nm || '').trim() ? progressRow_(now, d, p) : null;
    if (!rows.length && !reps.length && !prow) return out_({ok:false});
    const lock = LockService.getScriptLock(); lock.waitLock(20000);
    try {
      if (rows.length) put_(sheet_(SHEET, RHEAD), rows);
      if (reps.length) put_(sheet_(REPORTS, FHEAD), reps);
      if (prow) putProgress_(prow);
    } finally { lock.releaseLock(); }
    return out_({ok:true, n:rows.length, f:reps.length, p:prow ? 1 : 0});
  } catch (err){ return out_({ok:false}); }
}

// One student's progress on one practice page: the row is replaced each time their page sends an update
function progressRow_(now, d, p){
  const ps = {};
  if (p.ps && typeof p.ps === 'object') Object.keys(p.ps).slice(0, 600).forEach(k => { if (ID_.test(k) && /^[frsk]$/.test(String(p.ps[k]))) ps[k] = String(p.ps[k]); });
  const detail = JSON.stringify({ps:ps, g:num_(p.g), gn:num_(p.gn), sk:num_(p.sk), mode:String(p.md || '').slice(0, 10)});
  return [now, text_(d.dev, 40), text_(d.set, 80), text_(d.title, 120), text_(String(p.nm).trim().replace(/\\s+/g, ' '), 60), num_(p.w), num_(p.n), num_(p.f), num_(p.r), num_(p.s), num_(p.k), num_(p.m), text_(p.c, 40), num_(p.cp), text_(p.on, 120), text_(detail, 45000)];
}
function putProgress_(row){
  const s = sheet_(PROGRESS, PHEAD), n = s.getLastRow(), key = plain_(row[2]) + '|' + plain_(row[1]) + '|' + plain_(row[4]).toLowerCase();
  if (n > 1){
    const ks = s.getRange(2, 2, n - 1, 4).getValues();
    for (let i = ks.length - 1; i >= 0; i--) if (String(ks[i][1]) + '|' + String(ks[i][0]) + '|' + String(ks[i][3]).toLowerCase() === key){ s.getRange(i + 2, 1, 1, row.length).setValues([row]); return; }
  }
  put_(s, [row]);
}

// PhysGen reads the totals (each device's latest rating of each question counts once) and the latest mistake reports.
// ?a=p lists the practice pages with live progress, and with &set= the progress of everyone on that page.
// Both need the teacher key (&rk=, or better a POST with a:'get', which keeps it out of the address).
function doGet(e){
  const p = (e && e.parameter) || {};
  if (p.a === 'v'){ const y = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SYNC); return out_({ok:true, app:'physgen-ratings', v:VERSION, sync:true, acct:!!(y && y.getLastRow() > 1)}, p.callback); }
  if (p.a === 's'){ try { return out_(syncGet_(p), p.callback); } catch (err){ return out_({ok:false, app:'physgen-ratings', v:VERSION, why:'busy'}, p.callback); } }
  if (p.a === 'pl'){ try { return out_(plink_(p), p.callback); } catch (err){ return out_({ok:false, app:'physgen-ratings', v:VERSION, why:'busy'}, p.callback); } }
  if (p.a === 'r'){ try { return out_(race_(p), p.callback); } catch (err){ return out_({ok:false, app:'physgen-ratings', v:VERSION, why:'busy'}, p.callback); } }
  return out_(teacherGet_(p), p.callback);
}

function tally_(){
  const s = sheet_(SHEET, RHEAD), n = s.getLastRow(), latest = {};
  if (n > 1) s.getRange(2, 1, n - 1, 6).getValues().forEach(r => { latest[r[1] + '|' + r[3]] = [String(r[3]), String(r[5])]; });
  const counts = {}; let total = 0;
  Object.keys(latest).forEach(k => { const q = latest[k][0], i = LEVELS.indexOf(latest[k][1]); if (i < 0) return; (counts[q] = counts[q] || [0, 0, 0])[i]++; total++; });
  const reports = [], f = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(REPORTS), m = f ? f.getLastRow() : 0;
  if (m > 1){ const k = Math.min(m - 1, 400); f.getRange(m - k + 1, 1, k, FHEAD.length).getValues().forEach(r => reports.push(r.map((x, i) => i === 0 && x instanceof Date ? x.toISOString() : String(x)))); }
  return {ok:true, app:'physgen-ratings', v:VERSION, total:total, counts:counts, reports:reports};
}

function progress_(want){
  const s = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(PROGRESS), n = s ? s.getLastRow() : 0, pages = {}, rows = [], hit = [];
  if (n > 1){
    s.getRange(2, 1, n - 1, 4).getValues().forEach((r, i) => {
      const id = String(r[2]), at = r[0] instanceof Date ? r[0].getTime() : 0, g = pages[id] || (pages[id] = {t:String(r[3]), n:0, at:0});
      g.n++; if (at > g.at){ g.at = at; g.t = String(r[3]); }
      if (want && id === want) hit.push(i);
    });
    // read that page's rows, a run of neighboring rows at a time
    for (let a = 0; a < hit.length;){
      let b = a; while (b + 1 < hit.length && hit[b + 1] === hit[b] + 1) b++;
      s.getRange(hit[a] + 2, 1, hit[b] - hit[a] + 1, PHEAD.length).getValues().forEach(r => rows.push(r.map((x, i) => i === 0 && x instanceof Date ? x.toISOString() : typeof x === 'number' ? x : String(x))));
      a = b + 1;
    }
  }
  return {ok:true, app:'physgen-ratings', v:VERSION, now:new Date().toISOString(), pages:Object.keys(pages).map(k => [k, pages[k].t, pages[k].n, pages[k].at ? new Date(pages[k].at).toISOString() : '']), progress:rows};
}

// ---------- Teacher sign-in: each teacher's work, in one or more rows of the hidden Sync tab ----------
function syncSheet_(){
  const ss = SpreadsheetApp.getActiveSpreadsheet(); let s = ss.getSheetByName(SYNC);
  if (!s){
    s = ss.insertSheet(SYNC); s.appendRow(SHEAD); s.setFrozenRows(1);
    try { if (s.getMaxColumns() > SHEAD.length) s.deleteColumns(SHEAD.length + 1, s.getMaxColumns() - SHEAD.length); } catch (e) {}
    try { s.hideSheet(); } catch (e) {}
  }
  return s;
}
// The rows that hold one teacher's work, top to bottom
function syncRows_(s, k){
  const n = s.getLastRow(), out = []; if (n < 2) return out;
  const ks = s.getRange(2, 1, n - 1, 1).getValues();
  for (let i = 0; i < ks.length; i++) if (String(ks[i][0]) === k) out.push(i + 2);
  return out;
}
// Neighboring rows as runs of [first row, how many]
function syncRuns_(rows){
  const runs = [];
  rows.forEach(r => { const last = runs[runs.length - 1]; if (last && last[0] + last[1] === r) last[1]++; else runs.push([r, 1]); });
  return runs;
}
function syncHead_(s, rows){
  const r = s.getRange(rows[0], 1, 1, SHEAD.length - 1).getValues()[0];
  return {rev:String(r[3]), saved:r[1] instanceof Date ? r[1].toISOString() : String(r[1]), dev:String(r[2]), parts:Math.max(0, Math.floor(+r[5]) || 0), check:String(r[6])};
}
function hex_(v){ return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(v), Utilities.Charset.UTF_8).map(b => ((b + 256) % 256).toString(16).padStart(2, '0')).join(''); }
// A teacher proves it's them by typing their own code again, and can then add or remove a colleague's code
function syncCan_(s, by, auth){
  if (!KEY_.test(by) || !auth) return false;
  const rows = syncRows_(s, by); if (!rows.length) return false;
  const c = syncHead_(s, rows).check; return KEY_.test(c) && c === hex_(auth);
}
function syncPut_(d){
  const k = String(d.k || ''), rev = String(d.rev || ''), base = String(d.base || ''), data = typeof d.d === 'string' ? d.d : null, check = String(d.check || '');
  if (!KEY_.test(k) || !REV_.test(rev) || data === null || data.length > MAXD || !B64_.test(data)) return {ok:false, app:'physgen-ratings', why:'bad'};
  const lock = LockService.getScriptLock(); lock.waitLock(25000);
  try {
    const s = syncSheet_(), rows = syncRows_(s, k), head = rows.length ? syncHead_(s, rows) : null;
    if (!head){
      if (base) return {ok:false, app:'physgen-ratings', why:'gone'};
      const first = s.getLastRow() < 2;
      if (!((SETUP && first && String(d.setup || '') === SETUP) || syncCan_(s, String(d.by || ''), String(d.byAuth || '')))) return {ok:false, app:'physgen-ratings', why:'denied'};
      if (!KEY_.test(check)) return {ok:false, app:'physgen-ratings', why:'bad'};
    } else if (head.rev !== base) return {ok:false, app:'physgen-ratings', why:'conflict', rev:head.rev, saved:head.saved};
    const parts = []; for (let i = 0; i < data.length; i += CHUNK) parts.push(data.slice(i, i + CHUNK));
    if (s.getLastRow() + Math.max(parts.length, 1) > MAXROWS) return {ok:false, app:'physgen-ratings', why:'full'};
    const now = new Date(), dev = text_(d.dev, 40), ck = head ? head.check : check;
    const vals = (parts.length ? parts : ['']).map((p, i) => ["'" + k, now, dev, "'" + rev, i + 1, parts.length, "'" + ck, p ? "'" + p : '']);
    const runs = syncRuns_(rows);
    if (runs.length === 1 && runs[0][1] === vals.length) s.getRange(runs[0][0], 1, vals.length, SHEAD.length).setValues(vals);
    else { put_(s, vals); runs.reverse().forEach(r => s.deleteRows(r[0], r[1])); }
    return {ok:true, app:'physgen-ratings', v:VERSION, rev:rev, parts:parts.length};
  } finally { lock.releaseLock(); }
}
function syncDrop_(d){
  const k = String(d.k || ''), by = String(d.by || '');
  if (!KEY_.test(k)) return {ok:false, app:'physgen-ratings', why:'bad'};
  const lock = LockService.getScriptLock(); lock.waitLock(25000);
  try {
    const s = syncSheet_();
    if (by === k || !syncCan_(s, by, String(d.byAuth || ''))) return {ok:false, app:'physgen-ratings', why:'denied'};
    const rows = syncRows_(s, k);
    syncRuns_(rows).reverse().forEach(r => s.deleteRows(r[0], r[1]));
    return {ok:true, app:'physgen-ratings', v:VERSION, n:rows.length};
  } finally { lock.releaseLock(); }
}
// ?a=s&k= gives one teacher's (locked) work; with &m=1, only when and where it was last saved
function syncGet_(p){
  const k = String(p.k || ''), o = {ok:true, app:'physgen-ratings', v:VERSION, has:false};
  if (!KEY_.test(k)) return {ok:false, app:'physgen-ratings', v:VERSION, why:'bad'};
  const s = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SYNC); if (!s) return o;
  const lock = LockService.getScriptLock(); lock.waitLock(25000);
  try {
    const rows = syncRows_(s, k); if (!rows.length) return o;
    const h = syncHead_(s, rows);
    o.has = true; o.rev = h.rev; o.saved = h.saved; o.dev = h.dev; o.parts = h.parts;
    if (p.m !== '1'){
      const got = [];
      syncRuns_(rows).forEach(r => s.getRange(r[0], 1, r[1], SHEAD.length).getValues().forEach(x => { if (String(x[0]) === k) got.push([+x[4] || 0, String(x[7])]); }));
      got.sort((a, b) => a[0] - b[0]);
      o.d = h.parts ? got.map(x => x[1]).join('') : '';
      if (got.length < h.parts) o.partial = true;
    }
    return o;
  } finally { lock.releaseLock(); }
}

${BUS_GS}
${PL_GS}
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
const heatQuery = (url, q) => url + '?' + Object.entries(Object.assign({}, q || {a:'counts'}, {t:Date.now()})).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
function heatJsonp(url, q){
  return new Promise((res, rej) => {
    const cb = '__pgHeat' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), sc = document.createElement('script');
    const done = () => { clearTimeout(t); try { delete window[cb]; } catch {} sc.remove(); };
    const t = setTimeout(() => { done(); rej(new Error('timeout')); }, 15000);
    window[cb] = j => { done(); if (j && j.app === 'physgen-ratings') res(j); else rej(new Error('bad')); };
    sc.onerror = () => { done(); rej(new Error('blocked')); };
    sc.src = heatQuery(url, Object.assign({}, q || {a:'counts'}, {callback:cb})); document.head.appendChild(sc);
  });
}
async function heatFetch(url, q){
  try { const r = await fetch(heatQuery(url, q), {cache:'no-store', redirect:'follow'}); const j = await r.json(); if (j && j.app === 'physgen-ratings') return j; throw new Error('bad'); }
  catch (e){ return heatJsonp(url, q); }
}
/* ---------- The teacher key ----------
   Students' pages only send to the sheet. Reading it back (names, live progress, ratings, mistake reports) needs a random key that
   EZA Physics makes once and writes into the sheet's script (version 6 on). It lives in the teacher's settings, which sync to their other
   computers when they're signed in, with a copy in this browser in case a sync drops it. It never goes into a student link or page. */
const HEAT_LOCK_V = 6, HEAT_RK = 'physgen.readkey', HEAT_RK_RE = /^[a-f0-9]{32}$/;
const HEAT_KEY_ERR = 'Your sheet’s script has a different teacher key. Update your sheet script to fix it.';
const HEAT_NOKEY_ERR = 'This computer doesn’t have your teacher key yet. It comes from the computer you updated the sheet from.';
const heatKeyErr = () => heatReadKey() ? HEAT_KEY_ERR : HEAT_NOKEY_ERR;
const heatMetaKey = () => { try { const h = S.meta && S.meta.heat; return isObj(h) && HEAT_RK_RE.test(h.rk || '') ? h.rk : ''; } catch { return ''; } };
const heatLocalKey = () => { try { const k = localStorage.getItem(HEAT_RK) || ''; return HEAT_RK_RE.test(k) ? k : ''; } catch { return ''; } };
function heatKeep(k){
  try { if (S.meta && isObj(S.meta.heat) && S.meta.heat.rk !== k){ S.meta.heat.rk = k; S.meta.heat.rkAt = new Date().toISOString(); saveSoon(); } } catch {}
  try { if (localStorage.getItem(HEAT_RK) !== k) localStorage.setItem(HEAT_RK, k); } catch {}
}
// The key on this computer: from the settings, else this browser's copy. Never makes one, so a computer that hasn't got the key yet
// (cloud sync brings it) doesn't make its own and end up with a key the sheet doesn't have.
function heatReadKey(){ return heatMetaKey() || heatLocalKey(); }
// Only the script text makes a key: the key this computer has, else a new random one (128 bits)
function heatMakeKey(){
  const k = heatReadKey(); if (k){ heatKeep(k); return k; }
  const n = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
  heatKeep(n); return n;
}
// Ask the sheet for something only the teacher may read. The key goes in the body of a POST, so it isn't in any address;
// a browser that can't read that answer asks by address instead. Tries this browser's own key too, in case the sheet has that one.
async function heatRead(url, q){
  q = Object.assign({a:'counts'}, q || {});
  const keys = [...new Set([heatMetaKey(), heatLocalKey()].filter(Boolean))]; let last = null;
  if (!keys.length) keys.push(''); // no key here yet: an older script still answers; a locked one says so, and heatNoKey() tells which
  for (const rk of keys){
    let j = null, old = false;
    try { const r = await fetch(url, {method:'POST', body:JSON.stringify({app:'physgen', a:'get', q, rk}), headers:{'Content-Type':'text/plain;charset=utf-8'}, redirect:'follow', cache:'no-store'}); const x = await r.json();
      if (x && x.app === 'physgen-ratings') j = x; else if (x && x.ok === false) old = true; } catch {}
    if (!j) j = await heatFetch(url, old ? q : Object.assign({}, q, {rk})); // an older script doesn't read a POST and needs no key
    if (!heatLocked(j)){ if (rk && j && +j.v >= HEAT_LOCK_V) heatKeep(rk); return j; } // the key the sheet took is the one to keep
    last = j;
  }
  return last;
}
const heatLocked = j => !!(j && j.ok === false && j.why === 'key');
// After a sync: a sheet with an older script shows names and progress to anyone with its address, so ask once to update it
function heatLockPrompt(why){
  const h = heatCfg(); if (!heatURL() || document.querySelector('.mback')) return;
  if (why === 'key'){ if (HEAT_SYNC.keyAsked) return; HEAT_SYNC.keyAsked = true; }
  else { if (!(+h.v >= 1 && +h.v < HEAT_LOCK_V) || h.lockAsked) return; h.lockAsked = new Date().toISOString(); saveSoon(); }
  flagUpdateDialog(why);
}
function heatLockHTML(){
  const h = heatCfg(), v = +h.v || 0;
  if (!heatURL()) return '';
  if (h.err === HEAT_NOKEY_ERR) return `<div class="warn-box m-0 grid gap-1"><b>This computer doesn’t have your teacher key yet</b><span class="help">If you’re signed in, it comes from your other computer on the next sync, in about a minute. Or open EZA Physics on the computer you updated the sheet from. Only if you can’t use that computer anymore, update the sheet script from this one.</span><div class="flex gap-2 flex-wrap"><button class="btn sm" data-act="heat-sync">Check again</button><button class="btn sm" data-act="flag-update" data-v="key">Update your sheet script…</button></div></div>`;
  if (h.err === HEAT_KEY_ERR) return `<div class="warn-box m-0 grid gap-1"><b>EZA Physics can’t read your sheet</b><span class="help">Its script has a different teacher key from this computer’s. Paste the code into the sheet again to fix it.</span><div><button class="btn sm" data-act="flag-update" data-v="key">Update your sheet script…</button></div></div>`;
  if (v >= 1 && v < HEAT_LOCK_V) return `<div class="warn-box m-0 grid gap-1"><b>Update your sheet script</b><span class="help">Right now anyone with a practice link could read your students’ names and progress. The new script shows them only to you. About 2 minutes, once.</span><div><button class="btn sm" data-act="flag-update" data-v="lock">Update your sheet script…</button></div></div>`;
  return '';
}
function heatAfter(){ heatApply(); S.dirty = true; saveSoon(); if (S.ui.ws === 'data') renderData(); else if (S.ui.ws === 'gen'){ regen(); renderGen(); } else if (S.ui.ws === 'bank') renderBank(); }
async function heatSync(quiet){
  const url = heatURL(); if (!url){ if (!quiet) heatSetupDialog(); return false; }
  if (HEAT_SYNC.busy) return false; HEAT_SYNC.busy = true;
  const h = heatCfg(), b = $('[data-act="heat-sync"]'); if (b){ b.disabled = true; b.textContent = 'Syncing…'; }
  let ok = false, fresh = 0;
  let locked = false;
  try { const j = await heatRead(url); if (heatLocked(j)){ locked = true; h.v = Math.max(1, Math.floor(+j.v) || 1); throw new Error('key'); }
    h.counts = heatClean(j.counts); h.total = +j.total || 0; h.v = Math.max(1, Math.floor(+j.v) || 1);
    if (Array.isArray(j.reports)){ const seen = new Set(flagList().map(r => r.k)), fx = flagFixed(); h.reports = flagClean(j.reports); fresh = h.reports.filter(r => !seen.has(r.k) && !fx[r.k]).length;
      const keys = new Set(h.reports.map(r => r.k)); Object.keys(fx).forEach(k => { if (!keys.has(k)) delete fx[k]; }); }
    h.at = new Date().toISOString(); h.err = ''; ok = true; }
  catch (e){ h.err = locked ? heatKeyErr() : 'Couldn’t reach your ratings sheet' + (/claude\.(ai|site)|claudeusercontent/.test(location.hostname) ? ' from this preview. Open EZA Physics from its web address to sync, or import the sheet as a file.' : '. Check the web app address and that access is set to Anyone.'); }
  HEAT_SYNC.busy = false; heatAfter(); flagBadge();
  if (!quiet) toast(ok ? `Synced ${h.total} student rating${h.total === 1 ? '' : 's'} on ${Object.keys(h.counts).length} question${Object.keys(h.counts).length === 1 ? '' : 's'}${h.v >= 2 ? ` and ${flagOpen().length} open mistake report${flagOpen().length === 1 ? '' : 's'}` : ''}` : h.err, ok ? 'success' : 'error');
  if (fresh) toast(`${fresh} new mistake report${fresh === 1 ? '' : 's'} from students`, '', {label:'See them', run:() => flagGo('')});
  if ((locked && heatReadKey()) || ok) setTimeout(() => heatLockPrompt(locked ? 'key' : 'lock'), quiet ? 1200 : 2500); // no key here yet: wait for sync, don't ask to paste again
  return ok;
}
async function heatSetupDialog(){
  const h = heatCfg(), code = heatScript(csSetupKey());
  const r = await modal({title:'Set up student heat ratings', wide:true, body:`<div class="grid gap-3">
    <p class="m-0">Students rate each practice problem <b>mild</b>, <b>medium</b> or <b>spicy</b> after they finish it, and can report a mistake in a problem. Ratings and reports go to a Google Sheet that you own. Ratings have no names attached, but mistake reports and live progress can carry the name a student types. Make the sheet with your school Google account, so student information stays in a school account. This takes about 3 minutes, once.</p>
    <ol class="heat-steps">
      <li><b>Make a new Google Sheet.</b> <a href="https://sheets.new" target="_blank" rel="noopener">Open sheets.new</a> and name it something like “EZA Physics ratings”.</li>
      <li><b>Add the script.</b> In the sheet choose <b>Extensions → Apps Script</b>. Delete what’s there, paste this code and press <b>Save</b>.
        <div class="heat-code"><textarea class="inp mono" readonly rows="6" id="hs-code" aria-label="Apps Script code">${esc(code)}</textarea><button class="btn sm" type="button" id="hs-copy">Copy code</button></div></li>
      <li><b>Deploy it.</b> Choose <b>Deploy → New deployment</b>. Click the gear and pick <b>Web app</b>. Set <b>Execute as: Me</b> and <b>Who has access: Anyone</b>, then <b>Deploy</b> and allow access. Google warns that the app isn’t verified because it’s your own script; choose <b>Advanced → Go to (your project)</b>.</li>
      <li><b>Paste the Web app URL here.</b> It ends in <span class="mono">/exec</span>.
        <div class="flex gap-2 mt-1"><input class="inp mono" id="hs-url" placeholder="https://script.google.com/macros/s/…/exec" value="${esc(h.url || '')}" autocomplete="off" spellcheck="false"><button class="btn sm" type="button" id="hs-test">Test it</button></div>
        <p class="help m-0 mt-1" id="hs-msg" role="status"></p></li>
    </ol>
    <p class="help m-0">If your school account won’t allow “Anyone”, ask your school’s tech office. Don’t move student names or progress to a personal Google account: most districts don’t allow it. Practice pages you make after this ask students to rate problems (you can turn it off for any page). Links you shared before don’t.</p></div>`,
    actions:[{label:'Cancel', value:null}].concat(h.url ? [{label:'Disconnect', value:'__off'}] : []).concat([{label:'Save', kind:'primary', run:root => {
      const u = heatNormURL($('#hs-url', root).value);
      if (/\/dev$/.test(u)){ $('#hs-msg', root).innerHTML = '<span class="tx-bad">That’s the test address (it ends in /dev). Use the Web app URL from Deploy → Manage deployments, which ends in /exec.</span>'; return false; }
      if (!HEAT_URL_RE.test(u)){ $('#hs-msg', root).innerHTML = '<span class="tx-bad">Paste the Web app URL. It starts with https://script.google.com/ and ends in /exec.</span>'; return false; }
      return u; }}]),
    onOpen:root => {
      $('#hs-copy', root).onclick = async () => { toast(await copyText(code) ? 'Code copied' : 'Copy failed. Select the code and copy it.', 'success'); };
      $('#hs-url', root).addEventListener('paste', () => setTimeout(() => { const i = $('#hs-url', root), u = heatNormURL(i.value); if (HEAT_URL_RE.test(u)){ i.value = u; $('#hs-test', root).click(); } }, 0));
      $('#hs-test', root).onclick = async () => { const u = heatNormURL($('#hs-url', root).value), m = $('#hs-msg', root);
        if (!HEAT_URL_RE.test(u)){ m.innerHTML = '<span class="tx-bad">Paste the Web app URL first. It ends in /exec.</span>'; return; }
        m.textContent = 'Testing…';
        try { const j = await heatRead(u); if (heatLocked(j)){ m.innerHTML = '<span class="tx-bad">That sheet answers, but its script has a different teacher key. Paste the code above into it again, then publish a new version.</span>'; return; }
          m.innerHTML = `<span class="tx-ok">✓ Connected.</span> ${j.total ? `${j.total} rating${j.total === 1 ? '' : 's'} so far.` : 'No ratings yet.'}`; }
        catch (e){ m.innerHTML = `<span class="tx-bad">Couldn’t reach it${/claude\.(ai|site)|claudeusercontent/.test(location.hostname) ? ' from this preview window, which blocks outside connections. You can still save it: practice pages will send ratings, and you can sync from EZA Physics from its web address' : '. Check that access is set to Anyone, and that you copied the /exec address'}.</span>`; } };
    }});
  if (!r) return false;
  if (r === '__off'){ delete h.url; h.err = ''; saveSoon(); toast('Ratings sheet disconnected. Ratings you already synced stay.'); heatAfter(); return false; }
  h.url = r; h.err = ''; saveSoon(); toast('Ratings sheet saved', 'success'); heatSync(true); heatAfter();
  return true;
}
async function heatImportDialog(){
  const r = await modal({title:'Import student ratings from a file', wide:true, body:`<div class="grid gap-2">
    <p class="help m-0">In your ratings sheet choose <b>File → Download → Comma-separated values (.csv)</b> on the <b>Ratings</b> tab, then choose the file here or paste it. This replaces the ratings EZA Physics has with the ones in the file.</p>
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
    <div class="card card-b grid gap-2">${url ? `${heatLockHTML()}<div class="flex items-center gap-2"><span class="heat-dot${h.err ? ' bad' : ''}"></span><b>Ratings sheet connected</b></div>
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
function heatAutoSync(){ setTimeout(() => { try { const h = S.meta.heat; if (heatURL() && (!h.at || !h.v || Date.now() - new Date(h.at).getTime() > 20 * 60000)) heatSync(true); } catch {} try { flagBadge(); } catch {} try { ssRatingsOnce(); } catch {} }, 2500); }

/* ---------- Mistake reports ----------
   On a practice page a student can report a mistake in a problem, or in its answer or solution. Reports go to the same sheet as
   heat ratings (version 2 of its script adds a "Mistake reports" tab), and EZA Physics reads them back each time it syncs.
   Each report keeps the student's numbers, their answer and the seed of their version, so you can see exactly what they saw. */
const FLAG_WHERE = {problem:'the problem', solution:'the answer or solution'};
function flagClean(rows){
  if (!Array.isArray(rows)) return [];
  const t = (v, n) => String(v == null ? '' : v).replace(/^'/, '').trim().slice(0, n);
  return rows.slice(-400).filter(Array.isArray).map(r => { const o = {at:t(r[0], 40), dev:t(r[1], 40), page:t(r[2], 120), q:t(r[3], 120), t:t(r[4], 120), w:t(r[5], 20) === 'solution' ? 'solution' : 'problem', n:t(r[6], 600), x:t(r[7], 400), a:t(r[8], 300), o:t(r[9], 60), nm:t(r[10], 60), v:t(r[11], 80)};
    o.k = hashStr([o.at, o.dev, o.q, o.w, o.n].join('|')); return o; }).filter(o => o.q);
}
const flagList = () => S.meta && isObj(S.meta.heat) && Array.isArray(S.meta.heat.reports) ? S.meta.heat.reports : [];
function flagFixed(){ const h = heatCfg(); if (!isObj(h.fixed)) h.fixed = {}; return h.fixed; }
const flagIsFixed = r => !!(S.meta && isObj(S.meta.heat) && isObj(S.meta.heat.fixed) && S.meta.heat.fixed[r.k]);
const flagOpen = () => flagList().filter(r => !flagIsFixed(r));
const flagOpenFor = id => flagOpen().filter(r => r.q === id);
// open reports per question, for the bank list (worked out again only when the reports or the fixed ones change)
let FLAG_N = {list:null, fixed:-1, map:new Map()};
function flagCount(id){
  const list = flagList(), fx = S.meta && isObj(S.meta.heat) && isObj(S.meta.heat.fixed) ? Object.keys(S.meta.heat.fixed).length : 0;
  if (FLAG_N.list !== list || FLAG_N.fixed !== fx){ const m = new Map(); flagOpen().forEach(r => m.set(r.q, (m.get(r.q) || 0) + 1)); FLAG_N = {list, fixed:fx, map:m}; }
  return FLAG_N.map.get(id) || 0;
}
const flagWhen = iso => { const d = new Date(iso); return isNaN(d) ? '' : `${fmtDate(d)}, ${d.toLocaleTimeString(undefined, {hour:'numeric', minute:'2-digit'})}`; };
// The count of open reports on the Data button at the top
function flagBadge(){
  const b = $('#ws-btn-data'); if (!b) return; const n = flagOpen().length; let s = b.querySelector('.ws-badge');
  if (!n){ if (s) s.remove(); b.setAttribute('aria-label', 'Data'); b.removeAttribute('title'); return; }
  if (!s){ s = document.createElement('span'); s.className = 'ws-badge'; s.setAttribute('aria-hidden', 'true'); b.appendChild(s); }
  s.textContent = n > 99 ? '99+' : String(n); b.setAttribute('aria-label', `Data, ${n} open mistake report${n === 1 ? '' : 's'}`); b.title = `${n} open mistake report${n === 1 ? '' : 's'} from students`;
}
function flagGo(id){ S.ui.dview = 'f'; S.ui.fq = id || ''; S.ui.fshow = 'open'; setWs('data'); const m = $('#data-main'); if (m && m.parentElement) m.parentElement.scrollTop = 0; }
function flagChanged(){ saveSoon(); flagBadge(); if (S.ui.ws === 'data') renderData(); else if (S.ui.ws === 'bank') renderBank(); else if (typeof rerender === 'function') rerender(); }
// Under "Let students report a mistake" on the practice page window
function flagPracticeNote(){
  const url = heatURL(), v = +(S.meta.heat || {}).v || 0;
  if (url && v >= 2) return 'Each problem gets a Report a mistake link. Students say whether the mistake is in the problem or in its answer or solution, and you see their reports in Data → Reports.';
  if (url && v === 1) return 'Each problem gets a Report a mistake link. Your ratings sheet needs a one-time update before reports come straight to you (Data → Reports shows how). Until then, students copy their report and send it to you.';
  if (url) return 'Each problem gets a Report a mistake link. Reports come straight to you in Data → Reports if your ratings sheet has the latest script; Data → Reports checks it. If not, students copy their report and send it to you.';
  return 'Each problem gets a Report a mistake link. Students copy their report and send it to you, for example as a private comment in Google Classroom. With a ratings sheet, reports come straight to you in Data → Reports.';
}
function flagStatusHTML(){
  const h = heatCfg(), url = heatURL(), v = +h.v || 0;
  if (!url) return `<b>Get reports here with a ratings sheet</b><span class="help">Until you set one up, a student who reports a mistake gets the report to copy and send you, for example as a private comment in Google Classroom.</span><button class="btn primary sm" data-act="heat-setup">Set up the ratings sheet…</button>`;
  if (v >= 2) return `${heatLockHTML()}<div class="flex items-center gap-2"><span class="heat-dot${h.err ? ' bad' : ''}"></span><b>Reports come to your ratings sheet</b></div><span class="help">${h.at ? 'Last synced ' + esc(flagWhen(h.at)) : 'Not synced yet'}</span>${h.err ? `<span class="help tx-bad">${esc(h.err)}</span>` : ''}<div class="flex gap-2 flex-wrap"><button class="btn primary sm" data-act="heat-sync">Sync now</button></div>`;
  if (v === 1) return `<b>Your ratings sheet needs a one-time update</b><span class="help">Its script is from before mistake reports. Updating takes about 2 minutes, and the sheet’s web address stays the same, so links you already shared send their reports too. Until then, a student who reports a mistake copies the report and sends it to you.</span><button class="btn primary sm" data-act="flag-update">Update the sheet…</button>`;
  return `<b>Check your ratings sheet</b><span class="help">${h.err ? esc(h.err) : 'Sync to see whether your sheet takes mistake reports.'}</span><div class="flex gap-2 flex-wrap"><button class="btn primary sm" data-act="heat-sync">Sync now</button><button class="btn sm" data-act="flag-update">Update the sheet…</button></div>`;
}
async function flagUpdateDialog(why){
  const url = heatURL(), code = heatScript(csSetupKey()), hv = +heatCfg().v || 0;
  if (!url) return heatSetupDialog();
  const intro = why === 'key' ? 'EZA Physics can’t read student progress, ratings or reports from your sheet, because its script has a different teacher key from this computer’s. Paste this code into the sheet again to fix it. It takes about 2 minutes. The web address stays the same, so practice links you already shared keep working.'
    : why === 'lock' || (hv >= 2 && hv < HEAT_LOCK_V) ? 'Your sheet’s script shows students’ names and progress to anyone who has its web address, and every practice link carries that address. The new script still takes ratings, mistake reports and progress from students, but only you can read them. It takes about 2 minutes, once. The web address stays the same, so practice links you already shared keep working.'
    : 'Your ratings sheet runs a short script. Its new version also takes mistake reports and live progress from students, and keeps your work for teacher sign-in. Updating takes about 2 minutes, once. The sheet’s web address stays the same, so practice links you already shared keep working and send their reports too.';
  await modal({title:'Update your sheet script', wide:true, body:`<div class="grid gap-3">
    <p class="m-0">${intro}</p>
    <ol class="heat-steps">
      <li><b>Open your ratings sheet</b> in Google Sheets (the one you made for EZA Physics ratings), then choose <b>Extensions → Apps Script</b>.</li>
      <li><b>Replace the code.</b> Click in the code, press <b>Ctrl+A</b> to select all of it, and delete it. Paste this code in its place and press <b>Save</b>.
        <div class="heat-code"><textarea class="inp mono" readonly rows="6" id="fu-code" aria-label="Apps Script code">${esc(code)}</textarea><button class="btn sm" type="button" id="fu-copy">Copy code</button></div></li>
      <li><b>Publish the new version.</b> Choose <b>Deploy → Manage deployments</b>. Click the pencil (<b>Edit</b>), open <b>Version</b> and pick <b>New version</b>, then press <b>Deploy</b>. Don’t use New deployment, because that makes a new web address.</li>
      <li><b>Check it.</b> <span class="flex gap-2 items-center flex-wrap mt-1"><button class="btn sm" type="button" id="fu-test">Check my sheet</button><span class="help" id="fu-msg" role="status"></span></span></li>
    </ol></div>`,
    actions:[{label:'Close', kind:'primary', value:true}],
    onOpen:root => {
      $('#fu-copy', root).onclick = async () => { toast(await copyText(code) ? 'Code copied' : 'Copy failed. Select the code and copy it.', 'success'); };
      $('#fu-test', root).onclick = async () => { const m = $('#fu-msg', root); m.textContent = 'Checking…';
        try { const j = await heatRead(url), v = Math.max(1, Math.floor(+j.v) || 1), h = heatCfg(); h.v = v; saveSoon();
          if (heatLocked(j)){ h.err = heatKeyErr(); m.innerHTML = '<span class="tx-bad">Your sheet has a script with a different teacher key. Copy the code above again, paste it in place of all the old code, press Save, and publish a new version.</span>'; return; }
          if (h.err === HEAT_KEY_ERR || h.err === HEAT_NOKEY_ERR) h.err = '';
          m.innerHTML = v >= HEAT_LOCK_V ? '<span class="tx-ok">✓ Updated. Only you can read your students’ names and progress now.</span>' : '<span class="tx-bad">It’s still the old version. In Deploy → Manage deployments, edit the deployment, pick New version under Version, and press Deploy.</span>'; }
        catch (e){ m.innerHTML = `<span class="tx-bad">Couldn’t reach it${/claude\.(ai|site)|claudeusercontent/.test(location.hostname) ? ' from this preview window, which blocks outside connections. Check it from EZA Physics from its web address' : '. Check that access is still set to Anyone'}.</span>`; } };
    }});
  if (+heatCfg().v >= 2){ PROG.err = ''; PROG.tried = 0; heatSync(true); if (S.ui.ws === 'data') renderData(); } else heatAfter();
}
// The problem as this student saw it: the same question, seed, g and class level as their practice page
function flagVersionHTML(r){
  const q = S.bank.find(x => x.id === r.q); if (!q) return '';
  const [sd, g, lv] = String(r.v || '').split('|');
  if (!/^\d+$/.test(sd || '')) return '<p class="help m-0">This report doesn’t say which numbers the student had.</p>';
  const pv = Object.assign({font:'Crimson Pro', accent:'cobalt'}, S.config.preview || {}, {scale:100, contrast:false});
  const cfg = {g:g || '', courseLevel:lv || '', boxes:[], vis:{}, layout:{}, preview:pv};
  let it; try { it = instantiate(q, mulberry32(+sd >>> 0), cfg); it.num = ''; it.boxes = []; it.partBoxes = null; it.fillPage = false; it.blank = null; } catch { it = null; }
  if (!it || (it.errors && it.errors.length)) return '<p class="help m-0">This version couldn’t be rebuilt. The problem may have changed since.</p>';
  const same = !r.x || pgFlagNums(it) === r.x;
  const style = `--pf:${FONTS[pv.font] || FONTS['Crimson Pro']};--ps:1;--plh:1.45;--sf:1;--acc:${ACCENTS[pv.accent] || ACCENTS.cobalt}`;
  return `${same ? '' : '<div class="warn-box m-0">This problem changed after the student saw it, so these numbers may not match theirs (theirs are listed above).</div>'}<div class="paper mini flag-paper" style="${style}">${questionHTML(it, cfg, 'exam')}</div><p class="m-0 flag-key"><b>Answer key for these numbers:</b> ${keyAnswer(it)}</p>`;
}
function flagItemHTML(r){
  const fx = flagIsFixed(r), canSee = /^\d+\|/.test(r.v || '') && S.bank.some(x => x.id === r.q);
  return `<div class="flag-item${fx ? ' is-fixed' : ''}">
    <div class="flag-top"><span class="chip flag-w flag-w-${r.w}">${r.w === 'solution' ? 'In the answer or solution' : 'In the problem'}</span><span class="help">${esc(flagWhen(r.at))}${r.page ? ` · ${esc(r.page)}` : ''}${r.nm ? ` · from <b>${esc(r.nm)}</b>` : ''}</span>${fx ? `<span class="chip flag-done">${ico('check', 11)} Fixed</span>` : ''}</div>
    ${r.n ? `<blockquote class="flag-quote">${esc(r.n)}</blockquote>` : '<p class="help m-0">No note: the student only said where the mistake is.</p>'}
    <dl class="flag-dl">${r.x ? `<dt>Their numbers</dt><dd>${esc(r.x)}</dd>` : ''}<dt>Their answer</dt><dd>${r.a ? esc(r.a) : '<span class="help">None entered</span>'}${r.o ? ` <span class="help">· ${esc(r.o)}</span>` : ''}</dd></dl>
    <div class="flex gap-2 flex-wrap">${canSee ? `<button class="btn sm" data-act="flag-see" data-k="${esc(r.k)}" aria-expanded="false">See their version</button>` : ''}<button class="btn sm" data-act="flag-fix" data-k="${esc(r.k)}">${fx ? 'Reopen' : 'Mark fixed'}</button></div>
    <div class="flag-ver grid gap-2" hidden></div></div>`;
}
function renderDataReports(){
  const side = $('#data-side'), main = $('#data-main'), h = heatCfg(), all = flagList(), open = flagOpen(), fixedN = all.length - open.length;
  let show = S.ui.fshow || 'open'; if (!['open', 'fixed', 'all'].includes(show) || (show === 'fixed' && !fixedN)) show = 'open';
  const only = S.ui.fq && all.some(r => r.q === S.ui.fq) ? S.ui.fq : '', onlyQ = only ? S.bank.find(x => x.id === only) : null;
  side.innerHTML = `<p class="help m-0">On a practice page, students can tap <b>Report a mistake</b> on any problem and say whether it’s in the problem or in its answer or solution. Each report comes with the numbers the student had and the answer they gave.</p>
    <div class="card card-b grid gap-2">${flagStatusHTML()}</div>
    ${all.length ? `<div class="seg" role="group" aria-label="Show">${[['open', `Open ${open.length}`], ['fixed', `Fixed ${fixedN}`], ['all', `All ${all.length}`]].map(([k, l]) => `<button data-act="flag-show" data-v="${k}" aria-pressed="${show === k}">${l}</button>`).join('')}</div>` : ''}
    ${only ? `<div class="card card-b grid gap-2"><span class="help">Showing the reports on “${esc(onlyQ ? onlyQ.title : all.find(r => r.q === only).t || 'one problem')}”.</span><button class="btn sm" data-act="flag-only" data-id="">Show every problem</button></div>` : ''}`;
  const list = (show === 'fixed' ? all.filter(flagIsFixed) : show === 'all' ? all : open).filter(r => !only || r.q === only);
  const v2 = !!heatURL() && +h.v >= 2;
  if (!list.length){ main.innerHTML = emptyState('flag', all.length ? (show === 'fixed' ? 'Nothing marked fixed yet' : 'No open reports') : 'No mistake reports yet', all.length ? (show === 'fixed' ? 'Reports you mark fixed show up here.' : 'You’ve marked every report fixed. Choose Fixed or All on the left to see them again.') : v2 ? 'When a student reports a mistake on a practice page, it shows up here the next time EZA Physics syncs with your ratings sheet.' : 'Students can already report a mistake on any practice page. To get their reports here, use a ratings sheet with the latest script (see the left).', v2 && !all.length ? '<button class="btn primary" data-act="heat-sync">Sync now</button>' : '', ['#fb923c', '#dc2626']); return; }
  // one card per problem, the most recently reported first
  const order = [], by = new Map();
  list.slice().sort((a, b) => String(b.at).localeCompare(String(a.at))).forEach(r => { if (!by.has(r.q)){ by.set(r.q, []); order.push(r.q); } by.get(r.q).push(r); });
  main.innerHTML = order.map(id => { const rs = by.get(id), q = S.bank.find(x => x.id === id), openN = rs.filter(r => !flagIsFixed(r)).length;
    return `<div class="card flag-card"><div class="card-h flag-h"><span class="flag-ttl">${q ? `<button class="underline text-left" data-act="go-q" data-id="${esc(q.id)}" title="Open it in the question bank">${esc(q.title || 'Untitled question')}</button>` : `<span>${esc(rs[0].t || 'A problem')}</span>`}<span class="help">${q ? `${esc(q.topic || 'No topic')} · ${esc(TYPE_LABEL[q.type] || '')}` : 'No longer in your bank'} · ${rs.length} report${rs.length === 1 ? '' : 's'}</span></span>${openN > 1 ? `<button class="btn sm" data-act="flag-fix-q" data-id="${esc(id)}">Mark all ${openN} fixed</button>` : ''}</div>
      <div class="card-b grid gap-3">${rs.map(flagItemHTML).join('')}</div></div>`; }).join('');
}
// The note at the top of the question editor
function flagNoteHTML(q){
  const rs = flagOpenFor(q.id); if (!rs.length) return '';
  const last = rs.slice().sort((a, b) => String(b.at).localeCompare(String(a.at)))[0], note = last.n.length > 160 ? last.n.slice(0, 157) + '…' : last.n;
  return `<div class="warn-box m-0 flag-ed"><div class="flex items-start gap-2"><span class="flag-ed-i">${ico('flag', 16)}</span><div class="grid gap-1 min-w-0"><b>${rs.length === 1 ? 'A student reported a mistake in this problem' : `${rs.length} reports of a mistake in this problem`}</b><span>${rs.length === 1 ? 'In' : 'Latest: in'} ${FLAG_WHERE[last.w]}${note ? `: “${esc(note)}”` : '.'}</span></div></div><div class="flex gap-2 flex-wrap mt-2"><button class="btn sm" data-act="flag-go" data-id="${esc(q.id)}">See the report${rs.length === 1 ? '' : 's'}</button><button class="btn sm" data-act="flag-fix-q" data-id="${esc(q.id)}">Mark fixed</button></div></div>`;
}
Object.assign(ACT, {
  'flag-update':b => flagUpdateDialog(b && b.dataset && b.dataset.v || ''),
  'flag-show':b => { S.ui.fshow = b.dataset.v; renderData(); },
  'flag-only':b => { S.ui.fq = b.dataset.id || ''; renderData(); },
  'flag-go':b => flagGo(b.dataset.id || ''),
  'flag-fix':b => { const fx = flagFixed(), k = b.dataset.k; if (!k) return; const was = !!fx[k]; if (was) delete fx[k]; else fx[k] = new Date().toISOString(); flagChanged(); toast(was ? 'Report reopened' : 'Marked fixed', 'success'); },
  'flag-fix-q':b => { const fx = flagFixed(), now = new Date().toISOString(), rs = flagOpenFor(b.dataset.id); rs.forEach(r => { fx[r.k] = now; }); flagChanged(); toast(rs.length === 1 ? 'Marked fixed' : `Marked ${rs.length} reports fixed`, 'success'); },
  'flag-see':b => { const r = flagList().find(x => x.k === b.dataset.k), it = b.closest('.flag-item'), box = it && it.querySelector('.flag-ver'); if (!r || !box) return;
    const show = box.hidden; if (show && !box.innerHTML) box.innerHTML = flagVersionHTML(r); box.hidden = !show; b.setAttribute('aria-expanded', String(show)); b.textContent = show ? 'Hide their version' : 'See their version'; },
});

/* ---------- Live progress ----------
   A practice page with live progress turned on asks each student for their name, and sends their progress to the ratings
   sheet as they work (one row per student, replaced on each update). Data → Progress reads it every 20 seconds while it's open. */
const PROG = {set:'', want:'', rows:[], pages:[], at:'', now:'', err:'', busy:false, timer:0, tried:0};
const progTitle = id => { const r = (S.meta.practiceSets || []).find(x => x.linkId === id); return r ? r.title : 'Your new practice page'; };
const progPages = list => (Array.isArray(list) ? list : []).filter(Array.isArray).map(r => ({id:String(r[0] || '').replace(/^'/, ''), t:String(r[1] || '').replace(/^'/, '') || 'Practice page', n:Math.max(0, Math.floor(+r[2]) || 0), at:String(r[3] || '')})).filter(x => x.id).sort((a, b) => b.at.localeCompare(a.at));
function progClean(rows){
  if (!Array.isArray(rows)) return [];
  const t = (v, n) => String(v == null ? '' : v).replace(/^'/, '').trim().slice(0, n), n = v => Math.max(0, Math.floor(+v) || 0);
  const list = rows.filter(Array.isArray).map(r => { let d = {}; try { d = JSON.parse(t(r[15], 50000)) || {}; } catch {}
    const nm = t(r[4], 60), pm = /^(.*?\S)\s*\[([^\[\]]{1,40})\]$/.exec(nm);
    return {at:t(r[0], 40), dev:t(r[1], 40), nm:pm ? pm[1] : nm, per:pm ? pm[2].trim() : '', w:n(r[5]), n:n(r[6]), f:n(r[7]), r:n(r[8]), s:n(r[9]), k:n(r[10]), m:n(r[11]), c:t(r[12], 40), cp:n(r[13]), on:t(r[14], 120), ps:isObj(d.ps) ? d.ps : {}, g:n(d.g), gn:n(d.gn), sk:n(d.sk), md:t(d.mode, 10)}; }).filter(x => x.nm);
  const best = new Map(); list.forEach(r => { const k = r.dev + '|' + r.nm.toLowerCase(), b = best.get(k); if (!b || (Date.parse(r.at) || 0) > (Date.parse(b.at) || 0)) best.set(k, r); });
  return [...best.values()];
}
// Class periods: on a page that lists them, each student picks one. The menu keeps every period on your list, even before anyone starts.
const progPerLabel = x => /^\d{1,2}[A-Za-z]?$/.test(x) ? 'Period ' + x : x;
function progPers(){
  const c = new Map(); ppPers(S.meta.periods).forEach(x => c.set(progPerLabel(x), 0));
  let none = 0; PROG.rows.forEach(r => { if (r.per) c.set(r.per, (c.get(r.per) || 0) + 1); else none++; });
  const list = [...c.entries()].map(([v, n]) => ({v, n})).sort((a, b) => a.v.localeCompare(b.v, undefined, {numeric:true, sensitivity:'base'}));
  const want = S.ui.pper || '', sel = want === '-' ? (none && list.length ? '-' : '') : list.some(x => x.v === want) ? want : '';
  return {list, none, sel, rows:sel === '-' ? PROG.rows.filter(r => !r.per) : sel ? PROG.rows.filter(r => r.per === sel) : PROG.rows};
}
function progPerHTML(){
  const P = progPers(), n = PROG.rows.length, st = k => `${k} student${k === 1 ? '' : 's'}`;
  if (!P.list.length) return n ? '<p class="help m-0">To see one class period at a time, list your class periods under Live progress when you make a practice page. Students pick theirs when they start.</p>' : '';
  return `<label class="fld"><span class="fld-l">Class period</span><select class="inp" id="prog-per"><option value=""${P.sel ? '' : ' selected'}>All periods · ${st(n)}</option>${P.list.map(x => `<option value="${esc(x.v)}"${P.sel === x.v ? ' selected' : ''}>${esc(x.v)} · ${st(x.n)}</option>`).join('')}${P.none ? `<option value="-"${P.sel === '-' ? ' selected' : ''}>No period given · ${st(P.none)}</option>` : ''}</select></label>`;
}
async function progFetch(){
  const url = heatURL(); if (!url || PROG.busy) return false; PROG.busy = true; PROG.tried = Date.now();
  try {
    let j = await heatRead(url, Object.assign({a:'p'}, PROG.set ? {set:PROG.set} : {}));
    const v = Math.max(1, Math.floor(+j.v) || 1), h = heatCfg(); if (h.v !== v){ h.v = v; saveSoon(); }
    if (heatLocked(j)){ PROG.err = 'key'; h.err = heatKeyErr(); }
    else if (v < 2 || !Array.isArray(j.pages)) PROG.err = 'old';
    else {
      PROG.pages = progPages(j.pages);
      // a page you just made has no students yet: keep it picked
      if (PROG.set && PROG.set === PROG.want && !PROG.pages.some(x => x.id === PROG.set)) PROG.pages.unshift({id:PROG.set, t:progTitle(PROG.set), n:0, at:''});
      if (PROG.pages.length && !PROG.pages.some(x => x.id === PROG.set)){ PROG.set = PROG.pages[0].id; j = await heatRead(url, {a:'p', set:PROG.set}); }
      PROG.rows = progClean(j.progress); PROG.now = j.now || new Date().toISOString(); PROG.at = new Date().toISOString(); PROG.err = '';
    }
  } catch (e){ PROG.err = /claude\.(ai|site)|claudeusercontent/.test(location.hostname) ? 'This preview window can’t reach your ratings sheet. Open EZA Physics from its web address to see live progress.' : 'Couldn’t reach your ratings sheet just now. EZA Physics tries again in 20 seconds.'; }
  PROG.busy = false; return true;
}
// how long ago, by the sheet's clock (so a computer whose clock is off still reads right)
const progAge = iso => { const t = Date.parse(iso), base = (Date.parse(PROG.now) || Date.now()) + (Date.now() - (Date.parse(PROG.at) || Date.now())); return t ? Math.max(0, base - t) / 1000 : Infinity; };
const progAgo = iso => { const s = progAge(iso); return s < 60 ? 'Just now' : s < 3600 ? `${Math.floor(s / 60)} min ago` : s < 86400 ? `${Math.floor(s / 3600)} hr ago` : isFinite(s) ? fmtDate(iso) : ''; };
const progActive = r => progAge(r.at) < 150;
const progOf = r => r.md === 'assign' && r.gn ? {a:Math.min(r.g, r.gn), b:r.gn} : {a:r.w, b:r.n};
function progStatusHTML(){
  if (!heatURL()) return '<b>No ratings sheet yet</b><span class="help">Live progress goes through your ratings sheet, the same one that collects heat ratings.</span><button class="btn primary sm" data-act="heat-setup">Set up the ratings sheet…</button>';
  if (PROG.err === 'key') return heatLockHTML();
  if (PROG.err === 'old' || +heatCfg().v === 1) return '<b>Your ratings sheet needs a one-time update</b><span class="help">Live progress needs the new version of the sheet’s script. It takes about 2 minutes, and the web address stays the same.</span><button class="btn primary sm" data-act="flag-update">Update the sheet…</button>';
  if (PROG.err) return `<b>Not live right now</b><span class="help tx-bad">${esc(PROG.err)}</span><div><button class="btn sm" data-act="prog-refresh">Try again</button></div>`;
  return `${heatLockHTML()}<div class="flex items-center gap-2"><span class="pg-live${PROG.at ? '' : ' wait'}" aria-hidden="true"></span><b>Live</b><span class="help">${PROG.at ? 'updated ' + new Date(PROG.at).toLocaleTimeString(undefined, {hour:'numeric', minute:'2-digit', second:'2-digit'}) : 'loading…'}</span></div><span class="help">Refreshes every 20 seconds while this screen is open.</span><div><button class="btn sm" data-act="prog-refresh">Refresh now</button></div>`;
}
function progSideHTML(){
  const pages = PROG.pages;
  return `<p class="help m-0">See how students are doing on a practice page while they work. On a page with live progress turned on, students type their name when they start, and their page sends their progress to your ratings sheet.</p>
    <div class="card card-b grid gap-2" id="prog-status">${progStatusHTML()}</div>
    ${pages.length ? `<label class="fld"><span class="fld-l">Practice page</span><select class="inp" id="prog-set">${pages.map(x => `<option value="${esc(x.id)}"${x.id === PROG.set ? ' selected' : ''}>${esc(x.t)} · ${x.n} student${x.n === 1 ? '' : 's'}</option>`).join('')}</select></label>` : ''}
    <div id="prog-per-w" class="grid gap-2">${progPerHTML()}</div>
    ${PROG.rows.length ? `<div class="grid gap-2"><span class="fld-l">Show the class</span><div class="flex flex-wrap gap-2"><button class="btn sm" data-act="prog-proj">${ico('expand', 15)}Projector view</button><button class="btn sm" data-act="prog-snap">Save a snapshot</button></div><span class="help">The projector view has no names.</span></div>` : ''}
    ${progSnapsHTML()}
    ${PROG.rows.length > 1 ? `<div class="grid gap-1"><span class="fld-l">Sort students by</span><div class="seg${PROG.rows.some(r => r.per) ? ' seg-4' : ''}" role="group" aria-label="Sort students by">${[['name', 'Name'], ['prog', 'Progress'], ['active', 'Last active']].concat(PROG.rows.some(r => r.per) ? [['per', 'Period']] : []).map(([k, l]) => `<button data-act="prog-sort" data-v="${k}" aria-pressed="${(S.ui.psort || 'name') === k}">${l}</button>`).join('')}</div></div>` : ''}`;
}
const progStack = c => { const n = c.f + c.r + c.s + c.k; return n ? `<div class="pg-stack" role="img" aria-label="${c.f} right on the first try, ${c.r} right later, ${c.s} answer shown, ${c.k} skipped">${[['f', c.f], ['r', c.r], ['s', c.s], ['k', c.k]].map(([k, v]) => v ? `<span class="pg-s-${k}" style="flex:${v}"></span>` : '').join('')}</div>` : ''; };
function progMainHTML(){
  const url = heatURL(), tint = ['#34d399', '#059669'];
  if (!url) return emptyState('users', 'See students’ progress live', 'Set up a ratings sheet first. Then turn on “Show me each student’s progress live” when you make a practice page, and students show up here as they work.', '<button class="btn primary" data-act="heat-setup">Set up the ratings sheet…</button>', tint);
  if (PROG.err === 'key' && !heatReadKey()) return emptyState('users', 'Waiting for your teacher key', 'This computer doesn’t have the key that lets EZA Physics read your students’ progress yet. If you’re signed in, it comes from your other computer on the next sync, in about a minute. Or open EZA Physics on the computer you updated the sheet from.', '<button class="btn primary" data-act="prog-refresh">Check again</button>', tint);
  if (PROG.err === 'key') return emptyState('users', 'Update your sheet script', 'Your sheet’s script has a different teacher key from this computer’s, so EZA Physics can’t read your students’ progress. Paste the code into the sheet again to fix it.', '<button class="btn primary" data-act="flag-update" data-v="key">Update your sheet script…</button>', tint);
  if (PROG.err === 'old' || +heatCfg().v === 1) return emptyState('users', 'One quick update first', 'Live progress needs the new version of your ratings sheet’s script. Updating takes about 2 minutes, and the sheet’s web address stays the same, so links you already shared keep working.', '<button class="btn primary" data-act="flag-update">Update the sheet…</button>', tint);
  if (!PROG.at) return PROG.err ? emptyState('users', 'Not live right now', esc(PROG.err), '<button class="btn primary" data-act="prog-refresh">Try again</button>', tint) : '<p class="help m-0">Loading live progress…</p>';
  if (!PROG.pages.length) return emptyState('users', 'No live progress yet', 'Make a practice page with “Show me each student’s progress live” turned on, and share its link. Students show up here as soon as they type their name and start.', '<button class="btn primary" data-act="practice">Make a practice page…</button>', tint);
  const pg = PROG.pages.find(x => x.id === PROG.set) || PROG.pages[0], PP = progPers(), sel = PP.sel, rows = PP.rows.slice(), sort = S.ui.psort || 'name';
  const frac = r => { const o = progOf(r); return o.b ? o.a / o.b : 0; }, byName = (a, b) => a.nm.localeCompare(b.nm, undefined, {sensitivity:'base'});
  rows.sort(sort === 'prog' ? (a, b) => frac(b) - frac(a) || a.nm.localeCompare(b.nm) : sort === 'active' ? (a, b) => String(b.at).localeCompare(String(a.at)) : sort === 'per' ? (a, b) => (a.per || '\uffff').localeCompare(b.per || '\uffff', undefined, {numeric:true, sensitivity:'base'}) || byName(a, b) : byName);
  if (!PROG.rows.length) return `<h2 class="pg-h">${esc(pg.t)}</h2>` + emptyState('users', 'No one has started yet', 'Students show up here as soon as they open the page, type their name and start.', '', tint);
  const selName = sel === '-' ? 'No period given' : sel;
  if (!rows.length) return `<h2 class="pg-h">${esc(pg.t)}</h2>` + emptyState('users', `No one from ${esc(selName)} has started yet`, `Students show up here as soon as they open the page, type their name and pick ${esc(selName)}. ${PROG.rows.length} other student${PROG.rows.length === 1 ? ' has' : 's have'} started.`, '<button class="btn" data-act="prog-per" data-v="">Show all periods</button>', tint);
  const act = rows.filter(progActive).length, fin = rows.filter(r => r.c || (r.n && r.w >= r.n && r.md !== 'assign')).length, done = rows.reduce((a, r) => a + r.w, 0), first = rows.reduce((a, r) => a + r.f, 0);
  const avg = rows.length ? Math.round(rows.reduce((a, r) => a + progOf(r).a, 0) / rows.length * 10) / 10 : 0, of = progOf(rows[0]).b;
  const row = r => { const o = progOf(r), pct = o.b ? Math.round(o.a / o.b * 100) : 0, on = progActive(r);
    return `<tr${on ? ' class="pg-now"' : ''}><th scope="row"><span class="pg-nm">${esc(r.nm)}</span>${!sel && r.per ? `<span class="chip pg-per">${esc(r.per)}</span>` : ''}${r.cp ? `<span class="chip pg-cp" title="${r.cp} answer${r.cp === 1 ? '' : 's'} matched the numbers from a copied problem. It can mean the problem was pasted into an AI tool or another site, but it isn’t proof: talk with the student">${r.cp} copied</span>` : ''}</th>
      <td><div class="pg-bar" role="img" aria-label="${o.a} of ${o.b}"><span style="width:${pct}%"></span></div><span class="help">${o.a} of ${o.b}${r.md === 'assign' ? ' for the assignment' : ''}${r.c ? ' · <b class="tx-ok">Finished</b>' : ''}</span></td>
      <td>${r.f}${r.w ? ` <span class="help">(${Math.round(r.f / r.w * 100)}%)</span>` : ''}</td><td>${r.r}</td><td>${r.s}</td><td>${r.md === 'assign' ? r.sk : r.k}</td><td>${r.m} min</td>
      <td><span class="pg-act${on ? ' on' : ''}">${on ? 'Working now' : esc(progAgo(r.at))}</span></td><td class="pg-on">${r.on ? esc(r.on) : '<span class="help">—</span>'}</td></tr>`; };
  // the problems the class is missing: right only after more tries, answer shown, or skipped
  const m = new Map(); rows.forEach(r => Object.entries(r.ps || {}).forEach(([id, v]) => { const c = m.get(id) || {f:0, r:0, s:0, k:0}; if (c[v] != null) c[v]++; m.set(id, c); }));
  const miss = [...m.entries()].map(([id, c]) => ({id, c, n:c.f + c.r + c.s + c.k, x:c.r + c.s + c.k})).filter(x => x.x > 0).sort((a, b) => b.x / b.n - a.x / a.n || b.x - a.x).slice(0, 12);
  return `<div class="flex items-baseline gap-3 flex-wrap"><h2 class="pg-h">${esc(pg.t)}</h2><span class="help">${sel ? `<b>${esc(selName)}</b> · ` : ''}${rows.length} student${rows.length === 1 ? '' : 's'}${sel ? ` <button class="underline ml-1" data-act="prog-per" data-v="">Show all periods</button>` : ''}</span></div>
    <div class="pg-sum">${[[act, 'working now'], [fin, 'finished'], [`${avg} of ${of}`, 'done on average'], [done ? Math.round(first / done * 100) + '%' : '—', 'right on the first try']].map(([v, l]) => `<div class="pg-stat"><b>${v}</b><span>${l}</span></div>`).join('')}</div>
    <div class="card" style="overflow:auto"><table class="gtab w-full pg-tab"><thead><tr><th scope="col">Student</th><th scope="col">Progress</th><th scope="col">Right on first try</th><th scope="col">Right later</th><th scope="col">Answer shown</th><th scope="col">Skipped</th><th scope="col">Time</th><th scope="col">Last active</th><th scope="col">Now on</th></tr></thead><tbody>${rows.map(row).join('')}</tbody></table></div>
    ${miss.length ? `<div class="card" style="overflow:auto"><div class="card-h"><span>Problems students are missing</span><span class="help">Right only after more tries, answer shown, or skipped</span></div><table class="gtab w-full pg-tab"><thead><tr><th scope="col">Problem</th><th scope="col">Right on first try</th><th scope="col">Right later</th><th scope="col">Answer shown</th><th scope="col">Skipped</th><th scope="col"><span class="sr-only">Chart</span></th></tr></thead><tbody>${miss.map(x => { const q = S.bank.find(b => b.id === x.id); return `<tr><th scope="row">${q ? `<button class="underline text-left" data-act="go-q" data-id="${esc(q.id)}">${esc(q.title || 'Untitled question')}</button>` : '<span class="help">A problem no longer in your bank</span>'}</th><td>${x.c.f}</td><td>${x.c.r}</td><td>${x.c.s}</td><td>${x.c.k}</td><td>${progStack(x.c)}</td></tr>`; }).join('')}</tbody></table></div>` : ''}`;
}
function renderDataProgress(){
  $('#data-side').innerHTML = progSideHTML(); $('#data-main').innerHTML = progMainHTML();
  if (heatURL() && !PROG.busy && Date.now() - (PROG.tried || 0) > 15000) progFetch().then(progPaint);
  progSchedule();
}
// redraw after new data, but leave the page picker alone while it's being used
function progPaint(){
  if (document.getElementById('pg-proj') && !PROJ.snap) progProjDraw();
  if (S.ui.ws !== 'data' || (S.ui.dview || 'q') !== 'p') return;
  const fa = document.activeElement && document.activeElement.id;
  if (fa === 'prog-set' || fa === 'prog-per'){ $('#data-main').innerHTML = progMainHTML(); const st = $('#prog-status'); if (st) st.innerHTML = progStatusHTML(); const pw = $('#prog-per-w'); if (pw && fa !== 'prog-per') pw.innerHTML = progPerHTML(); return; }
  renderData();
}
function progSchedule(){ clearTimeout(PROG.timer); PROG.timer = setTimeout(progTick, 20000); }
async function progTick(){ if (S.ui.ws !== 'data' || (S.ui.dview || 'q') !== 'p') return; if (!document.hidden && heatURL()){ await progFetch(); progPaint(); } progSchedule(); }
function progGo(id){ S.ui.dview = 'p'; if (id) PROG.want = id; if (id && id !== PROG.set){ PROG.set = id; PROG.rows = []; PROG.at = ''; PROG.tried = 0; } setWs('data'); const m = $('#data-main'); if (m && m.parentElement) m.parentElement.scrollTop = 0; }
document.addEventListener('visibilitychange', () => { try { if (!document.hidden && S.ui.ws === 'data' && S.ui.dview === 'p' && Date.now() - (PROG.tried || 0) > 15000) progTick(); } catch {} });
document.addEventListener('change', e => { if (e.target.id !== 'prog-per') return; S.ui.pper = e.target.value; saveSoon(); progPaint(); });
document.addEventListener('change', e => { if (e.target.id !== 'prog-set') return; PROG.set = PROG.want = e.target.value; PROG.rows = []; PROG.at = ''; PROG.tried = 0; const p = progFetch(); progPaint(); p.then(progPaint); });
/* Projector view of live progress, with no names, and snapshots of it to look back at */
const PROJ = {snap:null};
function progClassData(){
  const PP = progPers(), rows = PP.rows, pg = PROG.pages.find(x => x.id === PROG.set) || PROG.pages[0] || {t:'Practice'};
  const m = new Map(); rows.forEach(r => Object.entries(r.ps || {}).forEach(([id, v]) => { const c = m.get(id) || {f:0, r:0, s:0, k:0}; if (c[v] != null) c[v]++; m.set(id, c); }));
  const miss = [...m.entries()].map(([id, c]) => { const q = S.bank.find(b => b.id === id); return {t:q ? q.title || 'Untitled question' : 'A problem', c, n:c.f + c.r + c.s + c.k, x:c.r + c.s + c.k}; }).filter(x => x.x > 0).sort((a, b) => b.x / b.n - a.x / a.n || b.x - a.x).slice(0, 6);
  const done = rows.reduce((a, r) => a + r.w, 0), first = rows.reduce((a, r) => a + r.f, 0);
  return {title:pg.t, per:PP.sel || '', at:new Date().toISOString(), n:rows.length, act:rows.filter(progActive).length, fin:rows.filter(r => r.c || (r.n && r.w >= r.n && r.md !== 'assign')).length, first:done ? Math.round(first / done * 100) : null,
    bars:rows.map(r => { const o = progOf(r); return o.b ? Math.round(o.a / o.b * 100) : 0; }).sort((a, b) => b - a), miss};
}
function progProjHTML(D){
  const stat = (v, l) => `<div class="pj-stat"><b>${v}</b><span>${l}</span></div>`;
  return `<div class="pj-top"><div><div class="pj-k">${PROJ.snap ? 'Snapshot · ' + esc(new Date(D.at).toLocaleString(undefined, {weekday:'short', hour:'numeric', minute:'2-digit'})) : 'Live'}${D.per ? ' · ' + esc(D.per === '-' ? 'No period' : D.per) : ''}</div><h1>${esc(D.title)}</h1></div><div class="pj-btns"><button class="pj-b" data-pj="smaller" aria-label="Smaller text">A−</button><button class="pj-b" data-pj="bigger" aria-label="Bigger text">A+</button><button class="pj-b" data-pj="close" aria-label="Close the projector view">✕</button></div></div>
    <div class="pj-stats">${stat(D.n, 'students')}${stat(D.act, 'working now')}${stat(D.fin, 'finished')}${stat(D.first == null ? '—' : D.first + '%', 'right on the first try')}</div>
    <div class="pj-strip" role="img" aria-label="Each student’s progress, without names">${D.bars.map(p => `<span class="pj-col"><span style="height:${Math.max(4, p)}%"></span></span>`).join('')}</div>
    ${D.miss.length ? `<h2>Problems to talk about</h2><ol class="pj-miss">${D.miss.map(x => `<li><span class="pj-mt">${esc(x.t)}</span><span class="pj-mbar">${[['f', x.c.f], ['r', x.c.r], ['s', x.c.s], ['k', x.c.k]].map(([k, v]) => v ? `<span class="pg-s-${k}" style="flex:${v}"></span>` : '').join('')}</span><span class="pj-mn">${Math.round(x.x / x.n * 100)}% needed help</span></li>`).join('')}</ol><div class="pj-key"><span><i class="pg-s-f"></i>Right first try</span><span><i class="pg-s-r"></i>Right later</span><span><i class="pg-s-s"></i>Answer shown</span><span><i class="pg-s-k"></i>Skipped</span></div>` : '<p class="pj-none">No problem is giving the class trouble yet.</p>'}`;
}
function progProjDraw(){ const el = document.getElementById('pg-proj'); if (!el) return; el.querySelector('.pj-in').innerHTML = progProjHTML(PROJ.snap || progClassData()); }
function progProjOpen(snap){
  PROJ.snap = snap || null; let el = document.getElementById('pg-proj'); if (el) el.remove();
  el = document.createElement('div'); el.id = 'pg-proj'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Class progress on the projector');
  el.style.setProperty('--pjz', String(S.ui.pjz || 1)); el.innerHTML = '<div class="pj-in"></div>'; document.body.appendChild(el); progProjDraw();
  const prev = document.activeElement, close = () => { el.remove(); document.removeEventListener('keydown', kd, true); PROJ.snap = null; if (prev && prev.focus) prev.focus(); };
  const kd = e => { if (e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); close(); } else if (e.key === '+' || e.key === '='){ zoom(0.1); } else if (e.key === '-'){ zoom(-0.1); } };
  const zoom = d => { S.ui.pjz = Math.max(0.7, Math.min(1.8, Math.round(((+S.ui.pjz || 1) + d) * 10) / 10)); el.style.setProperty('--pjz', String(S.ui.pjz)); saveSoon(); };
  document.addEventListener('keydown', kd, true);
  el.addEventListener('click', e => { const b = e.target.closest('[data-pj]'); if (!b) return; const a = b.dataset.pj; if (a === 'close') close(); else zoom(a === 'bigger' ? 0.1 : -0.1); });
  const c = el.querySelector('[data-pj=close]'); if (c) c.focus();
}
function progSnapsHTML(){ const L = (S.meta.progSnaps || []).filter(x => !PROG.set || x.set === PROG.set); if (!L.length) return '';
  return `<div class="grid gap-1"><span class="fld-l">Snapshots</span>${L.slice(0, 8).map(x => `<div class="flex items-center gap-2"><button class="underline text-left" data-act="prog-snapview" data-id="${esc(x.id)}">${esc(new Date(x.d.at).toLocaleString(undefined, {month:'short', day:'numeric', hour:'numeric', minute:'2-digit'}))}${x.d.per ? ' · ' + esc(x.d.per) : ''}</button><span class="help">${x.d.n} students</span><button class="btn icon ghost del-ico ml-auto" data-act="prog-snapdel" data-id="${esc(x.id)}" aria-label="Delete this snapshot">${ico('trash', 14)}</button></div>`).join('')}</div>`; }
Object.assign(ACT, {
  'prog-proj':() => progProjOpen(null),
  'prog-snap':() => { if (!PROG.rows.length) return; const d = progClassData(); S.meta.progSnaps = [{id:uid(), set:PROG.set, d}].concat(S.meta.progSnaps || []).slice(0, 40); saveSoon(); toast('Snapshot saved. Find it under Snapshots at the left', 'success'); renderData(); },
  'prog-snapview':b => { const x = (S.meta.progSnaps || []).find(s => s.id === b.dataset.id); if (x) progProjOpen(x.d); },
  'prog-snapdel':b => { S.meta.progSnaps = (S.meta.progSnaps || []).filter(s => s.id !== b.dataset.id); saveSoon(); renderData(); },
});
Object.assign(ACT, {
  'prog-refresh':async () => { await progFetch(); progPaint(); },
  'prog-sort':b => { S.ui.psort = b.dataset.v; saveSoon(); progPaint(); },
  'prog-per':b => { S.ui.pper = b.dataset.v || ''; saveSoon(); renderData(); const f = $('#prog-per'); if (f) f.focus(); },
  'prog-go':b => progGo(b.dataset.id || ''),
});
