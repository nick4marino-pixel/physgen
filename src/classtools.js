/* ---------- Board tools: projector helpers for running a class ----------
   One full-screen overlay with five tools the teacher shows on the board:
   - Group leaders: today's leader at each table of the class's seating chart. Picks rotate fairly: the student at a table who
     has led the fewest times goes next (then whoever led longest ago), students marked absent today are skipped, and a day's
     picks stay the same if the tools are opened again that day. "Someone else" passes a table's turn to the next student.
   - Random groups: groups of a chosen size (or a chosen number of groups) from the class list, mixing students who haven't
     just sat or worked together.
   - Work mode: a big sign (Silent, Whisper, Partner talk, Group talk, Ask 3 before me, Eyes on me, or the teacher's own words).
   - Timer: a big countdown that keeps running in the strip at the bottom while another tool shows.
   - Noise meter: how loud the room is, from the computer's microphone. The sound is measured on this computer only: nothing is
     recorded, saved or sent. The microphone turns off when the meter stops or the tools close.
   Data: S.meta.seating.cls[<class id>].lead = {n:{<name key>:{n, last}}, day:{d, ch, picks:{<table id>:name}, skip:[keys], prev:{key:last}}}
         S.meta.seating.cls[<class id>].rg = {cur:[[names]], at, last:[[[names]]]} (the last three groupings, newest first)
         S.ui.ctl = {tool, cls, gmode, gsize, gcount, mode, custom, limit, sens, mins}
   Keys: 1-5 switch tools, F full screen, Esc close; on the timer, Space start/pause, + / − one minute. No AI. */
const CTL = {open:false, prevFocus:null, bg:[], tm:null, mic:null, groups:null};
const CTL_TOOLS = [['lead', 'Group leaders'], ['groups', 'Random groups'], ['mode', 'Work mode'], ['timer', 'Timer'], ['noise', 'Noise meter']];
const CTL_MODES = [
  {k:'silent', n:'Silent', v:0, sub:'Work on your own. No talking.', c:'#ff453a', ic:'<path d="M11 5 6 9H3v6h3l5 4z"/><path d="m16 9 6 6M22 9l-6 6"/>'},
  {k:'whisper', n:'Whisper', v:1, sub:'Only the person next to you should hear you.', c:'#ff9f0a', ic:'<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 9.5a3.5 3.5 0 0 1 0 5"/>'},
  {k:'partner', n:'Partner talk', v:2, sub:'Talk with your partner about the work.', c:'#30d158', ic:'<circle cx="7" cy="8" r="2.8"/><circle cx="17" cy="8" r="2.8"/><path d="M2.5 20a4.5 4.5 0 0 1 9 0M12.5 20a4.5 4.5 0 0 1 9 0"/>'},
  {k:'group', n:'Group talk', v:3, sub:'Work together at your table. Table voices only.', c:'#0a84ff', ic:'<circle cx="12" cy="6" r="2.6"/><circle cx="5" cy="9" r="2.3"/><circle cx="19" cy="9" r="2.3"/><path d="M7 21v-1.5a5 5 0 0 1 10 0V21M1.5 19a3.6 3.6 0 0 1 5-3.2M22.5 19a3.6 3.6 0 0 0-5-3.2"/>'},
  {k:'ask3', n:'Ask 3 before me', v:1, sub:'Check your notes, your partner and your group first.', c:'#bf5af2', ic:'<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12M11 11V4.5a1.5 1.5 0 0 1 3 0V12M14 11.5V6a1.5 1.5 0 0 1 3 0v7c0 4.5-2.5 8-7 8-3 0-4.5-1.5-6-4l-2-3.5a1.5 1.5 0 0 1 2.6-1.5L8 15"/>'},
  {k:'eyes', n:'Eyes on me', v:0, sub:'Pens down. Look up here.', c:'#64d2ff', ic:'<path d="M1.5 12S5.5 5 12 5s10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12z"/><circle cx="12" cy="12" r="3.2"/>'},
];
const CTL_LIMIT = [30, 45, 60, 72]; // a noise limit that suits each voice level (0-3), on the meter's 0-100 scale
const ctlOpts = () => { const o = isObj(S.ui.ctl) ? S.ui.ctl : (S.ui.ctl = {}); const d = {tool:'lead', cls:'', gmode:'size', gsize:4, gcount:6, mode:'', custom:'', limit:60, sens:50, mins:5};
  Object.keys(d).forEach(k => { if (o[k] == null) o[k] = d[k]; }); return o; };
