/* ---------- Review games ----------
   Build a game once from the question bank (or the current test), then play it on the projector as a
   category board, a speed quiz or a team race, or export it for Kahoot, Blooket or Gimkit.
   Games live in S.games; scores during play live in GM.play and are never saved. */
const GM_TEAMS = [['Protons', '#2563eb'], ['Neutrons', '#e11d48'], ['Electrons', '#059669'], ['Photons', '#d97706'], ['Quarks', '#7c3aed'], ['Muons', '#0891b2'], ['Gluons', '#db2777'], ['Bosons', '#65a30d']];
const GM_MAX_TEAMS = 8;
const GM_MODES = [
  ['board', 'Category board', 'Teams pick a category and a point value. Harder questions are worth more.'],
  ['quiz', 'Speed quiz', 'Every team answers each question before the clock runs out.'],
  ['race', 'Team race', 'Right answers move a team toward the finish line. Harder questions move it further.']];
const GM_MODE_SHORT = {board:'Pick a tile. Harder ones are worth more.', quiz:'Every team answers every question.', race:'Right answers move teams to the finish.'};
const GM_MODE_IC = {
  board:'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M3 9h18M9 4v16M15 4v16M3 14.5h18"/></svg>',
  quiz:'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9.5 2.8h5M12 2.8V5"/></svg>',
  race:'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 20V4M4 5h12l-2.5 3.5L16 12H4"/><path d="M19 20h-9"/></svg>'};
