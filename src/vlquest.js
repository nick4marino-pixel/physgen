/* ---------- Video lab: guided questions ----------
   A teacher writes question sets in the lab (Questions tab). Students get the sets in the study hub's video lab (the hub link
   carries them as vq), or the teacher uses a set while projecting. No AI: number answers are checked against a number the teacher
   gives, or against the student's own marks (a fit of their data, worked out the same way the Fit tool does).
   Nothing a student types is sent anywhere: answers stay in this browser with the marks and go on the printed lab report.
   Set: {id, t:title, vid:'own'|'sample', q:[{s:question, k:'text'|'num'|'choice', pre:prediction (asked before the graphs),
     num: c:'none'|'fixed'|'own', a:answer, u:unit, src:what to measure, tol:% ; choice: ch:[choices], ok:right index or -1; h:hint}]}
   Teacher sets live in S.meta.vlSets. Answers: VL.qa = {id:set id, a:[{v:answer, r:'ok'|'no'|'sign'|''}]}. */
const VLQ_SRC = {
  ay:['y-acceleration, a<sub>y</sub>', 'acc', 'Fit a line to the v<sub>y</sub> graph: its slope is a<sub>y</sub>. Or fit a curve to the y graph: a<sub>y</sub> is twice the number in front of t².'],
  ax:['x-acceleration, a<sub>x</sub>', 'acc', 'Fit a line to the v<sub>x</sub> graph: its slope is a<sub>x</sub>.'],
  vx:['x-velocity (slope of the x graph)', 'vel', 'Fit a line to the x graph: its slope is v<sub>x</sub>.'],
  vy:['y-velocity (slope of the y graph)', 'vel', 'Fit a line to the y graph: its slope is v<sub>y</sub>.'],
  dx:['change in x, first mark to last', 'pos', 'Read x at the first and last rows of the Table: Δx = last − first.'],
  dy:['change in y, first mark to last', 'pos', 'Read y at the first and last rows of the Table: Δy = last − first.'],
  top:['highest y, above the first mark', 'pos', 'Find the biggest y in the Table or on the y graph, then subtract the first y.'],
  dt:['time from first mark to last', 's', 'Read t at the last row of the Table (times start at 0 at the first mark).']};
const VLQ_TEXT = s => String(s == null ? '' : s).slice(0, 400);
const vlqNew = () => ({s:'', k:'text', pre:false, c:'none', a:'', u:'', src:'ay', tol:10, ch:['', ''], ok:-1, h:''});
const vlqId = () => 'q' + Math.random().toString(36).slice(2, 9);
// a set from a link, a file or storage, made safe: known fields only, text cut to size
function vlqClean(s){
  if (!s || typeof s !== 'object' || !Array.isArray(s.q)) return null;
  const q = s.q.slice(0, 30).filter(x => x && typeof x === 'object').map(x => { const k = ['text', 'num', 'choice'].includes(x.k) ? x.k : 'text';
    const o = {s:VLQ_TEXT(x.s), k, pre:!!x.pre, h:VLQ_TEXT(x.h).slice(0, 200)};
    if (k === 'num'){ o.c = ['none', 'fixed', 'own'].includes(x.c) ? x.c : 'none'; o.a = isFinite(parseFloat(x.a)) ? +x.a : ''; o.u = VLQ_TEXT(x.u).slice(0, 16); o.src = VLQ_SRC[x.src] ? x.src : 'ay'; o.tol = Math.max(1, Math.min(50, +x.tol || 10)); }
    if (k === 'choice'){ o.ch = (Array.isArray(x.ch) ? x.ch : []).slice(0, 6).map(c => VLQ_TEXT(c).slice(0, 160)); o.ok = Number.isInteger(x.ok) && x.ok >= 0 && x.ok < o.ch.length ? x.ok : -1; }
    return o; });
  return {id:/^[\w-]{1,24}$/.test(s.id || '') ? s.id : vlqId(), t:VLQ_TEXT(s.t).slice(0, 80) || 'Video lab questions', vid:s.vid === 'sample' ? 'sample' : 'own', q}; }
