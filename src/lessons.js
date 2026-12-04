/* Lessons inside a unit. A unit (a question's topic) is a few weeks; a lesson is one or two days of it.
   The built-in questions get their lesson from the map below by question id, looked up when it is needed, so a bank
   made before lessons existed has them too. A teacher's own choice (q.lesson, set in the question editor) always wins,
   and an empty q.lesson means "no lesson". Questions that use two lessons get the later one. */
function unitLessons(){
  return {
    'Kinematics':['Position and displacement', 'Speed and velocity', 'Acceleration', 'Motion graphs', 'Free fall'],
    'Forces & Dynamics':['Newton’s first law', 'Newton’s second law', 'Newton’s third law', 'Weight and normal force', 'Friction', 'Inclined planes'],
    'Work & Energy':['Work', 'Kinetic energy and the work-energy theorem', 'Potential energy', 'Conservation of energy', 'Power and efficiency'],
    'Momentum':['Momentum and impulse', 'Conservation of momentum', 'Collisions'],
  };
}
function lessonIdLists(){
  return {
    'Work':['tb-energy-1', 'tb-energy-6', 'tb-energy-8', 'tb-energy-15', 'tb-energy-23', 'wk-7-1a', 'wk-7-1b', 'wk-7-3b', 'xb-energy-carrying-a-box-across-the-room'],
    'Kinetic energy and the work-energy theorem':['q_energy_rank', 's-tf-ke', 'tb-energy-2', 'tb-energy-12', 'tb-energy-22', 'wk-7-2a', 'xb-energy-kinetic-energy-of-a-meteor',
      'xb-energy-braking-force-from-energy', 'xb-energy-kinetic-energy-is-never-negative', 'gx-energy-graph-kinetic-energy-and-speed-squared',
      'xb-energy-energy-bars-pushing-a-moving-cart', 'xb-energy-speed-and-braking-distance', 'xb-energy-work-and-energy-changes'],
    'Potential energy':['n-spring', 'tb-energy-9', 'wk-7-3a', 'wk-8-2a', 'xb-energy-graph-gpe-against-height'],
    'Conservation of energy':['s-coaster', 'tb-energy-3', 'tb-energy-5', 'tb-energy-7', 'tb-energy-10', 'tb-energy-14', 'tb-energy-16', 'tb-energy-18', 'tb-energy-20', 'tb-energy-21',
      'wk-8-1a', 'wk-8-3a', 'wk-8-4a', 'wk-8-5a', 'xb-energy-bungee-jump', 'xb-energy-pole-vault', 'xb-energy-burning-off-a-snack', 'xb-energy-spring-gun-fired-straight-up',
      'xb-energy-loop-the-loop', 'xb-energy-twice-the-drop-height', 'draft-3.2.9-12.P-0', 'draft-3.2.9-12.P-1',
      'xb-energy-energy-bars-ball-dropped-from-a-ledge', 'xb-energy-energy-bars-spring-popper', 'xb-energy-energy-bars-box-sliding-to-a-stop',
      'xb-energy-pick-the-bar-chart-cart-halfway-down', 'xb-energy-energy-position-graph-coaster-track', 'xb-energy-why-the-first-coaster-hill-is-tallest',
      'xb-energy-pendulum-energy-pie-charts'],
    'Power and efficiency':['tb-energy-4', 'tb-energy-11', 'tb-energy-13', 'tb-energy-17', 'tb-energy-19', 'wk-7-4a', 'xb-energy-hydroelectric-dam', 'xb-energy-efficiency-of-a-light-bulb',
      'xb-energy-power-of-a-cyclist', 'xb-energy-escalator-power', 'draft-3.2.9-12.O-0', 'draft-3.2.9-12.Q-0', 'draft-3.2.9-12.Q-1',
      'xb-energy-energy-time-graph-a-winch', 'xb-energy-forms-of-energy-and-units', 'xb-energy-energy-quantities-and-si-units', 'xb-energy-energy-terms-and-definitions'],
  };
}
var LESSON_BY_ID = null, LESSON_UNITS = null;
function lessonById(id){
  if (!LESSON_BY_ID){ LESSON_BY_ID = {}; const L = lessonIdLists(); Object.keys(L).forEach(l => L[l].forEach(x => { LESSON_BY_ID[x] = l; })); }
  return id ? LESSON_BY_ID[id] || '' : '';
}
// The lesson a question belongs to ('' for none). Tweaks and practice twins follow the question they came from.
function qLesson(q){
  if (!q) return '';
  if (typeof q.lesson === 'string') return q.lesson.trim();
  const l = lessonById(q.id) || lessonById(q.srcId) || lessonById(q.twistOf) || lessonById(q.twinOf) || lessonById(q.family) || '';
  // a built-in lesson only counts while the question is still in that lesson's unit
  return l && ((LESSON_UNITS || (LESSON_UNITS = unitLessons()))[q.topic || 'General'] || []).includes(l) ? l : '';
}
// The lessons of a unit, in teaching order: the built-in list first, then any lessons the teacher typed
function lessonsOf(unit, pool){
  const base = unitLessons()[unit] || [], extra = [];
  (pool || []).forEach(q => { if ((q.topic || 'General') !== unit) return; const l = qLesson(q); if (l && !base.includes(l) && !extra.includes(l)) extra.push(l); });
  return base.concat(extra.sort());
}
function lessonRank(unit, l){ const i = (unitLessons()[unit] || []).indexOf(l); return !l ? 999 : i < 0 ? 500 : i; }
// Shuffle-friendly spread: take one question from each lesson in turn, so a short list still covers the unit
function lessonSpread(list){
  const lanes = new Map(); list.forEach(q => { const k = (q.topic || 'General') + '|' + qLesson(q); if (!lanes.has(k)) lanes.set(k, []); lanes.get(k).push(q); });
  const L = [...lanes.values()], out = [];
  while (L.some(a => a.length)) L.forEach(a => { if (a.length) out.push(a.shift()); });
  return out;
}
// One line of a question's text for a picker row: tags stripped, each {variable} shown with a middle value
function qStemLine(q, max){
  max = max || 130;
  const vars = {}; (q.vars || []).forEach(v => { if (!v || !v.name) return;
    if (Array.isArray(v.words) && v.words.length) { vars[v.name] = String(v.words[0]); return; }
    const a = +v.min, b = +v.max, st = +v.step;
    if (!isFinite(a)) { vars[v.name] = v.name; return; }
    let x = isFinite(b) && b > a ? (st > 0 ? a + st * Math.floor((b - a) / st / 2) : (a + b) / 2) : a;
    vars[v.name] = String(+x.toPrecision(4)); });
  let s = String(q.stem || '').replace(/<[^>]+>/g, ' ').replace(/\[\[([\s\S]*?)\]\]/g, '___')
    .replace(/\{=[^}]*\}/g, '…').replace(/\{(\w+)\}/g, (m, n) => vars[n] != null ? vars[n] : n)
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
  return s.length > max ? s.slice(0, max - 1).replace(/\s+\S*$/, '') + '…' : s;
}
// Lesson checkboxes for each unit in a unit picker (cls is the unit checkboxes' class). Shown while the unit is ticked.
function lessonPickHTML(unit, pool, cls){
  const inU = pool.filter(q => (q.topic || 'General') === unit), ls = lessonsOf(unit, inU).filter(l => inU.some(q => qLesson(q) === l));
  if (!ls.length) return '';
  const none = inU.filter(q => !qLesson(q)).length, cnt = l => inU.filter(q => qLesson(q) === l).length;
  return `<div class="lsn-pick" role="group" aria-label="Lessons in ${esc(unit)}">${ls.concat(none ? [''] : []).map(l => `<label class="tog sm"><input type="checkbox" class="${cls}-l" data-unit="${esc(unit)}" value="${esc(l)}" checked><span>${l ? esc(l) : 'No lesson'} <span class="help">${l ? cnt(l) : none}</span></span></label>`).join('')}</div>`;
}
// Which lessons were ticked, for the units where some were left out: {unit: [lessons]} ('' is "No lesson")
function lessonPickRead(root, cls){
  const by = {}, all = {};
  root.querySelectorAll(`.${cls}-l`).forEach(c => { const u = c.dataset.unit; (all[u] = all[u] || []).push(c); });
  Object.keys(all).forEach(u => { if (all[u].some(c => !c.checked)) by[u] = all[u].filter(c => c.checked).map(c => c.value); });
  return by;
}
function lessonPass(q, by){ const L = by && by[q.topic || 'General']; return !L || L.includes(qLesson(q)); }
// A ticked unit whose lessons are all unticked ('' when none)
function lessonPickEmpty(by, topics){ return (topics || []).find(t => by && by[t] && !by[t].length) || ''; }
// The question editor's lesson box: free text, with the unit's lessons as suggestions
function lessonOptsHTML(unit, bank){ return lessonsOf(unit || '', bank || []).map(l => `<option value="${esc(l)}">`).join(''); }
function lessonInputHTML(q, bank){
  const id = 'lesson-dl-' + Math.random().toString(36).slice(2, 7);
  return `<input class="inp" data-q="lesson" list="${id}" value="${esc(qLesson(q))}" placeholder="${esc((unitLessons()[q.topic] || [])[0] ? 'e.g. ' + unitLessons()[q.topic][0] : 'e.g. Free fall')}" autocomplete="off"><datalist id="${id}" class="lesson-dl">${lessonOptsHTML(q.topic, bank)}</datalist>`;
}
