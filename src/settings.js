/* ---------- Settings: one page, laid out like the iPhone and iPad Settings app ----------
   A list of categories on the left (with a search box), and the chosen category's page on the right.
   Simple choices (appearance, notifications, preview edits, house style) change right on the page.
   Bigger tools (courses, rosters, backup, sign-in...) open their own dialog on top, and the page
   redraws when the dialog closes so the values beside each row stay current.
   On a phone-sized screen it works like the iPhone: the list first, then the page with a Back button. */
const ST = {page:'account', q:'', narrowOpen:false, flash:''};
const ST_IC = {
  account:['#0a84ff', '<path d="M7 18.5h10.5a4 4 0 00.6-7.95A6 6 0 006.4 9.1 4.7 4.7 0 007 18.5z"/>'],
  classes:['#30b04f', '<path d="M2.5 9L12 4.5 21.5 9 12 13.5z"/><path d="M6.5 11v4.5c0 1.4 2.5 2.8 5.5 2.8s5.5-1.4 5.5-2.8V11"/>'],
  house:['#00a6a6', '<path d="M4 20c2.5 0 4-1.3 4-3.5a2.5 2.5 0 00-5 0c0 1.5-.5 2.5-1 3.5z"/><path d="M8.5 14.5L20 3l1 1L9.5 15.5"/>'],
  tests:['#ff9500', '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/>'],
  bank:['#af52de', '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 9h8M8 13h8M8 17h5"/>'],
  symbols:['#ff2d55', '<path d="M5 4.5h9M5 4.5v14M5 11.5h6.5"/><path d="M14.5 14.5h5M17 14.5v5.5"/>'],
  look:['#5856d6', '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>'],
  notif:['#ff3b30', '<path d="M6 16V11a6 6 0 0112 0v5l2 2H4z"/><path d="M10 20a2 2 0 004 0"/>'],
  share:['#32ade6', '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.2 10.9l7.6-3.8M8.2 13.1l7.6 3.8"/>'],
  backup:['#8e8e93', '<path d="M4 7c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3z"/><path d="M4 7v10c0 1.7 3.6 3 8 3s8-1.3 8-3V7M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>'],
  storage:['#5ac8fa', '<path d="M12 3a9 9 0 109 9h-9z"/><path d="M15 3.5A9 9 0 0120.5 9H15z"/>'],
  help:['#34c759', '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 114 2c-.9.6-1.5 1.1-1.5 2.2M12 17h.01"/>']
};
const stIcon = k => { const [c, p] = ST_IC[k] || ST_IC.help; return `<span class="st-ic" style="background:${c}" aria-hidden="true"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg></span>`; };
const stChev = '<svg class="st-chev" width="8" height="13" viewBox="0 0 8 13" aria-hidden="true"><path d="M1.5 1.5L6.5 6.5l-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const stAct = (k, b) => typeof ACT[k] === 'function' ? ACT[k](b || {dataset:{}}) : undefined;

/* What each row shows on the right of it: a short current value */
function stVal(k){
  try {
    if (k === 'cloud') return CS.on ? (CS.err ? 'Not syncing' : 'On') : 'Off';
    if (k === 'courses'){ const m = myCourses(); return m.length ? m.map(c => COURSES[c].short).join(', ') : 'Not set'; }
    if (k === 'classdays') return typeof plMeetSummary === 'function' ? plMeetSummary() : '';
    if (k === 'rosters'){ const n = (S.rosters || []).length; return n ? `${n} class${n === 1 ? '' : 'es'}` : 'None yet'; }
    if (k === 'theme') return window.__theme ? THEME_L[window.__theme()] : '';
    if (k === 'simple') return S.ui.simple ? 'On' : 'Off';
    if (k === 'house') return S.house ? 'Saved' : 'Standard';
    if (k === 'pv') return {test:'Just this test', master:'Master question'}[S.meta.pvSaveTo] || 'Ask each time';
    if (k === 'storage'){ const u = storageUsage(); return `${fmtKB(u.used)} used`; }
    if (k === 'backup'){ if (csOn()) return 'Synced'; const l = S.meta.lastBackup; return l ? 'Last ' + fmtDate(l) : 'Never'; }
    if (k === 'notif'){ const q = S.meta.quiet || {}, off = ['backup', 'storage', 'tour', 'toasts'].filter(x => q[x]).length; return off ? `${off} off` : 'All on'; }
    if (k === 'samples'){ const n = sampleInfo().untouched.length; return n ? `${n} unedited` : 'None left'; }
  } catch {}
  return '';
}

