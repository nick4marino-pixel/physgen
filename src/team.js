/* ---------- Team space: tests the physics team shares with each other ----------
   The team's work is one locked record in the same sheet as everyone's sign-in. It is sealed on each teacher's
   computer with a key made from the team code, so the sheet only ever holds locked text. Anyone who has the
   team code can read it and add to it; the record can't be used to add or remove anyone's sign-in. */
const TM = {K:null, code:'', data:null, rev:'', at:0, err:''};
const TM_MAX_SETS = 120, TM_MAX_BYTES = 9000000;
// How the team space talks to the sheet (the same calls sign-in uses)
const TM_IO = {get:(url, q) => csGet(url, q), write:(url, body) => csWrite(url, body)};
function tmSpace(){ const t = S.meta.teamSpace; return isObj(t) && typeof t.code === 'string' && t.code ? t : null; }
function tmMe(){ const t = tmSpace(); if (t && !t.me){ t.me = uid(); saveSoon(); } return t ? t.me : ''; }
async function tmKey(){
  const t = tmSpace(); if (!t) return null;
  if (TM.K && TM.code === t.code) return TM.K;
  TM.K = await csDerive(t.code); TM.code = t.code; TM.data = null; TM.rev = ''; return TM.K;
}
function tmClean(d){
  d = isObj(d) ? d : {};
  return {v:1, name:String(d.name || 'Physics team').slice(0, 80), sets:(Array.isArray(d.sets) ? d.sets : []).filter(s => isObj(s) && s.id && isObj(s.config)).slice(0, TM_MAX_SETS)};
}
// The team's latest work, from the sheet
async function tmLoad(){
  const K = await tmKey(); if (!K) throw new Error('none');
  const j = await TM_IO.get(CS.url, {a:'s', k:K.kid});
  if (!j.ok) throw new Error(j.why || 'net');
  if (!j.has) throw new Error('gone');
  if (j.partial) throw new Error('busy');
  let d; try { d = j.d ? await csOpen(j.d, K.key, K.kid) : {}; } catch { throw new Error('open'); }
  TM.data = tmClean(d); TM.rev = j.rev; TM.at = Date.now(); TM.err = '';
  return TM.data;
}
// Change the team's work: get the latest, make the change, save. If a teammate saved in between, start over from theirs.
async function tmChange(fn){
  for (let i = 0; i < 4; i++){
    try { await tmLoad(); } catch (e){ return {ok:false, why:e.message}; }
    const K = TM.K, d = clone(TM.data), r = fn(d); if (r === false) return {ok:false, why:'none'};
    const sealed = await csSeal(d, K.key, K.kid);
    if (sealed.length > TM_MAX_BYTES) return {ok:false, why:'big'};
    const rev = csRev(), w = await TM_IO.write(CS.url, {app:'physgen', a:'sync', k:K.kid, rev, base:TM.rev, dev:S.meta.device || '', d:sealed});
    if (w.ok){ TM.data = d; TM.rev = rev; TM.at = Date.now(); return {ok:true, d}; }
    if (w.why !== 'conflict') return w;
    await csSleep(400 + Math.random() * 900);
  }
  return {ok:false, why:'busy'};
}
const TM_ERRS = {net:'EZA Physics couldn’t reach the sheet. Check the internet connection and try again.', gone:'This team space isn’t in the sheet anymore.', open:'That team code doesn’t open this team space. Check the code.', busy:'The sheet was busy. Try again in a moment.', big:'The team space is full. Remove a few old tests first.', denied:'The sheet didn’t accept it. Try again.', none:'Nothing to change.'};
const tmErr = why => TM_ERRS[why] || TM_ERRS.net;