const GM_LOCK_IC = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3M12 14.5v2.5"/></svg>';
const GM_CHAL_IC = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="6.5" cy="7" r="2.5"/><path d="M2.5 19v-2a4 4 0 0 1 8 0v2"/><circle cx="15" cy="6" r="1.8"/><circle cx="19.5" cy="6" r="1.8"/><circle cx="17.2" cy="11" r="1.8"/><path d="M13 19v-1.5a3 3 0 0 1 3-3h2.5a3 3 0 0 1 3 3V19"/></svg>';
const GM_CIRCUIT_IC = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><path d="M10 6.5h4M17.5 10v4M14 17.5h-4M6.5 14v-4"/></svg>';
const GM_HEAT_ROWS = {3:['mild', 'medium', 'spicy'], 4:['mild', 'medium', 'medium', 'spicy'], 5:['mild', 'mild', 'medium', 'spicy', 'spicy'], 6:['mild', 'mild', 'medium', 'medium', 'spicy', 'spicy']};
const GM_TYPES = ['multiple-choice', 'true-false', 'multi-select', 'numerical', 'fill-blank', 'short-answer'];
// A one-unit game splits the unit into categories by kind of question
const GM_KINDS = [['calc', 'Calculations', q => q.type === 'numerical'], ['concept', 'Concepts', q => q.type === 'multiple-choice' || q.type === 'multi-select'], ['tf', 'True or false', q => q.type === 'true-false'], ['fill', 'Fill in the blank', q => q.type === 'fill-blank'], ['short', 'Explain it', q => q.type === 'short-answer']];
const gmKindOk = (q, k) => { const K = k && GM_KINDS.find(x => x[0] === k); return !K || K[2](q); };
const GM = {play:null, bg:[], prevFocus:null, tick:null, escAt:0};
const gmList = () => (S.games = Array.isArray(S.games) ? S.games : []);
const gmCur = () => gmList().find(g => g.id === S.ui.gameId) || null;
const gmById = id => gmList().find(g => g.id === id) || null;
const gmPts = (g, r) => (r + 1) * (+g.opts.step || 100);
const gmQ = t => { const q = t && t.q ? S.bank.find(q => q.id === t.q) || null : null; return qTest(q) ? null : q; };
function gmNorm(g){
  g.opts = Object.assign({timer:30, step:100, doubles:1, lose:false, quick:true, finish:12, sound:true}, g.opts || {});
  g.rows = Math.max(3, Math.min(6, Math.round(+g.rows) || 5));
  g.mode = ['board', 'quiz', 'race', 'relay', 'bus'].includes(g.mode) ? g.mode : 'board';
  g.teams = Array.isArray(g.teams) && g.teams.length ? g.teams.slice(0, GM_MAX_TEAMS) : g.mode === 'relay' ? rlTeams(8) : GM_TEAMS.slice(0, 3).map(([name, color]) => ({name, color}));
  g.cats = (Array.isArray(g.cats) ? g.cats : []).slice(0, 6).map(c => ({name:c.name || 'Category', topic:c.topic || '', kind:c.kind || '', tiles:Array.from({length:g.rows}, (_, r) => (c.tiles || [])[r] || null)}));
  if (g.mode === 'relay') rlNorm(g);
  if (g.mode === 'bus') busNorm(g);
  return g;
}
function gmFits(q, quick){
  if (!q || q.retired || qTest(q) || !GM_TYPES.includes(q.type) || (q.data && q.data.on)) return false;
  if (!quick) return true;
  if (q.type === 'short-answer' || (q.type === 'numerical' && (q.parts || []).length > 2) || (q.type === 'fill-blank' && (String(q.stem || '').match(/\[\[/g) || []).length > 2)) return false;
  return String(q.stem || '').replace(/<[^>]+>/g, '').length <= 300;
}
function gmTopics(quick){ const c = {}; S.bank.forEach(q => { if (gmFits(q, quick)){ const t = q.topic || 'General'; c[t] = (c[t] || 0) + 1; } }); return Object.entries(c).sort((a, b) => unitSort(a[0], b[0])); }
function gmPickTiles(topic, rows, quick, used, rng, kind){
  const heats = GM_HEAT_ROWS[rows] || GM_HEAT_ROWS[5], pool = S.bank.filter(q => (q.topic || 'General') === topic && gmFits(q, quick) && gmKindOk(q, kind));
  const rank = {mild:0, medium:1, spicy:2};
  const picks = heats.map(h => {
    let c = pool.filter(q => !used.has(q.id) && heatOf(q) === h);
    if (!c.length) c = pool.filter(q => !used.has(q.id));
    if (!c.length) return null;
    const q = c[Math.floor(rng() * c.length)]; used.add(q.id); return q;
  });
  // easiest at the top, whatever the fallbacks picked
  const got = picks.filter(Boolean).sort((a, b) => (rank[heatOf(a)] ?? 1) - (rank[heatOf(b)] ?? 1));
  return heats.map((_, r) => got[r] ? {q:got[r].id} : null);
}
function gmFill(g, topics, keep){
  const rng = mulberry32((Math.random() * 4294967296) >>> 0), used = new Set();
  if (keep) g.cats.forEach(c => c.tiles.forEach(t => { if (t && t.q) used.add(t.q); }));
  if (topics) g.cats = topics.map(t => ({name:t, topic:t, tiles:Array(g.rows).fill(null)}));
  g.cats.forEach(c => {
    if (!c.topic) return;
    const fresh = gmPickTiles(c.topic, g.rows, g.opts.quick, used, rng, c.kind);
    c.tiles = c.tiles.map((t, r) => keep && t ? t : fresh[r] || (keep ? t : null));
  });
}
function gmMake(name, topics, rows){
  const g = gmNorm({id:'gm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name, created:new Date().toISOString(), rows:rows || 5});
  if (homeCourse()) g.opts.level = homeCourse();
  if (topics && topics.length) gmFill(g, topics.slice(0, 6));
  gmList().unshift(g); return g;
}
function gmUnitKinds(topic, quick){ const pool = S.bank.filter(q => (q.topic || 'General') === topic && gmFits(q, quick)); return GM_KINDS.filter(k => pool.filter(k[2]).length >= 2); }
function gmFillUnit(g, topic){
  const kinds = gmUnitKinds(topic, g.opts.quick).slice(0, 6);
  if (kinds.length < 2){ gmFill(g, [topic]); return; }
  g.cats = kinds.map(k => ({name:k[1], topic, kind:k[0], tiles:Array(g.rows).fill(null)})); gmFill(g, null);
}
function gmFromTest(){
  if (S.dirty) regen();
  const items = (S.gen[0] ? S.gen[0].sections.flatMap(s => s.items) : []).filter(it => GM_TYPES.includes(it.type) && !(it.q && it.q.data && it.q.data.on));
  if (!items.length){ toast('The current test has no questions that work in a game', 'error'); return null; }
  const by = {}; items.forEach(it => { const t = it.topic || 'General'; (by[t] = by[t] || []).push(it.id); });
  let groups = Object.keys(by).sort((a, b) => by[b].length - by[a].length).slice(0, 6).map(t => ({name:t, topic:t, kind:'', ids:by[t]}));
  // a one-unit test: categories are kinds of questions instead
  if (groups.length === 1){ const t = groups[0].topic, ks = GM_KINDS.map(k => ({name:k[1], topic:t, kind:k[0], ids:items.filter(it => k[2](it)).map(it => it.id)})).filter(x => x.ids.length); if (ks.length >= 2) groups = ks.slice(0, 6); }
  const rank = {mild:0, medium:1, spicy:2}, rows = Math.max(3, Math.min(6, Math.max(...groups.map(x => x.ids.length))));
  const g = gmMake((S.config.title || 'Test') + ' review', null, rows);
  g.cats = groups.map(x => ({name:x.name, topic:x.topic, kind:x.kind, tiles:Array.from({length:rows}, (_, r) => { const ids = x.ids.slice().sort((a, b) => (rank[heatOf(S.bank.find(q => q.id === a))] ?? 1) - (rank[heatOf(S.bank.find(q => q.id === b))] ?? 1)); return ids[r] ? {q:ids[r]} : null; })}));
  return gmNorm(g);
}
const gmCount = g => g.mode === 'bus' ? busQs(gmNorm(g)).length : g.mode === 'relay' ? rlCount(gmNorm(g)) : g.cats.reduce((a, c) => a + c.tiles.filter(Boolean).length, 0);
const gmSave = g => { if (g) g.updated = new Date().toISOString(); saveSoon(); };

/* ---------- Workspace ---------- */
function renderGames(){
  const root = $('#games-root'); if (!root) return;
  const g = gmCur(); if (g) gmNorm(g);
  root.innerHTML = g ? (g.mode === 'relay' ? rlEditorHTML(g) : g.mode === 'bus' ? busEditorHTML(g) : gmEditorHTML(g)) : gmHomeHTML();
}
function gmMini(g){
  const cols = Math.max(1, g.cats.length);
  return `<div class="gm-mini" style="--cols:${cols}" aria-hidden="true">${Array.from({length:g.rows * cols}, (_, i) => { const t = (g.cats[i % cols] || {tiles:[]}).tiles[Math.floor(i / cols)]; return `<span class="${t ? 'on' : ''}"></span>`; }).join('')}</div>`;
}
// Every kind of game, in one list: the empty page shows them big, the page with games shows them as a row to start a new one
function gmKinds(){
  return GM_MODES.map(([k, n, d]) => ({act:'gm-new', mode:k, ic:`<span class="gm-mode-ic gm-ic-${k}">${GM_MODE_IC[k]}</span>`, n, d, s:GM_MODE_SHORT[k] || d}))
    .concat([{act:'rl-new', ic:`<span class="gm-mode-ic gm-ic-relay">${RL_IC}</span>`, n:'Newton’s Relay', d:'Groups pass one whiteboard around, one job each. Points go by the order they finish.', s:'Groups pass a whiteboard, one job each.'},
      {act:'bus-new', ic:`<span class="gm-mode-ic gm-ic-bus">${BUS_IC}</span>`, n:'Bus race', d:'Students answer on their computers. Every right answer moves their group’s bus on the smartboard.', s:'Students answer on their computers.'},
      {act:'lk-new', ic:`<span class="gm-mode-ic gm-ic-lock">${GM_LOCK_IC}</span>`, n:'Lock code', d:'Students solve a few problems. Each right answer opens a lock on the board, and the last one springs the padlock.', s:'Answers open a padlock.'},
      {act:'ch-new', ic:`<span class="gm-mode-ic gm-ic-chal">${GM_CHAL_IC}</span>`, n:'Challenger round', d:'One student answers against the whole class, with three lifelines. A miss just passes the seat on, so nobody is out.', s:'One student vs the class.'},
      {act:'cr-new', ic:`<span class="gm-mode-ic gm-ic-circuit">${GM_CIRCUIT_IC}</span>`, n:'Answer circuit', d:'A printed sheet that checks itself: each answer points to the next problem, and right answers loop back to the start.', s:'A printed sheet that checks itself.'}]);
}
function gmHomeHTML(){
  const gs = gmList();
  if (gs.length) return `<div class="gm-wrap">
    <section class="gm-top"><div><h2>Review games</h2><p class="help m-0">Play on the projector with fresh numbers every time, or export to Kahoot, Blooket or Gimkit.</p></div>
      <div class="gm-top-btns"><button class="btn" data-act="gm-from-test" title="A category board with a category for each unit on the test you’re building">Make one from the current test</button><button class="btn" data-act="video-lab" title="Open a video and click the object frame by frame to get position, velocity and acceleration">Video lab</button></div></section>
    <section class="gm-new" aria-labelledby="gm-new-h"><h3 id="gm-new-h">Start a new game</h3><div class="gm-newrow">${gmKinds().map(m => `<button class="gm-mp gm-nk" data-act="${m.act}"${m.mode ? ` data-mode="${m.mode}"` : ''} title="${esc(m.d)}">${m.ic}<span><b>${esc(m.n)}</b><span>${esc(m.s)}</span></span></button>`).join('')}</div></section>
    <section class="gm-sec"><h3>Your games <span class="gm-n">${gs.length}</span></h3>${gmCardsHTML(gs)}</section></div>`;
  return `<div class="gm-wrap">
    <section class="gm-hero">
      <div class="gm-hero-tx"><h2>Turn your question bank into a game day.</h2><p class="gm-lede">Build a board once and play it three ways on the projector with fresh numbers every time, run a Newton’s Relay for groups at whiteboards, race buses with students on their computers, or send a game to Kahoot, Blooket or Gimkit.</p>
        <p class="gm-hero-pick">Pick a kind of game to start.</p>
        <div class="gm-hero-btns"><button class="btn" data-act="gm-from-test" title="A category board with a category for each unit on the test you’re building">Make one from the current test</button><button class="btn" data-act="video-lab" title="Open a video and click the object frame by frame to get position, velocity and acceleration">Video lab</button></div></div>
      <div class="gm-modes">${gmKinds().map(m => `<button class="gm-mode" data-act="${m.act}"${m.mode ? ` data-mode="${m.mode}"` : ''}>${m.ic}<b>${esc(m.n)}</b><span><span class="gm-dl">${esc(m.d)}</span><span class="gm-ds">${esc(m.s || m.d)}</span></span></button>`).join('')}</div>
    </section>
  </div>`;
}
// Most recently played or made first
const gmRecent = g => Math.max(Date.parse(g.lastPlayed || 0) || 0, Date.parse(g.created || 0) || 0);
function gmWhen(g){
  if (g.mode === 'bus' && g.live) return '<span class="gm-live">Race in progress</span>';
  if (g.mode === 'relay' && typeof rlLive === 'function' && rlLive(g)) return '<span class="gm-live">Game in progress</span>';
  if (!g.lastPlayed) return 'Not played yet';
  const d = new Date(g.lastPlayed), days = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 864e5);
  const when = days <= 0 ? 'today' : days === 1 ? 'yesterday' : days < 7 ? d.toLocaleDateString(undefined, {weekday:'long'}) : d.toLocaleDateString(undefined, {month:'short', day:'numeric'});
  return `Played ${when}${g.played > 1 ? ` · ${g.played} times` : ''}`;
}
function gmCardsHTML(gs){
  return `<div class="gm-cards">${gs.slice().sort((a, b) => gmRecent(b) - gmRecent(a)).map(g => { gmNorm(g); const n = gmCount(g), rl = g.mode === 'relay', bu = g.mode === 'bus'; return `<article class="gm-card">
        <button class="gm-card-art${rl ? ' rl-art' : bu ? ' bus-art' : ''}" data-act="gm-open" data-id="${esc(g.id)}" aria-label="Edit ${esc(g.name)}">${rl ? rlMini(g) : bu ? busMini(g) : gmMini(g)}</button>
        <div class="gm-card-b"><h4>${esc(g.name)}</h4><p>${bu ? `${n} question${n === 1 ? '' : 's'} · ${g.teams.length} buses · Bus race` : rl ? `${n} problem${n === 1 ? '' : 's'} · ${g.teams.length} groups · Newton’s Relay` : `${n} question${n === 1 ? '' : 's'} · ${g.cats.length} categor${g.cats.length === 1 ? 'y' : 'ies'} · ${esc((GM_MODES.find(m => m[0] === g.mode) || GM_MODES[0])[1])}`}</p><p class="gm-when">${gmWhen(g)}</p>
        <div class="gm-card-btns"><button class="btn sm primary" data-act="gm-play" data-id="${esc(g.id)}">▶ ${bu && g.live ? 'Back to the race' : 'Play'}</button><button class="btn sm" data-act="gm-open" data-id="${esc(g.id)}">Edit</button><button class="btn sm" data-act="gm-dup" data-id="${esc(g.id)}" title="Make a copy to change">Duplicate</button><button class="btn sm ghost del-ico" data-act="gm-del" data-id="${esc(g.id)}" aria-label="Delete ${esc(g.name)}" title="Delete">${ico('trash', 15)}</button></div></div></article>`; }).join('')}</div>`;
}
function gmTileHTML(g, c, r){
  const t = g.cats[c].tiles[r], q = gmQ(t), pts = gmPts(g, r);
  if (!t) return `<button class="gm-tile empty" data-act="gm-tile" data-c="${c}" data-r="${r}" aria-label="${esc(g.cats[c].name)} for ${pts}: empty. Choose a question"><span class="gm-tp">${pts}</span><span class="gm-tt">+ Add a question</span></button>`;
  if (t.c) return `<button class="gm-tile" data-act="gm-tile" data-c="${c}" data-r="${r}"><span class="gm-tp">${pts}</span><span class="gm-tt">${esc(t.c.p || 'Your question')}</span><span class="gm-tk">Your own · answer: ${esc(t.c.a || '—')}</span></button>`;
  if (!q) return `<button class="gm-tile missing" data-act="gm-tile" data-c="${c}" data-r="${r}"><span class="gm-tp">${pts}</span><span class="gm-tt">Question was deleted</span><span class="gm-tk">Choose another</span></button>`;
  const h = heatOf(q);
  return `<button class="gm-tile" data-act="gm-tile" data-c="${c}" data-r="${r}" title="${esc(q.title)}"><span class="gm-tp">${pts}</span><span class="gm-tt">${esc(q.title)}</span><span class="gm-tk">${esc(PK_TYPE_SHORT[q.type] || TYPE_LABEL[q.type] || '')}${h ? ` · <span class="pep-${h}">${LEVEL_ICON[h]}</span>` : ''}</span></button>`;
}
function gmEditorHTML(g){
  const topics = gmTopics(false).map(([t]) => t), o = g.opts, n = gmCount(g);
  const exportItems = [['gm-export', 'Kahoot spreadsheet (.xlsx)', 'Multiple choice and true/false; numbers become choices', ' data-to="kahoot"'], ['gm-export', 'Blooket spreadsheet (.csv)', 'Up to four choices per question', ' data-to="blooket"'], ['gm-export', 'Gimkit spreadsheet (.csv)', 'One right answer and up to three wrong ones', ' data-to="gimkit"'], ['-', 'Homework'], ['gm-hw', 'Homework link…', 'Students play it alone on their own device, for points', '']];
  return `<div class="gm-wrap gm-ed">
    <div class="gm-edbar">
      <button class="btn sm ghost" data-act="gm-home" aria-label="Back to all games">← Games</button>
      <input class="inp gm-name" data-gm="name" value="${esc(g.name)}" aria-label="Game name" maxlength="80">
      <span class="gm-edbar-r">${menuHTML('Export', exportItems, false, {right:true, sm:true})}<button class="btn primary gm-playbtn" data-act="gm-play" data-id="${esc(g.id)}"${n ? '' : ' disabled'}>▶ Play ${esc((GM_MODES.find(m => m[0] === g.mode) || GM_MODES[0])[1].toLowerCase())}</button></span>
    </div>
    <div class="gm-grid2">
      <section class="card gm-panel"><div class="card-h"><span>How to play</span></div><div class="card-b grid gap-3">
        <div class="gm-modepick" role="radiogroup" aria-label="Game style">${GM_MODES.map(([k, nm, d]) => `<button role="radio" aria-checked="${g.mode === k}" class="gm-mp${g.mode === k ? ' on' : ''}" data-act="gm-mode" data-m="${k}"><span class="gm-mode-ic gm-ic-${k}">${GM_MODE_IC[k]}</span><span><b>${nm}</b><span>${GM_MODE_SHORT[k] || d}</span></span></button>`).join('')}</div>
        <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <label class="fld"><span class="fld-l">Timer</span><select class="inp" data-gm-opt="timer">${[[0, 'No timer'], [15, '15 seconds'], [20, '20 seconds'], [30, '30 seconds'], [45, '45 seconds'], [60, '1 minute'], [90, '90 seconds'], [120, '2 minutes'], [180, '3 minutes']].map(([v, l]) => `<option value="${v}"${+o.timer === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
          <label class="fld"><span class="fld-l">Rows (easy to hard)</span><select class="inp" data-gm-opt="rows">${[3, 4, 5, 6].map(v => `<option value="${v}"${g.rows === v ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
          <label class="fld"><span class="fld-l">Points per row</span><select class="inp" data-gm-opt="step">${[[100, '100, 200, 300…'], [10, '10, 20, 30…'], [1, '1, 2, 3…']].map(([v, l]) => `<option value="${v}"${+o.step === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
          ${g.mode === 'board' ? `<label class="fld"><span class="fld-l">Double-point tiles</span><select class="inp" data-gm-opt="doubles">${[0, 1, 2, 3].map(v => `<option value="${v}"${+o.doubles === v ? ' selected' : ''}>${v ? v + ' hidden' : 'None'}</option>`).join('')}</select></label>` : ''}
          ${gmLevelHTML(g)}
          ${g.mode === 'race' ? `<label class="fld"><span class="fld-l">Finish line</span><select class="inp" data-gm-opt="finish">${[8, 10, 12, 15, 20].map(v => `<option value="${v}"${+o.finish === v ? ' selected' : ''}>${v} steps</option>`).join('')}</select></label>` : ''}
        </div>
        <div class="flex flex-wrap gap-x-5 gap-y-2">
          ${g.mode === 'board' ? `<label class="tog"><input type="checkbox" data-gm-opt="lose"${o.lose ? ' checked' : ''}>Wrong answers lose points</label>` : ''}
          <label class="tog"><input type="checkbox" data-gm-opt="quick"${o.quick ? ' checked' : ''}>Quick questions only when filling</label>
          <label class="tog"><input type="checkbox" data-gm-opt="sound"${o.sound ? ' checked' : ''}>Sounds</label>
        </div></div></section>
      <section class="card gm-panel"><div class="card-h"><span>Teams</span>${g.teams.length < GM_MAX_TEAMS ? '<button class="btn sm" data-act="gm-team-add">+ Team</button>' : ''}</div><div class="card-b grid gap-2">
        ${g.teams.map((t, i) => `<div class="gm-teamrow"><span class="gm-dot" style="background:${esc(t.color)}"></span><input class="inp" data-gm-team="${i}" value="${esc(t.name)}" aria-label="Team ${i + 1} name" maxlength="24"><kbd title="Press ${i + 1} during the game to give this team points">${i + 1}</kbd>${g.teams.length > 2 ? `<button class="btn icon ghost" data-act="gm-team-del" data-i="${i}" aria-label="Remove ${esc(t.name)}" title="Remove team">✕</button>` : ''}</div>`).join('')}
        <p class="help m-0">During the game, press a team’s number to give it points. Hold Shift to take points away.</p>
      </div></section>
    </div>
    <section class="card gm-boardcard"><div class="card-h"><span>Board <span class="help">${n} question${n === 1 ? '' : 's'}</span></span><span class="flex gap-2 flex-wrap">
      <button class="btn sm" data-act="gm-fill" title="Pick units and fill the board, easy to hard">Fill the board…</button>
      <button class="btn sm" data-act="gm-fill-empty" title="Fill only the empty tiles from each category’s unit">Fill empty tiles</button>
      ${g.cats.length < 6 ? '<button class="btn sm" data-act="gm-cat-add">+ Category</button>' : ''}</span></div>
      <div class="card-b">
      ${g.cats.length ? `<div class="gm-edboard" style="--cols:${g.cats.length}">
        ${g.cats.map((c, i) => `<div class="gm-cathead"><input class="inp gm-catname" data-gm-cat="${i}" value="${esc(c.name)}" aria-label="Category ${i + 1} name" maxlength="40"><div class="flex gap-1"><select class="inp gm-cattopic" data-gm-topic="${i}" aria-label="Unit for category ${i + 1}" title="Where “Fill empty tiles” and random picks come from"><option value="">Any unit</option>${topics.map(t => `<option value="${esc(t)}"${c.topic === t ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>${c.kind ? `<select class="inp gm-catkind" data-gm-kind="${i}" aria-label="Kind of question for category ${i + 1}"><option value="">Any kind</option>${GM_KINDS.map(k => `<option value="${k[0]}"${c.kind === k[0] ? ' selected' : ''}>${k[1]}</option>`).join('')}</select>` : ''}<button class="btn icon ghost" data-act="gm-cat-del" data-i="${i}" aria-label="Remove category ${esc(c.name)}" title="Remove category">✕</button></div></div>`).join('')}
        ${Array.from({length:g.rows}, (_, r) => g.cats.map((_, c) => gmTileHTML(g, c, r)).join('')).join('')}
      </div>
      <p class="help mt-3 mb-0">Click a tile to choose its question or write your own clue. Speed quiz and Team race play the tiles row by row, easiest first. Every game gets fresh numbers.</p>`
      : `<div class="gm-empty">${emptyState('list', 'An empty board', 'Fill it from a few units, or add categories one at a time.', '<button class="btn primary" data-act="gm-fill">Fill the board…</button> <button class="btn" data-act="gm-cat-add">+ Category</button>')}</div>`}
    </div></section></div>`;
}
async function gmNewDialog(units, mode){
  const topics = gmTopics(true), pre = units && units.length ? new Set(units) : null;
  if (!topics.length){ toast('Your bank has no questions that work in a game yet', 'error'); return; }
  const r = await modal({title:'New review game', wide:true,
    body:`<label class="fld mb-3"><span class="fld-l">Name</span><input class="inp" id="gn-name" value="${esc(pre && pre.size === 1 ? [...pre][0] + ' review' : 'Review game')}" maxlength="80"></label>
      <div class="fld-l mb-1">Pick up to six units. Each becomes a category, filled easy to hard by heat level. With one unit, the categories are kinds of questions instead (calculations, concepts, true or false).</div>
      <div class="gm-unitpick" id="gn-units">${topics.map(([t, c], i) => `<label class="tog"><input type="checkbox" value="${esc(t)}"${(pre ? pre.has(t) : i < 5) ? ' checked' : ''}><span>${esc(t)} <span class="help">${c}</span></span></label>`).join('')}</div>
      <div class="grid grid-cols-2 gap-3 mt-3"><label class="fld"><span class="fld-l">Rows</span><select class="inp" id="gn-rows">${[3, 4, 5, 6].map(v => `<option${v === 5 ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
      <label class="fld"><span class="fld-l">Start as</span><select class="inp" id="gn-mode">${GM_MODES.map(([k, n]) => `<option value="${k}"${k === mode ? ' selected' : ''}>${n}</option>`).join('')}</select></label></div>`,
    onOpen:root => { const boxes = () => $$('#gn-units input', root); const lim = () => { const on = boxes().filter(b => b.checked).length; boxes().forEach(b => { b.disabled = !b.checked && on >= 6; }); }; boxes().forEach(b => b.addEventListener('change', lim)); lim(); },
    actions:[{label:'Cancel', value:null}, {label:'Make the game', kind:'primary', run:root => ({name:$('#gn-name', root).value.trim() || 'Review game', topics:$$('#gn-units input:checked', root).map(b => b.value), rows:+$('#gn-rows', root).value, mode:$('#gn-mode', root).value})}]});
  if (!r) return false;
  if (!r.topics.length){ toast('Pick at least one unit', 'error'); return false; }
  const g = gmMake(r.name, r.topics.length === 1 ? null : r.topics, r.rows); if (r.topics.length === 1) gmFillUnit(g, r.topics[0]);
  g.mode = r.mode; S.ui.gameId = g.id; gmSave(g); renderGames();
  toast(`“${g.name}” is ready with ${gmCount(g)} questions`, 'success');
  return true;
}
async function gmFillDialog(g){
  const topics = gmTopics(g.opts.quick), cur = new Set(g.cats.map(c => c.topic).filter(Boolean));
  const r = await modal({title:'Fill the board', wide:true,
    body:`<p class="help mt-0">Each unit you pick becomes a category, filled easy to hard by heat level. This replaces the board.</p><div class="gm-unitpick" id="gf-units">${topics.map(([t, c]) => `<label class="tog"><input type="checkbox" value="${esc(t)}"${cur.has(t) ? ' checked' : ''}><span>${esc(t)} <span class="help">${c}</span></span></label>`).join('')}</div>`,
    onOpen:root => { const boxes = () => $$('#gf-units input', root); const lim = () => { const on = boxes().filter(b => b.checked).length; boxes().forEach(b => { b.disabled = !b.checked && on >= 6; }); }; boxes().forEach(b => b.addEventListener('change', lim)); lim(); },
    actions:[{label:'Cancel', value:null}, {label:'Fill the board', kind:'primary', run:root => $$('#gf-units input:checked', root).map(b => b.value)}]});
  if (!r || !r.length) return;
  if (r.length === 1) gmFillUnit(g, r[0]); else gmFill(g, r.slice(0, 6)); gmSave(g); renderGames(); toast(`Board filled with ${gmCount(g)} questions`, 'success');
}
async function gmTileDialog(g, c, r){
  const cat = g.cats[c], t = cat.tiles[r], pts = gmPts(g, r), topics = gmTopics(false).map(([x]) => x);
  const want = (GM_HEAT_ROWS[g.rows] || [])[r] || '';
  const res = await modal({title:`${cat.name} for ${pts}`, wide:true,
    body:`<div class="seg mb-3" role="tablist" aria-label="Where the question comes from"><button role="tab" data-gt-tab="bank" aria-selected="${!(t && t.c)}" aria-pressed="${!(t && t.c)}">From your bank</button><button role="tab" data-gt-tab="own" aria-selected="${!!(t && t.c)}" aria-pressed="${!!(t && t.c)}">Write your own</button></div>
      <div data-gt-pane="bank"${t && t.c ? ' hidden' : ''}>
        <div class="grid sm:grid-cols-[1.6fr_1fr_.8fr] gap-2 mb-2"><input class="inp" type="search" id="gt-q" placeholder="Search titles and wording" aria-label="Search questions"><select class="inp" id="gt-topic" aria-label="Unit"><option value="">All units</option>${topics.map(x => `<option value="${esc(x)}"${x === cat.topic ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select><select class="inp" id="gt-heat" aria-label="Heat level"><option value="">Any heat</option>${LEVELS.map(l => `<option value="${l}"${l === want ? ' selected' : ''}>${LEVEL_LABEL[l]}</option>`).join('')}</select></div>
        <label class="tog mb-2"><input type="checkbox" id="gt-quick"${g.opts.quick ? ' checked' : ''}>Quick questions only</label>
        <div id="gt-list" class="gm-picklist" role="listbox" aria-label="Questions"></div></div>
      <div data-gt-pane="own"${t && t.c ? '' : ' hidden'}>
        <label class="fld mb-2"><span class="fld-l">Question or clue</span><textarea class="inp" id="gt-p" rows="3" maxlength="400">${esc(t && t.c ? t.c.p : '')}</textarea></label>
        <label class="fld"><span class="fld-l">Answer</span><input class="inp" id="gt-a" value="${esc(t && t.c ? t.c.a : '')}" maxlength="160"></label></div>`,
    onOpen:root => {
      const list = $('#gt-list', root), PV = qpvAttach(root, list, {first:t && t.q ? t.q : null, note:'Choose Use this to put it on the tile.'});
      const draw = () => {
        const s = $('#gt-q', root).value.trim().toLowerCase(), tp = $('#gt-topic', root).value, ht = $('#gt-heat', root).value, quick = $('#gt-quick', root).checked;
        const inUse = new Set(g.cats.flatMap(x => x.tiles).filter(x => x && x.q).map(x => x.q));
        const qs = S.bank.filter(q => gmFits(q, quick) && (!tp || (q.topic || 'General') === tp) && (!ht || heatOf(q) === ht) && (!s || (q.title + ' ' + String(q.stem || '').replace(/<[^>]+>/g, '')).toLowerCase().includes(s))).slice(0, 80);
        list.innerHTML = qs.length ? qs.map(q => { const h = heatOf(q); return `<button role="option" class="gm-pick${t && t.q === q.id ? ' on' : ''}" data-id="${esc(q.id)}" aria-selected="${!!(t && t.q === q.id)}"><span class="gm-pick-t">${esc(q.title)}${inUse.has(q.id) && !(t && t.q === q.id) ? ' <span class="pk-chip">on the board</span>' : ''}</span><span class="gm-pick-s">${esc(gmSnip(q, g, 140))}</span><span class="gm-pick-m">${esc(q.topic || 'General')} · ${esc(TYPE_LABEL[q.type])}${h ? ` · ${LEVEL_LABEL[h]}` : ''}</span></button>`; }).join('') : '<p class="help p-3 m-0">No questions match. Try another unit or heat level.</p>';
        $$('.gm-pick', list).forEach(b => { b.onclick = () => { root.dataset.pick = b.dataset.id; $$('.gm-pick', list).forEach(x => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-selected', on); }); }; b.ondblclick = () => { root.dataset.pick = b.dataset.id; $('.mbox [data-mi="3"]', root).click(); }; });
        if (PV) PV.refresh();
      };
      ['gt-q', 'gt-topic', 'gt-heat', 'gt-quick'].forEach(id => $('#' + id, root).addEventListener(id === 'gt-q' ? 'input' : 'change', draw)); draw();
      $$('[data-gt-tab]', root).forEach(b => b.onclick = () => { $$('[data-gt-tab]', root).forEach(x => { const on = x === b; x.setAttribute('aria-selected', on); x.setAttribute('aria-pressed', on); }); $$('[data-gt-pane]', root).forEach(p => { p.hidden = p.dataset.gtPane !== b.dataset.gtTab; }); root.dataset.tab = b.dataset.gtTab; const f = $(b.dataset.gtTab === 'own' ? '#gt-p' : '#gt-q', root); if (f) f.focus(); });
      root.dataset.tab = t && t.c ? 'own' : 'bank';
    },
    actions:[{label:'Cancel', value:null}, {label:'Clear tile', kind:'ghost danger', value:'clear'}, {label:'Random pick', run:root => { const items = $$('#gt-list .gm-pick', root); if (!items.length){ toast('No questions match', 'error'); return false; } return {q:items[Math.floor(Math.random() * items.length)].dataset.id}; }},
      {label:'Use this', kind:'primary', run:root => { if (root.dataset.pick){ const id = root.dataset.pick; delete root.dataset.pick; return {q:id}; }
        if (root.dataset.tab === 'own'){ const p = $('#gt-p', root).value.trim(), a = $('#gt-a', root).value.trim(); if (!p){ toast('Write the question or clue first', 'error'); return false; } return {c:{p, a}}; }
        toast('Click a question in the list, or use Random pick', 'error'); return false; }}]});
  if (res == null) return;
  cat.tiles[r] = res === 'clear' ? null : res; gmSave(g); renderGames();
  const b = $(`#games-root .gm-tile[data-c="${c}"][data-r="${r}"]`); if (b) b.focus();
}
Object.assign(ACT, {
  'gm-new':async b => { const ok = await gmNewDialog(b && b.dataset && b.dataset.unit ? [b.dataset.unit] : null, b && b.dataset && b.dataset.mode); if (ok && S.ui.ws !== 'games') setWs('games'); },
  'gm-from-test':() => { const g = gmFromTest(); if (!g) return; S.ui.gameId = g.id; gmSave(g); if (S.ui.ws !== 'games') setWs('games'); else renderGames(); toast(`Made “${g.name}” from your test`, 'success'); },
  'gm-open':b => { S.ui.gameId = b.dataset.id; saveSoon(); renderGames(); window.scrollTo(0, 0); const n = $('#games-root [data-act="gm-home"]'); if (n) n.focus({preventScroll:true}); },
  'gm-home':() => { const was = S.ui.gameId; S.ui.gameId = ''; saveSoon(); renderGames(); const c = was && $(`#games-root .gm-card-art[data-id="${CSS.escape(was)}"]`); if (c) c.focus({preventScroll:true}); },
  'gm-dup':b => { const g = gmById(b.dataset.id); if (!g) return; const c = clone(g); delete c.live; c.races = []; c.id = 'gm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); c.name = g.name + ' (copy)'; c.created = new Date().toISOString(); if (c.relay) c.relay.live = null; gmList().unshift(c); gmSave(c); renderGames(); toast('Game copied'); },
  'gm-del':async b => { const g = gmById(b.dataset.id); if (!g || !await confirmBox('Delete this game?', `“${g.name}” will be removed. The questions stay in your bank.`, 'Delete', true)) return; S.games = gmList().filter(x => x !== g); if (S.ui.gameId === g.id) S.ui.gameId = ''; gmSave(); renderGames(); toast('Game deleted'); },
  'gm-mode':b => { const g = gmCur(); if (!g) return; g.mode = b.dataset.m; gmSave(g); renderGames(); const x = $(`#games-root .gm-mp[data-m="${b.dataset.m}"]`); if (x) x.focus(); },
  'gm-team-add':() => { const g = gmCur(); if (!g || g.teams.length >= GM_MAX_TEAMS) return; const used = new Set(g.teams.map(t => t.color)); const [name, color] = GM_TEAMS.find(([, c]) => !used.has(c)) || GM_TEAMS[g.teams.length % GM_TEAMS.length]; g.teams.push(g.mode === 'relay' ? {name:'Group ' + (g.teams.length + 1), color} : {name, color}); gmSave(g); renderGames(); const f = $(`#games-root [data-gm-team="${g.teams.length - 1}"]`); if (f){ f.focus(); f.select(); } },
  'gm-team-del':b => { const g = gmCur(); if (!g || g.teams.length <= 2) return; g.teams.splice(+b.dataset.i, 1); gmSave(g); renderGames(); },
  'gm-cat-add':() => { const g = gmCur(); if (!g || g.cats.length >= 6) return; g.cats.push({name:'Category ' + (g.cats.length + 1), topic:'', tiles:Array(g.rows).fill(null)}); gmSave(g); renderGames(); const f = $(`#games-root [data-gm-cat="${g.cats.length - 1}"]`); if (f){ f.focus(); f.select(); } },
  'gm-cat-del':async b => { const g = gmCur(); if (!g) return; const c = g.cats[+b.dataset.i]; if (c.tiles.some(Boolean) && !await confirmBox('Remove this category?', `“${c.name}” and its ${c.tiles.filter(Boolean).length} questions come off the board.`, 'Remove', true)) return; g.cats.splice(+b.dataset.i, 1); gmSave(g); renderGames(); },
  'gm-tile':b => { const g = gmCur(); if (g) gmTileDialog(g, +b.dataset.c, +b.dataset.r); },
  'gm-fill':() => { const g = gmCur(); if (g) return gmFillDialog(g); },
  'gm-fill-empty':() => { const g = gmCur(); if (!g) return; if (!g.cats.some(c => c.topic)){ toast('Choose a unit for each category first (under its name)', 'error'); return; } const before = gmCount(g); gmFill(g, null, true); gmSave(g); renderGames(); const added = gmCount(g) - before; toast(added ? `Filled ${added} tile${added === 1 ? '' : 's'}` : 'No empty tiles could be filled from those units'); },
  'gm-play':b => { const g = gmById(b.dataset.id) || gmCur(); if (g) gpOpen(g); },
  'gm-export':b => { const g = gmCur(); if (g) gmExportDialog(g, b.dataset.to); },
  'gm-hw':() => { const g = gmCur(); if (g) gameHomeworkDialog(g); },
});
document.addEventListener('input', e => {
  const el = e.target; if (!el.closest || !el.closest('#games-root')) return; const g = gmCur(); if (!g) return;
  if (el.dataset.gm === 'name'){ g.name = el.value.trim() || 'Review game'; gmSave(g); }
  else if (el.dataset.gmTeam != null){ const t = g.teams[+el.dataset.gmTeam]; if (t){ t.name = el.value.trim() || 'Team ' + (+el.dataset.gmTeam + 1); gmSave(g); } }
  else if (el.dataset.gmCat != null){ const c = g.cats[+el.dataset.gmCat]; if (c){ c.name = el.value.trim() || 'Category'; gmSave(g); } }
});
document.addEventListener('change', e => {
  const el = e.target; if (!el.closest || !el.closest('#games-root')) return; const g = gmCur(); if (!g) return;
  const k = el.dataset.gmOpt;
  if (k === 'rows'){ g.rows = +el.value; gmNorm(g); gmSave(g); renderGames(); return; }
  if (k === 'level'){ g.opts.level = el.value; if (!g.opts.level) delete g.opts.level; gmSave(g); renderGames(); toast(g.opts.level ? `The game shows the parts and hints for ${el.selectedOptions[0].textContent}` : 'The game shows every part', 'success'); return; }
  if (k){ g.opts[k] = el.type === 'checkbox' ? el.checked : +el.value; gmSave(g); if (k === 'step') renderGames(); return; }
  if (el.dataset.gmKind != null){ const c = g.cats[+el.dataset.gmKind]; if (c){ const old = (GM_KINDS.find(k => k[0] === c.kind) || [])[1]; c.kind = el.value; const nw = (GM_KINDS.find(k => k[0] === c.kind) || [])[1]; if (nw && c.name === old) c.name = nw; gmSave(g); renderGames(); } return; }
  if (el.dataset.gmTopic != null){ const c = g.cats[+el.dataset.gmTopic]; if (c){ const old = c.topic; c.topic = el.value; if (!old || c.name === old || /^Category \d+$/.test(c.name)) c.name = el.value || c.name; gmSave(g); renderGames(); } }
});

/* ---------- Exports: Kahoot (.xlsx), Blooket and Gimkit (.csv) ---------- */
function gmDistractors(inst, p, rng){
  // Wrong choices: the question's own common mistakes first, then a sign slip, then factor slips.
  // Every choice uses the same number style as the right answer, so the format never gives it away.
  const right = fmtPart(p, true), sci = x => /×\s*10/.test(x), want = sci(right), out = [], seen = new Set([right]);
  const add = x => { if (!isFinite(x) || withinTol(p, x)) return; const t = fmtPart(Object.assign({}, p, {value:x}), true); if (seen.has(t) || sci(t) !== want) return; seen.add(t); out.push(t); };
  const sc = instScope(inst);
  const first = (inst.allParts || inst.parts)[0] || {};
  ((inst.q && inst.q.mistakes) || []).forEach(m => { if (m && String(m.part || first.label0 || first.label) === (p.label0 || p.label) && String(m.expr || '').trim()){ try { add(Expr.evaluate(m.expr, sc)); } catch {} } });
  if (p.value < 0) add(-p.value);
  shuffle([2, 0.5, 10, 0.1, 1.5, 3, 0.25, 0.75, 1.25, 0.8, 4], rng).forEach(f => { if (out.length < 5) add(p.value * f); });
  return out.slice(0, 3);
}
const gmPlain = h => (typeof htmlPlain === 'function' ? htmlPlain(h) : String(h || '').replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
// A short plain preview of a question for the game pickers: the stem with sample numbers, the way the game shows it.
// Cached per question (and redone if its wording, variables or the class level change), so long lists stay fast.
const GM_SNIP = new WeakMap();
function gmSnip(q, g, max){
  max = max || 160; const cfg = gmCfg(g), k = [q.stem || '', JSON.stringify(q.vars || []), cfg.g, cfg.courseLevel, max].join('\u0001'), c = GM_SNIP.get(q);
  if (c && c.k === k) return c.t;
  let t = '';
  try { const it = instantiate(q, mulberry32(seedHash('list|' + q.id)), cfg); if (!(it.errors || []).length) t = gmPlain(String(it.stemHtml || '').replace(/<span class="blank"><\/span>/g, ' ____ ')) || gmPlain(((it.parts || [])[0] || {}).promptHtml); } catch {}
  if (!t) t = gmPlain(String(q.stem || '').replace(/\[\[[^\]]*\]\]/g, ' ____ ').replace(/\{=?[^{}]*\}/g, '…')); // if it cannot be made, show a gap instead of raw {braces}
  if (t.length > max) t = t.slice(0, max).replace(/\s+\S*$/, '') + '…';
  GM_SNIP.set(q, {k, t}); return t;
}
function gmExportRows(g, to){
  const rows = [], skipped = [], rng = mulberry32((Math.random() * 4294967296) >>> 0), cfg = gmCfg();
  gpOrder(g).forEach(({t, c, r}, i) => {
    const where = `${g.cats[c].name} ${gmPts(g, r)}`;
    if (t.c){ skipped.push(`${where} (your own clue has no answer choices)`); return; }
    const q = gmQ(t); if (!q){ skipped.push(`${where} (question was deleted)`); return; }
    const inst = instantiate(q, mulberry32((rng() * 4294967296) >>> 0), cfg), stem = gmPlain(inst.stemHtml);
    let text = stem, answers = [], correct = [];
    if (inst.type === 'multiple-choice' || inst.type === 'multi-select'){
      let os = inst.options.slice();
      if (os.length > 4){ const right = os.filter(o => o.correct).slice(0, 4), wrong = shuffle(os.filter(o => !o.correct), rng).slice(0, Math.max(0, 4 - right.length)); os = shuffle(right.concat(wrong), rng); }
      answers = os.map(o => gmPlain(o.html)); correct = os.map((o, j) => o.correct ? j : -1).filter(j => j >= 0);
      if (to === 'gimkit' && correct.length > 1){ skipped.push(`${where} (Gimkit allows one right answer)`); return; }
    } else if (inst.type === 'true-false'){ answers = ['True', 'False']; correct = [inst.answer ? 0 : 1]; }
    else if (inst.type === 'numerical'){
      const p = inst.parts[0]; if (!p || !isFinite(p.value)){ skipped.push(`${where} (no answer)`); return; }
      const u = p.units ? ' ' + p.units : '', ds = gmDistractors(inst, p, rng);
      if (ds.length < 2){ skipped.push(`${where} (couldn’t make wrong answers)`); return; }
      const prompt = gmPlain(p.promptHtml);
      text = `${stem}${prompt ? ' ' + prompt : ''}`.trim();
      const all = shuffle([fmtPart(p, true) + u].concat(ds.map(d => d + u)), rng);
      answers = all; correct = [all.indexOf(fmtPart(p, true) + u)];
    } else if (inst.type === 'fill-blank' && inst.blanks.length === 1){
      const extra = String(q.extraWords || '').split(',').map(s => s.trim()).filter(Boolean);
      if (extra.length < 1){ skipped.push(`${where} (fill-in needs extra words for wrong choices)`); return; }
      text = gmPlain(inst.stemHtml.replace(/<span class="blank"><\/span>/g, ' ____ '));
      const all = shuffle([inst.blanks[0]].concat(shuffle(extra, rng).slice(0, 3)), rng); answers = all; correct = [all.indexOf(inst.blanks[0])];
    } else { skipped.push(`${where} (${TYPE_LABEL[inst.type]} can’t become a choice question)`); return; }
    if (inst.image) text += ' (Diagram on the board.)';
    const time = inst.type === 'numerical' ? (text.length > 140 ? 120 : 60) : text.length > 120 ? 30 : 20;
    rows.push({text, answers:answers.slice(0, 4), correct, time, where});
  });
  return {rows, skipped};
}
// Tiny zip writer (stored, no compression): enough for an .xlsx
const GM_CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++){ let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function gmCrc32(u8){ let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = GM_CRC[(c ^ u8[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function gmZip(files){
  const enc = new TextEncoder(), parts = [], cen = []; let off = 0;
  const d = new Date(), dosT = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), dosD = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  files.forEach(f => {
    const name = enc.encode(f.name), data = typeof f.data === 'string' ? enc.encode(f.data) : f.data, crc = gmCrc32(data);
    const lh = new Uint8Array(30 + name.length), lv = new DataView(lh.buffer);
    lv.setUint32(0, 0x04034b50, true); lv.setUint16(4, 20, true); lv.setUint16(6, 0x0800, true); lv.setUint16(8, 0, true); lv.setUint16(10, dosT, true); lv.setUint16(12, dosD, true);
    lv.setUint32(14, crc, true); lv.setUint32(18, data.length, true); lv.setUint32(22, data.length, true); lv.setUint16(26, name.length, true); lv.setUint16(28, 0, true); lh.set(name, 30);
    const ch = new Uint8Array(46 + name.length), cv = new DataView(ch.buffer);
    cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true); cv.setUint16(8, 0x0800, true); cv.setUint16(10, 0, true); cv.setUint16(12, dosT, true); cv.setUint16(14, dosD, true);
    cv.setUint32(16, crc, true); cv.setUint32(20, data.length, true); cv.setUint32(24, data.length, true); cv.setUint16(28, name.length, true); cv.setUint32(42, off, true); ch.set(name, 46);
    parts.push(lh, data); cen.push(ch); off += lh.length + data.length;
  });
  const cs = cen.reduce((a, c) => a + c.length, 0), end = new Uint8Array(22), ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true); ev.setUint32(12, cs, true); ev.setUint32(16, off, true);
  return new Blob(parts.concat(cen, [end]), {type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
const gmX = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;'}[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
function gmXlsx(cells){ // cells: {"B9":"text" | 12}
  const strs = [], idx = new Map(), rows = {};
  Object.entries(cells).forEach(([ref, v]) => { const m = ref.match(/^([A-Z]+)(\d+)$/); (rows[m[2]] = rows[m[2]] || []).push([ref, m[1], v]); });
  const sheetRows = Object.keys(rows).map(Number).sort((a, b) => a - b).map(r => `<row r="${r}">${rows[r].sort((a, b) => a[1].length - b[1].length || (a[1] < b[1] ? -1 : 1)).map(([ref, , v]) => {
    if (typeof v === 'number' && isFinite(v)) return `<c r="${ref}"><v>${v}</v></c>`;
    const s = String(v); if (!idx.has(s)){ idx.set(s, strs.length); strs.push(s); } return `<c r="${ref}" t="s"><v>${idx.get(s)}</v></c>`; }).join('')}</row>`).join('');
  const NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  return gmZip([
    {name:'[Content_Types].xml', data:H + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>'},
    {name:'_rels/.rels', data:H + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' + R + '/officeDocument" Target="xl/workbook.xml"/></Relationships>'},
    {name:'xl/workbook.xml', data:H + `<workbook xmlns="${NS}" xmlns:r="${R}"><sheets><sheet name="Sheet1" sheetId="1" r:id="rId1"/></sheets></workbook>`},
    {name:'xl/_rels/workbook.xml.rels', data:H + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${R}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${R}/sharedStrings" Target="sharedStrings.xml"/><Relationship Id="rId3" Type="${R}/styles" Target="styles.xml"/></Relationships>`},
    {name:'xl/styles.xml', data:H + `<styleSheet xmlns="${NS}"><fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`},
    {name:'xl/worksheets/sheet1.xml', data:H + `<worksheet xmlns="${NS}"><sheetData>${sheetRows}</sheetData></worksheet>`},
    {name:'xl/sharedStrings.xml', data:H + `<sst xmlns="${NS}" count="${strs.length}" uniqueCount="${strs.length}">${strs.map(s => `<si><t xml:space="preserve">${gmX(s)}</t></si>`).join('')}</sst>`}]);
}
const gmCsvCell = v => { const s = String(v ?? ''); return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
const gmCsv = rows => rows.map(r => r.map(gmCsvCell).join(',')).join('\r\n') + '\r\n';
const GM_KAHOOT_TIMES = [5, 10, 20, 30, 60, 120];
const gmFileBase = g => (g.name || 'review-game').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').toLowerCase() || 'review-game';
const gmFileName = (g, to) => gmFileBase(g) + '-' + to + (to === 'kahoot' ? '.xlsx' : '.csv');
const gmTooLong = (x, to) => to === 'kahoot' && (x.text.length > 120 || x.answers.some(a => a.length > 75));
function gmBuildFile(g, to, rows){
  const base = gmFileBase(g);
  if (to === 'kahoot'){
    const cells = {B2:'Quiz template', B3:`Made with EZA Physics from “${g.name}”.`, B4:'Questions have a limit of 120 characters and answers 75. If several answers are correct, separate them with a comma.',
      B8:'Question - max 120 characters', C8:'Answer 1 - max 75 characters', D8:'Answer 2 - max 75 characters', E8:'Answer 3 - max 75 characters', F8:'Answer 4 - max 75 characters', G8:'Time limit (sec) – 5, 10, 20, 30, 60 or 120 secs', H8:'Correct answer(s) - choose at least one'};
    rows.forEach((x, i) => { const r = 9 + i; cells['A' + r] = i + 1; cells['B' + r] = x.text; x.answers.forEach((a, j) => { cells['CDEF'[j] + r] = a; }); cells['G' + r] = GM_KAHOOT_TIMES.reduce((b, t) => Math.abs(t - x.time) < Math.abs(b - x.time) ? t : b, 20); cells['H' + r] = x.correct.length === 1 ? x.correct[0] + 1 : x.correct.map(j => j + 1).join(','); });
    return {name:base + '-kahoot.xlsx', blob:gmXlsx(cells)};
  }
  if (to === 'blooket'){
    const out = [['Blooket\nImport Template', '', '', '', '', '', '', ''], ['Question #', 'Question Text', 'Answer 1', 'Answer 2', 'Answer 3\n(Optional)', 'Answer 4\n(Optional)', 'Time Limit (sec)\n(Max: 300 seconds)', 'Correct Answer(s)\n(Only include Answer #)']];
    rows.forEach((x, i) => out.push([i + 1, x.text, x.answers[0] || '', x.answers[1] || '', x.answers[2] || '', x.answers[3] || '', Math.min(300, x.time), x.correct.map(j => j + 1).join(',')]));
    return {name:base + '-blooket.csv', blob:new Blob([gmCsv(out)], {type:'text/csv'})};
  }
  const out = [['Gimkit Spreadsheet Import Template', '', '', '', ''], ['Question', 'Correct Answer', 'Incorrect Answer 1', 'Incorrect Answer 2 (Optional)', 'Incorrect Answer 3 (Optional)']];
  rows.forEach(x => { const right = x.answers[x.correct[0]], wrong = x.answers.filter((_, j) => j !== x.correct[0]); out.push([x.text, right, wrong[0] || '', wrong[1] || '', wrong[2] || '']); });
  return {name:base + '-gimkit.csv', blob:new Blob([gmCsv(out)], {type:'text/csv'})};
}
const GM_HOWTO = {kahoot:['Kahoot', 'In Kahoot, create a new kahoot, choose <b>Add question → Import spreadsheet</b>, and upload this file.'], blooket:['Blooket', 'In Blooket, choose <b>Create</b>, make a question set, pick <b>Spreadsheet import</b>, and upload this file.'], gimkit:['Gimkit', 'In Gimkit, make a new kit, choose <b>Spreadsheet import</b>, and upload this file.']};
async function gmExportDialog(g, to){
  const {rows, skipped} = gmExportRows(g, to), [name, how] = GM_HOWTO[to] || GM_HOWTO.kahoot;
  if (!rows.length){ toast('None of these questions can become choice questions', 'error'); return; }
  const nLong = rows.filter(x => gmTooLong(x, to)).length, fname = gmFileName(g, to);
  const pick = root => { const f = $('#gx-fit', root); return f && f.checked ? rows.filter(x => !gmTooLong(x, to)) : rows; };
  await modal({title:`Export for ${name}`, wide:true,
    body:`<p class="m-0 mb-2"><span class="stat hi">${rows.length} question${rows.length === 1 ? '' : 's'} ready</span>${skipped.length ? ` <span class="stat mid">${skipped.length} left out</span>` : ''}</p>
      <p class="help mt-0">${how} Calculation questions become multiple choice: the right answer plus wrong answers built from common slips, all written the same way. Each export gets fresh numbers.</p>
      ${nLong ? `<div class="warn-box"><b>${nLong} question${nLong === 1 ? ' is' : 's are'} longer than Kahoot allows</b> (120 characters for a question, 75 for an answer). Kahoot checks the file when you upload it: shorten ${nLong === 1 ? 'it' : 'them'} in the spreadsheet first, or let Kahoot skip ${nLong === 1 ? 'it' : 'them'}.
        <label class="tog mt-2 mb-0"><input type="checkbox" id="gx-fit">Leave ${nLong === 1 ? 'it' : 'them'} out of the file (${rows.length - nLong} question${rows.length - nLong === 1 ? '' : 's'})</label></div>` : ''}
      <ol class="gm-exlist">${rows.slice(0, 60).map(x => `<li><span>${esc(x.text.length > 160 ? x.text.slice(0, 158) + '…' : x.text)}</span>${gmTooLong(x, to) ? ` <span class="gm-long">${x.text.length > 120 ? x.text.length + ' characters' : 'long answer'}</span>` : ''}<span class="gm-exa">${x.answers.map((a, j) => `<span class="${x.correct.includes(j) ? 'ok' : ''}">${x.correct.includes(j) ? '<span class="sr-only">Correct: </span>' : ''}${esc(a)}</span>`).join('')}</span></li>`).join('')}</ol>${rows.length > 60 ? `<p class="help">…and ${rows.length - 60} more.</p>` : ''}
      ${skipped.length ? `<details class="mt-2"><summary class="help">Left out (${skipped.length})</summary><ul class="help">${skipped.map(x => `<li>${esc(x)}</li>`).join('')}</ul></details>` : ''}`,
    actions:[{label:'Close', value:null}, {label:`Download ${fname}`, kind:'primary', run:root => { const r = pick(root); if (!r.length){ toast('No questions left to export', 'error'); return false; } const f = gmBuildFile(g, to, r); download(f.name, f.blob, f.blob.type); return false; }}]});
}

/* ---------- Play on the projector ---------- */
// A game plays at its own class level (Regular, Honors, AP: which parts and hints show), or with every part when none is set
const gmLevel = g => { g = g || (GM.play && GM.play.g) || gmCur(); const v = g && g.opts && g.opts.level; return COURSE_LEVELS.some(([k]) => k === v) ? v : ''; };
const gmQIds = g => [...new Set((g.mode === 'relay' ? ((g.relay || {}).items || []).map(x => x && x.q || x) : g.mode === 'bus' ? ((g.bus || {}).items || []).map(x => x && x.q || x) : (g.cats || []).flatMap(c => (c.tiles || []).map(t => t && t.q))).filter(x => typeof x === 'string'))];
ACT['gm-lvc'] = () => { const g = gmCur(); if (g) lvcOpen({ids:gmQIds(g), noun:'games', title:g.name || 'Review game'}); };
function gmLevelHTML(g, help){ const v = gmLevel(g); return `<div class="fld"><span class="fld-l">Class level <button type="button" class="linkbtn" data-act="gm-lvc" style="font-weight:400;margin-left:4px">Compare…</button></span><select class="inp" data-gm-opt="level" aria-label="Class level" title="${esc(help || 'Which parts and hints the game shows. Set parts for each level in the question editor.')}"><option value=""${v ? '' : ' selected'}>Every part (no level)</option>${COURSE_LEVELS.map(([k]) => `<option value="${k}"${v === k ? ' selected' : ''}>${esc((levelOf({courseLevel:k, levelSet:S.config.levelSet}) || {}).name || k)}</option>`).join('')}</select></div>`; }
function gmCfg(g){ return {g:S.config.g, courseLevel:gmLevel(g), levelSet:S.config.levelSet, boxes:[], vis:{}, layout:{}, preview:Object.assign({}, S.config.preview || {}, {scale:100, contrast:false})}; }
function gpOrder(g){ const out = []; for (let r = 0; r < g.rows; r++) g.cats.forEach((cat, c) => { const t = cat.tiles[r]; if (t && (t.c || gmQ(t))) out.push({t, c, r}); }); return out; }
function gpInst(t, key){
  if (t.c) return null; const q = gmQ(t); if (!q) return null;
  const inst = instantiate(q, mulberry32(seedHash(GM.play.seed + '|' + key)), gmCfg()); inst.num = ''; inst.boxes = []; inst.partBoxes = null; inst.fillPage = false; inst.blank = null; return inst;
}
const gpTileKey = cur => cur.c + ',' + cur.r;
function gpOpen(g){
  if (g && g.mode === 'relay') return rlOpen(g);
  if (g && g.mode === 'bus') return busOpen(g);
  gmNorm(g); if (!gmCount(g)){ toast('Add some questions to the board first', 'error'); return; }
  if (GM.play) gpClose();
  const order = gpOrder(g), doubles = new Set();
  if (g.mode === 'board' && +g.opts.doubles > 0){ const cand = order.filter(o => o.r >= 1); shuffle(cand, mulberry32((Math.random() * 4294967296) >>> 0)).slice(0, +g.opts.doubles).forEach(o => doubles.add(o.c + ',' + o.r)); }
  GM.play = {g, mode:g.mode, seed:Math.random().toString(36).slice(2, 10), scores:g.teams.map(() => 0), race:g.teams.map(() => 0), used:{}, doubles, cur:null, idx:-1, order, got:new Set(), done:false, timer:null, enter:true};
  GM.prevFocus = document.activeElement;
  const root = $('#game-root');
  root.innerHTML = `<div class="gp gp-m-${g.mode}" role="dialog" aria-modal="true" aria-labelledby="gp-title"><div class="gp-bg" aria-hidden="true"><i></i><i></i><i></i></div>
    <div class="gp-top"><h2 id="gp-title" class="gp-t"><span class="gm-mode-ic gm-ic-${g.mode}">${GM_MODE_IC[g.mode]}</span><span class="gp-tname">${esc(g.name)}</span></h2><span id="gp-prog" class="gp-prog"></span>
      <span class="gp-top-r"><span id="gp-clock" class="gp-clock" role="timer" hidden></span>
        <button class="gp-b" data-act="gp-sound" aria-pressed="${!!g.opts.sound}" title="Sounds on or off"><span class="gp-snd">${g.opts.sound ? '🔊' : '🔈'}</span><span class="sr-only">Sounds</span></button>
        <button class="gp-b" data-act="gp-full" title="Full screen (F)">${ico('expand', 15)}<span class="gp-bl">Full screen</span></button>
        <button class="gp-b" data-act="gp-close" title="Leave the game (Esc twice)">✕<span class="gp-bl">Leave</span></button></span></div>
    <div id="gp-stage" class="gp-stage" tabindex="-1"></div>
    <div id="gp-teams" class="gp-teams" role="group" aria-label="Team scores"></div>
    <div id="gp-live" class="sr-only" aria-live="polite"></div></div>`;
  GM.bg = ['header', 'main:not([hidden])', '#backup-banner', '#tour-nudge', '#skip-link'].flatMap(q => $$(q)); GM.bg.forEach(x => x.setAttribute('inert', ''));
  document.body.classList.add('gp-on');
  if (GP_RO){ GM.roKey = ''; GP_RO.observe($('#gp-stage')); }
  if (g.mode !== 'board') gpNext(); else gpRender();
  g.played = (g.played || 0) + 1; g.lastPlayed = new Date().toISOString(); saveSoon();
  const f = $('#gp-stage .gp-tile:not([disabled])') || $('#gp-stage [data-act="gp-reveal"]') || $('#gp-stage .btn.primary') || $('#gp-stage .btn'); if (f) f.focus({preventScroll:true});
}
function gpClose(){
  if (!GM.play) return; gpTimerStop(); GM.play = null; if (GP_RO) GP_RO.disconnect();
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  $('#game-root').innerHTML = ''; GM.bg.forEach(x => x.removeAttribute('inert')); document.body.classList.remove('gp-on');
  if (S.ui.ws === 'games') renderGames();
  if (GM.prevFocus && GM.prevFocus.isConnected && GM.prevFocus.focus) GM.prevFocus.focus();
}
const gpSay = msg => { const el = $('#gp-live'); if (el){ el.textContent = ''; setTimeout(() => { el.textContent = msg; }, 30); } };
function gpSound(kind){ const P = GM.play; if (!P || !P.g.opts.sound || typeof bdAudio !== 'function') return; try {
  const ctx = bdAudio(); if (!ctx) return;
  if (kind === 'right'){ bdTone(ctx, {f:660, t:0, dur:0.12, vol:0.18}); bdTone(ctx, {f:880, t:0.11, dur:0.18, vol:0.18}); bdTone(ctx, {f:1320, t:0.24, dur:0.25, vol:0.12}); }
  else if (kind === 'wrong'){ bdTone(ctx, {f:220, type:'square', t:0, dur:0.25, vol:0.08}); }
  else if (kind === 'reveal'){ bdTone(ctx, {f:523, t:0, dur:0.12, vol:0.14}); bdTone(ctx, {f:784, t:0.1, dur:0.2, vol:0.14}); }
  else if (kind === 'open'){ bdTone(ctx, {f:392, t:0, dur:0.09, vol:0.1}); bdTone(ctx, {f:587, t:0.07, dur:0.14, vol:0.1}); }
  else if (kind === 'tick'){ bdTone(ctx, {f:1000, t:0, dur:0.05, vol:0.06}); }
  else if (kind === 'double'){ [523, 659, 784, 1047, 1319].forEach((f, i) => bdTone(ctx, {f, t:i * 0.08, dur:0.22, vol:0.13})); }
  else if (kind === 'end'){ [523, 659, 784, 1047].forEach((f, i) => bdTone(ctx, {f, t:i * 0.13, dur:0.3, vol:0.16})); }
  else if (kind === 'time'){ bdTone(ctx, {f:392, type:'triangle', t:0, dur:0.35, vol:0.2}); bdTone(ctx, {f:294, type:'triangle', t:0.3, dur:0.5, vol:0.2}); }
} catch {} }
const gpTilePts = cur => cur.pts * (cur.double ? 2 : 1);
function gpTeamsHTML(){
  const P = GM.play, g = P.g, cur = !P.done ? P.cur : null;
  const quizMark = P.mode !== 'board' && cur && cur.revealed;
  return g.teams.map((t, i) => {
    const on = P.got.has(i), sc = P.mode === 'race' ? `${P.race[i]}<small>/${+g.opts.finish}</small>` : P.scores[i];
    if (quizMark) return `<button class="gp-team mark${on ? ' on' : ''}" style="--tc:${esc(t.color)}" data-act="gp-mark" data-t="${i}" aria-pressed="${on}"><span class="gp-tn">${esc(t.name)} <span class="gp-tsc">${sc}</span></span><span class="gp-ts">${on ? '✓ Got it' : 'Got it?'}</span><kbd aria-hidden="true">${i + 1}</kbd></button>`;
    let btns = '';
    if (P.mode === 'board' && !P.done){
      if (cur){ const pts = gpTilePts(cur), won = cur.winner === i;
        btns = `<span class="gp-tb">${won ? `<button class="gp-tbw" data-act="gp-award" data-t="${i}" data-d="-1" title="Undo (Shift+${i + 1})" aria-label="Undo the ${pts} points for ${esc(t.name)}">Undo</button>` : `<button class="gp-tbr" data-act="gp-award" data-t="${i}" data-d="1" aria-label="${esc(t.name)} got it right: give ${pts} points" title="Right answer (${i + 1})">✓ +${pts}</button>${g.opts.lose ? `<button class="gp-tbx" data-act="gp-award" data-t="${i}" data-d="-1" aria-label="${esc(t.name)} got it wrong: take ${pts} points" title="Wrong answer (Shift+${i + 1})">✗ −${pts}</button>` : ''}`}</span>`;
      } else btns = `<span class="gp-tb gp-adj"><button data-act="gp-award" data-t="${i}" data-d="-1" aria-label="Take ${+g.opts.step || 100} points from ${esc(t.name)}" title="Take points (Shift+${i + 1})">−</button><button data-act="gp-award" data-t="${i}" data-d="1" aria-label="Give ${+g.opts.step || 100} points to ${esc(t.name)}" title="Add points (${i + 1})">+</button></span>`;
    }
    return `<div class="gp-team${cur && cur.winner === i ? ' won' : ''}" style="--tc:${esc(t.color)}"><span class="gp-tdot" aria-hidden="true"></span><span class="gp-tx"><span class="gp-tn">${esc(t.name)}</span><span class="gp-ts" id="gp-s${i}">${sc}</span></span>${btns}${P.done ? '' : `<kbd aria-hidden="true">${i + 1}</kbd>`}</div>`;
  }).join('');
}
function gpRender(){
  const P = GM.play; if (!P) return; const g = P.g, st = $('#gp-stage');
  const doneTiles = Object.keys(P.used).length, total = P.order.length;
  $('#gp-prog').textContent = P.done ? 'Final scores' : P.mode === 'board' ? `${total - doneTiles} of ${total} tiles left` : `Question ${Math.max(1, P.idx + 1)} of ${total}`;
  if (P.done) st.innerHTML = gpPodiumHTML();
  else if (P.mode === 'board' && !P.cur) st.innerHTML = gpBoardHTML();
  else st.innerHTML = gpQuestionHTML();
  $('#gp-teams').innerHTML = gpTeamsHTML();
  st.classList.toggle('gp-has-q', !!P.cur && !P.done);
  st.scrollTop = 0; P.enter = false;
  gpFit();
}
// On the projector the question and its choices grow to fill the screen without scrolling
function gpFit(){
  if (GM.play && GM.play.mode === 'relay') return rlFit();
  const P = GM.play, st = $('#gp-stage'); if (!st) return;
  if (!P || !P.cur || P.done){ st.style.removeProperty('--gps'); return; }
  const fits = s => { st.style.setProperty('--gps', s); return st.scrollHeight <= st.clientHeight + 1; };
  let lo = 0.75, hi = 1.9;
  if (fits(hi)) lo = hi; else if (fits(lo)) for (let i = 0; i < 7; i++){ const mid = (lo + hi) / 2; if (fits(mid)) lo = mid; else hi = mid; }
  st.style.setProperty('--gps', lo.toFixed(3));
}
// refit when the stage changes size: window, full screen, or the clock appearing in the top bar
const GP_RO = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(es => { const r = es[0] && es[0].contentRect, k = r ? Math.round(r.width) + 'x' + Math.round(r.height) : ''; if (k === GM.roKey) return; GM.roKey = k; cancelAnimationFrame(GM.fitR); GM.fitR = requestAnimationFrame(gpFit); }) : null;
function gpBoardHTML(){
  const P = GM.play, g = P.g;
  return `<div class="gp-board${P.enter ? ' gp-enter' : ''}" style="--cols:${g.cats.length};--rows:${g.rows}">
    ${g.cats.map(c => `<div class="gp-cat"><span>${esc(c.name)}</span></div>`).join('')}
    ${Array.from({length:g.rows}, (_, r) => g.cats.map((c, ci) => { const t = c.tiles[r], k = ci + ',' + r, u = P.used[k], pts = gmPts(g, r);
      if (!t || (!t.c && !gmQ(t))) return '<div class="gp-tile none" aria-hidden="true"></div>';
      if (u != null){ const tm = g.teams[u]; return `<button class="gp-tile used" disabled aria-label="${esc(c.name)} ${pts}: ${tm ? 'won by ' + esc(tm.name) : 'no one got it'}"${tm ? ` style="--tc:${esc(tm.color)}"` : ''}><span class="gp-tv">${pts}</span><span class="gp-tw">${tm ? esc(tm.name) : 'No one'}</span></button>`; }
      return `<button class="gp-tile" data-act="gp-tile" data-c="${ci}" data-r="${r}" aria-label="${esc(c.name)} for ${pts}" style="--d:${(r * g.cats.length + ci) * 22}ms"><span class="gp-tv">${pts}</span></button>`; }).join('')).join('')}</div>
    <p class="gp-hint"><span>Pick a tile</span><span><kbd>←↑↓→</kbd> move</span><span><kbd>Enter</kbd> open</span><span><kbd>1</kbd>–<kbd>${g.teams.length}</kbd> points</span><span><kbd>F</kbd> full screen</span></p>`;
}
function gpAnswerHTML(inst){
  if (inst.type === 'numerical'){
    const units = {}, dec = {}; (inst.vars || []).forEach(v => { units[v.name] = v.unit; dec[v.name] = v.d; });
    (inst.allParts || inst.parts).forEach(p => { units['ans_' + (p.label0 || p.label)] = p.units; dec['ans_' + (p.label0 || p.label)] = p.d; });
    let sc = null; try { sc = instScope(inst); } catch {}
    const multi = inst.parts.length > 1;
    return `<div class="gp-cans"><span class="gp-al">Answer</span><div class="gp-alist">${inst.parts.map(p => { let how = ''; try { if (sc && p.raw && p.raw.expr && !/^\s*[A-Za-z_]\w*\s*$/.test(p.raw.expr)) how = exprHTML(p.raw.expr, sc, {units, dec}); } catch {} return `<div class="gp-arow">${multi ? `<span class="gp-apl">(${esc(p.label)})</span>` : ''}<span class="gp-aval">${p.kind && p.kind !== 'calc' ? partAnsHTML(p) : texWrap(texQty(p.display, p.units))}</span>${how ? `<span class="gp-how"><span class="gp-eq" aria-hidden="true">=</span>${how}</span>` : ''}</div>`; }).join('')}</div></div>`;
  }
  return `<div class="gp-cans"><span class="gp-al">Answer</span><div class="gp-alist"><div class="gp-arow"><span class="gp-aval">${keyAnswer(inst)}</span></div></div></div>`;
}
function gpQuestionHTML(){
  const P = GM.play, g = P.g, cur = P.cur; if (!cur) return '';
  const pts = gpTilePts(cur);
  const head = `<div class="gp-qhead"><span class="gp-chip">${esc(g.cats[cur.c].name)}</span><span class="gp-chip gp-pts">${P.mode === 'race' ? `${cur.r + 1} step${cur.r ? 's' : ''}` : pts + ' points'}</span>${cur.double ? '<span class="gp-chip gp-dbl">Double points</span>' : ''}</div>`;
  let body;
  if (cur.t.c) body = `<div class="gp-card gp-custom"><div class="gp-clue">${esc(cur.t.c.p)}</div></div>${cur.revealed ? `<div class="gp-cans"><span class="gp-al">Answer</span><div class="gp-alist"><div class="gp-arow"><span class="gp-aval">${esc(cur.t.c.a || '—')}</span></div></div></div>` : ''}`;
  else {
    const inst = cur.inst, cfg = gmCfg(), choice = ['multiple-choice', 'multi-select', 'true-false'].includes(inst.type);
    body = `<div class="gp-card">${paperOpen(cfg, 'gp-paper' + (choice ? ' gp-choice' : ''), null)}${questionHTML(inst, cfg, 'exam')}</div></div>`;
    if (choice){ const os = inst.type === 'true-false' ? [{letter:'T', html:'True', correct:inst.answer}, {letter:'F', html:'False', correct:!inst.answer}] : inst.options;
      body += `<div class="gp-opts n${os.length}"${inst.type === 'multi-select' ? ' aria-label="Choose all that apply"' : ''}>${os.map((o, i) => `<div class="gp-opt c${i % 6}${cur.revealed ? (o.correct ? ' right' : ' wrong') : ''}"><span class="gp-ol">${esc(o.letter)}</span><span class="gp-ot">${o.html}</span>${cur.revealed && o.correct ? '<span class="gp-ok" aria-label="Correct">✓</span>' : ''}</div>`).join('')}</div>`;
      if (inst.type === 'multi-select' && !cur.revealed) body += '<p class="gp-note">Choose all that apply.</p>'; }
    else if (cur.revealed) body += gpAnswerHTML(inst);
    // the solution step by step (S), the walkthrough students get in practice
    if (cur.revealed && cur.steps){ let sw = ''; try { sw = pgWorkedHTML(inst, inst.q && inst.q.topic, {print:true}); } catch {} if (sw) body += `<div class="gm-steps" style="${rlPaperVars()}">${sw}</div>`; }
  }
  const stepsBtn = cur.revealed && !cur.t.c ? `<button class="btn gp-big gp-ghost" data-act="gp-steps" aria-pressed="${!!cur.steps}">${cur.steps ? 'Hide the steps' : 'Step by step'} <kbd>S</kbd></button>` : '';
  const race = P.mode === 'race' ? gpTrackHTML() : '';
  let btns;
  if (P.mode === 'board'){
    if (cur.winner != null){ const tm = g.teams[cur.winner];
      btns = `${tm ? `<span class="gp-won" style="--tc:${esc(tm.color)}">${esc(tm.name)} +${pts}</span>` : '<span class="gp-won gp-none">No one got it</span>'}<button class="btn primary gp-big" data-act="gp-back">Back to the board <kbd>Esc</kbd></button>`; }
    else btns = `${cur.revealed ? '' : '<button class="btn primary gp-big" data-act="gp-reveal">Show answer <kbd>Space</kbd></button>'}<button class="btn gp-big" data-act="gp-nobody">No one got it</button><button class="btn gp-big gp-ghost" data-act="gp-back">Back <kbd>Esc</kbd></button>`;
  } else btns = cur.revealed ? `<span class="gp-askmark">Mark the teams that got it, then</span><button class="btn primary gp-big" data-act="gp-next">${P.idx + 1 >= P.order.length ? 'See final scores' : 'Next question'} <kbd>Enter</kbd></button>`
    : `<button class="btn primary gp-big" data-act="gp-reveal">Show answer <kbd>Space</kbd></button>`;
  const timer = g.opts.timer && !cur.revealed ? `<button class="btn gp-big gp-ghost" data-act="gp-timer" title="Start or pause the timer (T)">${P.timer && P.timer.running ? 'Pause timer' : P.timer && P.timer.left > 0 ? 'Resume timer' : 'Timer'} <kbd>T</kbd></button>` : '';
  return `${race}<div class="gp-q${cur.revealed ? ' revealed' : ''}${cur.enter ? ' gp-enter' : ''}">${head}${body}</div><div class="gp-actions">${timer}${stepsBtn}${btns}</div>`;
}
function gpTrackHTML(){
  const P = GM.play, g = P.g, fin = +g.opts.finish || 12;
  return `<div class="gp-track" role="group" aria-label="Race standings" style="--fin:${fin}">${g.teams.map((t, i) => { const p = Math.min(1, P.race[i] / fin); return `<div class="gp-lane" style="--tc:${esc(t.color)};--p:${p.toFixed(4)}"><span class="gp-ln">${esc(t.name)}</span><span class="gp-road"><span class="gp-trail"></span><span class="gp-flag" aria-hidden="true"></span><span class="gp-runner" aria-hidden="true">${esc(t.name.slice(0, 1))}</span></span><span class="gp-lp">${P.race[i]}<small>/${fin}</small></span></div>`; }).join('')}</div>`;
}
function gpPodiumHTML(){
  const P = GM.play, g = P.g, val = i => P.mode === 'race' ? P.race[i] : P.scores[i];
  const rank = g.teams.map((t, i) => ({t, i, v:val(i)})).sort((a, b) => b.v - a.v), top = rank[0], tie = rank[1] && rank[1].v === top.v;
  const place = x => 1 + rank.filter(y => y.v > x.v).length;
  const podium = [rank[1], rank[0], rank[2]].filter(Boolean);
  return `<div class="gp-end"><p class="gp-eyebrow">${tie ? 'It’s a tie' : 'The winner is'}</p><h3 class="gp-win" style="--tc:${esc(top.t.color)}">${tie ? rank.filter(x => x.v === top.v).map(x => esc(x.t.name)).join(' & ') : esc(top.t.name)}</h3>
    <div class="gp-podium">${podium.map(x => { const pl = place(x); return `<div class="gp-step p${rank.indexOf(x) + 1}" style="--tc:${esc(x.t.color)}"><span class="gp-pn">${esc(x.t.name)}</span><span class="gp-pv">${x.v}${P.mode === 'race' ? ' steps' : ''}</span><span class="gp-pb"><b>${pl}</b></span></div>`; }).join('')}</div>
    ${rank.length > 3 ? `<p class="gp-rest">${rank.slice(3).map(x => `${place(x)}. ${esc(x.t.name)} · ${x.v}`).join('   ')}</p>` : ''}
    <div class="gp-actions"><button class="btn primary gp-big" data-act="gp-again">Play again with new numbers</button><button class="btn gp-big" data-act="gp-close">Done</button></div></div>`;
}
function gpFocus(sel){ const b = $(sel); if (b) b.focus({preventScroll:true}); return !!b; }
function gpOpenTile(c, r){
  const P = GM.play; if (!P || P.done) return; const g = P.g, t = g.cats[c].tiles[r]; if (!t || P.used[c + ',' + r] != null) return;
  P.cur = {t, c, r, pts:gmPts(g, r), inst:gpInst(t, c + ',' + r), revealed:false, winner:null, double:P.doubles.has(c + ',' + r), enter:true};
  if (!t.c && !P.cur.inst){ P.cur = null; return; }
  gpRender(); P.cur.enter = false; gpTimerAuto();
  if (P.cur.double){ gpSound('double'); gpSay('Double points!'); } else gpSound('open');
  gpFocus('#gp-stage [data-act="gp-reveal"]') || gpFocus('#gp-stage .btn');
}
function gpNext(){
  const P = GM.play; if (!P) return;
  if (P.mode !== 'board' && P.cur && P.cur.revealed){ // score the marked teams
    P.got.forEach(i => { if (P.mode === 'race') P.race[i] += P.cur.r + 1; else P.scores[i] += P.cur.pts; });
    if (P.got.size) gpSound('right');
    if (P.mode === 'race' && P.race.some(v => v >= +P.g.opts.finish)){ gpFinish(); return; }
  }
  P.got = new Set(); gpTimerStop(); P.idx++;
  if (P.idx >= P.order.length){ gpFinish(); return; }
  const o = P.order[P.idx]; P.cur = {t:o.t, c:o.c, r:o.r, pts:gmPts(P.g, o.r), inst:gpInst(o.t, o.c + ',' + o.r), revealed:false, winner:null, enter:true};
  if (!o.t.c && !P.cur.inst){ gpNext(); return; }
  gpRender(); P.cur.enter = false; gpTimerAuto();
  gpFocus('#gp-stage [data-act="gp-reveal"]');
}
function gpFinish(){ const P = GM.play; gpTimerStop(); P.done = true; P.cur = null; gpRender(); gpSound('end'); gpConfetti(); gpFocus('#gp-stage [data-act="gp-again"]'); gpSay('Game over. ' + $('#gp-stage .gp-win').textContent + ' wins.'); }
function gpReveal(){
  const P = GM.play; if (!P || !P.cur || P.cur.revealed) return; P.cur.revealed = true; gpTimerStop(); gpSound('reveal'); gpRender(); gpSay('Answer shown');
  if (P.mode === 'board'){ gpFocus('#gp-stage'); return; } // the teacher gives points with the team buttons or 1–N, so Space can't give them by accident
  gpFocus('#gp-stage [data-act="gp-next"]') || gpFocus('#gp-teams .gp-team.mark') || gpFocus('#gp-stage [data-act="gp-back"]');
}
function gpBump(i){ const el = $('#gp-s' + i); if (!el) return; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
// Board scoring. With a tile open: + gives the tile's points and closes it (pressing another team's number moves them),
// Shift or ✗ takes points for a wrong answer, and Shift on the winner undoes the award. With no tile open, +/− adjust by one step.
function gpAward(i, d){
  const P = GM.play; if (!P || P.done) return; const g = P.g; if (!g.teams[i]) return;
  if (P.mode !== 'board'){ if (P.cur && P.cur.revealed) gpMark(i); return; }
  const cur = P.cur, name = g.teams[i].name;
  if (!cur){ const st = +g.opts.step || 100; P.scores[i] += d * st; gpSay(`${name} ${d > 0 ? '+' : '−'}${st}. ${P.scores[i]} points.`); $('#gp-teams').innerHTML = gpTeamsHTML(); gpBump(i); gpFocus(`#gp-teams [data-t="${i}"][data-d="${d}"]`); return; }
  const pts = gpTilePts(cur), k = gpTileKey(cur);
  if (d > 0){
    if (cur.winner === i) return;
    if (cur.winner != null && cur.winner >= 0) P.scores[cur.winner] -= pts; // moving the points to another team
    P.scores[i] += pts; cur.winner = i; P.used[k] = i; cur.revealed = true; gpTimerStop(); gpSound('right');
    gpRender(); gpBump(i); gpSay(`${name} +${pts}. ${P.scores[i]} points.`); gpFocus('#gp-stage [data-act="gp-back"]');
    return;
  }
  if (cur.winner === i){ P.scores[i] -= pts; cur.winner = null; delete P.used[k]; gpRender(); gpBump(i); gpSay(`Took back ${pts} from ${name}.`); gpFocus(`#gp-teams [data-t="${i}"][data-d="1"]`); return; }
  P.scores[i] -= pts; gpSound('wrong'); $('#gp-teams').innerHTML = gpTeamsHTML(); gpBump(i); gpSay(`${name} −${pts}. ${P.scores[i]} points.`);
}
function gpAfterTile(){ const P = GM.play; P.enter = true; if (Object.keys(P.used).length >= P.order.length) gpFinish(); else { gpRender(); gpFocus('#gp-stage .gp-tile:not([disabled])'); } }
function gpMark(i){ const P = GM.play; if (!P || !P.cur || !P.cur.revealed) return; if (P.got.has(i)) P.got.delete(i); else P.got.add(i); $('#gp-teams').innerHTML = gpTeamsHTML(); gpFocus(`#gp-teams [data-t="${i}"]`); }
// Timer: counts down in the top bar; in a speed quiz or race the answer shows when time runs out
function gpTimerAuto(){ const P = GM.play; if (P && +P.g.opts.timer > 0) gpTimerStart(+P.g.opts.timer); }
function gpTimerStart(sec){ const P = GM.play; gpTimerStop(); P.timer = {left:sec, total:sec, running:true, id:setInterval(gpTick, 1000)}; gpClock(); }
function gpTimerStop(){ const P = GM.play; if (P && P.timer){ clearInterval(P.timer.id); P.timer = null; } gpClock(); }
function gpTick(){ const P = GM.play; if (!P || !P.timer || !P.timer.running) return; P.timer.left--; if (P.timer.left <= 5 && P.timer.left > 0) gpSound('tick');
  if (P.timer.left <= 0){ clearInterval(P.timer.id); P.timer.running = false; P.timer.left = 0; gpSound('time'); gpSay('Time is up'); if (P.mode !== 'board') gpReveal(); }
  gpClock(); }
function gpClock(){
  const P = GM.play, el = $('#gp-clock'); if (!el) return; const T = P && P.timer;
  if (!T){ el.hidden = true; return; }
  el.hidden = false; const f = T.total ? T.left / T.total : 0, r = 15, C = 2 * Math.PI * r;
  el.className = 'gp-clock' + (T.left <= 5 ? ' low' : '') + (T.left === 0 ? ' out' : '') + (T.running ? '' : ' paused');
  el.innerHTML = `<svg viewBox="0 0 36 36" width="34" height="34" aria-hidden="true"><circle cx="18" cy="18" r="${r}" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="3.5"/><circle class="gp-arc" cx="18" cy="18" r="${r}" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="${C.toFixed(2)}" stroke-dashoffset="${(C * (1 - f)).toFixed(2)}" transform="rotate(-90 18 18)"/></svg><span>${T.left >= 60 ? Math.floor(T.left / 60) + ':' + String(T.left % 60).padStart(2, '0') : T.left}</span>`;
  el.setAttribute('aria-label', T.left ? `${T.left} seconds left${T.running ? '' : ', paused'}` : 'Time is up');
  const b = $('#gp-stage [data-act="gp-timer"]'); if (b) b.innerHTML = `${T.running ? 'Pause timer' : T.left > 0 ? 'Resume timer' : 'Timer'} <kbd>T</kbd>`;
}
function gpConfetti(){
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const host = $('#game-root .gp'); if (!host) return; const box = document.createElement('div'); box.className = 'gp-confetti'; box.setAttribute('aria-hidden', 'true');
  const cols = GM.play ? GM.play.g.teams.map(t => t.color).concat(['#ffd60a', '#ffffff', '#64d2ff']) : ['#ffd60a'];
  box.innerHTML = Array.from({length:120}, () => `<i style="left:${(Math.random() * 100).toFixed(1)}%;background:${cols[Math.floor(Math.random() * cols.length)]};animation-delay:${(Math.random() * 0.9).toFixed(2)}s;animation-duration:${(2.4 + Math.random() * 1.8).toFixed(2)}s;--dx:${(Math.random() * 160 - 80).toFixed(0)}px;--rot:${(Math.random() * 720 - 360).toFixed(0)}deg;width:${(6 + Math.random() * 6).toFixed(0)}px;height:${(8 + Math.random() * 8).toFixed(0)}px"></i>`).join('');
  host.appendChild(box); setTimeout(() => box.remove(), 5200);
}
Object.assign(ACT, {
  'gp-close':() => gpClose(),
  'gp-full':() => { const el = $('#game-root .gp'); if (document.fullscreenElement){ document.exitFullscreen().catch(() => {}); return; } if (el && el.requestFullscreen) el.requestFullscreen().catch(() => toast('Full screen isn’t available here. Try your browser’s full screen (F11, or Ctrl+Cmd+F on a Mac).', 'error')); else toast('Full screen isn’t available here', 'error'); },
  'gp-sound':b => { const P = GM.play; if (!P) return; P.g.opts.sound = !P.g.opts.sound; saveSoon(); b.setAttribute('aria-pressed', P.g.opts.sound); const s = $('.gp-snd', b); if (s) s.textContent = P.g.opts.sound ? '🔊' : '🔈'; },
  'gp-tile':b => gpOpenTile(+b.dataset.c, +b.dataset.r),
  'gp-reveal':() => gpReveal(),
  'gp-steps':() => { const P = GM.play; if (!P || !P.cur || !P.cur.revealed) return; P.cur.steps = !P.cur.steps; gpRender(); gpSay(P.cur.steps ? 'Steps shown' : 'Steps hidden'); gpFocus('#gp-stage [data-act="gp-steps"]'); },
  'gp-back':() => { const P = GM.play; if (!P || !P.cur) return; const c = P.cur.c, r = P.cur.r, used = P.used[gpTileKey(P.cur)] != null; gpTimerStop(); P.cur = null;
    if (used){ gpAfterTile(); return; } P.enter = true; gpRender(); gpFocus(`#gp-stage .gp-tile[data-c="${c}"][data-r="${r}"]`) || gpFocus('#gp-stage .gp-tile:not([disabled])'); },
  'gp-nobody':() => { const P = GM.play; if (!P || !P.cur) return; const k = gpTileKey(P.cur); gpTimerStop(); gpSound('wrong');
    if (P.cur.revealed){ P.used[k] = -1; P.cur = null; gpAfterTile(); return; }
    P.used[k] = -1; P.cur.winner = -1; P.cur.revealed = true; gpRender(); gpSay('No one got it. Answer shown.'); gpFocus('#gp-stage [data-act="gp-back"]'); },
  'gp-award':b => gpAward(+b.dataset.t, +b.dataset.d),
  'gp-mark':b => gpMark(+b.dataset.t),
  'gp-next':() => gpNext(),
  'gp-timer':() => { const P = GM.play; if (!P) return; if (!P.timer) gpTimerStart(+P.g.opts.timer || 30); else if (P.timer.running){ P.timer.running = false; clearInterval(P.timer.id); } else if (P.timer.left > 0){ P.timer.running = true; P.timer.id = setInterval(gpTick, 1000); } else gpTimerStart(+P.g.opts.timer || 30); gpClock(); },
  'gp-again':() => { const P = GM.play; if (!P) return; const g = P.g; gpClose(); gpOpen(g); },
});
document.addEventListener('keydown', e => {
  const P = GM.play; if (!P || $('#modal-root').innerHTML) return;
  const k = e.key;
  if ((e.ctrlKey || e.metaKey) && /^[bkzy]$/i.test(k)){ e.preventDefault(); e.stopPropagation(); return; } // keep the app's shortcuts from acting behind the game
  const tag = e.target.tagName; if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  const dig = /^Digit[1-8]$/.test(e.code) ? +e.code.slice(5) : /^[1-8]$/.test(k) ? +k : 0;
  if (k === 'Escape'){ e.preventDefault(); e.stopPropagation();
    if (P.mode === 'relay' && P.panel){ rlPanel(false); gpFocus('#rl-acts .btn.primary') || gpFocus('#gp-stage .btn.primary') || gpFocus('#gp-stage .btn'); return; }
    if (P.cur && P.mode === 'board'){ ACT['gp-back'](); return; }
    if (Date.now() - GM.escAt < 2500 || P.done){ gpClose(); return; } GM.escAt = Date.now(); toast('Press Esc again to leave the game'); return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (P.mode === 'relay'){ rlKey(e); return; }
  if (P.mode === 'bus'){ busKey(e); return; }
  if (dig && dig <= P.g.teams.length){ e.preventDefault(); if (P.mode === 'board') gpAward(dig - 1, e.shiftKey ? -1 : 1); else gpMark(dig - 1); return; }
  if (k === 'f' || k === 'F'){ e.preventDefault(); ACT['gp-full'](); return; }
  if ((k === 't' || k === 'T') && P.cur && +P.g.opts.timer > 0 && P.cur.winner == null){ e.preventDefault(); ACT['gp-timer'](); return; }
  if (P.done) return;
  const onBtn = e.target.closest && e.target.closest('button');
  if ((k === 's' || k === 'S') && P.cur && P.cur.revealed && !P.cur.t.c && !e.ctrlKey && !e.metaKey){ e.preventDefault(); ACT['gp-steps'](); return; }
  if (k === ' ' && P.cur && !(onBtn && onBtn.matches('.gp-team.mark'))){ e.preventDefault(); if (!P.cur.revealed) gpReveal(); else if (P.mode !== 'board') gpNext(); else if (P.cur.winner != null) ACT['gp-back'](); return; }
  if ((k === 'Enter' || k === 'ArrowRight' || k === 'n' || k === 'N') && P.mode !== 'board' && P.cur && P.cur.revealed && !(k === 'Enter' && onBtn)){ e.preventDefault(); gpNext(); return; }
  if (k === 'Enter' && P.mode === 'board' && P.cur && P.cur.winner != null && !onBtn){ e.preventDefault(); ACT['gp-back'](); return; }
  if (P.mode === 'board' && !P.cur && /^Arrow/.test(k)){
    const t = e.target.closest && e.target.closest('.gp-tile'), grid = $$('#gp-stage .gp-tile'), cols = P.g.cats.length;
    if (!grid.length) return; e.preventDefault();
    if (!t){ (grid.find(x => !x.disabled && !x.classList.contains('none')) || grid[0]).focus(); return; }
    const i = grid.indexOf(t), step = {ArrowLeft:-1, ArrowRight:1, ArrowUp:-cols, ArrowDown:cols}[k];
    for (let j = i + step; j >= 0 && j < grid.length; j += step){ if (Math.abs(step) === 1 && Math.floor(j / cols) !== Math.floor(i / cols)) break; if (!grid[j].classList.contains('none') && !grid[j].disabled){ grid[j].focus(); break; } }
  }
}, true);
document.addEventListener('fullscreenchange', () => { const b = $('#game-root [data-act="gp-full"] .gp-bl'); if (b) b.textContent = document.fullscreenElement ? 'Exit full screen' : 'Full screen'; });