/* The pages. Each row: [id, label, help, kind, run, search words]. kind: 'open' (opens a tool), 'inline' (drawn by stInline), 'danger' */
function stPages(){
  return [
    {k:'account', name:'Sign-in and sync', sub:'Your sign-in code, syncing between computers, colleagues', groups:[
      ['', [['cloud', 'Sign-in and sync', 'Keep your work the same on your laptop and the smartboard', 'open', () => CS.on || CS.grace ? csAccountDialog() : toast('Sign-in isn’t on for this copy of EZA Physics'), 'account sign in code sync cloud smartboard sign out']]],
      ['Colleagues', [['invite', 'Invite a colleague', 'Make a sign-in code for another teacher', 'open', () => stAct('invite'), 'colleague invite teacher code'],
        ['team', 'Team space', 'Tests your physics team shares', 'open', () => stAct('team'), 'team department shared']]]]},
    {k:'classes', name:'Courses and classes', sub:'Courses you teach, periods, rosters, student site', groups:[
      ['', [['courses', 'Courses I teach', 'Your courses, the units each covers, and which periods take it', 'open', () => stAct('courses'), 'courses periods honors regular ap units levels'],
        ['classdays', 'Class days and length', 'Which weekdays each course meets and how long a class runs, for lesson plans', 'open', () => stAct('pl-meet'), 'class days week schedule meets minutes period length duration block lesson plans']]],
      ['Class levels', [['levels', 'What each level gets', 'Hints, work boxes, choices, word banks, extra space, the reference sheet and which version of each problem. Applies to the open test and every new one.', 'inline', null, 'class levels regular honors ap hints work boxes step by step scaffold choices distractors word bank extra space reference sheet version mild medium spicy compare']]],
      ['Students', [['rosters', 'Classes and rosters', 'Student names for grading and bubble sheets', 'open', () => stAct('rosters'), 'roster students names classes sis'],
        ['seating', 'Seating charts', 'Room layout, rules and past charts for each class', 'open', () => seatOpen(), 'seating chart seats desks tables partners room'],
        ['syllabus', 'Syllabus', 'A printed syllabus for each course, from your plans and your own writing', 'open', () => stAct('sy-open'), 'syllabus course outline policies grading print first day'],
        ['student-site', 'Student site', 'One class link per course: open topics, help, test windows', 'open', () => stAct('student-site'), 'student site class link classroom']]],
      ['New school year', [['newyear', 'New school year checklist', 'Calendar, classes, plans and the student site, step by step', 'open', () => stAct('ny-open'), 'new school year checklist rollover august summer start setup next year']]],
      ['Equation sheets', [['refsheet', 'Reference sheet for each course', 'The equations each course gets on tests and practice', 'open', () => courseRefDialog(), 'reference equation formula sheet']]]]},
    {k:'house', name:'House style', sub:'Your usual look for tests: fonts, header and logo, work space, margins and footer. New and reset tests start with it.', groups:HS_GROUPS.map(([h, rows]) => [h, rows.map(r => ['hs-' + r[0], r[1], r[2] || '', 'inline', null, 'house style ' + (r[4] || '') + ' ' + r[1].toLowerCase()])])},
    {k:'tests', name:'Tests and printing', sub:'Edits on the preview', groups:[
      ['Test preview', [['pv', 'When you edit a question on the preview', 'Change just the test, or the master question in your bank', 'inline', null, 'preview edit master question save']]]]},
    {k:'symbols', name:'Symbols', sub:'How variables look in solutions, answer keys, diagrams and student pages', groups:[
      ['', [['sym-intro', 'Your symbols', 'Type a symbol in LaTeX (v_i, F_f, \\Sigma F) or tap a common one. Leave a box empty to keep the standard one. Students’ pages from your links use them too.', 'inline', null, 'symbols variables notation latex subscript']]],
      ...[...new Set(SYM_Q.map(q => q.g))].map(g => ['', [['sym-g-' + g, g, '', 'inline', null, 'symbol ' + g.toLowerCase() + ' ' + SYM_Q.filter(q => q.g === g).map(q => q.name.toLowerCase() + ' ' + q.ch.join(' ')).join(' ')]]]),
      ['', [['sym-other', 'Any other symbol', 'Type a symbol the way EZA Physics shows it, then how you want it. Every symbol that looks like it changes.', 'inline', null, 'symbol other replace custom rename latex']]],
      ['How it looks', [['sym-pv', 'In worked solutions', '', 'inline', null, 'symbols preview example']]]]},
    {k:'bank', name:'Question bank', sub:'Topics, duplicates and sample questions', groups:[
      ['', [['topics', 'Topics in each unit', 'Add, rename, reorder, merge or delete topics', 'open', () => stAct('topics-manage'), 'topics unit tags rename merge'],
        ['dups', 'Find duplicate questions', 'Questions that look the same', 'open', () => stAct('find-dups'), 'duplicates same']]],
      ['Sample questions', [['samples', 'Remove sample questions', 'Keeps any you edited. Saved tests keep their own copies.', 'open', () => stAct('remove-samples'), 'sample starter remove delete'],
        ['reset', 'Start over with the sample bank', 'Replaces your bank with the samples. Back up first.', 'danger', () => stAct('reset-bank'), 'reset start over sample bank']]]]},
    {k:'look', name:'Appearance', sub:'Light or dark, simple mode, panel sizes', groups:[
      ['', [['theme', 'Appearance', '', 'inline', null, 'theme dark light mode appearance colors']]],
      ['', [['simple', 'Simple mode', 'Hide advanced options until you need them', 'inline', null, 'simple advanced options hide']]],
      ['', [['panes', 'Reset panel sizes', 'Put every sidebar back to its normal width', 'open', () => stAct('panes-reset'), 'panel sidebar width reset layout']]]]},
    {k:'notif', name:'Notifications', sub:'Reminders, warnings and pop-ups', groups:[
      ['Show these', [['nq-backup', 'Backup reminders', 'A bar at the top when you haven’t backed up in two weeks', 'inline', null, 'backup reminder banner'],
        ['nq-storage', 'Storage warnings', 'A bar when browser storage passes 75%. You’re still warned at 95%.', 'inline', null, 'storage warning full'],
        ['nq-tour', 'Tour suggestion', 'The “New here?” bar that offers the tour', 'inline', null, 'tour new here bar'],
        ['nq-toasts', 'Confirmation pop-ups', 'Short messages in the corner like “Saved”', 'inline', null, 'toast popup saved message']]]]},
    {k:'share', name:'Sharing and importing', sub:'Colleagues, files, Google Drive', groups:[
      ['Colleagues', [['share', 'Share with a colleague', 'Send a test or questions as a link or file', 'open', () => stAct('share'), 'share colleague send link'],
        ['share-open', 'Open a link a colleague shared', 'Paste the link to see what’s in it first', 'open', () => stAct('share-open'), 'open shared link colleague']]],
      ['Importing', [['hub', 'Share or import questions', 'Export your bank or load a file', 'open', () => hubDialog(), 'import export json file pack'],
        ['doc-import', 'Import from slides, docs or tests', 'Google Drive, Word, PowerPoint, PDF or pasted text', 'open', () => stAct('doc-import'), 'import slides docs word pdf powerpoint']]],
      ['Connections', [['drive', 'Google Drive', `${typeof gdStatus === 'function' ? gdStatus() + '. ' : ''}Lesson plan files, backups and importing`, 'open', () => stAct('drive-setup'), 'google drive connect account backup files lesson plan']]]]},
    {k:'backup', name:'Backup and storage', sub:'Backups, restore and browser space', groups:[
      ['', [['backup', 'Backup and restore', 'Save a copy of everything, or bring one back', 'open', () => backupDialog(), 'backup restore save copy file']]],
      ['Browser storage', [['storage', 'Browser storage', '', 'inline', null, 'storage space full meter browser']]]]},
    {k:'help', name:'Help', sub:'Tour and keyboard shortcuts', groups:[
      ['', [['tour', 'Take the tour', 'A short walk through the real screens, one chapter at a time', 'open', () => tourDialog(0), 'tour guide new'],
        ['keys', 'Keyboard shortcuts', 'Ctrl+K to search, Ctrl+B for a board problem and more', 'open', () => shortcutsDialog(), 'keyboard shortcuts keys hotkeys']]]]}
  ];
}
const stRows = () => stPages().flatMap(p => p.groups.flatMap(([, rows]) => rows.map(r => ({p, r}))));