/* ----- starting, joining and leaving ----- */
async function tmStart(){
  const r = await modal({title:'Start a team space', body:`<div class="grid gap-3">
    <p class="m-0">Your physics team shares tests here. EZA Physics makes a team code to give your teammates. Anyone with the code can see and add tests, so give it only to teachers.</p>
    <label class="fld"><span class="fld-l">Team name</span><input class="inp" id="tm-name" maxlength="60" autocomplete="off" placeholder="e.g. Central High Physics"></label>
    ${csConfirmField('tm-mine')}<p class="help m-0" id="tm-msg" role="status"></p></div>`,
    actions:[{label:'Cancel', value:null}, {label:'Start the team space', kind:'primary', run:async root => {
      const m = $('#tm-msg', root), name = $('#tm-name', root).value.trim().slice(0, 60) || 'Physics team';
      m.textContent = 'Checking…'; const K = await csConfirmMine($('#tm-mine', root).value, m); if (!K) return false;
      m.textContent = 'Making the team space…';
      const code = csNewCode(), T = await csDerive(code);
      // The team record's check matches no one's code, so it can never be used to add or remove a sign-in
      const lock = csHex(crypto.getRandomValues(new Uint8Array(32)));
      const w = await TM_IO.write(CS.url, {app:'physgen', a:'sync', k:T.kid, rev:csRev(), base:'', dev:S.meta.device || '', d:await csSeal({v:1, name, sets:[]}, T.key, T.kid), check:lock, by:K.kid, byAuth:K.auth});
      if (!w.ok){ m.innerHTML = `<span class="tx-bad">${esc(tmErr(w.why))}</span>`; return false; }
      S.meta.teamSpace = {code, name, me:uid(), at:new Date().toISOString()}; TM.K = T; TM.code = code; TM.data = null; saveSoon();
      return 'ok'; }}]});
  if (r !== 'ok') return;
  toast('Team space ready. Give your teammates the team code.', 'success');
  tmDialog('code');
}
async function tmJoin(code){
  const c = String(code || '').trim(); if (csNorm(c).length < 8) return 'Type the whole team code.';
  const T = await csDerive(c);
  let j; try { j = await TM_IO.get(CS.url, {a:'s', k:T.kid}); } catch { return tmErr('net'); }
  if (!j.ok || !j.has) return 'No team space has that code. Check the spelling, or ask the teammate who started it.';
  let d; try { d = await csOpen(j.d, T.key, T.kid); } catch { return 'That code doesn’t open a team space. Check the spelling.'; }
  if (!isObj(d) || !Array.isArray(d.sets)) return 'That code is a sign-in code, not a team code.';
  const t = tmClean(d);
  S.meta.teamSpace = {code:c, name:t.name, me:uid(), at:new Date().toISOString()}; TM.K = T; TM.code = c; TM.data = t; TM.rev = j.rev; TM.at = Date.now(); saveSoon();
  return '';
}
function tmInviteText(){
  const t = tmSpace(), me = String(S.meta.me || '').trim();
  return `Join our physics team space in EZA Physics so we can share tests.

1. Open EZA Physics and sign in.
2. Choose Team, then Join with a team code.
3. Type this team code: ${t ? t.code : ''}

Keep the code among teachers.${me ? `

${me}` : ''}`;
}

