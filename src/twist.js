/* ---------- Tweaked versions of a question ----------
   A tweak is the same question with one thing changed, so periods of a course can't pass answers along:
   the direction flipped (wording and picture), push for pull, speeding up for slowing down, the charges' signs,
   a different unknown, or new objects. Each tweak is its own question in the bank that knows which question it
   tweaks (twistOf) and how (twist). Flipping left and right is done here, exactly. Many problems that come with PhysGen
   also have exact tweaks built in (twlib.js: a different unknown, speeding up or slowing down...). The rest ask the AI
   assistant and are checked before the teacher keeps them. */
const TW_KINDS = {
  mirror:{name:'Flip left and right', short:'flipped', d:'Left and right swap in the wording, and the picture is mirrored. Answers stay the same size.'},
  push:{name:'Push instead of pull', short:'push/pull', d:'A pull becomes a push (or the other way), with the answers worked out again.', ai:true},
  speed:{name:'Speeding up instead of slowing down', short:'speed', d:'Speeding up becomes slowing down (or the other way).', ai:true},
  vert:{name:'Up instead of down', short:'up/down', d:'Moving or accelerating up becomes down (or the other way).', ai:true},
  charge:{name:'Opposite charges', short:'charges', d:'Positive and negative charges swap, with forces and directions worked out again.', ai:true},
  unknown:{name:'Solve for a different unknown', short:'new unknown', d:'Same situation, but students find a quantity that was given, and get the old answer as a given.', ai:true},
  story:{name:'New objects, same physics', short:'new story', d:'A different everyday setting with the same physics and steps.', ai:true}
};
const TW_ORDER = ['mirror', 'push', 'speed', 'vert', 'charge', 'unknown', 'story'];
// How the tweaks talk to the AI assistant (the same one Improve with AI uses)
const TW_IO = {ask:(p, o) => aiAsk(p, o), route:() => aiRoute()};