/* Inline controls */
function stInline(id){
  const q = S.meta.quiet || {};
  if (id === 'theme'){ const cur = window.__theme ? window.__theme() : 'auto';
    return `<div class="st-seg" role="radiogroup" aria-label="Appearance">${[['light', 'Light'], ['dark', 'Dark'], ['auto', 'Match my computer']].map(([v, l]) => `<button role="radio" data-st-theme="${v}" aria-checked="${cur === v}">${l}</button>`).join('')}</div>`; }
  if (id === 'simple') return stSwitch('simple', !!S.ui.simple, 'Simple mode');
  if (id.startsWith('nq-')){ const k = id.slice(3); return stSwitch(id, !q[k], k); }
  if (id === 'pv'){ const cur = S.meta.pvSaveTo || 'ask';
    return `<div class="st-seg" role="radiogroup" aria-label="When you edit a question on the preview">${[['ask', 'Ask me'], ['test', 'Just this test'], ['master', 'Master question']].map(([v, l]) => `<button role="radio" data-st-pv="${v}" aria-checked="${cur === v}">${l}</button>`).join('')}</div>`; }
  if (id.startsWith('hs-')) return hsCtl(id.slice(3));
  if (id === 'levels') return `<div class="st-lvl">${levelTableHTML()}<div class="st-btns"><button class="btn sm" data-act="lvc-doc">Compare levels</button></div></div>`;
  if (id === 'sym-intro') return SYM_STY ? '<div class="st-btns"><button class="btn sm" data-st-symreset="1">Go back to the standard symbols</button></div>' : '';
  if (id.startsWith('sym-g-')){ const g = id.slice(6), cur = (SYM_STY || {}).q || {};
    return `<div class="st-symgrid">${SYM_Q.filter(q => q.g === g).map(q => { const v = cur[q.k] || '';
      return `<div class="st-symq"><div class="st-symq-l"><b>${esc(q.name)}</b><span class="st-symq-now" data-st-symnow="${q.k}">${texLatex(v || q.def)}</span></div>
        <input class="inp mono st-symin" data-st-symq="${q.k}" value="${esc(v)}" placeholder="${esc(q.def)}" maxlength="60" spellcheck="false" autocomplete="off" aria-label="${esc(q.name)} in LaTeX">
        <span class="st-symch">${q.ch.map(c => `<button class="st-chip${v === c ? ' on' : ''}" data-st-symset="${q.k}" data-v="${esc(c)}" aria-label="${esc(q.name)}: ${esc(c)}" aria-pressed="${v === c}">${texLatex(c)}</button>`).join('')}</span></div>`; }).join('')}</div>`; }
  if (id === 'sym-other'){ const r = (SYM_STY || {}).r || [], row = (x, i) => `<div class="st-symr"><input class="inp mono" data-st-symr="${i}" data-p="0" value="${esc(x[0])}" placeholder="v_0" maxlength="60" spellcheck="false" aria-label="Symbol EZA Physics shows"><span aria-hidden="true">→</span><input class="inp mono" data-st-symr="${i}" data-p="1" value="${esc(x[1])}" placeholder="u" maxlength="60" spellcheck="false" aria-label="Your symbol">${x[0] ? `<span class="st-symr-pv">${texLatex(x[0])} → ${texLatex(x[1])}</span><button class="btn sm" data-st-symrdel="${i}">Remove</button>` : ''}</div>`;
    return `<div class="st-symrs">${r.map(row).join('')}${row(['', ''], 'new')}</div>`; }
  if (id === 'sym-pv'){ const T = (k, n) => `§${k}||${n}`, A = {v0:T('v0', 'v0'), vf:T('vf', 'v_f'), dx:T('dx', 'dx'), F_net:T('net', 'F_net'), f_k:T('fk', 'f_k'), F_N:T('norm', 'F_N'), F_g:T('grav', 'F_g'), F_T:T('tens', 'F_T'), KE:T('KE', 'KE'), PE_g:T('PEg', 'PE_g')};
    return `<div class="st-sympv">${['vf = v0 + a*t', 'dx = v0*t + 1/2*a*t^2', 'F_net = F_A - f_k', 'f_k = mu_k*F_N', 'F_T - F_g = m*a', 'KE + PE_g = 1/2*m*v^2 + m*g*h'].map(x => `<div>${solMath(x, A)}</div>`).join('')}</div>`; }
  if (id === 'storage'){ const u = storageUsage(), pct = Math.min(100, Math.round(u.pct * 100));
    return `<div class="st-store"><span class="st-bar${u.pct >= 0.9 ? ' hi' : u.pct >= 0.75 ? ' mid' : ''}" aria-hidden="true"><span style="width:${Math.max(2, pct)}%"></span></span><span class="help">${fmtKB(u.used)} used of ${limitText()}${pct >= 1 ? ` (${pct}%)` : ''}</span><button class="btn sm" data-st-open="storage">See what’s using it</button></div>`; }
  return '';
}
const stSwitch = (id, on, label) => `<button class="st-sw" role="switch" aria-checked="${on}" data-st-sw="${id}" aria-label="${esc(label)}"><span></span></button>`;