const ctlFmt = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const ctlToday = () => typeof localDay === 'function' ? localDay() : new Date().toISOString().slice(0, 10);
const ctlKey = n => typeof seatNorm === 'function' ? seatNorm(n) : String(n || '').toLowerCase().trim();
const ctlShuffle = a => { for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* --- classes --- */
function ctlRosters(){ const rs = (S.rosters || []).filter(r => r && r.id && (r.students || []).length); const nm = r => String(r.period || r.name || ''); return rs.slice().sort((a, b) => typeof perNumCmp === 'function' ? perNumCmp(nm(a), nm(b)) : nm(a).localeCompare(nm(b))); }
function ctlRoster(){ const rs = ctlRosters(), o = ctlOpts(); return rs.find(r => r.id === o.cls) || rs.find(r => r.id === S.ui.seatCls) || rs[0] || null; }
const ctlClsName = r => { const n = String((r && r.name) || '').trim(), p = String((r && r.period) || '').trim(); return n || (p ? 'Period ' + p : 'Class'); };
const ctlClsShort = r => { const p = String((r && r.period) || '').trim(); if (p) return /^\d/.test(p) ? 'P' + p : p; const n = ctlClsName(r), m = n.match(/^(?:period|per\.?|p)\s*(\d+[a-z]?)\b/i); return m ? 'P' + m[1] : n; };
// names marked absent today in Lesson plans → Who was absent
function ctlAbsent(ro){
  try {
    if (!ro || typeof abData !== 'function') return [];
    const day = abData()[ctlToday()] || {}, p = String(ro.period || ro.name || '').trim(), key = typeof perKey === 'function' ? perKey(p) : p;
    const hit = Object.keys(day).find(x => x === p || (typeof perKey === 'function' && perKey(x) === key));
    return hit ? (day[hit] || []).map(x => typeof abName === 'function' ? abName(x) : String(x)).filter(Boolean) : [];
  } catch { return []; }
}
const ctlIsAbs = (abs, n) => abs.some(a => ctlKey(a) === ctlKey(n));

/* --- open and close --- */
function ctlOpen(tool, cid){
  const o = ctlOpts(); if (tool && CTL_TOOLS.some(t => t[0] === tool)) o.tool = tool; if (cid) o.cls = cid;
  if (CTL.open){ ctlRender(); return; }
  ctlStyle(); CTL.open = true; CTL.prevFocus = document.activeElement; CTL.groups = null;
  const root = document.createElement('div'); root.id = 'ctl-root'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Board tools');
  document.body.appendChild(root);
  CTL.bg = ['header', 'main:not([hidden])', '#backup-banner', '#tour-nudge', '#skip-link'].flatMap(q => $$(q)).filter(x => !x.hasAttribute('inert')); CTL.bg.forEach(x => x.setAttribute('inert', ''));
  root.addEventListener('click', ctlClick); root.addEventListener('input', ctlInput); root.addEventListener('change', ctlInput);
  document.addEventListener('keydown', ctlKeyDown, true);
  window.addEventListener('resize', ctlFitSoon);
  ctlRender();
  const f = $('#ctl-root .ctl-tab.on'); if (f) f.focus();
}
function ctlClose(){
  if (!CTL.open) return; CTL.open = false;
  ctlMicStop(); ctlTimerStop();
  document.removeEventListener('keydown', ctlKeyDown, true); window.removeEventListener('resize', ctlFitSoon);
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  const r = $('#ctl-root'); if (r) r.remove();
  CTL.bg.forEach(x => x.removeAttribute('inert')); CTL.bg = [];
  if (CTL.prevFocus && CTL.prevFocus.focus) CTL.prevFocus.focus();
}
function ctlFull(){ const el = $('#ctl-root'); if (!el) return; if (document.fullscreenElement){ document.exitFullscreen().catch(() => {}); return; } if (el.requestFullscreen) el.requestFullscreen().catch(() => toast('Full screen isn’t available here', 'error')); }
function ctlSay(m){ const el = $('#ctl-live'); if (el){ el.textContent = ''; setTimeout(() => { el.textContent = m; }, 30); } }

function ctlRender(){
  const root = $('#ctl-root'); if (!root) return;
  const o = ctlOpts(), ro = ctlRoster(), rs = ctlRosters(), needCls = o.tool === 'lead' || o.tool === 'groups';
  root.innerHTML = `<div class="ctl-top"><b class="ctl-title">Board tools</b>
      <div class="ctl-tabs" role="tablist" aria-label="Tool">${CTL_TOOLS.map(([k, l], i) => `<button class="ctl-tab${o.tool === k ? ' on' : ''}" role="tab" aria-selected="${o.tool === k}" data-ctl="tool" data-k="${k}" title="${esc(l)} (${i + 1})">${esc(l)}</button>`).join('')}</div>
      <span class="ctl-grow"></span><button class="btn" data-ctl="full" title="Full screen (F)">Full screen</button><button class="btn" data-ctl="close" title="Close (Esc)">Close</button></div>
    ${needCls && rs.length > 1 ? `<div class="ctl-cls" role="group" aria-label="Class">${rs.map(r => `<button class="ctl-pill${ro && r.id === ro.id ? ' on' : ''}" data-ctl="cls" data-id="${esc(r.id)}" aria-pressed="${!!(ro && r.id === ro.id)}" title="${esc(ctlClsName(r))}">${esc(ctlClsShort(r))}</button>`).join('')}</div>` : ''}
    <div class="ctl-main" id="ctl-main"></div>
    <div class="ctl-strip" id="ctl-strip"></div><div id="ctl-live" class="sr-only" aria-live="polite"></div>`;
  ctlRenderMain(); ctlStrip();
}
function ctlRenderMain(){
  const m = $('#ctl-main'); if (!m) return; const o = ctlOpts();
  m.className = 'ctl-main ctl-t-' + o.tool;
  m.innerHTML = o.tool === 'lead' ? ctlLeadHTML() : o.tool === 'groups' ? ctlGroupsHTML() : o.tool === 'mode' ? ctlModeHTML() : o.tool === 'timer' ? ctlTimerHTML() : ctlNoiseHTML();
  if (o.tool === 'timer') ctlTimerUI(); if (o.tool === 'noise') ctlNoiseUI();
  ctlFitSoon();
}
// shrink long names so every card fits on the projector without cutting a word
function ctlFitSoon(){ cancelAnimationFrame(CTL.fitRaf); CTL.fitRaf = requestAnimationFrame(ctlFit); }
function ctlFit(){
  $$('#ctl-root [data-fit]').forEach(el => { el.style.fontSize = ''; let fs = parseFloat(getComputedStyle(el).fontSize) || 40;
    while (fs > 14 && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 2)){ fs -= 2; el.style.fontSize = fs + 'px'; } });
  // a group card with more names than fit: make the whole list smaller together
  $$('#ctl-root .ctl-gcard ul').forEach(ul => { const li = $$('li', ul); let fs = Math.min(...li.map(x => parseFloat(x.style.fontSize || getComputedStyle(x).fontSize) || 30));
    while (fs > 13 && ul.scrollHeight > ul.clientHeight + 2){ fs -= 2; li.forEach(x => { x.style.fontSize = fs + 'px'; }); } });
  // every group's names the same size, so no group looks more important
  const all = $$('#ctl-root .ctl-gcard li'); if (all.length){ const m = Math.min(...all.map(x => parseFloat(x.style.fontSize || getComputedStyle(x).fontSize) || 30)); all.forEach(x => { x.style.fontSize = m + 'px'; }); }
}
// how many columns of cards make the names biggest: each card needs room for its longest name across and its list down
function ctlCols(n, lines, chars){
  const m = $('#ctl-main'), W = m ? m.clientWidth - 40 : 1400, H = m ? m.clientHeight - 140 : 600; let best = 1, bf = 0;
  for (let c = 1; c <= Math.min(n, 8); c++){ const r = Math.ceil(n / c), cw = (W - 12 * (c - 1)) / c - 32, ch = (H - 12 * (r - 1)) / r - 50;
    const f = Math.min(ch / (Math.max(1, lines) * 1.25), cw / (Math.max(4, chars) * 0.56)) - (r * c - n) * 0.4; if (f > bf){ bf = f; best = c; } }
  return best;
}
function ctlEmpty(title, text, btn){ return `<div class="ctl-empty"><h2>${esc(title)}</h2><p>${esc(text)}</p>${btn || ''}</div>`; }

