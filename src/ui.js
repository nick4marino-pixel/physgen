{
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const LS = {bank:'physgen.v3.bank', config:'physgen.v3.config', presets:'physgen.v3.presets', ui:'physgen.v3.ui', history:'physgen.v3.history', grades:'physgen.v3.grades', headers:'physgen.v3.headers', house:'physgen.v3.house', rosters:'physgen.v3.rosters', meta:'physgen.v3.meta', adj:'physgen.v3.adj', curves:'physgen.v3.curves', diagrams:'physgen.v3.diagrams', games:'physgen.v3.games'};
const clone = o => JSON.parse(JSON.stringify(o));
const isObj = o => o && typeof o === 'object' && !Array.isArray(o);
function deepMerge(base, over){
  const out = clone(base);
  if (!isObj(over)) return out;
  for (const k of Object.keys(over)){
    if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
    out[k] = isObj(out[k]) && isObj(over[k]) ? deepMerge(out[k], over[k]) : clone(over[k]);
  }
  return out;
}
function setPath(obj, path, val){
  const ks = path.split('.'); let o = obj;
  if (ks.some(k => k === '__proto__' || k === 'constructor' || k === 'prototype')) return;
  for (let i = 0; i < ks.length - 1; i++){ if (o[ks[i]] == null) o[ks[i]] = /^\d+$/.test(ks[i+1]) ? [] : {}; o = o[ks[i]]; }
  o[ks[ks.length - 1]] = val;
}
const getPath = (obj, path) => path.split('.').reduce((o, k) => o == null ? o : o[k], obj);
/* Data lives in IndexedDB (room for hundreds of MB). If the browser blocks it, fall back to localStorage (about 5 MB). */
const DB = {mode:'local', mem:{}, db:null, quota:0, pending:{}, flushT:0};
function idbOpenData(){
  return new Promise((res, rej) => {
    const rq = indexedDB.open('physgen-data', 1);
    rq.onupgradeneeded = () => { const d = rq.result; if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv'); if (!d.objectStoreNames.contains('snaps')) d.createObjectStore('snaps'); };
    rq.onsuccess = () => res(rq.result); rq.onerror = () => rej(rq.error); rq.onblocked = () => rej(new Error('blocked'));
  });
}
function idbAll(name){
  return new Promise((res, rej) => {
    const tx = DB.db.transaction(name, 'readonly'), st = tx.objectStore(name), k = st.getAllKeys(), v = st.getAll();
    tx.oncomplete = () => res(k.result.map((key, i) => [key, v.result[i]])); tx.onerror = tx.onabort = () => rej(tx.error);
  });
}
function idbWrite(name, fn){
  return new Promise((res, rej) => { const tx = DB.db.transaction(name, 'readwrite'); fn(tx.objectStore(name)); tx.oncomplete = () => res(true); tx.onerror = tx.onabort = () => rej(tx.error || new Error('aborted')); });
}
function idbKeys(name){ return new Promise((res, rej) => { const tx = DB.db.transaction(name, 'readonly'), k = tx.objectStore(name).getAllKeys(); tx.oncomplete = () => res(k.result); tx.onerror = tx.onabort = () => rej(tx.error); }); }
function idbGet(name, key){ return new Promise((res, rej) => { const tx = DB.db.transaction(name, 'readonly'), g = tx.objectStore(name).get(key); tx.oncomplete = () => res(g.result); tx.onerror = tx.onabort = () => rej(tx.error); }); }
const lsKeys = () => { const out = []; try { Object.values(LS).forEach(k => { const v = localStorage.getItem(k); if (v != null) out.push([k, v]); }); } catch {} return out; };
async function storageInit(){
  try {
    if (!window.indexedDB) throw new Error('no IndexedDB');
    DB.db = await Promise.race([idbOpenData(), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 5000))]);
    (await idbAll('kv')).forEach(([k, v]) => { DB.mem[k] = v; });
    DB.mode = 'idb';
    await journalReplay();
    const old = lsKeys();
    if (old.length && DB.mem[LS.bank] == null){
      // first run after the upgrade: copy everything over, check it, then clear the old copy
      await idbWrite('kv', st => old.forEach(([k, v]) => st.put(v, k)));
      const back = new Map(await idbAll('kv'));
      if (old.every(([k, v]) => back.get(k) === v)){ old.forEach(([k, v]) => { DB.mem[k] = v; }); try { old.forEach(([k]) => localStorage.removeItem(k)); } catch {} DB.moved = old.length; }
      else throw new Error('copy check failed');
    } else if (old.length){ try { old.forEach(([k]) => localStorage.removeItem(k)); } catch {} }
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch {}
    await storageQuota();
  } catch (e){
    DB.mode = 'local'; DB.db = null; DB.mem = {};
    lsKeys().forEach(([k, v]) => { DB.mem[k] = v; });
  }
}
async function storageQuota(){ try { if (navigator.storage && navigator.storage.estimate){ const e = await navigator.storage.estimate(); DB.quota = e.quota || 0; } } catch {} }
function load(k, fb){ try { const s = DB.mem[k]; return s ? JSON.parse(s) : fb; } catch { return fb; } }
function saveMark(t, st){ const el = $('#save-state'); if (!el) return; el.textContent = t; el.dataset.st = st; el.title = st === 'ok' ? `${t}. Everything is saved in this browser. Use Backup to keep a copy somewhere safe.` : t; }
const savedText = () => DB.mode === 'idb' ? 'Saved' : 'Saved (small store)';
let storageOk = true;
function storeFail(){ if (storageOk) toast('Could not save to this browser’s storage. It may be full (large images use the most room) or blocked.', 'error'); storageOk = false; const el = $('#save-state'); if (el){ el.textContent = 'Not saved'; el.dataset.st = 'bad'; } }
function store(k, v){
  const str = JSON.stringify(v);
  if (DB.mem[k] === str) return storageOk;
  if (DB.mode === 'idb'){
    DB.mem[k] = str; DB.pending[k] = str; tabsOut(k, str);
    if (!DB.flushT) DB.flushT = setTimeout(flushStore, 0);
    return true;
  }
  try { if (str === undefined) localStorage.removeItem(k); else localStorage.setItem(k, str); DB.mem[k] = str; tabsOut(k, str); storageOk = true; return true; }
  catch (e){ storeFail(); return false; }
}
function flushStore(){
  DB.flushT = 0; const p = DB.pending; DB.pending = {};
  if (window.__pgOut) return Promise.resolve(false);
  if (!Object.keys(p).length || !DB.db) return Promise.resolve(true);
  const at = Date.now(); // when this write was made: a closing-tab copy older than this is not needed (journalReplay)
  return idbWrite('kv', st => { Object.entries(p).forEach(([k, v]) => v === undefined ? st.delete(k) : st.put(v, k)); st.put(String(at), JOURNAL_AT); })
    .then(() => { storageOk = true; return true; })
    .catch(() => { Object.entries(p).forEach(([k, v]) => { if (!(k in DB.pending)) DB.pending[k] = v; }); storeFail(); return false; });
}

const defaultPreview = () => ({font:'Crimson Pro', scale:100, lineHeight:1.45, accent:'cobalt', contrast:false, header:'lines', paper:'letter', orientation:'portrait', secStyle:'line', secColor:'accent', secAlign:'left', headRule:'on', qRule:'none', secInst:'italic', qNum:'dot'});
const defaultVis = () => ({qPoints:true, totalPoints:true, version:true});
const defaultLayout = () => ({guessBg:'grid', spacing:'normal', pageBreak:'auto', multipart:'combined', margins:'normal'});
function defaultConfig(bank, bare){
  const c = {
    title:'Unit Exam: Motion, Forces & Energy', subtitle:'', course:'', date:'',
    directions:'Show all work for full credit. Include units with every numerical answer. Calculators are allowed.',
    versions:2, g:String(G_DEFAULT), seed:'PHYS-10', mods:[], target:'', avoidUsed:false, samePick:true, shuffleOptions:true, includeUnmatched:true, keyDetails:false,
    selected:starterPick(bank), assign:{}, manualOrder:true, keepOrder:false,
    sections:[], // a test is one list of questions until the teacher adds sections
    header:{fields:DEFAULT_FIELDS(), logo:'', logoSize:'medium'},
    boxes:BOX_PRESETS.guess.list(),
    layout:defaultLayout(),
    footer:{show:true, text:'', pageNumbers:true},
    ref:{on:true, position:'end', blocks:{constants:true, kinematics:true, forces:true, energy:true, momentum:false, circuits:false, rotation:false}, edits:{}, custom:[], note:''},
    preview:defaultPreview(), vis:defaultVis(), levelSet:defaultLevels(), courseLevel:'',
    ptsR:1, // scaled points round to whole points (0: a test saved before that keeps its exact shares, see ptsFit)
  };
  return !bare && S.house ? deepMerge(c, S.house) : c;
}
// Sections by kind of question, offered as a one-click way to add sections
const typeSections = () => [
  newSection({id:'s1', title:'Part I: Multiple choice and true/false', instructions:'Circle the best answer. For “select all that apply,” mark every correct choice.', types:['multiple-choice','multi-select','true-false']}),
  newSection({id:'s2', title:'Part II: Ranking, matching, labeling and fill-in', instructions:'Follow the directions for each item.', types:['ranking','matching','fill-blank','label-diagram']}),
  newSection({id:'s3', title:'Part III: Explain and solve', instructions:'Show your work in the boxes. Include units with every answer.', types:['numerical','short-answer']}),
];
// A short starter test: a few quick checks, a few matching or ranking items, then problems to solve
function starterPick(bank){
  const T = ['Kinematics', 'Forces & Dynamics', 'Work & Energy'], anyT = bank.some(q => T.includes(q.topic)), ok = q => !q.retired && (!anyT || T.includes(q.topic));
  const r = rngFor('starter-test'), seen = new Set(), root = q => q.twistOf || q.id; // one of a problem and its tweaks
  const pick = (types, n) => shuffle(bank.filter(q => ok(q) && types.includes(q.type)), r).filter(q => !seen.has(root(q)) && !!seen.add(root(q))).slice(0, n).map(q => q.id);
  return [...pick(['multiple-choice', 'multi-select', 'true-false'], 6), ...pick(['ranking', 'matching', 'fill-blank', 'label-diagram'], 3), ...pick(['numerical', 'short-answer'], 4)];
}
const newSection = o => Object.assign({id:'s' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), title:'New section', instructions:'', types:[], topics:'', standards:'', count:0, levels:{mild:0, medium:0, spicy:0}, pts:'', shuffle:true, newPage:false, spacing:'', cols:1, boxes:''}, o || {});
const HOUSE_KEYS = ['preview','layout','vis','boxes','wspace','footer','header','keyDetails','keyStyle'];
// Bring settings saved by earlier builds up to date.
function migrateCfg(raw){
  raw = raw ? clone(raw) : {};
  if (raw.layout && !raw.boxes){
    if (raw.layout.guess === false) raw.boxes = [];
    else if (raw.layout.guessBoxes) raw.boxes = BOX_PRESETS.guess.list().filter(b => raw.layout.guessBoxes[b.kind] !== false);
  }
  if (raw.layout){ delete raw.layout.guess; delete raw.layout.guessBoxes; }
  if (!Array.isArray(raw.mods) && raw.modifiedM != null) raw.mods = raw.modifiedM ? [defaultMod()] : [];
  delete raw.modifiedM;
  if (Array.isArray(raw.sections)) raw.sections = raw.sections.map(x => newSection(x));
  if (raw.course != null && !ownCourse(raw.course)) raw.course = ''; // the old built-in class line means "not set"
  if (raw.courseAuto != null){ if (String(raw.course || '').trim() === String(raw.courseAuto).trim()) raw.course = ''; delete raw.courseAuto; } // a class line an earlier build filled in follows the course and period now
  if (!raw.levelSet || typeof raw.levelSet !== 'object') raw.levelSet = defaultLevels();
  else { levelSetOld(raw.levelSet); COURSE_LEVELS.forEach(([k]) => { raw.levelSet[k] = levelFill(k, raw.levelSet[k]); }); }
  return raw;
}
function starterPresets(bank){
  const mk = (name, over) => ({name, saved:new Date().toISOString(), starter:true, config:deepMerge(defaultConfig(bank), over)});
  return [
    mk('Quick quiz: 1 version, 10 questions', {title:'Physics Quiz', directions:'Answer every question. Show work on problems.', versions:1,
      sections:[newSection({id:'s1', title:'', count:10})], ref:{on:false}, preview:{header:'minimal'}, boxes:BOX_PRESETS.single.list()}),
    mk('Unit test: 4 versions + Version M', {versions:4, mods:[defaultMod()], preview:{header:'boxed'}}),
    mk('Leveled quiz: 2 mild, 2 medium, 1 spicy', {title:'Leveled Quiz', versions:2, sections:[newSection({id:'s1', title:'', types:[], levels:{mild:2, medium:2, spicy:1}})], ref:{on:false}}),
    mk('Exactly 50 points, 3 versions', {versions:3, target:50, preview:{header:'banner'}}),
    mk('Problem set: one problem per page', {title:'Problem Set', versions:2, sections:[newSection({id:'s1', title:'Problems', instructions:'Show every step. Box your final answer.', types:['numerical']})],
      includeUnmatched:false, layout:{pageBreak:'question', spacing:'spacious'}, boxes:BOX_PRESETS['guess-picture'].list()}),
  ];
}

const S = {bank:[], config:null, presets:[], ui:{}, gen:[], dirty:true, lastField:null, history:[], grades:{}, headers:[], house:null, rosters:[], meta:{}, adj:{}, curves:{}, diagrams:[], games:[], statsDirty:true, statsCache:null};

/* ---------- toast & modal ---------- */
const BIG = {cap:null, last:null, el:null, busy:0, pointAt:0}; // undo for big changes (see bigRun)
function toast(msg, kind = '', act){
  if (BIG.cap && !act && kind !== 'error'){ BIG.cap.push([msg, kind]); return null; } // shown with the Undo button instead
  if (!act && kind !== 'error' && S.meta && S.meta.quiet && S.meta.quiet.toasts) return null;
  const el = document.createElement('div'); el.className = 'toast ' + kind + (act ? ' has-act' : '');
  if (act) el.innerHTML = `<span>${esc(msg)}</span><button type="button" class="toast-act"${act.title ? ` title="${esc(act.title)}"` : ''}>${esc(act.label || 'Undo')}</button>`;
  else el.textContent = msg;
  const tr = $('#toast-root');
  if (!act) [...tr.children].forEach(o => { if (!o.classList.contains('has-act') && o.textContent === msg) o.remove(); }); // the same note again replaces the old one
  tr.appendChild(el);
  const plain = [...tr.children].filter(o => !o.classList.contains('has-act')); while (plain.length > 3) plain.shift().remove(); // at most three notes at once
  let t = 0; const bye = () => { el.remove(); if (act && act.gone) act.gone(); }, arm = ms => { clearTimeout(t); t = setTimeout(bye, ms); };
  arm(act ? 12000 : kind === 'error' ? 6000 : 3200);
  if (act){ $('button', el).onclick = () => { clearTimeout(t); el.remove(); act.run(); };
    // stays while the pointer or keyboard focus is on it
    el.addEventListener('mouseenter', () => clearTimeout(t)); el.addEventListener('mouseleave', () => arm(5000));
    el.addEventListener('focusin', () => clearTimeout(t)); el.addEventListener('focusout', () => arm(5000)); }
  if (kind === 'error'){ const a = $('#sr-alert'); if (a){ a.textContent = ''; setTimeout(() => { a.textContent = msg; }, 50); } }
  return el;
}
function modal({title, body, actions = [{label:'OK', kind:'primary', value:true}], wide = false, onOpen}){
  return new Promise(res => {
    const root = $('#modal-root'); const prevFocus = document.activeElement;
    root.innerHTML = `<div class="mback"><div class="mbox${wide ? ' wide' : ''}" role="dialog" aria-modal="true" aria-labelledby="m-title"><h3 id="m-title">${esc(title)}</h3><div class="mbody">${body}</div><div class="mact">${actions.map((a, i) => `<button class="btn ${a.kind || ''}" data-mi="${i}">${esc(a.label)}</button>`).join('')}</div></div></div>`;
    { const mb = $(".mbody", root); if (mb && mb.scrollHeight > mb.clientHeight + 2){ mb.tabIndex = 0; mb.setAttribute("aria-label", title); } }
    const bg = ['header', 'main:not([hidden])', '#backup-banner', '#tour-nudge', '#skip-link'].flatMap(q => $$(q)); bg.forEach(x => x.setAttribute('inert', ''));
    const close = v => { root.innerHTML = ''; bg.forEach(x => x.removeAttribute('inert')); document.removeEventListener('keydown', kd, true); if (prevFocus && prevFocus.focus) prevFocus.focus(); res(v); if (TABS.redraw || Object.keys(TABS.inbox).length) setTimeout(() => tabsPull(false), 0); };
    const kd = e => { if (e.key === 'Escape'){ e.stopPropagation(); close(null); return; }
      if (e.key === 'Tab'){ const box = $('.mbox', root); if (!box) return; const f = $$('a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex]:not([tabindex="-1"])', box).filter(x => x.offsetParent !== null || x === document.activeElement);
        if (!f.length) return; const first = f[0], last = f[f.length - 1];
        if (!box.contains(document.activeElement)){ e.preventDefault(); first.focus(); }
        else if (e.shiftKey && document.activeElement === first){ e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last){ e.preventDefault(); first.focus(); } } };
    document.addEventListener('keydown', kd, true);
    $$('[data-mi]', root).forEach(b => b.onclick = async () => {
      const a = actions[+b.dataset.mi];
      if (a.run){ const r = await a.run($('.mback', root) || root); if (r === false) return; close(r === undefined ? a.value : r); }
      else close(a.value);
    });
    $('.mback', root).addEventListener('mousedown', e => { if (e.target.classList.contains('mback')) close(null); });
    $$('[data-mi]', root).forEach(b => { const a = actions[+b.dataset.mi]; if (!a.run && /^(Close|Done|OK|Got it)$/.test(a.label)) b.classList.add('m-close'); });
    if (onOpen) onOpen($('.mback', root));
    mFit($('.mbox', root)); // the dialog's own element: listeners added there go away with it (#modal-root stays, and would collect them)
    const f = $('[autofocus]', root) || $('.btn.primary', root) || $('.btn', root); if (f) f.focus({preventScroll:true}); // a dialog opens at its top even when its first primary button is further down
  });
}
/* Every dialog: one blue button, and text boxes no taller than what's in them.
   A dialog's own blue Save/Make in the footer wins over blue buttons inside it; a blue Close gives way to a blue button inside.
   Text boxes start at their content's height (2 lines when empty) and grow while typing or pasting, up to the size they asked for. */
function mOneBlue(box){
  const foot = $$('.mact .btn.primary', box).filter(b => !b.classList.contains('m-close')), inner = $$('.mbody .btn.primary', box);
  if (foot.length) inner.forEach(b => b.classList.remove('primary'));
  else if (inner.length) $$('.mact .btn.primary.m-close', box).forEach(b => b.classList.remove('primary'));
}
function taFit(ta){
  if (!ta.dataset.rowsMax) ta.dataset.rowsMax = ta.rows || 2;
  const max = +ta.dataset.rowsMax; if (max <= 2) return;
  const lines = Math.max(String(ta.value).split('\n').length, ta.value ? 0 : Math.min(3, String(ta.placeholder || '').split('\n').length));
  let r = Math.max(2, Math.min(max, lines + (ta.value ? 1 : 0))); ta.rows = r;
  while (r < max && ta.scrollHeight > ta.clientHeight + 2){ r++; ta.rows = r; } // long lines that wrap
}
function mFit(box){
  if (!box) return;
  const fitAll = () => $$('.mbody textarea:not([readonly]):not(.no-fit)', box).forEach(ta => { if (!ta.dataset.rowsMax) taFit(ta); });
  mOneBlue(box); fitAll();
  box.addEventListener('input', e => { if (e.target.matches && e.target.matches('textarea[data-rows-max]')) taFit(e.target); });
  // parts of a dialog redraw (search, tabs, adding a row): keep the rules
  new MutationObserver(() => { mOneBlue(box); fitAll(); }).observe($('.mbody', box) || box, {childList:true, subtree:true});
}
const confirmBox = (title, msg, ok = 'Confirm', danger = false) => modal({title, body:`<p class="m-0">${esc(msg)}</p>`, actions:[{label:'Cancel', value:false}, {label:ok, kind:danger ? 'danger' : 'primary', value:true}]});
async function copyText(text){
  try { await navigator.clipboard.writeText(text); return true; }
  catch { const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); let ok = false; try { ok = document.execCommand('copy'); } catch {} ta.remove(); return ok; }
}
// Inside the Claude artifact viewer, files go through its save prompt; elsewhere a normal download link
let claudeDl = null;
if (window.claude && typeof window.claude.use === 'function') window.claude.use('downloads').then(d => { claudeDl = d; }).catch(() => {});
function download(name, text, mime){
  if (claudeDl){ claudeDl.save({filename:name, data:text instanceof Blob ? text : String(text)}).then(() => toast('Saved ' + name, 'success')).catch(e => { if (e && e.code !== 'declined') toast('Could not save the file here (' + ((e && e.code) || 'unavailable') + ')', 'error'); }); return true; }
  try { const url = URL.createObjectURL(text instanceof Blob ? text : new Blob([text], {type:mime})); const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000); return true; }
  catch { return false; }
}
const framed = (() => { try { return window.self !== window.top; } catch { return true; } })();
function exportModal(title, fname, text, mime){
  return modal({title, wide:true,
    body:`<p class="help mb-2">Download the file, or copy the text and save it yourself.${framed ? ' If the download does nothing, this preview frame is blocking it: use Copy instead.' : ''}</p><textarea class="inp mono" readonly rows="14" style="min-height:300px">${esc(text)}</textarea>`,
    actions:[{label:'Close', value:null}, {label:'Copy', run:async () => { toast(await copyText(text) ? 'Copied to clipboard' : 'Copy failed. Select the text and copy it manually.', 'success'); return false; }}, {label:`Download ${fname}`, kind:'primary', run:() => { download(fname, text, mime); return false; }}]});
}

/* ---------- Units in course order (Holt and Walker chapter order); other topics follow A–Z ---------- */
const UNIT_ORDER = typeof TB_TOPICS !== 'undefined' ? TB_TOPICS.map(t => t[1]) : [];
const unitRank = t => { const i = UNIT_ORDER.indexOf(t), r = i < 0 ? 999 : i; return MY_UNITS.size && !MY_UNITS.has(t) ? r + 2000 : r; };
const unitSort = (a, b) => unitRank(a) - unitRank(b) || String(a).localeCompare(String(b));
const unitsOf = pool => [...new Set(pool.map(q => q.topic || 'General'))].sort(unitSort);
/* ---------- persistence ---------- */
let saveT = null;
function saveSoon(){
  if (window.__pgOut) return;
  saveMark('Saving…', 'busy'); S.meta.savedAt = new Date().toISOString();
  clearTimeout(saveT);
  saveT = setTimeout(saveNow, 300);
}
function saveNow(){
  clearTimeout(saveT); saveT = 0;
  if (window.__pgOut) return; // signing out: nothing more is saved on this computer
  if (Object.keys(TABS.inbox).length) tabsPull(true);
  {
    const ok = store(LS.bank, S.bank) & store(LS.config, S.config) & store(LS.presets, S.presets) & store(LS.ui, S.ui) & store(LS.history, S.history) & store(LS.grades, S.grades) & store(LS.headers, S.headers) & store(LS.house, S.house) & store(LS.rosters, S.rosters) & store(LS.meta, S.meta) & store(LS.adj, S.adj) & store(LS.curves, S.curves) & store(LS.diagrams, S.diagrams) & store(LS.games, S.games);
    S.statsDirty = true; renderStorageMeter(); checkBackupBanner(); syncSoon(); csSoon(); undoTrack(); tabsSend();
    saveMark(ok ? savedText() : 'Not saved', ok ? 'ok' : 'bad');
  }
}
/* Closing the tab, reloading or switching away right after typing: the browser often ends the page before IndexedDB finishes writing,
   so the last second of typing was lost. Edits still waiting on a short timer are saved now, and what is about to be written is also
   copied to localStorage (it writes at once). The next start puts that copy back if IndexedDB never got it (journalReplay). */
const JOURNAL = 'physgen.journal', JOURNAL_AT = 'physgen.flushAt';
function saveOnLeave(){
  if (typeof plSaveT !== 'undefined' && plSaveT){ clearTimeout(plSaveT); plSaveT = 0; saveSoon(); } // a lesson plan box still waiting to save
  if (saveT) saveNow();
  if (!DB.flushT) return;
  clearTimeout(DB.flushT);
  if (DB.mode === 'idb' && !window.__pgOut && Object.keys(DB.pending).length){ try { localStorage.setItem(JOURNAL, JSON.stringify({at:Date.now(), p:DB.pending})); } catch {} }
  flushStore();
}
async function journalReplay(){
  let j = null; try { j = JSON.parse(localStorage.getItem(JOURNAL) || 'null'); } catch {}
  if (!j || !isObj(j.p)) return;
  const done = +DB.mem[JOURNAL_AT] || 0, keys = Object.keys(j.p).filter(k => typeof j.p[k] === 'string' || j.p[k] === undefined);
  if (+j.at >= done && keys.length){ // IndexedDB never got the last write before the tab closed: put it back
    keys.forEach(k => { DB.mem[k] = j.p[k]; });
    try { await idbWrite('kv', st => { keys.forEach(k => st.put(j.p[k], k)); st.put(String(Date.now()), JOURNAL_AT); }); } catch {}
  }
  try { localStorage.removeItem(JOURNAL); } catch {}
}
window.addEventListener('pagehide', saveOnLeave);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') saveOnLeave(); });
const ED = {q:null, hit:0}; // while q is set, the question editor's fields and buttons work on this draft (the editor on the test preview)
const curQ = () => ED.q || S.bank.find(q => q.id === S.ui.selId);
const curVer = () => S.gen.find(g => g.letter === S.ui.ver) || S.gen[0];
const usedIds = () => new Set(S.history.filter(h => h.id !== S.ui.libId).flatMap(h => h.ids || []));
function regen(){ heatApply(); S.gen = generateAll(S.bank, effectiveCfg()); S.dirty = false; if (!S.gen.some(g => g.letter === S.ui.ver)) S.ui.ver = 'A'; }

/* ---------- Workspace switching ---------- */
// On a narrow screen the workspace tabs scroll sideways: fade the edge that has more tabs, and keep the open one in view
// While a board problem covers the page, the page behind it is hidden (content-visibility in shell.html) and skips its resize work,
// so going full screen only lays out the board. boardClose() sends one resize so the page catches up.
const behindBoard = () => document.body.classList.contains('board-on');
function navFade(){ const n = $('#ws-nav'); if (!n || behindBoard()) return; const over = n.scrollWidth > n.clientWidth + 2; n.classList.toggle('fade-r', over && n.scrollLeft + n.clientWidth < n.scrollWidth - 2); n.classList.toggle('fade-l', over && n.scrollLeft > 2); }
function navShow(ws){ const n = $('#ws-nav'), b = $('#ws-btn-' + ws); if (!n || !b) return;
  if (!n.dataset.fade){ n.dataset.fade = 1; n.addEventListener('scroll', navFade, {passive:true}); addEventListener('resize', navFade); }
  if (n.scrollWidth > n.clientWidth + 2){ const nr = n.getBoundingClientRect(), br = b.getBoundingClientRect(); if (br.left < nr.left + 24) n.scrollLeft -= nr.left + 24 - br.left; else if (br.right > nr.right - 24) n.scrollLeft += br.right - (nr.right - 24); }
  navFade(); }
/* Browser Back, Forward and reload: each section (and an open diagram) has its own address, like #gen or #draw/d123 */
const NAV_WS = ['home','bank','gen','plan','games','grade','lib','data','draw'], NAV = {pop:false, replace:false, ready:false};
function navParse(){ const m = /^#(home|bank|gen|plan|games|grade|lib|data|draw)(?:\/([\w-]+))?$/.exec(location.hash || ''); return m ? {ws:m[1], id:m[2] || ''} : null; }
function navHash(){ const ws = S.ui.ws; return '#' + ws + (ws === 'draw' && S.ui.drawId ? '/' + S.ui.drawId : ''); }
function navSync(){
  if (NAV.pop || (location.hash && !navParse() && !NAV.ready)) return; // leave share, race and practice links alone until the app is running
  const h = navHash(); if (location.hash === h) return;
  try { if (NAV.replace || !NAV.ready) history.replaceState({pg:1}, '', h); else history.pushState({pg:1}, '', h); } catch {}
  NAV.ready = true;
}
window.addEventListener('popstate', () => {
  const h = navParse(); if (!h || !S.ui) return;
  const mr = $('#modal-root'); if (mr && mr.innerHTML){ const c = $('.mbox [data-mi="0"]'); if (c) c.click(); }
  if (typeof dgPlayClose === 'function' && $('#dg-play')) dgPlayClose();
  NAV.pop = true;
  try {
    if (S.ui.ws === 'draw' && S.ui.drawId && (h.ws !== 'draw' || h.id !== S.ui.drawId)){ dgSketchFlush(); dgCommit(); S.ui.drawBack = ''; DG.sel = []; }
    if (h.ws === 'draw'){ const id = h.id && (S.diagrams || []).some(d => d.id === h.id) ? h.id : ''; if (id && id !== S.ui.drawId) dgOpen(id); else { S.ui.drawId = id; if (S.ui.ws !== 'draw') setWs('draw'); else renderDraw(); } }
    else { S.ui.drawId = ''; setWs(h.ws); }
  } finally { NAV.pop = false; }
  saveSoon();
});
// The bank keeps its list and editor when nothing it shows has changed, so coming back to it is instant
let BANK_SIG = '', BANK_WARM = '';
// The question list is the slow part of opening the bank (hundreds of questions to lay out), so it is built
// once, quietly, while the teacher is still on another screen. The editor is drawn when the bank opens.
function bankWarmSoon(){
  const go = () => { if (S.ui.ws === 'bank' || ED.q || !$('#q-list') || $('#q-list').children.length) return; try { renderFilters(); renderSidebar(); BANK_WARM = bankSig(); } catch { BANK_WARM = ''; } };
  if (window.requestIdleCallback) requestIdleCallback(go, {timeout:4000}); else setTimeout(go, 1500);
}
// The test's fonts (the paper font and the built-in math fonts) load the first time text uses them, and the preview lays
// itself out again when they arrive. Loading them while the teacher is still on Home means the generator opens once, not twice.
function pvFontsWarm(){
  const go = () => { if (!document.fonts || !document.fonts.load) return; const f = FONTS[(S.config && S.config.preview || {}).font] || FONTS['Crimson Pro'];
    ['1em ' + f, 'bold 1em ' + f, 'italic 1em ' + f, '1em PG_TeX_Main', 'italic 1em PG_TeX_Math'].forEach(x => document.fonts.load(x).catch(() => {})); };
  if (window.requestIdleCallback) requestIdleCallback(go, {timeout:3000}); else setTimeout(go, 1200);
}
// Section tabs switch as the mouse goes down, not when it comes back up: it feels instant
document.addEventListener('pointerdown', e => { const b = e.target.closest && e.target.closest('[data-act="ws"]'); if (!b || e.button !== 0 || e.pointerType === 'touch' || b.disabled) return; b._pd = Date.now(); setWs(b.dataset.ws); });
function bankSig(){ try { const d = S.diagrams || []; return seedHash(JSON.stringify(S.bank)) + '|' + JSON.stringify([S.ui.selId, S.ui.search, S.ui.ftype, S.ui.ftopic, S.ui.ftpc, S.ui.flevel, S.ui.fuse, S.ui.qgroup, S.ui.qsort, S.ui.qcol, S.config.selected, S.config.levelSet, S.config.courseLevel, (S.history || []).length, S.meta.courses, S.meta.homeCourse, S.meta.courseUnits, S.meta.perCourse, d.length, d.reduce((a, x) => String(x.updated || '') > a ? String(x.updated) : a, ''), S.ui.simple, COURSE_LEVELS.length]); } catch { return String(Math.random()); } }
function setWs(ws){
  const prevWs = S.ui.ws; if (prevWs === 'bank' && ws !== 'bank' && !ED.q) BANK_SIG = bankSig();
  if (prevWs !== ws){ const el = $('#ws-' + ws); if (el && !matchMedia('(prefers-reduced-motion: reduce)').matches){ el.classList.remove('ws-in'); void el.offsetWidth; el.classList.add('ws-in'); } }
  S.ui.ws = ws; const fb = $('#fieldbar'); if (fb) fb.hidden = true;
  ['home','bank','gen','plan','games','grade','lib','data','draw'].forEach(w => { $('#ws-' + w).hidden = ws !== w; const b = $('#ws-btn-' + w); b.setAttribute('aria-pressed', ws === w); if (ws === w) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  const ms = $('#main-start'); if (ms) ms.dataset.ws = ws; document.body.dataset.ws = ws;
  requestAnimationFrame(() => navShow(S.ui.ws)); navSync(); // after this frame's drawing, so the new section is laid out once, not twice
  if (ws === 'gen'){ PV_NAV = prevWs !== 'gen'; if (S.dirty && $('#preview')){ $('#preview').innerHTML = skPaper(); requestAnimationFrame(() => setTimeout(() => { if (S.ui.ws === 'gen'){ if (S.dirty) regen(); renderGen(); } }, 0)); } else { if (S.dirty) regen(); renderGen(); } } else if (ws === 'grade'){ if (S.dirty) regen(); renderGrade(); } else if (ws === 'lib') renderLib(); else if (ws === 'data') renderData(); else if (ws === 'home') renderHome(); else if (ws === 'draw') renderDraw(); else if (ws === 'games') renderGames(); else if (ws === 'plan') renderPlan(); else { const ql = $('#q-list'), have = ql && ql.children.length, sig = have && prevWs !== 'bank' && (BANK_SIG || BANK_WARM) ? bankSig() : '';
    if (!(sig && sig === BANK_SIG)){ if (sig && sig === BANK_WARM && !ED.q) renderEditor(); else renderBank(); }
    BANK_SIG = ''; BANK_WARM = ''; }
  saveSoon();
}

/* ---------- Workspace 1: bank ---------- */
const SYMBOLS = ['θ','Δ','μ','Ω','λ','ω','α','²','³','°','→','±','×','÷','√','π','≈','·','sind()','cosd()','tand()','sqrt()','ans_a'];
const WRAPS = [['{x}','{','}','Wrap the selection as a variable placeholder'],['{=…}','{=','}','Wrap the selection as a calculated value'],['B','<b>','</b>','Bold'],['I','<i>','</i>','Italic'],['x₂','<sub>','</sub>','Subscript'],['x²','<sup>','</sup>','Superscript'],['[[ ]]','[[',']]','Make the selection a fill-in blank']];
/* Floating insert bar: appears right above the text field you are typing in */
const SYM_QUICK = ['θ','Δ','μ','°','²','→','±','×','√'];
function renderSymbar(){ /* kept for boot order; the bar is drawn when a field is focused */ }
/* Which tools each kind of field gets. Fields not listed (title, topic, standards, picture links, word lists) get no bar. */
const FB_TEXT = /^(stem|explanation|modelAnswer|criterion|image\.caption|parts\.\d+\.prompt|options\.\d+\.(text|why)|rubric\.\d+\.text|items\.\d+\.text|pairs\.\d+\.(left|right)|boxKey\.[^.]+\.[^.]+\.[tr])$/;
const FB_UNITS = /^(parts\.\d+\.units|vars\.\d+\.unit|image\.graph\.[xy]Label|labels\.\d+\.term)$/;
const FB_MATH = /^(parts\.\d+\.expr|items\.\d+\.value|constraint)$/;
function fieldMode(el){ const k = el && el.dataset.q; if (!k) return null; return FB_TEXT.test(k) ? 'text' : FB_UNITS.test(k) ? 'units' : FB_MATH.test(k) ? 'math' : null; }
const UNIT_SYMS = ['Ω','μ','°','²','³','·','/','Δ','θ','λ','ω','α','π'];
const MATH_SYMS = ['sqrt()','sind()','cosd()','tand()','^','*','/','(',')','pi','ans_a'];
function fieldbarHTML(mode){
  const el = S.lastField, q = pvDraft && el && el.closest && el.closest('.pv-form') ? pvDraft.q : curQ(), vars = q ? (q.vars || []).map(v => v.name).filter(Boolean) : [], more = !!S.ui.symMore;
  const symBtn = x => `<button class="sym${/[a-z]/.test(x) ? ' fn' : ''}" data-act="sym" data-sym="${esc(x)}" title="Insert ${esc(x)}" aria-label="Insert ${esc(x)}">${esc(x)}</button>`;
  const varRow = brace => vars.length ? `<div class="fb-row"><span class="fb-l">Variables</span>${vars.map(n => { const t = brace ? `{${n}}` : n; return `<button class="sym var" data-act="sym" data-sym="${esc(t)}" title="Insert ${esc(t)}">${esc(t)}</button>`; }).join('')}</div>` : '';
  if (mode === 'units') return `<div class="fb-row"><span class="fb-l">Symbols</span>${UNIT_SYMS.map(symBtn).join('')}</div>`;
  if (mode === 'math') return `<div class="fb-row"><span class="fb-l">Math</span>${MATH_SYMS.map(symBtn).join('')}</div>` + varRow(false);
  // full text tools; fill-in blanks only make sense in the stem of a fill-in-the-blank question
  const blanks = el && el.dataset.q === 'stem' && q && q.type === 'fill-blank';
  const wraps = WRAPS.map((w, i) => [w, i]).filter(([w]) => w[0] !== '[[ ]]' || blanks);
  return `<div class="fb-row">${wraps.map(([w, i]) => `<button class="sym wrap" data-act="wrap" data-i="${i}" title="${esc(w[3])}" aria-label="${esc(w[3])}">${esc(w[0])}</button>`).join('')}<span class="fb-sep" aria-hidden="true"></span>${SYM_QUICK.map(symBtn).join('')}<button class="sym" data-act="sym-more" aria-expanded="${more}" title="More symbols and functions">${more ? 'Less' : 'More'} ▾</button></div>`
    + (more ? `<div class="fb-row">${SYMBOLS.filter(x => !SYM_QUICK.includes(x)).map(symBtn).join('')}</div>` : '')
    + varRow(true);
}
const FB_SEL = ':is(#editor, .pv-form) input[data-q]:not([type=number]):not([type=checkbox]):not([data-varname]), :is(#editor, .pv-form) textarea[data-q]';
function placeFieldbar(){
  const bar = $('#fieldbar'), el = S.lastField;
  if (!bar || bar.hidden || !el || !document.body.contains(el) || !fieldMode(el)){ if (bar) bar.hidden = true; return; }
  const r = el.getBoundingClientRect(), bh = bar.offsetHeight, bw = bar.offsetWidth;
  if (r.bottom < 60 || r.top > innerHeight - 20){ bar.style.visibility = 'hidden'; return; }
  bar.style.visibility = '';
  let top = r.top - bh - 6; if (top < 64) top = Math.min(r.bottom + 6, innerHeight - bh - 8);
  bar.style.top = Math.round(top) + 'px'; bar.style.left = Math.round(Math.max(8, Math.min(r.left, innerWidth - bw - 8))) + 'px';
}
function showFieldbar(el){
  const bar = $('#fieldbar'); if (!bar) return;
  S.lastField = el; const mode = fieldMode(el); if (!mode){ bar.hidden = true; return; }
  bar.innerHTML = fieldbarHTML(mode); bar.hidden = false; placeFieldbar();
}
function hideFieldbarSoon(){ setTimeout(() => { const a = document.activeElement, bar = $('#fieldbar'); if (!bar) return; if (a && (a.matches(FB_SEL) || bar.contains(a))) return; bar.hidden = true; }, 120); }
function renderFilters(){
  const topics = [...new Set(S.bank.map(q => q.topic).filter(Boolean))].sort(unitSort);
  $('#f-type').innerHTML = `<option value="">All types</option>` + TYPES.map(t => `<option value="${t}"${S.ui.ftype === t ? ' selected' : ''}>${TYPE_LABEL[t]}</option>`).join('') + `<option value="graph"${S.ui.ftype === 'graph' ? ' selected' : ''}>Graphing (lab data)</option>`;
  if (S.ui.ftopic && !topics.includes(S.ui.ftopic)){ S.ui.ftopic = ''; S.ui.ftpc = ''; }
  $('#f-topic').innerHTML = `<option value="">All units</option>` + topics.map(t => `<option value="${esc(t)}"${S.ui.ftopic === t ? ' selected' : ''}>${esc(t)}</option>`).join('');
  $('#f-level').innerHTML = `<option value="">All levels</option>` + LEVELS.map(l => `<option value="${l}"${S.ui.flevel === l ? ' selected' : ''}>${LEVEL_LABEL[l]}</option>`).join('') + `<option value="none"${S.ui.flevel === 'none' ? ' selected' : ''}>No level</option>`;
  renderTopicFilter();
  const fu = $('#f-use'); if (fu) fu.innerHTML = [['', 'Tests and practice'], ['test', 'Tests only'], ['prac', 'Practice (everything)']].map(([v, l]) => `<option value="${v}"${(S.ui.fuse || '') === v ? ' selected' : ''}>${l}</option>`).join('');
  $('#q-search').value = S.ui.search || '';
  $('#q-group').innerHTML = [['topic', 'Unit'], ['lesson', 'Topic in unit'], ['chapter', 'Textbook chapter'], ['type', 'Type'], ['level', 'Heat'], ['std', 'Standard'], ['src', 'Who shared it'], ['use', 'Tests or practice']].concat(COURSE_LEVELS.some(([k]) => COURSES[k] && COURSES[k].ap) ? [['ap', 'AP unit']] : [], [['none', 'None']]).map(([v, l]) => `<option value="${v}"${(S.ui.qgroup || 'topic') === v ? ' selected' : ''}>${l}</option>`).join('');
  $('#q-sort').innerHTML = [['', 'Sort: bank order'], ['title', 'Sort: title A–Z'], ['pts', 'Sort: most points'], ['level', 'Sort: heat, mild first']].map(([v, l]) => `<option value="${v}"${(S.ui.qsort || '') === v ? ' selected' : ''}>${l}</option>`).join('');
}
function filteredBank(){
  const s = (S.ui.search || '').toLowerCase();
  return S.bank.filter(q => (!S.ui.ftype || (S.ui.ftype === 'graph' ? !!(q.data && q.data.on) : q.type === S.ui.ftype)) && (!S.ui.ftopic || q.topic === S.ui.ftopic) && topicFilterPass(q) && (!S.ui.flevel || (S.ui.flevel === 'none' ? !heatOf(q) : heatOf(q) === S.ui.flevel)) && (!S.ui.fuse || (S.ui.fuse === 'test') === qTest(q)) &&
    (!s || [q.title, q.topic, q.stem, q.standards, q.chapters, q.from && q.from.by, qTopics(q).join(' ')].join(' ').toLowerCase().includes(s)));
}
const plainText = s => String(s || '').replace(/<[^>]+>/g, '').replace(/\[\[([\s\S]*?)\]\]/g, '___').replace(/\s+/g, ' ').trim();
const markHit = (text, q) => { const e = esc(text); if (!q) return e; const i = text.toLowerCase().indexOf(q); if (i < 0) return e; return esc(text.slice(0, i)) + '<mark>' + esc(text.slice(i, i + q.length)) + '</mark>' + esc(text.slice(i + q.length)); };
const apUnitLine = q => { const a = apUnitsOf(q.topic || '', apKeysMine()); return a.length ? `<p class="help m-0 -mt-1 ap-units"><b>AP:</b> ${a.map(x => esc(`${COURSES[x.k].short}, Unit ${x.n}: ${x.name}`)).join('; ')}</p>` : ''; };
const apKeysMine = () => COURSE_LEVELS.map(x => x[0]).filter(k => COURSES[k] && COURSES[k].ap);
const apOrder = () => apKeysMine().flatMap(k => COURSES[k].ap_units.map(u => `${COURSES[k].short}, Unit ${u[0]}: ${u[1]}`));
function qGroupKey(q, g){ if (g === 'lesson') return `${q.topic || 'General'} · ${qLesson(q) || 'No topic'}`; if (g === 'ap'){ const a = apUnitsOf(q.topic || '', apKeysMine())[0]; return a ? `${COURSES[a.k].short}, Unit ${a.n}: ${a.name}` : 'No AP unit'; } if (g === 'use') return qTest(q) ? 'Tests only' : 'Practice and tests'; if (g === 'chapter') return String(q.chapters || '').trim() ? `${String(q.chapters).trim()} · ${q.topic || 'General'}` : 'No textbook chapter'; if (g === 'type') return TYPE_LABEL[q.type] || q.type; if (g === 'level') return heatOf(q) ? LEVEL_LABEL[heatOf(q)] : 'No heat level'; if (g === 'std'){ const c = String(q.standards || '').split(/[,;]+/)[0].trim(); return c || 'No standard'; } if (g === 'src') return q.from ? 'Shared by ' + fromName(q.from) : 'Your questions'; return q.topic || 'No topic'; }
function qItemHTML(q, g, srch){
  const pts = questionPoints(q), im = q.image || {}, prev = plainText(q.stem);
  const fam = famSize(q), flags = (qTest(q) ? '<span class="chip chip-test" title="Only the test generator uses this question">Tests only</span>' : '') + (fam > 1 ? `<span class="chip chip-fam" title="${fam} versions of this problem: mild, medium or spicy">${ico('pepper', 11)}${fam}</span>` : '') + (q.from ? `<span class="chip chip-from" title="Shared by ${esc(fromName(q.from))}${q.from.at ? ' on ' + fmtDate(q.from.at) : ''}">${ico('users', 11)}${esc(fromName(q.from).length > 18 ? fromName(q.from).slice(0, 17) + '…' : fromName(q.from))}</span>` : '') + (flagCount(q.id) ? `<span class="chip chip-flag" title="${flagCount(q.id)} open mistake report${flagCount(q.id) === 1 ? '' : 's'} from students">${ico('flag', 11)}${flagCount(q.id)}</span>` : '') + (q.retired ? '<span class="chip" style="background:#eee;color:#555">Retired</span>' : '') + (q.draft ? '<span class="chip" style="background:#fff4e0;color:#8a4b00">Draft</span>' : '')
    + (im.mode === 'template' || im.mode === 'graph' || im.mode === 'bars' ? '<span class="qic" title="Live diagram" aria-label="Live diagram">' + ico('diagram', 13) + '</span>' : (im.mode === 'upload' || im.mode === 'url') && im.src ? '<span title="Has a picture" aria-label="Has a picture" class="qic">' + ico('image', 13) + '</span>' : '');
  return `<button class="qitem${BSEL ? ' bsel' : ''}" data-act="sel-q" data-id="${esc(q.id)}" aria-current="${q.id === S.ui.selId}"${BSEL ? ` aria-pressed="${BSEL.has(q.id)}"` : ''} tabindex="${q.id === S.ui.selId ? 0 : -1}">
    <span class="qt">${markHit(q.title || 'Untitled question', srch)}</span>${prev ? `<span class="qprev">${markHit(prev.length > 140 ? prev.slice(0, 140) + '…' : prev, srch)}</span>` : ''}
    <span class="qmeta">${g !== 'type' ? `<span class="chip t-${q.type}">${TYPE_LABEL[q.type]}</span>` : ''}${g !== 'topic' && q.topic ? `<span>${esc(q.topic)}</span>` : ''}${qTopicChips(q)}${g !== 'level' && heatOf(q) ? `<span class="heat" title="${LEVEL_LABEL[heatOf(q)]}${heatByStudents(q) ? ' (from student ratings)' : ''}" aria-label="${LEVEL_LABEL[heatOf(q)]}">${LEVEL_ICON[heatOf(q)]}</span>` : ''}${flags}<span class="pts">${fmtNum(pts)} pt${pts === 1 ? '' : 's'}</span></span></button>`;
}
// The list's rows skip layout while off screen (content-visibility), and a redrawn row forgets its measured height,
// so the rows above the view change height on every redraw and the list would jump. Keep the top visible row in place.
function qListAnchor(box){
  if (!box || !box.scrollTop) return null; const top = box.getBoundingClientRect().top;
  // a row, not a group heading: headings stick to the top while their group scrolls past
  const el = $$('.qitem', box).find(x => x.offsetParent !== null && x.getBoundingClientRect().bottom > top + 1); if (!el) return null;
  return {sel:`.qitem[data-id="${CSS.escape(el.dataset.id)}"]`, off:el.getBoundingClientRect().top - top};
}
function qListRestore(box, a){ const el = a && $(a.sel, box); if (!el) return; box.scrollTop += el.getBoundingClientRect().top - box.getBoundingClientRect().top - a.off; }
function renderSidebar(){
  renderBulkBar();
  const anchor = qListAnchor($('#q-list'));
  let list = filteredBank(); const g = S.ui.qgroup || 'topic', srch = (S.ui.search || '').toLowerCase().trim(), sort = S.ui.qsort || '';
  const nf = ['ftype', 'ftopic', 'ftpc', 'flevel', 'fuse'].filter(k => S.ui[k]).length; const fc = $('#q-fcount'); if (fc) fc.textContent = nf ? String(nf) : ''; const cl = $('#q-clear'); if (cl) cl.hidden = !nf;
  if (sort === 'title') list = list.slice().sort((a, b) => String(a.title).localeCompare(String(b.title)));
  else if (sort === 'pts') list = list.slice().sort((a, b) => questionPoints(b) - questionPoints(a));
  else if (sort === 'level') list = list.slice().sort((a, b) => LEVELS.indexOf(heatOf(a)) - LEVELS.indexOf(heatOf(b)));
  $('#q-count').textContent = list.length === S.bank.length ? `${S.bank.length} question${S.bank.length === 1 ? '' : 's'}` : `${list.length} of ${S.bank.length}`;
  const box = $('#q-list'); S.ui.qcol = isObj(S.ui.qcol) ? S.ui.qcol : {};
  if (!list.length){ box.innerHTML = `<p class="help p-3">No questions match. Clear the search or filters, or add a new question.</p>`; return; }
  if (g === 'none'){ box.innerHTML = `<div class="qgrp-body">${list.map(q => qItemHTML(q, g, srch)).join('')}</div>`; }
  else {
    // grouped by topic, a question with two topics is listed under both
    const groups = new Map(), gT = new Map(); list.forEach(q => { (g === 'lesson' ? (qTopics(q).length ? qTopics(q) : ['']) : [null]).forEach(t => { const k = t === null ? qGroupKey(q, g) : `${q.topic || 'General'} · ${t || 'No topic'}`; if (!groups.has(k)){ groups.set(k, []); gT.set(k, t); } groups.get(k).push(q); }); });
    let keys = [...groups.keys()]; if (g === 'lesson'){ const rk = k => { const q = groups.get(k)[0]; return [unitRank(q.topic || 'No topic'), lessonRank(q.topic, gT.get(k))]; }; keys.sort((a, b) => { const x = rk(a), y = rk(b); return x[0] - y[0] || String(groups.get(a)[0].topic || '').localeCompare(String(groups.get(b)[0].topic || '')) || x[1] - y[1] || a.localeCompare(b); }); } else if (g === 'ap'){ const o = apOrder().concat('No AP unit'); keys.sort((a, b) => o.indexOf(a) - o.indexOf(b)); } else if (g === 'level') keys.sort((a, b) => LEVELS.map(l => LEVEL_LABEL[l]).concat('No heat level').indexOf(a) - LEVELS.map(l => LEVEL_LABEL[l]).concat('No heat level').indexOf(b)); else keys.sort((a, b) => (g === 'src' ? (b === 'Your questions') - (a === 'Your questions') : 0) || /^No /.test(a) - /^No /.test(b) || (g === 'topic' ? unitRank(a) - unitRank(b) : 0) || a.localeCompare(b, undefined, {numeric:true}));
    let otherAt = g === 'topic' && MY_UNITS.size ? keys.findIndex(k => unitRank(k) >= 2000) : -1;
    box.innerHTML = keys.map((k, gi) => { const ck = g + ':' + k, oth = gi === otherAt ? '<div class="qg-other">Not in your courses</div>' : '', open = srch || !S.ui.qcol[ck] || groups.get(k).some(q => q.id === S.ui.selId && false); const gid = 'qg-' + gi;
      return oth + `<button class="qgroup" data-act="q-group-toggle" data-k="${esc(ck)}" aria-expanded="${!!open}" aria-controls="${gid}"><span class="qg-car" aria-hidden="true">▾</span>${esc(k)}${(() => { if (g === 'use') return ''; const nt = groups.get(k).filter(qTest).length; return nt ? `<span class="qg-use" title="${nt} for tests only, ${groups.get(k).length - nt} for practice and tests">${nt} test · ${groups.get(k).length - nt} practice</span>` : ''; })()}<span class="qg-n">${groups.get(k).length}</span></button><div class="qgrp-body" id="${gid}"${open ? '' : ' hidden'}>${groups.get(k).map(q => qItemHTML(q, g, srch)).join('')}</div>`; }).join('');
  }
  if (!$('.qitem[tabindex="0"]', box)){ const f = $('.qgrp-body:not([hidden]) .qitem', box); if (f) f.tabIndex = 0; }
  if (anchor) qListRestore(box, anchor);
  const cur = $('.qitem[aria-current=true]', box); if (cur && S.ui.qScrollSel){ S.ui.qScrollSel = false; cur.scrollIntoView({block:'nearest'}); }
}
const lvlChip = l => l ? `<span class="lvl lvl-${l}" title="${LEVEL_LABEL[l]}">${LEVEL_ICON[l]} ${LEVEL_LABEL[l]}</span>` : '';
// A class="…" passed in attrs is added to the field's own class (a second class attribute would be ignored by the browser)
const xcls = (attrs, base = 'inp') => { const m = /(^|\s)class="([^"]*)"/.exec(attrs); return m ? `class="${[base].concat(m[2].split(/\s+/).filter(c => c && c !== base)).join(' ')}" ${attrs.replace(m[0], ' ')}` : `class="${base}" ${attrs}`; };
const I = (path, val, attrs = '') => `<input ${xcls(attrs)} data-q="${path}" value="${esc(val ?? '')}">`;
const N = (path, val, attrs = '') => `<input ${xcls(attrs)} type="number" step="any" data-q="${path}" data-kind="num" value="${esc(val ?? '')}">`;
const T = (path, val, rows = 3, attrs = '') => `<textarea ${xcls(attrs)} rows="${rows}" data-q="${path}">${esc(val ?? '')}</textarea>`;
const SEL = (path, val, opts, attrs = '') => `<select ${xcls(attrs)} data-q="${path}">${opts.map(([v, l]) => `<option value="${esc(v)}"${String(val) === String(v) ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
const CHK = (path, val, label, attrs = '') => `<label class="tog"><input type="checkbox" data-q="${path}" data-kind="bool"${val ? ' checked' : ''} ${attrs}>${label}</label>`;
const F = (label, inner, cls = '') => `<label class="fld ${cls}"><span class="fld-l">${label}</span>${inner}</label>`;
// A field with two controls (a number and its unit menu): a group, not a label, so each control keeps its own name
const FG = (label, inner, cls = '') => `<div class="fld ${cls}" role="group" aria-label="${esc(String(label).replace(/<[^>]*>/g, ''))}"><span class="fld-l" aria-hidden="true">${label}</span>${inner}</div>`;
const PART_KINDS = [['calc', 'Calculation (a number)'], ['short', 'Written answer'], ['choice', 'Multiple choice']];
function partChoicesHTML(p, i, pl){ // the choices of a multiple-choice part, with a Correct box for each
  const os = Array.isArray(p.options) ? p.options : [], cols = 'grid-template-columns:30px minmax(0,1fr) 72px 32px';
  return `<div class="grid gap-1"><div class="rowgrid rowhead" style="${cols}"><span></span><span>Choice</span><span>Correct</span><span></span></div>${os.map((o, j) => { const L = String.fromCharCode(65 + j);
    return `<div class="rowgrid" style="${cols}"><span class="chip justify-center" aria-hidden="true">${L}</span>${I(`parts.${i}.options.${j}.text`, o.text, `aria-label="Choice ${L} for part ${pl}" placeholder="Choice ${L}"`)}<label class="tog justify-center"><input type="checkbox" data-q="parts.${i}.options.${j}.correct" data-kind="bool"${o.correct ? ' checked' : ''} aria-label="Choice ${L} is correct" data-rerender></label>${delBtn('del-popt', i, `Remove choice ${L}`, `data-j="${j}"${os.length <= 2 ? ' disabled' : ''}`)}</div>`; }).join('')}<div class="flex items-center gap-3"><button class="btn sm" data-act="add-popt" data-i="${i}">+ Choice</button>${os.some(o => o.correct) ? '' : '<span class="help" style="color:var(--bad,#b42318)">Tick the right choice.</span>'}</div></div>`;
}
const delBtn = (act, i, label, extra = '') => `<button class="btn icon ghost del-ico" data-act="${act}" data-i="${i}" ${extra} aria-label="${label}" title="${label}">${ico('trash', 15)}</button>`;
const moveBtns = (act, i, n, extra = '') => `<button class="btn icon ghost" data-act="${act}" data-i="${i}" data-d="-1" ${extra} aria-label="Move up" title="Move up"${i === 0 ? ' disabled' : ''}>↑</button><button class="btn icon ghost" data-act="${act}" data-i="${i}" data-d="1" ${extra} aria-label="Move down" title="Move down"${i === n - 1 ? ' disabled' : ''}>↓</button>`;

// Config-bound field helpers (Workspace 2)
const CI = (path, val, attrs = '') => `<input ${xcls(attrs)} data-c="${path}" value="${esc(val ?? '')}">`;
const CN = (path, val, attrs = '') => `<input ${xcls(attrs)} type="number" step="any" data-c="${path}" data-kind="num" value="${esc(val ?? '')}">`;
const CT = (path, val, rows = 3, attrs = '') => `<textarea ${xcls(attrs)} rows="${rows}" data-c="${path}">${esc(val ?? '')}</textarea>`;
const CSEL = (path, val, opts, attrs = '') => `<select ${xcls(attrs)} data-c="${path}">${opts.map(([v, l]) => `<option value="${esc(v)}"${String(val) === String(v) ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
const CCHK = (path, val, label, attrs = '') => `<label class="tog"><input type="checkbox" data-c="${path}" data-kind="bool"${val ? ' checked' : ''} ${attrs}>${label}</label>`;
const CTA = (path, val, rows = 3, attrs = '') => `<textarea ${xcls(attrs)} data-c="${path}" rows="${rows}">${esc(val)}</textarea>`;

/* ---------- Work-box editor (shared by the question editor and the Layout tab) ---------- */
const BOX_HEIGHTS = [['compact','Short'],['standard','Medium'],['large','Tall'],['answer','Answer line']];
const BOX_BGS = [['inherit','Exam default'],['grid','Grid'],['ruled','Ruled'],['blank','Blank']];
const isQScope = sc => sc === 'q' || /^p\d+$/.test(sc);
function boxList(scope){
  if (scope === 'q'){ const q = curQ(); return q ? q.boxes.list : []; }
  if (/^p\d+$/.test(scope)){ const q = curQ(), p = q && q.parts && q.parts[+scope.slice(1)]; if (!p) return []; p.space = isObj(p.space) ? p.space : {mode:'custom', list:[]}; if (!Array.isArray(p.space.list)) p.space.list = []; return p.space.list; }
  return S.config.boxes;
}
const PART_SPACE_OPTS = () => [['default', 'Same as the exam (Style tab)']].concat(Object.keys(BOX_PRESETS).filter(k => k !== 'none').map(k => [k, BOX_PRESETS[k].name]), [['blank', 'Blank space (no boxes)'], ['none', 'No work space'], ['custom', 'Custom boxes']]);
// Height of blank work space: a size, or a custom number of inches. sel/num make the inputs (question or test settings).
function blankSizeHTML(base, sp, sel, num, noRest){
  const size = String(sp.size ?? '2');
  return `<div class="flex flex-wrap gap-2 items-end ws-size">${F('Height of the blank space', sel(`${base}.size`, size, BLANK_SIZES.filter(o => !(noRest && o[0] === 'rest')), 'data-rerender'))}${size === 'custom' ? F('Inches', num(`${base}.inches`, sp.inches ?? 2, `min="0.25" max="${blankMax(S.config)}" step="0.25" style="width:7em"`)) + `<span class="help ws-note pb-2" aria-live="polite">${esc(blankNote(sp.inches ?? 2))}</span>` : ''}</div>`;
}
// What a typed custom height prints as, when that isn't what was typed (empty or 0 → 2 in; too tall → the most that fits on a page)
function blankNote(v){
  const n = +v, eff = blankIn(blankSize({size:'custom', inches:v}), S.config);
  if (v === '' || v == null || !(n > 0)) return `Prints as ${fmtNum(eff)} in.`;
  return n === eff ? '' : `Prints as ${fmtNum(eff)} in${n > eff ? ', the most that fits on a page with its question' : ''}.`;
}
function blankNoteSync(el){ const w = el.closest('.ws-size'), n = w && w.querySelector('.ws-note'); if (n) n.textContent = blankNote(el.value); }
// Work space for each part of a calculation problem
function partSpacesHTML(q){
  return `<div class="grid gap-2">${q.parts.map((p, i) => {
    p.space = isObj(p.space) ? p.space : {mode:'default', list:[]}; if (!Array.isArray(p.space.list)) p.space.list = [];
    const m = p.space.mode || 'default'; if (m === 'custom' && !p.space.list.length) p.space.list = (S.config.boxes && S.config.boxes.length ? S.config.boxes : BOX_PRESETS.guess.list()).map(normBox);
    const prompt = String(p.prompt || '').replace(/<[^>]+>/g, '').trim();
    return `<div class="boxrow ps-row"><div class="ps-h"><b class="ps-l">${esc(p.label || String.fromCharCode(97 + i))})</b><span class="ps-p">${esc(prompt || 'Part ' + (p.label || i + 1))}</span></div>
      ${F('Work space for this part', SEL(`parts.${i}.space.mode`, m, PART_SPACE_OPTS(), 'data-rerender'))}
      ${m === 'custom' ? boxEditorHTML('p' + i, p.space.list, `parts.${i}.space.list`) : m === 'none' ? '<p class="help m-0">No work boxes for this part.</p>' : m === 'blank' ? blankSizeHTML(`parts.${i}.space`, p.space, SEL, N, true) : boxPreviewHTML(partSpace(p.space, S.config.boxes || []))}</div>`; }).join('')}</div>`;
}
// A box still named after its kind follows a new kind's name (Given → Unknown); a box the teacher renamed keeps its name
function boxKindSync(root, path, v){ if (!/\.kind$/.test(path) || !BOX_KINDS[v]) return; const b = getPath(root, path.replace(/\.kind$/, '')); if (!b || typeof b !== 'object') return; if (!String(b.label || '').trim() || b.label === BOX_KINDS[b.kind]) b.label = BOX_KINDS[v]; }
function boxEditorHTML(scope, list, base){
  const In = isQScope(scope) ? I : CI, Sl = isQScope(scope) ? SEL : CSEL;
  let h = `<div class="flex gap-2 flex-wrap items-end"><label class="fld flex-1"><span class="fld-l">Start from a layout</span><select class="inp" id="box-preset-${scope}">${Object.keys(BOX_PRESETS).map(k => `<option value="${k}">${esc(BOX_PRESETS[k].name)}</option>`).join('')}</select></label><button class="btn" data-act="box-preset" data-scope="${scope}">Use layout</button><button class="btn" data-act="box-add" data-scope="${scope}">+ Box</button></div>`;
  if (list.length){
    h += list.map((b, i) => `<div class="boxrow"><div class="grid grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_auto] gap-2 items-end">${F('Kind', Sl(`${base}.${i}.kind`, b.kind, Object.keys(BOX_KINDS).map(k => [k, BOX_KINDS[k]]), 'data-rerender'))}${b.kind === 'forces' ? '<p class="help m-0 pb-2">A force chart fills its box, so it has no title. Click its headings on the test preview to rename them.</p>' : F('Label', In(`${base}.${i}.label`, b.label))}<span class="flex pb-1">${moveBtns('box-move', i, list.length, `data-scope="${scope}"`)}${delBtn('box-del', i, 'Remove box', `data-scope="${scope}"`)}</span></div><div class="grid grid-cols-3 gap-2">${F('Width', Sl(`${base}.${i}.width`, b.width, [['full','Full'],['half','Half']]))}${F('Height', Sl(`${base}.${i}.height`, b.height, BOX_HEIGHTS))}${F('Background', Sl(`${base}.${i}.bg`, b.bg, BOX_BGS))}</div>${b.kind === 'forces' ? (f => `<div class="grid grid-cols-3 sm:grid-cols-6 gap-2">${F('Rows for forces', Sl(`${base}.${i}.fc.rows`, String(f.rows), Array.from({length:FC_MAX_ROWS}, (_, n) => [String(n + 1), String(n + 1)]), 'data-rerender'))}${F('Extra columns', Sl(`${base}.${i}.fc.ex`, String(f.ex), [['0', 'None'], ['1', '1'], ['2', '2'], ['3', '3']], 'data-rerender'))}${F('Directions', Sl(`${base}.${i}.fc.axes`, f.axes, [['xy', 'x and y'], ['tilt', '∥ and ⊥']], 'data-rerender'))}${F('Force names', Sl(`${base}.${i}.fc.name`, f.name ? '1' : '0', [['1', 'Show'], ['0', 'Hide']], 'data-rerender'))}${F('Size column', Sl(`${base}.${i}.fc.mag`, f.mag ? '1' : '0', [['1', 'Show'], ['0', 'Hide']], 'data-rerender'))}${F('Net force row', Sl(`${base}.${i}.fc.sum`, f.sum ? '1' : '0', [['1', 'Show'], ['0', 'Hide']], 'data-rerender'))}</div>`)(fcNorm(b.fc)) : ''}</div>`).join('');
    h += boxPreviewHTML(list);
  } else h += `<p class="help m-0">No work boxes.</p>`;
  return h;
}
function boxPreviewHTML(list){
  return `<div class="paper mini boxprev" style="--pf:Inter,system-ui,sans-serif;--ps:.78;--plh:1.3;--gh:.55in;--sf:1">${boxesHTML(list.map(normBox), S.config, '')}</div>`;
}

/* ---------- Renaming a variable updates every reference in the question ---------- */
function renameRefs(q, a, b){
  const idRe = new RegExp(`(?<![A-Za-z0-9_])${a}(?![A-Za-z0-9_])`, 'g');
  const ex = s => String(s ?? '').replace(idRe, b);
  const tx = s => String(s ?? '').replace(/\{(=?)([^{}]*)\}/g, (m, eq, body) => eq ? `{=${ex(body)}}` : (body.trim() === a ? `{${b}}` : m));
  let n = 0; const W = (o, k, f) => { if (o && o[k] != null){ const v = f(o[k]); if (v !== o[k]){ o[k] = v; n++; } } };
  ['stem','explanation','criterion','distractors','extraWords'].forEach(k => W(q, k, tx));
  W(q, 'constraint', ex); W(q.image, 'caption', tx);
  W(q, 'answerRule', ex); (q.options || []).forEach(o => W(o, 'correctIf', ex)); (q.vars || []).forEach(v => { if (v.follows === a){ v.follows = b; n++; } });
  (q.parts || []).forEach(p => { W(p, 'prompt', tx); W(p, 'expr', ex); });
  (q.options || []).forEach(o => W(o, 'text', tx));
  (q.items || []).forEach(it => { W(it, 'text', tx); W(it, 'value', ex); });
  (q.pairs || []).forEach(p => { W(p, 'left', tx); W(p, 'right', tx); });
  (q.rubric || []).forEach(s => W(s, 'text', tx));
  if (q.boxKey && typeof q.boxKey === 'object') Object.values(q.boxKey).forEach(set => { if (set && typeof set === 'object') Object.values(set).forEach(e => { W(e, 't', tx); W(e, 'r', tx); }); });
  return n;
}
const missingVars = q => { const have = new Set((q.vars || []).map(v => v.name)); return usedNames(q).filter(n => !have.has(n) && n !== 'g'); };

function renderEditor(){
  if (ED.q){ ED.hit = 1; return; }
  const q = curQ(), ed = $('#editor');
  if (!q){ ed.innerHTML = `<div class="card card-b"><p class="m-0">No question selected. Pick one from the list or add a new one.</p></div>`; renderSample(); return; }
  ed.innerHTML = editorCardsHTML(q, false);
  addEditorJump(ed);
  renderSample();
}
// Every card of the question editor. inline = the editor that opens right on the test preview (no bank-only buttons, the question text first)
function editorCardsHTML(q, inline){
  const topics = [...new Set(S.bank.map(x => x.topic).filter(Boolean))].sort(unitSort);
  const partPts = q.type === 'numerical' && q.parts.length && q.parts.every(p => p.points !== '' && p.points != null);
  let h = inline ? basicsInlineHTML(q, topics, partPts) : `<div class="card"><div class="card-h"><span>Edit question</span><span class="flex gap-2"><button class="btn sm ed-show-sample" data-act="sample-toggle" title="Show the live sample next to the editor">Show sample</button><button class="btn sm" data-act="q-retire" data-id="${esc(q.id)}" data-on="${q.retired ? 0 : 1}" title="Retired questions stay in the bank and keep their data, but new tests leave them out">${q.retired ? 'Bring back' : 'Retire'}</button><button class="btn sm" data-act="dup-q">Duplicate</button><button class="btn sm ghost del-ico" data-act="del-q" title="Delete this question" aria-label="Delete this question">${ico('trash', 16)}</button></span></div><div class="card-b grid gap-3">
    ${q.draft ? `<div class="warn-box m-0 flex flex-wrap items-center gap-2"><span><b>Starter draft.</b> Check the numbers, wording and answer, then mark it reviewed.</span><button class="btn sm ml-auto" data-act="draft-ok" data-id="${esc(q.id)}">Mark reviewed</button></div>` : ''}
    ${(S.config.overrides || {})[q.id] ? '<div class="warn-box m-0"><b>The test you’re building uses its own edited copy of this question.</b> Changes here update the master question, not that test. Use “Update master” or “Undo test edits” on the test preview to sync them.</div>' : ''}
    ${q.retired ? '<div class="warn-box m-0"><b>Retired.</b> This question stays in your bank with all its data, but new tests leave it out.</div>' : ''}
    ${q.from ? `<p class="help m-0 ed-from">${ico('users', 14)}<span>Shared by <b>${esc(fromName(q.from))}</b>${q.from.at ? ' on ' + fmtDate(q.from.at) : ''}. This is your own copy, so your changes stay yours.</span></p>` : ''}
    ${flagNoteHTML(q)}
    ${editorInsights(q)}
    ${F('Title (for your bank and the key)', I('title', q.title, `id="ed-title"${q.autoTitle ? ' title="Follows the first words of the question until you type your own"' : ''}`))}
    <div class="grid sm:grid-cols-[1.25fr_1.25fr_.6fr_.9fr] gap-3">
      ${F('Type', SEL('type', q.type, TYPES.map(t => [t, TYPE_LABEL[t]]), 'data-rerender'))}
      ${F('Unit', I('topic', q.topic, 'list="topic-list"'))}
      ${F('Points', partPts ? `<input class="inp" value="${fmtNum(questionPoints(q))}" disabled title="The total of the parts. Change points on each part.">` : N('points', q.points, 'min="0"'))}
      ${F('Heat level', SEL('level', q.level, [['','Not set'],['mild','Mild'],['medium','Medium'],['spicy','Spicy']]))}
    </div>
    ${heatNoteHTML(q)}
    ${String(q.stem || '').trim() ? heatVerHTML(q) : ''}
    ${topicFieldHTML(q)}
    ${edMoreHTML(q, `<div class="grid gap-3">${F('PA STEELS standards', I('standards', q.standards, 'placeholder="e.g. 3.2.9-12.I, 3.2.9-12.J"'))}
    <div id="std-chips" class="grid gap-1 -mt-1">${stdChipsHTML(q)}</div>${apUnitLine(q)}
    ${F('Textbook chapter', I('chapters', q.chapters || '', 'placeholder="e.g. Holt Ch. 6 · Walker Ch. 9"'))}</div>`)}
    <datalist id="topic-list">${topics.map(t => `<option value="${esc(t)}">`).join('')}</datalist>
    ${F(q.type === 'fill-blank' ? 'Text with blanks' : q.type === 'true-false' ? 'Statement' : 'Question stem', T('stem', q.stem, 4, `placeholder="${esc(stemPH(q.type))}"`))}
    ${varyLineHTML(q)}
    ${useHTML(q)}
    ${lvlHintHTML(q)}
    ${stemHelpHTML(q)}
  </div></div>`;

  // Optional cards with nothing in them fold into one "Add to this question" row at the end (not on the preview's editor)
  const folded = [], fold = (k, empty, at) => { if (inline || !empty || ED_OPEN.has(q.id + ':' + k)) return; folded.push(k); h = h.slice(0, at); };
  let at = h.length;
  // image or live diagram
  const img = q.image || {}, mode = img.mode || 'none';
  h += `<div class="card"><div class="card-h"><span>Image or diagram</span></div><div class="card-b grid gap-3">
    ${F('Source', SEL('image.mode', mode, [['none','None'],['template','Live diagram (redrawn with each version’s numbers)'],['graph','Generated graph (from your formulas)'],['bars','Energy bar chart or pie chart (from your formulas)'],['drawing','Diagram studio drawing (labels can use variables)'],['upload','Uploaded image'],['url','Image from a web address']], 'data-rerender'))}`;
  if (mode === 'template'){
    const d = DIAGRAMS[img.template] || DIAGRAMS['inclined-plane'];
    h += `${F('Diagram', SEL('image.template', img.template, Object.keys(DIAGRAMS).map(k => [k, DIAGRAMS[k].name]), 'data-rerender'))}<p class="help m-0">Labels come from the variables <code>${d.slots.join('</code>, <code>')}</code>${d.slots.includes('mu') ? ' (μ is optional)' : ''}. Missing ones show “?”.</p>`;
  }
  if (mode === 'graph'){
    const g = img.graph || {};
    h += `<div class="grid grid-cols-2 gap-3">${F('Horizontal axis label', I('image.graph.xLabel', g.xLabel))}${F('Vertical axis label', I('image.graph.yLabel', g.yLabel))}</div>
      ${F('Points, one “x, y” pair per line (formulas and variables allowed)', T('image.graph.points', g.points, 4, 'class="inp mono" spellcheck="false" placeholder="0, 0&#10;t1, v&#10;t2, v"'))}
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 items-end">${F('Axis max x (blank = auto)', N('image.graph.xMax', g.xMax))}${F('Axis max y (blank = auto)', N('image.graph.yMax', g.yMax))}${CHK('image.graph.dots', g.dots !== false, 'Dots on points')}${CHK('image.graph.blank', g.blank, 'Blank grid for students to draw on')}</div>
      <p class="help m-0">The graph is redrawn with each version’s numbers, on a labeled grid. Students read values off it in the answer parts. The live sample shows it.</p>`;
  }
  if (mode === 'bars'){
    const b = img.bars || {};
    h += `${F('Bars, one per line (formulas and variables allowed)', T('image.bars.spec', b.spec, 6, 'class="inp mono" spellcheck="false" placeholder="[Initial]&#10;KE: 0&#10;PEg: 4&#10;[= Final]&#10;?KE: 4&#10;?PEg: 0"'))}
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 items-end">${F('Axis max (blank = auto)', N('image.bars.max', b.max))}${F('Energy axis label', I('image.bars.yLabel', b.yLabel, 'placeholder="energy (J)"'))}${CHK('image.bars.ticks', b.ticks, 'Numbers on the energy axis')}${CHK('image.bars.vals', b.vals, 'Value on each bar')}</div>
      <p class="help m-0"><code>[Initial]</code> starts a group of bars; <code>[+ W]</code> or <code>[= Final]</code> puts a + or = before it, and <code>[pie: At the top]</code> makes a pie chart. Start a bar with <code>?</code> to leave it blank for students; the key draws it. <code>--- Chart 1</code> starts another chart to choose from. Whole-number bars with no axis numbers are drawn in blocks. Every bar uses the same scale.</p>`;
  }
  if (mode === 'drawing'){
    const ds = S.diagrams || [], cur = DRAW_LIB[img.drawId] || img.drawing, units = [...new Set(ds.map(x => x.unit || 'General'))].sort((a, b) => (a === q.topic ? -1 : b === q.topic ? 1 : 0));
    h += `<div class="grid sm:grid-cols-[1fr_auto_auto] gap-2 items-end">${F('Drawing', `<select class="inp" data-q="image.drawId" data-rerender><option value="">${img.drawing && !DRAW_LIB[img.drawId] ? 'Built into this question' : 'Choose a diagram…'}</option>${units.map(un => `<optgroup label="${esc(un)}">${ds.filter(x => (x.unit || 'General') === un).map(x => `<option value="${esc(x.id)}"${x.id === img.drawId ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</optgroup>`).join('')}</select>`)}${cur ? '<button class="btn" data-act="q-draw-edit">Edit drawing</button>' : ''}<button class="btn" data-act="q-draw-new">New drawing…</button></div>
      <p class="help m-0">Make and edit drawings in the Diagram studio. Text like <code>{m} kg</code> shows each version’s numbers, arrows can follow variables, and parts marked “answer key only” are left off the test.</p>`;
    if (!ds.length) dgSeed();
  }
  if (mode === 'upload') h += `<div class="flex gap-2 items-center flex-wrap"><button class="btn" data-act="img-upload">${img.src && img.src.startsWith('data:') ? 'Replace image…' : 'Upload image…'}</button>${img.src && img.src.startsWith('data:') ? `<span class="help">Embedded, ${Math.round(img.src.length * 0.75 / 1024)} KB. Large photos are shrunk automatically.</span>` : '<span class="help">PNG, JPG, GIF or SVG.</span>'}</div>`;
  if (mode === 'url') h += `${F('Image address', I('image.src', img.src && img.src.startsWith('data:') ? '' : img.src, 'placeholder="https://…" id="img-url"'))}<p class="help m-0">Web images may not appear inside the Claude preview; they will when you open the file in your browser.</p>`;
  if (mode !== 'none') h += `<div class="grid sm:grid-cols-[1fr_auto] gap-3">${F('Caption (can use {variables})', I('image.caption', img.caption, 'placeholder="Figure 1: …"'))}${F('Display size', SEL('image.size', img.size || 'medium', [['small','Small'],['medium','Medium'],['large','Large']], 'data-rerender'))}</div>`;
  if (mode !== 'none'){ // changes kept from the preview: a dragged size, changed labels, a changed caption
    const nT = isObj(img.text) ? Object.keys(img.text).length : 0, nC = isObj(img.capx) ? Object.keys(img.capx).length : 0, bits = [];
    if (+img.w > 0) bits.push(`${Math.round(+img.w)}% of the page width, instead of the size above`); if (nT) bits.push(`${nT} label${nT === 1 ? '' : 's'} changed`); if (nC) bits.push(`the caption changed on ${nC === 1 ? 'a version' : nC + ' versions'}`);
    if (bits.length) h += `<div class="flex flex-wrap items-center gap-2"><p class="help m-0">Changed on the preview: ${bits.join('; ')}.</p><button class="btn sm" data-act="img-pv-clear" title="Go back to the size above and the diagram’s own labels">Undo these</button></div>`;
  }
  if ((mode === 'upload' || mode === 'url') && img.src) h += `<div class="paper mini" style="--pf:Georgia;--ps:1;--plh:1.4"><figure class="q-img img-${esc(img.size)}" style="margin:0 auto"><img src="${esc(img.src)}" alt="Preview"><figcaption>${esc(img.caption || '')}</figcaption></figure></div>`;
  h += `</div></div>`;
  fold('pic', mode === 'none', at);

  // variables
  at = h.length;
  const miss = missingVars(q);
  h += `<div class="card"><div class="card-h"><span>Randomized variables</span><span class="flex gap-2">${miss.length ? `<button class="btn sm" data-act="add-missing">+ Add ${miss.length} missing</button>` : ''}<details class="menu"><summary class="btn sm" aria-haspopup="menu">+ Variable <span class="caret" aria-hidden="true"></span></summary><div class="menu-pop" role="menu"><button role="menuitem" data-act="add-var" title="Each version draws a number from a range">Number</button><button role="menuitem" data-act="add-wordvar" title="A variable that picks a word, like larger or smaller">Word choice</button></div></details></span></div><div class="card-b grid gap-2">`;
  if (miss.length) h += `<div class="warn-box">Used in this question but not defined: <b class="mono">${miss.map(esc).join(', ')}</b></div>`;
  if (q.vars.length){
    const cols = 'grid-template-columns:minmax(0,1fr) repeat(4,minmax(0,.8fr)) minmax(0,.8fr) 32px';
    const numVars = q.vars.filter(v => v.kind !== 'word');
    if (numVars.length) h += `<div class="rowgrid rowhead" style="${cols}"><span>Name</span><span>Min</span><span>Max</span><span>Step</span><span>Decimals</span><span>Unit</span><span></span></div>`;
    const wordVars = q.vars.filter(v => v.kind === 'word' && v.name);
    if (wordVars.length) h += ''; 
    h += q.vars.map((v, i) => v.kind === 'word'
      ? `<div class="rowgrid wordrow" style="grid-template-columns:minmax(0,1fr) minmax(0,3.2fr) minmax(0,1.3fr) 32px">${I(`vars.${i}.name`, v.name, 'class="inp mono" data-varname aria-label="Variable name" spellcheck="false"')}${I(`vars.${i}.words`, v.words, 'aria-label="Words to choose from, separated by |" placeholder="larger | smaller" data-rerender')}${SEL(`vars.${i}.follows`, v.follows || '', [['', 'Random word']].concat(wordVars.filter(w => w !== v).map(w => [w.name, `Match ${w.name}`])), 'aria-label="How the word is picked" data-rerender')}${delBtn('del-var', i, 'Remove variable')}</div>`
      : `<div class="rowgrid" style="${cols}">${I(`vars.${i}.name`, v.name, 'class="inp mono" data-varname aria-label="Variable name" spellcheck="false"')}${N(`vars.${i}.min`, v.min, 'aria-label="Min"')}${N(`vars.${i}.max`, v.max, 'aria-label="Max"')}${N(`vars.${i}.step`, v.step, 'aria-label="Step"')}${N(`vars.${i}.decimals`, v.decimals, 'aria-label="Decimals" min="0" max="8"')}${I(`vars.${i}.unit`, v.unit, 'aria-label="Unit"')}${delBtn('del-var', i, 'Remove variable')}</div>`).join('');
    if (wordVars.length) h += `<p class="help m-0"><b>Word variables</b> pick one word from the list (separate words with |) for each version, like <code>{change}</code> → “larger” or “smaller”. “Match” keeps two lists in step (larger ↔ stiffer). In formulas and answer rules, a word variable counts as its position: 1 for the first word, 2 for the second.</p>`;
    if (numVars.length) h += `<p class="help m-0">Each version draws a value from min to max in steps of step, and no two versions get the same set of numbers when the range allows it. Renaming a variable updates it everywhere in this question.</p>`;
  } else h += `<p class="help m-0">No variables. Add one to give each version different numbers.</p>`;
  h += `${F('Constraint (optional): rerolls until this is true', I('constraint', q.constraint, 'class="inp mono" spellcheck="false" placeholder="e.g. m2 > m1 and v0*sind(theta) > 5"'))}</div></div>`;

  // type specific
  fold('vars', q.type !== 'numerical' && !q.vars.length && !miss.length && !String(q.constraint || '').trim(), at);
  at = h.length;
  if (q.type === 'numerical'){ h += labDataCardHTML(q); fold('lab', !(q.data && q.data.on), at); }
  if (q.type === 'numerical'){
    h += `<div class="card"><div class="card-h"><span>Answer parts</span><button class="btn sm" data-act="add-part">+ Part</button></div><div class="card-b grid gap-3">`;
    h += q.parts.map((p, i) => { const kd = p.kind === 'short' || p.kind === 'choice' ? p.kind : 'calc', pl = esc(p.label || String.fromCharCode(97 + i));
      return `<div class="grid gap-2 p-3 rounded-[10px] part-ed" style="background:#f7f8fb;border:1px solid var(--line)">
      <div class="grid grid-cols-[70px_minmax(0,1fr)_auto] gap-2 items-end">${F('Label', I(`parts.${i}.label`, p.label, 'class="inp mono"'))}${F('Prompt', I(`parts.${i}.prompt`, p.prompt, 'placeholder="e.g. What is the acceleration?"'))}<span class="flex pb-1 items-center gap-1"><span class="seg seg-xs" role="group" aria-label="Levels for part ${esc(p.label)}" title="Which class levels see this part">${COURSE_LEVELS.map(([k]) => `<button data-act="part-lvl" data-i="${i}" data-l="${k}" aria-pressed="${levelHas(p.levels, {key:k})}">${esc(((levelOf({courseLevel:k, levelSet:S.config.levelSet}) || {}).name || k).slice(0, 3))}</button>`).join('')}</span>${moveBtns('move-part', i, q.parts.length)}${delBtn('del-part', i, 'Remove part')}</span></div>
      <div class="flex flex-wrap gap-2 items-end">${F('Kind of answer', SEL(`parts.${i}.kind`, kd, PART_KINDS, `data-rerender aria-label="Kind of answer for part ${pl}"`))}${kd === 'short' ? F('Lines to write on', N(`parts.${i}.lines`, p.lines ?? 3, 'min="1" max="20" style="width:7em"')) : ''}${kd !== 'calc' ? F('Points', N(`parts.${i}.points`, p.points, 'min="0" placeholder="—" data-rerender style="width:7em"')) : ''}</div>
      ${kd === 'calc' ? `${F(`Answer formula (available later as <code>ans_${esc(p.label || String.fromCharCode(97 + i))}</code>)`, I(`parts.${i}.expr`, p.expr, 'class="inp mono" spellcheck="false" placeholder="e.g. v0*cosd(theta)"'))}
      <div class="grid gap-2 part-nums">${FG('Right within', `<span class="ig"><span class="ig-pm" aria-hidden="true">±</span>${N(`parts.${i}.tol`, p.tol, `min="0" aria-label="Tolerance for part ${pl}"`)}${SEL(`parts.${i}.tolType`, p.tolType || '%', [['%','%'],['abs','in units']], `aria-label="Tolerance as a percent or in the answer's units"`)}</span>`)}${FG('Round to', `<span class="ig">${N(`parts.${i}.decimals`, p.decimals, `min="0" max="8" aria-label="How many places for part ${pl}"`)}${SEL(`parts.${i}.roundMode`, p.roundMode || 'dec', [['dec','decimals'],['sig','sig figs']], `data-rerender aria-label="Decimals or sig figs"`)}</span>`)}${F('Units', I(`parts.${i}.units`, p.units))}${F('Points', N(`parts.${i}.points`, p.points, 'min="0" placeholder="—" data-rerender'))}</div>` : ''}
      ${kd === 'short' ? F('Model answer (shown in the key and rubric; can use {variables} and {=formulas})', T(`parts.${i}.model`, p.model, 2, `aria-label="Model answer for part ${pl}"`)) : ''}
      ${kd === 'choice' ? partChoicesHTML(p, i, pl) : ''}
    </div>`; }).join('');
    h += mistakesEditorHTML(q);
    h += `<p class="help m-0">Each part can be a calculation, a written answer (lines to write on, graded by hand) or a multiple choice. Give every part points to grade them separately; the question total becomes their sum. Formulas support + − × ÷ ^, <code>sind cosd tand</code> (degrees), <code>asind acosd atand</code>, <code>sin cos tan</code> (radians), <code>sqrt abs round(x,n) ln log exp min max</code>, constants <code>pi</code> and <code>e</code>, comparisons with <code>and or not</code>, and earlier answers like <code>ans_a</code>.</p></div></div>`;
  }
  if (q.type === 'multiple-choice' || q.type === 'multi-select'){
    h += `<div class="card"><div class="card-h"><span>Options${q.type === 'multi-select' ? ' (mark every correct one)' : ''}</span><button class="btn sm" data-act="add-opt">+ Option</button></div><div class="card-b grid gap-2">`;
    h += `<div class="rowgrid rowhead" style="grid-template-columns:minmax(0,1fr) 72px 60px 32px"><span>Option text</span><span>Correct</span><span>Pin</span><span></span></div>`;
    h += q.options.map((o, i) => `<div class="rowgrid" style="grid-template-columns:minmax(0,1fr) 72px 60px 32px">${I(`options.${i}.text`, o.text, `aria-label="Choice ${i + 1} text"`)}<label class="tog justify-center"><input type="checkbox" data-q="options.${i}.correct" data-kind="bool"${o.correct ? ' checked' : ''} aria-label="Correct"></label><label class="tog justify-center"><input type="checkbox" data-q="options.${i}.pin" data-kind="bool"${o.pin ? ' checked' : ''} aria-label="Keep in place"></label>${delBtn('del-opt', i, 'Remove option')}</div><div class="-mt-1 mb-1">${(q.vars || []).some(v => v.kind === 'word') ? I(`options.${i}.correctIf`, o.correctIf, 'class="inp mono" spellcheck="false" placeholder="Correct when… (optional rule using word variables, e.g. change == 1)" style="margin-bottom:4px"') : ''}${!o.correct && q.type === 'multiple-choice' ? I(`options.${i}.mk`, o.mk, `placeholder="Mistake this choice stands for (optional, shows in the key and item analysis)" aria-label="Mistake for option ${i + 1}" style="min-height:30px;padding:3px 9px;font-size:13px;margin-bottom:4px"`) : ''}${I(`options.${i}.why`, o.why, `placeholder="Why ${o.correct ? 'this is right' : 'a student might pick this, and why it is wrong'} (optional, shows in the rubric)" aria-label="Explanation for option ${i + 1}" style="min-height:30px;padding:3px 9px;font-size:13px"`)}</div>`).join('');
    h += `<div class="flex flex-wrap gap-x-5 items-end">${CHK('shuffle', q.shuffle !== false, 'Shuffle options in each version')}${CHK('explainChoice', q.explainChoice, q.type === 'multi-select' ? 'Add “Explain your choices” lines' : 'Add “Explain your choice” lines')}${F('Layout', SEL('cols', q.cols ?? 'auto', [['auto','Automatic'],['1','One column'],['2','Two columns']]))}${q.type === 'multiple-choice' ? F('Choices to show', SEL('choices', q.choices || '', [['','All of them'],['3','3'],['4','4'],['5','5']])) : ''}${q.type === 'multi-select' ? F('Scoring', SEL('scoring', q.scoring || 'partial', [['partial','Partial credit (right minus wrong)'],['all','All or nothing']])) : ''}</div><p class="help m-0">Pinned options (like “None of the above”) keep their position when shuffling. Options can use <code>{=expr}</code> for calculated distractors. Version M keeps the answer and two distractors.${q.type === 'multiple-choice' ? ' With fewer choices to show than you wrote, the extra wrong ones are spares: a version skips a choice that, with its numbers, matches the answer or another choice.' : ''}</p></div></div>`;
  }
  if (q.type === 'short-answer'){
    h += `<div class="card"><div class="card-h"><span>Short answer</span></div><div class="card-b grid gap-3">${F('Lines for the answer', N('lines', q.lines, 'min="1" max="30"'))}${F('Model answer (shown in the key and rubric; can use {variables})', T('modelAnswer', q.modelAnswer, 3))}<p class="help m-0">Short answers are graded by hand. In Grading, type the points earned or tick the rubric steps.</p></div></div>`;
  }
  if (q.type === 'label-diagram'){
    const pi = Math.min(S.ui.placeIdx || 0, q.labels.length - 1);
    const inst = instantiate(q, rngFor('sample', S.ui.roll || 1, q.id), S.config);
    let fig = inst.image ? imageHTML(Object.assign({}, inst, {labels:q.labels.map((l, i) => ({n:i + 1, x:+l.x || 0, y:+l.y || 0}))})).replace('class="lblwrap"', 'class="lblwrap placing" title="Click to place the selected label"') : '<p class="help m-0">Choose a live diagram, graph or image above first.</p>';
    h += `<div class="card"><div class="card-h"><span>Labels</span><button class="btn sm" data-act="add-label">+ Label</button></div><div class="card-b grid gap-2">
      <div class="rowgrid rowhead" style="grid-template-columns:44px minmax(0,1fr) 70px 70px 70px 32px"><span>#</span><span>Correct term</span><span>Across %</span><span>Down %</span><span></span><span></span></div>
      ${q.labels.map((l, i) => `<div class="rowgrid" style="grid-template-columns:44px minmax(0,1fr) 70px 70px 70px 32px"><span class="chip justify-center">${i + 1}</span>${I(`labels.${i}.term`, l.term, 'aria-label="Term"')}${N(`labels.${i}.x`, l.x, 'aria-label="Across percent" min="0" max="100" data-rerender')}${N(`labels.${i}.y`, l.y, 'aria-label="Down percent" min="0" max="100" data-rerender')}<button class="btn sm${i === pi ? ' primary' : ''}" data-act="place-label" data-i="${i}">${i === pi ? 'Placing' : 'Place'}</button>${delBtn('del-label', i, 'Remove label')}</div>`).join('')}
      ${CHK('labelBank', q.labelBank, 'Show the labels as a shuffled word bank')}
      <p class="help m-0">Pick a label, then click the diagram where its number should go.</p>
      <div class="paper mini" style="--pf:Georgia;--ps:1;--plh:1.4;--acc:${ACCENTS[S.config.preview.accent] || ACCENTS.cobalt}">${fig}</div></div></div>`;
  }
  if (q.type === 'true-false'){
    h += tfAnswerCardHTML(q);
  }
  if (q.type === 'ranking'){
    h += `<div class="card"><div class="card-h"><span>Items to rank</span><button class="btn sm" data-act="add-item">+ Item</button></div><div class="card-b grid gap-2">
      ${F('Directions', I('criterion', q.criterion, 'placeholder="Rank from greatest to least…"'))}
      ${F('Correct order comes from', SEL('order', q.order, [['desc','Value formulas, greatest first'],['asc','Value formulas, least first'],['listed','The order listed below']]))}
      <div class="rowgrid rowhead" style="grid-template-columns:minmax(0,1.5fr) minmax(0,1fr) 32px"><span>Item text</span><span>Value formula</span><span></span></div>
      ${q.items.map((it, i) => `<div class="rowgrid" style="grid-template-columns:minmax(0,1.5fr) minmax(0,1fr) 32px">${I(`items.${i}.text`, it.text, `aria-label="Item ${i + 1} text"`)}${I(`items.${i}.value`, it.value, `class="inp mono" placeholder="m1*v1" aria-label="Item ${i + 1} value"`)}${delBtn('del-item', i, 'Remove item')}</div>`).join('')}
      <p class="help m-0">With value formulas, the key is computed for each version and ties are shown with “=”. Items are shuffled and lettered on the exam.</p></div></div>`;
  }
  if (q.type === 'matching'){
    h += `<div class="card"><div class="card-h"><span>Pairs</span><button class="btn sm" data-act="add-pair">+ Pair</button></div><div class="card-b grid gap-2">
      <div class="grid grid-cols-2 gap-2">${F('Left column heading', I('leftTitle', q.leftTitle))}${F('Right column heading', I('rightTitle', q.rightTitle))}</div>
      ${q.pairs.map((p, i) => `<div class="rowgrid" style="grid-template-columns:minmax(0,1fr) minmax(0,1fr) 32px">${I(`pairs.${i}.left`, p.left, 'aria-label="Left"')}${I(`pairs.${i}.right`, p.right, 'aria-label="Right"')}${delBtn('del-pair', i, 'Remove pair')}</div>`).join('')}
      ${F('Extra choices that match nothing (one per line)', T('distractors', q.distractors, 2))}
      ${CHK('shuffleLeft', q.shuffleLeft, 'Also shuffle the left column')}</div></div>`;
  }
  if (q.type === 'fill-blank'){
    h += `<div class="card"><div class="card-h"><span>Blanks</span></div><div class="card-b grid gap-2">${CHK('wordBank', q.wordBank, 'Show a shuffled word bank under the question')}${F('Extra word-bank words (comma-separated distractors)', I('extraWords', q.extraWords, 'placeholder="mass, weight, inertia"'))}<p class="help m-0" id="blank-count">Blanks found: ${(String(q.stem).match(/\[\[[\s\S]+?\]\]/g) || []).length}. Version M always shows the word bank.</p></div></div>`;
  }

  // work boxes
  const bm = q.boxes.mode || 'default'; at = h.length;
  h += `<div class="card" id="ws-card"><div class="card-h"><span>Work space</span></div><div class="card-b grid gap-3">
    ${F('Work space for this question', SEL('boxes.mode', bm, [['default', q.type === 'numerical' ? 'Exam default (set in the generator’s Style tab)' : 'Exam default (none unless the Style tab adds space)']].concat(q.type === 'numerical' ? [['parts', 'A different work space for each part']] : [], [['custom','Custom boxes for this question'],['blank','Blank space (no boxes)'],['none','No boxes']]), 'data-rerender'))}
    ${bm === 'custom' ? boxEditorHTML('q', q.boxes.list, 'boxes.list') : ''}
    ${bm === 'blank' ? blankSizeHTML('boxes', q.boxes, SEL, N) + '<p class="help m-0">Plain space with no border. You can also drag its bottom edge on the test preview.</p>' : ''}
    ${bm === 'parts' && q.type === 'numerical' ? partSpacesHTML(q) : ''}
    ${CHK('fillPage', q.fillPage, 'Give this question the rest of the page (the next question starts on a new page)')}
  </div></div>`;
  fold('ws', bm === 'default' && !q.fillPage, at); at = h.length;
  h += boxKeyCardHTML(q);
  fold('bk', !Object.keys(q.boxKey || {}).some(k => Object.values(q.boxKey[k] || {}).some(e => e && (String(e.t || '').trim() || String(e.r || '').trim() || e.none))), at); at = h.length;

  // rubric + explanation
  h += `<div class="card"><div class="card-h"><span>Worked rubric steps</span><button class="btn sm" data-act="add-step">+ Step</button></div><div class="card-b grid gap-2">`;
  h += q.rubric.length ? q.rubric.map((s, i) => `<div class="rowgrid" style="grid-template-columns:minmax(0,1fr) 70px 32px">${I(`rubric.${i}.text`, s.text, 'aria-label="Step"')}${N(`rubric.${i}.pts`, s.pts, 'aria-label="Points" min="0"')}${delBtn('del-step', i, 'Remove step')}</div>`).join('')
    : `<p class="help m-0">No steps yet.${q.type === 'numerical' ? ' The rubric shows the givens, each formula with the numbers substituted, and the rounded and unrounded answers until you add steps.' : ''}</p>`;
  h += `<p class="help m-0">Steps can use <code>{var}</code>, <code>{ans_a}</code> and <code>{=expr}</code>, so they show the numbers for each version.</p>
    ${F('Teacher note or explanation (shown in the rubric)', T('explanation', q.explanation, 2))}</div></div>`;
  fold('rub', !q.rubric.length && !String(q.explanation || '').trim(), at); at = h.length;
  if (typeof mediaCardHTML === 'function'){ h += mediaCardHTML(q); let tp = []; try { tp = qTopics(q); } catch {} fold('media', !(q.videos || []).length && !tp.length, at); }
  if (folded.length) h += `<div class="ed-addrow"><span class="help">Add to this question:</span>${folded.map(k => `<button class="btn sm" data-act="ed-add" data-k="${k}">+ ${ED_OPT[k][0]}</button>`).join('')}</div>`;
  return h;
}
// The cards that fold away while empty: button text, and the card's heading (to scroll to it once added)
const ED_OPT = {pic:['Picture', 'Image or diagram'], vars:['Changing numbers', 'Randomized variables'], lab:['Lab data', 'Lab data and graph'], ws:['Work space', 'Work space'], bk:['Key in each box', 'Answer key in each box'], rub:['Rubric steps', 'Worked rubric steps'], media:['Video or concept note', 'Videos and concept notes']};
const ED_OPEN = new Set(); // question id + card, opened this session
// The answer key in each work box: what the key writes in it (empty: PhysGen fills it in) and what earns its points
const bkPlain = h => { const d = document.createElement('div'); d.innerHTML = String(h || '').replace(/<\/(div|p|li)>/g, '\n').replace(/<br\s*\/?>/g, '\n'); return d.textContent.replace(/\s*=\s*/g, ' = ').replace(/[ \t]+/g, ' ').replace(/\n\s*/g, '\n').trim(); };
function boxKeyInst(q){ const nq = normalizeQuestion(clone(q)); nq.id = q.id; const cfg = Object.assign({}, S.config, {boxKey:null}); delete cfg.boxKey; return instantiate(nq, rngFor('sample', S.ui.roll || 1, q.id), cfg); }
function boxKeyCardHTML(q){
  let inst; try { inst = boxKeyInst(q); } catch { return ''; }
  const slots = boxSlots(inst, S.config); if (!slots.length) return '';
  const seen = new Set(), rows = slots.filter(x => { const k = x.set + '.' + x.slot; if (seen.has(k)) return false; seen.add(k); return true; });
  const mine = Object.keys(((S.config.boxKey || {})[q.id]) || {}).length;
  return `<div class="card bk-card" id="bk-card"><div class="card-h"><span>Answer key in each box</span></div><div class="card-b grid gap-2">
    <p class="help m-0">The key and rubric look just like the test, with the answer written in each box. Leave a box empty and EZA Physics fills it in. Use <code>{var}</code> or <code>{=expr}</code> for each version’s numbers.</p>
    ${mine ? '<p class="warn-box m-0">The test you’re building has its own key text for some of these boxes. That text wins on that test.</p>' : ''}
    ${rows.map(x => { const e = ((q.boxKey || {})[x.set] || {})[x.slot] || {}, base = `boxKey.${x.set}.${x.slot}`;
      let auto = ''; try { const pis = x.rs === 'q' ? (inst.parts || []).map((p, i) => i) : [+x.rs.slice(1)]; auto = bkPlain(boxAutoHTML(inst, x.roles, inst.type === 'numerical' ? pis : [])); } catch {}
      const name = `${x.pre ? x.pre + ' ' : ''}${x.b.label || BOX_KINDS[x.b.kind] || 'Box'}`;
      return `<div class="bk-row"><b>${esc(name)}</b>${T(base + '.t', e.t || '', 2, `aria-label="Key for the ${esc(name)} box" placeholder="${esc(auto ? 'Auto: ' + auto.replace(/\n/g, ' · ') : 'Blank unless you type something')}"`)}
        <div class="grid sm:grid-cols-[1fr_auto] gap-2 items-center">${I(base + '.r', e.r || '', `aria-label="What earns the points in the ${esc(name)} box" placeholder="What earns the points (rubric, optional)"`)}${CHK(base + '.none', !!e.none, 'Blank on key')}</div></div>`; }).join('')}
  </div></div>`;
}
// Tests only, or everywhere (practice sets, homework, study guides, games and tests)
function useHTML(q){
  const t = qTest(q), twin = q.twinOf && S.bank.find(x => x.id === q.twinOf), twins = S.bank.filter(x => x.twinOf === q.id);
  return `<div class="use-box${t ? ' on' : ''}"><div class="fld"><span class="fld-l">Where students see it</span><div class="seg" role="group" aria-label="Where this question can be used"><button data-act="q-use" data-v="" aria-pressed="${!t}">Practice and tests</button><button data-act="q-use" data-v="test" aria-pressed="${t}">Tests only</button></div>
    <span class="help">${t ? 'Only the test generator (tests and retakes) uses it. Practice sets, homework, study guides, review games and student links leave it out, so students see it for the first time on a test.' : 'Any part of EZA Physics can use it: tests, practice sets, homework, study guides and review games.'}</span></div>
    ${t ? `<div class="use-twin"><button class="btn sm" data-act="q-twin" data-id="${esc(q.id)}" title="A practice copy students can use, with a new setup and numbers">Make a practice twin…</button>${twins.map(x => `<button class="linkbtn" data-act="sel-q" data-id="${esc(x.id)}">Twin: ${esc(x.title)}</button>`).join(' ')}</div>` : twin ? `<div class="use-twin help">Practice twin of <button class="linkbtn" data-act="sel-q" data-id="${esc(twin.id)}">${esc(twin.title)}</button></div>` : ''}</div>`;
}
// "Honors only": the teacher's own levels a question is limited to, "Not in your courses" when none of them, or nothing when it is on for all of them
const lvOnlyText = arr => { if (!Array.isArray(arr) || !arr.length) return ''; const on = COURSE_LEVELS.filter(([k]) => levelHas(arr, {key:k}));
  return !on.length ? 'Not in your courses' : on.length < COURSE_LEVELS.length ? esc(on.map(([k]) => (levelOf({courseLevel:k, levelSet:S.config.levelSet}) || {}).name).join(', ') + ' only') : ''; };
function lvlHintHTML(q){
  return `<details class="qfilters lvl-box"${(q.courseLevels || []).length || String(q.hint || '').trim() ? ' open' : ''}><summary><span>Class levels and hint</span><span class="qf-count">${lvOnlyText(q.courseLevels)}${String(q.hint || '').trim() ? lvOnlyText(q.courseLevels) ? ' · hint' : 'Hint' : ''}</span></summary><div class="grid gap-2 pt-2">
      <div class="fld"><span class="fld-l">Use this question for <button type="button" class="linkbtn" data-act="q-lvc" style="font-weight:400;margin-left:6px">Compare levels…</button></span><div class="seg" role="group" aria-label="Class levels for this question">${COURSE_LEVELS.map(([k]) => `<button data-act="q-lvl" data-l="${k}" aria-pressed="${levelHas(q.courseLevels, {key:k})}">${esc((levelOf({courseLevel:k, levelSet:S.config.levelSet}) || {}).name)}</button>`).join('')}</div><span class="help">All on means every level. “All levels” tests always include it.</span></div>
      ${F('Hint (shown to levels with hints turned on, like Regular homework)', T('hint', q.hint || '', 2), '')}
    </div></details>`;
}
/* ---------- Vary the numbers typed in a question ----------
   A teacher writes "A runner speeds up from 3 m/s to 7 m/s in 4 s." The line under the stem offers "3 m/s · 7 m/s · 4 s".
   One click turns each into a variable: a name from its unit (v, t, m, F, theta…), a range of about half to one and a half
   times the number in round steps, the decimals as typed, and the unit. Plain rules, nothing guessed from the meaning. */
const VARY_UNITS = [ // longest first so m/s² wins over m/s and m
  ['kg·m/s', 'p'], ['kg*m/s', 'p'], ['m/s²', 'a'], ['m/s^2', 'a'], ['m/s2', 'a'], ['km/h', 'v'], ['m/s', 'v'], ['rad/s', 'w'], ['N·m', 'tau'], ['N/m', 'k'], ['N/C', 'E'], ['kg/m³', 'rho'], ['g/cm³', 'rho'],
  ['m³', 'vol'], ['m²', 'A'], ['cm²', 'A'], ['°C', 'T'], ['kWh', 'E'], ['kJ', 'E'], ['kW', 'P'], ['kPa', 'P'], ['kHz', 'f'], ['kΩ', 'R'], ['mA', 'I'], ['µC', 'q'], ['μC', 'q'], ['nC', 'q'], ['mm', 'd'], ['cm', 'd'], ['km', 'd'],
  ['kg', 'm'], ['Hz', 'f'], ['Pa', 'P'], ['Ω', 'R'], ['°', 'theta'], ['K', 'T'], ['N', 'F'], ['J', 'E'], ['W', 'P'], ['V', 'V'], ['A', 'I'], ['C', 'q'], ['L', 'vol'], ['g', 'm'], ['m', 'd'], ['s', 't']];
const VARY_RX = (() => { const u = VARY_UNITS.map(x => x[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  // a number not inside {…} or a word, then a unit (not followed by more letters); or "= number" for a quantity with no unit (μ = 0.20)
  return new RegExp(`(^|[\\s(=≈~:,–-])(−|-)?(\\d+(?:\\.\\d+)?)(?:\\s?(${u})(?![A-Za-zΑ-ω]))?`, 'g'); })();
// The numbers in a stem that could vary: [{at, len, text, num, dec, unit, base}]
function varyFind(stem){
  const s = String(stem || ''), out = [], skip = [];
  s.replace(/\{[^{}]*\}|<[^>]*>/g, (m, i) => { skip.push([i, i + m.length]); return m; });
  let m; VARY_RX.lastIndex = 0;
  while ((m = VARY_RX.exec(s))){
    const at = m.index + m[1].length, txt = m[0].slice(m[1].length), unit = m[4] || '';
    if (skip.some(([a, b]) => at >= a && at < b)) continue;
    const eq = /=\s*$/.test(s.slice(Math.max(0, at - 3), at)) || /[=:]$/.test(m[1]);
    if (!unit && !eq) continue; // a bare number ("Cart 2", "part 1") stays as written
    const num = +m[3] * (m[2] ? -1 : 1); if (!num) continue;
    out.push({at, len:txt.length, text:txt.trim(), num, dec:(m[3].split('.')[1] || '').length, unit, base:unit ? VARY_UNITS.find(x => x[0] === unit)[1] : (/(μ|mu)\s*[_k s]*=\s*$/i.test(s.slice(Math.max(0, at - 8), at)) ? 'mu' : 'x')});
  }
  return out;
}
// A round range around a typed number: about ½× to 1½×, in steps that keep the number's own precision
function varyRange(n){
  const x = Math.abs(n.num), deg = n.unit === '°';
  let step = n.dec ? Math.pow(10, -n.dec) : x >= 100 ? Math.pow(10, Math.floor(Math.log10(x)) - 1) : 1;
  if (deg && !n.dec && x >= 10) step = 5;
  const r = v => Math.round(Math.round(v / step) * step * 1e6) / 1e6;
  let lo = Math.max(step, r(x * 0.5)), hi = r(x * 1.5);
  if (deg) hi = Math.min(hi, 85);
  if (hi <= lo) hi = r(lo + step * 4);
  return n.num < 0 ? {min:-hi, max:-lo, step} : {min:lo, max:hi, step};
}
// Turn the chosen numbers (indexes into varyFind) into variables in the stem
function varyApply(q, which){
  const found = varyFind(q.stem); if (!found.length) return [];
  const pick = which == null ? found.map((_, i) => i) : [which];
  const taken = new Set((q.vars || []).map(v => v.name).concat(usedNames(q)));
  const count = {}; found.forEach(f => { count[f.base] = (count[f.base] || 0) + 1; });
  const made = [];
  pick.map(i => found[i]).forEach(f => { // name: v, or v1, v2… when the same kind of number appears more than once
    let k = count[f.base] > 1 ? 1 : 0, name; do { name = k ? f.base + k : f.base; k++; } while (taken.has(name));
    taken.add(name); f.name = name;
    const g = varyRange(f); made.push(f);
    q.vars.push({name, min:g.min, max:g.max, step:g.step, decimals:f.dec, unit:f.unit});
  });
  let s = String(q.stem); // replace from the end so earlier positions stay right
  made.slice().sort((a, b) => b.at - a.at).forEach(f => { s = s.slice(0, f.at) + `{${f.name}}` + (f.unit ? (/\s/.test(f.text) ? ' ' : '') + f.unit : '') + s.slice(f.at + f.len); });
  q.stem = s; delete q.autoTitle; // the title keeps the numbers as typed
  return made;
}
function varyLineHTML(q){
  if (q.type !== 'numerical' && q.type !== 'true-false' && q.type !== 'multiple-choice' && q.type !== 'short-answer') return '<div id="vary-line" hidden></div>';
  const f = varyFind(q.stem);
  if (!f.length) return '<div id="vary-line" hidden></div>';
  return `<div id="vary-line" class="vary-line"><span class="help">Change these numbers in each version:</span>${f.map((n, i) => `<button class="btn sm" data-act="vary-one" data-i="${i}" title="Make ${esc(n.text)} a number that changes">${esc(n.text)}</button>`).join('')}${f.length > 1 ? `<button class="btn sm" data-act="vary-all">All ${f.length}</button>` : ''}</div>`;
}
function varyRefresh(){ const q = curQ(), el = $('#vary-line'); if (q && el) el.outerHTML = varyLineHTML(q); }
function varyDo(i){
  const q = curQ(); if (!q) return; const made = varyApply(q, i); if (!made.length) return;
  afterBankChange(true);
  toast(made.length === 1 ? `${made[0].text} now changes in each version (${fmtNum(varyRange(made[0]).min)} to ${fmtNum(varyRange(made[0]).max)} ${made[0].unit}).` : `${made.length} numbers now change in each version. Their ranges are under Randomized variables.`, 'success');
  const st = $('#editor [data-q="stem"]'); if (st) st.focus();
}
/* ---------- Answer units from the formula ----------
   With v in m/s and t in s, the formula (v2 - v1)/t gives m/s². Each variable's unit is a list of powers of m, kg, s, A, K.
   The formula is worked out once, then again with every variable scaled by 2 to the power of its unit's exponent for one base
   unit; how much the answer grows gives the answer's exponent. Plain unit algebra; only SI units, so km/h or g give nothing. */
const UNIT_DIM = {'m':[1,0,0,0,0], 's':[0,0,1,0,0], 'kg':[0,1,0,0,0], 'm/s':[1,0,-1,0,0], 'm/s²':[1,0,-2,0,0], 'm/s^2':[1,0,-2,0,0], 'm/s2':[1,0,-2,0,0], 'N':[1,1,-2,0,0], 'J':[2,1,-2,0,0], 'W':[2,1,-3,0,0], 'Pa':[-1,1,-2,0,0],
  'Hz':[0,0,-1,0,0], 'N/m':[0,1,-2,0,0], 'kg·m/s':[1,1,-1,0,0], 'kg*m/s':[1,1,-1,0,0], 'N·s':[1,1,-1,0,0], 'm²':[2,0,0,0,0], 'm³':[3,0,0,0,0], 'kg/m³':[-3,1,0,0,0], 'A':[0,0,0,1,0], 'C':[0,0,1,1,0], 'V':[2,1,-3,-1,0], 'Ω':[2,1,-3,-2,0], 'K':[0,0,0,0,1],
  '°':[0,0,0,0,0], 'rad':[0,0,0,0,0], 'rad/s':[0,0,-1,0,0], '':[0,0,0,0,0]};
const UNIT_NAMES = ['m/s²', 'm/s', 'N', 'J', 'W', 'Pa', 'kg·m/s', 'N/m', 'Hz', 'm', 's', 'kg', 'V', 'A', 'Ω', 'C', 'm²', 'm³', 'kg/m³', 'K'];
function formulaUnit(q, expr){
  if (!String(expr || '').trim()) return '';
  let ids; try { ids = Expr.identifiers(expr); } catch { return ''; }
  const vs = {}; for (const v of q.vars || []) if (v && v.name) vs[v.name] = v;
  const usesG = /(^|[^A-Za-z0-9_])g([^A-Za-z0-9_(]|$)/.test(expr) && !vs.g;
  if (!ids.length || ids.some(n => !vs[n] || vs[n].kind === 'word' || !(String(vs[n].unit || '').trim() in UNIT_DIM))) return '';
  const base = sc => { try { const r = Expr.evaluate(expr, sc); return isFinite(r) && r ? r : NaN; } catch { return NaN; } };
  const scope = f => { const sc = {}; ids.forEach(n => { const v = vs[n], mid = ((+v.min || 0) + (+v.max || 0)) / 2 || +v.min || 1; sc[n] = mid * Math.pow(2, f(UNIT_DIM[String(v.unit).trim()])); }); if (usesG) sc.__g = 9.8 * Math.pow(2, f([1,0,-2,0,0])); return sc; };
  const r0 = base(scope(() => 0)); if (!isFinite(r0)) return '';
  const dim = [];
  for (let d = 0; d < 5; d++){ const r = base(scope(u => u[d])); if (!isFinite(r)) return ''; const e = Math.log2(Math.abs(r / r0)); if (Math.abs(e - Math.round(e)) > 1e-6) return ''; dim.push(Math.round(e)); }
  if (dim.every(x => !x)) return '';
  return UNIT_NAMES.find(n => UNIT_DIM[n].every((x, i) => x === dim[i])) || '';
}
// Fill an empty units box (or one filled this way before) as the formula is typed
function partUnitSync(q, i){
  const p = (q.parts || [])[i]; if (!p || p.kind) return;
  if (String(p.units || '').trim() && !p.unitsAuto) return;
  const u = formulaUnit(q, p.expr); if (u === (p.units || '')) return;
  p.units = u; if (u) p.unitsAuto = true; else delete p.unitsAuto;
  const el = $(`#editor [data-q="parts.${i}.units"]`); if (el && el !== document.activeElement) el.value = u;
}
// Grey example text in an empty stem, by type
function stemPH(type){
  return {numerical:'e.g. A runner speeds up from 3 m/s to 7 m/s in 4 s.', 'multiple-choice':'e.g. Which force keeps a car moving in a circle?', 'multi-select':'e.g. Which of these are vector quantities? Choose all that apply.', 'true-false':'e.g. A heavier object always falls faster.', 'fill-blank':'e.g. The unit of force is the [[newton]].', 'short-answer':'e.g. Explain why a passenger lurches forward when a bus stops.', ranking:'e.g. Rank the carts by momentum.', matching:'e.g. Match each quantity with its unit.', 'label-diagram':'e.g. Label the forces on the block.'}[type] || '';
}
function stemHelpHTML(q){
  return `<p class="help m-0">Use <code>{v}</code> for a variable, <code>{=v*2}</code> for a calculated value, <code>{=v/3:2}</code> to round to 2 decimals, and <code>{ans_a}</code> for a part’s answer. <code>&lt;b&gt;</code>, <code>&lt;i&gt;</code>, <code>&lt;sub&gt;</code> and <code>&lt;sup&gt;</code> work too: select text and use the buttons that pop up above the box.${q.type === 'fill-blank' ? ' Wrap each answer in <code>[[double brackets]]</code>; it becomes a numbered blank.' : ''}</p>`;
}
// The first card of the editor on the test preview: the question text first, then points, type and the rest
/* Standards and textbook chapter sit in a "More details" fold. The summary line shows what's in it; a teacher who opens it keeps it open (S.ui.edMore). */
function edMoreHTML(q, body){
  const sum = [String(q.standards || '').split(/[,;]\s*/).filter(Boolean).join(', '), q.chapters || ''].filter(Boolean).map(esc).join(' · ');
  return `<details class="ed-more"${S.ui.edMore ? ' open' : ''}><summary><b>More details</b><span class="help">${sum || 'Standards and textbook chapter'}</span></summary>${body}</details>`;
}
document.addEventListener('toggle', e => { const d = e.target; if (d && d.classList && d.classList.contains('ed-more') && !!S.ui.edMore !== d.open){ S.ui.edMore = d.open; saveSoon(); } }, true);
function basicsInlineHTML(q, topics, partPts){
  const rows = Math.min(8, Math.max(3, Math.ceil(String(q.stem || '').length / 75)));
  return `<div class="card"><div class="card-h"><span>Edit question</span></div><div class="card-b grid gap-3">
    ${F(q.type === 'fill-blank' ? 'Text with blanks' : q.type === 'true-false' ? 'Statement' : 'Question', T('stem', q.stem, rows, `placeholder="${esc(stemPH(q.type))}"`))}
    <div class="grid grid-cols-3 gap-2">
      ${F('Points', partPts ? `<input class="inp" value="${fmtNum(questionPoints(q))}" disabled title="The total of the parts. Change points on each part.">` : N('points', q.points, 'min="0"'))}
      ${F('Type', SEL('type', q.type, TYPES.map(t => [t, TYPE_LABEL[t]]), 'data-rerender'))}
      ${F('Heat level', SEL('level', q.level, [['','Not set'],['mild','Mild'],['medium','Medium'],['spicy','Spicy']]))}
    </div>
    <div class="grid grid-cols-2 gap-2">${F('Title (for your bank and the key)', I('title', q.title))}${F('Unit', I('topic', q.topic, 'list="topic-list"'))}</div>
    <div class="grid grid-cols-[1.4fr_1fr] gap-2">${F('PA STEELS standards', I('standards', q.standards, 'placeholder="e.g. 3.2.9-12.I, 3.2.9-12.J"'))}${F('Textbook chapter', I('chapters', q.chapters || '', 'placeholder="e.g. Holt Ch. 6"'))}</div>
    ${topicFieldHTML(q)}
    <div id="std-chips" class="grid gap-1 -mt-1">${stdChipsHTML(q)}</div>${apUnitLine(q)}<datalist id="topic-list">${topics.map(t => `<option value="${esc(t)}">`).join('')}</datalist>
    ${heatNoteHTML(q)}
    ${varyLineHTML(q)}
    ${useHTML(q)}
    ${lvlHintHTML(q)}
    ${stemHelpHTML(q)}
  </div></div>`;
}
/* Jump bar at the top of the editor: one chip per card, plus previous / next question */
const JUMP_SHORT = {'Edit question':'Basics', 'Image or diagram':'Picture', 'Randomized variables':'Variables', 'Answer parts':'Parts', 'Worked rubric steps':'Rubric', 'Work space':'Work space', 'Items to rank':'Items', 'Lab data and graph':'Lab data', 'Answer key in each box':'Key', 'Videos and concept notes':'Videos', 'Short answer':'Answer'};
function addEditorJump(ed){
  const cards = $$(':scope > .card', ed); if (cards.length < 2) return;
  const chips = cards.map((c, i) => { const hd = $('.card-h > span', c); let t = hd ? hd.textContent.trim() : 'Section'; t = JUMP_SHORT[t] || t.replace(/\s*\(.*$/, ''); c.id = c.id || `ed-card-${i}`; return `<button type="button" data-jump="${c.id}">${esc(t)}</button>`; }).join('');
  ed.insertAdjacentHTML('afterbegin', `<nav class="ed-jump" aria-label="Jump to a part of this question">${chips}<span class="ej-nav"><button type="button" data-act="q-step" data-d="-1" title="Previous question (Alt+↑)" aria-label="Previous question">↑</button><button type="button" data-act="q-step" data-d="1" title="Next question (Alt+↓)" aria-label="Next question">↓</button></span></nav>`);
  $$('[data-jump]', ed).forEach(b => b.onclick = () => { const c = document.getElementById(b.dataset.jump); if (!c) return; const pane = ed.closest('.pane') && getComputedStyle(ed).overflowY !== 'visible' ? ed : ed.closest('.scroll-y'); const top = c.getBoundingClientRect().top - pane.getBoundingClientRect().top + pane.scrollTop - 50; pane.scrollTo({top, behavior:'smooth'}); const f = $('input, textarea, select', c); if (f) setTimeout(() => f.focus({preventScroll:true}), 350); });
}
function visibleQs(){ return $$('#q-list .qitem').map(b => b.dataset.id); }
function stepQ(d){ const ids = visibleQs().length ? visibleQs() : filteredBank().map(q => q.id); if (!ids.length) return; let i = ids.indexOf(S.ui.selId); i = i < 0 ? 0 : Math.max(0, Math.min(ids.length - 1, i + d)); if (ids[i] === S.ui.selId) return; selectQ(ids[i]); }
function selectQ(id, focusList){ S.ui.selId = id; S.ui.qScrollSel = true; const q = curQ(); let opened = false; if (q){ const g = S.ui.qgroup || 'topic', ck = g + ':' + qGroupKey(q, g); if (g !== 'none' && S.ui.qcol && S.ui.qcol[ck]){ delete S.ui.qcol[ck]; opened = true; } }
  // when the question is already showing, only the highlight moves: no redraw of the whole list (faster, and nothing shifts)
  const box = $('#q-list'), rows = box ? $$(`.qitem[data-id="${CSS.escape(id)}"]`, box) : [];
  if (!opened && rows.length && rows.every(x => !x.closest('[hidden]'))){
    $$('.qitem[aria-current="true"]', box).forEach(x => { x.setAttribute('aria-current', 'false'); x.tabIndex = -1; });
    rows.forEach(x => { x.setAttribute('aria-current', 'true'); x.tabIndex = 0; });
    S.ui.qScrollSel = false; rows[0].scrollIntoView({block:'nearest'});
  } else renderSidebar();
  renderEditor(); saveSoon(); if (focusList){ const b = $(`#q-list .qitem[data-id="${CSS.escape(id)}"]`); if (b) b.focus(); } }
// When every problem on the sample is only something not written yet (no formula, no choices), say what's left in plain grey, not as an error
function smpTodo(errs){
  if (!errs.length) return '';
  const parts = [], rest = [];
  for (const e of errs){ const m = /^Part (\S+): Empty expression$/.exec(e); if (m) parts.push(m[1]); else if (/^(No option is marked correct|Add at least (two|one) (options|items to rank|pairs|label|answer part)|No blanks found)/.test(e)) rest.push(e.replace(/\.$/, '').replace(/^No option is marked correct/, 'mark the correct option').replace(/^Add/, 'add')); else return ''; }
  if (parts.length) rest.unshift(`write the answer formula for part${parts.length > 1 ? 's' : ''} ${parts.join(', ')}`);
  return rest.join('; ') + '.';
}
function renderSample(){
  const q = curQ(), box = $('#sample');
  $$('[data-act=sample-view]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === (S.ui.sampleView || 'student')));
  if (!q){ box.innerHTML = ''; return; }
  const inst = instantiate(q, rngFor('sample', S.ui.roll || 1, q.id), S.config);
  inst.num = 1;
  let h = '';
  // A part with no formula yet is a step still to do on a new question, not a mistake
  const todo = smpTodo(inst.errors);
  if (todo) h += `<p class="help m-0 smp-todo">Still to do: ${esc(todo)}</p>`;
  else if (inst.errors.length) h += `<div class="err-box"><b>Fix before generating:</b><ul class="m-0 pl-5">${inst.errors.map(e => `<li>${esc(e)}</li>`).join('')}</ul></div>`;
  else h += `<div class="ok-line flex items-center gap-2 flex-wrap"><span><span aria-hidden="true">✓</span> Formulas check out for this roll</span>${(q.vars || []).some(v => v && v.name) ? `<button class="btn sm ml-auto" data-act="range-test" title="Try every variable at its smallest and largest value">Test the ranges</button>` : ''}</div>`;
  if (inst.warnings.length) h += `<div class="warn-box"><ul class="m-0 pl-5">${inst.warnings.map(e => `<li>${esc(e)}</li>`).join('')}</ul></div>`;
  if (inst.vars.length) h += `<div class="flex flex-wrap gap-1">${inst.vars.map(v => `<span class="chip mono">${esc(v.name)} = ${v.word !== undefined ? `“${esc(v.word)}”` : fmtNum(v.value, v.d)}${v.unit ? (v.unit === '°' ? '' : ' ') + esc(v.unit) : ''}</span>`).join('')}</div>`;
  const cfg = Object.assign({}, S.config, {vis:{qPoints:true, totalPoints:true, version:true}});
  const style = `--pf:${FONTS[S.config.preview.font] || FONTS['Crimson Pro']};--ps:1;--plh:1.45;--sf:1;--acc:${ACCENTS[S.config.preview.accent] || ACCENTS.cobalt}`;
  if (S.ui.sampleView === 'steps'){ let sw = ''; try { sw = pgWorkedHTML(inst, q.topic, {print:true}); } catch {} h += `<div class="paper mini" style="${style}">${questionHTML(inst, cfg, 'exam')}</div><div class="sx-lab mt-2">Step-by-step solution (what students see in practice)</div><div class="paper mini sx-sol" style="${style}">${sw || `<p>${keyAnswer(inst)}</p>`}</div>`; }
  else if ((S.ui.sampleView || 'student') === 'student') h += `<div class="paper mini" style="${style}">${questionHTML(inst, cfg, 'exam')}</div>`;
  else if (S.config.keyStyle !== 'table') h += `<div class="paper mini fkey" style="${style}">${questionHTML(inst, cfg, 'rubric-fill').replace(/<\/div><\/div>$/, rubricBlock(inst, {fill:true, cfg}) + '</div></div>')}</div>`;
  else h += `<div class="paper mini" style="${style}">${questionHTML(inst, cfg, 'rubric').replace(/<\/div><\/div>$/, rubricBlock(inst) + '</div></div>')}</div>`;
  if (S.ui.sampleView !== 'steps') h += `<p class="help m-0">Answer key: ${keyAnswer(inst)}</p>`;
  box.innerHTML = h;
}
function renderBank(){ if (ED.q){ ED.hit = 1; return; } renderFilters(); renderSidebar(); renderEditor(); }

/* ---------- Workspace 2: generator ---------- */
const CFG_TABS = [['questions','Questions'],['setup','Setup'],['sections','Sections'],['layout','Style'],['ref','Ref sheet'],['presets','Presets']];
// The two choices that change every page: how many versions, and the value of g on keys and the reference sheet
function setupTopHTML(c){
  const gv = c.g === 'asis' ? 'asis' : String(gOf(c));
  const nvc = verCount(c), perOwn = c.period && (c.perVer || {})[c.period];
  return `<div class="setup-top"><div class="fld"><span class="fld-l">${c.period ? `Versions for ${esc(c.period)}${perOwn ? '' : ' (same as the test)'}` : 'Versions'}</span><div class="seg" role="group" aria-label="Number of versions">${[1,2,3,4,5,6].map(n => `<button data-act="set-versions" data-n="${n}" aria-pressed="${nvc === n}" title="${n === 1 ? 'One version' : n + ' versions, each with its own numbers and order'}">${n === 1 ? 'A' : 'A–' + LETTERS[n-1]}</button>`).join('')}</div></div>
    <div class="fld"><span class="fld-l">g on keys and the reference sheet</span><div class="seg" role="group" aria-label="Value of g">${G_CHOICES.map(([v, l, d]) => `<button data-act="set-g" data-v="${v}" aria-pressed="${gv === v}" title="${esc(d)}">${l}</button>`).join('')}${c.g === 'asis' ? '<button data-act="set-g" data-v="asis" aria-pressed="true" title="This test was given before g was a setting, so each question keeps the g it was written with. Pick a value to make them all match.">As given</button>' : ''}</div></div></div>
    <p class="help m-0 -mt-1">${c.g === 'asis' ? 'Saved before g was a setting, so it reprints exactly as given. Pick a value to make every answer use the same g.' : `Every answer and the reference sheet use g = ${gStr(gOf(c))} m/s².`}</p>`;
}
function renderCfg(){
  if (S.ui.simple && S.ui.tab === 'ref') S.ui.tab = 'setup';
  if (!S.meta.pkTab){ S.meta.pkTab = 1; S.ui.tab = 'questions'; }
  const tab = S.ui.tab || 'questions', c = S.config;
  // Sections gets a tab once the test has sections (until then "+ Add sections" under the questions opens it); presets live at the end of Setup
  const tabs = CFG_TABS.filter(([k]) => k === tab || (k === 'sections' ? (c.sections || []).length : k !== 'presets'));
  $('#cfg-tabs').innerHTML = tabs.map(([k, l]) => `<button role="tab" aria-selected="${k === tab}" data-act="cfg-tab" data-tab="${k}"${k === 'ref' ? ' class="adv"' : ''}>${l}</button>`).join('');
  let h = '';
  if (tab === 'questions') h = pickerHTML();
  if (tab === 'setup'){
    const sel = new Set(c.selected); const chosen = S.bank.filter(q => sel.has(q.id));
    const byTopic = {}; S.bank.forEach(q => (byTopic[q.topic || 'No topic'] = byTopic[q.topic || 'No topic'] || []).push(q));
    const secOpts = `<option value="">Auto</option>` + c.sections.map((s, i) => `<option value="${esc(s.id)}">${esc(s.title || 'Section ' + (i + 1))}</option>`).join('');
    h += `${setupTopHTML(c)}
      ${docSetupHTML(c)}
      ${F(docName(c) + ' title (printed on the test)', CI('title', c.title))}
      ${F('Course or class', CI('course', c.course, `placeholder="${esc(classLine(Object.assign({}, c, {course:''})))}" title="Leave it empty to print the course from Courses I teach"`))}
      ${F('Directions for students', CT('directions', c.directions, 2))}
      <details class="setup-more"${c.subtitle || c.date || c.saveName ? ' open' : ''}><summary class="linkbtn">More options: subtitle, date, library name</summary><div class="grid gap-3 mt-2">
      ${F('Subtitle (optional)', CI('subtitle', c.subtitle, 'placeholder="e.g. Chapters 2–5"'))}
      ${F('Date (optional)', CI('date', c.date, 'placeholder="e.g. Dec 4"'))}
      ${F('Name in your library (never printed)', CI('saveName', c.saveName || '', `placeholder="${esc(libAutoName(c))}" title="Only you see this name, in your library and grade book."`))}</div></details>
      <p class="help -mt-2 m-0">You can also click the title, subtitle, directions and section headings on the exam preview to edit them there.</p>
      <div class="card"><div class="card-h py-2"><span>Modified versions (IEP / 504)</span><button class="btn sm" data-act="mod-add">+ Modified version</button></div><div class="card-b grid gap-3">
        ${(c.mods || []).length ? c.mods.map((m, i) => `<div class="boxrow"><div class="grid grid-cols-[70px_minmax(0,1fr)_auto_auto] gap-2 items-end">${F('Letter', CI(`mods.${i}.code`, m.code, 'class="inp mono" maxlength="4"'))}${F('Name (shown on keys)', CI(`mods.${i}.name`, m.name))}<label class="tog pb-1"><input type="checkbox" data-c="mods.${i}.on" data-kind="bool"${m.on !== false ? ' checked' : ''}>On</label>${delBtn('mod-del', i, 'Delete modified version')}</div>
          <div class="grid sm:grid-cols-2 gap-x-3">${Object.keys(MOD_FLAGS).map(k => CCHK(`mods.${i}.${k}`, m[k], MOD_FLAGS[k])).join('')}</div></div>`).join('')
          : '<p class="help m-0">None. Add one to make a version with exactly the accommodations a student needs. Each gets its own numbers, key and rubric.</p>'}
        ${(c.mods || []).length ? `<p class="help m-0">Letters A–F are taken by the regular versions; use M, M2, L and so on.</p>` : ''}
      </div></div>
      <details class="card" id="levels-card"${c.courseLevel || S.ui.lvlOpen ? ' open' : ''}><summary class="card-h py-2 lvl-sum"><span>Class levels (${esc(lvlWords('and'))})</span><span class="help">${c.courseLevel ? esc((levelOf(c) || {}).name) + ' selected' : 'What each level gets'}</span></summary><div class="card-b grid gap-3">
        <p class="help m-0">Choose a level with the <b>All levels</b> menu above the preview. Each level gets its own numbers, key and grades, and is saved to the library separately.</p><div class="flex flex-wrap gap-2"><button class="btn sm" data-act="lvc-doc">Compare levels</button><button class="btn sm" data-act="courses">Courses I teach…</button></div>
        ${(() => { const Ls = COURSE_LEVELS.map(([k]) => [k, levelFill(k, (c.levelSet || {})[k])]);
          return `<table class="lvl-tab"><thead><tr><th scope="col"><span class="sr-only">Setting</span></th>${Ls.map(([k, L]) => `<th scope="col"${c.courseLevel === k ? ' class="on"' : ''}>${CI(`levelSet.${k}.name`, L.name, `aria-label="Name of the ${esc(k)} level"`)}</th>`).join('')}</tr></thead><tbody>${Object.keys(LEVEL_FLAGS).map(f => `<tr><th scope="row">${LEVEL_FLAGS[f]}</th>${Ls.map(([k, L]) => `<td${c.courseLevel === k ? ' class="on"' : ''}><input type="checkbox" data-c="levelSet.${k}.${f}" data-kind="bool"${L[f] ? ' checked' : ''} aria-label="${esc(L.name)}: ${esc(LEVEL_FLAGS[f])}"></td>`).join('')}</tr>`).join('')}<tr class="lvl-heat"><th scope="row">Version of each problem</th>${Ls.map(([k, L]) => `<td${c.courseLevel === k ? ' class="on"' : ''}>${CSEL(`levelSet.${k}.heat`, L.heat || '', [['', 'As chosen'], ['mild', 'Mild'], ['medium', 'Medium'], ['spicy', 'Spicy']], `aria-label="${esc(L.name)}: version of each problem"`)}</td>`).join('')}</tr></tbody></table><p class="help m-0">When a problem has mild, medium and spicy versions, each level prints the one closest to its choice here, so every class gets the same problems. Make versions in the question editor, or from a question’s ⋯ More menu on the preview.</p>`; })()}
      </div></details>
      <div class="grid grid-cols-[1fr_auto] gap-3 items-end adv">${F('Point-total target (blank = off)', CN('target', c.target, 'min="0" placeholder="e.g. 50"'))}<span class="help pb-2">${+c.target > 0 ? 'Section draw counts are ignored' : ''}</span></div>
      <p class="help -mt-2 m-0 adv">With a target, each version gets a seeded set of the selected questions that adds to exactly that many points.</p>
      <div class="fld"><span class="fld-l">Seed (same seed, same exams)</span><div class="flex gap-2">${CI('seed', c.seed, 'class="inp mono" aria-label="Seed"')}<button class="btn" data-act="roll-seed">Roll</button></div></div>
      ${CCHK('samePick', c.samePick !== false, 'Every version gets the same questions (only numbers and order change)')}
      ${CCHK('shuffleOptions', c.shuffleOptions !== false, 'Shuffle multiple-choice options')}
      ${CCHK('skipReplace', !!c.skipReplace, 'Leave out questions the data says to replace')}${S.bank.some(q => q.retired) ? `<p class="help m-0 -mt-1">${S.bank.filter(q => q.retired).length} retired question${S.bank.filter(q => q.retired).length === 1 ? ' is' : 's are'} always left out.</p>` : ''}
      <div class="card"><div class="card-h py-2"><span>Test library</span><span class="flex gap-1"><button class="btn sm primary" data-act="hist-record">${S.history.some(h => h.id === S.ui.libId) ? 'Update in library' : 'Save to library'}</button><button class="btn sm" data-act="ws" data-ws="lib">Open library</button></span></div><div class="card-b grid gap-2">
        ${CCHK('avoidUsed', c.avoidUsed, 'Leave out questions used on recorded tests')}
        ${S.history.length ? '' : '<p class="help m-0">Nothing saved yet. Save a test to keep it exactly as printed, with its versions, keys and grades, and the bank will show which questions students have seen.</p>'}
      </div></div>
      <div class="card"><div class="card-h py-2"><span>Questions</span><button class="btn sm primary" data-act="cfg-tab" data-tab="questions">Choose questions</button></div><div class="card-b grid gap-1">
      <p class="help m-0">${chosen.length} of ${S.bank.length} problems picked · ${fmtNum(chosen.reduce((a, q) => a + questionPoints(q), 0))} pts before section draws. Open <b>Questions</b> to preview problems, drag them onto the test and put them in order.</p>
      ${(() => { const sds = [...new Set(S.gen.flatMap(v => v.sections.flatMap(x => x.items.flatMap(it => splitStd(it.standards).map(stdCanon)))))].sort(); return sds.length ? `<p class="help m-0">Standards on this exam: ${sds.map(c => `<span class="mono" title="${esc(stdTip(c))}">${esc(c)}</span>`).join(', ')}</p>` : ''; })()}
      </div></div>`;
  }
  if (tab === 'sections'){
    const v = curVer();
    const counts = {}; if (v) v.sections.forEach(s => counts[s.sec.id] = s.items.length);
    if (!c.sections.length){
      h += `<div class="card"><div class="card-b grid gap-3"><div><b>This test is one list of questions</b><p class="help m-0 mt-1">Add sections to split it into parts, each with its own title, instructions, point value and work space. You can drag questions between sections in the Questions tab.</p></div>
        <div class="flex gap-2 flex-wrap"><button class="btn primary" data-act="sec-by-type">Add sections by kind of question</button><button class="btn" data-act="sec-add">+ Add one section</button></div>
        <p class="help m-0">“By kind of question” makes three parts: multiple choice and true/false, then matching, ranking and fill-in, then problems to solve.</p></div></div>`;
    } else {
    h += `<p class="help m-0">Questions go into the first section whose types and topics match, unless you drag them into another section in the Questions tab. Order sections with the arrows.</p>${c.keepOrder ? '<div class="note-box">“Keep my order” is on in the Questions tab, so no section mixes its order.</div>' : ''}`;
    h += c.sections.map((s, i) => `<div class="card"><div class="card-h py-2"><span class="flex items-center gap-2">Section ${i + 1}<span class="chip">${counts[s.id] || 0} on exam</span></span><span class="flex gap-1"><button class="btn icon ghost" data-act="sec-up" data-i="${i}" aria-label="Move up"${i === 0 ? ' disabled' : ''}>↑</button><button class="btn icon ghost" data-act="sec-down" data-i="${i}" aria-label="Move down"${i === c.sections.length - 1 ? ' disabled' : ''}>↓</button><button class="btn icon ghost" data-act="sec-del" data-i="${i}" aria-label="Delete section">✕</button></span></div><div class="card-b grid gap-3">
      ${F('Title', CI(`sections.${i}.title`, s.title))}
      ${F('Instructions', CI(`sections.${i}.instructions`, s.instructions))}
      <div class="fld"><span class="fld-l">Question types (none selected = any)</span><div class="flex flex-wrap gap-1">${TYPES.map(t => `<button class="btn sm" data-act="sec-type" data-i="${i}" data-t="${t}" aria-pressed="${(s.types || []).includes(t)}" style="${(s.types || []).includes(t) ? 'background:var(--soft);border-color:#9fb6f5;color:var(--brand)' : ''}">${TYPE_LABEL[t]}</button>`).join('')}</div></div>
      ${F('Topics (comma-separated, blank = any)', CI(`sections.${i}.topics`, s.topics, 'placeholder="Kinematics, Momentum"'))}
      <div class="fld"><span class="fld-l">Standards (blank = any)</span><div class="flex gap-2">${CI(`sections.${i}.standards`, s.standards, 'placeholder="3.2.9-12.I" class="inp mono flex-1"')}<button class="btn sm" data-act="std-sec" data-i="${i}">Browse…</button></div></div>
      <div class="grid grid-cols-2 gap-3">${F('Draw this many (0 = all)', CN(`sections.${i}.count`, s.count, 'min="0"'))}${F('Points each (blank = own)', CN(`sections.${i}.pts`, s.pts, 'min="0"'))}</div>
      <div class="fld"><span class="fld-l">Or draw by heat level (overrides the count above). Student ratings count once enough are in.</span><div class="grid grid-cols-3 gap-2">${LEVELS.map(l => `<label class="fld"><span class="lvl lvl-${l} self-start">${LEVEL_ICON[l]} ${LEVEL_LABEL[l]}</span>${CN(`sections.${i}.levels.${l}`, (s.levels || {})[l] || 0, 'min="0"')}</label>`).join('')}</div></div>
      <div class="grid grid-cols-3 gap-2">${F('Spacing', CSEL(`sections.${i}.spacing`, s.spacing || '', [['','Exam default'],['compact','Compact'],['normal','Normal'],['spacious','Spacious']]))}${F('Columns', CSEL(`sections.${i}.cols`, s.cols || 1, [[1,'One'],[2,'Two']]))}${F('Work space', CSEL(`sections.${i}.boxes`, s.boxes || '', [['','Exam default']].concat(Object.keys(BOX_PRESETS).map(k => [k, BOX_PRESETS[k].name]), [['blank', 'Blank space (no boxes)']])))}</div>
      ${s.boxes === 'blank' ? (sw => `${blankSizeHTML(`sections.${i}.ws`, sw, CSEL, CN)}${CCHK(`sections.${i}.ws.all`, sw.all, 'Also under every other question type in this section')}`)(Object.assign({size:'2'}, c.wspace, isObj(s.ws) ? s.ws : {})) : ''}
      <div class="flex flex-wrap gap-x-4">${CCHK(`sections.${i}.shuffle`, s.shuffle && !c.keepOrder, 'Shuffle order per version', c.keepOrder ? 'disabled title="Keep my order is on in the Questions tab"' : '')}${CCHK(`sections.${i}.newPage`, s.newPage, 'Start on a new page')}</div>
    </div></div>`).join('');
    h += `<div class="flex gap-2 flex-wrap"><button class="btn" data-act="sec-add">+ Add section</button><button class="btn ghost" data-act="sec-clear">Remove all sections</button></div>${CCHK('includeUnmatched', c.includeUnmatched !== false, 'Put questions that match no section in “Additional questions” at the end')}`;
    }
  }
  if (tab === 'layout'){
    const L = c.layout, Ft = c.footer || {};
    const HD = c.header || {}, fl = HD.fields || [];
    h += lookHTML();
    h += `<div class="card adv"><div class="card-h py-2"><span>Student header</span><button class="btn sm" data-act="hf-add">+ Field</button></div><div class="card-b grid gap-2">
      <p class="help m-0">Blanks students fill in, left to right. Width is relative. The header style is in the toolbar above the page.</p>
      ${fl.map((f, i) => `<div class="rowgrid" style="grid-template-columns:minmax(0,1fr) 64px 54px auto"><input class="inp" data-c="header.fields.${i}.label" value="${esc(f.label)}" aria-label="Field label"><input class="inp" type="number" step="0.5" min="0.5" data-c="header.fields.${i}.grow" data-kind="num" value="${esc(f.grow)}" aria-label="Width"><label class="tog justify-center"><input type="checkbox" data-c="header.fields.${i}.on" data-kind="bool"${f.on !== false ? ' checked' : ''} aria-label="Show">Show</label><span class="flex">${moveBtns('hf-move', i, fl.length)}${delBtn('hf-del', i, 'Remove field')}</span></div>`).join('')}
      <div class="flex gap-2 items-end flex-wrap"><button class="btn sm" data-act="logo-upload">${HD.logo ? 'Replace logo…' : 'Add school logo…'}</button>${HD.logo ? `<img src="${esc(HD.logo)}" alt="Logo" style="height:32px">${F('Size', CSEL('header.logoSize', HD.logoSize || 'medium', [['small','Small'],['medium','Medium'],['large','Large']]))}<button class="btn icon ghost del-ico" data-act="logo-remove" aria-label="Remove the logo" title="Remove the logo">${ico('trash', 15)}</button>` : ''}</div>
      <div class="fld"><span class="fld-l">Saved header styles</span><div class="flex gap-2"><input class="inp" id="hs-name" placeholder="e.g. Honors with logo" aria-label="Name for this header style"><button class="btn" data-act="hs-save">Save</button></div></div>
      ${S.headers.map((x, i) => `<div class="flex items-center gap-2"><span class="flex-1 truncate">${esc(x.name)} <span class="help">(${esc(x.style)})</span></span><button class="btn sm" data-act="hs-apply" data-i="${i}">Use</button>${delBtn('hs-del', i, 'Delete header style')}</div>`).join('')}
    </div></div>`;
    const WS = Object.assign({mode:'boxes', size:'2', bg:'blank'}, c.wspace), wsB = WS.mode === 'blank', LVs = levelOf(c);
    const bgSeg = (path, v) => `<div class="seg">${[['grid','Grid'],['ruled','Ruled'],['blank','Blank']].map(([k, l]) => `<button data-act="cfg-set" data-path="${path}" data-v="${k}" aria-pressed="${v === k}">${l}</button>`).join('')}</div>`;
    h += `${F('Work space under numerical problems', CSEL('wspace.mode', WS.mode, [['boxes', 'Work boxes'], ['blank', 'Blank space (no boxes)']]))}
      ${wsB ? `${blankSizeHTML('wspace', WS, CSEL, CN)}
      ${LVs && (LVs.scaffold || LVs.open) ? `<p class="help m-0 -mt-1">${esc(LVs.name)} tests get this blank space too, in place of their ${LVs.scaffold ? 'step-by-step' : 'open'} work boxes.</p>` : ''}
      ${CCHK('wspace.all', WS.all, 'Also under every other question type (short answer keeps its answer lines too)')}
      <div class="fld"><span class="fld-l">Background of the blank space</span>${bgSeg('wspace.bg', WS.bg)}<span class="help">A question can pick its own work space in its editor. Drag a space’s bottom edge on the preview to change it.</span></div>` : `<div class="fld"><span class="fld-l">Default work boxes under numerical problems</span><span class="help">A question can override these in its editor (Work space).</span></div>
      ${boxEditorHTML('c', c.boxes, 'boxes')}
      <div class="fld"><span class="fld-l">Work area background</span>${bgSeg('layout.guessBg', L.guessBg)}</div>`}
      ${F('Multi-part problems', CSEL('layout.multipart', L.multipart, wsB ? [['combined','All parts, then the blank space'],['split','Blank space after each part']] : [['combined','All parts, then one set of work boxes'],['split','Work boxes after each part']]))}<p class="help m-0 -mt-1">A problem that mixes calculations with written or multiple-choice parts always puts the work ${wsB ? 'space' : 'boxes'} right after each calculation.</p>
      <div class="fld"><span class="fld-l">Spacing</span><div class="seg">${[['compact','Compact'],['normal','Normal'],['spacious','Spacious']].map(([k, l]) => `<button data-act="cfg-set" data-path="layout.spacing" data-v="${k}" aria-pressed="${L.spacing === k}">${l}</button>`).join('')}</div><span class="help">Changes the gap between questions and the height of work boxes.</span></div>
      <div class="fld"><span class="fld-l">Page margins</span><div class="seg">${[['narrow','Narrow'],['normal','Normal'],['wide','Wide']].map(([k, l]) => `<button data-act="cfg-set" data-path="layout.margins" data-v="${k}" aria-pressed="${(L.margins || 'normal') === k}">${l}</button>`).join('')}</div></div>
      ${F('Page breaks', CSEL('layout.pageBreak', L.pageBreak, [['auto','Automatic (never split a question)'],['section','Start each section on a new page'],['question','One question per page']]))}
      <p class="help m-0">Breaks are marked with a dashed line in the preview and applied when printing.</p>
      <div class="card px-3 py-2 grid gap-2">${CCHK('footer.show', Ft.show !== false, '<b>Footer on every exam page</b>')}${F('Footer text (after the exam title and version)', CI('footer.text', Ft.text, 'placeholder="e.g. Turn over · Good luck!"'))}${CCHK('footer.pageNumbers', Ft.pageNumbers !== false, 'Page numbers')}<p class="help m-0">The footer and page numbers are printed in the page margin. Each student copy is numbered from page 1.</p></div>`;
  }
  if (tab === 'ref'){
    const R = c.ref, E = R.edits || {};
    h += `${CCHK('ref.on', R.on, '<b>Include a reference sheet</b>')}
      ${F('Position', CSEL('ref.position', R.position, [['end','After the last question'],['start','Before the first question'],['separate','On its own page at the end']]))}
      <div class="flex gap-2 flex-wrap"><button class="btn sm" data-act="ref-team" title="Only the team's kinematics sheet, with g = 9.81 m/s²">Use the team’s equation sheet</button>${S.config.courseLevel && typeof courseName === 'function' ? `<button class="btn sm" data-act="ref-course">Use the ${esc(courseName(S.config.courseLevel))} sheet</button>` : ''}<button class="btn sm" data-act="course-ref">Course sheets…</button></div>
      <p class="help m-0">Tick the blocks to include. Click an equation to leave it off the sheet, and click it again to put it back. Open a block to change its title or formulas. Write one formula per line in LaTeX, for example <code>\\Delta x = v_0 t + \\frac{1}{2}at^2</code>, <code>\\sqrt{\\frac{m}{k}}</code>, <code>\\mathrm{m/s^2}</code> for units and <code>\\text{…}</code> for words. In a note, put math between dollar signs.</p>
      <div class="grid gap-2">${Object.keys(REF_BLOCKS).map(k => { const e = E[k] || {}, edited = e.title != null || e.text != null;
        return `<div class="card px-3 py-2"><div class="flex items-center gap-2">${CCHK(`ref.blocks.${k}`, R.blocks[k], `<b>${esc(e.title || REF_BLOCKS[k].title)}</b>`)}${edited ? '<span class="chip">edited</span>' : ''}<button class="btn sm ghost ml-auto" data-act="ref-open" data-k="${k}" aria-expanded="${S.ui.refOpen === k}">${S.ui.refOpen === k ? 'Close' : 'Edit'}</button></div>
        ${S.ui.refOpen === k ? `<div class="grid gap-2 mt-2">${F('Title', CI(`ref.edits.${k}.title`, e.title ?? REF_BLOCKS[k].title))}${F('Formulas (LaTeX)', CT(`ref.edits.${k}.text`, e.text ?? REF_BLOCKS[k].lines.join('\n'), 6, 'class="inp mono" spellcheck="false"'))}<div class="ref-prev" data-refprev="${k}">${(e.text != null ? String(e.text).split('\n').filter(l => l.trim()) : REF_BLOCKS[k].lines).map(l => `<span>${refLineHTML(l)}</span>`).join('')}</div>${edited ? `<button class="btn sm justify-self-start" data-act="ref-reset" data-k="${k}">Restore original</button>` : ''}</div>` : (R.blocks[k] ? refToggleHTML(k, e.text != null ? String(e.text).split('\n').filter(l => l.trim()) : REF_BLOCKS[k].lines, refOffList(R.off, k), 'ref-eq') : `<div class="ref-prev">${(e.text != null ? String(e.text).split('\n').filter(l => l.trim()) : REF_BLOCKS[k].lines).map(l => `<span>${refLineHTML(l)}</span>`).join('')}</div>`)}</div>`; }).join('')}</div>
      <div class="fld"><div class="flex items-center justify-between"><span class="fld-l">Your own blocks</span><button class="btn sm" data-act="ref-add">+ Block</button></div></div>
      ${(R.custom || []).map((b, i) => `<div class="card px-3 py-2 grid gap-2"><div class="flex items-end gap-2">${F('Title', CI(`ref.custom.${i}.title`, b.title), 'flex-1')}<label class="tog pb-1"><input type="checkbox" data-c="ref.custom.${i}.on" data-kind="bool"${b.on !== false ? ' checked' : ''}>Show</label>${delBtn('ref-del', i, 'Delete block')}</div>${F('Lines (LaTeX)', CT(`ref.custom.${i}.text`, b.text, 4, 'class="inp mono" spellcheck="false"'))}${String(b.text || '').trim() ? refToggleHTML('c' + i, String(b.text).split('\n').filter(l => l.trim()), refOffList(R.off, 'c' + i), 'ref-eq') : ''}</div>`).join('') || '<p class="help m-0">None yet. Add one for unit conversions, trig values or anything else.</p>'}
      ${F('Note at the bottom of the sheet', CI('ref.note', R.note, 'placeholder="e.g. Use g = 9.8 m/s² unless told otherwise."'))}`;
  }
  if (tab === 'presets' || tab === 'setup'){
    if (tab === 'setup') h += `<div class="card"><div class="card-h py-2"><span>Presets</span></div><div class="card-b grid gap-3">`;
    h += `<div class="fld"><span class="fld-l">Save the current setup as a preset</span><div class="flex gap-2"><input class="inp" id="preset-name" placeholder="e.g. Unit 2 quiz, 3 versions" aria-label="Preset name"><button class="btn primary" data-act="preset-save">Save</button></div><span class="help">Saves title, versions, seed, question selection, sections, work boxes, layout, footer, reference sheet and page settings.</span></div>`;
    h += S.presets.length ? `<div class="grid gap-2">${S.presets.map((p, i) => `<div class="card px-3 py-2 flex items-center gap-2"><div class="flex-1"><div class="font-semibold">${esc(p.name)}</div><div class="help">${p.starter ? 'Starter preset' : esc(new Date(p.saved).toLocaleString())} · ${esc(p.config.versions)} version${+p.config.versions === 1 ? '' : 's'}${modsOf(p.config).length ? ' + ' + modsOf(p.config).map(m => m.code).join(', ') : ''}${+p.config.target > 0 ? ' · ' + p.config.target + ' pts' : ''}</div></div><button class="btn sm" data-act="preset-load" data-i="${i}">Load</button><button class="btn icon ghost del-ico" data-act="preset-del" data-i="${i}" aria-label="Delete preset ${esc(p.name)}" title="Delete preset">${ico('trash', 15)}</button></div>`).join('')}</div>`
      : `<p class="help m-0">No presets yet.</p>`;
    h += `<button class="btn sm justify-self-start" data-act="preset-starters">Restore starter presets</button>`;
    if (tab === 'setup') h += `</div></div>`;
  }
  $('#cfg-panel').innerHTML = h;
  if (tab === 'questions') pkDockWatch();
}
const PRINT_SCOPES = [['exams+keys','Exams and answer keys'],['exams','Exams only'],['exams+sheets','Exams and answer sheets'],['exams+rubrics','Exams and worked rubrics'],['keys','Answer keys only'],['master','Master key only (every version on one key)'],['exams+master','Exams and one master key'],['rubrics','Worked rubrics only'],['sheets','Answer sheets only'],['sheetkeys','Answer-sheet keys only'],['sols','Step-by-step solutions only']];
const LOOKS = [['', 'Polished', 'Clean modern layout with answer bubbles and labeled work boxes.'], ['teacher', 'Teacher-made', 'Like a test typed in Word: Times font, “_____ 1.” answer blanks, plain space for work.'], ['ap', 'AP-style', '(A)–(D) choices, boxed directions, each free-response question on its own page.']];
function lookHTML(){
  const p = S.config.preview, v = S.config.vis;
  const sel = (path, val, opts, label) => `<label class="fld"><span class="fld-l">${label}</span>${CSEL(path, val, opts)}</label>`;
  const lk = p.look || '', bdmp = S.config.brainDump || {};
  const looks = LOOKS;
  return `<div class="card"><div class="card-h py-2"><span>Overall look</span><button class="btn sm" data-act="settings" data-page="house" title="Your usual look for new tests, in Settings">House style…</button></div><div class="card-b grid gap-2">
    <div class="grid gap-2">${looks.map(([k, n, d]) => `<button class="look-pick" data-act="apply-look" data-v="${k}" aria-pressed="${lk === k}"><b>${n}${lk === k ? ' ✓' : ''}</b><span class="help">${d}</span></button>`).join('')}</div>
    <p class="help m-0">Picking a look sets the font, header, section headings, answer blanks and work space together. You can still change any single setting below.</p>
    <label class="tog"><input type="checkbox" data-c="brainDump.on" data-kind="bool"${bdmp.on ? ' checked' : ''}>Add a “Brain Dump” box at the end</label>
    ${bdmp.on ? `<label class="fld"><span class="fld-l">Brain Dump directions</span>${CTA('brainDump.text', bdmp.text || BRAIN_DEFAULT, 3)}</label>` : ''}
  </div></div>
  <div class="card"><div class="card-h py-2"><span>Page look</span><button class="btn sm" data-act="reset-layout">Reset look</button></div><div class="card-b grid grid-cols-2 gap-2">
    ${sel('preview.font', p.font, Object.keys(FONTS).map(f => [f, f]), 'Font')}
    <label class="fld"><span class="fld-l">Size <span id="scale-lab">${p.scale}%</span></span><input type="range" min="85" max="150" step="5" data-c="preview.scale" data-kind="num" value="${p.scale}" style="width:100%;accent-color:var(--brand);min-height:38px" aria-label="Text size"></label>
    ${sel('preview.lineHeight', p.lineHeight, [[1.25,'Tight'],[1.45,'Normal'],[1.65,'Relaxed'],[1.9,'Double-ish']], 'Line spacing')}
    ${sel('preview.accent', p.accent, Object.keys(ACCENTS).map(a => [a, a[0].toUpperCase() + a.slice(1)]), 'Accent color')}
    ${sel('preview.header', p.header, [['lines','Name lines'],['classic','Name line on top, centered title'],['boxed','Boxed grid'],['banner','Banner'],['minimal','Minimal'],['none','Title only']], 'Student header')}
    ${sel('preview.headRule', p.headRule || 'on', [['on','Line under header'],['off','No line']], 'Header line')}
    ${sel('preview.paper', p.paper, [['letter','Letter'],['a4','A4']], 'Paper')}
    ${sel('preview.orientation', p.orientation, [['portrait','Portrait'],['landscape','Landscape']], 'Orientation')}
    <label class="tog col-span-2"><input type="checkbox" data-c="preview.contrast" data-kind="bool"${p.contrast ? ' checked' : ''}>High contrast (all black)</label>
    <label class="tog col-span-2"><input type="checkbox" data-c="preview.figBW" data-kind="bool"${p.figBW ? ' checked' : ''}>Diagrams in black and white <span class="help">(cleaner on a school copier)</span></label></div></div>
  <div class="card"><div class="card-h py-2"><span>Sections and questions</span></div><div class="card-b grid grid-cols-2 gap-2">
    ${sel('preview.secStyle', p.secStyle || 'line', [['line','Underlined'],['none','Plain, no line'],['bar','Shaded bar'],['box','Boxed'],['thick','Thick rule']], 'Section headings')}
    ${sel('preview.secColor', p.secColor || 'accent', [['accent','Accent color'],['black','Black']], 'Heading color')}
    ${sel('preview.secAlign', p.secAlign || 'left', [['left','Left'],['center','Centered']], 'Title and heading position')}
    ${sel('preview.secInst', p.secInst || 'italic', [['italic','Italic'],['normal','Plain'],['hide','Hidden']], 'Section instructions')}
    ${sel('preview.qRule', p.qRule || 'none', [['none','None'],['line','Thin line'],['dotted','Dotted line']], 'Between questions')}
    ${sel('preview.qNum', p.qNum || 'dot', [['dot','1.'],['paren','1)'],['q','Q1'],['circle','① circled'],['bold','1 (large)']], 'Question numbers')}
    ${(S.gen[0] || {sections:[]}).sections.some(x => x.sec && x.sec.title) ? '' : `<p class="help m-0 col-span-2">Section headings, heading color and section instructions show once the test has sections, like “Part I: Multiple choice”. <button class="underline" data-act="cfg-tab" data-tab="sections">Add sections</button></p>`}</div></div>
  <div class="card"><div class="card-h py-2"><span>What students see</span></div><div class="card-b grid gap-1">
    ${CCHK('vis.qPoints', v.qPoints, 'Points for each question')}
    ${CCHK('vis.boxPoints', v.boxPoints ?? v.qPoints, 'Points for each work box')}
    <p class="help m-0 pl-6">Box points you hide still show in gray on the preview, so you can see them while you edit.</p>
    ${CCHK('vis.totalPoints', v.totalPoints, 'Total test points')}
    ${CCHK('vis.version', v.version, 'Test version letter')}
    ${v.version ? `<label class="fld pl-6"><span class="fld-l">Show it</span>${CSEL('vis.verAt', v.verAt === 'foot' || v.verAt === 'title' ? v.verAt : 'last', [['last', 'Small, bottom left of the last page'], ['foot', 'In the footer of every page'], ['title', 'In the title and every footer']], 'class="inp"')}</label>` : ''}
    ${CCHK('vis.ansLines', v.ansLines, 'Answer line after each part of a calculation')}
    ${CCHK('vis.noUnits', v.noUnits !== false, 'With answer lines, leave the units off (students write them)')}
    <span class="fld-l mt-2">Answer key and rubric</span>
    ${CCHK('keyStyle', S.config.keyStyle === 'table', 'Compact key (table)', 'data-on="table"')}
    <p class="help m-0 pl-6">${S.config.keyStyle === 'table' ? 'One table of answers, for quick checking.' : 'Off: the key looks just like the test, with each answer written in its box.'}</p>
    ${S.config.keyStyle === 'table' ? CCHK('keyDetails', S.config.keyDetails, 'Given values and formulas') : ''}</div></div>`;
}
// One menu for the class level: which level this test prints for, and the level tools
function tbLevelHTML(){
  const cur = S.config.courseLevel || '', nm = k => (levelOf({courseLevel:k, levelSet:S.config.levelSet}) || {}).name || k, dn = esc(docName(S.config).toLowerCase());
  const it = (k, l, h) => `<button role="menuitemradio" aria-checked="${cur === k}" data-act="tb-lvl" data-k="${k}"><b>${cur === k ? '✓ ' : ''}${esc(l)}</b>${h ? `<span class="help">${esc(h)}</span>` : ''}</button>`;
  return `<details class="menu tb-lvl"><summary class="btn sm" aria-haspopup="menu" title="Which class level this ${dn} prints for, and the level tools">${esc(cur ? nm(cur) + ' level' : 'All levels')} <span class="caret" aria-hidden="true"></span></summary><div class="menu-pop" role="menu">
    <div class="menu-h">Print this ${dn} for</div>${it('', 'All levels', 'Every part, no level hints')}${COURSE_LEVELS.map(([k]) => it(k, nm(k), 'Its own numbers, key and grades')).join('')}
    <div class="menu-h">Level tools</div><button role="menuitem" data-act="bp-open"><b>Test blueprint…</b><span class="help">Standards or topics, points and heat once; filled for each course</span></button><button role="menuitem" data-act="bp-taught"><b>Quiz from what I taught…</b><span class="help">The topics your lesson plans name since the last test or quiz</span></button><button role="menuitem" data-act="bp-cumul"><b>Midterm or final from my plans…</b><span class="help">A row for each unit taught so far this year</span></button><button role="menuitem" data-act="lvc-doc"><b>Compare levels…</b><span class="help">Every level side by side; change parts and questions</span></button>${typeof perList === 'function' && perList().length ? '<button role="menuitem" data-act="per-grid"><b>Compare periods…</b><span class="help">Each period’s questions and versions side by side</span></button>' : ''}<button role="menuitem" data-act="every-course"><b>Every course…</b><span class="help">Save a copy for each course you teach</span></button><button role="menuitem" data-act="courses"><b>Courses I teach…</b><span class="help">Your courses, units and periods</span></button></div></details>`;
}
// The paper switch: Exam, Key and Rubric cover most printing; Sheet, Master and Steps sit under More (the one chosen shows in the switch)
function tbViewHTML(){
  const V = [['exam','Exam'],['sheet','Sheet'],['key','Key'],['master','Master'],['rubric','Rubric'],['sols','Steps']], main = ['exam', 'key', 'rubric'], cur = S.ui.view;
  const tip = {sheet:' title="Answer sheet" aria-label="Answer sheet"', master:' title="Master key: every version on one key" aria-label="Master key"', sols:' title="Step-by-step solutions, the same walkthrough students see in practice. Print them to hand back or post after the test." aria-label="Step-by-step solutions"'};
  const shown = V.filter(([k]) => main.includes(k) || k === cur), more = V.filter(([k]) => !main.includes(k) && k !== cur);
  const help = {sheet:'Answer sheet students fill in', master:'Every version on one key', sols:'Step-by-step solutions to hand back'};
  return `<div class="seg" role="group" aria-label="View">${shown.map(([k, l]) => `<button data-act="view" data-v="${k}" aria-pressed="${cur === k}"${tip[k] || ''}>${l}</button>`).join('')}</div>`
    + `<details class="menu tb-more"><summary class="btn sm ghost" aria-haspopup="menu" title="More papers: answer sheet, master key, step-by-step solutions">More <span class="caret" aria-hidden="true"></span></summary><div class="menu-pop" role="menu">${more.map(([k, l]) => `<button role="menuitem" data-act="view" data-v="${k}" title="${esc(help[k])}">${l === 'Sheet' ? 'Answer sheet' : l === 'Master' ? 'Master key' : 'Step-by-step solutions'}</button>`).join('')}</div></details>`;
}
function renderToolbar(){
  const cv = curVer() || {}, hidden = !!paneState('gen').hide;
  const viewName = {exam:'exam', sheet:'answer sheet', key:S.config.keyStyle === 'table' ? 'compact key' : 'answer key', master:'master key for every version', rubric:'worked rubric', sols:'step-by-step solutions'}[S.ui.view] || 'exam';
  const shareItems = [['practice', 'Student practice page…', 'Self-checking link or file'], ['classroom-quiz', 'Google Classroom quiz…', 'A Google Forms quiz with the same numbers'], ['share', 'Share with a colleague…', 'A link with these questions and this setup']].concat(typeof tmSpace === 'function' && tmSpace() ? [['tm-share', 'Share with my team…', 'Teammates see it in Team and can give it or copy it', ' data-id="cur"']] : []).concat([['-', 'Export'], ['export-csv', 'Answer key spreadsheet (CSV)', 'Every version, for your gradebook or LMS']]);
  // With two or more class periods, which level or period prints gets its own row under the main bar
  const perRow = typeof perTabsHTML === 'function' ? perTabsHTML() : '';
  // With tabs for tests in progress, Share, Print and Give sit at the right of the tab row, so the tool row fits on one line
  const strip = typeof draftStripHTML === 'function' ? draftStripHTML() : '';
  const acts = `${menuHTML('Share', shareItems, false, {right:true, sm:true})}
      <button class="btn sm" data-act="print-dialog" title="Pick versions and papers, then print">Print…</button>
      <button class="btn sm primary" data-act="give-test" title="Save it, print it, and set up grading in one step">Give this ${esc(docName(S.config).toLowerCase())}…</button>`;
  $('#toolbar').innerHTML = `${strip ? strip.replace(/<\/div>$/, `<span class="ds-acts">${acts}</span></div>`) : ''}<div class="flex flex-wrap gap-2 items-center tbar">
    <span class="undo-bar flex gap-1" role="group" aria-label="Undo and redo" data-cls="btn sm">${undoBtnsHTML('btn sm')}</span>
    <div class="seg" role="group" aria-label="Version">${S.gen.map(g => `<button data-act="ver" data-v="${g.letter}" aria-pressed="${g.letter === cv.letter}"${g.modified ? ' title="Modified version (IEP / 504)"' : ''}>${g.letter}</button>`).join('')}</div>
    ${tbViewHTML()}
    ${S.ui.view === 'sheet' ? `<label class="tog"><input type="checkbox" id="sheet-key"${S.ui.sheetKey ? ' checked' : ''}>Key overlay</label>` : ''}
    ${S.ui.view === 'key' || S.ui.view === 'rubric' ? `<label class="tog" title="On: one table of answers. Off: the test itself, with each answer in its box."><input type="checkbox" id="key-compact"${S.config.keyStyle === 'table' ? ' checked' : ''}>Compact key (table)</label>` : ''}
    ${perRow ? '' : tbLevelHTML()}
    <span class="flex gap-2 ml-auto flex-wrap items-center">
      ${rrMenuHTML(cv)}
      ${hidden ? '<button class="btn sm" data-act="gen-style" title="Font, headings, question numbers and what students see">Style…</button>' : ''}
      <button class="btn sm${hidden ? '' : ' icon'}" data-act="gen-focus" aria-pressed="${hidden}" title="${hidden ? 'Show the settings panel' : 'Full preview: hide the settings panel so the preview fills the screen'}" aria-label="${hidden ? 'Show settings' : 'Full preview'}">${hidden ? 'Show settings' : ico('expand', 16)}</button>
      <span class="gw" id="gen-warn"></span>
      <span class="tb-pages" id="tb-pages" aria-live="polite"></span>
      ${strip ? '' : acts}
    </span></div>${perRow ? `<div class="tbar tbar-per"><span class="tbar-l">Printing for</span>${tbLevelHTML()}${perRow}</div>` : ''}`;
  genWarnUI();
}
// Step-by-step solutions for one version: each problem (no work space), then its walkthrough with every step and the answer last.
// The same walkthrough students get on practice pages, for posting or handing back after the test.
function solutionsHTML(ver, cfg){
  const qcfg = Object.assign({}, cfg, {boxes:[], vis:Object.assign({}, cfg.vis, {qPoints:false, ansLines:false}), layout:Object.assign({}, cfg.layout, {pageBreak:'none'})});
  const LV = levelOf(cfg), code = ver.code && ver.code !== ver.letter ? ` (${esc(ver.code)})` : '';
  let h = paperOpen(cfg, 'key sx-paper', null) + `<header class="xh xh-teacher"><div class="xh-row"><div class="xh-tb"><div><h1>${esc(cfg.title || 'Physics Exam')}</h1>${classLine(cfg) ? `<p class="xh-meta">${esc(classLine(cfg))}</p>` : ''}</div></div><span class="fk-stamp">Step-by-step solutions · Version ${esc(ver.letter)}${code}</span></div><div class="xh-sub">${LV ? esc(LV.name) + ' level · ' : ''}${ver.count} question${ver.count === 1 ? '' : 's'}</div></header>`;
  ver.sections.forEach(s => {
    if (s.sec.title) h += `<h2 class="sec-title"><span>${esc(s.sec.title)}</span></h2>`;
    s.items.forEach(it => {
      const bare = Object.assign({}, it, {boxes:[], partBoxes:null, fillPage:false, blank:null, explainChoice:false, explainFalse:false, hint:''});
      let q = ''; try { q = questionHTML(bare, qcfg, 'exam').replace(/<div class="salines">(?:<div class="saline"><\/div>)*<\/div>/g, ''); } catch {}
      let sol = ''; try { sol = pgWorkedHTML(it, it.q && it.q.topic, {print:true}); } catch { sol = `<p>Answer: ${keyAnswer(it)}</p>`; }
      h += `<section class="sx-q"><div class="sx-prob">${q}</div><h3 class="sx-lab">Solution</h3><section class="sx-sol">${sol}</section></section>`;
    });
  });
  return h + footerHTML(ver, cfg) + `</div>`;
}
const viewHTML = (v, view, editable) => view === 'sols' ? solutionsHTML(v, S.config) : view === 'sheet' ? answerSheetHTML(v, S.config, !!S.ui.sheetKey) : view === 'key' ? keyHTML(v, S.config) : view === 'master' ? masterKeyHTML() : view === 'rubric' ? rubricHTML(v, S.config) : examHTML(v, S.config, {editable});
function renderPreview(){
  const v = curVer(), keep = pvFocusKeep();
  const errs = S.gen.flatMap(g => g.errors.map(e => Object.assign({ver:g.letter}, e)));
  const seen = new Set(); const uniq = errs.filter(e => { const k = e.id + e.msg; if (seen.has(k)) return false; seen.add(k); return true; });
  GW.list = uniq; if (!uniq.length) GW.open = false; genWarnUI();
  const html = !v || !v.count ? emptyState('test', 'No questions on this test yet', 'Pick questions in Setup, and check that each section’s kinds of questions and topics match them.', '', ['#3a8dff', '#0062d6']) : viewHTML(v, S.ui.view, S.ui.view === 'exam');
  // Coming back to the generator with nothing changed: keep the pages already on screen (laying them out again is the slow part on Chromebooks)
  const pw = $('#preview'), key = html + '|' + pw.clientWidth + '|' + (S.config.overrides ? JSON.stringify(S.config.overrides) : '') + '|' + (typeof pvDraft !== 'undefined' && pvDraft ? pvDraft.id : '');
  const nav = PV_NAV; PV_NAV = false;
  if (nav && key === PV_LAST && pw.firstElementChild && !pw.querySelector('.sk-paper')){ pageCountUI(); return; }
  pw.innerHTML = html; PV_LAST = key;
  paginatePreview(); decoratePreview(); pageCountUI(); pvFocusBack(keep); // decoratePreview fits the pages to the width last
}
let PV_LAST = '', PV_NAV = false;
// Problems in the selected questions: a small button in the toolbar that opens a list, instead of a banner above the test
const GW = {list:[], open:false};
function genWarnUI(focusPop){
  const el = $('#gen-warn'); if (!el) return;
  const L = GW.list || [], n = L.length;
  if (!n){ el.innerHTML = ''; return; }
  const bad = L.some(e => !e.warn), word = bad ? `problem${n === 1 ? '' : 's'}` : `warning${n === 1 ? '' : 's'}`;
  el.innerHTML = `<button class="btn sm gw-btn${bad ? ' bad' : ''}" data-act="gw-toggle" aria-expanded="${GW.open}" aria-controls="gw-pop" title="${n} ${word} in the selected questions">${ico('alert', 15)}<span>${n} ${word}</span></button>${GW.open ? `<div class="gw-pop" id="gw-pop" role="dialog" aria-label="${n} ${word} in the selected questions" tabindex="-1">
    <div class="gw-h"><b>${n} ${word} in the selected questions</b><button class="gw-x" data-act="gw-toggle" aria-label="Close" title="Close (Esc)">×</button></div>
    <ul>${L.map(e => `<li class="${e.warn ? 'w' : 'e'}">${e.id ? `<button class="underline" data-act="go-q" data-id="${esc(e.id)}">${esc(e.title)}</button>` : `<b>${esc(e.title)}</b>`}: ${esc(e.msg)}</li>`).join('')}</ul>
    ${L.some(e => e.id) ? '<p class="help m-0">Click a question to open it and fix it.</p>' : ''}</div>` : ''}`;
  const p = GW.open && $('#gw-pop'); if (!p) return;
  const r = p.getBoundingClientRect(); if (r.left < 8) p.style.right = (r.left - 8) + 'px'; // keep it on screen when the button sits near the left edge (phones)
  if (focusPop) p.focus();
}
function gwClose(focusBtn){ if (!GW.open) return; GW.open = false; genWarnUI(); if (focusBtn){ const b = $('#gen-warn .gw-btn'); if (b) b.focus(); } }
document.addEventListener('keydown', e => { if (e.key === 'Escape' && GW.open && !$('#modal-root').innerHTML){ e.stopPropagation(); gwClose(true); } });
document.addEventListener('pointerdown', e => { if (GW.open && !e.target.closest('#gen-warn')) gwClose(false); });
// How many sheets this view prints on, and whether anything is too tall to fit on a page
function pageCountUI(){
  const el = $('#tb-pages'); if (!el) return;
  const n = $$('#preview .paper.sheet').length, over = $$('#preview .paper.sheet.over').length;
  if (!n){ el.textContent = ''; el.removeAttribute('title'); return; }
  const what = {exam:S.gen.length > 1 ? 'pages per student' : 'pages', sheet:'page answer sheet', key:'page key', rubric:'page rubric', sols:'page solutions'}[S.ui.view] || 'pages';
  el.innerHTML = `${over ? '<span class="tb-over" title="Something on a page is taller than the page and would be cut off. Shrink a picture or work box, or split the question.">⚠ </span>' : ''}${n} page${n === 1 ? '' : 's'}`;
  el.title = `${n} ${n === 1 ? what.replace('pages', 'page') : what}` + (S.ui.view === 'exam' && S.gen.length > 1 ? `. ${S.gen.length} versions.` : '');
}
function skPaper(){ const ln = (w, h = 12) => `<span class="sk" style="width:${w}%;height:${h}px"></span>`;
  return `<div class="sk-paper" aria-busy="true" aria-label="Building the test">${ln(55, 24)}${ln(30)}<span style="height:10px"></span>${ln(100, 1)}${[0, 1, 2].map(() => ln(92) + ln(78) + ln(40) + '<span style="height:12px"></span>').join('')}${ln(60, 90)}${ln(85)}${ln(70)}</div>`; }
function fitPaper(){
  const wrap = $('#preview'); if (!wrap) return;
  // clear every page's scale, measure them all, then scale them all: one layout instead of one per page
  const ps = $$('.paper', wrap); ps.forEach(paper => { paper.style.transform = ''; paper.style.marginBottom = ''; paper.style.marginLeft = ''; });
  const avail = wrap.clientWidth - 24;
  ps.map(paper => ({paper, w:paper.offsetWidth, h:paper.offsetHeight})).forEach(({paper, w, h}) => {
    if (w > avail && avail > 200){ const s = avail / w; paper.style.transform = `scale(${s})`; paper.style.transformOrigin = 'top left'; paper.style.marginLeft = '0'; paper.style.marginBottom = `${-(1 - s) * h + 20}px`; }
  });
}
function renderGen(){ if (S.dirty) regen(); renderCfg(); renderToolbar(); renderPreview(); }

/* ---------- printing ---------- */
const cssStr = s => '"' + String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/[\r\n]+/g, ' ') + '"';
function setPageStyle(vers){
  const p = S.config.preview, m = MARGINS[(S.config.layout || {}).margins] || MARGINS.normal, Ft = S.config.footer || {};
  let css = `@page{size:${p.paper === 'a4' ? 'A4' : 'letter'} ${p.orientation === 'landscape' ? 'landscape' : 'portrait'};margin:${m}in ${m}in ${(m + 0.15).toFixed(2)}in}`;
  const pn = Ft.pageNumbers !== false;
  (vers || []).forEach(v => {
    const t = v.foot != null ? v.foot : footerText(v, S.config), pg = String(v.code || v.letter).replace(/[^A-Za-z0-9]/g, '');
    if (!t && !pn) return;
    const box = 'font-family:Inter,Arial,sans-serif;font-size:8.5pt;color:#555';
    const marg = `${t ? `@bottom-left{content:${cssStr(t)};${box}}` : ''}${pn ? `@bottom-right{content:"Page " counter(page);${box}}` : ''}`;
    css += `@page pv-${pg}{${marg}}@page pv-${pg}-1{counter-set:page 1;${marg}}.paper.exam[data-pg="${pg}"]{page:pv-${pg}}`; // pv-…-1 is a copy's first page: numbers start again at 1 (markCopyStarts)
  });
  $('#page-style').textContent = css;
}
// While printing, the page title names what is printed, so Save as PDF suggests it as the file name.
// printAs(name) sets it for one print (lesson plans, games, reports); without one it is the test's library name.
const PRINT_T0 = document.title;
let printName = '';
const printClean = n => String(n || '').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim();
function printAs(n){ printName = printClean(n); if (printName) document.title = printName; }
const printTitle = () => { const n = printName || printClean(libName(S.config)); if (n) document.title = n; };
// A problem taller than a page may break between its parts when printed; everything else stays whole
function markTallForPrint(){
  const root = $('#print-root'); if (!root || !root.innerHTML.trim()) return;
  const st = root.getAttribute('style'); root.style.cssText = 'display:block;position:absolute;left:-20000px;top:0;visibility:hidden';
  const split = [];
  try { if (typeof drawTighten === 'function') drawTighten(root);
    if (typeof fkFit === 'function') fkFit(root);
    $$('.paper', root).forEach(paper => {
      const had = paper.classList.contains('sheet'); paper.classList.add('sheet', 'measuring');
      const probe = document.createElement('div'); probe.style.cssText = 'position:absolute;visibility:hidden;width:1px;top:0;left:0;height:calc(var(--ph) - var(--pm) * 2 - .15in)';
      paper.appendChild(probe); const H = probe.offsetHeight; paper.removeChild(probe);
      // a multi-part problem over half a page may break between parts, as on the preview. Every size is read before any class is added
      // (the classes only change where pages break, not the layout on screen), so the page is laid out once, not once per problem.
      if (H > 150) $$('.q', paper).map(q => { const r = q.getBoundingClientRect(), p0 = q.querySelector(':scope > .q-body > .qpart'); return {q, h:r.height, top:r.top, p0b:p0 ? p0.getBoundingClientRect().bottom : null}; })
        .forEach(({q, h, top, p0b}) => { if (!q.closest('.sec-cols') && (h > H + 1 || (h > H * 0.5 && $$(':scope > .q-body > .qpart', q).length > 1))) { q.classList.add('q-tall'); if (p0b != null && p0b - top > H - 12) q.classList.add('q-free0'); } });
      const q1 = H > 150 && paper.parentElement === root && paper.querySelector('.q'); if (q1 && !q1.classList.contains('q-free0') && splitQ(q1, H)) split.push(paper); // its first problem may start on page 1 (splitTallForPrint), a tall one too: its question and part (a) kept together would leave the header alone on page 1
      paper.classList.remove('measuring'); if (!had) paper.classList.remove('sheet'); });
    split.forEach(splitTallForPrint);
    const papers = $$(':scope > .paper', root), counts = duplexOn() && papers.length > 1 ? papers.map(p => [p, pinPageBreaks(p)]) : [];
    markCopyStarts(root);
    if (counts.length > 1) padForDuplex(counts);
  } catch {}
  if (st == null) root.removeAttribute('style'); else root.setAttribute('style', st);
}
// A copy's first problem, over half a page tall, that the printer would move whole to page 2, leaving more than SPLIT_GAP
// of page 1 empty under the header (a picture problem with work boxes), gets .q-split: it may break before its parts,
// work boxes or answer lines, never inside one (see splitQ). That is tried in a page-tall column layout (pageColumns) and
// kept only if the problem then starts on page 1. Only the first problem: later ones stay whole, as before. Run before
// the page counts are taken.
function splitTallForPrint(paper){
  const m = pageColumns(paper); if (!m) return;
  let ok = false; const tq = paper.querySelector('.q').classList.contains('q-tall'); // a tall problem's section heading may stay on page 1 without it
  const unit = q => q && (!tq && q.parentElement.classList.contains('keep') ? q.parentElement : q);
  try { const H = parseFloat(m.copy.style.height), top = m.copy.getBoundingClientRect().top, q = m.copy.querySelector('.q');
    const u = unit(q), k = u && m.cols(u); // with the section heading kept above it
    if (k && Math.min(...k) === 1){ let bot = 0; // how far down page 1 the header reaches
      for (const e of m.copy.querySelectorAll('*')){ if (e === u) break; if (e.contains(u) || /absolute|fixed/.test(getComputedStyle(e).position)) continue;
        for (const r of e.getClientRects()) if (r.height > 0.5 && m.col(r) === 0) bot = Math.max(bot, r.bottom - top); }
      ok = H - bot > H * SPLIT_GAP; }
  } finally { m.copy.remove(); }
  if (!ok) return;
  const real = paper.querySelector('.q'), tall = ['q-tall', 'q-free0'].filter(c => real.classList.contains(c));
  real.classList.remove(...tall); real.classList.add('q-split'); // .q-tall keeps part (a) with the question; here it may start page 2
  const m2 = pageColumns(paper); let at = -1;
  try { const q = m2 && m2.copy.querySelector('.q'), u = unit(q), k = u && m2.cols(u);
    if (k && Math.min(...k) < 1) at = [...q.querySelector(':scope > .q-body').children].findIndex((x, j) => { const kx = j && m2.cols(x); return kx && Math.min(...kx) >= 1; }); } // the first piece the printer moves to page 2
  finally { if (m2) m2.copy.remove(); }
  real.classList.remove('q-split'); real.classList.add(...tall);
  if (at > 0) cutQ(real, at, true); // two plain blocks (as the preview shows them), so pinPageBreaks can fix the break
}
// Each student copy numbers its own pages from 1, so a page number can't tell two versions apart.
// The browser counts pages through the whole print job; a page named pv-…-1 sets the count back to 1.
// A page takes the name of the first thing on it, and a change of name forces a new page, so only what
// the printer itself puts on the copy's first page may get that name. To find that, a clone of the copy is
// laid out in columns one page tall (the browser breaks columns by the same rules as pages): what sits
// wholly in the first column is named; a part that runs into the second column keeps the copy's own name
// and its first-column children are named instead. A two-column section is split in two at the page end,
// since page names inside columns are ignored.
function markCopyStarts(root){
  $$('.paper.exam[data-pg]', root).forEach(paper => {
    if (paper === root.querySelector('.paper')) return; // the print job's first page is page 1 already
    const own = `pv-${paper.dataset.pg}`, name = own + '-1', els = [...paper.querySelectorAll('*')];
    els.forEach((e, i) => { e.dataset.cpi = i; });
    const pick = c => paper.querySelector(`[data-cpi="${c.dataset.cpi}"]`), m = pageColumns(paper);
    // the changes to the real copy wait until the clone is fully read: a change between two reads makes the browser lay out the page again
    const W = [], later = fn => W.push(fn);
    try { if (!m) return;
      const {copy, cols} = m;
      if ([...copy.children].every(c => { const k = cols(c); return !k || Math.max(...k) < 1; })){ paper.style.page = name; return; } // the whole copy fits on one page
      const mark = el => { for (const c of el.children){
        const k = /absolute|fixed/.test(getComputedStyle(c).position) ? null : cols(c); if (!k) continue;
        if (Math.max(...k) < 1){ later(() => { pick(c).style.page = name; }); continue; }
        if (Math.min(...k) < 1){ // runs onto page 2
          if (c.classList.contains('sec-cols')){ const on1 = [...c.children].filter(q => { const kq = cols(q); return kq && Math.max(...kq) < 1; });
            later(() => { const real = pick(c); if (on1.length){ const part = real.cloneNode(false); part.removeAttribute('data-cpi'); part.style.page = name; on1.forEach(q => part.appendChild(pick(q))); real.before(part); }
            const nx = real.firstElementChild; if (nx) nx.style.marginTop = '0'; }); return; }
          if (/^(block|flow-root|list-item)$/.test(getComputedStyle(c).display)){ mark(c); return; }
          later(() => { pick(c).style.page = name; }); rest(c); return; } // a question is a flex box, whose page name comes from its first item (the number), not from the pieces of its body; left unnamed it forces a break before it and page 1 holds only the header. Name the whole box, and give what goes on to page 2 the copy's own name back
        later(() => { pick(c).style.marginTop = '0'; }); return; } }; // the page breaks before c: like a natural break, no gap at the top of page 2
      const rest = el => { for (const c of el.children){ const k = /absolute|fixed/.test(getComputedStyle(c).position) ? null : cols(c); if (!k) continue;
        if (Math.min(...k) >= 1) later(() => { pick(c).style.page = own; });
        else if (Math.max(...k) >= 1){ if ([...c.children].some(x => { const kx = cols(x); return kx && Math.max(...kx) >= 1; })) rest(c); else later(() => { pick(c).style.alignSelf = 'flex-start'; }); } } }; // the question number, stretched to the question's height, would carry page 1's name onto page 2
      mark(copy);
      W.forEach(fn => fn());
    } finally { if (m) m.copy.remove(); els.forEach(e => { delete e.dataset.cpi; }); }
  });
}
// Lays a clone of a printed paper out in columns one page tall, next to it (the browser breaks columns by the
// same rules as pages, and .pmeas turns the print-only rules on). cols(el) gives the page, from 0, that each
// piece of el lands on. The caller takes the clone out again. Null when the page size can't be read.
function pageColumns(paper, slack = 0){
  const copy = paper.cloneNode(true); copy.classList.add('pmeas'); copy.classList.remove('sheet');
  const probe = document.createElement('div'); probe.style.cssText = 'position:absolute;width:calc(var(--pw) - var(--pm) * 2);height:calc(var(--ph) - var(--pm) * 2 - .15in)'; // the printed page's content box
  copy.appendChild(probe); paper.after(copy); const pr = probe.getBoundingClientRect(), H = pr.height, W = pr.width; probe.remove(); // exact, not rounded to whole pixels: a page 926.4px tall holds what 926px would push over
  if (!(H > 150 && W > 150)){ copy.remove(); return null; }
  Object.assign(copy.style, {width:`${W}px`, height:`${H - slack}px`, minHeight:'0', padding:'0', margin:'0', columns:`${W}px`, columnGap:'0', columnFill:'auto', overflow:'visible'}); // keeps the paper's own --pf, --ps … settings
  const x0 = copy.getBoundingClientRect().left, col = r => Math.floor((r.left - x0 + 1) / W);
  const cols = el => { const rs = [...el.getClientRects()]; return rs.length ? rs.map(col) : null; };
  repeatTableParts(copy, col);
  return {copy, col, cols};
}
// A printed table repeats its <thead> at the top of every page it spans (an answer key's "# Question Answer Pts")
// and a table-footer-group <tfoot> at the foot of each; columns repeat neither. (Print shows a paper's <tfoot> as
// plain rows, so the key's "Total" comes once, at the end.) So at each place the clone's table breaks to a new column,
// add an empty row as tall as any footer at the end of the column (backing up a row at a time, as the printer
// does, until it fits) and one as tall as the header at the top of the next, so the clone breaks where print does.
function repeatTableParts(copy, col){
  for (const t of copy.querySelectorAll('table')){
    const fh = t.tFoot && getComputedStyle(t.tFoot).display === 'table-footer-group' ? t.tFoot.getBoundingClientRect().height : 0, hh = t.tHead ? t.tHead.getBoundingClientRect().height : 0;
    if (!(fh > 0.5 || hh > 0.5)) continue;
    const fill = (h, brk) => { const tr = document.createElement('tr'); tr.className = 'pmeas-rep'; tr.innerHTML = `<td colspan="99" style="height:${h}px;padding:0;border:0"></td>`; if (brk) tr.style.breakBefore = 'column'; return tr; };
    const first = r => { const rs = r.getClientRects(); return rs.length ? col(rs[0]) : null; }, last = r => { const rs = r.getClientRects(); return rs.length ? col(rs[rs.length - 1]) : null; };
    const rows = [...t.tBodies].concat(fh ? [] : [...(t.tFoot ? [t.tFoot] : [])]).flatMap(b => [...b.rows]);
    rows.forEach((r, i) => { if (i && r.classList.contains('pbrk')){ r.classList.remove('pbrk'); if (fh > 0.5) r.before(fill(fh)); r.before(fill(hh > 0.5 ? hh : 0.01, true)); } }); // a break pinPageBreaks fixed
    for (let i = 1, guard = 0; i < rows.length && guard < 500; i++, guard++){
      if ((rows[i].previousElementSibling || {}).className === 'pmeas-rep') continue; // a fixed break, filled above
      const pc = last(rows[i - 1]), c = first(rows[i]); if (pc == null || c == null || c <= pc) continue;
      let j = i, F = null;
      if (fh > 0.5){ F = fill(fh); rows[j].before(F); while (j > 1 && last(F) > pc){ j--; rows[j].before(F); } } // the footer has to fit on the page the rows break from
      const Hd = fill(hh > 0.5 ? hh : 0.01, true); (F ? F.after(Hd) : rows[j].before(Hd));
      i = j; }
  }
}
// How many pages a paper prints on: the last column anything with height lands in, plus one. 0 if unknown.
function printedPages(paper){
  const m = pageColumns(paper); if (!m) return 0;
  try { let n = 0;
    const walk = el => { for (const c of el.children){ if (/absolute|fixed/.test(getComputedStyle(c).position)) continue;
      for (const r of c.getClientRects()) if (r.height > 0.5) n = Math.max(n, m.col(r));
      walk(c); } };
    walk(m.copy); return n + 1;
  } finally { m.copy.remove(); }
}
// Fixes where a paper's pages break and returns how many pages it prints on (0 if unknown), for padForDuplex.
// The clone is laid out in columns 2px shorter than the page, and every place a column starts on a new piece
// of the paper (a question, a part of a tall question, a key row) gets .pbrk: a forced page break there in print.
// So the printer breaks exactly where the clone did and can't fit an extra line or question onto a page by a
// fraction of a pixel (it lays out text a hair differently from the screen); the 2px leaves room for that.
// Breaks inside something that can't take a forced break (a line of text, a two-column section) stay natural.
function pinPageBreaks(paper){
  const els = [...paper.querySelectorAll('*')]; els.forEach((e, i) => { e.dataset.bpi = i; });
  const m = pageColumns(paper, 2);
  // the classes go on the real copy only once the clone is fully read (a change between two reads lays the page out again)
  const W = [];
  try { if (!m) return 0;
    const pick = c => c.dataset.bpi == null ? null : paper.querySelector(`[data-bpi="${c.dataset.bpi}"]`);
    const flow = c => { const cs = getComputedStyle(c); return /^(block|flow-root|list-item|table|table-row-group)$/.test(cs.display) && cs.columnCount === 'auto' && cs.columnWidth === 'auto' && !c.classList.contains('sec-cols'); };
    const skip = c => c.classList.contains('pmeas-rep') || /absolute|fixed/.test(getComputedStyle(c).position);
    // At a natural break the browser drops the top margins that touch it; after a forced break it keeps them. So the
    // margins that collapse into the top of a pinned piece (its first child's, that child's first child's, ...) go to 0
    // (.pbrk-in), or a question that just fit the measured page would be pushed down and split in print.
    const lead = c => { for (let e = c; ; ){ const cs = getComputedStyle(e); if (parseFloat(cs.paddingTop) || parseFloat(cs.borderTopWidth) || !flow(e)) return;
      e = [...e.children].find(x => !skip(x) && getComputedStyle(x).display !== 'none'); if (!e) return; const r = pick(e); if (r) W.push(() => r.classList.add('pbrk-in')); } };
    // Something that must not start a page (the version letter after the last question) goes over with the piece before it,
    // when that piece shares its page with something else; otherwise it gets the break itself.
    const withPrev = (c, col) => { const s = c.previousElementSibling; if (!s || skip(s) || !flow(s)) return null;
      const kids = [...s.children].filter(x => !skip(x) && m.cols(x)), L = kids[kids.length - 1], P = kids[kids.length - 2]; if (!L || !P) return null;
      const kl = m.cols(L), kp = m.cols(P); return Math.min(...kl) === col && Math.max(...kl) === col && Math.max(...kp) === col ? L : null; };
    const pin = el => { let prev = null;
      for (const c of el.children){ if (skip(c)) continue;
        const k = m.cols(c); if (!k) continue; const lo = Math.min(...k), hi = Math.max(...k);
        if (prev != null && lo > prev){ const r0 = /^T(HEAD|BODY|FOOT)$/.test(c.tagName) && [...c.rows].find(x => !x.classList.contains('pmeas-rep')), t = (getComputedStyle(c).breakBefore === 'avoid' && withPrev(c, prev)) || r0 || c, r = pick(t); if (r){ W.push(() => r.classList.add('pbrk')); lead(t); } } // a row group breaks before its first row
        if (hi > lo && flow(c)) pin(c);
        prev = hi; } };
    pin(m.copy);
    W.forEach(fn => fn());
  } finally { if (m) m.copy.remove(); els.forEach(e => { delete e.dataset.bpi; }); }
  return printedPages(paper); // counted again with the breaks in place, at the page's full height, as the printer lays it out
}
// Double-sided printing (on unless the teacher turns it off in the Print dialog): every paper in a print job
// (a student copy, a period's cover sheet, a key, an answer sheet) starts on the front of a new sheet.
// Why the fronts line up: the job's first paper starts on page 1, and every paper starts on a new page
// (.paper breaks after itself). A paper that prints on an odd number of pages gets one blank page after it,
// so every paper fills an even number of pages and the next one starts on an odd page, a front.
// The page counts come from pinPageBreaks, which lays each paper out by the printer's own breaking rules and
// then forces the printer to break where it did, measured before markCopyStarts names each copy's page 1
// (that name only forces a break where page 1 ends anyway).
// The blank page has no page name, so it takes the plain @page: no footer, no page number, no version code.
// Each copy's numbers still start at 1 on its own page 1, so blanks never count toward a copy's pages.
const duplexOn = () => S.ui.duplex !== false;
// Compact teacher papers (table keys and rubrics, answer sheet keys) in a row print back to back, to save paper: the run
// starts on a front and the next student paper does too, but a one-page key may have the next key on its back.
// A filled-in key or rubric (.fkey) is the test itself with the answers written in, pages and all, so it is treated like a
// student copy: each one starts on a front, numbered from 1 (it is a .paper.exam with data-pg), and a teacher can staple
// each version's key as its own set.
const TEACHER_PAPER = '.key:not(.fkey),.rubric:not(.fkey),.sheetkey';
function padForDuplex(counts){
  let run = 0; // pages since the last front
  counts.forEach(([paper, n], i) => { run += n; if (i === counts.length - 1) return;
    if (paper.matches(TEACHER_PAPER) && counts[i + 1][0].matches(TEACHER_PAPER)) return;
    if (run % 2){ const b = document.createElement('div'); b.className = 'pblank'; b.innerHTML = '<p>This page is intentionally blank.</p>'; paper.after(b); }
    run = 0; });
}
// Page counts (markTallForPrint) need the final layout: wait for the job's pictures and fonts first, or a teacher's
// uploaded picture that hasn't loaded yet measures 0 tall and the blank backs go in the wrong places.
// Gives up waiting after a few seconds, so a broken picture never stops a print.
function printReady(root){
  const imgs = [...root.querySelectorAll('img')].map(im => (im.complete && im.naturalWidth ? Promise.resolve() : im.decode ? im.decode() : new Promise(r => { im.onload = im.onerror = r; })).catch(() => {}));
  const fonts = document.fonts && document.fonts.ready ? document.fonts.ready.catch(() => {}) : Promise.resolve();
  return Promise.race([Promise.all(imgs.concat(fonts)), new Promise(r => setTimeout(r, 4000))]);
}
let printJob = 0;
async function doPrint(html, vers, name){
  const job = ++printJob, root = $('#print-root');
  printName = printClean(name); setPageStyle(vers); root.innerHTML = html; printTitle(); // before any wait: some callers swap S.config only around this call
  if (root.querySelector('img')) await printReady(root);
  if (job !== printJob) return; // a newer print took over
  markTallForPrint();
  if (framed) toast('If no print dialog opens, this preview frame is blocking it. Open the HTML file in your browser to print.', '');
  setTimeout(() => { try { window.print(); } catch { toast('Printing is blocked here. Open the HTML file directly in your browser.', 'error'); } }, 60);
}
window.addEventListener('afterprint', () => { $('#print-root').innerHTML = ''; printName = ''; document.title = PRINT_T0; });
window.addEventListener('beforeprint', () => { printTitle(); if (!$('#print-root').innerHTML.trim()){ if (S.dirty) regen(); const v = curVer(); if (!v) return; setPageStyle([v]); $('#print-root').innerHTML = viewHTML(v, S.ui.view, false); markTallForPrint(); } });

/* ---------- images ---------- */
function readImage(file){
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onerror = () => rej(r.error);
    r.onload = () => {
      const url = r.result;
      if (/svg|gif/.test(file.type) || file.size < 250 * 1024) return res(url);
      const im = new Image();
      im.onload = () => {
        const maxW = 1400, s = Math.min(1, maxW / im.naturalWidth);
        const cv = document.createElement('canvas'); cv.width = Math.round(im.naturalWidth * s); cv.height = Math.round(im.naturalHeight * s);
        const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(im, 0, 0, cv.width, cv.height);
        let out = cv.toDataURL('image/jpeg', 0.85);
        if (file.type === 'image/png'){ const png = cv.toDataURL('image/png'); if (png.length < out.length * 1.3) out = png; }
        res(out.length < url.length ? out : url);
      };
      im.onerror = () => res(url);
      im.src = url;
    };
    r.readAsDataURL(file);
  });
}

/* ---------- actions ---------- */
function newQuestion(type = 'numerical'){
  const q = normalizeQuestion({type, title:'New question', topic:(curQ() || {}).topic || 'General', points:type === 'numerical' ? 4 : 1, stem:type === 'numerical' ? 'A cart accelerates from rest at {a} m/s² for {t} s.' : '', vars:type === 'numerical' ? [{name:'a',min:1,max:5,step:0.5,decimals:1,unit:'m/s²'},{name:'t',min:2,max:8,step:1,decimals:0,unit:'s'}] : []});
  if (type === 'numerical') q.parts = [{label:'a', prompt:'What is its final speed?', expr:'a*t', tol:2, tolType:'%', units:'m/s', decimals:1, roundMode:'dec', points:''}];
  return q;
}
// "+ Add question": an empty question to write in, in the unit the teacher is looking at. The title follows the stem until it's typed (autoTitle).
function blankQuestion(){
  const unit = S.ui.ftopic || (S.meta && S.meta.unit) || (curQ() || {}).topic || 'General';
  const q = normalizeQuestion({type:'numerical', title:'New question', autoTitle:true, topic:unit, points:4, stem:'', vars:[]});
  q.parts = [{label:'a', prompt:'', expr:'', tol:2, tolType:'%', units:'', decimals:2, roundMode:'dec', points:''}];
  return q;
}
// A title from the first words of the stem: "A runner speeds up from 3 m/s…"
function stemTitle(stem){
  const t = String(stem || '').replace(/<[^>]*>/g, ' ').replace(/\{=?([^{}]*)\}/g, '$1').replace(/\s+/g, ' ').trim();
  if (!t) return 'New question';
  const first = t.split(/(?<=[.?!])\s/)[0], w = first.split(' ');
  return w.length > 7 ? w.slice(0, 7).join(' ').replace(/[,;:]$/, '') + '…' : first.replace(/[.]$/, '');
}
function afterBankChange(full){ if (ED.q){ ED.hit = 1; return; } S.dirty = true; saveSoon(); if (full) renderBank(); else { renderSidebar(); renderSample(); } }
function afterCfgChange(rerenderCfg){ regen(); saveSoon(); if (rerenderCfg) renderCfg(); renderToolbar(); renderPreview(); }
/* True/false answer: fixed, or decided by the word variables through a rule */
function tfAnswerCardHTML(q){
  const wv = (q.vars || []).filter(v => v.kind === 'word' && v.name && wordList(v).length);
  const rule = String(q.answerRule || '').trim(), force = q.answerForce || '';
  let h = `<div class="card"><div class="card-h"><span>Answer</span></div><div class="card-b grid gap-3">`;
  if (!wv.length){
    h += F('The statement is', SEL('answer', q.answer ? 'true' : 'false', [['true','True'],['false','False']], 'data-kind="tf"'));
    h += `<p class="help m-0">Want the answer to flip between versions? Add a <b>+ Variable › Word choice</b> above, like <code>change</code> = larger | smaller, and write <code>{change}</code> in the statement.</p>`;
  } else {
    const cur = rule ? (force === 'true' ? 'true' : force === 'false' ? 'false' : 'either') : (q.answer ? 'true' : 'false');
    h += `<div><div class="fld-l mb-1">The statement is</div><div class="seg" role="group" aria-label="Answer">${[['true','True'],['false','False'],['either','Either one, version by version']].map(([k, l]) => `<button data-act="tf-force" data-v="${k}" aria-pressed="${cur === k}"${k === 'either' && !rule ? ' disabled title="Choose a rule below first"' : ''}>${l}</button>`).join('')}</div></div>`;
    h += F('Rule: the statement is true when…', I('answerRule', q.answerRule, 'class="inp mono" spellcheck="false" placeholder="e.g. change == stiff" data-rerender'));
    const sugg = [];
    wv.forEach((a, i) => wv.slice(i + 1).forEach(b => { if (wordList(a).length === wordList(b).length && a.follows !== b.name && b.follows !== a.name) sugg.push([`${a.name} == ${b.name}`, `${a.name} and ${b.name} line up (${wordList(a)[0]} ↔ ${wordList(b)[0]})`]); }));
    wv.forEach(a => wordList(a).forEach((w, k) => sugg.push([`${a.name} == ${k + 1}`, `${a.name} is “${w}”`])));
    h += `<div class="flex flex-wrap gap-1 items-center"><span class="help">Quick rules:</span>${sugg.slice(0, 8).map(([r, l]) => `<button class="btn sm" data-act="tf-rule" data-r="${esc(r)}"${rule === r ? ' aria-pressed="true"' : ''}>${esc(l)}</button>`).join('')}</div>`;
    h += `<p class="help m-0">${rule ? (cur === 'either' ? 'Each version picks words at random, and the answer follows the rule. ' : `Every version picks words that make the statement ${cur === 'true' ? 'true' : 'false'}. `) + 'Change the words or the answer and the other one follows. The live sample shows one version; click <b>Roll new values</b> to see another.' : 'With no rule, the answer stays as chosen and the words do not affect it. Pick a quick rule to link them.'} In rules, a word variable counts as its position in the list (1, 2, …), and you can use <code>==</code>, <code>!=</code>, <code>and</code>, <code>or</code>.</p>`;
  }
  h += CHK('explainFalse', q.explainFalse, 'Add “If false, explain why” lines');
  return h + `</div></div>`;
}
function listOp(arrName, op, i, make){
  const q = curQ(); if (!q) return; q[arrName] = q[arrName] || [];
  if (op === 'add') q[arrName].push(make(q[arrName].length)); else q[arrName].splice(i, 1);
  afterBankChange(true);
}
function move(arr, i, d){ const j = i + d; if (j < 0 || j >= arr.length) return false; [arr[i], arr[j]] = [arr[j], arr[i]]; return true; }
function afterBox(scope){ if (isQScope(scope)) afterBankChange(true); else afterCfgChange(true); }
function readFileText(file){ return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsText(file); }); }

const toggleLvl = (arr, k) => { const cur = COURSE_LEVELS.map(x => x[0]); let a = Array.isArray(arr) && arr.length ? arr.slice() : cur.slice();
  if (a.includes('ap') && !cur.includes('ap')) a = a.filter(x => x !== 'ap').concat(cur.filter(isApKey));
  if (cur.includes('ap') && a.some(x => isApKey(x) && x !== 'ap')) a = a.filter(x => !isApKey(x)).concat('ap');
  const out = [...new Set(a.filter(x => !cur.includes(x)))]; let on = cur.filter(x => a.includes(x));
  on = on.includes(k) ? on.filter(x => x !== k) : cur.filter(x => x === k || on.includes(x));
  if (!on.length){ toast('Keep at least one level on'); return null; }
  return on.length === cur.length ? [] : on.concat(out); };
// New numbers for a whole test: a fresh seed word for its level and every period it's built for, so a copy or retake never shares seeds
// (and so library entries and grades) with the test it came from
function reseed(c){
  const w = rollSeedWord(), P = c.period && typeof perFind === 'function' ? perFind(c.period) : null; c.seedBase = w;
  c.seed = P ? `${w}-${LEVEL_SEED[P.k]}-${perSlug(P.p)}` : c.courseLevel && LEVEL_SEED[c.courseLevel] ? `${w}-${LEVEL_SEED[c.courseLevel]}` : w;
  return c;
}
function setCourseLevel(k){
  const c = S.config; const base = c.seedBase || String(c.seed || '').replace(/-(REG|HON|AP[12C]?)$/, ''); c.seedBase = base;
  c.courseLevel = k || ''; c.seed = k ? `${base}-${LEVEL_SEED[k]}` : base; c.period = ''; delete c.perHome;
  if (!ownCourse(c.course) || c.course === c.courseAuto){ c.course = ''; delete c.courseAuto; } // an empty class line prints the course (classLine)
  const L = levelOf(c), t = libAutoName(c);
  const match = S.history.find(e => e.config && e.config.seed === c.seed && (e.title === t || e.config.title === c.title)); S.ui.libId = match ? match.id : null;
  c.saveName = match && match.title !== t ? match.title : '';
  afterCfgChange(true);
  toast(L ? `${L.name} level: ${[lvHints(L, c) ? 'hints' : L.hints && isTestDoc(c) && 'no hints on tests', L.scaffold && 'step-by-step boxes', L.reduce && 'fewer choices', L.wordBank && 'word banks', L.open && 'open work space', L.heat && (c.selected || []).some(id => { const q = S.bank.find(x => x.id === id); return q && famSize(q) > 1; }) && `${L.heat} versions`].filter(Boolean).join(', ') || 'standard format'}. New numbers for this class.` : 'Showing the test for all levels');
}
const ACT = {
  ws:b => { if (b._pd && Date.now() - b._pd < 1500){ b._pd = 0; return; } setWs(b.dataset.ws); },
  'q-use':b => { const q = curQ(); if (!q) return; if (b.dataset.v === 'test') q.use = 'test'; else delete q.use; afterBankChange(true); toast(q.use ? 'Tests only. Practice, homework, study guides and games will leave it out.' : 'Practice and tests', 'success'); },
  'q-twin':b => twinDialog(b.dataset.id),
  'lvc-doc':() => { if (S.dirty) regen(); lvcOpen({doc:true, noun:(S.config.docType || 'test') === 'test' ? 'tests' : (S.config.docType === 'homework' ? 'homework sets' : 'review sheets'), title:S.config.title || docName(S.config)}); },
  'tb-lvl':b => { const m = b.closest('details'); if (m) m.open = false; setCourseLevel(b.dataset.k); const f = $('#toolbar .tb-lvl summary'); if (f) f.focus(); },
  'q-lvc':() => { const q = curQ(); if (q) lvcOpen({ids:[q.id], noun:'tests', title:q.title || 'This question'}); },
  'q-lvl':b => { const q = curQ(); if (!q) return; const a = toggleLvl(q.courseLevels, b.dataset.l); if (!a) return; q.courseLevels = a; afterBankChange(true); },
  'part-lvl':b => { const q = curQ(); if (!q || !q.parts) return; const p = q.parts[+b.dataset.i]; const a = toggleLvl(p.levels, b.dataset.l); if (!a) return; p.levels = a; afterBankChange(true); },
  'sel-q':b => { if (BSEL){ bselToggle(b.dataset.id); return; } const keep = document.activeElement === b; selectQ(b.dataset.id, keep); },
  'q-step':b => stepQ(+b.dataset.d),
  'q-group-toggle':b => { S.ui.qcol = isObj(S.ui.qcol) ? S.ui.qcol : {}; const k = b.dataset.k; if (S.ui.qcol[k]) delete S.ui.qcol[k]; else S.ui.qcol[k] = 1; renderSidebar(); saveSoon(); const nb = $(`#q-list .qgroup[data-k="${CSS.escape(k)}"]`); if (nb) nb.focus(); },
  'q-collapse-all':() => { const g = S.ui.qgroup || 'topic', ks = $$('#q-list .qgroup').map(b => b.dataset.k); const anyOpen = $$('#q-list .qgroup[aria-expanded=true]').length; S.ui.qcol = {}; if (anyOpen) ks.forEach(k => { S.ui.qcol[k] = 1; }); renderSidebar(); saveSoon(); },
  'q-clear-filters':() => { S.ui.ftype = ''; S.ui.ftopic = ''; S.ui.ftpc = ''; S.ui.flevel = ''; S.ui.fuse = ''; renderFilters(); renderSidebar(); saveSoon(); },
  'add-q':() => { const q = blankQuestion(); S.bank.unshift(q); S.config.selected.push(q.id); S.ui.selId = q.id; S.ui.search = ''; S.ui.ftype = ''; S.ui.ftopic = ''; S.ui.ftpc = ''; afterBankChange(true); const t = $('#editor [data-q="stem"]'); if (t) t.focus(); toast('Question added'); },
  'dup-q':() => { const q = curQ(); if (!q) return; const c = clone(q); c.id = uid(); delete c.from; delete c.family; if (!qTopicsOwn(q) && qTopics(q).length) qSetTopics(c, qTopics(q)); c.title = q.title + ' (copy)'; S.bank.splice(S.bank.indexOf(q) + 1, 0, c); if (S.config.selected.includes(q.id)) S.config.selected.push(c.id); S.ui.selId = c.id; afterBankChange(true); toast('Duplicated'); },
  'del-q':async () => { const q = curQ(); if (!q) return; if (!await confirmBox('Delete question?', `“${q.title}” will be removed from the bank. You can bring it back with Undo.`, 'Delete', true)) return; const i = S.bank.indexOf(q); S.bank.splice(i, 1); if (q.twistOf && typeof twGoneNote === 'function') twGoneNote([q.id], true); S.config.selected = S.config.selected.filter(id => id !== q.id); if (S.config.assign) delete S.config.assign[q.id]; S.ui.selId = (S.bank[i] || S.bank[i - 1] || {}).id; afterBankChange(true); toast('Question deleted'); },
  'add-var':() => listOp('vars', 'add', 0, n => ({name:'x' + (n + 1), min:1, max:10, step:1, decimals:'', unit:''})),
  'add-wordvar':() => listOp('vars', 'add', 0, n => ({name:'w' + (n + 1), kind:'word', words:'larger | smaller', follows:'', min:'', max:'', step:'', decimals:'', unit:''})),
  'ed-add':b => { const q = curQ(); if (!q) return; const k = b.dataset.k; ED_OPEN.add(q.id + ':' + k); renderEditor();
    const c = $$('#editor .card').find(x => { const t = x.querySelector('.card-h > span'); return t && t.textContent.trim().startsWith(ED_OPT[k][1]); });
    if (c){ c.scrollIntoView({block:'start', behavior:'smooth'}); const f = c.querySelector('select, input, textarea, .card-b button'); if (f) f.focus({preventScroll:true}); } },
  'vary-one':b => varyDo(+b.dataset.i),
  'vary-all':() => varyDo(null),
  'add-missing':() => { const q = curQ(); if (!q) return; const miss = missingVars(q); miss.forEach(n => q.vars.push({name:n, min:1, max:10, step:1, decimals:'', unit:''})); afterBankChange(true); toast(`Added ${miss.join(', ')}. Set their ranges.`); },
  'del-var':b => listOp('vars', 'del', +b.dataset.i),
  'add-part':() => listOp('parts', 'add', 0, n => ({label:String.fromCharCode(97 + n), prompt:'', expr:'', tol:2, tolType:'%', units:'', decimals:2, roundMode:'dec', points:''})),
  'del-part':b => listOp('parts', 'del', +b.dataset.i),
  'add-popt':b => { const q = curQ(), p = q && q.parts && q.parts[+b.dataset.i]; if (!p) return; p.options = Array.isArray(p.options) ? p.options : []; p.options.push({text:'', correct:false}); afterBankChange(true); },
  'del-popt':b => { const q = curQ(), p = q && q.parts && q.parts[+b.dataset.i]; if (!p || !Array.isArray(p.options) || p.options.length <= 2) return; p.options.splice(+b.dataset.j, 1); afterBankChange(true); },
  'add-mistake':() => listOp('mistakes', 'add', 0, () => ({part:(curQ().parts[0] || {}).label || 'a', expr:'', label:''})),
  'del-mistake':b => listOp('mistakes', 'del', +b.dataset.i),
  'move-part':b => { const q = curQ(); if (q && move(q.parts, +b.dataset.i, +b.dataset.d)) afterBankChange(true); },
  'add-opt':() => listOp('options', 'add', 0, () => ({text:'', correct:false})),
  'del-opt':b => listOp('options', 'del', +b.dataset.i),
  'add-item':() => listOp('items', 'add', 0, () => ({text:'', value:''})),
  'del-item':b => listOp('items', 'del', +b.dataset.i),
  'add-pair':() => listOp('pairs', 'add', 0, () => ({left:'', right:''})),
  'del-pair':b => listOp('pairs', 'del', +b.dataset.i),
  'add-step':() => listOp('rubric', 'add', 0, () => ({text:'', pts:1})),
  'del-step':b => listOp('rubric', 'del', +b.dataset.i),
  'box-add':b => { boxList(b.dataset.scope).push(mkBox('work', 'full', 'standard')); afterBox(b.dataset.scope); },
  'box-del':b => { boxList(b.dataset.scope).splice(+b.dataset.i, 1); afterBox(b.dataset.scope); },
  'box-move':b => { if (move(boxList(b.dataset.scope), +b.dataset.i, +b.dataset.d)) afterBox(b.dataset.scope); },
  'box-preset':b => { const sc = b.dataset.scope, k = (b.parentElement.querySelector('select') || $(`#box-preset-${sc}`)).value, list = BOX_PRESETS[k].list();
    if (sc === 'q'){ const q = curQ(); if (!q) return; q.boxes.list = list; } else if (/^p\d+$/.test(sc)){ boxList(sc).splice(0, Infinity, ...list); } else S.config.boxes = list; afterBox(sc); toast(`Using “${BOX_PRESETS[k].name}”`); },
  'img-upload':() => { S.imgTo = ED.q; $('#img-file').click(); },
  'img-pv-clear':() => { const q = curQ(); if (!q || !q.image) return; delete q.image.w; delete q.image.text; delete q.image.capx; afterBankChange(true); },
  'roll-sample':() => { S.ui.roll = (S.ui.roll || 1) + 1; renderSample(); },
  'sample-view':b => { S.ui.sampleView = b.dataset.v; saveSoon(); renderSample(); },
  sym:b => insertSym(b.dataset.sym),
  'sym-more':() => { S.ui.symMore = !S.ui.symMore; const el = S.lastField; if (el && document.body.contains(el)){ showFieldbar(el); el.focus(); } },
  wrap:b => { const w = WRAPS[+b.dataset.i]; wrapSel(w[1], w[2]); },
  'add-label':() => { const q = curQ(); if (!q) return; q.labels.push({term:'', x:50, y:50}); S.ui.placeIdx = q.labels.length - 1; afterBankChange(true); },
  'del-label':b => listOp('labels', 'del', +b.dataset.i),
  'place-label':b => { S.ui.placeIdx = +b.dataset.i; renderEditor(); },
  'export-pack':() => shareDialog(),
  'mod-add':() => { const c = S.config; c.mods = c.mods || []; const taken = new Set(modsOf(c).map(m => m.code)); const code = ['M','M2','M3','L','L2','N'].find(x => !taken.has(x)) || 'M' + (c.mods.length + 1); c.mods.push(defaultMod(code, c.mods.length ? 'Accommodations ' + (c.mods.length + 1) : 'IEP / 504')); afterCfgChange(true); },
  'mod-del':b => { S.config.mods.splice(+b.dataset.i, 1); afterCfgChange(true); },
  'hist-record':() => saveToLibrary(),
  'hist-del':async b => { const h = S.history[+b.dataset.i], fam = typeof libFamOf === 'function' && libFamOf(h), many = fam && fam.es.length > 1;
    if (!await confirmBox(many ? 'Delete this copy?' : 'Forget this test?', many ? `Only the ${libCopyLab(h)} copy of “${fam.title}” will be removed. The other ${fam.es.length - 1} cop${fam.es.length === 2 ? 'y stays' : 'ies stay'}, with their grades.` : `“${h.title}” will be removed from the history. Its questions will count as unused.`, many ? 'Delete copy' : 'Forget', true)) return; S.history.splice(+b.dataset.i, 1); if (S.ui.ws === 'lib') { saveSoon(); renderLib(); } else afterCfgChange(true); },
  'hist-retake':async b => { const h = S.history[+b.dataset.i];
    // Graded test: offer packets of each student's missed questions, or fresh questions on the same topics
    if (h && h.config && libGradeSummary(h).length){ const how = await modal({title:'Make a retake', body:`<p class="m-0">“${esc(h.title)}” has grades. How should the retake be made?</p>`,
        actions:[{label:'Cancel', value:null}, {label:'Fresh questions, same topics', value:'fresh'}, {label:'Each student’s missed questions…', kind:'primary', value:'miss'}]});
      if (!how) return; if (how === 'miss'){ retakeDialog(h); return; } }
    const used = new Set(h.ids), topics = new Set(S.bank.filter(q => used.has(q.id)).map(q => q.topic));
    const fresh = S.bank.filter(q => topics.has(q.topic) && !used.has(q.id));
    if (!fresh.length){ toast('There are no unused questions on those topics yet. Add some to the bank first.', 'error'); return; }
    S.ui.libId = null; S.config.selected = fresh.map(q => q.id); reseed(S.config); S.config.title = String((h.config && h.config.title) || h.title).replace(/\s*\(Retake\)$/, '') + ' (Retake)'; S.config.saveName = h.title.replace(/\s*\(Retake\)$/, '') + ' (Retake)'; afterCfgChange(true); if (S.ui.ws !== 'gen') setWs('gen'); toast(`Selected ${fresh.length} fresh question${fresh.length === 1 ? '' : 's'} on the same topics. Check the section counts.`, 'success'); },
  'hf-add':() => { const H = S.config.header = S.config.header || {fields:DEFAULT_FIELDS()}; H.fields = H.fields || []; H.fields.push({label:'New field', grow:1, on:true}); afterCfgChange(true); },
  'hf-del':b => { S.config.header.fields.splice(+b.dataset.i, 1); afterCfgChange(true); },
  'hf-move':b => { if (move(S.config.header.fields, +b.dataset.i, +b.dataset.d)) afterCfgChange(true); },
  'logo-upload':() => { let f = $('#logo-file'); if (!f){ f = document.createElement('input'); f.type = 'file'; f.accept = 'image/*'; f.id = 'logo-file'; f.hidden = true; document.body.appendChild(f); } f.click(); },
  'logo-remove':() => { S.config.header.logo = ''; afterCfgChange(true); },
  'hs-save':() => { const name = ($('#hs-name').value || '').trim(); if (!name){ toast('Name the header style first', 'error'); return; } const x = {name, style:S.config.preview.header, header:clone(S.config.header)}; const i = S.headers.findIndex(h => h.name.toLowerCase() === name.toLowerCase()); if (i >= 0) S.headers[i] = x; else S.headers.push(x); saveSoon(); renderCfg(); toast(`Saved header style “${name}”`, 'success'); },
  'hs-apply':b => { const x = S.headers[+b.dataset.i]; S.config.header = clone(x.header); S.config.preview.header = x.style; afterCfgChange(true); toast(`Using “${x.name}”`); },
  'hs-del':b => { S.headers.splice(+b.dataset.i, 1); saveSoon(); renderCfg(); },
  'house-save':() => { const h = {}; HOUSE_KEYS.forEach(k => { if (S.config[k] !== undefined) h[k] = clone(S.config[k]); }); S.house = h; saveSoon(); renderCfg(); toast('House style saved. New and reset exams will start with it.', 'success'); },
  'house-apply':() => { if (!S.house) return; S.config = deepMerge(S.config, S.house); afterCfgChange(true); toast('House style applied'); },
  'house-clear':() => { S.house = null; saveSoon(); renderCfg(); toast('House style cleared'); },
  'g-ver':b => { S.ui.gver = b.dataset.v; saveSoon(); renderGrade(); },
  'g-add':() => { const bk = gradeBook(); bk.students.push({name:'', resp:{}, over:{}, steps:{}}); saveSoon(); renderGrade(); const n = $$('[data-g=name]'); if (n.length) n[n.length - 1].focus(); },
  'g-del':async b => { const bk = gradeBook(), st = bk.students[+b.dataset.r]; if (!await confirmBox('Remove student?', `${st.name || 'This student'}’s responses for this version will be deleted.`, 'Remove', true)) return; bk.students.splice(+b.dataset.r, 1); saveSoon(); renderGrade(); },
  'g-import':() => resultsImportDialog(),
  'g-gradebook':() => gradebookDialog(),
  'g-csv':() => { const v = gradeVer(); if (!v) return; exportModal(`Scores, Version ${v.letter}`, `physgen-scores-${v.letter}.csv`, scoresCSV(v), 'text/csv'); },
  'g-clear':async () => { const v = gradeVer(); if (!v) return; if (!await confirmBox('Clear all responses?', `Every student and response entered for Version ${v.letter} (seed ${S.config.seed}) will be deleted.`, 'Clear', true)) return; delete S.grades[gradeKey(v)]; saveSoon(); renderGrade(); },
  'g-rubric':b => rubricDialog(+b.dataset.r, +b.dataset.n),
  'import-json':() => importDialog(),
  'reset-bank':async () => { const n = sampleBank().length; if (!await confirmBox('Reset to the sample bank?', `This replaces your ${S.bank.length} question${S.bank.length === 1 ? '' : 's'} with the ${n} sample questions and resets the exam setup. Presets are kept. You can undo this right after, and EZA Physics saves a restore point first.`, 'Reset', true)) return; S.bank = sampleBank().map(normalizeQuestion); S.config = defaultConfig(S.bank); S.ui.selId = S.bank[0].id; afterBankChange(true); regen(); if (S.ui.ws === 'gen') renderGen(); toast('Sample bank restored', 'success'); },
  'gw-toggle':() => { if (GW.open) gwClose(true); else { GW.open = true; genWarnUI(true); } },
  'go-q':b => { gwClose(false); S.ui.selId = b.dataset.id; S.ui.search = ''; S.ui.ftype = ''; S.ui.ftopic = ''; S.ui.ftpc = ''; S.ui.flevel = ''; S.ui.qScrollSel = true; const q = curQ(); if (q && S.ui.qcol){ const g = S.ui.qgroup || 'topic'; delete S.ui.qcol[g + ':' + qGroupKey(q, g)]; } setWs('bank'); renderFilters(); },
  'cfg-tab':b => { S.ui.tab = b.dataset.tab; renderCfg(); saveSoon(); },
  'cfg-set':b => { setPath(S.config, b.dataset.path, b.dataset.v); afterCfgChange(true); },
  'set-versions':b => { const c = S.config, n = +b.dataset.n; if (c.period){ c.perVer = c.perVer || {}; if (n === +c.versions) delete c.perVer[c.period]; else c.perVer[c.period] = n; } else c.versions = n; afterCfgChange(true); },
  'set-g':b => { S.config.g = b.dataset.v; afterCfgChange(true); toast(b.dataset.v === 'asis' ? 'Each question keeps the g it was written with' : `Answers and the reference sheet now use g = ${b.dataset.v} m/s²`, 'success'); },
  'roll-seed':() => { reseed(S.config); afterCfgChange(true); toast(`New seed: ${S.config.seed}`); },
  'sel-all':() => { S.config.selected = S.bank.map(q => q.id); afterCfgChange(true); },
  'sel-none':() => { S.config.selected = []; afterCfgChange(true); },
  'sel-topic':b => { const ids = S.bank.filter(q => (q.topic || 'No topic') === b.dataset.topic).map(q => q.id); const set = new Set(S.config.selected); ids.forEach(id => b.checked ? set.add(id) : set.delete(id)); S.config.selected = S.bank.map(q => q.id).filter(id => set.has(id)); afterCfgChange(true); },
  'sel-one':b => { const set = new Set(S.config.selected); b.checked ? set.add(b.dataset.id) : set.delete(b.dataset.id); S.config.selected = S.bank.map(q => q.id).filter(id => set.has(id)); afterCfgChange(true); },
  'sec-add':() => { const c = S.config; c.sections.push(newSection(c.sections.length ? {} : {title:'Part I', shuffle:!c.keepOrder})); afterCfgChange(true); },
  'sec-by-type':() => { const c = S.config; c.sections = typeSections().map(s => Object.assign(s, {shuffle:!c.keepOrder})); c.assign = {}; afterCfgChange(true); toast('Added three sections by kind of question', 'success'); },
  'sec-clear':async () => { if (!await confirmBox('Remove all sections?', 'The test becomes one list of questions. No questions are taken off.', 'Remove sections', true)) return; S.config.sections = []; S.config.assign = {}; afterCfgChange(true); toast('Sections removed. The test is one list now.'); },
  'sec-del':async b => { const s = S.config.sections[+b.dataset.i]; if (!await confirmBox('Delete section?', `“${s.title || 'Untitled'}” will be removed. Its questions move to the next matching section or to “Additional questions”.`, 'Delete', true)) return; S.config.sections.splice(+b.dataset.i, 1); afterCfgChange(true); },
  'sec-up':b => { if (move(S.config.sections, +b.dataset.i, -1)) afterCfgChange(true); },
  'sec-down':b => { if (move(S.config.sections, +b.dataset.i, 1)) afterCfgChange(true); },
  'sec-type':b => { const s = S.config.sections[+b.dataset.i]; s.types = s.types || []; const t = b.dataset.t; s.types = s.types.includes(t) ? s.types.filter(x => x !== t) : s.types.concat(t); afterCfgChange(true); },
  'ref-open':b => { S.ui.refOpen = S.ui.refOpen === b.dataset.k ? '' : b.dataset.k; renderCfg(); },
  'ref-eq':b => { const r = S.config.ref = S.config.ref || {}, k = b.dataset.k, i = +b.dataset.i, e = (r.edits || {})[k] || {};
    const lines = /^c\d+$/.test(k) ? String(((r.custom || [])[+k.slice(1)] || {}).text || '').split('\n').filter(l => l.trim()) : e.text != null ? String(e.text).split('\n').filter(l => l.trim()) : REF_BLOCKS[k].lines;
    const l = String(lines[i] || '').trim(); if (!l) return; r.off = r.off && typeof r.off === 'object' ? r.off : {}; const a = refOffList(r.off, k), was = a.includes(l);
    r.off[k] = was ? a.filter(x => x !== l) : a.concat(l); if (!r.off[k].length) delete r.off[k]; afterCfgChange(true);
    const f = $(`.ref-eq[data-k="${k}"][data-i="${i}"]`); if (f) f.focus(); toast(was ? 'Back on the sheet' : 'Left off the sheet'); },
  'ref-eq-all':b => { const r = S.config.ref || {}; if (r.off) delete r.off[b.dataset.k]; afterCfgChange(true); toast('All back on the sheet'); },
  'ref-reset':b => { if (S.config.ref.edits) delete S.config.ref.edits[b.dataset.k]; afterCfgChange(true); },
  'ref-add':() => { S.config.ref.custom = S.config.ref.custom || []; S.config.ref.custom.push({title:'My formulas', text:'', on:true}); afterCfgChange(true); },
  'ref-del':b => { S.config.ref.custom.splice(+b.dataset.i, 1); afterCfgChange(true); },
  'preset-save':() => { const name = ($('#preset-name').value || '').trim(); if (!name){ toast('Give the preset a name first', 'error'); $('#preset-name').focus(); return; } const ex = S.presets.findIndex(p => p.name.toLowerCase() === name.toLowerCase()); const p = {name, saved:new Date().toISOString(), config:clone(S.config)}; if (ex >= 0) S.presets[ex] = p; else S.presets.unshift(p); saveSoon(); renderCfg(); toast(ex >= 0 ? `Updated preset “${name}”` : `Saved preset “${name}”`, 'success'); },
  'preset-load':async b => { const p = S.presets[+b.dataset.i]; if (!await confirmBox('Load preset?', `Replace the current exam setup with “${p.name}”?`, 'Load')) return; S.config = deepMerge(defaultConfig(S.bank, true), migrateCfg(p.config)); S.config.selected = p.starter ? S.bank.map(q => q.id) : S.config.selected.filter(id => S.bank.some(q => q.id === id)); afterCfgChange(true); toast(`Loaded “${p.name}”`, 'success'); },
  'preset-del':async b => { const p = S.presets[+b.dataset.i]; if (!await confirmBox('Delete preset?', `“${p.name}” will be deleted.`, 'Delete', true)) return; S.presets.splice(+b.dataset.i, 1); saveSoon(); renderCfg(); },
  'preset-starters':() => { const names = new Set(S.presets.map(p => p.name)); const add = starterPresets(S.bank).filter(p => !names.has(p.name)); S.presets.push(...add); saveSoon(); renderCfg(); toast(add.length ? `Added ${add.length} starter preset${add.length === 1 ? '' : 's'}` : 'Starter presets are already here'); },
  'gen-focus':() => { const st = paneState('gen'); st.hide = !st.hide; applyPanes(); renderToolbar(); saveSoon(); },
  'gen-style':() => { const st = paneState('gen'); st.hide = false; S.ui.tab = 'layout'; applyPanes(); renderCfg(); renderToolbar(); saveSoon(); const cp = $('#cfg-panel'); if (cp) cp.scrollTop = 0; const f = $('#cfg-panel select'); if (f) f.focus(); },
  'print-duplex':() => { S.ui.duplex = !duplexOn(); saveSoon(); renderToolbar(); if (S.ui.ws === 'lib') renderLib(); toast(S.ui.duplex ? 'Double-sided printing on. Each copy starts on the front of a sheet; blank backs are added where needed.' : 'Double-sided printing off. Copies follow one another with no blank pages.', 'success'); },
  'print-scope':b => { S.ui.printScope = b.dataset.scope; saveSoon(); ACT['print-all'](); },
  'give-test':() => giveTestDialog(),
  'reset-layout':() => { S.config.preview = defaultPreview(); S.config.vis = defaultVis(); afterCfgChange(false); toast('Look reset'); },
  ver:b => { S.ui.ver = b.dataset.v; saveSoon(); renderToolbar(); renderPreview(); if (S.ui.tab === 'sections') renderCfg(); },
  view:b => { S.ui.view = b.dataset.v; saveSoon(); renderToolbar(); renderPreview(); },
  'export-csv':() => { if (S.dirty) regen(); exportModal('Export answer key (all versions)', 'physgen-answer-key.csv', csvForVersions(S.gen), 'text/csv'); },
  'print-view':() => { if (S.dirty) regen(); const v = curVer(); if (v) doPrint(viewHTML(v, S.ui.view, false), [v]); },
  'print-all':() => { if (S.dirty) regen(); libKeepPrinted([effectiveCfg()]); doPrint(prPapersHTML(S.gen, S.config, PR_SCOPE[S.ui.printScope] || PR_SCOPE['exams+keys']), S.gen); },
};
async function importDialog(){
  const r = await modal({title:'Import questions', wide:true,
    body:`<p class="help">Choose an EZA Physics question file: one a colleague shared, a bank pack, or a bank you exported. You can also paste what’s in it.</p><input type="file" accept=".json,application/json" id="imp-file" class="mb-2 block"><textarea class="inp mono" id="imp-text" rows="8" placeholder="[ { &quot;title&quot;: …, &quot;type&quot;: &quot;numerical&quot;, … } ]"></textarea><p class="help mt-2"><b>Add to my bank</b> shows you what’s new first and never replaces a question of yours without asking. <b>Replace my whole bank</b> swaps all your questions for the file’s.</p>`,
    onOpen:root => { $('#imp-file', root).addEventListener('change', async e => { const f = e.target.files[0]; if (f) $('#imp-text', root).value = await readFileText(f); }); },
    actions:[{label:'Cancel', value:null},
      {label:'Replace my whole bank', kind:'danger', run:root => parseImp(root, 'replace')},
      {label:'Add to my bank', kind:'primary', run:root => parseImp(root, 'merge')}]});
  if (!r) return;
  if (r.mode === 'merge') return mergeReview(r.pay, {source:'file'});
  if (!await confirmBox('Replace your whole bank?', `Your ${S.bank.length} question${S.bank.length === 1 ? '' : 's'} will be replaced by the ${r.qs.length} in the file. You can undo this right after, and EZA Physics saves a restore point first.`, 'Replace my bank', true)) return;
  S.bank = r.qs; S.config.selected = r.qs.map(q => q.id); S.config.assign = {};
  (r.pay.drawings || []).forEach(d => { if (d && d.id && !(S.diagrams || []).some(x => x.id === d.id)) S.diagrams.push(clone(d)); }); drawSync();
  S.ui.selId = (r.qs[0] || S.bank[0] || {}).id; S.ui.search = ''; S.ui.ftype = ''; S.ui.ftopic = ''; S.ui.ftpc = ''; afterBankChange(true); toast(`Your bank now has the ${r.qs.length} question${r.qs.length === 1 ? '' : 's'} from the file`, 'success');
}
function parseImp(root, mode){
  const txt = $('#imp-text', root).value.trim();
  if (!txt){ toast('Choose a file or paste what’s in it first', 'error'); return false; }
  try {
    const d = JSON.parse(txt);
    if (d && d.kind === 'physgen-backup'){ toast('That is a full backup. Use Backup and restore instead.', 'error'); return false; }
    const arr = Array.isArray(d) ? d : d && (d.questions || d.bank || d.questionBank || (d.data && d.data.questions));
    if (!Array.isArray(arr)) throw new Error('Expected a list of questions, or an object with a "questions" list.');
    const raws = arr.filter(x => x && typeof x === 'object' && (x.stem != null || x.title != null));
    const qs = raws.map(x => { try { return normalizeQuestion(clone(x)); } catch { return null; } }).filter(Boolean);
    if (!qs.length){ toast('No questions found in that file', 'error'); return false; }
    const m = Array.isArray(d) ? {} : d;
    const pay = {kind:'physgen-share', title:String(m.title || m.pack || ''), by:String(m.by || ''), tid:String(m.tid || ''), questions:raws, drawings:Array.isArray(m.drawings) ? m.drawings : [], config:m.kind === 'physgen-share' && isObj(m.config) ? m.config : null};
    return {mode, qs, pay};
  } catch (e){ toast(e instanceof SyntaxError ? 'That file isn’t a question file. Choose a .json file shared from EZA Physics, or paste what’s in one.' : 'Could not read that file: ' + e.message, 'error'); return false; } // JSON.parse's own message (Unexpected token…) means nothing to a teacher
}
function activeField(){
  const el = S.lastField;
  if (!el || !document.body.contains(el)){ toast('Click into a text field in the editor first'); return null; }
  return el;
}
function insertSym(sym){
  const el = activeField(); if (!el) return;
  const s = el.selectionStart ?? el.value.length, e = el.selectionEnd ?? s;
  const caret = sym.endsWith('()') ? s + sym.length - 1 : s + sym.length;
  el.value = el.value.slice(0, s) + sym + el.value.slice(e);
  el.focus(); try { el.setSelectionRange(caret, caret); } catch {}
  el.dispatchEvent(new Event('input', {bubbles:true}));
}
function wrapSel(open, close){
  const el = activeField(); if (!el) return;
  const s = el.selectionStart ?? el.value.length, e = el.selectionEnd ?? s, mid = el.value.slice(s, e);
  el.value = el.value.slice(0, s) + open + mid + close + el.value.slice(e);
  el.focus(); try { if (mid) el.setSelectionRange(s, s + open.length + mid.length + close.length); else el.setSelectionRange(s + open.length, s + open.length); } catch {}
  el.dispatchEvent(new Event('input', {bubbles:true}));
}

/* ---------- event wiring ---------- */
document.addEventListener('click', e => {
  const lw = e.target.closest('#editor .lblwrap.placing, .pv-form .lblwrap.placing');
  if (lw){ const place = () => { const q = curQ(); if (!q || !q.labels.length) return; const r = lw.getBoundingClientRect(), i = Math.min(S.ui.placeIdx || 0, q.labels.length - 1);
    q.labels[i].x = Math.round((e.clientX - r.left) / r.width * 1000) / 10; q.labels[i].y = Math.round((e.clientY - r.top) / r.height * 1000) / 10;
    if (i < q.labels.length - 1) S.ui.placeIdx = i + 1; afterBankChange(true); };
    if (pvDraft && lw.closest('.pv-form')) pvRun(place); else place(); return; }
  const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
  const fn = ACT[b.dataset.act]; if (!fn) return;
  if (pvDraft && b.closest('.pv-form') && !/^pv-/.test(b.dataset.act)){ pvRun(() => fn(b, e), b); return; }
  fn(b, e);
});
$('#fieldbar').addEventListener('mousedown', e => { e.preventDefault(); });
document.addEventListener('focusout', e => { if (e.target.matches && e.target.matches(FB_SEL)) hideFieldbarSoon(); });
document.addEventListener('scroll', () => placeFieldbar(), true);
window.addEventListener('resize', () => placeFieldbar());
document.addEventListener('input', e => { if (e.target === S.lastField) placeFieldbar(); });
// reference sheet: the typeset preview follows the LaTeX as it is typed
document.addEventListener('input', e => { const t = e.target, c = t && t.dataset && t.dataset.c; if (!c || !/^ref\.(edits\.\w+|custom\.\d+)\.text$/.test(c)) return;
  let pv = t.closest('.fld') ? t.closest('.fld').nextElementSibling : null; if (!pv || !pv.classList.contains('ref-prev')){ pv = document.createElement('div'); pv.className = 'ref-prev'; (t.closest('.fld') || t).after(pv); }
  pv.innerHTML = t.value.split('\n').filter(l => l.trim()).map(l => `<span>${refLineHTML(l)}</span>`).join(''); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#fieldbar').hidden && !$('#modal-root').innerHTML){ $('#fieldbar').hidden = true; } });
document.addEventListener('focusin', e => {
  const t = e.target;
  if (t.matches && t.matches(FB_SEL)) showFieldbar(t);
  else if (t.matches && t.matches('input, textarea, select') && !t.closest('#fieldbar')){ const fb = $('#fieldbar'); if (fb) fb.hidden = true; }
  if (t.matches && t.matches('[data-varname]')) t.dataset.old = t.value;
});
function readVal(el){
  const k = el.dataset.kind;
  if (k === 'bool') return el.dataset.on ? (el.checked ? el.dataset.on : '') : el.checked; // data-on: a checkbox that stores a word ('table') or nothing
  if (k === 'num') return el.value === '' ? '' : +el.value;
  if (k === 'tf') return el.value === 'true';
  return el.value;
}
function rerenderKeepFocus(el){
  const path = el.dataset.q, pos = el.selectionStart;
  renderEditor();
  const n = path && $(`#editor [data-q="${path}"]`);
  if (n && n.tagName !== 'SELECT'){ n.focus(); try { n.setSelectionRange(pos, pos); } catch {} }
}
document.addEventListener('input', e => {
  const el = e.target;
  if (el.dataset && el.dataset.g !== undefined){ gradeInput(el); return; }
  if (el.dataset && el.dataset.edit !== undefined && el.isContentEditable){
    setPath(S.config, el.dataset.edit, el.innerText.replace(/\n+$/, '')); S.dirty = true; S.inlineDirty = true; saveSoon(); return;
  }
  if (el.dataset.q){
    if (pvDraft && el.closest('.pv-form')){ pvField(el); return; }
    const q = curQ(); if (!q) return;
    boxKindSync(q, el.dataset.q, el.value);
    setPath(q, el.dataset.q, readVal(el));
    if (el.dataset.q === 'title') delete q.autoTitle;
    { const m = /^parts\.(\d+)\.(expr|units)$/.exec(el.dataset.q); if (m){ if (m[2] === 'units') delete q.parts[+m[1]].unitsAuto; else partUnitSync(q, +m[1]); } }
    if (el.dataset.q === 'stem'){ clearTimeout(S.vyT); S.vyT = setTimeout(varyRefresh, 250); }
    if (el.dataset.q === 'stem' && q.autoTitle){ q.title = stemTitle(q.stem); const ti = $('#ed-title'); if (ti && ti !== el) ti.value = q.title; }
    if (/\.inches$/.test(el.dataset.q)) blankNoteSync(el);
    if (el.dataset.q === 'type' || /^parts\.\d+\.kind$/.test(el.dataset.q)) ensureTypeFields(q);
    if (el.dataset.q === 'type' && q.autoTitle && !(q.vars || []).length && +q.points === (q.type === 'numerical' ? 1 : 4)) q.points = q.type === 'numerical' ? 4 : 1; // a fresh question: 4 points for a calculation, 1 for the rest
    if (el.dataset.q === 'image.mode' && q.image.mode === 'template' && !DIAGRAMS[q.image.template]) q.image.template = 'inclined-plane';
    if (el.dataset.q === 'image.size' && q.image) delete q.image.w; // picking a size here replaces a size dragged on the preview
    // typing: save now, but redraw the question list and live sample once typing pauses
    S.dirty = true; saveSoon(); clearTimeout(S.edT);
    const listField = /^(title|topic|type|level|points|standards|chapters|lesson)$/.test(el.dataset.q);
    S.edT = setTimeout(() => { if (listField) renderSidebar(); renderSample(); }, el.tagName === 'SELECT' || el.type === 'checkbox' ? 0 : 160);
    if (el.hasAttribute('data-rerender') || el.dataset.q === 'image.src') rerenderKeepFocus(el);
    else if (/^boxes\.list\./.test(el.dataset.q)){ const pv = $('#editor .boxprev'); if (pv) pv.outerHTML = boxPreviewHTML(q.boxes.list); }
    if (el.dataset.q === 'stem' && q.type === 'fill-blank'){ const hp = $('#blank-count'); if (hp) hp.textContent = `Blanks found: ${(String(q.stem).match(/\[\[[\s\S]+?\]\]/g) || []).length}. Version M always shows the word bank.`; }
    if (['title','topic','points'].includes(el.dataset.q)) renderFilters();
    if (['standards','title','topic','stem'].includes(el.dataset.q)) refreshStdChips();
    if (el.dataset.q === 'topic'){ clearTimeout(S.tpT); S.tpT = setTimeout(topicChipsRefresh, 400); }
    return;
  }
  if (el.dataset.c){
    boxKindSync(S.config, el.dataset.c, el.value);
    setPath(S.config, el.dataset.c, readVal(el));
    if (/\.inches$/.test(el.dataset.c)) blankNoteSync(el);
    if (el.dataset.c === 'preview.scale'){ const l = $('#scale-lab'); if (l) l.textContent = el.value + '%'; regen(); saveSoon(); renderPreview(); return; }
    const structural = el.type === 'checkbox' || el.tagName === 'SELECT';
    regen(); saveSoon();
    if (structural && $('#cfg-panel').contains(el)) renderCfg();
    else if (/^boxes\./.test(el.dataset.c)){ const pv = $('#cfg-panel .boxprev'); if (pv) pv.outerHTML = boxPreviewHTML(S.config.boxes); }
    if (structural) renderToolbar();
    renderPreview();
    return;
  }
  if (el.dataset.u){ S.ui[el.dataset.u] = el.value; if (el.dataset.u === 'ftopic') renderTopicFilter(); if (S.ui.ws === 'lib') renderLibSide(); else renderSidebar(); saveSoon(); return; }
  if (el.dataset.l){ const e = libEntry(); if (!e) return; e[el.dataset.l] = el.value;
    if (el.dataset.l === 'title'){ if (e.config) e.config.saveName = el.value; if (S.ui.libId === e.id) S.config.saveName = el.value; } S.statsDirty = true; saveSoon(); renderLibSide(); return; }
  if (el.dataset.d){ S.ui[el.dataset.d] = el.value; saveSoon(); renderData(); return; }
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset.assign !== undefined){ S.config.assign = S.config.assign || {}; if (el.value) S.config.assign[el.dataset.assign] = el.value; else delete S.config.assign[el.dataset.assign]; afterCfgChange(false); return; }
  if (el.id === 'g-roster' && el.value === '__rosters'){ el.value = S.ui.groster || ''; return ACT.rosters(); }
  if (el.id === 'g-roster'){ S.ui.groster = el.value; saveSoon(); renderGrade(); return; }
  if (el.id === 'g-test' || el.id === 'g-copy'){ switchGradeTest(el.value); return; }
  if (el.id === 'lib-print-scope'){ S.ui.libScope = el.value; saveSoon(); return; }
  if (el.id === 'lib-duplex'){ S.ui.duplex = el.checked; saveSoon(); return; }
  if (el.id === 'print-scope'){ S.ui.printScope = el.value; saveSoon(); return; }
  if (el.id === 'tb-level'){ setCourseLevel(el.value); return; }
  if (el.id === 'sheet-key'){ S.ui.sheetKey = el.checked; saveSoon(); renderPreview(); return; }
  if (el.id === 'key-compact'){ if (el.checked) S.config.keyStyle = 'table'; else delete S.config.keyStyle; afterCfgChange(true); return; }
  if (el.id === 'logo-file'){ const f = el.files[0]; el.value = ''; if (!f) return; if (!f.type.startsWith('image/')){ toast('That file is not an image', 'error'); return; }
    readImage(f).then(url => { S.config.header = S.config.header || {}; S.config.header.logo = url; afterCfgChange(true); toast('Logo added', 'success'); }).catch(() => toast('Could not read that image', 'error')); return; }
  if (el.matches('[data-varname]')){
    const inPv = pvDraft && el.closest('.pv-form'), q = inPv ? pvDraft.q : curQ(), a = el.dataset.old, b = el.value.trim();
    if (q && a && b && a !== b && VAR_NAME_RE.test(a) && VAR_NAME_RE.test(b)){ const n = renameRefs(q, a, b); el.dataset.old = b; if (inPv) pvRefresh(el); else afterBankChange(true); if (n) toast(`Renamed ${a} to ${b} in ${n} place${n === 1 ? '' : 's'}`); }
  }
});
document.addEventListener('keydown', e => {
  const el = e.target;
  if (el.isContentEditable && el.dataset.edit !== undefined && e.key === 'Enter' && el.dataset.edit !== 'directions' && !/instructions$/.test(el.dataset.edit)){ e.preventDefault(); el.blur(); }
});
document.addEventListener('focusout', e => {
  const el = e.target;
  if (el.isContentEditable && el.dataset.edit !== undefined && S.inlineDirty){ S.inlineDirty = false; regen(); renderCfg(); renderPreview(); }
});
$('#img-file').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; const toPv = !!(S.imgTo && pvDraft && S.imgTo === pvDraft.q), q = toPv ? pvDraft.q : curQ(); S.imgTo = null; if (!f || !q) return;
  if (!f.type.startsWith('image/')){ toast('That file is not an image', 'error'); return; }
  try {
    const url = await readImage(f);
    if (url.length > (DB.mode === 'idb' ? 8 : 2.5) * 1024 * 1024 && !await confirmBox('Large image', `Even after shrinking, this image is about ${(url.length * 0.75 / 1048576).toFixed(1)} MB. Big pictures fill browser storage quickly${DB.mode === 'local' ? ' (this browser only allows about 5 MB)' : ''} and make backups larger. Use it anyway?`, 'Use image')) return;
    q.image = Object.assign({caption:'', size:'medium'}, q.image, {mode:'upload', src:url}); if (toPv) pvRefresh(); else afterBankChange(true); toast(toPv ? 'Image attached. Save to keep it.' : 'Image attached', 'success');
  } catch { toast('Could not read that image', 'error'); }
});
window.addEventListener('resize', () => { if (S.ui.ws === 'gen' && !behindBoard()) fitPaper(); });

/* ---------- bank packs ---------- */
const usedCount = id => S.history.filter(h => (h.ids || []).includes(id)).length;

/* ---------- Workspace 3: grading ---------- */
const gradeVer = () => S.gen.find(g => g.letter === S.ui.gver) || S.gen[0];
const gradeKey = v => `${S.config.seed}|${v.letter}`;
const gradeItems = v => v.sections.flatMap(x => x.items);
function gradeBook(){ const v = gradeVer(); const k = gradeKey(v); if (!S.grades[k]) S.grades[k] = {students:[], sig:gradeItems(v).map(it => it.id).join(',')}; return S.grades[k]; }
/* Scoring adjustments: fix a wrong key, accept another answer, give full credit, or drop a question. Kept per test seed, or '*' for every test. */
const adjOf = (seed, id) => (S.adj[seed] && S.adj[seed][id]) || (S.adj['*'] && S.adj['*'][id]) || null;
function adjItem(it, a){
  if (!a || a.mode !== 'rekey') return it;
  if (it.type === 'true-false') return Object.assign({}, it, {answer:!!a.tf});
  if (it.options) return Object.assign({}, it, {options:it.options.map(o => Object.assign({}, o, {correct:(a.key || []).includes(o.ri)}))});
  return it;
}
function scoreAt(seed, it, resp, over){
  const a = adjOf(seed, it.id); if (!a) return scoreItem(it, resp, over);
  if (a.mode === 'drop') return {pts:0, max:0, state:'dropped'};
  if (a.mode === 'full') return {pts:it.points, max:it.points, state:'right', manual:true};
  let r = scoreItem(adjItem(it, a), resp, over);
  if (a.mode === 'alt' && r.state !== 'right' && String(resp ?? '').trim() && (over == null || over === '')){
    const full = {pts:it.points, max:it.points, state:'right'};
    if (it.type === 'true-false') r = full;
    else if (it.type === 'multiple-choice'){ const l = lettersIn(String(resp))[0]; if (it.options.some(o => o.letter === l && (a.alt || []).includes(o.ri))) r = full; }
  }
  return r;
}
const gTotal = (v, seed) => Math.round(gradeItems(v).reduce((a, it) => a + ((adjOf(seed || S.config.seed, it.id) || {}).mode === 'drop' ? 0 : it.points), 0) * 100) / 100;
const ADJ_LABEL = {rekey:'Key changed', alt:'Two answers accepted', full:'Full credit for all', drop:'Dropped'};
function studentScore(v, st, seed){
  const items = gradeItems(v), sd = seed || S.config.seed; let pts = 0, total = 0;
  const per = items.map(it => { const r = scoreAt(sd, it, st.resp[it.num], st.over[it.num]); pts += r.pts; total += r.max; return r; });
  return {pts:Math.round(pts * 100) / 100, per, total:Math.round(total * 100) / 100};
}
/* ---------- Quick entry: a whole student's answers in one line ---------- */
function parseQuick(items, text){
  const toks = String(text || '').trim().split(/[\s,]+/).filter(Boolean), resp = {}; let i = 0;
  for (const it of items){
    if (i >= toks.length) break;
    let t = toks[i];
    if ((it.type === 'multiple-choice' || it.type === 'true-false') && /^[A-Za-z]{2,}$/.test(t) && !/^(true|false)$/i.test(t)){ resp[it.num] = t[0].toUpperCase(); toks[i] = t.slice(1); continue; }
    if (it.type === 'true-false') t = /^t/i.test(t) ? 'T' : /^f/i.test(t) ? 'F' : t;
    else if (['multiple-choice', 'multi-select', 'matching', 'ranking'].includes(it.type)) t = t.toUpperCase();
    resp[it.num] = t; i++;
  }
  return {resp, filled:Object.keys(resp).length, extra:toks.slice(i).filter(Boolean).length};
}
const GT_SHORT = {'multiple-choice':'MC', 'true-false':'T/F', 'multi-select':'Multi', numerical:'Calc', 'fill-blank':'Fill-in', 'label-diagram':'Labels', matching:'Match', ranking:'Rank', 'short-answer':'Short'};
// A made-up line of answers in this test's own order, to show the format
function quickExample(items){
  const out = []; let run = '', k = 0; const flush = () => { if (run){ out.push(run); run = ''; } };
  items.forEach(it => { k++; const len = a => Math.max(1, (a || []).length);
    if (it.type === 'multiple-choice'){ run += 'BDAC'[k % 4]; return; }
    if (it.type === 'true-false'){ run += 'TF'[k % 2]; return; }
    flush();
    if (it.type === 'numerical') out.push((it.parts || []).slice(0, 5).map((p, j) => p.kind === 'choice' ? 'B' : p.kind === 'short' ? '2' : ['12.5', '3.2', '0.48', '27', '9.1'][j]).join(';') || '12.5');
    else if (it.type === 'fill-blank') out.push(['ampere', 'volt', 'ohm', 'watt', 'joule'].slice(0, len(it.blanks)).join(';'));
    else if (it.type === 'matching') out.push('CADBFEHG'.slice(0, Math.max(2, Math.min(8, len(it.left)))));
    else if (it.type === 'ranking') out.push('BADCFEHG'.slice(0, Math.max(2, Math.min(8, len(it.items)))));
    else if (it.type === 'multi-select') out.push('AC');
    else if (it.type === 'short-answer') out.push(String(Math.max(1, Math.round((+it.points || 2) * 2 / 3))));
    else if (it.type === 'label-diagram') out.push(['weight', 'normal', 'friction', 'tension', 'applied'].slice(0, len(it.labels)).join(';'));
    else out.push('A');
  });
  flush(); return out.join(' ');
}
function quickHTML(v, bk, items){
  const nextIdx = Math.max(0, bk.students.findIndex(st => !Object.values(st.resp).some(x => String(x).trim())));
  const sel = S.ui.gqIdx != null && S.ui.gqIdx <= bk.students.length ? S.ui.gqIdx : (bk.students.length ? nextIdx : bk.students.length);
  const n = (a, one, many) => { const k = (a || []).length; return k > 1 ? `${k} ${many}` : one; };
  const short = it => it.type === 'numerical' ? (it.parts.some(p => p.kind && p.kind !== 'calc') ? it.parts.map(p => p.kind === 'choice' ? 'letter' : p.kind === 'short' ? 'points' : 'number').join('; ') : n(it.parts, 'number', 'numbers')) : it.type === 'fill-blank' ? n(it.blanks, 'word', 'words') : it.type === 'matching' ? n(it.left, 'letters', 'letters') : it.type === 'ranking' ? n(it.items, 'letters', 'letters') : it.type === 'label-diagram' ? n(it.labels, 'word', 'words')
    : ({'multiple-choice':'letter', 'true-false':'T/F', 'multi-select':'letters', 'label-diagram':'labels', 'short-answer':'points earned'})[it.type] || '';
  return `<div class="card gq-card"><div class="card-h py-2"><span>Quick entry</span><span class="help">Type one student’s answers in order, then press Enter. <button class="linkbtn" data-act="g-howto">How to type answers</button></span></div><div class="card-b grid gap-2">
    <div class="flex flex-wrap gap-2 items-center"><input class="inp" id="gq-st" list="gq-names" aria-label="Student: pick a name or type a new one" placeholder="Student’s name" autocomplete="off" style="width:220px" value="${sel < bk.students.length ? esc(bk.students[sel].name || 'Student ' + (sel + 1)) : ''}"><datalist id="gq-names">${bk.students.map((st, i) => `<option value="${esc(st.name || 'Student ' + (i + 1))}">${Object.values(st.resp).some(x => String(x).trim()) ? '✓ answers entered' : ''}</option>`).join('')}</datalist>
    <input class="inp mono flex-1" id="gq-in" style="min-width:260px" aria-label="Answers, typed in a row" placeholder="e.g. ${esc((x => x.length > 6 ? x.slice(0, 6).join(' ') + ' …' : x.join(' '))(quickExample(items).split(' ')))}" autocomplete="off" spellcheck="false"></div>
    <div class="help" id="gq-prev">Order: ${items.map(it => `${it.num}: ${short(it)}`).join(' · ')}.</div></div></div>`;
}
function wireQuick(v, bk, items){
  const st = $('#gq-st'), inp = $('#gq-in'), prev = $('#gq-prev'); if (!inp) return;
  const base = prev.innerHTML;
  const who = () => { const t = st.value.trim().toLowerCase(); return t ? bk.students.findIndex((s, i) => (s.name || 'Student ' + (i + 1)).toLowerCase() === t) : -1; };
  st.onchange = () => { const i = who(); S.ui.gqIdx = i < 0 ? bk.students.length : i; if (i >= 0) inp.focus(); };
  st.onkeydown = e => { if (e.key === 'Enter'){ e.preventDefault(); inp.focus(); } };
  inp.oninput = () => { if (!inp.value.trim()){ prev.innerHTML = base; return; } const r = parseQuick(items, inp.value);
    prev.innerHTML = `${r.filled} of ${items.length} answers${r.extra ? ` · <b style="color:var(--hot)">${r.extra} extra</b>` : ''}: ` + items.map(it => `<span class="mono">${it.num}:${r.resp[it.num] != null ? esc(r.resp[it.num]) : '<b style="color:var(--hot)">?</b>'}</span>`).join(' '); };
  inp.onkeydown = e => { if (e.key !== 'Enter') return; e.preventDefault(); if (!inp.value.trim()) return;
    const r = parseQuick(items, inp.value); let i = who();
    if (i < 0){ bk.students.push({name:st.value.trim() || `Student ${bk.students.length + 1}`, resp:{}, over:{}, steps:{}}); i = bk.students.length - 1; }
    const s = bk.students[i]; s.resp = r.resp; s.over = {}; s.steps = {};
    const sc = studentScore(v, s); S.ui.gqIdx = i + 1 < bk.students.length ? i + 1 : bk.students.length;
    saveSoon(); renderGrade(); toast(`${s.name || 'Student'}: ${fmtNum(sc.pts)} / ${fmtNum(sc.total)}${r.filled < items.length ? ` (${items.length - r.filled} blank)` : ''}`, 'success');
    const ni = $('#gq-in'); if (ni) ni.focus(); };
}
// The test to grade: one entry per test (copies of one test for several periods or courses are one test), then which copy
function gTestPickHTML(saved, cur){
  const fams = typeof libFamilies === 'function' ? libFamilies(saved) : saved.map(e => ({es:[e], title:e.title})), curG = cur && fams.find(G => G.es.includes(cur));
  const pick = G => G.es.find(e => e === cur) || G.es.find(e => e.config.period && e.config.period === S.config.period) || G.es.find(e => !e.archived) || G.es[0];
  const opt = G => { const e = pick(G), one = G.es.length === 1, d = G.es.map(x => String(x.given || x.date || '')).sort().pop();
    return `<option value="${esc(e.id)}"${G === curG ? ' selected' : ''}>${esc(G.title)}${one && e.className ? ' · ' + esc(e.className) : ''}${d ? ' · ' + esc(fmtDate(d)) : ''}</option>`; };
  const t = `<label class="fld"><span class="fld-l">Test</span><select class="inp" id="g-test" aria-label="Test to grade" title="${esc(curG ? curG.title : (S.config.title || 'Untitled test'))}">${cur ? '' : `<option value="" selected>${esc(S.config.title || 'Untitled test')} (in the generator, not saved)</option>`}${fams.map(opt).join('')}</select></label>`;
  if (!curG || curG.es.length < 2) return t;
  return t + `<label class="fld"><span class="fld-l">Copy</span><select class="inp" id="g-copy" aria-label="Which period’s copy" title="Each period’s copy has its own numbers, keys and grades">${curG.es.map(e => `<option value="${esc(e.id)}"${e === cur ? ' selected' : ''}>${esc(libCopyLab(e))}${e.archived ? ' (archived)' : ''}${e.className ? ' · ' + esc(e.className) : ''}</option>`).join('')}</select></label>`;
}
function renderGrade(){
  const v = gradeVer(), side = $('#grade-side'), main = $('#grade-main');
  if (!v || !v.count){ side.innerHTML = ''; main.innerHTML = `<div class="card card-b max-w-xl"><p class="m-0"><b>No exam to grade yet.</b> Set one up in the Test generator first.</p></div>`; return; }
  const bk = gradeBook(), items = gradeItems(v), has = bk.students.length > 0; // tools for scores (curve, links, export) show once a student has answers
  const saved = S.history.filter(e => e.config), cur = libById(S.ui.libId);
  if (!S.rosters.some(r => r.id === S.ui.groster) && S.config.period){ const ro = rosterForPeriod(S.config.period); if (ro) S.ui.groster = ro.id; } // a period's test starts on that period's class
  side.innerHTML = `${gTestPickHTML(saved, cur)}
    ${typeof perList === 'function' && perList().length > 1 ? `<div class="fld"><label class="fld-l" for="g-code">Code on the paper</label><div class="flex gap-2"><input class="inp" id="g-code" placeholder="For example ${esc(perSlug(perList()[0].p))}-B" autocomplete="off" style="text-transform:uppercase" value="${S.config.period ? esc(perSlug(S.config.period) + '-' + v.letter) : ''}" data-enter-act="g-code"><button class="btn" data-act="g-code">Open</button></div></div>` : ''}
    <div class="fld"><span class="fld-l">Version</span><div class="seg" role="group" aria-label="Version">${S.gen.map(g => `<button data-act="g-ver" data-v="${g.letter}" aria-pressed="${g.letter === v.letter}">${S.gen.length > 3 ? '' : 'Version '}${g.letter}</button>`).join('')}</div></div>
    <div class="card card-b grid gap-2 bx-cta"><button class="btn primary w-full" data-act="bx-open">Grade papers box by box</button><span class="help">Type a name, pick the version, and score each work box.${has ? ' <button class="underline" data-act="bx-report">Where points were lost</button>' : ''}</span></div>
    ${has ? `<div class="card card-b grid gap-2"><button class="btn w-full" data-act="g-curve">Curve scores…</button>${curveOf(S.config.seed) ? `<span class="chip crv-chip" title="Raw scores are kept">${esc(curveChip(curveOf(S.config.seed)))}</span>${curveStaleHere() ? '<span class="help crv-stale" style="color:#b45309">Scores changed since this curve was set. Open Curve scores and press Apply to recalculate.</span>' : ''}` : '<span class="help">Raise every score after a hard test. Raw scores are kept.</span>'}</div>` : ''}
    <div class="phone-only card card-b"><b>Scanning sheets on this phone?</b><p class="help m-0 my-1">The phone scanner reads bubble sheets here and makes short codes to paste into EZA Physics on your computer.</p><button class="btn primary w-full" data-act="phone-scan">Open the phone scanner</button></div>
    <div class="card card-b grid gap-2"><label class="fld"><span class="fld-l">Class</span><select class="inp w-full" id="g-roster"><option value="">${S.rosters.length ? 'Choose a class…' : 'No classes yet'}</option>${S.rosters.map(r => `<option value="${esc(r.id)}"${S.ui.groster === r.id ? ' selected' : ''}>${esc(r.name)} (${r.students.length})</option>`).join('')}<option value="__rosters">${S.rosters.length ? 'Add or edit classes…' : 'Add a class…'}</option></select></label>
      ${S.rosters.length ? `<button class="btn${bk.students.length ? '' : ' primary'}" data-act="g-fill" title="Add a row for every student in the class">Add the class’s names</button>` : ''}</div>
    <div class="grid gap-2">
      ${menuHTML('Enter answers', [['g-add', '+ Add a student row', 'Type answers in the table or use Quick entry above it'], ['g-scan', 'Scan bubble sheets…', 'Photos from a scanner, webcam or this device'], ['g-phone', 'Paste phone scans…', 'Scan with your phone, then paste the codes here'], ['g-import', 'Import Google Forms / LMS results…', 'A CSV with one row per student']].concat(bk.students.length ? [['-', 'Start over'], ['g-clear', 'Clear this version…', 'Remove every student’s answers for this version']] : []))}
      <div class="g-menus">${menuHTML('Print', [['g-scan', 'Bubble sheets…', 'Blank, or one per student with names'], ['g-corr', 'Corrections handouts', 'One page per student with the questions they missed'], ['bx-feedback', 'Feedback pages, box by box', 'One page per student: every box, the points earned and why'], ['g-report', 'Student progress reports', 'One page each: score by standard and unit, what to practice']])}
      ${has ? menuHTML('Student links', [['g-mpl', 'Practice links for missed questions…', 'One link per student, with new numbers, for Google Classroom'], ['g-cstudy', 'Correction links…', 'Redo each missed problem with new numbers and step-by-step help'], ['g-study', 'Study link for this test…', 'Opens the study hub on the topics each student (or the class) missed']]) : ''}</div>
      ${has ? '<button class="btn" data-act="g-gradebook" title="Google Classroom, PowerSchool, Infinite Campus, Skyward, or every question">Export to gradebook…</button>' : ''}</div>
    <details class="card card-b g-checks"${GRADE_OPTS.units || GRADE_OPTS.sig ? ' open' : ''}><summary><b>Check units and sig figs</b>${GRADE_OPTS.units || GRADE_OPTS.sig ? ' <span class="chip">on</span>' : ''}</summary><div class="grid gap-2 mt-2"><span class="help">For typed number answers like “12.4 m/s”. A right number with a problem keeps partial credit, and the cell shows why when you point at it.</span>
      <label class="tog"><input type="checkbox" data-gc="units"${GRADE_OPTS.units ? ' checked' : ''}>Units must match the key</label><label class="fld"><span class="fld-l">Take off for missing or wrong units</span><select class="inp" data-gc="unitPen">${[10, 25, 50, 100].map(n => `<option value="${n}"${+GRADE_OPTS.unitPen === n ? ' selected' : ''}>${n}% of that part</option>`).join('')}</select></label>
      <label class="tog"><input type="checkbox" data-gc="sig"${GRADE_OPTS.sig ? ' checked' : ''}>Significant figures (answers keyed by sig figs)</label><label class="fld"><span class="fld-l">Allowed difference</span><select class="inp" data-gc="sigTol"><option value="0"${+GRADE_OPTS.sigTol === 0 ? ' selected' : ''}>Must match exactly</option><option value="1"${+GRADE_OPTS.sigTol === 1 ? ' selected' : ''}>Within one sig fig</option></select></label><label class="fld"><span class="fld-l">Take off for sig figs</span><select class="inp" data-gc="sigPen">${[5, 10, 25, 50].map(n => `<option value="${n}"${+GRADE_OPTS.sigPen === n ? ' selected' : ''}>${n}% of that part</option>`).join('')}</select></label></div></details>
`;
  $$('[data-gc]', side).forEach(x => x.addEventListener('change', () => { GRADE_OPTS[x.dataset.gc] = x.type === 'checkbox' ? x.checked : +x.value; S.ui.gradeOpts = Object.assign({}, GRADE_OPTS); S.statsDirty = true; saveSoon(); renderGrade(); }));
  const stale = bk.sig && bk.sig !== items.map(it => it.id).join(',');
  let h = stale ? `<div class="warn-box">This version’s questions changed after these responses were entered. Scores use the current version.</div>` : '';
  h += quickHTML(v, bk, items);
  const cvOn = curveOf(S.config.seed);
  h += `<div class="card" style="overflow:auto;max-height:62vh" tabindex="0" role="region" aria-label="Student answers"><table class="gtab"><thead><tr><th class="gname">Student</th>${items.map(it => `<th title="${esc(it.title)}">${it.num}<div class="help" style="font-weight:500;white-space:nowrap">${GT_SHORT[it.type] || ''} · ${fmtNum(it.points)} pt${it.points === 1 ? '' : 's'}</div>${(a => a ? `<button class="adj-tag" data-act="fix-q" data-id="${esc(it.id)}" data-seed="${esc(S.config.seed)}" title="Scoring was adjusted. Click to change.">${ADJ_LABEL[a.mode]}</button>` : '')(adjOf(S.config.seed, it.id))}</th>`).join('')}<th>Total / ${fmtNum(gTotal(v))}</th><th>%</th>${cvOn ? `<th class="crv-th">Curved<div class="help" style="font-weight:500;white-space:nowrap"><button class="adj-tag" data-act="g-curve" title="Change or remove the curve">${esc(curveLabel(cvOn))}</button></div></th>` : ''}<th></th></tr></thead><tbody>`;
  h += bk.students.length ? bk.students.map((st, ri) => { const sc = studentScore(v, st);
    return `<tr><td class="gname"><input class="inp" data-g="name" data-r="${ri}" value="${esc(st.name)}" placeholder="Student name" style="min-height:30px;padding:3px 8px;font-size:13.5px"></td>${items.map((it, j) => { const r = sc.per[j], hasRub = ['numerical','short-answer'].includes(it.type) || it.rubric.length;
      return `<td><div class="gcell s-${r.state}${r.manual ? ' s-manual' : ''}${r.notes ? ' s-note' : ''}" data-cell="${ri}-${it.num}"${r.notes ? ` title="${esc(r.notes.join('; '))}"` : ''}><input data-g="resp" data-r="${ri}" data-n="${it.num}" value="${esc(st.resp[it.num] ?? '')}" placeholder="${esc(responseHint(it).split(' (')[0])}" title="${esc(responseHint(it))}">${hasRub ? `<button class="gbtn${st.over[it.num] != null ? ' on' : ''}" data-act="g-rubric" data-r="${ri}" data-n="${it.num}" title="Score with the rubric">✓</button>` : ''}<span class="gpts">${fmtNum(r.pts)}</span></div></td>`; }).join('')}<td class="font-semibold" data-tot="${ri}">${fmtNum(sc.pts)}</td><td data-pct="${ri}">${sc.total ? Math.round(sc.pts / sc.total * 100) : 0}%</td>${cvOn ? `<td data-cpct="${ri}" class="font-semibold">${cvGraded(st) ? cvPctTxt(curvedScore(v, st).cpct) : ''}</td>` : ''}<td>${delBtn('g-del', ri, 'Remove student', `data-r="${ri}"`)}</td></tr>`; }).join('')
    : `<tr><td class="gname help" colspan="${items.length + (cvOn ? 5 : 4)}">No students yet. Add one, or paste the whole class.</td></tr>`;
  h += `</tbody><tfoot id="g-foot">${gradeFootRows(v, bk, items)}</tfoot></table></div><div id="grade-analysis"></div>`;
  main.innerHTML = h; wireQuick(v, bk, items);
  renderAnalysis();
  if (typeof gcAfter === 'function') gcAfter(side, main); // a test given in several periods is graded by class
}
function gradeInput(el){
  const v = gradeVer(), bk = gradeBook(), ri = +el.dataset.r, st = bk.students[ri]; if (!st) return;
  if (el.dataset.g === 'name'){ st.name = el.value; saveSoon(); return; }
  const n = +el.dataset.n; st.resp[n] = el.value; delete st.over[n]; delete st.steps[n]; if (st.bx) delete st.bx[n];
  const sc = studentScore(v, st), items = gradeItems(v), j = items.findIndex(it => it.num === n), r = sc.per[j];
  const cell = el.closest('.gcell'); cell.className = `gcell s-${r.state}${r.notes ? ' s-note' : ''}`; if (r.notes) cell.title = r.notes.join('; '); else cell.removeAttribute('title'); $('.gpts', cell).textContent = fmtNum(r.pts); const gb = $('.gbtn', cell); if (gb) gb.classList.remove('on');
  $(`[data-tot="${ri}"]`).textContent = fmtNum(sc.pts); $(`[data-pct="${ri}"]`).textContent = (sc.total ? Math.round(sc.pts / sc.total * 100) : 0) + '%';
  const cpc = $(`[data-cpct="${ri}"]`); if (cpc) cpc.textContent = cvGraded(st) ? cvPctTxt(curvedScore(v, st).cpct) : '';
  saveSoon(); renderAnalysis(); gradeFootRefresh();
}
function renderAnalysis(){
  const v = gradeVer(), bk = gradeBook(), box = $('#grade-analysis'); if (!box) return;
  const pl = typeof poolAnalysis === 'function' ? poolAnalysis(box) : {bar:''}; if (pl === true) return; // every version and period pooled (gradeclass.js)
  const items = gradeItems(v), sts = bk.students.filter(st => Object.values(st.resp).some(x => String(x).trim()) || Object.keys(st.over).length);
  if (!sts.length){ box.innerHTML = pl.bar + emptyState('chart', 'Item analysis', 'Once you enter answers above, you’ll see which questions were hardest, which wrong answers were popular, and which questions separate strong from weak.', '', ['#64d2ff', '#1aa5e0']); return; }
  const scores = sts.map(st => studentScore(v, st)), tot = scores.map(x => x.pts).sort((a, b) => a - b);
  const avg = tot.reduce((a, b) => a + b, 0) / tot.length, med = tot.length % 2 ? tot[(tot.length - 1) / 2] : (tot[tot.length / 2 - 1] + tot[tot.length / 2]) / 2;
  const vt = gTotal(v), pc = x => vt ? Math.round(x / vt * 100) : 0;
  const cv = curveOf(S.config.seed), cps = cv ? sts.map(st => curvedScore(v, st).cpct) : [], cvAvg = cps.length ? cps.reduce((a, b) => a + b, 0) / cps.length : 0;
  const cvSub = {Average:cv ? `Curved ${cvPctTxt(cvAvg)}` : '', Range:cv ? `Curved ${cvPctTxt(Math.min(...cps))} to ${cvPctTxt(Math.max(...cps))}` : ''};
  let h = pl.bar + `<div class="grid grid-cols-2 sm:grid-cols-4 gap-3">${[['Students', sts.length], ['Average', `${fmtNum(Math.round(avg * 10) / 10)} (${pc(avg)}%)`], ['Median', `${fmtNum(med)} (${pc(med)}%)`], ['Range', `${fmtNum(tot[0])} to ${fmtNum(tot[tot.length - 1])}`]].map(([l, x]) => `<div class="card card-b"><div class="help flex items-center gap-2">${l}${l === 'Average' ? ` <button class="btn sm" style="min-height:24px;padding:0 8px" data-act="g-curve" title="Curve scores">Curve…</button>` : ''}</div><div class="text-[20px] font-bold">${x}</div>${cvSub[l] ? `<div class="help crv-sub" title="${esc(curveLabel(cv))}">${cvSub[l]}</div>` : ''}</div>`).join('')}</div>`;
  const rows = items.map((it, j) => {
    const per = scores.map(sc => sc.per[j]), earned = per.reduce((a, r) => a + r.pts, 0), p = it.points ? earned / (it.points * per.length) : 0;
    let dist = '';
    if (['multiple-choice','true-false','multi-select'].includes(it.type)){
      const cnt = {}; sts.forEach(st => { const k = String(st.resp[it.num] ?? '').trim().toUpperCase().replace(/[^A-Z]/g, '').slice(0, it.type === 'true-false' ? 1 : 8) || '—'; cnt[k] = (cnt[k] || 0) + 1; });
      const ik = adjItem(it, adjOf(S.config.seed, it.id)), right = ik.type === 'true-false' ? (ik.answer ? 'T' : 'F') : ik.options.filter(o => o.correct).map(o => o.letter).join('');
      const mkOf = k => { const o = ik.type === 'multiple-choice' && k.length === 1 ? ik.options.find(x => x.letter === k) : null; return o && !o.correct && o.mk ? o.mk : ''; };
      dist = `<div class="dist">${Object.keys(cnt).sort().map(k => `<span class="${k === right ? 'ok' : ''}"${mkOf(k) ? ` title="Choice ${esc(k)}: ${esc(mkOf(k))}"` : ''}>${esc(k)}: ${cnt[k]}${mkOf(k) ? ` · ${esc(mkOf(k))}` : ''}</span>`).join('')}</div>`;
    }
    dist += gradeGroupsHTML(v, it, sts, j);
    return {it, p, dist, right:per.filter(r => r.state === 'right').length, n:per.length, dropped:per.length && per[0].state === 'dropped'};
  }).filter(r => !r.dropped);
  const sorted = S.ui.gsort === 'hard' ? rows.slice().sort((a, b) => a.p - b.p) : rows;
  h += `<div class="card"><div class="card-h py-2"><span class="flex items-center gap-2">Item analysis <button class="btn sm" data-act="class-view" title="Full-screen results without student names, to show the class">Show the class</button>${typeof plData === 'function' ? '<button class="btn sm" data-act="rt-day" title="Write the weakest topics into a lesson plan as a reteach day">Plan a reteach day</button>' : ''}</span><span class="seg"><button data-act="g-sort" data-v="num" aria-pressed="${S.ui.gsort !== 'hard'}">By number</button><button data-act="g-sort" data-v="hard" aria-pressed="${S.ui.gsort === 'hard'}">Hardest first</button></span></div><div class="card-b grid gap-2">`;
  h += sorted.map(r => `<div class="grid grid-cols-[2.2em_minmax(0,1.4fr)_minmax(0,1fr)_auto] gap-3 items-center"><b>${r.it.num}.</b><div class="min-w-0"><div class="flex items-center gap-2 min-w-0"><span class="truncate">${esc(r.it.title)}</span><button class="btn sm ghost" style="min-height:24px;padding:0 8px;flex:none" data-act="fix-q" data-id="${esc(r.it.id)}" data-seed="${esc(S.config.seed)}" title="Change the key, accept another answer, give credit or drop it">Fix scoring</button></div><div class="help">${TYPE_LABEL[r.it.type]}${r.it.level ? ' · ' + LEVEL_LABEL[r.it.level] : ''}${r.it.standards ? ' · ' + esc(r.it.standards) : ''}</div>${r.dist}</div><div class="bar${r.p < 0.5 ? ' lo' : ''}"><span style="width:${Math.round(r.p * 100)}%"></span></div><span class="text-[13px] whitespace-nowrap">${Math.round(r.p * 100)}% · ${r.right}/${r.n} full${r.p < 0.5 ? ' · <b class="tx-bad">reteach</b>' : ''}</span></div>`).join('');
  h += `</div></div>`;
  const byStd = {}; rows.forEach(r => String(r.it.standards || '').split(',').map(x => x.trim()).filter(Boolean).forEach(sd => { (byStd[sd] = byStd[sd] || []).push(r.p); }));
  if (Object.keys(byStd).length) h += `<div class="card"><div class="card-h py-2"><span>By standard</span></div><div class="card-b grid gap-2">${Object.keys(byStd).sort().map(sd => { const a = byStd[sd].reduce((x, y) => x + y, 0) / byStd[sd].length; return `<div class="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto] gap-3 items-center"><span>${stdLabel(sd, 'block')}</span><div class="bar${a < 0.5 ? ' lo' : ''}"><span style="width:${Math.round(a * 100)}%"></span></div><span class="text-[13px]">${Math.round(a * 100)}%</span></div>`; }).join('')}</div></div>`;
  h += stdGridHTML(v, items, sts, scores);
  box.innerHTML = h;
}
ACT['g-sort'] = b => { S.ui.gsort = b.dataset.v; saveSoon(); renderAnalysis(); };
function scoresCSV(v, curved = true){
  const q = x => `"${String(x ?? '').replace(/"/g, '""')}"`, items = gradeItems(v), cv = curved ? curveOf(S.config.seed) : null;
  const rows = [['Student'].concat(items.map(it => `Q${it.num} (${fmtNum(it.points)})`), ['Total', 'Percent'], cv ? ['Curved percent', 'Curve'] : []).map(q).join(',')];
  gradeBook().students.forEach(st => { const sc = curvedScore(v, st); rows.push([st.name].concat(sc.per.map(r => r.pts), [sc.pts, sc.total ? Math.round(sc.pts / sc.total * 100) + '%' : ''], cv ? (cvGraded(st) ? [cvR1(sc.cpct), curveLabel(cv)] : ['', '']) : []).map(q).join(',')); });
  return rows.join('\r\n');
}
/* ---------- Import results from Google Forms or an LMS quiz export ---------- */
function parseCSV(text){
  const rows = [], t = String(text || '').replace(/^\uFEFF/, ''); let row = [], cell = '', q = false;
  const delim = (t.split(/\r?\n/)[0].match(/\t/g) || []).length > (t.split(/\r?\n/)[0].match(/,/g) || []).length ? '\t' : ',';
  for (let i = 0; i < t.length; i++){ const c = t[i];
    if (q){ if (c === '"'){ if (t[i + 1] === '"'){ cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === delim){ row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r'){ if (c === '\r' && t[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c; }
  if (cell !== '' || row.length){ row.push(cell); rows.push(row); }
  return rows.filter(r => r.some(x => String(x).trim()));
}
const normTxt = x => String(x || '').toLowerCase().replace(/<[^>]+>/g, '').replace(/[^a-z0-9.]+/g, '');
function convertAnswer(it, raw){
  let v = String(raw ?? '').trim(); if (!v) return '';
  const letterIn = (txt, os) => { const t = txt.trim(); const m = t.match(/^([A-Ha-h])[\).:]?$/) || t.match(/^([A-Ha-h])[\).:]\s/); if (m) return m[1].toUpperCase();
    const n = normTxt(t), o = (os || []).find(o => normTxt(o.plain) === n) || (os || []).find(o => n && normTxt(o.plain).startsWith(n)); return o ? o.letter : null; }, letterOf = txt => letterIn(txt, it.options);
  if (it.type === 'true-false') return /^t/i.test(v) ? 'T' : /^f/i.test(v) ? 'F' : v;
  if (it.type === 'multiple-choice') return letterOf(v) || v;
  if (it.type === 'multi-select'){ const whole = letterOf(v); if (whole) return whole; const parts = v.split(/;|,(?!\d)/).map(x => letterOf(x)).filter(Boolean); return parts.length ? [...new Set(parts)].sort().join('') : v; }
  const numIn = x => (x.replace(/,(?=\d{3}\b)/g, '').match(/-?\d*\.?\d+(e-?\d+)?/i) || [x])[0];
  if (it.type === 'numerical' && (it.parts || []).some(p => p.kind && p.kind !== 'calc')){ // each part on its own: a number, a choice letter, or a written answer (kept for grading by hand)
    const cells = v.split(/[;|]/); return it.parts.map((p, i) => { const x = String(cells[i] ?? '').trim(); if (!x) return ''; return p.kind === 'choice' ? letterIn(x, p.options) || x : p.kind === 'short' ? x : numIn(x); }).join(';'); }
  if (it.type === 'numerical') return v.replace(/,(?=\d{3}\b)/g, '').split(/[;|]/).map(x => (x.match(/-?\d*\.?\d+(e-?\d+)?/i) || [x])[0]).join(';');
  if (it.type === 'matching' || it.type === 'ranking') return v.toUpperCase().replace(/[^A-Z]/g, '');
  return v;
}
const META_COL = /^(timestamp|time|date|submitted|score|points|total|grade|email|e-mail|username|user|id|student id|sis|section|first name|last name|name|full name|student|student name|attempt|state|started on|completed|time taken)/i;
async function resultsImportDialog(){
  const v = gradeVer(); if (!v) return; const items = gradeItems(v);
  const t = await modal({title:`Import results, Version ${v.letter}`, wide:true,
    body:`<p class="help">Works with the responses from an EZA Physics Google Classroom quiz or any Google Form (Responses → ⋮ → Download responses), and with most other quiz exports. Parts of the same question (3a, 3b…) are joined automatically. One row per student, one column per question.</p>
      <input type="file" id="im-file" accept=".csv,.tsv,.txt" class="mb-2"><textarea class="inp mono" id="im-text" rows="9" placeholder="Paste the sheet here, including the header row"></textarea>`,
    onOpen:root => { $('#im-file', root).addEventListener('change', async e => { const f = e.target.files[0]; if (f) $('#im-text', root).value = await readFileText(f); }); },
    actions:[{label:'Cancel', value:null}, {label:'Next: match columns', kind:'primary', run:root => { const rows = parseCSV($('#im-text', root).value); if (rows.length < 2){ toast('Paste or choose a file with a header row and at least one student', 'error'); return false; } return joinPartColumns(rows); }}]});
  if (!t) return;
  const head = t[0].map(x => String(x).trim()), body = t.slice(1);
  const nameCols = head.map((h, i) => ({h, i})).filter(x => /name|student/i.test(x.h) && !/user/i.test(x.h));
  const first = head.findIndex(h => /^first/i.test(h)), last = head.findIndex(h => /^last/i.test(h));
  const emailCol = head.findIndex(h => /e-?mail|username/i.test(h));
  const qCols = head.map((h, i) => i).filter(i => !META_COL.test(head[i]) || head[i].length > 40);
  const defName = first >= 0 && last >= 0 ? 'fl' : nameCols.length ? String(nameCols[0].i) : emailCol >= 0 ? String(emailCol) : '0';
  const colOpts = sel => `<option value="">(leave blank)</option>` + head.map((h, i) => `<option value="${i}"${String(sel) === String(i) ? ' selected' : ''}>${esc(h.slice(0, 70) || 'Column ' + (i + 1))}</option>`).join('');
  const r = await modal({title:'Match columns to questions', wide:true,
    body:`<p class="help">I matched columns in order. Check each question, then import. Answers written out in words are turned into letters automatically.</p>
      <label class="fld mb-2"><span class="fld-l">Student name</span><select class="inp" id="im-name">${first >= 0 && last >= 0 ? `<option value="fl"${defName === 'fl' ? ' selected' : ''}>First name + Last name</option>` : ''}${head.map((h, i) => `<option value="${i}"${defName === String(i) ? ' selected' : ''}>${esc(h.slice(0, 70))}</option>`).join('')}</select></label>
      <div class="grid gap-1" style="max-height:46vh;overflow:auto">${items.map((it, j) => `<label class="grid grid-cols-[3em_minmax(0,1fr)_minmax(0,1.3fr)] gap-2 items-center"><b>${it.num}.</b><span class="truncate" title="${esc(it.title)}">${esc(it.title)} <span class="help">${TYPE_LABEL[it.type]}</span></span><select class="inp im-col" data-n="${it.num}">${colOpts(qCols[j] ?? '')}</select></label>`).join('')}</div>
      <label class="tog mt-2"><input type="checkbox" id="im-replace" checked>Update students already in this version (matched by name)</label>`,
    actions:[{label:'Cancel', value:null}, {label:`Import ${body.length} student${body.length === 1 ? '' : 's'}`, kind:'primary', run:root => ({name:$('#im-name', root).value, map:$$('.im-col', root).map(s => ({n:+s.dataset.n, c:s.value})), replace:$('#im-replace', root).checked})}]});
  if (!r) return;
  const bk = gradeBook(); let added = 0, updated = 0, words = 0;
  body.forEach(row => {
    const name = (r.name === 'fl' ? `${row[first] || ''} ${row[last] || ''}` : row[+r.name] || '').trim(); if (!name) return;
    const resp = {}; r.map.forEach(m => { if (m.c === '') return; const it = items.find(x => x.num === m.n), raw = row[+m.c]; const a = convertAnswer(it, raw); if (a !== String(raw ?? '').trim()) words++; resp[m.n] = a; });
    let st = r.replace ? bk.students.find(x => x.name.trim().toLowerCase() === name.toLowerCase()) : null;
    if (st){ Object.assign(st.resp, resp); updated++; } else { bk.students.push({name, resp, over:{}, steps:{}, sid:emailCol >= 0 ? String(row[emailCol] || '').trim() : ''}); added++; }
  });
  saveSoon(); renderGrade(); toast(`Imported ${added} new and updated ${updated} student${added + updated === 1 ? '' : 's'}${words ? `; ${words} answers converted to letters or numbers` : ''}`, 'success');
}

/* ---------- Gradebook export ---------- */
const GB_FORMATS = [['simple', 'Simple: Name, Points, Percent'], ['sis', 'PowerSchool, Infinite Campus, Skyward: Student ID, Last, First, Score'], ['classroom', 'Google Classroom (by email)'], ['detail', 'Every question (item detail)']];
function rosterIdFor(st){ if (st.sid) return st.sid; const r = S.rosters.find(x => x.name === st.className); return r && r.ids ? r.ids[st.name.trim().toLowerCase()] || '' : ''; }
function splitName(n){ n = String(n || '').trim(); if (n.includes(',')){ const [l, f] = n.split(',', 2); return {first:f.trim(), last:l.trim()}; } const p = n.split(/\s+/); return {first:p.slice(0, -1).join(' ') || p[0], last:p.length > 1 ? p[p.length - 1] : ''}; }
// Scores to read off while typing them into Google Classroom: one line per student, sorted the way Classroom sorts (last name)
function gradebookCopyText(kind, curved = true){
  const all = S.gen.flatMap(v => (S.grades[gradeKey(v)] || {students:[]}).students.filter(st => Object.values(st.resp).some(x => String(x).trim()) || Object.keys(st.over).length).map(st => ({st, sc:curvedScore(v, st)})));
  if (!all.length) return '';
  const cv = curved && curveOf(S.config.seed);
  return all.map(x => { const n = splitName(x.st.name); return {k:(n.last + ' ' + n.first).toLowerCase(), t:`${n.last}${n.last ? ', ' : ''}${n.first}\t${cv ? (kind === 'pct' ? cvR1(x.sc.cpct) : x.sc.cpts) : kind === 'pct' ? (x.sc.total ? Math.round(x.sc.pts / x.sc.total * 1000) / 10 : 0) : x.sc.pts}`}; }).sort((a, b) => a.k.localeCompare(b.k)).map(x => x.t).join('\n');
}
function gradebookCSV(fmt, kind, assign, curved = true){
  const q = x => `"${String(x ?? '').replace(/"/g, '""')}"`, rows = [], cv = curved ? curveOf(S.config.seed) : null;
  const all = S.gen.flatMap(v => (S.grades[gradeKey(v)] || {students:[]}).students.filter(st => Object.values(st.resp).some(x => String(x).trim()) || Object.keys(st.over).length).map(st => ({v, st, sc:curvedScore(v, st)})));
  const val = x => cv ? (kind === 'pct' ? cvR1(x.sc.cpct) : x.sc.cpts) : kind === 'pct' ? (x.sc.total ? Math.round(x.sc.pts / x.sc.total * 1000) / 10 : 0) : x.sc.pts;
  if (fmt === 'detail'){ const v = gradeVer(); return scoresCSV(v, curved); }
  if (fmt === 'simple'){ rows.push(['Student', 'Class', 'Version', 'Points', 'Out of', 'Percent'].concat(cv ? ['Curved points', 'Curved percent', 'Curve'] : []).map(q).join(',')); all.forEach(x => rows.push([x.st.name, x.st.className || '', x.v.letter, x.sc.pts, x.sc.total, x.sc.total ? Math.round(x.sc.pts / x.sc.total * 100) + '%' : ''].concat(cv ? [x.sc.cpts, cvR1(x.sc.cpct), curveLabel(cv)] : []).map(q).join(','))); }
  if (fmt === 'sis'){ rows.push(['Student ID', 'Last Name', 'First Name', assign].map(q).join(',')); all.forEach(x => { const n = splitName(x.st.name); rows.push([rosterIdFor(x.st), n.last, n.first, val(x)].map(q).join(',')); }); }
  if (fmt === 'canvas'){ rows.push(['Student', 'ID', 'SIS User ID', 'SIS Login ID', 'Section', assign].map(q).join(',')); rows.push(['Points Possible', '', '', '', '', kind === 'pct' ? 100 : cv && all.length ? all[0].sc.cout : all.length ? all[0].sc.total : gTotal(S.gen[0])].map(q).join(',')); all.forEach(x => { const n = splitName(x.st.name); rows.push([`${n.last}${n.last ? ', ' : ''}${n.first}`, '', rosterIdFor(x.st), '', x.st.className || '', val(x)].map(q).join(',')); }); }
  if (fmt === 'classroom'){ rows.push(['Last Name', 'First Name', 'Email Address', assign].map(q).join(',')); all.forEach(x => { const n = splitName(x.st.name); rows.push([n.last, n.first, /@/.test(rosterIdFor(x.st)) ? rosterIdFor(x.st) : '', val(x)].map(q).join(',')); }); }
  return {text:rows.join('\r\n'), n:all.length, missingIds:all.filter(x => !rosterIdFor(x.st)).length};
}
async function gradebookDialog(){
  if (!S.gen.length) return;
  const r = await modal({title:'Export to your gradebook', wide:true,
    body:`<p class="help">Exports every graded version of this test in one file. Scores already include any scoring fixes.</p>
      <label class="fld mb-2"><span class="fld-l">Format</span><select class="inp" id="gb-fmt">${GB_FORMATS.map(([k, l]) => `<option value="${k}"${S.ui.gbfmt === k ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
      <div class="grid sm:grid-cols-2 gap-3"><label class="fld"><span class="fld-l">Score as</span><select class="inp" id="gb-kind"><option value="pts">Points</option><option value="pct"${S.ui.gbkind === 'pct' ? ' selected' : ''}>Percent</option></select></label><label class="fld"><span class="fld-l">Assignment name</span><input class="inp" id="gb-name" value="${esc(S.config.title || 'Exam')}"></label></div>
      ${curveOf(S.config.seed) ? `<label class="fld mt-2"><span class="fld-l">Scores to export</span><select class="inp" id="gb-curve"><option value="curved" selected>Curved scores</option><option value="raw">Raw scores</option></select></label><p class="help m-0">Curve on this test: ${esc(curveLabel(curveOf(S.config.seed)))}. Raw scores stay in EZA Physics.</p>` : ''}
      <p class="help mt-2 m-0">Student IDs and emails come from your classes: in Manage classes, add them after the name, like “Ava Chen, 104233” or “Ava Chen, ava.chen@school.org”. Most gradebooks match students by ID, so check a few rows after importing.</p>`,
    actions:[{label:'Cancel', value:null}, {label:'Copy scores by last name', run:async root => { const gc = $('#gb-curve', root); const t = gradebookCopyText($('#gb-kind', root).value, !gc || gc.value === 'curved'); if (!t){ toast('No graded students yet', 'error'); return false; } toast(await copyText(t) ? 'Copied: one line per student, sorted by last name like Google Classroom. Type each score into Classroom’s Grades tab from top to bottom' : 'Copy failed', 'success'); return false; }}, {label:'Make file', kind:'primary', run:root => ({fmt:$('#gb-fmt', root).value, kind:$('#gb-kind', root).value, name:$('#gb-name', root).value.trim() || 'Exam', curve:($('#gb-curve', root) || {}).value})}]});
  if (!r) return;
  S.ui.gbfmt = r.fmt; S.ui.gbkind = r.kind; saveSoon();
  const out = gradebookCSV(r.fmt, r.kind, r.name, r.curve !== 'raw'), text = typeof out === 'string' ? out : out.text;
  if (out.n === 0){ toast('No graded students yet', 'error'); return; }
  if (out.missingIds && (r.fmt === 'sis' || r.fmt === 'canvas' || r.fmt === 'classroom')) toast(`${out.missingIds} student${out.missingIds === 1 ? ' has' : 's have'} no ID or email. Add them in Manage classes.`, 'error');
  exportModal(`Gradebook export: ${GB_FORMATS.find(f => f[0] === r.fmt)[1]}`, `${r.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${r.fmt}.csv`, text, 'text/csv');
}
async function rubricDialog(ri, num){
  const v = gradeVer(), bk = gradeBook(), st = bk.students[ri], it = gradeItems(v).find(x => x.num === num); if (!st || !it) return;
  let steps = it.boxRubric ? it.boxRubric.steps.map(x => ({html:x.html, pts:x.pts})) : it.rubric.length ? it.rubric.map(x => ({html:x.html, pts:x.pts === '' ? 0 : +x.pts})) : it.type === 'numerical' ? it.parts.map((p, i) => ({html:`(${esc(p.label)}) ${p.kind && p.kind !== 'calc' ? partAnsHTML(p) : p.display + (p.units ? ' ' + esc(p.units) : '')}`, pts:partPts(it)[i]})) : [];
  // a part printed with step-by-step boxes is scored by its steps, the same ones Grade papers uses. A paper scored before
  // work steps counted keeps its old rows: Grade papers' record says which parts, and ticks saved here have one per row.
  let had = st.steps[num] || [];
  if (typeof bxSteps === 'function' && !it.boxRubric && !it.rubric.length && it.type === 'numerical'){
    const rec = st.bx && isObj(st.bx[num]) ? bxGet(st, it) : null, lay = rec || (had.length && had.length === bxSteps(it, true).length ? true : null), bs = bxSteps(it, lay); if (rec) had = (st.steps || {})[num] || []; if (bs.some(x => x.work)) steps = bs.map(x => { const p = it.parts[x.pi]; return {html:`(${esc(p.label)}) ${x.only ? (p.kind && p.kind !== 'calc' ? partAnsHTML(p) : p.display + (p.units ? ' ' + esc(p.units) : '')) : esc(x.label)}`, pts:x.pts}; }); }
  const sum = steps.reduce((a, x) => a + x.pts, 0); if (sum && Math.abs(sum - it.points) > 1e-9){ const sh = ptsFit(it.ptsOld, it.points, steps.map(x => x.pts)); steps = steps.map((x, i) => Object.assign(x, {pts:sh[i]})); }
  const r = await modal({title:`${st.name || 'Student'}, question ${num}`,
    body:`<p class="help">${esc(it.title)} · worth ${fmtNum(it.points)} pt${it.points === 1 ? '' : 's'}. Tick what the student earned.</p>${steps.length ? `<div class="grid gap-1">${steps.map((x, i) => `<label class="tog items-start"><input type="checkbox" class="rd-c" data-pts="${x.pts}"${had[i] ? ' checked' : ''}><span class="flex-1">${x.html}</span><b>${fmtNum(x.pts)}</b></label>`).join('')}</div>` : ''}<label class="fld mt-3"><span class="fld-l">Or type the points</span><input class="inp" type="number" step="any" min="0" max="${it.points}" id="rd-pts" value="${st.over[num] ?? ''}"></label>`,
    onOpen:root => { $$('.rd-c', root).forEach(c => c.addEventListener('change', () => { $('#rd-pts', root).value = $$('.rd-c', root).filter(x => x.checked).reduce((a, x) => a + (+x.dataset.pts), 0); })); },
    actions:[{label:'Cancel', value:null}, {label:'Use typed answer instead', value:'clear'}, {label:'Save score', kind:'primary', run:root => ({pts:$('#rd-pts', root).value, steps:$$('.rd-c', root).map(x => x.checked)})}]});
  if (!r) return;
  if (st.bx) delete st.bx[num];
  if (r === 'clear'){ delete st.over[num]; delete st.steps[num]; }
  else if (r.pts !== ''){ st.over[num] = Math.max(0, Math.min(it.points, +r.pts)); st.steps[num] = r.steps; }
  saveSoon(); renderGrade();
}

/* ---------- Fix scoring and regrade ---------- */
function gradedTestsUsing(id){
  const out = [], seen = new Set(), has = seed => Object.keys(S.grades).some(k => k.startsWith(seed + '|') && S.grades[k].students.length);
  S.history.filter(e => e.config && (e.ids || []).includes(id)).forEach(e => { if (seen.has(e.config.seed) || !has(e.config.seed)) return; seen.add(e.config.seed); out.push({seed:e.config.seed, title:e.title, date:e.given || e.date, q:(e.bank || []).find(x => x.id === id)}); });
  if (!seen.has(S.config.seed) && has(S.config.seed) && S.gen.some(v => gradeItems(v).some(it => it.id === id))) out.push({seed:S.config.seed, title:S.config.title + ' (not saved)', date:new Date().toISOString(), q:S.bank.find(x => x.id === id)});
  return out;
}
const optText = o => String(o.text || '').replace(/<[^>]+>/g, '').trim();
function clearAdj(scope, id){ if (!S.adj[scope]) return; const keep = {}; Object.keys(S.adj[scope]).forEach(k => { if (k !== id) keep[k] = S.adj[scope][k]; }); if (Object.keys(keep).length) S.adj[scope] = keep; else { const top = {}; Object.keys(S.adj).forEach(k => { if (k !== scope) top[k] = S.adj[k]; }); S.adj = top; } }
async function fixDialog(id, seed){
  const tests = gradedTestsUsing(id), bq = S.bank.find(x => x.id === id), q = bq || (tests.find(t => t.q) || {}).q;
  if (!q){ toast('That question is no longer in your bank or library', 'error'); return; }
  const nq = normalizeQuestion(q), opts = (nq.options || []).map((o, ri) => ({ri, text:optText(o), correct:!!o.correct})).filter(o => o.text);
  const canKey = ['multiple-choice', 'multi-select', 'true-false'].includes(nq.type), canAlt = ['multiple-choice', 'true-false'].includes(nq.type);
  const scope0 = seed && S.adj[seed] && S.adj[seed][id] ? seed : '*', cur = (S.adj[scope0] || {})[id] || null;
  const mode0 = cur ? cur.mode : canKey ? 'rekey' : 'full';
  const radio = (v, l, help) => `<label class="tog items-start"><input type="radio" name="fx-mode" value="${v}"${mode0 === v ? ' checked' : ''}><span><b>${l}</b>${help ? `<div class="help">${help}</div>` : ''}</span></label>`;
  const keyPick = (cls, sel, multi) => nq.type === 'true-false'
    ? `<div class="flex gap-4">${[['T', 'True'], ['F', 'False']].map(([v, l]) => `<label class="tog"><input type="${multi ? 'checkbox' : 'radio'}" name="${cls}" class="${cls}" value="${v}"${sel.includes(v) ? ' checked' : ''}>${l}</label>`).join('')}</div>`
    : `<div class="grid gap-1">${opts.map(o => `<label class="tog items-start"><input type="${multi ? 'checkbox' : 'radio'}" name="${cls}" class="${cls}" value="${o.ri}"${sel.includes(String(o.ri)) ? ' checked' : ''}><span>${esc(o.text)}${o.correct ? ' <span class="help">(currently keyed)</span>' : ''}</span></label>`).join('')}</div>`;
  const keySel = cur && cur.mode === 'rekey' ? (nq.type === 'true-false' ? [cur.tf ? 'T' : 'F'] : (cur.key || []).map(String)) : nq.type === 'true-false' ? [nq.answer ? 'T' : 'F'] : opts.filter(o => o.correct).map(o => String(o.ri));
  const altSel = cur && cur.mode === 'alt' ? (cur.alt || []).map(String) : [];
  const nStu = sd => Object.keys(S.grades).filter(k => k.startsWith(sd + '|')).reduce((a, k) => a + S.grades[k].students.length, 0);
  const CO = fixCourseTargets(id), coAll = CO && CO.targets.length && CO.targets.every(t => S.adj[t.seed] && S.adj[t.seed][t.id]);
  const r = await modal({title:`Fix scoring: ${nq.title}`, wide:true,
    body:`<p class="help m-0">Scores update everywhere at once: Grading, the Test library, Data and reports. Students’ answers are never changed, so you can undo this any time.</p>
      <div class="grid gap-3 mt-3">
      ${canKey ? radio('rekey', 'The key was wrong: change the correct answer', 'Pick the right answer below.') + `<div class="pl-7" data-fx="rekey">${keyPick('fx-key', keySel, nq.type === 'multi-select')}${bq ? `<label class="tog mt-2"><input type="checkbox" id="fx-bank" checked>Also fix the question in my bank, so future tests use the new key</label>` : ''}</div>` : ''}
      ${canAlt ? radio('alt', 'Accept another answer too', 'Students who chose any of these also get full credit.') + `<div class="pl-7" data-fx="alt">${nq.type === 'true-false' ? '<p class="help m-0">Both True and False will be accepted.</p>' : keyPick('fx-alt', altSel, true)}</div>` : ''}
      ${radio('full', 'Give everyone full credit', 'Use when the question was broken or unfair. It still counts toward the total.')}
      ${radio('drop', 'Drop it', 'It no longer counts: the total goes down and nobody gains or loses points.')}
      ${cur ? radio('none', 'Score it normally', 'Remove the adjustment.') : ''}
      <label class="fld"><span class="fld-l">Apply to</span><select class="inp" id="fx-scope"><option value="*"${scope0 === '*' ? ' selected' : ''}>Every graded test that used it (${tests.length} test${tests.length === 1 ? '' : 's'}, ${tests.reduce((a, t) => a + nStu(t.seed), 0)} students)</option>${tests.map(t => `<option value="${esc(t.seed)}"${scope0 === t.seed && !coAll ? ' selected' : ''}>Only “${esc(t.title)}” (${fmtDate(t.date)}, ${nStu(t.seed)} students)</option>`).join('')}${CO ? `<option value="@course"${coAll ? ' selected' : ''}>This test, all periods of ${esc(CO.name)} (${esc(CO.pers.join(', '))}; ${CO.seeds.reduce((a, sd) => a + nStu(sd), 0)} students)</option>` : ''}</select></label>
      ${CO ? '<p class="help m-0">For all periods, only full credit or drop: tweaked versions can have different keys.</p>' : ''}
      </div>`,
    onOpen:root => { const sync = () => { const m = ($('[name=fx-mode]:checked', root) || {}).value; $$('[data-fx]', root).forEach(d => { d.style.opacity = d.dataset.fx === m ? 1 : 0.45; }); };
      $$('[name=fx-mode]', root).forEach(x => x.addEventListener('change', sync));
      $$('[data-fx] input', root).forEach(x => x.addEventListener('change', () => { const rb = $(`[name=fx-mode][value=${x.closest('[data-fx]').dataset.fx}]`, root); if (rb && !rb.checked){ rb.checked = true; sync(); } })); sync(); },
    actions:[{label:'Cancel', value:null}, {label:'Regrade', kind:'primary', run:root => {
      const mode = ($('[name=fx-mode]:checked', root) || {}).value, scope = $('#fx-scope', root).value;
      if (!mode){ toast('Choose what to do', 'error'); return false; }
      const vals = c => $$('.' + c, root).filter(x => x.checked).map(x => x.value);
      if (mode === 'rekey' && !vals('fx-key').length){ toast('Pick the correct answer', 'error'); return false; }
      if (mode === 'alt' && nq.type !== 'true-false' && !vals('fx-alt').length){ toast('Pick at least one answer to accept', 'error'); return false; }
      if (scope === '@course' && (mode === 'rekey' || mode === 'alt')){ toast('For all periods, choose full credit or drop. Each period’s version can have a different key.', 'error'); return false; }
      return {mode, scope, key:vals('fx-key'), alt:vals('fx-alt'), bank:!!($('#fx-bank', root) || {}).checked};
    }}]});
  if (!r) return;
  if (r.scope === '@course'){ CO.targets.forEach(t => clearAdj(t.seed, t.id)); clearAdj(scope0, id); }
  else { clearAdj(r.scope, id); clearAdj(scope0, id); }
  if (r.mode !== 'none' && r.scope === '@course') CO.targets.forEach(t => { (S.adj[t.seed] = S.adj[t.seed] || {})[t.id] = {mode:r.mode, at:new Date().toISOString()}; });
  else if (r.mode !== 'none'){
    const a = {mode:r.mode, at:new Date().toISOString()};
    if (r.mode === 'rekey'){ if (nq.type === 'true-false') a.tf = r.key[0] === 'T'; else a.key = r.key.map(Number); }
    if (r.mode === 'alt') a.alt = nq.type === 'true-false' ? ['T', 'F'] : r.alt.map(Number);
    (S.adj[r.scope] = S.adj[r.scope] || {})[id] = a;
    if (r.mode === 'rekey' && r.bank && bq){
      if (bq.type === 'true-false') bq.answer = a.tf; else bq.options.forEach((o, i) => { o.correct = a.key.includes(i); });
      S.dirty = true; regen();
    }
  }
  const n = r.scope === '@course' ? CO.seeds.reduce((x, sd) => x + nStu(sd), 0) : (r.scope === '*' ? tests : tests.filter(t => t.seed === r.scope)).reduce((x, t) => x + nStu(t.seed), 0);
  S.statsDirty = true; S.statsCache = null; saveSoon();
  rerender();
  toast(r.mode === 'none' ? 'Adjustment removed. Scores are back to normal.' : `Regraded ${n} student${n === 1 ? '' : 's'}${r.mode === 'rekey' && r.bank && bq ? ' and fixed the bank' : ''}`, 'success');
}
// The same question in every period of this course (matched by its source question, so tweaked copies count): {name, pers, seeds, targets:[{seed, id}]}
function fixCourseTargets(id){
  if (!S.config.period || typeof mkGroups !== 'function') return null;
  const G = mkGroups(); if (G.length < 2) return null;
  const P = perFind(S.config.period), it0 = S.gen.flatMap(gradeItems).find(it => it.id === id), src = (it0 && it0.srcId) || id, targets = [];
  G.forEach(g => { const ids = new Set(); g.rows.forEach(r => gradeItems(r.v).forEach(it => { if ((it.srcId || it.id) === src) ids.add(it.id); })); ids.forEach(i => targets.push({seed:g.cfg.seed, id:i})); });
  if (!targets.length) return null; // the question isn't on this test: don't offer (it would only clear other adjustments)
  return {name:P && COURSES[P.k] ? COURSES[P.k].name : 'this course', pers:G.map(g => g.label), seeds:G.map(g => g.cfg.seed), targets};
}
function rerender(){ const w = S.ui.ws; if (w === 'home') renderHome(); else if (w === 'grade') renderGrade(); else if (w === 'lib') renderLib(); else if (w === 'data') renderData(); else setWs(w); }
ACT['fix-q'] = b => fixDialog(b.dataset.id, b.dataset.seed);
ACT['q-level'] = b => { const q = S.bank.find(x => x.id === b.dataset.id); if (!q) return; q.level = b.dataset.l; S.dirty = true; saveSoon(); rerender(); toast(`Heat level set to ${LEVEL_LABEL[q.level]}`, 'success'); };
ACT['q-retire'] = b => { const q = S.bank.find(x => x.id === b.dataset.id); if (!q) return; q.retired = b.dataset.on === '1'; S.dirty = true; saveSoon(); rerender(); toast(q.retired ? `“${q.title}” is retired. It stays in the bank and keeps its data, but new tests leave it out.` : `“${q.title}” is back in rotation`, 'success'); };

/* ---------- PA STEELS standards ---------- */
const STD = {}, NGSS2STEELS = {};
STEELS.forEach(([code, area, strand, text, ngss]) => { STD[code] = {code, area, strand, text, ngss}; if (ngss) NGSS2STEELS[ngss.toUpperCase()] = code; });
const STD_AREAS = [...new Set(STEELS.map(r => r[1]))];
function stdCanon(c){ const x = String(c || '').trim().replace(/[–—]/g, '-'); const m = x.match(/^3\.(\d)\.9-12\.?([A-Za-z]{1,2})$/); return m ? `3.${m[1]}.9-12.${m[2].toUpperCase()}` : x; }
const splitStd = s => String(s || '').split(',').map(x => x.trim()).filter(Boolean);
const stdInfo = c => STD[stdCanon(c)] || null;
const stdName = c => { const s = stdInfo(c); return s ? (s.strand || s.area) : ''; };
const stdTip = c => { const s = stdInfo(c); return s ? `${s.code} (${s.strand || s.area}): ${s.text}${s.ngss ? ` [aligned to NGSS ${s.ngss}]` : ''}` : String(c); };
const stdLabel = (c, mode) => { const n = stdName(c); return `<span class="mono" title="${esc(stdTip(c))}">${esc(c)}</span>${n ? (mode === 'block' ? `<div class="help">${esc(n)}</div>` : ` <span class="help">${esc(n)}</span>`) : ''}`; };
function stdKeyHTML(codes, print){ const list = [...new Set(codes)].filter(c => stdInfo(c)).sort(); if (!list.length) return '';
  return `<div class="${print ? 'std-key' : 'card card-b'}"><b>${print ? 'Standards in this report' : 'What these standards mean'}</b><dl class="std-dl">${list.map(c => { const s = stdInfo(c); return `<dt class="mono">${esc(c)}</dt><dd><b>${esc(s.strand || s.area)}.</b> ${esc(s.text)}</dd>`; }).join('')}</dl></div>`; }
/* Convert NGSS performance-expectation codes (HS-PS2-1) to their PA STEELS equivalents. */
function toSteels(str){ let n = 0; const out = splitStd(str).map(c => { const k = c.toUpperCase().replace(/\s+/g, ''); if (NGSS2STEELS[k]){ n++; return NGSS2STEELS[k]; } return stdCanon(c); }); return {s:[...new Set(out)].join(', '), n}; }
function migrateSteels(){
  let n = 0; const fix = o => { if (o && o.standards){ const r = toSteels(o.standards); n += r.n; o.standards = r.s; } };
  S.bank.forEach(fix); S.history.forEach(e => { (e.bank || []).forEach(fix); ((e.config || {}).sections || []).forEach(fix); }); (S.config.sections || []).forEach(fix);
  S.presets.forEach(p => ((p.config || p.cfg || {}).sections || []).forEach(fix));
  return n;
}
/* Keyword suggestions for physics questions */
const STD_HINTS = [
  ['3.2.9-12.I', /\b(net force|newton'?s? (second|2nd)|f\s*=\s*ma|acceleration|accelerat|friction|incline|inclined|atwood|pulley|tension|free[- ]body|normal force|projectile|free fall|velocity|kinematic|displacement|inertia|mass)\b/i],
  ['3.2.9-12.J', /\b(momentum|collision|collide|impulse|recoil|elastic|inelastic)\b/i],
  ['3.2.9-12.K', /\b(crumple|air ?bag|seat ?belt|helmet|egg drop|minimi[sz]e the force|cushion)\b/i],
  ['3.2.9-12.L', /\b(gravitation|universal gravit|coulomb|point charge|electrostatic|g\s*m\s*m|inverse[- ]square)\b/i],
  ['3.2.9-12.M', /\b(electromagnet|magnetic field|induction|induced current|faraday|generator|solenoid|motor)\b/i],
  ['3.2.9-12.O', /\b(energy (flow|change|transfer)s?|system'?s energy|computational model)\b/i],
  ['3.2.9-12.P', /\b(kinetic energy|potential energy|ke\b|pe\b|spring|elastic potential|work[- ]energy|joule|mechanical energy|energy)\b/i],
  ['3.2.9-12.Q', /\b(convert(s|ing)? (energy|one form)|solar (cell|panel)|wind turbine|rube goldberg|efficien)\b/i],
  ['3.2.9-12.R', /\b(thermal|heat|temperature|specific heat|calorimet|thermodynamic|equilibrium temperature)\b/i],
  ['3.2.9-12.S', /\b(electric field|magnetic force|charges? (attract|repel)|circuit|resistor|resistance|voltage|current|ohm|capacitor)\b/i],
  ['3.2.9-12.T', /\b(wave|wavelength|frequency|period|amplitude|wave speed|sound|hertz|lens|refraction|reflection|doppler)\b/i],
  ['3.2.9-12.U', /\b(digital|analog|binary|transmission|bit|signal)\b/i],
  ['3.2.9-12.V', /\b(photon|photoelectric|wave[- ]particle|duality|double[- ]slit)\b/i],
  ['3.2.9-12.W', /\b(ultraviolet|uv|x-?ray|microwave|infrared|ionizing|radiation)\b/i],
  ['3.2.9-12.X', /\b(fiber optic|sensor|laser|antenna|radio|cell phone|medical imaging|solar cell)\b/i],
  ['3.2.9-12.H', /\b(nuclear|fission|fusion|radioactiv|half[- ]life|isotope|alpha|beta|gamma decay)\b/i],
  ['3.3.9-12.D', /\b(orbit|satellite|kepler|planet)\b/i]];
function suggestStd(q){
  const txt = [q.title, q.topic, String(q.stem || '').replace(/<[^>]+>|\{[^{}]*\}/g, ' '), (q.options || []).map(o => o.text).join(' '), (q.parts || []).map(p => p.prompt).join(' ')].join(' ');
  const have = new Set(splitStd(q.standards).map(stdCanon));
  return STD_HINTS.map(([c, re], i) => ({c, hits:(txt.match(new RegExp(re.source, 'gi')) || []).length, i})).filter(x => x.hits && !have.has(x.c)).sort((a, b) => b.hits - a.hits || a.i - b.i).slice(0, 3).map(x => x.c);
}
function stdChipsHTML(q){
  const cur = splitStd(q.standards), sug = suggestStd(q);
  return `<div class="flex flex-wrap gap-1 items-center">${cur.length ? `${cur.map(c => { const s = stdInfo(c); return `<span class="std-chip${s ? '' : ' unk'}" title="${esc(stdTip(c))}"><b class="mono">${esc(c)}</b>${s ? ` ${esc(s.strand || s.area)}` : ' (not a STEELS code)'}<button data-act="std-rm" data-c="${esc(c)}" aria-label="Remove ${esc(c)}">✕</button></span>`; }).join('')}` : ''}
    ${sug.length ? `<span class="help">Suggested:</span>${sug.map(c => `<button class="std-sug" data-act="std-add" data-c="${c}" title="${esc(stdTip(c))}">+ <b class="mono">${c}</b> ${esc(stdName(c))}</button>`).join('')}` : ''}<button class="linkbtn std-browse" data-act="std-browse">Browse PA STEELS…</button></div>`;
}
function refreshStdChips(){ const q = curQ(), box = $('#std-chips'); if (q && box) box.innerHTML = stdChipsHTML(q); }
async function stdBrowse(target){
  const cur = new Set(splitStd(target.get()).map(stdCanon));
  const r = await modal({title:'PA STEELS standards (grades 9–12)', wide:true,
    body:`<div class="flex gap-2 mb-2 flex-wrap"><input class="inp flex-1" id="sb-q" placeholder="Search: momentum, waves, 3.2.9-12.I, PS2-1…" style="min-width:220px"><select class="inp" id="sb-area" style="width:auto">${STD_AREAS.map(a => `<option${a === (S.ui.stdArea || 'Physical Science') ? ' selected' : ''}>${esc(a)}</option>`).join('')}<option value="">All areas</option></select></div>
      <div id="sb-list" style="max-height:52vh;overflow:auto" class="grid gap-1"></div><p class="help mt-2 m-0" id="sb-count"></p>`,
    onOpen:root => { const draw = () => { const qv = $('#sb-q', root).value.trim().toLowerCase(), ar = $('#sb-area', root).value; let last = '';
        const list = STEELS.filter(([c, a, st, t, n]) => (!ar || a === ar) && (!qv || [c, st, t, n, a].join(' ').toLowerCase().includes(qv)));
        $('#sb-list', root).innerHTML = list.map(([c, a, st, t, n]) => { const g = st || a, head = g !== last ? `<div class="font-semibold mt-2">${esc(g)}</div>` : ''; last = g;
          return head + `<label class="tog items-start"><input type="checkbox" class="sb-c" value="${c}"${cur.has(c) ? ' checked' : ''}><span><b class="mono">${c}</b>${n ? ` <span class="help">(NGSS ${n})</span>` : ''}<div class="help" style="font-size:13.5px">${esc(t)}</div></span></label>`; }).join('') || '<p class="help">No standards match.</p>';
        $$('.sb-c', root).forEach(x => x.onchange = () => { x.checked ? cur.add(x.value) : cur.delete(x.value); $('#sb-count', root).textContent = `${cur.size} selected`; });
        $('#sb-count', root).textContent = `${cur.size} selected`; };
      $('#sb-q', root).addEventListener('input', draw); $('#sb-area', root).addEventListener('change', () => { S.ui.stdArea = $('#sb-area', root).value; draw(); }); draw(); $('#sb-q', root).focus(); },
    actions:[{label:'Cancel', value:null}, {label:'Use these standards', kind:'primary', run:() => true}]});
  if (!r) return;
  const keepOther = splitStd(target.get()).filter(c => !stdInfo(c));
  target.set([...STEELS.map(x => x[0]).filter(c => cur.has(c)), ...keepOther].join(', '));
}
function setQStd(q, v){ q.standards = v; if (pvDraft && q === pvDraft.q){ pvRefresh(); return; } const inp = $('#editor [data-q="standards"]'); if (inp) inp.value = v; afterBankChange(false); refreshStdChips(); }
Object.assign(ACT, {
  'std-add':b => { const q = curQ(); if (!q) return; setQStd(q, [...splitStd(q.standards), b.dataset.c].join(', ')); },
  'std-rm':b => { const q = curQ(); if (!q) return; setQStd(q, splitStd(q.standards).filter(c => c !== b.dataset.c).join(', ')); },
  'std-browse':() => { const q = curQ(); if (!q) return; stdBrowse({get:() => q.standards, set:v => setQStd(q, v)}); },
  'std-sec':b => { const i = +b.dataset.i, sec = S.config.sections[i]; if (!sec) return; stdBrowse({get:() => sec.standards, set:v => { sec.standards = v; afterCfgChange(true); }}); }
});
/* Coverage (Data → Standards): coverageHTML() in stdcover.js shows each standard planned, taught and tested */
ACT['cov-filter'] = b => { S.ui.search = b.dataset.c; S.ui.ftype = ''; S.ui.ftopic = ''; S.ui.ftpc = ''; S.ui.flevel = ''; setWs('bank'); };
/* ---------- Undo / redo: the question bank and the test being built ----------
   Every save records what changed, so Undo can bring back a question edit, a style change, new numbers or anything else on the test. */
const UNDO = {stack:[], redo:[], last:null, lastAt:0, lastKey:''};
// a snapshot of the bank and the whole test setup; a part that did not change keeps the same saved text, so many steps cost little memory
function undoSnap(){ const b = JSON.stringify(S.bank), c = JSON.stringify(S.config), L = UNDO.last; return {b:L && L.b === b ? L.b : b, c:L && L.c === c ? L.c : c}; }
const undoSame = (x, y) => !!x && !!y && x.b === y.b && x.c === y.c;
const UNDO_CFG = [ // what changed on the test, in the words Undo uses (the first match wins)
  [['courseLevel', 'levelSet', 'period'], 'class level change', 'level'],
  [['perPin'], 'period question change', 'level'],
  [['overrides'], 'question edits on this test', 'over'],
  [['imgEdit'], 'diagram changes', 'img'],
  [['ptsQ'], 'point changes', 'pts'],
  [['boxEdit', 'boxSize', 'boxWidth', 'boxes', 'wspace', 'spaceEdit'], 'work space changes', 'box'],
  [['boxKey'], 'answer key changes', 'key'],
  [['selected', 'assign', 'manualOrder', 'keepOrder', 'order', 'target', 'avoidUsed', 'samePick', 'includeUnmatched', 'skipReplace', 'blueprint', 'lvOnly'], 'question choices', 'sel'],
  [['sections'], 'section changes', 'sec'],
  [['seed', 'seedBase', 'g', 'rerolls'], 'new numbers', 'seed'],
  [['versions', 'perVer', 'perMode', 'mods', 'shuffleOptions'], 'version settings', 'ver'],
  [['ref'], 'reference sheet changes', 'ref'],
  [['title', 'subtitle', 'course', 'date', 'directions', 'header', 'footer', 'saveName', 'docType', 'brainDump'], 'title and header changes', 'title'],
  [['preview', 'layout', 'vis', 'keyDetails', 'keyStyle'], 'style changes', 'style'],
];
function undoDescribe(a, b){
  if (a.b !== b.b){
    const ab = JSON.parse(a.b), bb = JSON.parse(b.b), A = new Map(ab.map(q => [q.id, q])), B = new Map(bb.map(q => [q.id, q]));
    const added = bb.filter(q => !A.has(q.id)), removed = ab.filter(q => !B.has(q.id)), changed = bb.filter(q => A.has(q.id) && JSON.stringify(A.get(q.id)) !== JSON.stringify(q));
    if (removed.length === 1 && !added.length) return {label:`delete “${removed[0].title}”`, key:'del'};
    if (added.length === 1 && !removed.length) return {label:`add “${added[0].title}”`, key:'add'};
    if (removed.length || added.length) return {label:`${added.length ? added.length + ' added' : ''}${added.length && removed.length ? ', ' : ''}${removed.length ? removed.length + ' removed' : ''}`, key:'bulk'};
    if (changed.length === 1) return {label:`edits to “${changed[0].title}”`, key:'edit:' + changed[0].id};
    if (changed.length) return {label:`changes to ${changed.length} questions`, key:'multi'};
  }
  const ca = JSON.parse(a.c), cb = JSON.parse(b.c), ch = Object.keys(Object.assign({}, ca, cb)).filter(k => JSON.stringify(ca[k]) !== JSON.stringify(cb[k]));
  const g = UNDO_CFG.find(([ks]) => ks.some(k => ch.includes(k)));
  return g ? {label:g[1], key:'cfg:' + g[2]} : {label:'test setup changes', key:'cfg:other'};
}
// typing in a field makes one undo step, not one per letter
const undoTyping = () => { const a = document.activeElement; return !!a && (a.isContentEditable || a.tagName === 'TEXTAREA' || (a.tagName === 'INPUT' && !/^(checkbox|radio|button|submit|reset|range|file|color|image)$/i.test(a.type))); };
function undoTrack(){ // called after every save; records the state before the change
  const now = undoSnap(); if (UNDO.last === null){ UNDO.last = now; renderUndo(); return; }
  if (undoSame(now, UNDO.last)) return;
  const d = undoDescribe(UNDO.last, now), t = Date.now();
  const merge = UNDO.stack.length && d.key === UNDO.lastKey && t - UNDO.lastAt < 5000 && (d.key.startsWith('edit:') || (d.key.startsWith('cfg:') && undoTyping()));
  if (!merge){ UNDO.stack.push({state:UNDO.last, label:d.label}); if (UNDO.stack.length > 50) UNDO.stack.shift(); }
  UNDO.redo = []; UNDO.last = now; UNDO.lastAt = t; UNDO.lastKey = d.key; renderUndo();
}
function undoApply(fromStack, toStack, verb){
  if (typeof pvDraft !== 'undefined' && pvDraft){ toast('Save or cancel the question you’re editing first, then Undo.'); return; }
  if (saveT) saveNow(); // anything typed in the last moment is recorded first
  const e = fromStack.pop(); if (!e) return;
  const fa = document.activeElement, fBar = fa && fa.closest ? fa.closest('.undo-bar') : null, fIn = fBar ? (fBar.closest('#toolbar') ? '#toolbar .undo-bar' : '#undo-bar') : '', fAct = fBar ? fa.dataset.act : '';
  toStack.push({state:undoSnap(), label:e.label});
  S.bank = JSON.parse(e.state.b).map(normalizeQuestion);
  const cfg = JSON.parse(e.state.c); S.config = deepMerge(defaultConfig(S.bank, true), migrateCfg(isObj(cfg) ? cfg : {})); S.config.boxes = (S.config.boxes || []).map(normBox);
  if (!S.bank.some(q => q.id === S.ui.selId)) S.ui.selId = S.bank[0] && S.bank[0].id;
  regen(); UNDO.last = undoSnap(); UNDO.lastKey = ''; saveSoon();
  if (S.ui.ws === 'bank') renderBank(); else setWs(S.ui.ws); renderUndo();
  if (fIn){ const bar = $(fIn); const nb = bar && (bar.querySelector(`[data-act="${fAct}"]:not([disabled])`) || bar.querySelector('button:not([disabled])')); if (nb) nb.focus(); }
  toast(`${verb} ${e.label}`);
}
const doUndo = () => undoApply(UNDO.stack, UNDO.redo, 'Undid');
const doRedo = () => undoApply(UNDO.redo, UNDO.stack, 'Redid');
function undoBtnsHTML(cls = 'btn sm ghost'){ const u = UNDO.stack[UNDO.stack.length - 1], r = UNDO.redo[UNDO.redo.length - 1];
  return `<button type="button" class="${cls} ub" data-act="undo" ${u ? `title="Undo ${esc(u.label)} (Ctrl+Z)" aria-label="Undo ${esc(u.label)}"` : 'disabled title="Nothing to undo" aria-label="Undo"'}>${ico('undo', 15)}<span>Undo</span></button><button type="button" class="${cls} ub" data-act="redo" ${r ? `title="Redo ${esc(r.label)} (Ctrl+Y)" aria-label="Redo ${esc(r.label)}"` : 'disabled title="Nothing to redo" aria-label="Redo"'}>${ico('redo', 15)}<span>Redo</span></button>`; }
function renderUndo(){ $$('.undo-bar').forEach(el => { const f = document.activeElement, act = f && el.contains(f) ? f.dataset.act : ''; el.innerHTML = undoBtnsHTML(el.dataset.cls || undefined);
  if (act){ const nb = el.querySelector(`[data-act="${act}"]:not([disabled])`) || el.querySelector('button:not([disabled])'); if (nb) nb.focus(); } }); }
Object.assign(ACT, {undo:() => doUndo(), redo:() => doRedo()});
document.addEventListener('keydown', e => {
  if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'z' && e.key.toLowerCase() !== 'y') return;
  const el = e.target; if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)) return; // let fields keep their own undo
  if ($('#modal-root').innerHTML || (S.ui.ws === 'draw' && S.ui.drawId)) return;
  e.preventDefault(); if (e.key.toLowerCase() === 'z' && !e.shiftKey && BIG.last && BIG.el && BIG.el.isConnected){ bigUndo(); return; }
  (e.key.toLowerCase() === 'y' || e.shiftKey) ? doRedo() : doUndo();
});
/* Keyboard navigation for the question list */
document.addEventListener('keydown', e => {
  if (S.ui.ws !== 'bank' || $('#modal-root').innerHTML) return;
  if (e.altKey && (e.key === 'ArrowDown' || e.key === 'ArrowUp')){ e.preventDefault(); stepQ(e.key === 'ArrowDown' ? 1 : -1); return; }
  const t = e.target; if (!t.closest || !t.closest('#q-list')) return;
  const items = $$('#q-list .qitem, #q-list .qgroup').filter(x => x.offsetParent !== null), i = items.indexOf(t);
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp'){ e.preventDefault(); const n = items[Math.max(0, Math.min(items.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))]; if (n){ n.focus(); if (n.classList.contains('qitem')) selectQ(n.dataset.id, true); } }
  else if (e.key === 'Home' || e.key === 'End'){ e.preventDefault(); const n = e.key === 'Home' ? items[0] : items[items.length - 1]; if (n) n.focus(); }
  else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && t.classList.contains('qgroup')){ const open = t.getAttribute('aria-expanded') === 'true'; if ((e.key === 'ArrowLeft') === open){ e.preventDefault(); t.click(); } }
});
/* ---------- Undo for big changes ----------
   Deleting, clearing, replacing or loading over something shows an Undo button for 12 seconds (Ctrl+Z works too),
   and EZA Physics saves a restore point just before, so it can still be brought back later from Backup and restore. */
const BIG_KEYS = ['bank', 'config', 'presets', 'history', 'grades', 'rosters', 'headers', 'house', 'adj', 'curves', 'diagrams', 'games'];
const BIG_FILE = {history:'library'};
const SNAP_AUTO = 10;
// action: [what the toast says, what it is “Before …” in the restore point list, what Undo says, 0 = no restore point]
const BIG_ACTS = {
  'hist-del':['Saved test deleted', 'deleting a saved test', 'The saved test is back'],
  'hist-record':['Saved to the library', 'saving to the library', 'The library is back the way it was'],
  'g-del':['Student removed', 'removing a student', 'The student is back'],
  'g-clear':['Responses cleared', 'clearing responses', 'The responses are back'],
  'g-curve':['Curve saved', 'changing a curve', 'The curve is back the way it was'],
  'reset-bank':['Sample bank restored', 'resetting the question bank', 'Your question bank is back'],
  'remove-samples':['Sample questions removed', 'removing the sample questions', 'The sample questions are back'],
  'import-json':['Questions imported', 'importing questions', 'Your question bank is back the way it was'],
  'del-q':['Question deleted', 'deleting a question', 'The question is back', 0],
  'sec-clear':['Sections removed', 'removing sections', 'The sections are back'],
  'sec-del':['Section deleted', 'deleting a section', 'The section is back'],
  'preset-load':['Preset loaded', 'loading a preset', 'Your test setup is back'],
  'preset-del':['Preset deleted', 'deleting a preset', 'The preset is back'],
  'pv-revert':['This test’s edits were undone', 'dropping this test’s edits', 'This test’s edits are back'],
  'hs-del':['Header style deleted', 'deleting a header style', 'The header style is back', 0],
  'house-clear':['House style cleared', 'clearing the house style', 'The house style is back', 0],
  'logo-remove':['Logo removed', 'removing the logo', 'The logo is back', 0],
  'reset-layout':['Look reset', 'resetting the look', 'The look is back', 0],
  'wb-reset':['Work boxes reset', 'resetting work boxes', 'The work boxes are back', 0],
  rosters:['Classes saved', 'changing classes', 'Your classes are back the way they were'],
  'gm-del':['Game deleted', 'deleting a game', 'The game is back'],
  'gm-cat-del':['Category removed', 'removing a category', 'The category is back'],
  'gm-fill':['Board filled', 'refilling a game board', 'The board is back the way it was'],
};
// how each saved part is put back (the same checks PhysGen uses when it starts)
const BIG_SET = {
  bank:v => { S.bank = (Array.isArray(v) && v.length ? v : [newQuestion()]).map(normalizeQuestion); },
  config:v => { S.config = deepMerge(defaultConfig(S.bank, true), migrateCfg(isObj(v) ? v : {})); S.config.boxes = (S.config.boxes || []).map(normBox); },
  presets:v => { S.presets = Array.isArray(v) ? v : []; },
  history:v => { S.history = Array.isArray(v) ? v : []; },
  grades:v => { S.grades = isObj(v) ? v : {}; },
  rosters:v => { S.rosters = Array.isArray(v) ? v : []; },
  headers:v => { S.headers = Array.isArray(v) ? v : []; },
  house:v => { S.house = isObj(v) ? v : null; },
  adj:v => { S.adj = isObj(v) ? v : {}; },
  curves:v => { S.curves = isObj(v) ? v : {}; },
  diagrams:v => { S.diagrams = Array.isArray(v) ? v : []; drawSync(); },
  games:v => { S.games = Array.isArray(v) ? v : []; },
};
const bigParse = s => { try { return s == null ? null : JSON.parse(s); } catch { return null; } };
// The saved text of each part. Saving first means it matches what is on screen; it costs nothing extra because the save was due anyway.
function bigState(){ if (saveT || BIG_KEYS.some(k => DB.mem[LS[k]] == null)) saveNow(); const o = {}; BIG_KEYS.forEach(k => { o[k] = DB.mem[LS[k]]; }); return o; }
const bigUi = () => ({ws:S.ui.ws, selId:S.ui.selId, libId:S.ui.libId, libSel:S.ui.libSel, gameId:S.ui.gameId, ver:S.ui.ver});
const bigCounts = () => ({questions:S.bank.length, tests:S.history.length, graded:Object.values(S.grades).reduce((a, g) => a + ((g && g.students) || []).length, 0)});
async function bigRun(meta, fn){
  if (BIG.busy) return fn();
  BIG.busy = 1; const before = bigState(), ui = bigUi(), counts = bigCounts(), pulls = TABS.n; BIG.cap = [];
  try { return await fn(); }
  finally {
    BIG.busy = 0; const cap = BIG.cap; BIG.cap = null; let done = false;
    try { const after = bigState(), changed = BIG_KEYS.filter(k => before[k] !== after[k]);
      // if another tab's changes arrived meanwhile, the “before” copy is out of date, so offer no Undo
      if (changed.length && TABS.n === pulls){ bigCommit(meta, before, after, changed, ui, counts, cap); done = true; } } catch (e){ console.error(e); }
    if (!done) cap.forEach(([m, k]) => toast(m, k));
  }
}
function bigCommit(meta, before, after, changed, ui, counts, cap){
  cap.slice(0, -1).forEach(([m, k]) => toast(m, k));
  const last = cap[cap.length - 1], rec = {before, after, changed, ui, label:meta[1], back:meta[2]};
  if (BIG.el) BIG.el.remove();
  BIG.last = rec;
  BIG.el = toast(last ? last[0] : meta[0], last ? last[1] : '', {label:'Undo', title:'Undo (Ctrl+Z)', run:bigUndo, gone:() => { if (BIG.last === rec){ BIG.last = null; BIG.el = null; } }});
  if (meta[3] !== 0) bigPoint('Before ' + meta[1], before, counts);
}
// A restore point of everything as it was just before. Several big changes in a row share one (taken before the first).
async function bigPoint(label, st, counts){
  if (DB.mode !== 'idb' || !DB.db || Date.now() - BIG.pointAt < 30000) return false;
  BIG.pointAt = Date.now();
  const now = new Date(), key = 'auto ' + now.toISOString();
  const json = '{"app":"PhysGen","kind":"physgen-backup","version":5,"created":' + JSON.stringify(now.toISOString()) + ',"savedAt":' + JSON.stringify(S.meta.savedAt || now.toISOString()) + BIG_KEYS.map(k => `,"${BIG_FILE[k] || k}":${st[k] == null ? 'null' : st[k]}`).join('') + '}';
  const rec = Object.assign({created:now.toISOString(), label, auto:1, size:json.length, json}, counts);
  try { const keys = (await idbKeys('snaps')).map(String);
    await idbWrite('snaps', s => { s.put(rec, key); keys.filter(k => k.startsWith('auto ')).sort().reverse().slice(SNAP_AUTO - 1).forEach(k => s.delete(k)); });
    return true; } catch { return false; }
}
async function bigUndo(){
  const L = BIG.last; if (!L) return; BIG.last = null; if (BIG.el){ BIG.el.remove(); BIG.el = null; }
  const now = bigState();
  if (L.changed.some(k => now[k] !== L.after[k]) && !await confirmBox(`Undo ${L.label}?`, 'You changed more after that. Undo puts those parts back the way they were before, so the newer changes in them would be lost.', 'Undo', true)) return;
  L.changed.forEach(k => BIG_SET[k](bigParse(L.before[k])));
  Object.assign(S.ui, L.ui); if (!S.bank.some(q => q.id === S.ui.selId)) S.ui.selId = S.bank[0] && S.bank[0].id;
  if (L.changed.includes('bank') || L.changed.includes('config')){ const st = undoSnap(), top = UNDO.stack[UNDO.stack.length - 1]; if (top && undoSame(top.state, st)) UNDO.stack.pop(); UNDO.last = st; UNDO.redo = []; UNDO.lastKey = ''; renderUndo(); }
  S.dirty = true; S.statsDirty = true; saveNow(); setWs(S.ui.ws);
  toast(L.back, 'success');
}
function bigWrap(){
  Object.entries(BIG_ACTS).forEach(([a, meta]) => { const f = ACT[a]; if (typeof f !== 'function' || f.big) return; const w = (...args) => bigRun(meta, () => f(...args)); w.big = 1; ACT[a] = w; });
}

/* ---------- PhysGen open in two tabs or windows ----------
   Each save tells the other open copies what changed. They take it in before they save anything themselves,
   so one copy never quietly writes over work done in the other. */
const STAMP = 'physgen.v3.stamp';
const TABS = {id:Math.random().toString(36).slice(2), ch:null, inbox:{}, out:{}, n:0, seen:0, redraw:0, t:0, got:{}, inAt:{}, inId:{}, sentAt:0};
const TAB_KEYS = {}; BIG_KEYS.forEach(k => { TAB_KEYS[LS[k]] = k; }); TAB_KEYS[LS.meta] = 'meta';
function tabsOut(k, str){ if (TAB_KEYS[k]) TABS.out[k] = str; }
// Lesson plans, practice pages, seating charts and other settings live in S.meta, so a save that changed only S.meta
// must reach the other tabs too, or their next save writes the older copy back over it.
function tabsSend(){
  const out = TABS.out; TABS.out = {};
  if (!Object.keys(out).length) return;
  const at = Date.now(); TABS.sentAt = at; store(STAMP, {id:TABS.id, at});
  if (TABS.ch) try { TABS.ch.postMessage({t:'saved', id:TABS.id, at, data:out}); } catch {}
}
function tabsInit(){
  Object.keys(TAB_KEYS).forEach(lk => { TABS.got[lk] = DB.mem[lk]; }); // what every open tab started from
  try { if (typeof BroadcastChannel !== 'undefined'){ TABS.ch = new BroadcastChannel('physgen-data'); TABS.ch.onmessage = e => {
    const m = e.data || {}; if (m.id === TABS.id || m.t !== 'saved' || !m.data) return;
    Object.assign(TABS.inbox, m.data); TABS.seen = m.at; Object.keys(m.data).forEach(k => { TABS.inAt[k] = m.at; TABS.inId[k] = m.id; });
    if (document.visibilityState === 'visible'){ clearTimeout(TABS.t); TABS.t = setTimeout(() => tabsPull(false), 100); } }; } } catch { TABS.ch = null; }
  document.addEventListener('visibilitychange', tabsFocus); window.addEventListener('focus', tabsFocus);
}
/* Three-way merge of S.meta: base is what this tab last saved or took in, mine is this tab now, theirs is what another tab
   (or computer) saved. Each side's changes are kept; settings are combined key by key, and lesson plans day by day
   (META_LEAF), so two tabs editing different days both keep their work. When both changed the same thing, mine wins
   (it is on this screen and is saved right after), except that something is never dropped for nothing. */
const META_LEAF = p => p.length >= 5; // planner › plans › course › days › one day (or units › one unit)
const metaQuiet = m => { const o = Object.assign({}, m); delete o.savedAt; return o; };
function metaMerge3(base, mine, theirs, path = []){
  const J = v => v === undefined ? '\u0000' : csJ(v), jb = J(base), jm = J(mine), jt = J(theirs);
  if (jm === jt || jt === jb) return mine;
  if (jm === jb) return theirs;
  if (isObj(mine) && isObj(theirs) && !META_LEAF(path)){
    const o = {}, b = isObj(base) ? base : {};
    new Set([...Object.keys(mine), ...Object.keys(theirs)]).forEach(k => { const v = metaMerge3(b[k], mine[k], theirs[k], path.concat(k)); if (v !== undefined) o[k] = v; });
    return o;
  }
  return mine === undefined ? theirs : mine;
}
/* Three-way merge of one saved part (questions, saved tests, grades, ...) for a tab that has its own unsaved changes. Lists of
   things with ids combine item by item and objects key by key; each side's changes are kept, and when both tabs changed the
   same item this tab's wins, as in metaMerge3. Before this, the other tab's copy replaced the part, so an edit made in the
   half second before another tab's save arrived was lost. */
function tabsMerge3(base, mine, theirs, sent, theirsWin){
  const J = v => v === undefined ? '\u0000' : csJ(v);
  // both changed it: this tab's unsaved change wins (it is saved and sent right after). If this tab's change was already sent,
  // the later of the two saves wins, the same way in both tabs, so they end up alike. Nothing is dropped for nothing.
  const pick = (b, m, t, w) => { const jm = J(m), jt = J(t), jb = J(b); if (jm === jt || jt === jb) return m; if (jm === jb) return t; if (jm === J(w) && theirsWin) return t; return m === undefined ? t : m; };
  const byId = a => new Map((csKeyed(a) ? a : []).map(x => [csIdOf(x), x]));
  if (csKeyed(mine) && csKeyed(theirs)){
    const bm = byId(base), wm = byId(sent), mm = byId(mine), tm = byId(theirs), keep = new Map();
    new Set([...mm.keys(), ...tm.keys(), ...bm.keys()]).forEach(id => { const v = pick(bm.get(id), mm.get(id), tm.get(id), wm.get(id)); if (v !== undefined) keep.set(id, v); });
    // their order, with items only this tab has put back after their neighbor here
    const order = theirs.map(csIdOf).filter(id => keep.has(id)), have = new Set(order), mo = mine.map(csIdOf);
    mo.forEach((id, i) => { if (!keep.has(id) || have.has(id)) return; let at = -1; for (let j = i - 1; j >= 0 && at < 0; j--) at = order.indexOf(mo[j]); order.splice(at + 1, 0, id); have.add(id); });
    return order.map(id => keep.get(id));
  }
  if (isObj(mine) && isObj(theirs) && !Array.isArray(mine) && !Array.isArray(theirs)){
    const plain = x => isObj(x) && !Array.isArray(x) ? x : {}, b = plain(base), w = plain(sent), o = {};
    new Set([...Object.keys(mine), ...Object.keys(theirs), ...Object.keys(b)]).forEach(k => { const v = pick(b[k], mine[k], theirs[k], w[k]); if (v !== undefined) o[k] = v; });
    return o;
  }
  return pick(base, mine, theirs, sent);
}
// Take in what another tab saved. force: before this tab saves, even with a dialog open.
function tabsPull(force){
  const ks = Object.keys(TABS.inbox).filter(k => TAB_KEYS[k]);
  if (!ks.length){ if (TABS.redraw && !force) tabsRedraw(); return false; }
  if (!force && $('#modal-root').innerHTML) return false; // a dialog is open; wait until it closes
  const inbox = TABS.inbox; TABS.inbox = {}; const got = [];
  ks.forEach(lk => { const k = TAB_KEYS[lk], str = inbox[lk], was = DB.mem[lk]; if (str == null || str === was) return; DB.mem[lk] = str; delete DB.pending[lk];
    const v = bigParse(str);
    if (k === 'meta'){ if (!isObj(v)) return;
      // combine part by part with this tab's own changes not saved yet, instead of replacing them
      const mine = S.meta, m = metaMerge3(bigParse(was), mine, v);
      S.meta = isObj(m) ? m : v;
      if (mine.savedAt || v.savedAt) S.meta.savedAt = String(mine.savedAt || '') > String(v.savedAt || '') ? mine.savedAt : v.savedAt;
      if (csJ(metaQuiet(S.meta)) !== csJ(metaQuiet(mine))) got.push('meta');
      if (csJ(metaQuiet(S.meta)) !== csJ(metaQuiet(v))) setTimeout(saveSoon, 0); // this tab had changes of its own: save the combined copy
      return; }
    // base: the copy both tabs last had (what this tab last took in from another). If this tab changed the part since then,
    // saved or not yet, combine instead of replacing.
    const base = TABS.got[lk] !== undefined ? TABS.got[lk] : was; TABS.got[lk] = str;
    if (base != null && csJ(S[k]) !== base){
      const theirsWin = (TABS.inAt[lk] || 0) > (TABS.sentAt || 0) || ((TABS.inAt[lk] || 0) === (TABS.sentAt || 0) && String(TABS.inId[lk] || '') > TABS.id);
      BIG_SET[k](tabsMerge3(bigParse(base), S[k], v, bigParse(was), theirsWin)); if (csJ(S[k]) !== csJ(v)) setTimeout(saveSoon, 0);
    } else BIG_SET[k](v);
    got.push(k); });
  if (!got.length) return false;
  TABS.n++;
  if (BIG.last && got.some(k => BIG.last.changed.includes(k))){ BIG.last = null; if (BIG.el){ BIG.el.remove(); BIG.el = null; } }
  if (got.includes('bank') || got.includes('config')){ UNDO.stack = []; UNDO.redo = []; UNDO.last = undoSnap(); UNDO.lastKey = ''; }
  if (!S.bank.some(q => q.id === S.ui.selId)) S.ui.selId = S.bank[0] && S.bank[0].id;
  S.dirty = true; S.statsDirty = true; TABS.redraw = 1;
  if (!force) tabsRedraw(); else setTimeout(tabsRedraw, 0);
  return true;
}
function tabsRedraw(){
  if (!TABS.redraw) return; if ($('#modal-root').innerHTML) return; // redrawn when the dialog closes
  // typing in a box here: redraw once the box is left, so the caret and the words being typed stay put
  if (csTyping()){ if (!TABS.waitBlur){ TABS.waitBlur = 1; document.addEventListener('focusout', () => { TABS.waitBlur = 0; setTimeout(tabsRedraw, 0); }, {once:true}); } return; }
  TABS.redraw = 0;
  if (S.ui.ws === 'draw' && S.ui.drawId && !dgCur()) S.ui.drawId = '';
  setWs(S.ui.ws); renderUndo();
}
// Coming back to this tab: take in anything another tab saved, even if its message was missed (for example while this tab was asleep).
async function tabsFocus(){
  if (document.visibilityState !== 'visible') return;
  if (tabsPull(false) || TABS.redraw) return;
  let st = null;
  try { st = DB.mode === 'idb' ? (DB.db ? await idbGet('kv', STAMP) : null) : localStorage.getItem(STAMP); st = typeof st === 'string' ? JSON.parse(st) : st; } catch { return; }
  if (!st || st.id === TABS.id || st.at === TABS.seen) return;
  if (saveT || DB.flushT || Object.keys(DB.pending).length || !storageOk) return; // this tab is still saving its own changes
  const fresh = {};
  try { if (DB.mode === 'idb') (await idbAll('kv')).forEach(([k, v]) => { fresh[k] = v; }); else Object.keys(TAB_KEYS).forEach(k => { const v = localStorage.getItem(k); if (v != null) fresh[k] = v; }); } catch { return; }
  if (saveT || DB.flushT || Object.keys(DB.pending).length) return;
  TABS.seen = st.at;
  Object.keys(TAB_KEYS).forEach(k => { if (fresh[k] != null && fresh[k] !== DB.mem[k] && !(k in TABS.inbox)) TABS.inbox[k] = fresh[k]; });
  tabsPull(false);
}

/* ---------- Search everything (Ctrl+K) ---------- */
const CMDS = [
  ['Make a new test', 'new test exam create start blank make', () => ACT['mt-new']()],
  ['My tests: open, copy or reuse a past test', 'my tests reuse copy duplicate template past old last year saved drafts', () => ACT['my-tests']()],
  ['Build for all my periods', 'periods build all versions print bundle cover sheet bell order unit test', () => ACT['per-build']()],
  ['Test blueprint', 'blueprint standards coverage plan honors regular same points heat fill', () => ACT['bp-open']()],
  ['Midterm or final from my plans', 'midterm final cumulative exam semester year units taught blueprint', () => ACT['bp-cumul']()],
  ['Quiz from what I taught', 'quiz taught lesson plans topics since last test covered so far blueprint', () => ACT['bp-taught']()],
  ['Team space: tests shared by my physics team', 'team share shared colleagues department teammates together exam set', () => ACT.team()],
  ['Share this test with my team', 'share team colleagues department teammates send exam set', () => ACT['tm-share']({dataset:{id:'cur'}})],
  ['Compare periods', 'periods period versions class compare fairness leak', () => ACT['per-grid']()],
  ['Courses I teach and class periods', 'courses periods honors regular ap units classes teach', () => ACT.courses()],
  ['New school year checklist', 'new school year checklist rollover august summer start setup next year', () => ACT['ny-open']()],
  ['Syllabus', 'syllabus course outline policies grading expectations print', () => ACT['sy-open']()],
  ['Student site (class link)', 'student site class link hub study students classroom topics open', () => ACT['student-site']()],
  ['Bell ringer', 'warm up bell ringer starter do now', () => ACT.bell({dataset:{}})],
  ['Study guide', 'study guide review sheet mild medium spicy', () => ACT['study-guide']({dataset:{}})],
  ['Retake pages', 'retake redo missed makeup', () => ACT.retake()],
  ['Go to the question bank', 'ws bank', () => setWs('bank')], ['Go to the test generator', 'ws gen make exam', () => setWs('gen')],
  ['Go to grading', 'ws grade enter answers', () => setWs('grade')], ['Go to the test library', 'ws lib saved tests', () => setWs('lib')], ['Go to data', 'ws data analysis results', () => setWs('data')], ['Go to review games', 'ws games review game play quiz race board kahoot blooket gimkit', () => setWs('games')], ['New review game', 'game make create board quiz race', () => { setWs('games'); gmNewDialog(); }],
  ['Add a question', 'new create', () => { setWs('bank'); ACT['add-q'](); }],
  ['Give the test in Google Classroom (Forms quiz)', 'google classroom forms quiz online assign lms', () => classroomDialog()],
  ['Student practice page (self-checking, solo or in groups)', 'practice online students link self check mastery study group', () => practiceDialog()],
  ['Keyboard shortcuts', 'keys hotkeys keyboard shortcut help', () => shortcutsDialog()],
  ['Reference sheet for each course', 'equation sheet formula reference course honors regular ap period', () => courseRefDialog()],
  ['Board problem: a random problem to put up for the class', 'board random review warm up project projector bell ringer', () => boardOpen()],
  ['Video lab: measure motion in a video, frame by frame', 'video lab motion tracking analysis frame kinematics graph questions', () => vlOpen({teacher:true})],
  ['New numbers for the whole test', 'reroll values randomize', () => ACT['rr-all']()],
  ['Starter drafts by standard', 'draft steels', () => ACT['draft-dialog']()],
  ['Find duplicate questions', 'dups', () => ACT['find-dups']()],
  ['Backup and restore', 'backup restore point', () => backupDialog()],
  ['Share or import questions', 'pack export import json hub', () => hubDialog()],
  ['Scan bubble sheets', 'scan camera phone print', () => { setWs('grade'); ACT['g-scan'](); }],
  ['Export to gradebook', 'csv powerschool google classroom', () => { setWs('grade'); ACT['g-gradebook'](); }],
  ['Curve scores', 'curve scale grades sqrt average', () => { setWs('grade'); ACT['g-curve'](); }],
  ['Import Google Forms or LMS results', 'csv import', () => { setWs('grade'); ACT['g-import'](); }],
  ['Phone scanner (use this on your phone)', 'phone camera scan bubble mobile', () => phoneScanner()],
  ['Paste phone scans', 'phone codes scan bubble', () => { setWs('grade'); phonePasteDialog(); }],
  ['Classes and rosters', 'roster students sis', () => ACT.rosters()],
  ['Seating charts', 'seating chart seats partners desks tables room layout groups', () => seatOpen()],
  ['Board tools: group leaders, random groups, work mode, timer, noise meter', 'board projector group leader random groups work mode sign silent partner timer countdown noise meter loud voice level', () => ctlOpen()],
  ['Group leaders for today', 'group leader table seating rotate', () => ctlOpen('lead')],
  ['Browser storage', 'space full meter', () => storageDialog()],
  ['Questions by textbook chapter (Holt / Walker)', 'textbook holt walker pearson chapter question set', () => textbookDialog()],
  ['New homework set', 'homework problem set assignment practice', () => docNewDialog('homework')],
  ['Review sheet for this test', 'review study guide practice test', () => docReviewDialog()],
  ['Import from slides, docs or tests', 'google drive slides docs powerpoint word pdf import problems worksheet', () => docImportDialog()],
  ['Google Drive setup', 'google drive connect settings', () => driveSetupDialog()],
  ['Remove sample questions', 'sample delete clear starter example', () => ACT['remove-samples']()],
  ['Settings', 'settings preferences options appearance dark mode notifications account sync courses', () => openSettings()],
  ['Notifications and reminders', 'notification reminder banner backup message popup toast turn off quiet', () => openSettings('notif')],
  ['Turn simple mode on or off', 'simple advanced', () => ACT.simple()],
  ['Help for this screen', 'help', () => ACT.help()], ['Take the tour', 'tour guide', () => tourDialog(0)],
  ['Show or hide the sidebar', 'panel collapse expand side hide show', () => { const st = paneState(S.ui.ws); st.hide = !st.hide; applyPanes(); saveSoon(); }],
  ['Show or hide the live sample', 'panel collapse expand preview sample', () => { setWs('bank'); const st = paneState('sample'); st.hide = !st.hide; applyPanes(); saveSoon(); }],
  ['Reset panel sizes', 'panel width resize reset layout', () => ACT['panes-reset']()],
  ['Undo', 'undo ctrl z', () => doUndo()], ['Redo', 'redo ctrl y', () => doRedo()]
];
function searchItems(q){
  const toks = q.toLowerCase().split(/\s+/).filter(Boolean), hit = (...xs) => { const h = xs.join(' ').toLowerCase(); return toks.every(t => h.includes(t)); };
  const out = [], take = (kind, list, n) => list.slice(0, n).forEach(x => out.push(Object.assign({kind}, x)));
  const rank = c => toks.length && c[0].toLowerCase().split(/\W+/).some(w => w.startsWith(toks[0])) ? 0 : 1;
  take('Actions', CMDS.filter(c => !toks.length || hit(c[0], c[1])).sort((a, b) => rank(a) - rank(b)).map(c => ({label:c[0], go:c[2]})), toks.length ? 6 : 12);
  if (!toks.length) return out;
  take('Questions', S.bank.filter(x => hit(x.title, x.topic, x.stem, x.standards, x.id)).map(x => ({label:x.title || 'Untitled question', sub:[x.topic, x.standards].filter(Boolean).join(' · '), go:() => ACT['go-q']({dataset:{id:x.id}})})), 8);
  // "copy unit 3" offers a copy of each matching test; any other words just find the test
  const CW = /^(copy|copies|duplicate|reuse|template|next|year|again)$/, wantCopy = toks.some(t => CW.test(t)), rest = toks.filter(t => !CW.test(t) && t !== 'of' && t !== 'a' && t !== 'for');
  const hitR = (...xs) => { const h = xs.join(' ').toLowerCase(); return rest.every(t => h.includes(t)); };
  const saved = S.history.filter(e => e.config && (wantCopy ? hitR : hit)(e.title, e.className, e.given, e.date, e.seed));
  const ips = (S.meta.drafts || []).filter(d => d.config && !wantCopy && hit(draftTitle(d.config), 'in progress draft'));
  if (wantCopy) take('Reuse a test', saved.flatMap(e => [{label:`Make a copy of “${e.title || 'Untitled test'}”`, sub:'Same questions, new numbers', go:() => ACT['mt-copy']({dataset:{id:e.id}})}, {label:`Copy “${e.title || 'Untitled test'}” for next year`, sub:'Swaps out questions flagged to replace', go:() => ACT['mt-fresh']({dataset:{id:e.id}})}]), 6);
  take('Tests', ips.map(d => ({label:draftTitle(d.config), sub:'In progress · My tests', go:() => ACT['ds-open']({dataset:{id:d.id}})})).concat(saved.map(e => ({label:e.title || 'Untitled test', sub:[e.className, e.given || (e.date || '').slice(0, 10)].filter(Boolean).join(' · '), go:() => { setWs('lib'); ACT['lib-sel']({dataset:{id:e.id}}); }}))), 6);
  let studs = []; try { studs = studentSummaries(); } catch {}
  const seen = new Set(studs.map(x => x.name.toLowerCase()));
  const rost = S.rosters.flatMap(r => (r.students || []).map(st => ({name:typeof st === 'string' ? st : st.name, cls:r.name}))).filter(x => x.name && !seen.has(x.name.toLowerCase()));
  take('Students', [...studs.filter(x => hit(x.name, x.cls)).map(x => ({label:x.name, sub:`${x.cls || ''} · ${x.tl.length} test${x.tl.length === 1 ? '' : 's'}`, go:() => { setWs('data'); S.ui.dview = 's'; ACT['stu-open']({dataset:{id:x.sid}}); }})),
    ...rost.filter(x => hit(x.name, x.cls)).map(x => ({label:x.name, sub:`${x.cls} · no graded tests yet`, go:() => ACT.rosters()}))], 6);
  take('Standards', STEELS.filter(r => hit(r[0], r[3], r[4] || '')).map(r => ({label:r[0], sub:r[3].length > 90 ? r[3].slice(0, 88) + '…' : r[3], go:() => { S.ui.search = r[0]; S.ui.ftype = ''; S.ui.ftopic = ''; S.ui.ftpc = ''; S.ui.flevel = ''; setWs('bank'); renderSidebar(); toast(`Showing questions tagged ${r[0]}`); }})), 5);
  return out;
}
async function searchDialog(){
  if ($('#modal-root').innerHTML) return;
  let items = [], cur = 0;
  const r = await modal({title:'Search everything', wide:true,
    body:`<input class="inp w-full" id="cmd-q" autofocus aria-label="Search EZA Physics" placeholder="Questions, saved tests, students, standards or actions…" role="combobox" aria-expanded="true" aria-controls="cmd-list" aria-autocomplete="list" autocomplete="off">
      <div id="cmd-list" role="listbox" aria-label="Results" class="cmd-list"></div><p class="help m-0 mt-2">↑ ↓ to move, Enter to open, Esc to close. Open this anywhere with Ctrl+K (⌘K on a Mac).</p>`,
    onOpen:root => {
      const inp = $('#cmd-q', root), list = $('#cmd-list', root);
      const pick = i => { root.dataset.pick = i; $('.mbox [data-mi="0"]', root).click(); };
      const draw = () => { let last = '';
        list.innerHTML = items.length ? items.map((x, i) => `${x.kind !== last ? `<div class="cmd-h" role="presentation">${esc(last = x.kind)}</div>` : ''}<div class="cmd-i" role="option" id="cmd-${i}" data-i="${i}" aria-selected="${i === cur}"><b>${esc(x.label)}</b>${x.sub ? `<span class="help">${esc(x.sub)}</span>` : ''}</div>`).join('') : '<p class="help m-0 p-2">Nothing matches.</p>';
        inp.setAttribute('aria-activedescendant', items.length ? 'cmd-' + cur : '');
        const a = $(`#cmd-${cur}`, list); if (a) a.scrollIntoView({block:'nearest'});
        $$('.cmd-i', list).forEach(el => { el.onmousedown = e => e.preventDefault(); el.onclick = () => pick(+el.dataset.i); }); };
      const run = () => { items = searchItems(inp.value.trim()); cur = 0; draw(); };
      inp.oninput = run;
      inp.onkeydown = e => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp'){ e.preventDefault(); if (items.length){ cur = (cur + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length; draw(); } }
        else if (e.key === 'Enter'){ e.preventDefault(); if (items[cur]) pick(cur); }
      };
      run();
    },
    actions:[{label:'Close', value:null, run:root => { const v = root.dataset.pick; delete root.dataset.pick; return v == null ? null : items[+v]; }}]});
  if (r && r.go) r.go();
}
ACT.search = () => searchDialog();
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k'){ e.preventDefault(); searchDialog(); }
});
/* ---------- Keyboard shortcuts sheet (press ?) ---------- */
function shortcutsDialog(){
  // On a Mac, macKeys (below) turns Ctrl into ⌘ and Alt into ⌥ in this list, the same as everywhere else
  const K = k => k.split(/\+(?=\S)/).map(x => `<kbd>${esc(x)}</kbd>`).join('<span class="kplus">+</span>');
  const groups = [['Anywhere', [['Ctrl+K', 'Search questions, tests and commands'], ['Ctrl+B', 'Put a board problem on the projector'], ['Ctrl+Z', 'Undo'], isMac() ? ['Shift+Ctrl+Z', 'Redo'] : ['Ctrl+Y', 'Redo'], ['?', 'This list'], ['Esc', 'Close a dialog or menu']]],
    ['Question bank', [['Alt+↓', 'Next question'], ['Alt+↑', 'Previous question'], ['↑ ↓', 'Move through the list'], ['Home', 'First question'], ['End', 'Last question']]],
    ['Panels', [['Click a divider', 'Hide that panel'], ['Enter', 'Hide the panel (on a divider)'], ['← →', 'Resize (on a divider)'], ['Home', 'Reset the size (on a divider)']]],
    ['Board problem', [['A', 'Show the answer'], ['S', 'Next solution step'], ['N', 'Next problem'], ['R', 'New numbers'], ['P', 'Start or pause the timer'], ['T', 'Class tally'], ['F', 'Full screen'], ['+ −', 'Text size']]],
    ['Video lab', [['→', 'Next frame'], ['←', 'Previous frame'], ['Ctrl+Z', 'Undo the last mark']]],
    ['Diagrams', [['?', 'The diagram editor has its own list: press ? while editing']]]];
  modal({title:'Keyboard shortcuts', wide:true, body:`<div class="kb-grid">${groups.map(([h, rows]) => `<section><h4>${esc(h)}</h4><table class="kb-tab"><tbody>${rows.map(([k, d]) => `<tr><td>${k.includes('divider') || k.includes(' ') && !k.includes('+') && k.length > 3 ? esc(k) : K(k)}</td><td>${esc(d)}</td></tr>`).join('')}</tbody></table></section>`).join('')}</div>`});
}
document.addEventListener('keydown', e => {
  if (e.key !== '?' || e.ctrlKey || e.metaKey || e.altKey) return; const t = e.target;
  if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
  if ($('#modal-root').innerHTML.trim() || (S.ui.ws === 'draw' && S.ui.drawId) || document.getElementById('vl') || document.getElementById('pg-proj')) return;
  if (typeof BD !== 'undefined' && BD.open) return;
  e.preventDefault(); shortcutsDialog();
});
/* ---------- Mac keyboard names ----------
   Source text writes shortcuts the PC way (Ctrl+K, Ctrl + Z, Alt+drag). The handlers already accept ⌘ for Ctrl,
   so on a Mac every hint, tooltip, menu and shortcut list shows the Mac keys instead: ⌘K, ⇧⌘Z for redo (⌘Y opens
   History in Chrome on a Mac), ⌘Return, ⌥ for Alt. A watcher rewrites text as it appears, so new hints need nothing
   extra. Typed content (fields, editable text) is never touched. */
function isMac(){ return /mac|iphone|ipad/i.test((navigator.platform || '') + ' ' + ((navigator.userAgentData && navigator.userAgentData.platform) || '')); }
function macKeyText(t){
  return t.replace(/\s*\(⌘K on a Mac\)/g, '')
    .replace(/\bShift\+Ctrl\+/g, '⇧⌘').replace(/\bCtrl\s*\+\s*Shift\s*\+\s*/g, '⇧⌘')
    .replace(/\bCtrl\s*\+\s*Y\b/g, '⇧⌘Z')
    .replace(/\bCtrl\s*\+\s*Enter\b/g, '⌘Return')
    .replace(/\bCtrl\s*\+\s*scroll\b/g, 'pinch or ⌘+scroll')
    .replace(/\b([Hh]old) Ctrl\b/g, '$1 ⌘')
    .replace(/\bCtrl\s*\+\s*(?!Cmd)/g, '⌘')
    .replace(/\bAlt\s*\+\s*/g, '⌥');
}
const MAC_ATTRS = ['title', 'aria-label', 'placeholder', 'data-tip'];
function macKeyNode(n){
  if (n.nodeType === 3){
    const p = n.parentNode, v = n.nodeValue;
    if (!p || !/Ctrl|Alt/.test(v) || p.isContentEditable || /^(TEXTAREA|SCRIPT|STYLE)$/.test(p.nodeName)) return;
    let w = macKeyText(v); if (p.nodeName === 'KBD') w = w.replace(/^\s*Ctrl\s*$/, '⌘').replace(/^\s*Alt\s*$/, '⌥').replace(/^\s*Shift\s*$/, '⇧');
    if (w !== v) n.nodeValue = w; return;
  }
  if (n.nodeType !== 1) return;
  const els = n.querySelectorAll ? [n, ...n.querySelectorAll('[title],[aria-label],[placeholder],[data-tip],[aria-keyshortcuts]')] : [n];
  for (const el of els){
    if (!el.getAttribute) continue;
    for (const a of MAC_ATTRS){ const v = el.getAttribute(a); if (v && /Ctrl|Alt/.test(v)){ const w = macKeyText(v); if (w !== v) el.setAttribute(a, w); } }
    const ks = el.getAttribute('aria-keyshortcuts'); if (ks && ks.includes('Control+')) el.setAttribute('aria-keyshortcuts', ks.replace(/Control\+/g, 'Meta+'));
  }
  if (n.isContentEditable) return;
  const tw = document.createTreeWalker(n, NodeFilter.SHOW_TEXT, {acceptNode:t => /Ctrl|Alt/.test(t.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT});
  const list = []; while (tw.nextNode()) list.push(tw.currentNode);
  list.forEach(macKeyNode);
}
function macKeys(){
  if (!isMac() || macKeys.on) return; macKeys.on = true;
  document.documentElement.classList.add('mac');
  macKeyNode(document.body);
  new MutationObserver(ms => { for (const m of ms){
    if (m.type === 'childList') m.addedNodes.forEach(macKeyNode);
    else if (m.type === 'characterData') macKeyNode(m.target);
    else if (m.type === 'attributes') macKeyNode(m.target);
  } }).observe(document.body, {subtree:true, childList:true, characterData:true, attributes:true, attributeFilter:MAC_ATTRS.concat('aria-keyshortcuts')});
}
macKeys();
/* ---------- Import class rosters from a SIS export ---------- */
function sisPick(head, re, not){ return head.findIndex(h => re.test(h) && !(not && not.test(h))); }
async function sisImportDialog(){
  let rows = [], head = [];
  const opts = (sel, blank) => (blank ? `<option value="">${blank}</option>` : '') + head.map((h, i) => `<option value="${i}"${String(sel) === String(i) ? ' selected' : ''}>${esc(h || 'Column ' + (i + 1))}</option>`).join('');
  const read = root => ({n:$('#si-n', root).value, id:$('#si-id', root).value, c:$('#si-c', root).value, c2:$('#si-c2', root).value, flip:$('#si-flip', root).checked, fi:sisPick(head, /first/i), la:sisPick(head, /last/i, /login|updated/i)});
  const r = await modal({title:'Import classes from your SIS', wide:true,
    body:`<p class="help">Export a class list (CSV) from PowerSchool, Infinite Campus, Skyward, Schoology, Canvas or Google Classroom, with one row per student and a column for the period or section. Paste it or choose the file.</p>
      <input type="file" id="si-file" accept=".csv,.tsv,.txt" class="mb-2"><textarea class="inp mono" id="si-text" rows="6" placeholder="Paste the export here, including the header row"></textarea>
      <div id="si-map" class="mt-3"></div>`,
    onOpen:root => {
      const draw = () => { rows = parseCSV($('#si-text', root).value); head = (rows[0] || []).map(x => String(x).trim()); const box = $('#si-map', root);
        if (rows.length < 2){ box.innerHTML = ''; return; }
        const first = sisPick(head, /first/i), last = sisPick(head, /last/i, /login|updated/i), full = sisPick(head, /^(student\s*)?(full\s*)?name$|^student$/i);
        const id = sisPick(head, /student\s*(number|id|#)|^id$|sis|local id|state id/i), email = sisPick(head, /e-?mail/i), cls = sisPick(head, /period|section|class|block|expression|hour/i, /name/i);
        box.innerHTML = `<div class="grid sm:grid-cols-2 gap-3">
          <label class="fld"><span class="fld-l">Student name</span><select class="inp" id="si-n">${first >= 0 && last >= 0 ? '<option value="fl" selected>First name + Last name</option>' : ''}${opts(first >= 0 && last >= 0 ? '' : full >= 0 ? full : 0)}</select></label>
          <label class="fld"><span class="fld-l">Student ID or email (for gradebook exports)</span><select class="inp" id="si-id">${opts(id >= 0 ? id : email >= 0 ? email : '', '(none)')}</select></label>
          <label class="fld"><span class="fld-l">Class / period column</span><select class="inp" id="si-c">${opts(cls >= 0 ? cls : '', '(one class for everyone)')}</select></label>
          <label class="fld"><span class="fld-l">Add the course name too (optional)</span><select class="inp" id="si-c2">${opts('', '(no)')}</select></label></div>
          <label class="tog mt-2"><input type="checkbox" id="si-flip" checked>Turn “Last, First” into “First Last”</label>
          <div id="si-prev" class="help mt-2"></div>`;
        const preview = () => { const g = sisGroups(rows, read(root)); $('#si-prev', root).innerHTML = g.length ? `${g.reduce((a, x) => a + x.students.length, 0)} students in ${g.length} class${g.length === 1 ? '' : 'es'}: ${g.map(x => `<b>${esc(x.name)}</b> (${x.students.length})`).join(', ')}` : 'No students found yet.'; };
        $$('#si-map select, #si-map input', root).forEach(x => x.addEventListener('change', preview)); preview(); };
      $('#si-text', root).addEventListener('input', draw);
      $('#si-file', root).addEventListener('change', async e => { const f = e.target.files[0]; if (f){ $('#si-text', root).value = await readFileText(f); draw(); } });
    },
    actions:[{label:'Cancel', value:null}, {label:'Import classes', kind:'primary', run:root => { if (rows.length < 2){ toast('Paste or choose an export first', 'error'); return false; } const g = sisGroups(rows, read(root)); if (!g.length){ toast('No student names found in that column', 'error'); return false; } return g; }}]});
  if (!r) return;
  let newC = 0, newS = 0;
  r.forEach(g => { let ro = S.rosters.find(x => x.name.toLowerCase() === g.name.toLowerCase());
    if (!ro){ ro = {id:uid(), name:g.name, students:[], ids:{}}; S.rosters.push(ro); newC++; }
    ro.ids = ro.ids || {}; const have = new Set(ro.students.map(n => n.toLowerCase()));
    g.students.forEach(st => { if (!have.has(st.name.toLowerCase())){ ro.students.push(st.name); have.add(st.name.toLowerCase()); newS++; } if (st.id) ro.ids[st.name.toLowerCase()] = st.id; }); });
  saveSoon(); if (S.ui.ws === 'grade') renderGrade();
  toast(`Imported ${newS} student${newS === 1 ? '' : 's'} into ${r.length} class${r.length === 1 ? '' : 'es'}${newC ? ` (${newC} new)` : ''}`, 'success');
}
function sisGroups(rows, m){
  const groups = new Map();
  rows.slice(1).forEach(row => { let name = m.n === 'fl' ? `${(row[m.fi] || '').trim()} ${(row[m.la] || '').trim()}`.trim() : String(row[+m.n] || '').trim();
    if (m.flip && /^[^,]+,\s*[^,]+$/.test(name)){ const [l, f] = name.split(','); name = `${f.trim()} ${l.trim()}`; }
    name = name.replace(/\s+/g, ' '); if (!name) return;
    let cls = m.c !== '' ? String(row[+m.c] || '').trim() : 'Imported class'; if (/^\d+[A-Za-z]?$/.test(cls)) cls = 'Period ' + cls;
    if (m.c2 !== '' && row[+m.c2]) cls = `${String(row[+m.c2]).trim()} · ${cls}`;
    if (!cls) cls = 'Imported class';
    if (!groups.has(cls)) groups.set(cls, []);
    groups.get(cls).push({name, id:m.id !== '' ? String(row[+m.id] || '').trim() : ''}); });
  return [...groups.entries()].sort((a, b) => a[0].localeCompare(b[0], undefined, {numeric:true})).map(([name, students]) => ({name, students}));
}
ACT['sis-import'] = () => sisImportDialog();
/* ---------- Starter question drafts by standard ---------- */
let DRAFTS = null;
const draftsFor = c => { DRAFTS = DRAFTS || draftLibrary(); return (DRAFTS[c] || []).map((q, i) => { const o = Object.assign({}, q, {id:`draft-${c}-${i}`, standards:c}); return typeof solApply === 'function' ? solApply(o) : o; }); };
const draftCodes = () => { DRAFTS = DRAFTS || draftLibrary(); return Object.keys(DRAFTS); };
function addDrafts(list){
  let n = 0; list.forEach(raw => { if (S.bank.some(q => q.id === raw.id)) return; const q = normalizeQuestion(clone(raw)); q.draft = true; S.bank.push(q); n++; });
  if (n){ S.dirty = true; saveSoon(); }
  return n;
}
async function draftDialog(only){
  const codes = (only ? [only] : draftCodes());
  const r = await modal({title:only ? `Starter drafts for ${only}` : 'Starter question drafts by standard', wide:true,
    body:`<p class="help">Ready-made questions with randomized numbers, written for the PA STEELS physics standards. They go into your bank marked <b>Draft</b> and are not added to the current exam. Check the numbers and wording, then click “Mark reviewed”.</p>
      <div style="max-height:56vh;overflow:auto" class="grid gap-2" id="dr-list">${codes.map(c => { const ds = draftsFor(c), cov = S.bank.filter(q => splitStd(q.standards).map(stdCanon).includes(c) && !q.draft).length;
        return `<div class="boxrow"><div><b class="mono">${c}</b> <span class="help">${esc(stdName(c))} · ${cov ? `${cov} question${cov === 1 ? '' : 's'} already in your bank` : '<b style="color:var(--hot)">no questions yet</b>'}</span></div>${ds.map(d => { const have = S.bank.some(q => q.id === d.id);
          return `<label class="tog items-start"><input type="checkbox" class="dr-c" value="${esc(d.id)}"${have ? ' disabled checked' : !cov ? ' checked' : ''}><span>${esc(d.title)} <span class="help">· ${TYPE_LABEL[d.type]} · ${LEVEL_LABEL[d.level] || ''}${have ? ' · already added' : ''}</span></span></label>`; }).join('')}</div>`; }).join('')}</div>`,
    onOpen:root => { const all = codes.flatMap(draftsFor); qpvAttach(root, $('#dr-list', root), {find:id => { const d = all.find(x => x.id === id); try { return d ? normalizeQuestion(clone(d)) : null; } catch { return null; } }}); },
    actions:[{label:'Cancel', value:null}, {label:'Add to my bank', kind:'primary', run:root => $$('.dr-c', root).filter(x => x.checked && !x.disabled).map(x => x.value)}]});
  if (!r) return;
  if (!r.length){ toast('Nothing new selected'); return; }
  const all = codes.flatMap(draftsFor), n = addDrafts(all.filter(d => r.includes(d.id)));
  rerender(); toast(`Added ${n} draft question${n === 1 ? '' : 's'} to your bank. Look for the Draft tag.`, 'success');
}
async function textbookDialog(){
  const all = textbookQuestions(), have = new Set(S.bank.map(q => q.id));
  const mine = MY_UNITS.size, tops = TB_TOPICS.slice().sort((a, b) => unitRank(a[1]) - unitRank(b[1])), cut = mine ? tops.findIndex(t => !MY_UNITS.has(t[1])) : -1;
  const rows = tops.map(([key, topic, holt, walker], ti) => (ti === cut ? '<div class="qg-other" style="margin:4px 0 0">Not in your courses</div>' : '') + (() => { const qs = all.filter(q => q.tbKey === key), added = qs.filter(q => have.has(q.id)).length;
    return `<label class="tog items-start boxrow" style="padding:8px 10px;display:flex;flex-direction:row;gap:10px"><input type="checkbox" class="tb-c" style="margin-top:3px" value="${key}"${added === qs.length ? ' disabled checked' : ''}><span><b>${esc(topic)}</b> <span class="help">Holt Ch. ${esc(holt)} · Walker Ch. ${esc(walker)} · ${qs.length} questions${added ? ` · ${added === qs.length ? 'all' : added} already in your bank` : ''}</span><span class="help" style="display:block">${esc(qs.map(q => q.title).join(' · '))}</span></span></label>`; })()).join('');
  const r = await modal({title:'Questions by textbook chapter', wide:true,
    body:`<p class="help" style="font-size:14px;margin-top:0">${all.length} original EZA Physics questions that follow the chapter order of <b>Holt Physics</b> and <b>Walker, Physics</b> (Pearson). They are written for EZA Physics, not copied from either book. Numerical ones get new numbers on every version. Each is tagged with its chapters, topic, standard and heat level, and goes into your bank marked <b>Draft</b> so you can check it. Group the bank by <b>Textbook chapter</b> to browse them.</p>
      <div class="flex gap-2 mb-2">${mine ? '<button class="btn sm" data-tb="mine">Select my courses</button>' : ''}<button class="btn sm" data-tb="all">Select all</button><button class="btn sm" data-tb="none">Select none</button></div>
      <div style="max-height:52vh;overflow:auto" class="grid gap-2">${rows}</div>`,
    onOpen:root => { $$('[data-tb]', root).forEach(b => b.onclick = () => $$('.tb-c:not(:disabled)', root).forEach(c => { const t = (TB_TOPICS.find(x => x[0] === c.value) || [])[1]; c.checked = b.dataset.tb === 'all' || (b.dataset.tb === 'mine' && MY_UNITS.has(t)); })); },
    actions:[{label:'Cancel', value:null}, {label:'Add to my bank', kind:'primary', run:root => $$('.tb-c', root).filter(c => c.checked && !c.disabled).map(c => c.value)}]});
  if (!r) return;
  if (!r.length){ toast('Nothing new selected'); return; }
  const n = addDrafts(all.filter(q => r.includes(q.tbKey)).map(q => { const c = Object.assign({}, q); c.tbKey = undefined; return c; }));
  S.ui.qgroup = 'chapter'; S.ui.qcol = {}; S.ui.search = ''; S.ui.ftype = ''; S.ui.ftopic = ''; S.ui.ftpc = ''; S.ui.flevel = '';
  if (S.ui.ws !== 'bank') setWs('bank'); rerender(); renderFilters();
  toast(`Added ${n} draft question${n === 1 ? '' : 's'}, grouped by textbook chapter`, 'success');
}
Object.assign(ACT, {
  'textbook-dialog':() => textbookDialog(),
  'draft-dialog':b => draftDialog(b && b.dataset.c),
  'draft-ok':b => { const q = S.bank.find(x => x.id === b.dataset.id); if (!q) return; q.draft = false; S.dirty = true; saveSoon(); rerender(); toast('Marked reviewed'); }
});
/* ---------- Bubble-sheet scanning ----------
   Scan sheets are drawn as one SVG with four solid corner squares. A photo is lined up on those squares
   (a perspective transform), then every bubble is measured for how dark it is. Units: 1 = 0.01 in. */
const SC = {W:770, H:1020, fid:40, fids:[[30, 30], [740, 30], [30, 990], [740, 990]], cols:[60, 300, 540], top:200, rowH:26, rows:29, bx:42, bdx:30, r:10, bits:16, bitX:430, bitY:96, bitS:14, bitDX:20};
const scanChoices = it => it.type === 'true-false' ? ['T', 'F'] : (it.type === 'multiple-choice' || it.type === 'multi-select') ? it.options.map(o => o.letter) : null;
function scanLayout(ver){
  const items = ver.sections.flatMap(s => s.items), cells = [];
  let i = 0;
  items.forEach(it => { const col = Math.floor(i / SC.rows), row = i % SC.rows; if (col >= SC.cols.length) return;
    cells.push({it, x:SC.cols[col], y:SC.top + row * SC.rowH, ch:scanChoices(it)}); i++; });
  return {cells, overflow:items.length > SC.cols.length * SC.rows};
}
function scanCode(verIdx, rosterIdx, stuIdx){ // 4 bits version, 3 bits class, 7 bits student (0 = blank), 2 check bits
  const v = (verIdx & 15) | ((rosterIdx & 7) << 4) | ((stuIdx & 127) << 7); const ones = v.toString(2).split('1').length - 1;
  return v | ((ones & 3) << 14);
}
function scanDecode(bits){ let v = 0; bits.forEach((b, i) => { if (b) v |= 1 << i; }); const body = v & 0x3fff, ones = body.toString(2).split('1').length - 1;
  return {ok:((v >> 14) & 3) === (ones & 3), ver:body & 15, roster:(body >> 4) & 7, stu:(body >> 7) & 127}; }
function scanSheetSVG(ver, cfg, name, code){
  const L = scanLayout(ver), t = esc(cfg.title || 'Physics Exam');
  let g = SC.fids.map(([x, y]) => `<rect x="${x - SC.fid / 2}" y="${y - SC.fid / 2}" width="${SC.fid}" height="${SC.fid}" fill="#000"/>`).join('');
  g += `<text x="70" y="44" font-size="22" font-weight="700">${t}</text><text x="70" y="68" font-size="13" fill="#444">Answer sheet · Version ${esc(ver.letter)} · Fill each bubble completely with a dark pencil or pen.</text>`;
  g += `<text x="70" y="112" font-size="14">Name</text><line x1="112" y1="114" x2="400" y2="114" stroke="#000" stroke-width="1"/>${name ? `<text x="118" y="110" font-size="16" font-weight="600">${esc(name)}</text>` : ''}`;
  for (let b = 0; b < SC.bits; b++){ const on = (code >> b) & 1; g += `<rect x="${SC.bitX + b * SC.bitDX}" y="${SC.bitY}" width="${SC.bitS}" height="${SC.bitS}" fill="${on ? '#000' : 'none'}" stroke="${on ? '#000' : '#bbb'}" stroke-width="1"/>`; }
  g += `<text x="${SC.bitX}" y="${SC.bitY + 32}" font-size="10" fill="#888">Scan code · do not write here</text>`;
  g += `<text x="70" y="150" font-size="11" fill="#555">Written answers (numbers, words, matching, ranking) go on the test itself; your teacher enters those.</text>`;
  L.cells.forEach(c => { const y = c.y; g += `<text x="${c.x + 28}" y="${y + 4}" font-size="13" font-weight="700" text-anchor="end">${c.it.num}</text>`;
    if (c.ch) c.ch.forEach((l, j) => { const cx = c.x + SC.bx + j * SC.bdx; g += `<circle cx="${cx}" cy="${y}" r="${SC.r}" fill="none" stroke="#222" stroke-width="1.3"/><text x="${cx}" y="${y + 3.5}" font-size="9.5" text-anchor="middle" fill="#9aa">${l}</text>`; });
    else g += `<text x="${c.x + SC.bx - 8}" y="${y + 4}" font-size="10.5" fill="#999">${esc(TYPE_LABEL[c.it.type])}: on the test</text>`; });
  return `<svg class="scan-svg" viewBox="0 0 ${SC.W} ${SC.H}" xmlns="http://www.w3.org/2000/svg" font-family="Inter, Arial, sans-serif">${g}</svg>`;
}
const scanPage = (ver, cfg, name, code) => `<div class="paper scanp">${scanSheetSVG(ver, cfg, name, code)}</div>`;

/* --- image analysis --- */
function solve8(A, b){ // Gaussian elimination
  const n = b.length; for (let i = 0; i < n; i++){ let p = i; for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;
    [A[i], A[p]] = [A[p], A[i]]; [b[i], b[p]] = [b[p], b[i]]; if (Math.abs(A[i][i]) < 1e-12) return null;
    for (let r = 0; r < n; r++){ if (r === i) continue; const f = A[r][i] / A[i][i]; for (let c = i; c < n; c++) A[r][c] -= f * A[i][c]; b[r] -= f * b[i]; } }
  return b.map((v, i) => v / A[i][i]);
}
function homography(src, dst){ const A = [], b = [];
  src.forEach(([x, y], i) => { const [u, v] = dst[i]; A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u); A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v); });
  const h = solve8(A, b); return h && (([x, y]) => { const w = h[6] * x + h[7] * y + 1; return [(h[0] * x + h[1] * y + h[2]) / w, (h[3] * x + h[4] * y + h[5]) / w]; }); }
async function loadScanImage(file){
  const url = URL.createObjectURL(file);
  try { const img = await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('Could not open that image')); im.src = url; });
    const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight)), w = Math.round(img.naturalWidth * k), h = Math.round(img.naturalHeight * k);
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0, w, h);
    return {data:cx.getImageData(0, 0, w, h), w, h, thumb:cv.toDataURL('image/jpeg', 0.5)}; }
  finally { URL.revokeObjectURL(url); }
}
function scanGeom(img){
  const {w, h} = img, d = img.data.data, g = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) g[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
  // paper brightness map: 90th percentile in tiles, bilinear
  const T = 12, tw = Math.ceil(w / T), th = Math.ceil(h / T), paper = new Float32Array(T * T);
  for (let ty = 0; ty < T; ty++) for (let tx = 0; tx < T; tx++){ const vals = []; for (let y = ty * th; y < Math.min(h, (ty + 1) * th); y += 2) for (let x = tx * tw; x < Math.min(w, (tx + 1) * tw); x += 2) vals.push(g[y * w + x]); vals.sort((a, b) => a - b); paper[ty * T + tx] = vals.length ? Math.max(60, vals[Math.floor(vals.length * 0.9)]) : 255; }
  const paperAt = (x, y) => { const fx = Math.min(T - 1.001, Math.max(0, x / tw - 0.5)), fy = Math.min(T - 1.001, Math.max(0, y / th - 0.5)), x0 = Math.floor(fx), y0 = Math.floor(fy), ax = fx - x0, ay = fy - y0, P = (a, b) => paper[Math.min(T - 1, b) * T + Math.min(T - 1, a)];
    return P(x0, y0) * (1 - ax) * (1 - ay) + P(x0 + 1, y0) * ax * (1 - ay) + P(x0, y0 + 1) * (1 - ax) * ay + P(x0 + 1, y0 + 1) * ax * ay; };
  const dark = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) dark[y * w + x] = g[y * w + x] < paperAt(x, y) * 0.55 ? 1 : 0;
  // connected components of dark pixels -> solid squares
  const lab = new Int32Array(w * h), blobs = [], stack = [];
  for (let s = 0; s < w * h; s++){ if (!dark[s] || lab[s]) continue; const id = blobs.length + 1; let n = 0, x0 = w, y0 = h, x1 = 0, y1 = 0, sx = 0, sy = 0; stack.push(s); lab[s] = id;
    while (stack.length){ const p = stack.pop(), px = p % w, py = (p - px) / w; n++; sx += px; sy += py; if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py;
      for (const q of [p - 1, p + 1, p - w, p + w]){ if (q < 0 || q >= w * h || lab[q] || !dark[q]) continue; if ((q === p - 1 && px === 0) || (q === p + 1 && px === w - 1)) continue; lab[q] = id; stack.push(q); } }
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1; if (n > 30) blobs.push({n, cx:sx / n, cy:sy / n, bw, bh, fill:n / (bw * bh), asp:bw / bh}); }
  const sq = blobs.filter(b => b.fill > 0.7 && b.asp > 0.6 && b.asp < 1.6 && b.n > w * h * 0.0004 && b.n < w * h * 0.03).sort((a, b) => b.n - a.n).slice(0, 10);
  if (sq.length < 4) return {error:'Could not find the four black corner squares. Make sure the whole sheet is in the photo, flat and well lit.'};
  const med = sq.slice(0, 4).map(b => b.n).sort((a, b) => a - b)[1], cand = sq.filter(b => b.n > med * 0.45 && b.n < med * 2.2);
  const corners = [[0, 0], [w, 0], [0, h], [w, h]].map(([X, Y]) => cand.slice().sort((a, b) => Math.hypot(a.cx - X, a.cy - Y) - Math.hypot(b.cx - X, b.cy - Y))[0]);
  if (new Set(corners).size < 4) return {error:'Could not tell the corner squares apart. Retake the photo straight on, with the whole page showing.'};
  const H = homography(SC.fids, corners.map(b => [b.cx, b.cy])); if (!H) return {error:'The sheet is too tilted to read. Retake the photo straight on.'};
  const fillAt = (x, y, rad) => { const [cx, cy] = H([x, y]), [ex] = H([x + rad, y]), [, ey] = H([x, y + rad]), rx = Math.abs(ex - cx), ry = Math.abs(ey - cy); let n = 0, k = 0;
    for (let yy = Math.floor(cy - ry); yy <= cy + ry; yy++) for (let xx = Math.floor(cx - rx); xx <= cx + rx; xx++){ if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue; if (((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 > 1) continue; n++; if (g[yy * w + xx] < paperAt(xx, yy) * 0.62) k++; }
    return n ? k / n : 0; };
  const bits = []; for (let b = 0; b < SC.bits; b++) bits.push(fillAt(SC.bitX + b * SC.bitDX + SC.bitS / 2, SC.bitY + SC.bitS / 2, SC.bitS * 0.32) > 0.5);
  return {fillAt, bits};
}
function analyzeScan(img, ver){
  const G = scanGeom(img); if (G.error) return G;
  return readCells(scanDecode(G.bits), ver, (c, j) => G.fillAt(c.x + SC.bx + j * SC.bdx, c.y, SC.r * 0.62));
}
function readCells(code, ver, fill){
  const L = scanLayout(ver), answers = {}, flags = [];
  L.cells.forEach(c => { if (!c.ch) return; const f = c.ch.map((l, j) => fill(c, j)); const mx = Math.max(...f);
    const marked = c.ch.filter((l, j) => f[j] > 0.42 && f[j] > mx * 0.55);
    if (c.it.type === 'multi-select'){ answers[c.it.num] = marked.join(''); }
    else if (marked.length === 1) answers[c.it.num] = marked[0];
    else if (marked.length > 1){ answers[c.it.num] = ''; flags.push(`${c.it.num}: more than one bubble`); }
    else { answers[c.it.num] = ''; if (mx > 0.25) flags.push(`${c.it.num}: faint mark`); } });
  return {code, answers, flags};
}
/* --- phone handoff: the phone reads every possible bubble and sends a short text line per sheet; the computer matches it to the test --- */
const PH_MAXOPT = 6, PH_SLOTS = SC.cols.length * SC.rows;
function phoneRead(img){
  const G = scanGeom(img); if (G.error) return G;
  let v = 0; G.bits.forEach((b, i) => { if (b) v |= 1 << i; });
  let marks = '', n = 0;
  for (let slot = 0; slot < PH_SLOTS; slot++){ const x = SC.cols[Math.floor(slot / SC.rows)], y = SC.top + (slot % SC.rows) * SC.rowH;
    for (let j = 0; j < PH_MAXOPT; j++){ const f = G.fillAt(x + SC.bx + j * SC.bdx, y, SC.r * 0.62); if (f < 0.15) continue;
      marks += (slot * PH_MAXOPT + j).toString(36).padStart(2, '0') + Math.min(9, Math.round(f * 10)); if (f > 0.42) n++; } }
  return {line:`PG1-${v.toString(16).padStart(4, '0')}-${marks}`, code:scanDecode(G.bits), marks:n};
}
function phoneParse(text){
  return String(text || '').split(/[\s,;]+/).map(t => t.trim()).filter(t => /^PG1-[0-9a-f]{4}-[0-9a-z]*$/i.test(t)).map(t => {
    const [, hex, m] = t.split('-'), v = parseInt(hex, 16), bits = []; for (let i = 0; i < SC.bits; i++) bits.push(!!(v >> i & 1));
    const f = {}; for (let i = 0; i + 3 <= m.length; i += 3) f[parseInt(m.slice(i, i + 2), 36)] = +m[i + 2] / 10;
    return {code:scanDecode(bits), f};
  });
}
function phoneToResults(text){
  const sheets = phoneParse(text), out = [];
  sheets.forEach((sh, i) => {
    const ver = sh.code.ok && S.gen[sh.code.ver] ? S.gen[sh.code.ver] : gradeVer(); if (!ver){ out.push({file:`Sheet ${i + 1}`, error:'Make a test first.'}); return; }
    const slotOf = c => SC.cols.indexOf(c.x) * SC.rows + Math.round((c.y - SC.top) / SC.rowH);
    const r = readCells(sh.code, ver, (c, j) => sh.f[slotOf(c) * PH_MAXOPT + j] || 0);
    r.ver = ver; r.file = `Phone sheet ${i + 1}`; r.thumb = '';
    if (sh.code.ok && sh.code.stu){ const ro = S.rosters[sh.code.roster]; const n = ro && ro.students[sh.code.stu - 1]; if (n){ r.who = n; r.cls = ro.name; } }
    out.push(r);
  });
  return out;
}
async function phoneScanner(){
  const lines = [];
  await modal({title:'Phone scanner', wide:true,
    body:`<p class="m-0 mb-2">Photograph each bubble sheet. This phone reads the bubbles and makes a short code for each sheet. Then send the codes to your computer and paste them into <b>Grading → Enter answers → Paste phone scans</b>. No pictures leave this phone.</p>
      <div class="flex flex-wrap gap-2 items-center"><label class="btn primary">Take photo of a sheet…<input type="file" id="ph-files" accept="image/*" capture="environment" multiple hidden></label><span class="help" id="ph-status" aria-live="polite"></span></div>
      <div id="ph-list" class="grid gap-1 mt-2"></div>
      <div class="boxrow mt-3"><b>Send to your computer</b><span class="help">Share opens your phone’s share menu (email it to yourself, AirDrop, Messages or Google Keep). Copy works if your phone and computer share a clipboard.</span>
        <textarea class="inp mono" id="ph-out" rows="4" readonly aria-label="Scan codes to send"></textarea>
        <div class="flex flex-wrap gap-2"><button class="btn primary" id="ph-share" disabled>Share…</button><button class="btn" id="ph-copy" disabled>Copy</button><a class="btn" id="ph-mail" aria-disabled="true">Email to myself</a><button class="btn ghost" id="ph-clear" disabled>Start over</button></div></div>`,
    onOpen:root => {
      const out = () => lines.map(x => x.line).join('\n');
      const draw = () => { $('#ph-list', root).innerHTML = lines.map((x, i) => `<div class="flex gap-2 items-center text-[13px]"><b>Sheet ${i + 1}</b><span class="help">${x.code.ok ? (x.code.stu ? `version ${'ABCDEFGHIJKLMNOP'[x.code.ver]}, class ${x.code.roster + 1}, student ${x.code.stu}` : `version ${'ABCDEFGHIJKLMNOP'[x.code.ver]}, name written in`) : 'scan code unreadable, you can pick the student on the computer'} · ${x.marks} filled bubble${x.marks === 1 ? '' : 's'}</span></div>`).join('');
        const t = out(); $('#ph-out', root).value = t; ['#ph-share', '#ph-copy', '#ph-clear'].forEach(id => { $(id, root).disabled = !lines.length; });
        const m = $('#ph-mail', root); m.href = lines.length ? `mailto:?subject=${encodeURIComponent('EZA Physics phone scans')}&body=${encodeURIComponent(t)}` : '#'; m.setAttribute('aria-disabled', !lines.length); };
      $('#ph-files', root).addEventListener('change', async e => { const files = [...e.target.files]; e.target.value = '';
        for (const f of files){ $('#ph-status', root).textContent = 'Reading the sheet…'; try { const img = await loadScanImage(f), r = phoneRead(img); if (r.error) toast(r.error, 'error'); else { lines.push(r); toast(`Sheet ${lines.length} read`, 'success'); } } catch (err){ toast(err.message || 'Could not read that photo', 'error'); } }
        $('#ph-status', root).textContent = lines.length ? `${lines.length} sheet${lines.length === 1 ? '' : 's'} read` : ''; draw(); });
      $('#ph-share', root).onclick = async () => { const t = out(); if (navigator.share){ try { await navigator.share({title:'EZA Physics phone scans', text:t}); return; } catch (e){ if (e && e.name === 'AbortError') return; } } const ok = await copyText(t); toast(ok ? 'Sharing is not available here, so the codes were copied instead' : 'Could not share or copy', ok ? 'success' : 'error'); };
      $('#ph-copy', root).onclick = async () => { const ok = await copyText(out()); toast(ok ? 'Copied' : 'Copy failed', ok ? 'success' : 'error'); };
      $('#ph-clear', root).onclick = () => { lines.length = 0; draw(); };
      draw();
    },
    actions:[{label:'Close', value:null}]});
}
async function phonePasteDialog(){
  const v0 = gradeVer(); if (!v0) return;
  let results = [];
  await modal({title:'Scan with a phone', wide:true,
    body:`<div class="boxrow mb-3"><b>On your phone</b><span class="help">1. Open this same EZA Physics page on your phone. 2. Open search (the Search button at the top) and choose <b>Phone scanner</b>, or tap the button below if you are on the phone now. 3. Photograph each sheet. 4. Tap <b>Share</b> and send the codes to yourself (email works everywhere).</span><div><button class="btn" id="pp-phone">I’m on my phone: open the phone scanner</button></div></div>
      <div class="boxrow"><b>On this computer</b><span class="help">Paste the codes from your phone. Sheets printed for a class are matched to students automatically.</span>
        <textarea class="inp mono" id="pp-text" rows="5" placeholder="PG1-…" aria-label="Codes from the phone"></textarea><div><button class="btn primary" id="pp-read">Read codes</button></div>
        <div id="sc-results" class="grid gap-2"></div></div>`,
    onOpen:root => {
      $('#pp-phone', root).onclick = () => { root.dataset.pick = 'phone'; $('.mbox [data-mi="0"]', root).click(); };
      $('#pp-read', root).onclick = () => { results = phoneToResults($('#pp-text', root).value); if (!results.length){ toast('No phone codes found. They start with PG1-', 'error'); return; } drawResults(root, results); };
      root.addEventListener('change', e => { const s = e.target.closest('.sc-who'); if (s) results[+s.dataset.i].who = s.value; });
      root.addEventListener('click', e => { if (e.target.closest('#sc-apply')){ applyScans(results); drawResults(root, results.filter(r => !r.applied)); results = results.filter(r => !r.applied); } });
    },
    actions:[{label:'Close', value:null, run:root => { const v = root.dataset.pick; delete root.dataset.pick; return v || null; }}]}).then(v => { if (v === 'phone') phoneScanner(); });
}
ACT['g-phone'] = () => phonePasteDialog();
ACT['phone-scan'] = () => phoneScanner();
/* --- dialog --- */
async function scanDialog(){
  const v0 = gradeVer(); if (!v0) return;
  const rosterOpts = S.rosters.map((r, i) => `<option value="${i}"${S.ui.groster === r.id ? ' selected' : ''}>${esc(r.name)} (${r.students.length})</option>`).join('');
  const results = [];
  await modal({title:'Bubble sheets: print and scan', wide:true,
    body:`<div class="boxrow mb-3"><b>1. Print scan sheets</b><span class="help">Multiple choice, multiple select and true/false questions get bubbles. Written answers stay on the test. Sheets printed for a class carry each student’s name and a scan code, so they are matched automatically.</span>
        <div class="flex flex-wrap gap-2 items-end"><label class="fld"><span class="fld-l">Version</span><select class="inp" id="sc-ver" style="width:auto">${S.gen.map(g => `<option${g.letter === v0.letter ? ' selected' : ''}>${g.letter}</option>`).join('')}</select></label>
        <label class="fld"><span class="fld-l">For</span><select class="inp" id="sc-for" style="width:auto"><option value="blank">Blank sheets (names written in)</option>${rosterOpts}</select></label>
        <label class="fld" id="sc-nwrap"><span class="fld-l">How many</span><input class="inp" type="number" id="sc-n" min="1" max="200" value="30" style="width:90px"></label>
        <button class="btn" id="sc-print">Print sheets</button></div></div>
      <div class="boxrow"><b>2. Scan</b><span class="help">Take a photo of each sheet, straight on, with all four black corner squares showing. On a phone or tablet the button opens the camera; on a computer, choose photos (many at once is fine) or scanner images (JPG or PNG). You can also scan with your phone and use <b>Enter answers → Paste phone scans</b>.</span>
        <div class="flex flex-wrap gap-2 items-center"><label class="btn primary">Take or choose photos…<input type="file" id="sc-files" accept="image/*" capture="environment" multiple hidden></label><button class="btn" id="sc-cam"${navigator.mediaDevices && navigator.mediaDevices.getUserMedia ? '' : ' hidden'}>Use this device’s camera</button><span class="help" id="sc-status"></span></div>
        <div id="sc-camwrap" hidden class="grid gap-2"><video id="sc-video" playsinline muted style="max-width:100%;max-height:50vh;background:#000;border-radius:8px"></video><div class="flex gap-2"><button class="btn primary" id="sc-snap">Capture sheet</button><button class="btn ghost" id="sc-stop">Stop camera</button></div></div>
        <div id="sc-results" class="grid gap-2"></div></div>`,
    onOpen:root => {
      $('#sc-for', root).onchange = () => { $('#sc-nwrap', root).hidden = $('#sc-for', root).value !== 'blank'; };
      $('#sc-print', root).onclick = () => { const ver = S.gen.find(g => g.letter === $('#sc-ver', root).value), vi = S.gen.indexOf(ver), f = $('#sc-for', root).value; let pages = '';
        if (scanLayout(ver).overflow) toast('This version has more than 87 questions; only the first 87 fit on the sheet.', 'error');
        if (f === 'blank') for (let i = 0; i < Math.max(1, Math.min(200, +$('#sc-n', root).value || 1)); i++) pages += scanPage(ver, S.config, '', scanCode(vi, 0, 0));
        else { const ri = +f, ro = S.rosters[ri]; ro.students.forEach((n, si) => { pages += scanPage(ver, S.config, n, scanCode(vi, ri, si + 1)); }); }
        doPrint(pages, []); };
      const handle = async files => { for (const f of files){ $('#sc-status', root).textContent = `Reading ${f.name || 'photo'}…`; try { const img = await loadScanImage(f); results.push(Object.assign(scanOne(img), {file:f.name || 'Camera photo', thumb:img.thumb})); } catch (e){ results.push({file:f.name, error:e.message}); } drawResults(root, results); } $('#sc-status', root).textContent = ''; };
      $('#sc-files', root).addEventListener('change', e => { handle([...e.target.files]); e.target.value = ''; });
      let stream = null; const stop = () => { if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; const cw = $('#sc-camwrap', root); if (cw) cw.hidden = true; };
      $('#sc-cam', root).onclick = async () => { try { stream = await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment', width:{ideal:1920}}}); const vd = $('#sc-video', root); vd.srcObject = stream; await vd.play(); $('#sc-camwrap', root).hidden = false; } catch { toast('The camera is not available here. Choose photos instead.', 'error'); } };
      $('#sc-stop', root).onclick = stop;
      $('#sc-snap', root).onclick = () => { const vd = $('#sc-video', root), cv = document.createElement('canvas'); cv.width = vd.videoWidth; cv.height = vd.videoHeight; cv.getContext('2d').drawImage(vd, 0, 0); cv.toBlob(b => b && handle([b]), 'image/jpeg', 0.92); };
      root.addEventListener('change', e => { const s = e.target.closest('.sc-who'); if (s) results[+s.dataset.i].who = s.value; });
      root.addEventListener('click', e => { const b = e.target.closest('#sc-apply'); if (b){ applyScans(results); stop(); } });
      new MutationObserver(() => { if (!document.body.contains(root.querySelector('#sc-video'))) stop(); }).observe(root, {childList:true});
    },
    actions:[{label:'Close', value:null}]});
}
function scanOne(img){
  let ver = gradeVer(), best = analyzeScan(img, ver); if (best.error) return best;
  if (best.code.ok && S.gen[best.code.ver] && S.gen[best.code.ver] !== ver){ ver = S.gen[best.code.ver]; best = analyzeScan(img, ver); if (best.error) return best; }
  best.ver = ver;
  if (best.code.ok && best.code.stu){ const ro = S.rosters[best.code.roster]; const n = ro && ro.students[best.code.stu - 1]; if (n){ best.who = n; best.cls = ro.name; } }
  return best;
}
function drawResults(root, results){
  const box = $('#sc-results', root);
  box.innerHTML = results.map((r, i) => r.error ? `<div class="err-box"><b>${esc(r.file)}:</b> ${esc(r.error)}</div>`
    : `<div class="flex gap-3 items-start boxrow">${r.thumb ? `<img src="${r.thumb}" alt="Photo of the sheet" style="width:70px;border-radius:4px;border:1px solid var(--line)">` : ''}<div class="flex-1 min-w-0 grid gap-1">
        <div class="flex flex-wrap gap-2 items-center"><b>Version ${esc(r.ver.letter)}</b>${r.code.ok ? '' : '<span class="stat lo">scan code unreadable</span>'}<input class="inp sc-who" data-i="${i}" value="${esc(r.who || '')}" placeholder="Student name" style="width:200px;min-height:30px;padding:2px 8px"></div>
        <div class="mono text-[12.5px]">${Object.entries(r.answers).map(([n, a]) => `${n}:${a ? esc(a) : '<b style="color:var(--hot)">–</b>'}`).join(' ')}</div>
        ${r.flags.length ? `<div class="help tx-warn">Check: ${esc(r.flags.join('; '))}</div>` : ''}</div></div>`).join('')
    + (results.some(r => !r.error) ? `<button class="btn primary justify-self-start" id="sc-apply">Add ${results.filter(r => !r.error).length} sheet${results.filter(r => !r.error).length === 1 ? '' : 's'} to grades</button>` : '');
}
function applyScans(results){
  let n = 0, miss = 0;
  results.filter(r => !r.error && !r.applied).forEach(r => {
    const name = String(r.who || '').trim(); if (!name){ miss++; return; }
    const k = `${S.config.seed}|${r.ver.letter}`, bk = S.grades[k] = S.grades[k] || {students:[], sig:gradeItems(r.ver).map(it => it.id).join(',')};
    let st = bk.students.find(x => x.name.trim().toLowerCase() === name.toLowerCase());
    if (!st){ st = {name, className:r.cls || '', resp:{}, over:{}, steps:{}}; bk.students.push(st); }
    Object.entries(r.answers).forEach(([num, a]) => { st.resp[num] = a; delete st.over[num]; });
    r.applied = true; n++; });
  saveSoon(); renderGrade();
  toast(miss ? `Added ${n} sheet${n === 1 ? '' : 's'}. ${miss} need a student name first.` : `Added ${n} sheet${n === 1 ? '' : 's'} to grades. Written answers still need typing in.`, miss ? 'error' : 'success');
}
ACT['g-scan'] = () => scanDialog();
/* ---------- Drop-down menus ---------- */
const menuHTML = (label, items, primary, opts = {}) => `<details class="menu${opts.right ? ' menu-r' : ''}"><summary class="btn${opts.sm ? ' sm' : ''}${primary ? ' primary' : ''}" aria-haspopup="menu"${opts.tip ? ` title="${esc(opts.tip)}" aria-label="${esc(opts.tip)}"` : ''}>${opts.html || esc(label)} <span class="caret" aria-hidden="true"></span></summary><div class="menu-pop" role="menu">${items.map(([act, l, help, extra]) => act === '-' ? `<div class="menu-h">${esc(l)}</div>` : `<button role="menuitem" data-act="${act}"${extra || ''}><b>${esc(l)}</b>${help ? `<span class="help">${esc(help)}</span>` : ''}</button>`).join('')}</div></details>`;
document.addEventListener('click', e => { $$('details.menu[open]').forEach(d => { if (!d.contains(e.target) || e.target.closest('.menu-pop button')) d.open = false; }); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') $$('details.menu[open]').forEach(d => { d.open = false; const s = $('summary', d); if (s) s.focus(); }); });
// Menu items show one line; the longer description becomes the item's tooltip
document.addEventListener('toggle', e => { const d = e.target; if (!d || !d.matches || !d.matches('details.menu') || !d.open) return;
  $$('.menu-pop button', d).forEach(b => { const h = $(':scope > .help', b); if (h && !b.title) b.title = h.textContent.trim(); }); }, true);
// Fit an opened menu on screen: open it upward when there is more room above, and let it scroll when it is taller than the room it has
document.addEventListener('toggle', e => { const d = e.target; if (!d || !d.matches || !d.matches('details.menu') || !d.open) return; const pop = $('.menu-pop', d), sm = $('summary', d); if (!pop || !sm) return;
  pop.classList.remove('menu-up'); pop.style.maxHeight = pop.style.left = pop.style.right = '';
  /* The room a menu really has: the screen, minus the sticky header, minus any scrolling panel that would clip it */
  let L = 0, T = 0, R = document.documentElement.clientWidth, B = innerHeight;
  for (let el = d.parentElement; el && el !== document.body; el = el.parentElement){ const cs = getComputedStyle(el), cr = el.getBoundingClientRect();
    if (cs.overflowY !== 'visible'){ T = Math.max(T, cr.top); B = Math.min(B, cr.bottom); }
    if (cs.overflowX !== 'visible'){ L = Math.max(L, cr.left); R = Math.min(R, cr.right); } }
  const hd = d.closest('header, #modal-root') ? null : $('body > header'); if (hd) T = Math.max(T, hd.getBoundingClientRect().bottom);
  /* Sideways: on a phone the button can sit at the left edge while its menu opens to the left */
  const pr = pop.getBoundingClientRect();
  if (pr.left < L + 8 || pr.right > R - 8){ const base = (pop.offsetParent || d).getBoundingClientRect(), x = Math.max(L + 8, Math.min(pr.left, R - 8 - pr.width)); pop.style.left = Math.round(x - base.left) + 'px'; pop.style.right = 'auto'; }
  /* Up or down: open downward when it fits, otherwise toward the side with more room, scrolling inside if needed */
  const r = sm.getBoundingClientRect(), below = B - r.bottom - 12, above = r.top - T - 12, need = pop.scrollHeight + 4;
  if (need <= below) return;
  if (above > below && above >= 160){ pop.classList.add('menu-up'); if (need > above) pop.style.maxHeight = Math.floor(above) + 'px'; }
  else pop.style.maxHeight = Math.floor(Math.max(140, below)) + 'px';
}, true);
/* ---------- One window for backup, sharing and importing ---------- */
async function hubDialog(){
  const last = S.meta.lastBackup ? `Last backup ${fmtDate(S.meta.lastBackup)}` : 'No backup yet', bk = backupState();
  // a Settings-style grouped list: one row per job, title and a short line, the current state on the right, a chevron
  const row = (v, ic, t, d, val, warn) => `<button type="button" class="st-row hb-row" data-mi-v="${v}">${stIcon(ic)}<span class="st-rt"><b>${t}</b><small>${d}</small></span><span class="st-v">${warn ? '<span class="st-dot" aria-hidden="true"></span>' : ''}${val ? `<span class="st-val">${val}</span>` : ''}${stChev}</span></button>`;
  const r = await modal({title:'Backup and share', wide:true,
    body:`<div class="hb-list">
      <div class="st-gh">Keep your work safe</div><div class="st-grp">
      ${CS.on || CS.grace ? row('cloud', 'account', CS.on ? 'Sign-in and sync' : 'Set up teacher sign-in', CS.on ? 'Your work is kept in your ratings sheet, locked with your sign-in code, and follows you to every computer you sign in to.' : 'Until you set it up, anyone who opens EZA Physics on this computer can use it.', CS.on ? 'On' : 'Off', !CS.on) : ''}
      ${row('backup', 'backup', 'Back up, restore, or sync', 'Your whole workspace: questions, tests, grades, classes and settings, with daily restore points and the sync file.', last, bk === 'warn')}
      ${row('storage', 'storage', 'Browser storage', 'See what’s using room in this browser, and free some up.', `${fmtKB(storageUsage().used)} used`)}
      </div>
      <div class="st-gh">Share and import</div><div class="st-grp">
      ${row('share', 'share', 'Share questions with a colleague', 'A link or a file with a test, or the units you pick. They get their own copy, and later updates reach them.')}
      ${row('docs', 'tests', 'Import from slides, problem sets or tests', 'Pull problems out of Google Docs and Slides, Word, PowerPoint or PDF files. You check them before they’re added.')}
      ${row('import', 'bank', 'Import questions from a file', 'Add a file a colleague shared, or a bank you exported. You see what’s new first.')}
      </div></div>`,
    onOpen:root => { $$('[data-mi-v]', root).forEach(b => b.onclick = () => { root.dataset.pick = b.dataset.miV; $('.mbox [data-mi="0"]', root).click(); }); },
    actions:[{label:'Close', value:null, run:root => { const v = root.dataset.pick || null; delete root.dataset.pick; return v; }}]});
  if (r === 'backup') return backupDialog();
  if (r === 'cloud') return csAccountDialog();
  if (r === 'share') return shareDialog();
  if (r === 'import') return importDialog();
  if (r === 'docs') return docImportDialog();
  if (r === 'storage') return storageDialog();
}
ACT.hub = () => hubDialog();
const rollSeedWord = () => { const w = ['ATOM','QUARK','VECTOR','JOULE','NEWTON','PHOTON','TORQUE','HERTZ','OHM','KELVIN']; return w[Math.floor(Math.random() * w.length)] + '-' + Math.floor(100 + Math.random() * 900); };
const fmtDate = d => new Date(d).toLocaleDateString(undefined, {year:'numeric', month:'short', day:'numeric'});

/* ---------- Test library ---------- */
const libEntry = () => S.history.find(h => h.id === S.ui.libSel);
const libById = id => id ? S.history.find(h => h.id === id) : null;
function effectiveCfg(){
  const ex = new Set(S.config.avoidUsed ? usedIds() : []);
  S.bank.forEach(q => { if (q.retired) ex.add(q.id); });
  if (S.config.skipReplace && !effectiveCfg.busy){ effectiveCfg.busy = true; try { S.bank.forEach(q => { if (!ex.has(q.id) && quality(q.id).verdict === 'replace') ex.add(q.id); }); } finally { effectiveCfg.busy = false; } }
  return ex.size ? Object.assign({}, S.config, {exclude:[...ex]}) : S.config;
}
async function switchGradeTest(id){
  const e = libById(id); if (!e){ renderGrade(); return; }
  if (!libById(S.ui.libId)){
    const r = await modal({title:'Save the current test first?', body:`<p class="m-0">“${esc(S.config.title || 'Untitled test')}” in the generator isn’t saved in your library. Opening another test replaces it in the generator.</p>`,
      actions:[{label:'Cancel', value:null}, {label:'Switch without saving', value:'switch'}, {label:'Save, then switch', kind:'primary', value:'save'}]});
    if (!r){ renderGrade(); return; }
    if (r === 'save'){ await saveToLibrary(); if (!libById(S.ui.libId)){ renderGrade(); return; } }
  }
  openFromLibrary(e, 'grade'); toast(`Grading “${e.title}”`);
}
async function giveTestDialog(){
  if (S.dirty) regen();
  if (!S.gen.length || !S.gen[0].count){ toast('This test has no questions yet', 'error'); return; }
  let e = libById(S.ui.libId);
  const grp = typeof perBuilt === 'function' && perBuilt(); // built for several periods: every period is saved, and printed, together
  const same = grp ? perSavedSame() : e && e.config && JSON.stringify(e.config) === JSON.stringify(clone(effectiveCfg()));
  if (!same){ if (grp){ if (!await perSaveToLibrary()) return; } else await saveToLibrary(); e = libById(S.ui.libId); if (!e) return; }
  const Ps = grp ? perOn() : [], E = grp ? perSaved(S.config).filter(x => Ps.some(P => P.p === x.config.period)) : [e];
  if (grp && !E.includes(e)) e = E.find(x => x.config.period === S.config.period) || E[0]; if (!e) return;
  const today = localDay(), ro = S.rosters.find(r => r.name === e.className) || S.rosters.find(r => r.id === S.ui.groster);
  const r = await modal({title:grp ? `Give “${S.config.title || 'this test'}” to ${perNames(Ps)}` : `Give “${e.title}”`, wide:true,
    body:`<p class="m-0 mb-3"><span class="stat hi">✓ Saved in your test library</span> <span class="help">${grp ? `one test for each period (${esc(Ps.map(P => P.tab).join(', '))}), so each reprints exactly and keeps its grades.` : 'so it reprints exactly and its grades stay with it.'}</span></p>
      <div class="grid sm:grid-cols-2 gap-3 mb-3">
        <label class="fld"${grp ? ' hidden' : ''}><span class="fld-l">Class</span><select class="inp" id="gv-class"><option value="">No class / several classes</option>${S.rosters.map(x => `<option value="${esc(x.id)}"${ro && ro.id === x.id ? ' selected' : ''}>${esc(x.name)} (${x.students.length})</option>`).join('')}</select></label>
        <label class="fld"><span class="fld-l">Date given</span><input class="inp" type="date" id="gv-date" value="${esc((e.given || today).slice(0, 10))}"></label></div>
      ${(() => { const g = giveDefaults(), dx = duplexOn();
        const tick = (id, on, t, h) => `<label class="gv-row"><input type="checkbox" class="ss-sw" id="${id}"${on ? ' checked' : ''}><span class="gv-t"><b>${t}</b>${h ? `<span class="help">${h}</span>` : ''}</span></label>`;
        return `<div class="gv-list">${tick('gv-print', g.print, grp ? `Print every version for ${esc(perNames(Ps))}` : `Print every version (${S.gen.length})`, grp ? 'In bell order. ' + (verLastOn(S.config) ? 'The last page has a small code like ' : 'Each page has a code like ') + esc(perCode(Ps[0], {letter:'B'})) + '.' : '')}
          ${tick('gv-keys', g.keys, 'Answer keys too', 'After the tests')}
          ${tick('gv-dx', dx, 'Double-sided', 'Each version starts on the front of a sheet')}
          ${tick('gv-away', g.away, 'Put it away', 'Takes it off the generator’s tabs. It stays in the library to reprint, grade or open again.')}</div>
        <div class="gv-also"><span class="help">Or instead</span><button type="button" class="btn sm gv-opt" data-v="sheets">Bubble sheets</button><button type="button" class="btn sm gv-opt" data-v="classroom">Google Classroom quiz</button><button type="button" class="btn sm gv-opt" data-v="game">Review game</button><button type="button" class="btn sm gv-opt" data-v="grade">Start grading</button></div>`; })()}`,
    onOpen:root => { $$('.gv-opt', root).forEach(b => b.onclick = () => { root.dataset.pick = b.dataset.v; $('.mbox [data-mi="1"]', root).click(); });
      // the main button says what it will do
      const lab = () => { const p = $('#gv-print', root).checked, a = $('#gv-away', root).checked, b = $('.mbox [data-mi="1"]', root); $('#gv-keys', root).disabled = $('#gv-dx', root).disabled = !p; $$('.gv-row', root).forEach(r => r.classList.toggle('off', !!$('input', r).disabled)); if (b) b.textContent = p && a ? 'Print and put away' : p ? 'Print' : a ? 'Put away' : 'Done'; };
      root.addEventListener('change', lab); lab(); },
    actions:[{label:'Cancel', value:null}, {label:'Print and put away', kind:'primary', run:root => { const v = root.dataset.pick || 'go'; delete root.dataset.pick; return {v, cls:$('#gv-class', root).value, date:$('#gv-date', root).value, print:$('#gv-print', root).checked, keys:$('#gv-keys', root).checked, dx:$('#gv-dx', root).checked, away:$('#gv-away', root).checked}; }}]});
  if (!r) return;
  const cls = !grp && S.rosters.find(x => x.id === r.cls);
  if (cls){ e.className = cls.name; S.ui.groster = cls.id; }
  if (r.date) E.forEach(x => { x.given = r.date; });
  S.statsDirty = true; saveSoon();
  if (r.v === 'go'){
    S.meta.give = {print:r.print, keys:r.keys, away:r.away}; S.ui.duplex = r.dx; saveSoon();
    if (r.print){ if (grp) perPrintAll(Object.assign(perPrintOpts(), {keys:r.keys})); else { S.ui.printScope = r.keys ? 'exams+keys' : 'exams'; ACT['print-all'](); } }
    if (r.away) await draftPutAway(); // the print job already holds its pages
    if (!r.print && !r.away) toast('Ready. Print or grade it any time from the library.', 'success');
    return;
  }
  if (r.v === 'sheets'){ setWs('grade'); scanDialog(); }
  else if (r.v === 'classroom') classroomDialog();
  else if (r.v === 'game') ACT['gm-from-test']();
  else if (r.v === 'grade' && grp){ if (!Ps.some(P => P.p === S.config.period)) setPeriod(Ps[0].p); setWs('grade'); }
  else if (r.v === 'grade'){ setWs('grade'); const bk = gradeBook(); if (cls && !bk.students.length) ACT['g-fill'](); }
}
// What Give this test did last time: print every version, keys or not, put it away
function giveDefaults(){ const g = S.meta.give || {}; return {print:g.print !== false, keys:!!g.keys, away:g.away !== false}; }
/* Printing a test keeps it in the library. Papers that were printed but never saved (Period 4 printed from its tab, while the
   library had only the periods saved earlier) can't be graded or reprinted, so every print of a test from the generator saves
   the exact setup it printed: a new copy when there is none, or the saved copy brought up to date when it has no grades yet.
   A saved copy that has grades is never changed; the teacher is told it no longer matches. */
function libKeepPrinted(cfgs){
  const made = [], upd = [], stuck = [];
  (cfgs || []).forEach(c0 => { if (!c0 || !isTestDoc(c0)) return;
    const cfg = clone(c0), cur = S.history.find(e => e.config && e.config.seed === cfg.seed);
    if (cur && JSON.stringify(cur.config) === JSON.stringify(cfg)) return;
    const G = gensCached(S.bank.map(normalizeQuestion), cfg); if (!G.length) return;
    const sig = L => { try { return hashStr(JSON.stringify(L.map(v => [v.letter, v.sections]))); } catch { return ''; } };
    if (cur && sig(libGens(cur)) === sig(G)) return; // same papers (a setting that changes nothing printed)
    const ids = [...new Set(G.flatMap(v => v.sections.flatMap(x => x.items.map(it => it.id))))]; if (!ids.length) return;
    const use = new Set(ids.concat(cfg.selected || [])), P = cfg.period && typeof perFind === 'function' ? perFind(cfg.period) : null;
    const snap = {title:P ? perLibName(cfg) : libName(cfg), seed:cfg.seed, versions:G.length, ids, total:G[0].total, config:cfg, bank:clone(S.bank.filter(q => use.has(q.id)))};
    if (cur){ const graded = Object.keys(S.grades).some(k => k.startsWith(cfg.seed + '|') && ((S.grades[k] || {}).students || []).length);
      if (graded){ stuck.push(cur.title); return; }
      Object.assign(cur, snap, {title:cur.title, updated:new Date().toISOString()}); upd.push(P ? P.tab : cur.title); return; }
    const ro = P && typeof perRoster === 'function' ? perRoster(P) : null;
    const e = Object.assign({id:uid(), className:ro ? ro.name : '', notes:'', date:new Date().toISOString()}, snap); S.history.unshift(e); made.push(P ? P.tab : e.title);
    if (!S.ui.libId || !cfgs.some(c => c.seed === (libById(S.ui.libId) || {}).seed)) { if (!P || P.p === S.config.period) S.ui.libId = e.id; } });
  if (made.length || upd.length){ S.statsDirty = true; saveSoon(); toast(`${made.length ? `Saved ${perAnd(made)} to the library` : `Updated ${perAnd(upd)} in the library`}${made.length && upd.length ? ` and updated ${perAnd(upd)}` : ''}, so ${made.length + upd.length === 1 ? 'these papers' : 'every period’s papers'} can be graded and reprinted.`, 'success'); }
  if (stuck.length) toast(`${perAnd(stuck.map(t => `“${t}”`))} in the library has grades and doesn’t match what you’re printing. Print from the Library to keep them in step, or use Edit a copy for a new test.`, 'error');
}
// The name a test gets in your library: the teacher's own name for it, or the printed title plus the class level
const libAutoName = c => withTag(c.title || 'Untitled exam', c.period || (levelOf(c) || {}).name);
const libName = c => String(c.saveName || '').trim() || libAutoName(c);
async function saveToLibrary(){
  if (S.dirty) regen();
  if (typeof perBuilt === 'function' && perBuilt()){ await perSaveToLibrary(); return; } // built for several periods: one entry for each
  const ids = [...new Set(S.gen.flatMap(v => v.sections.flatMap(x => x.items.map(it => it.id))))];
  if (!ids.length){ toast('This exam has no questions yet', 'error'); return; }
  const cfg = clone(effectiveCfg()), sel = new Set((cfg.selected || []).concat(ids)); // a period's tweaks and a level's versions too, so the library builds the same test
  const snap = {date:new Date().toISOString(), title:libName(S.config), seed:S.config.seed, versions:S.gen.length, ids, total:S.gen[0].total, config:cfg, bank:clone(S.bank.filter(q => sel.has(q.id)))};
  let cur = libById(S.ui.libId); if (cur && cur.config && cur.config.period && cur.config.period !== S.config.period) cur = null; // another period's copy stays as it is
  if (cur && cur.config){
    if (!await confirmBox('Update the saved test?', `“${cur.title}” in the library will be replaced with the current setup. Its class, notes and grades stay.`, 'Update')) return;
    Object.assign(cur, snap, {date:cur.date, updated:snap.date}); toast('Library copy updated', 'success');
  } else {
    const e = Object.assign({id:uid(), className:'', notes:''}, snap); S.history.unshift(e); S.ui.libId = e.id; S.ui.libSel = e.id; toast(`Saved “${e.title}” to the library`, 'success');
  }
  saveSoon(); if (S.ui.ws === 'gen') renderCfg(); else renderLib();
}
// Tests saved before the library kept a period's tweaks: take those questions from the bank, so the library builds what was printed
function libBankAll(e){ const b = e.bank || [], have = new Set(b.map(q => q.id)), want = new Set((e.ids || []).concat(Object.values((e.config && e.config.perPin) || {}).flatMap(m => Object.values(m || {}))));
  return b.concat(S.bank.filter(q => want.has(q.id) && !have.has(q.id))); }
function libBank(e){ return libBankAll(e).map(q => { const im = q.image || {}; if (im.src !== '@bank') return q; const b = S.bank.find(x => x.id === q.id), src = b && b.image ? b.image.src : ''; return Object.assign({}, q, {image:Object.assign({}, im, {src, mode:src ? im.mode : 'none'})}); }); }
// A saved test's points, from its own versions (the same numbers its papers, keys and grades use); versions that differ show a range
function libPtsOf(e){ const t = libGens(e).map(v => Math.round(v.total * 100) / 100); return t.length ? t : e.total != null ? [e.total] : []; }
function libPtsTxt(e){ const t = libPtsOf(e); if (!t.length) return ''; const lo = Math.min(...t), hi = Math.max(...t); return lo === hi ? fmtNum(lo) : `${fmtNum(lo)}–${fmtNum(hi)}`; }
/* Generated versions are cached by their exact inputs, so past tests are built once, not on every change. */
const GEN_CACHE = new Map();
function hashStr(t){ let h = 2166136261; for (let i = 0; i < t.length; i++){ h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36) + t.length.toString(36); }
function gensCached(bank, cfg){
  const k = hashStr(JSON.stringify(cfg) + '\u0001' + JSON.stringify(bank));
  if (GEN_CACHE.has(k)){ const v = GEN_CACHE.get(k); GEN_CACHE.delete(k); GEN_CACHE.set(k, v); return v; }
  const v = generateAll(bank, cfg); GEN_CACHE.set(k, v); if (GEN_CACHE.size > 120) GEN_CACHE.delete(GEN_CACHE.keys().next().value); return v;
}
function libGens(e){ try { return gensCached(libBank(e).map(normalizeQuestion), e.config); } catch { return []; } }
function libGradeSummary(e){
  const out = [];
  libGens(e).forEach(v => { const bk = S.grades[`${e.config.seed}|${v.letter}`]; if (!bk || !bk.students.length) return;
    const sts = bk.students.filter(st => Object.values(st.resp).some(x => String(x).trim()) || Object.keys(st.over).length); if (!sts.length) return;
    const sc = sts.map(st => studentScore(v, st, e.config.seed).pts);
    const cv = curveOf(e.config.seed), cavg = cv ? sts.reduce((a, st) => a + curvedScore(v, st, e.config.seed).cpct, 0) / sts.length : null;
    out.push({letter:v.letter, n:sc.length, avg:sc.reduce((a, b) => a + b, 0) / sc.length, total:gTotal(v, e.config.seed), cavg}); });
  return out;
}
function openFromLibrary(e, mode){
  const cfg = migrateCfg(e.config); delete cfg.exclude;
  let added = 0; libBank(e).forEach(q => { if (!S.bank.some(x => x.id === q.id)){ S.bank.push(normalizeQuestion(clone(q))); added++; } });
  S.config = deepMerge(defaultConfig(S.bank, true), cfg);
  if (!String(S.config.saveName || '').trim() && e.title && e.title !== libAutoName(S.config)) S.config.saveName = e.title;
  if (mode === 'copy'){ S.config.saveName = (e.title || libAutoName(S.config)) + ' (copy)'; reseed(S.config); S.ui.libId = null; }
  else { S.ui.libId = e.id; S.config.avoidUsed = false; }
  // grading a period's copy starts on that period's class (Grading otherwise switches to the last class graded)
  if (mode === 'grade' && S.config.period && typeof rosterForPeriod === 'function'){ const ro = rosterForPeriod(S.config.period); S.ui.groster = ro ? ro.id : ''; }
  S.dirty = true; regen(); saveSoon();
  const changed = libBank(e).filter(q => { const b = S.bank.find(x => x.id === q.id); return b && JSON.stringify(normalizeQuestion(clone(q))) !== JSON.stringify(b); }).length;
  if (added) toast(`Restored ${added} question${added === 1 ? '' : 's'} to the bank from the saved test`);
  if (changed && mode !== 'copy') toast(`${changed} question${changed === 1 ? ' has' : 's have'} been edited since this test was saved. The generator uses your current versions; the library prints the originals.`, '');
  setWs(mode === 'grade' ? 'grade' : 'gen');
}
/* ----- One library entry per test. Saving a test built for several periods keeps one copy per period (each has its own numbers,
   keys and grades, filed under its own seed), and a test saved for a course keeps a copy per course. Copies of one test share a
   seed base (KELVIN-736 in KELVIN-736-HON-P1), so the library lists them as one test with the copies inside. Nothing is merged
   or moved: each copy keeps its own record and grades. */
const libTagRe = /\((?:P|Period|Per\.?) ?\d+(?: makeup)?\)$|\((?:Regular|Honors|AP[^)]*)\)$/i;
const libBaseTitle = t => String(t || 'Untitled').trim().replace(libTagRe, '').trim() || 'Untitled';
function libFamKey(e){ const c = e && e.config; if (!c) return 'id:' + e.id;
  const b = typeof perBase === 'function' ? perBase(c) : (c.seedBase || c.seed); return b ? `${c.docType || 'test'}|${b}` : 'id:' + e.id; }
// The short name of a copy: P1, P1 makeup, Regular, Honors, or All levels
function libCopyLab(e){ const c = e.config || {};
  if (c.period){ const mu = /-MU\d+$/.test(c.seed || ''); return (typeof perTab === 'function' ? perTab(c.period) : c.period) + (mu ? ' makeup' : ''); }
  const L = levelOf(c); return L ? L.name : 'All levels'; }
// Periods in bell order first (makeups after their period), then course copies, then the rest
function libCopyOrd(e){ const c = e.config || {};
  if (c.period){ const b = typeof perBell === 'function' ? perBell(c.period) : 50; return b * 10 + (/-MU\d+$/.test(c.seed || '') ? 1 : 0); }
  return levelOf(c) ? 10000 + Object.keys(LEVEL_SEED).indexOf(c.courseLevel) : 20000; }
// [{key, es:[copies in order], title}] in the order of the library list
function libFamilies(list){
  const by = new Map(), out = [];
  list.forEach(e => { const k = libFamKey(e); let G = by.get(k); if (!G){ G = {key:k, es:[]}; by.set(k, G); out.push(G); } G.es.push(e); });
  out.forEach(G => { if (G.es.length > 1) G.es.sort((a, b) => libCopyOrd(a) - libCopyOrd(b) || String(a.date).localeCompare(String(b.date)));
    G.title = G.es.length > 1 ? libBaseTitle((G.es.find(e => e.config && e.config.period) || G.es[0]).title) : G.es[0].title;
    G.date = G.es.map(e => String(e.date || '')).sort().pop(); });
  return out;
}
const libFamOf = e => e ? libFamilies(S.history).find(G => G.es.includes(e)) : null;
// "Honors: P1, P2 · Regular: P7 · also saved for Regular, Honors"
function libFamSummary(G){
  const per = G.es.filter(e => e.config && e.config.period), crs = G.es.filter(e => e.config && !e.config.period);
  const ks = [...new Set(per.map(e => e.config.courseLevel || ''))];
  const p = ks.map(k => { const L = levelOf({courseLevel:k}), tabs = per.filter(e => (e.config.courseLevel || '') === k).map(libCopyLab).join(', '); return L ? `${L.name}: ${tabs}` : tabs; }).join(' · ');
  return [p, crs.length ? (per.length ? 'also ' : '') + crs.map(libCopyLab).join(', ') : ''].filter(Boolean).join(' · ');
}
// Grades of every copy, each copy's row and the whole test's (percent, since courses can have different totals)
function libFamGrades(G){
  const rows = G.es.filter(e => e.config).map(e => { const gs = libGradeSummary(e), n = gs.reduce((a, g) => a + g.n, 0);
    const pts = gs.reduce((a, g) => a + g.avg * g.n, 0), pct = gs.reduce((a, g) => a + (g.total ? g.avg / g.total : 0) * g.n, 0);
    const tots = [...new Set(gs.map(g => g.total))];
    return {e, lab:libCopyLab(e), k:e.config.courseLevel || '', n, avg:n ? pts / n : 0, total:tots.length === 1 ? tots[0] : null, pct:n ? pct / n * 100 : 0, gs}; });
  const graded = rows.filter(r => r.n), n = graded.reduce((a, r) => a + r.n, 0);
  return {rows, graded, n, pct:n ? graded.reduce((a, r) => a + r.pct * r.n, 0) / n : 0};
}
// Periods of the same courses with no copy yet (a period set to a course after the test was saved)
function libFamMissing(G){ if (typeof perList !== 'function') return '';
  const per = G.es.filter(e => e.config && e.config.period); if (!per.length) return '';
  const ks = new Set(per.map(e => e.config.courseLevel)), have = new Set(per.map(e => e.config.period));
  const skip = new Set(per.flatMap(e => e.config.perSkip || [])); // periods the teacher said this test isn't for (Periods…)
  const miss = perList().filter(P => ks.has(P.k) && !have.has(P.p) && !skip.has(P.p)); if (!miss.length) return '';
  return `<p class="help m-0">No copy saved for ${esc(perAnd(miss.map(P => P.tab)))}. If ${miss.length === 1 ? 'that period' : 'those periods'} took this test, use Which copy is this paper? with numbers from one of their papers: it finds and saves ${miss.length === 1 ? 'that period’s copy' : 'their copy'}.</p><div class="flex gap-2 flex-wrap">${miss.map(P => `<button class="btn sm" data-act="lib-save-per" data-p="${esc(P.p)}">Save the ${esc(P.tab)} copy</button>`).join('')}</div>`; }
/* ----- Which copy is this paper? Numbers typed from a paper, matched against every copy's versions as printed ----- */
const libNumsOf = t => (String(t || '').replace(/(\d),(?=\d{3}\b)/g, '$1').replace(/[−–]/g, '-').match(/-?\d+(?:\.\d+)?/g) || []).map(x => +x).filter(x => isFinite(x));
const libNumKey = x => String(+Math.abs(x).toPrecision(6));
function libPaperIndex(G){
  const txtOf = (v, cfg) => { try { return new DOMParser().parseFromString(examHTML(v, cfg), 'text/html').body.textContent; } catch { return ''; } };
  const saved = G.es.filter(e => e.config).flatMap(e => libGens(e).map(v => ({e, v, have:new Set(libNumsOf(txtOf(v, e.config)).map(libNumKey))})));
  return saved.concat(libPaperGhosts(G).flatMap(g => g.G.map(v => ({e:g.e, v, ghost:g, have:new Set(libNumsOf(txtOf(v, g.e.config)).map(libNumKey))}))));
}
// Periods printed but never saved (P4 and P6 of a test saved for P1, P2 and P7): their papers can be rebuilt, because a period's
// numbers come only from the test's setup and the period's own seed. Rebuilt from a saved copy of the same course, and from the
// test as the generator has it now, in case it changed after saving.
function libPaperGhosts(G){
  if (typeof perList !== 'function') return [];
  const per = G.es.filter(e => e.config && e.config.period && !/-MU\d+$/.test(e.config.seed || '')); if (!per.length) return [];
  const have = new Set(per.map(e => e.config.period)), out = [], seen = new Set();
  const add = (P, cfg0, bank, from, tpl) => { const cfg = perApply(clone(cfg0), P); cfg.course = `${COURSES[P.k].name}, ${P.p}`; delete cfg.exclude;
    const key = JSON.stringify(cfg); if (seen.has(key)) return; seen.add(key);
    let g = []; try { g = gensCached(bank.map(normalizeQuestion), cfg); } catch {} if (!g.length) return;
    const ids = [...new Set(g.flatMap(v => v.sections.flatMap(x => x.items.map(it => it.id))))], use = new Set(ids.concat(cfg.selected || []));
    out.push({P, from, tpl, G:g, e:{id:'ghost-' + P.p + '-' + out.length, title:perLibName(cfg), seed:cfg.seed, versions:g.length, ids, total:g[0].total, config:cfg, bank:clone(bank.filter(q => use.has(q.id)))}}); };
  perList().filter(P => !have.has(P.p) && per.some(e => e.config.courseLevel === P.k)).forEach(P => {
    const tpl = per.find(e => e.config.courseLevel === P.k) || per[0]; add(P, tpl.config, libBankAll(tpl), 'saved', tpl);
    if (S.config && perBase(S.config) === perBase(tpl.config)) add(P, effectiveCfg(), S.bank, 'now'); });
  return out;
}
function libPaperMatch(idx, q){
  const want = [...new Set(libNumsOf(q).map(libNumKey))]; if (!want.length) return {want, rows:[]};
  const rows = idx.map(x => ({x, hit:want.filter(k => x.have.has(k)).length})).filter(r => r.hit).sort((a, b) => b.hit - a.hit);
  return {want, rows};
}
function libPaperHTML(m){
  if (!m.want.length) return '<p class="help m-0">Type numbers from the paper’s questions, like a mass, force or speed (3 or 4 numbers is plenty).</p>';
  if (!m.rows.length) return '<p class="help m-0">No copy has those numbers. Check them against the paper.</p>';
  const top = m.rows[0].hit, best = m.rows.filter(r => r.hit === top);
  const nm = x => `${esc(libCopyLab(x.e))}${x.ghost ? ' (not saved yet)' : ''}`;
  const line = r => `<li><b>${nm(r.x)}, Version ${esc(r.x.v.letter)}</b> <span class="help">${r.hit} of ${m.want.length} numbers match</span></li>`;
  const one = top === m.want.length && (best.length === 1 || best.every(r => r.x.ghost && r.x.e.seed === best[0].x.e.seed && r.x.v.letter === best[0].x.v.letter && JSON.stringify(r.x.e.config) === JSON.stringify(best[0].x.e.config)));
  const verdict = one ? (best[0].x.ghost ? `<div class="ok-box">This paper is <b>${esc(libCopyLab(best[0].x.e))}, Version ${esc(best[0].x.v.letter)}</b>. It was printed but never saved to the library. <b>Save the ${esc(libCopyLab(best[0].x.e))} copy</b> to keep its versions and keys and grade it there. Your other copies don’t change.</div>` : `<div class="ok-box">This paper is the <b>${esc(libCopyLab(best[0].x.e))}</b> copy, <b>Version ${esc(best[0].x.v.letter)}</b>. Grade it there.</div>`)
    : best.length > 1 ? `<p class="help m-0">More than one copy has ${top === m.want.length ? 'all of' : 'the most of'} these numbers. Add another number from a different question.</p>` : `<p class="help m-0">No copy has all of these numbers. The closest is below; check the numbers against the paper.</p>`;
  return verdict + `<ul class="m-0 mt-2 pl-5">${m.rows.slice(0, 6).map(line).join('')}</ul>`;
}
// Add a period's copy, exactly as it was printed (or as it would print); nothing else in the library changes. Returns its id.
function libSaveGhost(G, g){
  const twin = S.history.find(h => h.config && h.config.period === g.e.config.period && perBase(h.config) === perBase(g.e.config) && !/-MU\d+$/.test(h.config.seed || ''));
  if (twin) return twin.id;
  const ro = typeof perRoster === 'function' && perRoster(g.P), src = G.es.find(e => e.config && e.config.period) || G.es[0];
  const e = Object.assign(clone(g.e), {id:uid(), className:ro ? ro.name : '', notes:'', title:`${G.title} (${g.P.p})`, date:new Date().toISOString()}); if (src && src.given) e.given = src.given;
  S.history.unshift(e); S.statsDirty = true; toast(`Saved the ${libCopyLab(e)} copy to the library`, 'success'); return e.id;
}
// Save a period's copy without a paper: built from the same setup as a saved copy of the same course
async function libSavePer(p){
  const G = libFamOf(libEntry()); if (!G) return;
  const g = libPaperGhosts(G).find(x => x.P.p === p && x.from === 'saved'); if (!g){ toast('That period can’t be built from a saved copy', 'error'); return; }
  const src = libCopyLab(g.tpl), tab = g.P.tab;
  if (!await confirmBox(`Save the ${tab} copy?`, `${tab} gets its own copy with Versions ${g.G.map(v => v.letter).join(', ')}, built from the same setup as the ${src} copy, so it has the numbers ${tab}'s papers printed with if they were printed from this test. To be sure, check one ${tab} paper with Which copy is this paper? first. Your other copies and grades don't change.`, `Save the ${tab} copy`)) return;
  const id = libSaveGhost(G, g); S.ui.libSel = id; S.ui.libVer = 'A'; saveSoon(); renderLib();
}
ACT['lib-save-per'] = b => libSavePer(b.dataset.p);
async function libFindPaper(){
  const G = libFamOf(libEntry()); if (!G) return; const idx = libPaperIndex(G);
  const r = await modal({title:'Which copy is this paper?', body:`<label class="fld m-0"><span class="fld-l">Numbers from the paper</span><input class="inp" id="lfp-q" placeholder="e.g. 12 kg, 35 N, 4.2 m/s²" autocomplete="off"></label><div id="lfp-r" class="mt-3">${libPaperHTML({want:[], rows:[]})}</div>`,
    onOpen:root => { const i = $('#lfp-q', root), out = $('#lfp-r', root); i.oninput = () => { const m = libPaperMatch(idx, i.value); out.innerHTML = libPaperHTML(m); const b = m.rows.length && m.rows[0].hit === m.want.length ? m.rows.filter(x => x.hit === m.rows[0].hit) : [], x = b[0] && b[0].x;
      const ok = x && (b.length === 1 || b.every(r => r.x.ghost && JSON.stringify(r.x.e.config) === JSON.stringify(x.e.config) && r.x.v.letter === x.v.letter));
      root.dataset.go = ok ? idx.indexOf(x) : ''; const btn = $('.mbox [data-mi="1"]', root); if (btn) btn.textContent = ok && x.ghost ? `Save the ${libCopyLab(x.e)} copy` : 'Show that copy'; }; setTimeout(() => i.focus(), 30); },
    actions:[{label:'Close', value:null}, {label:'Show that copy', kind:'primary', run:root => root.dataset.go === undefined || root.dataset.go === '' ? null : root.dataset.go}]});
  if (r == null || r === '') return; const x = idx[+r]; if (!x) return;
  let id = x.e.id;
  if (x.ghost) id = libSaveGhost(G, x.ghost);
  S.ui.libSel = id; S.ui.libVer = x.v.letter; saveSoon(); renderLib();
}
ACT['lib-find-paper'] = () => libFindPaper();
function libFamHTML(G, e){
  const F2 = libFamGrades(G), pc = x => `${Math.round(x)}%`;
  const tabs = `<div class="seg lib-copies" role="group" aria-label="Copy of this test">${G.es.map(x => `<button data-act="lib-sel" data-id="${esc(x.id)}" aria-pressed="${x.id === e.id}" title="${esc(x.title)} · saved ${fmtDate(x.date)}${x.archived ? ' · archived: this test isn’t for this period now. Periods… brings it back.' : ''}"${x.archived ? ' style="opacity:.6"' : ''}>${esc(libCopyLab(x))}${x.archived ? ' (archived)' : ''}</button>`).join('')}</div>`;
  const ks = [...new Set(F2.graded.map(r => r.k))], byK = ks.length > 1 ? ks.map(k => { const R = F2.graded.filter(r => r.k === k), n = R.reduce((a, r) => a + r.n, 0); return {lab:(levelOf({courseLevel:k}) || {name:'All levels'}).name, n, pct:R.reduce((a, r) => a + r.pct * r.n, 0) / n}; }) : [];
  const row = (lab, r, b) => `<tr${b ? ' class="font-semibold"' : ''}><td>${lab}</td><td class="text-right">${r.n}</td><td class="text-right">${r.total != null && r.n ? `${fmtNum(Math.round(r.avg * 10) / 10)} / ${fmtNum(r.total)}` : ''}</td><td class="text-right">${r.n ? pc(r.pct) : '–'}</td></tr>`;
  const table = F2.n ? `<table class="lib-fam-t"><thead><tr><th>Copy</th><th class="text-right">Students</th><th class="text-right">Average</th><th class="text-right">Percent</th></tr></thead><tbody>
      ${F2.rows.map(r => r.n ? row(`<button class="lib-fam-a" data-act="lib-sel" data-id="${esc(r.e.id)}">${esc(r.lab)}</button>`, r) : `<tr class="help"><td><button class="lib-fam-a" data-act="lib-sel" data-id="${esc(r.e.id)}">${esc(r.lab)}</button></td><td class="text-right">0</td><td></td><td class="text-right">no grades</td></tr>`).join('')}
      ${byK.map(x => row(`${esc(x.lab)} total`, x, true)).join('')}${row('Whole test', F2, true)}</tbody></table>` : '<p class="help m-0">No grades on any copy yet.</p>';
  return `<div class="card"><div class="card-b grid gap-3">
    <div><div class="text-lg font-semibold leading-tight">${esc(G.title)}</div><p class="help m-0 mt-1">One test, saved as ${G.es.length} copies: ${esc(libFamSummary(G))}. Each period’s copy has its own numbers, answer keys and grades. Pick a copy to print, grade or open it.</p></div>
    ${tabs}${table}${libFamMissing(G)}<div class="flex flex-wrap gap-2 items-center">${typeof mtPeriodsDialog === 'function' && G.es.some(x => x.config && x.config.period) ? `<button class="btn sm" data-act="mt-pers" data-id="${esc(e.id)}" title="Pick the courses and periods this test is for">Periods…</button>` : ''}<button class="btn sm" data-act="lib-find-paper">Which copy is this paper?</button> <span class="help">Type a few numbers from a student’s paper to find its copy and version.</span></div></div></div>`;
}
function renderLibSide(){
  const qy = (S.ui.libq || '').toLowerCase(), cls = S.ui.libclass || '';
  const classes = [...new Set(S.history.map(h => h.className).filter(Boolean))].sort();
  const list = S.history.filter(h => (!cls || h.className === cls) && (!qy || [h.title, h.className, h.notes].join(' ').toLowerCase().includes(qy)));
  // copies of one test (one per period or course) show as one test; a search or class that matches any copy shows the test
  const fams = libFamilies(S.history), show = new Set(list), L = fams.filter(G => G.es.some(e => show.has(e)));
  if (S.ui.libSort === 'title') L.sort((a, b) => a.title.localeCompare(b.title)); else L.sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const cur = libEntry();
  $('#lib-side').innerHTML = `<button class="btn" data-act="hist-record"${S.history.length ? '' : ' hidden'}>Save the current test</button>
    ${fams.length > 5 || S.ui.libq || cls ? `<input class="inp" type="search" placeholder="Search tests" data-u="libq" value="${esc(S.ui.libq || '')}" aria-label="Search tests">
    <div class="grid grid-cols-2 gap-2"><select class="inp" data-u="libclass" aria-label="Filter by class"><option value="">All classes</option>${classes.map(c => `<option${c === cls ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select><select class="inp" data-u="libSort" aria-label="Sort"><option value="date">Newest first</option><option value="title"${S.ui.libSort === 'title' ? ' selected' : ''}>By title</option></select></div>` : ''}
    <div class="help px-1">${!fams.length ? "No saved tests yet" : L.length === fams.length ? `${fams.length} test${fams.length === 1 ? "" : "s"}` : `${L.length} of ${fams.length} test${fams.length === 1 ? "" : "s"}`}</div>
    ${L.map(G => { const one = G.es.length === 1, h = one ? G.es[0] : (G.es.includes(cur) ? cur : G.es[0]), vs = [...new Set(G.es.map(e => e.versions))];
      return `<button class="libitem" data-act="lib-sel" data-id="${esc(h.id)}" aria-current="${G.es.includes(cur)}"><span class="font-semibold block leading-tight">${esc(G.title)}</span><span class="flex gap-1 flex-wrap mt-1 items-center"><span class="help">${fmtDate(G.date)}</span>${one && h.className ? `<span class="chip">${esc(h.className)}</span>` : ''}${h.config ? `<span class="chip">${vs.length === 1 ? `${vs[0]} version${vs[0] === 1 ? '' : 's'}${one ? '' : ' each'}` : 'versions vary'}</span>` : '<span class="chip">question list only</span>'}${G.es.some(e => e.id === S.ui.libId) ? '<span class="chip">in generator</span>' : ''}</span>${one ? '' : `<span class="help block mt-1">${G.es.length} copies: ${esc(G.es.map(libCopyLab).join(', '))}</span>`}</button>`; }).join('') || ((S.history || []).length ? '<p class="help p-2">No tests match. Clear the search or change the class.</p>' : '')}`;
}
function renderLib(){
  if (!libEntry() && S.history.length) S.ui.libSel = S.history[0].id;
  renderLibSide();
  const e = libEntry(), main = $('#lib-main');
  if (!e){ main.innerHTML = S.history.length ? emptyState('archive', 'Pick a test', 'Choose a saved test on the left to reprint it, see its grades, or open it in the generator.', '', ['#5e5ce6', '#4240c4']) : emptyState('archive', 'Your saved tests live here', 'Each one keeps its full setup, so it reprints exactly: same versions, numbers and keys. Its grades and item analysis stay attached.', '<button class="btn primary" data-act="hist-record">Save the current test</button><button class="btn" data-act="ws" data-ws="gen">Go to the test generator</button>', ['#5e5ce6', '#4240c4']); return; }
  const classes = [...new Set(S.rosters.map(r => r.name).concat(S.history.map(h => h.className)).filter(Boolean))].sort(perNumCmp);
  const fam = libFamOf(e);
  let h = (fam && fam.es.length > 1 ? libFamHTML(fam, e) : '') + `<div class="card">${fam && fam.es.length > 1 ? `<div class="card-h py-2"><span>Copy: ${esc(libCopyLab(e))}</span></div>` : ''}<div class="card-b grid gap-3">
    <div class="grid sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_170px] gap-3">${F('Title', `<input class="inp" data-l="title" value="${esc(e.title)}">`)}${F('Class', `<input class="inp" data-l="className" list="lib-classes" value="${esc(e.className || '')}" placeholder="e.g. Period 3"><datalist id="lib-classes">${classes.map(c => `<option value="${esc(c)}">`).join('')}</datalist>`)}<label class="fld" title="Sorts results into school years (August to July) in Data"><span class="fld-l">Date given</span><input class="inp" type="date" data-l="given" value="${esc((e.given || e.date || '').slice(0, 10))}"></label></div>
    <label class="fld" id="lib-notes"${e.notes ? '' : ' hidden'}><span class="fld-l">Notes</span><textarea class="inp" rows="2" data-l="notes" placeholder="e.g. Q7 confused students; reword next year.">${esc(e.notes || '')}</textarea></label>
    <div class="flex flex-wrap gap-2 items-center"><span class="chip"${e.seed ? ` title="Seed ${esc(e.seed)}: reprints the same numbers"` : ''}>Saved ${fmtDate(e.date)}${e.updated ? ', updated ' + fmtDate(e.updated) : ''}</span><span class="chip">${e.ids.length} questions</span>${libPtsTxt(e) ? `<span class="chip">${libPtsTxt(e)} points</span>` : ''}${e.notes ? '' : '<button type="button" class="btn sm ghost" data-act="lib-notes">+ Notes</button>'}</div>`;
  if (!e.config){
    h += `<div class="warn-box">This test was recorded before the library existed, so only its question list was kept. You can still make a retake from it.</div><div class="flex gap-2 flex-wrap"><button class="btn" data-act="hist-retake" data-i="${S.history.indexOf(e)}">Make a retake</button><button class="btn icon ghost del-ico" data-act="hist-del" data-i="${S.history.indexOf(e)}" aria-label="Delete this test from the library" title="Delete this test">${ico('trash', 16)}</button></div></div></div>`;
    main.innerHTML = h; return;
  }
  h += `<div class="flex gap-2 flex-wrap items-center"><button class="btn primary" data-act="lib-open">Open in generator</button><button class="btn" data-act="lib-grade">Grade</button><details class="menu"><summary class="btn" aria-haspopup="menu">Copy <span class="caret" aria-hidden="true"></span></summary><div class="menu-pop" role="menu"><button role="menuitem" data-act="lib-copy" title="Change it in the generator and save it as a new test">Edit a copy</button><button role="menuitem" data-act="hist-retake" data-i="${S.history.indexOf(e)}" title="New questions on the same topics, or each student’s missed questions">Make a retake</button></div></details>
    <span class="flex gap-2 items-center ml-auto"><button class="btn" data-act="lib-print" title="Pick versions and papers, then print">Print…</button><button class="btn icon ghost del-ico" data-act="hist-del" data-i="${S.history.indexOf(e)}" aria-label="Delete this test from the library" title="Delete this test">${ico('trash', 16)}</button></span></div></div></div>`;
  const gs = libGradeSummary(e);
  if (gs.length) h += `<div class="card"><div class="card-h py-2"><span>Grades</span></div><div class="card-b">${gs.length ? `<div class="grid sm:grid-cols-3 gap-2">${gs.map(g => `<div class="boxrow"><b>Version ${g.letter}</b><span>${g.n} student${g.n === 1 ? '' : 's'} · average ${fmtNum(Math.round(g.avg * 10) / 10)} / ${fmtNum(g.total)} (${g.total ? Math.round(g.avg / g.total * 100) : 0}%)${g.cavg != null ? ` · curved ${cvPctTxt(g.cavg)}` : ''}</span></div>`).join('')}</div>` : '<p class="help m-0">No grades yet. Use Grade to enter student answers; they stay attached to this test.</p>'}</div></div>`;
  const gens = libGens(e), pv = gens.find(v => v.letter === S.ui.libVer) || gens[0];
  if (pv) h += `<div class="card"><div class="card-h py-2"><span>Preview, exactly as saved</span><span class="seg">${gens.map(v => `<button data-act="lib-ver" data-v="${v.letter}" aria-pressed="${v.letter === pv.letter}">${v.letter}</button>`).join('')}</span></div><div class="card-b" style="overflow:auto;background:var(--bg)"><div class="libprev">${examHTML(pv, e.config)}</div></div></div>`;
  main.innerHTML = h;
}
Object.assign(ACT, {
  'lib-sel':b => { S.ui.libSel = b.dataset.id; S.ui.libVer = 'A'; saveSoon(); renderLib(); },
  'lib-ver':b => { S.ui.libVer = b.dataset.v; renderLib(); },
  'lib-open':() => openLibSafe(libEntry(), 'open'),
  'lib-copy':() => openLibSafe(libEntry(), 'copy'),
  'lib-grade':() => openLibSafe(libEntry(), 'grade'),
});

/* ---------- Class rosters ---------- */
// A class period's key, so "Period 1", "P1", "Per. 1" and "1" all match
const perKey = p => String(p || '').trim().replace(/^(period|per\.?|p)\s*(?=\d)/i, '').trim().toLowerCase();
// The class (roster) for a class period: the same name ("Period 1", "P1"), else a name that starts with it ("Period 1 Honors")
function rosterForPeriod(p){
  const k = perKey(p); if (!k) return null;
  const re = /^\d+[a-z]?$/.test(k) ? new RegExp('^(?:period|per\\.?|p)?\\s*' + k + '(?![0-9a-z])', 'i') : null;
  return S.rosters.find(r => r.period && perKey(r.period) === k) || S.rosters.find(r => !r.period && perKey(r.name) === k) || (re && S.rosters.find(r => re.test(String(r.name || '').trim()))) || null;
}
// A class renamed in Classes keeps its course. The period list in Courses I teach doesn't change: tests, period
// questions and practice links are keyed by period, so a period is renamed only in Courses I teach.
function rosterRenamed(old, nu){
  if (!old || !nu || old === nu) return;
  const pc = Object.assign({}, S.meta.perCourse || {}), isPer = ppPers(S.meta.periods).some(p => 'Period ' + p === old);
  if (pc[old] && !pc[nu]){ pc[nu] = pc[old]; if (!isPer) delete pc[old]; }
  S.meta.perCourse = pc; S.dirty = true;
}
async function rosterDialog(){
  // every period in Courses I teach with no class yet gets a box, named for the period
  const pre = ppPers(S.meta.periods).sort(perNumCmp).map(p => 'Period ' + p).filter(l => !rosterForPeriod(l)).map(name => ({id:'', name, students:[], pre:true}));
  const boxes = S.rosters.concat(pre);
  const r = await modal({title:'Classes', wide:true,
    body:`<p class="help m-0 mb-2">One student per line, pasted from a spreadsheet column if you like. Add an ID or email after a comma.</p><div id="ro-list" class="grid gap-3 ro-list">${(boxes.length ? boxes : [{id:'', name:'', students:[]}]).map(rosterBox).join('')}</div><button class="btn sm mt-3" id="ro-add">+ Class</button>`,
    onOpen:root => { $('#ro-add', root).onclick = () => $('#ro-list', root).insertAdjacentHTML('beforeend', rosterBox({id:'', name:'', students:[]})); root.addEventListener('click', ev => { const d = ev.target.closest('.ro-del'); if (d) d.closest('.ro-box').remove(); });
      root.addEventListener('input', ev => { if (!ev.target.classList.contains('ro-st')) return; const b = ev.target.closest('.ro-box'); $('.ro-n', b).textContent = roCount(rosterParse(ev.target.value).students.length); }); },
    // a period's box left with no students isn't saved, so it shows again next time
    actions:[{label:'Import from SIS export…', value:'sis'}, {label:'Cancel', value:null}, {label:'Save classes', kind:'primary', run:root => $$('.ro-box', root).map(b => ({id:b.dataset.id || uid(), name:$('.ro-name', b).value.trim(), pre:b.dataset.pre === '1', ...rosterParse($('.ro-st', b).value)})).filter(x => (x.name || x.students.length) && !(x.pre && !x.students.length)).map(x => { delete x.pre; return x; })}]});
  if (!r) return;
  if (r === 'sis') return sisImportDialog();
  const was = new Map(S.rosters.map(x => [x.id, x.name]));
  S.rosters = r.map(x => Object.assign(x, {name:x.name || 'Untitled class'}));
  S.rosters.forEach(x => { if (was.has(x.id)) rosterRenamed(was.get(x.id), x.name); }); saveSoon(); if (S.ui.ws === 'grade') renderGrade(); if (typeof SEAT !== 'undefined' && SEAT.open && typeof seatRender === 'function') seatRender(); toast(`Saved ${S.rosters.length} class${S.rosters.length === 1 ? '' : 'es'}`, 'success');
}
function rosterParse(text){ const students = [], ids = {};
  String(text).split(/\r?\n/).forEach(line => { let l = line.trim(); if (!l) return; let id = '';
    const tab = l.split('\t'); if (tab.length > 1){ l = tab[0].trim(); id = tab.slice(1).join(' ').trim(); }
    else { const m = l.match(/^(.*?)[,;]\s*([^,;\s]*(@[^,;\s]+|\d{3,}[^,;\s]*))$/); if (m){ l = m[1].trim(); id = m[2].trim(); } }
    if (!l) return; students.push(l); if (id) ids[l.toLowerCase()] = id; });
  return {students, ids}; }
const rosterBox = r => `<div class="ro-box boxrow" data-id="${esc(r.id)}"${r.pre ? ' data-pre="1"' : ''}><div class="flex gap-2 items-center"><input class="inp ro-name" value="${esc(r.name)}" placeholder="Class name, like Period 3" aria-label="Class name"><span class="help ro-n">${roCount(r.students.length)}</span><button class="btn icon ghost ro-del" aria-label="Delete class" title="Delete class">✕</button></div><textarea class="inp ro-st" rows="10" aria-label="Students, one per line" placeholder="Type or paste students, one per line">${esc(r.students.map(n => { const id = (r.ids || {})[n.toLowerCase()]; return id ? `${n}, ${id}` : n; }).join('\n'))}</textarea></div>`;
const roCount = n => n ? `${n} student${n === 1 ? '' : 's'}` : '';
const gHowtoHTML = () => `<div class="grid gap-1 mt-2"><span class="help">Multiple choice: a letter. Multiple select: letters (AC). True/false: T or F. Numbers: the value, with parts separated by “;”. Fill-in and labels: words separated by “;”. Matching and ranking: letters in order. Short answer: points earned.</span><span class="help">In Quick entry, separate answers with spaces. Letters for multiple choice and true/false can run together (BTCA). Use “;” inside one answer (12;5 or ampere;27.5).</span><span class="help">Cells turn green (right), yellow (partial) or red (wrong). The ✓ button opens the rubric so you can tick the steps a student earned.</span></div>`;
Object.assign(ACT, {
  'g-howto':() => modal({title:'How to type answers', wide:true, body:gHowtoHTML(), actions:[{label:'Close', kind:'primary', value:null}]}),
  rosters:() => rosterDialog(),
  'lib-notes':b => { const n = $('#lib-notes'); if (!n) return; n.hidden = false; b.remove(); $('textarea', n).focus(); },
  'g-fill':() => { const r = S.rosters.find(x => x.id === S.ui.groster); if (!r){ toast('Choose a class first, or add one with Manage classes', 'error'); return; }
    const bk = gradeBook(), have = new Set(bk.students.map(st => st.name.trim().toLowerCase())); let n = 0;
    r.students.forEach(name => { if (!have.has(name.toLowerCase())){ bk.students.push({name, className:r.name, sid:(r.ids || {})[name.toLowerCase()] || '', resp:{}, over:{}, steps:{}}); n++; } else { const st = bk.students.find(x => x.name.trim().toLowerCase() === name.toLowerCase()); if (st && !st.className) st.className = r.name; } });
    const e = libById(S.ui.libId); if (e && !e.className){ e.className = r.name; }
    saveSoon(); renderGrade(); toast(n ? `Added ${n} student${n === 1 ? '' : 's'} from ${r.name}` : 'Everyone in that class is already listed'); },
  'g-mpl':() => { const v = gradeVer(); if (!v) return; const bk = gradeBook(); const sts = bk.students.filter(st => Object.values(st.resp).some(x => String(x).trim()) || Object.keys(st.over).length);
    if (!sts.length){ toast('Enter some responses first', 'error'); return; } missedPracticeDialog(v, sts); },
  'g-corr':() => { const v = gradeVer(); if (!v) return; const bk = gradeBook(); const sts = bk.students.filter(st => Object.values(st.resp).some(x => String(x).trim()) || Object.keys(st.over).length);
    if (!sts.length){ toast('Enter some responses first', 'error'); return; }
    doPrint(sts.map(st => correctionsHTML(v, S.config, st.name, st.resp, studentScore(v, st).per)).join(''), [v]); },
});

/* ---------- Full backup ---------- */
function backupData(){ return {app:'PhysGen', kind:'physgen-backup', version:5, created:new Date().toISOString(), savedAt:S.meta.savedAt || new Date().toISOString(), topicSets:S.meta.topicSets || {}, concepts:S.meta.concepts || {}, studentSite:S.meta.studentSite || {}, planner:S.meta.planner || {}, seating:S.meta.seating || {}, bank:S.bank, config:S.config, presets:S.presets, library:S.history, grades:S.grades, rosters:S.rosters, headers:S.headers, house:S.house, adj:S.adj, curves:S.curves, diagrams:S.diagrams, games:S.games, me:{tid:S.meta.tid || '', name:S.meta.me || ''}}; }
/* Restore points, kept in the browser database: one a day (the last 14), plus one just before each big change (the last 10, see bigPoint) */
const SNAP_KEEP = 14;
const localDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
async function snapList(){ if (DB.mode !== 'idb') return []; try { return (await idbAll('snaps')).map(([k, v]) => ({key:k, created:v.created, label:v.label || '', questions:v.questions, tests:v.tests, graded:v.graded, size:v.size, auto:!!v.auto})).sort((a, b) => b.created < a.created ? -1 : 1); } catch { return []; } }
async function snapTake(label){
  if (DB.mode !== 'idb') return false;
  const day = localDay(); let keys;
  try { keys = (await idbKeys('snaps')).map(String); } catch { return false; }
  if (!label && keys.includes(day)) return false;
  const now = new Date(), key = label ? `${day} ${now.toTimeString().slice(0, 8)}.${now.getMilliseconds()}${Math.random().toString(36).slice(2, 5)}` : day, data = backupData(), size = JSON.stringify(data).length;
  const rec = {created:now.toISOString(), label:label || 'Daily', questions:S.bank.length, tests:S.history.length, graded:Object.values(S.grades).reduce((a, g) => a + ((g && g.students) || []).length, 0), size, data};
  try {
    await idbWrite('snaps', st => { st.put(rec, key); keys.filter(k => k !== key && !k.startsWith('auto ')).sort().reverse().slice(SNAP_KEEP - 1).forEach(k => st.delete(k)); });
    return true;
  } catch { return false; }
}
async function snapGet(key){ try { const rec = await idbGet('snaps', key); if (rec && !rec.data && rec.json) rec.data = JSON.parse(rec.json); return rec || null; } catch { return null; } }
// The line under "Make a backup": where Drive backups go and when the last one was saved
function bkDriveNote(){
  const m = typeof gdMem !== 'undefined' ? gdMem.get() : {};
  const last = m.lastBk ? ` Last saved to Drive ${fmtDate(m.lastBk)}.${m.link ? ` <a class="btn sm ghost" href="${esc(m.link)}" target="_blank" rel="noopener">Open in Drive</a>` : ''}` : '';
  return `Saves one file with everything. <b>Save to Google Drive</b> puts it in an “${GD_FOLDER}” folder in your school Drive (one file a day).${last}`;
}
function markBackedUp(){ S.meta.lastBackup = new Date().toISOString(); saveSoon(); }
async function backupDialog(){
  const last = S.meta.lastBackup ? `Last backup: ${fmtDate(S.meta.lastBackup)}.` : 'You have not made a backup yet.';
  const r = await modal({title:'Backup and restore', wide:true,
    body:`<p class="m-0 mb-2"><b>${last}</b> Everything (question bank, test library, grades, classes, presets, header styles and house style) is stored only in this browser. Clearing browser data, or switching computers, loses it unless you keep a backup file.</p>
      <div class="boxrow mb-3"><b>Make a backup</b><span class="help" id="bk-gd-note">${bkDriveNote()}</span><div class="flex gap-2 flex-wrap"><button class="btn primary" id="bk-gd">Save to Google Drive</button><button class="btn" id="bk-dl">Download backup</button><button class="btn" id="bk-copy">Copy backup text</button></div></div>
      <div class="boxrow mb-3" id="sync-box">${syncBoxHTML()}</div>
      <div class="boxrow mb-3"><b>Restore points</b><span class="help">${DB.mode === 'idb' ? `EZA Physics saves a copy of everything once a day, the first time you open it (the last ${SNAP_KEEP}), and another just before you delete, clear or replace something (the last ${SNAP_AUTO}). They live in this browser, so they help with mistakes but are not a replacement for a backup file.` : 'Restore points need the browser database, which this browser has blocked here. Use backup files instead.'}</span><div id="snap-list" class="grid gap-1"></div>${DB.mode === 'idb' ? '<div><button class="btn sm" id="snap-now">Make a restore point now</button></div>' : ''}</div>
      <div class="boxrow"><b>Restore from a backup</b><span class="help">Replaces everything in this browser with the backup.</span><div class="flex gap-2 flex-wrap items-center"><button class="btn sm" id="bk-gd-open">Choose from Google Drive…</button><input type="file" accept=".json,application/json" id="bk-file" aria-label="Backup file"></div><textarea class="inp mono" id="bk-text" rows="4" placeholder="…or paste the backup text" aria-label="Backup text"></textarea></div>`,
    onOpen:root => {
      const text = () => JSON.stringify(backupData());
      $('#bk-dl', root).onclick = () => { download(`physgen-backup-${new Date().toISOString().slice(0, 10)}.json`, text(), 'application/json'); markBackedUp(); toast(framed ? 'If nothing downloaded, use Copy backup text instead' : 'Backup downloaded', 'success'); };
      $('#bk-copy', root).onclick = async () => { const ok = await copyText(text()); if (ok) markBackedUp(); toast(ok ? 'Backup copied. Paste it into a file or a note and keep it safe.' : 'Copy failed', ok ? 'success' : 'error'); };
      gdPreload();
      $('#bk-gd', root).onclick = async e => { const b = e.currentTarget; b.disabled = true; b.textContent = 'Saving to Google Drive…';
        try { const f = await gdSaveBackup(text()); if (f){ markBackedUp(); toast(`Backup saved in Google Drive, in “${GD_FOLDER}”`, 'success'); } }
        catch (er){ toast(er.message, 'error'); }
        b.disabled = false; b.textContent = 'Save to Google Drive'; $('#bk-gd-note', root).innerHTML = bkDriveNote(); };
      $('#bk-gd-open', root).onclick = async () => { try { const f = await gdOpenBackup(); if (!f) return; $('#bk-text', root).value = f.text; toast(`${f.name} is ready. Press Restore to use it.`, 'success'); } catch (er){ toast(er.message, 'error'); } };
      $('#bk-file', root).addEventListener('change', async e => { const f = e.target.files[0]; if (f) $('#bk-text', root).value = await readFileText(f); });
      const drawSnaps = async () => { const box = $('#snap-list', root); if (!box) return; const list = await snapList();
        box.innerHTML = list.length ? list.map(x => `<div class="flex items-center gap-2 flex-wrap"><span class="flex-1"><b>${esc(new Date(x.created).toLocaleString([], {weekday:'short', month:'short', day:'numeric', hour:'numeric', minute:'2-digit'}))}</b> <span class="help">${esc(x.label)} · ${x.questions} questions · ${x.tests} saved tests · ${fmtKB(x.size || 0)}</span></span><button class="btn sm" data-snap="${esc(x.key)}">Restore…</button></div>`).join('') : (DB.mode === 'idb' ? '<span class="help">No restore points yet.</span>' : '');
        $$('[data-snap]', box).forEach(b => b.onclick = () => { root.dataset.snap = b.dataset.snap; $('.mbox [data-mi="0"]', root).click(); }); };
      drawSnaps();
      const now = $('#snap-now', root); if (now) now.onclick = async () => { now.disabled = true; const ok = await snapTake('Made by hand'); now.disabled = false; toast(ok ? 'Restore point made' : 'Could not make a restore point', ok ? 'success' : 'error'); drawSnaps(); };
    },
    actions:[{label:'Close', value:null, run:root => { const k = root.dataset.snap; delete root.dataset.snap; return k ? {snap:k} : null; }}, {label:'Restore', kind:'danger', run:root => { const t = $('#bk-text', root).value.trim(); if (!t){ toast('Choose a backup file or paste its text first', 'error'); return false; }
      try { const d = JSON.parse(t); if (!d || d.kind !== 'physgen-backup' || !Array.isArray(d.bank)) throw new Error('This is not an EZA Physics backup file.'); return d; } catch (e){ toast(e instanceof SyntaxError ? 'This is not an EZA Physics backup file.' : e.message, 'error'); return false; } }}]});
  if (!r) return;
  if (r.snap){
    const rec = await snapGet(r.snap); if (!rec){ toast('That restore point could not be read', 'error'); return; }
    if (!await confirmBox('Go back to this restore point?', `Everything in this browser will be replaced by the copy from ${new Date(rec.created).toLocaleString()} (${rec.questions} questions, ${rec.tests} saved tests). EZA Physics first saves a restore point of what you have now, so you can undo this.`, 'Restore', true)) return;
    await snapTake('Before going back'); applyBackup(rec.data); toast('Restore point applied', 'success'); return;
  }
  if (!await confirmBox('Replace everything?', `${r.savedAt && S.meta.savedAt && Date.parse(r.savedAt) < Date.parse(S.meta.savedAt) ? 'Careful: this backup is OLDER than the work in this browser (last changed ' + new Date(S.meta.savedAt).toLocaleString() + '). ' : ''}This browser’s data will be replaced by the backup from ${fmtDate(r.created)} (${r.bank.length} questions, ${(r.library || []).length} saved tests).`, 'Restore', true)) return;
  await snapTake('Before restoring a backup'); applyBackup(r); toast('Backup restored', 'success');
}
function applyBackup(r){
  S.bank = r.bank.map(normalizeQuestion);
  S.config = deepMerge(defaultConfig(S.bank, true), migrateCfg(r.config || {}));
  S.presets = Array.isArray(r.presets) ? r.presets : []; S.history = Array.isArray(r.library) ? r.library : []; S.grades = isObj(r.grades) ? r.grades : {};
  S.rosters = Array.isArray(r.rosters) ? r.rosters : []; S.headers = Array.isArray(r.headers) ? r.headers : []; S.house = isObj(r.house) ? r.house : null; S.adj = isObj(r.adj) ? r.adj : {}; S.curves = isObj(r.curves) ? r.curves : {}; if (Array.isArray(r.diagrams)){ S.diagrams = r.diagrams; S.meta.dgSeeded = 1; } drawSync(); if (Array.isArray(r.games)) S.games = r.games;
  if (isObj(r.me)){ if (r.me.tid) S.meta.tid = String(r.me.tid); if (r.me.name) S.meta.me = String(r.me.name); }
  if (isObj(r.topicSets)) S.meta.topicSets = clone(r.topicSets);
  if (isObj(r.concepts)) S.meta.concepts = clone(r.concepts);
  if (isObj(r.planner) && Object.keys(r.planner).length) S.meta.planner = clone(r.planner);
  if (isObj(r.seating) && Object.keys(r.seating).length) S.meta.seating = clone(r.seating);
  if (isObj(r.studentSite) && Object.keys(r.studentSite).length) S.meta.studentSite = clone(r.studentSite);
  S.ui.selId = S.bank[0] && S.bank[0].id; S.ui.libSel = ''; S.ui.libId = null; S.dirty = true; regen(); markBackedUp(); renderStorageMeter(); setWs(S.ui.ws); 
}
/* ---------- Storage meter ---------- */
const storeLimit = () => DB.mode === 'idb' ? Math.max(5e7, Math.min(DB.quota || 5e8, 2e9)) : 5e6; // localStorage holds about 5 million characters
const limitText = () => DB.mode === 'idb' ? `about ${fmtKB(storeLimit())}` : 'about 5 MB';
function storageUsage(){
  const parts = {}; let used = 0;
  Object.entries(LS).forEach(([k, key]) => { const n = (DB.mem[key] || '').length + key.length; parts[k] = n; used += n; });
  let other = 0; if (DB.mode === 'local'){ try { for (let i = 0; i < localStorage.length; i++){ const k = localStorage.key(i); if (!Object.values(LS).includes(k)) other += k.length + (localStorage.getItem(k) || '').length; } } catch {} }
  const imgs = arr => JSON.stringify(arr || []).match(/data:image\/[a-z+]+;base64,[A-Za-z0-9+/=]+/g) || [];
  const imgBank = imgs(S.bank).reduce((a, x) => a + x.length, 0), imgLib = imgs(S.history).reduce((a, x) => a + x.length, 0);
  return {used:used + other, pct:(used + other) / storeLimit(), parts, imgBank, imgLib, other};
}
const fmtKB = n => n >= 1e9 ? (n / 1e9).toFixed(1) + ' GB' : n >= 1e6 ? (n / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1e3)) + ' KB';
function renderStorageMeter(){
  const el = $('#store-meter'), u = storageUsage(); S.storage = u;
  const pct = Math.min(100, Math.round(u.pct * 100)), lvl = u.pct >= 0.9 ? 'hi' : u.pct >= 0.75 ? 'mid' : '';
  if (el){ el.className = lvl; el.hidden = u.pct < 0.75;
  el.innerHTML = `<b>Browser storage <span class="sm-bar" aria-hidden="true"><span style="width:${Math.max(2, pct)}%"></span></span></b><span class="help">${fmtKB(u.used)} used of ${limitText()}${pct >= 1 ? ` (${pct}%)` : ''}</span>`; }
  const sb = $('#settings-btn'); if (sb){ sb.classList.toggle('warn', u.pct >= 0.75); sb.classList.toggle('danger', u.pct >= 0.9); sb.title = u.pct >= 0.75 ? `Settings · storage ${pct}% full` : 'Settings'; }
}
async function storageDialog(){
  const u = storageUsage(), row = (l, n, help) => `<tr><td>${l}${help ? `<div class="help">${help}</div>` : ''}</td><td class="text-right whitespace-nowrap">${fmtKB(n)}</td><td class="text-right">${Math.round(n / storeLimit() * 100)}%</td></tr>`;
  const r = await modal({title:'Browser storage', wide:true,
    body:`<p class="m-0 mb-2"><b>${fmtKB(u.used)} of ${limitText()} used (${Math.round(u.pct * 100)}%).</b> ${DB.mode === 'idb' ? 'EZA Physics saves in this browser’s database, which has plenty of room for years of tests. Keep backups anyway: clearing browser data still erases it.' : 'This browser blocked the larger database, so EZA Physics is using the small 5 MB store. When it is full, new changes cannot be saved, so keep a backup and trim when you pass 75%.'}</p>
      <div class="bar${u.pct >= 0.75 ? ' lo' : ''} mb-3" style="height:12px"><span style="width:${Math.min(100, u.pct * 100)}%"></span></div>
      <table class="gtab w-full"><thead><tr><th>What</th><th class="text-right">Size</th><th class="text-right">Share</th></tr></thead><tbody>
      ${row('Question bank', u.parts.bank, u.imgBank ? `${fmtKB(u.imgBank)} of this is uploaded pictures` : '')}${row('Test library', u.parts.history, u.imgLib ? `${fmtKB(u.imgLib)} of this is pictures copied into saved tests` : 'Each saved test keeps a copy of its questions')}${row('Grades', u.parts.grades)}${row('Classes, presets, headers and settings', u.used - u.parts.bank - u.parts.history - u.parts.grades)}</tbody></table>
      <div class="grid gap-2 mt-3"><b>Ways to free up room</b>
        <div class="boxrow"><span><b>Shrink pictures in saved tests.</b> Saved tests keep their own copy of each uploaded picture. This swaps each copy for the matching picture in your bank, where one exists, and drops the rest. Old tests then reprint without pictures that are no longer in the bank.</span><button class="btn sm" id="st-img"${u.imgLib ? '' : ' disabled'}>Shrink pictures</button></div>
        <div class="boxrow"><span><b>Use smaller pictures.</b> Screenshots are often 300 KB or more. Crop them, or save them as JPEG, before uploading.</span></div>
        <div class="boxrow"><span><b>Archive old school years.</b> Back up first, then delete old tests in the Test library. Their data stays in your backup file.</span><button class="btn sm" data-act="backup">Back up now</button></div></div>`,
    onOpen:root => { $('#st-img', root).onclick = () => bigRun(['Pictures shrunk', 'shrinking pictures', 'The pictures are back'], async () => { if (!await confirmBox('Shrink pictures in saved tests?', 'Saved tests will share pictures with your bank where they match, and drop picture copies that are no longer in the bank. You can undo this right after, and EZA Physics saves a restore point first.', 'Shrink', true)) return;
      const live = new Map(S.bank.map(q => [q.id, q])); let n = 0;
      S.history.forEach(e => (e.bank || []).forEach(q => { const im = q.image || {}; if (im.mode === 'upload' && /^data:/.test(im.src || '')){ const b = live.get(q.id); if (!(b && b.image && b.image.src === im.src)){ im.src = ''; im.mode = 'none'; n++; } else { im.src = '@bank'; n++; } } }));
      saveSoon(); setTimeout(renderStorageMeter, 400); toast(`Shrank ${n} picture${n === 1 ? '' : 's'}`, 'success'); root.querySelector('[data-mi="0"]').click(); }); },
    actions:[{label:'Close', value:null}]});
  return r;
}
/* ---------- Sync file (Google Drive / OneDrive / Dropbox folder) ---------- */
const canSync = () => 'showSaveFilePicker' in window && !framed;
const idb = (mode, fn) => new Promise((res, rej) => { const rq = indexedDB.open('physgen', 1); rq.onupgradeneeded = () => rq.result.createObjectStore('kv'); rq.onerror = () => rej(rq.error);
  rq.onsuccess = () => { const tx = rq.result.transaction('kv', mode), st = tx.objectStore('kv'), r = fn(st); tx.oncomplete = () => res(r && r.result); tx.onerror = () => rej(tx.error); }; });
const SYNC = {handle:null, ok:false, t:null, last:'', err:''};
async function syncLoadHandle(){ if (!canSync()) return; try { SYNC.handle = await idb('readonly', st => st.get('syncHandle')) || null; if (SYNC.handle) SYNC.ok = (await SYNC.handle.queryPermission({mode:'readwrite'})) === 'granted'; } catch { SYNC.handle = null; } renderSyncState(); }
function syncPayload(){ return JSON.stringify(Object.assign(backupData(), {kind:'physgen-backup', sync:true, savedAt:S.meta.savedAt || new Date().toISOString(), device:S.meta.device})); }
async function syncWrite(){
  if (!SYNC.handle || !SYNC.ok) return;
  try { const w = await SYNC.handle.createWritable(); await w.write(syncPayload()); await w.close(); SYNC.last = new Date().toISOString(); SYNC.err = ''; }
  catch (e){ SYNC.err = e.message || 'Could not write the sync file'; SYNC.ok = false; }
  renderSyncState();
}
function syncSoon(){ if (!SYNC.handle || !SYNC.ok) return; clearTimeout(SYNC.t); SYNC.t = setTimeout(syncWrite, 2500); }
async function syncLink(){
  try { const h = await window.showSaveFilePicker({suggestedName:'physgen-sync.json', types:[{description:'EZA Physics sync file', accept:{'application/json':['.json']}}]});
    let existing = null; try { const f = await h.getFile(); if (f.size) existing = JSON.parse(await f.text()); } catch {}
    SYNC.handle = h; SYNC.ok = true; await idb('readwrite', st => st.put(h, 'syncHandle'));
    if (existing && existing.kind === 'physgen-backup' && existing.savedAt && existing.device !== S.meta.device) await syncOfferNewer(existing);
    else await syncWrite();
    toast('Sync file linked. Every change is now saved to it too.', 'success');
  } catch (e){ if (e.name !== 'AbortError') toast('Could not link the sync file: ' + e.message, 'error'); }
  renderSyncState();
}
async function syncReconnect(){
  if (!SYNC.handle) return syncLink();
  try { SYNC.ok = (await SYNC.handle.requestPermission({mode:'readwrite'})) === 'granted'; } catch { SYNC.ok = false; }
  if (!SYNC.ok){ toast('Permission was not given, so the sync file is paused', 'error'); renderSyncState(); return; }
  try { const d = JSON.parse(await (await SYNC.handle.getFile()).text()); if (d && d.kind === 'physgen-backup' && d.savedAt && Date.parse(d.savedAt) > Date.parse(S.meta.savedAt || 0) && d.device !== S.meta.device) await syncOfferNewer(d); else await syncWrite(); }
  catch { await syncWrite(); }
  renderSyncState();
}
async function syncOfferNewer(d){
  const newer = Date.parse(d.savedAt) > Date.parse(S.meta.savedAt || 0);
  const r = await modal({title:newer ? 'The sync file has newer work' : 'The sync file has different work',
    body:`<p class="m-0">The sync file was last saved <b>${new Date(d.savedAt).toLocaleString()}</b> on another computer (${d.bank.length} questions, ${(d.library || []).length} saved tests). This browser last changed <b>${S.meta.savedAt ? new Date(S.meta.savedAt).toLocaleString() : 'never'}</b>.</p><p class="help">Loading replaces what is in this browser. Keeping this browser’s copy overwrites the sync file.</p>`,
    actions:[{label:'Keep this browser’s copy', value:'mine'}, {label:'Load the sync file', kind:'primary', value:'theirs'}]});
  if (r === 'theirs'){ applyBackup(d); toast('Loaded your work from the sync file', 'success'); }
  else if (r === 'mine') await syncWrite();
}
async function syncUnlink(){ SYNC.handle = null; SYNC.ok = false; try { await idb('readwrite', st => st.delete('syncHandle')); } catch {} renderSyncState(); toast('Sync file unlinked. Your data stays in this browser.', 'success'); }
function renderSyncState(){
  const el = $('#sync-state'); if (el){ el.hidden = !SYNC.handle; el.textContent = SYNC.ok ? '⟳ Synced' : '⟳ Sync paused'; el.title = SYNC.ok ? `Saving to ${SYNC.handle && SYNC.handle.name}${SYNC.last ? ', last at ' + new Date(SYNC.last).toLocaleTimeString() : ''}` : 'Click to reconnect the sync file'; el.className = 'sync-state' + (SYNC.ok ? '' : ' off'); }
  const box = $('#sync-box'); if (box) box.innerHTML = syncBoxHTML();
}
function syncBoxHTML(){
  if (!canSync()) return `<b>Sync between computers</b><span class="help">${framed ? 'Open EZA Physics as its own page (not inside a preview) in Chrome or Edge to link a sync file.' : 'This browser can’t link a sync file (Chrome and Edge can).'} You can still sync by hand: download a backup into your Google Drive or OneDrive folder, then restore it on the other computer. EZA Physics warns you if a backup is older than what you have.</span>`;
  if (!SYNC.handle) return `<b>Sync between computers</b><span class="help">Save a sync file inside your Google Drive, OneDrive or Dropbox folder. EZA Physics then saves every change to it, and on your other computer you link the same file to pick up your work.</span><div><button class="btn primary" data-act="sync-link">Link a sync file…</button></div>`;
  return `<b>Sync file: ${esc(SYNC.handle.name)}</b><span class="help">${SYNC.ok ? `Every change is saved to it${SYNC.last ? ` (last at ${new Date(SYNC.last).toLocaleTimeString()})` : ''}.` : 'Paused. Browsers ask again for permission after a restart.'}${SYNC.err ? ' Last error: ' + esc(SYNC.err) : ''}</span><div class="flex gap-2">${SYNC.ok ? '<button class="btn" data-act="sync-now">Save to it now</button>' : '<button class="btn primary" data-act="sync-reconnect">Reconnect</button>'}<button class="btn ghost" data-act="sync-unlink">Unlink</button></div>`;
}
Object.assign(ACT, {'sync-link':() => syncLink(), 'sync-reconnect':() => syncReconnect(), 'sync-now':() => syncWrite().then(() => toast('Saved to the sync file', 'success')), 'sync-unlink':() => syncUnlink(), storage:() => storageDialog()});
/* ---------- Simple mode, quick-start tour and help ---------- */
function applySimple(){ document.body.classList.toggle('simple', !!S.ui.simple); const b = $('#simple-btn'); if (b){ b.setAttribute('aria-pressed', !!S.ui.simple); b.innerHTML = `<b>Simple mode: ${S.ui.simple ? 'on' : 'off'}</b><span class="help">${S.ui.simple ? 'Advanced options are hidden. Click to show everything.' : 'Hide advanced options until you need them'}</span>`; } }
const lvlText = t => String(t).replace(/Regular, Honors or AP/g, lvlWords()).replace(/Regular, Honors and AP/g, lvlWords('and'));
/* The guided tour (TOUR, tourDialog) lives in tour.js */
const HELP = {
  home:['Home', [
    ['Courses I teach', 'Settings → Courses and classes → Courses I teach. Pick every course you teach, change the units each one covers, and say which period takes which course. Your courses become the class levels everywhere, your units come first in every list, and Home gets a button for each course that remembers its own unit.'],
    ['What’s here', 'Home is built around the unit you’re teaching. Pick it next to “Teaching” and every button starts with that unit: bell ringer, board problem, homework, practice page, review game, study guide and new test. Below that is the test you’re working on, tests waiting for grades, and questions your results say to fix.'],
    ['Review game for one unit', 'Pick a single unit and the game’s categories become kinds of questions (calculations, concepts, true or false) instead of units.'],
    ['Backup status', 'The line under the greeting and the dot on the Backup button show when you last backed up. Green means a backup in the last two weeks, a linked sync file, or sign-in sync that’s working. Orange means it’s time.'],
    ['Signing in', 'EZA Physics opens only for teachers with a sign-in code. Students can open only the practice links you give them. Your work is kept in your own Google Sheet (the ratings sheet the sign-in setup makes), locked with your code, so when you sign in on the smartboard or another computer, everything is there, and changes on one reach the other in about a minute. The cloud button at the top shows whether you’re synced. Click it to sync now, see your code (on the computer that remembers it), make a code for a colleague, or sign out. Sign out on a shared computer when you’re done: it takes your work off that computer, and it stays safe in your sheet.'],
    ['Two computers at once', 'If you change different things on two computers, both changes are kept. If you change the same question, test or game on both before they sync, EZA Physics keeps the newer one and saves a restore point of the other first (Backup → Restore points).'],
    ['Board problem', 'Click Board problem (or press Ctrl+B) to put a random problem with new numbers on the projector, with a timer, a class tally and the answer.'],
    ['Practice pages', 'Student practice page makes a self-checking page you share as a link or a file. Students get new numbers each try, a worked example after two misses, and a count of how many they’ve done and got right on the first try. Students start right away, with no name or period. Make it an assignment with a work report (each problem with the student’s own numbers, their answer and a code you check), or a practice set that goes through every problem once. Nothing about students is sent anywhere. Students can also study with a group: everyone who types the same group code gets the same problems with the same numbers.'],
    ['Choosing the problems', 'Under “Problems in the set”, uncheck any problem to take it out, or search to add one from anywhere in your bank. Every page you make is saved under “Your practice pages” at the top of the window. Pick one to add or remove problems or change its settings, then update it and post the new link. Students who open the new link keep their progress, and the old link keeps working with the old problems.'],
    ['What students see', 'Students can tap “All problems” to scroll or search every problem in the set and jump to the one they want, with a mark for each one they’ve done. Leaving a problem they haven’t finished counts as a skip, so the skip limit you set still holds.'],
    ['Mistake reports from students', 'Each problem on a practice page has a Report a mistake link. Students say whether the mistake is in the problem or in its answer or solution, and you see their reports in Data → Reports. You can turn it off for a page under “Ratings and mistake reports”.'],
    ['Posting the link in Google Classroom', 'Google Classroom takes links up to 2,024 characters. Problems that come with EZA Physics travel in the link as a short code, so even the biggest unit fits, and so do two units together. When you edit one of those, only your changes travel, so a small fix to the wording or a diagram adds just a little. Your own problems travel in full, about 250 characters each and more with a diagram, so a set with many of them can run over. EZA Physics tells you when a link is too long for Classroom. Then take some problems out, split the set into two pages, or share the file instead.'],
    ['Sharing with colleagues', 'Share with a colleague sends questions or a whole test as a link or a file. When a colleague’s copy comes in, EZA Physics shows what’s new, what’s updated and what changed on both sides, and you keep yours, theirs or both. Nothing of yours is replaced without asking, and Undo puts everything back.'],
  ]],
  bank:['Question bank', [
    ['Tests only or practice', 'In the editor, “Where students see it” sets a question to Tests only. The test generator still uses it, but practice pages, homework, study guides, bell ringers and games never show it, so test questions stay new. Make a practice twin to give students a similar problem to practice with.'],
    ['Class levels on a question', 'Under “Use this question for”, turn a level off to keep the question off that level. On a problem with parts, the small buttons next to each part choose which levels see it. Compare levels shows every level side by side.'],
    ['AP-style questions', 'More → New AP-style question starts a free-response question (mathematical routines, translation between representations, experimental design, or qualitative and quantitative reasoning) with a point rubric, or an A to D multiple choice question. When you teach an AP course, the editor shows the AP unit for each topic, and you can group the bank by AP unit.'],
    ['Symbols and formatting', 'Click into any text box in the editor and a small bar pops up right above it with bold, italic, subscripts, variables like {m}, blanks and physics symbols. More opens the full set.'],
    ['Resize and hide panels', 'Drag the thin divider next to any sidebar to make it wider or narrower. Click the divider once to hide the panel, and click the › tab that stays on the side to bring it back. In the bank the divider between the editor and Live sample works the same way. With the divider selected, Home resets its size. Press Esc during a drag to put the size back. Sizes are remembered.'],
    ['Finding questions', 'The list is grouped by topic; click a group heading to fold it. Use Filters to narrow by type, topic or heat, or to change the grouping and sort order. Arrow keys move through the list, and Alt+↑/↓ moves to the previous or next question from anywhere. The chips above the editor jump to each part of the question.'],
    ['Search everything', 'Press Ctrl+K (⌘K on a Mac), or use Search at the top, to jump to any question, saved test, student, standard or command.'],
    ['Variables', 'Type {m} in the question and add a variable named m with a range. Each version gets its own value. {=m*9.8} shows a calculated value; answer parts use the same math.'],
    ['Question types', 'Numerical, multiple choice, multiple select, true/false, ranking, matching, fill in the blank ([[word]] in the text), short answer and label-a-diagram.'],
    ['Heat levels and standards', 'Mild, medium and spicy let the generator balance difficulty. PA STEELS standards (like 3.2.9-12.I for Newton’s second law) power the mastery and coverage reports. Use the suggestions under the field, or Browse PA STEELS to search all 119 high-school standards.'],
    ['Mild, medium and spicy versions', 'Open a question and click Make a milder version or Make a spicier version. EZA Physics copies the problem and changes how much help it gives: the equation or your hint printed with it, whole numbers and fewer choices when milder; no hint, a what-if part and explanation lines when spicier. Each new version starts as a draft for you to check. The versions stay linked, and each class level prints the one that fits it.'],
    ['Retire instead of delete', 'Retire keeps a question and its data but leaves it out of new tests.']]],
  gen:['Test generator', [
    ['Compare levels', 'Compare levels (above the preview) shows every question for every level in one grid. Tap a part letter to show or hide it, × to leave a question off a level, or a square to see that level’s printed question and give it a different one. Click the line under a level’s name to change its hints, work boxes and versions. Quick setup → Step the parts up gives each level more parts than the one before it.'],
    ['Every course at once', 'Every course… saves one copy of this test for each course you teach, each with that course’s parts, hints, numbers, key and grades.'],
    ['Versions and seeds', 'The same seed always makes the same exams, so you can reprint them later. Roll a new seed for a new set.'],
    ['Sections', 'Group questions and draw a set number from each topic or heat level.'],
    ['Modified versions', 'Add an IEP / 504 version (M) with fewer choices, a word bank, more space, large print or one column.'],
    ['Class levels', 'Choose Regular, Honors or AP in the menu above the preview. Each level gets its own numbers, key and grades, and is saved to the library separately. What each level gets (hints, step-by-step boxes, word banks) is set under Setup, Class levels. Tests print no hints unless you turn on Hints on tests.'],
    ['Versions for each level', 'When a problem has mild, medium and spicy versions, each level prints the one closest to its choice under Setup, Class levels (Regular mild, AP spicy to start), so every class gets the same problems. To use another version for one level, open that question’s ⋯ More menu on the preview.'],
    ['Leave out weak questions', 'In Setup, “Leave out questions the data says to replace” skips them automatically.']]],
  grade:['Grading', [
    ['Quick entry', 'Type all of a student’s answers in one line and press Enter. Letters for multiple choice and true/false can run together (BTCA). Separate other answers with spaces and use “;” inside one answer (12;5).'],
    ['Scan with a phone', 'Print bubble sheets, then on your phone open this page and choose Grading → Open the phone scanner. Photograph the sheets, tap Share to send the codes to yourself, and paste them here under Enter answers → Paste phone scans.'],
    ['Import', 'Google Forms: Responses → the green Sheets icon → File → Download → CSV, then import it here. Answers written out in words become letters automatically.'],
    ['Gradebook export', 'Add student IDs or emails to your classes (“Ava Chen, 104233”) so Google Classroom, PowerSchool or Infinite Campus can match students.'],
    ['Fix scoring', 'In the item analysis, “Fix scoring” changes the key, accepts a second answer, gives full credit or drops a question, for this test or every test that used it.']]],
  lib:['Test library', [
    ['Saving', 'Save a test from the generator when you give it. The library keeps the exact questions and settings, so grades always match what students saw.'],
    ['Retakes', 'Make a retake from questions the class hasn’t seen yet, on the same topics. If the test has grades, you can instead print each student a packet of just the questions they missed, with new numbers.'],
    ['Date given', 'Set it so school-year reports land in the right year (school years run August to July).'],
    ['Undo and restore points', 'After you delete, clear or replace something, an Undo button shows for a few seconds (Ctrl+Z works too). EZA Physics also saves a copy of everything once a day and just before each delete or replace. To go back further, open Backup and restore and pick a restore point.']]],
  data:['Data', [
    ['Verdicts', 'Keep, Revise or Replace, based on difficulty, how well the question separates strong and weak students, its wrong answers, and fairness across versions and classes. Under 30 responses it says “early”.'],
    ['Discrimination', 'Above 0.25 is strong, below 0.15 weak, and negative means check the key.'],
    ['Reliability', 'In the Tests view: 0.7 or higher is solid for a unit test. It shows which questions pull it down.'],
    ['Acting on it', 'From a question’s card: fix scoring, retire it, or set its heat level to how students actually performed.'],
    ['Mistake reports', 'On a practice page, students can tap Report a mistake on any problem and say whether the mistake is in the problem or in its answer or solution. Each report comes with the numbers the student had and the answer they gave. Reports go to your ratings sheet, and Data → Reports lists them by problem; See their version shows the problem with the student’s exact numbers and the answer key for them. A flag in the bank and a note in the editor mark problems with open reports. When you’ve fixed one, press Mark fixed. Without a sheet that takes reports, students copy their report and send it to you, for example as a private comment in Google Classroom.']]],
  plan:['Lesson plans', [
    ['The week grid', 'One column per school day for the course you pick at the top. Type straight into the boxes; plans save as you go. A blank unit box carries over the unit from the day before.'],
    ['School calendar and kinds of days', 'Set up → School calendar sets the school year, days off and half days, and Set up → Kinds of days adds your own kinds, like lab or review. A day’s Kind of day marks it. Each day’s ⋯ menu pushes later plans forward a school day, pulls them back, copies the day or marks who was absent.'],
    ['Standards, practice and links', '+ Standards picks PA STEELS standards for a day (left blank, the unit’s standards show in gray). + Practice page hands out one of your practice pages, and + Link ties a bell ringer, game or test to the day so it shows on Home and in the class timer.'],
    ['Files from Google Drive', 'Under Resources or Homework, + File → Choose from Google Drive adds files with their real names (connect Drive once, in one click). You can also paste or drag a Google Docs, Sheets, Slides or Drive link into any box, and it shows as a named chip. Right-click a chip to rename or remove it.'],
    ['Daily plans', 'A day’s Daily plan button opens that day in a daily template with numbered sections. Boxes it shares with the week grid stay in step, and Print daily plans prints one page per day.'],
    ['Unit view and copying', 'Unit view shows every day of a unit on one screen, with tests, days off and the topics your plans cover. Copy plans copies a week or a whole unit into another course or onto next year’s dates.'],
    ['Class timer', 'Class timer runs a day’s lesson structure (for example QOD 5 min, Notes 15 min) as a big countdown on the board, with each part’s bell ringer, board problem or slides one click away. Home → Start class opens it for today.'],
    ['Sub plans', 'Set up → Sub plans, or a day’s ⋯ menu, prints a page per course for a substitute from that day’s plan, with your standing notes, an emergency plan and attendance lists.'],
    ['Printing and Google Sheets', 'Print this week or several weeks, or Copy week for Google Sheets to paste it into Sheets, Docs or Word. Set up → Import from a spreadsheet brings in plans you already have.']]],
  draw:['Diagrams', [
    ['Drawing', 'Pick a tool on the left and drag on the canvas: blocks, ramps, pulleys, springs, carts, circuit parts, lenses, magnets and more. V selects, and arrow keys nudge what’s selected. Ctrl+D duplicates and Del deletes.'],
    ['Forces', 'The force tool (F) draws a vector with a direction in degrees (0 is right, 90 is up). Add a set of forces in one step for a free body diagram, and Show x and y parts to draw its components.'],
    ['Numbers from a question', 'Use on a question puts the diagram on a problem. Labels can use the question’s variables, so each version shows its own numbers; New numbers and See 5 versions side by side check them.'],
    ['Answer key only or blank for students', 'Mark a label or arrow Answer key only to leave it off the student copy, or turn on Blank for students to hide a label on the test while the key still shows it, for example on a free body diagram students label themselves.'],
    ['Tracing a picture', 'The picture tool places a photo or scan to trace over, or opens a diagram file a colleague sent. Remove the picture when you’re done and the parts you traced stay.'],
    ['Tidy, check and share', 'The sparkle button above the canvas tidies the layout, checks whether the forces balance, solves a circuit, and turns a photo or hand sketch into clean parts. Download saves the diagram as a PNG or SVG picture, or as a file to share with a colleague.']]],
  games:['Review games', [
    ['Making a game', 'New game picks questions from the units you choose and lays them out easy to hard by heat level. Or make one from the test you’re building. Click any tile to swap its question or write your own clue.'],
    ['Three ways to play', 'Category board: teams pick a category and a value, harder questions are worth more. Speed quiz: every team answers each question. Team race: right answers move a team toward the finish line.'],
    ['Running it', 'Play opens a full-screen stage for the projector. Press a team’s number to give it points (Shift takes them away), Space shows the answer, T starts the timer, F goes full screen, and Esc steps back.'],
    ['Fresh numbers', 'Calculation questions get new numbers every time you play, so the same game works for every class period.'],
    ['Kahoot, Blooket and Gimkit', 'Export makes a spreadsheet each site can import. Calculation questions become multiple choice, with wrong answers built from common slips.'],
    ['Newton’s Relay', 'For groups at whiteboards. + Newton’s Relay picks calculation problems with several steps from the units you choose. On the projector, the top of the screen shows who starts, picked by a fun rule like “the person whose birthday is closest to today” (a new rule every problem, press R for another), then the jobs in order as the board goes to the left: reference image, givens and equation, solver, Rewriter/Checker. Under Who starts you can turn rules off, add your own, or have seats rotate instead. Tap a group, or press its number, when its Rewriter/Checker sits back down: the first gets 8 points with eight groups, the next 7, and so on. Tap again to undo. Shift plus the number gives the help bonus. Space shows the worked solution, N goes to the next problem, and P jumps to any problem.'],
    ['Relay numbers and the key', 'A relay keeps the same numbers every time you play it, so Print answer key gives you a sheet to check the big board while groups work. Press New numbers for a fresh set, for example between class periods, and print the key again. If the page closes mid-game, Play offers to pick up where you left off.']]]};
const SAMPLE_IDS = () => new Set(sampleBank().map(q => q.id));
function sampleInfo(){ const base = new Map(sampleBank().map(q => [q.id, JSON.stringify(normalizeQuestion(q))])); const inBank = S.bank.filter(q => base.has(q.id)); return {all:inBank, untouched:inBank.filter(q => base.get(q.id) === JSON.stringify(q))}; }
async function welcomeDialog(){
  if (window.__noWelcome) return;
  if ($('#modal-root').innerHTML) return setTimeout(welcomeDialog, 800);
  const n = S.bank.length;
  const r = await modal({title:'Welcome to EZA Physics', wide:true,
    body:`<p class="m-0 mb-3">How would you like to start? You can change your mind later.</p><div class="grid gap-2">
      <button class="boxrow wl-opt" data-v="samples"><b>Start with ${n} sample physics questions</b><span class="help">The best way to explore: make a test right away and see how versions, keys and grading work. Remove them later with Question bank → More → Remove sample questions.</span></button>
      <button class="boxrow wl-opt" data-v="empty"><b>Start with an empty bank</b><span class="help">For writing your own questions, or loading a file a colleague shared. You can still add ready-made drafts by standard at any time.</span></button></div>`,
    onOpen:root => { $$('.wl-opt', root).forEach(b => b.onclick = () => { root.dataset.pick = b.dataset.v; $('.mbox [data-mi="0"]', root).click(); }); },
    actions:[{label:'Decide later', value:null, run:root => { const v = root.dataset.pick || null; delete root.dataset.pick; return v; }}]});
  tourNudge(); // offer the tour only after the welcome choice
  if (!r) return;
  S.meta.startChosen = r;
  if (r === 'empty') removeSamples(true); else saveSoon();
  if (!(S.meta.courses || []).length) setTimeout(() => coursesDialog(true), 250);
}
function removeSamples(silent){
  const ids = new Set(sampleInfo().untouched.map(q => q.id)); if (!ids.size){ if (!silent) toast('There are no unedited sample questions left'); return 0; }
  S.bank = S.bank.filter(q => !ids.has(q.id));
  if (!S.bank.length) S.bank.push(newQuestion());
  S.config.selected = (S.config.selected || []).filter(id => !ids.has(id)).concat(S.bank.filter(q => !(S.config.selected || []).includes(q.id)).map(q => q.id));
  S.ui.selId = S.bank[0].id; afterBankChange(true); regen(); if (S.ui.ws === 'gen') renderGen();
  if (!silent) toast(`Removed ${ids.size} sample question${ids.size === 1 ? '' : 's'}`, 'success');
  return ids.size;
}
ACT['remove-samples'] = async () => {
  const {all, untouched} = sampleInfo(); if (!all.length){ toast('There are no sample questions in your bank'); return; }
  const kept = all.length - untouched.length;
  if (!await confirmBox('Remove the sample questions?', `This removes ${untouched.length} sample question${untouched.length === 1 ? '' : 's'} you haven’t changed.${kept ? ` ${kept} you edited will stay.` : ''} Saved tests keep their own copies, so nothing you’ve given is affected. Undo works if you change your mind.`, 'Remove', true)) return;
  removeSamples(false);
};
function notifDialog(){
  const q = Object.assign({}, S.meta.quiet);
  const row = (k, t, d) => `<label class="tog" style="align-items:flex-start"><input type="checkbox" data-nq="${k}"${q[k] ? '' : ' checked'}><span><b>${t}</b><span class="help" style="display:block">${d}</span></span></label>`;
  return modal({title:'Notifications', body:`<p class="m-0 mb-3 help" style="font-size:14px">Choose which reminders and messages EZA Physics shows. Error messages always show.</p><div class="grid gap-3">
    ${row('backup', 'Backup reminders', 'A bar at the top when you haven’t backed up in two weeks.')}
    ${row('storage', 'Storage warnings', 'A bar when browser storage passes 75%. If you turn this off, you’ll still be warned at 95%, when saving could start to fail.')}
    ${row('tour', 'Tour suggestion', 'The “New here?” bar that offers the tour.')}
    ${row('whatsnew', 'What’s new', 'A short note, once, when EZA Physics adds something you’d notice.')}
    ${row('toasts', 'Confirmation pop-ups', 'Short messages in the corner like “Saved” or “Question added”.')}</div>`,
    actions:[{label:'Cancel', value:null}, {label:'Save', kind:'primary', run:root => { const n = {}; $$('[data-nq]', root).forEach(c => { if (!c.checked) n[c.dataset.nq] = true; }); return n; }}]}).then(r => {
      if (!r) return; S.meta.quiet = r; if (r.tour){ const nb = $('#tour-nudge'); if (nb) nb.remove(); } else if (!S.meta.toured) tourNudge();
      saveSoon(); checkBackupBanner(); toast('Notification settings saved', 'success'); });
}
function helpDialog(){
  wnStyle();
  const [title, items] = HELP[S.ui.ws] || HELP.bank;
  return modal({title:`Help: ${title}`, wide:true, body:`<div class="hp-grid">${items.map(([h, t]) => `<details class="hp-card"><summary><b>${esc(h)}</b></summary><p class="m-0 help">${esc(lvlText(t))}</p></details>`).join('')}</div>
    <div class="hp-note"><b>Everything is saved in this browser</b><span class="help">Use Backup often, or link a sync file in Google Drive or OneDrive to use EZA Physics on two computers. The storage meter in the top bar warns you before the browser runs out of room.</span></div>${typeof noAIHTML === 'function' ? noAIHTML() : ''}`,
    actions:[{label:'Tour this screen', value:'tour'}, {label:'Send an idea…', value:'idea'}, {label:'Close', kind:'primary', value:null}]}).then(r => { if (r === 'tour') tourDialog(tourHere()); if (r === 'settings') openSettings(); if (r === 'idea') ideaDialog(); });
}
function tourNudge(){
  if (S.meta.toured || (S.meta.quiet && S.meta.quiet.tour) || $('#tour-nudge')) return;
  if (S.meta.firstUse && (Date.now() - Date.parse(S.meta.firstUse)) / 864e5 > 7) return;
  $('#backup-banner').insertAdjacentHTML('afterend', `<div id="tour-nudge" class="tour-nudge" role="status"><b>New here?</b><span>A 3-minute tour shows you around, lighting up each part of the screen as it goes.</span><button class="btn sm" data-act="tour">Take the tour</button><button class="btn sm" data-act="tour-skip">No thanks</button></div>`);
}
Object.assign(ACT, {simple:() => { S.ui.simple = !S.ui.simple; saveSoon(); applySimple(); if (S.ui.simple && S.ui.dview === 't') S.ui.dview = 'q'; setWs(S.ui.ws); toast(S.ui.simple ? 'Simple mode on: advanced options are hidden' : 'Simple mode off: every option is showing'); },
  'sample-toggle':() => { const st = paneState('sample'); st.hide = !st.hide; applyPanes(); saveSoon(); },
  help:() => helpDialog(), tour:() => tourDialog(0), 'tour-skip':() => { S.meta.toured = true; saveSoon(); const n = $('#tour-nudge'); if (n) n.remove(); }});
function backupState(){
  if (csOn()) return 'ok'; // synced to the teacher's sheet
  if (typeof SYNC !== 'undefined' && SYNC.handle) return SYNC.ok ? 'ok' : 'warn';
  const last = S.meta.lastBackup ? Date.parse(S.meta.lastBackup) : 0, hasWork = S.history.length > 0 || (S.games || []).length > 0 || Object.values(S.grades).some(x => x && (x.students || []).length);
  return last && Date.now() - last < 14 * 864e5 ? 'ok' : hasWork ? 'warn' : '';
}
function checkBackupBanner(){
  const bb = $('#backup-btn'); if (bb){ const st = backupState(); if (st) bb.dataset.bk = st; else delete bb.dataset.bk; bb.title = st === 'ok' ? 'Backed up recently. Back up, restore, sync or share' : st === 'warn' ? 'Time to back up. Your work is saved only in this browser' : 'Back up, restore, sync or share'; }
  const el = $('#backup-banner'); if (!el) return;
  const now = Date.now(), last = S.meta.lastBackup ? Date.parse(S.meta.lastBackup) : Date.parse(S.meta.firstUse || new Date().toISOString());
  const snooze = S.meta.snooze ? Date.parse(S.meta.snooze) : 0;
  const days = Math.floor((now - last) / 864e5), hasWork = S.history.length > 0 || Object.values(S.grades).some(g => g && (g.students || []).length);
  const quiet = S.meta.quiet || {};
  const show = !quiet.backup && hasWork && now > snooze && (!S.meta.lastBackup || days >= 14) && !csOn();
  const u = S.storage || storageUsage();
  if (u.pct >= 0.75 && !(quiet.storage && u.pct < 0.95) && !(S.meta.storeSnooze && now < Date.parse(S.meta.storeSnooze) && u.pct < 0.9)){ el.hidden = false; el.className = u.pct >= 0.9 ? 'danger' : ''; el.innerHTML = `<b>Browser storage is ${Math.round(u.pct * 100)}% full.</b><span>${u.pct >= 0.9 ? 'New changes may soon fail to save.' : 'Time to trim before it fills up.'} Back up, then free up room.</span><button class="btn sm" data-act="storage">See what’s using it</button><button class="btn sm" data-act="backup">Back up now</button>${u.pct < 0.9 ? '<button class="btn sm ghost" data-act="store-snooze">Remind me in a week</button>' : ''}<button class="btn sm ghost" data-act="notif-settings">Turn off these warnings…</button><button class="banner-x" data-act="store-snooze" aria-label="Dismiss for a week" title="Dismiss for a week">✕</button>`; return; }
  el.className = '';
  el.hidden = !show;
  if (show) el.innerHTML = `<b>${S.meta.lastBackup ? `Your last backup was ${days} days ago.` : 'You haven’t made a backup yet.'}</b><span class="bb-why">Your tests, grades and bank are saved only in this browser.</span><button class="btn sm" data-act="backup">Back up now</button><button class="btn sm ghost bb-snz" data-act="backup-snooze">Remind me in 3 days</button><button class="btn sm ghost" data-act="backup-off">Don’t remind me again</button><button class="banner-x" data-act="backup-snooze" aria-label="Dismiss for 3 days" title="Dismiss for 3 days">✕</button>`;
}
Object.assign(ACT, {
  backup:() => backupDialog(),
  'store-snooze':() => { S.meta.storeSnooze = new Date(Date.now() + 7 * 864e5).toISOString(); saveSoon(); },
  'backup-off':async () => { S.meta.quiet = Object.assign({}, S.meta.quiet, {backup:true}); saveSoon(); checkBackupBanner(); toast('Backup reminders are off. Turn them back on in Settings → Notifications.'); },
  'notif-settings':() => openSettings('notif'),
  'backup-snooze':() => { S.meta.snooze = new Date(Date.now() + 3 * 864e5).toISOString(); saveSoon(); checkBackupBanner(); },
  'find-dups':() => dupDialog(),
});

/* ---------- Question statistics across graded tests ---------- */
// Every graded response, tagged with when, which class and which test, so it can be grouped any way.
const schoolYear = d => { const t = new Date(d); const y = t.getFullYear(), m = t.getMonth(); return m >= 7 ? `${y}–${String(y + 1).slice(2)}` : `${y - 1}–${String(y).slice(2)}`; };
function collectResponses(){
  if (!S.statsDirty && S.statsCache) return S.statsCache;
  const stamp = hashStr(JSON.stringify([S.grades, S.adj, S.history.map(e => [e.id, e.updated, e.given, e.date, e.className, e.title]), S.config, S.bank]));
  if (S.statsCache && S.statsCache.stamp === stamp){ S.statsDirty = false; return S.statsCache; }
  const recs = [], sources = [], seen = new Set();
  S.history.filter(e => e.config).forEach(e => { if (!seen.has(e.config.seed)){ seen.add(e.config.seed); sources.push({bank:libBank(e).map(normalizeQuestion), cfg:e.config, title:e.title, date:e.given || e.date, cls:e.className || '', lib:e.id}); } });
  if (!seen.has(S.config.seed)) sources.push({bank:S.bank, cfg:effectiveCfg(), title:S.config.title + ' (not saved)', date:new Date().toISOString(), cls:'', lib:''});
  sources.forEach(src => {
    if (!Object.keys(S.grades).some(k => k.startsWith(src.cfg.seed + '|') && S.grades[k].students.length)) return;
    let gens; try { gens = gensCached(src.bank, src.cfg); } catch { return; }
    gens.forEach(v => { const bk = S.grades[`${src.cfg.seed}|${v.letter}`]; if (!bk) return;
      bk.students.forEach(st => v.sections.forEach(x => x.items.forEach(it => {
        const raw = String(st.resp[it.num] ?? '').trim(); if (!raw && st.over[it.num] == null) return;
        const adj = adjOf(src.cfg.seed, it.id), r = scoreAt(src.cfg.seed, it, raw, st.over[it.num]); if (r.state === 'dropped') return; const ik = adjItem(it, adj);
        let choice = '';
        if (it.type === 'true-false') choice = /^t/i.test(raw) ? 'T' : /^f/i.test(raw) ? 'F' : raw ? '?' : '';
        else if (it.type === 'multiple-choice' || it.type === 'multi-select'){ // store the option text, since letters change between versions
          const ls = lettersIn(raw); choice = ls.map(l => { const o = it.options.find(o => o.letter === l); return o ? o.plain : '?'; }).sort().join(' + '); }
        const parts = it.type === 'numerical' && it.parts.length > 1 && st.over[it.num] == null ? (() => { const vals = raw.split(/[;|\n]/), sh = partPts(it); return it.parts.map((p, i) => ({label:p.label, ok:p.kind === 'choice' ? p.options.some(o => o.correct && o.letter === lettersIn(vals[i] || '')[0]) : p.kind === 'short' ? parseNum(vals[i]) >= sh[i] - 1e-9 : withinTol(p, parseNum(vals[i]))})); })() : null;
        const sname = String(st.name || '').trim() || 'Unnamed student', scls = st.className || src.cls || 'No class';
        recs.push({parts, type:it.type, pts:r.pts, max:it.points, std:String(it.standards || '').split(',').map(x => x.trim()).filter(Boolean), topic:it.topic, sid:sname.toLowerCase() + '|' + scls, skey:`${src.cfg.seed}|${v.letter}|${sname.toLowerCase()}`, qid:it.id, frac:it.points ? r.pts / it.points : 0, full:r.state === 'right', choice, correct:ik.type === 'true-false' ? (ik.answer ? 'T' : 'F') : (ik.options || []).filter(o => o.correct).map(o => o.plain).sort().join(' + '), adj:adj ? adj.mode : '',
          date:src.date, year:schoolYear(src.date), cls:st.className || src.cls || 'No class', test:src.title, seed:src.cfg.seed, lib:src.lib, ver:v.letter, student:st.name});
      }))); });
  });
  const byQ = {}; recs.forEach(r => (byQ[r.qid] = byQ[r.qid] || []).push(r));
  const tot = {}; recs.forEach(r => { const t = tot[r.skey] = tot[r.skey] || {p:0, m:0}; t.p += r.pts; t.m += r.max; });
  recs.forEach(r => { const t = tot[r.skey]; r.rest = t.m - r.max > 0 ? (t.p - r.pts) / (t.m - r.max) : null; r.tot = t.m ? t.p / t.m : 0; });
  S.statsCache = {recs, byQ, quality:{}, stamp}; S.statsDirty = false; return S.statsCache;
}
const summarize = rs => { const n = rs.length; if (!n) return {n:0, avg:0, full:0}; return {n, avg:rs.reduce((a, r) => a + r.frac, 0) / n, full:rs.filter(r => r.full).length / n}; };
const groupBy = (rs, k) => { const g = {}; rs.forEach(r => (g[r[k]] = g[r[k]] || []).push(r)); return g; };
function trendOf(rs){ // compare the most recent school year with the earlier ones (or later vs earlier tests)
  const ys = Object.keys(groupBy(rs, 'year')).sort(); let a, b, label;
  if (ys.length >= 2){ a = rs.filter(r => r.year !== ys[ys.length - 1]); b = rs.filter(r => r.year === ys[ys.length - 1]); label = 'than in earlier years'; }
  else { const ts = [...new Set(rs.map(r => r.date))].sort(); if (ts.length < 2) return null; a = rs.filter(r => r.date !== ts[ts.length - 1]); b = rs.filter(r => r.date === ts[ts.length - 1]); label = 'than on earlier tests'; }
  if (a.length < 3 || b.length < 3) return null;
  const d = summarize(b).avg - summarize(a).avg; if (Math.abs(d) < 0.1) return {d, text:'Steady over time'};
  return {d, text:`${Math.round(Math.abs(d) * 100)} points ${d > 0 ? 'higher' : 'lower'} recently ${label}`};
}
const pctTxt = x => Math.round(x * 100) + '%';
const statChip = (o, n) => `<span class="stat${o.avg < 0.5 ? ' lo' : o.avg >= 0.85 ? ' hi' : ''}">${pctTxt(o.avg)}${n ? ` · ${o.n}` : ''}</span>`;
function editorInsights(q){
  let h = '';
  const rs = collectResponses().byQ[q.id] || [], o = summarize(rs);
  if (o.n){ const p = o.avg, pct = Math.round(p * 100), yr = schoolYear(new Date()), ty = summarize(rs.filter(r => r.year === yr)), tests = new Set(rs.map(r => r.seed)).size, tr = trendOf(rs);
    let tip = '';
    if (p >= 0.85 && q.level && q.level !== 'mild') tip = ' Most students get this right; it may be Mild.';
    else if (p < 0.45 && q.level !== 'spicy') tip = ' Students find this hard; it may be Spicy, or worth rewording.';
    const qv = quality(q.id);
    h += `<div class="${qv.verdict === 'replace' ? 'err-box' : qv.verdict === 'revise' || p < 0.45 ? 'warn-box' : 'ok-box'} flex flex-wrap items-center gap-x-2"><span>${qv.verdict !== 'early' ? `<b>Verdict: ${VERDICT[qv.verdict][0]}${qv.conf === 'early' ? ' (early)' : ''}.</b> ${qv.issues[0] ? esc(qv.issues[0].text) + ' ' : ''}` : ''}<b>Student results:</b> ${pct}% average lifetime from ${o.n} response${o.n === 1 ? '' : 's'} on ${tests} test${tests === 1 ? '' : 's'}${ty.n && ty.n !== o.n ? `; ${pctTxt(ty.avg)} this school year (${ty.n})` : ''}.${tr ? ' ' + tr.text + '.' : ''}${tip}</span><button class="btn sm ml-auto" data-act="data-open" data-id="${esc(q.id)}">See all data</button></div>`; }
  // Comparing against the whole bank is the slow part of opening a question, so it fills in right after the editor shows
  h += `<div class="ed-sim" data-for="${esc(q.id)}" hidden></div>`;
  clearTimeout(editorInsights.t); editorInsights.t = setTimeout(() => {
    const box = $('.ed-sim'); if (!box || box.dataset.for !== q.id) return;
    const dups = S.bank.filter(x => x.id !== q.id).map(x => ({x, sim:similarity(q, x)})).filter(d => d.sim >= 0.6).sort((a, b) => b.sim - a.sim).slice(0, 3);
    if (dups.length){ box.className = 'warn-box ed-sim'; box.innerHTML = `<b>Looks similar to:</b> ${dups.map(d => `<button class="underline" data-act="sel-q" data-id="${esc(d.x.id)}">${esc(d.x.title)}</button> (${Math.round(d.sim * 100)}% alike)`).join(', ')}`; box.hidden = false; }
  }, 60);
  return h;
}
async function dupDialog(){
  const pairs = findDuplicates(S.bank, 0.55);
  const r = await modal({title:'Possible duplicate questions', wide:true,
    body:pairs.length ? `<p class="help">Pairs whose wording overlaps the most. Numbers and variables are ignored, so two versions of the same problem show up here.</p><div class="grid gap-1 dup-list">${pairs.slice(0, 40).map((p, i) => `<div class="dup-row"${i >= 12 ? ' hidden' : ''}><b>${Math.round(p.sim * 100)}%</b><button class="btn sm" data-mv="${esc(p.a.id)}">${esc(p.a.title)}</button><button class="btn sm" data-mv="${esc(p.b.id)}">${esc(p.b.title)}</button></div>`).join('')}</div>${pairs.length > 12 ? `<button type="button" class="btn sm ghost mt-2" data-dup-more>Show ${Math.min(40, pairs.length) - 12} more</button>` : ''}` : '<p class="m-0">No near-duplicates found in your bank.</p>',
    onOpen:root => root.addEventListener('click', e => { if (e.target.closest('[data-dup-more]')){ $$('.dup-row[hidden]', root).forEach(x => { x.hidden = false; }); e.target.closest('[data-dup-more]').remove(); return; }
      const b = e.target.closest('[data-mv]'); if (b){ S.ui.pickDup = b.dataset.mv; $('[data-mi="0"]', root).click(); } }),
    actions:[{label:'Close', value:null}]});
  if (S.ui.pickDup){ S.ui.selId = S.ui.pickDup; S.ui.pickDup = ''; S.ui.search = ''; S.ui.ftype = ''; S.ui.ftopic = ''; S.ui.ftpc = ''; S.ui.flevel = ''; renderBank(); }
}

/* ---------- Workspace 5: question data ---------- */
const DATA_VIEWS = [['q','Questions'],['ss','Student site'],['p','Progress'],['r','Ratings'],['f','Reports'],['t','Tests'],['s','Students'],['std','Standards'],['tp','Topics'],['b','Races']];
function renderData(){
  if (S.ui.simple && S.ui.dview === 't') S.ui.dview = 'q';
  const v = S.ui.dview || 'q';
  if (v === 't') renderDataTests(); else if (v === 'r') renderDataRatings(); else if (v === 'f') renderDataReports(); else if (v === 'p') renderDataProgress(); else if (v === 'ss') renderDataSite(); else if (v === 's') renderDataStudents(); else if (v === 'std') renderDataStandards(); else if (v === 'tp') renderDataTopics(); else if (v === 'b') renderDataRaces(); else renderDataQuestions();
  const has = {r:() => heatURL() || S.bank.some(q => heatInfo(q).n), p:() => !!heatURL(), f:() => !!heatURL() || flagOpen().length > 0, b:() => gmList().some(g => g.mode === 'bus' && (g.races || []).length)};
  // Every view stays in the rail (recognition over recall), in two groups; a view with nothing in it yet is shown dimmed
  const lab = Object.fromEntries(DATA_VIEWS), btn = k => { const n = k === 'f' ? flagOpen().length : 0, empty = has[k] && k !== v && !has[k](); return `<button data-act="data-view" data-v="${k}" aria-pressed="${v === k}"${k === 't' ? ' class="adv"' : empty ? ' class="dv-empty" title="Nothing here yet"' : ''}${n ? ` aria-label="${lab[k]}, ${n} open"` : ''}>${lab[k]}${n ? `<span class="seg-n" aria-hidden="true">${n}</span>` : ''}</button>`; };
  $('#data-side').insertAdjacentHTML('afterbegin', `<nav class="dv-rail" aria-label="Data views">${[['Tests and students', ['q', 't', 's', 'std', 'tp']], ['Student site', ['ss', 'p', 'r', 'f', 'b']]].map(([h, ks]) => `<div class="dv-gh">${h}</div><div class="seg dv-seg" role="group" aria-label="${h}">${ks.map(btn).join('')}</div>`).join('')}</nav>`);
}
const rpbChip = x => `<span class="stat ${x < 0.15 ? 'lo' : x >= 0.25 ? 'hi' : ''}" title="How well this question separates students who did well on the rest of the test from those who did not (−1 to 1)">${x < 0 ? 'Check key' : x < 0.15 ? 'Weak' : x < 0.25 ? 'OK' : 'Strong'} ${x.toFixed(2)}</span>`;
function renderDataQuestions(){
  const {recs, byQ} = collectResponses(), side = $('#data-side'), main = $('#data-main');
  const years = [...new Set(recs.map(r => r.year))].sort().reverse(), classes = [...new Set(recs.map(r => r.cls))].sort();
  const fy = S.ui.dyear || '', fc = S.ui.dclass || '';
  const keep = dataFilter();
  const topics = [...new Set(S.bank.map(q => q.topic).filter(Boolean))].sort(unitSort);
  const sel = (k, val, opts, label) => `<label class="fld"><span class="fld-l">${label}</span><select class="inp" data-d="${k}">${opts.map(([v, l]) => `<option value="${esc(v)}"${String(val) === String(v) ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
  side.innerHTML = `<p class="help m-0">Every graded test, saved or open in the generator.</p>
    ${foldFilters(sel('dyear', fy, [['', 'All years (lifetime)']].concat(years.map(y => [y, 'School year ' + y])), 'School year')
    + sel('dclass', fc, [['', 'All classes']].concat(classes.map(c => [c, c])), 'Class')
    + (myCourses().length > 1 && Object.keys(S.meta.perCourse || {}).length ? sel('dcourse', S.ui.dcourse || '', [['', 'All courses']].concat(myCourses().map(k => [k, COURSES[k].name])), 'Course') : '')
    + sel('dtopic', S.ui.dtopic || '', [['', 'All units']].concat(topics.map(t => [t, t])), 'Unit')
    + sel('dlevel', S.ui.dlevel || '', [['', 'All levels']].concat(LEVELS.map(l => [l, LEVEL_LABEL[l]])), 'Heat level')
    + sel('dgroup', S.ui.dgroup || '', [['', 'No grouping'], ['lesson', 'Topic']], 'Group by')
    + sel('dshow', S.ui.dshow || 'graded', [['graded', 'Questions with results'], ['all', 'All questions in the bank']], 'Show')
    + sel('dverdict', S.ui.dverdict || '', [['', 'Any verdict'], ['replace', 'Replace'], ['revise', 'Revise'], ['keep', 'Keep'], ['early', 'Not enough data']], 'Verdict'),
      [fy, fc, S.ui.dtopic, S.ui.dlevel, S.ui.dverdict, (S.ui.dshow || 'graded') !== 'graded'].filter(Boolean).length)}
    ${recs.length ? `<button class="btn primary" data-act="health-print">Print question health report</button>` : ''}
    <div class="card card-b grid gap-1"><b>${recs.length} responses</b><span class="help">${new Set(recs.map(r => r.seed)).size} graded tests · ${classes.length} class${classes.length === 1 ? '' : 'es'} · ${years.length} school year${years.length === 1 ? '' : 's'}</span><span class="help">Students get their class from “Add names” in Grading; otherwise the class set on the saved test is used.</span></div>
    ${recs.length ? `<button class="btn" data-act="data-csv">Export this table (CSV)</button>` : ''}`;
  if (!recs.length) side.innerHTML = ''; // nothing graded yet: no filters or zero counts, just the views and the empty page
  if (!recs.length){ main.innerHTML = emptyState('chart', 'Your results will appear here', 'Enter student answers in Grading. You’ll see how each question, class, standard and student did, across every test and school year.', '<button class="btn primary" data-act="ws" data-ws="grade">Go to grading</button>', ['#30d158', '#1ea446']); return; }
  const rows = S.bank.filter(q => (!S.ui.dtopic || q.topic === S.ui.dtopic) && (!S.ui.dlevel || q.level === S.ui.dlevel)).map(q => {
    const all = byQ[q.id] || [], rs = all.filter(keep);
    const last = all.length ? all.map(r => r.date).sort().pop() : '';
    return {q, o:summarize(rs), tests:new Set(rs.map(r => r.seed)).size, last, trend:trendOf(all), v:quality(q.id)};
  }).filter(r => ((S.ui.dshow || 'graded') === 'all' || r.o.n) && (!S.ui.dverdict || r.v.verdict === S.ui.dverdict));
  const sk = S.ui.dsort || 'avg', dir = S.ui.ddir === 'desc' ? -1 : 1;
  const val = r => sk === 'title' ? r.q.title.toLowerCase() : sk === 'n' ? r.o.n : sk === 'full' ? r.o.full : sk === 'tests' ? r.tests : sk === 'last' ? r.last : sk === 'trend' ? (r.trend ? r.trend.d : 0) : sk === 'disc' ? (r.v.rpb != null ? r.v.rpb : 9) : sk === 'verdict' ? ['replace','revise','keep','early'].indexOf(r.v.verdict) : (r.o.n ? r.o.avg : 2);
  rows.sort((a, b) => { const x = val(a), y = val(b); return (x < y ? -1 : x > y ? 1 : 0) * dir; });
  const byL = S.ui.dgroup === 'lesson', lk = q => `${q.topic || 'General'} · ${qLesson(q) || 'No topic'}`;
  if (byL) rows.sort((a, b) => unitRank(a.q.topic || 'General') - unitRank(b.q.topic || 'General') || String(a.q.topic || '').localeCompare(String(b.q.topic || '')) || lessonRank(a.q.topic, qLesson(a.q)) - lessonRank(b.q.topic, qLesson(b.q)) || lk(a.q).localeCompare(lk(b.q))); // stable: the chosen sort stays inside each lesson
  const lessonHead = (r, i) => { if (!byL || (i && lk(rows[i - 1].q) === lk(r.q))) return ''; const g = rows.filter(x => lk(x.q) === lk(r.q)), o = summarize(g.flatMap(x => (byQ[x.q.id] || []).filter(keep)));
    return `<tr class="dq-grp"><th colspan="11" scope="colgroup">${esc(lk(r.q))} <span class="help">· ${g.length} question${g.length === 1 ? '' : 's'}${o.n ? ` · ${o.n} responses · average ${pctTxt(o.avg)} · fully right ${pctTxt(o.full)}` : ''}</span></th></tr>`; };
  const th = (k, l) => `<th><button class="underline-offset-2 hover:underline" data-act="data-sort" data-k="${k}">${l}${sk === k ? (dir > 0 ? ' ↑' : ' ↓') : ''}</button></th>`;
  let h = S.ui.dq ? dataDetail(S.ui.dq) : '';
  h += `<div class="card" style="overflow:auto"><table class="gtab w-full"><thead><tr>${th('title', 'Question')}${th('verdict', 'Verdict')}<th>Unit</th><th>Level</th>${th('n', 'Responses')}${th('tests', 'Tests')}${th('avg', 'Average')}${th('full', 'Fully right')}${th('trend', 'Trend')}${th('disc', 'Discrimination')}${th('last', 'Last given')}</tr></thead><tbody>
    ${rows.map((r, i) => lessonHead(r, i) + `<tr${S.ui.dq === r.q.id ? ' style="background:var(--soft)"' : ''}><td><button class="underline text-left" data-act="data-open" data-id="${esc(r.q.id)}">${esc(r.q.title)}</button><div class="help">${TYPE_LABEL[r.q.type]}${r.q.standards ? ' · ' + esc(r.q.standards) : ''}</div></td><td>${r.v.n ? verdictChip(r.v) : '<span class="help">—</span>'}</td><td>${esc(r.q.topic)}${!byL && qLesson(r.q) ? `<div class="help">${esc(qLesson(r.q))}</div>` : ''}</td><td>${lvlChip(r.q.level)}</td><td>${r.o.n}</td><td>${r.tests}</td><td>${r.o.n ? `<div class="flex items-center gap-2"><div class="bar${r.o.avg < 0.5 ? ' lo' : ''}" style="width:70px"><span style="width:${Math.round(r.o.avg * 100)}%"></span></div>${pctTxt(r.o.avg)}</div>` : '—'}</td><td>${r.o.n ? pctTxt(r.o.full) : '—'}</td><td>${r.trend && Math.abs(r.trend.d) >= 0.1 ? `<span class="stat ${r.trend.d > 0 ? 'hi' : 'lo'}">${r.trend.d > 0 ? '▲' : '▼'} ${Math.round(Math.abs(r.trend.d) * 100)}</span>` : '<span class="help">—</span>'}</td><td>${r.v.rpb != null ? rpbChip(r.v.rpb) : '<span class="help">—</span>'}</td><td>${r.last ? fmtDate(r.last) : '—'}</td></tr>`).join('') || `<tr><td colspan="11" class="help">No questions match these filters.</td></tr>`}
  </tbody></table></div>`;
  main.innerHTML = h;
}
function dataDetail(id){
  const q = S.bank.find(x => x.id === id), rs = collectResponses().byQ[id] || [];
  if (!q) return '';
  const o = summarize(rs), tr = trendOf(rs);
  const table = (title, groups, keys) => `<div class="card"><div class="card-h py-2"><span>${title}</span></div><div class="card-b" style="overflow:auto"><table class="gtab w-full"><thead><tr><th>${keys[0]}</th><th>Responses</th><th>Average</th><th>Fully right</th>${keys[1] ? `<th>${keys[1]}</th>` : ''}</tr></thead><tbody>${groups.map(([name, g, extra]) => { const x = summarize(g); return `<tr><td>${esc(name)}</td><td>${x.n}</td><td><div class="flex items-center gap-2"><div class="bar${x.avg < 0.5 ? ' lo' : ''}" style="width:90px"><span style="width:${Math.round(x.avg * 100)}%"></span></div>${pctTxt(x.avg)}</div></td><td>${pctTxt(x.full)}</td>${keys[1] ? `<td>${extra || ''}</td>` : ''}</tr>`; }).join('')}</tbody></table></div></div>`;
  let h = `<div class="card"><div class="card-h"><span>${esc(q.title)}</span><span class="flex gap-2"><button class="btn sm" data-act="go-q" data-id="${esc(q.id)}">Open in editor</button><button class="btn sm ghost" data-act="data-close">Close</button></span></div><div class="card-b grid gap-3">
    <div class="flex flex-wrap gap-2 items-center"><span class="chip t-${q.type}">${TYPE_LABEL[q.type]}</span><span class="chip">${esc(q.topic)}</span>${lvlChip(q.level)}${q.standards ? `<span class="chip mono">${esc(q.standards)}</span>` : ''}</div>`;
  if (!o.n){ h += `<p class="help m-0">No graded responses for this question yet.</p></div></div>`; return h; }
  const qc = qualityCard(id);
  h += `<div class="grid grid-cols-2 sm:grid-cols-5 gap-3">${[['Lifetime average', pctTxt(o.avg)], ['Fully right', pctTxt(o.full)], ['Responses', o.n], ['Trend', tr ? tr.text : 'Not enough data yet'], ['Discrimination', (qv0 => qv0.rpb != null ? `${qv0.rpb < 0 ? 'Check key' : qv0.rpb < 0.15 ? 'Weak' : qv0.rpb < 0.25 ? 'OK' : 'Strong'} (${qv0.rpb.toFixed(2)})` : 'Needs 8+ responses')(quality(q.id))]].map(([l, x]) => `<div class="boxrow"><span class="help">${l}</span><b class="text-[18px]">${x}</b></div>`).join('')}</div></div></div>`;
  const yrs = groupBy(rs, 'year'), cls = groupBy(rs, 'cls'), tests = groupBy(rs, 'seed');
  h += qc;
  h += `<div class="grid xl:grid-cols-2 gap-4">`;
  h += table('By school year', Object.keys(yrs).sort().reverse().map(y => [y, yrs[y]]), ['Year']);
  h += table('By class', Object.keys(cls).sort().map(c => [c, cls[c], [...new Set(cls[c].map(r => r.year))].sort().join(', ')]), ['Class', 'Years']);
  h += `</div>`;
  h += table('By test', Object.keys(tests).map(k => [tests[k][0].test, tests[k], `${fmtDate(tests[k][0].date)} · ${[...new Set(tests[k].map(r => r.cls))].join(', ')}`]).sort((a, b) => String(b[1][0].date).localeCompare(String(a[1][0].date))), ['Test', 'Given · classes']);
  const ch = rs.filter(r => r.choice);
  if (ch.length){
    const g = groupBy(ch, 'choice'), right = rs[0].correct;
    const yrsC = Object.keys(groupBy(ch, 'year')).sort().reverse();
    h += `<div class="card"><div class="card-h py-2"><span>Answers students chose</span><span class="help">Counted by the answer text, since letters change between versions</span></div><div class="card-b grid gap-2">${Object.keys(g).sort((a, b) => g[b].length - g[a].length).map(k => `<div class="grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto] gap-3 items-center"><span>${k === right ? '<b>✓ ' + esc(k) + '</b>' : esc(k)}</span><div class="bar${k === right ? '' : ' lo'}"><span style="width:${Math.round(g[k].length / ch.length * 100)}%"></span></div><span class="text-[13px]">${g[k].length} (${Math.round(g[k].length / ch.length * 100)}%)${yrsC.length > 1 ? ' · ' + yrsC.map(y => `${y}: ${ch.filter(r => r.year === y && r.choice === k).length}`).join(', ') : ''}</span></div>`).join('')}</div></div>`;
  }
  return h;
}
/* ---------- Question quality: verdicts with reasons ---------- */
const VERDICT = {keep:['Keep', 'hi'], revise:['Revise', 'mid'], replace:['Replace', 'lo'], early:['Not enough data', '']};
function quality(id){
  const C = collectResponses(); if (C.quality[id]) return C.quality[id];
  const q = S.bank.find(x => x.id === id), rs = C.byQ[id] || [], n = rs.length;
  const out = {n, issues:[], strengths:[], verdict:'early', conf:n >= 100 ? 'strong' : n >= 30 ? 'solid' : 'early'};
  C.quality[id] = out;
  if (!n) return out;
  const p = summarize(rs).avg; out.p = p;
  const withRest = rs.filter(r => r.rest != null);
  out.rpb = withRest.length >= 8 ? pearson(withRest.map(r => r.frac), withRest.map(r => r.rest)) : null;
  const add = (sev, text) => out.issues.push({sev, text});
  // difficulty
  if (p < 0.2) add(2, `Very hard: only ${pctTxt(p)} of the points are earned. Check whether it was taught, or simplify it.`);
  else if (p > 0.95) add(1, `Very easy: ${pctTxt(p)} earned, so it tells you little about who understands the material.`);
  else if (p >= 0.3 && p <= 0.85) out.strengths.push(`Good difficulty (${pctTxt(p)} earned)`);
  // discrimination (corrected point-biserial: this question vs the rest of the test)
  if (out.rpb != null){
    if (out.rpb < 0) add(3, `Negative discrimination (${out.rpb.toFixed(2)}): students who did worse on the rest of the test did better here. The key may be wrong or the wording misleading.`);
    else if (out.rpb < 0.15) add(2, `Weak discrimination (${out.rpb.toFixed(2)}): it barely separates students who know the material from those who don’t.`);
    else if (out.rpb < 0.25) add(1, `Fair discrimination (${out.rpb.toFixed(2)}).`);
    else out.strengths.push(`Strong discrimination (${out.rpb.toFixed(2)})`);
  }
  // distractors
  const ch = rs.filter(r => r.choice);
  if (ch.length >= 10 && q && (q.type === 'multiple-choice' || q.type === 'multi-select')){
    const right = rs[0].correct, g = groupBy(ch, 'choice');
    const mr = arr => { const a = arr.filter(r => r.rest != null); return a.length ? a.reduce((x, r) => x + r.rest, 0) / a.length : null; };
    const rightRest = mr(g[right] || []);
    out.distractors = Object.keys(g).map(k => ({text:k, n:g[k].length, rate:g[k].length / ch.length, rest:mr(g[k]), correct:k === right})).sort((a, b) => b.n - a.n);
    const opts = (q.options || []).filter(o => !o.correct && String(o.text || '').trim()).length;
    const used = out.distractors.filter(d => !d.correct).length;
    if (q.type === 'multiple-choice' && ch.length >= 20 && used < opts) add(1, `${opts - used} wrong choice${opts - used === 1 ? ' was' : 's were'} never picked. Replace ${opts - used === 1 ? 'it' : 'them'} with a common misconception.`);
    out.distractors.filter(d => !d.correct && d.rate >= 0.15 && d.rest != null && rightRest != null && d.rest > rightRest).forEach(d => add(3, `“${d.text}” draws ${pctTxt(d.rate)} of students, and they score higher on the rest of the test than students who chose the keyed answer. Check the key and this choice’s wording.`));
    const working = out.distractors.filter(d => !d.correct && d.rate >= 0.05 && (rightRest == null || d.rest == null || d.rest <= rightRest)).length; if (working >= 2) out.strengths.push(`${working} wrong choices are doing their job`);
  }
  // version fairness
  const vg = {}; rs.forEach(r => { const k = r.seed + '|' + r.ver; (vg[k] = vg[k] || []).push(r); });
  const vs = Object.keys(vg).filter(k => vg[k].length >= 5).map(k => ({k, ver:k.split('|')[1], o:summarize(vg[k])}));
  if (vs.length >= 2){ vs.sort((a, b) => a.o.avg - b.o.avg); const d = vs[vs.length - 1].o.avg - vs[0].o.avg; out.versions = vs;
    if (d >= 0.25) add(2, `Versions aren’t equally hard: Version ${vs[0].ver} averages ${pctTxt(vs[0].o.avg)} but Version ${vs[vs.length - 1].ver} ${pctTxt(vs[vs.length - 1].o.avg)}. Narrow the variable ranges or add a constraint.`);
    else out.strengths.push('Fair across versions'); }
  // class fairness
  const cg = groupBy(rs, 'cls'), cs = Object.keys(cg).filter(k => cg[k].length >= 5).map(k => ({cls:k, o:summarize(cg[k])})).sort((a, b) => a.o.avg - b.o.avg);
  if (cs.length >= 2 && cs[cs.length - 1].o.avg - cs[0].o.avg >= 0.3) add(0, `Big gap between classes: ${cs[0].cls} ${pctTxt(cs[0].o.avg)} vs ${cs[cs.length - 1].cls} ${pctTxt(cs[cs.length - 1].o.avg)}. Often a teaching difference rather than a question problem.`);
  out.classes = cs;
  // part analysis
  const pr = rs.filter(r => r.parts);
  if (pr.length >= 5){ const labels = pr[0].parts.map(x => x.label); out.parts = labels.map((l, i) => ({label:l, rate:pr.filter(r => r.parts[i] && r.parts[i].ok).length / pr.length}));
    const lo = out.parts.slice().sort((a, b) => a.rate - b.rate)[0], hi = Math.max(...out.parts.map(x => x.rate));
    if (lo.rate < 0.5 && hi - lo.rate >= 0.25) add(1, `Part (${lo.label}) is where points are lost: ${pctTxt(lo.rate)} get it right vs up to ${pctTxt(hi)} on the other parts.`); }
  // heat level
  const want = p >= 0.85 ? 'mild' : p >= 0.5 ? 'medium' : 'spicy';
  if (q && q.level && q.level !== want && n >= 10) add(0, `Labeled ${LEVEL_LABEL[q.level]}, but students perform like it’s ${LEVEL_LABEL[want]} (${pctTxt(p)}).`);
  out.suggestLevel = want;
  // verdict
  const sev = out.issues.reduce((a, x) => a + x.sev, 0), hasSevere = out.issues.some(x => x.sev >= 3);
  if (n < 10) out.verdict = 'early';
  else if (hasSevere || (out.rpb != null && out.rpb < 0.1 && (p < 0.25 || p > 0.95)) || sev >= 6) out.verdict = 'replace';
  else if (out.issues.some(x => x.sev >= 2) || sev >= 3) out.verdict = 'revise';
  else out.verdict = 'keep';
  if (out.verdict === 'replace' && hasSevere && out.issues.some(x => /key/.test(x.text))) out.headline = 'Check the answer key and wording first';
  out.issues.sort((a, b) => b.sev - a.sev);
  return out;
}
const verdictChip = v => `<span class="stat ${VERDICT[v.verdict][1]} vchip" title="${v.conf === 'early' ? 'Early: fewer than 30 responses' : v.conf === 'solid' ? '30+ responses' : '100+ responses'}">${VERDICT[v.verdict][0]}${v.verdict !== 'early' && v.conf === 'early' ? ' (early)' : ''}</span>`;
function qualityCard(id, compact){
  const v = quality(id); if (!v.n) return '';
  const sevIcon = x => x.sev >= 3 ? ico('stop', 15, 'sev3') : x.sev === 2 ? ico('alert', 15, 'sev2') : x.sev === 1 ? '•' : ico('info', 15, 'sev0');
  let h = `<div class="card"><div class="card-h py-2"><span class="flex items-center gap-2">Is this a good question? ${verdictChip(v)}</span><span class="flex items-center gap-3"><span class="help">${v.n} response${v.n === 1 ? '' : 's'} · confidence: ${v.conf}</span><button class="btn sm" data-act="fix-q" data-id="${esc(id)}">Fix scoring…</button></span></div><div class="card-b grid gap-2">`;
  const adjN = (collectResponses().byQ[id] || []).filter(r => r.adj).length; if (adjN) h += `<p class="m-0 help">Scoring was adjusted on ${adjN} of these responses (${[...new Set((collectResponses().byQ[id] || []).filter(r => r.adj).map(r => ADJ_LABEL[r.adj]))].join(', ').toLowerCase()}). The numbers below use the adjusted scores.</p>`;
  if (v.verdict === 'early') h += `<p class="help m-0">A verdict needs at least 10 responses (30+ for a confident one). Early numbers are below.</p>`;
  if (v.headline) h += `<div class="err-box"><b>${esc(v.headline)}.</b></div>`;
  h += `<div class="grid grid-cols-2 sm:grid-cols-4 gap-2">${[['Difficulty', v.p != null ? pctTxt(v.p) + ' earned' : '—'], ['Discrimination', v.rpb != null ? v.rpb.toFixed(2) : 'needs 8+'], ['Acts like', LEVEL_LABEL[v.suggestLevel] || '—'], ['Responses', v.n]].map(([l, x]) => `<div class="boxrow"><span class="help">${l}</span><b>${x}</b></div>`).join('')}</div>`;
  if (v.issues.length) h += `<ul class="m-0 pl-1 grid gap-1" style="list-style:none">${v.issues.map(x => `<li>${sevIcon(x)} ${esc(x.text)}</li>`).join('')}</ul>`;
  if (v.strengths.length) h += `<p class="m-0 tx-good">✓ ${v.strengths.map(esc).join(' · ')}</p>`;
  const bq = S.bank.find(x => x.id === id);
  if (bq){ const acts = [];
    if (v.n >= 10 && v.suggestLevel && bq.level !== v.suggestLevel) acts.push(`<button class="btn sm" data-act="q-level" data-id="${esc(id)}" data-l="${v.suggestLevel}">Make it ${LEVEL_ICON[v.suggestLevel]} ${LEVEL_LABEL[v.suggestLevel]}</button>`);
    acts.push(bq.retired ? `<button class="btn sm" data-act="q-retire" data-id="${esc(id)}" data-on="0">Bring back into tests</button>` : `<button class="btn sm${v.verdict === 'replace' ? ' primary' : ''}" data-act="q-retire" data-id="${esc(id)}" data-on="1" title="Keep it in the bank and its data, but leave it out of new tests">Retire it</button>`);
    if (v.verdict === 'revise' || v.verdict === 'replace') acts.push(`<button class="btn sm" data-act="go-q" data-id="${esc(id)}">Edit the question</button>`);
    h += `<div class="flex flex-wrap gap-2 items-center"><span class="help">Act on this:</span>${acts.join('')}</div>`; }
  if (!compact){
    if (v.distractors) h += `<div class="adv"><b class="text-[13px]">Answer choices</b><table class="gtab w-full mt-1"><thead><tr><th>Choice</th><th>Picked</th><th>Their score on the rest of the test</th></tr></thead><tbody>${v.distractors.map(d => `<tr><td>${d.correct ? '<b>✓ ' + esc(d.text) + '</b>' : esc(d.text)}</td><td>${d.n} (${pctTxt(d.rate)})</td><td>${d.rest != null ? pctTxt(d.rest) : '—'}</td></tr>`).join('')}</tbody></table></div>`;
    if (v.versions) h += `<div><b class="text-[13px]">By version</b> <span class="help">${v.versions.map(x => `${x.ver}: ${pctTxt(x.o.avg)} (${x.o.n})`).join(' · ')}</span></div>`;
    if (v.parts) h += `<div><b class="text-[13px]">By part</b> <span class="help">${v.parts.map(x => `(${esc(x.label)}) ${pctTxt(x.rate)} right`).join(' · ')}</span></div>`;
  }
  return h + `</div></div>`;
}

/* ---------- Test reliability ---------- */
function testReliability(){
  const {recs} = collectResponses(), keep = dataFilter(), bySeed = groupBy(recs.filter(keep), 'seed');
  return Object.keys(bySeed).map(seed => {
    const rs = bySeed[seed], st = groupBy(rs, 'skey'), skeys = Object.keys(st);
    const qids = [...new Set(rs.map(r => r.qid))].filter(id => rs.filter(r => r.qid === id).length >= skeys.length * 0.8);
    const maxOf = {}; rs.forEach(r => { maxOf[r.qid] = r.max; });
    const rows = skeys.map(k => qids.map(id => { const r = st[k].find(x => x.qid === id); return r ? r.pts : 0; }));
    const a = cronbachAlpha(rows), air = a != null ? alphaIfRemoved(rows) : [];
    const items = qids.map((id, j) => ({id, title:(S.bank.find(q => q.id === id) || {}).title || '(removed question)', air:air[j], delta:air[j] != null && a != null ? air[j] - a : null})).sort((x, y) => (y.delta ?? -9) - (x.delta ?? -9));
    const tot = rows.map(r => r.reduce((x, y) => x + y, 0)), maxT = qids.reduce((x, id) => x + (maxOf[id] || 0), 0);
    const sem = a != null ? Math.sqrt(Math.max(0, variance(tot))) * Math.sqrt(Math.max(0, 1 - a)) : null;
    return {seed, test:rs[0].test, date:rs[0].date, students:skeys.length, k:qids.length, alpha:a, items, sem, maxT};
  }).sort((x, y) => String(y.date).localeCompare(String(x.date)));
}
function renderDataTests(){
  const side = $('#data-side'), main = $('#data-main'), list = testReliability();
  side.innerHTML = `<p class="help m-0">Reliability (Cronbach’s alpha, the same as KR-20 for right/wrong questions) says whether a test measures consistently. Classroom tests usually land between 0.6 and 0.8; 0.7+ is solid for a unit test.</p>${dataSideFilters()}`;
  if (!list.length){ main.innerHTML = emptyState('test', 'No graded tests yet', 'Enter answers for a test in Grading. Each test then shows its reliability and which questions pull it down.', '<button class="btn primary" data-act="ws" data-ws="grade">Go to grading</button>', ['#ff9f0a', '#e07b00']); return; }
  const sel = list.find(t => t.seed === S.ui.dtest);
  let h = '';
  if (sel){
    h += `<div class="card"><div class="card-h"><span>${esc(sel.test)}</span><button class="btn sm ghost" data-act="dtest-close">Close</button></div><div class="card-b grid gap-3">
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">${[['Reliability', sel.alpha != null ? `${sel.alpha.toFixed(2)} (${alphaLabel(sel.alpha)})` : 'Needs 3+ students'], ['Students', sel.students], ['Questions used', sel.k], ['Score uncertainty', sel.sem != null ? `±${fmtNum(Math.round(sel.sem * 10) / 10)} of ${fmtNum(sel.maxT)} pts` : '—']].map(([l, x]) => `<div class="boxrow"><span class="help">${l}</span><b>${x}</b></div>`).join('')}</div>
      <p class="help m-0">Score uncertainty is the standard error of measurement: a student’s “true” score is usually within this many points of what they got.</p>
      ${sel.alpha != null ? `<table class="gtab w-full"><thead><tr><th>Question</th><th>Reliability without it</th><th>Effect</th></tr></thead><tbody>${sel.items.map(it => `<tr><td><button class="underline text-left" data-act="data-open" data-id="${esc(it.id)}">${esc(it.title)}</button></td><td>${it.air != null ? it.air.toFixed(2) : '—'}</td><td>${it.delta == null ? '—' : it.delta > 0.01 ? `<span class="stat lo">Hurts the test (+${it.delta.toFixed(2)} if removed)</span>` : it.delta < -0.01 ? '<span class="stat hi">Helps</span>' : '<span class="stat">Neutral</span>'}</td></tr>`).join('')}</tbody></table>` : ''}
    </div></div>`;
  }
  h += `<div class="card" style="overflow:auto"><table class="gtab w-full"><thead><tr><th>Test</th><th>Given</th><th>Students</th><th>Questions</th><th>Reliability</th><th>Questions hurting it</th></tr></thead><tbody>${list.map(t => `<tr${S.ui.dtest === t.seed ? ' style="background:var(--soft)"' : ''}><td><button class="underline" data-act="dtest-open" data-id="${esc(t.seed)}">${esc(t.test)}</button></td><td>${fmtDate(t.date)}</td><td>${t.students}</td><td>${t.k}</td><td>${t.alpha != null ? `<span class="stat ${t.alpha >= 0.7 ? 'hi' : t.alpha < 0.6 ? 'lo' : ''}">${t.alpha.toFixed(2)} ${alphaLabel(t.alpha)}</span>` : '<span class="help">Needs 3+ students</span>'}</td><td>${t.items.filter(i => i.delta != null && i.delta > 0.01).length}</td></tr>`).join('')}</tbody></table></div>`;
  main.innerHTML = h;
}

/* ---------- Question health report ---------- */
function healthGroups(){
  const g = {replace:[], revise:[], keep:[], early:[]};
  S.bank.forEach(q => { const v = quality(q.id); if (v.n) g[v.verdict].push({q, v}); });
  return g;
}
function healthHTML(){
  const g = healthGroups(), cfg = Object.assign({}, S.config, {vis:defaultVis()});
  let h = paperOpen(cfg, 'report', null) + `<header class="xh xh-teacher"><div class="xh-row"><div><h1>Question health report</h1><p class="xh-meta">${ownCourse(S.config.course) ? esc(ownCourse(S.config.course)) + ' · ' : ''}${fmtDate(new Date())} · ${collectResponses().recs.length} graded responses</p></div></div><div class="xh-sub">Replace ${g.replace.length} · Revise ${g.revise.length} · Keep ${g.keep.length} · Not enough data ${g.early.length}</div></header>`;
  h += `<p class="note">Difficulty is the share of points earned. Discrimination compares each question with the rest of the test (above 0.25 is strong, below 0.15 weak, negative means check the key). Verdicts marked “early” rest on fewer than 30 responses.</p>`;
  [['replace', 'Replace'], ['revise', 'Revise'], ['keep', 'Keep'], ['early', 'Not enough data yet']].forEach(([k, l]) => {
    if (!g[k].length) return;
    h += `<h2 class="sec-title"><span>${l}</span><span class="sec-pts">${g[k].length} question${g[k].length === 1 ? '' : 's'}</span></h2>`;
    g[k].sort((a, b) => a.v.p - b.v.p).forEach(({q, v}) => {
      h += `<div class="hq keep"><div class="hq-h"><b>${esc(q.title)}</b><span class="muted"> · ${esc(q.topic)} · ${TYPE_LABEL[q.type]}${q.level ? ' · ' + LEVEL_LABEL[q.level] : ''}</span><span class="hq-s">${v.n} resp · ${v.p != null ? pctTxt(v.p) : '—'} earned · disc ${v.rpb != null ? v.rpb.toFixed(2) : '—'}${v.conf === 'early' ? ' · early' : ''}</span></div>`;
      if (v.issues.length) h += `<ul>${v.issues.map(x => `<li>${esc(x.text)}</li>`).join('')}</ul>`;
      else if (v.strengths.length) h += `<p class="muted m-0">${v.strengths.map(esc).join(' · ')}</p>`;
      h += `</div>`;
    });
  });
  return h + `</div>`;
}

/* ---------- Students: profiles and score reports ---------- */
const MASTERY = x => x >= 0.8 ? ['Mastered', 'hi'] : x >= 0.6 ? ['Developing', 'mid'] : ['Needs support', 'lo'];
// A class's course: its own entry, else the course of the period it belongs to ("P3 Honors" is Period 3)
function classCourse(cls, pc){ if (pc[cls]) return pc[cls]; const m = String(cls || '').trim().match(/^(?:period|per\.?|p)?\s*(\d+[a-z]?)(?![0-9a-z])/i); return m ? pc['Period ' + m[1]] || '' : ''; }
function dataFilter(){ const fy = S.ui.dyear || '', fc = S.ui.dclass || '', fk = S.ui.dcourse || '', pc = S.meta.perCourse || {}; return r => (!fy || r.year === fy) && (!fc || r.cls === fc) && (!fk || classCourse(r.cls, pc) === fk); }
const foldFilters = (inner, n) => `<details class="qfilters" data-fold="data"${S.ui.dfOpen ? ' open' : ''}><summary><span>Filters</span><span class="qf-count">${n || ''}</span>${n ? '<button class="underline text-[12.5px] ml-auto" data-act="data-clear-filters" style="font-weight:500">Clear</button>' : ''}</summary><div class="grid gap-2 pt-2">${inner}</div></details>`;
document.addEventListener('toggle', e => { const d = e.target; if (d && d.matches && d.matches('details[data-fold="data"]')){ S.ui.dfOpen = d.open; saveSoon(); } }, true);
ACT['data-clear-filters'] = () => { ['dyear', 'dclass', 'dcourse', 'dtopic', 'dlevel', 'dverdict'].forEach(k => { S.ui[k] = ''; }); S.ui.dshow = 'graded'; saveSoon(); renderData(); };
function dataSideFilters(extra){
  const {recs} = collectResponses();
  const years = [...new Set(recs.map(r => r.year))].sort().reverse(), classes = [...new Set(recs.map(r => r.cls))].sort();
  const sel = (k, val, opts, label) => `<label class="fld"><span class="fld-l">${label}</span><select class="inp" data-d="${k}">${opts.map(([v, l]) => `<option value="${esc(v)}"${String(val) === String(v) ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
  return foldFilters(sel('dyear', S.ui.dyear || '', [['', 'All years (lifetime)']].concat(years.map(y => [y, 'School year ' + y])), 'School year') + sel('dclass', S.ui.dclass || '', [['', 'All classes']].concat(classes.map(c => [c, c])), 'Class') + (myCourses().length > 1 && Object.keys(S.meta.perCourse || {}).length ? sel('dcourse', S.ui.dcourse || '', [['', 'All courses']].concat(myCourses().map(k => [k, COURSES[k].name])), 'Course') : '') + (extra || ''), [S.ui.dyear, S.ui.dclass, S.ui.dcourse].filter(Boolean).length);
}
function studentSummaries(){
  const keep = dataFilter(), recs = collectResponses().recs.filter(keep), by = groupBy(recs, 'sid');
  return Object.keys(by).map(sid => {
    const rs = by[sid], tests = groupBy(rs, 'skey');
    const tl = Object.keys(tests).map(k => { const t = tests[k], p = t.reduce((a, r) => a + r.pts, 0), m = t.reduce((a, r) => a + r.max, 0), rf = m ? p / m : 0, c = typeof curveOf === 'function' ? curveOf(t[0].seed) : null;
      // f is the test grade: curved when the teacher curved that period's test (raw rf kept for skills and for showing next to it)
      return {test:t[0].test, date:t[0].date, ver:t[0].ver, p, m, rf, f:c ? curvePct(rf * 100, c, {pts:p, total:m}) / 100 : rf, cv:c ? curveLabel(c) : ''}; }).sort((a, b) => String(a.date).localeCompare(String(b.date)));
    const stds = {}; rs.forEach(r => r.std.forEach(sd => (stds[sd] = stds[sd] || []).push(r)));
    const stdL = Object.keys(stds).map(sd => ({sd, o:summarize(stds[sd])})).sort((a, b) => a.o.avg - b.o.avg);
    const topics = groupBy(rs, 'topic');
    const avg = tl.reduce((a, t) => a + t.f, 0) / (tl.length || 1);
    const trend = tl.length >= 2 ? tl[tl.length - 1].f - tl[0].f : null;
    return {sid, name:rs[0].student || 'Unnamed student', cls:rs[0].cls, tl, avg, latest:tl[tl.length - 1], stdL, topics:Object.keys(topics).map(t => ({t, o:summarize(topics[t])})).sort((a, b) => a.o.avg - b.o.avg), trend, n:rs.length};
  }).sort((a, b) => a.cls.localeCompare(b.cls) || a.name.localeCompare(b.name));
}
function renderDataStudents(){
  const side = $('#data-side'), main = $('#data-main'), list = studentSummaries();
  side.innerHTML = `<p class="help m-0">Every student who has graded responses. Click a name for their profile. Test percents include any curve; skills use raw scores.</p>${dataSideFilters()}<button class="btn" data-act="rep-all"${list.length ? '' : ' disabled'}>Print score reports for these ${list.length} students</button><button class="btn" data-act="stu-csv"${list.length ? '' : ' disabled'}>Export students (CSV)</button>`;
  if (!list.length){ main.innerHTML = emptyState('users', 'No students yet', 'Grade a test in Grading. Use “Add the class’s names” so each student is tagged with their class.', '<button class="btn primary" data-act="ws" data-ws="grade">Go to grading</button>', ['#5e5ce6', '#4240c4']); return; }
  let h = S.ui.dstu ? studentProfile(list.find(x => x.sid === S.ui.dstu)) : '';
  h += `<div class="card" style="overflow:auto"><table class="gtab w-full"><thead><tr><th>Student</th><th>Class</th><th>Tests</th><th>Average</th><th>Latest test</th><th>Trend</th><th>Weakest standard</th></tr></thead><tbody>${list.map(x => `<tr${S.ui.dstu === x.sid ? ' style="background:var(--soft)"' : ''}><td><button class="underline" data-act="stu-open" data-id="${esc(x.sid)}">${esc(x.name)}</button></td><td>${esc(x.cls)}</td><td>${x.tl.length}</td><td>${statChip({avg:x.avg})}</td><td>${x.latest ? `${pctTxt(x.latest.f)} <span class="help">${esc(x.latest.test)}</span>` : '—'}</td><td>${x.trend == null ? '<span class="help">—</span>' : `<span class="stat ${x.trend >= 0 ? 'hi' : 'lo'}">${x.trend >= 0 ? '▲' : '▼'} ${Math.round(Math.abs(x.trend) * 100)}</span>`}</td><td>${x.stdL[0] ? `<span class="mono">${esc(x.stdL[0].sd)}</span> ${pctTxt(x.stdL[0].o.avg)}` : '—'}</td></tr>`).join('')}</tbody></table></div>`;
  main.innerHTML = h;
}
function studentProfile(x){
  if (!x) return '';
  const box = (l, v) => `<div class="boxrow"><span class="help">${l}</span><b class="text-[18px]">${v}</b></div>`;
  return `<div class="card"><div class="card-h"><span>${esc(x.name)} <span class="help">· ${esc(x.cls)}</span></span><span class="flex gap-2"><button class="btn sm" data-act="rep-one">Print score report</button><button class="btn sm ghost" data-act="stu-close">Close</button></span></div><div class="card-b grid gap-3">
    <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">${box('Tests', x.tl.length)}${box('Average', pctTxt(x.avg))}${box('Latest', x.latest ? pctTxt(x.latest.f) : '—')}${box('Since first test', x.trend == null ? '—' : (x.trend >= 0 ? '+' : '−') + Math.round(Math.abs(x.trend) * 100) + ' points')}</div>
    <div class="grid xl:grid-cols-2 gap-4"><div><b>Tests</b><table class="gtab w-full mt-1"><thead><tr><th>Date</th><th>Test</th><th>Score</th><th>%</th></tr></thead><tbody>${x.tl.map(t => `<tr><td>${fmtDate(t.date)}</td><td>${esc(t.test)} <span class="help">(${esc(t.ver)})</span></td><td>${fmtNum(Math.round(t.p * 10) / 10)} / ${fmtNum(t.m)}</td><td>${statChip({avg:t.f})}${t.cv ? `<div class="help" title="${esc(t.cv)}">curved · raw ${pctTxt(t.rf)}</div>` : ''}</td></tr>`).join('')}</tbody></table></div>
    <div><b>Standards</b>${x.stdL.length ? `<table class="gtab w-full mt-1"><thead><tr><th>Standard</th><th>Average</th><th>Status</th></tr></thead><tbody>${x.stdL.map(s => `<tr><td>${stdLabel(s.sd, 'block')}</td><td>${pctTxt(s.o.avg)} <span class="help">(${s.o.n})</span></td><td><span class="stat ${MASTERY(s.o.avg)[1] === 'mid' ? '' : MASTERY(s.o.avg)[1]}">${MASTERY(s.o.avg)[0]}</span></td></tr>`).join('')}</tbody></table>` : '<p class="help">No standards tagged on these questions.</p>'}
    <b class="block mt-3">Topics</b><table class="gtab w-full mt-1"><tbody>${x.topics.map(t => `<tr><td>${esc(t.t)}</td><td>${pctTxt(t.o.avg)} <span class="help">(${t.o.n})</span></td></tr>`).join('')}</tbody></table></div></div></div></div>`;
}
function dataReportHTML(x){ // named apart from the per-test reportHTML in features.js (same block: the later one won, so this print crashed)
  const cfg = Object.assign({}, S.config, {vis:defaultVis()});
  const yr = S.ui.dyear ? `School year ${S.ui.dyear}` : 'All recorded tests';
  const weak = x.stdL.filter(s => s.o.avg < 0.8).slice(0, 3), strong = x.stdL.filter(s => s.o.avg >= 0.8).slice(-3).reverse();
  let h = paperOpen(cfg, 'report', null) + `<header class="xh xh-lines"><div class="xh-row"><div class="xh-tb">${(S.config.header || {}).logo ? `<img class="xh-logo lg-small" src="${esc(S.config.header.logo)}" alt="">` : ''}<div><h1>Physics progress report</h1><p class="xh-meta">${ownCourse(S.config.course) ? esc(ownCourse(S.config.course)) + ' · ' : ''}${esc(yr)} · ${fmtDate(new Date())}</p></div></div><span class="ver-badge">${esc(x.name)}</span></div>
    <div class="fields"><span class="f"><span class="fl">Class</span><span>${esc(x.cls)}</span></span><span class="f"><span class="fl">Tests</span><span>${x.tl.length}</span></span><span class="f"><span class="fl">Average</span><span>${pctTxt(x.avg)}</span></span>${x.trend != null ? `<span class="f"><span class="fl">Since first test</span><span>${x.trend >= 0 ? '+' : '−'}${Math.round(Math.abs(x.trend) * 100)} points</span></span>` : ''}</div></header>`;
  h += `<h2 class="sec-title"><span>Test scores</span></h2><table class="ktab"><thead><tr><th>Date</th><th>Test</th><th class="kp">Score</th><th class="kp">%</th></tr></thead><tbody>${x.tl.map(t => `<tr><td>${fmtDate(t.date)}</td><td>${esc(t.test)}</td><td class="kp">${fmtNum(Math.round(t.p * 10) / 10)}/${fmtNum(t.m)}</td><td class="kp">${pctTxt(t.f)}${t.cv ? `<br><small>curved: ${esc(t.cv)}; raw ${pctTxt(t.rf)}</small>` : ''}</td></tr>`).join('')}</tbody></table>`;
  if (x.stdL.length) h += `<h2 class="sec-title"><span>Skills (standards)</span></h2><div class="rep-std">${x.stdL.slice().sort((a, b) => a.sd.localeCompare(b.sd)).map(s => `<div class="rep-row"><span>${stdLabel(s.sd, 'block')}</span><span class="rep-bar m-${MASTERY(s.o.avg)[1]}"><span style="width:${Math.round(s.o.avg * 100)}%"></span></span><span>${pctTxt(s.o.avg)}</span><b>${MASTERY(s.o.avg)[0]}</b></div>`).join('')}</div>`;
  h += `<h2 class="sec-title"><span>Strengths and next steps</span></h2><p><b>Strengths:</b> ${strong.length ? strong.map(s => esc(s.sd) + (stdName(s.sd) ? ` (${esc(stdName(s.sd))})` : '')).join(', ') : (x.stdL.length && x.stdL[x.stdL.length - 1].o.avg >= 0.6 ? esc(x.stdL[x.stdL.length - 1].sd) + ' (developing)' : 'Building skills across every area so far.')}</p><p><b>Focus next:</b> ${weak.length ? weak.map(s => esc(s.sd) + (stdName(s.sd) ? ` (${esc(stdName(s.sd))})` : '')).join(', ') : 'Keep it up: every skill is at mastery.'}</p>`;
  h += `<p class="mt-4"><b>Teacher comments:</b></p><div class="explain"><span class="line"></span></div><div class="explain"><span class="line"></span></div><div class="explain"><span class="line"></span></div>`;
  h += `<div class="fields" style="margin-top:2em"><span class="f" style="flex:2"><span class="fl">Parent/guardian signature</span><span class="line"></span></span><span class="f"><span class="fl">Date</span><span class="line"></span></span></div>`;
  return h + `</div>`;
}

/* ---------- Standards mastery report ---------- */
function masteryData(){
  const keep = dataFilter(), recs = collectResponses().recs.filter(r => keep(r) && r.std.length);
  const stds = [...new Set(recs.flatMap(r => r.std))].sort();
  const mode = S.ui.dmrows || 'class';
  const rowsBy = mode === 'student' ? groupBy(recs, 'sid') : groupBy(recs, 'cls');
  const rows = Object.keys(rowsBy).sort().map(k => { const rs = rowsBy[k]; return {label:mode === 'student' ? `${rs[0].student} (${rs[0].cls})` : k, cells:stds.map(sd => summarize(rs.filter(r => r.std.includes(sd))))}; });
  const overall = stds.map(sd => summarize(recs.filter(r => r.std.includes(sd))));
  return {stds, rows, overall, mode, n:recs.length};
}
function masteryTable(d, print){
  const cell = o => o.n ? `<td class="mc m-${MASTERY(o.avg)[1]}">${pctTxt(o.avg)}${print ? '' : `<div class="help">${o.n}</div>`}</td>` : '<td class="mc">—</td>';
  return `<table class="${print ? 'ktab mtab' : 'gtab mtab'} w-full"><thead><tr><th>${d.mode === 'student' ? 'Student' : 'Class'}</th>${d.stds.map(sd => `<th title="${esc(stdTip(sd))}"><span class="mono">${esc(sd)}</span>${stdName(sd) ? `<div class="help" style="font-weight:500;max-width:130px;white-space:normal">${esc(stdName(sd))}</div>` : ''}</th>`).join('')}</tr></thead><tbody>${d.rows.map(r => `<tr><td>${esc(r.label)}</td>${r.cells.map(cell).join('')}</tr>`).join('')}<tr><td><b>All</b></td>${d.overall.map(cell).join('')}</tr></tbody></table>`;
}
function renderDataStandards(){
  const side = $('#data-side'), main = $('#data-main'), d = masteryData();
  side.innerHTML = `<p class="help m-0">Average score on questions tagged with each standard. 80%+ is mastered, 60–79% developing, below 60% needs support.</p>${dataSideFilters(`<label class="fld"><span class="fld-l">Rows</span><select class="inp" data-d="dmrows"><option value="class">Classes</option><option value="student"${d.mode === 'student' ? ' selected' : ''}>Students</option></select></label>`)}
    <button class="btn" data-act="mastery-print"${d.n ? '' : ' disabled'}>Print this report</button><button class="btn primary" data-act="reteach"${d.n ? '' : ' disabled'}>Plan a reteach quiz…</button>`;
  if (!d.n){ main.innerHTML = `<div class="card card-b max-w-xl"><p class="m-0"><b>No standards results yet.</b> Tag questions with PA STEELS standards in the editor, then grade a test. Below, see which standards your lesson plans, saved tests and bank cover.</p></div>` + coverageHTML(); return; }
  const weak = d.stds.map((sd, i) => ({sd, o:d.overall[i]})).filter(x => x.o.avg < 0.7).sort((a, b) => a.o.avg - b.o.avg);
  main.innerHTML = `<div class="card"><div class="card-h py-2"><span>Standards mastery</span><span class="flex gap-2 text-[12px]"><span class="mc m-hi px-2">Mastered</span><span class="mc m-mid px-2">Developing</span><span class="mc m-lo px-2">Needs support</span></span></div><div class="card-b" style="overflow:auto">${masteryTable(d)}</div></div>${stdKeyHTML(d.stds)}
    ${weak.length ? `<div class="warn-box"><b>Weakest standards:</b> ${weak.slice(0, 5).map(x => `<span class="mono" title="${esc(stdTip(x.sd))}">${esc(x.sd)}</span>${stdName(x.sd) ? ` (${esc(stdName(x.sd))})` : ''} ${pctTxt(x.o.avg)}`).join(', ')}. Use “Plan a reteach quiz” to build practice on these.</div>` : '<div class="ok-box">Every standard averages 70% or better.</div>'}` + coverageHTML();
}
async function reteachDialog(){
  const d = masteryData(), cand = d.stds.map((sd, i) => ({sd, o:d.overall[i], qs:S.bank.filter(q => String(q.standards || '').split(',').map(x => x.trim()).includes(sd))})).sort((a, b) => a.o.avg - b.o.avg);
  const r = await modal({title:'Plan a reteach quiz', wide:true,
    body:`<p class="help">Picks fresh questions on the standards you choose${S.ui.dclass ? ` (results from ${esc(S.ui.dclass)})` : ''}. Questions students haven’t seen come first, mixing mild and medium.</p>
      <div class="grid gap-1 mb-3">${cand.map((c, i) => `<label class="tog"><input type="checkbox" class="rt-s" value="${esc(c.sd)}"${c.o.avg < 0.7 && i < 4 ? ' checked' : ''}><span>${stdLabel(c.sd)}</span> <span class="help">· ${pctTxt(c.o.avg)} average · ${c.qs.length} question${c.qs.length === 1 ? '' : 's'} in the bank</span></label>`).join('')}</div>
      <div class="grid grid-cols-2 gap-3"><label class="fld"><span class="fld-l">Questions per standard</span><input class="inp" type="number" id="rt-n" min="1" max="10" value="2"></label><label class="fld"><span class="fld-l">Versions</span><input class="inp" type="number" id="rt-v" min="1" max="6" value="1"></label></div>`,
    actions:[{label:'Cancel', value:null}, {label:'Build quiz', kind:'primary', run:root => { const sds = $$('.rt-s', root).filter(x => x.checked).map(x => x.value); if (!sds.length){ toast('Pick at least one standard', 'error'); return false; } return {sds, n:Math.max(1, Math.min(10, +$('#rt-n', root).value || 2)), v:Math.max(1, Math.min(6, +$('#rt-v', root).value || 1))}; }}]});
  if (!r) return;
  const rank = {mild:0, medium:1, '':1, spicy:2}, picked = new Set();
  r.sds.forEach(sd => {
    const qs = S.bank.filter(q => !picked.has(q.id) && String(q.standards || '').split(',').map(x => x.trim()).includes(sd));
    qs.sort((a, b) => usedCount(a.id) - usedCount(b.id) || rank[a.level || ''] - rank[b.level || ''] || Math.random() - 0.5);
    qs.slice(0, r.n).forEach(q => picked.add(q.id));
  });
  if (!picked.size){ toast('No questions in the bank match those standards yet', 'error'); return; }
  const cfg = defaultConfig(S.bank);
  Object.assign(cfg, {title:'Reteach practice: ' + r.sds.join(', '), subtitle:S.ui.dclass || '', directions:'Practice on the skills we are reviewing. Show your work.', versions:r.v, seed:rollSeedWord(), selected:S.bank.filter(q => picked.has(q.id)).map(q => q.id), assign:{}, mods:[], target:'', avoidUsed:false,
    sections:[newSection({id:'s1', title:'', instructions:'', types:[], count:0})], includeUnmatched:true});
  cfg.ref.on = false;
  S.config = cfg; S.ui.libId = null; S.dirty = true; regen(); saveSoon(); setWs('gen'); toast(`Built a ${picked.size}-question reteach quiz. Save it to the library when it’s ready.`, 'success');
}
Object.assign(ACT, {
  'health-print':() => doPrint(healthHTML(), [], 'Question bank health'),
  'dtest-open':b => { S.ui.dtest = b.dataset.id; saveSoon(); renderData(); },
  'dtest-close':() => { S.ui.dtest = ''; saveSoon(); renderData(); },
});
Object.assign(ACT, {
  'data-view':b => { S.ui.dview = b.dataset.v; saveSoon(); renderData(); },
  'stu-open':b => { S.ui.dstu = b.dataset.id; saveSoon(); renderData(); $('#data-main').scrollIntoView({block:'start'}); },
  'stu-close':() => { S.ui.dstu = ''; saveSoon(); renderData(); },
  'rep-one':() => { const x = studentSummaries().find(s => s.sid === S.ui.dstu); if (x) doPrint(dataReportHTML(x), [], 'Student report - ' + (x.name || 'student')); },
  'rep-all':() => { const l = studentSummaries(); if (l.length) doPrint(l.map(x => dataReportHTML(x)).join(''), [], 'Student reports'); },
  'stu-csv':() => { const q = x => `"${String(x ?? '').replace(/"/g, '""')}"`; const rows = [['Student','Class','Tests','Average %','Latest %','Weakest standard'].map(q).join(',')];
    studentSummaries().forEach(x => rows.push([x.name, x.cls, x.tl.length, Math.round(x.avg * 100), x.latest ? Math.round(x.latest.f * 100) : '', x.stdL[0] ? x.stdL[0].sd : ''].map(q).join(',')));
    exportModal('Students', 'physgen-students.csv', rows.join('\r\n'), 'text/csv'); },
  'mastery-print':() => { const d = masteryData(); const cfg = Object.assign({}, S.config, {preview:Object.assign({}, S.config.preview, {orientation:d.stds.length > 6 ? 'landscape' : S.config.preview.orientation})});
    const keep = S.config; S.config = cfg;
    doPrint(paperOpen(cfg, 'report', null) + `<header class="xh xh-teacher"><div class="xh-row"><div><h1>Standards mastery report</h1><p class="xh-meta">${ownCourse(S.config.course) ? esc(ownCourse(S.config.course)) + ' · ' : ''}${S.ui.dyear ? 'School year ' + esc(S.ui.dyear) : 'All recorded tests'}${S.ui.dclass ? ' · ' + esc(S.ui.dclass) : ''} · ${fmtDate(new Date())}</p></div></div><div class="xh-sub">80%+ mastered · 60–79% developing · below 60% needs support</div></header>${masteryTable(d, true)}${stdKeyHTML(d.stds, true)}</div>`, []);
    S.config = keep; },
  reteach:() => reteachDialog(),
});
Object.assign(ACT, {
  'data-open':b => { S.ui.dq = b.dataset.id; saveSoon(); if (S.ui.ws !== 'data') setWs('data'); else { renderData(); $('#data-main').scrollIntoView({block:'start'}); } },
  'data-close':() => { S.ui.dq = ''; saveSoon(); renderData(); },
  'data-sort':b => { if (S.ui.dsort === b.dataset.k) S.ui.ddir = S.ui.ddir === 'desc' ? 'asc' : 'desc'; else { S.ui.dsort = b.dataset.k; S.ui.ddir = ['n','tests','last','full'].includes(b.dataset.k) ? 'desc' : 'asc'; } saveSoon(); renderData(); },
  'data-csv':() => { const {byQ} = collectResponses(), fy = S.ui.dyear || '', fc = S.ui.dclass || '';
    const q = x => `"${String(x ?? '').replace(/"/g, '""')}"`;
    const rows = [['Question','Topic','Type','Level','Standards','Responses','Average %','Fully right %','Verdict','Discrimination','School year filter','Class filter'].map(q).join(',')];
    S.bank.forEach(x => { const rs = (byQ[x.id] || []).filter(r => (!fy || r.year === fy) && (!fc || r.cls === fc)); if (!rs.length) return; const o = summarize(rs);
      rows.push([x.title, x.topic, TYPE_LABEL[x.type], LEVEL_LABEL[x.level] || '', x.standards, o.n, Math.round(o.avg * 100), Math.round(o.full * 100), (v => VERDICT[v.verdict][0])(quality(x.id)), (v => v.rpb != null ? v.rpb.toFixed(2) : '')(quality(x.id)), fy || 'All', fc || 'All'].map(q).join(',')); });
    exportModal('Question data', 'physgen-question-data.csv', rows.join('\r\n'), 'text/csv'); },
});

/* ---------- Resizable and hideable panels ---------- */
const PANE_DEF = {bank:320, gen:420, grade:344, lib:340, data:300};
const PANE_NAME = {bank:'question list', gen:'test setup', grade:'grading tools', lib:'test list', data:'data filters'};
const paneState = ws => { S.ui.panes = isObj(S.ui.panes) ? S.ui.panes : {}; return S.ui.panes[ws] = isObj(S.ui.panes[ws]) ? S.ui.panes[ws] : {}; };
const clampW = w => Math.round(Math.max(220, Math.min(w, Math.max(260, innerWidth * 0.55))));
function applyPanes(){
  Object.keys(PANE_DEF).forEach(ws => {
    const m = $('#ws-' + ws); if (!m) return; const st = paneState(ws), w = clampW(st.w || PANE_DEF[ws]);
    m.style.setProperty('--aside-w', w + 'px'); m.classList.toggle('aside-hidden', !!st.hide);
    const sp = $(':scope > .splitter', m); if (!sp) return;
    const gr = $('.split-grip', sp); gr.setAttribute('aria-valuenow', w); gr.setAttribute('aria-valuemin', 220); gr.setAttribute('aria-valuemax', clampW(9999)); gr.tabIndex = st.hide ? -1 : 0;
    const b = $('.split-btn', sp); b.textContent = st.hide ? '›' : '‹'; b.title = (st.hide ? 'Show the ' : 'Hide the ') + PANE_NAME[ws]; b.setAttribute('aria-label', b.title); b.setAttribute('aria-expanded', !st.hide);
  });
  const bs = $('.bank-split'), sm = paneState('sample'), f = Math.max(0.3, Math.min(0.78, sm.f || 0.535));
  if (bs){ bs.classList.toggle('sample-hidden', !!sm.hide); const g = $(':scope > .grid', bs); g.style.setProperty('--ed', f + 'fr'); g.style.setProperty('--sm', (1 - f) + 'fr');
    const sp = $('.split-sample', bs), b = sp && $('.split-btn', sp); if (b){ b.textContent = sm.hide ? '‹' : '›'; b.title = sm.hide ? 'Show the live sample' : 'Hide the live sample'; b.setAttribute('aria-label', b.title); b.setAttribute('aria-expanded', !sm.hide); const gr = $('.split-grip', sp); gr.setAttribute('aria-valuenow', Math.round(f * 100)); gr.setAttribute('aria-valuemin', 30); gr.setAttribute('aria-valuemax', 78); gr.tabIndex = sm.hide ? -1 : 0; } }
  if (typeof placeFieldbar === 'function') placeFieldbar();
}
const PANE_DRAG = {end:null};
function setupPanes(){
  Object.keys(PANE_DEF).forEach(ws => {
    const m = $('#ws-' + ws), aside = m && $(':scope > aside', m); if (!aside || $(':scope > .splitter', m)) return;
    aside.id = aside.id || `side-${ws}`;
    aside.insertAdjacentHTML('afterend', `<div class="splitter"><span class="split-grip" role="separator" aria-orientation="vertical" aria-controls="${aside.id}" aria-label="Resize the ${PANE_NAME[ws]} (drag or arrow keys). Click or press Enter to hide it." title="Drag to resize. Click to hide." tabindex="0"></span><button class="split-btn" type="button"></button></div>`);
  });
  const ss = $('.split-sample'); if (ss) ss.innerHTML = '<span class="split-grip" role="separator" aria-orientation="vertical" aria-label="Resize the editor and live sample (drag or arrow keys). Click or press Enter to hide the sample." title="Drag to resize. Click to hide." tabindex="0"></span><button class="split-btn" type="button"></button>';
  const save = () => { saveSoon(); };
  $$('.splitter').forEach(sp => {
    const isSample = sp.classList.contains('split-sample'), ws = isSample ? 'sample' : sp.parentElement.id.slice(3);
    $('.split-btn', sp).addEventListener('click', e => { e.stopPropagation(); const st = paneState(ws); st.hide = !st.hide; applyPanes(); save(); if (ws === 'gen') renderToolbar(); });
    $('.split-btn', sp).addEventListener('pointerdown', e => e.stopPropagation());
    sp.addEventListener('pointerdown', e => {
      const st = paneState(ws); if (e.button !== 0 || e.ctrlKey) return; e.preventDefault();
      if (PANE_DRAG.end) PANE_DRAG.end(); // a drag the browser never finished
      if (st.hide){ st.hide = false; applyPanes(); save(); if (ws === 'gen') renderToolbar(); return; }
      const x0 = e.clientX, t0 = Date.now(), f0 = st.f, w0 = st.w; let dragged = false, done = false;
      try { sp.setPointerCapture(e.pointerId); } catch (err) {}
      sp.classList.add('dragging'); document.body.classList.add('resizing');
      // A drag always ends: on release, when the browser drops the pointer (context menu, another window, an iframe), on Esc, on a click anywhere, or when a move arrives with no button held
      const end = (ev, cancel) => { if (done) return; done = true; PANE_DRAG.end = null;
        sp.removeEventListener('pointermove', move); sp.removeEventListener('pointerup', up); sp.removeEventListener('pointercancel', up); sp.removeEventListener('lostpointercapture', up);
        window.removeEventListener('pointermove', stray, true); window.removeEventListener('pointerup', up, true); window.removeEventListener('pointerdown', up, true); window.removeEventListener('blur', up); window.removeEventListener('contextmenu', up, true); document.removeEventListener('keydown', esc, true);
        try { if (sp.hasPointerCapture(e.pointerId)) sp.releasePointerCapture(e.pointerId); } catch (err) {}
        sp.classList.remove('dragging'); document.body.classList.remove('resizing');
        if (cancel){ st.f = f0; st.w = w0; applyPanes(); return; }
        if (!dragged && ev && ev.type === 'pointerup' && Date.now() - t0 < 600){ st.hide = true; applyPanes(); if (ws === 'gen') renderToolbar(); const b = $('.split-btn', sp); if (b) b.focus({preventScroll:true}); }
        save(); };
      const move = ev => {
        if (ev.pointerType === 'mouse' && !(ev.buttons & 1)) return end(ev);
        if (!dragged && Math.abs(ev.clientX - x0) < 4) return; dragged = true;
        if (isSample){ const g = sp.parentElement.getBoundingClientRect(); st.f = Math.max(0.3, Math.min(0.78, (ev.clientX - g.left) / g.width)); }
        else { const a = sp.previousElementSibling.getBoundingClientRect(); st.w = clampW(ev.clientX - a.left); }
        applyPanes(); };
      const up = ev => end(ev);
      const stray = ev => { if (ev.pointerType === 'mouse' && !(ev.buttons & 1)) end(ev); };
      const esc = ev => { if (ev.key !== 'Escape') return; ev.preventDefault(); ev.stopPropagation(); end(ev, dragged); };
      sp.addEventListener('pointermove', move); sp.addEventListener('pointerup', up); sp.addEventListener('pointercancel', up); sp.addEventListener('lostpointercapture', up);
      window.addEventListener('pointermove', stray, true); window.addEventListener('pointerup', up, true); window.addEventListener('pointerdown', up, true); window.addEventListener('blur', up); window.addEventListener('contextmenu', up, true); document.addEventListener('keydown', esc, true);
      PANE_DRAG.end = () => end(null);
    });
    $('.split-grip', sp).addEventListener('keydown', e => {
      const st = paneState(ws); if (st.hide) return; const step = e.shiftKey ? 80 : 20;
      if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); st.hide = true; applyPanes(); save(); if (ws === 'gen') renderToolbar(); const b = $('.split-btn', sp); if (b) b.focus(); return; }
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight' && e.key !== 'Home') return; e.preventDefault();
      if (isSample){ const cur = st.f || 0.535; st.f = e.key === 'Home' ? undefined : Math.max(0.3, Math.min(0.78, cur + (e.key === 'ArrowRight' ? 0.03 : -0.03))); }
      else { const cur = st.w || PANE_DEF[ws]; st.w = e.key === 'Home' ? undefined : clampW(cur + (e.key === 'ArrowRight' ? step : -step)); }
      applyPanes(); save();
    });
  });
  window.addEventListener('resize', () => { if (!behindBoard()) applyPanes(); });
  applyPanes();
}
Object.assign(ACT, {'panes-reset':() => { S.ui.panes = {}; applyPanes(); saveSoon(); toast('Panels reset to their normal sizes', 'success'); }});
/* ---------- boot ---------- */
function init(){
  bigWrap(); tabsInit();
  let bank = load(LS.bank, null);
  const firstRun = !Array.isArray(bank);
  if (!Array.isArray(bank)) bank = sampleBank();
  if (!bank.length) bank = [newQuestion()];
  S.bank = bank.map(normalizeQuestion);
  S.history = Array.isArray(load(LS.history, [])) ? load(LS.history, []) : [];
  S.grades = isObj(load(LS.grades, {})) ? load(LS.grades, {}) : {};
  S.headers = Array.isArray(load(LS.headers, [])) ? load(LS.headers, []) : [];
  S.house = isObj(load(LS.house, null)) ? load(LS.house, null) : null;
  S.rosters = Array.isArray(load(LS.rosters, [])) ? load(LS.rosters, []) : [];
  S.meta = isObj(load(LS.meta, {})) ? load(LS.meta, {}) : {};
  topicSetsGet = () => { if (!isObj(S.meta.topicSets)) S.meta.topicSets = {}; return S.meta.topicSets; };
  coursesApply(S.meta);
  S.adj = isObj(load(LS.adj, {})) ? load(LS.adj, {}) : {};
  S.curves = isObj(load(LS.curves, {})) ? load(LS.curves, {}) : {};
  S.diagrams = Array.isArray(load(LS.diagrams, [])) ? load(LS.diagrams, []) : []; drawSync();
  S.games = Array.isArray(load(LS.games, [])) ? load(LS.games, []) : [];
  heatApply(); heatAutoSync();
  if (!S.meta.device) S.meta.device = uid();
  if (!S.meta.firstUse) S.meta.firstUse = new Date().toISOString();
  if (firstRun && !S.meta.startChosen) setTimeout(welcomeDialog, 300);
  const raw = migrateCfg(load(LS.config, {}) || {});
  // Tests saved before g was a setting keep the g each question was written with, so they reprint and grade exactly as given
  if (!S.meta.gAsis){ S.history.forEach(e => { if (e && e.config && e.config.g == null) e.config.g = 'asis'; });
    if (raw.g == null && Object.keys(raw).length){ const ui0 = load(LS.ui, {}) || {}; if (ui0.libId && S.history.some(e => e.id === ui0.libId)) raw.g = 'asis'; }
    S.meta.gAsis = 1; if (S.history.length || raw.g) saveSoon(); }
  // Tests saved before scaled points were rounded keep their exact part and step points, so saved grades score the same
  if (!S.meta.ptsAsis){ S.history.forEach(e => { if (e && e.config && e.config.ptsR == null) e.config.ptsR = 0; });
    if (raw.ptsR == null && Object.keys(raw).length){ const ui0 = load(LS.ui, {}) || {}, sd = String(raw.seed || '');
      if ((ui0.libId && S.history.some(e => e.id === ui0.libId)) || Object.keys(S.grades).some(k => k.startsWith(sd + '|') && ((S.grades[k] || {}).students || []).length)) raw.ptsR = 0; }
    S.meta.ptsAsis = 1; if (S.history.length || raw.ptsR === 0) saveSoon(); }
  S.config = deepMerge(defaultConfig(S.bank, Object.keys(raw).length > 0), raw);
  S.config.boxes = (S.config.boxes || []).map(normBox);
  const pr = load(LS.presets, null);
  S.presets = Array.isArray(pr) ? pr : starterPresets(S.bank);
  S.ui = Object.assign({ws:'home', selId:S.bank[0] && S.bank[0].id, search:'', ftype:'', ftopic:'', tab:'setup', ver:'A', view:'exam', roll:1, sampleView:'student', printScope:'exams+keys', refOpen:''}, load(LS.ui, {}));
  if (S.ui.gradeOpts) Object.assign(GRADE_OPTS, S.ui.gradeOpts);
  if (typeof S.ui.ver === 'number') S.ui.ver = LETTERS[S.ui.ver] || 'A';
  if (!S.bank.some(q => q.id === S.ui.selId)) S.ui.selId = S.bank[0] && S.bank[0].id;
  const tbAdded = syncTextbook(), libUp = firstRun ? 0 : libRefresh();
  courseTagFill(); const partFix = emptyPartFix();
  renderSymbar(); regen();
  { const h = navParse(); if (h){ S.ui.ws = h.ws; if (h.ws === 'draw') S.ui.drawId = h.id && (S.diagrams || []).some(d => d.id === h.id) ? h.id : ''; } }
  if (S.ui.ws !== 'draw') S.ui.drawId = '';
  NAV.replace = true; setWs(NAV_WS.includes(S.ui.ws) ? S.ui.ws : 'bank'); NAV.replace = false;
  if (!S.meta.steels){ const n = migrateSteels(); S.meta.steels = 1; saveSoon(); if (n) setTimeout(() => toast(`Switched ${n} NGSS standard tag${n === 1 ? '' : 's'} to the matching PA STEELS codes (for example HS-PS2-1 → 3.2.9-12.I)`, 'success'), 600); }
  UNDO.last = undoSnap(); renderUndo();
  setupPanes();
  applySimple(); if (!(firstRun && !S.meta.startChosen)) tourNudge(); wnBoot(firstRun);
  renderStorageMeter(); syncLoadHandle();
  checkBackupBanner();
  saveMark(savedText(), 'ok');
  if (DB.moved) setTimeout(() => toast('EZA Physics moved your data into the browser’s larger database. The old 5 MB limit no longer applies.', 'success'), 800);
  setTimeout(() => snapTake(), 2500);
  bankWarmSoon(); pvFontsWarm();
  if (S.meta.ai){ delete S.meta.ai; saveSoon(); } // AI features were removed (district policy): forget any saved AI key
  const upMsg = libUp ? `${libUp} EZA Physics question${libUp === 1 ? '' : 's'} in your bank with worked solutions and fixes. Questions you edited keep your changes.` : '';
  if (partFix) setTimeout(() => toast(`Fixed ${partFix} EZA Physics question${partFix === 1 ? '' : 's'} in your bank that had a part with no answer formula.`, 'success'), 1800);
  if (tbAdded && !firstRun) setTimeout(() => toast(`Added ${tbAdded} checked questions to your bank. Find them by unit in the Question bank.${upMsg ? ' Also updated ' + upMsg : ''}`, 'success'), 1200);
  else if (libUp) setTimeout(() => toast('Updated ' + upMsg, 'success'), 1200);
}
/* Put every PhysGen library question into the bank once. Ones the teacher deletes are remembered and not added back. */
function syncTextbook(){
  if (typeof textbookQuestions !== 'function') return 0;
  S.bank.forEach(q => { if (q.id === 's-match-units' && q.topic === 'Units') q.topic = 'Measurement & Units'; });
  const seen = new Set(S.meta.tbSeen || []), have = new Set(S.bank.map(q => q.id)); let n = 0;
  const tq = textbookQuestions(); // built once: it is the slow part of opening the app
  tq.forEach(raw => { if (seen.has(raw.id)) return; seen.add(raw.id); if (have.has(raw.id)) return; const c = Object.assign({}, raw); delete c.tbKey; const q = normalizeQuestion(clone(c)); q.draft = false; S.bank.push(q); n++; });
  // pictures added to library questions later: give them to unedited copies once
  const imgSeen = new Set(S.meta.tbImg || []);
  tq.forEach(raw => { if (!raw.image || imgSeen.has(raw.id)) return; imgSeen.add(raw.id); const q = S.bank.find(x => x.id === raw.id); if (q && (!q.image || q.image.mode === 'none' || !q.image.mode)){ q.image = clone(raw.image); n++; } });
  S.meta.tbImg = [...imgSeen];
  S.meta.tbSeen = [...seen]; if (n){ S.dirty = true; saveSoon(); }
  return n;
}
/* Bring PhysGen's own questions in the bank up to date (worked solutions, fixed keys and explanations). A copy that is exactly
   what an earlier EZA Physics shipped (LIB_PREV holds those versions, by id) becomes the current one, keeping the teacher's own
   settings (points, levels, standards, favorites, use counts). A copy the teacher edited keeps every edit and only gains the
   worked steps, which show only on versions where they reproduce that copy's own answer key. Runs once per library update. */
const libHash = s => { let h1 = 0xdeadbeef, h2 = 0x41c6ce57; for (let i = 0; i < s.length; i++){ const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909); h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36); };
function libRefresh(force){
  if (typeof LIB_PREV === 'undefined' || typeof pracCatalog !== 'function' || (!force && S.meta.libVer === LIB_VER)) return 0;
  const cat = pracCatalog(); let n = 0, m = 0;
  S.bank.forEach((q, i) => {
    const raw = q && cat.get(String(q.id)); if (!raw) return;
    let sig; try { sig = pracSig(q); if (sig === pracSig(raw)) return; } catch { return; }
    if (String(LIB_PREV[q.id] || '').split(' ').includes(libHash(sig))){
      const fresh = normalizeQuestion(clone(raw)); delete fresh.tbKey;
      PRAC_SKIP.forEach(k => { if (hasOwn(q, k)) fresh[k] = clone(q[k]); else delete fresh[k]; });
      if (Array.isArray(fresh.parts) && Array.isArray(q.parts) && fresh.parts.length === q.parts.length) fresh.parts.forEach((p, j) => ['points', 'space'].forEach(k => { if (q.parts[j] && hasOwn(q.parts[j], k)) p[k] = q.parts[j][k]; }));
      S.bank[i] = fresh; n++; return;
    }
    let got = 0;
    if (Array.isArray(q.parts) && Array.isArray(raw.parts)) raw.parts.forEach(rp => { const p = rp && rp.sol && q.parts.find(x => x && x.label === rp.label); if (p && !p.sol){ p.sol = rp.sol; got = 1; } });
    if (got && Array.isArray(q.vars) && Array.isArray(raw.vars)) raw.vars.forEach(rv => { const v = rv && rv.sym && q.vars.find(x => x && x.name === rv.name); if (v && !v.sym) v.sym = rv.sym; });
    m += got;
  });
  const was = S.meta.libVer; S.meta.libVer = LIB_VER;
  if (n + m){ S.dirty = true; saveSoon(); } else if (was !== LIB_VER) saveSoon();
  return n + m;
}
/* A calculation part with no answer formula shows as "Empty expression" on the test. When a bank copy of a PhysGen question has
   such a part and is otherwise exactly the built-in question (or an earlier built-in version of it), give the part the
   built-in formula back. Only empty parts change, and only on copies the teacher hasn't edited. Runs on every start (cheap: nothing to do
   unless a question has an empty part). */
function emptyPartFix(){
  if (typeof pracCatalog !== 'function' || typeof pracSig !== 'function') return 0;
  const empty = p => !!p && typeof p === 'object' && !p.kind && !String(p.expr ?? '').trim();
  const sick = S.bank.filter(q => q && q.type === 'numerical' && Array.isArray(q.parts) && q.parts.some(empty)); if (!sick.length) return 0;
  const cat = pracCatalog(); let n = 0;
  sick.forEach(q => {
    const raw = cat.get(String(q.id)); if (!raw || !Array.isArray(raw.parts) || raw.parts.length !== q.parts.length) return;
    const fixed = clone(q); let any = false;
    fixed.parts.forEach((p, j) => { const rp = raw.parts[j]; if (empty(p) && rp && !rp.kind && String(rp.expr || '').trim() && String(rp.label || '') === String(p.label || '')){ p.expr = rp.expr; any = true; } });
    if (!any) return;
    let same = false; try { const sig = pracSig(fixed); same = sig === pracSig(raw) || (typeof LIB_PREV !== 'undefined' && String(LIB_PREV[q.id] || '').split(' ').includes(libHash(sig))); } catch {}
    if (!same) return;
    q.parts.forEach((p, j) => { if (empty(p)) p.expr = fixed.parts[j].expr; }); n++;
  });
  if (n){ S.dirty = true; saveSoon(); }
  return n;
}
/* Course tags added to PhysGen's own questions later (COURSE_TAGS in textbank.js, listed by courseTagIds): give them once to bank copies the teacher
   hasn't rewritten and hasn't limited to classes already. Each id is handled once, so a teacher who turns a level back on keeps it. */
function courseTagFill(){
  if (typeof courseTagIds !== 'function' || typeof pracCatalog !== 'function') return 0;
  const seen = new Set(S.meta.tbLvl || []), cat = pracCatalog(); let n = 0;
  courseTagIds().forEach(id => { if (seen.has(id)) return; seen.add(id); const q = S.bank.find(x => x.id === id), raw = cat.get(id);
    if (!q || !raw || !Array.isArray(raw.courseLevels) || !raw.courseLevels.length || (Array.isArray(q.courseLevels) && q.courseLevels.length)) return;
    let same = pracUnchanged(q); if (!same) try { same = typeof LIB_PREV !== 'undefined' && String(LIB_PREV[id] || '').split(' ').includes(libHash(pracSig(q))); } catch {}
    if (same){ q.courseLevels = raw.courseLevels.slice(); n++; } });
  const was = (S.meta.tbLvl || []).length; S.meta.tbLvl = [...seen];
  if (n){ S.dirty = true; saveSoon(); } else if (seen.size !== was) saveSoon();
  return n;
}
// "All / none" buttons and Enter-to-run boxes, wired here rather than with onclick="" attributes: the page's
// Content-Security-Policy (build.py) blocks every inline handler, so HTML slipped into a link or file can't run code.
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-allnone]'); if (!b) return;
  const box = b.closest('fieldset') || b.parentElement, cs = box ? [...box.querySelectorAll(b.dataset.allnone)] : [], on = cs.some(c => !c.checked);
  cs.forEach(c => { c.checked = on; if (b.dataset.allnoneEv) c.dispatchEvent(new Event('change', {bubbles:true})); });
});
document.addEventListener('keydown', e => {
  const t = e.target; if (e.key !== 'Enter' || !t || !t.dataset || !t.dataset.enterAct) return;
  const f = ACT[t.dataset.enterAct]; if (typeof f === 'function'){ e.preventDefault(); f(); }
});
storageInit().then(init);
}
