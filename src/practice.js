/* ---------- Student practice page: self-checking, new versions, worked example, mastery ---------- */
// practiceRun only uses the core engine (instantiate, questionHTML, scoreItem…), so the same code runs
// inside PhysGen (opened from a #practice= link) and in a standalone downloaded file.
function practiceRun(data, root){
  const $ = (s, r = root) => r.querySelector(s), $$ = (s, r = root) => [...r.querySelectorAll(s)];
  const KEY = 'physgen-practice-' + data.id, need = Math.max(1, +data.mastery || 2);
  const items = (data.items || []).map(normalizeQuestion);
  const topics = [...new Set(items.map(q => q.topic || 'General'))];
  let st; try { st = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { st = {}; }
  st.topics = st.topics || {}; topics.forEach(t => { st.topics[t] = st.topics[t] || {streak:0, done:false, right:0, tried:0}; });
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch {} };
  const cfg = {courseLevel:data.level || '', boxes:[], vis:{}, layout:{}, preview:Object.assign({font:'Crimson Pro', accent:'cobalt'}, data.preview || {}, {scale:100, contrast:false})};
  const seed = () => (Math.random() * 4294967296) >>> 0;
  let cur = null, pick = st.pick || '', lastId = '';
  const strip = s => String(s).replace(/ \(±[^)]*\)/g, '');
  const mk = (q, sd) => { const it = instantiate(q, mulberry32(sd), cfg); it.num = ''; it.boxes = []; it.fillPage = false; return it; };
  function next(sameQ){
    let q = sameQ && cur ? cur.q : null;
    if (!q){
      const open = topics.filter(t => !st.topics[t].done), from = pick ? [pick] : (open.length ? open : topics);
      let pool = items.filter(x => from.includes(x.topic || 'General')); if (pool.length > 1) pool = pool.filter(x => x.id !== lastId);
      q = pool[Math.floor(Math.random() * pool.length)];
    }
    if (!q) return;
    lastId = q.id; cur = {q, inst:mk(q, seed()), tries:0, missed:false, solved:false, shown:false, example:null, feedback:''};
    render(); const f = $('.pr-in'); if (f) f.focus();
  }
  function inputsHTML(it){
    if (it.type === 'numerical') return it.parts.map((p, i) => `<label class="pr-row"><span class="pr-lbl">${it.parts.length > 1 ? esc(p.label) + ')' : 'Answer'}</span><input class="pr-in" inputmode="decimal" autocomplete="off" data-i="${i}" aria-label="Answer${it.parts.length > 1 ? ' for part ' + esc(p.label) : ''}"><span class="pr-unit">${esc(p.units)}</span><span class="pr-mark" data-m="${i}"></span></label>`).join('');
    if (it.type === 'multiple-choice' || it.type === 'multi-select') return `<div class="pr-opts" role="group" aria-label="Choices">${it.options.map(o => `<label class="pr-opt"><input type="${it.type === 'multi-select' ? 'checkbox' : 'radio'}" name="pr-o" value="${o.letter}"><b>${o.letter}</b></label>`).join('')}</div>`;
    if (it.type === 'true-false') return `<div class="pr-opts" role="group" aria-label="True or false"><label class="pr-opt"><input type="radio" name="pr-o" value="T"><b>True</b></label><label class="pr-opt"><input type="radio" name="pr-o" value="F"><b>False</b></label></div>`;
    if (it.type === 'fill-blank') return it.blanks.map((b, i) => `<label class="pr-row"><span class="pr-lbl">(${i + 1})</span><input class="pr-in" autocomplete="off" data-i="${i}" aria-label="Blank ${i + 1}"><span></span><span class="pr-mark" data-m="${i}"></span></label>`).join('');
    return '';
  }
  function worked(it){
    let h = `<div class="pr-final"><b>Answer:</b> ${strip(keyAnswer(it))}</div>`;
    if (it.type === 'numerical'){
      if (it.vars.length) h += `<div class="pr-sub">Given</div><div>${it.vars.filter(v => v.word === undefined).map(v => `<i>${esc(v.name)}</i> = ${fmtNum(v.value, v.d)}${v.unit ? ' ' + esc(v.unit) : ''}`).join(', ')}</div>`;
      h += `<div class="pr-sub">Steps</div>` + it.parts.map(p => `<div><b>${esc(p.label)})</b> <span class="mono">${esc(p.raw.expr)}</span> = ${esc(p.subst)} = <b>${p.display}${p.units ? ' ' + esc(p.units) : ''}</b></div>`).join('');
    }
    if (it.type === 'multiple-choice' || it.type === 'multi-select'){ const w = it.options.filter(o => o.correct && o.why).map(o => esc(o.why)); if (w.length) h += `<div class="pr-sub">Why</div><div>${w.join(' ')}</div>`; }
    if (it.explanation) h += `<div class="pr-sub">Explanation</div><div>${it.explanation}</div>`;
    return h;
  }
  function header(){
    const done = topics.filter(t => st.topics[t].done).length;
    return `<header class="pr-head"><div><h1>${esc(data.title || 'Practice')}</h1><div class="pr-prog" role="progressbar" aria-valuemin="0" aria-valuemax="${topics.length}" aria-valuenow="${done}" aria-label="Topics mastered"><span style="width:${Math.round(done / (topics.length || 1) * 100)}%"></span></div><div class="pr-sm">${done} of ${topics.length} topic${topics.length === 1 ? '' : 's'} mastered · get ${need} right in a row to master a topic</div></div>
      <div class="pr-chips" role="group" aria-label="Topic"><button class="pr-chip" data-pick=""${!pick ? ' aria-pressed="true"' : ' aria-pressed="false"'}>Mix</button>${topics.map(t => { const T = st.topics[t]; return `<button class="pr-chip${T.done ? ' done' : ''}" data-pick="${esc(t)}" aria-pressed="${pick === t}">${T.done ? '✓ ' : ''}${esc(t)}${!T.done && T.streak ? ` <span class="pr-sm">${T.streak}/${need}</span>` : ''}</button>`; }).join('')}</div></header>`;
  }
  function render(){
    if (!cur){ root.innerHTML = header() + `<main class="pr-card"><p>${items.length} practice problem${items.length === 1 ? '' : 's'}. Every time you start one you get new numbers.</p><button class="pr-btn pr-go" data-a="next">Start practicing</button></main>`; return; }
    const it = cur.inst;
    root.innerHTML = header() + `<main class="pr-card"><div class="pr-topic">${esc(cur.q.topic || 'General')}</div>${paperOpen(cfg, 'pr-paper', null)}${questionHTML(it, cfg, cur.shown ? 'key' : 'exam')}</div>
      ${cur.shown ? '' : `<form class="pr-form" autocomplete="off">${inputsHTML(it)}<div class="pr-acts"><button class="pr-btn pr-go" type="submit">Check</button></div></form>`}
      <div class="pr-fb" role="status" aria-live="polite">${cur.feedback}</div>
      ${cur.shown ? `<div class="pr-ex"><div class="pr-sub">Solution</div>${worked(it)}</div>` : ''}
      ${cur.example ? `<div class="pr-ex"><div class="pr-sub">Worked example: the same problem with different numbers</div>${paperOpen(cfg, 'pr-paper pr-mini', null)}${questionHTML(cur.example, cfg, 'exam')}</div>${worked(cur.example)}<p class="pr-sm">Now try yours the same way.</p></div>` : ''}
      <div class="pr-acts">${!cur.solved && cur.tries >= 2 && !cur.example && !cur.shown ? '<button class="pr-btn" data-a="example">Show a worked example</button>' : ''}${!cur.solved && cur.tries >= 3 && !cur.shown ? '<button class="pr-btn" data-a="show">Show the answer</button>' : ''}<button class="pr-btn" data-a="same" title="Same problem, new numbers">↻ New numbers</button><button class="pr-btn${cur.solved || cur.shown ? ' pr-go' : ''}" data-a="next">Next problem →</button></div></main>
      <footer class="pr-foot pr-sm">Made with PhysGen · your progress is saved on this device <button class="pr-link" data-a="reset">Start over</button></footer>`;
  }
  function check(){
    const it = cur.inst, f = $('.pr-form'); if (!f) return;
    let resp = '';
    if (it.type === 'numerical' || it.type === 'fill-blank') resp = $$('.pr-in', f).map(x => x.value.trim()).join(';');
    else resp = $$('input[name=pr-o]:checked', f).map(x => x.value).join('');
    if (!resp.replace(/;/g, '').trim()){ cur.feedback = '<span class="pr-warn">Enter an answer first.</span>'; $('.pr-fb').innerHTML = cur.feedback; return; }
    const r = scoreItem(it, resp), T = st.topics[cur.q.topic || 'General'];
    cur.tries++; T.tried++;
    const tips = [];
    if (it.type === 'numerical') $$('.pr-in', f).forEach((x, i) => { const v = parseNum(x.value), ok = withinTol(it.parts[i], v); const mk = $(`[data-m="${i}"]`, f); if (mk) mk.textContent = x.value.trim() ? (ok ? '✓' : '✗') : ''; x.classList.toggle('ok', ok); x.classList.toggle('bad', !ok && !!x.value.trim());
      if (!ok && isFinite(v)){ const m = mistakeMatch(it, i, v); if (m && m.label) tips.push(`${it.parts.length > 1 ? `Part ${esc(it.parts[i].label)}: ` : ''}${esc(m.label)}`); else if (it.parts[i].units && isFinite(it.parts[i].value) && it.parts[i].value !== 0){ const ratio = v / it.parts[i].value; if ([1e3, 1e-3, 100, 0.01, 1e6, 1e-6].some(k => Math.abs(ratio / k - 1) < 0.02)) tips.push(`${it.parts.length > 1 ? `Part ${esc(it.parts[i].label)}: ` : ''}Check your units: you’re off by a power of ten.`); else if (Math.abs(ratio + 1) < 0.02) tips.push(`${it.parts.length > 1 ? `Part ${esc(it.parts[i].label)}: ` : ''}Check the sign.`); } } });
    if (it.type === 'fill-blank') $$('.pr-in', f).forEach((x, i) => { const ok = normWord(x.value) === normWord(it.blanks[i]); const mk = $(`[data-m="${i}"]`, f); if (mk) mk.textContent = ok ? '✓' : '✗'; });
    if (r.state === 'right'){
      cur.solved = true; T.right++;
      if (!cur.missed && !cur.example){ T.streak++; if (T.streak >= need && !T.done){ T.done = true; cur.feedback = `<span class="pr-ok">✓ Correct! You mastered ${esc(cur.q.topic || 'this topic')}.</span>`; } else cur.feedback = `<span class="pr-ok">✓ Correct!</span> ${T.done ? '' : `${T.streak} of ${need} in a row.`}`; }
      else { T.streak = Math.max(0, T.streak); cur.feedback = `<span class="pr-ok">✓ Correct!</span> Get the next one right on the first try to build your streak.`; }
      $$('input', f).forEach(x => { x.disabled = true; }); const sb = $('button[type=submit]', f); if (sb) sb.remove();
    } else {
      cur.missed = true; T.streak = 0;
      cur.feedback = `<span class="pr-bad">${r.state === 'partial' ? 'Partly right.' : 'Not yet.'}</span> ${tips.length ? tips.join(' ') : cur.tries >= 2 ? 'Look at the worked example, then try again.' : 'Check your work and try again.'}`;
    }
    save(); const keep = $$('.pr-in', f).map(x => x.value), sel = $$('input[name=pr-o]', f).map(x => x.checked), marks = $$('.pr-mark', f).map(x => x.textContent), cls = $$('.pr-in', f).map(x => x.className);
    render();
    const f2 = $('.pr-form'); if (f2){ $$('.pr-in', f2).forEach((x, i) => { x.value = keep[i] ?? ''; x.className = cls[i] || x.className; if (cur.solved) x.disabled = true; }); $$('input[name=pr-o]', f2).forEach((x, i) => { x.checked = !!sel[i]; if (cur.solved) x.disabled = true; }); $$('.pr-mark', f2).forEach((x, i) => { x.textContent = marks[i] || ''; }); if (cur.solved){ const sb = $('button[type=submit]', f2); if (sb) sb.remove(); } }
    const nb = cur.solved ? $('[data-a=next]') : ($('.pr-in.bad') || $('.pr-in') || $('input[name=pr-o]')); if (nb) nb.focus();
  }
  root.addEventListener('submit', e => { e.preventDefault(); check(); });
  root.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.pick != null){ pick = b.dataset.pick; st.pick = pick; save(); next(false); return; }
    const a = b.dataset.a;
    if (a === 'next') next(false);
    else if (a === 'same') next(true);
    else if (a === 'example'){ cur.example = mk(cur.q, seed()); render(); }
    else if (a === 'show'){ cur.shown = true; cur.feedback = 'Here’s the solution. Try a new one with ↻ New numbers.'; st.topics[cur.q.topic || 'General'].streak = 0; save(); render(); }
    else if (a === 'reset'){ if (!confirm('Start over? Your mastered topics will be cleared on this device.')) return; topics.forEach(t => { st.topics[t] = {streak:0, done:false, right:0, tried:0}; }); save(); cur = null; render(); }
  });
  root._cur = () => cur;
  render();
}
const PRACTICE_CSS = `body.pr-body{margin:0;background:#f4f6fb;font-family:Inter,system-ui,sans-serif;color:#14161b}
#pr-root{max-width:860px;margin:0 auto;padding:16px}
.pr-head{display:grid;gap:12px;margin-bottom:14px}.pr-head h1{font-size:22px;margin:0 0 6px}
.pr-prog{height:10px;background:#e3e8f2;border-radius:99px;overflow:hidden;max-width:420px}.pr-prog span{display:block;height:100%;background:#2f9e5b}
.pr-sm{font-size:13px;color:#5b6475}
.pr-chips{display:flex;flex-wrap:wrap;gap:6px}
.pr-chip{border:1px solid #cdd5e3;background:#fff;border-radius:99px;padding:6px 12px;font:500 14px Inter,system-ui,sans-serif;cursor:pointer;color:#14161b}
.pr-chip[aria-pressed=true]{background:#1f4fd8;border-color:#1f4fd8;color:#fff}.pr-chip[aria-pressed=true] .pr-sm{color:#dbe5ff}
.pr-chip.done{border-color:#2f9e5b;color:#1c6b3a}.pr-chip.done[aria-pressed=true]{background:#2f9e5b;color:#fff}
.pr-card{background:#fff;border:1px solid #dfe5ef;border-radius:16px;padding:18px;display:grid;gap:14px;box-shadow:0 1px 3px rgba(0,0,0,.06)}
.pr-topic{font:600 13px Inter,system-ui,sans-serif;color:#5b6475;text-transform:uppercase;letter-spacing:.05em}
.paper.pr-paper{width:auto;min-height:0;margin:0;padding:0;box-shadow:none;font-size:18px}
.paper.pr-paper .q-num,.paper.pr-paper .q-pts,.paper.pr-paper .salines,.paper.pr-paper .explain,.pr-card .paper .ansline,.pr-card .paper .pu,.pr-card .paper .tf{display:none}.paper.pr-paper .q{margin:0}
.paper.pr-mini{font-size:15px}
.pr-form{display:grid;gap:8px}
.pr-row{display:grid;grid-template-columns:5.5em minmax(0,220px) auto 1.5em;gap:8px;align-items:center;font-size:16px}
.pr-lbl{font-weight:600}.pr-unit{color:#5b6475}
.pr-in{font:16px Inter,system-ui,sans-serif;padding:9px 10px;border:1.5px solid #cdd5e3;border-radius:10px;min-width:0}
.pr-in:focus{outline:3px solid #b9cbff;border-color:#1f4fd8}.pr-in.ok{border-color:#2f9e5b;background:#eefaf2}.pr-in.bad{border-color:#d4462d;background:#fff1ee}
.pr-mark{font-weight:700}
.pr-opts{display:flex;flex-wrap:wrap;gap:8px}.pr-opt{display:flex;gap:8px;align-items:center;border:1.5px solid #cdd5e3;border-radius:10px;padding:8px 14px;font-size:16px;cursor:pointer}
.pr-opt input{width:18px;height:18px}
.pr-acts{display:flex;flex-wrap:wrap;gap:8px}
.pr-btn{font:600 15px Inter,system-ui,sans-serif;padding:10px 16px;border-radius:10px;border:1px solid #cdd5e3;background:#fff;color:#14161b;cursor:pointer}
.pr-btn:hover{background:#f3f6fc}.pr-go{background:#1f4fd8;border-color:#1f4fd8;color:#fff}.pr-go:hover{background:#1a43b8}
.pr-btn:focus-visible,.pr-chip:focus-visible{outline:3px solid #b9cbff;outline-offset:2px}
.pr-fb{font-size:16px;min-height:1.2em}.pr-ok{color:#1c6b3a;font-weight:700}.pr-bad{color:#b4232c;font-weight:700}.pr-warn{color:#8a5200}
.pr-ex{border:1.5px solid #2f9e5b;border-radius:12px;padding:12px 14px;display:grid;gap:6px;font-size:15px;background:#fbfffc}
.pr-sub{font:700 12px Inter,system-ui,sans-serif;text-transform:uppercase;letter-spacing:.05em;color:#5b6475;margin-top:4px}
.pr-final{font-size:17px}
.pr-foot{margin:14px 0;text-align:center}.pr-link{background:none;border:0;color:#1f4fd8;text-decoration:underline;cursor:pointer;font:inherit}
@media (max-width:560px){.pr-row{grid-template-columns:3.5em minmax(0,1fr) auto 1.2em}.paper.pr-paper{font-size:16px}}`;

