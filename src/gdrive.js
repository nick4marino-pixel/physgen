/* ---------- Google Drive: one connection for the whole site ----------
   A teacher connects once (Settings → Sharing and importing → Google Drive, or the first time any Drive button is used):
   Google's own sign-in window opens, they pick their school account, and that's it. The same connection then serves
   - lesson plans: + File → "Choose from Google Drive" adds picked files as named chips (planfiles.js)
   - importing slides, problem sets and tests (importer.js)
   - backups: "Save to Google Drive" and "Restore from Google Drive" (ui.js backupDialog)
   Access is the drive.file scope: EZA Physics can open only files the teacher picks in Google's picker and files it made
   itself (backups). The sign-in token lives in memory for an hour; this computer remembers only which account was used,
   so later uses reconnect in a click with no questions.
   GD_SITE holds the site's own Google Cloud client ID and browser API key. Both are public by design (they ship in every
   page; the key is locked to this site's addresses). While they are empty, a teacher can paste their own in the Drive dialog. */
const GD_SITE = {clientId:'885372199847-gjj7aivro01ol6l4hl4pitqra6vf44fn.apps.googleusercontent.com', apiKey:'AIzaSyA9LeyfeX1Uw9ZrRdetZwmUbUG9VQ4w3jI'};
const GD_LS = 'physgen.gdrive';
const GD_SCOPE = 'https://www.googleapis.com/auth/drive.file';
const GD_API = 'https://www.googleapis.com/drive/v3/', GD_UP = 'https://www.googleapis.com/upload/drive/v3/files';
const GD_FOLDER = 'EZA Physics backups', GD_FOLDER_MT = 'application/vnd.google-apps.folder';
const GD_PERSONAL = /@(gmail|googlemail)\.com$/i;
const GD = {tok:'', exp:0, tc:null, tcFor:''};
const gdMem = {get(){ try { const v = JSON.parse(localStorage.getItem(GD_LS) || 'null'); return v && typeof v === 'object' ? v : {}; } catch { return {}; } },
  set(v){ try { if (v) localStorage.setItem(GD_LS, JSON.stringify(v)); else localStorage.removeItem(GD_LS); } catch {} }};
// The Google Cloud project to use: the teacher's own (pasted in the Drive dialog) first, then the site's
function gdCfg(){
  const own = (S.meta && S.meta.gdrive) || {}, c = own.clientId && own.apiKey ? own : GD_SITE.clientId && GD_SITE.apiKey ? GD_SITE : null;
  if (!c) return null;
  return {clientId:c.clientId, apiKey:c.apiKey, appId:c.appId || (/^(\d+)-/.exec(c.clientId) || [])[1] || '', own:c === own};
}
const gdUser = () => gdMem.get().email || '';
const gdLive = () => !!(GD.tok && GD.exp > Date.now());
function gdStatus(){ const e = gdUser(); return !gdCfg() ? 'Not set up yet' : e ? 'Connected as ' + e : 'Not connected'; }
const gdLoad = src => new Promise((res, rej) => { const old = document.querySelector(`script[src="${src}"]`); if (old && old.dataset.ok) return res();
  const s = old || document.createElement('script'); s.src = src; s.async = true;
  s.addEventListener('load', () => { s.dataset.ok = '1'; res(); }); s.addEventListener('error', () => { s.remove(); rej(new Error('Could not reach Google. Check your internet connection and try again.')); });
  if (!old) document.head.appendChild(s); });