function stRowHTML(r, withPage){
  const [id, label, help, kind] = r, val = stVal(id === 'drive' ? '' : id), inl = kind === 'inline';
  const right = inl && (/^(simple|nq-)/.test(id) || hsRight(id)) ? stInline(id) : '';
  const body = `<span class="st-rt"><b>${esc(label)}</b>${withPage ? `<small>${esc(withPage)}</small>` : help ? `<small>${esc(help)}</small>` : ''}</span>`;
  if (kind === 'inline' && !withPage){
    const below = right ? '' : stInline(id);
    return `<div class="st-row st-inl${below ? ' st-stack' : ''}" data-st-row="${id}">${body}${right ? `<span class="st-v">${right}</span>` : ''}${below ? `<div class="st-below">${below}</div>` : ''}</div>`;
  }
  return `<button class="st-row${kind === 'danger' ? ' st-danger' : ''}" data-st-go="${id}">${body}<span class="st-v">${val ? `<span class="st-val">${esc(val)}</span>` : ''}${stChev}</span></button>`;
}

function stSideHTML(){
  const pages = stPages();
  const q = ST.q.trim().toLowerCase(), toks = q.split(/\s+/).filter(Boolean);
  if (toks.length){
    const hits = stRows().filter(({p, r}) => { const h = [r[1], r[2], r[5], p.name].join(' ').toLowerCase(); return toks.every(t => h.includes(t)); });
    const pg = pages.filter(p => toks.every(t => (p.name + ' ' + p.sub).toLowerCase().includes(t)) && !hits.some(h => h.p.k === p.k));
    if (!hits.length && !pg.length) return `<p class="st-none">No settings match “${esc(ST.q)}”.</p>`;
    return `<div class="st-grp">${pg.map(p => `<button class="st-cat" data-st-page="${p.k}">${stIcon(p.k)}<span class="st-rt"><b>${esc(p.name)}</b></span>${stChev}</button>`).join('')}${hits.map(({p, r}) => `<button class="st-cat" data-st-page="${p.k}" data-st-hl="${r[0]}">${stIcon(p.k)}<span class="st-rt"><b>${esc(r[1])}</b><small>${esc(r[1] === p.name ? r[2] || 'Settings' : p.name)}</small></span>${stChev}</button>`).join('')}</div>`;
  }
  const grp = ks => `<div class="st-grp">${ks.map(k => { const p = pages.find(x => x.k === k); return `<button class="st-cat" data-st-page="${k}" aria-current="${ST.page === k ? 'page' : 'false'}">${stIcon(k)}<span class="st-rt"><b>${esc(p.name)}</b></span>${k === 'account' ? `<span class="st-val">${esc(stVal('cloud'))}</span>` : ''}${k === 'backup' && backupState() === 'warn' ? '<span class="st-dot" title="Time to back up"></span>' : ''}${stChev}</button>`; }).join('')}</div>`;
  return grp(['account']) + grp(['classes', 'tests', 'house', 'symbols', 'bank']) + grp(['look', 'notif']) + grp(['share', 'backup']) + grp(['help']);
}
function stPageHTML(){
  const p = stPages().find(x => x.k === ST.page) || stPages()[0];
  return `<div class="st-ph">${stIcon(p.k)}<div><h2 id="st-ph">${esc(p.name)}</h2><p class="help m-0">${esc(p.sub)}</p></div></div>` +
    p.groups.map(([h, rows]) => `${h ? `<h3 class="st-gh">${esc(h)}</h3>` : '<div class="st-gap"></div>'}<div class="st-grp">${rows.map(r => stRowHTML(r)).join('')}</div>`).join('');
}

function stRender(){
  const root = $('#settings-root'); if (!root) return;
  const side = $('.st-list', root), main = $('.st-page', root);
  if (side) side.innerHTML = stSideHTML();
  if (main) main.innerHTML = stPageHTML();
  root.classList.toggle('st-open', ST.narrowOpen);
  const bk = $('.st-back', root); if (bk) bk.hidden = !ST.narrowOpen;
  if (ST.flash){ const el = $(`[data-st-row="${ST.flash}"],[data-st-go="${ST.flash}"]`, main); ST.flash = ''; if (el){ el.classList.add('st-flash'); el.scrollIntoView({block:'center'}); setTimeout(() => el.classList.remove('st-flash'), 1600); } }
}
function stShowPage(k, hl){ ST.page = k; ST.narrowOpen = true; ST.flash = hl || ''; stRender(); const m = $('#settings-root .st-page'); if (m && !hl) m.scrollTop = 0; const h = $('#st-ph'); if (h && matchMedia('(max-width:760px)').matches){ h.tabIndex = -1; h.focus(); } }