const twRoot = q => q && q.twistOf ? q.twistOf : q && q.id;
const twOf = id => S.bank.filter(x => x.twistOf === id && !x.retired);
const twText = q => [q.stem, q.explanation, q.hint, q.modelAnswer, ...(q.parts || []).map(p => p.prompt), ...(q.options || []).map(o => o.text)].join(' ');
// Mirroring a magnetism question changes its physics (right-hand rules), and words like "+x" would no longer match the picture
function twMirrorBlock(q){
  const t = twText(q);
  if (/magnet|induct/i.test(q.topic || '') || /magnetic|right[- ]hand|into the page|out of the page|\bB[- ]field/i.test(t)) return 'Flipping would change a right-hand-rule answer.';
  if (/(^|[^a-z])[+−-]\s?x\b|positive x|negative x|x[- ]direction|x[- ]axis/i.test(t)) return 'The wording names the +x direction, so flipping would contradict it.';
  if (q.image && (q.image.mode === 'upload' || q.image.mode === 'url') && q.image.src) return 'Its picture is a photo or file, which can’t be flipped cleanly.';
  return '';
}
const TW_LR = /\b(counter-clockwise|counterclockwise|anticlockwise|clockwise|rightwards|leftwards|rightward|leftward|eastward|westward|eastern|western|east|west|right|left)\b/gi;
const TW_SWAP = {right:'left', left:'right', rightward:'leftward', leftward:'rightward', rightwards:'leftwards', leftwards:'rightwards', east:'west', west:'east', eastward:'westward', westward:'eastward', eastern:'western', western:'eastern', clockwise:'counterclockwise', counterclockwise:'clockwise', 'counter-clockwise':'clockwise', anticlockwise:'clockwise'};
// "right" that isn't a direction: right angle, right triangle, right-hand, right away, all right…
const TW_NOT = /^(\s|-)*(angle|angled|angles|triangle|triangles|hand|handed|away|now|after|before|answer|side up|of way)\b/i;
function twSwapLR(s){
  return String(s).replace(TW_LR, (w, _g, at, all) => {
    const lo = w.toLowerCase();
    if (lo === 'right' && (TW_NOT.test(all.slice(at + w.length)) || /\ball\s+$/i.test(all.slice(Math.max(0, at - 5), at)))) return w;
    const to = TW_SWAP[lo]; if (!to) return w;
    return w === w.toUpperCase() && w.length > 1 ? to.toUpperCase() : w[0] === w[0].toUpperCase() ? to[0].toUpperCase() + to.slice(1) : to;
  });
}
const TW_TEXT_KEYS = new Set(['stem', 'explanation', 'hint', 'prompt', 'sol', 'text', 'why', 'modelAnswer', 'caption', 'label', 'words', 'title', 'left', 'right', 'value', 'extraWords']);
function twWalk(o, fn){
  if (Array.isArray(o)) return o.map(x => typeof x === 'string' ? x : twWalk(x, fn));
  if (!o || typeof o !== 'object') return o;
  const out = {}; Object.keys(o).forEach(k => { const v = o[k]; out[k] = typeof v === 'string' && TW_TEXT_KEYS.has(k) ? fn(v) : v && typeof v === 'object' ? twWalk(v, fn) : v; }); return out;
}
/* ----- built-in tweaks (twlib.js): exact, no AI needed ----- */
// The built-in tweaks the bank doesn't have yet, for a question that is still as it came with PhysGen (an edited copy gets none)
// A built-in tweak the teacher deleted is remembered, so building for all periods doesn't quietly add it back. Asking for it
// by name in Tweak this question (all) still offers it, and keeping it clears the note.
const twGone = () => Array.isArray(S.meta.twGone) ? S.meta.twGone : [];
function twLibFor(q, all){
  if (!q || q.twistOf || typeof twLib !== 'function') return [];
  const L = twLib()[q.id]; if (!L || typeof pracUnchanged !== 'function' || !pracUnchanged(q)) return [];
  const gone = all ? [] : twGone();
  return L.map((e, i) => ({e, i, id:twLibId(q.id, i)})).filter(x => !S.bank.some(b => b.id === x.id) && !gone.includes(x.id));
}
function twGoneNote(ids, on){
  const lib = ids.filter(id => /~tw\d+$/.test(id)); if (!lib.length) return;
  const g = twGone().filter(id => !lib.includes(id)); S.meta.twGone = on ? g.concat(lib).slice(-500) : g; if (!S.meta.twGone.length) delete S.meta.twGone;
}
// A second tweak of the same kind is numbered: "(new unknown 2)"
function twLibQ(q, x){ const n = twLibMake(q, x.e, x.i), same = twLib()[q.id].slice(0, x.i).filter(e => e.k === x.e.k).length; n.title = twTitle(q.title, x.e.k).replace(/\)$/, same ? ` ${same + 1})` : ')'); return n; }
// Put up to n of them in the bank, right after the question's other tweaks
function twLibAdd(q, n){
  const add = twLibFor(q).slice(0, Math.max(0, n)).map(x => twLibQ(q, x));
  if (add.length) S.bank.splice(S.bank.indexOf(q) + 1 + twOf(q.id).length, 0, ...add);
  return add;
}
const twBase = q => { const c = clone(q); ['stats', 'usedIn', 'favorite', 'heatLock', 'importedFrom', 'retired', 'use', 'from', 'aiMade', 'draft'].forEach(k => delete c[k]); delete c.family; return c; };
function twTitle(t, kind){ return String(t || 'Untitled question').replace(/\s*\((flipped|push\/pull|speed|up\/down|charges|new unknown|new story)( \d+)?\)$/, '') + ` (${TW_KINDS[kind].short})`; }
// Left and right swap everywhere the students or the key read them, and the picture prints mirrored
function twMirror(q){
  const root = twRoot(q), n = twBase(q), swapped = twWalk({stem:n.stem, explanation:n.explanation, hint:n.hint, modelAnswer:n.modelAnswer, parts:n.parts, options:n.options, rubric:n.rubric, pairs:n.pairs, items:n.items, vars:n.vars, image:n.image, mistakes:n.mistakes}, twSwapLR);
  Object.keys(swapped).forEach(k => { if (swapped[k] !== undefined) n[k] = swapped[k]; });
  if (n.image && n.image.mode && n.image.mode !== 'none') n.image = Object.assign({}, n.image, {mirror:!(q.image && q.image.mirror)});
  return normalizeQuestion(Object.assign(n, {id:uid(), title:twTitle(q.title, 'mirror'), twistOf:root, twist:'mirror'}));
}
// Which tweaks fit a question, best first. "why" says what PhysGen saw.
function twFits(q){
  const t = twText(q), out = [], add = (k, why) => out.push({k, why});
  const mb = twMirrorBlock(q), hasPic = q.image && ['drawing', 'template'].includes(q.image.mode), lr = /\b(right|left|east|west|clockwise|counterclockwise)\b/i.test(t);
  if (!mb && (hasPic || lr)) add('mirror', lr ? 'It says which way things go.' : 'Its picture can be mirrored.');
  if (/\bpush|\bpull/i.test(t)) add('push', 'It has a push or a pull.');
  if (/speed(s|ing)? up|slow(s|ing)? (down|to)|decelerat|brak|comes? to (a )?(stop|rest)|accelerat/i.test(t)) add('speed', 'It speeds up or slows down.');
  if (/\b(upward|downward|rising|falling|elevator|thrown up|launched|lifted|lowered)\b/i.test(t)) add('vert', 'It moves up or down.');
  if (/\b(charges?|proton|electron|positive(ly)?|negative(ly)?)\b/i.test(t) && /electr|charge|coulomb/i.test((q.topic || '') + ' ' + t)) add('charge', 'It has charges.');
  if (q.type === 'numerical' && (q.vars || []).filter(v => !isWordVar(v)).length >= 2 && (q.parts || []).length) add('unknown', 'It gives two or more quantities.');
  const lib = new Set(twLibFor(q, true).map(x => x.e.k));
  lib.forEach(k => { const f = out.find(x => x.k === k); if (f) f.why = 'PhysGen has one built in'; else add(k, 'PhysGen has one built in'); });
  add('story', 'Any question can get a new setting.');
  return {fits:out, mirrorWhy:mb, lib};
}

