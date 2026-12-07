/* ---------- Make practice: a practice page from a day's unit and topic (rule-based picking, no AI) ----------
   The pool is the bank's practice questions (never test-only ones) in the day's unit, narrowed to its topic and
   the course's level. The teacher sets how many and how hard, can re-pick or uncheck problems, then saves: the page
   joins Your practice pages (a practice set, no certificate) and goes on the day's Homework or Resources. */
const PP_DIFF = [['mix', 'Easy to hard (a mix)'], ['mild', 'Mostly mild'], ['medium', 'Mostly medium'], ['spicy', 'Mostly spicy']];
const ppHeat = q => { const h = typeof heatOf === 'function' ? heatOf(q) : (q.level || ''); return ['mild', 'medium', 'spicy'].includes(h) ? h : 'medium'; };
const ppHeatN = h => ({mild:0, medium:1, spicy:2})[h];
// the bank unit a planner unit names: the same name, else a loose match ("Work and Energy" is Work & Energy)
function ppBankUnit(u){ const t = plTopicUnit(u); return t && S.bank.some(q => (q.topic || 'General') === t) ? t : ''; }
function ppPool(unit, topics, k){
  const LV = typeof levelOf === 'function' && k ? levelOf({courseLevel:k, levelSet:S.config.levelSet}) : null;
  const all = S.bank.filter(q => !q.retired && qPrac(q) && PRACTICE_TYPES.includes(q.type) && (q.topic || 'General') === unit && (!LV || levelHas(q.courseLevels, LV)));
  const tks = (topics || []).map(topicKey).filter(Boolean);
  const onTopic = tks.length ? all.filter(q => qTopics(q).some(t => tks.includes(topicKey(t)))) : all;
  return {all, onTopic};
}
// Pick n problems: favor the chosen difficulty, never repeat, and order them easy to hard
function ppPick(pool, n, diff, seed){
  let r = seed || 1; const rnd = () => { r = (r * 1103515245 + 12345) % 2147483648; return r / 2147483648; };
  const sh = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const by = {mild:sh(pool.filter(q => ppHeat(q) === 'mild')), medium:sh(pool.filter(q => ppHeat(q) === 'medium')), spicy:sh(pool.filter(q => ppHeat(q) === 'spicy'))};
  // a mix takes 1 mild : 2 medium : 1 spicy; "mostly X" takes 3 of X for each 1 of the others
  const w = diff === 'mix' ? {mild:1, medium:2, spicy:1} : Object.assign({mild:0.5, medium:0.5, spicy:0.5}, {[diff]:3});
  const out = [], take = {mild:0, medium:0, spicy:0};
  while (out.length < n){
    const lv = ['mild', 'medium', 'spicy'].filter(l => by[l].length).sort((a, b) => take[a] / w[a] - take[b] / w[b] || w[b] - w[a] || ppHeatN(a) - ppHeatN(b))[0];
    if (!lv) break; out.push(by[lv].shift()); take[lv]++;
  }
  return out.sort((a, b) => ppHeatN(ppHeat(a)) - ppHeatN(ppHeat(b)));
}
async function plPracMake(s, f){
  const k = plCourse(), b = plBook(k), d = b.days[s] || {}, u0 = plUnitOf(b, s).u, t0 = plTopicList(d.topic);
  const units = [...new Set(S.bank.filter(q => !q.retired && qPrac(q) && PRACTICE_TYPES.includes(q.type)).map(q => q.topic || 'General'))].sort((a, c) => (UNIT_ORDER.indexOf(a) + 1 || 999) - (UNIT_ORDER.indexOf(c) + 1 || 999) || a.localeCompare(c));
  let unit = ppBankUnit(u0) || '', seed = Date.now() % 100000 + 1, picked = [];
  const st = {n:8, diff:'mix', topics:t0, to:f === 'res' ? 'res' : 'hw'};
  const topicOpts = un => plTopicsKnown(k, un);
  const body = `<div class="grid gap-3">
    <p class="help m-0">EZA Physics picks practice problems from your question bank: the day’s unit and topics, for this course’s level. Test-only questions are never used. Change anything, then make the page. It joins <b>Your practice pages</b> and goes on this day.</p>
    <div class="grid gap-2" style="grid-template-columns:repeat(auto-fit,minmax(170px,1fr))">
      ${F('Unit', `<select class="inp" id="pm-u"><option value="">Pick a unit</option>${units.map(x => `<option${x === unit ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select>`)}
      ${F('Problems', `<input class="inp" type="number" id="pm-n" min="1" max="40" value="${st.n}">`)}
      ${F('Difficulty', `<select class="inp" id="pm-d">${PP_DIFF.map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join('')}</select>`)}
      ${F('Put it in', `<select class="inp" id="pm-to"><option value="hw"${st.to === 'hw' ? ' selected' : ''}>Homework</option><option value="res"${st.to === 'res' ? ' selected' : ''}>Resources</option></select>`)}
    </div>
    <div class="fld"><span class="fld-l">Topics <span class="help">(none checked: the whole unit)</span></span><div class="flex flex-wrap gap-x-4 gap-y-1" id="pm-t"></div></div>
    ${F('Title', `<input class="inp" id="pm-title">`)}
    <div class="flex items-center gap-2"><b>Problems</b><span class="help" id="pm-sum" role="status"></span><button type="button" class="btn sm ml-auto" id="pm-re">Pick others</button></div>
    <div class="pm-list" id="pm-list"></div>
  </div>`;
  const draw = root => {
    unit = $('#pm-u', root).value; st.topics = $$('.pm-tc', root).filter(c => c.checked).map(c => c.value); st.n = Math.max(1, Math.min(40, +$('#pm-n', root).value || 8)); st.diff = $('#pm-d', root).value;
    const P = unit ? ppPool(unit, st.topics, k) : {all:[], onTopic:[]}, pool = st.topics.length ? P.onTopic : P.all;
    picked = ppPick(pool, st.n, st.diff, seed);
    const tt = $('#pm-title', root); if (!tt.dataset.own) tt.value = 'Practice: ' + (st.topics.length ? (st.topics.length > 2 ? st.topics.slice(0, 2).join(', ') + ' and more' : st.topics.join(' and ')) : unit || 'Physics');
    $('#pm-sum', root).textContent = !unit ? 'Pick a unit.' : !pool.length ? (st.topics.length ? `No practice questions have ${st.topics.length > 1 ? 'these topics' : `the topic “${st.topics[0]}”`} for this course yet. Uncheck topics for the whole unit, or check others.` : 'No practice questions in this unit for this course yet.')
      : `${picked.length} of ${pool.length} that fit${picked.length < st.n ? ' (that’s all of them)' : ''}. Uncheck any you don’t want.`;
    $('#pm-list', root).innerHTML = picked.map(q => `<label class="tog items-start"><input type="checkbox" class="pm-c" value="${esc(q.id)}" checked><span><b>${esc(q.title || 'Problem')}</b> <span class="help">${esc(ppHeat(q))}${qTopics(q).length ? ' · ' + esc(qTopics(q).join(', ')) : ''}</span></span></label>`).join('');
  };
  const fillTopics = (root, want) => { const ts = topicOpts($('#pm-u', root).value), wk = (want || []).map(topicKey);
    $('#pm-t', root).innerHTML = ts.length ? ts.map(x => `<label class="tog"><input type="checkbox" class="pm-tc" value="${esc(x)}"${wk.includes(topicKey(x)) ? ' checked' : ''}><span>${esc(x)}</span></label>`).join('') : '<span class="help">This unit has no topics yet.</span>'; };
  const r = await modal({title:`Make practice, ${PL_DOW[(plDate(s).getDay() + 6) % 7]} ${plUS(s)}`, wide:true, body,
    onOpen:root => { fillTopics(root, st.topics); draw(root);
      $('#pm-u', root).addEventListener('change', () => { fillTopics(root, []); draw(root); });
      $('#pm-t', root).addEventListener('change', () => draw(root));
      ['#pm-n', '#pm-d'].forEach(id => $(id, root).addEventListener('change', () => draw(root)));
      $('#pm-title', root).addEventListener('input', e => { e.target.dataset.own = '1'; });
      $('#pm-re', root).addEventListener('click', () => { seed = seed * 7 % 99991 + 3; draw(root); }); },
    actions:[{label:'Cancel', value:null}, {label:'Make practice page', kind:'primary', run:root => {
      const ids = $$('.pm-c', root).filter(c => c.checked).map(c => c.value);
      if (!ids.length){ toast('Pick at least one problem', 'error'); return false; }
      return {ids, title:$('#pm-title', root).value.trim() || 'Practice', to:$('#pm-to', root).value}; }}]});
  if (!r) return;
  const qs = r.ids.map(id => S.bank.find(q => q.id === id)).filter(Boolean), now = new Date().toISOString();
  const LV = levelOf({courseLevel:k, levelSet:S.config.levelSet}), level = LV ? k : '';
  const opts = {attempts:3, hints:'button', hintCost:true, example:true, exampleAfter:2, reveal:'auto', revealAfter:3, order:'seq', skips:-1, skip:true, aiGuard:'decoy', redo:false, eqStep:true, eqs:true, v:2};
  const o = {id:hashStr(r.title + '|' + qs.map(q => q.id).join(',') + '|set'), title:r.title, mode:'set', level, opts};
  const rec = {sid:uid(), title:r.title, made:now, updated:now, ids:qs.map(q => q.id), kinds:[...new Set(qs.map(q => q.type))], opts, mode:'set', level, group:true, rt:false, flag:true, live:false};
  S.meta.practiceSets = [rec].concat(S.meta.practiceSets || []).slice(0, 40);
  toast('Making the practice page…');
  let link = '';
  try { const L = await pracLinkFor(qs, o); link = L.link || ''; } catch { link = ''; }
  rec.link = link && link.length <= 6000 ? link : '';
  const list = plPracOf(b.days[s], r.to);
  plPracSet(b, s, r.to, list.concat([{sid:rec.sid, t:rec.title}]));
  toast(rec.link ? `“${rec.title}” is on ${r.to === 'hw' ? 'Homework' : 'Resources'}. Click it to copy the link.` : `“${rec.title}” is on ${r.to === 'hw' ? 'Homework' : 'Resources'}. Set your site address in Settings to get its link.`, 'success');
}
Object.assign(ACT, {'pl-prac-make':b => plPracMake(b.dataset.d, b.dataset.f)});