// ready-made sets to start from (each one's physics: g = 9.8 m/s², +y up)
const VLQ_EX = [
  {t:'Free fall: drop a ball', vid:'own', q:[
    {s:'Predict: as the ball falls, what happens to its speed?', k:'choice', pre:true, ch:['It stays the same', 'It speeds up', 'It slows down'], ok:1, h:'Think about a ball dropped from a tall building.'},
    {s:'Predict: what shape will the y against t graph have?', k:'choice', pre:true, ch:['A straight line going down', 'A curve that gets steeper as it goes down', 'A flat line'], ok:-1},
    {s:'Use your graphs: what is the ball’s y-acceleration?', k:'num', c:'own', src:'ay', tol:10},
    {s:'Things in free fall have a<sub>y</sub> = −9.8 m/s². Is your answer close? Give one reason it might be different.', k:'text'},
    {s:'Why is the acceleration negative even though the ball speeds up?', k:'choice', ch:['The ball is slowing down', 'Down is the negative y direction', 'Gravity pulls up on the ball'], ok:1, h:'Which way is +y?'}]},
  {t:'A ball thrown across the room', vid:'sample', q:[
    {s:'Predict: while the ball is in the air, what does its x-velocity do?', k:'choice', pre:true, ch:['Stays about the same', 'Speeds up', 'Slows down to zero'], ok:-1},
    {s:'What is the ball’s x-velocity?', k:'num', c:'own', src:'vx', tol:10},
    {s:'What is the ball’s y-acceleration?', k:'num', c:'own', src:'ay', tol:10},
    {s:'At the top of its path, what is v<sub>y</sub>?', k:'choice', ch:['0 m/s', '−9.8 m/s', 'Its largest value'], ok:0, h:'Point at the top of the y graph and read v<sub>y</sub> there.'},
    {s:'Why do the x and y motions look so different?', k:'text'}]},
  {t:'A cart at steady speed', vid:'own', q:[
    {s:'Predict: what shape will the x against t graph have?', k:'choice', pre:true, ch:['A straight sloped line', 'A curve that gets steeper', 'A flat line'], ok:-1},
    {s:'What is the cart’s velocity?', k:'num', c:'own', src:'vx', tol:10},
    {s:'How far did the cart move from your first mark to your last?', k:'num', c:'own', src:'dx', tol:5},
    {s:'Check your velocity with v = Δx ÷ Δt, using your numbers. Show the work.', k:'text'},
    {s:'What is the cart’s acceleration, and how can you tell from the v<sub>x</sub> graph?', k:'text'}]}];
// question text is the teacher's own words; <sub> is the one tag kept (for v_y and a_y), everything else shows as typed
const vlqTxt = s => esc(s).replace(/&lt;(\/?)sub&gt;/g, '<$1sub>');

/* ---------- where sets come from ---------- */
// the teacher app supplies window.vlqHost (studentsite.js): read and save S.meta.vlSets. The student page has none.
function vlqTSets(){ try { return (window.vlqHost ? window.vlqHost.sets() : []).map(vlqClean).filter(Boolean); } catch (e){ return []; } }
const vlqSets = () => VL.teacher ? vlqTSets() : (VL.sets || []);
function vlqTSave(sets){ try { if (window.vlqHost) window.vlqHost.save(sets.map(vlqClean).filter(Boolean)); } catch (e){} }
// a set the student or teacher picks: its questions show in the Questions tab, and the sample video opens if the set uses it
function vlqUse(set){ const s = vlqClean(set); if (!s) return; const same = VL.qs && VL.qa && VL.qa.id === s.id; VL.qs = s; if (!same) VL.qa = {id:s.id, a:[]}; VL.qe = null; VL.tab = 'qs';
  if (s.vid === 'sample' && !VL.W) vlSample();
  vlqTabs(); vlLayout(); vlSteps(); vlKeep(); }
const vlqAns = i => (VL.qa && VL.qa.a[i]) || {v:'', r:''};
const vlqDone = () => VL.qs ? VL.qs.q.filter((q, i) => String(vlqAns(i).v).trim()).length : 0;
// predictions lock once the graphs are open, so they stay predictions
const vlqLocked = q => q.pre && VL.doneMark && vlCount() >= 2;
// beside the graphs: a set is open, the student hasn't moved it to its own tab, and the results side is wide enough for both
const vlqDock = () => { if (!VL.qs || VL.qe || VL.qDock === false || !VL.el) return false; const r = VL.el.querySelector('.vl-right'); return !!r && r.clientWidth >= 820; };
function vlqTabs(){ const t = vlQ('#vl-tab-qs'); if (!t) return; const on = (VL.teacher || VL.qs || (VL.sets && VL.sets.length)) && !vlqDock(); t.hidden = !on;
  t.textContent = VL.qs ? `Questions ${vlqDone()}/${VL.qs.q.length}` : 'Questions'; if (!on && VL.tab === 'qs'){ VL.tab = 'graph'; } }