/* ----- the AI assistant's tweaks ----- */
function twPrompt(q, kind){
  const send = twBase(q); delete send.id; delete send.twistOf; delete send.twist;
  if (send.image && send.image.src && String(send.image.src).startsWith('data:')) send.image = Object.assign({}, send.image, {src:'(picture)'});
  const pic = send.image && send.image.mode === 'drawing' ? `
The question has a drawing in "image.drawing.els". Change it only as much as the tweak needs, so the picture matches the new wording. Elements: "vector" is an arrow at (x,y) with "len" and "ang" in degrees (0 = right, 90 = up on the screen); "rect" and "ellipse" are boxes; "text" is a label; "incline" has "flip"; keep every "id" and every other field.` : '';
  return `You are helping a 10th-grade physics teacher make a tweaked version of one exam question, so students in another class period get the same skill with one change.
The tweak: ${TW_KINDS[kind].name}. ${TW_KINDS[kind].d}
Rules:
- Keep the same type, the same number of parts in the same order, and the same points. Keep the difficulty the same.
- Physics must be correct. Work out every answer formula ("expr") again for the new situation, using the variables the question has.
- Keep variable names where they still make sense; change ranges only if the new situation needs it (for example so a speed stays positive).
- Use the sign convention students learn: up and right are positive.
- Keep the wording plain and short, like the original. Never copy textbook text.${pic}

${aiFormat()}

The question now:
${JSON.stringify(send)}

Answer with ONLY the full tweaked question as one JSON object, plus a field "changes" with one short sentence saying what you changed.`;
}
// Checks an AI tweak must pass before the teacher sees it
function twCheck(q0, nq){
  const out = [];
  if (nq.type !== q0.type) out.push('It changed the kind of question.');
  if ((nq.parts || []).length !== (q0.parts || []).length) out.push(`It has ${(nq.parts || []).length} part${(nq.parts || []).length === 1 ? '' : 's'}, not ${(q0.parts || []).length}.`);
  if (questionPoints(nq) !== questionPoints(q0)) out.push(`It’s worth ${questionPoints(nq)} points, not ${questionPoints(q0)}.`);
  for (let i = 0; i < 6 && out.length < 4; i++){
    try { const inst = instantiate(nq, mulberry32(101 + i)); (inst.errors || []).slice(0, 2).forEach(e => out.push(e));
      (inst.parts || []).forEach(p => { if (p.value != null && typeof p.value === 'number' && !isFinite(p.value)) out.push(`Part ${p.label} has no answer for some numbers.`); }); }
    catch (e){ out.push(e.message); }
    if (out.length) break;
  }
  return [...new Set(out)];
}
async function twAI(q, kind, signal, live){
  const raw = await TW_IO.ask(twPrompt(q, kind), {signal, onText:x => live && live(x.text || '')});
  let out = aiJSON(raw); if (Array.isArray(out)) out = out[0];
  if (!out || typeof out !== 'object' || !out.stem) throw new Error('The AI’s answer wasn’t a question.');
  const changes = String(out.changes || '').slice(0, 300); delete out.changes;
  let image = q.image;
  if (q.image && q.image.mode === 'drawing' && out.image && out.image.drawing && Array.isArray(out.image.drawing.els)) image = Object.assign({}, q.image, {drawing:Object.assign({}, q.image.drawing, {els:out.image.drawing.els})});
  const nq = normalizeQuestion(Object.assign(twBase(q), out, {id:uid(), image, topic:q.topic, standards:out.standards || q.standards, level:q.level, courseLevels:q.courseLevels, title:twTitle(out.title || q.title, kind), twistOf:twRoot(q), twist:kind, aiMade:true}));
  return {q:nq, changes, flags:twCheck(q, nq)};
}