function openSettings(page, hl){
  let root = $('#settings-root');
  if (!root){ root = document.createElement('div'); root.id = 'settings-root'; const mr = $('#modal-root'); document.body.insertBefore(root, mr || null); }
  if (page) ST.page = page; ST.narrowOpen = !!page; ST.q = ''; ST.flash = hl || '';
  root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-labelledby', 'st-h');
  root.innerHTML = `<div class="st-wrap">
    <aside class="st-side"><div class="st-top"><h1 id="st-h">Settings</h1><button class="btn sm st-done" data-st-close>Done</button></div>
      <label class="st-search"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input type="search" id="st-q" placeholder="Search settings" aria-label="Search settings" autocomplete="off"></label>
      <nav class="st-list" aria-label="Settings categories"></nav></aside>
    <section class="st-main" aria-labelledby="st-ph"><div class="st-mtop"><button class="st-back" data-st-back hidden><svg width="10" height="16" viewBox="0 0 8 13" aria-hidden="true"><path d="M6.5 1.5L1.5 6.5l5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>Settings</button><button class="btn sm st-done" data-st-close>Done</button></div><div class="st-page"></div></section></div>`;
  root.hidden = false; document.documentElement.classList.add('st-on');
  ['header', 'main:not([hidden])', '#backup-banner', '#tour-nudge'].flatMap(q => $$(q)).forEach(x => { x.setAttribute('inert', ''); x.dataset.stInert = '1'; });
  ST.prevFocus = document.activeElement;
  stRender();
  const qi = $('#st-q', root);
  qi.oninput = () => { ST.q = qi.value; const s = $('.st-list', root); if (s) s.innerHTML = stSideHTML(); };
  qi.onkeydown = e => { if (e.key === 'Enter'){ const f = $('.st-list [data-st-page]', root); if (f) f.click(); } };
  root.onclick = stClick; root.oninput = stInput; root.onchange = stChange;
  if (!matchMedia('(max-width:760px)').matches || !page) qi.focus();
}
function closeSettings(){
  const root = $('#settings-root'); if (!root || root.hidden) return;
  root.hidden = true; root.innerHTML = ''; document.documentElement.classList.remove('st-on');
  $$('[data-st-inert]').forEach(x => { x.removeAttribute('inert'); delete x.dataset.stInert; });
  if (ST.prevFocus && ST.prevFocus.isConnected && ST.prevFocus.focus) ST.prevFocus.focus(); else { const b = $('#settings-btn'); if (b) b.focus(); }
  if (ST.symChanged){ ST.symChanged = false; if (typeof setWs === 'function') setWs(S.ui.ws); }   // redraw the open test, bank or game in the new symbols
  if (S.ui.ws === 'home' && typeof renderHome === 'function') renderHome();
}
const stOpen = () => { const r = $('#settings-root'); return !!(r && !r.hidden); };
async function stRun(fn){
  if (!fn) return;
  try { await fn(); } catch (e){ console.error(e); }
  // the tool's dialog has closed: redraw so values and the sign-in state stay current
  if (stOpen()) stRender();
}
// Change the teacher's symbols, save, and redraw the page (focus goes back to sel)
function stSymSave(fn, sel){
  const o = {q:Object.assign({}, (SYM_STY || {}).q), r:((SYM_STY || {}).r || []).map(x => x.slice())}; fn(o);
  S.meta.symStyle = symStyleSet(o); if (!S.meta.symStyle) delete S.meta.symStyle; ST.symChanged = true; saveSoon(); stRender();
  const b = sel && $('#settings-root ' + sel); if (b) b.focus();
}
// Typing in a symbol box shows it right away; leaving the box (or Enter) saves it
function stInput(e){
  const t = e.target; if (!t || !t.dataset) return;
  if (t.dataset.stSymq){ const q = SYM_BY[t.dataset.stSymq], now = $(`#settings-root [data-st-symnow="${q.k}"]`); if (now) now.innerHTML = texLatex(t.value.trim() || q.def); }
}
function stChange(e){
  const t = e.target; if (!t || !t.dataset) return;
  if ('stHbox' in t.dataset){ const k = t.value; if (BOX_PRESETS[k]){ const h = hsGet(); h.boxes = BOX_PRESETS[k].list(); hsSave(h, '[data-st-hbox]'); } return; }
  if (t.dataset.stH){ const p = t.dataset.stH; return hsSet(p, HS_NUM.includes(p) ? +t.value : t.value, `[data-st-h="${p}"]`); }
  if (t.id === 'st-hlogo'){ const f = t.files[0]; t.value = ''; if (!f) return; if (!f.type.startsWith('image/')) return toast('That file is not an image', 'error');
    return readImage(f).then(url => hsSet('header.logo', url, '[data-st-hlogo="add"]')).catch(() => toast('Could not read that image', 'error')); }
  if (t.dataset.stSymq){ const k = t.dataset.stSymq; return stSymSave(o => { o.q[k] = t.value.trim(); }); }
  if (t.dataset.stSymr){ const i = t.dataset.stSymr, row = [...$$(`#settings-root [data-st-symr="${i}"]`)].map(x => x.value.trim());
    if (i === 'new'){ if (row[0] && row[1]) stSymSave(o => { o.r.push(row); }, '[data-st-symr="new"]'); return; }
    return stSymSave(o => { if (row[0] && row[1]) o.r[+i] = row; else o.r.splice(+i, 1); }); }
}
function stClick(e){
  const t = e.target.closest('button'); if (!t) return;
  const d = t.dataset;
  if ('stClose' in d) return closeSettings();
  if ('stBack' in d){ ST.narrowOpen = false; stRender(); const c = $(`#settings-root [data-st-page="${ST.page}"]`); if (c) c.focus(); return; }
  if (d.stPage) return stShowPage(d.stPage, d.stHl);
  if (d.stGo){ const hit = stRows().find(x => x.r[0] === d.stGo); if (hit) return stRun(hit.r[4]); }
  if (d.stOpen === 'storage') return stRun(() => storageDialog());
  if (d.stTheme){ if (window.__theme) window.__theme(d.stTheme); if (typeof themeLabel === 'function') themeLabel(); return stRender(); }
  if (d.stSymset){ const v = t.getAttribute('aria-pressed') === 'true' ? '' : d.v; return stSymSave(o => { o.q[d.stSymset] = v; }, `[data-st-symset="${d.stSymset}"][data-v="${CSS.escape(d.v)}"]`); }
  if (d.stSymrdel) return stSymSave(o => { o.r.splice(+d.stSymrdel, 1); }, '[data-st-symr="new"]');
  if (d.stSymreset) return stSymSave(o => { o.q = {}; o.r = []; });
  if (d.stPv){ S.meta.pvSaveTo = d.stPv === 'ask' ? '' : d.stPv; saveSoon(); return stRender(); }
  if (d.stHouse){ const a = {save:'house-save', apply:'house-apply', clear:'house-clear'}[d.stHouse]; if (a) stAct(a); return stRender(); }
  if (d.stHseg) return hsSet(d.stHseg, d.v, `[data-st-hseg="${d.stHseg}"][data-v="${CSS.escape(d.v)}"]`);
  if ('stHlook' in d) return hsLook(d.stHlook);
  if (d.stHlogo === 'add'){ const f = $('#st-hlogo'); if (f) f.click(); return; }
  if (d.stHlogo === 'remove') return hsSet('header.logo', '', '[data-st-hlogo="add"]');
  if (d.stSw){
    const id = d.stSw;
    if (id === 'simple'){ stAct('simple'); return stRender(); }
    if (id.startsWith('hs:')) return hsSet(id.slice(3), t.getAttribute('aria-checked') !== 'true', `[data-st-sw="${CSS.escape(id)}"]`);
    if (id.startsWith('nq-')){
      const k = id.slice(3), q = Object.assign({}, S.meta.quiet), on = t.getAttribute('aria-checked') !== 'true';
      if (on) delete q[k]; else q[k] = true;
      S.meta.quiet = q;
      if (k === 'tour'){ if (q.tour){ const nb = $('#tour-nudge'); if (nb) nb.remove(); } else if (!S.meta.toured) tourNudge(); }
      saveSoon(); checkBackupBanner(); stRender();
      const sw = $(`#settings-root [data-st-sw="${id}"]`); if (sw) sw.focus();
    }
  }
}
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || !stOpen()) return;
  const mr = $('#modal-root'); if (mr && mr.children.length) return; // a dialog on top closes first
  e.preventDefault(); closeSettings();
});
// keep keyboard focus inside the settings page while it's open
document.addEventListener('keydown', e => {
  if (e.key !== 'Tab' || !stOpen()) return;
  const mr = $('#modal-root'); if (mr && mr.children.length) return;
  const box = $('#settings-root'), f = $$('button:not([disabled]):not([hidden]),input,[tabindex]:not([tabindex="-1"])', box).filter(x => x.offsetParent !== null);
  if (!f.length) return; const first = f[0], last = f[f.length - 1];
  if (!box.contains(document.activeElement)){ e.preventDefault(); first.focus(); }
  else if (e.shiftKey && document.activeElement === first){ e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last){ e.preventDefault(); first.focus(); }
});
ACT.settings = b => openSettings(b && b.dataset && b.dataset.page, b && b.dataset && b.dataset.hl);