/* --- group leaders from the seating chart --- */
function ctlChart(ro){
  if (!ro || typeof seatCls !== 'function') return null;
  const c = seatCls(ro.id); if (!c) return null;
  const ch = seatLatest(c) || (isObj(c.draft) && isObj(c.draft.seats) && Object.keys(c.draft.seats).length ? c.draft : null);
  if (!ch) return {c, ch:null};
  const room = seatRoomOfChart(c, ch); if (!room) return {c, ch:null};
  const M = seatModel(room), tables = M.tables.map(t => ({id:t.id, no:M.tno[t.id], names:M.seats.filter(s => s.t === t.id).map(s => ch.seats[s.k]).filter(Boolean)})).filter(t => t.names.length);
  return {c, ch, tables, draft:ch === c.draft};
}
function ctlLeadData(c){ if (!isObj(c.lead)) c.lead = {}; const L = c.lead; if (!isObj(L.n)) L.n = {}; return L; }
// the student at this table who has led the fewest times, then the one who led longest ago, then any of them at random
function ctlLeadPickOne(L, names, abs, skip){
  let el = names.filter(n => !ctlIsAbs(abs, n) && !skip.includes(ctlKey(n)));
  if (!el.length) el = names.filter(n => !skip.includes(ctlKey(n)));
  if (!el.length) return '';
  const rec = n => L.n[ctlKey(n)] || {n:0, last:''};
  ctlShuffle(el); el.sort((a, b) => rec(a).n - rec(b).n || String(rec(a).last).localeCompare(String(rec(b).last)));
  return el[0];
}
function ctlLeadCount(L, n, d){ const k = ctlKey(n), r = L.n[k] || (L.n[k] = {n:0, last:''}); L.day.prev[k] = r.last; r.n++; r.last = d; }
function ctlLeadUncount(L, n){ const k = ctlKey(n), r = L.n[k]; if (!r) return; r.n = Math.max(0, r.n - 1); r.last = L.day.prev[k] || ''; delete L.day.prev[k]; if (!r.n && !r.last) delete L.n[k]; }
// today's picks for every table: kept for the day, made for tables that don't have one yet
function ctlLeadToday(info, abs){
  const L = ctlLeadData(info.c), d = ctlToday();
  if (!isObj(L.day) || L.day.d !== d || L.day.ch !== info.ch.id){
    if (isObj(L.day) && L.day.d === d) Object.values(L.day.picks || {}).forEach(n => ctlLeadUncount(L, n)); // the chart changed today: those picks don't count
    L.day = {d, ch:info.ch.id, picks:{}, skip:[], prev:{}};
  }
  ['picks', 'prev'].forEach(k => { if (!isObj(L.day[k])) L.day[k] = {}; }); if (!Array.isArray(L.day.skip)) L.day.skip = [];
  let changed = false;
  info.tables.forEach(t => { const cur = L.day.picks[t.id];
    if (cur && t.names.some(n => ctlKey(n) === ctlKey(cur))) return;
    if (cur){ ctlLeadUncount(L, cur); changed = true; }
    const p = ctlLeadPickOne(L, t.names, abs, L.day.skip); if (p){ L.day.picks[t.id] = p; ctlLeadCount(L, p, d); changed = true; } else delete L.day.picks[t.id]; });
  if (changed) saveSoon();
  return L;
}
function ctlLeadHTML(){
  const ro = ctlRoster();
  if (!ro) return ctlEmpty('No class lists yet', 'Group leaders come from a class’s seating chart. Add your class lists first, then make a seating chart.', '<button class="btn primary" data-ctl="rosters">Add class lists</button>');
  const info = ctlChart(ro);
  if (!info || !info.ch) return ctlEmpty(`${ctlClsName(ro)} has no seating chart yet`, 'Each table in the seating chart is a group, and each group gets a leader. Make a chart, then come back here.', `<button class="btn primary" data-ctl="seating" data-id="${esc(ro.id)}">Make a seating chart</button>`);
  if (!info.tables.some(t => t.names.length > 1)) return ctlEmpty('No groups in this seating chart', 'Every student sits alone, so there are no tables to lead. Use Random groups, or seat students at shared tables in Seating charts.', `<button class="btn" data-ctl="tool" data-k="groups">Random groups</button> <button class="btn" data-ctl="seating" data-id="${esc(ro.id)}">Open the seating chart</button>`);
  const abs = ctlAbsent(ro), L = ctlLeadToday(info, abs), tabs = info.tables.filter(t => t.names.length > 1), solo = info.tables.length - tabs.length;
  const cols = tabs.length <= 3 ? tabs.length : Math.min(tabs.length, Math.round(Math.sqrt(tabs.length * 1.7)));
  const dt = new Date().toLocaleDateString(undefined, {weekday:'long', month:'long', day:'numeric'});
  return `<div class="ctl-h"><h2>Group leaders <span>${esc(ctlClsName(ro))} · ${esc(dt)}</span></h2>
      <p class="ctl-note">Everyone at a table gets a turn before anyone leads twice.${abs.length ? ` ${abs.length} absent today ${abs.length === 1 ? 'is' : 'are'} skipped.` : ''}${info.draft ? ' From the unsaved chart in Seating charts.' : ''}${solo ? ` ${solo} single seat${solo === 1 ? '' : 's'} left out.` : ''}</p></div>
    <div class="ctl-grid" style="--cols:${cols}">${tabs.map(t => { const p = L.day.picks[t.id] || '';
      return `<div class="ctl-card"><div class="ctl-card-h"><span>Table ${t.no}</span><button class="ctl-mini" data-ctl="lead-next" data-t="${esc(t.id)}" title="Pass this table’s turn to the next student (absent or not today)">Someone else</button></div>
        <div class="ctl-lead"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/></svg><span data-fit>${esc(p || 'No one here today')}</span></div>
        <div class="ctl-others">${t.names.filter(n => ctlKey(n) !== ctlKey(p)).map(n => `<button class="ctl-nm${ctlIsAbs(abs, n) ? ' abs' : ''}" data-ctl="lead-set" data-t="${esc(t.id)}" data-n="${esc(n)}" title="Make ${esc(n)} today’s leader">${esc(n)}${ctlIsAbs(abs, n) ? ' <i>absent</i>' : ''}</button>`).join('')}</div></div>`; }).join('')}</div>`;
}
function ctlLeadNext(tid){
  const ro = ctlRoster(), info = ctlChart(ro); if (!info || !info.ch) return;
  const t = info.tables.find(x => x.id === tid); if (!t) return;
  const L = ctlLeadData(info.c), cur = L.day.picks[tid];
  if (cur){ ctlLeadUncount(L, cur); if (!L.day.skip.includes(ctlKey(cur))) L.day.skip.push(ctlKey(cur)); }
  // when everyone at the table has been passed over today, start the table over
  if (t.names.every(n => L.day.skip.includes(ctlKey(n)))) L.day.skip = L.day.skip.filter(k => !t.names.some(n => ctlKey(n) === k)).concat(cur ? [ctlKey(cur)] : []);
  const p = ctlLeadPickOne(L, t.names, ctlAbsent(ro), L.day.skip);
  if (p){ L.day.picks[tid] = p; ctlLeadCount(L, p, ctlToday()); } else delete L.day.picks[tid];
  saveSoon(); ctlRenderMain(); ctlSay(`Table ${t.no}: ${p || 'no leader'}`);
}
function ctlLeadSet(tid, name){
  const info = ctlChart(ctlRoster()); if (!info || !info.ch) return;
  const t = info.tables.find(x => x.id === tid); if (!t) return;
  const L = ctlLeadData(info.c), cur = L.day.picks[tid]; if (cur) ctlLeadUncount(L, cur);
  L.day.picks[tid] = name; ctlLeadCount(L, name, ctlToday()); saveSoon(); ctlRenderMain(); ctlSay(`Table ${t.no}: ${name}`);
}