/* ---------- checking a number against the student's own marks ---------- */
function vlqMeasure(src){
  if (!vlMPerPx()) return {err:'Set the scale first, so your numbers are in meters.'};
  const D = vlData(), d = D[Math.min(VL.cur, D.length - 1)]; if (!d || d.fr.length < 3) return {err:'Mark the object in more frames first.'};
  // a bounce splits the marks into pieces: rates come from the longest piece, so the fall and the bounce are never mixed
  const kind = VLQ_SRC[src][1], cnt = {}; (d.pc || []).forEach(p => { cnt[p] = (cnt[p] || 0) + 1; }); const big = d.pc && d.pc.length ? +Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0] : null;
  const one = /^(a|v)[xy]$/.test(src) && big != null && d.hits && d.hits.length > 0, keep = (a) => one ? a.filter((_, i) => d.pc[i] === big) : a;
  const t = keep(d.t), x = keep(d.x), y = keep(d.y), n = t.length;
  let v = NaN;
  if (src === 'ay' || src === 'ax'){ const F = n >= 4 ? vgFit(t, src === 'ay' ? y : x, 'quad') : null; if (!F) return {err:'Mark the object in four or more frames first.'}; v = 2 * F.c[0]; }
  else if (src === 'vx' || src === 'vy'){ const F = vgFit(t, src === 'vy' ? y : x, 'lin'); if (F) v = F.c[0]; }
  else if (src === 'dx') v = x[n - 1] - x[0]; else if (src === 'dy') v = y[n - 1] - y[0]; else if (src === 'top') v = Math.max(...y) - y[0]; else if (src === 'dt') v = t[n - 1] - t[0];
  return isFinite(v) ? {v, kind} : {err:'Your marks don’t give this number yet.'}; }
const vlqUnit = q => q.k !== 'num' ? '' : q.c === 'own' ? (VLQ_SRC[q.src][1] === 's' ? 's' : vlUnit(VLQ_SRC[q.src][1]).replace(/^px/, 'm')) : q.u;
// a typed number: "−9.8", "-9.8 m/s^2", "9,8" all read as numbers
function vlqNum(s){ const m = String(s).slice(0, 40).replace(/[−–]/g, '-').replace(/(\d),(\d)/g, '$1.$2').match(/[-+]?(\d+(\.\d*)?|\.\d+)(e[-+]?\d+)?/i); return m ? parseFloat(m[0]) : NaN; }
function vlqCheck(i){
  const q = VL.qs.q[i], A = VL.qa.a[i] = vlqAns(i); A.m = '';
  // a prediction's pick is marked right or wrong only once the graphs are open
  if (q.k === 'choice'){ if (A.v === '' || q.ok < 0 || (q.pre && !vlqLocked(q))) return; A.r = +A.v === q.ok ? 'ok' : 'no'; return; }
  if (q.k !== 'num' || q.c === 'none') return;
  const v = vlqNum(A.v); if (!isFinite(v)){ A.r = 'no'; A.m = 'Type a number.'; return; }
  let ref, floor;
  if (q.c === 'fixed'){ ref = +q.a; floor = 1e-9; }
  else { const M = vlqMeasure(q.src); if (M.err){ A.r = ''; A.m = M.err; return; } ref = M.v; floor = {acc:0.15, vel:0.03, pos:0.01, s:0.02}[M.kind]; }
  const near = w => Math.abs(w - ref) <= Math.max(Math.abs(ref) * q.tol / 100, floor);
  A.r = near(v) ? 'ok' : near(-v) ? 'sign' : 'no'; A.n = (A.n || 0) + 1; }
const VLQ_MSG = {ok:'✓ That matches.', sign:'Check the sign: +x is to the right and +y is up.', no:'Not yet. Try again.'};