/* ----- what gets shared: one test, its setup and its questions ----- */
// Where a test can come from: the one open now, a saved test, or a test in progress
function tmSources(){
  const out = [];
  if (draftCount(S.config)) out.push({k:'cur', title:draftTitle(S.config) + ' (open now)'});
  S.history.filter(h => h.config && !h.archived).slice(0, 80).forEach(h => out.push({k:'h:' + h.id, title:h.title || 'Untitled test'}));
  draftsList().forEach(d => out.push({k:'d:' + d.id, title:draftTitle(d.config) + ' (in progress)'}));
  return out;
}
function tmSnap(k){
  let cfg, bank, title, src = k;
  if (k === 'cur'){
    if (S.dirty) regen();
    cfg = clone(effectiveCfg()); const sel = new Set(cfg.selected || []); bank = clone(S.bank.filter(q => sel.has(q.id)));
    title = draftTitle(S.config); src = S.ui.libId ? 'h:' + S.ui.libId : 'd:' + draftCur();
  } else if (k.startsWith('h:')){
    const e = libById(k.slice(2)); if (!e) return null; cfg = clone(e.config); bank = clone(libBank(e)); title = e.title || 'Untitled test';
  } else {
    const d = draftsList().find(x => x.id === k.slice(2)); if (!d) return null; cfg = clone(d.config); const sel = new Set(cfg.selected || []); bank = clone(S.bank.filter(q => sel.has(q.id))); title = draftTitle(d.config);
  }
  if (!(cfg.selected || []).length) return null;
  const by = new Map(bank.map(q => [q.id, q])), units = [...new Set((cfg.selected || []).map(id => (by.get(id) || {}).topic).filter(Boolean))];
  let total = null; try { const g = gensCached(bank.map(normalizeQuestion), cfg); total = g[0] ? g[0].total : null; } catch {}
  return {src, title, config:cfg, bank, n:(cfg.selected || []).length, units, total, versions:+cfg.versions || 1};
}
async function tmShareDialog(k){
  if (!tmSpace()) return tmDialog();
  const L = tmSources(); if (!L.length){ toast('Make or save a test first, then share it with your team.'); return; }
  const pick = k && L.some(x => x.k === k) ? k : L[0].k;
  const r = await modal({title:'Share a test with the team', body:`<div class="grid gap-3">
    <label class="fld"><span class="fld-l">Test</span><select class="inp" id="tm-src">${L.map(x => `<option value="${esc(x.k)}"${x.k === pick ? ' selected' : ''}>${esc(x.title)}</option>`).join('')}</select></label>
    <label class="fld"><span class="fld-l">Note for the team (optional)</span><textarea class="inp" id="tm-note" rows="3" maxlength="400" placeholder="e.g. Unit 3 test for Friday. Version A for periods 1 and 2."></textarea></label>
    <p class="help m-0">Teammates get the same questions, numbers and setup. They can give it as is, or make their own copy with new numbers. Sharing it again later updates their view.</p>
    <p class="help m-0" id="tm-msg" role="status"></p></div>`,
    actions:[{label:'Cancel', value:null}, {label:'Share', kind:'primary', run:async root => {
      const m = $('#tm-msg', root), snap = tmSnap($('#tm-src', root).value);
      if (!snap){ m.innerHTML = '<span class="tx-bad">That test has no questions yet.</span>'; return false; }
      const note = $('#tm-note', root).value.trim().slice(0, 400), me = tmMe(), now = new Date().toISOString();
      m.textContent = 'Sharing…'; let upd = false;
      const w = await tmChange(d => {
        const old = d.sets.find(s => s.who === me && s.src === snap.src);
        const s = Object.assign({id:old ? old.id : uid(), who:me, by:String(S.meta.me || '').trim().slice(0, 60) || 'A teammate', at:old ? old.at : now, upd:now, note:note || (old ? old.note : '')}, snap);
        upd = !!old; d.sets = [s].concat(d.sets.filter(x => x !== old)).slice(0, TM_MAX_SETS);
      });
      if (!w.ok){ m.innerHTML = `<span class="tx-bad">${esc(tmErr(w.why))}</span>`; return false; }
      return upd ? 'upd' : 'ok'; }}]});
  if (!r) return;
  toast(r === 'upd' ? 'Updated for your team' : 'Shared with your team', 'success');
}

/* ----- using a shared test ----- */
function tmAddBank(s){
  let added = 0, diff = 0;
  (s.bank || []).forEach(q => { const b = S.bank.find(x => x.id === q.id);
    if (!b){ S.bank.push(normalizeQuestion(clone(q))); added++; }
    else if (JSON.stringify(normalizeQuestion(clone(q))) !== JSON.stringify(b)) diff++; });
  return {added, diff};
}
function tmUse(s, own){
  const {added, diff} = tmAddBank(s);
  if (own){ draftCopyOpen(s.config, s.title, false); }
  else {
    draftStash(); const c = clone(s.config); c.saveName = s.title; draftLoad(c, uid(), null);
    toast(`“${s.title}” is open, with the same numbers as ${s.by}’s.`, 'success');
  }
  if (added) toast(`Added ${added} of the team’s question${added === 1 ? '' : 's'} to your bank`);
  if (diff) toast(`${diff} question${diff === 1 ? ' is' : 's are'} different in your bank. EZA Physics uses yours, so check before you print.`, '');
}

