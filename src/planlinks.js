/* ---------- Plan days linked to a bell ringer, a review game or a test ----------
   A day's Lesson structure box gets "+ Link": the teacher picks a bell ringer on a unit, one of their saved games, or a
   test from their library. The links sit on the day as d.links = [{k:'bell'|'game'|'test', id, t}] (id is the unit for a
   bell ringer). They show as chips on the plan, on Home's plan card, in the class timer's Today mode and on sub plans,
   and they print by name. Nothing is made for the teacher: a link only points at something they already have. */
const PL_LINK_K = {bell:'Bell ringer', game:'Game', test:'Test'};
const plLinksOf = d => (d && Array.isArray(d.links) ? d.links : []);
const plTestById = id => S.history.find(h => h.id === id && h.config) || null;
// what a link points at now, or null when the game or test was deleted
function plLinkRec(l){
  if (!l) return null;
  if (l.k === 'bell') return {name:l.id ? `Bell ringer: ${l.id}` : 'Bell ringer'};
  if (l.k === 'game'){ const g = typeof gmById === 'function' ? gmById(l.id) : null; return g ? {name:`Game: ${g.name || 'Untitled game'}`, g} : null; }
  if (l.k === 'test'){ const e = plTestById(l.id); return e ? {name:`Test: ${e.title || 'Untitled test'}`, e} : null; }
  return null;
}
const plLinkName = l => { const r = plLinkRec(l); return r ? r.name : `${PL_LINK_K[l.k] || 'Link'}: ${l.t || 'deleted'}`; };
function plLinkTools(d, s){
  const chips = plLinksOf(d).map((l, i) => { const ok = !!plLinkRec(l);
    return `<button class="pl-chip${ok ? '' : ' gone'}" data-act="pl-link-open" data-d="${s}" data-i="${i}" title="${esc(ok ? plLinkName(l) + ': open it or take it off' : plLinkName(l) + ' was deleted')}"><span>${esc(plLinkName(l))}</span></button>`; }).join('');
  return `<div class="pl-tools">${chips}<button class="btn sm pl-mini" data-act="pl-link" data-d="${s}" aria-label="Link a bell ringer, game or test to ${plUS(s)}">+ Link</button></div>`;
}
function plLinkSet(b, s, list){ const d = b.days[s] || (b.days[s] = {}); if (list.length) d.links = list; else Reflect.deleteProperty(d, 'links'); plDayDrop(b, s); saveSoon(); renderPlan(); }
const plGameUnits = g => [...new Set((g.cats || []).map(c => c.topic).filter(Boolean))];
async function plLinkAdd(s){
  const b = plBook(), d = b.days[s] || {}, have = plLinksOf(d), unit = (typeof homeBankUnit === 'function' && homeBankUnit(plUnitOf(b, s).u)) || '';
  const units = typeof topicList === 'function' ? topicList(S.bank.filter(q => !q.retired)) : [];
  const games = (typeof gmList === 'function' ? gmList() : []).slice().sort((a, x) => (plGameUnits(x).includes(unit) ? 1 : 0) - (plGameUnits(a).includes(unit) ? 1 : 0));
  const tests = S.history.filter(e => e.config);
  const hasL = (k, id) => have.some(l => l.k === k && l.id === id);
  const bellU = (have.find(l => l.k === 'bell') || {}).id || unit;
  const when = iso => { const x = new Date(iso); return isNaN(x) ? '' : x.toLocaleDateString(undefined, {month:'short', day:'numeric', year:'numeric'}); };
  const row = (k, id, title, sub) => `<label class="tog items-start" data-t="${esc(String(title).toLowerCase())}"><input type="checkbox" class="pl-ln-c" data-k="${k}" value="${esc(id)}"${hasL(k, id) ? ' checked' : ''}><span><b>${esc(title)}</b>${sub ? `<div class="help">${esc(sub)}</div>` : ''}</span></label>`;
  const r = await modal({title:`Link to ${PL_DOW[(plDate(s).getDay() + 6) % 7]} ${plUS(s)}`, wide:true,
    body:`<p class="help mt-0">Links show on this day, on Home and in the class timer, so the bell ringer, game or test is one click away in class. They also print by name.</p>
      <fieldset class="grid gap-2 mb-3"><legend class="font-semibold">Bell ringer</legend>
        <label class="tog"><input type="checkbox" id="pl-ln-bell"${have.some(l => l.k === 'bell') ? ' checked' : ''}><span>A bell ringer on</span></label>
        <select class="inp" id="pl-ln-bu" aria-label="Bell ringer unit" style="max-width:22rem">${units.map(u => `<option${u === bellU ? ' selected' : ''}>${esc(u)}</option>`).join('')}</select>
        <span class="help">Fresh numbers each time, from that unit and the ones before it.</span></fieldset>
      <input class="inp mb-2" id="pl-ln-q" placeholder="Search your games and tests" aria-label="Search your games and tests">
      <fieldset class="mb-3"><legend class="font-semibold">Games</legend><div class="pl-pick" id="pl-ln-g">${games.length ? games.map(g => row('game', g.id, g.name || 'Untitled game', plGameUnits(g).join(', '))).join('') : '<p class="help m-0">No saved games yet. Make one in Games.</p>'}</div></fieldset>
      <fieldset><legend class="font-semibold">Tests and quizzes</legend><div class="pl-pick" id="pl-ln-t">${tests.length ? tests.map(e => row('test', e.id, e.title || 'Untitled test', [e.className, e.date && when(e.date)].filter(Boolean).join(' · '))).join('') : '<p class="help m-0">No tests in your library yet.</p>'}</div></fieldset>`,
    actions:[{label:'Cancel', value:null}, {label:'Use these', kind:'primary', run:root => ({
      bell:$('#pl-ln-bell', root).checked ? $('#pl-ln-bu', root).value : null,
      picks:$$('.pl-ln-c', root).filter(x => x.checked).map(x => ({k:x.dataset.k, id:x.value}))})}],
    onOpen:root => { const q = $('#pl-ln-q', root); q.addEventListener('input', () => { const v = q.value.trim().toLowerCase(); $$('.pl-pick > label', root).forEach(l => { l.hidden = !!v && !l.dataset.t.includes(v); }); });
      $('#pl-ln-bu', root).addEventListener('change', () => { $('#pl-ln-bell', root).checked = true; }); }});
  if (!r) return;
  // links already on the day keep their place; a deleted game or test stays until it is taken off
  const keep = have.filter(l => l.k !== 'bell' && (r.picks.some(p => p.k === l.k && p.id === l.id) || !plLinkRec(l)));
  const add = r.picks.filter(p => !have.some(l => l.k === p.k && l.id === p.id)).map(p => ({k:p.k, id:p.id, t:(plLinkRec(p) || {}).name ? plLinkRec(p).name.replace(/^[^:]+:\s*/, '') : ''}));
  plLinkSet(b, s, (r.bell ? [{k:'bell', id:r.bell, t:r.bell}] : []).concat(keep, add));
}
// open what a link points at: a bell ringer dialog, the game (play or edit) or the test in the library
async function plLinkGo(l, how){
  const rec = plLinkRec(l); if (!rec) return false;
  if (l.k === 'bell'){ bellDialog(l.id ? [l.id] : null); return true; }
  if (l.k === 'game'){ if (how === 'play') gpOpen(rec.g); else { S.ui.gameId = l.id; saveSoon(); setWs('games'); } return true; }
  if (l.k === 'test'){ setWs('lib'); ACT['lib-sel']({dataset:{id:l.id}}); return true; }
  return false;
}
async function plLinkOpen(s, i){
  const b = plBook(), l = plLinksOf(b.days[s])[i]; if (!l) return;
  const drop = () => plLinkSet(b, s, plLinksOf(b.days[s]).filter((_, j) => j !== i));
  if (!plLinkRec(l)){ if (await confirmBox(`${plLinkName(l)} was deleted`, 'It is no longer in EZA Physics. Take it off this day?', 'Take it off')) drop(); return; }
  const acts = l.k === 'game' ? [{label:'Edit the game', value:'edit'}, {label:'Play it', kind:'primary', value:'play'}]
    : l.k === 'test' ? [{label:'Open in the library', kind:'primary', value:'open'}] : [{label:'Show a bell ringer', kind:'primary', value:'open'}];
  const r = await modal({title:plLinkName(l), body:`<p class="help mt-0">Linked to ${PL_DOW[(plDate(s).getDay() + 6) % 7]} ${plUS(s)}.</p>`, actions:[{label:'Take it off this day', value:'drop'}].concat(acts)});
  if (r === 'drop') drop(); else if (r) plLinkGo(l, r);
}
// Home's plan card and the class timer: one button per link
function plLinkPills(k, s, d, cls){
  return plLinksOf(d).map((l, i) => plLinkRec(l) ? `<button class="${cls}" data-act="pl-link-go" data-k="${esc(k)}" data-d="${s}" data-i="${i}">${esc(plLinkName(l))}</button>` : '').join('');
}

Object.assign(ACT, {
  'pl-link':b => plLinkAdd(b.dataset.d),
  'pl-link-open':b => plLinkOpen(b.dataset.d, +b.dataset.i),
  'pl-link-go':b => { const k = b.dataset.k || plCourse(), l = plLinksOf(plBook(k).days[b.dataset.d])[+b.dataset.i]; if (!l) return;
    if (typeof CTM !== 'undefined' && CTM && !CTM.mini && $('#ct-root')) ctMinimize();
    plLinkGo(l, 'play'); },
});