/* Teacher side: build the practice set, share it as a link or a file */
const PRACTICE_TYPES = ['numerical', 'multiple-choice', 'multi-select', 'true-false', 'fill-blank'];
function practiceData(qs, o){
  const items = qs.filter(q => PRACTICE_TYPES.includes(q.type)).map(q => { const c = clone(q); delete c.rubric; delete c.boxes; if (o.forLink && c.image && /^data:/.test(c.image.src || '') && c.image.src.length > 40000){ c.image = {mode:'none', src:''}; } return c; });
  return {v:1, id:o.id, title:o.title, mastery:o.mastery, level:o.level || '', preview:{font:(S.config.preview || {}).font, accent:(S.config.preview || {}).accent}, items};
}
async function packPractice(obj){
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  const cs = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  const buf = new Uint8Array(await new Response(cs).arrayBuffer());
  let bin = ''; for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
async function unpackPractice(s){
  const b = atob(s.replace(/-/g, '+').replace(/_/g, '/')), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  const ds = new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return JSON.parse(await new Response(ds).text());
}
function practiceFileHTML(data){
  const all = [...document.scripts].map(s => s.textContent).find(t => t.includes('/*CORE-START*/')) || '';
  const core = all.slice(all.indexOf('/*CORE-START*/'), all.indexOf('/*CORE-END*/') + 12);
  const fonts = [...document.querySelectorAll('link[href*="fonts.googleapis"]')].map(l => l.outerHTML).join('');
  const css = [...document.querySelectorAll('style')].filter(s => s.id !== 'page-style').map(s => s.textContent).join('\n');
  const safe = t => t.replace(/<\/script/gi, '<\\/script');
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(data.title)}</title>${fonts}<style>${css}\n${PRACTICE_CSS}</style></head><body class="pr-body"><div id="pr-root"></div><script>${safe(core)}\n${safe(practiceRun.toString())}\npracticeRun(${safe(JSON.stringify(data))}, document.getElementById('pr-root'));<\/script></body></html>`;
}
function siteURL(){
  const h = location.href.split('#')[0];
  if (/^https?:/.test(h) && !/claude\.(ai|site)|claudeusercontent|anthropic/.test(location.hostname)) return h;
  return S.meta.siteUrl || 'https://nick4marino-pixel.github.io/physgen/';
}
async function practiceDialog(){
  if (S.dirty) regen();
  const onDoc = [...new Set((S.gen[0] ? S.gen[0].sections.flatMap(s => s.items.map(it => it.id)) : []))].map(id => S.bank.find(q => q.id === id)).filter(Boolean);
  const topicsAll = [...new Set(S.bank.filter(q => !q.retired && PRACTICE_TYPES.includes(q.type)).map(q => q.topic || 'General'))].sort();
  const F2 = (l, x) => `<label class="fld"><span class="fld-l">${l}</span>${x}</label>`;
  const r = await modal({title:'Student practice page', wide:true, body:`<div class="grid gap-3">
    <p class="m-0">Students open it on any device, with no login. Each problem gets new numbers, answers are checked right away, a worked example appears after two misses, and a topic is mastered after enough right in a row. Progress stays on the student’s device.</p>
    ${F2('Title', `<input class="inp" id="pp-title" value="${esc('Practice: ' + (S.config.title || 'Physics'))}">`)}
    <fieldset class="fld"><legend class="fld-l">Questions</legend><div class="grid gap-2">
      <label class="tog"><input type="radio" name="pp-src" value="doc"${onDoc.length ? ' checked' : ' disabled'}><span>The questions on “${esc(S.config.title || 'this test')}” (${onDoc.filter(q => PRACTICE_TYPES.includes(q.type)).length})</span></label>
      <label class="tog"><input type="radio" name="pp-src" value="units"${onDoc.length ? '' : ' checked'}><span>Every question in these units:</span></label>
      <div class="flex flex-wrap gap-x-4 gap-y-1 pl-6">${topicsAll.map(t => `<label class="tog"><input type="checkbox" class="pp-t" value="${esc(t)}"><span>${esc(t)} <span class="help">(${S.bank.filter(q => !q.retired && (q.topic || 'General') === t && PRACTICE_TYPES.includes(q.type)).length})</span></span></label>`).join('')}</div></div></fieldset>
    <div class="grid sm:grid-cols-2 gap-3">${F2('Mastered after', `<select class="inp" id="pp-m"><option value="2">2 right in a row</option><option value="3">3 right in a row</option><option value="1">1 right</option></select>`)}${F2('Class level (hints and parts)', `<select class="inp" id="pp-l"><option value="">Standard</option>${COURSE_LEVELS.map(([k]) => `<option value="${k}"${S.config.courseLevel === k ? ' selected' : ''}>${esc((levelOf({courseLevel:k, levelSet:S.config.levelSet}) || {}).name)}</option>`).join('')}</select>`)}</div>
    <p class="help m-0">Calculation, multiple-choice, true/false and fill-in questions are included. Matching, ranking, labeling and short answer stay on paper.</p></div>`,
    actions:[{label:'Cancel', value:null}, {label:'Make practice page', kind:'primary', run:root => { const src = ($('[name=pp-src]:checked', root) || {}).value; const ts = $$('.pp-t', root).filter(c => c.checked).map(c => c.value);
      if (src === 'units' && !ts.length){ toast('Pick at least one unit', 'error'); return false; }
      return {src, ts, title:$('#pp-title', root).value.trim() || 'Practice', mastery:+$('#pp-m', root).value, level:$('#pp-l', root).value}; }}]});
  if (!r) return;
  const qs = r.src === 'doc' ? onDoc : S.bank.filter(q => !q.retired && r.ts.includes(q.topic || 'General'));
  const o = {id:hashStr(r.title + '|' + qs.map(q => q.id).join(',')), title:r.title, mastery:r.mastery, level:r.level};
  const dataFile = practiceData(qs, o), dataLink = practiceData(qs, Object.assign({forLink:true}, o));
  if (!dataFile.items.length){ toast('None of those questions can be practiced online', 'error'); return; }
  const code = await packPractice(dataLink), base = siteURL(), link = base ? `${base}#practice=${code}` : '';
  const fname = r.title.replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').toLowerCase().slice(0, 50) + '.html';
  await modal({title:'Your practice page is ready', wide:true, body:`<div class="grid gap-3">
    <p class="m-0"><b>${dataFile.items.length} questions</b> in ${new Set(dataFile.items.map(q => q.topic)).size} topic${new Set(dataFile.items.map(q => q.topic)).size === 1 ? '' : 's'}. Share it either way:</p>
    <div class="boxrow"><b>1. A link</b><span class="help">Post it in Google Classroom as Material, or send it by email. It opens PhysGen in practice mode, and students never see your bank or grades.${link ? '' : ' It needs your site’s web address (for example your GitHub Pages address), because this preview can’t be shared.'}</span>
      ${link ? `<textarea class="inp mono" id="pp-link" readonly rows="3" style="font-size:12px">${esc(link)}</textarea><div class="flex gap-2"><button class="btn primary sm" data-mi-v="copy">Copy link</button><button class="btn sm" data-mi-v="gc">Share to Google Classroom</button><button class="btn sm" data-mi-v="try">Try it</button></div>${link.length > 8000 ? '<span class="help">This link is long. If your LMS cuts it off, share the file instead.</span>' : ''}` : `<div class="flex gap-2"><input class="inp" id="pp-site" placeholder="https://yourname.github.io/physgen/"><button class="btn sm" data-mi-v="site">Save address</button></div>`}</div>
    <div class="boxrow"><b>2. A file</b><span class="help">One HTML file that works offline. Upload it to Google Drive or your LMS as an attachment students download and open in a browser.${framed ? ' Downloads are blocked in this preview; use the site itself to download.' : ''}</span><div><button class="btn sm" data-mi-v="file">Download ${esc(fname)}</button></div></div></div>`,
    onOpen:root => { $$('[data-mi-v]', root).forEach(b => b.onclick = async () => { const v = b.dataset.miV;
      if (v === 'copy') toast(await copyText(link) ? 'Link copied' : 'Copy failed. Select the link and copy it.', 'success');
      if (v === 'try') window.open(link, '_blank');
      if (v === 'gc'){ if (link.length > 6000){ await copyText(link); toast('Link copied. It’s long, so paste it into a Classroom post: Classwork → Create → Material → Link.', 'success'); } else window.open('https://classroom.google.com/share?url=' + encodeURIComponent(link), '_blank', 'noopener'); }
      if (v === 'file'){ if (!download(fname, practiceFileHTML(dataFile), 'text/html')) toast('Download blocked here', 'error'); }
      if (v === 'site'){ const u = $('#pp-site', root).value.trim(); if (!/^https?:\/\//.test(u)){ toast('Enter a web address that starts with https://', 'error'); return; } S.meta.siteUrl = u.split('#')[0]; saveSoon(); toast('Saved. Make the practice page again to get the link.', 'success'); } }); },
    actions:[{label:'Done', kind:'primary', value:true}]});
}
ACT['practice'] = () => practiceDialog();
// Opened from a #practice= link: show only the practice page
const PRACTICE_LINK = /^#practice=/.test(location.hash);
if (PRACTICE_LINK){
  const _init = init;
  init = function(){
    document.body.classList.add('pr-body'); [...document.body.children].forEach(el => { if (el.tagName !== 'SCRIPT') el.hidden = true; });
    const st = document.createElement('style'); st.textContent = PRACTICE_CSS; document.head.appendChild(st);
    const rootEl = document.createElement('div'); rootEl.id = 'pr-root'; document.body.appendChild(rootEl);
    unpackPractice(location.hash.slice(10)).then(d => { document.title = d.title || 'Practice'; practiceRun(d, rootEl); })
      .catch(() => { rootEl.innerHTML = '<main class="pr-card"><b>This practice link is incomplete.</b><p>Ask your teacher for the link again. If it came through email, the link may have been cut off.</p></main>'; });
    void _init;
  };
}