/* ---------- the Questions tab ---------- */
function vlqPane(){
  const box = vlQ('#vl-p-qs'); if (!box) return; vlqTabs();
  if (VL.teacher && VL.qe) return vlqEditPane(box);
  const sets = vlqSets();
  if (!VL.qs){ box.innerHTML = VL.teacher ? vlqListHTML(sets) : `<div class="vl-pad vlq"><h3 class="vl-h3">Pick a lab</h3><p class="vl-sm">Your teacher wrote questions to go with these labs.</p><div class="vlq-picks">${sets.map((s, i) => `<button type="button" class="vl-b vlq-pick" data-vl="q-use" data-i="${i}"><b>${esc(s.t)}</b><span class="vl-sm">${s.q.length} question${s.q.length === 1 ? '' : 's'}${s.vid === 'sample' ? ' · uses the sample video' : ''}</span></button>`).join('')}</div></div>`; return; }
  const Q = VL.qs, pre = Q.q.map((q, i) => i).filter(i => Q.q[i].pre), post = Q.q.map((q, i) => i).filter(i => !Q.q[i].pre), done = vlqDone();
  const card = i => { const q = Q.q[i], lock = vlqLocked(q), id = `vlq-${i}`, un = vlqUnit(q);
    if (lock && q.k === 'choice' && q.ok >= 0 && String(vlqAns(i).v) !== '' && !vlqAns(i).r) vlqCheck(i); const A = vlqAns(i);
    let inp = '';
    if (q.k === 'text') inp = `<textarea class="vl-inp vl-ta" id="${id}" data-qa="${i}" rows="2" maxlength="800"${lock ? ' disabled' : ''} aria-labelledby="${id}-q">${esc(A.v)}</textarea>`;
    else if (q.k === 'num') inp = `<div class="vl-row vlq-numr"><input class="vl-inp vlq-n" id="${id}" data-qa="${i}" inputmode="decimal" autocomplete="off" maxlength="24" value="${esc(A.v)}"${lock ? ' disabled' : ''} aria-labelledby="${id}-q"><span class="vl-sm">${esc(un)}</span>${q.c !== 'none' && !lock ? `<button type="button" class="vl-b" data-vl="q-check" data-i="${i}">Check</button>` : ''}</div>`;
    else inp = `<div class="vlq-ch" role="radiogroup" aria-labelledby="${id}-q">${q.ch.map((c, j) => `<button type="button" role="radio" class="vlq-c${String(A.v) === String(j) ? ' on' : ''}${A.r && String(A.v) === String(j) ? ' ' + A.r : ''}" data-vl="q-pick" data-i="${i}" data-j="${j}" aria-checked="${String(A.v) === String(j)}"${lock ? ' disabled' : ''}><span class="vlq-l">${'ABCDEF'[j]}</span>${vlqTxt(c)}</button>`).join('')}</div>`;
    const msg = A.m || (A.r ? VLQ_MSG[A.r] : ''), hint = (A.r === 'no' || A.r === 'sign') && (A.n || 0) >= 1 ? (q.h ? vlqTxt(q.h) : q.k === 'num' && q.c === 'own' ? VLQ_SRC[q.src][2] : '') : '';
    return `<div class="vlq-q${A.r === 'ok' ? ' ok' : ''}"><div class="vlq-qh" id="${id}-q"><span class="vlq-no">${i + 1}</span><span>${vlqTxt(q.s) || '<i class="vl-sm">(no question text)</i>'}</span></div>${inp}
      ${lock ? `<p class="vl-sm vlq-lk">${String(A.v).trim() ? 'Your prediction. Now compare it with your graphs.' : 'No prediction was made before the graphs.'}</p>` : ''}${msg && !(lock && A.r === 'no') ? `<p class="vlq-m vlq-m-${A.r || 'x'}" role="status">${esc(msg)}${hint ? ` <span class="vl-sm">${hint}</span>` : ''}</p>` : ''}</div>`; };
  const others = sets.length > 1 || VL.teacher, dock = vlqDock(), wide = !dock && VL.el.querySelector('.vl-right').clientWidth >= 820;
  box.innerHTML = `<div class="vl-pad vlq"><div class="vl-ch"><h3 class="vl-h3">${esc(Q.t)}</h3><span class="vl-sp"></span>${VL.teacher ? `<button type="button" class="vl-b" data-vl="q-edit" data-id="${esc(Q.id)}">Edit</button><button type="button" class="vl-b" data-vl="q-print">Print</button>` : ''}${others ? `<button type="button" class="vl-b vl-q" data-vl="q-sets">${VL.teacher ? 'All sets' : 'Other labs'}</button>` : ''}${dock ? '<button type="button" class="vl-b vl-ic vl-q" data-vl="q-dock" data-k="0" aria-label="Move the questions to their own tab" title="Move the questions to their own tab">⇲</button>' : wide ? '<button type="button" class="vl-b vl-q" data-vl="q-dock" data-k="1" title="Show the questions beside the graphs">Beside the graphs</button>' : ''}</div>
    <p class="vl-sm">${done} of ${Q.q.length} answered.${Q.vid === 'sample' ? ' This lab uses the sample video.' : ''}</p>
    ${pre.length ? `<h4 class="vlq-h">Before you mark: predict</h4>${pre.map(card).join('')}` : ''}${post.length ? `${pre.length ? '<h4 class="vlq-h">From your graphs</h4>' : ''}${post.map(card).join('')}` : ''}
    <div class="vl-card"><p class="vl-sm">Your answers stay on this device. Print them with your graphs: <button type="button" class="vl-b" data-vl="report">Lab report…</button></p></div></div>`; }
function vlqListHTML(sets){
  return `<div class="vl-pad vlq"><div class="vl-ch"><h3 class="vl-h3">Question sets</h3><span class="vl-sp"></span><button type="button" class="vl-b vl-pri" data-vl="q-new">+ New set</button><button type="button" class="vl-b" data-vl="q-ex" aria-haspopup="true">Start from an example ▾</button></div>
    <p class="vl-sm">Questions that walk students through a lab: predictions before they mark, then numbers they read off their graphs. A number can be checked against the student’s own marks, so every group’s video works. Students get these sets in the study hub’s video lab. Their answers stay on their device and print on their lab report.</p>
    ${sets.length ? sets.map((s, i) => `<div class="vl-card vlq-set"><div class="vl-ch"><b>${esc(s.t)}</b><span class="vl-sp"></span><span class="vl-sm">${s.q.length} question${s.q.length === 1 ? '' : 's'}${s.vid === 'sample' ? ' · sample video' : ''}</span></div>
      <div class="vl-trow"><button type="button" class="vl-b vl-pri" data-vl="q-use" data-i="${i}">Use</button><button type="button" class="vl-b" data-vl="q-edit" data-id="${esc(s.id)}">Edit</button><button type="button" class="vl-b" data-vl="q-print" data-i="${i}">Print</button><span class="vl-sp"></span><button type="button" class="vl-b vl-q" data-vl="q-del" data-i="${i}">Delete</button></div></div>`).join('')
      : '<div class="vl-card"><p class="vl-sm">No sets yet. Start a new one, or start from an example and change it.</p></div>'}
    ${sets.length ? '<p class="vl-sm">Choose which sets each course gets in Student site → Help on each problem.</p>' : ''}</div>`; }