/* ----- seeing a tweak next to the original ----- */
function twSideHTML(q, head){
  let inst; try { inst = instantiate(q, rngFor('tw', q.id), Object.assign({}, S.config, {period:''})); } catch (e){ return `<div class="lvt-col"><div class="err-box">${esc(e.message)}</div></div>`; }
  inst.num = ''; inst.boxes = []; inst.partBoxes = null; inst.fillPage = false; inst.blank = null;
  const p = S.config.preview || {}, style = `--pf:${FONTS[p.font] || FONTS['Crimson Pro']};--ps:1;--plh:1.45;--sf:1;--acc:${ACCENTS[p.accent] || ACCENTS.cobalt}`;
  const ans = (inst.parts || []).filter(x => x.plain).map(x => `(${esc(x.label)}) ${esc(x.plain)} ${esc(x.units || '')}`).join(' · ');
  return `<div class="lvt-col"><div class="lvt-h"><b>${esc(head)}</b><span class="help">${esc(q.title)} · ${fmtNum(questionPoints(q))} pts</span></div><div class="paper mini qpv-paper${(S.config.vis || {}).noUnits !== false ? ' no-pu' : ''}" style="${style}">${questionHTML(inst, S.config, 'exam')}</div>${ans ? `<div class="help tw-ans">Answers with these numbers: ${ans}</div>` : ''}</div>`;
}

