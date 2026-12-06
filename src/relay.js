/* ---------- Newton's Relay ----------
   A whiteboard relay for groups. Each problem goes around the group on one whiteboard: the reference image, then the
   givens and the equation, then the math, then the Rewriter/Checker copies the full solution onto the big board and
   sits back down. Each problem, a fun rule picks who starts in every group (or roles move one seat clockwise). The first group to sit back down gets the most points
   (8 with eight groups), the next group one less, and a group that helps another group gets a bonus.
   A relay is a game in S.games with mode 'relay'. Its numbers stay the same until the teacher asks for new ones, so a
   printed key stays right, and the game in progress is saved in g.relay.live, so a reload or a closed tab can pick it up. */
const RL_ROLES = [
  {n:'Reference image', d:'Draw the situation, or the free-body diagram'},
  {n:'Givens & equation writer', d:'List the givens and the unknown, then write the equation'},
  {n:'Solver', d:'Plug in the numbers and find the answer, with units'},
  {n:'Rewriter/Checker', d:'Check the work, then rewrite the full solution on the big board'}];
// Who starts: a fun rule on the screen picks the starter in every group, a new rule each problem. The id's letter is its group.
const RL_START_GROUPS = [['b', 'Birthdays'], ['n', 'Names'], ['s', 'Where you sit'], ['t', 'Today'], ['f', 'Favorites, A to Z'], ['g', 'Quick games'], ['c', 'Clothes'], ['o', 'Your own']];
const RL_STARTS = [
  ['b1', '🎂', 'Birthday closest to today', 'The person whose birthday is closest to today'],
  ['b2', '🎈', 'Next birthday coming up', 'The person whose birthday comes up next'],
  ['b3', '🎁', 'Most recent birthday', 'The person who had the most recent birthday'],
  ['b4', '❄️', 'Born earliest in the year', 'The person born earliest in the year (closest to January 1)'],
  ['b5', '🎆', 'Born latest in the year', 'The person born latest in the year (closest to December 31)'],
  ['b6', '📅', 'Smallest birthday date', 'The person whose birthday has the smallest date (the 2nd beats the 20th)'],
  ['n1', '🔤', 'First name, first A to Z', 'The person whose first name comes first in ABC order'],
  ['n2', '🔡', 'First name, last A to Z', 'The person whose first name comes last in ABC order'],
  ['n3', '📛', 'Last name, first A to Z', 'The person whose last name comes first in ABC order'],
  ['n4', '🏷️', 'Last name, last A to Z', 'The person whose last name comes last in ABC order'],
  ['n5', '✏️', 'Longest first name', 'The person with the longest first name'],
  ['n6', '✂️', 'Shortest first name', 'The person with the shortest first name'],
  ['n7', '📏', 'Longest last name', 'The person with the longest last name'],
  ['n8', '🅰️', 'Most vowels in first name', 'The person with the most vowels in their first name'],
  ['n9', '🍎', 'Most letters shared with NEWTON', 'The person whose first name shares the most letters with N-E-W-T-O-N'],
  ['s1', '↪️', 'Left of the last starter', 'The person to the left of last problem’s starter'],
  ['s2', '🚪', 'Closest to the door', 'The person sitting closest to the door'],
  ['s3', '🪟', 'Closest to a window', 'The person sitting closest to a window'],
  ['s4', '🧑‍🏫', 'Closest to the front', 'The person sitting closest to the front of the room'],
  ['s5', '🔙', 'Farthest from the front', 'The person sitting farthest from the front of the room'],
  ['s6', '🗑️', 'Closest to the trash can', 'The person sitting closest to the trash can'],
  ['t1', '⏰', 'Woke up earliest today', 'The person who woke up earliest today'],
  ['t2', '🏫', 'Got to school first today', 'The person who got to school earliest today'],
  ['t3', '💧', 'Most recent sip of water', 'The person who most recently drank some water'],
  ['t4', '👋', 'Said hi to the teacher first', 'The person who said hi to the teacher first today'],
  ['t5', '🐾', 'Most recently pet a dog or cat', 'The person who most recently pet a dog or cat'],
  ['t6', '🎵', 'Most recently listened to music', 'The person who most recently listened to music'],
  ['t7', '📖', 'Most recently finished a book', 'The person who most recently finished reading a book'],
  ['t8', '🏀', 'Most recently played a sport', 'The person who most recently played a sport'],
  ['f1', '🎨', 'Favorite color', 'The person whose favorite color comes first in ABC order'],
  ['f2', '🍕', 'Favorite food', 'The person whose favorite food comes first in ABC order'],
  ['f3', '🍓', 'Favorite fruit (last A to Z)', 'The person whose favorite fruit comes last in ABC order'],
  ['f4', '🐼', 'Favorite animal', 'The person whose favorite animal comes first in ABC order'],
  ['f5', '🎤', 'Favorite singer or band', 'The person whose favorite singer or band comes first in ABC order'],
  ['f6', '🪐', 'Favorite planet', 'The person whose favorite planet comes first in ABC order'],
  ['g1', '✊', 'Rock, paper, scissors', 'The winner of a quick rock, paper, scissors'],
  ['g2', '🖐️', 'Most fingers on 3, 2, 1', 'On “3, 2, 1” everyone holds up 0 to 5 fingers: the most fingers starts'],
  ['g3', '🙋', 'First hand up', 'The first person to raise a hand, right now'],
  ['g4', '🤝', 'Someone who hasn’t started yet', 'Someone who hasn’t started yet (the group picks)'],
  ['c1', '🔵', 'Wearing the most blue', 'The person wearing the most blue'],
  ['c2', '🌈', 'Wearing the most colors', 'The person wearing the most different colors']].map(([id, e, s, t]) => ({id, e, s, t}));