/* --- random groups --- */
function ctlGroupSizes(N, o){
  const k = Math.max(1, Math.min(N, o.gmode === 'count' ? Math.max(1, o.gcount | 0) : Math.max(1, Math.round(N / Math.max(2, o.gsize | 0)))));
  return Array.from({length:k}, (_, i) => Math.floor(N / k) + (i < N % k ? 1 : 0));
}
// people who just sat together (seating chart partners) or were in a group together lately count against a grouping
function ctlPairCost(ro){
  const W = new Map(), add = (a, b, w) => { const x = ctlKey(a), y = ctlKey(b), k = x < y ? x + '|' + y : y + '|' + x; W.set(k, (W.get(k) || 0) + w); };
  const info = ctlChart(ro); if (info && info.tables) info.tables.forEach(t => t.names.forEach((a, i) => t.names.slice(i + 1).forEach(b => add(a, b, 1))));
  const c = info && info.c, rg = c && isObj(c.rg) ? c.rg : {};
  (rg.last || []).slice(0, 3).forEach((gs, gi) => (gs || []).forEach(g => (g || []).forEach((a, i) => g.slice(i + 1).forEach(b => add(a, b, [2, 1, 0.5][gi])))));
  return W;
}
function ctlMakeGroups(){
  const ro = ctlRoster(), o = ctlOpts(); if (!ro) return;
  const abs = ctlAbsent(ro), names = (typeof seatNames === 'function' ? seatNames(ro) : (ro.students || []).map(String)).filter(n => !ctlIsAbs(abs, n));
  if (!names.length) return;
  const sizes = ctlGroupSizes(names.length, o), W = ctlPairCost(ro);
  const cost = gs => gs.reduce((a, g) => a + g.reduce((b, x, i) => b + g.slice(i + 1).reduce((s, y) => { const p = ctlKey(x), q = ctlKey(y); return s + (W.get(p < q ? p + '|' + q : q + '|' + p) || 0); }, 0), 0), 0);
  let best = null, bc = Infinity;
  for (let t = 0; t < 300 && bc > 0; t++){ const sh = ctlShuffle(names.slice()); let i = 0; const gs = sizes.map(s => { const g = sh.slice(i, i + s); i += s; return g; }); const cc = cost(gs); if (cc < bc){ bc = cc; best = gs; } }
  const c = seatCls(ro.id); if (!isObj(c.rg)) c.rg = {};
  c.rg.last = [best].concat(Array.isArray(c.rg.last) ? c.rg.last : []).slice(0, 3); c.rg.cur = best; c.rg.at = ctlToday(); saveSoon();
  ctlRenderMain(); ctlSay(`${best.length} groups made`);
}
function ctlGroupsHTML(){
  const ro = ctlRoster(), o = ctlOpts();
  if (!ro) return ctlEmpty('No class lists yet', 'Random groups come from a class list. Add your class lists first.', '<button class="btn primary" data-ctl="rosters">Add class lists</button>');
  const c = seatCls(ro.id), abs = ctlAbsent(ro), N = seatNames(ro).filter(n => !ctlIsAbs(abs, n)).length, gs = isObj(c.rg) && Array.isArray(c.rg.cur) && c.rg.at === ctlToday() ? c.rg.cur : null, sizes = ctlGroupSizes(N, o);
  const seg = (k, vals, cur, lab) => `<span class="ctl-seg" role="group" aria-label="${esc(lab)}">${vals.map(v => `<button class="ctl-pill${+cur === v ? ' on' : ''}" data-ctl="gopt" data-k="${k}" data-v="${v}" aria-pressed="${+cur === v}">${v}</button>`).join('')}</span>`;
  const lo = Math.min(...sizes), hi = Math.max(...sizes);
  const bar = `<div class="ctl-gbar"><span class="ctl-seg" role="group" aria-label="Make groups by"><button class="ctl-pill${o.gmode !== 'count' ? ' on' : ''}" data-ctl="gopt" data-k="gmode" data-v="size">People per group</button><button class="ctl-pill${o.gmode === 'count' ? ' on' : ''}" data-ctl="gopt" data-k="gmode" data-v="count">Number of groups</button></span>
      ${o.gmode === 'count' ? seg('gcount', [2, 3, 4, 5, 6, 7, 8, 9, 10], o.gcount, 'Number of groups') : seg('gsize', [2, 3, 4, 5, 6], o.gsize, 'People per group')}
      <span class="ctl-note">${N} student${N === 1 ? '' : 's'}${abs.length ? ` (${abs.length} absent left out)` : ''} → ${sizes.length} group${sizes.length === 1 ? '' : 's'} of ${lo === hi ? lo : lo + '–' + hi}</span><span class="ctl-grow"></span>
      <button class="btn primary" data-ctl="groups-go" title="Make new groups (R)">${gs ? 'Shuffle again' : 'Make groups'}</button></div>`;
  if (!gs) return bar + ctlEmpty('Make groups for ' + ctlClsName(ro), 'Groups mix students who haven’t just sat or worked together. Students marked absent today are left out.', '');
  const cols = ctlCols(gs.length, Math.max(...gs.map(g => g.length)), Math.min(16, gs.reduce((a, g) => a + Math.max(...g.map(x => String(x).length)), 0) / gs.length));
  return bar + `<div class="ctl-grid" style="--cols:${cols}">${gs.map((g, i) => `<div class="ctl-card ctl-gcard"><div class="ctl-card-h"><span>Group ${i + 1}</span></div><ul>${g.map(n => `<li data-fit>${esc(n)}</li>`).join('')}</ul></div>`).join('')}</div>`;
}

/* --- work mode sign --- */
function ctlModeHTML(){
  const o = ctlOpts(), m = CTL_MODES.find(x => x.k === o.mode), own = o.mode === 'own';
  const pick = `<div class="ctl-modes">${CTL_MODES.map(x => `<button class="ctl-pill${o.mode === x.k ? ' on' : ''}" data-ctl="mode" data-k="${x.k}" aria-pressed="${o.mode === x.k}"><i style="background:${x.c}"></i>${esc(x.n)}</button>`).join('')}<button class="ctl-pill${own ? ' on' : ''}" data-ctl="mode" data-k="own" aria-pressed="${own}">Your own words</button></div>`;
  if (own) return pick + `<div class="ctl-sign" style="--c:#f5f5f7"><input class="ctl-own" id="ctl-own" maxlength="60" placeholder="Type your sign" aria-label="Your sign" value="${esc(o.custom)}"></div>`;
  if (!m) return pick + ctlEmpty('Pick a work mode', 'It shows as a big sign. Picking one also sets the noise meter’s limit to suit it.', '');
  return pick + `<div class="ctl-sign" style="--c:${m.c}"><svg viewBox="0 0 24 24" aria-hidden="true">${m.ic}</svg><div class="ctl-sign-n">${esc(m.n)}</div><div class="ctl-sign-s">${esc(m.sub)}</div><div class="ctl-vl" aria-label="Voice level ${m.v}">Voice level ${m.v}</div></div>`;
}
function ctlModeSet(k){
  const o = ctlOpts(); o.mode = o.mode === k && k !== 'own' ? '' : k;
  const m = CTL_MODES.find(x => x.k === o.mode); if (m) o.limit = CTL_LIMIT[m.v];
  saveSoon(); ctlRenderMain(); ctlStrip(); if (o.mode === 'own'){ const i = $('#ctl-own'); if (i) i.focus(); }
}