/* ---------- the editor (teacher) ---------- */
function vlqEditPane(box){
  const s = VL.qe, seg = (f, i, cur, opts) => `<div class="vl-seg vl-wrap" role="group">${opts.map(([k, l]) => `<button type="button" data-vl="q-set" data-f="${f}" data-i="${i}" data-v="${k}" aria-pressed="${String(cur) === String(k)}">${l}</button>`).join('')}</div>`;
  const qHTML = (q, i) => `<div class="vl-card vlq-e" data-i="${i}"><div class="vl-ch"><span class="vlq-no">${i + 1}</span><span class="vl-sp"></span><button type="button" class="vl-b vl-ic vl-q" data-vl="q-mv" data-i="${i}" data-d="-1" aria-label="Move question ${i + 1} up"${i ? '' : ' disabled'}>↑</button><button type="button" class="vl-b vl-ic vl-q" data-vl="q-mv" data-i="${i}" data-d="1" aria-label="Move question ${i + 1} down"${i < s.q.length - 1 ? '' : ' disabled'}>↓</button><button type="button" class="vl-b vl-ic vl-q" data-vl="q-rm" data-i="${i}" aria-label="Remove question ${i + 1}">✕</button></div>
    <textarea class="vl-inp vl-ta" data-qe="s" data-i="${i}" rows="2" maxlength="400" aria-label="Question ${i + 1}" placeholder="What is the ball’s y-acceleration?">${esc(q.s)}</textarea>
    <div class="vl-gsr"><span class="vl-gsl">Answer</span>${seg('k', i, q.k, [['text', 'Written'], ['num', 'Number'], ['choice', 'Choice']])}</div>
    ${q.k === 'num' ? `<div class="vl-gsr"><span class="vl-gsl">Check it</span>${seg('c', i, q.c, [['own', 'Against their marks'], ['fixed', 'Against my number'], ['none', 'No check']])}</div>
      ${q.c === 'own' ? `<div class="vl-gsr"><span class="vl-gsl">Measure</span><div class="vlq-srcs">${Object.keys(VLQ_SRC).map(k => `<button type="button" class="vl-chip${q.src === k ? ' on' : ''}" data-vl="q-set" data-f="src" data-i="${i}" data-v="${k}" aria-pressed="${q.src === k}">${VLQ_SRC[k][0]}</button>`).join('')}</div></div>`
        : q.c === 'fixed' ? `<div class="vl-gsr"><span class="vl-gsl">Right answer</span><input class="vl-inp vl-n" data-qe="a" data-i="${i}" inputmode="decimal" value="${esc(q.a)}" aria-label="Right answer"><input class="vl-inp vlq-u" data-qe="u" data-i="${i}" maxlength="16" value="${esc(q.u)}" placeholder="unit" aria-label="Unit"></div>`
        : `<div class="vl-gsr"><span class="vl-gsl">Unit</span><input class="vl-inp vlq-u" data-qe="u" data-i="${i}" maxlength="16" value="${esc(q.u)}" placeholder="m/s" aria-label="Unit"></div>`}
      ${q.c !== 'none' ? `<div class="vl-gsr"><span class="vl-gsl">Within</span><input class="vl-inp vlq-tol" data-qe="tol" data-i="${i}" inputmode="numeric" value="${q.tol}" aria-label="Within this many percent"><span class="vl-sm">% counts as right.${q.c === 'own' ? ' Their number comes from a fit of all their marks, like the Fit tool.' : ''}</span></div>` : ''}` : ''}
    ${q.k === 'choice' ? `<div class="vlq-che">${q.ch.map((c, j) => `<div class="vl-row"><button type="button" class="vlq-okb${q.ok === j ? ' on' : ''}" data-vl="q-set" data-f="ok" data-i="${i}" data-v="${j}" aria-pressed="${q.ok === j}" title="${q.ok === j ? 'The right choice (click again for none)' : 'Mark as the right choice'}">${q.ok === j ? '✓' : 'ABCDEF'[j]}</button><input class="vl-inp" data-qe="ch" data-i="${i}" data-j="${j}" maxlength="160" value="${esc(c)}" aria-label="Choice ${'ABCDEF'[j]}"><button type="button" class="vl-b vl-ic vl-q" data-vl="q-chrm" data-i="${i}" data-j="${j}" aria-label="Remove choice ${'ABCDEF'[j]}"${q.ch.length > 2 ? '' : ' disabled'}>✕</button></div>`).join('')}
      <div class="vl-trow">${q.ch.length < 6 ? `<button type="button" class="vl-b vl-q" data-vl="q-chadd" data-i="${i}">+ Choice</button>` : ''}<span class="vl-sm">${q.ok < 0 ? 'No right choice marked, so there’s no check.' : q.pre ? 'Shown right or wrong once the graphs open.' : 'Students can check their pick.'}</span></div></div>` : ''}
    ${(q.k === 'num' && q.c !== 'none') || (q.k === 'choice' && q.ok >= 0) ? `<label class="vl-fl vl-sm">Hint after a wrong try<input class="vl-inp" data-qe="h" data-i="${i}" maxlength="200" value="${esc(q.h)}" placeholder="${q.k === 'num' && q.c === 'own' ? 'Leave empty for a built-in hint' : 'Optional'}"></label>` : ''}
    <label class="vl-tg"><input type="checkbox" data-qe="pre" data-i="${i}"${q.pre ? ' checked' : ''}> A prediction: ask before the graphs, and lock it once they open</label></div>`;
  box.innerHTML = `<div class="vl-pad vlq"><div class="vl-ch"><button type="button" class="vl-b vl-q" data-vl="q-sets">← All sets</button><span class="vl-sp"></span><button type="button" class="vl-b" data-vl="q-try">Try it</button><button type="button" class="vl-b vl-pri" data-vl="q-sets">Done</button></div>
    <label class="vl-fl">Title<input class="vl-inp" data-qe="t" maxlength="80" value="${esc(s.t)}"></label>
    <div class="vl-gsr"><span class="vl-gsl">Video</span>${seg('vid', -1, s.vid, [['own', 'Students film their own'], ['sample', 'The sample video']])}</div>
    ${s.q.map(qHTML).join('')}<div class="vl-trow"><button type="button" class="vl-b" data-vl="q-add">+ Add a question</button><span class="vl-sp"></span><span class="vl-sm">Saved as you type.</span></div>
    <p class="vl-sm">Type &lt;sub&gt;y&lt;/sub&gt; for a subscript, as in v&lt;sub&gt;y&lt;/sub&gt;.</p></div>`; }