// the rules this relay uses: the ones left on, plus the teacher's own (all of them if every one is off)
function rlStartList(g){
  const st = g.relay.starts, off = new Set(st.off), on = RL_STARTS.filter(x => !off.has(x.id)).concat(st.own.map((t, i) => ({id:'o' + i, e:'⭐', s:t, t:t.charAt(0).toUpperCase() + t.slice(1)})));
  return on.length ? on : RL_STARTS;
}
// this problem's rule: the game shuffles the list once, then walks through it, so no rule repeats until all have come up
function rlStartRule(P, round){
  const list = rlStartList(P.g); let order = shuffle(list.map((x, i) => i), mulberry32(seedHash((P.rseed || P.seed) + '|starts|' + list.length)));
  // "left of last problem's starter" goes to the end of the line: the first problem has no last starter, and one order for every
  // problem means New rule and the next problem always bring a rule not just shown
  order = order.filter(i => list[i].id !== 's1').concat(order.filter(i => list[i].id === 's1'));
  let k = (round + (P.rOff || 0)) % order.length; if (round === 0 && list[order[k]].id === 's1' && order.length > 1) k = 0;
  return list[order[k]];
}
const RL_COLORS = ['#2563eb', '#e11d48', '#059669', '#d97706', '#7c3aed', '#0891b2', '#db2777', '#65a30d'];
const RL_TIMES = [[0, 'No limit (the clock counts up)'], [180, '3 minutes'], [240, '4 minutes'], [300, '5 minutes'], [360, '6 minutes'], [480, '8 minutes'], [600, '10 minutes']];
const RL_IC = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="4.6" r="2.1"/><circle cx="19.4" cy="12" r="2.1"/><circle cx="12" cy="19.4" r="2.1"/><circle cx="4.6" cy="12" r="2.1"/><path d="M15.2 5.5a7.6 7.6 0 0 1 3.3 3.3M18.5 15.2a7.6 7.6 0 0 1-3.3 3.3M8.8 18.5a7.6 7.6 0 0 1-3.3-3.3M5.5 8.8a7.6 7.6 0 0 1 3.3-3.3"/><path d="M17.3 6.9l1.2 1.9-2.2.1"/></svg>';
const RL_MAX_ITEMS = 30;
const RL_X = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
const RL_SND = ['<path d="M15.5 8.6a4.6 4.6 0 0 1 0 6.8M18.2 6a8.4 8.4 0 0 1 0 12"/>', '<path d="M16 9.5l5 5M21 9.5l-5 5"/>'].map((w, i) => `<svg class="${i ? 'rl-snd-off' : 'rl-snd-on'}" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5h3.4L12 5.8v12.4l-4.6-3.7H4z"/>${w}</svg>`).join('');
const rlMini = g => `<div class="rl-mini" aria-hidden="true">${RL_IC.replace('width="22" height="22"', 'width="58" height="58"')}<span class="rl-mini-g">${g.teams.slice(0, 8).map(t => `<i style="background:${esc(t.color)}"></i>`).join('')}</span></div>`;
const rlSeed = () => Math.random().toString(36).slice(2, 8);
const rlTeams = n => Array.from({length:Math.max(2, Math.min(8, n))}, (_, i) => ({name:'Group ' + (i + 1), color:RL_COLORS[i % RL_COLORS.length]}));
const rlOrd = n => { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); };
const rlHasPic = q => !!(q && q.image && q.image.mode && q.image.mode !== 'none');
const rlFits = q => !!q && !q.retired && !qTest(q) && q.type === 'numerical' && !(q.data && q.data.on) && (q.parts || []).length > 0;
const rlQ = (g, i) => { const x = g.relay.items[i], q = x && S.bank.find(b => b.id === x.q); return rlFits(q) ? rlWithEd(q, x.ed) : null; };
// The relay's own wording for a problem, laid over the bank question (same id, so the same numbers)
function rlWithEd(q, ed){
  if (!ed || typeof ed !== 'object') return q;
  const c = clone(q);
  if (typeof ed.title === 'string' && ed.title.trim()) c.title = ed.title;
  if (typeof ed.stem === 'string') c.stem = ed.stem;
  if (ed.parts && Array.isArray(c.parts)) c.parts.forEach((p, j) => { const t = ed.parts[rlPartLabel(p, j)]; if (typeof t === 'string') p.prompt = t; });
  return c;
}
const rlCount = g => g.relay.items.filter((x, i) => rlQ(g, i)).length;
function rlNorm(g){
  const r = g.relay = Object.assign({items:[], rotate:true, scale:1, help:2, set:1}, g.relay || {});
  r.items = (Array.isArray(r.items) ? r.items : []).filter(x => x && typeof x.q === 'string').slice(0, RL_MAX_ITEMS);
  r.items.forEach(x => { if (Array.isArray(x.off)) x.off = x.off.filter(l => typeof l === 'string').slice(0, 26); else delete x.off; if (x.off && !x.off.length) delete x.off;
    if (x.ed && (typeof x.ed !== 'object' || Array.isArray(x.ed))) delete x.ed;
    if (x.ed){ const e = x.ed, o = {}; if (typeof e.title === 'string') o.title = e.title.slice(0, 120); if (typeof e.stem === 'string') o.stem = e.stem.slice(0, 6000); if (isObj(e.parts)){ o.parts = {}; Object.keys(e.parts).slice(0, 26).forEach(k => { if (typeof e.parts[k] === 'string') o.parts[String(k).slice(0, 8)] = e.parts[k].slice(0, 2000); }); } x.ed = o; } });
  r.roles = (Array.isArray(r.roles) && r.roles.length ? r.roles : RL_ROLES).slice(0, 6).map(x => ({n:String((x && x.n) || 'Role').slice(0, 40), d:String((x && x.d) || '').slice(0, 140)}));
  r.rotate = r.rotate !== false; r.scale = +r.scale === 100 ? 100 : 1;
  r.help = Math.max(0, Math.min(5000, Math.round(+r.help) || 0)); r.set = Math.max(1, Math.floor(+r.set) || 1);
  if (typeof r.seed !== 'string' || !r.seed) r.seed = rlSeed();
  const st = r.starts = Object.assign({mode:'rule', off:[], own:[]}, isObj(r.starts) ? r.starts : {});
  st.mode = st.mode === 'seat' ? 'seat' : 'rule'; st.off = (Array.isArray(st.off) ? st.off : []).filter(x => typeof x === 'string').slice(0, 100);
  st.own = (Array.isArray(st.own) ? st.own : []).map(x => String(x == null ? '' : x).trim().slice(0, 100)).filter(Boolean).slice(0, 40);
  return g;
}
function rlTopics(){ const c = {}; S.bank.forEach(q => { if (rlFits(q)){ const t = q.topic || 'General'; c[t] = (c[t] || 0) + 1; } }); return Object.entries(c).sort((a, b) => unitSort(a[0], b[0])); }
// Relay-worthy: several parts, a picture, medium or spicy, and enough of a story to draw
function rlScore(q){ const n = (q.parts || []).length, h = heatOf(q); return (n >= 2 ? 3 : 0) + (n >= 3 ? 1 : 0) + (h === 'spicy' || h === 'medium' ? 2 : 0) + (rlHasPic(q) ? 1 : 0) - (String(q.stem || '').replace(/<[^>]+>/g, '').length < 90 ? 1 : 0); }
// like: the difficulty to look for first (a swap keeps the difficulty of the problem it replaces)
function rlPick(topics, n, avoid, like){
  const rng = mulberry32((Math.random() * 4294967296) >>> 0), rank = {mild:0, medium:1, spicy:2}, hv = q => rank[heatOf(q)] != null ? heatOf(q) : 'medium';
  const pools = topics.map(t => { const p = S.bank.filter(q => rlFits(q) && (q.topic || 'General') === t && !(avoid && avoid.has(q.id))), k = new Map(p.map(q => [q.id, rlScore(q) + rng() * 3])); return p.sort((a, b) => k.get(b.id) - k.get(a.id)); });
  // a spread of difficulty, so the first problems warm everyone up: about 1 in 8 mild, 3 in 8 medium, the rest spicy
  const want = like && rank[like] != null ? {mild:0, medium:0, spicy:0, [like]:n} : {mild:Math.floor(n / 8), medium:Math.round(n * 3 / 8)};
  if (!(like && rank[like] != null)) want.spicy = n - want.mild - want.medium;
  const have = {mild:0, medium:0, spicy:0}, out = [];
  for (let i = 0; out.length < n && pools.some(p => p.length); i++){
    const p = pools[i % pools.length]; if (!p.length) continue;
    const need = ['spicy', 'medium', 'mild'].filter(h => have[h] < want[h]).sort((x, y) => (want[y] - have[y]) / want[y] - (want[x] - have[x]) / want[x]);
    let j = -1; for (const h of need){ j = p.findIndex(q => hv(q) === h); if (j >= 0) break; }
    const q = p.splice(Math.max(0, j), 1)[0]; out.push(q); have[hv(q)]++;
  }
  // warm up first: mild, then medium, then spicy, with the units still mixed
  return out.map((q, i) => ({q, i})).sort((a, b) => (rank[heatOf(a.q)] ?? 1) - (rank[heatOf(b.q)] ?? 1) || a.i - b.i).map(x => x.q);
}
function rlMake(name, topics, n, groups){
  const g = {id:'gm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name, created:new Date().toISOString(), mode:'relay', rows:5, cats:[], teams:rlTeams(groups), opts:{timer:0, sound:true, step:1, quick:false}, relay:{items:rlPick(topics, n).map(q => ({q:q.id})), topics}};
  gmNorm(g); if (homeCourse()) g.opts.level = homeCourse(); gmList().unshift(g); return g;
}
function rlInst(g, i, seed){
  const x = g.relay.items[i], q = rlQ(g, i); if (!q) return null;
  const occ = g.relay.items.slice(0, i).filter(y => y.q === x.q).length;
  let inst; try { inst = instantiate(q, mulberry32(seedHash((seed || g.relay.seed) + '|' + q.id + '|' + occ)), gmCfg(g)); } catch { return null; }
  if (!inst || !Array.isArray(inst.parts) || !inst.parts.length) return null;
  const off = new Set(x.off || []); if (off.size) instKeepParts(inst, p => !off.has(p.label0 || p.label));
  inst.num = ''; inst.boxes = []; inst.partBoxes = null; inst.fillPage = false; inst.blank = null; return inst;
}
// Parts of a relay problem: label (as the bank has it), the prompt, and whether it is on
const rlPartLabel = (p, j) => String((p && p.label) || String.fromCharCode(97 + j)).trim();
function rlPartsOf(x, q){ const off = new Set(x.off || []); return (q.parts || []).map((p, j) => ({l:rlPartLabel(p, j), on:!off.has(rlPartLabel(p, j)), prompt:gmPlain((p && p.prompt) || '')})); }
// A note when switching parts off leaves a shown part asking about a hidden one, or hides a number given only in a hidden part
function rlPartsNote(q, ps){
  if (!ps.some(p => !p.on)) return '';
  const raw = q.parts || [], onTxt = [q.stem, ...raw.filter((p, j) => ps[j].on).map(p => p && p.prompt)].join(' '), notes = [];
  ps.forEach((p, j) => { if (!p.on) return; const m = String((raw[j] && raw[j].prompt) || '').match(/\bparts? \(?([a-z])\)?/gi) || [];
    m.forEach(t => { const l = t.replace(/.*\(?([a-z])\)?$/i, '$1').toLowerCase(), k = ps.findIndex(z => z.l === l); if (k >= 0 && !ps[k].on) notes.push(`(${p.l}) mentions part (${l}), which is off`); }); });
  ps.forEach((p, j) => { if (p.on) return; const ids = (String((raw[j] && raw[j].prompt) || '').match(/\{=?([^{}]+)\}/g) || []).map(t => t.replace(/[{}=]/g, '').trim()).filter(id => /^[A-Za-z_]\w*$/.test(id) && !onTxt.includes('{' + id + '}'));
    if (ids.length) notes.push(`(${p.l}) is the only part that gives ${ids.length === 1 ? 'a number' : 'numbers'} the solution may need`); });
  return notes.length ? `<span class="rl-pnote">Check the preview: ${esc(notes.join('; '))}.</span>` : '';
}
const rlIsForces = inst => !!inst && /forces?\b|dynamics|newton|friction|tension|incline|free.body/i.test(((inst.q && inst.q.topic) || '') + ' ' + ((inst.q && inst.q.title) || ''));
// Who does what this round: role j goes to person ((j + round) mod n) + 1, so each role moves one seat clockwise per problem
function rlRoles(g, round, inst){
  const R = g.relay.roles, n = R.length, sh = g.relay.rotate ? round % n : 0;
  return R.map((r, j) => ({who:((j + sh) % n) + 1, n:r.n, d:j === 0 && r.d === RL_ROLES[0].d && inst ? (rlIsForces(inst) ? 'Draw the free-body diagram' : 'Draw the reference image') : r.d}));
}
const rlPaperVars = () => { const pv = Object.assign({font:'Crimson Pro', accent:'cobalt'}, S.config.preview || {}); return `--pf:${FONTS[pv.font] || FONTS['Crimson Pro']};--ps:1;--plh:1.4;--sf:1;--acc:${ACCENTS[pv.accent] || ACCENTS.cobalt}`; };
// The worked solution: the givens, then each part as equation = numbers with units = answer
function rlSolHTML(inst, long){
  if (!inst) return '';
  if (inst.type !== 'numerical') return `<div class="rl-sp"><span class="bd-box">${keyAnswer(inst)}</span></div>`;
  const units = {}, dec = {}; (inst.vars || []).forEach(v => { units[v.name] = v.unit; dec[v.name] = v.d; });
  (inst.allParts || inst.parts).forEach(p => { units['ans_' + (p.label0 || p.label)] = p.units; dec['ans_' + (p.label0 || p.label)] = p.d; });
  let sc = null; try { sc = instScope(inst); } catch {}
  const known = solKnown(inst), multi = inst.parts.length > 1;
  const given = known.length ? `<div class="rl-sg"><span class="rl-sl">Givens</span><div class="bd-given">${known.map(v => `<span class="bd-chip">${texGiven(v)}</span>`).join('')}</div></div>` : '';
  const plainLen = h => String(h || '').replace(/<[^>]+>/g, '').replace(/\s+/g, '').length;
  const parts = inst.parts.map((p, i) => {
    const lab = multi ? `<span class="rl-pl">(${esc(p.label)})</span>` : '<span></span>', ask = p.promptHtml ? `<div class="rl-pq">${p.promptHtml}</div>` : '';
    const st = solPartHTML(inst, i, {idea:!!long});
    if (p.kind && p.kind !== 'calc') return `<div class="rl-sp">${lab}<div>${ask}<div class="rl-sw"><span class="bd-box">${partAnsHTML(p)}</span></div>${st}</div></div>`;
    if (st) return `<div class="rl-sp">${lab}<div>${ask}<div class="rl-steps">${st}</div></div></div>`;
    const expr = (p.raw && p.raw.expr) || '', bare = /^\s*[A-Za-z_]\w*\s*$/.test(expr);
    let eq = '', sub = '';
    if (!bare){ try { eq = exprHTML(expr); } catch {} try { if (sc) sub = exprHTML(expr, sc, {units, dec}); } catch {} }
    if (plainLen(sub) > (long ? 150 : 110)) sub = ''; if (plainLen(eq) > 150) eq = '';
    return `<div class="rl-sp">${lab}<div>${ask}<div class="rl-sw">${eq ? `<span class="rl-eq">${eq}</span><span class="rl-is">=</span>` : ''}${sub ? `<span class="rl-eq">${sub}</span><span class="rl-is">=</span>` : ''}<span class="bd-box">${texWrap(texQty(p.display, p.units))}</span></div></div></div>`;
  }).join('');
  return `${given}<div class="rl-sps">${parts}</div>${inst.explanation ? `<div class="rl-idea"><span class="rl-sl">The big idea</span><div>${texIdea(inst.explanation)}</div></div>` : ''}`;
}

/* ---------- Making one ---------- */
async function rlNewDialog(units){
  const topics = rlTopics(); if (!topics.length){ toast('Your bank has no calculation problems yet', 'error'); return false; }
  const pre = units && units.length ? new Set(units) : null, lastG = Math.max(2, Math.min(8, +((S.meta || {}).relayGroups) || 8));
  const nameFor = ts => ts.length === 1 ? `Newton’s Relay: ${ts[0]}` : ts.length ? `Newton’s Relay: ${ts.length} units` : 'Newton’s Relay';
  const r = await modal({title:'New Newton’s Relay', wide:true,
    body:`<p class="mt-0">Groups work one problem at a time on a whiteboard, passing it around the group. Roles move one seat every problem, and points go by the order each group’s Rewriter/Checker sits back down. EZA Physics picks calculation problems with several steps and gives every problem a worked solution.</p>
      <label class="fld mb-3"><span class="fld-l">Name</span><input class="inp" id="rn-name" value="${esc(nameFor(pre ? [...pre] : []))}" maxlength="80"></label>
      <div class="fld-l mb-1">Units</div>
      <div class="gm-unitpick" id="rn-units">${topics.map(([t, c]) => `<label class="tog"><input type="checkbox" value="${esc(t)}"${pre && pre.has(t) ? ' checked' : ''}><span>${esc(t)} <span class="help">${c} problem${c === 1 ? '' : 's'}</span></span></label>`).join('')}</div>
      <div class="grid grid-cols-2 gap-3 mt-3"><label class="fld"><span class="fld-l">Problems</span><select class="inp" id="rn-n">${[4, 6, 8, 10, 12, 15].map(v => `<option value="${v}"${v === 8 ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
      <label class="fld"><span class="fld-l">Groups</span><select class="inp" id="rn-g">${[2, 3, 4, 5, 6, 7, 8].map(v => `<option value="${v}"${v === lastG ? ' selected' : ''}>${v} groups</option>`).join('')}</select></label></div>`,
    onOpen:root => { const nm = $('#rn-name', root); let touched = false; nm.addEventListener('input', () => { touched = true; });
      $$('#rn-units input', root).forEach(b => b.addEventListener('change', () => { if (!touched) nm.value = nameFor($$('#rn-units input:checked', root).map(x => x.value)); })); },
    actions:[{label:'Cancel', value:null}, {label:'Make the relay', kind:'primary', run:root => { const ts = $$('#rn-units input:checked', root).map(b => b.value); if (!ts.length){ toast('Pick at least one unit', 'error'); return false; } return {name:$('#rn-name', root).value.trim() || nameFor(ts), topics:ts, n:+$('#rn-n', root).value, groups:+$('#rn-g', root).value}; }}]});
  if (!r) return false;
  S.meta.relayGroups = r.groups;
  const g = rlMake(r.name, r.topics, r.n, r.groups); S.ui.gameId = g.id; gmSave(g); renderGames();
  const got = rlCount(g);
  toast(got < r.n ? `“${g.name}” is ready with ${got} problems (that’s all those units have)` : `“${g.name}” is ready with ${got} problems`, 'success');
  return true;
}
async function rlAddDialog(g){
  const topics = rlTopics().map(([t]) => t), inUse = new Set(g.relay.items.map(x => x.q)), want = new Set();
  const room = RL_MAX_ITEMS - g.relay.items.length; if (room <= 0){ toast(`A relay holds up to ${RL_MAX_ITEMS} problems`, 'error'); return; }
  const unit0 = (g.relay.topics || [])[0] || '';
  const r = await modal({title:'Add problems', wide:true,
    body:`<div class="grid sm:grid-cols-[1.6fr_1fr_.8fr] gap-2 mb-2"><input class="inp" type="search" id="ra-q" placeholder="Search titles and wording" aria-label="Search problems"><select class="inp" id="ra-topic" aria-label="Unit"><option value="">All units</option>${topics.map(x => `<option value="${esc(x)}"${x === unit0 ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select><select class="inp" id="ra-heat" aria-label="Heat level"><option value="">Any heat</option>${LEVELS.map(l => `<option value="${l}">${LEVEL_LABEL[l]}</option>`).join('')}</select></div>
      <p class="help mt-0 mb-2" id="ra-n" aria-live="polite"></p><div class="gm-picklist" id="ra-list" role="group" aria-label="Problems"></div>`,
    onOpen:root => {
      const draw = () => { const s = $('#ra-q', root).value.trim().toLowerCase(), tp = $('#ra-topic', root).value, ht = $('#ra-heat', root).value;
        const qs = S.bank.filter(q => rlFits(q) && !inUse.has(q.id) && (!tp || (q.topic || 'General') === tp) && (!ht || heatOf(q) === ht) && (!s || (q.title + ' ' + String(q.stem || '').replace(/<[^>]+>/g, '')).toLowerCase().includes(s))).slice(0, 120);
        $('#ra-list', root).innerHTML = qs.length ? qs.map(q => { const h = heatOf(q), n = (q.parts || []).length; return `<label class="gm-pick rl-pick${want.has(q.id) ? ' on' : ''}"><span class="rl-pick-c"><input type="checkbox" value="${esc(q.id)}"${want.has(q.id) ? ' checked' : ''}><span class="gm-pick-t">${esc(q.title || 'Untitled')}</span></span><span class="gm-pick-s">${esc(gmSnip(q, g))}</span><span class="gm-pick-m">${esc(q.topic || 'General')} · ${n} part${n === 1 ? '' : 's'}${rlHasPic(q) ? ' · picture' : ''}${h ? ` · ${LEVEL_LABEL[h]}` : ''}</span></label>`; }).join('') : '<p class="help m-0">No problems match. Try another unit or search.</p>';
        $('#ra-n', root).textContent = want.size ? `${want.size} picked` : `Pick up to ${room}.`; };
      $('#ra-list', root).addEventListener('change', e => { const c = e.target; if (!c.matches('input[type=checkbox]')) return; if (c.checked){ if (want.size >= room){ c.checked = false; toast(`A relay holds up to ${RL_MAX_ITEMS} problems`, 'error'); return; } want.add(c.value); } else want.delete(c.value); c.closest('.gm-pick').classList.toggle('on', c.checked); $('#ra-n', root).textContent = want.size ? `${want.size} picked` : `Pick up to ${room}.`; });
      $('#ra-q', root).addEventListener('input', draw); $('#ra-topic', root).addEventListener('change', draw); $('#ra-heat', root).addEventListener('change', draw); draw(); qpvAttach(root, $('#ra-list', root)); },
    actions:[{label:'Cancel', value:null}, {label:'Add to the relay', kind:'primary', run:() => [...want]}]});
  if (!r || !r.length) return;
  r.forEach(id => g.relay.items.push({q:id})); gmSave(g); renderGames(); toast(`Added ${r.length} problem${r.length === 1 ? '' : 's'}`, 'success');
}
async function rlPreview(g, i){
  const inst = rlInst(g, i); if (!inst) return;
  await modal({title:`Problem ${i + 1}: ${inst.title || 'Untitled'}`, wide:true,
    body:`<div class="rl-prev"><div class="paper mini rl-prev-paper" style="${rlPaperVars()}">${questionHTML(inst, gmCfg(g), 'exam')}</div><div class="rl-prev-sol" style="${rlPaperVars()}"><div class="rl-sl">Solution with these numbers</div>${rlSolHTML(inst, true)}</div></div>`,
    actions:[{label:'Edit…', value:'edit'}, {label:'Close', kind:'primary', value:true}]}).then(v => v === 'edit' ? rlEditDialog(g, i) : null);
}
// Edit a problem's wording from the relay: just for this relay (kept with the relay) or in the bank (every test and game gets it)
async function rlEditDialog(g, i, x = g.relay.items[i], word = 'relay'){
  const base = x && S.bank.find(b => b.id === x.q); if (!base) return;
  const q = rlWithEd(base, x.ed), parts = (q.parts || []).map((p, j) => ({l:rlPartLabel(p, j), t:String(p.prompt || '')}));
  const ta = (id, v, rows) => `<textarea class="inp" id="${id}" rows="${rows}" style="font-size:15px;line-height:1.5">${esc(v)}</textarea>`;
  const r = await modal({title:`Edit problem ${i + 1}`, wide:true, body:`<div class="grid gap-3">
    <p class="help m-0">Change the wording here. Numbers in {braces} are filled in by EZA Physics, so keep them as they are. To change the numbers, answers or diagram, use <button class="underline" type="button" data-mi-v="bank">the full editor in your bank</button>.</p>
    <label class="fld"><span class="fld-l">Title (for your list)</span><input class="inp" id="re-title" maxlength="120" value="${esc(q.title || '')}"></label>
    <label class="fld"><span class="fld-l">Problem</span>${ta('re-stem', q.stem || '', 4)}</label>
    ${parts.map((p, j) => `<label class="fld"><span class="fld-l">Part (${esc(p.l)})</span>${ta('re-p' + j, p.t, 2)}</label>`).join('')}
    <fieldset class="grid gap-2 m-0 p-0" style="border:0"><legend class="fld-l mb-1">Save the change</legend>
      <label class="tog"><input type="radio" name="re-where" value="relay" checked><span>Just for this ${word} <span class="help">Your bank question stays the same.</span></span></label>
      <label class="tog"><input type="radio" name="re-where" value="bank"><span>In my bank (the master question) <span class="help">Every test, practice set and game that uses it gets the change.</span></span></label></fieldset>
    ${x.ed ? `<div><button class="btn sm ghost" type="button" data-mi-v="undo">Undo this ${word}’s edits</button></div>` : ''}</div>`,
    onOpen:root => { $$('[data-mi-v]', root).forEach(b => b.onclick = () => { root.dataset.pick = b.dataset.miV; $('.mbox [data-mi="1"]', root).click(); }); },
    actions:[{label:'Cancel', value:null}, {label:'Save', kind:'primary', run:root => {
      if (root.dataset.pick){ const v = root.dataset.pick; delete root.dataset.pick; return v; }
      const ed = {title:$('#re-title', root).value.trim(), stem:$('#re-stem', root).value, parts:{}};
      parts.forEach((p, j) => { ed.parts[p.l] = $('#re-p' + j, root).value; });
      if (!ed.stem.trim()){ toast('The problem needs some text', 'error'); return false; }
      return {where:$('input[name="re-where"]:checked', root).value, ed}; }}]});
  if (!r) return;
  if (r === 'bank'){ S.ui.selId = base.id; setWs('bank'); renderBank(); toast(`This is the master question in your bank. Changes here show up in the ${word} too.`); return; }
  if (r === 'undo'){ delete x.ed; gmSave(g); renderGames(); toast('Back to the master question', 'success'); return; }
  if (r.where === 'bank'){
    const nq = clone(base); if (r.ed.title) nq.title = r.ed.title; nq.stem = r.ed.stem; (nq.parts || []).forEach((p, j) => { const t = r.ed.parts[rlPartLabel(p, j)]; if (typeof t === 'string') p.prompt = t; });
    replaceQ(base, normalizeQuestion(nq)); delete x.ed; afterBankChange(false); saveSoon(); gmSave(g); renderGames(); toast('Master question updated in your bank', 'success'); return;
  }
  const same = (a, b) => String(a || '') === String(b || '');
  const ed = {}; if (r.ed.title && !same(r.ed.title, base.title)) ed.title = r.ed.title; if (!same(r.ed.stem, base.stem)) ed.stem = r.ed.stem;
  const pe = {}; (base.parts || []).forEach((p, j) => { const l = rlPartLabel(p, j); if (l in r.ed.parts && !same(r.ed.parts[l], p.prompt)) pe[l] = r.ed.parts[l]; }); if (Object.keys(pe).length) ed.parts = pe;
  if (Object.keys(ed).length) x.ed = ed; else delete x.ed;
  gmSave(g); renderGames(); toast(x.ed ? `Saved for this ${word}. Your bank question is unchanged.` : 'No changes from the master question', 'success');
}
// The teacher's key: every problem with the numbers the game will use, and its worked solution
function rlPrintKey(g){
  gmNorm(g); const cfg = gmCfg(g), rows = [];
  g.relay.items.forEach((x, i) => { const inst = rlInst(g, i); if (inst) rows.push(`<section class="rl-kq"><h3>${rows.length + 1}. ${esc(inst.title || 'Problem')}</h3>${questionHTML(inst, cfg, 'exam')}<div class="rl-ksol">${rlSolHTML(inst, true)}</div></section>`); });
  if (!rows.length){ toast('Add some problems first', 'error'); return; }
  doPrint(`<div class="paper rl-key-paper" style="${rlPaperVars()}"><header class="rl-kh"><h2>${esc(g.name)}: answer key</h2><p>Numbers set ${g.relay.set} · ${rows.length} problem${rows.length === 1 ? '' : 's'} · Printed ${esc(new Date().toLocaleDateString())}</p></header>${rows.join('')}</div>`, [], [], g.name + ' answer key');
}

/* ---------- Editor ---------- */
// The Who starts card: a fun rule each problem (pick the rules, add your own), or seats that rotate
function rlStartsCardHTML(g){
  const r = g.relay, st = r.starts, rule = st.mode === 'rule', off = new Set(st.off), on = RL_STARTS.filter(x => !off.has(x.id)).length + st.own.length;
  const box = x => `<label class="tog rl-stc"><input type="checkbox" data-rl-st="${x.id}"${off.has(x.id) ? '' : ' checked'}><span><span aria-hidden="true">${x.e}</span> ${esc(x.s)}</span></label>`;
  const groups = RL_START_GROUPS.filter(([k]) => k !== 'o').map(([k, l]) => `<p class="rl-stg">${l}</p>${RL_STARTS.filter(x => x.id[0] === k).map(box).join('')}`).join('');
  const own = `<p class="rl-stg">Your own</p>${st.own.map((t, i) => `<div class="rl-sto"><span><span aria-hidden="true">⭐</span> ${esc(t)}</span><button class="btn icon ghost sm" data-act="rl-own-del" data-i="${i}" aria-label="Remove your rule: ${esc(t)}" title="Remove">✕</button></div>`).join('')}
    <div class="rl-stadd"><input class="inp" id="rl-own" maxlength="100" placeholder="The person who…" aria-label="Your own who-starts rule"><button class="btn sm" data-act="rl-own-add">Add</button></div>`;
  return `<section class="card gm-panel"><div class="card-h"><span>Who starts</span></div><div class="card-b grid gap-3">
    <label class="fld"><span class="fld-l">Who starts each problem</span><select class="inp" data-rl-opt="starts"><option value="rule"${rule ? ' selected' : ''}>A fun rule, new every problem</option><option value="seat"${rule ? '' : ' selected'}>Seats rotate: Person 1, 2, 3 …</option></select></label>
    ${rule ? `<p class="help m-0">The screen shows a rule like “the person whose birthday is closest to today”. In every group, that person starts with the first job, then the board goes to the left. Ties go to rock, paper, scissors. During the game, press R or click Another rule for a different one.</p>
    <details class="rl-stx"${GM.rlStOpen ? ' open' : ''}><summary>Choose the rules <span class="help rl-ston">${on} on</span></summary>
      <div class="rl-stl">${groups}${own}</div>
      <div class="flex gap-2 flex-wrap"><button class="btn sm ghost" data-act="rl-st-all" data-v="1">Turn all on</button><button class="btn sm ghost" data-act="rl-st-all" data-v="0">Turn all off</button></div>
      ${on ? '' : '<p class="help m-0 tx-bad">Every rule is off, so the game uses all of them.</p>'}
    </details>` : `<label class="tog"><input type="checkbox" data-rl-opt="rotate"${r.rotate ? ' checked' : ''}>Roles move one seat clockwise every problem</label>
    <p class="help m-0">Each person in a group takes a number, 1 to ${r.roles.length}. The screen shows which number does which job.</p>`}
  </div></section>`;
}
function rlEditorHTML(g){
  gmNorm(g); const r = g.relay, n = rlCount(g), G = g.teams.length, first = G * r.scale, live = rlLive(g);
  const rows = r.items.map((x, i) => { const q = rlQ(g, i), h = q ? heatOf(q) : '', np = q ? (q.parts || []).length : 0, ps = q ? rlPartsOf(x, q) : [], non = ps.filter(p => p.on).length;
    const sw = np > 1 ? `<span class="rl-parts" role="group" aria-label="Parts of problem ${i + 1} to use"><span class="rl-parts-l">Parts</span>${ps.map(p => `<button class="rl-pt${p.on ? ' on' : ''}" data-act="rl-part" data-i="${i}" data-p="${esc(p.l)}" aria-pressed="${p.on}" title="${esc(`(${p.l}) ${p.prompt}`.slice(0, 160))}${p.on && non === 1 ? ' · the last part that’s on' : ''}">${esc(p.l)}</button>`).join('')}${non < np ? `<button class="rl-pall" data-act="rl-part-all" data-i="${i}">All on</button>` : ''}</span>${rlPartsNote(q, ps)}` : '';
    return `<li class="rl-row${q ? '' : ' missing'}"><span class="rl-n">${i + 1}</span>
      <span class="rl-rt">${q ? `<button class="rl-ttl" data-act="rl-prev" data-i="${i}" title="See it with the game’s numbers">${esc(q.title || 'Untitled')}</button><span class="rl-meta">${esc(q.topic || 'General')} · ${non < np ? `${non} of ${np} parts` : `${np} part${np === 1 ? '' : 's'}`}${rlHasPic(q) ? ' · picture' : ''}${x.ed ? ' · <b>edited for this relay</b>' : ''}${LEVEL_ICON[h] ? ` · <span class="lvl lvl-${h}">${LEVEL_ICON[h]} ${LEVEL_LABEL[h]}</span>` : ''}</span>${sw}` : '<span class="rl-ttl">This problem was deleted from your bank</span><span class="rl-meta">Swap it or remove it</span>'}</span>
      <span class="rl-rb"><button class="btn icon ghost sm" data-act="rl-move" data-i="${i}" data-d="-1" aria-label="Move problem ${i + 1} up" title="Move up"${i ? '' : ' disabled'}>↑</button><button class="btn icon ghost sm" data-act="rl-move" data-i="${i}" data-d="1" aria-label="Move problem ${i + 1} down" title="Move down"${i < r.items.length - 1 ? '' : ' disabled'}>↓</button>${q ? `<button class="btn sm" data-act="rl-edit" data-i="${i}" title="Change the wording, for this relay or in your bank">Edit</button>` : ''}<button class="btn sm" data-act="rl-swap" data-i="${i}" title="Swap for another problem from the same unit">Swap</button><button class="btn icon ghost sm del-ico" data-act="rl-del" data-i="${i}" aria-label="Remove problem ${i + 1}" title="Remove">${ico('trash', 15)}</button></span></li>`; }).join('');
  return `<div class="gm-wrap gm-ed rl-ed">
    <div class="gm-edbar">
      <button class="btn sm ghost" data-act="gm-home" aria-label="Back to all games">← Games</button>
      <input class="inp gm-name" data-gm="name" value="${esc(g.name)}" aria-label="Relay name" maxlength="80">
      <span class="gm-edbar-r"><button class="btn sm" data-act="rl-key" title="Every problem with the numbers the game uses, and its worked solution"${n ? '' : ' disabled'}>Print answer key</button><button class="btn primary gm-playbtn" data-act="gm-play" data-id="${esc(g.id)}"${n ? '' : ' disabled'}>▶ ${live ? 'Play (pick up or start over)' : 'Play Newton’s Relay'}</button></span>
    </div>
    <div class="gm-grid2">
      <section class="card gm-panel"><div class="card-h"><span>Problems <span class="help">${n}</span></span><span class="flex gap-2 flex-wrap"><button class="btn sm" data-act="rl-add"${r.items.length >= RL_MAX_ITEMS ? ' disabled' : ''}>+ Add problems…</button><button class="btn sm" data-act="rl-renum" title="Every problem gets new numbers. Print a new key after.">New numbers</button></span></div>
        <div class="card-b grid gap-3">${r.items.length ? `<ol class="rl-list">${rows}</ol>` : emptyState('list', 'No problems yet', 'Add calculation problems from your bank. Ones with several parts work best.', '<button class="btn primary" data-act="rl-add">+ Add problems…</button>')}
        <p class="help m-0">Numbers set ${r.set}. The relay keeps these numbers every time you play it, so a printed key stays right. Press New numbers for a different set, for example between class periods, and print the key again. During the game you can jump to any problem, so each class can start where it wants.</p></div></section>
      <div class="grid gap-4 content-start">
        <section class="card gm-panel"><div class="card-h"><span>Scoring</span></div><div class="card-b grid gap-3">
          <p class="m-0 rl-rule">The first group whose Rewriter/Checker sits back down gets <b>${first}</b> points, the next gets <b>${first - r.scale}</b>, and so on down to <b>${r.scale}</b>.${r.help ? ` A group that helps another group gets <b>${r.help}</b> more.` : ''}</p>
          <div class="grid grid-cols-2 gap-3">
            <label class="fld"><span class="fld-l">Points</span><select class="inp" data-rl-opt="scale"><option value="1"${r.scale === 1 ? ' selected' : ''}>${G}, ${G - 1}, ${G - 2} …</option><option value="100"${r.scale === 100 ? ' selected' : ''}>${G * 100}, ${(G - 1) * 100}, ${(G - 2) * 100} …</option></select></label>
            <label class="fld"><span class="fld-l">Helping another group</span><input class="inp" type="number" min="0" max="5000" step="${r.scale}" data-rl-opt="help" value="${r.help}" aria-describedby="rl-help-h"></label>
          </div>
          <span class="help" id="rl-help-h">Set the bonus to 0 to turn it off.</span>
          ${gmLevelHTML(g, 'Which parts the problems show. Set parts for each level in the question editor.')}
          <label class="fld"><span class="fld-l">Time on each problem</span><select class="inp" data-rl-opt="timer">${RL_TIMES.map(([v, l]) => `<option value="${v}"${+g.opts.timer === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
          <label class="tog"><input type="checkbox" data-gm-opt="sound"${g.opts.sound ? ' checked' : ''}>Sounds</label>
        </div></section>
        <section class="card gm-panel"><div class="card-h"><span>Groups <span class="help">${G}</span></span>${G < 8 ? '<button class="btn sm" data-act="gm-team-add">+ Group</button>' : ''}</div><div class="card-b grid gap-2">
          ${g.teams.map((t, i) => `<div class="gm-teamrow"><span class="gm-dot" style="background:${esc(t.color)}"></span><input class="inp" data-gm-team="${i}" value="${esc(t.name)}" aria-label="Group ${i + 1} name" maxlength="24"><kbd title="Press ${i + 1} during the game when this group sits down">${i + 1}</kbd>${G > 2 ? `<button class="btn icon ghost" data-act="gm-team-del" data-i="${i}" aria-label="Remove ${esc(t.name)}" title="Remove group">✕</button>` : ''}</div>`).join('')}
          <p class="help m-0">During the game, tap a group (or press its number) when its Rewriter/Checker sits back down. Tap again to undo. Shift plus the number gives the help bonus.</p>
        </div></section>
        ${rlStartsCardHTML(g)}
        <section class="card gm-panel"><div class="card-h"><span>Roles</span>${r.roles.length < 6 ? '<button class="btn sm" data-act="rl-role-add">+ Role</button>' : ''}</div><div class="card-b grid gap-2">
          ${r.roles.map((x, j) => `<div class="rl-rolerow"><span class="rl-pn">${j + 1}</span><div class="grid gap-1 min-w-0"><input class="inp" data-rl-role="${j}" data-k="n" value="${esc(x.n)}" aria-label="Role ${j + 1} name" maxlength="40"><input class="inp rl-rolejob" data-rl-role="${j}" data-k="d" value="${esc(x.d)}" aria-label="What role ${j + 1} does" maxlength="140"></div>${r.roles.length > 2 ? `<button class="btn icon ghost" data-act="rl-role-del" data-i="${j}" aria-label="Remove ${esc(x.n)}" title="Remove role">✕</button>` : ''}</div>`).join('')}
          <p class="help m-0">One role per person, in the order the whiteboard goes around the group. The screen shows who does what for each problem.${r.roles[0].d === RL_ROLES[0].d ? ' On forces problems the first job reads “Draw the free-body diagram”.' : ''}</p>
          ${JSON.stringify(r.roles) !== JSON.stringify(RL_ROLES) ? '<button class="btn sm justify-self-start" data-act="rl-role-reset">Back to the four standard roles</button>' : ''}
        </div></section>
      </div>
    </div></div>`;
}
document.addEventListener('input', e => {
  const el = e.target; if (!el.closest || !el.closest('#games-root .rl-ed')) return; const g = gmCur(); if (!g || g.mode !== 'relay') return;
  if (el.dataset.rlRole != null){ const x = g.relay.roles[+el.dataset.rlRole]; if (x){ x[el.dataset.k === 'd' ? 'd' : 'n'] = el.value.slice(0, el.dataset.k === 'd' ? 140 : 40) || (el.dataset.k === 'd' ? '' : 'Role'); gmSave(g); } }
});
document.addEventListener('change', e => {
  const el = e.target; if (!el.closest || !el.closest('#games-root .rl-ed')) return; const g = gmCur(); if (!g || g.mode !== 'relay') return;
  if (el.dataset.rlSt){ const off = new Set(g.relay.starts.off); if (el.checked) off.delete(el.dataset.rlSt); else off.add(el.dataset.rlSt); g.relay.starts.off = [...off]; gmSave(g); rlStartsCount(g); return; }
  const k = el.dataset.rlOpt; if (!k) return;
  if (k === 'timer') g.opts.timer = +el.value;
  else if (k === 'starts') g.relay.starts.mode = el.value === 'seat' ? 'seat' : 'rule';
  else if (k === 'rotate') g.relay.rotate = el.checked;
  else if (k === 'scale'){ const was = g.relay.scale; g.relay.scale = +el.value === 100 ? 100 : 1; if (was !== g.relay.scale && g.relay.help === 2 * was) g.relay.help = 2 * g.relay.scale; }
  else if (k === 'help') g.relay.help = Math.max(0, Math.min(5000, Math.round(+el.value) || 0));
  gmSave(g); if (k === 'scale' || k === 'help' || k === 'rotate' || k === 'starts') renderGames();
});
function rlStartsCount(g){ const off = new Set(g.relay.starts.off), on = RL_STARTS.filter(x => !off.has(x.id)).length + g.relay.starts.own.length, c = $('#games-root .rl-ston'); if (c) c.textContent = on + ' on'; }
document.addEventListener('toggle', e => { if (e.target.classList && e.target.classList.contains('rl-stx')) GM.rlStOpen = e.target.open; }, true);
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'rl-own'){ e.preventDefault(); ACT['rl-own-add'](); } });
Object.assign(ACT, {
  'rl-new':async b => { const ok = await rlNewDialog(b && b.dataset && b.dataset.unit ? [b.dataset.unit] : null); if (ok && S.ui.ws !== 'games') setWs('games'); },
  'rl-add':() => { const g = gmCur(); if (g && g.mode === 'relay') return rlAddDialog(g); },
  'rl-prev':b => { const g = gmCur(); if (g) return rlPreview(g, +b.dataset.i); },
  'rl-edit':b => { const g = gmCur(); if (g) return rlEditDialog(g, +b.dataset.i); },
  'rl-move':b => { const g = gmCur(); if (!g) return; const i = +b.dataset.i, j = i + +b.dataset.d, it = g.relay.items; if (j < 0 || j >= it.length) return; [it[i], it[j]] = [it[j], it[i]]; gmSave(g); renderGames(); const f = $(`#games-root [data-act="rl-move"][data-i="${j}"][data-d="${b.dataset.d}"]`) || $(`#games-root [data-act="rl-move"][data-i="${j}"]:not([disabled])`); if (f) f.focus(); },
  'rl-swap':b => { const g = gmCur(); if (!g) return; const i = +b.dataset.i, old = g.relay.items[i], q = old && S.bank.find(x => x.id === old.q), unit = q ? q.topic || 'General' : (g.relay.topics || [])[0];
    const pick = unit ? rlPick([unit], 1, new Set(g.relay.items.map(x => x.q)), q ? heatOf(q) : '')[0] : null;
    if (!pick){ toast(`No other problems from ${unit || 'that unit'} are left to swap in`, 'error'); return; }
    g.relay.items[i] = {q:pick.id}; gmSave(g); renderGames(); toast(`Swapped in “${pick.title}”`); const f = $(`#games-root [data-act="rl-swap"][data-i="${i}"]`); if (f) f.focus(); },
  'rl-del':b => { const g = gmCur(); if (!g) return; const i = +b.dataset.i; g.relay.items.splice(i, 1); gmSave(g); renderGames(); const f = $(`#games-root [data-act="rl-del"][data-i="${Math.min(i, g.relay.items.length - 1)}"]`); if (f) f.focus(); },
  'rl-part':b => { const g = gmCur(); if (!g) return; const i = +b.dataset.i, x = g.relay.items[i], q = rlQ(g, i), l = b.dataset.p; if (!x || !q) return;
    const off = new Set(x.off || []), labels = (q.parts || []).map(rlPartLabel);
    if (off.has(l)) off.delete(l); else { if (labels.filter(z => !off.has(z)).length <= 1){ toast('Leave at least one part on', 'error'); return; } off.add(l); }
    x.off = labels.filter(z => off.has(z)); if (!x.off.length) delete x.off; gmSave(g); renderGames();
    const f = $(`#games-root [data-act="rl-part"][data-i="${i}"][data-p="${CSS.escape(l)}"]`); if (f) f.focus(); },
  'rl-part-all':b => { const g = gmCur(); if (!g) return; const i = +b.dataset.i, x = g.relay.items[i]; if (!x) return; delete x.off; gmSave(g); renderGames(); const f = $(`#games-root [data-act="rl-part"][data-i="${i}"]`); if (f) f.focus(); },
  'rl-renum':() => { const g = gmCur(); if (!g) return; g.relay.seed = rlSeed(); g.relay.set++; gmSave(g); renderGames(); toast(`New numbers (set ${g.relay.set}). If you printed a key, print it again.`, 'success'); },
  'rl-key':() => { const g = gmCur(); if (g) rlPrintKey(g); },
  'rl-role-add':() => { const g = gmCur(); if (!g || g.relay.roles.length >= 6) return; g.relay.roles.splice(g.relay.roles.length - 1, 0, {n:'Helper', d:'Check the units and the signs'}); gmSave(g); renderGames(); const f = $(`#games-root [data-rl-role="${g.relay.roles.length - 2}"][data-k="n"]`); if (f){ f.focus(); f.select(); } },
  'rl-role-del':b => { const g = gmCur(); if (!g || g.relay.roles.length <= 2) return; g.relay.roles.splice(+b.dataset.i, 1); gmSave(g); renderGames(); },
  'rl-own-add':() => { const g = gmCur(), i = $('#rl-own'); if (!g || !i) return; const t = i.value.trim().replace(/\s+/g, ' ').slice(0, 100); if (!t){ i.focus(); return; }
    if (g.relay.starts.own.length >= 40){ toast('That’s the most rules you can add (40)', 'error'); return; }
    g.relay.starts.own.push(t); GM.rlStOpen = true; gmSave(g); renderGames(); const f = $('#rl-own'); if (f) f.focus(); },
  'rl-own-del':b => { const g = gmCur(); if (!g) return; g.relay.starts.own.splice(+b.dataset.i, 1); GM.rlStOpen = true; gmSave(g); renderGames(); const f = $('#rl-own'); if (f) f.focus(); },
  'rl-st-all':b => { const g = gmCur(); if (!g) return; g.relay.starts.off = b.dataset.v === '1' ? [] : RL_STARTS.map(x => x.id); GM.rlStOpen = true; gmSave(g); renderGames(); },
  'rl-role-reset':() => { const g = gmCur(); if (!g) return; g.relay.roles = clone(RL_ROLES); gmSave(g); renderGames(); },
});

/* ---------- Playing ---------- */
const rlPlacePts = (P, k) => Math.max(1, P.g.teams.length - k) * P.g.relay.scale;
function rlRoundPts(P, rd){ const pts = P.g.teams.map(() => 0); rd.fin.forEach((t, k) => { if (t < pts.length) pts[t] += rlPlacePts(P, k); }); rd.help.forEach(t => { if (t < pts.length) pts[t] += P.g.relay.help; }); return pts; }
function rlTotals(P){ const tot = P.g.teams.map(() => 0); P.rounds.concat(P.cur ? [P.cur] : []).forEach(rd => rlRoundPts(P, rd).forEach((v, i) => { tot[i] += v; })); return tot; }
// A game in progress from the last 12 hours that has some scores in it
function rlLive(g){
  const L = g.relay && g.relay.live; if (!L || L.done || !Array.isArray(L.rounds) || Date.now() - Date.parse(L.updated || 0) > 12 * 3600e3) return null;
  return L.rounds.length || (L.cur && ((L.cur.fin || []).length || (L.cur.help || []).length)) ? L : null;
}
function rlSave(){
  const P = GM.play; if (!P || P.mode !== 'relay') return;
  P.g.relay.live = {seed:P.seed, rseed:P.rseed, rOff:P.rOff || 0, started:P.started, updated:new Date().toISOString(), done:P.done, rounds:P.rounds.map(rd => Object.assign({i:rd.i, fin:rd.fin.slice(), help:rd.help.slice()}, rd.skipped ? {skipped:true} : {})), cur:P.cur ? {i:P.cur.i, fin:P.cur.fin.slice(), help:P.cur.help.slice(), revealed:!!P.cur.revealed} : null};
  saveSoon();
}
async function rlOpen(g){
  gmNorm(g); if (!rlCount(g)){ toast('Add some problems to the relay first', 'error'); return; }
  let L = rlLive(g);
  if (L){
    const P0 = {g, rounds:L.rounds, cur:L.cur && {fin:L.cur.fin || [], help:L.cur.help || []}}, tot = rlTotals(P0), best = Math.max(...tot), lead = g.teams.filter((t, i) => tot[i] === best).map(t => t.name);
    const ch = await modal({title:'Pick up where you left off?', body:`<p class="m-0">A game of “${esc(g.name)}” is in progress: ${L.rounds.length} problem${L.rounds.length === 1 ? '' : 's'} done, and ${esc(lead.join(' and '))} ${lead.length > 1 ? 'are tied' : 'leads'} with ${best} points.</p>`,
      actions:[{label:'Cancel', value:null}, {label:'Start a new game', value:'new'}, {label:'Pick up', kind:'primary', value:'go'}]});
    if (!ch) return; if (ch === 'new') L = null;
  }
  if (GM.play) gpClose();
  const seed = L && L.seed ? L.seed : g.relay.seed;
  GM.play = {g, mode:'relay', seed, rseed:L && L.rseed ? String(L.rseed) : rlSeed(), rOff:L ? Math.max(0, Math.floor(+L.rOff) || 0) : 0, started:L ? L.started : new Date().toISOString(), rounds:L ? L.rounds.filter(rd => rd && g.relay.items[rd.i]).map(rd => Object.assign({i:rd.i, fin:(rd.fin || []).filter(t => t < g.teams.length), help:(rd.help || []).filter(t => t < g.teams.length)}, rd.skipped ? {skipped:true} : {})) : [], cur:null, intro:!L, done:false, timer:null, panel:false, endFrom:null};
  GM.prevFocus = document.activeElement;
  $('#game-root').innerHTML = `<div class="gp gp-m-relay" role="dialog" aria-modal="true" aria-labelledby="gp-title">
    <div class="gp-top rl-top"><h2 id="gp-title" class="gp-t rl-t"><span class="rl-mark" aria-hidden="true">${RL_IC}</span><span class="gp-tname">${esc(g.name)}</span></h2><span id="gp-prog" class="gp-prog rl-prog"></span>
      <span id="gp-clock" class="gp-clock rl-clock" role="timer" hidden></span>
      <span class="gp-top-r">
        <span class="rl-size" role="group" aria-label="Text size of the problem" hidden><button class="rl-szb" data-act="rl-size" data-d="-1" title="Smaller text (− key)" aria-label="Smaller text">A<span aria-hidden="true">−</span></button><button class="rl-szv" data-act="rl-size" data-d="0">Fit</button><button class="rl-szb rl-szb-up" data-act="rl-size" data-d="1" title="Bigger text (+ key)" aria-label="Bigger text">A<span aria-hidden="true">+</span></button></span>
        <span id="rl-acts" class="rl-acts" hidden></span>
        <button class="gp-b rl-ib" data-act="rl-panel" aria-expanded="false" aria-controls="rl-panel" title="Jump to any problem (P)">${ico('list', 18)}<span class="gp-bl">Problems</span></button>
        <button class="gp-b rl-ib" data-act="rl-end" title="End the game and show the final standings">${ico('flag', 18)}<span class="gp-bl">End game</span></button>
        <button class="gp-b rl-ib rl-snd" data-act="gp-sound" aria-pressed="${!!g.opts.sound}" title="Sounds on or off">${RL_SND}<span class="sr-only">Sounds</span></button>
        <button class="gp-b rl-ib" data-act="gp-full" title="Full screen (F)">${ico('expand', 18)}<span class="sr-only">Full screen</span></button>
        <button class="gp-b rl-ib" data-act="gp-close" title="Leave the game (Esc twice). The scores are saved.">${RL_X}<span class="sr-only">Leave</span></button></span></div>
    <div id="gp-stage" class="gp-stage" tabindex="-1"></div>
    <div id="gp-teams" class="gp-teams rl-teams" role="group" aria-label="Group scores"></div>
    <aside id="rl-panel" class="rl-panel" aria-label="Problems" hidden></aside>
    <div id="gp-live" class="sr-only" aria-live="polite"></div></div>`;
  GM.bg = ['header', 'main:not([hidden])', '#backup-banner', '#tour-nudge', '#skip-link'].flatMap(q => $$(q)); GM.bg.forEach(x => x.setAttribute('inert', ''));
  document.body.classList.add('gp-on');
  // A click on a top-bar button leaves the keyboard where it was, so Space still shows the solution (not a second click on A+)
  $('#game-root .rl-top').addEventListener('mousedown', e => { if (e.button === 0 && e.target.closest('button')) e.preventDefault(); });
  if (GP_RO){ GM.roKey = ''; GP_RO.observe($('#gp-stage')); }
  if (document.fonts && document.fonts.load) Promise.all(['400 1em "Inter"', '600 1em "Inter"', '700 1em "Inter"'].map(f => document.fonts.load(f).catch(() => null))).then(() => { if (GM.play && GM.play.g === g) rlFit(); });
  if (L){ const c = L.cur && g.relay.items[L.cur.i] ? L.cur : null; const i = c ? c.i : rlNextIdx(); if (i < 0) rlFinish(); else rlStart(i, c); }
  else rlRender();
  g.played = (g.played || 0) + 1; g.lastPlayed = new Date().toISOString(); saveSoon();
  gpFocus('#gp-stage [data-act="rl-start"]') || gpFocus('#gp-stage .btn');
}
// The next problem not played yet, counting on from `from` (default: after the last one played) and wrapping around
function rlNextIdx(from){
  const P = GM.play, items = P.g.relay.items, played = new Set(P.rounds.map(rd => rd.i));
  const start = from != null ? from : P.rounds.length ? P.rounds[P.rounds.length - 1].i + 1 : 0;
  for (let k = 0; k < items.length; k++){ const i = ((start + k) % items.length + items.length) % items.length; if (!played.has(i) && !(P.cur && P.cur.i === i) && rlQ(P.g, i)) return i; }
  return -1;
}
function rlStart(i, keep){
  const P = GM.play; if (!P) return; const inst = rlInst(P.g, i, P.seed);
  if (!inst){ toast('That problem couldn’t be built. Skipping it.', 'error'); P.rounds.push({i, fin:[], help:[], skipped:true}); const n = rlNextIdx(); if (n < 0) rlFinish(); else rlStart(n); return; }
  const G = P.g.teams.length;
  P.intro = false; P.done = false; P.panel = false;
  P.cur = {i, inst, fin:keep ? (keep.fin || []).filter(t => t < G) : [], help:keep ? (keep.help || []).filter(t => t < G) : [], revealed:!!(keep && keep.revealed), t0:Date.now(), enter:true};
  rlTimerStart(); rlRender(); P.cur.enter = false; gpSound('open'); rlSave();
  gpSay(`Problem ${P.rounds.filter(rd => !rd.skipped).length + 1}. ${inst.title || ''}`);
  gpFocus('#rl-acts [data-act="rl-reveal"]');
}
function rlDone(rd){ return rd.fin.length || rd.help.length; }
function rlNext(){
  const P = GM.play; if (!P || !P.cur) return;
  P.rounds.push({i:P.cur.i, fin:P.cur.fin.slice(), help:P.cur.help.slice()}); P.cur = null;
  const n = rlNextIdx(); if (n < 0){ rlFinish(); return; } rlStart(n);
}
function rlSkip(){
  const P = GM.play; if (!P || !P.cur) return;
  if (rlDone(P.cur)){ rlNext(); return; }
  const n = rlNextIdx(P.cur.i + 1); if (n < 0){ gpSay('This is the last problem'); toast('This is the last problem. Press End game for the final standings.'); return; }
  rlStart(n);
}
function rlGo(i){
  const P = GM.play; if (!P || !rlQ(P.g, i)) return;
  if (P.cur && P.cur.i === i){ rlPanel(false); return; }
  if (P.cur && rlDone(P.cur)) P.rounds.push({i:P.cur.i, fin:P.cur.fin.slice(), help:P.cur.help.slice()});
  P.cur = null; rlStart(i);
}
function rlFinish(){
  const P = GM.play; if (!P) return;
  if (P.cur && rlDone(P.cur)) P.rounds.push({i:P.cur.i, fin:P.cur.fin.slice(), help:P.cur.help.slice()});
  P.cur = null; P.done = true; P.panel = false; P.intro = false; gpTimerStop(); rlRender(); rlSave();
  const tot = rlTotals(P), best = Math.max(0, ...tot); P.g.relay.last = {at:new Date().toISOString(), best, top:P.g.teams.filter((t, i) => tot[i] === best).map(t => t.name)}; saveSoon();
  gpSound('end'); gpConfetti(); gpFocus('#gp-stage [data-act="rl-copy"]') || gpFocus('#gp-stage .btn');
  const w = $('#gp-stage .gp-win'); gpSay('Game over. ' + (w ? w.textContent : ''));
}
// Points: the first tap is 1st place, the next 2nd, and so on. Tapping a group again takes it off and moves later groups up.
function rlFin(t, key){
  const P = GM.play; if (!P || !P.cur || P.done) return; const tm = P.g.teams[t]; if (!tm) return;
  const at = P.cur.fin.indexOf(t);
  if (at >= 0){ P.cur.fin.splice(at, 1); gpSound('wrong'); gpSay(`${tm.name} taken off. ${P.cur.fin.length > at ? 'The groups after it move up.' : ''}`); }
  else { P.cur.fin.push(t); const k = P.cur.fin.length - 1; gpSound(k === 0 ? 'double' : 'right'); gpSay(`${tm.name}: ${rlOrd(k + 1)}, ${rlPlacePts(P, k)} points`); }
  rlTeamsPaint(t, false, key); rlSave();
  if (P.cur.fin.length === P.g.teams.length && !P.cur.revealed){ gpSay('Every group is done'); if (!key) gpFocus('#rl-acts [data-act="rl-reveal"]'); }
}
function rlHelp(t, key){
  const P = GM.play; if (!P || !P.cur || P.done || !P.g.relay.help) return; const tm = P.g.teams[t]; if (!tm) return;
  const at = P.cur.help.indexOf(t); if (at >= 0) P.cur.help.splice(at, 1); else { P.cur.help.push(t); gpSound('reveal'); }
  gpSay(`${tm.name}: ${at >= 0 ? 'help bonus taken off' : `+${P.g.relay.help} for helping`}`); rlTeamsPaint(t, true, key); rlSave();
}
// The solution step by step (S on the solution screen): the walkthrough students get in practice, every step shown, answer last
// S switches to it, then shows the next step each press (like the board); A shows every step. The button goes back to the short solution.
function rlStepsHTML(inst){ let h = ''; try { h = pgWorkedHTML(inst, inst.q && inst.q.topic); } catch {} return h || rlSolHTML(inst); }
function rlStepsToggle(){ const P = GM.play; if (!P || !P.cur || !P.cur.revealed) return; S.ui.rlSteps = !S.ui.rlSteps; saveSoon(); rlRender(); gpSay(S.ui.rlSteps ? 'Step-by-step solution' : 'Short solution'); gpFocus('#rl-acts [data-act="rl-steps"]'); }
function rlStepKey(all){ const P = GM.play; if (!P || !P.cur || !P.cur.revealed) return; if (!S.ui.rlSteps){ if (!all) rlStepsToggle(); return; }
  const b = $(`#gp-stage [data-strv="${all ? 'all' : 'next'}"]`); if (b) b.click(); }
// A step shown on the class's screen scrolls into view, and the "more below" cue follows
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('#gp-stage [data-strv]'); if (!b) return;
  requestAnimationFrame(() => { const box = $('#gp-stage .rl-fitme'), sh = $$('#gp-stage .st-step').filter(x => !x.hidden), last = sh[sh.length - 1]; if (last) last.scrollIntoView({block:'nearest', behavior:'smooth'}); if (box) setTimeout(() => rlMore(box), 350); }); });
function rlReveal(){
  const P = GM.play; if (!P || !P.cur) return; P.cur.revealed = !P.cur.revealed;
  if (P.cur.revealed){ gpSound('reveal'); if (P.timer && !P.timer.up) rlTimerPause(true); }
  rlRender(); rlSave(); gpSay(P.cur.revealed ? 'Solution shown' : 'Solution hidden');
  gpFocus(P.cur.revealed ? '#rl-acts [data-act="rl-next"]' : '#rl-acts [data-act="rl-reveal"]');
}
// The clock: counts up from the start of the problem, or down from the time limit
function rlTimerStart(){ const P = GM.play; gpTimerStop(); const lim = +P.g.opts.timer || 0; P.timer = {up:!lim, left:lim, total:lim, running:true, t0:Date.now(), id:setInterval(rlTick, 1000)}; rlClock(); }
function rlTimerPause(stop){ const P = GM.play; if (!P || !P.timer) return; if (stop || P.timer.running){ P.timer.running = false; clearInterval(P.timer.id); } else if (P.timer.up || P.timer.left > 0){ P.timer.running = true; if (P.timer.up) P.timer.t0 = Date.now() - (P.timer.el || 0) * 1000; P.timer.id = setInterval(rlTick, 1000); } rlClock(); }
function rlTick(){
  const P = GM.play; if (!P || !P.timer || !P.timer.running) return; const T = P.timer;
  if (T.up){ T.el = Math.floor((Date.now() - T.t0) / 1000); rlClock(); return; }
  T.left--; if (T.left <= 10 && T.left > 0 && T.left % 2 === 0) gpSound('tick');
  if (T.left <= 0){ T.left = 0; T.running = false; clearInterval(T.id); gpSound('time'); gpSay('Time is up'); }
  rlClock();
}
function rlClock(){
  const P = GM.play, el = $('#gp-clock'); if (!el) return; const T = P && P.timer;
  if (!T || P.done || P.intro || !P.cur){ el.hidden = true; return; }
  el.hidden = false; const s = T.up ? (T.el || 0) : T.left, txt = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  el.className = 'gp-clock rl-clock' + (T.up ? ' up' : '') + (!T.up && T.left <= 30 ? ' low' : '') + (!T.up && T.left === 0 ? ' out' : '') + (T.running ? '' : ' paused');
  if (T.up) el.innerHTML = `<svg class="rl-ck-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="13.5" r="7.5"/><path d="M12 10v3.6l2.4 1.8M9.5 3h5M12 3v3"/></svg><span class="rl-ck-t">${txt}</span>`;
  else { const f = T.total ? T.left / T.total : 0, r = 15, C = 2 * Math.PI * r; el.innerHTML = `<svg class="rl-ck-i" viewBox="0 0 36 36" aria-hidden="true"><circle class="rl-ck-bg" cx="18" cy="18" r="${r}" fill="none" stroke-width="4.5"/><circle class="gp-arc" cx="18" cy="18" r="${r}" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-dasharray="${C.toFixed(2)}" stroke-dashoffset="${(C * (1 - f)).toFixed(2)}" transform="rotate(-90 18 18)"/></svg><span class="rl-ck-t">${txt}</span>`; }
  el.setAttribute('aria-label', T.up ? `${txt} on this problem` : T.left ? `${txt} left${T.running ? '' : ', paused'}` : 'Time is up');
}
// Who starts (a fun rule, new each problem), then the jobs in the order the board goes around
function rlRolesHTML(g, round, inst){
  const rule = g.relay.starts.mode === 'rule', rs = rlRoles(g, rule ? 0 : round, inst), st = rule && GM.play ? rlStartRule(GM.play, round) : null;
  const start = st ? `<div class="rl-start${GM.play.stPop ? ' pop' : ''}"><span class="rl-st-e" aria-hidden="true">${st.e}</span><p class="rl-st-x"><span class="rl-st-l">Who starts?</span> <b class="rl-st-t">${esc(st.t).replace(/\b(?:[A-Z]-){2,}[A-Z]\b/g, '<span class="rl-nw">$&</span>')}</b></p><span class="rl-st-n">Then pass the board to the left. Tie? Rock, paper, scissors.</span><button class="rl-st-b" data-act="rl-reroll" title="Pick a different rule (R)">New rule</button></div>` : '';
  return start;   // the jobs are on the intro screen; during play the problem gets their room
}
function rlIntroHTML(){
  const P = GM.play, g = P.g, r = g.relay, R = r.roles, G = g.teams.length, first = G * r.scale, n = rlCount(g);
  const last = R[R.length - 1].n, starter = R[0].n;
  return `<div class="rl-intro">
    <h3 class="rl-ih">${esc(g.name)}</h3>
    <p class="rl-isub">${G} groups. Here’s how a round works.</p>
    <ol class="rl-rules">
      ${r.starts.mode === 'rule' ? `<li><span>Each group works the problem together on its whiteboard. Before each problem, the screen shows <b>who starts</b>, like “the person whose birthday is closest to today”. Tie? Rock, paper, scissors.</span></li>
      <li><span>The starter does the first job (${esc(starter)}), then passes the board and marker to the left. Everyone does the next job as the board comes around: ${r.roles.map(x => esc(x.n)).join(', then ')}.</span></li>` : `<li><span>Each group works the problem together on its whiteboard. The <b>${esc(starter)}</b> starts with the board and marker. When you finish your job, pass them clockwise. The jobs, in order: ${R.map(x => esc(x.n)).join(', then ')}.</span></li>
      <li><span>${r.rotate ? 'Roles move one seat clockwise every problem. ' : ''}The top of the screen shows who does what.</span></li>`}
      <li><span>When your group is done, the <b>${esc(last)}</b> writes your group’s full solution on the big board, then sits back down.</span></li>
      <li><span>The first group to sit back down gets <b>${first} points</b>, the next gets ${first - r.scale}, then ${Math.max(r.scale, first - 2 * r.scale)}, and so on.</span></li>
      ${r.help ? `<li><span>Help another group and your group gets <b>${r.help} more points</b>.</span></li>` : ''}
    </ol>
    <div class="rl-iacts"><button class="btn primary rl-btn rl-btn-lg" data-act="rl-start">Start<kbd>Enter</kbd></button><button class="btn rl-btn rl-btn-lg" data-act="rl-panel" aria-controls="rl-panel">Choose a problem<kbd>P</kbd></button></div>
    <p class="gp-hint rl-keys"><span><kbd>1</kbd>–<kbd>${G}</kbd> a group sat down</span>${r.help ? `<span><kbd>Shift</kbd>+<kbd>1</kbd> help bonus</span>` : ''}<span><kbd>Space</kbd> solution</span><span><kbd>S</kbd> next solution step</span><span><kbd>N</kbd> next problem</span><span><kbd>+</kbd> <kbd>−</kbd> text size</span>${r.starts.mode === 'rule' ? '<span><kbd>R</kbd> new who-starts rule</span>' : ''}<span><kbd>F</kbd> full screen</span></p>
  </div>`;
}
function rlStageHTML(){
  const P = GM.play, g = P.g, cur = P.cur, inst = cur.inst, cfg = gmCfg(), round = P.rounds.filter(rd => !rd.skipped).length;
  const allIn = cur.fin.length === g.teams.length, left = rlNextIdx() >= 0;
  P.acts = cur.revealed
    ? `<button class="btn rl-btn" data-act="rl-reveal">Hide solution</button><button class="btn rl-btn" data-act="rl-steps" aria-pressed="${!!S.ui.rlSteps}" title="${S.ui.rlSteps ? 'Show the short solution: givens, equations and answers' : 'Show the solution step by step, the way students see it in practice'}">${S.ui.rlSteps ? 'Short solution' : 'Step by step'}<kbd>S</kbd></button><button class="btn primary rl-btn" data-act="rl-next">${left ? 'Next problem' : 'Final standings'}<kbd>N</kbd></button>`
    : `${left ? `<button class="btn rl-btn" data-act="rl-skip" title="${rlDone(cur) ? 'Count this problem and go on' : 'Go on to another problem without playing this one'}">${rlDone(cur) ? 'Next problem' : 'Skip'}</button>` : ''}<button class="btn primary rl-btn${allIn ? ' rl-pulse' : ''}" data-act="rl-reveal">Show solution<kbd>Space</kbd></button>`;
  return `<div class="rl-wrap${cur.enter ? ' rl-enter' : ''}">${cur.revealed
    ? `<section class="rl-sol" aria-label="Solution"><header class="rl-sol-h"><b>Solution</b>${inst.title ? `<span class="rl-sol-t">${esc(inst.title)}</span>` : ''}</header><div class="rl-sol-b rl-fitme${S.ui.rlSteps ? ' rl-sx' : ''}" style="${rlPaperVars()}" tabindex="0">${S.ui.rlSteps ? rlStepsHTML(inst) : rlSolHTML(inst)}</div></section>`
    : `${rlRolesHTML(g, round, inst)}<div class="rl-card rl-fitme" role="region" aria-label="Problem" tabindex="0">${paperOpen(cfg, 'gp-paper rl-paper', null)}${questionHTML(inst, cfg, 'exam')}</div></div>`}</div>`;
}
// The scoreboard: each group runs in its own lane (its number is its key), with its race bib showing the score
function rlTeamsHTML(){
  const P = GM.play, g = P.g, cur = P.cur, tot = rlTotals(P), H = g.relay.help;
  const nextK = cur ? cur.fin.length : 0, nextPts = cur && nextK < g.teams.length ? rlPlacePts(P, nextK) : 0;
  const head = `<div class="rl-gh"><span>Click a group when its ${esc(g.relay.roles[g.relay.roles.length - 1].n)} sits back down</span>${cur ? (nextPts ? `<span class="rl-nextp">Next group to sit down gets <b>+${nextPts}</b></span>` : '<span class="rl-nextp">Every group is in</span>') : ''}</div>`;
  return head + `<div class="rl-gs n${g.teams.length}">${g.teams.map((t, i) => {
    const k = cur ? cur.fin.indexOf(i) : -1, hp = cur ? cur.help.includes(i) : false, pts = k >= 0 ? rlPlacePts(P, k) : 0;
    return `<div class="rl-g${k >= 0 ? ' fin' : ''}${k >= 0 && k < 3 ? ' p' + (k + 1) : ''}${hp ? ' helped' : ''}${k === 0 ? ' first' : ''}" style="--tc:${esc(t.color)}" data-g="${i}">
      <span class="rl-lane" aria-hidden="true">${i + 1}</span>
      <div class="rl-bib"><button class="rl-gb" data-act="rl-fin" data-t="${i}" aria-pressed="${k >= 0}" aria-label="${esc(t.name)}, ${tot[i]} points. ${k >= 0 ? `${rlOrd(k + 1)} on this problem, ${pts} points. Click to take it off.` : 'Click when it sits back down.'}"${cur ? '' : ' disabled'}>
        <span class="rl-gn">${esc(t.name)}</span><span class="rl-gsc" id="gp-s${i}">${tot[i]}</span>
        <span class="rl-gst">${k >= 0 ? `<b class="rl-plus">+${pts}</b>` : cur && cur.revealed ? 'Not in' : ''}</span>
      </button></div>${H && cur ? `<button class="rl-hb" data-act="rl-help" data-t="${i}" aria-pressed="${hp}" aria-label="${esc(t.name)} helped another group: ${hp ? 'take off' : 'give'} ${H} points" title="Helped another group (Shift+${i + 1})">${hp ? '✓ ' : ''}+${H} for helping</button>` : ''}
    </div>`; }).join('')}</div>`;
}
function rlTeamsPaint(bump, help, key){
  const P = GM.play, el = $('#gp-teams'); if (!P || !el) return;
  const had = el.contains(document.activeElement); el.innerHTML = rlTeamsHTML();
  if (bump != null){ const s = $('#gp-s' + bump); if (s){ s.classList.remove('bump'); void s.offsetWidth; s.classList.add('bump'); } if (!key) gpFocus(`#gp-teams [data-act="${help ? 'rl-help' : 'rl-fin'}"][data-t="${bump}"]`); else if (had) gpFocus('#gp-stage'); }
  const b = $('#rl-acts [data-act="rl-reveal"]'); if (b && P.cur) b.classList.toggle('rl-pulse', P.cur.fin.length === P.g.teams.length);
  const sk = $('#rl-acts [data-act="rl-skip"]'); if (sk && P.cur){ sk.textContent = rlDone(P.cur) ? 'Next problem' : 'Skip'; }
}
function rlEndHTML(){
  const P = GM.play, g = P.g, tot = rlTotals(P), rank = g.teams.map((t, i) => ({t, i, v:tot[i]})).sort((a, b) => b.v - a.v), top = rank[0], tie = rank[1] && rank[1].v === top.v;
  const place = x => 1 + rank.filter(y => y.v > x.v).length, podium = [rank[1], rank[0], rank[2]].filter(Boolean), played = P.rounds.filter(rd => !rd.skipped).length;
  const tied = rank.filter(x => x.v === top.v).map(x => esc(x.t.name)).join(' &amp; ');
  return `<div class="gp-end rl-end">
    <h3 class="gp-win rl-win" style="--tc:${esc(top.t.color)}">${!played ? 'No problems played yet' : tie ? `It’s a tie: ${tied}` : `${esc(top.t.name)} wins`}</h3>
    <p class="rl-endn">Final standings</p>
    <div class="rl-podium">${podium.map(x => `<div class="rl-step h${rank.indexOf(x) + 1}" style="--tc:${esc(x.t.color)}"><span class="rl-spn">${esc(x.t.name)}</span><span class="rl-spv">${x.v}<small> points</small></span><span class="rl-spb"><b>${place(x)}</b></span></div>`).join('')}</div>
    ${rank.length > 3 ? `<ol class="rl-rest">${rank.slice(3).map(x => `<li style="--tc:${esc(x.t.color)}"><span class="rl-rp">${rlOrd(place(x))}</span><span class="rl-rn2">${esc(x.t.name)}</span><b>${x.v}</b></li>`).join('')}</ol>` : ''}
    <div class="rl-eacts"><button class="btn rl-btn" data-act="rl-back">Back to the game</button><button class="btn rl-btn" data-act="rl-copy" title="Scores by problem, ready to paste into a spreadsheet">Copy scores</button><button class="btn rl-btn" data-act="rl-again">Play again</button><button class="btn primary rl-btn" data-act="gp-close">Done</button></div></div>`;
}
function rlScoresTSV(){
  const P = GM.play, g = P.g, rds = P.rounds.filter(rd => !rd.skipped), tot = rlTotals(P);
  const head = ['Group'].concat(rds.map((rd, k) => { const q = rlQ(g, rd.i); return `${k + 1}. ${q ? q.title : 'Problem'}`; }), ['Total']);
  const rows = g.teams.map((t, i) => [t.name].concat(rds.map(rd => rlRoundPts(P, rd)[i]), [tot[i]]));
  return [head].concat(rows).map(r => r.map(c => String(c).replace(/[\t\n\r]+/g, ' ')).join('\t')).join('\n');
}
function rlPanelHTML(){
  const P = GM.play, g = P.g, played = new Map(); P.rounds.forEach(rd => { if (!rd.skipped) played.set(rd.i, (played.get(rd.i) || 0) + 1); });
  return `<div class="rl-ph"><b>Problems</b><button class="gp-b rl-ib" data-act="rl-panel" aria-label="Close the problem list">${RL_X}</button></div>
    <p class="rl-pnote">${P.cur && rlDone(P.cur) ? 'The points for the problem on screen count when you jump.' : 'Pick any problem to play next.'}</p>
    <ol class="rl-plist">${g.relay.items.map((x, i) => { const q = rlQ(g, i); if (!q) return ''; const on = P.cur && P.cur.i === i, done = played.get(i);
      return `<li><button class="rl-pi${on ? ' on' : ''}${done ? ' done' : ''}" data-act="rl-go" data-i="${i}"${on ? ' aria-current="true"' : ''}><span class="rl-pin">${i + 1}</span><span class="rl-pit"><span>${esc(q.title || 'Untitled')}</span><small>${esc(q.topic || 'General')}${heatOf(q) ? ', ' + LEVEL_LABEL[heatOf(q)].toLowerCase() : ''}</small></span><span class="rl-pis">${on ? 'On screen' : done ? '✓ Done' : ''}</span></button></li>`; }).join('')}</ol>`;
}
function rlPanel(open){
  const P = GM.play, el = $('#rl-panel'); if (!P || !el) return;
  P.panel = open == null ? !P.panel : !!open; if (P.done) P.panel = false;
  el.hidden = !P.panel; el.innerHTML = P.panel ? rlPanelHTML() : '';
  $$('#game-root [data-act="rl-panel"][aria-controls]').forEach(b => b.setAttribute('aria-expanded', String(P.panel)));
  if (P.panel) gpFocus('#rl-panel .rl-pi.on') || gpFocus('#rl-panel .rl-pi:not(.done)') || gpFocus('#rl-panel .rl-pi');
}
function rlRender(){
  const P = GM.play; if (!P) return; const g = P.g, st = $('#gp-stage'), n = rlCount(g), played = P.rounds.filter(rd => !rd.skipped).length;
  const root = $('#game-root .gp'); if (root) root.dataset.view = P.done ? 'end' : P.intro ? 'intro' : P.cur && P.cur.revealed ? 'sol' : 'q';
  $('#gp-prog').innerHTML = '';   // no problem count or numbers set on the class's screen
  P.acts = ''; st.innerHTML = P.done ? rlEndHTML() : P.intro ? rlIntroHTML() : rlStageHTML();
  const ac = $('#rl-acts'); ac.hidden = !P.acts; ac.innerHTML = P.acts;
  st.classList.toggle('gp-has-q', !!P.cur && !P.done);
  const tm = $('#gp-teams'); tm.hidden = P.done || P.intro; tm.innerHTML = P.done || P.intro ? '' : rlTeamsHTML();
  const pb = $('#game-root .gp-top [data-act="rl-panel"]'), eb = $('#game-root .gp-top [data-act="rl-end"]'); if (pb) pb.hidden = P.done; if (eb) eb.hidden = P.done || P.intro;
  rlTrimFigs(st); rlPanel(P.panel); rlClock(); st.scrollTop = 0; rlFit();
  const box = $('.rl-fitme', st); if (box) box.addEventListener('scroll', () => rlMore(box), {passive:true});
}
// The problem (or its solution) gets all the room between the jobs and the scoreboard. Fit, the default, makes its text as big as
// fits there. A− and A+ (or the − and + keys) pick a size instead, kept on this computer for every relay; a problem bigger than
// the room then scrolls (arrow keys or the mouse wheel), with a cue at the bottom. 100% is the size the screen starts from.
if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => { if (GM.play && GM.play.mode === 'relay'){ cancelAnimationFrame(GM.fitR); GM.fitR = requestAnimationFrame(rlFit); } });
const RL_SIZES = [0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.25, 1.4, 1.6, 1.8, 2, 2.25, 2.5, 2.75, 3];
function rlFit(){
  const P = GM.play, st = $('#gp-stage'); if (!st) return;
  if (!P || !P.cur || P.done || P.intro){ st.style.removeProperty('--gps'); st.style.removeProperty('--rl-cols'); rlSizePaint(); return; }
  const box = $('.rl-fitme', st); if (box) box.classList.remove('rl-more', 'rl-scroll'); // measure without the scroll cue
  const fits = s => { st.style.setProperty('--gps', s); return st.scrollHeight <= st.clientHeight + 1 && (!box || (box.scrollHeight <= box.clientHeight + 1 && box.scrollWidth <= box.clientWidth + 1)); };
  const best = () => { let lo = 0.4, hi = 3;
    if (fits(hi)) lo = hi; else if (fits(lo)) for (let i = 0; i < 9; i++){ const mid = (lo + hi) / 2; if (fits(mid)) lo = mid; else hi = mid; }
    lo = Math.floor(lo * 1000) / 1000; // never round up past the size that fit
    while (lo > 0.4 && !fits(lo.toFixed(3))) lo = Math.max(0.4, lo - 0.015);
    return lo; };
  // With a diagram beside the text, try a few ways of sharing the width and keep the one that gives the biggest text.
  // The diagram always keeps at least about a third of the width.
  const side = box && $('.q-body > .q-img', box) && getComputedStyle($('.q-body', box)).gridTemplateColumns.split(' ').length > 1;
  let lo, tc = 1.45; st.style.removeProperty('--rl-cols');
  if (side){ const tries = [1.45, 1.15, 1.8, 2.1].map(r => { st.style.setProperty('--rl-cols', `minmax(0,${r}fr) minmax(0,1fr)`); return [r, best()]; });
    tc = tries.reduce((a, b) => b[1] > a[1] + 0.02 ? b : a)[0];   // the usual split unless another is clearly better
    st.style.setProperty('--rl-cols', `minmax(0,${tc}fr) minmax(0,1fr)`); lo = best(); }
  else lo = best();
  P.tc = side ? tc : null;
  if (box && box.classList.contains('rl-sx')) lo = Math.min(lo, 1.15); // steps appear one at a time: keep a steady size, and scroll for later steps
  P.fit = lo; const man = +S.ui.rlText || 0;
  st.style.setProperty('--gps', (man || lo).toFixed(3));
  rlMore(box); rlSizePaint();
}
// A diagram's drawing often sits in a wide margin of empty space. On the projector, crop that away so the drawing itself
// (and its labels) fills the diagram's area. Drawings with labels laid over them as text keep their frame.
// The drawn part of a figure, in its own units: skips a plain background rectangle and anything invisible
function rlInkBox(s){
  const M = s.getScreenCTM(); if (!M) return null; const I = M.inverse(); let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const blank = c => { const t = c.tagName.toLowerCase(); if (['defs', 'style', 'title', 'desc', 'marker', 'clippath', 'mask', 'pattern', 'lineargradient', 'radialgradient', 'symbol', 'metadata'].includes(t)) return true;
    const cs = getComputedStyle(c); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return true;
    if (t === 'rect'){ const f = cs.fill, k = cs.stroke; const plainFill = f === 'none' || /^rgba?\(255, 255, 255(, 1)?\)$/.test(f) || /, 0\)$/.test(f); if (plainFill && (k === 'none' || /, 0\)$/.test(k))) return true; }
    return false; };
  [...s.children].forEach(c => { if (blank(c) || !c.getBoundingClientRect) return; const r = c.getBoundingClientRect(); if (!(r.width || r.height)) return;
    [[r.left, r.top], [r.right, r.bottom]].forEach(([X, Y]) => { const P = new DOMPoint(X, Y).matrixTransform(I); x0 = Math.min(x0, P.x); y0 = Math.min(y0, P.y); x1 = Math.max(x1, P.x); y1 = Math.max(y1, P.y); }); });
  return x1 > x0 ? {x:x0, y:y0, width:x1 - x0, height:y1 - y0} : null;
}
function rlTrimFigs(root){
  $$('.rl-card .q-img svg', root).forEach(s => {
    if (s.closest('.lblwrap') || s.parentNode.closest('svg')) return;
    try { const v = s.viewBox && s.viewBox.baseVal, B = rlInkBox(s); if (!B || !(B.width > 4 && B.height > 4)) return;
      const x0 = v && v.width ? Math.max(B.x, v.x) : B.x, y0 = v && v.height ? Math.max(B.y, v.y) : B.y, x1 = v && v.width ? Math.min(B.x + B.width, v.x + v.width) : B.x + B.width, y1 = v && v.height ? Math.min(B.y + B.height, v.y + v.height) : B.y + B.height;   // only ever crop
      const w = x1 - x0, h = y1 - y0; if (!(w > 4 && h > 4)) return; const p = Math.max(w, h) * 0.035;
      s.setAttribute('viewBox', `${x0 - p} ${y0 - p} ${w + 2 * p} ${h + 2 * p}`); ['width', 'height'].forEach(a => s.removeAttribute(a)); s.setAttribute('preserveAspectRatio', 'xMidYMid meet'); } catch {}
  });
}
function rlMore(box){
  if (!box) return; const over = box.scrollHeight > box.clientHeight + 1;
  box.classList.toggle('rl-scroll', over); box.classList.toggle('rl-more', over && box.scrollHeight - box.clientHeight - box.scrollTop > 2);
}
function rlSize(d){
  const P = GM.play; if (!P || !P.cur || P.done || P.intro) return;
  if (!d) S.ui.rlText = null;
  else { const cur = +S.ui.rlText || P.fit || 1, up = RL_SIZES.find(s => s > cur + 0.004), down = RL_SIZES.slice().reverse().find(s => s < cur - 0.004);
    S.ui.rlText = d > 0 ? (up || RL_SIZES[RL_SIZES.length - 1]) : (down || RL_SIZES[0]); }
  saveSoon(); rlFit();
  gpSay(S.ui.rlText ? `Text size ${Math.round(S.ui.rlText * 100)} percent` : 'Text fits the screen');
}
function rlSizePaint(){
  const P = GM.play, box = $('#game-root .rl-size'), v = $('#game-root .rl-szv'); if (!P || !box || !v) return;
  const on = !!(P.cur && !P.done && !P.intro); box.hidden = !on; if (!on) return;
  const man = +S.ui.rlText || 0, s = man || P.fit || 1, pct = Math.round(s * 100) + '%';
  v.textContent = man ? pct : 'Fit'; v.setAttribute('aria-pressed', String(!man));
  v.title = man ? `Text size ${pct}. Click to fit the problem to the screen again (0).` : `The problem is as big as fits (${pct}). A− and A+ choose a size.`;
  v.setAttribute('aria-label', man ? `Text size ${pct}. Fit to the screen` : `Text fits the screen, ${pct}`);
  $$('#game-root .rl-szb').forEach(b => { b.disabled = b.dataset.d === '1' ? s >= RL_SIZES[RL_SIZES.length - 1] - 0.004 : s <= RL_SIZES[0] + 0.004; });
}
function rlKey(e){
  const P = GM.play, k = e.key, onBtn = e.target.closest && e.target.closest('button');
  const dig = /^Digit[1-8]$/.test(e.code) ? +e.code.slice(5) : /^Numpad[1-8]$/.test(e.code) ? +e.code.slice(6) : /^[1-8]$/.test(k) ? +k : 0;
  if (dig && dig <= P.g.teams.length && P.cur && !P.done){ e.preventDefault(); if (e.shiftKey) rlHelp(dig - 1, true); else rlFin(dig - 1, true); return; }
  if (k === 'f' || k === 'F'){ e.preventDefault(); ACT['gp-full'](); return; }
  if (k === 'p' || k === 'P'){ if (!P.done){ e.preventDefault(); rlPanel(); } return; }
  if ((k === 'r' || k === 'R') && P.cur && !P.cur.revealed && !P.done && !P.intro && !P.panel && P.g.relay.starts.mode === 'rule'){ e.preventDefault(); ACT['rl-reroll'](); return; }
  if ((k === 't' || k === 'T') && P.cur && P.timer){ e.preventDefault(); rlTimerPause(); return; }
  if (P.done || P.panel) return;
  if (P.intro){ if ((k === 'Enter' && !onBtn) || k === ' ' && !onBtn){ e.preventDefault(); ACT['rl-start'](); } return; }
  if (!P.cur) return;
  if (/^[+=\-_−0]$/.test(k)){ e.preventDefault(); rlSize(k === '0' ? 0 : k === '+' || k === '=' ? 1 : -1); return; }
  if (/^(ArrowDown|ArrowUp|PageDown|PageUp)$/.test(k)){ const b = $('#gp-stage .rl-fitme'); if (b && b.scrollHeight > b.clientHeight + 1){ e.preventDefault(); b.scrollBy({top:(/Down$/.test(k) ? 1 : -1) * b.clientHeight * (/^Page/.test(k) ? 0.85 : 0.35), behavior:'smooth'}); } return; }
  if (k === ' ' && (!onBtn || onBtn.closest('#gp-teams'))){ e.preventDefault(); rlReveal(); return; }
  if ((k === 's' || k === 'S') && P.cur.revealed){ e.preventDefault(); rlStepKey(false); return; }
  if ((k === 'a' || k === 'A') && P.cur.revealed && S.ui.rlSteps){ e.preventDefault(); rlStepKey(true); return; }
  if ((k === 'n' || k === 'N' || k === 'ArrowRight' || (k === 'Enter' && !onBtn)) && P.cur.revealed){ e.preventDefault(); rlNext(); }
}
Object.assign(ACT, {
  'rl-start':() => { const P = GM.play; if (!P) return; const i = rlNextIdx(0); if (i < 0) rlFinish(); else rlStart(i); },
  'rl-reveal':() => rlReveal(),
  'rl-steps':() => rlStepsToggle(),
  'rl-size':b => rlSize(+b.dataset.d),
  'rl-reroll':() => { const P = GM.play; if (!P || !P.cur || P.cur.revealed || P.done) return; P.rOff = (P.rOff || 0) + 1; rlSave(); P.stPop = true; rlRender(); P.stPop = false; const st = rlStartRule(P, P.rounds.filter(rd => !rd.skipped).length); gpSay('Who starts: ' + st.t); gpFocus('#gp-stage [data-act="rl-reroll"]'); },
  'rl-next':() => rlNext(),
  'rl-skip':() => rlSkip(),
  'rl-fin':b => rlFin(+b.dataset.t),
  'rl-help':b => rlHelp(+b.dataset.t),
  'rl-panel':() => rlPanel(),
  'rl-go':b => rlGo(+b.dataset.i),
  'rl-end':() => { const P = GM.play; if (!P || P.done) return; P.endFrom = P.cur ? {i:P.cur.i, fin:P.cur.fin.slice(), help:P.cur.help.slice(), revealed:P.cur.revealed, pushed:rlDone(P.cur)} : null; rlFinish(); },
  'rl-back':() => { const P = GM.play; if (!P || !P.done) return; const e = P.endFrom; P.done = false; P.endFrom = null;
    if (e){ if (e.pushed){ const last = P.rounds[P.rounds.length - 1]; if (last && last.i === e.i) P.rounds.pop(); } rlStart(e.i, e); }
    else { const n = rlNextIdx(); if (n < 0) { P.intro = false; P.done = true; rlRender(); toast('Every problem has been played'); } else rlStart(n); } },
  'rl-copy':async () => { const P = GM.play; if (!P) return; const ok = await copyText(rlScoresTSV()); gpSay(ok === false ? 'Couldn’t copy' : 'Scores copied'); const b = $('#gp-stage [data-act="rl-copy"]'); if (b){ b.textContent = ok === false ? 'Couldn’t copy' : '✓ Copied'; setTimeout(() => { if (b.isConnected) b.textContent = 'Copy scores'; }, 2200); } },
  'rl-again':() => { const P = GM.play; if (!P) return; const g = P.g; g.relay.live = null; saveSoon(); gpClose(); rlOpen(g); },
});