/* --- timer: keeps running while another tool shows --- */
function ctlTimerLeft(){ const T = CTL.tm; if (!T) return 0; return T.total - T.acc - (T.running ? (Date.now() - T.since) / 1000 : 0); }
function ctlTimerSet(sec){ ctlTimerStop(); const o = ctlOpts(); o.mins = sec / 60; saveSoon(); CTL.tm = {total:sec, acc:0, since:0, running:false, done:false, id:null}; ctlTimerUI(); }
function ctlTimerToggle(){
  const T = CTL.tm || (ctlTimerSet(ctlOpts().mins * 60), CTL.tm);
  if (T.running){ T.acc += (Date.now() - T.since) / 1000; T.running = false; clearInterval(T.id); ctlSay('Timer paused'); }
  else { T.since = Date.now(); T.running = true; T.id = setInterval(ctlTimerTick, 250); if (typeof bdAudio === 'function') bdAudio(); ctlSay('Timer running'); }
  ctlTimerUI(); ctlStrip();
}
function ctlTimerAdd(min){ const T = CTL.tm; if (!T) return; T.total = Math.max(0, T.total + min * 60); if (ctlTimerLeft() > 0) T.done = false; ctlTimerUI(); ctlStrip(); }
function ctlTimerStop(){ if (CTL.tm) clearInterval(CTL.tm.id); CTL.tm = null; }
function ctlTimerTick(){
  const T = CTL.tm; if (!T) return;
  if (!T.done && ctlTimerLeft() <= 0){ T.done = true; ctlSay('Time is up');
    try { const ctx = typeof bdAudio === 'function' && bdAudio(); if (ctx) [784, 988, 1175].forEach((f, i) => bdTone(ctx, {f, t:i * 0.18, dur:0.4, vol:0.2})); } catch {} }
  ctlTimerUI(); ctlStrip();
}
function ctlTimerHTML(){
  const o = ctlOpts();
  return `<div class="ctl-tm"><svg class="ctl-ring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" stroke="rgba(255,255,255,.12)"/><circle id="ctl-arc" cx="50" cy="50" r="44" transform="rotate(-90 50 50)" stroke-linecap="round" pathLength="100"/></svg>
      <div class="ctl-tm-side"><div class="ctl-time" id="ctl-time" role="timer" aria-live="off"></div>
        <div class="ctl-tm-btns"><button class="btn primary" id="ctl-go" data-ctl="t-go" title="Start or pause (Space)"></button><button class="btn" data-ctl="t-add" data-v="-1" title="One minute less (−)">−1 min</button><button class="btn" data-ctl="t-add" data-v="1" title="One minute more (+)">+1 min</button><button class="btn" data-ctl="t-reset">Reset</button></div>
        <div class="ctl-tm-pre">${[1, 2, 3, 5, 10, 15, 20].map(m => `<button class="ctl-pill${!CTL.tm && +o.mins === m ? ' on' : ''}" data-ctl="t-set" data-v="${m * 60}">${m} min</button>`).join('')}<input class="ctl-tin" id="ctl-tin" placeholder="m:ss" aria-label="Other time, minutes and seconds"><button class="ctl-pill" data-ctl="t-own">Set</button></div></div></div>`;
}
function ctlTimerUI(){
  const t = $('#ctl-time'); if (!t) return;
  const o = ctlOpts(), T = CTL.tm, total = T ? T.total : o.mins * 60, left = T ? ctlTimerLeft() : total, over = left <= 0 && !!T;
  t.textContent = (over && left < -0.5 ? '+' : '') + ctlFmt(Math.abs(over ? Math.min(0, left) : left) + (over ? 0 : 0.49)); t.classList.toggle('over', over);
  t.setAttribute('aria-label', over ? 'Time is up' : ctlFmt(left) + ' left');
  const arc = $('#ctl-arc'), frac = total > 0 ? Math.max(0, Math.min(1, left / total)) : 0;
  if (arc){ arc.setAttribute('stroke', over ? '#ff453a' : left <= 30 && T ? '#ff9f0a' : '#0a84ff'); arc.setAttribute('stroke-dasharray', `${(over ? 100 : frac * 100).toFixed(2)} 100`); }
  const g = $('#ctl-go'); if (g) g.textContent = T && T.running ? 'Pause' : T && (T.acc > 0 || T.done) ? 'Resume' : 'Start';
}
function ctlTimerOwn(){
  const i = $('#ctl-tin'); if (!i) return; const v = i.value.trim(), m = v.match(/^(\d{1,3})(?::(\d{1,2}))?$/);
  if (!m || (+m[1] === 0 && !+(m[2] || 0))){ toast('Type a time like 7 or 2:30', 'error'); return; }
  ctlTimerSet(+m[1] * 60 + +(m[2] || 0)); ctlRenderMain();
}