// Google's scripts load ahead of time when a Drive button is on screen, so the sign-in window opens right on the click
// (browsers block pop-ups that open long after a click)
function gdPreload(){ if (!gdCfg() || framed) return Promise.resolve(); return Promise.all([gdLoad('https://accounts.google.com/gsi/client'), gdLoad('https://apis.google.com/js/api.js')]).then(() => new Promise(r => gapi.load('picker', r))).catch(() => {}); }
// A token for Drive. Asks Google only when there is none: the first time the account chooser shows, after that it closes by itself.
async function gdToken(pickAccount){
  if (gdLive() && !pickAccount) return GD.tok;
  const c = gdCfg(); if (!c) throw new Error('setup');
  if (framed) throw new Error('Google sign-in doesn’t open inside a preview. Open EZA Physics as its own page.');
  await gdPreload(); if (!window.google || !google.accounts) await gdLoad('https://accounts.google.com/gsi/client');
  const hint = pickAccount ? '' : gdUser();
  return new Promise((res, rej) => {
    const tc = google.accounts.oauth2.initTokenClient({client_id:c.clientId, scope:GD_SCOPE, login_hint:hint || undefined,
      callback:r => { if (r.error) return rej(new Error(r.error === 'access_denied' ? 'Google Drive wasn’t allowed. Try again and press Allow.' : (r.error_description || r.error)));
        GD.tok = r.access_token; GD.exp = Date.now() + ((+r.expires_in || 3600) - 60) * 1000; res(GD.tok); },
      error_callback:e => rej(new Error(e && e.type === 'popup_closed' ? 'The Google window was closed before you finished.' : e && e.type === 'popup_failed_to_open' ? 'Your browser blocked the Google window. Allow pop-ups for this site, then try again.' : (e && e.message) || 'Google sign-in didn’t finish.'))});
    tc.requestAccessToken({prompt:pickAccount || !hint ? 'select_account' : ''});
  });
}
async function gdFetch(url, opt = {}){
  const tok = await gdToken();
  const r = await fetch(url, Object.assign({}, opt, {headers:Object.assign({Authorization:'Bearer ' + tok}, opt.headers || {})}));
  if (r.status === 401){ GD.tok = ''; throw new Error('Your Google Drive sign-in ran out. Press the button again to reconnect.'); }
  if (!r.ok){ let m = ''; try { m = ((await r.json()).error || {}).message || ''; } catch {} throw new Error(r.status === 403 ? `Google said no${m ? ': ' + m : ''}. Your school may need to allow EZA Physics in Google Workspace.` : `Google Drive error ${r.status}${m ? ': ' + m : ''}`); }
  return r;
}
// Connect (or switch accounts): one Google window, then this computer remembers the account
async function gdConnect(pickAccount = true){
  if (!gdCfg()){ await gdDriveDialog(); return !!gdUser(); }
  try {
    await gdToken(pickAccount);
    const u = (await (await gdFetch(GD_API + 'about?fields=user(emailAddress,displayName)')).json()).user || {};
    const m = gdMem.get(); if (m.email && m.email !== u.emailAddress){ delete m.folder; delete m.day; }
    gdMem.set(Object.assign(m, {email:u.emailAddress || '', name:u.displayName || '', at:new Date().toISOString()}));
    toast(`Google Drive connected${u.emailAddress ? ' as ' + u.emailAddress : ''}`, 'success');
    gdAfter(); return true;
  } catch (e){ toast(e.message, 'error'); return false; }
}
function gdDisconnect(){
  try { if (GD.tok && window.google && google.accounts) google.accounts.oauth2.revoke(GD.tok, () => {}); } catch {}
  GD.tok = ''; GD.exp = 0; gdMem.set(null); toast('Google Drive disconnected on this computer. Files in your Drive stay where they are.', 'success'); gdAfter();
}
// redraw whatever shows the connection
function gdAfter(){ $$('[data-gd-status]').forEach(el => { el.textContent = gdStatus(); }); if (typeof stRender === 'function' && $('#settings-root')) try { stRender(); } catch {} }
// Google's picker. kind: 'plan' (any file or folder), 'import' (docs, slides, Word, PowerPoint, PDF, text), 'backup' (JSON backups)
async function gdPick(kind = 'plan', ids = ''){
  if (!gdCfg()){ await gdDriveDialog(); if (!gdCfg()) return []; }
  const c = gdCfg(); let tok;
  try { tok = await gdToken(); } catch (e){ if (e.message !== 'setup') toast(e.message, 'error'); return []; }
  if (!gdUser()) gdFetch(GD_API + 'about?fields=user(emailAddress,displayName)').then(r => r.json()).then(j => { const u = j.user || {}; gdMem.set(Object.assign(gdMem.get(), {email:u.emailAddress || '', name:u.displayName || '', at:new Date().toISOString()})); gdAfter(); }).catch(() => {});
  await new Promise(r => gapi.load('picker', r));
  const P = google.picker, M = typeof IMP_MIME !== 'undefined' ? IMP_MIME : {};
  const mimes = kind === 'sheet' ? ['application/vnd.google-apps.spreadsheet', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'text/csv', 'application/pdf'].join(',') : kind === 'import' ? [M.gdoc, M.gslides, M.docx, M.pptx, 'application/pdf', 'text/plain'].filter(Boolean).join(',') : kind === 'backup' ? 'application/json' : '';
  const mk = () => { let v = new P.DocsView(P.ViewId.DOCS).setIncludeFolders(true).setMode(P.DocsViewMode.LIST).setSelectFolderEnabled(kind === 'plan'); if (mimes) v = v.setMimeTypes(mimes); if (ids) v = v.setFileIds(ids); return v; };
  const shared = () => mk().setEnableDrives(true);
  return new Promise(res => {
    let b = new P.PickerBuilder().addView(mk()).setOAuthToken(tok).setDeveloperKey(c.apiKey).enableFeature(P.Feature.SUPPORT_DRIVES);
    if (!ids) b = b.addView(shared());
    b = b.setTitle(ids ? 'Select the file to show its name' : kind === 'sheet' ? 'Choose seating charts' : kind === 'import' ? 'Choose slides, problem sets or tests' : kind === 'backup' ? 'Choose a backup' : 'Choose files for this lesson')
      .setCallback(d => { if (d.action === P.Action.PICKED) res((d.docs || []).map(x => ({id:x.id, name:x.name || '', url:x.url || '', mimeType:x.mimeType || ''}))); else if (d.action === P.Action.CANCEL) res([]); });
    if (kind !== 'backup' && !ids) b = b.enableFeature(P.Feature.MULTISELECT_ENABLED);
    if (c.appId) b = b.setAppId(c.appId);
    if (gdUser()) try { b = b.setAuthUser(gdUser()); } catch {}
    b.build().setVisible(true);
  });
}
// A picked file's bytes: Google Docs and Slides come as Word and PowerPoint
async function gdDownload(d){
  const M = typeof IMP_MIME !== 'undefined' ? IMP_MIME : {};
  let url = `${GD_API}files/${encodeURIComponent(d.id)}?alt=media&supportsAllDrives=true`, name = d.name, type = d.mimeType;
  if (d.mimeType === M.gdoc){ url = `${GD_API}files/${encodeURIComponent(d.id)}/export?mimeType=${encodeURIComponent(M.docx)}`; name += '.docx'; type = M.docx; }
  if (d.mimeType === 'application/vnd.google-apps.spreadsheet'){ url = `${GD_API}files/${encodeURIComponent(d.id)}/export?mimeType=${encodeURIComponent('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')}`; name += '.xlsx'; type = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'; }
  if (d.mimeType === M.gslides){ url = `${GD_API}files/${encodeURIComponent(d.id)}/export?mimeType=${encodeURIComponent(M.pptx)}`; name += '.pptx'; type = M.pptx; }
  return new File([await (await gdFetch(url)).blob()], name, {type});
}
// Backups hold student names and grades, so they go only to a school account
async function gdSchoolOK(){
  if (!GD_PERSONAL.test(gdUser())) return true;
  const r = await modal({title:'Use your school Google account', body:`<p class="m-0">Google Drive is connected as <b>${esc(gdUser())}</b>, a personal account. Backups hold student names and grades, which belong in your school account.</p>`,
    actions:[{label:'Cancel', value:null}, {label:'Switch account', kind:'primary', value:'switch'}]});
  if (r !== 'switch') return false;
  return await gdConnect(true) && !GD_PERSONAL.test(gdUser());
}
// Save a backup into the "EZA Physics backups" folder. One file per day: saving again the same day replaces it.
async function gdSaveBackup(json){
  if (!gdCfg()){ await gdDriveDialog(); if (!gdCfg()) return null; }
  if (!gdUser() && !await gdConnect(true)) return null;
  if (!await gdSchoolOK()) return null;
  const m = gdMem.get(), day = localDay(), name = `eza-physics-backup-${day}.json`;
  let folder = m.folder;
  if (folder){ try { const f = await (await gdFetch(`${GD_API}files/${folder}?fields=id,trashed`)).json(); if (f.trashed) folder = ''; } catch (e){ if (/ran out|Could not reach|blocked|closed/.test(e.message)) throw e; folder = ''; } }
  if (!folder){ folder = (await (await gdFetch(GD_API + 'files?fields=id', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({name:GD_FOLDER, mimeType:GD_FOLDER_MT})})).json()).id; delete m.day; }
  const meta = {name, mimeType:'application/json'}, bd = 'gd' + Math.random().toString(36).slice(2);
  const same = m.day && m.day.d === day && m.day.id;
  if (!same) meta.parents = [folder];
  const body = `--${bd}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${bd}\r\nContent-Type: application/json\r\n\r\n${json}\r\n--${bd}--`;
  const go = id => gdFetch(`${GD_UP}${id ? '/' + id : ''}?uploadType=multipart&fields=id,webViewLink`, {method:id ? 'PATCH' : 'POST', headers:{'Content-Type':'multipart/related; boundary=' + bd}, body});
  let f; try { f = await (await go(same ? m.day.id : '')).json(); } catch (e){ if (!same || !/404/.test(e.message)) throw e; meta.parents = [folder]; f = await (await go('')).json(); }
  gdMem.set(Object.assign(gdMem.get(), {folder, day:{d:day, id:f.id}, lastBk:new Date().toISOString(), link:f.webViewLink || ''}));
  return f;
}
async function gdOpenBackup(){
  const got = await gdPick('backup'); if (!got.length) return null;
  const r = await gdFetch(`${GD_API}files/${encodeURIComponent(got[0].id)}?alt=media&supportsAllDrives=true`);
  return {name:got[0].name, text:await r.text()};
}
// A file's real name from its link (Docs, Sheets, Slides, Drive files and folders), for lesson plan chips.
// gdNameQuiet asks nothing: it sees files shared with anyone who has the link, and files EZA Physics may already open.
// gdNameAsk opens Google's picker showing just that file; choosing it lets EZA Physics read its name (drive.file scope).
function gdIdOf(u){ u = String(u || ''); if (!/^https:\/\/(docs|drive)\.google\.com\//.test(u)) return ''; const m = /\/(?:d|folders)\/([\w-]{20,})/.exec(u) || /[?&]id=([\w-]{20,})/.exec(u); return m ? m[1] : ''; }
const GD_NAMES = {}; // id → {n:name or '', tok:whether a sign-in was tried}
async function gdNameQuiet(u){
  const id = gdIdOf(u), c = gdCfg(); if (!id || !c || framed) return '';
  const had = GD_NAMES[id]; if (had && (had.n || had.tok || !gdLive())) return had.n;
  const q = `${GD_API}files/${encodeURIComponent(id)}?fields=name&supportsAllDrives=true`, get = async o => { try { const r = await fetch(q + (o ? '' : '&key=' + encodeURIComponent(c.apiKey)), o); return r.ok ? String((await r.json()).name || '') : ''; } catch { return ''; } };
  let n = had ? '' : await get(null), tok = false;
  if (!n && gdLive()){ tok = true; n = await get({headers:{Authorization:'Bearer ' + GD.tok}}); }
  GD_NAMES[id] = {n, tok}; return n;
}
async function gdNameAsk(u){
  const id = gdIdOf(u); if (!id) return '';
  const d = (await gdPick('plan', id))[0]; if (!d || !d.name) return '';
  GD_NAMES[id] = {n:d.name, tok:true}; return d.name;
}
// Anything pasted from Google Cloud (the client JSON file, a credentials page, or the two values) → client ID and API key
function gdParseKeys(t){
  t = String(t || '');
  const id = (t.match(/\b\d{6,}-[a-z0-9]{10,}\.apps\.googleusercontent\.com\b/) || [])[0] || '', key = (t.match(/\bAIza[0-9A-Za-z_-]{35}\b/) || [])[0] || '';
  return {clientId:id, apiKey:key};
}
const gdOrigins = () => [/^https?:/.test(location.origin) ? location.origin : 'https://website.eza-physics.workers.dev'];
// The one Drive dialog: status, connect, switch, disconnect. If the site has no Google project yet, a teacher can use their own.
async function gdDriveDialog(){
  gdPreload();
  const draw = root => {
    const c = gdCfg(), u = gdUser(), box = $('#gd-body', root); if (!box) return;
    box.innerHTML = `<div class="gd-card${u ? ' on' : ''}"><span class="gd-dot" aria-hidden="true"></span><div class="flex-1"><b>${c ? u ? 'Connected' : 'Not connected' : 'Not set up yet'}</b>
        <div class="help">${c ? u ? `As ${esc(u)}${GD_PERSONAL.test(u) ? '. This is a personal account: backups need your school account.' : ''}` : 'One click: pick your school Google account and press Allow.' : 'This site has no Google Drive connection yet. You can use your own below.'}</div></div>
        ${c ? u ? '<button class="btn sm" type="button" data-gd="switch">Switch account</button><button class="btn sm ghost" type="button" data-gd="off">Disconnect</button>' : '<button class="btn primary" type="button" data-gd="on">Connect Google Drive</button>' : ''}</div>
      <ul class="gd-uses help"><li><b>Lesson plans:</b> + File → Choose from Google Drive adds files as named chips.</li><li><b>Backups:</b> save to and restore from an “${GD_FOLDER}” folder in one click.</li><li><b>Importing:</b> bring in slides, problem sets and tests.</li></ul>
      <p class="help m-0">EZA Physics can open only the files you pick and the backups it saves. It can’t see the rest of your Drive. Use your school account so student information stays there.</p>
      ${!c || c.own ? `<details class="gd-own"${c ? '' : ' open'}><summary>${c ? 'Your own Google Cloud project' : 'Use your own Google Cloud project (about 10 minutes, once)'}</summary>
        <ol class="help gd-steps"><li>Open <b>console.cloud.google.com</b>, make a project, and in <b>APIs &amp; Services → Library</b> turn on <b>Google Drive API</b> and <b>Google Picker API</b>.</li>
          <li>In <b>Google Auth Platform</b> (OAuth consent screen), pick <b>Internal</b> if your school offers it, otherwise <b>External</b> and then <b>Publish app</b>.</li>
          <li><b>Credentials → Create credentials → OAuth client ID → Web application</b>. Under Authorized JavaScript origins add <span class="mono">${gdOrigins().map(esc).join('</span> and <span class="mono">')}</span>.</li>
          <li><b>Create credentials → API key</b>.</li>
          <li>Paste the client ID and API key below, together or one at a time. Pasting the whole credentials page or the downloaded client file works too.</li></ol>
        <textarea class="inp mono" id="gd-paste" rows="3" spellcheck="false" placeholder="Paste here: 1234…apps.googleusercontent.com and AIza…" aria-label="Client ID and API key">${c && c.own ? esc(c.clientId + '\n' + c.apiKey) : ''}</textarea>
        <p class="help m-0" id="gd-msg" role="status"></p>
        <div class="flex gap-2 mt-1"><button class="btn sm${c ? '' : ' primary'}" type="button" data-gd="save">Save</button>${c && c.own ? '<button class="btn sm ghost" type="button" data-gd="forget">Remove my project</button>' : ''}</div></details>` : ''}`;
    const ta = $('#gd-paste', box), msg = $('#gd-msg', box);
    const read = () => { const k = gdParseKeys(ta.value); msg.innerHTML = k.clientId && k.apiKey ? '<span class="tx-ok">✓ Found a client ID and an API key.</span>' : k.clientId ? 'Found the client ID. Now paste the API key (it starts with AIza).' : k.apiKey ? 'Found the API key. Now paste the client ID (it ends in .apps.googleusercontent.com).' : ta.value.trim() ? '<span class="tx-bad">No client ID or API key found in that.</span>' : ''; return k; };
    if (ta){ ta.addEventListener('input', read); ta.addEventListener('paste', () => setTimeout(() => { const k = read(); if (k.clientId && k.apiKey) $('[data-gd="save"]', box).focus(); }, 0)); }
  };
  return modal({title:'Google Drive', wide:true, body:'<div id="gd-body" class="grid gap-3"></div>',
    onOpen:root => {
      draw(root);
      root.addEventListener('click', async e => {
        const b = e.target.closest('[data-gd]'); if (!b) return;
        const v = b.dataset.gd;
        if (v === 'on' || v === 'switch'){ b.disabled = true; await gdConnect(true); b.disabled = false; draw(root); }
        else if (v === 'off'){ gdDisconnect(); draw(root); }
        else if (v === 'save'){ const old = S.meta.gdrive || {}, k = gdParseKeys($('#gd-paste', root).value);
          if (!k.clientId || !k.apiKey){ $('#gd-msg', root).innerHTML = '<span class="tx-bad">Paste both the client ID and the API key.</span>'; return; }
          S.meta.gdrive = Object.assign({}, k); GD.tok = ''; if (old.clientId !== k.clientId) gdMem.set(null); saveSoon(); draw(root); gdPreload(); toast('Saved. Now press Connect Google Drive.', 'success'); }
        else if (v === 'forget'){ Reflect.deleteProperty(S.meta, 'gdrive'); GD.tok = ''; gdMem.set(null); saveSoon(); draw(root); }
      });
    },
    actions:[{label:'Done', kind:'primary', value:true}]});
}
function driveSetupDialog(){ return gdDriveDialog(); }
ACT['drive-setup'] = () => gdDriveDialog();