/* ---------- House style: the teacher's usual look, edited right here ----------
   S.house holds the HOUSE_KEYS parts of a test's settings. New and reset tests start with it (defaultConfig),
   and "Apply to the open test" puts it on the test that's open now. A house style saved from a test by
   earlier builds has the same shape, so it keeps working. */
const HS_NUM = ['preview.scale'];
const HS_OPT = {
  font:() => Object.keys(FONTS).map(f => [f, f]),
  scale:() => [85, 90, 95, 100, 105, 110, 115, 120, 125, 130, 140, 150].map(n => [n, n + '%']),
  lh:() => [['1.25', 'Tight'], ['1.45', 'Normal'], ['1.65', 'Relaxed'], ['1.9', 'Double-ish']],
  accent:() => Object.keys(ACCENTS).map(a => [a, a[0].toUpperCase() + a.slice(1)]),
  header:() => [['lines', 'Name lines'], ['classic', 'Name line on top, centered title'], ['boxed', 'Boxed grid'], ['banner', 'Banner'], ['minimal', 'Minimal'], ['none', 'Title only']],
  boxes:() => [...Object.keys(BOX_PRESETS).map(k => [k, BOX_PRESETS[k].name]), ...(hsBoxKey() === 'own' ? [['own', 'Your own boxes (from a test)']] : [])]
};
// [key, label, help, control, search words]. control: [kind, path, options], kind sel | seg | sw (on/off; '|inv' means on = false) | txt
const HS_GROUPS = [
  ['', [['status', 'Your house style', '', ['status'], 'save apply reset copy default']]],
  ['Overall look', [['look', 'Start from a look', 'Sets the font, header, headings and work space together. You can still change each one below.', ['look'], 'polished teacher-made ap']]],
  ['Text', [
    ['font', 'Font', '', ['sel', 'preview.font', 'font'], 'typeface times'],
    ['scale', 'Text size', '', ['sel', 'preview.scale', 'scale'], 'size bigger smaller'],
    ['lh', 'Line spacing', '', ['sel', 'preview.lineHeight', 'lh'], 'line height double'],
    ['accent', 'Accent color', '', ['sel', 'preview.accent', 'accent'], 'color colour'],
    ['contrast', 'High contrast (all black)', '', ['sw', 'preview.contrast'], 'black ink copier'],
    ['figbw', 'Diagrams in black and white', 'Cleaner on a school copier', ['sw', 'preview.figBW'], 'diagram figure gray copier']]],
  ['Header', [
    ['header', 'Student header', '', ['sel', 'preview.header', 'header'], 'name date period'],
    ['headrule', 'Line under the header', '', ['sw', 'preview.headRule|on'], 'rule line'],
    ['logo', 'School logo', '', ['logo'], 'logo image school picture']]],
  ['Sections and questions', [
    ['secstyle', 'Section headings', '', ['sel', 'preview.secStyle', [['line', 'Underlined'], ['none', 'Plain, no line'], ['bar', 'Shaded bar'], ['box', 'Boxed'], ['thick', 'Thick rule']]], 'part heading'],
    ['seccolor', 'Heading color', '', ['seg', 'preview.secColor', [['accent', 'Accent'], ['black', 'Black']]], 'color'],
    ['secalign', 'Title and heading position', '', ['seg', 'preview.secAlign', [['left', 'Left'], ['center', 'Centered']]], 'center align'],
    ['secinst', 'Section instructions', '', ['seg', 'preview.secInst', [['italic', 'Italic'], ['normal', 'Plain'], ['hide', 'Hidden']]], 'directions'],
    ['qrule', 'Between questions', '', ['seg', 'preview.qRule', [['none', 'Nothing'], ['line', 'Thin line'], ['dotted', 'Dotted line']]], 'divider rule'],
    ['qnum', 'Question numbers', '', ['sel', 'preview.qNum', [['dot', '1.'], ['paren', '1)'], ['q', 'Q1'], ['circle', '① circled'], ['bold', '1 (large)']]], 'number']]],
  ['Page', [
    ['paper', 'Paper', '', ['seg', 'preview.paper', [['letter', 'Letter'], ['a4', 'A4']]], 'size a4 letter'],
    ['orient', 'Orientation', '', ['seg', 'preview.orientation', [['portrait', 'Portrait'], ['landscape', 'Landscape']]], 'landscape portrait'],
    ['margins', 'Page margins', '', ['seg', 'layout.margins', [['narrow', 'Narrow'], ['normal', 'Normal'], ['wide', 'Wide']]], 'margin'],
    ['spacing', 'Spacing', 'The gap between questions and the height of work boxes', ['seg', 'layout.spacing', [['compact', 'Compact'], ['normal', 'Normal'], ['spacious', 'Spacious']]], 'gap room'],
    ['breaks', 'Page breaks', '', ['sel', 'layout.pageBreak', [['auto', 'Never split a question'], ['section', 'Each section on a new page'], ['question', 'One question per page']]], 'page break new page']]],
  ['Work space under problems', [
    ['wsmode', 'Work space', '', ['seg', 'wspace.mode', [['boxes', 'Work boxes'], ['blank', 'Blank space']]], 'boxes blank room work'],
    ['boxes', 'Work boxes', 'A question can still pick its own in its editor', ['boxes'], 'guess given unknown equation boxes'],
    ['wssize', 'Height of the blank space', '', ['sel', 'wspace.size', () => BLANK_SIZES.filter(o => o[0] !== 'custom')], 'height inches'],
    ['wsall', 'Blank space under every question type', 'Short answer keeps its answer lines too', ['sw', 'wspace.all'], 'all questions'],
    ['bg', 'Background', '', ['bg'], 'grid ruled lines graph'],
    ['multi', 'Multi-part problems', '', ['sel', 'layout.multipart', [['combined', 'All parts, then the work space'], ['split', 'Work space after each part']]], 'parts']]],
  ['What students see', [
    ['qpts', 'Points for each question', '', ['sw', 'vis.qPoints'], 'points score'],
    ['tpts', 'Total test points', '', ['sw', 'vis.totalPoints'], 'points total'],
    ['ver', 'Test version letter', '', ['sw', 'vis.version'], 'version letter'],
    ['verat', 'Where the version letter goes', '', ['sel', 'vis.verAt', [['last', 'Small, bottom left of the last page'], ['foot', 'In the footer of every page'], ['title', 'In the title and every footer']]], 'version hidden'],
    ['anslines', 'Answer line after each part of a calculation', '', ['sw', 'vis.ansLines'], 'answer line']]],
  ['Footer', [
    ['foot', 'Footer on every page', '', ['sw', 'footer.show|on'], 'footer bottom'],
    ['foottext', 'Footer text', 'Printed after the test title and version', ['txt', 'footer.text', 'e.g. Turn over · Good luck!'], 'footer words'],
    ['pagenum', 'Page numbers', '', ['sw', 'footer.pageNumbers|on'], 'page numbers']]],
  ['Answer keys', [
    ['keytable', 'Compact key (one table of answers)', 'Off: the key looks like the test, with each answer in its box', ['sw', 'keyStyle|table'], 'key rubric table'],
    ['keydet', 'Given values and formulas in the compact key', '', ['sw', 'keyDetails'], 'key details givens']]]
];
const HS_BY = Object.fromEntries(HS_GROUPS.flatMap(([, rows]) => rows.map(r => [r[0], r])));
const hsRight = id => /^hs-/.test(id) && ['sel', 'seg', 'sw'].includes(((HS_BY[id.slice(3)] || [])[3] || [])[0]);
// The full house style: PhysGen's defaults with the saved house style on top
function hsGet(){
  const base = {preview:defaultPreview(), layout:defaultLayout(), vis:defaultVis(), boxes:BOX_PRESETS.guess.list(), wspace:{mode:'boxes', size:'2', bg:'blank'}, footer:{show:true, text:'', pageNumbers:true}, header:{fields:DEFAULT_FIELDS(), logo:'', logoSize:'medium'}, keyDetails:false, keyStyle:''};
  return deepMerge(base, S.house || {});
}
function hsSave(h, focusSel){
  const o = {}; HOUSE_KEYS.forEach(k => { if (h[k] !== undefined) o[k] = clone(h[k]); });
  S.house = o; saveSoon(); stRender();
  const b = focusSel && $('#settings-root ' + focusSel); if (b) b.focus();
}
function hsSet(path, v, focusSel){
  const h = hsGet(), [p, on] = path.split('|');
  // a switch stored as words: 'x|on' is true/false (the header line: 'on'/'off'), 'keyStyle|table' is 'table'/''
  if (on === 'on') v = p === 'preview.headRule' ? (v ? 'on' : 'off') : !!v;
  else if (on != null) v = v ? on : '';
  setPath(h, p, v);
  hsSave(h, focusSel);
}
function hsLook(look){
  const h = hsGet(), keep = {scale:h.preview.scale, paper:h.preview.paper, orientation:h.preview.orientation};
  lookSet(h, look);
  Object.assign(h.preview, keep); hsSave(h, `[data-st-hlook="${look}"]`);
}
function hsBoxKey(){ const b = JSON.stringify(hsGet().boxes || []); return Object.keys(BOX_PRESETS).find(k => JSON.stringify(BOX_PRESETS[k].list()) === b) || 'own'; }
function hsCtl(k){
  const r = HS_BY[k]; if (!r) return '';
  const h = hsGet(), [kind, path, opt] = r[3], val = path ? getPath(h, path.split('|')[0]) : undefined, ws = h.wspace || {};
  const off = msg => `<span class="st-val">${msg}</span>`;
  if (kind === 'status') return `<div class="st-hs"><p class="help m-0">${S.house ? 'Saved. New and reset tests start with your house style. A test that’s already open keeps its own look until you apply it.' : 'You’re using the standard look. Change anything on this page, or copy the look of the test that’s open, and new tests will start with it.'}</p>
    <div class="st-btns"><button class="btn sm" data-st-house="save">Copy the open test’s look</button>${S.house ? '<button class="btn sm primary" data-st-house="apply">Apply to the open test</button><button class="btn sm danger" data-st-house="clear">Go back to the standard look</button>' : ''}</div></div>`;
  if (kind === 'look'){ const cur = h.preview.look || '';
    return `<div class="st-seg" role="radiogroup" aria-label="Start from a look">${LOOKS.map(([v, l]) => `<button role="radio" data-st-hlook="${v}" aria-checked="${cur === v}">${l}</button>`).join('')}</div>`; }
  if (kind === 'logo') return `<div class="st-btns st-hlogo">${h.header.logo ? `<img src="${esc(h.header.logo)}" alt="Your logo" style="height:36px;max-width:160px;object-fit:contain">` : ''}<button class="btn sm" data-st-hlogo="add">${h.header.logo ? 'Replace logo…' : 'Add a logo…'}</button>${h.header.logo ? `<select class="inp" data-st-h="header.logoSize" aria-label="Logo size" style="width:auto">${[['small', 'Small'], ['medium', 'Medium'], ['large', 'Large']].map(([v, l]) => `<option value="${v}"${(h.header.logoSize || 'medium') === v ? ' selected' : ''}>${l}</option>`).join('')}</select><button class="btn sm danger" data-st-hlogo="remove">Remove</button>` : ''}<input type="file" id="st-hlogo" accept="image/*" hidden></div>`;
  if (kind === 'boxes'){ if (ws.mode === 'blank') return off('Off with blank space');
    const cur = hsBoxKey(); return `<select class="inp" data-st-hbox aria-label="Work boxes">${HS_OPT.boxes().map(([v, l]) => `<option value="${esc(v)}"${cur === v ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`; }
  if (kind === 'bg'){ const p = ws.mode === 'blank' ? 'wspace.bg' : 'layout.guessBg', v = getPath(h, p) || (ws.mode === 'blank' ? 'blank' : 'grid');
    return `<div class="st-seg" role="radiogroup" aria-label="Background">${[['grid', 'Grid'], ['ruled', 'Ruled'], ['blank', 'Blank']].map(([x, l]) => `<button role="radio" data-st-hseg="${p}" data-v="${x}" aria-checked="${v === x}">${l}</button>`).join('')}</div>`; }
  if ((k === 'wssize' || k === 'wsall') && ws.mode !== 'blank') return off('Only with blank space');
  if (k === 'keydet' && h.keyStyle !== 'table') return off('Only with the compact key');
  if (k === 'verat' && !h.vis.version) return off('Letter is hidden');
  if (kind === 'sw'){ const [p, on] = path.split('|'), v = getPath(h, p), isOn = on ? (on === 'on' ? v !== false && v !== 'off' : v === on) : !!v;
    return stSwitch('hs:' + path, isOn, r[1]); }
  const opts = kind !== 'sel' && kind !== 'seg' ? [] : typeof opt === 'function' ? opt() : typeof opt === 'string' ? HS_OPT[opt]() : opt;
  if (kind === 'sel'){ const cur = String(val ?? (k === 'wssize' ? '2' : ''));
    return `<select class="inp" data-st-h="${path}" aria-label="${esc(r[1])}">${opts.map(([v, l]) => `<option value="${esc(v)}"${cur === String(v) ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`; }
  if (kind === 'seg') return `<div class="st-seg" role="radiogroup" aria-label="${esc(r[1])}">${opts.map(([v, l]) => `<button role="radio" data-st-hseg="${path}" data-v="${esc(v)}" aria-checked="${String(val ?? opts[0][0]) === String(v)}">${esc(l)}</button>`).join('')}</div>`;
  if (kind === 'txt') return `<input class="inp" data-st-h="${path}" value="${esc(val || '')}" placeholder="${esc(opt || '')}" maxlength="120" aria-label="${esc(r[1])}">`;
  return '';
}