/* --- noise meter: measured here only, nothing recorded or sent --- */
async function ctlMicStart(){
  if (CTL.mic) return;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){ toast('This browser can’t use a microphone here', 'error'); return; }
  let stream; try { stream = await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false, noiseSuppression:false, autoGainControl:false}, video:false}); }
  catch (e){ toast(e && e.name === 'NotAllowedError' ? 'The microphone is blocked. Allow it in the browser’s address bar, then try again.' : 'No microphone was found', 'error'); ctlNoiseUI(); return; }
  if (!CTL.open){ stream.getTracks().forEach(t => t.stop()); return; }
  const C = window.AudioContext || window.webkitAudioContext, ctx = new C(), src = ctx.createMediaStreamSource(stream), an = ctx.createAnalyser(); an.fftSize = 2048; src.connect(an);
  CTL.mic = {stream, ctx, an, buf:new Float32Array(an.fftSize), lvl:0, peak:0, over:0, loud:false, raf:0};
  const loop = () => { const M = CTL.mic; if (!M) return; M.an.getFloatTimeDomainData(M.buf); let s = 0; for (let i = 0; i < M.buf.length; i++) s += M.buf[i] * M.buf[i];
    const db = 20 * Math.log10(Math.sqrt(s / M.buf.length) + 1e-9), sens = ctlOpts().sens; // about -75 dB (silent room) to -15 dB (shouting) maps to 0-100
    const v = Math.max(0, Math.min(100, (db + 75 + (sens - 50) * 0.4) / 60 * 100));
    M.lvl += (v - M.lvl) * (v > M.lvl ? 0.35 : 0.06); M.peak = Math.max(M.lvl, M.peak - 0.15);
    const lim = ctlOpts().limit; M.over = M.lvl > lim ? M.over + 1 : Math.max(0, M.over - 2); const loud = M.over > 45; // over the limit for about 3/4 of a second
    if (loud !== M.loud){ M.loud = loud; if (loud) ctlSay('Too loud'); }
    ctlNoiseDraw(); M.raf = requestAnimationFrame(loop); };
  loop(); ctlNoiseUI(); ctlStrip();
}
function ctlMicStop(){ const M = CTL.mic; if (!M) return; cancelAnimationFrame(M.raf); M.stream.getTracks().forEach(t => t.stop()); try { M.ctx.close(); } catch {} CTL.mic = null; ctlNoiseUI(); ctlStrip(); }
function ctlNoiseHTML(){
  const o = ctlOpts(), m = CTL_MODES.find(x => x.k === o.mode);
  return `<div class="ctl-nz"><div class="ctl-nz-word" id="ctl-nz-word"></div>
      <div class="ctl-meter" id="ctl-meter"><div class="ctl-meter-fill" id="ctl-mfill"></div><div class="ctl-meter-pk" id="ctl-mpk"></div><div class="ctl-meter-lim" id="ctl-mlim" style="left:${o.limit}%"><span>Limit</span></div></div>
      <div class="ctl-nz-row"><button class="btn primary" id="ctl-mic" data-ctl="mic"></button>
        <label class="ctl-rng">Limit<input type="range" min="10" max="95" value="${o.limit}" data-ctlr="limit" aria-label="Noise limit"></label>
        <label class="ctl-rng">Sensitivity<input type="range" min="0" max="100" value="${o.sens}" data-ctlr="sens" aria-label="Microphone sensitivity"></label></div>
      <p class="ctl-note">${m ? `The limit suits ${esc(m.n)} (voice level ${m.v}). ` : ''}The sound is measured on this computer only. Nothing is recorded, saved or sent, and the microphone turns off when you stop or close.</p></div>`;
}
function ctlNoiseUI(){ const b = $('#ctl-mic'); if (b) b.textContent = CTL.mic ? 'Stop listening' : 'Start listening'; ctlNoiseDraw(); }
function ctlNoiseDraw(){
  const M = CTL.mic, lim = ctlOpts().limit, f = $('#ctl-mfill'), w = $('#ctl-nz-word');
  if (f){ const v = M ? M.lvl : 0; f.style.width = v.toFixed(1) + '%'; f.style.background = M && M.loud ? '#ff453a' : v > lim * 0.8 ? '#ff9f0a' : '#30d158'; const p = $('#ctl-mpk'); if (p) p.style.left = (M ? M.peak : 0).toFixed(1) + '%'; }
  if (w){ const k = !M ? '' : M.loud ? 'Too loud' : M.lvl > lim * 0.8 ? 'Getting loud' : 'Just right'; if (w.textContent !== k){ w.textContent = k || 'Not listening'; w.className = 'ctl-nz-word' + (M && M.loud ? ' loud' : M && M.lvl > lim * 0.8 ? ' warn' : M ? ' ok' : ''); } }
  const r = $('#ctl-root'); if (r) r.classList.toggle('ctl-loud', !!(M && M.loud));
  const sm = $('#ctl-sm-fill'); if (sm && M){ sm.style.width = M.lvl.toFixed(0) + '%'; sm.style.background = M.loud ? '#ff453a' : '#30d158'; }
}

/* --- the strip along the bottom: the work mode, timer and noise meter while another tool shows --- */
function ctlStrip(){
  const el = $('#ctl-strip'); if (!el) return; const o = ctlOpts(), m = CTL_MODES.find(x => x.k === o.mode), T = CTL.tm, bits = [];
  if (o.tool !== 'mode' && (m || (o.mode === 'own' && o.custom))) bits.push(`<button class="ctl-chip" data-ctl="tool" data-k="mode"><i style="background:${m ? m.c : '#f5f5f7'}"></i>${esc(m ? m.n : o.custom)}</button>`);
  if (o.tool !== 'timer' && T){ const left = ctlTimerLeft(); bits.push(`<button class="ctl-chip${left <= 0 ? ' over' : ''}" data-ctl="tool" data-k="timer"><b>${left <= 0 ? 'Time is up' : ctlFmt(left + 0.49)}</b>${T.running ? '' : ' paused'}</button>`); }
  if (o.tool !== 'noise' && CTL.mic) bits.push(`<button class="ctl-chip" data-ctl="tool" data-k="noise">Noise <span class="ctl-sm"><span id="ctl-sm-fill"></span></span></button>`);
  el.innerHTML = bits.join(''); el.hidden = !bits.length;
}