/* ----- the Tweak dialog: what fits, make them, look, keep ----- */
async function twDialog(shown){
  const src = typeof selIdOf === 'function' ? selIdOf(shown) : shown, q0 = S.bank.find(x => x.id === src); if (!q0) return;
  const q = q0.twistOf ? S.bank.find(x => x.id === q0.twistOf) || q0 : q0, have = twOf(q.id), {fits, mirrorWhy, lib} = twFits(q);
  const haveKinds = new Set(have.map(x => x.twist)), aiOn = !!(await TW_IO.route().catch(() => null));
  const per = S.config.period && typeof perFind === 'function' && perFind(S.config.period) ? S.config.period : '';
  const fitSet = new Set(fits.map(f => f.k));
  const row = k => { const f = fits.find(x => x.k === k), K = TW_KINDS[k], built = lib.has(k), ai = K.ai && !built, dis = !f || (ai && !aiOn), why = !f ? (k === 'mirror' && mirrorWhy ? mirrorWhy : 'Doesn’t fit this question') : ai && !aiOn ? 'Needs the AI assistant (Settings)' : f.why;
    const firstAI = TW_ORDER.find(x => x !== 'mirror' && x !== 'story' && x !== 'unknown' && fitSet.has(x) && !haveKinds.has(x) && !lib.has(x));
    const on = !dis && !haveKinds.has(k) && (k === 'mirror' || built || (k === firstAI && !lib.size));
    return `<label class="tog tw-k${dis ? ' off' : ''}"><input type="checkbox" data-tw="${k}"${on ? ' checked' : ''}${dis ? ' disabled' : ''}><span><b>${esc(K.name)}</b>${ai ? ' <span class="chip tw-ai">AI</span>' : built ? ' <span class="chip">built in</span>' : ''}${haveKinds.has(k) ? ' <span class="chip">made</span>' : ''}<span class="help block">${esc(why)}${f ? '. ' + esc(K.d) : ''}</span></span></label>`; };
  const list = have.length ? `<div class="grid gap-1"><b>Tweaks you have</b>${have.map(x => `<div class="flex items-center gap-2 flex-wrap tw-have"><span class="flex-1">${esc(x.title)}</span>${per ? `<button class="btn sm" type="button" data-tw-use="${esc(x.id)}">Use for ${esc(per)}</button>` : ''}<button class="btn sm ghost" type="button" data-tw-see="${esc(x.id)}">See it</button></div>`).join('')}</div>` : '';
  const r = await modal({title:`Tweak “${q.title}”`, wide:true, body:`<div class="grid gap-3">
    <p class="m-0">Each tweak is the same question with one change, so another period gets the same skill without the same answers. Build for all periods hands them out, a different one to each period.</p>
    ${list}<div class="grid gap-2"><b>Make ${have.length ? 'more' : 'tweaks'}</b>${TW_ORDER.map(row).join('')}</div>
    ${!aiOn ? '<p class="help m-0">The tweaks marked AI need the AI assistant. Set it up in Settings → AI assistant. Flipping left and right and the built-in tweaks never need it.</p>' : '<p class="help m-0">AI tweaks go to your AI assistant one at a time. PhysGen checks each one before you see it.</p>'}</div>`,
    onOpen:root => { root.addEventListener('click', e => { const u = e.target.closest('[data-tw-use]'), s = e.target.closest('[data-tw-see]'); if (u || s){ root.dataset.pick = u ? 'use:' + u.dataset.twUse : 'see:' + s.dataset.twSee; $('.mbox [data-mi="0"]', root).click(); } }); },
    actions:[{label:'Close', value:null, run:root => root.dataset.pick || null}, {label:'Make them', kind:'primary', run:root => { const k = $$('[data-tw]:checked', root).map(x => x.dataset.tw); if (!k.length){ toast('Pick at least one tweak', 'error'); return false; } return {k}; }}]});
  if (!r) return;
  if (typeof r === 'string'){ const id = r.slice(4), x = S.bank.find(y => y.id === id); if (!x) return;
    if (r.startsWith('use:')){ perPinSet(per, src, id); afterCfgChange(true); toast(`${per} prints “${x.title}” in this spot`, 'success'); return; }
    return twReview(q, [{q:x, kept:true}], per, src); }
  const made = [];
  for (const k of r.k){
    if (k === 'mirror'){ made.push({q:twMirror(q), changes:'Left and right swapped, and the picture mirrored.', flags:[]}); continue; }
    const x = twLibFor(q, true).find(y => y.e.k === k);
    if (x){ const nq = twLibQ(q, x); made.push({q:nq, changes:`Built into PhysGen, no AI used. ${TW_KINDS[k].d}`, flags:twCheck(q, nq)}); continue; }
    try { const out = await aiBusy(`Making “${TW_KINDS[k].name}”…`, (signal, live) => twAI(q, k, signal, live)); if (!out) break; made.push(out); }
    catch (e){ toast(`${TW_KINDS[k].name}: ${e.message}`, 'error'); }
  }
  if (made.length) return twReview(q, made, per, src);
}
async function twReview(q, made, per, src){
  const cols = made.map((m, i) => `<div class="grid gap-2"><div class="lvt">${twSideHTML(q, 'Original')}${twSideHTML(m.q, TW_KINDS[m.q.twist] ? TW_KINDS[m.q.twist].name : 'Tweak')}</div>
    ${m.changes ? `<p class="help m-0">${esc(m.changes)}</p>` : ''}${(m.flags || []).length ? `<p class="m-0"><span class="imp-flag">Check before keeping: ${esc(m.flags.join(' · '))}</span></p>` : ''}
    ${m.kept ? '' : `<label class="tog"><input type="checkbox" data-tw-keep="${i}"${(m.flags || []).length ? '' : ' checked'}><span>Keep this tweak</span></label>`}</div>`).join('<hr class="tw-hr">');
  const fresh = made.filter(m => !m.kept);
  const r = await modal({title:fresh.length ? 'Your tweaks, next to the original' : made[0].q.title, wide:true, body:`<div class="grid gap-3">${cols}</div>`,
    actions:fresh.length ? [{label:'Don’t keep any', value:null}, {label:per ? `Keep, and use for ${per}` : 'Keep', kind:'primary', run:root => $$('[data-tw-keep]:checked', root).map(x => +x.dataset.twKeep)}] : [{label:'Close', kind:'primary', value:null}]});
  if (!fresh.length || !r || !r.length) return;
  const keep = r.map(i => made[i].q), at = S.bank.indexOf(q); twGoneNote(keep.map(x => x.id), false);
  S.bank.splice(at + 1 + twOf(q.id).length, 0, ...keep);
  if (per && src) perPinSet(per, src, keep[0].id);
  afterBankChange(true); if (per) afterCfgChange(true);
  toast(`Kept ${keep.length} tweak${keep.length === 1 ? '' : 's'} of “${q.title}”${per ? `. ${per} prints “${keep[0].title}”` : '. Build for all periods hands them out.'}`, 'success');
}
ACT['tw-open'] = b => twDialog(b.dataset.id);