// the set being edited goes back into the teacher's list (by id)
function vlqStore(){ const s = vlqClean(VL.qe); if (!s) return; const L = vlqTSets(), k = L.findIndex(x => x.id === s.id); if (k >= 0) L[k] = s; else L.push(s); vlqTSave(L); if (VL.qs && VL.qs.id === s.id) VL.qs = s; }
let VLQ_T = 0;
function vlqInput(e){
  const t = e.target;
  // typing only (a change event comes on blur, and redrawing the guide then would swallow the click that caused the blur)
  if (t.dataset.qa != null && VL.qs){ if (e.type === 'change') return true; const i = +t.dataset.qa, A = VL.qa.a[i] = vlqAns(i); A.v = t.value.slice(0, 800); A.r = ''; A.m = ''; const m = t.closest('.vlq-q'); if (m){ m.classList.remove('ok'); const p = m.querySelector('.vlq-m'); if (p) p.remove(); } vlqTabs(); vlSteps(); vlKeep(); return true; }
  if (t.dataset.qe && VL.qe){ const f = t.dataset.qe, i = +t.dataset.i, q = VL.qe.q[i];
    if (f === 't') VL.qe.t = t.value; else if (f === 'pre') q.pre = t.checked; else if (f === 'ch') q.ch[+t.dataset.j] = t.value; else if (f === 'tol') q.tol = t.value; else q[f] = t.value;
    clearTimeout(VLQ_T); VLQ_T = setTimeout(vlqStore, e.type === 'change' ? 0 : 500); return true; }
  return false; }