/* ----- the Team dialog ----- */
let TM_ROOT = null;
function tmCardHTML(s, me){
  const meta = [`${s.n} question${s.n === 1 ? '' : 's'}`, s.total != null ? fmtNum(s.total) + ' pts' : '', s.versions > 1 ? s.versions + ' versions' : '', `shared by ${s.by}${s.who === me ? ' (you)' : ''}`, (s.upd && s.upd !== s.at ? 'updated ' : '') + fmtDate(s.upd || s.at)].filter(Boolean).join(' · ');
  const B = (act, l, x = '') => `<button class="btn sm${act === 'tm-use' ? ' primary' : ''}" data-act="${act}" data-id="${esc(s.id)}"${x}>${l}</button>`;
  return `<div class="mt-card tm-card"><div class="mt-t">${esc(s.title)}</div><div class="help">${esc(meta)}</div>${(s.units || []).length ? `<div class="mt-u">${esc(s.units.join(', '))}</div>` : ''}${s.note ? `<div class="tm-note">${esc(s.note)}</div>` : ''}
    <div class="mt-b">${B('tm-use', 'Give it as is', ' title="Same questions and numbers as the team’s copy"')}${B('tm-own', 'Make my own copy', ' title="Same questions, new numbers"')}${s.who === me ? B('tm-del', 'Stop sharing') : ''}</div></div>`;
}
function tmBodyHTML(view){
  const t = tmSpace();
  if (!CS.on) return `<div class="grid gap-3"><p class="m-0">The team space keeps shared tests in your EZA Physics sheet, so it needs sign-in first.</p><div><button class="btn primary" data-act="cloud">Set up sign-in</button></div></div>`;
  if (!t) return `<div class="grid gap-3">
    <p class="m-0">Share tests with the other physics teachers at your school. Everyone sees the team’s tests, and can give one as is or make their own copy.</p>
    <div class="boxrow"><b>Join your team</b><span class="help">A teammate who started the team space can give you the team code.</span>
      <div class="flex gap-2 flex-wrap"><input class="inp" id="tm-code" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="word-word-word-12" style="max-width:280px" aria-label="Team code"><button class="btn primary" type="button" id="tm-join">Join</button></div><p class="help m-0" id="tm-jmsg" role="status"></p></div>
    <div class="boxrow"><b>Start a team space</b><span class="help">If no one on your team has started one yet.</span><div><button class="btn" data-act="tm-start">Start a team space…</button></div></div></div>`;
  const me = tmMe(), d = TM.data;
  const code = `<div class="boxrow" id="tm-codebox"${view === 'code' ? '' : ' hidden'}><b>Team code</b><span class="help">Give this to teammates so they can join. Keep it among teachers.</span><div class="flex gap-2 flex-wrap items-center"><span class="cs-code sm">${esc(t.code)}</span><button class="btn sm" type="button" data-act="tm-copy">Copy the code</button><button class="btn sm" type="button" data-act="tm-invite">Copy a message with it</button></div></div>`;
  const top = `<div class="flex gap-2 flex-wrap items-center"><button class="btn primary" data-act="tm-share">Share a test…</button><button class="btn" data-act="tm-refresh">Refresh</button><button class="btn ghost" data-act="tm-code">Team code</button><span class="flex-1"></span><button class="btn ghost sm" data-act="tm-leave">Leave</button></div>`;
  let list;
  if (TM.err) list = `<p class="tx-bad m-0">${esc(tmErr(TM.err))}</p>`;
  else if (!d) list = '<p class="help m-0">Getting the team’s tests…</p>';
  else if (!d.sets.length) list = '<p class="help m-0">No shared tests yet. Share one, and it shows up here for everyone.</p>';
  else list = `<div class="mt-grid">${d.sets.map(s => tmCardHTML(s, me)).join('')}</div>`;
  return `<div class="grid gap-3">${top}${code}<section><h3 class="mt-h">Shared tests${d ? ` <span class="help">(${d.sets.length})</span>` : ''}</h3>${list}</section>${d && TM.at ? `<p class="help m-0">Checked ${esc(csTime(new Date(TM.at).toISOString()))}</p>` : ''}</div>`;
}
function tmTitle(){ const t = tmSpace(); return t ? `Team: ${(TM.data && TM.data.name) || t.name || 'Physics team'}` : 'Team space'; }
function tmRefreshView(view){
  if (!TM_ROOT || !TM_ROOT.isConnected) return;
  const b = $('#tm-body', TM_ROOT); if (b) b.innerHTML = tmBodyHTML(view);
  const h = $('#m-title', TM_ROOT); if (h) h.textContent = tmTitle();
}
async function tmFetch(view){
  try { await tmLoad(); } catch (e){ TM.err = e.message; }
  if (TM.data && tmSpace() && TM.data.name && TM.data.name !== tmSpace().name){ tmSpace().name = TM.data.name; saveSoon(); }
  tmRefreshView(view);
}
async function tmDialog(view){
  if (S.dirty) regen();
  TM.err = '';
  await modal({title:tmTitle(), wide:true, body:`<div id="tm-body">${tmBodyHTML(view)}</div>`,
    onOpen:root => {
      TM_ROOT = root;
      root.addEventListener('click', async e => {
        const j = e.target.closest('#tm-join'); if (!j) return;
        const m = $('#tm-jmsg', root); j.disabled = true; m.textContent = 'Checking the code…';
        const why = await tmJoin(($('#tm-code', root) || {}).value);
        j.disabled = false;
        if (why){ m.innerHTML = `<span class="tx-bad">${esc(why)}</span>`; return; }
        toast('You joined the team space', 'success'); tmRefreshView();
      });
      if (CS.on && tmSpace()) tmFetch(view);
    },
    actions:[{label:'Close', kind:'primary', value:true}]});
  TM_ROOT = null;
}
function tmExit(){ if (TM_ROOT && TM_ROOT.isConnected){ const b = $('[data-mi]', TM_ROOT); TM_ROOT = null; if (b) b.click(); } }
const tmSet = id => TM.data ? TM.data.sets.find(s => s.id === id) : null;
Object.assign(ACT, {
  team:() => tmDialog(),
  'tm-start':() => { tmExit(); tmStart(); },
  'tm-share':async b => { const k = b && b.dataset && b.dataset.id, back = !!(TM_ROOT && TM_ROOT.isConnected); tmExit(); mtExit(); if (!CS.on || !tmSpace()) return tmDialog(); await tmShareDialog(k); if (back) tmDialog(); },
  'tm-refresh':() => { TM.err = ''; TM.data = null; tmRefreshView(); tmFetch(); },
  'tm-code':() => { const c = TM_ROOT && $('#tm-codebox', TM_ROOT); if (c) c.hidden = !c.hidden; },
  'tm-copy':async () => { const t = tmSpace(); if (t) toast(await copyText(t.code) ? 'Team code copied' : 'Copy failed', 'success'); },
  'tm-invite':async () => { toast(await copyText(tmInviteText()) ? 'Message copied. Paste it into an email to your teammates.' : 'Copy failed', 'success'); },
  'tm-use':b => { const s = tmSet(b.dataset.id); if (!s) return; tmExit(); tmUse(s, false); },
  'tm-own':b => { const s = tmSet(b.dataset.id); if (!s) return; tmExit(); tmUse(s, true); },
  'tm-del':async b => { const s = tmSet(b.dataset.id); if (!s) return; tmExit();
    if (await confirmBox('Stop sharing this test?', `“${s.title}” leaves the team space. Your own copy stays, and so do copies teammates already made.`, 'Stop sharing', true)){
      const w = await tmChange(d => { const n = d.sets.length; d.sets = d.sets.filter(x => x.id !== s.id); return d.sets.length !== n; });
      if (!w.ok && w.why !== 'none') toast(tmErr(w.why), 'error'); else toast('No longer shared', 'success');
    }
    tmDialog(); },
  'tm-leave':async () => { tmExit();
    if (await confirmBox('Leave the team space?', 'The team’s tests stay for everyone else. You can join again with the team code.', 'Leave', true)){ delete S.meta.teamSpace; TM.K = null; TM.code = ''; TM.data = null; saveSoon(); toast('You left the team space', 'success'); }
    else tmDialog(); },
});