/* ----- Make the missing tweaks for a whole test with the AI assistant, then look them over together ----- */
// For each question the periods share: how many tweaks each course still needs (one per period after the first)
function twNeeds(){
  const B = perBuild(), Ps = B.Ps, out = new Map();
  myCourses().forEach(k => { const Pk = Ps.filter(P => P.k === k); if (Pk.length < 2) return;
    B.ids.forEach(sid => { const it = B.cols[Pk[0].p].get(sid); if (!it) return; const q = S.bank.find(x => x.id === it.id); if (!q) return;
      const have = twOf(q.id).length + twLibFor(q).length + (!twMirrorBlock(q) && twFits(q).fits.some(f => f.k === 'mirror') && !twOf(q.id).some(x => x.twist === 'mirror') ? 1 : 0);
      const need = Math.min(3, Pk.length - 1) - have; if (need > 0) out.set(q.id, Math.max(out.get(q.id) || 0, need)); }); });
  return out;
}
async function twFillAI(){
  const r0 = (await TW_IO.route().catch(() => null)) || await aiReady(); if (!r0) return 0;
  const need = twNeeds(); if (!need.size){ toast('Every question already has a tweak for each period', 'success'); return 0; }
  const made = [];
  let i = 0;
  for (const [id, n] of need){ i++; const q = S.bank.find(x => x.id === id); if (!q) continue;
    const {fits, lib} = twFits(q), kinds = fits.map(f => f.k).filter(k => TW_KINDS[k].ai && !lib.has(k) && !twOf(id).some(x => x.twist === k)).slice(0, n);
    for (const k of kinds){
      let out; try { out = await aiBusy(`Tweaking question ${i} of ${need.size}: ${TW_KINDS[k].name.toLowerCase()}…`, (signal, live) => twAI(q, k, signal, live)); }
      catch (e){ toast(`“${q.title}”: ${e.message}`, 'error'); continue; }
      if (!out) return twBatchReview(made); // stopped: still show what's done
      made.push(Object.assign(out, {q0:q}));
    } }
  return twBatchReview(made);
}
async function twBatchReview(made){
  if (!made.length) return 0;
  const body = made.map((m, i) => `<div class="grid gap-2"><div class="lvt">${twSideHTML(m.q0, 'Original')}${twSideHTML(m.q, TW_KINDS[m.q.twist].name)}</div>${m.changes ? `<p class="help m-0">${esc(m.changes)}</p>` : ''}${m.flags.length ? `<p class="m-0"><span class="imp-flag">Check before keeping: ${esc(m.flags.join(' · '))}</span></p>` : ''}<label class="tog"><input type="checkbox" data-tw-keep="${i}"${m.flags.length ? '' : ' checked'}><span>Keep this tweak</span></label></div>`).join('<hr class="tw-hr">');
  const r = await modal({title:`${made.length} new tweak${made.length === 1 ? '' : 's'}, next to the originals`, wide:true, body:`<div class="grid gap-3"><p class="m-0">Read each one before you keep it. PhysGen checked the parts, points and answers; the physics is yours to check.</p>${body}</div>`,
    actions:[{label:'Don’t keep any', value:null}, {label:'Keep the checked ones', kind:'primary', run:root => $$('[data-tw-keep]:checked', root).map(x => +x.dataset.twKeep)}]});
  if (!r || !r.length) return 0;
  r.forEach(i => { const m = made[i], at = S.bank.indexOf(m.q0); S.bank.splice(at + 1 + twOf(m.q0.id).length, 0, m.q); });
  afterBankChange(true);
  if ((S.config.perMode || '') === 'tweak'){ perAuto('tweak'); afterCfgChange(true); }
  toast(`Kept ${r.length} tweak${r.length === 1 ? '' : 's'}${(S.config.perMode || '') === 'tweak' ? ', and handed them out to your periods' : ''}`, 'success');
  return r.length;
}
ACT['tw-fill'] = () => { const x = $('#modal-root [data-mi="0"]'); if (x){ x.click(); setTimeout(twFillAI, 60); } else twFillAI(); };