// a number answer checks on Enter
function vlqKey(e){ const t = e.target; if (e.key === 'Enter' && t.dataset && t.dataset.qa != null && t.tagName === 'INPUT'){ e.preventDefault(); vlqAct('q-check', {dataset:{i:t.dataset.qa}}); return true; } return false; }
async function vlqAct(a, b){
  const i = +b.dataset.i;
  if (a === 'q-use'){ const s = vlqSets()[i]; if (s) vlqUse(s); }
  else if (a === 'q-sets'){ if (VL.qe){ clearTimeout(VLQ_T); vlqStore(); VL.qe = null; } else VL.qs = null; vlqPane(); }
  else if (a === 'q-new'){ VL.qe = {id:vlqId(), t:'', vid:'own', q:[vlqNew()]}; vlqPane(); const f = vlQ('[data-qe="t"]'); if (f) f.focus(); }
  else if (a === 'q-ex') vlPop(b, `<div class="vl-menu" role="menu">${VLQ_EX.map((x, k) => `<button type="button" role="menuitem" data-p="${k}">${esc(x.t)}</button>`).join('')}</div>`, k => { const x = vlqClean(Object.assign({}, VLQ_EX[+k], {id:vlqId()})); x.q = x.q.map(q => Object.assign(vlqNew(), q)); VL.qe = x; vlqStore(); vlqPane(); });
  else if (a === 'q-edit'){ const s = vlqTSets().find(x => x.id === b.dataset.id); if (s){ VL.qe = Object.assign({}, s, {q:s.q.map(q => Object.assign(vlqNew(), q))}); VL.tab = 'qs'; vlLayout(); } }
  else if (a === 'q-try'){ clearTimeout(VLQ_T); vlqStore(); const s = vlqClean(VL.qe); VL.qe = null; if (s) vlqUse(s); }
  else if (a === 'q-del'){ const L = vlqTSets(), s = L[i]; if (s && await vlAsk('Delete this question set?', `<p>“${esc(s.t)}” goes from your sets, and from the study hub the next time its link updates.</p>`, 'Delete', true)){ L.splice(i, 1); vlqTSave(L); if (VL.qs && VL.qs.id === s.id) VL.qs = null; vlqPane(); } }
  else if (a === 'q-print'){ const s = b.dataset.i != null ? vlqTSets()[i] : VL.qs; if (s) vlPrint(vlqSheetHTML(s), s.t); }
  else if (a === 'q-check'){ vlqCheck(i); vlqPane(); vlKeep(); const n = vlQ(`#vlq-${i}`); if (n) n.focus(); }
  else if (a === 'q-pick'){ const A = VL.qa.a[i] = vlqAns(i); A.v = String(b.dataset.j); A.r = ''; A.m = ''; vlqCheck(i); vlqPane(); vlKeep(); const n = vlQ(`[data-vl="q-pick"][data-i="${i}"][data-j="${b.dataset.j}"]`); if (n) n.focus(); }
  else if (a === 'q-go'){ VL.tab = 'qs'; if (VL.view === 'video') VL.view = 'split'; vlLayout(); }
  else if (a === 'q-dock'){ VL.qDock = b.dataset.k === '1'; VL.tab = VL.qDock ? 'graph' : 'qs'; vlLayout(); }
  else if (VL.qe){ const s = VL.qe, q = s.q[i];
    if (a === 'q-add') s.q.push(vlqNew());
    else if (a === 'q-rm') s.q.splice(i, 1);
    else if (a === 'q-mv'){ const j = i + +b.dataset.d; if (j >= 0 && j < s.q.length) [s.q[i], s.q[j]] = [s.q[j], s.q[i]]; }
    else if (a === 'q-chadd') q.ch.push('');
    else if (a === 'q-chrm'){ q.ch.splice(+b.dataset.j, 1); if (q.ok === +b.dataset.j) q.ok = -1; else if (q.ok > +b.dataset.j) q.ok--; }
    else if (a === 'q-set'){ const f = b.dataset.f, v = b.dataset.v; if (f === 'vid') s.vid = v; else if (f === 'ok') q.ok = q.ok === +v ? -1 : +v; else { q[f] = v; if (f === 'k' && v === 'choice' && (!q.ch || q.ch.length < 2)) q.ch = ['', '']; } }
    vlqStore(); const y = vlQ('#vl-p-qs').scrollTop; vlqPane(); vlQ('#vl-p-qs').scrollTop = y;
    if (a === 'q-add'){ const ts = VL.el.querySelectorAll('[data-qe="s"]'); if (ts.length) ts[ts.length - 1].focus(); } }
}
// before the graphs open: unanswered predictions get one reminder
async function vlqPreGate(){
  if (!VL.qs || VL.qGate) return false; const n = VL.qs.q.filter((q, i) => q.pre && !String(vlqAns(i).v).trim()).length; if (!n) return false;
  VL.qGate = true; const r = await vlAsk('Make your prediction first?', `<p>${n === 1 ? 'A prediction is' : `${n} predictions are`} still empty. Predictions lock once the graphs open, so answer ${n === 1 ? 'it' : 'them'} now.</p>`, 'Answer now', false, {alt:'Skip'});
  if (r === true){ VL.tab = 'qs'; if (VL.view === 'video') VL.view = 'split'; vlLayout(); return true; } return r !== 'alt'; }

/* ---------- printing: the teacher's handout, and the answers on the lab report ---------- */
function vlqItemsHTML(s, A){
  return s.q.map((q, i) => { const a = A && A[i] || {v:''}, has = String(a.v).trim() !== '', un = q.k === 'num' ? (A ? vlqUnit(q) : q.c === 'own' ? (VLQ_SRC[q.src][1] === 's' ? 's' : VLQ_SRC[q.src][1] === 'acc' ? 'm/s²' : VLQ_SRC[q.src][1] === 'vel' ? 'm/s' : 'm') : q.u) : '';
    const body = q.k === 'choice' ? `<ol class="ch">${q.ch.map((c, j) => `<li${has && String(a.v) === String(j) ? ' class="on"' : ''}>${vlqTxt(c)}</li>`).join('')}</ol>`
      : has ? `<p class="an">${esc(a.v).replace(/\n/g, '<br>')}${q.k === 'num' && un ? ' ' + esc(un) : ''}${a.r === 'ok' ? ' <span class="ck">✓ checked</span>' : ''}</p>` : q.k === 'num' ? `<p class="nl">______________ ${esc(un)}</p>` : '<div class="ln"></div><div class="ln"></div>';
    return `<div class="qi"><b>${i + 1}.</b> ${q.pre ? '<i>Predict:</i> ' : ''}${vlqTxt(q.s).replace(/^Predict:\s*/i, '')}${body}</div>`; }).join(''); }