/* --- input --- */
function ctlClick(e){
  const b = e.target.closest('[data-ctl]'); if (!b) return; const a = b.dataset.ctl, o = ctlOpts();
  if (a === 'close') return ctlClose();
  if (a === 'full') return ctlFull();
  if (a === 'tool'){ o.tool = b.dataset.k; saveSoon(); ctlRender(); const t = $('#ctl-root .ctl-tab.on'); if (t) t.focus(); return; }
  if (a === 'cls'){ o.cls = b.dataset.id; saveSoon(); ctlRender(); const t = $(`#ctl-root [data-ctl="cls"][data-id="${CSS.escape(o.cls)}"]`); if (t) t.focus(); return; }
  if (a === 'rosters'){ ctlClose(); return ACT.rosters(); }
  if (a === 'seating'){ ctlClose(); return seatOpen(b.dataset.id); }
  if (a === 'lead-next') return ctlLeadNext(b.dataset.t);
  if (a === 'lead-set') return ctlLeadSet(b.dataset.t, b.dataset.n);
  if (a === 'gopt'){ const k = b.dataset.k; o[k] = k === 'gmode' ? b.dataset.v : +b.dataset.v; saveSoon(); return ctlRenderMain(); }
  if (a === 'groups-go') return ctlMakeGroups();
  if (a === 'mode') return ctlModeSet(b.dataset.k);
  if (a === 't-go') return ctlTimerToggle();
  if (a === 't-add') return ctlTimerAdd(+b.dataset.v);
  if (a === 't-set'){ ctlTimerSet(+b.dataset.v); return ctlRenderMain(); }
  if (a === 't-reset'){ ctlTimerStop(); ctlRenderMain(); return ctlStrip(); }
  if (a === 't-own') return ctlTimerOwn();
  if (a === 'mic') return CTL.mic ? ctlMicStop() : ctlMicStart();
}
function ctlInput(e){
  const t = e.target, o = ctlOpts();
  if (t.dataset.ctlr){ o[t.dataset.ctlr] = +t.value; saveSoon(); const l = $('#ctl-mlim'); if (l) l.style.left = o.limit + '%'; ctlNoiseDraw(); return; }
  if (t.id === 'ctl-own'){ o.custom = t.value; saveSoon(); }
}
function ctlKeyDown(e){
  if (!CTL.open || $('.modal-bg, dialog[open]') && !$('#ctl-root').contains(document.activeElement)) return;
  const typing = /^(INPUT|TEXTAREA)$/.test((e.target && e.target.tagName) || '') && e.target.type !== 'range';
  if (e.key === 'Escape'){ if (typing){ e.target.blur(); } else if (!document.fullscreenElement) ctlClose(); else document.exitFullscreen().catch(() => {}); e.preventDefault(); e.stopPropagation(); return; }
  if (typing){ if (e.key === 'Enter' && e.target.id === 'ctl-tin'){ e.preventDefault(); ctlTimerOwn(); } e.stopPropagation(); return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const o = ctlOpts(), n = +e.key;
  if (n >= 1 && n <= CTL_TOOLS.length){ o.tool = CTL_TOOLS[n - 1][0]; saveSoon(); ctlRender(); }
  else if (e.key === 'f' || e.key === 'F') ctlFull();
  else if (o.tool === 'timer' && e.key === ' ' && !(e.target.closest && e.target.closest('button'))) ctlTimerToggle();
  else if (o.tool === 'timer' && (e.key === '+' || e.key === '=')) ctlTimerAdd(1);
  else if (o.tool === 'timer' && (e.key === '-' || e.key === '−')) ctlTimerAdd(-1);
  else if (o.tool === 'groups' && (e.key === 'r' || e.key === 'R')) ctlMakeGroups();
  else return;
  e.preventDefault(); e.stopPropagation();
}

function ctlStyle(){
  if ($('#ctl-style')) return;
  const st = document.createElement('style'); st.id = 'ctl-style';
  st.textContent = `#ctl-root{position:fixed;inset:0;z-index:2001;background:#14171c;color:#fff;display:flex;flex-direction:column;font-family:inherit;transition:box-shadow .3s}
#ctl-root.ctl-loud{box-shadow:inset 0 0 0 10px #ff453a}
#ctl-root .ctl-top{display:flex;align-items:center;gap:12px;padding:12px 20px;flex-wrap:wrap}
#ctl-root .ctl-title{font-size:17px;font-weight:600;color:rgba(255,255,255,.75)}
#ctl-root .ctl-grow{flex:1}
#ctl-root .btn{min-height:44px;padding:9px 20px;border-radius:999px;font-size:16px;font-weight:600;background:rgba(255,255,255,.1);color:#fff;border:.5px solid rgba(255,255,255,.2);cursor:pointer}
#ctl-root .btn:hover{background:rgba(255,255,255,.18)}
#ctl-root .btn.primary{background:#0a84ff;border-color:#0a84ff}
#ctl-root button:focus-visible,#ctl-root input:focus-visible{outline:3px solid #64d2ff;outline-offset:2px}
#ctl-root .ctl-tabs{display:flex;gap:4px;background:rgba(255,255,255,.08);border-radius:999px;padding:4px}
#ctl-root .ctl-tab{border:0;background:none;color:rgba(255,255,255,.8);font-family:inherit;font-weight:600;font-size:16px;padding:9px 16px;border-radius:999px;cursor:pointer;min-height:40px}
#ctl-root .ctl-tab:hover{color:#fff;background:rgba(255,255,255,.08)}
#ctl-root .ctl-tab.on{background:#fff;color:#14171c}
#ctl-root .ctl-cls{display:flex;gap:6px;padding:0 20px 6px;flex-wrap:wrap}
#ctl-root .ctl-pill{border:.5px solid rgba(255,255,255,.25);background:rgba(255,255,255,.06);color:#fff;font-family:inherit;font-weight:600;font-size:15px;padding:7px 14px;border-radius:999px;cursor:pointer;min-height:38px;display:inline-flex;align-items:center;gap:8px}
#ctl-root .ctl-pill:hover{background:rgba(255,255,255,.14)}
#ctl-root .ctl-pill.on{background:#fff;color:#14171c;border-color:#fff}
#ctl-root .ctl-pill i{width:12px;height:12px;border-radius:50%;display:inline-block}
#ctl-root .ctl-seg{display:inline-flex;gap:4px;flex-wrap:wrap}
#ctl-root .ctl-main{flex:1;min-height:0;display:flex;flex-direction:column;padding:8px 20px 16px;gap:12px}
#ctl-root .ctl-h h2{margin:0;font-size:clamp(24px,4vh,40px);font-weight:700}
#ctl-root .ctl-h h2 span{font-weight:500;color:rgba(255,255,255,.65);font-size:.6em;margin-left:10px}
#ctl-root .ctl-note{margin:4px 0 0;color:rgba(255,255,255,.65);font-size:15px}
#ctl-root .ctl-grid{flex:1;min-height:0;display:grid;grid-template-columns:repeat(var(--cols),minmax(0,1fr));grid-auto-rows:minmax(0,1fr);gap:12px}
#ctl-root .ctl-card{background:rgba(255,255,255,.07);border:.5px solid rgba(255,255,255,.14);border-radius:18px;padding:12px 16px;display:flex;flex-direction:column;min-height:0;min-width:0;overflow:hidden}
#ctl-root .ctl-card-h{display:flex;align-items:center;justify-content:space-between;gap:8px;color:rgba(255,255,255,.7);font-size:clamp(15px,2.2vh,22px);font-weight:600}
#ctl-root .ctl-mini{border:.5px solid rgba(255,255,255,.25);background:none;color:rgba(255,255,255,.8);font-family:inherit;font-weight:500;font-size:13px;padding:4px 10px;border-radius:999px;cursor:pointer}
#ctl-root .ctl-mini:hover{background:rgba(255,255,255,.12);color:#fff}
#ctl-root .ctl-lead{flex:1;display:flex;align-items:center;gap:.3em;min-height:0;color:#ffd60a}
#ctl-root .ctl-lead svg{width:clamp(24px,5vh,48px);flex:none;fill:#ffd60a}
#ctl-root .ctl-lead span{font-size:clamp(28px,9vh,110px);font-weight:700;line-height:1.05;overflow:hidden;min-width:0;max-height:100%;overflow-wrap:normal;word-break:keep-all}
#ctl-root .ctl-others{display:flex;flex-wrap:wrap;gap:4px 6px}
#ctl-root .ctl-nm{border:0;background:none;color:rgba(255,255,255,.75);font-family:inherit;font-weight:500;font-size:clamp(14px,2.2vh,22px);padding:2px 6px;border-radius:8px;cursor:pointer;text-align:left}
#ctl-root .ctl-nm:hover{background:rgba(255,255,255,.1);color:#fff}
#ctl-root .ctl-nm.abs{color:rgba(255,255,255,.4);text-decoration:line-through}
#ctl-root .ctl-nm i{font-style:normal;font-size:.75em;text-decoration:none}
#ctl-root .ctl-gbar{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
#ctl-root .ctl-gcard ul{list-style:none;margin:6px 0 0;padding:0;flex:1;display:flex;flex-direction:column;justify-content:space-evenly;min-height:0}
#ctl-root .ctl-gcard li{flex:none;padding-left:.7em;text-indent:-.7em;font-size:clamp(18px,4.6vh,56px);font-weight:600;line-height:1.15;overflow:hidden;min-width:0;word-break:keep-all;overflow-wrap:normal}
#ctl-root .ctl-empty{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:10px}
#ctl-root .ctl-empty h2{margin:0;font-size:clamp(24px,4vh,40px)}
#ctl-root .ctl-empty p{margin:0 0 8px;max-width:640px;color:rgba(255,255,255,.7);font-size:18px}
#ctl-root .ctl-modes{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}
#ctl-root .ctl-sign{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;color:var(--c);min-height:0}
#ctl-root .ctl-sign svg{width:min(22vh,22vw);fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
#ctl-root .ctl-sign-n{font-size:clamp(56px,16vh,200px);font-weight:800;line-height:1;letter-spacing:-.02em}
#ctl-root .ctl-sign-s{font-size:clamp(20px,4.5vh,48px);color:#fff;margin-top:2vh;max-width:90vw}
#ctl-root .ctl-vl{margin-top:2vh;font-size:clamp(16px,2.6vh,28px);font-weight:700;border:2px solid currentColor;border-radius:999px;padding:4px 18px}
#ctl-root .ctl-own{width:min(1100px,92vw);background:none;border:0;border-bottom:2px dashed rgba(255,255,255,.3);color:#fff;font-family:inherit;font-weight:800;font-size:clamp(44px,12vh,150px);text-align:center;line-height:1.15}
#ctl-root .ctl-own::placeholder{color:rgba(255,255,255,.3)}
#ctl-root .ctl-tm{flex:1;display:flex;align-items:center;justify-content:center;gap:5vw;min-height:0}
#ctl-root .ctl-ring{width:min(48vh,38vw);height:min(48vh,38vw);flex:none}
#ctl-root .ctl-ring circle{fill:none;stroke-width:9;transition:stroke-dasharray .25s linear}
#ctl-root .ctl-time{font-size:clamp(80px,24vh,280px);font-weight:700;line-height:1;font-variant-numeric:tabular-nums;letter-spacing:-.02em}
#ctl-root .ctl-time.over{color:#ff453a}
#ctl-root .ctl-tm-btns,#ctl-root .ctl-tm-pre{display:flex;gap:8px;flex-wrap:wrap;margin-top:3vh;align-items:center}
#ctl-root .ctl-tin{width:5.5em;min-height:38px;border-radius:999px;border:.5px solid rgba(255,255,255,.3);background:rgba(255,255,255,.06);color:#fff;font-family:inherit;font-weight:600;font-size:15px;padding:0 12px}
#ctl-root .ctl-nz{flex:1;display:flex;flex-direction:column;justify-content:center;gap:3vh;max-width:1200px;width:100%;margin:0 auto}
#ctl-root .ctl-nz-word{font-size:clamp(48px,13vh,160px);font-weight:800;text-align:center;line-height:1;color:rgba(255,255,255,.35)}
#ctl-root .ctl-nz-word.ok{color:#30d158}#ctl-root .ctl-nz-word.warn{color:#ff9f0a}#ctl-root .ctl-nz-word.loud{color:#ff453a}
#ctl-root .ctl-meter{position:relative;height:clamp(60px,12vh,120px);border-radius:24px;background:rgba(255,255,255,.08);overflow:hidden}
#ctl-root .ctl-meter-fill{position:absolute;inset:0 auto 0 0;width:0;border-radius:24px}
#ctl-root .ctl-meter-pk{position:absolute;top:10%;bottom:10%;width:3px;background:rgba(255,255,255,.6);left:0}
#ctl-root .ctl-meter-lim{position:absolute;top:0;bottom:0;width:4px;margin-left:-2px;background:#fff}
#ctl-root .ctl-meter-lim span{position:absolute;top:4px;left:8px;font-size:14px;font-weight:700;color:#fff}
#ctl-root .ctl-nz-row{display:flex;gap:24px;align-items:center;flex-wrap:wrap;justify-content:center}
#ctl-root .ctl-rng{display:flex;align-items:center;gap:10px;font-size:16px;color:rgba(255,255,255,.8)}
#ctl-root .ctl-rng input{width:200px;accent-color:#0a84ff}
#ctl-root .ctl-nz .ctl-note{text-align:center}
#ctl-root .ctl-strip{display:flex;gap:10px;justify-content:center;padding:0 20px 14px}
#ctl-root .ctl-strip[hidden]{display:none}
#ctl-root .ctl-chip{border:0;background:rgba(255,255,255,.1);color:#fff;font-family:inherit;font-weight:600;font-size:clamp(16px,2.6vh,26px);padding:8px 18px;border-radius:999px;display:inline-flex;align-items:center;gap:10px;cursor:pointer;font-variant-numeric:tabular-nums}
#ctl-root .ctl-chip.over{background:#ff453a}
#ctl-root .ctl-chip i{width:14px;height:14px;border-radius:50%}
#ctl-root .ctl-sm{width:120px;height:12px;border-radius:6px;background:rgba(255,255,255,.15);overflow:hidden;display:inline-block}
#ctl-root .ctl-sm span{display:block;height:100%;width:0}
@media (max-width:700px){#ctl-root .ctl-top{padding:10px 12px;gap:8px}#ctl-root .ctl-tabs{order:3;width:100%;overflow-x:auto}#ctl-root .ctl-tab{padding:8px 12px;font-size:14px;white-space:nowrap;flex:none}#ctl-root .ctl-grid{display:flex;flex-direction:column;overflow-y:auto}#ctl-root .ctl-card{flex:none}#ctl-root .ctl-lead{flex:none;padding:10px 0}#ctl-root .ctl-lead span{font-size:34px}#ctl-root .ctl-gcard ul{flex:none}#ctl-root .ctl-gcard li{font-size:24px}#ctl-root .ctl-h h2 span{display:block;margin:4px 0 0}#ctl-root .ctl-main{padding:6px 12px 12px}#ctl-root .ctl-grid{--cols:1!important;grid-auto-rows:auto;overflow-y:auto}#ctl-root .ctl-tm{flex-direction:column}#ctl-root .ctl-ring{width:40vw;height:40vw}#ctl-root .ctl-rng input{width:140px}}`;
  document.head.appendChild(st);
}

Object.assign(ACT, {
  'seat-leaders':() => { const ro = typeof seatRoster === 'function' ? seatRoster() : null; seatClose(); ctlOpen('lead', ro && ro.id); },
  'class-tools':b => ctlOpen(b && b.dataset && b.dataset.k, b && b.dataset && b.dataset.id),
});