function vlqSheetHTML(s){ return `<div class="rp"><h1>${esc(s.t)}</h1><div class="who"><span>Name <i></i></span><span>Period <i class="s"></i></span><span>Date <i class="s"></i></span></div>
  <p class="facts">${s.vid === 'sample' ? 'Video lab: use the sample video.' : 'Video lab: film the motion with a meter stick in view, then open the video in the video lab.'} Answer the predictions before you look at the graphs.</p><div class="qs">${vlqItemsHTML(s, null)}</div></div>`; }
const VLQ_PRINT_CSS = `.qs{display:grid;gap:9pt}.qi{break-inside:avoid}.qi .ch{margin:3pt 0 0;padding-left:18pt;list-style:upper-alpha}.qi .ch li{margin:1pt 0}.qi .ch li.on{font-weight:700}.qi .ch li.on::after{content:"  ← picked"}
.an{margin:3pt 0 0 12pt}.nl{margin:8pt 0 0 12pt}.ck{color:#2b8a3e;font-size:9pt}`;

const VLQ_CSS = `
.vlq{display:grid;gap:10px}.vlq-h{margin:6px 0 0;font-size:13.5px;color:var(--muted,#5b6474)}
.vlq-q{border:1px solid var(--line,#dde2ea);border-radius:var(--vlr);padding:10px 12px;display:grid;gap:8px}.vlq-q.ok{border-color:#8ce99a}
.vlq-qh{display:flex;gap:8px;align-items:flex-start;font-weight:550}.vlq-no{flex:none;width:24px;height:24px;border-radius:50%;display:grid;place-items:center;font-size:12px;font-weight:700;background:var(--bg,#eef0f4);color:var(--muted,#5b6474)}
.vlq-numr{flex-wrap:wrap}.vlq-n{width:9em}.vlq-u{width:6.5em}.vlq-tol{width:4em}
.vlq-ch{display:grid;gap:6px}.vlq-c{display:flex;gap:8px;align-items:center;text-align:left;border:1px solid var(--line,#dde2ea);background:var(--panel,#fff);color:inherit;font:inherit;padding:8px 10px;border-radius:10px;cursor:pointer;min-height:40px}
.vlq-c:hover:not(:disabled){background:var(--soft,#eef3ff)}.vlq-c.on{border-color:var(--brand,#1f4fd8);box-shadow:0 0 0 1px var(--brand,#1f4fd8) inset}.vlq-c.ok{border-color:#2b8a3e;box-shadow:0 0 0 1px #2b8a3e inset}.vlq-c.no{border-color:#e03131;box-shadow:0 0 0 1px #e03131 inset}.vlq-c:disabled{cursor:default;opacity:.8}
.vlq-l{flex:none;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;font-size:12px;font-weight:700;background:var(--bg,#eef0f4)}
.vlq-m{margin:0;font-size:13.5px;font-weight:600}.vlq-m-ok{color:#2b8a3e}.vlq-m-no,.vlq-m-sign{color:#c92a2a}.vlq-m-x{color:var(--muted,#5b6474);font-weight:500}.vlq-m .vl-sm{display:block;font-weight:400;margin-top:2px}
.vlq-lk{margin:0}.vlq-picks{display:grid;gap:8px}.vlq-pick{display:grid;justify-items:start;gap:2px;border-radius:12px;padding:10px 14px;white-space:normal;text-align:left}
.vlq-set .vl-trow{margin-top:2px}.vlq-e{gap:8px}.vlq-e .vl-gsl{min-width:84px}.vlq-srcs{display:flex;flex-wrap:wrap;gap:4px;flex:1}.vlq-che{display:grid;gap:6px}.vlq-che .vl-row .vl-inp{flex:1}
.vlq-okb{flex:none;width:30px;height:30px;border-radius:50%;border:1px solid var(--line,#dde2ea);background:var(--panel,#fff);color:var(--muted,#5b6474);font:700 12px inherit;font-family:inherit;cursor:pointer}.vlq-okb.on{background:#2b8a3e;border-color:#2b8a3e;color:#fff}
.vl-tabs button[hidden]{display:none}.vlq-es{display:grid;gap:6px;margin-top:8px;justify-items:center}.vlq-es .vl-b{white-space:normal}
html.dk #vl .vlq-q.ok{border-color:#2b8a3e}html.dk #vl .vlq-m-ok{color:#8ce99a}html.dk #vl .vlq-m-no,html.dk #vl .vlq-m-sign{color:#ffa8a8}`;
